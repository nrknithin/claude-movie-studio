#!/usr/bin/env node
// Validates the project's EXTENDED shots.json fields (the cinecode fields are checked by
// vendor/cinecode/validate_shots.py, which ignores unknown keys). Zero dependencies.
//
//   node tools/validate_shots_ext.mjs films/<title>/direction/shots.json [--sets films/<title>/direction/sets.json]
//                                     [--manifest films/<title>/production-manifest.json]
//
// Per shot:   scene {number, slugline}, set (slug), camera_object "CAM_<id>", characters[], props[],
//             characters[] entries are a name, or a character model {name, at, action, look_at, line} (tools/lib/characters.mjs):
//             `at` and every `to` are MARK_<name> nodes of the set, each action clip is in assets/library/motions/ (or is
//             one of the model's own animations: a warning), action starts rise inside the shot, `line` is the id
//             "<shot>_<nn>" of one of the shot's dialogue lines spoken by that character, `look_at` is a mark, "camera"
//             or another character of the shot;
//             dialogue[{cue, line, start, end}]  (start/end = global frames inside the shot; any other key is an error:
//             delivery direction lives in the manifest audio.dialogue, not in shots.json)
// Cross-check (if sets.json sits next to shots.json or --sets is given): every shot's set exists in sets.json with
//             location, description, time_of_day, lighting, props, characters, shots; sets.json[set].shots lists exactly
//             the shots that use it; a sets.json entry no shot uses is an error.
// --manifest: a warning that names a shot id becomes an error unless stages.shots.note has a line "<id>: <warning> kept because ..."
//             (the reason a kept warning was accepted).
// Exit 1 on errors; warnings do not fail (except unexplained ones under --manifest).
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { CLIP_RE, MARK_RE, actionItems, charEntries, charNames, findClip, shotLines } from './lib/characters.mjs';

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
  const chars = s.characters ?? [];
  if (!Array.isArray(chars) || !chars.every((c) => (typeof c === 'string' && c.trim()) || (c && typeof c === 'object' && !Array.isArray(c) && typeof c.name === 'string' && c.name.trim())))
    err(`${id}: 'characters' must be a list of names or of {name, at, action, look_at, line} objects`);
  else if (s.characters === undefined) err(`${id}: missing 'characters' (use [] for none)`);
  else {
    const names = charNames(s), lines = shotLines(s);
    if (new Set(names.map((n) => n.toLowerCase())).size !== names.length) err(`${id}: a character is listed twice in 'characters'`);
    for (const e of charEntries(s)) {
      const w = `${id} character ${e.name}`;
      const extra = Object.keys(e).filter((k) => !['name', 'at', 'action', 'look_at', 'line'].includes(k));
      if (extra.length) err(`${w}: key(s) ${extra.map((k) => `'${k}'`).join(', ')} not allowed (only name, at, action, look_at, line)`);
      if (typeof e.at !== 'string' || !MARK_RE.test(e.at)) err(`${w}: 'at' must name a set mark node "MARK_<name>", got ${JSON.stringify(e.at)}`);
      const a = e.action;
      if (a !== undefined && typeof a !== 'string' && !(Array.isArray(a) && a.length && a.every((x) => x && typeof x === 'object'))) { err(`${w}: 'action' must be a clip name or a list of {clip, start, to, end}`); continue; }
      let prev = -Infinity;
      for (const [i, it] of actionItems(e, s).entries()) {
        const wi = `${w} action[${i}]`;
        if (typeof it.clip !== 'string' || !CLIP_RE.test(it.clip)) { err(`${wi}: 'clip' must be a motion clip name (lower case), got ${JSON.stringify(it.clip)}`); continue; }
        if (!findClip(it.clip)) warn(`${wi}: clip "${it.clip}" is not in assets/library/motions/ (fine only if ${e.name}'s own glb has an animation of that name)`);
        if (it.start == null) err(`${wi}: 'start' (global frame) is required for every item after the first`);
        else if (it.start < s.start || it.start >= s.end) err(`${wi}: start ${it.start} is outside the shot (${s.start}-${s.end})`);
        else if (it.start <= prev) err(`${wi}: start ${it.start} must come after the previous item (${prev})`);
        if (it.start != null) prev = it.start;
        if (it.to != null && !MARK_RE.test(String(it.to))) err(`${wi}: 'to' must name a set mark node "MARK_<name>", got ${JSON.stringify(it.to)}`);
        if (it.to != null && (it.move_end <= it.start || it.move_end > s.end)) err(`${wi}: the move to ${it.to} must end after it starts and inside the shot (end ${it.move_end})`);
        if (it.to == null && Array.isArray(a) && a[i].end != null) err(`${wi}: 'end' is only for items with 'to'`);
      }
      if (e.look_at != null && !(MARK_RE.test(String(e.look_at)) || e.look_at === 'camera' || names.some((n) => n === e.look_at && n !== e.name)))
        err(`${w}: 'look_at' must be a MARK_ node, "camera" or another character of this shot, got ${JSON.stringify(e.look_at)}`);
      if (e.line != null) {
        const d = lines.find((l) => l.id === e.line);
        if (!d) err(`${w}: line "${e.line}" is not a dialogue line of this shot (ids: ${lines.map((l) => l.id).join(', ') || 'none'})`);
        else if (String(d.cue).replace(/\s*\(.*\)$/, '').trim().toLowerCase() !== e.name.toLowerCase()) err(`${w}: line "${e.line}" is spoken by ${d.cue}, not ${e.name}`);
      }
    }
  }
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
    else if (Array.isArray(s.characters) && !charNames(s).some((c) => c.toLowerCase() === d.cue.replace(/\s*\(.*\)$/, '').trim().toLowerCase())) {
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
