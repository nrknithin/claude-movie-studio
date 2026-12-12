// claude-movie-studio three.js player. Frame contract for vendor/cinecode/capture.mjs:
//   window.READY             Promise<{frames, fps, width, height, renderer}>
//   window.captureFrame(i)   renders global frame i (pure function of i + shots.json + .glb) and returns a data URL
//
// URL params (all optional except film):
//   film=<path>   the film folder (films/<title>), relative to THIS page's URL (e.g. ../films/_smoke) or absolute
//                 (D:/claude-movie-studio/films/x). Reads <film>/direction/shots.json and <film>/export/<set>.glb
//   w, h          output size (default: shots.json width/height). Draft = half size.
//   seed          grain seed (default: shots.json seed or 7)
//   debug=1       burn in shot id, frame, timecode, camera source (glb, glb+clip, shots.json, derived), current lens (mm)
//                 and the current dialogue line
//   fallback=1    fill only what is missing: a set without export/<set>.glb gets the placeholder set, a shot without its
//                 CAM_<id> node gets the derived camera, a character/prop without its CHR_/PROP_ node gets a labelled
//                 placeholder inside the glb set. An existing glb is always used.
//   capture=1     added by capture.mjs, ignored
//
// Per shot: set -> export/<set>.glb (cached per set). Camera = object CAM_<shotid> in the glb, animated by its own clip
// (Blender shim: action "CAM_<id>_action", exported with slide_to_zero OFF, so keys sit at ABSOLUTE film time frame/fps).
// TIME BASE of a camera clip (decided once per camera from its track times, see pickTimeBase):
//   node extras frame_start (userData, when exported) given: earliest key ~ frame_start/fps (1.5 frames) -> GLOBAL (t = frame/fps);
//                                                            earliest key ~ 0 while frame_start > 0       -> LOCAL  (t = (frame-shot.start)/fps)
//   no extras: earliest key ~ shot.start/fps, or the clip runs past the shot length -> GLOBAL; earliest key ~ 0 -> LOCAL; else GLOBAL.
// Focal length is not carried by glTF animation: when node extras lens_mm_start/lens_mm_end differ, fov is interpolated linearly
// start -> end over frame_start..frame_last (sensor width 36 mm, same formula as the shim's _vfov, current aspect).
// A slid clip (first key at 0 while extras frame_start > 0) fails the shot unless fallback=1 (then: LOCAL).
// All non-camera clips (set/character animation) run on global time, play ONCE and hold their last pose (no looping).
// MISSING ITEMS: without fallback=1, a frame of a shot whose export/<set>.glb is missing (or unreadable) throws
// "missing export/<set>.glb", and one whose glb lacks the camera throws "missing node CAM_<id> in export/<set>.glb", so
// tools/render.mjs fails that shot instead of recording a placeholder clip. With fallback=1: placeholder set (ground,
// labelled capsules for characters, boxes for props) and a camera derived from shots.json camera{size, angle, lens_mm, move.line}.
// CAMERA FROM THE SHOT PLAN: when the glb has no CAM_<id> node (a Sculta-built set carries no cameras) and the shot's
// shots.json camera block has position + target ([x, y, z], glTF axes: Y up, metres), the camera is built here: lens_mm on a
// 36 mm sensor, optional keys [{frame, position, target, lens_mm}] at ABSOLUTE film frames (held before the first and after
// the last key, camera.ease between keys, default linear). Source "shots.json". A camera in the glb always takes precedence.
// SET RIG from <film>/direction/sets.json (optional file): lights[] of the set are added to its scene (then the automatic
// key + ambient is not), animations[] move glb nodes (translate, rotate_deg about a pivot, relative to the exported pose)
// or set a listed light's intensity, keyed at absolute film frames. An animation whose node is not in the glb throws
// "sets.json animation node <name> is not in export/<set>.glb" for the shots of that set.
// Nothing reads the wall clock or Math.random: every frame is a function of its index.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const q = new URLSearchParams(location.search);
const DEBUG = q.get('debug') === '1', FALLBACK = q.get('fallback') === '1';
const filmParam = q.get('film');
if (!filmParam) throw new Error('missing ?film=<path to films/<title>>');

function dirUrl(p) {
  let u;
  if (/^[a-z][a-z0-9+.-]+:\/\//i.test(p)) u = p;
  else if (/^[A-Za-z]:[\\/]/.test(p)) u = 'file:///' + p.replace(/\\/g, '/');
  else u = new URL(p.replace(/\\/g, '/'), location.href).href;
  return u.endsWith('/') ? u : u + '/';
}
const FILM = dirUrl(filmParam);

const DEFAULT_LOOK = {
  tone_mapping: 'AgX', exposure: 1.0, contrast: 1.0, saturation: 1.0, gamma: 1.0,
  lift: [0, 0, 0], gain: [1, 1, 1], vignette: 0.25, grain: 0.015,
  background: '#14161c', fog: 0.0, ambient: 0.45,
  key: { color: '#fff1dc', intensity: 2.6, azimuth_deg: 40, elevation_deg: 45 },
};
const TONEMAPS = {
  none: THREE.NoToneMapping, linear: THREE.LinearToneMapping, reinhard: THREE.ReinhardToneMapping,
  cineon: THREE.CineonToneMapping, aces: THREE.ACESFilmicToneMapping, agx: THREE.AgXToneMapping,
  neutral: THREE.NeutralToneMapping,
};
const mergeLook = (a, b) => ({ ...a, ...(b || {}), key: { ...a.key, ...((b || {}).key || {}) } });

async function main() {
  const film = await (await fetch(FILM + 'direction/shots.json', { cache: 'no-store' })).json();
  const shots = film.shots;
  const FPS = film.fps || 24;
  const W = +q.get('w') || film.width || 1920, H = +q.get('h') || film.height || 1080;
  const SEED = +q.get('seed') || film.seed || 7;
  const FRAMES = shots[shots.length - 1].end;
  const baseLook = mergeLook(DEFAULT_LOOK, film.look_params);
  let setsJson = {};   // optional: builder, lights[], animations[] per set
  try { const r = await fetch(FILM + 'direction/sets.json', { cache: 'no-store' }); if (r.ok) { const j = await r.json(); setsJson = j.sets ?? j; } } catch { /* no sets.json */ }

  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.appendChild(renderer.domElement);
  const gl = renderer.getContext();
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const rendererName = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'webgl';

  // ---- grade pass: scene -> half-float target -> shader (lift/gain/gamma, saturation, contrast, vignette, grain) ->
  // screen, where renderer.toneMapping + colour space are applied by the shader chunks.
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  const gradeMat = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: {
      tDiffuse: { value: rt.texture }, contrast: { value: 1 }, saturation: { value: 1 }, gamma: { value: 1 },
      lift: { value: new THREE.Vector3() }, gain: { value: new THREE.Vector3(1, 1, 1) },
      vignette: { value: 0 }, grain: { value: 0 }, seed: { value: 0 }, res: { value: new THREE.Vector2(W, H) },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform float contrast, saturation, gamma, vignette, grain, seed;
      uniform vec3 lift, gain; uniform vec2 res; varying vec2 vUv;
      float hash(vec2 p){ p = fract(p * vec2(443.897, 441.423) + seed * 0.0137); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
      void main(){
        vec3 c = texture2D(tDiffuse, vUv).rgb;
        c = max(c * gain + lift, 0.0);
        c = pow(c, vec3(1.0 / gamma));
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = max(mix(vec3(l), c, saturation), 0.0);
        c = max((c - 0.18) * contrast + 0.18, 0.0);
        vec2 d = (vUv - 0.5) * vec2(res.x / res.y, 1.0);
        c *= 1.0 - vignette * smoothstep(0.35, 1.0, length(d));
        c += (hash(floor(vUv * res)) - 0.5) * grain;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const quadScene = new THREE.Scene();
  quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), gradeMat));
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // ---- sets
  const setNames = [...new Set(shots.map((s) => s.set))];
  const sets = new Map();
  const loader = new GLTFLoader();
  for (const name of setNames) {
    const used = shots.filter((s) => s.set === name);
    let entry = null;
    {
      try {
        const gltf = await loader.loadAsync(`${FILM}export/${name}.glb`);
        entry = { name, glb: true, scene: gltf.scene, clips: gltf.animations || [], used };
        entry.mixerWorld = new THREE.AnimationMixer(gltf.scene);
        entry.mixerCam = new THREE.AnimationMixer(gltf.scene);
        entry.worldActions = [];
        for (const c of entry.clips) if (!trackedByCam(c)) {
          const a = entry.mixerWorld.clipAction(c); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.play();   // deterministic via setTime, never loops
          entry.worldActions.push(a);
        }
        let hasLight = false;
        gltf.scene.traverse((o) => { if (o.isLight) hasLight = true; if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        if (addPlanLights(entry, setsJson[name])) hasLight = true;
        bindPlanAnimations(entry, setsJson[name]);
        entry.scene.userData.needsLights = !hasLight;
        buildEnv(entry);
        if (FALLBACK) addMissingNodes(entry);
      } catch (e) {
        const why = `missing export/${name}.glb (${String(e.message || e).split('\n')[0]})`;
        if (!FALLBACK) entry = { name, missing: why };
        else { console.warn(`set "${name}": ${why}; using placeholder`); entry = null; }
      }
    }
    if (!entry) entry = buildPlaceholder(name, used);
    sets.set(name, entry);
  }

  // sensor 36 mm, same as the shim's _vfov(lens, 36, aspect)
  const vfovOf = (lens, aspect) => { const half = 18 / lens; return 2 * Math.atan(aspect >= 1 ? half / aspect : half); };
  const BASE_TOL = 1.5 / FPS;
  // choose the camera clip + time base + lens ramp once per (set, camera, shot)
  function cameraInfo(set, obj, camName, shot) {
    set.camInfo ||= new Map();
    const key = camName + '|' + shot.id;
    if (set.camInfo.has(key)) return set.camInfo.get(key);
    const mine = (c) => c.tracks.some((tr) => tr.name.startsWith(camName + '.'));
    const clip = set.clips.find((c) => (c.name === camName + '_action' || c.name.startsWith(camName + '_')) && mine(c)) || set.clips.find(mine) || null;
    const ud = obj.userData || {};
    const num = (v) => (v == null || v === '' || !Number.isFinite(+v)) ? null : +v;
    const frameStart = num(ud.frame_start), frameLast = num(ud.frame_last), l0 = num(ud.lens_mm_start), l1 = num(ud.lens_mm_end);
    const info = { clip, base: 'local', lens: null, why: '' };
    if (clip) {
      let tmin = Infinity, tmax = -Infinity;
      for (const tr of clip.tracks) if (tr.name.startsWith(camName + '.') && tr.times.length) { tmin = Math.min(tmin, tr.times[0]); tmax = Math.max(tmax, tr.times[tr.times.length - 1]); }
      const startS = shot.start / FPS, lenS = (shot.end - shot.start) / FPS;
      const near = (a, b) => Math.abs(a - b) <= BASE_TOL;
      if (shot.start === 0) { info.base = 'global'; info.why = 'shot starts at 0 (global == local)'; }
      else if (frameStart != null && frameStart > 0 && near(tmin, frameStart / FPS)) { info.base = 'global'; info.why = 'extras frame_start matches first key'; }
      else if (frameStart != null && frameStart > 0 && near(tmin, 0)) {
        // slid clip: the exporter moved the keys to 0 (slide_to_zero). Only the fallback variant may play it on local time.
        if (!FALLBACK) throw new Error(`${shot.id}: ${camName} keyed from 0, expected frame_start ${frameStart} (re-export with slide_to_zero off)`);
        info.base = 'local'; info.why = 'extras frame_start set but first key at 0 (slid, fallback)';
      }
      else if (near(tmin, startS) || tmax > lenS + BASE_TOL) { info.base = 'global'; info.why = 'first key at shot.start or clip longer than shot'; }
      else if (near(tmin, 0)) { info.base = 'local'; info.why = 'first key at 0'; }
      else { info.base = 'global'; info.why = 'ambiguous, default global'; }
      console.log(`camera ${camName} (${shot.id}): clip "${clip.name}" keys ${tmin.toFixed(3)}..${tmax.toFixed(3)} s, time base ${info.base} (${info.why})`);
    }
    if (l0 != null && l1 != null && Math.abs(l1 - l0) > 1e-3) {
      const last = frameLast ?? (shot.end - 1), first = frameStart ?? shot.start;
      info.lens = [l0, l1, Math.max(0, last - first)];
    }
    set.camInfo.set(key, info);
    return info;
  }
  function trackedByCam(clip) { return clip.tracks.length > 0 && clip.tracks.every((t) => t.name.startsWith('CAM_')); }

  function buildEnv(e) {
    // Our own fill + key light: always for placeholder sets, only when the glb brings no lights.
    if (e.glb && !e.scene.userData.needsLights) return;
    e.hemi = new THREE.HemisphereLight(0xffffff, 0x303038, 1);
    e.key = new THREE.DirectionalLight(0xffffff, 1);
    e.scene.add(e.hemi, e.key, e.key.target);
    e.key.castShadow = true; e.key.shadow.mapSize.set(2048, 2048);
    Object.assign(e.key.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 0.1, far: 60 });
  }

  // ---- set rig from sets.json: lights[] and animations[] (shapes checked by tools/lib/sets_lib.mjs)
  function addPlanLights(e, cfg) {
    e.planLights = new Map();
    for (const L of cfg?.lights || []) {
      const col = new THREE.Color(L.color || '#ffffff');
      let o;
      if (L.type === 'ambient') o = new THREE.AmbientLight(col, L.intensity);
      else if (L.type === 'point') o = new THREE.PointLight(col, L.intensity, L.distance ?? 0, L.decay ?? 2);
      else if (L.type === 'spot') o = new THREE.SpotLight(col, L.intensity, L.distance ?? 0, THREE.MathUtils.degToRad(L.angle_deg ?? 30), L.penumbra ?? 0.2, L.decay ?? 2);
      else if (L.type === 'directional') o = new THREE.DirectionalLight(col, L.intensity);
      else throw new Error(`sets.json "${e.name}": light type ${L.type}`);
      o.name = L.name;
      if (L.position) o.position.fromArray(L.position);
      if (o.target) { o.target.position.fromArray(L.target || [0, 0, 0]); e.scene.add(o.target); }
      if (L.cast_shadow && o.shadow) {
        o.castShadow = true; o.shadow.mapSize.set(1024, 1024); o.shadow.bias = -0.0005;
        if (o.isDirectionalLight) Object.assign(o.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 0.1, far: 60 });
      }
      e.scene.add(o); e.planLights.set(L.name, o);
    }
    return e.planLights.size > 0;
  }
  function bindPlanAnimations(e, cfg) {
    e.planAnims = []; e.planMissing = null;
    const byNode = new Map();
    for (const a of cfg?.animations || []) {
      if (a.path === 'intensity') { const light = e.planLights.get(a.node); if (light) e.planAnims.push({ light, a }); else e.planMissing ||= a.node; continue; }
      const obj = e.scene.getObjectByName(a.node);
      if (!obj) { e.planMissing ||= a.node; continue; }
      if (!byNode.has(obj)) { obj.updateMatrix(); const rec = { obj, base: obj.matrix.clone(), origin: obj.position.clone(), parts: [] }; byNode.set(obj, rec); e.planAnims.push(rec); }
      byNode.get(obj).parts.push(a);
    }
    if (e.planMissing) console.warn(`set "${e.name}": sets.json animation node ${e.planMissing} is not in export/${e.name}.glb`);
  }
  // value of a keyed track at film frame f: held before the first and after the last key
  function keyAt(keys, f, kind) {
    if (f <= keys[0].frame) return [keys[0], keys[0], 0];
    const last = keys[keys.length - 1];
    if (f >= last.frame) return [last, last, 0];
    let i = 0; while (keys[i + 1].frame <= f) i++;
    return [keys[i], keys[i + 1], ease(kind || 'linear', (f - keys[i].frame) / (keys[i + 1].frame - keys[i].frame))];
  }
  const mixV = (a, b, p) => [lerp(a[0], b[0], p), lerp(a[1], b[1], p), lerp(a[2], b[2], p)];
  const _m = new THREE.Matrix4(), _t = new THREE.Matrix4(), _e = new THREE.Euler();
  function applyPlanAnimations(e, f) {
    for (const r of e.planAnims || []) {
      if (r.light) { const [a, b, p] = keyAt(r.a.keys, f, r.a.ease); r.light.intensity = lerp(a.value, b.value, p); continue; }
      _m.identity();
      for (const part of r.parts) {
        const [a, b, p] = keyAt(part.keys, f, part.ease), v = mixV(a.value, b.value, p);
        if (part.path === 'translate') _m.multiply(_t.makeTranslation(v[0], v[1], v[2]));
        else {
          const pv = part.pivot || r.origin.toArray();
          _m.multiply(_t.makeTranslation(pv[0], pv[1], pv[2]));
          _m.multiply(_t.makeRotationFromEuler(_e.set(THREE.MathUtils.degToRad(v[0]), THREE.MathUtils.degToRad(v[1]), THREE.MathUtils.degToRad(v[2]), 'XYZ')));
          _m.multiply(_t.makeTranslation(-pv[0], -pv[1], -pv[2]));
        }
      }
      r.obj.matrixAutoUpdate = false; r.obj.matrix.copy(_m).multiply(r.base); r.obj.matrixWorldNeedsUpdate = true;
    }
  }

  // ---- camera from the shot plan (shots.json camera block)
  const isV3 = (v) => Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === 'number' && Number.isFinite(n));
  const hasPlanCamera = (shot) => isV3(shot.camera?.position) && isV3(shot.camera?.target);
  const planCam = new THREE.PerspectiveCamera(40, 1, 0.05, 300);
  const planLogged = new Set();
  function planCamera(shot, f) {
    const c = shot.camera;
    let pos = c.position, tgt = c.target, lens = +c.lens_mm || 35;
    if (Array.isArray(c.keys) && c.keys.length) {
      const [a, b, p] = keyAt(c.keys, f, c.ease);
      pos = mixV(a.position, b.position, p); tgt = mixV(a.target, b.target, p);
      lens = lerp(+a.lens_mm || lens, +b.lens_mm || lens, p);
    }
    planCam.position.fromArray(pos); planCam.up.set(0, 1, 0); planCam.lookAt(tgt[0], tgt[1], tgt[2]);
    planCam.aspect = W / H; planCam.fov = THREE.MathUtils.radToDeg(vfovOf(lens, W / H)); planCam.updateProjectionMatrix();
    if (!planLogged.has(shot.id)) { planLogged.add(shot.id); console.log(`${shot.id} camera: shots.json`); }
    return planCam;
  }

  function hashStr(s) { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function colorFor(s, sat = 0.55, lig = 0.55) { return new THREE.Color().setHSL((hashStr(s) % 360) / 360, sat, lig); }
  function label(text, color) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, 0, 512, 128);
    g.fillStyle = color; g.font = 'bold 56px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text.length > 18 ? text.slice(0, 17) + '.' : text, 256, 64);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, toneMapped: false }));
    sp.scale.set(1.6, 0.4, 1); sp.renderOrder = 10;
    return sp;
  }

  function buildPlaceholder(name, used) {
    const scene = new THREE.Scene();
    const chars = [...new Set(used.flatMap((s) => s.characters || []))].sort();
    const props = [...new Set(used.flatMap((s) => s.props || []))].sort();
    const e = { name, glb: false, scene, used, chars: new Map(), props: new Map(), pos: new Map() };
    const tint = colorFor(name, 0.25, 0.22);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: tint.clone().multiplyScalar(1.6), roughness: 0.95 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const grid = new THREE.GridHelper(60, 60, 0x888888, 0x555555); grid.position.y = 0.002;
    grid.material.transparent = true; grid.material.opacity = 0.35; scene.add(grid);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 8), new THREE.MeshStandardMaterial({ color: tint, roughness: 1 }));
    wall.position.set(0, 4, -6); wall.receiveShadow = true; scene.add(wall);
    const title = label(name, '#ffffff'); title.scale.set(4, 1, 1); title.position.set(0, 6.5, -5.9); scene.add(title);
    chars.forEach((cn, i) => {
      const x = (i - (chars.length - 1) / 2) * 1.3;
      const g = new THREE.Group(); g.position.set(x, 0, 0);
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.1, 4, 16), new THREE.MeshStandardMaterial({ color: colorFor(cn), roughness: 0.6 }));
      body.position.y = 0.83; body.castShadow = true; g.add(body);
      const lb = label(cn, '#ffe9a8'); lb.position.y = 2.15; g.add(lb);
      scene.add(g); e.chars.set(cn, g); e.pos.set(cn, new THREE.Vector3(x, 1.3, 0));
    });
    props.forEach((pn, i) => {
      const x = (i - (props.length - 1) / 2) * 1.6, z = -2;
      const g = new THREE.Group(); g.position.set(x, 0, z);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), new THREE.MeshStandardMaterial({ color: colorFor(pn, 0.4, 0.45), roughness: 0.7 }));
      box.position.y = 0.35; box.castShadow = true; g.add(box);
      const lb = label(pn, '#b8e6ff'); lb.position.y = 1.2; g.add(lb);
      scene.add(g); e.props.set(pn, g);
    });
    buildEnv(e);
    return e;
  }

  // fallback with a glb: labelled placeholders only for characters/props whose CHR_<KEY>/PROP_<KEY> node is missing
  // (KEY like the shim's obj_key; a Blender duplicate suffix ".001" also counts as present)
  function addMissingNodes(e) {
    const key = (n) => String(n).replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').toUpperCase();
    const names = new Set(); e.scene.traverse((o) => names.add(String(o.name).replace(/\.\d{3}$/, '').toUpperCase()));
    e.chars = new Map(); e.props = new Map(); e.pos = new Map();
    const chars = [...new Set(e.used.flatMap((s) => s.characters || []))].filter((c) => !names.has(`CHR_${key(c)}`)).sort();
    const props = [...new Set(e.used.flatMap((s) => s.props || []))].filter((p) => !names.has(`PROP_${key(p)}`)).sort();
    chars.forEach((cn, i) => {
      const x = (i - (chars.length - 1) / 2) * 1.3, g = new THREE.Group(); g.position.set(x, 0, 0.5);
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.1, 4, 16), new THREE.MeshStandardMaterial({ color: colorFor(cn), roughness: 0.6 }));
      body.position.y = 0.83; body.castShadow = true; g.add(body);
      const lb = label(cn, '#ffe9a8'); lb.position.y = 2.15; g.add(lb);
      e.scene.add(g); e.chars.set(cn, g);
    });
    props.forEach((pn, i) => {
      const x = (i - (props.length - 1) / 2) * 1.6, g = new THREE.Group(); g.position.set(x, 0, -1.5);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), new THREE.MeshStandardMaterial({ color: colorFor(pn, 0.4, 0.45), roughness: 0.7 }));
      box.position.y = 0.35; box.castShadow = true; g.add(box);
      const lb = label(pn, '#b8e6ff'); lb.position.y = 1.2; g.add(lb);
      e.scene.add(g); e.props.set(pn, g);
    });
    if (chars.length || props.length) console.warn(`set "${e.name}": fallback placeholders for ${[...chars.map((c) => 'CHR ' + c), ...props.map((p) => 'PROP ' + p)].join(', ')}`);
  }

  // ---- derived camera (fallback) -------------------------------------------------------------------------------
  const SIZE_H = { ECU: 0.3, BCU: 0.3, XCU: 0.3, CU: 0.55, MCU: 0.9, MS: 1.6, MWS: 2.4, MLS: 2.4, COWBOY: 2.0, WS: 5, LS: 5, EWS: 14, ELS: 14, OTS: 1.4, '2S': 2.2 };
  const ease = (kind, p) => {
    if (kind === 'linear') return p;
    if (kind === 'ease-in') return p * p;
    if (kind === 'ease-out') return 1 - (1 - p) * (1 - p);
    if (kind === 'inertia') return 0.35 * p + 0.65 * (p * p * (3 - 2 * p));
    return p * p * (3 - 2 * p);
  };
  const lerp = (a, b, t) => a + (b - a) * t;
  function deriveCamera(shot, set, t, cam) {
    const c = shot.camera && typeof shot.camera === 'object' ? shot.camera : {};
    const mv = typeof c.move === 'string' ? { line: c.move } : (c.move || {});
    const line = String(mv.line || '').toLowerCase();
    const dur = (shot.end - shot.start) / FPS;
    const secs = /(\d+(?:\.\d+)?)\s*s\b/.exec(line);
    const mdur = Math.min(secs ? +secs[1] : dur, dur) || dur;
    const kind = ['inertia', 'linear', 'ease-in-out', 'ease-in', 'ease-out'].find((k) => line.includes(k)) || 'ease-in-out';
    const p = ease(kind, Math.min(1, t / mdur));
    const sign = line.includes('left') ? -1 : 1;
    const down = line.includes('down') || line.includes('descend');

    // subject point: centroid of this shot's characters in the placeholder set, else the set's centre
    let target = new THREE.Vector3(0, 1.0, -0.5);
    if (set && set.pos?.size && (shot.characters || []).length) {
      const ps = shot.characters.map((n) => set.pos.get(n)).filter(Boolean);
      if (ps.length) { target = ps.reduce((a, b) => a.add(b), new THREE.Vector3()).multiplyScalar(1 / ps.length); target.y = Math.min(target.y, 1.3); }
    } else if (set && set.glb) {
      const box = new THREE.Box3().setFromObject(set.scene);
      if (!box.isEmpty()) { box.getCenter(target); target.y = Math.min(target.y, 1.4); }
    }
    let lens = +c.lens_mm || 35;
    const sizeKey = String(c.size || 'MS').toUpperCase().split(/[ \/(]/)[0];
    let frameH = SIZE_H[sizeKey] ?? 1.6;
    if ((shot.characters || []).length > 1 && frameH < 2.2) frameH *= 1.6;
    const angle = String(c.angle || 'eye').toLowerCase();
    let el = angle.includes('low') ? -18 : angle.includes('high') ? 30 : /top|overhead|bird/.test(angle) ? 80 : 4;
    let az = (hashStr(shot.id) % 41) - 20;
    let yawPan = 0, pitchTilt = 0, lateral = 0, distK = 1, lensK = 1, lift = 0;

    const has = (n) => line.startsWith(n) || line.includes(n);
    if (has('dolly in') || has('push-in') || has('push in') || has('push')) distK = lerp(1.4, 0.8, p);
    else if (has('dolly out') || has('pull-back') || has('pull back') || has('pull')) distK = lerp(0.8, 1.4, p);
    else if (has('zoom in')) lensK = lerp(1, 1.7, p);
    else if (has('zoom out')) lensK = lerp(1.7, 1, p);
    else if (has('pan') || has('whip')) yawPan = sign * lerp(-9, 9, p);
    else if (has('tilt')) pitchTilt = (down ? -1 : 1) * lerp(-6, 6, p);
    else if (has('truck') || has('tracking')) lateral = sign * lerp(-0.7, 0.7, p);
    else if (has('orbit') || has('arc')) az += sign * lerp(-22, 22, p);
    else if (has('crane') || has('pedestal')) lift = (down ? 1 : 0) * 0 + (down ? lerp(1.2, 0, p) : lerp(0, 1.2, p));
    else if (mv.moving_at_start && mv.type !== 'locked' && line && !has('locked')) distK = lerp(1.15, 0.9, p);   // unknown name: gentle push
    const handheld = has('handheld') || mv.type === 'handheld';
    lens *= lensK;
    const vfov = 2 * Math.atan((36 / (W / H)) / 2 / lens);
    const d = (frameH / 2) / Math.tan(vfov / 2) * distK;
    const ra = THREE.MathUtils.degToRad(az), re = THREE.MathUtils.degToRad(el);
    const pos = new THREE.Vector3(Math.sin(ra) * Math.cos(re), Math.sin(re), Math.cos(ra) * Math.cos(re)).multiplyScalar(d).add(target);
    pos.y = Math.max(pos.y + lift, 0.15);
    const right = new THREE.Vector3(Math.cos(ra), 0, -Math.sin(ra));
    pos.addScaledVector(right, lateral * Math.max(d * 0.3, 0.3));
    const tg = target.clone().addScaledVector(right, lateral * Math.max(d * 0.3, 0.3));
    const dir = tg.clone().sub(pos);
    let hy = 0, hp = 0;
    if (handheld) { hy = 0.4 * Math.sin(t * 5.1 + 1) + 0.2 * Math.sin(t * 11.3); hp = 0.3 * Math.sin(t * 4.3 + 2) + 0.15 * Math.sin(t * 9.7); }
    dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(-(yawPan + hy)));
    dir.applyAxisAngle(right, THREE.MathUtils.degToRad(pitchTilt + hp));
    cam.position.copy(pos);
    cam.up.set(0, 1, 0);
    cam.lookAt(pos.clone().add(dir));
    cam.fov = THREE.MathUtils.radToDeg(vfov); cam.aspect = W / H; cam.near = 0.05; cam.far = 300;
    cam.updateProjectionMatrix();
    return cam;
  }
  const fallbackCam = new THREE.PerspectiveCamera(40, W / H, 0.05, 300);

  // ---- per-frame --------------------------------------------------------------------------------------------
  const tc = (f) => { const s = Math.floor(f / FPS); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}:${String(f % FPS).padStart(2, '0')}`; };
  const shotAt = (f) => shots.find((s) => f >= s.start && f < s.end) || shots[shots.length - 1];
  let lastInfo = null;

  function renderFrame(i) {
    const f = Math.max(0, Math.min(FRAMES - 1, Math.round(i)));
    const shot = shotAt(f), local = f - shot.start, t = local / FPS, gt = f / FPS;
    const set = sets.get(shot.set);
    if (set.missing) throw new Error(`${shot.id}: ${set.missing}`);
    const look = mergeLook(baseLook, shot.look_params);
    const scene = set.scene;
    let cam = null, source = 'derived';

    if (set.glb) {
      // a finished LoopOnce+clamp action is left paused; setTime() zeroes its time but a paused action never advances again,
      // so every frame after the first one past the clip end would show the clip's FIRST pose. Reset before seeking.
      for (const a of set.worldActions) a.reset();
      set.mixerWorld.setTime(gt);
      if (set.planMissing) throw new Error(`${shot.id}: sets.json animation node ${set.planMissing} is not in export/${shot.set}.glb`);
      applyPlanAnimations(set, f);
      const camName = shot.camera_object || `CAM_${shot.id}`;
      const obj = scene.getObjectByName(camName);
      if (obj && obj.isCamera) {
        const ci = cameraInfo(set, obj, camName, shot);
        set.mixerCam.stopAllAction();
        if (ci.clip) {
          const act = set.mixerCam.clipAction(ci.clip); act.setLoop(THREE.LoopOnce, 1); act.clampWhenFinished = true; act.play();
          set.mixerCam.setTime(ci.base === 'global' ? gt : t);
        }
        scene.updateMatrixWorld(true);
        obj.aspect = W / H;
        if (obj.isPerspectiveCamera) {
          if (ci.lens) obj.fov = THREE.MathUtils.radToDeg(vfovOf(lerp(ci.lens[0], ci.lens[1], ci.lens[2] > 0 ? Math.min(1, Math.max(0, local / ci.lens[2])) : 0), W / H));
          obj.updateProjectionMatrix();
        }
        cam = obj; source = ci.clip ? `glb+clip:${ci.base}${ci.lens ? '+lens' : ''}` : 'glb';
      } else if (hasPlanCamera(shot)) { scene.updateMatrixWorld(true); cam = planCamera(shot, f); source = 'shots.json'; }
      else if (!FALLBACK) throw new Error(`${shot.id}: missing node ${camName} in export/${shot.set}.glb`);
      else scene.updateMatrixWorld(true);
      for (const [n, g] of set.chars || []) g.visible = (shot.characters || []).includes(n);
      for (const [n, g] of set.props || []) g.visible = (shot.props || []).includes(n);
    } else {
      for (const [n, g] of set.chars) g.visible = (shot.characters || []).includes(n);
      for (const [n, g] of set.props) g.visible = (shot.props || []).includes(n);
    }
    if (!cam && hasPlanCamera(shot)) { cam = planCamera(shot, f); source = 'shots.json'; }
    if (!cam) cam = deriveCamera(shot, set, t, fallbackCam);

    // look
    renderer.toneMapping = TONEMAPS[String(look.tone_mapping).toLowerCase()] ?? THREE.AgXToneMapping;
    renderer.toneMappingExposure = look.exposure;
    scene.background = new THREE.Color(look.background);
    scene.fog = look.fog > 0 ? new THREE.FogExp2(new THREE.Color(look.background).getHex(), look.fog) : null;
    if (set.hemi) { set.hemi.intensity = look.ambient; set.hemi.color.set(look.background).lerp(new THREE.Color(0xffffff), 0.5); }
    if (set.key) {
      const az = THREE.MathUtils.degToRad(look.key.azimuth_deg), el = THREE.MathUtils.degToRad(look.key.elevation_deg);
      set.key.color.set(look.key.color); set.key.intensity = look.key.intensity;
      set.key.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(20);
      set.key.target.position.set(0, 0, 0); set.key.target.updateMatrixWorld(); set.key.updateMatrixWorld();
    }
    const u = gradeMat.uniforms;
    u.contrast.value = look.contrast; u.saturation.value = look.saturation; u.gamma.value = look.gamma;
    u.lift.value.fromArray(look.lift); u.gain.value.fromArray(look.gain);
    u.vignette.value = look.vignette; u.grain.value = look.grain; u.seed.value = (SEED * 7919 + f) % 100003;

    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam);
    renderer.setRenderTarget(null); renderer.render(quadScene, quadCam);
    lastInfo = { f, shot, local, source, lens: lensOf(cam) };
  }

  // focal length (mm, 36 mm sensor) back from the camera's vertical fov: inverse of vfovOf
  function lensOf(c) {
    if (!c || !c.isPerspectiveCamera) return null;
    const a = c.aspect || W / H, half = Math.tan(THREE.MathUtils.degToRad(c.fov) / 2) * (a >= 1 ? a : 1);
    return half > 0 ? 18 / half : null;
  }

  let overlay = null;
  function burnIn() {
    if (!overlay) { overlay = document.createElement('canvas'); overlay.width = W; overlay.height = H; }
    const g = overlay.getContext('2d');
    g.drawImage(renderer.domElement, 0, 0);
    const { f, shot, local, source, lens } = lastInfo;
    const fs = Math.max(11, Math.round(H / 30));
    g.font = `bold ${fs}px monospace`; g.textBaseline = 'top';
    const lines = [`${shot.id}  ${shot.set}  [${source}]`, `f${f}  ${tc(f)}  local ${local}/${shot.end - shot.start}  ${lens != null ? lens.toFixed(1) + ' mm' : 'ortho'}`];
    const dl = (shot.dialogue || []).find((d) => f >= d.start && f < d.end);
    if (dl) lines.push(`${dl.cue}: ${dl.line}`);
    g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, 0, W, fs * 1.3 * lines.length + 8);
    g.fillStyle = '#ffffff';
    lines.forEach((l, k) => g.fillText(l, 8, 6 + k * fs * 1.3));
    return overlay;
  }

  window.renderFrame = renderFrame;
  window.captureFrame = (i, type = 'image/png', quality = 0.95) => {
    renderFrame(i);
    return (DEBUG ? burnIn() : renderer.domElement).toDataURL(type, quality);
  };
  return { frames: FRAMES, fps: FPS, width: W, height: H, renderer: rendererName, title: film.title };
}

let resolveReady, rejectReady;
window.READY = new Promise((ok, no) => { resolveReady = ok; rejectReady = no; });
window.captureFrame = () => { throw new Error('player not ready'); };
main().then(resolveReady, (e) => { console.error(e); rejectReady(e); });
