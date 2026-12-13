// claude-movie-studio three.js player. Frame contract for vendor/cinecode/capture.mjs:
//   window.READY             Promise<{frames, fps, width, height, renderer}>
//   window.captureFrame(i)   renders global frame i (pure function of i + shots.json + .glb) and returns a data URL
//
// URL params (all optional except film):
//   film=<path>   the film folder (films/<title>), relative to THIS page's URL (e.g. ../films/_smoke) or absolute
//                 (D:/claude-movie-studio/films/x). Reads <film>/direction/shots.json and <film>/export/<set>.glb
//   w, h          output size (default: shots.json width/height). Draft = half size.
//   seed          grain seed (default: shots.json seed or 7)
//   debug=1       burn in shot id, frame, timecode, camera source, current lens (mm) and the current dialogue line
//   fallback=1    fill only what is missing: a set without export/<set>.glb gets the placeholder set, a shot without its
//                 CAM_<id> node gets the derived camera, a character/prop without its CHR_/PROP_ node gets a labelled
//                 placeholder inside the glb set. An existing glb is always used.
//   mode=draft    cheap post path: no depth of field, bloom at half resolution (render.mjs sets mode=draft|final)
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
// LOOK (per shot, later wins): built-in defaults < shots.json look_params < direction/look.json film < look.json
// scenes.<scene number> < shot.look_params. look.json (written by tools/look.mjs from the director card; keys in
// tools/lib/look.mjs) is optional: without it the look is shots.json look_params as before. With it the tone mapping
// defaults to ACES. Exposure = exposure * 2^exposure_ev. grade.temperature/tint are a white balance on the gain.
// POST CHAIN (three.js add-ons only; used for a shot when bloom, a LUT or depth of field is on, otherwise the single
// grade pass below runs as before): RenderPass -> BokehPass (dof; final only) -> UnrealBloomPass -> grade (lift/gain/
// gamma, saturation, contrast, vignette, grain; linear light) -> OutputPass (tone mapping + sRGB) -> LUTPass (.cube).
// LUTs: grade.lut = built-in name (render/luts/<name>.cube) or a film-relative .cube path; all preloaded before READY.
// HDRI: direction/sets.json sets.<set>.hdri (film-relative .hdr) lights the set as scene.environment (PMREM);
// hdri_intensity (default 1), hdri_rotation_deg (default 0), hdri_background true shows it instead of look.background.
// A set with an hdri gets no hemisphere fill (the environment is the ambient). A named hdri that cannot be loaded
// fails that set's shots with "missing hdri <path>" unless fallback=1.
// A set glb is wrapped in a THREE.Scene, so look.background and look.fog apply to glb sets too.
// Nothing reads the wall clock or Math.random: every frame is a function of its index.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { LUTCubeLoader } from 'three/addons/loaders/LUTCubeLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { LUTPass } from 'three/addons/postprocessing/LUTPass.js';

const q = new URLSearchParams(location.search);
const DEBUG = q.get('debug') === '1', FALLBACK = q.get('fallback') === '1', DRAFT = q.get('mode') === 'draft';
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
  exposure_ev: 0, bloom: { strength: 0, radius: 0.4, threshold: 0.85 },
  grade: { temperature: 0, tint: 0, lut: null, lut_intensity: 1 }, dof: null,
};
const TONEMAPS = {
  none: THREE.NoToneMapping, linear: THREE.LinearToneMapping, reinhard: THREE.ReinhardToneMapping,
  cineon: THREE.CineonToneMapping, aces: THREE.ACESFilmicToneMapping, agx: THREE.AgXToneMapping,
  neutral: THREE.NeutralToneMapping,
};
const mergeLook = (a, b) => {
  b = b || {};
  const sub = (k) => ({ ...(a[k] || {}), ...(b[k] || {}) });
  return { ...a, ...b, key: sub('key'), bloom: sub('bloom'), grade: sub('grade'), dof: 'dof' in b ? (b.dof ? { ...(a.dof || {}), ...b.dof } : null) : a.dof };
};
const optJson = async (url) => { try { const r = await fetch(url, { cache: 'no-store' }); return r.ok ? await r.json() : null; } catch { return null; } };

async function main() {
  const film = await (await fetch(FILM + 'direction/shots.json', { cache: 'no-store' })).json();
  const shots = film.shots;
  const FPS = film.fps || 24;
  const W = +q.get('w') || film.width || 1920, H = +q.get('h') || film.height || 1080;
  const SEED = +q.get('seed') || film.seed || 7;
  const FRAMES = shots[shots.length - 1].end;
  const lookJson = await optJson(FILM + 'direction/look.json');
  const setsJson = ((await optJson(FILM + 'direction/sets.json')) || {}).sets || {};
  let baseLook = mergeLook(DEFAULT_LOOK, film.look_params);
  if (lookJson) baseLook = mergeLook(baseLook, { tone_mapping: 'ACES', ...(lookJson.film || {}) });
  const lookCache = new Map();
  const lookFor = (shot) => {
    if (!lookCache.has(shot.id)) lookCache.set(shot.id, mergeLook(mergeLook(baseLook, lookJson?.scenes?.[String(shot.scene?.number)]), shot.look_params));
    return lookCache.get(shot.id);
  };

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
  const gradeMaterial = (toScreen) => new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: {
      tDiffuse: { value: toScreen ? rt.texture : null }, contrast: { value: 1 }, saturation: { value: 1 }, gamma: { value: 1 },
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
        ${toScreen ? '#include <tonemapping_fragment>\n        #include <colorspace_fragment>' : ''}
      }`,
  });
  const gradeMat = gradeMaterial(true);          // single-pass path: grade + tone mapping + colour space to the screen
  const quadScene = new THREE.Scene();
  quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), gradeMat));
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // ---- post chain (three.js add-ons): used per shot when bloom, a LUT or depth of field is on
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
  const renderPass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera(40, W / H, 0.05, 300));
  const bokehPass = new BokehPass(renderPass.scene, renderPass.camera, { focus: 5, aperture: 0, maxblur: 0.01 });
  const bokehRender = bokehPass.render.bind(bokehPass);
  bokehPass.render = (...a) => {      // the depth pre-pass must not draw a texture background (it would be read as depth)
    const sc = bokehPass.scene, bg = sc.background; sc.background = null;
    try { bokehRender(...a); } finally { sc.background = bg; }
  };
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(W, H), 0, 0.4, 0.85);
  const gradePass = new ShaderPass(gradeMaterial(false), 'tDiffuse');
  const outputPass = new OutputPass();
  const lutPass = new LUTPass({ intensity: 1 });
  for (const p of [renderPass, bokehPass, bloomPass, gradePass, outputPass, lutPass]) composer.addPass(p);
  if (DRAFT) bloomPass.setSize(Math.max(2, Math.round(W / 2)), Math.max(2, Math.round(H / 2)));   // cheap draft bloom
  // LUTs named by any look level, loaded once
  const luts = new Map();
  const lutUrl = (n) => (/[/.]/.test(n) ? FILM + n : new URL(`luts/${n}.cube`, location.href).href);
  const lutNames = new Set([baseLook, ...Object.values(lookJson?.scenes || {}), ...shots.map((s) => s.look_params)].map((l) => l?.grade?.lut).filter(Boolean));
  for (const n of lutNames) {
    try { luts.set(n, (await new LUTCubeLoader().loadAsync(lutUrl(n))).texture3D); }
    catch (e) { throw new Error(`missing lut ${n} (${String(e.message || e).split('\n')[0]})`); }
  }
  const pmrem = new THREE.PMREMGenerator(renderer);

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
        const root = new THREE.Scene(); root.name = `SET_${name}`; root.add(gltf.scene);   // a Scene, so background, fog and environment apply
        entry = { name, glb: true, scene: root, clips: gltf.animations || [], used };
        entry.mixerWorld = new THREE.AnimationMixer(gltf.scene);
        entry.mixerCam = new THREE.AnimationMixer(gltf.scene);
        entry.worldActions = [];
        for (const c of entry.clips) if (!trackedByCam(c)) {
          const a = entry.mixerWorld.clipAction(c); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.play();   // deterministic via setTime, never loops
          entry.worldActions.push(a);
        }
        let hasLight = false;
        gltf.scene.traverse((o) => { if (o.isLight) hasLight = true; if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        entry.scene.userData.needsLights = !hasLight;
        entry.hdri = setsJson[name]?.hdri || null;
        buildEnv(entry);
        if (FALLBACK) addMissingNodes(entry);
      } catch (e) {
        const why = `missing export/${name}.glb (${String(e.message || e).split('\n')[0]})`;
        if (!FALLBACK) entry = { name, missing: why };
        else { console.warn(`set "${name}": ${why}; using placeholder`); entry = null; }
      }
    }
    if (!entry) entry = buildPlaceholder(name, used);
    if (!entry.missing) await loadHdri(entry);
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

  // sets.json sets.<set>.hdri -> scene.environment (image-based light). Function declaration: hoisted above the set loop.
  async function loadHdri(e) {
    const sj = setsJson[e.name] || {};
    if (!sj.hdri) return;
    try {
      const tex = await new HDRLoader().loadAsync(FILM + sj.hdri);
      tex.mapping = THREE.EquirectangularReflectionMapping;
      e.scene.environment = pmrem.fromEquirectangular(tex).texture;
      e.scene.environmentIntensity = Number.isFinite(+sj.hdri_intensity) ? +sj.hdri_intensity : 1;
      const rot = THREE.MathUtils.degToRad(+sj.hdri_rotation_deg || 0);
      e.scene.environmentRotation.set(0, rot, 0);
      if (sj.hdri_background === true) { e.envBackground = tex; e.scene.backgroundIntensity = e.scene.environmentIntensity; e.scene.backgroundRotation.set(0, rot, 0); }
      console.log(`set "${e.name}": hdri ${sj.hdri} (intensity ${e.scene.environmentIntensity})`);
    } catch (err) {
      const why = `missing hdri ${sj.hdri} (set "${e.name}": ${String(err.message || err).split('\n')[0]})`;
      if (!FALLBACK) { e.missing = why; return; }      // fails this set's shots only, like a missing glb
      console.warn(`${why}; rendering without it`);
    }
  }

  function buildEnv(e) {
    // Our own fill + key light: always for placeholder sets, only when the glb brings no lights.
    if (e.glb && !e.scene.userData.needsLights) return;
    e.key = new THREE.DirectionalLight(0xffffff, 1);
    e.scene.add(e.key, e.key.target);
    if (!(e.hdri ?? setsJson[e.name]?.hdri)) { e.hemi = new THREE.HemisphereLight(0xffffff, 0x303038, 1); e.scene.add(e.hemi); }   // an hdri is the ambient
    e.key.castShadow = true; e.key.shadow.mapSize.set(2048, 2048);
    Object.assign(e.key.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 0.1, far: 60 });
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
    const look = lookFor(shot);
    const scene = set.scene;
    let cam = null, source = 'derived';

    if (set.glb) {
      // a finished LoopOnce+clamp action is left paused; setTime() zeroes its time but a paused action never advances again,
      // so every frame after the first one past the clip end would show the clip's FIRST pose. Reset before seeking.
      for (const a of set.worldActions) a.reset();
      set.mixerWorld.setTime(gt);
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
      } else if (!FALLBACK) throw new Error(`${shot.id}: missing node ${camName} in export/${shot.set}.glb`);
      else scene.updateMatrixWorld(true);
      for (const [n, g] of set.chars || []) g.visible = (shot.characters || []).includes(n);
      for (const [n, g] of set.props || []) g.visible = (shot.props || []).includes(n);
    } else {
      for (const [n, g] of set.chars) g.visible = (shot.characters || []).includes(n);
      for (const [n, g] of set.props) g.visible = (shot.props || []).includes(n);
    }
    if (!cam) cam = deriveCamera(shot, set, t, fallbackCam);

    // look
    renderer.toneMapping = TONEMAPS[String(look.tone_mapping).toLowerCase()] ?? THREE.AgXToneMapping;
    renderer.toneMappingExposure = look.exposure * Math.pow(2, look.exposure_ev || 0);
    scene.background = set.envBackground || new THREE.Color(look.background);
    scene.fog = look.fog > 0 ? new THREE.FogExp2(new THREE.Color(look.background).getHex(), look.fog) : null;
    if (set.hemi) { set.hemi.intensity = look.ambient; set.hemi.color.set(look.background).lerp(new THREE.Color(0xffffff), 0.5); }
    if (set.key) {
      const az = THREE.MathUtils.degToRad(look.key.azimuth_deg), el = THREE.MathUtils.degToRad(look.key.elevation_deg);
      set.key.color.set(look.key.color); set.key.intensity = look.key.intensity;
      set.key.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(20);
      set.key.target.position.set(0, 0, 0); set.key.target.updateMatrixWorld(); set.key.updateMatrixWorld();
    }
    // white balance from grade.temperature (+ warm) and grade.tint (+ magenta), luminance-neutral, folded into the gain
    const T = +look.grade.temperature || 0, Ti = +look.grade.tint || 0;
    const wb = [1 + 0.25 * T + 0.1 * Ti, 1 - 0.2 * Ti, 1 - 0.25 * T + 0.1 * Ti], wl = 0.2126 * wb[0] + 0.7152 * wb[1] + 0.0722 * wb[2];
    const lut = look.grade.lut ? luts.get(look.grade.lut) : null;
    const dof = !DRAFT && look.dof && look.dof.aperture > 0 ? look.dof : null;
    const post = look.bloom.strength > 0 || !!lut || !!dof;
    const u = (post ? gradePass.material : gradeMat).uniforms;
    u.contrast.value = look.contrast; u.saturation.value = look.saturation; u.gamma.value = look.gamma;
    u.lift.value.fromArray(look.lift); u.gain.value.fromArray(look.gain).multiply(new THREE.Vector3(wb[0] / wl, wb[1] / wl, wb[2] / wl));
    u.vignette.value = look.vignette; u.grain.value = look.grain; u.seed.value = (SEED * 7919 + f) % 100003;

    if (!post) {
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam);
      renderer.setRenderTarget(null); renderer.render(quadScene, quadCam);
    } else {
      renderPass.scene = scene; renderPass.camera = cam;
      bokehPass.enabled = !!dof;
      if (dof) {
        bokehPass.scene = scene; bokehPass.camera = cam;
        bokehPass.uniforms.focus.value = focusDistance(dof, shot, set, cam);
        bokehPass.uniforms.aperture.value = dof.aperture; bokehPass.uniforms.maxblur.value = dof.max_blur ?? 0.01;
        bokehPass.uniforms.aspect.value = W / H;
      }
      bloomPass.enabled = look.bloom.strength > 0;
      bloomPass.strength = look.bloom.strength; bloomPass.radius = look.bloom.radius; bloomPass.threshold = look.bloom.threshold;
      lutPass.enabled = !!lut;
      if (lut) { lutPass.lut = lut; lutPass.intensity = look.grade.lut_intensity ?? 1; }
      composer.render(0);
    }
    lastInfo = { f, shot, local, source, lens: lensOf(cam) };
  }

  // depth of field focus plane (metres along the view axis): dof.focus_m, or "auto" = the shot's characters
  // (CHR_<KEY> nodes of the glb, chest height; placeholder positions otherwise), else the set's centre
  const objKey = (n) => String(n).replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').toUpperCase();
  function focusDistance(dof, shot, set, cam) {
    if (typeof dof.focus_m === 'number' && dof.focus_m > 0) return dof.focus_m;
    const pts = [];
    for (const c of shot.characters || []) {
      const o = set.glb ? set.scene.getObjectByName(`CHR_${objKey(c)}`) : null;
      if (o) pts.push(o.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 1.4, 0)));
      else if (set.pos?.get(c)) pts.push(set.pos.get(c).clone());
    }
    let target;
    if (pts.length) target = pts.reduce((a, b) => a.add(b), new THREE.Vector3()).multiplyScalar(1 / pts.length);
    else { const box = new THREE.Box3().setFromObject(set.scene); target = box.isEmpty() ? new THREE.Vector3() : box.getCenter(new THREE.Vector3()); }
    const fwd = cam.getWorldDirection(new THREE.Vector3()), cp = cam.getWorldPosition(new THREE.Vector3());
    return Math.max(0.1, target.sub(cp).dot(fwd));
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
