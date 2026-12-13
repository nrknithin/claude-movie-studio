// characters.mjs - shared rules of the character pipeline (shots.json characters[], motion library, lip-sync inputs).
// Zero dependencies; imports nothing from manifest_lib.mjs (which imports this file for the inputs hash).
//
// shots.json characters[] entries (per shot):
//   "Mara"                                   a name: the character is a CHR_<KEY> node of the set glb (as before)
//   { "name": "Mara", "at": "MARK_door",     a character model: export/characters/<slug>.glb placed on the set's mark node
//     "action": "idle"                       one motion clip for the whole shot, or a sequence:
//            or [ { "clip": "walk", "start": 96, "to": "MARK_gate", "end": 130 }, { "clip": "idle", "start": 130 } ],
//     "look_at": "MARK_gate" | "camera" | "<other character name>",      optional: turns the head
//     "line": "S03_01",                     optional: the dialogue line this character speaks (drives the jaw)
//     "expression": "calm",                  optional word-timed lip sync (tools/lib/lipsync.mjs): the expression from the start,
//     "expressions": [{ "word": 3, "name": "afraid" }],   changes at a 1-based word of the line (started 0.1 s before it),
//     "looks": [{ "word": 5, "target": "camera" }] }      and look targets (MARK_ node, "camera" or another character)
//   Action items: `start`/`end` are global frames inside the shot (like dialogue); `start` defaults to the shot start (first
//   item) and must rise; an item runs until the next one starts. `to` walks the character in a straight line to that mark
//   between `start` and `end` (default: until the next item or the shot end). Clips cross-fade over BLEND_S seconds.
//   Line ids: "<shot id>_<nn>", nn = 1-based index in the shot's dialogue[], two digits (the prefix of the line's WAV name).
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const MOTION_DIR = join(ROOT, 'assets', 'library', 'motions');
export const MOTION_LOCAL_DIR = join(MOTION_DIR, 'local');
export const MARK_RE = /^MARK_[A-Za-z0-9_]+$/;
export const CLIP_RE = /^[a-z0-9][a-z0-9_-]*$/;
export const BLEND_S = 0.2;
export const LIPSYNC_FPS = 30;

export const charName = (c) => (typeof c === 'string' ? c : c && typeof c === 'object' ? c.name : undefined);
export const charNames = (shot) => (shot.characters || []).map(charName).filter((n) => typeof n === 'string' && n.trim());
export const charEntries = (shot) => (shot.characters || []).filter((c) => c && typeof c === 'object');
export const charSlug = (n) => String(n).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const charGlbRel = (name) => `export/characters/${charSlug(name)}.glb`;
export const lineId = (shotId, n) => `${shotId}_${String(n).padStart(2, '0')}`;
export const shotLines = (shot) => (shot.dialogue || []).map((d, i) => ({ id: lineId(shot.id, i + 1), ...d }));

// -> [{ clip, start, end, to|null, move_end }] with defaults filled in; never throws (validate_shots_ext reports bad input)
export function actionItems(entry, shot) {
  const a = entry?.action;
  const raw = typeof a === 'string' ? [{ clip: a }] : Array.isArray(a) ? a.filter((x) => x && typeof x === 'object') : [];
  const items = raw.map((x, i) => ({ clip: x.clip, start: Number.isInteger(x.start) ? x.start : i === 0 ? shot.start : null, to: x.to ?? null, end: Number.isInteger(x.end) ? x.end : null }));
  items.forEach((it, i) => {
    const next = items[i + 1]?.start ?? shot.end;
    it.move_end = it.end ?? next;       // when a `to` move arrives
    it.end = next;                      // when the clip hands over to the next item
  });
  return items;
}
export const marksOf = (entry, shot) => [...new Set([entry.at, ...actionItems(entry, shot).map((i) => i.to), MARK_RE.test(entry.look_at || '') ? entry.look_at : null, ...(Array.isArray(entry.looks) ? entry.looks.map((l) => (MARK_RE.test(l?.target || '') ? l.target : null)) : [])].filter(Boolean))];

// motion clip lookup: assets/library/motions/<clip>.glb, then .../local/<clip>.glb (git-ignored: no-redistribution licences)
export function findClip(clip) {
  for (const [dir, local] of [[MOTION_DIR, false], [MOTION_LOCAL_DIR, true]]) {
    const file = join(dir, `${clip}.glb`);
    if (!existsSync(file)) continue;
    let record = null;
    try { record = JSON.parse(readFileSync(join(dir, `${clip}.json`), 'utf8')); } catch { /* reported by tools/motions.mjs check */ }
    return { clip, file, local, record };
  }
  return null;
}
// CC0 and CC-BY may be redistributed; NC / ND / SA / Sampling+ are rejected like sounds; anything else (a store or site
// licence) is usable only when its record says so and, unless it allows redistribution, only from local/.
export function licenceVerdict(record, local) {
  const l = String(record?.licence || '').trim();
  if (!l) return { ok: false, why: 'no licence recorded' };
  if (/(^|[^a-z])(nc|nd|sa)([^a-z]|$)|noncommercial|noderiv|sharealike|sampling/i.test(l)) return { ok: false, why: `licence "${l}" is not allowed (NC, ND, SA and Sampling+ are rejected)` };
  const open = /^(cc0|cc[- ]?by)([- ]|$)|public domain/i.test(l);
  const redistribute = record.redistribute ?? open;
  if (!redistribute && !local) return { ok: false, why: `licence "${l}" does not allow redistribution: keep the clip in assets/library/motions/local/ (git-ignored)` };
  for (const k of ['source_url', 'credit']) if (!String(record[k] || '').trim()) return { ok: false, why: `no ${k} recorded` };
  return { ok: true, redistribute: !!redistribute };
}

const sha = (b) => createHash('sha256').update(b).digest('hex').slice(0, 16);
const hashFile = (f) => (existsSync(f) ? sha(readFileSync(f)) : 'none');
export function loadLipsync(filmDir) {
  try { return JSON.parse(readFileSync(join(filmDir, 'direction', 'lipsync.json'), 'utf8')).lines || {}; } catch { return {}; }
}
// Seeded blinks of direction/lipsync.json ({ <character>: { times: [film seconds], dur_s } }); {} for a file written before them.
// Cached per file and modification time: the manifest sync asks once per shot.
const blinkCache = new Map();
export function loadBlinks(filmDir) {
  const f = join(filmDir, 'direction', 'lipsync.json');
  try {
    const t = statSync(f).mtimeMs, hit = blinkCache.get(f);
    if (hit && hit.t === t) return hit.v;
    const v = JSON.parse(readFileSync(f, 'utf8')).blinks || {};
    blinkCache.set(f, { t, v }); return v;
  } catch { return {}; }
}
// What a shot's character models add to its inputs hash (design decision 5): the character glbs, the motion clip files
// and the lip-sync envelopes of the lines its characters speak. null when the shot has no character model entries, so
// shots without them keep the hash they had before the character pipeline existed.
// the blinks that fall inside a shot's frames (film seconds), or null when there is none
const blinkWindow = (b, shot) => { const fps = b.film_fps || 24, hit = (b.times || []).filter((t) => t + (b.dur_s || 0) >= shot.start / fps && t < shot.end / fps); return hit.length ? sha(JSON.stringify(hit)) : null; };
export function charInputs(filmDir, shot, lipsync = loadLipsync(filmDir), blinks = loadBlinks(filmDir)) {
  const entries = charEntries(shot);
  if (!entries.length) return null;
  return entries.map((e) => ({
    name: e.name, glb: hashFile(join(filmDir, charGlbRel(e.name))),
    clips: Object.fromEntries([...new Set(actionItems(e, shot).map((i) => i.clip).filter(Boolean))].sort().map((c) => [c, hashFile(findClip(c)?.file || '')])),
    lip: e.line && lipsync[e.line] ? sha(JSON.stringify(lipsync[e.line])) : null,
    // the blinks inside this shot's time window; the key is absent when there is none, so hashes stay as they were
    ...(blinks[e.name] && blinkWindow(blinks[e.name], shot) ? { blink: blinkWindow(blinks[e.name], shot) } : {}),
  }));
}
