#!/usr/bin/env node
// make_character_glb.mjs - builds a small rigged humanoid glb and the procedural motion clips, with no Blender, no
// generator and no download. Zero deps. Everything it writes is this project's own work, released CC0-1.0.
// Usage: node tools/fixtures/make_character_glb.mjs <out.glb> [--prefix mixamorig:] [--omit-bone LeftUpLeg] [--unweighted] [--twist] [--morphs]
//        node tools/fixtures/make_character_glb.mjs --motions <dir>
// Character: a box figure 1.77 m tall in T-pose, facing +Z, feet on y = 0; one skinned mesh (vertex colours), one skin
//   with the 16 standard bones (tools/lib/glb.mjs REQUIRED_BONES) plus Jaw; every vertex weighted 1.0 to one bone.
//   --prefix P        bone names get the prefix P (e.g. "mixamorig:"), to test the retarget in tools/rig.mjs
//   --omit-bone B     leaves bone B out (its children and vertices go to its parent), to test glb_inspect --rig
//   --unweighted      the head vertices get weight 0, to test glb_inspect --rig
//   --morphs          adds morph targets mouthOpen, blink and expr_afraid (head vertices move) for the word-timed lip-sync tests
//   --twist           every bone gets a different rest rotation (its local axes are turned; the figure looks the same),
//                     like rigs from other tools: the player's retarget must give the same picture as without it
// --motions <dir>: writes <clip>.glb (the same skeleton without a mesh + one animation named <clip>, 30 keys per second,
//   rest pose = T-pose) and <clip>.json (licence record: clip, file, loop, duration_s, licence, source_url, credit,
//   redistribute) for idle, walk, run, sit, turn, look, fall, scared, reach, crouch, and LICENSES.csv.
//   These are simple procedural motions (sine swings and eased poses), meant as placeholders that keep the pipeline
//   testable offline; a captured clip with the same name and a licence record can replace any of them.
// Exit 0 ok, 2 usage.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { writeGlb } from '../lib/glb.mjs';

const argv = process.argv.slice(2);
const USAGE = 'Usage: node tools/fixtures/make_character_glb.mjs <out.glb> [--prefix <p>] [--omit-bone <Bone>] [--unweighted] [--twist] [--morphs]\n       node tools/fixtures/make_character_glb.mjs --motions <dir>';
const VALUED = ['--prefix', '--omit-bone', '--motions'];
const opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? (argv[i + 1] ?? '') : null; };
const pos = argv.filter((a, i) => !a.startsWith('--') && !VALUED.includes(argv[i - 1]));
const bad = argv.some((a) => a.startsWith('--') && !VALUED.includes(a) && !['--unweighted', '--twist', '--morphs'].includes(a)) || VALUED.some((k) => opt(k) === '');
const motionsDir = opt('--motions'), prefix = opt('--prefix') || '', omitBone = opt('--omit-bone'), unweighted = argv.includes('--unweighted'), twist = argv.includes('--twist'), morphs = argv.includes('--morphs');
if (bad || (motionsDir ? pos.length !== 0 : pos.length !== 1)) { console.error(USAGE); process.exit(2); }

// ---- skeleton: [name, parent, world rest position]
const BONES = [
  ['Hips', null, [0, 0.95, 0]], ['Spine', 'Hips', [0, 1.08, 0]], ['Neck', 'Spine', [0, 1.44, 0]], ['Head', 'Neck', [0, 1.54, 0]], ['Jaw', 'Head', [0, 1.57, -0.05]],
  ['LeftArm', 'Spine', [0.2, 1.38, 0]], ['LeftForeArm', 'LeftArm', [0.46, 1.38, 0]], ['LeftHand', 'LeftForeArm', [0.7, 1.38, 0]],
  ['RightArm', 'Spine', [-0.2, 1.38, 0]], ['RightForeArm', 'RightArm', [-0.46, 1.38, 0]], ['RightHand', 'RightForeArm', [-0.7, 1.38, 0]],
  ['LeftUpLeg', 'Hips', [0.1, 0.9, 0]], ['LeftLeg', 'LeftUpLeg', [0.1, 0.5, 0]], ['LeftFoot', 'LeftLeg', [0.1, 0.08, 0]],
  ['RightUpLeg', 'Hips', [-0.1, 0.9, 0]], ['RightLeg', 'RightUpLeg', [-0.1, 0.5, 0]], ['RightFoot', 'RightLeg', [-0.1, 0.08, 0]],
];
const SKIN = [0.86, 0.66, 0.52], SHIRT = [0.2, 0.42, 0.6], TROUSERS = [0.22, 0.22, 0.26], SHOE = [0.08, 0.08, 0.09], DARK = [0.45, 0.3, 0.24];
// boxes: [bone, centre, half size, colour]
const side = (s, L) => [
  [`${L}Arm`, [s * 0.33, 1.38, 0], [0.13, 0.045, 0.045], SHIRT], [`${L}ForeArm`, [s * 0.58, 1.38, 0], [0.12, 0.04, 0.04], SKIN],
  [`${L}Hand`, [s * 0.76, 1.38, 0], [0.06, 0.03, 0.045], SKIN], [`${L}UpLeg`, [s * 0.1, 0.7, 0], [0.075, 0.2, 0.08], TROUSERS],
  [`${L}Leg`, [s * 0.1, 0.29, 0], [0.065, 0.21, 0.07], TROUSERS], [`${L}Foot`, [s * 0.1, 0.04, 0.05], [0.06, 0.04, 0.13], SHOE]];
const BOXES = [
  ['Hips', [0, 0.93, 0], [0.17, 0.09, 0.1], TROUSERS], ['Spine', [0, 1.23, 0], [0.19, 0.21, 0.11], SHIRT], ['Neck', [0, 1.47, 0], [0.05, 0.04, 0.05], SKIN],
  ['Head', [0, 1.67, 0], [0.1, 0.1, 0.1], SKIN], ['Head', [0, 1.66, 0.115], [0.02, 0.03, 0.02], DARK], ['Jaw', [0, 1.535, 0.03], [0.085, 0.035, 0.085], SKIN],
  ...side(1, 'Left'), ...side(-1, 'Right')];

// ---- glb assembly helpers
function builder() {
  const chunks = [], bufferViews = [], accessors = [];
  let byteOffset = 0;
  const add = (typed, type, target, bounds) => {
    const b = Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength), pad = (4 - (b.length % 4)) % 4;
    chunks.push(b, Buffer.alloc(pad));
    bufferViews.push({ buffer: 0, byteOffset, byteLength: b.length, ...(target ? { target } : {}) });
    byteOffset += b.length + pad;
    const n = { SCALAR: 1, VEC3: 3, VEC4: 4, MAT4: 16 }[type], count = typed.length / n;
    const acc = { bufferView: bufferViews.length - 1, componentType: typed instanceof Uint16Array ? 5123 : 5126, count, type };
    if (bounds) {
      acc.min = Array.from({ length: n }, (_, k) => { let v = Infinity; for (let j = 0; j < count; j++) v = Math.min(v, typed[j * n + k]); return v; });
      acc.max = Array.from({ length: n }, (_, k) => { let v = -Infinity; for (let j = 0; j < count; j++) v = Math.max(v, typed[j * n + k]); return v; });
    }
    accessors.push(acc);
    return accessors.length - 1;
  };
  return { add, finish: (gltf) => ({ gltf: { ...gltf, buffers: [{ byteLength: byteOffset }], bufferViews, accessors }, bin: Buffer.concat(chunks) }) };
}
// rot (optional): Map(bone -> world rest rotation quaternion); translations and rotations are then local to the parent
function skeletonNodes(bones, pre, rot = null) {
  const index = new Map(bones.map((b, i) => [b[0], i])), world = new Map(bones.map((b) => [b[0], b[2]]));
  return bones.map(([name, parent, p]) => {
    const pp = parent ? world.get(parent) : [0, 0, 0], pq = rot && parent ? rot.get(parent) : [0, 0, 0, 1];
    const children = bones.filter((b) => b[1] === name).map((b) => index.get(b[0]));
    const t = vrot(qinv(pq), p.map((v, k) => v - pp[k])).map((v) => +v.toFixed(6));
    return { name: pre + name, translation: t, ...(rot ? { rotation: qmul(qinv(pq), rot.get(name)).map((v) => +v.toFixed(7)) } : {}), ...(children.length ? { children } : {}) };
  });
}
function qmul(a, b) {   // rotation b first, then a
  return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
}
function qinv(q) { return [-q[0], -q[1], -q[2], q[3]]; }
function vrot(q, v) { const r = qmul(qmul(q, [v[0], v[1], v[2], 0]), qinv(q)); return [r[0], r[1], r[2]]; }
function qmat(q) {      // column-major 3x3 of a unit quaternion
  const [x, y, z, w] = q;
  return [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)];
}

// ---- character
function writeCharacter(out) {
  let bones = BONES, boxes = BOXES;
  if (omitBone) {
    const gone = BONES.find((b) => b[0] === omitBone);
    if (!gone || !gone[1]) { console.error(`--omit-bone: no such non-root bone "${omitBone}"`); process.exit(2); }
    bones = BONES.filter((b) => b !== gone).map((b) => (b[1] === omitBone ? [b[0], gone[1], b[2]] : b));
    boxes = BOXES.map((b) => (b[0] === omitBone ? [gone[1], b[1], b[2], b[3]] : b));
  }
  const bi = new Map(bones.map((b, i) => [b[0], i]));
  const P = [], N = [], C = [], J = [], Wt = [], I = [];
  const FACES = [[[1, 0, 0], [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]]], [[-1, 0, 0], [[-1, -1, 1], [-1, 1, 1], [-1, 1, -1], [-1, -1, -1]]],
    [[0, 1, 0], [[-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1]]], [[0, -1, 0], [[-1, -1, 1], [-1, -1, -1], [1, -1, -1], [1, -1, 1]]],
    [[0, 0, 1], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]], [[0, 0, -1], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]]];
  for (const [bone, c, h, col] of boxes) for (const [n, vs] of FACES) {
    const base = P.length / 3;
    for (const v of vs) {
      P.push(c[0] + v[0] * h[0], c[1] + v[1] * h[1], c[2] + v[2] * h[2]); N.push(...n); C.push(...col);
      J.push(bi.get(bone), 0, 0, 0); Wt.push(unweighted && bone === 'Head' ? 0 : 1, 0, 0, 0);
    }
    I.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  // --twist: a different rest rotation per bone (angle 0.5-1.3 rad about an axis that changes with the bone index)
  const rot = twist ? new Map(bones.map(([name], i) => { const ax = [Math.sin(i * 1.7), Math.cos(i * 2.3), Math.sin(i * 0.9 + 1)], l = Math.hypot(...ax), a = 0.5 + 0.05 * i, s = Math.sin(a / 2) / l;
    return [name, [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(a / 2)]]; })) : null;
  const b = builder(), nodes = skeletonNodes(bones, prefix, rot);
  const ibm = new Float32Array(bones.length * 16);
  bones.forEach(([name, , p], i) => {     // inverse bind = inverse of the bone's world rest matrix: [R^T | -R^T p]
    const m = qmat(qinv(rot ? rot.get(name) : [0, 0, 0, 1])), t = vrot(qinv(rot ? rot.get(name) : [0, 0, 0, 1]), p).map((v) => -v);
    ibm.set([m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, t[0], t[1], t[2], 1], i * 16);
  });
  const mesh = { name: 'Body', primitives: [{ attributes: {
    POSITION: b.add(new Float32Array(P), 'VEC3', 34962, true), NORMAL: b.add(new Float32Array(N), 'VEC3', 34962), COLOR_0: b.add(new Float32Array(C), 'VEC3', 34962),
    JOINTS_0: b.add(new Uint16Array(J), 'VEC4', 34962), WEIGHTS_0: b.add(new Float32Array(Wt), 'VEC4', 34962) },
    indices: b.add(new Uint16Array(I), 'SCALAR', 34963), material: 0 }] };
  if (morphs) {                      // three small head morph targets; real models bring their own (extras.targetNames, as exporters write them)
    const names = ['mouthOpen', 'blink', 'expr_afraid'];
    mesh.extras = { targetNames: names };
    mesh.weights = names.map(() => 0);
    mesh.primitives[0].targets = names.map((n, k) => ({ POSITION: b.add(new Float32Array(P.map((v, i) => (i % 3 === 1 && v > 1.6 ? [-0.02, 0.01, 0.015][k] : 0))), 'VEC3', null, true) }));
  }
  nodes.push({ name: 'Body', mesh: 0, skin: 0 });
  const { gltf, bin } = b.finish({
    asset: { version: '2.0', generator: 'claude-movie-studio make_character_glb', copyright: 'CC0-1.0' },
    scene: 0, scenes: [{ name: 'Character', nodes: [0, nodes.length - 1] }], nodes, meshes: [mesh],
    materials: [{ name: 'Body', pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 0.75 } }],
    skins: [{ name: 'Rig', skeleton: 0, joints: bones.map((_, i) => i), inverseBindMatrices: b.add(ibm, 'MAT4') }],
  });
  mkdirSync(dirname(out), { recursive: true });
  writeGlb(out, gltf, bin);
  console.log(`wrote ${out}: ${bones.length} bone(s)${prefix ? ` (prefix "${prefix}")` : ''}, ${P.length / 3} vertices${omitBone ? `, without ${omitBone}` : ''}${unweighted ? ', head unweighted' : ''}${twist ? ', twisted bone axes' : ''}`);
}

// ---- motion clips
const qx = (a) => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)], qy = (a) => [0, Math.sin(a / 2), 0, Math.cos(a / 2)], qz = (a) => [0, 0, Math.sin(a / 2), Math.cos(a / 2)];
const mul = (a, b) => [   // rotation b first, then a
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const smooth = (p) => { const x = Math.min(1, Math.max(0, p)); return x * x * (3 - 2 * x); };
// arms hang down from the T-pose; swing > 0 moves the arm backward, bend > 0 folds the forearm forward
const arms = (swingL, swingR, bendL, bendR) => ({ LeftArm: mul(qx(swingL), qz(-1.35)), RightArm: mul(qx(swingR), qz(1.35)), LeftForeArm: qy(-bendL), RightForeArm: qy(bendR) });
const TAU = 2 * Math.PI;
// name -> { dur (s), loop, pose(t) -> { <Bone>: quaternion, hips: [dx, dy, dz] } }
const CLIPS = {
  idle: { dur: 2, loop: true, pose: (t) => { const w = Math.sin(TAU * t / 2); return { ...arms(0.03 * w, 0.03 * w, 0.15, 0.15), Spine: qx(0.015 * w), Head: qy(0.06 * w), hips: [0, 0.004 * w, 0] }; } },
  walk: { dur: 1, loop: true, pose: (t) => { const p = TAU * t, s = Math.sin(p), c = Math.cos(p); return { ...arms(0.35 * s, -0.35 * s, 0.25, 0.25),
    LeftUpLeg: qx(-0.45 * s), RightUpLeg: qx(0.45 * s), LeftLeg: qx(0.55 * Math.max(0, c)), RightLeg: qx(0.55 * Math.max(0, -c)), Spine: qy(-0.06 * s), hips: [0, -0.015 + 0.015 * Math.cos(2 * p), 0] }; } },
  run: { dur: 0.6, loop: true, pose: (t) => { const p = TAU * t / 0.6, s = Math.sin(p), c = Math.cos(p); return { ...arms(0.7 * s, -0.7 * s, 1.3, 1.3),
    LeftUpLeg: qx(-0.8 * s), RightUpLeg: qx(0.8 * s), LeftLeg: qx(1.1 * Math.max(0, c)), RightLeg: qx(1.1 * Math.max(0, -c)), Spine: qx(0.18), hips: [0, -0.03 + 0.03 * Math.cos(2 * p), 0] }; } },
  sit: { dur: 1, loop: false, pose: (t) => { const e = smooth(t); return { ...arms(-0.3 * e, -0.3 * e, 0.15 + 0.45 * e, 0.15 + 0.45 * e),
    LeftUpLeg: qx(-1.5 * e), RightUpLeg: qx(-1.5 * e), LeftLeg: qx(1.5 * e), RightLeg: qx(1.5 * e), hips: [0, -0.42 * e, -0.15 * e] }; } },
  crouch: { dur: 0.8, loop: false, pose: (t) => { const e = smooth(t / 0.8); return { ...arms(-0.5 * e, -0.5 * e, 0.15 + 0.75 * e, 0.15 + 0.75 * e),
    LeftUpLeg: qx(-1.7 * e), RightUpLeg: qx(-1.7 * e), LeftLeg: qx(2.1 * e), RightLeg: qx(2.1 * e), LeftFoot: qx(-0.4 * e), RightFoot: qx(-0.4 * e),
    Spine: qx(0.45 * e), Head: qx(-0.3 * e), hips: [0, -0.38 * e, 0] }; } },
  turn: { dur: 1, loop: false, pose: (t) => ({ ...arms(0, 0, 0.15, 0.15), Hips: qy((Math.PI / 2) * smooth(t)), hips: [0, 0, 0] }) },
  look: { dur: 1.2, loop: false, pose: (t) => { const e = smooth(t / 1.2); return { ...arms(0, 0, 0.15, 0.15), Head: qy(0.6 * e), Neck: qy(0.25 * e), hips: [0, 0, 0] }; } },
  fall: { dur: 1.2, loop: false, pose: (t) => { const e = Math.min(1, t / 1.2) ** 2; return { ...arms(-1.6 * e, -1.6 * e, 0.15 + 0.15 * e, 0.15 + 0.15 * e),
    Hips: qx(1.45 * e), LeftUpLeg: qx(-0.2 * e), RightUpLeg: qx(-0.2 * e), hips: [0, -0.78 * e, 0.3 * e] }; } },
  scared: { dur: 1, loop: true, pose: (t) => { const tr = 0.03 * Math.sin(TAU * 6 * t); return { ...arms(-1 + tr, -1 - tr, 1.9, 1.9),
    Spine: qx(-0.18 + tr), Head: qx(0.1), LeftUpLeg: qx(-0.15), RightUpLeg: qx(-0.15), LeftLeg: qx(0.3), RightLeg: qx(0.3), hips: [0, -0.03, 0] }; } },
  reach: { dur: 1, loop: false, pose: (t) => { const e = smooth(t); return { ...arms(0, -1.4 * e, 0.15, 0.15), Spine: qx(0.12 * e), hips: [0, 0, 0] }; } },
};
const SOURCE = 'https://github.com/nrknithin/claude-movie-studio/blob/main/tools/fixtures/make_character_glb.mjs';

function writeMotions(dir) {
  mkdirSync(dir, { recursive: true });
  const rows = ['clip,file,licence,source_url,credit,redistribute'];
  for (const [name, def] of Object.entries(CLIPS)) {
    const n = Math.round(def.dur * 30), times = Array.from({ length: n + 1 }, (_, k) => k / 30), poses = times.map((t) => def.pose(t));
    const b = builder(), nodes = skeletonNodes(BONES, ''), input = b.add(new Float32Array(times), 'SCALAR', null, true);
    const samplers = [], channels = [];
    const track = (node, path, values, type) => { samplers.push({ input, output: b.add(new Float32Array(values), type), interpolation: 'LINEAR' }); channels.push({ sampler: samplers.length - 1, target: { node, path } }); };
    BONES.forEach(([bone], i) => { if (poses[0][bone]) track(i, 'rotation', poses.flatMap((p) => p[bone]), 'VEC4'); });
    track(0, 'translation', poses.flatMap((p) => BONES[0][2].map((v, k) => v + p.hips[k])), 'VEC3');
    const { gltf, bin } = b.finish({ asset: { version: '2.0', generator: 'claude-movie-studio make_character_glb', copyright: 'CC0-1.0' },
      scene: 0, scenes: [{ name: name, nodes: [0] }], nodes, animations: [{ name, samplers, channels }] });
    writeGlb(join(dir, `${name}.glb`), gltf, bin);
    const rec = { clip: name, file: `${name}.glb`, loop: def.loop, duration_s: def.dur, licence: 'CC0-1.0', source_url: SOURCE,
      credit: `Motion "${name}": procedural clip, claude-movie-studio (CC0)`, redistribute: true,
      note: 'procedural placeholder motion (tools/fixtures/make_character_glb.mjs --motions); a captured clip with a licence record can replace it' };
    writeFileSync(join(dir, `${name}.json`), JSON.stringify(rec, null, 2) + '\n');
    rows.push([name, rec.file, rec.licence, rec.source_url, rec.credit, 'yes'].map((v) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(','));
  }
  writeFileSync(join(dir, 'LICENSES.csv'), [rows[0], ...rows.slice(1).sort()].join('\n') + '\n');   // same layout as tools/motions.mjs import
  console.log(`wrote ${Object.keys(CLIPS).length} motion clip(s) to ${dir}: ${Object.keys(CLIPS).join(', ')}`);
}

if (motionsDir) writeMotions(motionsDir); else writeCharacter(pos[0]);
