#!/usr/bin/env node
// preproduction_check.mjs - the preproduction stage gate. Zero deps.
// Usage: node tools/preproduction_check.mjs films/<title> [--json] [--memory <MEMORY.md>]
// Checks (one finding per violation):
//   scenes     manifest scenes[] count, numbering (1..N) and sluglines equal the screenplay's
//   sets       every scene has a kebab-case set; one set per screenplay location (scenes sharing a location share the set)
//   time       every scene has time_of_day
//   breakdown  every character and prop screenplay/breakdown.md lists for a scene is in that scene's characters/assets
//   renderer   every renderer=blender scene has a row with a non-empty reason in the card's "## Renderer" table
//   card       direction/director-card.md exists, manifest direction.director_card points at it, and its Format row
//              "| Format | <fps> fps, <W>x<H> ..." matches manifest fps/width/height
//   look       the card has a "## Look" section with a fenced json look block (keys/ranges: tools/lib/look.mjs; required
//              exposure, contrast, grain, bloom, grade, scenes), its scenes.<n> overrides name manifest scenes, its LUTs exist,
//              and direction/look.json equals it (node tools/look.mjs films/<t>)
//   hdri       a set's optional sets.json `hdri` is a film-relative path to an existing .hdr file
//   sets.json  every scene set is in direction/sets.json and in manifest sets; no unused sets.json entry; every entry has
//              location, description, time_of_day, lighting, props, characters (shots is added in the shots stage)
//   builder    optional per set: builder blender|sculta (default blender), lights[], animations[] (shapes: tools/lib/sets_lib.mjs);
//              a set with builder sculta is refused while MEMORY.md (or --memory <file>) has no `sculta-spike: PASS`
//   style      when direction/style.json exists (tools/capture_style.mjs use): it matches styles/<name>.json, its look block is valid,
//              the card has a "| Style | <name> ..." row and the card's grade temperature stays within 0.5 of the style's
// Preproduction is marked done only after this exits 0.
// Exit: 0 clean, 1 findings, 2 usage (no film dir, no manifest, no assembled screenplay).
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { loadManifest, manifestPath } from './lib/manifest_lib.mjs';
import { lookFindings, lookSyncFinding } from './lib/look.mjs';
import { styleFindings } from './lib/style.mjs';
import { hasName, readBreakdown, readScenes, screenplayFile, parseSlugline } from './lib/screenplay.mjs';
import { MEMORY_FILE, builderOf, scultaSpikePassed, setExtrasFindings } from './lib/sets_lib.mjs';

const args = process.argv.slice(2);
const json = args.includes('--json');
const mi = args.indexOf('--memory');
const memoryFile = mi >= 0 ? resolve(args[mi + 1] || '') : MEMORY_FILE;
const pos = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--memory');
if (pos.length !== 1 || (mi >= 0 && !args[mi + 1]) || args.some((a) => a.startsWith('--') && !['--json', '--memory'].includes(a))) { console.error('Usage: node tools/preproduction_check.mjs films/<title> [--json] [--memory <MEMORY.md>]'); process.exit(2); }
const filmDir = resolve(pos[0]);
if (!existsSync(manifestPath(filmDir))) { console.error(`No manifest in ${filmDir} (run node tools/manifest.mjs init ${pos[0]})`); process.exit(2); }
const spFile = screenplayFile(filmDir);
if (!existsSync(spFile)) { console.error(`No assembled screenplay ${spFile} (run node tools/fountain_assemble.mjs first)`); process.exit(2); }

const m = loadManifest(filmDir);
const findings = [];
const add = (kind, msg) => findings.push({ kind, msg });
const SET_SLUG = /^[a-z0-9][a-z0-9-]*$/;
const CARD = 'direction/director-card.md';

// scenes vs screenplay
const sp = readScenes(spFile), scenes = m.scenes || [];
if (scenes.length !== sp.length) add('scenes', `manifest has ${scenes.length} scene(s), the screenplay has ${sp.length} (run node tools/scene_plan.mjs)`);
scenes.forEach((s, i) => { if (s.number !== i + 1) add('scenes', `scenes[${i}] is numbered ${s.number}, expected ${i + 1}`); });
for (const s of sp) {
  const r = scenes.find((x) => x.number === s.number);
  if (r && r.slugline !== s.slugline) add('scenes', `scene ${s.number}: slugline "${r.slugline}" differs from the screenplay "${s.slugline}"`);
}

// set per location, time of day
const byLoc = new Map();
for (const s of scenes) {
  if (!s.set) add('sets', `scene ${s.number}: no set`);
  else if (!SET_SLUG.test(s.set)) add('sets', `scene ${s.number}: set "${s.set}" is not kebab-case (a-z, 0-9, -)`);
  if (!s.time_of_day) add('time', `scene ${s.number}: no time_of_day`);
  const loc = parseSlugline(s.slugline || '').location;
  if (!byLoc.has(loc)) byLoc.set(loc, []);
  byLoc.get(loc).push(s);
}
for (const [loc, list] of byLoc) {
  const sets = [...new Set(list.map((s) => s.set))];
  if (sets.length > 1) add('sets', `location "${loc}" has ${sets.length} sets: ${list.map((s) => `scene ${s.number}=${s.set}`).join(', ')} (one set per location)`);
}

// breakdown coverage
const bd = readBreakdown(filmDir);
if (!bd) add('breakdown', 'screenplay/breakdown.md missing (run node tools/fountain_breakdown.mjs)');
else for (const s of scenes) {
  for (const c of bd.characters.get(s.number) || []) if (!hasName(s.characters, c)) add('breakdown', `scene ${s.number}: character "${c}" from breakdown.md is not in characters`);
  for (const p of bd.props.get(s.number) || []) if (!hasName(s.assets, p)) add('breakdown', `scene ${s.number}: prop "${p}" from breakdown.md is not in assets`);
}

// director card
const cardFile = join(filmDir, CARD);
const card = existsSync(cardFile) ? readFileSync(cardFile, 'utf8') : null;
if (!card) add('card', `director card ${CARD} missing`);
if (m.direction?.director_card !== CARD) add('card', `manifest direction.director_card is ${JSON.stringify(m.direction?.director_card ?? null)}, expected "${CARD}" (node tools/manifest.mjs set films/<t> direction.director_card ${CARD})`);
const reasons = new Map();
if (card) {
  const fmt = /^\|\s*Format\s*\|(.*)\|\s*$/mi.exec(card);
  const v = fmt && /(\d+)\s*fps,\s*(\d+)\s*x\s*(\d+)/i.exec(fmt[1]);
  if (!v) add('card', 'director card has no Format row "| Format | <fps> fps, <W>x<H> ..."');
  else {
    if (+v[1] !== m.fps) add('card', `director card fps ${v[1]} differs from manifest fps ${m.fps}`);
    if (+v[2] !== m.width || +v[3] !== m.height) add('card', `director card size ${v[2]}x${v[3]} differs from manifest ${m.width}x${m.height}`);
  }
  const sec = /^##\s+Renderer\s*$([\s\S]*?)(?=^##\s|(?![\s\S]))/mi.exec(card);
  for (const line of (sec?.[1] || '').split(/\r?\n/)) {
    const r = /^\|\s*(\d+)\s*\|\s*([^|]*?)\s*\|\s*([^|]*?)\s*\|\s*$/.exec(line);
    if (r) reasons.set(+r[1], { renderer: r[2].toLowerCase(), reason: r[3] });
  }
}
for (const s of scenes) if (s.renderer === 'blender') {
  const r = reasons.get(s.number);
  if (!r || !r.reason || /^<.*>$/.test(r.reason)) add('renderer', `scene ${s.number}: renderer blender has no reason in the director card's "## Renderer" table`);
  else if (r.renderer && r.renderer !== 'blender') add('renderer', `scene ${s.number}: card Renderer table says ${r.renderer}, manifest says blender`);
}

// look block -> look.json
if (card) {
  const lk = lookFindings(filmDir, scenes.map((s) => s.number));
  for (const f of lk.findings) add('look', f);
  if (!lk.findings.length) { const f = lookSyncFinding(filmDir, lk.look, pos[0]); if (f) add('look', f); }
}

// captured style (only when direction/style.json exists: the film follows styles/<name>.json; tools/capture_style.mjs)
for (const f of styleFindings(filmDir)) add('style', f);

// sets.json and manifest sets
const setsFile = join(filmDir, 'direction', 'sets.json');
let table = null;
if (!existsSync(setsFile)) add('sets.json', 'direction/sets.json missing');
else { try { const j = JSON.parse(readFileSync(setsFile, 'utf8')); table = j.sets ?? j; } catch (e) { add('sets.json', `direction/sets.json: ${e.message}`); } }
const used = new Set(scenes.map((s) => s.set).filter(Boolean));
for (const slug of used) {
  if (table && !table[slug]) add('sets.json', `set "${slug}" (scenes ${scenes.filter((s) => s.set === slug).map((s) => s.number).join(', ')}) is not in sets.json`);
  if (!m.sets?.[slug]) add('sets', `set "${slug}" is not in manifest sets (run node tools/scene_plan.mjs or manifest sync)`);
}
if (table) for (const [slug, e] of Object.entries(table)) {
  if (!used.has(slug)) add('sets.json', `set "${slug}" in sets.json is used by no scene (remove it)`);
  for (const k of ['location', 'description', 'time_of_day', 'lighting', 'props', 'characters']) if (!(k in (e || {})) || e[k] === '' || e[k] == null) add('sets.json', `sets.json "${slug}": missing '${k}'`);
  for (const msg of setExtrasFindings(slug, e)) add('builder', msg);
  if (builderOf(e) === 'sculta' && !scultaSpikePassed(memoryFile)) add('builder', `sets.json "${slug}": builder sculta is not enabled (no "sculta-spike: PASS" line in ${mi >= 0 ? args[mi + 1] : 'MEMORY.md'})`);
  if (e && e.hdri != null) {
    if (typeof e.hdri !== 'string' || !/\.hdr$/i.test(e.hdri) || e.hdri.includes('..') || /^([\\/]|[A-Za-z]:)/.test(e.hdri)) add('hdri', `sets.json "${slug}": hdri ${JSON.stringify(e.hdri)} must be a film-relative path to a .hdr file`);
    else if (!existsSync(join(filmDir, e.hdri))) add('hdri', `sets.json "${slug}": hdri file ${e.hdri} not found (node tools/polyhaven.mjs fetch hdri <id> --film ${pos[0]} --set ${slug})`);
  }
}

if (json) console.log(JSON.stringify({ film: pos[0], ok: !findings.length, findings }, null, 2));
else {
  console.log(`preproduction check: ${scenes.length} scene(s), ${used.size} set(s)`);
  for (const f of findings) console.log(`  [${f.kind}] ${f.msg}`);
  console.log(findings.length ? `${findings.length} finding(s)` : 'OK');
}
process.exit(findings.length ? 1 : 0);
