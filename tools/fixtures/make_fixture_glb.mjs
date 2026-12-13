#!/usr/bin/env node
// make_fixture_glb.mjs - writes a minimal test glb for one set of a shots.json (no Blender). Zero deps.
// Usage: node tools/fixtures/make_fixture_glb.mjs <shots.json> <set> <out.glb> [--omit CAM_S03,PROP_X] [--animate abs|slid]
//        [--lens 35:50] [--char-clip <seconds>] [--light-units three|spec]
// Contents: a 20x20 m ground mesh; one directional key light (KHR_lights_punctual); one static perspective camera node CAM_<id> per shot of that set (looking at the
// centre from a per-shot angle, yfov from camera.lens_mm, extras frame_start, frame_last, lens_mm_start, lens_mm_end);
// one empty node CHR_<KEY> per character and PROP_<KEY> per prop of the set's shots (KEY = obj_key: non-alphanumerics -> "_",
// upper case, like vendor/escapement/studio_live.py). --omit leaves out the named nodes (for missing-node tests).
// --animate abs : one animation CAM_<id>_action per camera, translation keyed over the shot at film time (start/fps .. (end-1)/fps),
//                 a push-in to 70 % of the distance (what Blender exports with slide_to_zero off).
// --animate slid: the same keys moved to start at 0 (what the exporter writes with slide_to_zero on; the player must reject it).
// --lens A:B    : extras lens_mm_start A, lens_mm_end B on every camera (a zoom; yfov from A).
// --char-clip S : every CHR_ node gets a visible 0.5 x 1.7 x 0.3 m box and an animation CHR_<KEY>_walk moving it 2 m along +X
//                 from 0 to S seconds (for the no-looping check: the pose must hold after S).
// Character model entries (characters[] objects, tools/lib/characters.mjs) get no CHR_ node: the set gets one empty node
// per mark they name (`at`, action `to`, a MARK_ `look_at`), 1.5 m apart on a line at z = 1, in order of first use.
// --light-units spec : the key light's intensity is written the way Blender's glTF exporter does by default (sun strength
//                 3 W/m2 x 683 = 2049 lux), i.e. NOT in three.js units: the frame overexposes until tools/glb_lights.mjs
//                 --convert fixes the glb. Default three: intensity 3.
// For fixtures and tests only: real sets come from the blender-build stage. Exit 0 ok, 1 nothing to write, 2 usage.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const argv = process.argv.slice(2);
const VALUED = ['--omit', '--animate', '--lens', '--char-clip', '--light-units'];
const USAGE = 'Usage: node tools/fixtures/make_fixture_glb.mjs <shots.json> <set> <out.glb> [--omit CAM_S03,PROP_X] [--animate abs|slid] [--lens 35:50] [--char-clip <seconds>] [--light-units three|spec]';
const pos = argv.filter((a, i) => !a.startsWith('--') && !VALUED.includes(argv[i - 1]));
const opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? (argv[i + 1] ?? '') : null; };
const bad = argv.some((a) => a.startsWith('--') && !VALUED.includes(a));
const animate = opt('--animate'), lensOpt = opt('--lens'), charClip = opt('--char-clip'), lightUnits = opt('--light-units') ?? 'three';
const lensPair = lensOpt == null ? null : lensOpt.split(':').map(Number);
if (bad || !['three', 'spec'].includes(lightUnits) || pos.length !== 3 || opt('--omit') === '' || (animate != null && !['abs', 'slid'].includes(animate))
  || (lensPair && (lensPair.length !== 2 || !lensPair.every((v) => v > 0))) || (charClip != null && !(+charClip > 0))) { console.error(USAGE); process.exit(2); }
const [shotsFile, setName, out] = pos;
const omit = new Set(opt('--omit') ? opt('--omit').split(',').map((s) => s.trim()).filter(Boolean) : []);
const film = JSON.parse(readFileSync(shotsFile, 'utf8'));
const FPS = film.fps || 24;
const shots = (film.shots || []).filter((s) => s.set === setName);
if (!shots.length) { console.error(`no shot uses set "${setName}"`); process.exit(1); }
const aspect = (film.width || 1920) / (film.height || 1080);
const objKey = (n) => String(n).replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').toUpperCase();

// ---- binary buffer: every accessor gets its own 4-byte aligned bufferView
const chunks = [], bufferViews = [], accessors = [];
let byteOffset = 0;
function addAccessor(typed, type, target, withBounds) {
  const b = Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength), pad = (4 - (b.length % 4)) % 4;
  chunks.push(b, Buffer.alloc(pad));
  bufferViews.push({ buffer: 0, byteOffset, byteLength: b.length, ...(target ? { target } : {}) });
  byteOffset += b.length + pad;
  const n = { SCALAR: 1, VEC3: 3, VEC4: 4 }[type], count = typed.length / n, acc = { bufferView: bufferViews.length - 1, componentType: typed instanceof Uint16Array ? 5123 : 5126, count, type };
  if (withBounds) {
    acc.min = Array.from({ length: n }, (_, k) => Math.min(...Array.from({ length: count }, (_, j) => typed[j * n + k])));
    acc.max = Array.from({ length: n }, (_, k) => Math.max(...Array.from({ length: count }, (_, j) => typed[j * n + k])));
  }
  accessors.push(acc);
  return accessors.length - 1;
}
// ground quad
const meshes = [{ name: 'Ground', primitives: [{ attributes: {
  POSITION: addAccessor(new Float32Array([-10, 0, -10, 10, 0, -10, 10, 0, 10, -10, 0, 10]), 'VEC3', 34962, true),
  NORMAL: addAccessor(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 'VEC3', 34962) },
  indices: addAccessor(new Uint16Array([0, 2, 1, 0, 3, 2]), 'SCALAR', 34963), material: 0 }] }];
const materials = [{ name: 'Ground', pbrMetallicRoughness: { baseColorFactor: [0.35, 0.36, 0.4, 1], metallicFactor: 0, roughnessFactor: 0.9 } }];
let bodyMesh = null;
if (charClip != null) {   // a box 0.5 x 1.7 x 0.3 m standing on the ground, flat normals (24 vertices)
  const [hx, hy, hz] = [0.25, 1.7, 0.15], P = [], N = [], I = [];
  const faces = [[[1, 0, 0], [[hx, 0, -hz], [hx, hy, -hz], [hx, hy, hz], [hx, 0, hz]]], [[-1, 0, 0], [[-hx, 0, hz], [-hx, hy, hz], [-hx, hy, -hz], [-hx, 0, -hz]]],
    [[0, 1, 0], [[-hx, hy, -hz], [-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz]]], [[0, -1, 0], [[-hx, 0, hz], [-hx, 0, -hz], [hx, 0, -hz], [hx, 0, hz]]],
    [[0, 0, 1], [[-hx, 0, hz], [hx, 0, hz], [hx, hy, hz], [-hx, hy, hz]]], [[0, 0, -1], [[hx, 0, -hz], [-hx, 0, -hz], [-hx, hy, -hz], [hx, hy, -hz]]]];
  faces.forEach(([n, vs], k) => { vs.forEach((v) => { P.push(...v); N.push(...n); }); I.push(4 * k, 4 * k + 1, 4 * k + 2, 4 * k, 4 * k + 2, 4 * k + 3); });
  materials.push({ name: 'Body', pbrMetallicRoughness: { baseColorFactor: [0.8, 0.35, 0.2, 1], metallicFactor: 0, roughnessFactor: 0.6 } });
  meshes.push({ name: 'Body', primitives: [{ attributes: { POSITION: addAccessor(new Float32Array(P), 'VEC3', 34962, true), NORMAL: addAccessor(new Float32Array(N), 'VEC3', 34962) },
    indices: addAccessor(new Uint16Array(I), 'SCALAR', 34963), material: 1 }] });
  bodyMesh = 1;
}
const animations = [];
function addTranslationAnim(name, node, times, values) {
  const input = addAccessor(new Float32Array(times), 'SCALAR', null, true), output = addAccessor(new Float32Array(values), 'VEC3');
  animations.push({ name, samplers: [{ input, output, interpolation: 'LINEAR' }], channels: [{ sampler: 0, target: { node, path: 'translation' } }] });
}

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
// a shot with camera_from borrows another shot's camera at render time (tools/lib/reframe.mjs): it gets no camera node here
const camShots = shots.filter((s) => s.camera_from === undefined);
camShots.forEach((s, i) => {
  const name = `CAM_${s.id}`;
  if (omit.has(name)) return;
  const lens = +s.camera?.lens_mm || 35, [l0, l1] = lensPair || [lens, lens];
  const a = (i - (camShots.length - 1) / 2) * 0.5, p = [Math.sin(a) * 6, 1.6, Math.cos(a) * 6];
  cameras.push({ type: 'perspective', perspective: { aspectRatio: aspect, yfov: 2 * Math.atan(18 / l0 / aspect), znear: 0.05, zfar: 300 } });
  nodes.push({ name, camera: cameras.length - 1, translation: p, rotation: lookQuat(p, [0, 1, 0]),
    extras: { frame_start: s.start, frame_last: s.end - 1, lens_mm_start: l0, lens_mm_end: l1 } });
  if (animate) {   // push-in along the view line, keyed on the first and last frame of the shot
    const off = animate === 'abs' ? 0 : s.start, q = [p[0] * 0.7, 1.6, p[2] * 0.7];
    addTranslationAnim(`${name}_action`, nodes.length - 1, [(s.start - off) / FPS, (s.end - 1 - off) / FPS], [...p, ...q]);
  }
});
const chars = [...new Set(shots.flatMap((s) => (s.characters || []).filter((c) => typeof c === 'string')))], props = [...new Set(shots.flatMap((s) => s.props || []))];
chars.forEach((c, i) => {
  const n = `CHR_${objKey(c)}`;
  if (omit.has(n)) return;
  const x = (i - (chars.length - 1) / 2) * 1.3;
  nodes.push({ name: n, translation: [x, 0, 0], ...(bodyMesh != null ? { mesh: bodyMesh } : {}) });
  if (charClip != null) addTranslationAnim(`${n}_walk`, nodes.length - 1, [0, +charClip], [x, 0, 0, x + 2, 0, 0]);
});
const marks = [...new Set(shots.flatMap((s) => (s.characters || []).filter((c) => c && typeof c === 'object').flatMap((c) => [c.at,
  ...(Array.isArray(c.action) ? c.action.map((a) => a?.to) : []), c.look_at]).filter((v) => /^MARK_/.test(v || ''))))];
marks.forEach((mk, i) => { if (!omit.has(mk)) nodes.push({ name: mk, translation: [(i - (marks.length - 1) / 2) * 1.5, 0, 1] }); });
props.forEach((p, i) => { const n = `PROP_${objKey(p)}`; if (!omit.has(n)) nodes.push({ name: n, translation: [(i - (props.length - 1) / 2) * 1.6, 0, -2] }); });

const gltf = {
  asset: { version: '2.0', generator: 'claude-movie-studio make_fixture_glb' },
  extensionsUsed: ['KHR_lights_punctual'],
  extensions: { KHR_lights_punctual: { lights: [{ name: 'Key', type: 'directional', color: [1, 0.95, 0.88], intensity: lightUnits === 'spec' ? 3 * 683 : 3 }] } },
  scene: 0, scenes: [{ name: setName, nodes: nodes.map((_, i) => i) }], nodes, cameras: cameras.length ? cameras : undefined,
  meshes, materials, animations: animations.length ? animations : undefined,
  buffers: [{ byteLength: byteOffset }], bufferViews, accessors,
};
const binPadded = Buffer.concat(chunks);
let json = Buffer.from(JSON.stringify(gltf));
json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
const header = Buffer.alloc(12), jh = Buffer.alloc(8), bh = Buffer.alloc(8);
header.write('glTF', 0); header.writeUInt32LE(2, 4); header.writeUInt32LE(12 + 8 + json.length + 8 + binPadded.length, 8);
jh.writeUInt32LE(json.length, 0); jh.write('JSON', 4); bh.writeUInt32LE(binPadded.length, 0); bh.write('BIN\0', 4);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, Buffer.concat([header, jh, json, bh, binPadded]));
console.log(`wrote ${out}: ${nodes.length} node(s) (${cameras.length} camera(s), ${chars.length} character(s), ${props.length} prop(s), ${marks.length} mark(s)), ${animations.length} animation(s)`
  + `${animate ? `, cameras ${animate}` : ''}${lensPair ? `, lens ${lensPair.join('->')} mm` : ''}${omit.size ? `, omitted ${[...omit].join(', ')}` : ''}`);
