#!/usr/bin/env node
// Scene-continuity check: every shot (angle) of one scene must share set, time of day, lighting, character
// positions/wardrobe and screen direction. Zero dependencies.
//
//   node tools/scene_continuity.mjs films/<title> [--json]
//
// Reads direction/shots.json, direction/sets.json, production-manifest.json (scenes[]) and, if present,
// export/<set>.glb (GLB header + JSON chunk only). Exit 0 clean / 1 findings / 2 usage.
// glb checks: CAM_<id> per shot (not needed when the shot has camera.position + camera.target: the player builds that
// camera from shots.json), CHR_/PROP_ nodes, lights (the glb's or sets.json lights[]), sets.json animations[] nodes.
// Optional shot fields (see .claude/skills/cine-direction/references/shots-schema.md "Scene continuity fields"):
//   camera.side "A"|"B", screen_direction, crosses_line, continuity_break "<reason>", blocking{char:{mark,facing}}, wardrobe{char:label}
import { existsSync, readFileSync, openSync, readSync, closeSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { hasPlanCamera } from './lib/sets_lib.mjs';
import { charEntries, charNames, marksOf } from './lib/characters.mjs';

const argv = process.argv.slice(2);
const dir = argv.find((a) => !a.startsWith('--'));
const asJson = argv.includes('--json');
if (!dir) { console.error('usage: node tools/scene_continuity.mjs films/<title> [--json]'); process.exit(2); }
const root = resolve(dir);
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const shotsPath = join(root, 'direction', 'shots.json');
if (!existsSync(shotsPath)) { console.error(`no ${shotsPath}`); process.exit(2); }

let film, sets = {}, manifest = null;
try { film = readJson(shotsPath); } catch (e) { console.error(`${shotsPath}: ${e.message}`); process.exit(2); }
try { const p = join(root, 'direction', 'sets.json'); if (existsSync(p)) { const j = readJson(p); sets = j.sets ?? j; } } catch (e) { console.error(`sets.json: ${e.message}`); process.exit(2); }
try { const p = join(root, 'production-manifest.json'); if (existsSync(p)) manifest = readJson(p); } catch (e) { console.error(`manifest: ${e.message}`); process.exit(2); }

const findings = [];
const add = (severity, code, scene, shot, message) => findings.push({ severity, code, scene, shot, message });
const shots = Array.isArray(film.shots) ? film.shots : [];
const norm = (s) => String(s ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_');

// ---- GLB reader: header + JSON chunk only
function readGlb(file) {
  const fd = openSync(file, 'r');
  try {
    const head = Buffer.alloc(20);
    readSync(fd, head, 0, 20, 0);
    if (head.readUInt32LE(0) !== 0x46546c67) throw new Error('not a GLB (bad magic)');
    const len = head.readUInt32LE(12);
    if (head.readUInt32LE(16) !== 0x4e4f534a) throw new Error('first chunk is not JSON');
    const buf = Buffer.alloc(len);
    readSync(fd, buf, 0, len, 20);
    const j = JSON.parse(buf.toString('utf8'));
    const nodes = (j.nodes ?? []).map((n) => ({ name: n.name ?? '', camera: n.camera != null, light: !!n.extensions?.KHR_lights_punctual }));
    return {
      nodes: nodes.map((n) => n.name),
      cameras: nodes.filter((n) => n.camera).map((n) => n.name),
      lights: nodes.filter((n) => n.light || /^(light|lamp|sun|key|fill|rim)/i.test(n.name)).map((n) => n.name),
    };
  } finally { closeSync(fd); }
}
const glbs = {};
for (const name of new Set(shots.map((s) => s.set).filter(Boolean))) {
  const p = join(root, 'export', `${name}.glb`);
  if (existsSync(p)) { try { glbs[name] = readGlb(p); } catch (e) { add('error', 'GLB_UNREADABLE', null, null, `export/${name}.glb: ${e.message}`); } }
}
// Same mapping as the Blender shim (vendor/escapement/studio_live.py obj_key): every run of non-alphanumerics -> '_', trimmed, UPPERCASE.
// A node matches PREFIX + key(name) exactly, or with a Blender duplicate suffix (".001"). No prefix matching: "Mara" never matches CHR_MARA_LIN.
const objKey = (s) => String(s ?? '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').toUpperCase();
const hasName = (g, prefix, name) => {
  const want = objKey(prefix) + '_' + objKey(name);
  return g.nodes.some((x) => String(x).replace(/\.\d{3,}$/, '') === want);
};

// ---- group by scene
const scenes = new Map();
for (const s of shots) {
  const n = s.scene?.number;
  if (n == null) { add('error', 'NO_SCENE', null, s.id, 'shot has no scene.number'); continue; }
  if (!scenes.has(n)) scenes.set(n, []);
  scenes.get(n).push(s);
}
const TOD = { DAY: 'day', NIGHT: 'night', DAWN: 'dawn', DUSK: 'dusk', MORNING: 'day', AFTERNOON: 'day', EVENING: 'dusk', SUNRISE: 'dawn', SUNSET: 'dusk', MIDNIGHT: 'night', NOON: 'day', LATER: null, CONTINUOUS: null };
const todOf = (slug) => { const m = String(slug ?? '').split(/\s+-\s+/); const t = (m.length > 1 ? m[m.length - 1] : '').trim().toUpperCase(); return t in TOD ? TOD[t] : (t ? undefined : undefined); };
const LIGHT_KEYS = ['key', 'ambient', 'background', 'exposure', 'fog', 'tone_mapping', 'gamma', 'lift', 'gain', 'contrast', 'saturation'];
const sameJson = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const mscenes = new Map((manifest?.scenes ?? []).map((s) => [s.number, s]));
const ordered = [...scenes.entries()].sort((a, b) => a[0] - b[0]);

for (const [num, list] of ordered) {
  const ms = mscenes.get(num);
  // 1. one set per scene
  const setNames = [...new Set(list.map((s) => s.set))];
  if (setNames.length > 1) add('error', 'SET_MISMATCH', num, null, `scene ${num} uses ${setNames.length} sets (${list.map((s) => `${s.id}:${s.set}`).join(', ')}); all shots of a scene must share one set`);
  if (ms?.set && list.some((s) => s.set !== ms.set)) add('error', 'SET_VS_MANIFEST', num, null, `manifest scene ${num} set is "${ms.set}" but shots use ${setNames.join(', ')}`);
  // 2. slugline + time of day
  const slugs = [...new Set(list.map((s) => String(s.scene?.slugline ?? '').trim().toUpperCase()))];
  if (slugs.length > 1) add('error', 'SLUGLINE_MISMATCH', num, null, `scene ${num} shots carry different sluglines: ${slugs.join(' | ')}`);
  const tod = todOf(list[0].scene?.slugline);
  if (tod === undefined && !ms) add('warn', 'TOD_UNKNOWN', num, null, `slugline "${list[0].scene?.slugline}" has no DAY/NIGHT/DAWN/DUSK time`);
  if (ms?.time_of_day && tod && norm(ms.time_of_day) !== tod) add('error', 'TOD_VS_MANIFEST', num, null, `slugline says ${tod} but manifest scene time_of_day is "${ms.time_of_day}"`);
  // 3. lighting consistency (effective look_params per shot)
  const eff = (s) => { const o = {}; for (const k of LIGHT_KEYS) { const v = s.look_params?.[k] !== undefined ? s.look_params[k] : film.look_params?.[k]; if (v !== undefined) o[k] = v; } return o; };
  const base = eff(list[0]);
  for (const s of list.slice(1)) {
    const e = eff(s);
    const diff = LIGHT_KEYS.filter((k) => !sameJson(e[k], base[k]));
    if (diff.length && !s.continuity_break) add('error', 'LIGHT_CHANGE', num, s.id, `look_params differ from ${list[0].id} inside the scene (${diff.join(', ')}); same lighting required, or set continuity_break:"<reason>"`);
  }
  for (const s of list) {
    const el = eff(s).key?.elevation_deg;
    if (tod === 'night' && typeof el === 'number' && el > 25 && !s.continuity_break) add('warn', 'LIGHT_VS_TOD', num, s.id, `NIGHT scene but key light elevation ${el} deg reads as daylight`);
  }
  // 4. characters vs scene + set
  const sceneChars = ms?.characters?.length ? new Set(ms.characters.map(norm)) : null;
  for (const s of list) {
    for (const c of charNames(s)) {
      if (sceneChars && !sceneChars.has(norm(c))) add('error', 'CHAR_NOT_IN_SCENE', num, s.id, `"${c}" is in the shot but not in manifest scene ${num} characters`);
      const se = sets[s.set];
      if (se?.characters && !se.characters.map(norm).includes(norm(c))) add('error', 'CHAR_NOT_IN_SET', num, s.id, `"${c}" is not listed in sets.json "${s.set}".characters`);
    }
    for (const c of Object.keys(s.blocking ?? {})) if (!charNames(s).map(norm).includes(norm(c))) add('warn', 'BLOCKING_CHAR_ABSENT', num, s.id, `blocking lists "${c}" who is not in characters[]`);
  }
  // 5. adjacent shots: 180 rule, blocking, wardrobe, jump cut
  for (let i = 1; i < list.length; i++) {
    const a = list[i - 1], b = list[i], brk = !!b.continuity_break;
    const sa = a.camera?.side, sb = b.camera?.side;
    if (sa && sb && sa !== sb && !b.crosses_line && !brk) add('error', 'LINE_CROSSED', num, b.id, `camera side ${sa} -> ${sb} between ${a.id} and ${b.id} crosses the 180-degree line; add crosses_line:true (with a visible crossing cue) or reframe`);
    const da = norm(a.screen_direction), db = norm(b.screen_direction);
    if (da && db && da !== db && !b.crosses_line && !brk) add('error', 'SCREEN_DIRECTION_FLIP', num, b.id, `screen_direction "${a.screen_direction}" -> "${b.screen_direction}" between ${a.id} and ${b.id}; crosses_line:true or reframe`);
    if (a.camera?.size && a.camera.size === b.camera?.size && a.camera.angle === b.camera?.angle && !brk) add('warn', 'JUMP_CUT', num, b.id, `${a.id} and ${b.id} are both ${a.camera.size}/${a.camera.angle}; change size by 2 steps or angle by 30 deg, or continuity_break`);
    for (const c of Object.keys(b.blocking ?? {})) {
      const prev = a.blocking?.[c]; if (!prev) continue;
      const end = String(prev.mark ?? '').split('>').pop().trim(), start = String(b.blocking[c].mark ?? '').split('>')[0].trim();
      if (end && start && norm(end) !== norm(start) && !brk) add('error', 'BLOCKING_JUMP', num, b.id, `${c} ends ${a.id} at mark "${end}" but starts ${b.id} at "${start}" (use "A>B" to show movement, or continuity_break)`);
    }
    for (const c of Object.keys(b.wardrobe ?? {})) {
      const pw = a.wardrobe?.[c];
      if (pw && norm(pw) !== norm(b.wardrobe[c]) && !brk) add('error', 'WARDROBE_CHANGE', num, b.id, `${c} wardrobe "${pw}" (${a.id}) -> "${b.wardrobe[c]}" (${b.id}) inside one scene`);
    }
  }
}

// ---- glb checks per set
const glbReport = {};
for (const [name, g] of Object.entries(glbs)) {
  const used = shots.filter((s) => s.set === name);
  glbReport[name] = { nodes: g.nodes.length, cameras: g.cameras, lights: g.lights };
  for (const s of used) {
    // a reel-only shot may borrow another shot's camera (camera_from, tools/lib/cuts.mjs): then that camera must be in the glb
    if (s.camera_from !== undefined && !g.nodes.includes(s.camera_object)) { if (!g.nodes.includes(`CAM_${s.camera_from}`) && !hasPlanCamera(s)) add('error', 'CAMERA_MISSING', s.scene?.number ?? null, s.id, `CAM_${s.camera_from} (camera_from) not found in export/${name}.glb`); continue; }
    if (s.camera_object && !g.nodes.includes(s.camera_object)) { if (!hasPlanCamera(s)) add('error', 'CAMERA_MISSING', s.scene?.number ?? null, s.id, `${s.camera_object} not found in export/${name}.glb and the shot has no camera.position/target`); }
    else if (s.camera_object && !g.cameras.includes(s.camera_object)) add('warn', 'CAMERA_NOT_CAMERA', s.scene?.number ?? null, s.id, `${s.camera_object} exists in ${name}.glb but is not a camera node`);
  }
  // character models (characters[] objects) stand on MARK_ nodes of the set; only named characters need a CHR_ node
  for (const s of used) for (const e of charEntries(s)) for (const mk of marksOf(e, s)) if (!g.nodes.includes(mk)) add('error', 'GLB_MARK_MISSING', s.scene?.number ?? null, s.id, `export/${name}.glb has no node ${mk} (mark of ${e.name})`);
  for (const c of new Set(used.flatMap((s) => (s.characters ?? []).filter((x) => typeof x === 'string')))) if (!hasName(g, 'chr_', c)) add('error', 'GLB_CHAR_MISSING', null, null, `export/${name}.glb has no node for character "${c}" (expected CHR_${c.replace(/\s+/g, '_')})`);
  for (const p of new Set(used.flatMap((s) => s.props ?? []))) if (!hasName(g, 'prop_', p)) add('error', 'GLB_PROP_MISSING', null, null, `export/${name}.glb has no node for prop "${p}" (expected PROP_${p.replace(/\s+/g, '_')})`);
  const planLights = (sets[name]?.lights ?? []).map((l) => l.name);
  glbReport[name].plan_cameras = used.filter((s) => !g.cameras.includes(s.camera_object) && hasPlanCamera(s)).map((s) => s.id);
  glbReport[name].plan_lights = planLights;
  if (!g.lights.length && !planLights.length) add('warn', 'GLB_NO_LIGHTS', null, null, `export/${name}.glb has no lights and sets.json "${name}" lists none (player adds a key from look_params)`);
  for (const a of sets[name]?.animations ?? []) if (a?.path !== 'intensity' && !g.nodes.includes(a?.node)) add('error', 'ANIM_NODE_MISSING', null, null, `sets.json "${name}" animates "${a?.node}" but export/${name}.glb has no such node`);
}

const result = { film: film.title ?? root, scenes: ordered.length, shots: shots.length, glb: glbReport, glb_present: Object.keys(glbs), findings };
if (asJson) console.log(JSON.stringify(result, null, 2));
else {
  console.log(`${result.film}: ${result.scenes} scene(s), ${result.shots} shot(s); glb checked: ${Object.keys(glbs).join(', ') || 'none (no export/*.glb yet)'}`);
  for (const f of findings) console.log(`${f.severity.toUpperCase().padEnd(5)} ${f.code} scene ${f.scene ?? '-'} ${f.shot ?? ''}: ${f.message}`);
  console.log(`${findings.length} finding(s)`);
}
process.exit(findings.length ? 1 : 0);
