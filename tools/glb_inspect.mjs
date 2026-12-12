#!/usr/bin/env node
// glb_inspect.mjs - print what a .glb holds, for checking a Blender set export without Blender or three.js. Zero deps.
// Usage: node tools/glb_inspect.mjs <file.glb> [--json] [--rig]
// Prints: nodes (name, kind camera/mesh/light/empty, parent, extras), cameras (lens in mm from yfov + aspect, 36 mm sensor),
// lights, materials, and per animation every channel with its target node, path and the min/max key time (s) of its sampler input.
// --rig: character rig check (tools/lib/glb.mjs rigReport): the 16 standard humanoid bones (Hips, Spine, Neck, Head,
//   Left/Right UpLeg, Leg, Foot, Arm, ForeArm, Hand) must be joints of a skin under exactly those names, every skinned mesh
//   needs JOINTS_0 + WEIGHTS_0 and every vertex a weight sum > 0. Prints "RIG OK" or one line per problem
//   ("missing bone LeftUpLeg", "12 of 600 vertices have no skin weight"); with --json the report gets a `rig` object.
// Exit 0 ok, 1 not a readable glb or (with --rig) a failed rig check, 2 usage.
import { readGlb, rigReport } from './lib/glb.mjs';

const argv = process.argv.slice(2);
const json = argv.includes('--json'), wantRig = argv.includes('--rig'), files = argv.filter((a) => !a.startsWith('--'));
if (files.length !== 1 || argv.some((a) => a.startsWith('--') && !['--json', '--rig'].includes(a))) { console.error('usage: node tools/glb_inspect.mjs <file.glb> [--json] [--rig]'); process.exit(2); }

// min/max of a SCALAR float accessor: accessor bounds when present, else read from the BIN chunk
function timeRange(gltf, bin, ai) {
  const acc = gltf.accessors?.[ai];
  if (!acc) return [null, null];
  if (acc.min && acc.max) return [acc.min[0], acc.max[0]];
  const bv = gltf.bufferViews?.[acc.bufferView];
  if (!bv || !bin || acc.componentType !== 5126) return [null, null];
  const start = (bv.byteOffset || 0) + (acc.byteOffset || 0), stride = bv.byteStride || 4;
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < acc.count; i++) { const v = bin.readFloatLE(start + i * stride); lo = Math.min(lo, v); hi = Math.max(hi, v); }
  return acc.count ? [lo, hi] : [null, null];
}

let glb;
try { glb = readGlb(files[0]); } catch (e) { console.error(`${files[0]}: ${e.message}`); process.exit(1); }
const { gltf, bin } = glb;
const nodesIn = gltf.nodes || [], parent = new Map();
nodesIn.forEach((n, i) => (n.children || []).forEach((c) => parent.set(c, i)));
const lightsDef = gltf.extensions?.KHR_lights_punctual?.lights || [];
const lensOf = (cam) => {
  const p = cam?.perspective;
  if (!p) return null;
  const a = p.aspectRatio || 16 / 9, half = Math.tan(p.yfov / 2) * (a >= 1 ? a : 1);
  return +(18 / half).toFixed(2);
};

const nodes = nodesIn.map((n, i) => {
  const light = n.extensions?.KHR_lights_punctual?.light;
  const kind = n.camera != null ? 'camera' : n.mesh != null ? 'mesh' : light != null ? 'light' : 'empty';
  return {
    index: i, name: n.name ?? `#${i}`, kind,
    parent: parent.has(i) ? (nodesIn[parent.get(i)].name ?? `#${parent.get(i)}`) : null,
    ...(n.camera != null ? { lens_mm: lensOf(gltf.cameras?.[n.camera]) } : {}),
    ...(light != null ? { light: lightsDef[light]?.type ?? null } : {}),
    extras: n.extras ?? null,
  };
});
const animations = (gltf.animations || []).map((a, i) => {
  const channels = (a.channels || []).map((c) => {
    const s = a.samplers?.[c.sampler] || {};
    const [t0, t1] = timeRange(gltf, bin, s.input);
    return { target: nodesIn[c.target?.node]?.name ?? (c.target?.node != null ? `#${c.target.node}` : null), path: c.target?.path ?? null, interpolation: s.interpolation || 'LINEAR', t_min: t0, t_max: t1 };
  });
  const ts = channels.flatMap((c) => [c.t_min, c.t_max]).filter((v) => v != null);
  return { index: i, name: a.name ?? `#${i}`, targets: [...new Set(channels.map((c) => c.target))], t_min: ts.length ? Math.min(...ts) : null, t_max: ts.length ? Math.max(...ts) : null, channels };
});
const report = {
  file: files[0], generator: gltf.asset?.generator ?? null,
  scenes: (gltf.scenes || []).map((s) => s.name ?? null),
  nodes, camera_nodes: nodes.filter((n) => n.kind === 'camera').map((n) => n.name),
  lights: nodes.filter((n) => n.kind === 'light').map((n) => ({ name: n.name, type: n.light })),
  materials: (gltf.materials || []).map((m) => m.name ?? null),
  animations,
};
let rig = null;
if (wantRig) {
  try { rig = rigReport(gltf, bin); } catch (e) { console.error(`${files[0]}: rig check failed: ${e.message}`); process.exit(1); }
  report.rig = rig;
}
const rigExit = rig && !rig.ok ? 1 : 0;

if (json) { console.log(JSON.stringify(report, null, 2)); process.exit(rigExit); }
const r3 = (v) => (v == null ? '-' : (+v).toFixed(3));
console.log(`${report.file}  (${report.generator ?? 'unknown generator'})  scenes: ${report.scenes.join(', ') || '-'}`);
console.log(`nodes (${nodes.length}):`);
for (const n of nodes) {
  const bits = [n.kind, n.parent ? `parent ${n.parent}` : '', n.lens_mm != null ? `${n.lens_mm} mm` : '', n.light ? n.light : '', n.extras ? `extras ${JSON.stringify(n.extras)}` : ''].filter(Boolean);
  console.log(`  ${n.name}  ${bits.join('  ')}`);
}
console.log(`cameras: ${report.camera_nodes.join(', ') || '-'}`);
console.log(`lights: ${report.lights.map((l) => `${l.name} (${l.type})`).join(', ') || '-'}`);
console.log(`materials: ${report.materials.join(', ') || '-'}`);
console.log(`animations (${animations.length}):`);
for (const a of animations) {
  console.log(`  ${a.name}  targets ${a.targets.join(', ')}  t ${r3(a.t_min)}..${r3(a.t_max)} s`);
  for (const c of a.channels) console.log(`    ${c.target}.${c.path}  ${c.interpolation}  ${r3(c.t_min)}..${r3(c.t_max)} s`);
}
if (rig) {
  console.log(`rig: ${rig.skins} skin(s), ${rig.joints} joint(s), ${rig.vertices} skinned vertices, standard bones ${rig.bones.length}/${rig.bones.length + rig.missing_bones.length + rig.optional_missing.length}`
    + `, lip sync: ${rig.jaw ? 'Jaw bone' : rig.mouth_open ? 'mouthOpen morph' : 'none'}`);
  for (const p of rig.problems) console.log(`RIG ERROR  ${p}`);
  console.log(rig.ok ? 'RIG OK' : `RIG FAILED: ${rig.problems.length} problem(s)`);
}
process.exit(rigExit);
