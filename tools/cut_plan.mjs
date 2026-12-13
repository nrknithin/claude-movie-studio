#!/usr/bin/env node
// cut_plan.mjs - writes films/<t>/direction/cuts.json: what each cut of the film (full, reels) is made of. Zero deps.
// Usage: node tools/cut_plan.mjs films/<title> [--json]
// Reads: production-manifest.json `cuts[]` (which cuts are on; set with `manifest init --cuts full,reels` or
//        `manifest set <film> cuts '[...]'`), direction/shots.json (per shot: cuts, subject, camera_from, cuts.<id>.camera) and,
//        for reels, plot/reel-split.md (one block per part with a `Shots:` line, see tools/lib/cuts.mjs).
// Writes direction/cuts.json:
//   full : aspect, width, height (the film's), captions (off unless the manifest cut says captions: true), shots in order with in/out.
//   reels: aspect 9:16, 1080x1920 (manifest cut width/height override), captions on, per part the shots in order with in/out
//          (frames inside each shot), frames and duration, the part's four story-loop steps, the reel-only shots, and per shot
//          the 9:16 camera rule: {mode: "reaim", subject, keep: "centre third"} (same position, vertical field of view kept so
//          the horizontal one narrows, aim yawed until the subject sits in the centre third), or the shot's own
//          cuts.reels.camera override ({mode: "offset", yaw_deg} | {mode: "dolly_back", distance} | {mode: "none"}),
//          plus `from` when the shot borrows another shot's camera (camera_from).
// Optional opening variants (add-opening-hook-rules): a part with `- Opening shots: R01a | R01b | R01c` (2 or 3 shot lists separated by |, each
//   written like a Shots line) has those lists as alternative openings; `Shots:` is then the shared body. The part's `shots` is the
//   PICKED opening (`- Opening pick: b`, default the first) followed by the body, so mix and compose build exactly that one; `openings`
//   lists every variant {id a|b|c, shots, frames, duration_s} and `opening_pick` the picked id. Every variant's shots count as used, so
//   render makes a clip of each; every variant + body must stay within 30-60 s. To change the pick edit `Opening pick:` and run this again.
// Also records the part count in the manifest (cuts[].parts). Findings (exit 1, nothing written): a part without a Shots line,
// an unknown shot, a shot in a part that is not tagged for reels, a reels-tagged shot no part uses, a shot twice in one part,
// a part outside 30-60 s, camera_from pointing at another set or at a shot that is not in the film.
// Exit: 0 written, 1 findings, 2 usage / missing files.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { loadManifest, saveManifest } from './lib/manifest_lib.mjs';
import { charEntries, charName } from './lib/characters.mjs';
import { CUT_DEFAULTS, OPENING_ID_LETTERS, OPENING_VARIANTS_MAX, OPENING_VARIANTS_MIN, REEL_MAX_S, REEL_MIN_S, STEPS, STEP_LABEL, cutsFile, inCut, objKey, parseReelSplit, parseShotList, reelOnly, shotCutOpts } from './lib/cuts.mjs';

const args = process.argv.slice(2), json = args.includes('--json');
const pos = args.filter((a) => !a.startsWith('--'));
if (pos.length !== 1 || args.some((a) => a.startsWith('--') && a !== '--json')) { console.error('usage: node tools/cut_plan.mjs films/<title> [--json]'); process.exit(2); }
const filmDir = resolve(pos[0]);
const shotsFile = join(filmDir, 'direction', 'shots.json');
if (!existsSync(shotsFile)) { console.error(`missing ${shotsFile}`); process.exit(2); }
let m, film;
try { m = loadManifest(filmDir); film = JSON.parse(readFileSync(shotsFile, 'utf8')); } catch (e) { console.error(e.message); process.exit(2); }
const shots = film.shots || [], fps = film.fps || 24;
const wanted = (m.cuts?.length ? m.cuts : [{ id: 'full', aspect: '16:9' }]);
const findings = [], add = (s) => findings.push(s);
const byId = new Map(shots.map((s) => [String(s.id), s]));

const cuts = [];
for (const c of wanted) {
  const def = CUT_DEFAULTS[c.id];
  if (!def) { add(`manifest cuts[]: unknown cut "${c.id}"`); continue; }
  if (c.id === 'full') {
    cuts.push({ id: 'full', aspect: c.aspect || def.aspect, width: film.width, height: film.height, captions: c.captions === true,
      shots: shots.filter((s) => inCut(s, 'full')).map((s) => ({ shot: String(s.id), in: 0, out: s.end - s.start })) });
    continue;
  }
  // reels
  const rs = join(filmDir, 'plot', 'reel-split.md');
  if (!existsSync(rs)) { add('reels: plot/reel-split.md is missing (story-loops skill, plot stage)'); continue; }
  const parts = [];
  for (const p of parseReelSplit(readFileSync(rs, 'utf8'))) {
    if (!p.shots_line) { add(`reels part ${p.part}: no "Shots:" line in plot/reel-split.md (list the shots, e.g. "- Shots: S01, S02, R01[0:96]")`); continue; }
    let list;
    try { list = parseShotList(p.shots_line, shots); } catch (e) { add(`reels part ${p.part}: ${e.message}`); continue; }
    // opening variants (optional): the shared body is `list`; the picked variant goes in front of it
    let openings = null, pick = null, body = list;
    if (p.opening_shots_line) {
      const texts = p.opening_shots_line.split('|').map((x) => x.trim()).filter(Boolean);
      if (texts.length < OPENING_VARIANTS_MIN || texts.length > OPENING_VARIANTS_MAX) { add(`reels part ${p.part}: "Opening shots:" lists ${texts.length} variant(s); give ${OPENING_VARIANTS_MIN} or ${OPENING_VARIANTS_MAX}, separated by |`); continue; }
      try { openings = texts.map((t, i) => ({ id: OPENING_ID_LETTERS[i], list: parseShotList(t, shots) })); } catch (e) { add(`reels part ${p.part}: opening shots: ${e.message}`); continue; }
      const want = String(p.opening_pick || '1').trim().toLowerCase();
      pick = openings.find((o, i) => o.id === want || String(i + 1) === want);
      if (!pick) { add(`reels part ${p.part}: "Opening pick: ${p.opening_pick}" is not one of ${openings.map((o) => o.id).join(', ')} (or 1-${openings.length})`); continue; }
      let bad = false;
      for (const o of openings) for (const it of o.list) if (body.some((b) => b.shot === it.shot)) { add(`reels part ${p.part}: opening ${o.id}: shot ${it.shot} is also in the body (Shots:); the body is shared, so an opening shot cannot be in it`); bad = true; }
      if (bad) continue;
      for (const o of openings) o.frames = o.list.reduce((a, it) => a + it.out - it.in, 0);
      const bodyFrames = body.reduce((a, it) => a + it.out - it.in, 0);
      for (const o of openings) { const d = (o.frames + bodyFrames) / fps; if (d < REEL_MIN_S || d > REEL_MAX_S) add(`reels part ${p.part}: opening ${o.id} + body is ${d.toFixed(2)} s, outside ${REEL_MIN_S}-${REEL_MAX_S} s`); }
      list = [...pick.list, ...body];
    }
    const seen = new Set();
    for (const it of [...list, ...(openings ? openings.filter((o) => o !== pick).flatMap((o) => o.list) : [])]) {
      if (list.includes(it) && seen.has(it.shot)) add(`reels part ${p.part}: shot ${it.shot} is listed twice`);
      if (list.includes(it)) seen.add(it.shot);
      if (!inCut(byId.get(it.shot), 'reels')) add(`reels part ${p.part}: shot ${it.shot} is not tagged for reels (add "reels" to its cuts in shots.json)`);
    }
    const frames = list.reduce((a, it) => a + it.out - it.in, 0), dur = frames / fps;
    if (dur < REEL_MIN_S || dur > REEL_MAX_S) add(`reels part ${p.part}: ${dur.toFixed(2)} s is outside ${REEL_MIN_S}-${REEL_MAX_S} s`);
    for (const [k] of STEPS) if (!p.steps[k]) add(`reels part ${p.part}: missing ${STEP_LABEL[k]} in plot/reel-split.md`);
    const withFlag = (l) => l.map((it) => ({ ...it, reel_only: reelOnly(byId.get(it.shot)) }));
    parts.push({ part: p.part, title: p.title, estimate_s: p.estimate_s, frames, duration_s: +dur.toFixed(3), steps: p.steps, cut_point: p.cut_point,
      shots: withFlag(list),
      ...(openings ? { opening_pick: pick.id, openings: openings.map((o) => ({ id: o.id, shots: withFlag(o.list), frames: o.frames, duration_s: +(o.frames / fps).toFixed(3) })) } : {}) });
  }
  if (!parts.length) add('reels: plot/reel-split.md has no part with shots');
  const used = [...new Set(parts.flatMap((p) => [...p.shots, ...(p.openings || []).flatMap((o) => o.shots)].map((s) => s.shot)))];   // every opening variant gets a clip
  for (const s of shots) if (inCut(s, 'reels') && !used.includes(String(s.id))) add(`reels: shot ${s.id} is tagged for reels but no part of plot/reel-split.md uses it`);
  const cameras = {};
  for (const id of used) {
    const s = byId.get(id), o = shotCutOpts(s, 'reels').camera;
    // subject: shots.json `subject`, else the first character. A character model (characters[] object, tools/lib/characters.mjs)
    // has no CHR_ node in the set glb: it stands on its MARK_ nodes, so the subject is its start mark and `subject_character`
    // tells render.mjs to follow the model along its `to` moves (tools/lib/reframe.mjs track).
    const first = (s.characters || [])[0];
    const named = s.subject || (first !== undefined ? `CHR_${objKey(charName(first) ?? '')}` : null);
    const model = charEntries(s).find((e) => typeof e.name === 'string' && `CHR_${objKey(e.name)}` === named);
    const subject = model ? model.at ?? null : named;
    const cam = o && typeof o === 'object' ? { ...o, mode: o.mode || 'reaim' } : { mode: 'reaim' };
    if (!['reaim', 'offset', 'dolly_back', 'none'].includes(cam.mode)) add(`reels: shot ${id} camera mode "${cam.mode}" is not reaim|offset|dolly_back|none`);
    if (['reaim', 'dolly_back'].includes(cam.mode)) { cam.subject = subject; if (model) cam.subject_character = model.name; cam.keep = 'centre third'; }
    if (s.camera_from !== undefined) {
      const src = byId.get(String(s.camera_from));
      if (!src) add(`reels: shot ${id} camera_from "${s.camera_from}" is not a shot`);
      else if (src.set !== s.set) add(`reels: shot ${id} camera_from ${src.id} is in set "${src.set}", not "${s.set}"`);
      else cam.from = { id: String(src.id), start: src.start, end: src.end };
    }
    cameras[id] = cam;
  }
  cuts.push({ id: 'reels', aspect: c.aspect || def.aspect, width: c.width || def.width, height: c.height || def.height, captions: c.captions !== false,
    beat_sync: c.beat_sync === true, shots: used, reel_only: used.filter((id) => reelOnly(byId.get(id))), cameras, parts });
}

if (findings.length) {
  if (json) console.log(JSON.stringify({ ok: false, findings }, null, 2));
  else { for (const f of findings) console.log(`  [cut-plan] ${f}`); console.log(`${findings.length} finding(s); direction/cuts.json not written`); }
  process.exit(1);
}
const plan = { version: 1, title: film.title || m.title, fps, cuts };
writeFileSync(cutsFile(filmDir), JSON.stringify(plan, null, 2) + '\n');
const mm = loadManifest(filmDir);
if (mm.cuts?.length) { for (const c of mm.cuts) { const p = cuts.find((x) => x.id === c.id); if (p?.parts) c.parts = p.parts.length; } saveManifest(filmDir, mm); }
if (json) console.log(JSON.stringify({ ok: true, file: 'direction/cuts.json', ...plan }, null, 2));
else {
  for (const c of cuts) {
    console.log(`${c.id}: ${c.aspect} ${c.width}x${c.height}${c.captions ? ', captions' : ''}${c.parts ? `, ${c.parts.length} part(s)` : `, ${c.shots.length} shot(s)`}`);
    for (const p of c.parts || []) {
      console.log(`  part ${p.part}: ${p.duration_s.toFixed(2)} s  ${p.shots.map((s) => `${s.shot}[${s.in}:${s.out}]${s.reel_only ? '*' : ''}`).join(' ')}`);
      if (p.openings) console.log(`    openings: ${p.openings.map((o) => `${o.id === p.opening_pick ? '>' : ' '}${o.id} ${o.shots.map((s) => `${s.shot}[${s.in}:${s.out}]`).join('+')}`).join('  |  ')}   (> = picked; the others render as clips only)`);
    }
    for (const [id, cam] of Object.entries(c.cameras || {})) console.log(`  camera ${id}: ${cam.mode}${cam.subject ? ` on ${cam.subject_character ? `${cam.subject_character} (character model, from ${cam.subject})` : cam.subject}` : ''}${cam.from ? ` (camera from ${cam.from.id})` : ''}`);
  }
  console.log(`wrote ${cutsFile(filmDir)}  (* = reel-only shot)`);
}
