// Re-aimed cameras for another aspect (9:16 reels), written into a derived copy of a set glb. The player and the original
// glb are not touched: tools/render.mjs --cut renders from films/<t>/render/cuts/<cut>/ (derived shots.json + glbs).
//
// Rule (default mode "reaim"): the camera keeps its position and keyed path and its VERTICAL field of view, so the horizontal
// field narrows to the new frame; the aim yaws about the world up axis by the smallest angle that puts the shot's subject
// node inside the centre third of the frame (|x| <= KEEP of the half width), frame by frame.
// Other modes (shots.json cuts.<cut>.camera):  {"mode":"offset","yaw_deg":-6}   constant yaw, no subject needed
//                                              {"mode":"dolly_back","distance":1.2}   back along the view axis, then re-aim
//                                              {"mode":"none"}   camera as exported
// Subject that is a character model (shots[].track = { label, at, moves: [{to, start, end}] }, built by tools/render.mjs from
// the shot's characters[] entry): the model is not a glb node, so the subject point is where render/player.mjs puts the model
// in that frame: on the MARK_ node `at`, then moved in a straight line toward each `to` mark between the move's start and end.
// camera_from: a shot without its own CAM_<id> node borrows another shot's camera (node + clip), stretched over its own frames.
// Every re-aimed camera gets one clip CAM_<id>_action keyed per frame at ABSOLUTE film time (frame/fps) and node extras
// frame_start/frame_last, which is what render/player.mjs reads as time base "global". A lens ramp (extras lens_mm_start/end)
// keeps the vertical field of view too: for a frame narrower than it is tall the player fits the sensor to the height, so the
// lens values are multiplied by the source aspect.
// Supported glb: float accessors, LINEAR/STEP/CUBICSPLINE samplers (spline keys are read as linear), no sparse accessors.
import { Matrix4, Quaternion, Vector3 } from 'three';

export const KEEP = 0.3;                      // target |ndc x| after the re-aim: just inside the centre third (1/3)
const UP = new Vector3(0, 1, 0);

function readGlb(buf) {
  if (buf.toString('latin1', 0, 4) !== 'glTF') throw new Error('not a glb');
  let off = 12, json = null, bin = Buffer.alloc(0);
  while (off < buf.length) {
    const len = buf.readUInt32LE(off), type = buf.toString('latin1', off + 4, off + 8);
    const chunk = buf.subarray(off + 8, off + 8 + len);
    if (type === 'JSON') json = JSON.parse(chunk.toString('utf8')); else if (type.startsWith('BIN')) bin = chunk;
    off += 8 + len;
  }
  if (!json) throw new Error('glb has no JSON chunk');
  return { json, bin };
}
function writeGlb(json, bin) {
  let j = Buffer.from(JSON.stringify(json));
  j = Buffer.concat([j, Buffer.alloc((4 - (j.length % 4)) % 4, 0x20)]);
  const b = Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4)]);
  const head = Buffer.alloc(12), jh = Buffer.alloc(8), bh = Buffer.alloc(8);
  head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + j.length + 8 + b.length, 8);
  jh.writeUInt32LE(j.length, 0); jh.write('JSON', 4); bh.writeUInt32LE(b.length, 0); bh.write('BIN\0', 4);
  return Buffer.concat([head, jh, j, bh, b]);
}

// opts: { fps, aspect (target w/h), srcAspect (film w/h), shots: [{ id, start, end, subject, track|null, camera:{mode,...}, from:{id,start,end}|null }] }
// Returns { buf, report: [{shot, mode, subject, source, yaw_deg:[min,max], ndc_before, ndc_after, note}] }.
export function reframeGlb(src, opts) {
  const { json, bin } = readGlb(src);
  const FPS = opts.fps, nodes = json.nodes || [];
  const N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const acc = (i) => {
    const a = json.accessors[i], bv = json.bufferViews[a.bufferView];
    if (a.sparse || a.componentType !== 5126 || !bv) throw new Error('unsupported accessor (need plain float data)');
    const n = N[a.type], stride = bv.byteStride || n * 4, base = (bv.byteOffset || 0) + (a.byteOffset || 0), out = new Float32Array(a.count * n);
    for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = bin.readFloatLE(base + k * stride + c * 4);
    return out;
  };
  const parent = new Map();
  nodes.forEach((n, i) => (n.children || []).forEach((c) => parent.set(c, i)));
  const byName = (name) => nodes.findIndex((n) => n.name === name || String(n.name).replace(/\.\d{3}$/, '') === name);
  // channels per node: [{anim, path, times, values, interp, camOnly}]
  const chans = new Map();
  (json.animations || []).forEach((an, ai) => {
    const camOnly = an.channels.length > 0 && an.channels.every((c) => String(nodes[c.target.node]?.name).startsWith('CAM_'));
    for (const c of an.channels) {
      if (!['translation', 'rotation', 'scale'].includes(c.target.path)) continue;
      const s = an.samplers[c.sampler];
      let times, values;
      try { times = acc(s.input); values = acc(s.output); } catch { continue; }
      const n = c.target.path === 'rotation' ? 4 : 3, interp = s.interpolation || 'LINEAR';
      if (interp === 'CUBICSPLINE') { const v = new Float32Array(times.length * n); for (let k = 0; k < times.length; k++) for (let x = 0; x < n; x++) v[k * n + x] = values[k * 3 * n + n + x]; values = v; }
      if (!chans.has(c.target.node)) chans.set(c.target.node, []);
      chans.get(c.target.node).push({ anim: ai, name: an.name || '', path: c.target.path, times, values, interp, camOnly });
    }
  });
  const sample = (ch, t) => {
    const n = ch.path === 'rotation' ? 4 : 3, T = ch.times, last = T.length - 1;
    const at = (k) => Array.from(ch.values.subarray(k * n, k * n + n));
    if (t <= T[0]) return at(0);
    if (t >= T[last]) return at(last);
    let k = 0; while (k < last && T[k + 1] <= t) k++;
    if (ch.interp === 'STEP') return at(k);
    const u = (t - T[k]) / (T[k + 1] - T[k]), a = at(k), b = at(k + 1);
    if (n === 4) { const q = new Quaternion(...a).slerp(new Quaternion(...b), u); return [q.x, q.y, q.z, q.w]; }
    return a.map((v, i) => v + (b[i] - v) * u);
  };
  // local matrix of node i at time t using the channels picked by `pick`
  const local = (i, t, pick) => {
    const n = nodes[i];
    if (n.matrix) return new Matrix4().fromArray(n.matrix);
    let T = n.translation || [0, 0, 0], R = n.rotation || [0, 0, 0, 1], S = n.scale || [1, 1, 1];
    for (const ch of (chans.get(i) || []).filter(pick)) { const v = sample(ch, t); if (ch.path === 'translation') T = v; else if (ch.path === 'rotation') R = v; else S = v; }
    return new Matrix4().compose(new Vector3(...T), new Quaternion(...R).normalize(), new Vector3(...S));
  };
  // world matrix: ancestors (and non-camera nodes) run on global time with the non-camera clips, like the player's world mixer
  const worldOf = (i, gt) => { let m = new Matrix4(); for (let k = i; k !== undefined; k = parent.get(k)) m = local(k, gt, (c) => !c.camOnly).multiply(m); return m; };
  const parentWorld = (i, gt) => (parent.has(i) ? worldOf(parent.get(i), gt) : new Matrix4());
  // the player's camera clip choice and time base (render/player.mjs cameraInfo)
  const camClip = (i, name, shot) => {
    const mine = chans.get(i) || [], anims = [...new Set(mine.map((c) => c.anim))];
    const a = anims.find((x) => { const nm = json.animations[x].name || ''; return nm === `${name}_action` || nm.startsWith(`${name}_`); }) ?? anims[0];
    if (a === undefined) return { chs: [], base: 'global' };
    const chs = mine.filter((c) => c.anim === a), tol = 1.5 / FPS, near = (x, y) => Math.abs(x - y) <= tol;
    const tmin = Math.min(...chs.map((c) => c.times[0])), tmax = Math.max(...chs.map((c) => c.times[c.times.length - 1]));
    const fs = Number.isFinite(+nodes[i].extras?.frame_start) ? +nodes[i].extras.frame_start : null;
    let base = 'global';
    if (shot.start === 0) base = 'global';
    else if (fs != null && fs > 0 && near(tmin, fs / FPS)) base = 'global';
    else if (fs != null && fs > 0 && near(tmin, 0)) base = 'local';
    else if (near(tmin, shot.start / FPS) || tmax > (shot.end - shot.start) / FPS + tol) base = 'global';
    else if (near(tmin, 0)) base = 'local';
    return { chs, base };
  };

  const report = [], newBin = [bin];
  let binLen = bin.length;
  const addAccessor = (arr, type, minmax) => {
    const pad = (4 - (binLen % 4)) % 4;
    if (pad) { newBin.push(Buffer.alloc(pad)); binLen += pad; }
    const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
    json.bufferViews.push({ buffer: 0, byteOffset: binLen, byteLength: b.length });
    newBin.push(b); binLen += b.length;
    const a = { bufferView: json.bufferViews.length - 1, componentType: 5126, count: arr.length / N[type], type };
    if (minmax) { a.min = [Math.min(...arr)]; a.max = [Math.max(...arr)]; }
    json.accessors.push(a);
    return json.accessors.length - 1;
  };
  const drop = new Set();       // "anim|node": channels replaced by a baked clip
  const baked = [];

  // A set without camera nodes (sculta builds, tools/sculta_build.mjs) is filmed from the shot plan: camera { position, target,
  // lens_mm, keys[] } in shots.json. Same rule as a glb camera: position, lens and vertical field are kept, only the aim yaws about
  // the world up axis (per key) until the subject is inside the centre third. The re-aimed block is returned as r.plan_camera and
  // tools/render.mjs writes it into the cut view's shots.json (the film's own shots.json is not touched).
  const planReaim = (shot, r) => {
    const c = shot.plan, cam = shot.camera || { mode: 'reaim' };
    const isV3 = (v) => Array.isArray(v) && v.length === 3 && v.every((x) => Number.isFinite(+x));
    if (!isV3(c.position) || !isV3(c.target)) { r.note = `no camera node ${r.source} and no usable camera in shots.json`; return; }
    if (r.mode === 'none') { r.note = 'camera as planned'; return; }
    r.source = 'shots.json';
    const track = shot.track && byName(shot.track.at) >= 0 ? shot.track : null;
    const subj = track ? byName(track.at) : shot.subject ? byName(shot.subject) : -1;
    const needSubject = r.mode === 'reaim' || r.mode === 'dolly_back';
    if (shot.track) r.character = shot.track.label;
    if (needSubject && subj < 0) r.note = shot.track ? `mark ${shot.track.at} of ${shot.track.label} is not in the glb: no re-aim` : shot.subject ? `subject node ${shot.subject} is not in the glb: no re-aim` : 'no subject: no re-aim';
    const subjectAt = (gt) => {
      const p = new Vector3().setFromMatrixPosition(worldOf(subj, gt));
      for (const mv of track?.moves || []) {
        const ti = gt * FPS >= mv.start ? byName(mv.to) : -1;
        if (ti >= 0) p.lerp(new Vector3().setFromMatrixPosition(worldOf(ti, gt)), Math.min(1, Math.max(0, (gt * FPS - mv.start) / Math.max(1, mv.end - mv.start))));
      }
      return p;
    };
    const keys = Array.isArray(c.keys) && c.keys.length ? c.keys : null;
    const list = keys || [{ frame: shot.start, position: c.position, target: c.target, lens_mm: c.lens_mm }];
    let ymin = Infinity, ymax = -Infinity, before = 0, after = 0;
    const out = list.map((k) => {
      const pos = new Vector3(...(isV3(k.position) ? k.position : c.position)), tgt = new Vector3(...(isV3(k.target) ? k.target : c.target));
      const lens = +k.lens_mm || +c.lens_mm || 35, half = 18 / lens, vfov = 2 * Math.atan(opts.aspect >= 1 ? half / opts.aspect : half);
      const th = Math.tan(vfov / 2) * opts.aspect, fw0 = tgt.clone().sub(pos);
      const rot = (a) => fw0.clone().applyAxisAngle(UP, a).normalize();
      let yaw = 0;
      if (r.mode === 'offset') yaw = ((+cam.yaw_deg || 0) * Math.PI) / 180;
      else if (needSubject && subj >= 0) {
        const sp = subjectAt((Number.isFinite(+k.frame) ? +k.frame : shot.start) / FPS), d = sp.clone().sub(pos);
        const ndc = (a) => { const f = rot(a), right = new Vector3().crossVectors(f, UP).normalize(), z = d.dot(f); return z > 0 ? d.dot(right) / z / th : Math.sign(d.dot(right) || 1) * 1e6; };
        const x0 = ndc(0);
        before = Math.max(before, Math.min(99, Math.abs(x0)));
        if (Math.abs(x0) > KEEP) {
          const fw = rot(0), full = Math.atan2(fw.x, fw.z) - Math.atan2(d.x, d.z), centre = -Math.atan2(Math.sin(full), Math.cos(full));
          let lo = 0, hi = centre;
          for (let it = 0; it < 40; it++) { const mid = (lo + hi) / 2; if (Math.abs(ndc(mid)) > KEEP) lo = mid; else hi = mid; }
          yaw = hi;
        }
        after = Math.max(after, Math.min(99, Math.abs(ndc(yaw))));
      }
      ymin = Math.min(ymin, yaw); ymax = Math.max(ymax, yaw);
      const nt = pos.clone().add(fw0.clone().applyAxisAngle(UP, yaw));
      return { ...k, position: pos.toArray(), target: nt.toArray().map((x) => +x.toFixed(5)) };
    });
    r.yaw_deg = [+((ymin * 180) / Math.PI).toFixed(2), +((ymax * 180) / Math.PI).toFixed(2)];
    if (needSubject && subj >= 0) { r.ndc_before = +before.toFixed(3); r.ndc_after = +after.toFixed(3); }
    r.plan_camera = keys ? { keys: out, position: out[0].position, target: out[0].target } : { position: out[0].position, target: out[0].target };
  };

  for (const shot of opts.shots) {
    const cam = shot.camera || { mode: 'reaim' }, name = `CAM_${shot.id}`, n = shot.end - shot.start;
    const r = { shot: shot.id, mode: cam.mode || 'reaim', subject: shot.subject || null, source: name, yaw_deg: [0, 0], ndc_before: null, ndc_after: null, note: '' };
    report.push(r);
    let ci = byName(name), srcShot = shot;
    if (ci < 0 && shot.from) {                                    // borrow another shot's camera: clone node + camera definition
      const si = byName(`CAM_${shot.from.id}`);
      if (si < 0) { r.note = `no ${name} and no CAM_${shot.from.id} to borrow`; continue; }
      const clone = JSON.parse(JSON.stringify(nodes[si]));
      clone.name = name; delete clone.children;
      if (clone.camera !== undefined) { json.cameras.push(JSON.parse(JSON.stringify(json.cameras[clone.camera]))); clone.camera = json.cameras.length - 1; }
      nodes.push(clone); ci = nodes.length - 1;
      if (parent.has(si)) { nodes[parent.get(si)].children.push(ci); parent.set(ci, parent.get(si)); }
      else for (const sc of json.scenes || []) if ((sc.nodes || []).includes(si)) sc.nodes.push(ci);
      chans.set(ci, (chans.get(si) || []).map((c) => ({ ...c })));
      srcShot = shot.from; r.source = `CAM_${shot.from.id} (camera_from)`;
    }
    if (ci < 0 && shot.plan) { planReaim(shot, r); continue; }                                   // no glb camera: the shots.json camera block
    if (ci < 0 || nodes[ci].camera === undefined) { r.note = `no camera node ${name}`; continue; }
    const node = nodes[ci], camDef = json.cameras[node.camera], ex = (node.extras ||= {});
    const borrowed = srcShot !== shot;
    if (r.mode === 'none' && !borrowed) { r.note = 'camera as exported'; continue; }
    const { chs, base } = camClip(ci, borrowed ? `CAM_${srcShot.id}` : name, srcShot);
    const track = shot.track && byName(shot.track.at) >= 0 ? shot.track : null;      // a character model on its marks
    const subj = track ? byName(track.at) : shot.subject ? byName(shot.subject) : -1;
    const needSubject = r.mode === 'reaim' || r.mode === 'dolly_back';
    if (shot.track) r.character = shot.track.label;
    if (needSubject && subj < 0) r.note = shot.track ? `mark ${shot.track.at} of ${shot.track.label} is not in the glb: no re-aim` : shot.subject ? `subject node ${shot.subject} is not in the glb: no re-aim` : 'no subject: no re-aim';
    const subjectPos = (f, gt) => {
      const p = new Vector3().setFromMatrixPosition(worldOf(subj, gt));
      for (const mv of track?.moves || []) {
        const ti = f >= mv.start ? byName(mv.to) : -1;
        if (ti >= 0) p.lerp(new Vector3().setFromMatrixPosition(worldOf(ti, gt)), Math.min(1, Math.max(0, (f - mv.start) / Math.max(1, mv.end - mv.start))));
      }
      return p;
    };
    const yfov = camDef?.perspective?.yfov;
    const l0 = Number.isFinite(+ex.lens_mm_start) ? +ex.lens_mm_start : null, l1 = Number.isFinite(+ex.lens_mm_end) ? +ex.lens_mm_end : null;
    const zoom = l0 != null && l1 != null && Math.abs(l1 - l0) > 1e-3;
    const srcLen = srcShot.end - srcShot.start;
    const times = new Float32Array(n), tr = new Float32Array(n * 3), ro = new Float32Array(n * 4);
    let ymin = Infinity, ymax = -Infinity, before = 0, after = 0;
    for (let k = 0; k < n; k++) {
      const f = shot.start + k, gt = f / FPS;
      const sf = borrowed ? srcShot.start + (n > 1 ? (k * (srcLen - 1)) / (n - 1) : 0) : f;            // source frame (stretched when borrowed)
      const ct = base === 'global' ? sf / FPS : (sf - srcShot.start) / FPS;
      const pw = parentWorld(ci, gt);
      const lm = (() => {
        const nd = nodes[ci];
        if (nd.matrix) return new Matrix4().fromArray(nd.matrix);
        let T = nd.translation || [0, 0, 0], R = nd.rotation || [0, 0, 0, 1], S = nd.scale || [1, 1, 1];
        for (const ch of chs) { const v = sample(ch, ct); if (ch.path === 'translation') T = v; else if (ch.path === 'rotation') R = v; else S = v; }
        return new Matrix4().compose(new Vector3(...T), new Quaternion(...R).normalize(), new Vector3(...S));
      })();
      const wm = pw.clone().multiply(lm), pos = new Vector3(), rot = new Quaternion(), scl = new Vector3();
      wm.decompose(pos, rot, scl);
      if (r.mode === 'dolly_back') pos.add(new Vector3(0, 0, 1).applyQuaternion(rot).multiplyScalar(+cam.distance || 1));
      // half-width tangent of the new frame: vertical fov kept
      let vfov = yfov ?? 0.6;
      if (zoom) { const last = Math.max(1, (Number.isFinite(+ex.frame_last) ? +ex.frame_last : srcShot.end - 1) - (Number.isFinite(+ex.frame_start) ? +ex.frame_start : srcShot.start)); const lens = l0 + (l1 - l0) * Math.min(1, Math.max(0, (sf - srcShot.start) / last)); vfov = 2 * Math.atan(18 / lens / Math.max(1, opts.srcAspect)); }
      const th = Math.tan(vfov / 2) * opts.aspect;
      let yaw = 0;
      if (r.mode === 'offset') yaw = ((+cam.yaw_deg || 0) * Math.PI) / 180;
      else if (needSubject && subj >= 0) {
        const sp = subjectPos(f, gt);
        const ndc = (a) => { const q = new Quaternion().setFromAxisAngle(UP, a).multiply(rot); const p = sp.clone().sub(pos).applyQuaternion(q.invert()); return p.z < 0 ? p.x / -p.z / th : Math.sign(p.x || 1) * 1e6; };
        const x0 = ndc(0);
        before = Math.max(before, Math.min(99, Math.abs(x0)));
        if (Math.abs(x0) > KEEP) {
          // the yaw that centres the subject is the bearing difference in the ground plane; bisect between 0 and it
          const fw = new Vector3(0, 0, -1).applyQuaternion(rot), d = sp.clone().sub(pos);
          const full = Math.atan2(fw.x, fw.z) - Math.atan2(d.x, d.z), centre = -Math.atan2(Math.sin(full), Math.cos(full));
          let lo = 0, hi = centre;
          for (let it = 0; it < 40; it++) { const mid = (lo + hi) / 2; if (Math.abs(ndc(mid)) > KEEP) lo = mid; else hi = mid; }
          yaw = hi;
        }
        after = Math.max(after, Math.min(99, Math.abs(ndc(yaw))));
      }
      ymin = Math.min(ymin, yaw); ymax = Math.max(ymax, yaw);
      const wq = new Quaternion().setFromAxisAngle(UP, yaw).multiply(rot);
      const nl = pw.clone().invert().multiply(new Matrix4().compose(pos, wq, scl)), lp = new Vector3(), lq = new Quaternion(), ls = new Vector3();
      nl.decompose(lp, lq, ls);
      times[k] = gt; tr.set([lp.x, lp.y, lp.z], k * 3); ro.set([lq.x, lq.y, lq.z, lq.w], k * 4);
    }
    r.yaw_deg = [+((ymin * 180) / Math.PI).toFixed(2), +((ymax * 180) / Math.PI).toFixed(2)];
    if (needSubject && subj >= 0) { r.ndc_before = +before.toFixed(3); r.ndc_after = +after.toFixed(3); }
    // bake: drop this camera's own channels, add one absolute-time clip
    for (const c of chans.get(ci) || []) drop.add(`${c.anim}|${ci}`);
    delete node.matrix;
    const ti = addAccessor(times, 'SCALAR', true);
    baked.push({ name: `${name}_action`, samplers: [{ input: ti, output: addAccessor(tr, 'VEC3'), interpolation: 'LINEAR' }, { input: ti, output: addAccessor(ro, 'VEC4'), interpolation: 'LINEAR' }],
      channels: [{ sampler: 0, target: { node: ci, path: 'translation' } }, { sampler: 1, target: { node: ci, path: 'rotation' } }] });
    node.translation = Array.from(tr.subarray(0, 3)); node.rotation = Array.from(ro.subarray(0, 4));
    ex.frame_start = shot.start; ex.frame_last = shot.end - 1;
    if (zoom && opts.aspect < 1) { ex.lens_mm_start = l0 * Math.max(1, opts.srcAspect); ex.lens_mm_end = l1 * Math.max(1, opts.srcAspect); }
  }
  // remove replaced channels (a borrowed camera's source keeps its own), drop emptied animations, append the baked clips
  const anims = [];
  (json.animations || []).forEach((an, ai) => {
    const channels = an.channels.filter((c) => !drop.has(`${ai}|${c.target.node}`));
    if (channels.length) anims.push({ ...an, channels });
  });
  json.animations = [...anims, ...baked];
  if (!json.animations.length) delete json.animations;
  const outBin = Buffer.concat(newBin);
  json.buffers[0].byteLength = outBin.length;
  return { buf: writeGlb(json, outBin), report };
}
