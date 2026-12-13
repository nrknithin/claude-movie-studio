#!/usr/bin/env node
// glb_lights.mjs - light units of the set glbs: report, convert to three.js units, record in sets.json. Zero deps, no Blender.
// Usage: node tools/glb_lights.mjs films/<title> [--set <slug>] [--convert] [--force] [--json]
//
// Why: Blender's glTF exporter writes KHR_lights_punctual intensities in photometric units by default
// (export_import_convert_lighting_mode SPEC): sun strength (W/m2) x 683 = lux, point/spot watts x 683 / (4 pi) = candela.
// three.js uses those numbers as they are, so a sun of strength 3 arrives as intensity 2049 and the frame is white.
// The player's scale is Blender's "COMPAT" (unitless) mode: sun = strength, point/spot = W / (4 pi). SPEC -> COMPAT is one
// factor for every light type: 1/683 (measured with bpy 5.3.0: sun 3 -> 2049 | 3; point 1000 W -> 54351.4 | 79.577).
//
//   default    for every films/<t>/export/<set>.glb (or --set): list the lights, say whether they look unconverted, and
//              record sets.json sets.<set>.light_units { convention: "three", factor, source, lights }.
//              Exit 1 when a glb looks unconverted (not marked, and a directional light >= 100 or a point/spot >= 4000).
//   --convert  multiply every light intensity of the glbs that look unconverted by 1/683 (--force: of every unmarked glb),
//              mark the glb (root extras.studio_light_units = { convention: "three", factor }) and record the factor.
//              A marked glb is never converted twice.
// Preferred at export (blender-build): S.export_set_glb(SET, path, export_import_convert_lighting_mode="COMPAT"), then run
// this tool without --convert to record factor 1 ("exported in three.js units"). After a conversion the glb hash changes,
// so the set's clips go stale. Proof that a set is exposed correctly: node tools/render.mjs films/<t> --check-exposure.
// Exit: 0 ok, 1 a glb looks unconverted (without --convert), 2 usage or no glb.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const argv = process.argv.slice(2);
const VALUED = ['--set'];
const pos = argv.filter((a, i) => !a.startsWith('--') && !VALUED.includes(argv[i - 1]));
const flag = (n) => argv.includes(`--${n}`);
const only = argv.includes('--set') ? argv[argv.indexOf('--set') + 1] : null;
if (pos.length !== 1 || argv.some((a) => a.startsWith('--') && !['--set', '--convert', '--force', '--json'].includes(a)) || (argv.includes('--set') && !only)) {
  console.error('Usage: node tools/glb_lights.mjs films/<title> [--set <slug>] [--convert] [--force] [--json]'); process.exit(2);
}
const filmDir = resolve(pos[0]), exportDir = join(filmDir, 'export');
const SPEC_TO_THREE = 1 / 683;
const SUN_LIMIT = 100, POINT_LIMIT = 4000;

function readGlb(file) {
  const b = readFileSync(file);
  if (b.readUInt32LE(0) !== 0x46546c67) throw new Error(`${file} is not a GLB`);
  const jlen = b.readUInt32LE(12);
  if (b.readUInt32LE(16) !== 0x4e4f534a) throw new Error(`${file}: first chunk is not JSON`);
  return { doc: JSON.parse(b.subarray(20, 20 + jlen).toString('utf8')), rest: b.subarray(20 + jlen) };
}
function writeGlb(file, doc, rest) {
  let json = Buffer.from(JSON.stringify(doc));
  json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
  const head = Buffer.alloc(20);
  head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + json.length + rest.length, 8);
  head.writeUInt32LE(json.length, 12); head.write('JSON', 16);
  writeFileSync(file, Buffer.concat([head, json, rest]));
}

const slugs = (existsSync(exportDir) ? readdirSync(exportDir).filter((f) => f.endsWith('.glb')).map((f) => f.replace(/\.glb$/, '')) : []).filter((s) => !only || s === only).sort();
if (!slugs.length) { console.error(only ? `no ${join(pos[0], 'export', only + '.glb')}` : `no set glb in ${join(pos[0], 'export')}`); process.exit(2); }

const setsFile = join(filmDir, 'direction', 'sets.json');
const setsDoc = existsSync(setsFile) ? JSON.parse(readFileSync(setsFile, 'utf8')) : null;
const table = setsDoc ? (setsDoc.sets ?? setsDoc) : null;
const out = [];
let setsChanged = false;
for (const slug of slugs) {
  const file = join(exportDir, `${slug}.glb`);
  const { doc, rest } = readGlb(file);
  const lights = doc.extensions?.KHR_lights_punctual?.lights || [];
  const mark = doc.extras?.studio_light_units || null;
  const hot = lights.filter((l) => (l.intensity ?? 1) >= (l.type === 'directional' ? SUN_LIMIT : POINT_LIMIT));
  let state = mark ? 'converted' : hot.length ? 'unconverted' : 'ok', factor = mark?.factor ?? 1;
  if (flag('convert') && !mark && lights.length && (hot.length || flag('force'))) {
    for (const l of lights) l.intensity = +((l.intensity ?? 1) * SPEC_TO_THREE).toPrecision(7);
    factor = +SPEC_TO_THREE.toPrecision(7);
    doc.extras = { ...(doc.extras || {}), studio_light_units: { convention: 'three', factor, from: 'KHR_lights_punctual photometric (Blender SPEC)' } };
    writeGlb(file, doc, rest);
    state = 'converted now';
  }
  const rec = { set: slug, state, factor, lights: lights.map((l) => ({ name: l.name ?? null, type: l.type, intensity: +(+(l.intensity ?? 1)).toPrecision(6) })) };
  out.push(rec);
  if (table?.[slug] && state !== 'unconverted') {
    const lu = { convention: 'three', factor, source: state === 'ok' ? 'as exported (Blender COMPAT lighting mode, or no photometric lights)' : 'converted from Blender SPEC units (x 1/683) by tools/glb_lights.mjs', lights: rec.lights.length };
    if (JSON.stringify(table[slug].light_units) !== JSON.stringify(lu)) { table[slug].light_units = lu; setsChanged = true; }
  }
}
if (setsChanged) writeFileSync(setsFile, JSON.stringify(setsDoc, null, 2) + '\n');
const bad = out.filter((r) => r.state === 'unconverted');
if (flag('json')) console.log(JSON.stringify({ film: pos[0], ok: !bad.length, sets: out }, null, 2));
else {
  for (const r of out) console.log(`${r.set}: ${r.lights.length} light(s) ${r.lights.map((l) => `${l.name || l.type} ${l.type} ${l.intensity}`).join(', ') || '-'} -> ${r.state}${r.state.startsWith('converted') ? ` (factor ${r.factor})` : ''}`);
  console.log(bad.length ? `${bad.length} set(s) look unconverted (Blender watt-based glTF units): re-export with export_import_convert_lighting_mode="COMPAT" or run with --convert` : `light units: ${out.length} set(s) OK${setsChanged ? ', sets.json light_units updated' : ''}`);
}
process.exit(bad.length ? 1 : 0);
