#!/usr/bin/env node
// sculta_build.mjs - build the sets that name `builder: "sculta"` in direction/sets.json with the Sculta CLI (an optional
// external program, GPL-3.0-or-later, never part of this repo) and check the result against the object-naming contract.
// Usage: node tools/sculta_build.mjs films/<title> [--set <slug>] [--recorded <dir>] [--record <dir>] [--memory <MEMORY.md>] [--json]
//
// Per set: reads the Sculta-Pipe script films/<title>/direction/sets/<set>.sculta, runs
//   <sculta> eval --strict --scene --unit m --out <glb> --json <script>
// and, when the contract holds, writes films/<title>/export/<set>.glb (the same output the Blender builder writes).
// Contract (same as glb-contract in MEMORY.md, minus cameras): a node PROP_<KEY> for every prop and CHR_<KEY> for every
// character the set lists in sets.json (KEY = letters/digits upper-cased, other runs -> "_"), every node sets.json
// animations[] moves, every part watertight (--strict), no camera nodes (cameras come from shots.json), at least one material.
// Sculta is Z-up and exports Y-up: (x, y, z) in the script is (x, z, -y) in the glb, in sets.json lights and in shots.json cameras.
//
// The CLI: env SCULTA_CLI = path of Sculta's bin/sculta.mjs (run with node) or of a `sculta` executable. Install it outside
//   the repo (e.g. `npm pack sculta-3d@0.4.6` and unpack; read it first). Only .glb is ever requested: Sculta's .blend export
//   starts a Blender binary, which this project forbids.
// --recorded <dir>  no CLI needed: use <dir>/<set>.glb when <dir>/<set>.json records the same script hash (fixtures and
//                   tests; a stale record exits 1). --record <dir> writes that pair after a live build.
// --memory <file>   the file that must hold `sculta-spike: PASS` (default MEMORY.md); without it nothing is built.
// Exit: 0 all built (or no sculta set), 1 a set failed (its export/<set>.glb is left as it was), 2 usage.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import './lib/env.mjs';
import { MEMORY_FILE, builderOf, glbHasNode, glbSummary, objKey, scultaSpikePassed } from './lib/sets_lib.mjs';

const argv = process.argv.slice(2);
const VALUED = ['--set', '--recorded', '--record', '--memory'];
const USAGE = 'Usage: node tools/sculta_build.mjs films/<title> [--set <slug>] [--recorded <dir>] [--record <dir>] [--memory <MEMORY.md>] [--json]';
const opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? (argv[i + 1] ?? '') : null; };
const pos = argv.filter((a, i) => !a.startsWith('--') && !VALUED.includes(argv[i - 1]));
if (pos.length !== 1 || argv.some((a) => a.startsWith('--') && a !== '--json' && !VALUED.includes(a)) || VALUED.some((k) => opt(k) === '')
  || (opt('--recorded') && opt('--record'))) { console.error(USAGE); process.exit(2); }
const filmDir = resolve(pos[0]), asJson = argv.includes('--json');
const setsFile = join(filmDir, 'direction', 'sets.json');
if (!existsSync(setsFile)) { console.error(`no ${setsFile}`); process.exit(2); }
const table = (() => { const j = JSON.parse(readFileSync(setsFile, 'utf8')); return j.sets ?? j; })();
const only = opt('--set'), recorded = opt('--recorded') && resolve(opt('--recorded')), record = opt('--record') && resolve(opt('--record'));
if (only && !table[only]) { console.error(`set "${only}" is not in sets.json`); process.exit(2); }
if (only && builderOf(table[only]) !== 'sculta') { console.error(`set "${only}" has builder ${builderOf(table[only])}, not sculta`); process.exit(2); }

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const scriptHash = (file) => sha256(readFileSync(file, 'utf8').replace(/\r\n/g, '\n'));   // the same on a CRLF checkout
const say = (s) => { if (!asJson) console.log(s); };
const slugs = Object.keys(table).filter((s) => builderOf(table[s]) === 'sculta' && (!only || s === only));
const results = [];
const finish = (code) => { if (asJson) console.log(JSON.stringify({ film: pos[0], ok: code === 0, sets: results }, null, 2)); process.exit(code); };
if (!slugs.length) { say('sculta build: no set names builder sculta'); finish(0); }

const memoryFile = opt('--memory') ? resolve(opt('--memory')) : MEMORY_FILE;
if (!scultaSpikePassed(memoryFile)) {
  for (const s of slugs) results.push({ set: s, ok: false, error: 'builder sculta is not enabled (no "sculta-spike: PASS" line in MEMORY.md)' });
  say(`sculta build: refused for ${slugs.join(', ')}: no "sculta-spike: PASS" line in ${opt('--memory') || 'MEMORY.md'}`);
  finish(1);
}

// the CLI (live builds only)
let cli = null, version = null;
if (!recorded) {
  const p = process.env.SCULTA_CLI?.trim();
  if (!p) { console.error('SCULTA_CLI is not set: point it at Sculta\'s bin/sculta.mjs (installed outside the repo), or pass --recorded <dir> for a fixture'); process.exit(1); }
  if (!existsSync(p)) { console.error(`SCULTA_CLI ${p} does not exist`); process.exit(1); }
  cli = /\.[cm]?js$/.test(p) ? [process.execPath, p] : [p];
  const v = spawnSync(cli[0], [...cli.slice(1), 'version'], { encoding: 'utf8' });
  version = /(\d+\.\d+\.\d+\S*)/.exec(v.stdout || '')?.[1] ?? null;
  if (v.status !== 0 || !version) { console.error(`SCULTA_CLI ${p} did not answer "version" (exit ${v.status})`); process.exit(1); }
}

for (const slug of slugs) {
  const entry = table[slug], script = join(filmDir, 'direction', 'sets', `${slug}.sculta`);
  const out = join(filmDir, 'export', `${slug}.glb`), tmp = join(filmDir, 'export', `.${slug}.building.glb`);
  const res = { set: slug, ok: false, builder: 'sculta', script: `direction/sets/${slug}.sculta`, glb: `export/${slug}.glb` };
  results.push(res);
  const failSet = (msg) => { res.error = msg; rmSync(tmp, { force: true }); say(`${slug}: FAILED: ${msg}`); };
  if (!existsSync(script)) { failSet(`missing ${res.script}`); continue; }
  mkdirSync(join(filmDir, 'export'), { recursive: true });
  res.script_sha256 = scriptHash(script);

  if (recorded) {
    const rg = join(recorded, `${slug}.glb`), rj = join(recorded, `${slug}.json`);
    if (!existsSync(rg) || !existsSync(rj)) { failSet(`no recorded build ${slug}.glb + ${slug}.json in ${opt('--recorded')}`); continue; }
    const rec = JSON.parse(readFileSync(rj, 'utf8'));
    if (rec.script_sha256 !== res.script_sha256) { failSet(`recorded build is stale: ${res.script} changed since it was recorded (rebuild with Sculta and --record)`); continue; }
    if (rec.glb_sha256 !== sha256(readFileSync(rg))) { failSet(`recorded ${slug}.glb does not match its record (glb_sha256)`); continue; }
    copyFileSync(rg, tmp);
    Object.assign(res, { source: 'recorded', sculta: rec.sculta ?? null, ms: rec.ms ?? null });
  } else {
    const t = Date.now();
    const r = spawnSync(cli[0], [...cli.slice(1), 'eval', '--strict', '--scene', '--unit', 'm', '--out', tmp, '--json', script], { encoding: 'utf8', maxBuffer: 64 << 20 });
    let obs = null; try { obs = JSON.parse((r.stdout || '').trim().split('\n').pop()); } catch { /* reported below */ }
    if (r.status !== 0 || !obs?.ok || !existsSync(tmp)) {
      const open = Object.entries(obs?.parts || {}).filter(([, p]) => p.watertight === false).map(([n]) => n);
      failSet(`sculta eval exit ${r.status}${open.length ? `: not watertight: ${open.join(', ')}` : ''}${obs?.error ? `: ${obs.error}` : ''}${r.stderr ? `: ${r.stderr.trim().split('\n').pop()}` : ''}`);
      continue;
    }
    Object.assign(res, { source: 'live', sculta: version, ms: Date.now() - t, parts: Object.keys(obs.parts || {}).length });
  }

  // contract
  let g; try { g = glbSummary(tmp); } catch (e) { failSet(`unreadable glb: ${e.message}`); continue; }
  const missing = [
    ...(entry.props || []).map((p) => `PROP_${objKey(p)}`), ...(entry.characters || []).map((c) => `CHR_${objKey(c)}`),
    ...(entry.animations || []).filter((a) => a?.path !== 'intensity').map((a) => a?.node),
  ].filter((n) => !glbHasNode(g.nodes, n));
  if (missing.length) { failSet(`glb lacks node(s) ${[...new Set(missing)].join(', ')} (name the Sculta parts exactly so)`); continue; }
  if (g.cameras.length) { failSet(`glb has camera node(s) ${g.cameras.join(', ')}: a Sculta set carries none`); continue; }
  if (!g.materials.length) { failSet('glb has no material (give every part a mat(...))'); continue; }
  renameSync(tmp, out);
  const glbBytes = readFileSync(out);
  Object.assign(res, { ok: true, bytes: statSync(out).size, nodes: g.nodes.length, materials: g.materials.length, glb_sha256: sha256(glbBytes) });
  if (record) {
    mkdirSync(record, { recursive: true });
    copyFileSync(out, join(record, `${slug}.glb`));
    writeFileSync(join(record, `${slug}.json`), JSON.stringify({ set: slug, sculta: version, script_sha256: res.script_sha256, glb_sha256: res.glb_sha256, ms: res.ms, nodes: g.nodes }, null, 2) + '\n');
  }
  say(`${slug}: ${res.source === 'recorded' ? `recorded Sculta ${res.sculta ?? '?'} build` : `built by Sculta ${version} in ${res.ms} ms`} -> ${res.glb} (${(res.bytes / 1024).toFixed(1)} KB, ${res.nodes} nodes, ${res.materials} materials)`);
}
const bad = results.filter((r) => !r.ok);
say(bad.length ? `sculta build: ${bad.length} of ${results.length} set(s) failed` : `sculta build: ${results.length} set(s) OK. Next: node tools/manifest.mjs sync ${pos[0]} && node tools/scene_continuity.mjs ${pos[0]}`);
finish(bad.length ? 1 : 0);
