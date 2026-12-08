#!/usr/bin/env node
// make_fixture_glb.mjs - writes a minimal test glb for one set of a shots.json (no Blender). Zero deps.
// Usage: node tools/fixtures/make_fixture_glb.mjs <shots.json> <set> <out.glb> [--omit CAM_S03,PROP_X]
// Contents: a 20x20 m ground mesh; one directional key light (KHR_lights_punctual); one static perspective camera node CAM_<id> per shot of that set (looking at the
// centre from a per-shot angle, yfov from camera.lens_mm, extras frame_start, frame_last, lens_mm_start, lens_mm_end);
// one empty node CHR_<KEY> per character and PROP_<KEY> per prop of the set's shots (KEY = obj_key: non-alphanumerics -> "_",
// upper case, like vendor/escapement/studio_live.py). --omit leaves out the named nodes (for missing-node tests).
// For fixtures and tests only: real sets come from the blender-build stage. Exit 0 ok, 1 nothing to write, 2 usage.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const argv = process.argv.slice(2);
const pos = argv.filter((a, i) => !a.startsWith('--') && argv[i - 1] !== '--omit');
const oi = argv.indexOf('--omit');
if (pos.length !== 3 || (oi >= 0 && !argv[oi + 1])) { console.error('Usage: node tools/fixtures/make_fixture_glb.mjs <shots.json> <set> <out.glb> [--omit CAM_S03,PROP_X]'); process.exit(2); }
const [shotsFile, setName, out] = pos;
const omit = new Set(oi >= 0 ? argv[oi + 1].split(',').map((s) => s.trim()).filter(Boolean) : []);
const film = JSON.parse(readFileSync(shotsFile, 'utf8'));
const shots = (film.shots || []).filter((s) => s.set === setName);
if (!shots.length) { console.error(`no shot uses set "${setName}"`); process.exit(1); }
const aspect = (film.width || 1920) / (film.height || 1080);
const objKey = (n) => String(n).replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').toUpperCase();

// ---- binary buffer: ground quad (positions, normals, indices)
const posArr = new Float32Array([-10, 0, -10, 10, 0, -10, 10, 0, 10, -10, 0, 10]);
const nrmArr = new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]);
const idxArr = new Uint16Array([0, 2, 1, 0, 3, 2]);
const bin = Buffer.concat([Buffer.from(posArr.buffer), Buffer.from(nrmArr.buffer), Buffer.from(idxArr.buffer)]);
const binPadded = Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4)]);

// camera rotation: look from p at t (camera looks down its local -Z, +Y up)
function lookQuat(p, t) {
  const sub = (a, b) => a.map((v, i) => v - b[i]), nrm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const f = nrm(sub(t, p)), r = nrm(cross(f, [0, 1, 0])), u = cross(r, f), z = f.map((v) => -v);
  const [m00, m01, m02, m10, m11, m12, m20, m21, m22] = [r[0], u[0], z[0], r[1], u[1], z[1], r[2], u[2], z[2]];
  const tr = m00 + m11 + m22;
  let x, y, zq, w;
  if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; w = s / 4; x = (m21 - m12) / s; y = (m02 - m20) / s; zq = (m10 - m01) / s; }
  else if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; w = (m21 - m12) / s; x = s / 4; y = (m01 + m10) / s; zq = (m02 + m20) / s; }
  else if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; w = (m02 - m20) / s; x = (m01 + m10) / s; y = s / 4; zq = (m12 + m21) / s; }
  else { const s = Math.sqrt(1 + m22 - m00 - m11) * 2; w = (m10 - m01) / s; x = (m02 + m20) / s; y = (m12 + m21) / s; zq = s / 4; }
  return [x, y, zq, w];
}

const nodes = [{ name: 'Ground', mesh: 0 }, { name: 'Key', extensions: { KHR_lights_punctual: { light: 0 } }, translation: [4, 8, 4], rotation: lookQuat([4, 8, 4], [0, 0, 0]) }], cameras = [];
shots.forEach((s, i) => {
  const name = `CAM_${s.id}`;
  if (omit.has(name)) return;
  const lens = +s.camera?.lens_mm || 35;
  const a = (i - (shots.length - 1) / 2) * 0.5, p = [Math.sin(a) * 6, 1.6, Math.cos(a) * 6];
  cameras.push({ type: 'perspective', perspective: { aspectRatio: aspect, yfov: 2 * Math.atan(18 / lens / aspect), znear: 0.05, zfar: 300 } });
  nodes.push({ name, camera: cameras.length - 1, translation: p, rotation: lookQuat(p, [0, 1, 0]),
    extras: { frame_start: s.start, frame_last: s.end - 1, lens_mm_start: lens, lens_mm_end: lens } });
});
const chars = [...new Set(shots.flatMap((s) => s.characters || []))], props = [...new Set(shots.flatMap((s) => s.props || []))];
chars.forEach((c, i) => { const n = `CHR_${objKey(c)}`; if (!omit.has(n)) nodes.push({ name: n, translation: [(i - (chars.length - 1) / 2) * 1.3, 0, 0] }); });
props.forEach((p, i) => { const n = `PROP_${objKey(p)}`; if (!omit.has(n)) nodes.push({ name: n, translation: [(i - (props.length - 1) / 2) * 1.6, 0, -2] }); });

const gltf = {
  asset: { version: '2.0', generator: 'claude-movie-studio make_fixture_glb' },
  extensionsUsed: ['KHR_lights_punctual'],
  extensions: { KHR_lights_punctual: { lights: [{ name: 'Key', type: 'directional', color: [1, 0.95, 0.88], intensity: 3 }] } },
  scene: 0, scenes: [{ name: setName, nodes: nodes.map((_, i) => i) }], nodes, cameras: cameras.length ? cameras : undefined,
  meshes: [{ name: 'Ground', primitives: [{ attributes: { POSITION: 0, NORMAL: 1 }, indices: 2, material: 0 }] }],
  materials: [{ name: 'Ground', pbrMetallicRoughness: { baseColorFactor: [0.35, 0.36, 0.4, 1], metallicFactor: 0, roughnessFactor: 0.9 } }],
  buffers: [{ byteLength: binPadded.length }],
  bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: 48, target: 34962 }, { buffer: 0, byteOffset: 48, byteLength: 48, target: 34962 },
    { buffer: 0, byteOffset: 96, byteLength: 12, target: 34963 }],
  accessors: [{ bufferView: 0, componentType: 5126, count: 4, type: 'VEC3', min: [-10, 0, -10], max: [10, 0, 10] },
    { bufferView: 1, componentType: 5126, count: 4, type: 'VEC3' }, { bufferView: 2, componentType: 5123, count: 6, type: 'SCALAR' }],
};
let json = Buffer.from(JSON.stringify(gltf));
json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
const header = Buffer.alloc(12), jh = Buffer.alloc(8), bh = Buffer.alloc(8);
header.write('glTF', 0); header.writeUInt32LE(2, 4); header.writeUInt32LE(12 + 8 + json.length + 8 + binPadded.length, 8);
jh.writeUInt32LE(json.length, 0); jh.write('JSON', 4); bh.writeUInt32LE(binPadded.length, 0); bh.write('BIN\0', 4);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, Buffer.concat([header, jh, json, bh, binPadded]));
console.log(`wrote ${out}: ${nodes.length} node(s) (${cameras.length} camera(s), ${chars.length} character(s), ${props.length} prop(s))${omit.size ? `, omitted ${[...omit].join(', ')}` : ''}`);
