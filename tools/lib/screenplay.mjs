// Screenplay helpers shared by tools/scene_plan.mjs and tools/preproduction_check.mjs. Zero dependencies.
// Scene detection follows tools/fountain_breakdown.mjs (same heading rules), so scene numbers agree with breakdown.md.
import { existsSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';

export const TIMES = ['DAY', 'NIGHT', 'DAWN', 'DUSK', 'MORNING', 'AFTERNOON', 'EVENING', 'SUNRISE', 'SUNSET', 'CONTINUOUS', 'LATER', 'MOMENTS LATER', 'SAME', 'SAME TIME', 'DAYBREAK', 'MIDNIGHT'];
// Relative times say "when" only relative to the previous scene; scene_plan inherits the previous scene's time_of_day for them.
export const RELATIVE_TIMES = ['CONTINUOUS', 'LATER', 'MOMENTS LATER', 'SAME', 'SAME TIME'];
const HEAD_START = /^(INT\.?\/EXT|EXT\.?\/INT|INT|EXT|EST|I\/E)(\.|\s|$)/i;
const HEAD_PREFIX = /^(INT\.?\/EXT\.?|EXT\.?\/INT\.?|I\/E\.?|INT\.?|EXT\.?|EST\.?)\s+/i;
const TIME_HEAD = new RegExp(' - (?:' + TIMES.join('|') + ')(?: .*)?$');

export const kebab = (s) => String(s).toLowerCase().replace(/['‘’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
export const norm = (s) => String(s).toUpperCase().replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();

export const screenplayFile = (filmDir) => join(filmDir, 'screenplay', `${basename(filmDir)}.fountain`);

// Splits a slugline into {location, time}. location = text between the INT./EXT. prefix and the trailing " - <TIME>" (all
// other " - " parts stay, e.g. "LIGHTHOUSE - LAMP ROOM"); time = the trailing time word(s) or '' when there is none.
export function parseSlugline(slugline) {
  const parts = slugline.replace(HEAD_PREFIX, '').split(/\s+-\s+/).map((s) => s.trim()).filter(Boolean);
  let time = '';
  const last = parts.at(-1)?.toUpperCase();
  if (parts.length > 1 && TIMES.some((x) => last === x || last.startsWith(x + ' '))) time = parts.pop();
  return { location: norm(parts.join(' - ')), time };
}

// Returns [{number, slugline, location, time}] in screenplay order (numbers from 1).
export function readScenes(file) {
  const raw = readFileSync(file, 'utf8').replace(/^﻿/, '').replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ''));
  const lines = raw.replace(/\[\[[\s\S]*?\]\]/g, (m) => m.replace(/[^\n]/g, '')).split(/\r?\n/);
  const scenes = [];
  let i = 0, prevBlank = true;
  if (/^(Title|Credit|Author|Authors|Source|Draft date|Date|Contact|Copyright|Notes):/i.test(lines[0] || '')) while (i < lines.length && lines[i].trim() !== '') i++;
  for (; i < lines.length; i++) {
    const t = lines[i].trim();
    if (t === '') { prevBlank = true; continue; }
    const wasBlank = prevBlank; prevBlank = false;
    if (/^(#+\s|=\s|~)/.test(t) || /^={3,}$/.test(t)) continue;
    const forced = t.startsWith('.') && !t.startsWith('..');
    if (forced || (wasBlank && (HEAD_START.test(t) || (t === t.toUpperCase() && TIME_HEAD.test(t))))) {
      const slugline = (forced ? t.slice(1) : t).replace(/\s*#[^#]+#\s*$/, '').trim();
      scenes.push({ number: scenes.length + 1, slugline, ...parseSlugline(slugline) });
    }
  }
  return scenes;
}

// Reads screenplay/breakdown.md (tools/fountain_breakdown.mjs) -> { characters: Map<scene, [name]>, props: Map<scene, [name]> }.
// Prop cells look like "letter (PROP_LETTER)"; the node name in brackets is dropped.
export function readBreakdown(filmDir) {
  const f = join(filmDir, 'screenplay', 'breakdown.md');
  if (!existsSync(f)) return null;
  const out = { characters: new Map(), props: new Map() };
  let section = null;
  for (const line of readFileSync(f, 'utf8').split(/\r?\n/)) {
    const h = /^##\s+(.+?)\s*$/.exec(line);
    if (h) { section = h[1].toLowerCase(); continue; }
    const map = section === 'characters' ? out.characters : section === 'props' ? out.props : null;
    const row = /^\|\s*([^|]+?)\s*\|\s*([0-9,\s]+?)\s*\|\s*$/.exec(line);
    if (!map || !row) continue;
    const name = row[1].replace(/\s*\(PROP_[A-Z0-9_]+\)\s*$/, '').trim();
    for (const n of row[2].split(',').map((x) => +x.trim()).filter(Boolean)) {
      if (!map.has(n)) map.set(n, []);
      if (!map.get(n).includes(name)) map.get(n).push(name);
    }
  }
  return out;
}

export const hasName = (list, name) => (list || []).some((x) => String(x).toLowerCase() === String(name).toLowerCase());

// Dialogue blocks in screenplay order: [{scene, cue, text, id, at, reel}]. cue = character name without extensions ((V.O.), (O.S.),
// (CONT'D) ...), "@" and the dual-dialogue "^"; text = the dialogue lines without parentheticals, whitespace collapsed;
// id = the line id of a `[[line: <id>]]` note on the cue line (language screenplays, tools/lib/lang.mjs), else null; at = cue line number.
const TRANSITION = /^(?:[A-Z ]+ TO:|FADE (?:IN|OUT)\.?|FADE TO BLACK\.?|THE END\.?|FADE IN:)$/;
export const cueName = (s) => String(s).replace(/^@/, '').replace(/\s*\^$/, '').replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
export const collapse = (s) => String(s).replace(/\s+/g, ' ').trim();
// A dialogue block or action paragraph that carries a note [[reel: part 1]] (or [[reel: part 1,2]]) on any of its lines is
// reel-only: it is left out of the full cut. Such blocks come back with reel: [part numbers] (else reel: null).
export const REEL_NOTE = /\[\[\s*reel\s*:\s*parts?\s+(\d+(?:\s*,\s*\d+)*)\s*\]\]/i;
export const reelParts = (rawLine) => { const m = REEL_NOTE.exec(rawLine || ''); return m ? m[1].split(',').map((x) => +x.trim()) : null; };
export function readDialogue(file) {
  const raw = readFileSync(file, 'utf8').replace(/^﻿/, '').replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ''));
  const rawLines = raw.split(/\r?\n/);                                  // notes intact, same line numbers as `lines`
  const ids = rawLines.map((l) => /\[\[\s*line:\s*([^\]\s]+)\s*\]\]/i.exec(l)?.[1] ?? null);
  const lines = raw.replace(/\[\[[\s\S]*?\]\]/g, (m) => m.replace(/[^\n]/g, '')).split(/\r?\n/);
  const out = [];
  let i = 0, prevBlank = true, scene = 0, cur = null;
  if (/^(Title|Credit|Author|Authors|Source|Draft date|Date|Contact|Copyright|Notes):/i.test(lines[0] || '')) while (i < lines.length && lines[i].trim() !== '') i++;
  const close = () => { if (cur && cur.parts.length) out.push({ scene: cur.scene, cue: cur.cue, text: collapse(cur.parts.join(' ')), id: cur.id, at: cur.at, reel: cur.reel }); cur = null; };
  for (; i < lines.length; i++) {
    const t = lines[i].trim();
    if (t === '') { close(); prevBlank = true; continue; }
    const wasBlank = prevBlank; prevBlank = false;
    if (cur) { cur.reel ||= reelParts(rawLines[i]); if (!/^\(.*\)$/.test(t)) cur.parts.push(t.replace(/^~\s*/, '')); continue; }
    if (/^(#+\s|=\s)/.test(t) || /^={3,}$/.test(t)) continue;
    const forced = t.startsWith('.') && !t.startsWith('..');
    if (forced || (wasBlank && (HEAD_START.test(t) || (t === t.toUpperCase() && TIME_HEAD.test(t))))) { scene++; continue; }
    if (TRANSITION.test(t) || (t.startsWith('>') && !t.endsWith('<'))) continue;
    const next = (lines[i + 1] || '').trim();
    if (wasBlank && next !== '' && (t.startsWith('@') || (t === t.toUpperCase() && /[A-Z]/.test(t) && !/^[!>]/.test(t)))) cur = { scene: scene || 1, cue: cueName(t), parts: [], id: ids[i], at: i + 1, reel: reelParts(rawLines[i]) };
  }
  close();
  return out;
}
