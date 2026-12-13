#!/usr/bin/env node
// Validates the project's EXTENDED shots.json fields (the cinecode fields are checked by
// vendor/cinecode/validate_shots.py, which ignores unknown keys). Zero dependencies.
//
//   node tools/validate_shots_ext.mjs films/<title>/direction/shots.json [--sets films/<title>/direction/sets.json]
//                                     [--manifest films/<title>/production-manifest.json] [--cuts films/<title>/direction/cuts.json]
//
// Per shot:   scene {number, slugline}, set (slug), camera_object "CAM_<id>", characters[], props[],
//             dialogue[{cue, line, start, end}]  (start/end = global frames inside the shot; any other key is an error:
//             delivery direction lives in the manifest audio.dialogue, not in shots.json)
// Cross-check (if sets.json sits next to shots.json or --sets is given): every shot's set exists in sets.json with
//             location, description, time_of_day, lighting, props, characters, shots; sets.json[set].shots lists exactly
//             the shots that use it; a sets.json entry no shot uses is an error.
// Cuts (optional, tools/lib/cuts.mjs): cuts (list of full|reels, or an object keyed by them), subject ("CHR_X"/"PROP_X"),
//             camera_from (reel-only shots: a shot of the same set), loop {head_fake, rehook: global frame inside the shot};
//             reel-only shots come after every full-cut shot.
// Short-format timing (if cuts.json sits next to shots.json or --cuts is given), per reel part, as warnings that name the part:
//             first character on screen by 3 s (3 s rule), no stretch over 10 s without a new beat (cut, dialogue line, reads[]
//             entry, loop mark: 10 s rule), head fake marked at least 5 s before the end (5 s rule), rehook marked in the last
//             2 s (2 s rule).
// --manifest: a warning that names a shot id becomes an error unless stages.shots.note has a line "<id>: <warning> kept because ..."
//             (the reason a kept warning was accepted); a part warning needs a line "part <N>: <warning> kept because ...".
// Exit 1 on errors; warnings do not fail (except unexplained ones under --manifest).
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { CUT_IDS, inCut, objKey, reelOnly } from './lib/cuts.mjs';

const argv = process.argv.slice(2);
const file = argv.find((a, i) => !a.startsWith('--') && !['--sets', '--manifest', '--cuts'].includes(argv[i - 1]));
if (!file) { console.error('usage: node tools/validate_shots_ext.mjs shots.json [--sets sets.json]'); process.exit(2); }
const si = argv.indexOf('--sets');
const setsFile = si >= 0 ? argv[si + 1] : join(dirname(resolve(file)), 'sets.json');
const mi = argv.indexOf('--manifest');
if (mi >= 0 && (!argv[mi + 1] || argv[mi + 1].startsWith('--'))) { console.error('--manifest needs a path'); process.exit(2); }

const errors = [], warnings = [];
const err = (m) => errors.push(m), warn = (m) => warnings.push(m);
const SLUG = /^[a-z0-9][a-z0-9_-]*$/;
const MAX_WPS = 3.4;   // words per second of spoken dialogue (about 200 wpm is the hard ceiling; 150-170 is natural)

let film;
try { film = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { console.error(`FAILED: ${file}: ${e.message}`); process.exit(1); }
const fps = Number(film.fps) || 24;
const shots = Array.isArray(film.shots) ? film.shots : [];
if (!shots.length) err('no shots');

const strList = (v) => Array.isArray(v) && v.every((x) => typeof x === 'string' && x.trim());
let lastScene = 0, nDialogue = 0, sawReelOnly = false;
const bySet = new Map();
for (const s of shots) {
  const id = s.id ?? '?';
  if (!/^[A-Za-z0-9_]+$/.test(String(id))) err(`${id}: id must be letters, digits, underscore (it becomes the Blender camera name CAM_<id>)`);
  const sc = s.scene;
  if (!sc || typeof sc !== 'object' || !Number.isInteger(sc.number) || sc.number < 1 || typeof sc.slugline !== 'string' || !sc.slugline.trim()) {
    err(`${id}: 'scene' must be {number: <int >= 1>, slugline: "INT. PLACE - TIME"}`);
  } else {
    if (sc.number < lastScene) warn(`${id}: scene ${sc.number} comes after scene ${lastScene}; shots normally follow the screenplay order`);
    lastScene = Math.max(lastScene, sc.number);
    if (!/^(INT|EXT|INT\.?\/EXT|EXT\.?\/INT|I\/E)[. ]/i.test(sc.slugline)) warn(`${id}: slugline "${sc.slugline}" does not start with INT./EXT.`);
  }
  if (typeof s.set !== 'string' || !SLUG.test(s.set)) err(`${id}: 'set' must be a lowercase slug (the .glb name): ${JSON.stringify(s.set)}`);
  else { if (!bySet.has(s.set)) bySet.set(s.set, []); bySet.get(s.set).push(id); }
  if (s.camera_object !== `CAM_${id}`) err(`${id}: 'camera_object' must be "CAM_${id}", got ${JSON.stringify(s.camera_object)}`);
  if (!strList(s.characters ?? [])) err(`${id}: 'characters' must be a list of names`);
  else if (s.characters === undefined) err(`${id}: missing 'characters' (use [] for none)`);
  if (!strList(s.props ?? [])) err(`${id}: 'props' must be a list of names`);
  else if (s.props === undefined) err(`${id}: missing 'props' (use [] for none)`);

  // cut fields
  if (s.cuts !== undefined) {
    const keys = Array.isArray(s.cuts) ? s.cuts : s.cuts && typeof s.cuts === 'object' ? Object.keys(s.cuts) : null;
    if (!keys || !keys.length || keys.some((k) => !CUT_IDS.includes(k))) err(`${id}: 'cuts' must list one or more of ${CUT_IDS.join(', ')} (or be an object keyed by them): ${JSON.stringify(s.cuts)}`);
  }
  if (reelOnly(s)) sawReelOnly = true; else if (sawReelOnly) err(`${id}: a full-cut shot comes after a reel-only shot; reel-only shots go after every full-cut shot`);
  if (s.subject !== undefined) {
    if (typeof s.subject !== 'string' || !/^(CHR|PROP)_[A-Z0-9_]+$/.test(s.subject)) err(`${id}: 'subject' must be a glb node name like "CHR_MARA" or "PROP_GATE": ${JSON.stringify(s.subject)}`);
    else if (![...(s.characters || []).map((c) => `CHR_${objKey(c)}`), ...(s.props || []).map((p) => `PROP_${objKey(p)}`)].includes(s.subject)) warn(`${id}: subject ${s.subject} is not one of this shot's characters or props`);
  }
  if (s.camera_from !== undefined) {
    const src = shots.find((x) => String(x.id) === String(s.camera_from));
    if (!reelOnly(s)) err(`${id}: 'camera_from' is only for reel-only shots (a full-cut shot needs its own CAM_${id})`);
    if (!src || src === s || src.camera_from !== undefined) err(`${id}: 'camera_from' must name another shot that has its own camera: ${JSON.stringify(s.camera_from)}`);
    else if (src.set !== s.set) err(`${id}: 'camera_from' ${src.id} is in set "${src.set}", this shot in "${s.set}"`);
  }
  if (s.loop !== undefined) {
    if (!s.loop || typeof s.loop !== 'object' || Array.isArray(s.loop)) err(`${id}: 'loop' must be an object like {"head_fake": <frame>, "rehook": <frame>}`);
    else for (const [k, v] of Object.entries(s.loop)) {
      if (!['head_fake', 'rehook'].includes(k)) err(`${id}: loop.${k} is not head_fake|rehook`);
      else if (!Number.isInteger(v) || v < s.start || v >= s.end) err(`${id}: loop.${k} must be a global frame inside the shot (${s.start}-${s.end - 1}): ${JSON.stringify(v)}`);
    }
  }

  if (!Array.isArray(s.dialogue)) { err(`${id}: 'dialogue' must be a list (use [] for none)`); continue; }
  let prevEnd = s.start;
  for (const [i, d] of s.dialogue.entries()) {
    nDialogue++;
    const w = `${id} dialogue[${i}]`;
    const extra = Object.keys(d || {}).filter((k) => !['cue', 'line', 'start', 'end'].includes(k));
    if (extra.length) err(`${w}: key(s) ${extra.map((k) => `'${k}'`).join(', ')} not allowed (only cue, line, start, end; delivery direction goes in the manifest audio.dialogue)`);
    if (typeof d.cue !== 'string' || !d.cue.trim()) err(`${w}: 'cue' (speaker) missing`);
    else if (Array.isArray(s.characters) && !s.characters.some((c) => c.toLowerCase() === d.cue.replace(/\s*\(.*\)$/, '').trim().toLowerCase())) {
      warn(`${w}: speaker "${d.cue}" is not in this shot's characters[] (off-screen voice? then add "(O.S.)" or "(V.O.)" to the cue)`);
    }
    if (typeof d.line !== 'string' || !d.line.trim()) { err(`${w}: 'line' missing`); continue; }
    if (!Number.isInteger(d.start) || !Number.isInteger(d.end) || d.end <= d.start) { err(`${w}: start/end must be integer frames with end > start`); continue; }
    if (d.start < s.start || d.end > s.end) err(`${w}: frames ${d.start}-${d.end} fall outside the shot (${s.start}-${s.end})`);
    if (d.start < prevEnd) err(`${w}: starts at ${d.start} before the previous line ends (${prevEnd})`);
    prevEnd = d.end;
    const words = d.line.trim().split(/\s+/).length, secs = (d.end - d.start) / fps;
    if (words / secs > MAX_WPS) warn(`${w}: ${words} words in ${secs.toFixed(2)} s (${(words / secs).toFixed(1)} words/s) is too fast to read aloud; allow ~${(words / 2.8).toFixed(1)} s`);
  }
}

if (existsSync(setsFile)) {
  let sets;
  try { sets = JSON.parse(readFileSync(setsFile, 'utf8')); } catch (e) { err(`${setsFile}: ${e.message}`); }
  if (sets) {
    const table = sets.sets ?? sets;
    for (const [name, ids] of bySet) {
      const e = table[name];
      if (!e) { err(`sets.json has no entry for set "${name}" (used by ${ids.join(', ')})`); continue; }
      for (const k of ['location', 'description', 'time_of_day', 'lighting', 'props', 'characters', 'shots']) if (!(k in e)) err(`sets.json "${name}": missing '${k}'`);
      const a = [...(e.shots ?? [])].sort().join(','), b = [...ids].sort().join(',');
      if (a !== b) err(`sets.json "${name}".shots (${a}) differs from the shots that use it (${b})`);
    }
    for (const name of Object.keys(table)) if (!bySet.has(name)) err(`sets.json lists "${name}" but no shot uses it (remove unused sets)`);
  }
} else warn(`no sets.json at ${setsFile} (the Blender stage needs it)`);

// ---- short-format timing of reel parts (story-loops skill "Timing rules for short formats") ---------------------------
const ci = argv.indexOf('--cuts');
const cutsFile = ci >= 0 ? argv[ci + 1] : join(dirname(resolve(file)), 'cuts.json');
const partWarnings = [];
if (ci >= 0 && !existsSync(cutsFile)) err(`--cuts ${cutsFile}: not found`);
if (existsSync(cutsFile)) {
  let plan = null;
  try { plan = JSON.parse(readFileSync(cutsFile, 'utf8')); } catch (e) { err(`${cutsFile}: ${e.message}`); }
  const byId = new Map(shots.map((s) => [String(s.id), s]));
  for (const cut of (plan?.cuts || []).filter((c) => Array.isArray(c.parts))) for (const p of cut.parts) {
    const pw = (msg) => partWarnings.push({ part: p.part, text: `part ${p.part} (${cut.id}): ${msg}` });
    let t = 0, firstChar = null, headFake = null, rehook = null;
    const beats = [];
    for (const it of p.shots || []) {
      const s = byId.get(String(it.shot));
      if (!s) { err(`cuts.json ${cut.id} part ${p.part}: unknown shot ${it.shot} (run node tools/cut_plan.mjs again)`); continue; }
      if (!inCut(s, cut.id)) err(`cuts.json ${cut.id} part ${p.part}: shot ${s.id} is not tagged for ${cut.id} (run node tools/cut_plan.mjs again)`);
      const at = (frame) => t + (frame - s.start - it.in) / fps, inside = (frame) => frame >= s.start + it.in && frame < s.start + it.out;
      beats.push(t);
      if (firstChar == null && (s.characters || []).length) firstChar = t;
      for (const d of s.dialogue || []) if (Number.isInteger(d.start) && inside(d.start)) beats.push(at(d.start));
      for (const r of Array.isArray(s.reads) ? s.reads : []) { const f = s.start + Math.round((Array.isArray(r.t) ? +r.t[0] : NaN) * fps); if (Number.isFinite(f) && inside(f)) beats.push(at(f)); }
      if (s.loop && Number.isInteger(s.loop.head_fake) && inside(s.loop.head_fake)) { headFake = at(s.loop.head_fake); beats.push(headFake); }
      if (s.loop && Number.isInteger(s.loop.rehook) && inside(s.loop.rehook)) { rehook = at(s.loop.rehook); beats.push(rehook); }
      t += (it.out - it.in) / fps;
    }
    const dur = t, f2 = (x) => x.toFixed(2);
    if (firstChar == null) pw('no character on screen; stakes or question must land by 3 s (3 s rule)');
    else if (firstChar > 3) pw(`first character on screen at ${f2(firstChar)} s; stakes or question must land by 3 s (3 s rule)`);
    const bs = [...new Set(beats.map((b) => +b.toFixed(3)))].sort((a, b) => a - b); bs.push(dur);
    for (let k = 1; k < bs.length; k++) if (bs[k] - bs[k - 1] > 10 + 1e-6) pw(`no new beat between ${f2(bs[k - 1])} s and ${f2(bs[k])} s (${f2(bs[k] - bs[k - 1])} s); a new beat every 5-10 s (10 s rule)`);
    if (headFake == null) pw('no head fake marked (shots.json loop.head_fake); it must land at least 5 s before the end (5 s rule)');
    else if (headFake > dur - 5) pw(`head fake at ${f2(headFake)} s of ${f2(dur)} s; it must land at least 5 s before the end (5 s rule)`);
    if (rehook == null) pw('no rehook marked (shots.json loop.rehook); it belongs in the last 2 s (2 s rule)');
    else if (rehook < dur - 2) pw(`rehook at ${f2(rehook)} s of ${f2(dur)} s; it belongs in the last 2 s (2 s rule)`);
  }
}

if (mi >= 0) {
  let note = '';
  try { note = JSON.parse(readFileSync(argv[mi + 1], 'utf8')).stages?.shots?.note || ''; } catch (e) { console.error(`--manifest ${argv[mi + 1]}: ${e.message}`); process.exit(2); }
  const explained = new Set([...note.matchAll(/(?:^|[\n;])\s*([A-Za-z0-9_]+):/g)].map((x) => x[1]));
  const ids = new Set(shots.map((s) => String(s.id)));
  for (let k = warnings.length - 1; k >= 0; k--) {
    const id = /^([A-Za-z0-9_]+)[ :]/.exec(warnings[k])?.[1];
    if (id && ids.has(id) && !explained.has(id)) { err(`${warnings[k]} [unexplained: add "${id}: <warning> kept because ..." to stages.shots.note]`); warnings.splice(k, 1); }
  }
  const keptParts = new Set([...note.matchAll(/(?:^|[\n;])\s*part\s+(\d+):[^\n;]*kept because/gi)].map((x) => +x[1]));
  for (const w of partWarnings) if (keptParts.has(w.part)) warnings.push(w.text); else err(`${w.text} [unexplained: add "part ${w.part}: <warning> kept because ..." to stages.shots.note]`);
} else for (const w of partWarnings) warnings.push(w.text);

console.log(`${film.title ?? '?'}: ${shots.length} shots, ${bySet.size} sets, ${nDialogue} dialogue lines (extended fields)`);
for (const w of warnings) console.log(`WARNING  ${w}`);
for (const e of errors) console.log(`ERROR    ${e}`);
console.log(`${errors.length} error(s), ${warnings.length} warning(s)`);
process.exit(errors.length ? 1 : 0);
