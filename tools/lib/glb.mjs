// glb.mjs - read/write .glb files and check character rigs without three.js or Blender. Zero dependencies.
// Used by tools/glb_inspect.mjs (--rig), tools/rig.mjs and tools/characters.mjs.
import { readFileSync, writeFileSync } from 'node:fs';

// -> { gltf (parsed JSON chunk), bin (Buffer of the BIN chunk or null) }; throws on a file that is not a glTF 2 binary.
export function readGlb(file) {
  const b = readFileSync(file);
  if (b.length < 20 || b.toString('ascii', 0, 4) !== 'glTF') throw new Error('not a glb (magic)');
  if (b.readUInt32LE(4) !== 2) throw new Error(`glTF version ${b.readUInt32LE(4)}, expected 2`);
  let off = 12, gltf = null, bin = null;
  while (off + 8 <= b.length) {
    const len = b.readUInt32LE(off), type = b.toString('ascii', off + 4, off + 8);
    const data = b.subarray(off + 8, off + 8 + len);
    if (type === 'JSON') gltf = JSON.parse(data.toString('utf8'));
    else if (type === 'BIN\0') bin = data;
    off += 8 + len;
  }
  if (!gltf) throw new Error('no JSON chunk');
  return { gltf, bin };
}

export function writeGlb(file, gltf, bin) {
  let json = Buffer.from(JSON.stringify(gltf));
  json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
  const body = bin ? Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4)]) : null;
  const header = Buffer.alloc(12), jh = Buffer.alloc(8);
  header.write('glTF', 0); header.writeUInt32LE(2, 4);
  header.writeUInt32LE(12 + 8 + json.length + (body ? 8 + body.length : 0), 8);
  jh.writeUInt32LE(json.length, 0); jh.write('JSON', 4);
  const parts = [header, jh, json];
  if (body) { const bh = Buffer.alloc(8); bh.writeUInt32LE(body.length, 0); bh.write('BIN\0', 4); parts.push(bh, body); }
  writeFileSync(file, Buffer.concat(parts));
}

const COMPONENTS = { 5120: [1, 'readInt8'], 5121: [1, 'readUInt8'], 5122: [2, 'readInt16LE'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] };
const NORMAL = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
// Accessor -> array of rows (each a number[]); normalized integers are scaled to 0..1. Sparse accessors are not supported.
export function readAccessor(gltf, bin, index) {
  const acc = gltf.accessors?.[index];
  if (!acc) throw new Error(`accessor ${index} missing`);
  if (acc.sparse) throw new Error(`accessor ${index} is sparse (not supported)`);
  const bv = gltf.bufferViews?.[acc.bufferView];
  if (!bv || !bin) throw new Error(`accessor ${index} has no data in the BIN chunk`);
  const [size, fn] = COMPONENTS[acc.componentType] || [];
  if (!size) throw new Error(`accessor ${index}: component type ${acc.componentType}`);
  const w = WIDTH[acc.type], stride = bv.byteStride || size * w, start = (bv.byteOffset || 0) + (acc.byteOffset || 0);
  const k = acc.normalized && NORMAL[acc.componentType] ? 1 / NORMAL[acc.componentType] : 1;
  const rows = new Array(acc.count);
  for (let i = 0; i < acc.count; i++) {
    const row = new Array(w);
    for (let j = 0; j < w; j++) row[j] = bin[fn](start + i * stride + j * size) * k;
    rows[i] = row;
  }
  return rows;
}

// ---- standard humanoid skeleton (design decision 1: the Mixamo-style names) -----------------------------------------
export const REQUIRED_BONES = ['Hips', 'Spine', 'Neck', 'Head',
  'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot',
  'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand'];
export const OPTIONAL_BONES = ['Spine1', 'Spine2', 'LeftShoulder', 'RightShoulder', 'LeftToeBase', 'RightToeBase', 'Jaw'];
const STANDARD = new Map([...REQUIRED_BONES, ...OPTIONAL_BONES].map((n) => [n.toLowerCase(), n]));
// other common spellings -> standard name (keys: lower case, letters and digits only)
const ALIASES = {
  pelvis: 'Hips', hip: 'Hips', root: null, spine01: 'Spine', spine02: 'Spine1', spine03: 'Spine2', chest: 'Spine1', upperchest: 'Spine2',
  thighl: 'LeftUpLeg', thighr: 'RightUpLeg', leftthigh: 'LeftUpLeg', rightthigh: 'RightUpLeg', upperlegl: 'LeftUpLeg', upperlegr: 'RightUpLeg',
  leftupperleg: 'LeftUpLeg', rightupperleg: 'RightUpLeg', calfl: 'LeftLeg', calfr: 'RightLeg', shinl: 'LeftLeg', shinr: 'RightLeg',
  leftlowerleg: 'LeftLeg', rightlowerleg: 'RightLeg', lowerlegl: 'LeftLeg', lowerlegr: 'RightLeg', leftshin: 'LeftLeg', rightshin: 'RightLeg',
  footl: 'LeftFoot', footr: 'RightFoot', toel: 'LeftToeBase', toer: 'RightToeBase', lefttoes: 'LeftToeBase', righttoes: 'RightToeBase',
  claviclel: 'LeftShoulder', clavicler: 'RightShoulder', shoulderl: 'LeftShoulder', shoulderr: 'RightShoulder',
  upperarml: 'LeftArm', upperarmr: 'RightArm', leftupperarm: 'LeftArm', rightupperarm: 'RightArm',
  lowerarml: 'LeftForeArm', lowerarmr: 'RightForeArm', forearml: 'LeftForeArm', forearmr: 'RightForeArm', leftlowerarm: 'LeftForeArm', rightlowerarm: 'RightForeArm',
  handl: 'LeftHand', handr: 'RightHand', neck01: 'Neck', jawbone: 'Jaw',
};
// 'mixamorig:LeftUpLeg', 'mixamorig_Hips', 'thigh.L', 'upper_arm.R', 'Pelvis' ... -> standard name, or null when unknown.
export function canonicalBone(name) {
  const raw = String(name ?? '').replace(/^(?:mixamorig\d*|armature|rig|bip01|bip001|def)[:_. |-]*/i, '');
  const key = raw.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (STANDARD.has(key)) return STANDARD.get(key);
  return ALIASES[key] ?? null;
}

// Rig check (glb_inspect --rig). -> { ok, skins, joints, bones: [standard names found], missing_bones, optional_missing,
//   unskinned_primitives: [mesh names], unweighted_vertices, vertices, jaw, mouth_open, problems: [text] }
// A rig passes when: one skin exists; every REQUIRED_BONES name is a joint of a skin (exact standard name: run tools/rig.mjs
// to retarget other spellings first); every mesh drawn with a skin has JOINTS_0 + WEIGHTS_0; every vertex has a weight sum > 0.
export function rigReport(gltf, bin) {
  const nodes = gltf.nodes || [], skins = gltf.skins || [], problems = [];
  const jointNames = new Set(skins.flatMap((s) => (s.joints || []).map((j) => nodes[j]?.name ?? `#${j}`)));
  const missing = REQUIRED_BONES.filter((b) => !jointNames.has(b));
  if (!skins.length) problems.push('no skin (the model has no skeleton)');
  for (const b of missing) {
    const alias = [...jointNames].find((n) => canonicalBone(n) === b);
    problems.push(`missing bone ${b}${alias ? ` (found "${alias}": retarget with tools/rig.mjs --backend manual)` : ''}`);
  }
  let vertices = 0, unweighted = 0, mouthOpen = false;
  const unskinned = [];
  nodes.forEach((n, i) => {
    if (n.mesh == null) return;
    const mesh = gltf.meshes?.[n.mesh] || {}, label = mesh.name ?? n.name ?? `mesh#${n.mesh}`;
    if ((mesh.extras?.targetNames || []).some((t) => /^mouthopen$/i.test(t))) mouthOpen = true;
    if (n.skin == null) { if (skins.length) unskinned.push(label); return; }
    for (const p of mesh.primitives || []) {
      const count = gltf.accessors?.[p.attributes?.POSITION]?.count || 0;
      vertices += count;
      if (p.attributes?.JOINTS_0 == null || p.attributes?.WEIGHTS_0 == null) { unweighted += count; continue; }
      const sets = Object.keys(p.attributes).filter((k) => /^WEIGHTS_\d+$/.test(k)).map((k) => readAccessor(gltf, bin, p.attributes[k]));
      for (let v = 0; v < count; v++) { let sum = 0; for (const s of sets) for (const x of s[v]) sum += x; if (!(sum > 1e-6)) unweighted++; }
    }
  });
  if (skins.length && !vertices) problems.push('no mesh uses the skin');
  if (unweighted) problems.push(`${unweighted} of ${vertices} vertices have no skin weight`);
  if (unskinned.length) problems.push(`mesh without a skin: ${unskinned.join(', ')}`);
  return {
    ok: !problems.length, skins: skins.length, joints: jointNames.size,
    bones: [...REQUIRED_BONES, ...OPTIONAL_BONES].filter((b) => jointNames.has(b)), missing_bones: missing,
    optional_missing: OPTIONAL_BONES.filter((b) => !jointNames.has(b)),
    unskinned_primitives: unskinned, unweighted_vertices: unweighted, vertices,
    jaw: jointNames.has('Jaw'), mouth_open: mouthOpen, problems,
  };
}

// Renames skeleton nodes to the standard names (design decision 1). Mutates gltf. -> [[old, new], ...]
// Only nodes that are joints of a skin (or have no mesh/camera) are renamed; a standard name already in use is kept.
export function retargetBoneNames(gltf) {
  const nodes = gltf.nodes || [], joints = new Set((gltf.skins || []).flatMap((s) => s.joints || []));
  const taken = new Set(nodes.map((n) => n.name)), renamed = [];
  nodes.forEach((n, i) => {
    if (!joints.has(i) || n.name == null) return;
    const std = canonicalBone(n.name);
    if (!std || std === n.name || taken.has(std)) return;
    renamed.push([n.name, std]); taken.delete(n.name); taken.add(std); n.name = std;
  });
  return renamed;
}
