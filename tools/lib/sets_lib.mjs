// Shared set helpers: the builder choice, lights[] and animations[] of direction/sets.json, the shots.json camera block the
// player can build a camera from, and a small glb reader. Used by preproduction_check, validate_shots_ext, scene_continuity,
// render, sculta_build and manifest_lib (hash). Zero dependencies.
//
// sets.json per set (all optional; axes are glTF: X right, Y up, -Z away from the default view, metres):
//   builder     "blender" (default) | "sculta"   who builds export/<set>.glb
//   lights[]    { name, type: point|spot|directional|ambient, color "#rrggbb", intensity (three.js units), position [x,y,z],
//                 target [x,y,z], distance, decay, angle_deg, penumbra, cast_shadow }   added to the set by the player
//   animations[] { node, path: translate|rotate_deg|intensity, keys: [{ frame, value }], ease, pivot [x,y,z] }
//                 frame = absolute film frame; translate / rotate_deg (Euler XYZ about pivot, default the node origin) are
//                 relative to the exported pose of the glb node; intensity sets the named lights[] entry.
// shots.json camera block (used when the set glb has no CAM_<id> node):
//   camera.position [x,y,z], camera.target [x,y,z], camera.lens_mm, camera.ease,
//   camera.keys [{ frame, position, target, lens_mm }]   frame = absolute film frame inside the shot, ascending
import { closeSync, existsSync, openSync, readFileSync, readSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const BUILDERS = ['blender', 'sculta'];
export const LIGHT_TYPES = ['point', 'spot', 'directional', 'ambient'];
export const ANIM_PATHS = ['translate', 'rotate_deg', 'intensity'];
export const EASES = ['linear', 'ease-in', 'ease-out', 'ease-in-out'];
const LIGHT_KEYS = ['name', 'type', 'color', 'intensity', 'position', 'target', 'distance', 'decay', 'angle_deg', 'penumbra', 'cast_shadow'];
const ANIM_KEYS = ['node', 'path', 'keys', 'ease', 'pivot'];
const NAME = /^[A-Za-z0-9_]+$/;

export const isVec3 = (v) => Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === 'number' && Number.isFinite(n));
const num = (v) => typeof v === 'number' && Number.isFinite(v);
export const builderOf = (entry) => entry?.builder ?? 'blender';
// Same mapping as the Blender shim (vendor/escapement/studio_live.py obj_key).
export const objKey = (s) => String(s ?? '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').toUpperCase();

// What the player adds to a set: part of every shot's inputs_hash. null when the set lists neither lights nor animations.
export const setRig = (entry) => (entry?.lights?.length || entry?.animations?.length)
  ? { lights: entry.lights || [], animations: entry.animations || [] } : null;

// Findings (strings) for builder, lights[] and animations[] of one sets.json entry.
export function setExtrasFindings(slug, entry) {
  const out = [], e = entry || {}, at = `sets.json "${slug}"`;
  if ('builder' in e && !BUILDERS.includes(e.builder)) out.push(`${at}: builder ${JSON.stringify(e.builder)} is not one of ${BUILDERS.join(', ')}`);
  const lightNames = new Set();
  if ('lights' in e && !Array.isArray(e.lights)) out.push(`${at}: lights must be an array`);
  else (e.lights || []).forEach((l, i) => {
    const w = `${at} lights[${i}]`;
    if (!l || typeof l !== 'object' || Array.isArray(l)) { out.push(`${w}: must be an object`); return; }
    for (const k of Object.keys(l)) if (!LIGHT_KEYS.includes(k)) out.push(`${w}: unknown key '${k}'`);
    if (typeof l.name !== 'string' || !NAME.test(l.name)) out.push(`${w}: name must be letters, digits, underscore`);
    else if (lightNames.has(l.name)) out.push(`${w}: duplicate name "${l.name}"`);
    else lightNames.add(l.name);
    if (!LIGHT_TYPES.includes(l.type)) out.push(`${w}: type ${JSON.stringify(l.type)} is not one of ${LIGHT_TYPES.join(', ')}`);
    if (!num(l.intensity) || l.intensity < 0) out.push(`${w}: intensity must be a number >= 0`);
    if ('color' in l && !/^#[0-9a-fA-F]{6}$/.test(String(l.color))) out.push(`${w}: color must be "#rrggbb"`);
    if (l.type !== 'ambient' && !isVec3(l.position)) out.push(`${w}: position must be [x, y, z] (glTF axes, metres)`);
    if ('target' in l && !isVec3(l.target)) out.push(`${w}: target must be [x, y, z]`);
    for (const k of ['distance', 'decay']) if (k in l && (!num(l[k]) || l[k] < 0)) out.push(`${w}: ${k} must be a number >= 0`);
    if ('angle_deg' in l && (!num(l.angle_deg) || l.angle_deg <= 0 || l.angle_deg >= 90)) out.push(`${w}: angle_deg must be between 0 and 90`);
    if ('penumbra' in l && (!num(l.penumbra) || l.penumbra < 0 || l.penumbra > 1)) out.push(`${w}: penumbra must be 0..1`);
    if ('cast_shadow' in l && typeof l.cast_shadow !== 'boolean') out.push(`${w}: cast_shadow must be true or false`);
  });
  if ('animations' in e && !Array.isArray(e.animations)) out.push(`${at}: animations must be an array`);
  else (e.animations || []).forEach((a, i) => {
    const w = `${at} animations[${i}]`;
    if (!a || typeof a !== 'object' || Array.isArray(a)) { out.push(`${w}: must be an object`); return; }
    for (const k of Object.keys(a)) if (!ANIM_KEYS.includes(k)) out.push(`${w}: unknown key '${k}'`);
    if (typeof a.node !== 'string' || !a.node) out.push(`${w}: node must name a glb node (or a lights[] name for intensity)`);
    if (!ANIM_PATHS.includes(a.path)) out.push(`${w}: path ${JSON.stringify(a.path)} is not one of ${ANIM_PATHS.join(', ')}`);
    if (a.path === 'intensity' && typeof a.node === 'string' && !lightNames.has(a.node)) out.push(`${w}: intensity needs a lights[] name, "${a.node}" is not one`);
    if ('ease' in a && !EASES.includes(a.ease)) out.push(`${w}: ease ${JSON.stringify(a.ease)} is not one of ${EASES.join(', ')}`);
    if ('pivot' in a && (a.path !== 'rotate_deg' || !isVec3(a.pivot))) out.push(`${w}: pivot must be [x, y, z] and only goes with rotate_deg`);
    if (!Array.isArray(a.keys) || !a.keys.length) { out.push(`${w}: keys must be a non-empty array of { frame, value }`); return; }
    let prev = -1;
    a.keys.forEach((k, j) => {
      if (!Number.isInteger(k?.frame) || k.frame < 0) out.push(`${w} keys[${j}]: frame must be an integer >= 0 (absolute film frame)`);
      else if (k.frame <= prev) out.push(`${w} keys[${j}]: frame ${k.frame} is not after ${prev}`);
      else prev = k.frame;
      const ok = a.path === 'intensity' ? num(k?.value) && k.value >= 0 : isVec3(k?.value);
      if (!ok) out.push(`${w} keys[${j}]: value must be ${a.path === 'intensity' ? 'a number >= 0' : '[x, y, z]'}`);
    });
  });
  return out;
}

// The Sculta builder is enabled only after MEMORY.md records `sculta-spike: PASS`.
// Only a recorded result counts: a mention in backticks (documentation such as "needs `sculta-spike: PASS`") and the
// template form "PASS|FAIL" do not.
export const MEMORY_FILE = join(ROOT, 'MEMORY.md');
export function scultaSpikePassed(memoryFile = MEMORY_FILE) {
  if (!existsSync(memoryFile)) return false;
  return /sculta-spike:\s*PASS\b(?!\s*\|)/.test(readFileSync(memoryFile, 'utf8').replace(/`[^`\n]*`/g, ''));
}

// ---- shots.json camera block
export const hasPlanCamera = (shot) => isVec3(shot?.camera?.position) && isVec3(shot?.camera?.target);
// Findings (strings) for the optional position/target/keys of one shot's camera block.
export function planCameraFindings(shot) {
  const out = [], c = shot?.camera, id = shot?.id;
  if (!c || typeof c !== 'object') return out;
  const any = ['position', 'target', 'keys'].some((k) => k in c);
  if (!any) return out;
  if (!isVec3(c.position) || !isVec3(c.target)) { out.push(`${id}: camera.position and camera.target must both be [x, y, z] (glTF axes, metres)`); return out; }
  if (c.position.every((v, i) => v === c.target[i])) out.push(`${id}: camera.position equals camera.target`);
  if ('ease' in c && !EASES.includes(c.ease)) out.push(`${id}: camera.ease ${JSON.stringify(c.ease)} is not one of ${EASES.join(', ')}`);
  if (!('keys' in c)) return out;
  if (!Array.isArray(c.keys) || !c.keys.length) { out.push(`${id}: camera.keys must be a non-empty array`); return out; }
  let prev = -1;
  c.keys.forEach((k, j) => {
    const w = `${id}: camera.keys[${j}]`;
    if (!Number.isInteger(k?.frame)) out.push(`${w}: frame must be an integer (absolute film frame)`);
    else if (k.frame < shot.start || k.frame > shot.end - 1) out.push(`${w}: frame ${k.frame} is outside the shot (${shot.start}..${shot.end - 1})`);
    else if (k.frame <= prev) out.push(`${w}: frame ${k.frame} is not after ${prev}`);
    else prev = k.frame;
    if (!isVec3(k?.position) || !isVec3(k?.target)) out.push(`${w}: position and target must be [x, y, z]`);
    if (k && 'lens_mm' in k && (!num(k.lens_mm) || k.lens_mm <= 0)) out.push(`${w}: lens_mm must be a number > 0`);
  });
  return out;
}

// ---- glb: header + JSON chunk only
export function readGlbJson(file) {
  const fd = openSync(file, 'r');
  try {
    const head = Buffer.alloc(20);
    if (readSync(fd, head, 0, 20, 0) < 20 || head.readUInt32LE(0) !== 0x46546c67) throw new Error('not a GLB (bad magic)');
    if (head.readUInt32LE(16) !== 0x4e4f534a) throw new Error('first chunk is not JSON');
    const len = head.readUInt32LE(12), buf = Buffer.alloc(len);
    readSync(fd, buf, 0, len, 20);
    return JSON.parse(buf.toString('utf8'));
  } finally { closeSync(fd); }
}
export function glbSummary(file) {
  const j = readGlbJson(file), nodes = j.nodes ?? [];
  return { generator: j.asset?.generator ?? null, nodes: nodes.map((n) => n.name ?? ''), cameras: nodes.filter((n) => n.camera != null).map((n) => n.name ?? ''),
    lights: nodes.filter((n) => n.extensions?.KHR_lights_punctual).map((n) => n.name ?? ''), materials: (j.materials ?? []).map((m) => m.name ?? ''), animations: (j.animations ?? []).length };
}
// A node counts as present under its exact name or with a Blender duplicate suffix (".001").
export const glbHasNode = (names, want) => names.some((n) => String(n).replace(/\.\d{3}$/, '').toUpperCase() === String(want).toUpperCase());

// Where a shot's camera comes from, by the player's rule: a camera node in the glb wins, then the shots.json camera block.
// glbFile may be null (no glb). Returns 'glb' | 'shots.json' | 'missing'.
export function cameraSource(shot, glbFile) {
  const name = shot.camera_object || `CAM_${shot.id}`;
  if (glbFile && existsSync(glbFile)) { try { if (glbSummary(glbFile).cameras.includes(name)) return 'glb'; } catch { /* unreadable glb: the render reports it */ } }
  return hasPlanCamera(shot) ? 'shots.json' : 'missing';
}
