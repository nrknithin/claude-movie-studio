#!/usr/bin/env node
// scene_plan.mjs - preproduction scene plan from the assembled screenplay. Zero deps.
// Usage: node tools/scene_plan.mjs films/<title>
// Reads:  screenplay/<id>.fountain (sluglines) and screenplay/breakdown.md (tools/fountain_breakdown.mjs: characters, props).
// Writes: manifest scenes[] - one record per screenplay scene, in screenplay order:
//           {number, slugline, set: kebab(location), time_of_day: lowercase time, renderer: 'three', assets, characters, status: 'planned'}
//         and manifest sets.<slug> = planned for every scene set that has no record yet.
// Kept on re-run (same scene number): renderer and status always; set and time_of_day while the slugline is unchanged;
//         assets/characters are the union of the earlier list and the breakdown. Relative times (LATER, CONTINUOUS, SAME ...)
//         inherit the previous scene's time_of_day.
// Exit: 0 ok, 1 error (no breakdown.md, no scenes), 2 usage (no film dir, no manifest, no assembled screenplay).
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadManifest, saveManifest, manifestPath } from './lib/manifest_lib.mjs';
import { RELATIVE_TIMES, hasName, kebab, readBreakdown, readScenes, screenplayFile } from './lib/screenplay.mjs';

const args = process.argv.slice(2);
if (args.length !== 1 || args[0].startsWith('--')) { console.error('Usage: node tools/scene_plan.mjs films/<title>'); process.exit(2); }
const filmDir = resolve(args[0]);
if (!existsSync(manifestPath(filmDir))) { console.error(`No manifest in ${filmDir} (run node tools/manifest.mjs init ${args[0]})`); process.exit(2); }
const spFile = screenplayFile(filmDir);
if (!existsSync(spFile)) { console.error(`No assembled screenplay ${spFile} (run node tools/fountain_assemble.mjs first)`); process.exit(2); }

const scenes = readScenes(spFile);
if (!scenes.length) { console.error(`ERROR no sluglines found in ${spFile}`); process.exit(1); }
const bd = readBreakdown(filmDir);
if (!bd) { console.error(`ERROR no screenplay/breakdown.md (run node tools/fountain_breakdown.mjs ${args[0]})`); process.exit(1); }

const m = loadManifest(filmDir);
const old = new Map((m.scenes || []).map((s) => [s.number, s]));
const union = (a, b) => { const out = [...(a || [])]; for (const x of b || []) if (!hasName(out, x)) out.push(x); return out; };
let prevTod = '';
m.scenes = scenes.map((sc) => {
  const o = old.get(sc.number) || {};
  const same = o.slugline === sc.slugline;
  if (o.slugline && !same) console.log(`scene ${sc.number}: slugline changed ("${o.slugline}" -> "${sc.slugline}"); set and time_of_day re-derived`);
  const rel = RELATIVE_TIMES.includes(sc.time.toUpperCase());
  const tod = (same && o.time_of_day) || (rel && prevTod) || sc.time.toLowerCase();
  prevTod = tod;
  return {
    number: sc.number, slugline: sc.slugline,
    set: (same && o.set) || kebab(sc.location) || null,
    time_of_day: tod,
    renderer: o.renderer || 'three',
    assets: union(o.assets, bd.props.get(sc.number)),
    characters: union(o.characters, bd.characters.get(sc.number)),
    status: o.status || 'planned',
  };
});
for (const n of old.keys()) if (n > scenes.length) console.log(`scene ${n}: no longer in the screenplay; record dropped`);
m.sets ||= {};
for (const s of m.scenes) if (s.set && !m.sets[s.set]) m.sets[s.set] = { blend: null, glb: null, status: 'planned', hash: null };
saveManifest(filmDir, m);
console.log(`scene plan: ${m.scenes.length} scene(s), set(s) ${[...new Set(m.scenes.map((s) => s.set))].join(', ')}`);
for (const s of m.scenes) console.log(`  ${s.number}  ${s.slugline}  set=${s.set}  time=${s.time_of_day}  renderer=${s.renderer}  chars=[${s.characters.join(', ')}]  assets=[${s.assets.join(', ')}]`);
