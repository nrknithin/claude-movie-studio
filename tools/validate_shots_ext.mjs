#!/usr/bin/env node
// Validates the project's EXTENDED shots.json fields (the cinecode fields are checked by
// vendor/cinecode/validate_shots.py, which ignores unknown keys). Zero dependencies.
//
//   node tools/validate_shots_ext.mjs films/<title>/direction/shots.json [--sets films/<title>/direction/sets.json]
//                                     [--manifest films/<title>/production-manifest.json]
//
// Per shot:   scene {number, slugline}, set (slug), camera_object "CAM_<id>", characters[], props[],
//             dialogue[{cue, line, start, end}]  (start/end = global frames inside the shot; any other key is an error:
//             delivery direction lives in the manifest audio.dialogue, not in shots.json)
//             optional camera.position/target [x,y,z] (+ lens_mm, ease, keys[{frame, position, target, lens_mm}] at absolute
//             film frames inside the shot): the camera the player builds when the set glb has no CAM_<id> node
// Cross-check (if sets.json sits next to shots.json or --sets is given): every shot's set exists in sets.json with
//             location, description, time_of_day, lighting, props, characters, shots; sets.json[set].shots lists exactly
//             the shots that use it; a sets.json entry no shot uses is an error. builder, lights[] and animations[] are
//             checked (tools/lib/sets_lib.mjs); every shot of a builder=sculta set needs camera.position and camera.target
//             (a Sculta glb carries no cameras).
// --manifest: a warning that names a shot id becomes an error unless stages.shots.note has a line "<id>: <warning> kept because ..."
//             (the reason a kept warning was accepted).
// Exit 1 on errors; warnings do not fail (except unexplained ones under --manifest).
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { builderOf, hasPlanCamera, planCameraFindings, setExtrasFindings } from './lib/sets_lib.mjs';

const argv = process.argv.slice(2);
const file = argv.find((a, i) => !a.startsWith('--') && !['--sets', '--manifest'].includes(argv[i - 1]));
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
let lastScene = 0, nDialogue = 0;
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
  for (const msg of planCameraFindings(s)) err(msg);
  if (!strList(s.characters ?? [])) err(`${id}: 'characters' must be a list of names`);
  else if (s.characters === undefined) err(`${id}: missing 'characters' (use [] for none)`);
  if (!strList(s.props ?? [])) err(`${id}: 'props' must be a list of names`);
  else if (s.props === undefined) err(`${id}: missing 'props' (use [] for none)`);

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
      for (const msg of setExtrasFindings(name, e)) err(msg);
      if (builderOf(e) === 'sculta') for (const sh of shots.filter((x) => x.set === name && !hasPlanCamera(x)))
        err(`${sh.id}: set "${name}" is built by sculta (no cameras in its glb), so the shot needs camera.position and camera.target`);
    }
    for (const name of Object.keys(table)) if (!bySet.has(name)) err(`sets.json lists "${name}" but no shot uses it (remove unused sets)`);
  }
} else warn(`no sets.json at ${setsFile} (the Blender stage needs it)`);

if (mi >= 0) {
  let note = '';
  try { note = JSON.parse(readFileSync(argv[mi + 1], 'utf8')).stages?.shots?.note || ''; } catch (e) { console.error(`--manifest ${argv[mi + 1]}: ${e.message}`); process.exit(2); }
  const explained = new Set([...note.matchAll(/(?:^|[\n;])\s*([A-Za-z0-9_]+):/g)].map((x) => x[1]));
  const ids = new Set(shots.map((s) => String(s.id)));
  for (let k = warnings.length - 1; k >= 0; k--) {
    const id = /^([A-Za-z0-9_]+)[ :]/.exec(warnings[k])?.[1];
    if (id && ids.has(id) && !explained.has(id)) { err(`${warnings[k]} [unexplained: add "${id}: <warning> kept because ..." to stages.shots.note]`); warnings.splice(k, 1); }
  }
}

console.log(`${film.title ?? '?'}: ${shots.length} shots, ${bySet.size} sets, ${nDialogue} dialogue lines (extended fields)`);
for (const w of warnings) console.log(`WARNING  ${w}`);
for (const e of errors) console.log(`ERROR    ${e}`);
console.log(`${errors.length} error(s), ${warnings.length} warning(s)`);
process.exit(errors.length ? 1 : 0);
