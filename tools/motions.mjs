#!/usr/bin/env node
// motions.mjs - the motion clip library assets/library/motions/ and its licence records. Zero deps, no network.
// Usage: node tools/motions.mjs list [--json]
//        node tools/motions.mjs check
//        node tools/motions.mjs import <file.glb> --as <clip> --licence <id> --url <source url> --credit "<text>" [--loop] [--local]
// A clip is <clip>.glb (a skeleton with the standard bone names and one animation) plus <clip>.json:
//   { clip, file, loop, duration_s, licence, source_url, credit, redistribute }.
// Licence rule (same as sounds): CC0 and CC-BY are allowed; NC, ND, SA and Sampling+ are rejected. A clip whose licence
//   allows use in a film but not redistribution (redistribute: false) lives in assets/library/motions/local/, which is
//   git-ignored; it is still credited in the end credits. LICENSES.csv lists the clips that are in git.
// check: every clip has a readable record with licence, source_url and credit, an allowed licence, the right folder,
//   and a glb with an animation that moves at least one standard bone. Exit 1 on any finding.
// import: copies the glb (bones renamed to the standard names), writes its record and refreshes LICENSES.csv; refuses a
//   rejected licence, and a no-redistribution licence without --local.
// Exit: 0 ok, 1 findings or refused import, 2 usage.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { CLIP_RE, MOTION_DIR, MOTION_LOCAL_DIR, licenceVerdict } from './lib/characters.mjs';
import { canonicalBone, readGlb, writeGlb } from './lib/glb.mjs';
import { ROOT } from './lib/manifest_lib.mjs';

const argv = process.argv.slice(2), cmd = argv[0];
const USAGE = 'usage: node tools/motions.mjs list [--json] | check | import <file.glb> --as <clip> --licence <id> --url <url> --credit "<text>" [--loop] [--local]';
const opt = (k) => { const i = argv.indexOf(k); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : null; };
const die = (m, code = 1) => { console.error(m); process.exit(code); };

function clipInfo(file) {            // -> { animations, bones: [standard bones a channel targets], duration }
  const { gltf } = readGlb(file), nodes = gltf.nodes || [];
  const bones = new Set(), anims = gltf.animations || [];
  let dur = 0;
  for (const a of anims) for (const c of a.channels || []) {
    const b = canonicalBone(nodes[c.target?.node]?.name);
    if (b) bones.add(b);
    dur = Math.max(dur, gltf.accessors?.[a.samplers?.[c.sampler]?.input]?.max?.[0] ?? 0);
  }
  return { animations: anims.length, bones: [...bones], duration: +dur.toFixed(3) };
}
function library() {
  const out = [];
  for (const [dir, local] of [[MOTION_DIR, false], [MOTION_LOCAL_DIR, true]]) {
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir).filter((f) => f.endsWith('.glb')).sort()) {
      const clip = f.replace(/\.glb$/, ''), problems = [];
      let record = null, info = null;
      try { record = JSON.parse(readFileSync(join(dir, `${clip}.json`), 'utf8')); } catch { problems.push(`no readable licence record ${clip}.json`); }
      if (record) { const v = licenceVerdict(record, local); if (!v.ok) problems.push(v.why); }
      try { info = clipInfo(join(dir, f)); if (!info.animations) problems.push('the glb has no animation'); else if (!info.bones.length) problems.push('the animation moves no standard bone'); }
      catch (e) { problems.push(`unreadable glb: ${e.message}`); }
      if (!CLIP_RE.test(clip)) problems.push('clip names are lower case letters, digits, - and _');
      out.push({ clip, file: relative(ROOT, join(dir, f)).split('\\').join('/'), local, loop: !!record?.loop, duration_s: info?.duration ?? null,
        licence: record?.licence ?? null, source_url: record?.source_url ?? null, credit: record?.credit ?? null, bones: info?.bones.length ?? 0, problems });
    }
  }
  return out;
}
function writeCsv() {
  const q = (s) => (/[",\n]/.test(String(s)) ? `"${String(s).replace(/"/g, '""')}"` : String(s));
  const rows = library().filter((c) => !c.local).map((c) => [c.clip, `${c.clip}.glb`, c.licence, c.source_url, c.credit, 'yes'].map(q).join(','));
  writeFileSync(join(MOTION_DIR, 'LICENSES.csv'), ['clip,file,licence,source_url,credit,redistribute', ...rows].join('\n') + '\n');
}

if (cmd === 'list' || cmd === 'check') {
  const lib = library(), bad = lib.filter((c) => c.problems.length);
  if (argv.includes('--json')) console.log(JSON.stringify({ dir: 'assets/library/motions', clips: lib }, null, 2));
  else {
    console.log(`motion library: ${lib.length} clip(s) (${lib.filter((c) => c.local).length} local, not in git)`);
    for (const c of lib) console.log(`  ${c.clip.padEnd(8)} ${String(c.duration_s ?? '?').padStart(5)} s  ${c.loop ? 'loop' : 'once'}  ${String(c.licence ?? '-').padEnd(8)} ${c.local ? 'local ' : ''}${c.credit ?? ''}`);
    for (const c of bad) for (const p of c.problems) console.log(`ERROR  ${c.clip}: ${p}`);
    if (cmd === 'check') console.log(bad.length ? `${bad.length} clip(s) with problems` : 'OK');
  }
  process.exit(cmd === 'check' && bad.length ? 1 : 0);
} else if (cmd === 'import') {
  const src = argv[1] && !argv[1].startsWith('--') ? resolve(argv[1]) : null, clip = opt('--as');
  const record = { clip, file: `${clip}.glb`, loop: argv.includes('--loop'), licence: opt('--licence'), source_url: opt('--url'), credit: opt('--credit') };
  if (!src || !clip || !CLIP_RE.test(clip) || !record.licence || !record.source_url || !record.credit) die(USAGE, 2);
  const local = argv.includes('--local');
  if (local) record.redistribute = false;
  const v = licenceVerdict(record, local);
  if (!v.ok) die(`refused: ${v.why}${!local && /redistribution/.test(v.why) ? ' (pass --local)' : ''}`);
  let glb, info;
  try { glb = readGlb(src); info = clipInfo(src); } catch (e) { die(`${src}: ${e.message}`); }
  if (!info.animations || !info.bones.length) die(`refused: ${src} has no animation on a standard bone`);
  for (const n of glb.gltf.nodes || []) { const b = canonicalBone(n.name); if (b) n.name = b; }
  const dir = local ? MOTION_LOCAL_DIR : MOTION_DIR;
  mkdirSync(dir, { recursive: true });
  writeGlb(join(dir, `${clip}.glb`), glb.gltf, glb.bin);
  record.duration_s = info.duration; record.redistribute = v.redistribute;
  writeFileSync(join(dir, `${clip}.json`), JSON.stringify(record, null, 2) + '\n');
  writeCsv();
  console.log(`imported ${clip} (${info.duration} s, ${info.bones.length} standard bones, ${record.licence}) -> ${relative(ROOT, join(dir, `${clip}.glb`))}${local ? ' (local, not in git)' : ''}`);
} else die(USAGE, 2);
