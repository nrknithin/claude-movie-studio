// Cuts (full film, reels) shared by cut_plan, validate_shots_ext, dialogue_coverage, render, mix, compose, manifest. Zero dependencies.
// A film without `cuts` anywhere is one 16:9 cut ("full") and none of this changes what the tools do for it.
//
// shots.json (optional, per shot):
//   "cuts": ["full","reels"]            which cuts use the shot. Default ["full"]. A reel-only shot is ["reels"]. Object form
//           {"full":{}, "reels":{"camera":{"mode":"dolly_back","distance":1.2}}} carries a per-cut camera override.
//   "subject": "CHR_MARA"               glb node the 9:16 camera keeps in the centre third (default: CHR_<first character>).
//                                       When that character is a character model (an object in characters[], tools/lib/characters.mjs)
//                                       there is no CHR_ node: cut_plan writes the model's start mark as `subject` plus
//                                       `subject_character`, and the re-aim follows the model along its `to` moves.
//   "camera_from": "S03"                reel-only shots: borrow that shot's camera (same set), stretched over this shot, so the
//                                       set glb is not re-exported and no full-cut clip goes stale.
//   "loop": {"head_fake": 600, "rehook": 700}   global frames of the story-loop marks used by the short-format timing checks.
//   None of cuts / subject / loop is part of the shot inputs_hash (tools/lib/manifest_lib.mjs).
// plot/reel-split.md (story-loops skill): one block per part
//   ## Part 1 · beats 1-2 · ~30 s
//   - Stakes: ...        - Big question: ...?        - Head fake: A ... B ...        - Rehook: ...
//   - Cut point: ...     - Shots: S01, S02, R01[0:624]      (added at the shots stage; [in:out] = frames inside the shot)
// direction/cuts.json (tools/cut_plan.mjs): { version, fps, cuts: [{id, aspect, width, height, captions, shots:[{shot,in,out}]} |
//   {id:"reels", ..., beat_sync, shots:[ids], reel_only:[ids], cameras:{<shot>:{mode,subject,...}}, parts:[{part, title, estimate_s,
//   frames, duration_s, steps:{stakes,big_question,head_fake,rehook}, shots:[{shot,in,out,reel_only}]}]}] }
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { hashOf } from './manifest_lib.mjs';

export const CUT_IDS = ['full', 'reels'];
export const CUT_DEFAULTS = { full: { aspect: '16:9' }, reels: { aspect: '9:16', width: 1080, height: 1920, captions: true } };
export const STEPS = [['stakes', /^stakes$/i], ['big_question', /^(?:big )?question$/i], ['head_fake', /^head[ -]?fake$/i], ['rehook', /^re-?hook$/i]];
export const STEP_LABEL = { stakes: 'stakes', big_question: 'big question', head_fake: 'head fake', rehook: 'rehook' };
export const REEL_MIN_S = 30, REEL_MAX_S = 60;
// Opening-hook rules (add-opening-hook-rules; story-loops skill "Opening a part"). Each is a named option, see that change's design.md.
export const OPENING_LINE_MAX_S = 3;      // the first spoken or captioned line of a part takes 3 s or less
export const OPENING_WPS = 2.5;           // seconds estimate for an opening line without "(~N s)": words / this (the story-loops dialogue rate)
export const OPENING_VARIANTS_MIN = 2, OPENING_VARIANTS_MAX = 3;   // optional opening shots per part: 2 or 3 of them
export const OPENING_ID_LETTERS = 'abc';
// words that show a "muted" line leans on sound; the muted test must be readable with the sound off
export const MUTED_SOUND_WORDS = /\b(?:hear[sd]?|hearing|voice[sd]?|voice-?over|v\.?o\.?|narrat\w*|says?|said|asks?|whispers?|shouts?|screams?|sound[sd]?|music|score|audio|dialogue|offscreen|off-screen)\b/i;
const LEAD_IN = /\b(?:part|episode|ep\.?|chapter)\s*(?:\d+|[ivxlc]+|one|two|three|four|five|six|seven|eight|nine|ten)\b|^\W*(?:previously|last time|welcome back|recap|in the last (?:part|episode)|in part)\b/i;

export const shotCuts = (shot) => {
  const c = shot?.cuts;
  if (Array.isArray(c)) return c.length ? c.map(String) : ['full'];
  if (c && typeof c === 'object') return Object.keys(c).length ? Object.keys(c) : ['full'];
  return ['full'];
};
export const inCut = (shot, id) => shotCuts(shot).includes(id);
export const reelOnly = (shot) => !inCut(shot, 'full');
export const shotCutOpts = (shot, id) => (shot?.cuts && !Array.isArray(shot.cuts) && typeof shot.cuts === 'object' ? shot.cuts[id] || {} : {});
export const usesCuts = (film) => (film?.shots || []).some((s) => s.cuts !== undefined);
export const objKey = (n) => String(n).replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').toUpperCase();
export const pad2 = (n) => String(n).padStart(2, '0');
const even = (n) => Math.max(2, Math.round(n / 2) * 2);

// "full,reels" -> manifest cuts[] (full always first). Throws on an unknown id.
export function cutsFromList(list) {
  const ids = [...new Set(String(list).split(',').map((s) => s.trim()).filter(Boolean))];
  for (const id of ids) if (!CUT_IDS.includes(id)) throw new Error(`unknown cut "${id}" (known: ${CUT_IDS.join(', ')})`);
  if (!ids.includes('full')) ids.unshift('full');
  return CUT_IDS.filter((id) => ids.includes(id)).map((id) => ({ id, aspect: CUT_DEFAULTS[id].aspect }));
}
export const manifestHasCut = (m, id) => (m?.cuts || []).some((c) => c.id === id);

// ---- plot/reel-split.md ---------------------------------------------------------------------------------------------
const EMPTY = /^(?:-|—|–|none|missing|tbd|todo|\?|n\/a)?$/i;
export function parseReelSplit(text) {
  const parts = [];
  let cur = null;
  for (const raw of String(text).replace(/^﻿/, '').split(/\r?\n/)) {
    const h = /^#{2,4}\s*Part\s+(\d+)\b(.*)$/i.exec(raw.trim());
    if (h) {
      const est = [...h[2].matchAll(/~?\s*(\d+(?:\.\d+)?)\s*s\b/gi)].pop();
      cur = { part: +h[1], title: h[2].replace(/^[\s·:.\-–—]+/, '').trim(), estimate_s: est ? +est[1] : null, steps: {}, cut_point: '', shots_line: null,
        muted: '', opening_line: '', opening_line_s: null, opening_shots_line: null, opening_pick: null };
      parts.push(cur); continue;
    }
    if (/^#{1,4}\s/.test(raw.trim())) { cur = null; continue; }
    if (!cur) continue;
    const row = /^\s*(?:[-*+]\s*|\|\s*)?\**\s*([A-Za-z][A-Za-z -]*?)\s*\**\s*(?:[:：]|\|)\s*(.*?)\s*\|?\s*$/.exec(raw);
    if (!row) continue;
    const key = row[1].trim(), val = row[2].replace(/^\**\s*/, '').trim();
    const step = STEPS.find(([, re]) => re.test(key));
    if (step) cur.steps[step[0]] = EMPTY.test(val) ? '' : val;
    else if (/^cut ?point$/i.test(key)) cur.cut_point = val;
    else if (/^shots$/i.test(key)) cur.shots_line = val;
    else if (/^muted(?: test)?$/i.test(key)) cur.muted = EMPTY.test(val) ? '' : val;
    else if (/^opening ?line$/i.test(key)) {
      const est = /\(?\s*~\s*(\d+(?:\.\d+)?)\s*s\s*\)?\s*$/i.exec(val);
      cur.opening_line_s = est ? +est[1] : null;
      cur.opening_line = EMPTY.test(val) ? '' : val.replace(/\(?\s*~\s*\d+(?:\.\d+)?\s*s\s*\)?\s*$/i, '').trim();
    } else if (/^opening ?shots$/i.test(key)) cur.opening_shots_line = EMPTY.test(val) ? null : val;
    else if (/^opening ?pick$/i.test(key)) cur.opening_pick = EMPTY.test(val) ? null : val;
  }
  return parts;
}
// findings [{part, message, severity}] for plot_lint. severity 'error' = the structural findings that fail plot_lint (numbering, the four
// steps, 30-60 s); 'warning' and 'note' are the opening-hook rules: printed, counted, never a failure (story-loops: loop findings are
// never blockers). Rules: the big question is ONE sentence ending in "?"; the opening line takes OPENING_LINE_MAX_S or less and has no
// "part 3" lead-in; the muted test line exists (note) and does not lean on sound (warning).
export function lintReelSplit(parts) {
  const out = [];
  if (!parts.length) return [{ part: null, severity: 'error', message: 'no "## Part N · ... · ~NN s" block found' }];
  const E = (part, message) => out.push({ part, severity: 'error', message }), W = (part, message) => out.push({ part, severity: 'warning', message }), N = (part, message) => out.push({ part, severity: 'note', message });
  parts.forEach((p, i) => {
    if (p.part !== i + 1) E(p.part, `part ${p.part}: parts must be numbered from 1 without gaps (expected part ${i + 1})`);
    for (const [k] of STEPS) if (!p.steps[k]) E(p.part, `part ${p.part}: missing ${STEP_LABEL[k]}`);
    if (p.estimate_s == null) E(p.part, `part ${p.part}: no "~NN s" estimate in its heading`);
    else if (p.estimate_s < REEL_MIN_S || p.estimate_s > REEL_MAX_S) E(p.part, `part ${p.part}: estimate ${p.estimate_s} s is outside ${REEL_MIN_S}-${REEL_MAX_S} s`);
    const bq = (p.steps.big_question || '').replace(/[\s"'”’)\]*_`]+$/, '');
    if (bq) {
      const ends = (bq.match(/[.!?…]+(?=\s+\S)/g) || []).length;
      if (!/\?$/.test(bq)) W(p.part, `part ${p.part}: the big question must end in "?": "${bq}"`);
      else if (ends > 0) W(p.part, `part ${p.part}: the big question is more than one sentence; write it as one sentence ending in "?": "${bq}"`);
    }
    if (p.opening_line) {
      const secs = p.opening_line_s ?? +(p.opening_line.replace(/[^\p{L}\p{N}'’\s-]/gu, ' ').split(/\s+/).filter(Boolean).length / OPENING_WPS).toFixed(1);
      if (secs > OPENING_LINE_MAX_S) W(p.part, `part ${p.part}: the opening line takes ${secs} s${p.opening_line_s == null ? ` (estimated at ${OPENING_WPS} words a second)` : ''}; keep it to ${OPENING_LINE_MAX_S} s or less`);
      if (LEAD_IN.test(p.opening_line)) W(p.part, `part ${p.part}: the opening line leads in with the part or a recap ("${p.opening_line.slice(0, 40)}"); every part opens on its own stakes`);
    } else N(p.part, `part ${p.part}: no "Opening line:" (optional; the first spoken or captioned line, 3 s or less, no "part 3" lead-in)`);
    if (!p.muted) N(p.part, `part ${p.part}: no "Muted:" line; the muted test (stakes and big question read with the sound off) is not recorded`);
    else if (MUTED_SOUND_WORDS.test(p.muted)) W(p.part, `part ${p.part}: the muted test leans on sound ("${(MUTED_SOUND_WORDS.exec(p.muted) || [''])[0]}"); stakes and big question must read from picture and captions alone`);
    if (p.opening_shots_line) {
      const n = p.opening_shots_line.split('|').map((x) => x.trim()).filter(Boolean).length;
      if (n < OPENING_VARIANTS_MIN || n > OPENING_VARIANTS_MAX) E(p.part, `part ${p.part}: "Opening shots:" lists ${n} variant(s); give ${OPENING_VARIANTS_MIN} or ${OPENING_VARIANTS_MAX}, separated by |`);
    }
  });
  return out;
}
// Each rehook beside the next part's big question (the last part's rehook beside part 1's: it reframes it).
export function reelLinks(parts) {
  return parts.map((p, i) => {
    const last = i === parts.length - 1, to = last ? parts[0] : parts[i + 1];
    return { from: p.part, rehook: p.steps.rehook || '', to: to?.part ?? null, big_question: to?.steps.big_question || '', reframes: last };
  });
}
// "S01, S02-S03, R01[0:624]" -> [{shot,in,out}] using the shots.json order for ranges. Throws on unknown ids or bad ranges.
export function parseShotList(line, shots) {
  const ids = shots.map((s) => String(s.id)), out = [];
  for (const tok of String(line || '').split(/[,;]/).map((s) => s.trim()).filter(Boolean)) {
    const m = /^([A-Za-z0-9_]+)(?:\s*-\s*([A-Za-z0-9_]+))?(?:\[(\d*):(\d*)\])?$/.exec(tok);
    if (!m) throw new Error(`cannot read shot "${tok}" (use S01, S01-S03 or S01[0:48])`);
    const a = ids.indexOf(m[1]), b = m[2] ? ids.indexOf(m[2]) : a;
    if (a < 0 || b < 0) throw new Error(`unknown shot "${a < 0 ? m[1] : m[2]}"`);
    if (b < a) throw new Error(`range ${m[1]}-${m[2]} runs backwards`);
    for (let k = a; k <= b; k++) {
      const s = shots[k], len = s.end - s.start;
      const i = m[3] ? +m[3] : 0, o = m[4] ? +m[4] : len;
      if (!(i >= 0 && o <= len && i < o)) throw new Error(`${s.id}[${i}:${o}] is outside 0..${len}`);
      out.push({ shot: String(s.id), in: i, out: o });
    }
  }
  return out;
}

// ---- direction/cuts.json --------------------------------------------------------------------------------------------
export const cutsFile = (filmDir) => join(filmDir, 'direction', 'cuts.json');
export function loadCutPlan(filmDir) { const f = cutsFile(filmDir); return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null; }
export function getCut(filmDir, id) {
  const plan = loadCutPlan(filmDir);
  if (!plan) throw new Error(`no direction/cuts.json: run  node tools/cut_plan.mjs ${filmDir}`);
  const cut = (plan.cuts || []).find((c) => c.id === id);
  if (!cut) throw new Error(`cut "${id}" is not in direction/cuts.json (cuts: ${(plan.cuts || []).map((c) => c.id).join(', ') || 'none'})`);
  return cut;
}
export const cutSize = (cut, mode) => (mode === 'draft' ? [even(cut.width / 2), even(cut.height / 2)] : [cut.width, cut.height]);
// every shot the cut needs a clip of: the parts' shots and, when a part has opening variants, every variant's shots (all are rendered, one is composed)
export const cutShotIds = (cut) => (cut.parts ? [...new Set(cut.parts.flatMap((p) => [...p.shots, ...(p.openings || []).flatMap((o) => o.shots)].map((s) => s.shot)))] : cut.shots.map((s) => s.shot));
// clip hash of one shot in one cut: the shot's inputs_hash plus everything the cut adds (id, aspect, size, camera rule)
export const cutClipHash = (inputsHash, cut, mode, camera, variant = '', dlg = null) =>
  hashOf({ i: inputsHash, cut: cut.id, aspect: cut.aspect, mode, size: cutSize(cut, mode), camera: camera || null, variant: variant || '', dlg: variant.includes('debug') ? dlg : null });
export const cutClipRel = (cutId, mode, shotId) => `render/clips/${mode}/${cutId}/${shotId}.mp4`;
export const partFile = (filmName, part, mode) => `out/reels/${filmName}-part-${pad2(part)}${mode === 'draft' ? '-draft' : ''}.mp4`;
export const partMixFile = (cutId, part) => `audio/mix-${cutId}-part-${pad2(part)}.wav`;
// a manifest-shaped object whose timeline is one part of a cut: lets buildTimeline/composedTime/shotSpan/sceneSpan work per part
export function partManifest(m, part, cuts = null) {
  return { ...m, timeline: { ...m.timeline, items: cuts ? cuts : part.shots.map((s) => ({ shot: s.shot, in: s.in, out: s.out, transition: { type: 'cut', frames: 0 } })), titles: [], end_credits: undefined } };
}

// ---- optional beat sync (audio/beats.json from tools/beats.mjs) ------------------------------------------------------
// beats.json: { tool, files: { "<audio path>": { tempo, duration, beats: [seconds] } } }
export function loadBeats(filmDir) { const f = join(filmDir, 'audio', 'beats.json'); return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null; }
// Beat times (seconds on the part timeline) of the first film-wide music item (no shot/scene: it starts at the part start and loops).
export function partBeats(m, beats, dur) {
  const mus = (m.audio?.music || []).find((e) => e.file && e.shot == null && e.scene == null);
  const b = mus && beats?.files?.[mus.file];
  if (!b?.beats?.length) return [];
  const out = [], period = b.duration > 0 ? b.duration : 0, start = mus.start || 0;      // the music bed loops: beats repeat every `duration`
  for (let k = 0; start + k * period < dur && k < 1000; k++) { for (const t of b.beats) { const x = start + k * period + t; if (x > 0 && x < dur) out.push(x); } if (!period) break; }
  return out.sort((x, y) => x - y);
}
// Moves each internal cut point of a part to the nearest beat within `tol` seconds by shortening or lengthening the outgoing
// shot's out point (never past the clip end, never under half a second of shot, never taking the part out of 30-60 s). Returns {items, moved:[{after, from, to}]}.
export function snapToBeats(m, part, beatTimes, tol = 0.25) {
  const fps = m.fps, items = part.shots.map((s) => ({ shot: s.shot, in: s.in, out: s.out, transition: { type: 'cut', frames: 0 } })), moved = [];
  let t = 0;
  for (let i = 0; i < items.length - 1; i++) {
    const it = items[i], sh = m.shots.find((s) => s.id === it.shot), len = sh ? sh.end - sh.start : it.out;
    const cutAt = t + (it.out - it.in) / fps;
    const near = beatTimes.reduce((best, b) => (Math.abs(b - cutAt) < Math.abs(best - cutAt) ? b : best), Infinity);
    if (Number.isFinite(near) && Math.abs(near - cutAt) <= tol) {
      const out = Math.min(len, it.out + Math.round((near - cutAt) * fps));
      const total = items.reduce((x, y) => x + (y.out - y.in), 0) + (out - it.out);       // a move never takes the part out of 30-60 s
      if (out !== it.out && out - it.in >= Math.ceil(fps / 2) && total / fps >= REEL_MIN_S && total / fps <= REEL_MAX_S) { moved.push({ after: it.shot, from: +cutAt.toFixed(3), to: +(t + (out - it.in) / fps).toFixed(3) }); it.out = out; }
    }
    t += (it.out - it.in) / fps;
  }
  return { items, moved };
}
// The timeline items of one part, beat-synced when the cut asks for it and beats exist. Used by mix.mjs and compose.mjs alike.
export function partItems(m, cut, part, filmDir) {
  const plain = part.shots.map((s) => ({ shot: s.shot, in: s.in, out: s.out, transition: { type: 'cut', frames: 0 } }));
  if (!cut.beat_sync) return { items: plain, moved: [] };
  const beats = loadBeats(filmDir);
  if (!beats) return { items: plain, moved: [] };
  const dur = plain.reduce((a, it) => a + (it.out - it.in), 0) / m.fps;
  return snapToBeats(m, part, partBeats(m, beats, dur));
}
