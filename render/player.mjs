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
//   mode=draft    cheap post path: no depth of field, bloom at half resolution (render.mjs sets mode=draft|final)
//   turnaround=<slug>  character review: only export/characters/<slug>.glb in its rest pose on a neutral stage, 4 frames
//                 (frame i = the model turned i x 90 degrees: front, right side, back, left side); no set is loaded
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
// CHARACTER MODELS (shots.json characters[] objects {name, at, action, look_at, line}; rules in tools/lib/characters.mjs):
//   model   <film>/export/characters/<slug>.glb, loaded once per character. Missing -> a labelled capsule stands in.
//           A failed rig -> the model is shown in its rest pose (static) and READY reports a `qc` line (capture.mjs logs
//           it). "Failed" is the rule of tools/lib/glb.mjs rigReport (glb_inspect --rig): no skin, one of the 16 required
//           bones missing, a mesh without the skin, or a vertex without a skin weight.
//   place   on the set's MARK_ node `at` (position + facing of the node); an action item with `to` walks it in a straight
//           line to that mark between the item's start and end, facing the way it walks. A missing MARK_ node throws
//           "missing node MARK_x in export/<set>.glb" (fallback=1: a position derived from the mark's name).
//   motion  each action clip is one of the model's own animations of that name, else ../assets/library/motions/<clip>.glb
//           (then local/<clip>.glb), retargeted by bone name: the clip's rotation of each standard bone relative to its
//           rest pose, in model space, is applied to the same bone of the character (both rest poses must be a T-pose
//           facing +Z); the hips travel is scaled by the hip height. Clips are baked at 30 samples per second when the page
//           loads and sampled at FILM TIME (frame/fps minus the item's start), so a frame never depends on what was
//           rendered before it. Looping clips (record `loop`) wrap, others hold their last pose. Consecutive items
//           cross-fade over 0.2 s. A clip that is nowhere throws "missing motion clip" (fallback=1: rest pose).
//   look_at turns the Head bone toward a mark, "camera" or another character (at most 70 degrees sideways, 30 up/down).
//   lip sync: <film>/direction/lipsync.json (tools/characters.mjs lipsync) holds a loudness envelope per spoken line at
//           30 fps; the value at film time drops the Jaw bone (up to 20 degrees, about the character's left-right axis) or
//           drives the mouthOpen morph target.
//           Word-timed (version 2 of lipsync.json, tools/lib/lipsync.mjs): a line with `mouth` runs [[frame, level], ...] shows
//           those mouth shapes (held at least 2 frames) instead of the raw envelope; a file with only `env` renders as before.
//           `blinks` { <character>: { times, dur_s } } close the lids (morph target blink, eyeBlink or eyesClosed) at those film
//           times; `expressions` of a line fade the morph target "expr_<name>" (or "<name>") in over 0.1 s, finishing at the
//           word, and the previous one out; `looks` of a line turn the head to a new target over 0.15 s (a model without such
//           morph targets simply shows none of them). The shot's entry `expression` is the one before the first change.
//           No envelope yet (before the voices stage) or neither on the model: the mouth stays shut.
//           A film with language versions has ONE picture: the envelopes are those of the primary language's lines
//           (tools/characters.mjs lipsync), whatever language a version is heard in.
//   scene   a character model is added to its shot's set scene (the THREE.Scene that wraps the set glb), so it is lit
//           by the set's lights and HDRI environment, fogged, and drawn through the same post chain as the set; the
//           depth-of-field "auto" focus and tools/render.mjs --check-exposure see it too.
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

  const loader = new GLTFLoader();
  // characters[] entries: a name (a CHR_ node of the set glb) or a character model object
  const namedChars = (s) => (s.characters || []).filter((c) => typeof c === 'string');
  const modelChars = (s) => (s.characters || []).filter((c) => c && typeof c === 'object' && typeof c.name === 'string');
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

  // ---- character models -----------------------------------------------------------------------------------------
  const MOTIONS = new URL('../assets/library/motions/', import.meta.url).href;
  const SAMPLE = 30, BLEND_S = 0.2;
  const STD = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'Jaw', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand',
    'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'];
  const STD_KEY = new Map(STD.map((n) => [n.toLowerCase(), n]));
  const canon = (n) => STD_KEY.get(String(n || '').replace(/^mixamorig\d*[:_]?/i, '').toLowerCase()) || null;
  const slugOf = (n) => String(n).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const characters = new Map(), motions = new Map();
  const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3();

  // same rule as tools/lib/glb.mjs rigReport, on the raw glb (three.js rebinds weightless vertices when it loads a mesh)
  const REQUIRED = ['Hips', 'Spine', 'Neck', 'Head', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot',
    'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand'];
  function rigProblems(buf) {
    const dv = new DataView(buf), out = [];
    let off = 12, g = null, bin = null;
    while (off + 8 <= dv.byteLength) {
      const len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true);
      if (type === 0x4e4f534a) g = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, off + 8, len)));
      else if (type === 0x004e4942) bin = off + 8;
      off += 8 + len;
    }
    const nodes = g?.nodes || [], skins = g?.skins || [];
    if (!skins.length) return ['no skin'];
    const joints = new Set(skins.flatMap((s) => (s.joints || []).map((j) => nodes[j]?.name)));
    for (const b of REQUIRED) if (!joints.has(b)) out.push(`missing bone ${b}`);
    let total = 0, bad = 0, loose = 0;
    for (const n of nodes) {
      if (n.mesh == null) continue;
      if (n.skin == null) { loose++; continue; }
      for (const p of g.meshes?.[n.mesh]?.primitives || []) {
        const count = g.accessors?.[p.attributes?.POSITION]?.count || 0;
        total += count;
        const ws = Object.keys(p.attributes || {}).filter((k) => /^WEIGHTS_\d+$/.test(k)).map((k) => g.accessors[p.attributes[k]]);
        if (p.attributes?.JOINTS_0 == null || !ws.length || bin == null || ws.some((a) => !a || a.sparse || !g.bufferViews?.[a.bufferView])) { bad += count; continue; }
        for (let v = 0; v < count; v++) {
          let sum = 0;
          for (const a of ws) {
            const bv = g.bufferViews[a.bufferView], size = a.componentType === 5126 ? 4 : a.componentType === 5123 ? 2 : 1;
            const at = bin + (bv.byteOffset || 0) + (a.byteOffset || 0) + v * (bv.byteStride || size * 4);
            for (let j = 0; j < 4; j++) sum += size === 4 ? dv.getFloat32(at + j * 4, true) : size === 2 ? dv.getUint16(at + j * 2, true) : dv.getUint8(at + j);
          }
          if (!(sum > 1e-6)) bad++;
        }
      }
    }
    if (!total) out.push('no mesh uses the skin');
    if (bad) out.push(`${bad} of ${total} vertices have no skin weight`);
    if (loose) out.push('mesh without a skin');
    return out;
  }
  const qc = [];                         // READY `qc` lines: capture.mjs prints them, so the render log shows them
  async function loadCharacter(name) {
    const slug = slugOf(name);
    if (characters.has(slug)) return characters.get(slug);
    const c = { name, slug, holder: new THREE.Group(), bones: new Map(), all: [], rest: new Map(), info: new Map(), morphs: [], morphAll: [], own: [], baked: new Map(), static: true, missing: false };
    c.holder.name = `CHARACTER_${slug}`;
    try {
      const dir = `${FILM}export/characters/`, res = await fetch(`${dir}${slug}.glb`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = await res.arrayBuffer(), gltf = await loader.parseAsync(buf, dir);
      let problems;
      try { problems = rigProblems(buf); } catch (e) { problems = [`unreadable rig: ${e.message}`]; }
      c.root = gltf.scene; c.own = gltf.animations || []; c.holder.add(c.root);
      let skinned = false;
      c.root.traverse((o) => {
        if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.isSkinnedMesh) { o.frustumCulled = false; skinned = true; } if (o.morphTargetDictionary && 'mouthOpen' in o.morphTargetDictionary) c.morphs.push(o); if (o.morphTargetDictionary) c.morphAll.push(o); }
        if (o.isBone) { c.all.push(o); const b = canon(o.name); if (b && !c.bones.has(b)) { c.bones.set(b, o); c.info.set(o, { name: b }); } }
      });
      c.holder.updateMatrixWorld(true);                 // holder at the origin: world space == model space
      for (const b of c.all) {
        const i = c.info.get(b) || {}; c.info.set(b, i);
        c.rest.set(b, { q: b.quaternion.clone(), p: b.position.clone() });
        i.restW = b.getWorldQuaternion(new THREE.Quaternion()); i.parentW = b.parent.getWorldQuaternion(new THREE.Quaternion());
        i.parentScale = b.parent.getWorldScale(new THREE.Vector3()).y || 1;
      }
      const hips = c.bones.get('Hips');
      c.static = !skinned || !hips || problems.length > 0;
      if (hips) c.hipsHeight = hips.getWorldPosition(new THREE.Vector3()).y || 1;
      c.jaw = c.bones.get('Jaw') || null; c.head = c.bones.get('Head') || null;
      if (c.static) {
        const why = problems.slice(0, 3).join('; ') || (skinned ? 'no Hips bone' : 'no skinned mesh');
        qc.push(`character ${name}: export/characters/${slug}.glb has no usable rig (${why}); static pose`);
        console.warn(qc[qc.length - 1]);
      }
    } catch (e) {
      c.missing = true;
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.1, 4, 16), new THREE.MeshStandardMaterial({ color: colorFor(name), roughness: 0.6 }));
      body.position.y = 0.83; body.castShadow = true; c.holder.add(body);
      const lb = label(name, '#ffe9a8'); lb.position.y = 2.15; c.holder.add(lb);
      qc.push(`character ${name}: missing export/characters/${slug}.glb; labelled placeholder`);
      console.warn(qc[qc.length - 1]);
    }
    characters.set(slug, c);
    return c;
  }
  async function loadMotion(clip) {
    if (motions.has(clip)) return motions.get(clip);
    let m = null;
    for (const dir of ['', 'local/']) {
      try {
        const gltf = await loader.loadAsync(`${MOTIONS}${dir}${clip}.glb`);
        const a = gltf.animations.find((x) => x.name === clip) || gltf.animations[0];
        if (!a) continue;
        let rec = {};
        try { rec = await (await fetch(`${MOTIONS}${dir}${clip}.json`, { cache: 'no-store' })).json(); } catch { /* no record: tools/motions.mjs check reports it */ }
        const bones = new Map(), restW = new Map();
        gltf.scene.updateMatrixWorld(true);
        gltf.scene.traverse((o) => { const b = canon(o.name); if (b && !bones.has(b)) { bones.set(b, o); restW.set(b, o.getWorldQuaternion(new THREE.Quaternion())); } });
        const hips = bones.get('Hips');
        m = { scene: gltf.scene, clip: a, loop: rec.loop ?? /idle|walk|run/.test(clip), bones, restW, hipsRest: hips ? hips.getWorldPosition(new THREE.Vector3()) : null };
        break;
      } catch { /* try local/ next */ }
    }
    motions.set(clip, m);
    return m;
  }
  // bake = { n, dur, loop, rot: Map(bone -> Float32Array((n+1)*4)) local quaternions, pos: Float32Array((n+1)*3) hips local position }
  function bake(c, clipName, src) {
    if (c.baked.has(clipName)) return c.baked.get(clipName);
    const own = c.own.find((a) => a.name === clipName);
    if (!own && !src) { c.baked.set(clipName, null); return null; }
    const clip = own || src.clip, scene = own ? c.root : src.scene;
    const n = Math.max(1, Math.ceil(clip.duration * SAMPLE)), hips = c.bones.get('Hips');
    const out = { n, dur: clip.duration, loop: own ? /idle|walk|run|loop|cycle/i.test(clipName) : src.loop, rot: new Map(c.all.map((b) => [b, new Float32Array((n + 1) * 4)])), pos: new Float32Array((n + 1) * 3) };
    const mixer = new THREE.AnimationMixer(scene), act = mixer.clipAction(clip);
    act.setLoop(THREE.LoopOnce, 1); act.clampWhenFinished = true; act.play();
    const W = new Map(), srcHips = own ? null : src.bones.get('Hips');
    for (let k = 0; k <= n; k++) {
      act.reset(); mixer.setTime(Math.min(k / SAMPLE, clip.duration)); scene.updateMatrixWorld(true);
      if (own) {
        for (const b of c.all) b.quaternion.toArray(out.rot.get(b), k * 4);
        (hips ? hips.position : _v.set(0, 0, 0)).toArray(out.pos, k * 3);
        continue;
      }
      W.clear();
      for (const b of c.all) {           // traversal order: parents first
        const i = c.info.get(b), parentW = W.get(b.parent) || i.parentW, s = i.name && src.bones.get(i.name);
        const local = new THREE.Quaternion(), w = new THREE.Quaternion();
        if (s) {                         // model-space rotation of the clip bone relative to its rest, applied to this bone's rest
          s.getWorldQuaternion(_q); w.copy(_q).multiply(_q2.copy(src.restW.get(i.name)).invert()).multiply(i.restW);
          local.copy(parentW).invert().multiply(w);
        } else { local.copy(c.rest.get(b).q); w.copy(parentW).multiply(local); }
        W.set(b, w); local.toArray(out.rot.get(b), k * 4);
      }
      if (hips) {
        const i = c.info.get(hips), p = _v.copy(c.rest.get(hips).p);
        if (srcHips && src.hipsRest) {
          _v2.copy(srcHips.getWorldPosition(new THREE.Vector3())).sub(src.hipsRest).multiplyScalar(c.hipsHeight / (src.hipsRest.y || 1));
          p.add(_v2.applyQuaternion(_q.copy(i.parentW).invert()).divideScalar(i.parentScale));
        }
        p.toArray(out.pos, k * 3);
      }
    }
    mixer.stopAllAction(); mixer.uncacheRoot(scene);
    if (own) for (const b of c.all) { b.quaternion.copy(c.rest.get(b).q); b.position.copy(c.rest.get(b).p); }
    c.baked.set(clipName, out);
    return out;
  }
  // same defaults as tools/lib/characters.mjs actionItems
  function actionItems(entry, shot) {
    const a = entry.action, raw = typeof a === 'string' ? [{ clip: a }] : Array.isArray(a) ? a.filter((x) => x && typeof x === 'object') : [];
    const items = raw.map((x, i) => ({ clip: x.clip, start: Number.isInteger(x.start) ? x.start : i === 0 ? shot.start : shot.start, to: x.to ?? null, end: Number.isInteger(x.end) ? x.end : null }));
    items.forEach((it, i) => { const next = items[i + 1]?.start ?? shot.end; it.moveEnd = it.end ?? next; it.end = next; });
    return items;
  }
  let lipsync = {}, lipBlinks = {};
  try { const r = await fetch(FILM + 'direction/lipsync.json', { cache: 'no-store' }); if (r.ok) { const j = await r.json(); lipsync = j.lines || {}; lipBlinks = j.blinks || {}; } } catch { /* not written yet: mouths stay shut */ }
  // Only authored targets are reset. Other model defaults and the voice system stay independent.
  const faceTargets = new Map();
  for (const shot of shots) for (const tr of shot.performance?.tracks || []) {
    if (tr.target === 'Camera') continue;
    if (!faceTargets.has(tr.target)) faceTargets.set(tr.target,new Set());
    faceTargets.get(tr.target).add(tr.channel);
  }
  const TURN = q.get('turnaround');
  const plans = new Map();              // shot id -> [{ c, entry, items, error }]
  if (!TURN) for (const shot of shots) {
    const list = [];
    for (const entry of modelChars(shot)) {
      const c = await loadCharacter(entry.name), items = actionItems(entry, shot);
      let error = null;
      for (const it of items) {
        if (c.missing || c.static) continue;
        it.baked = bake(c, it.clip, c.own.some((a) => a.name === it.clip) ? null : await loadMotion(it.clip));
        if (!it.baked) error = `missing motion clip "${it.clip}" (not in assets/library/motions/ and not an animation of export/characters/${c.slug}.glb)`;
      }
      // A model may have a nonzero rest weight. Restore it before dialogue and shot overrides.
      const restWeights = [];
      for (const key of faceTargets.get(entry.name) || []) {
        for (const mesh of c.morphAll || []) {
          const index = mesh.morphTargetDictionary[key];
          if (index !== undefined) restWeights.push({mesh,index,value:mesh.morphTargetInfluences[index]});
        }
      }
      list.push({ c, entry, items, error, restWeights });
      console.log(`character ${entry.name} (${shot.id}): ${c.missing ? 'placeholder' : c.static ? 'static pose' : 'rigged'} at ${entry.at}; clips ${items.map((i) => i.clip).join(', ') || 'none'}${entry.line ? `; line ${entry.line}${lipsync[entry.line] ? '' : ' (no envelope yet)'}` : ''}`);
    }
    if (list.length) plans.set(shot.id, list);
  }
  function markPose(set, shot, name) {
    const o = set.glb ? set.scene.getObjectByName(name) : null;
    if (o) {
      o.updateWorldMatrix(true, false);
      const f = new THREE.Vector3(0, 0, 1).applyQuaternion(o.getWorldQuaternion(_q));
      return { pos: o.getWorldPosition(new THREE.Vector3()), yaw: Math.atan2(f.x, f.z) };
    }
    if (!FALLBACK) throw new Error(`${shot.id}: missing node ${name} in export/${shot.set}.glb`);
    const h = hashStr(name);
    return { pos: new THREE.Vector3(((h % 7) - 3) * 0.8, 0, (((h >>> 3) % 5) - 2) * 0.6), yaw: 0 };
  }
  function samplePose(it, gt, bone, outQ, outP) {     // -> false when the item has no baked clip (rest pose)
    const b = it.baked;
    if (!b) return false;
    const tau = Math.max(0, gt - it.start / FPS), t = b.loop ? tau % b.dur : Math.min(tau, b.dur);
    const x = Math.min(b.n, t * SAMPLE), k = Math.min(b.n - 1, Math.floor(x)), fr = x - k;
    if (outP) outP.fromArray(b.pos, k * 3).lerp(_v2.fromArray(b.pos, (k + 1) * 3), fr);
    else outQ.fromArray(b.rot.get(bone), k * 4).slerp(_q2.fromArray(b.rot.get(bone), (k + 1) * 4), fr);
    return true;
  }
  const LIP = { EXPR_LEAD_S: 0.1, LOOK_EASE_S: 0.15 };   // = tools/lib/lipsync.mjs LIP (keep in step)
  const BLINK_RE = /^(blink|eyeblink|eyesclosed|eyes_closed)$/i;
  const setMorph = (c, test, v) => { for (const m of c.morphAll) for (const [k, i] of Object.entries(m.morphTargetDictionary)) if (test(k)) m.morphTargetInfluences[i] = v; };
  const blinkAt = (times, dur, gt) => { for (const t of times) { if (gt < t) break; const x = (gt - t) / dur; if (x <= 1) return 1 - Math.abs(2 * x - 1); } return 0; };
  // expression weights at film time gt: { name: 0..1 }; the base expression until the first change, each change ramps in over EXPR_LEAD_S
  function exprWeights(base, list, gt) {
    const seq = [{ t: -Infinity, name: base || null }, ...(list || []).map((x) => ({ t: x.t_s, name: x.name }))];
    let i = 0;
    seq.forEach((x, k) => { if (gt >= x.t) i = k; });
    const w = {}, ramp = i === 0 ? 1 : Math.min(1, Math.max(0, (gt - seq[i].t) / LIP.EXPR_LEAD_S));
    if (seq[i].name) w[seq[i].name] = ramp;
    if (i > 0 && seq[i - 1].name && ramp < 1) w[seq[i - 1].name] = (w[seq[i - 1].name] || 0) + 1 - ramp;
    return w;
  }
  const lipAt = (id, gt) => {
    const L = lipsync[id];
    if (L?.mouth?.length) {               // mouth shapes held for whole frames
      const f = Math.floor((gt - L.start_s) * SAMPLE + 1e-6);
      if (f < 0) return 0;
      let v = 0;
      for (const [rf, lv] of L.mouth) { if (rf > f) break; v = lv; }
      return v;
    }
    if (!L || !L.env?.length) return 0;
    const x = (gt - L.start_s) * SAMPLE, k = Math.floor(x);
    if (x < 0 || k >= L.env.length) return 0;
    return L.env[k] + ((L.env[k + 1] ?? 0) - L.env[k]) * (x - k);
  };
  const qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), pA = new THREE.Vector3(), pB = new THREE.Vector3();
  function updateCharacters(shot, set, f, gt, cam) {
    const list = plans.get(shot.id) || [];
    for (const c of characters.values()) if (!list.some((p) => p.c === c)) c.holder.removeFromParent();
    for (const p of list) {
      const { c, entry, items } = p;
      if (p.error && !FALLBACK) throw new Error(`${shot.id}: ${p.error}`);
      if (c.holder.parent !== set.scene) set.scene.add(c.holder);
      const at = markPose(set, shot, entry.at), pos = at.pos.clone();
      let yaw = at.yaw;
      for (const it of items) {
        if (!it.to || f < it.start) continue;
        const to = markPose(set, shot, it.to), d = _v.copy(to.pos).sub(pos);
        if (d.lengthSq() > 1e-8) yaw = Math.atan2(d.x, d.z);
        pos.lerp(to.pos, Math.min(1, Math.max(0, (f - it.start) / Math.max(1, it.moveEnd - it.start))));
      }
      c.holder.position.copy(pos); c.holder.rotation.set(0, yaw, 0);
      if (c.missing) continue;
      for (const b of c.all) { const r = c.rest.get(b); b.quaternion.copy(r.q); b.position.copy(r.p); }
      let i = -1;
      items.forEach((it, k) => { if (f >= it.start) i = k; });
      if (!c.static && i >= 0) {
        const cur = items[i], prev = i > 0 ? items[i - 1] : null;
        const w = prev ? Math.min(1, Math.max(0, (gt - cur.start / FPS) / BLEND_S)) : 1;
        const hips = c.bones.get('Hips');
        for (const b of c.all) {
          const r = c.rest.get(b);
          if (!samplePose(cur, gt, b, qB)) qB.copy(r.q);
          if (w < 1) { if (!samplePose(prev, gt, b, qA)) qA.copy(r.q); qB.copy(qA.slerp(qB, w)); }
          b.quaternion.copy(qB);
        }
        if (hips) {
          const r = c.rest.get(hips);
          if (!samplePose(cur, gt, null, null, pB)) pB.copy(r.p);
          if (w < 1) { if (!samplePose(prev, gt, null, null, pA)) pA.copy(r.p); pB.copy(pA.lerp(pB, w)); }
          hips.position.copy(pB);
        }
      }
      const open = entry.line ? lipAt(entry.line, gt) : 0;
      p.open = open;
      for (const mesh of c.morphs) mesh.morphTargetInfluences[mesh.morphTargetDictionary.mouthOpen] = open;
      for (const {mesh,index,value} of p.restWeights) mesh.morphTargetInfluences[index]=value;
      if (c.morphAll.length) {
        const bl = lipBlinks[entry.name];
        setMorph(c, (k) => BLINK_RE.test(k), bl?.times?.length ? blinkAt(bl.times, bl.dur_s || 0.12, gt) : 0);
        const L = entry.line ? lipsync[entry.line] : null, names = new Set([entry.expression, ...(L?.expressions || []).map((x) => x.name)].filter(Boolean));
        if (names.size) {
          const w = exprWeights(entry.expression, L?.expressions, gt);
          for (const n of names) setMorph(c, (k) => k === `expr_${n}` || k === n, w[n] || 0);
        }
      }
    }
    for (const p of list) {               // heads turn after everybody stands where they should
      const { c, entry } = p;
      if (c.missing || c.static) continue;   // a static model keeps its rest pose: no head turn, no jaw
      c.holder.updateMatrixWorld(true);
      if (c.jaw && p.open > 0) {          // the jaw drops about the character's left-right axis, whatever the bone's own axes are
        const hq0 = c.holder.getWorldQuaternion(new THREE.Quaternion());
        const drop = hq0.clone().multiply(_q.setFromAxisAngle(_v.set(1, 0, 0), p.open * 0.35)).multiply(_q2.copy(hq0).invert());
        c.jaw.quaternion.copy(c.jaw.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(drop.multiply(c.jaw.getWorldQuaternion(new THREE.Quaternion()))));
      }
      const L = entry.line ? lipsync[entry.line] : null, headPos = c.head ? c.head.getWorldPosition(new THREE.Vector3()) : null;
      if (!c.head || !(entry.look_at || L?.looks?.length)) continue;
      const lookPos = (name) => {
        let target = null;
        if (name === 'camera') target = cam.getWorldPosition(new THREE.Vector3());
        else if (/^MARK_/.test(name)) { target = markPose(set, shot, name).pos; target.y = headPos.y; }
        else {
          const o = list.find((x) => x.entry.name === name);
          const node = o ? null : set.scene.getObjectByName(`CHR_${String(name).replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').toUpperCase()}`);
          if (o) target = o.c.holder.position.clone(); else if (node) target = node.getWorldPosition(new THREE.Vector3());
          if (target) target.y += 1.5;
        }
        return target;
      };
      // look targets over time: the entry's look_at, then the line's `looks` (changes start 0.1 s before their word, eased over LOOK_EASE_S)
      const seq = [{ t: -Infinity, target: entry.look_at || null }, ...(L?.looks || []).map((x) => ({ t: x.t_s, target: x.target }))];
      let li = 0;
      seq.forEach((x, k) => { if (gt >= x.t) li = k; });
      let target = seq[li].target ? lookPos(seq[li].target) : null;
      if (li > 0 && seq[li - 1].target) {
        const wl = Math.min(1, Math.max(0, (gt - seq[li].t) / LIP.LOOK_EASE_S)), before = lookPos(seq[li - 1].target);
        if (before && target && wl < 1) target = before.lerp(target, wl); else if (!target) target = before;
      }
      if (!target) continue;
      const hq = c.holder.getWorldQuaternion(new THREE.Quaternion());
      const d = target.sub(headPos).applyQuaternion(_q.copy(hq).invert());
      const yaw = THREE.MathUtils.clamp(Math.atan2(d.x, d.z), -1.22, 1.22), pitch = THREE.MathUtils.clamp(Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.52, 0.52);
      const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(-pitch, yaw, 0, 'YXZ'));
      const worldTurn = hq.clone().multiply(turn).multiply(_q.copy(hq).invert());
      const headW = c.head.getWorldQuaternion(new THREE.Quaternion()), parentW = c.head.parent.getWorldQuaternion(new THREE.Quaternion());
      c.head.quaternion.copy(parentW.invert().multiply(worldTurn.multiply(headW)));
    }
    return list;
  }

  // ---- turnaround (character review): the model alone, rest pose, 4 views
  if (TURN) {
    const c = await loadCharacter(TURN);
    if (c.missing) throw new Error(`missing export/characters/${TURN}.glb`);
    const stage = new THREE.Scene(); stage.background = new THREE.Color('#3a3f48');
    stage.add(new THREE.HemisphereLight(0xffffff, 0x404048, 1.4));
    const key = new THREE.DirectionalLight(0xfff1dc, 2.4); key.position.set(3, 6, 5); stage.add(key);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(2.5, 48), new THREE.MeshStandardMaterial({ color: 0x555a63, roughness: 1 }));
    floor.rotation.x = -Math.PI / 2; stage.add(floor); stage.add(c.holder);
    const box = new THREE.Box3().setFromObject(c.holder), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
    const camT = new THREE.PerspectiveCamera(30, W / H, 0.05, 100), span = Math.max(size.y, Math.max(size.x, size.z) / (W / H)) * 1.15;
    camT.position.set(0, mid.y, span / 2 / Math.tan(THREE.MathUtils.degToRad(15))); camT.lookAt(0, mid.y, 0);
    const u = gradeMat.uniforms;
    u.contrast.value = 1; u.saturation.value = 1; u.gamma.value = 1; u.vignette.value = 0; u.grain.value = 0;
    renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1;
    window.renderFrame = (i) => {
      c.holder.rotation.set(0, (Math.max(0, Math.min(3, Math.round(i))) * Math.PI) / 2, 0);
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(stage, camT);
      renderer.setRenderTarget(null); renderer.render(quadScene, quadCam);
    };
    window.captureFrame = (i, type = 'image/png', quality = 0.95) => { window.renderFrame(i); return renderer.domElement.toDataURL(type, quality); };
    return { frames: 4, fps: FPS, width: W, height: H, renderer: rendererName, title: `${film.title} turnaround ${TURN}`, qc };
  }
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
        if (addPlanLights(entry, setsJson[name])) hasLight = true;
        bindPlanAnimations(entry, setsJson[name]);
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

  function buildPlaceholder(name, used) {
    const scene = new THREE.Scene();
    const chars = [...new Set(used.flatMap(namedChars))].sort();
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
    const chars = [...new Set(e.used.flatMap(namedChars))].filter((c) => !names.has(`CHR_${key(c)}`)).sort();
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
    if (set && set.pos?.size && namedChars(shot).length) {
      const ps = namedChars(shot).map((n) => set.pos.get(n)).filter(Boolean);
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
      for (const [n, g] of set.chars || []) g.visible = namedChars(shot).includes(n);
      for (const [n, g] of set.props || []) g.visible = (shot.props || []).includes(n);
    } else {
      for (const [n, g] of set.chars) g.visible = namedChars(shot).includes(n);
      for (const [n, g] of set.props) g.visible = (shot.props || []).includes(n);
    }
    if (!cam && hasPlanCamera(shot)) { cam = planCamera(shot, f); source = 'shots.json'; }
    if (!cam) cam = deriveCamera(shot, set, t, fallbackCam);
    // Apply offsets in the camera's own axes to a fresh world-space pose, including re-aimed reel cameras.
    // Never mutate the glTF camera or accumulate deltas across random seeks.
    const directed = shot.performance?.tracks || [];
    if (directed.some(tr=>tr.target==='Camera')) {
      cam.updateWorldMatrix(true,false);
      const offset = cam.clone(false);
      cam.matrixWorld.decompose(offset.position,offset.quaternion,offset.scale);
      offset.matrixAutoUpdate=true;
      for (const tr of directed) {
        if (tr.target!=='Camera') continue;
        const v=tr.values[local];
        if (tr.channel==='dolly') offset.translateZ(-v);
        if (tr.channel==='truck') offset.translateX(v);
        if (tr.channel==='lift') offset.translateY(v);
      }
      offset.updateMatrixWorld(true);
      cam=offset;
    }
    const cast = updateCharacters(shot, set, f, gt, cam);
    for (const tr of directed) {
      if (tr.target==='Camera') continue;
      const c=plans.get(shot.id)?.find(p=>p.entry.name===tr.target)?.c;
      if (!c?.morphAll?.some(m=>Object.hasOwn(m.morphTargetDictionary,tr.channel)))
        throw Error(shot.id+' missing performance target '+tr.target+'.'+tr.channel);
      setMorph(c,name=>name===tr.channel,tr.values[local]);
    }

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
    lastInfo = { f, shot, local, source, lens: lensOf(cam), cast };
  }

  // depth of field focus plane (metres along the view axis): dof.focus_m, or "auto" = the shot's characters
  // (character models where they stand in this frame; CHR_<KEY> nodes of the glb, chest height; placeholder positions
  // otherwise), else the set's centre
  const objKey = (n) => String(n).replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').toUpperCase();
  function focusDistance(dof, shot, set, cam) {
    if (typeof dof.focus_m === 'number' && dof.focus_m > 0) return dof.focus_m;
    const pts = [];
    for (const c of shot.characters || []) {
      if (c && typeof c === 'object') {      // a character model: where updateCharacters() put it for this frame
        const ch = characters.get(slugOf(c.name));
        if (ch && ch.holder.parent === set.scene) pts.push(ch.holder.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 1.4, 0)));
        continue;
      }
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
    const { f, shot, local, source, lens, cast } = lastInfo;
    const fs = Math.max(11, Math.round(H / 30));
    g.font = `bold ${fs}px monospace`; g.textBaseline = 'top';
    const lines = [`${shot.id}  ${shot.set}  [${source}]`, `f${f}  ${tc(f)}  local ${local}/${shot.end - shot.start}  ${lens != null ? lens.toFixed(1) + ' mm' : 'ortho'}`];
    const dl = (shot.dialogue || []).find((d) => f >= d.start && f < d.end);
    if (dl) lines.push(`${dl.cue}: ${dl.line}`);
    for (const p of cast || []) { const it = p.items.filter((x) => f >= x.start).pop(); lines.push(`${p.entry.name} @${it?.to || p.entry.at} ${p.c.missing ? '(no model)' : p.c.static ? '(static)' : it?.clip || 'rest'}`); }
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
  return { frames: FRAMES, fps: FPS, width: W, height: H, renderer: rendererName, title: film.title, qc };
}

let resolveReady, rejectReady;
window.READY = new Promise((ok, no) => { resolveReady = ok; rejectReady = no; });
window.captureFrame = () => { throw new Error('player not ready'); };
main().then(resolveReady, (e) => { console.error(e); rejectReady(e); });
