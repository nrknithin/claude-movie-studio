#!/usr/bin/env node
// capture_style.mjs - measure 2-5 reference videos and save a named style that cine-direction follows (preproduction).
// Usage:
//   node tools/capture_style.mjs capture <name> <ref.mp4> [<ref2.mp4> ...] [--film films/<t>] [--transcript a.json,b.json|-]
//          [--description "<text>"] [--styles-dir <dir>] [--scene-threshold 0.25] [--no-python] [--force] [--json]
//   node tools/capture_style.mjs show <name> | list           [--styles-dir <dir>]
//   node tools/capture_style.mjs use films/<t> <name> [--write] [--styles-dir <dir>]
//          prints the director card Style row and the look block defaults derived from the style grade; --write saves
//          them as direction/style.json (the card's "| Style | <name> ..." row and "## Look" block start from it)
//   node tools/capture_style.mjs check films/<t>         findings of direction/style.json vs the card and styles/<name>.json
//   node tools/capture_style.mjs --setup-python           creates the optional numpy/opencv venv (outside the repo, see below)
//   node tools/capture_style.mjs --selftest [--keep]      synthetic ffmpeg references with known cuts and grades (no real reel)
// Core path: ffmpeg + Node only (always available). Optional path: tools/py/measure_style.py (numpy + opencv in a venv: optical
// flow for the camera moves, grain, palette) is used when the venv exists. venv: env STYLE_VENV (a folder; build it in a
// scratchpad, never in the repo or globally; default tools/py/.venv-style, git-ignored), STYLE_PYTHON (interpreter for
// --setup-python). Requirements are pinned in tools/py/requirements-style.txt. `--no-python` forces the core path.
// References stay analysis copies: with --film they are copied to films/<t>/reference/ (git-ignored); the style file keeps
// names, sizes and hashes only, never a path to a video, and nothing is published or uploaded.
// Styles live in styles/<name>.json (repo root, or the folder in env STYLES_DIR / --styles-dir; vendor/cinecode/styles holds the vendored look recipes and is not edited).
// Exit: 0 ok, 1 findings or a failed selftest, 2 usage, 3 Python venv requested and not available.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, isAbsolute, join, relative, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { ROOT } from './lib/manifest_lib.mjs';
import { K, STYLES_DIR, STYLE_FILE, aggregate, cameraShares, classifyMotion, lookDefaults, measureRef, sha16, styleFindings, styleRow } from './lib/style.mjs';
import { validateLookBlock } from './lib/look.mjs';

const argv = process.argv.slice(2);
const VALUE = ['--film', '--transcript', '--description', '--styles-dir', '--scene-threshold'], FLAGS = ['--no-python', '--force', '--json', '--write', '--setup-python', '--selftest', '--keep'];
const usage = (m) => { if (m) console.error(m); console.error('usage: node tools/capture_style.mjs capture <name> <ref...> [--film films/<t>] [--transcript a.json,b.json] | show <name> | list | use films/<t> <name> [--write] | check films/<t> | --setup-python | --selftest   (see the header of the file)'); process.exit(2); };
if (argv.some((a, i) => a.startsWith('--') && !VALUE.includes(a) && !FLAGS.includes(a))) usage();
const val = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
const pos = argv.filter((a, i) => !a.startsWith('--') && !VALUE.includes(argv[i - 1]));
const STYLES = resolve(val('--styles-dir') || STYLES_DIR());
const JSON_OUT = argv.includes('--json');
const stop = (code, msg) => { console.error(`capture_style: ${msg}`); process.exit(code); };
const NAME = /^[a-z0-9][a-z0-9-]{0,40}$/;

// ---- optional numpy/opencv venv -----------------------------------------------------------------------------------------
const PYDIR = join(ROOT, 'tools', 'py'), VENV = resolve(process.env.STYLE_VENV || join(PYDIR, '.venv-style'));
const venvPy = join(VENV, process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
export function pythonStatus() {
  if (!existsSync(venvPy)) return { ok: false, why: `no venv at ${VENV} (build it with: STYLE_VENV=<folder outside the repo> node tools/capture_style.mjs --setup-python)` };
  const o = spawnSync(venvPy, ['-I', '-c', 'import numpy, cv2; print(numpy.__version__, cv2.__version__)'], { encoding: 'utf8' });
  return o.status === 0 ? { ok: true, versions: o.stdout.trim() } : { ok: false, why: `venv ${VENV} cannot import numpy and cv2 (${(o.stderr || '').trim().split('\n').pop()})` };
}
function setupPython() {
  const inRepo = !relative(ROOT, VENV).startsWith('..') && !isAbsolute(relative(ROOT, VENV));
  if (inRepo && !argv.includes('--force')) stop(2, `the venv would be created inside the repo (${VENV}). Set STYLE_VENV to a folder outside the repo, or pass --force to build it in the repo anyway`);
  if (!existsSync(venvPy)) {
    const cands = process.env.STYLE_PYTHON ? [process.env.STYLE_PYTHON] : process.platform === 'win32' ? ['python', 'py'] : ['python3', 'python'];
    const py = cands.find((c) => spawnSync(c, ['--version'], { encoding: 'utf8' }).status === 0);
    if (!py) stop(3, `Python 3 not found (tried ${cands.join(', ')}); set STYLE_PYTHON`);
    const c = spawnSync(py, ['-m', 'venv', VENV], { stdio: 'inherit' });
    if (c.status !== 0) stop(3, 'python -m venv failed');
  }
  const p = spawnSync(venvPy, ['-m', 'pip', 'install', '-q', '-r', join(PYDIR, 'requirements-style.txt')], { stdio: 'inherit' });
  if (p.status !== 0) stop(3, 'pip install failed');
  const s = pythonStatus();
  console.log(s.ok ? `style venv ready: ${VENV} (numpy/opencv ${s.versions})` : `style venv incomplete: ${s.why}`);
  process.exit(s.ok ? 0 : 3);
}

// one reference through the optional helper -> { camera, fine } or null
function fineMeasures(file, ref, py) {
  const o = spawnSync(venvPy, ['-I', join(PYDIR, 'measure_style.py'), '--video', file, '--cuts', JSON.stringify(ref.cuts), '--params', JSON.stringify(K), '--seconds', String(K.MAX_SECONDS)], { encoding: 'utf8', maxBuffer: 64 << 20 });
  let j; try { j = JSON.parse(o.stdout); } catch { return { error: `measure_style.py: ${(o.stderr || o.stdout || '').trim().split('\n').pop()}` }; }
  if (j.error) return { error: j.error };
  const shots = j.motion.map((m) => m.short ? { start: m.start, end: m.end, dur: m.dur, class: 'short' }
    : { start: m.start, end: m.end, dur: m.dur, class: classifyMotion(m), dx_per_s: +m.dx.toFixed(4), dy_per_s: +m.dy.toFixed(4), zoom_per_s: +m.zoom.toFixed(4), jitter: +m.jitter.toFixed(4), energy: +m.energy.toFixed(4) });
  return { camera: { shots, ...cameraShares(shots), engine: 'opencv-farneback' }, fine: { engine: j.engine, grain: j.grain, palette: j.palette } };
}

export function captureRefs(files, { transcripts = [], sceneThreshold = K.SCENE_THRESHOLD, usePython = true } = {}) {
  const py = usePython ? pythonStatus() : { ok: false, why: '--no-python' };
  const refs = files.map((f, i) => {
    const m = measureRef(f, { transcript: transcripts[i] && transcripts[i] !== '-' ? transcripts[i] : null, sceneThreshold });
    m.sha16 = sha16(readFileSync(f)); m.camera.engine = 'frame-difference';
    if (py.ok) {
      const fine = fineMeasures(f, m, py);
      if (fine.error) { m.fine = { error: fine.error }; }
      else { m.camera_core = { by_time: m.camera.by_time, by_shots: m.camera.by_shots }; m.camera = fine.camera; m.fine = fine.fine; }
    }
    return m;
  });
  return { refs, python: py };
}

export function buildStyle(name, refs, python, description = '') {
  const agg = aggregate(refs);
  const grains = refs.map((x) => x.fine?.grain).filter((g) => g != null).sort((a, b) => a - b);
  const fine = python.ok && refs.every((x) => x.fine && !x.fine.error)
    ? { engine: refs[0].fine.engine, grain: grains.length ? +grains[Math.floor((grains.length - 1) / 2)].toFixed(4) : null, palette_by_reference: refs.map((x) => ({ file: x.file, palette: x.fine.palette })) }
    : { engine: null, reason: python.ok ? 'the helper failed on a reference' : python.why };
  const look = lookDefaults(agg.grade, fine);
  const errs = validateLookBlock(look); if (errs.length) throw new Error(`derived look block invalid: ${errs.join('; ')}`);
  return { version: 1, name, description, created: new Date().toISOString().slice(0, 10), ...agg, look_defaults: look, fine,
    engines: { core: 'ffmpeg + Node (scene score, 6 fps thumbnails, shift/scale search)', camera: refs[0].camera.engine, opencv: python.ok ? python.versions : `not used: ${python.why}` },
    constants: K,
    references: refs.map(({ cuts, camera, ...r }) => ({ ...r, cuts, camera: { engine: camera.engine, classified_shots: camera.classified_shots, by_time: camera.by_time, shots: camera.shots.map((s) => ({ start: s.start, end: s.end, class: s.class })) } })),
    notes: ['Captions are measured and reported only; compose.mjs reel captions are not moved by a style (the maintainer decides after a real Instagram preview).',
      'Reference videos are analysis copies (films/<t>/reference/, git-ignored); this file holds numbers, names and hashes only.'] };
}

const stylePath = (n) => join(STYLES, `${n}.json`);
const loadStyle = (n) => { if (!NAME.test(n || '')) usage(`bad style name "${n}" (lowercase letters, digits, hyphen)`); if (!existsSync(stylePath(n))) stop(2, `no style ${n} in ${STYLES}`); return JSON.parse(readFileSync(stylePath(n), 'utf8')); };

function printStyle(s) {
  const p = s.pace, c = s.caption, g = s.grade, w = s.cuts_on_words;
  console.log(`style ${s.name}: ${p.references} reference(s), ${p.total_seconds} s, ${p.shots} shots`);
  console.log(`  pace     ${p.cuts_per_min} cuts/min, ASL ${p.asl_s} s (median ${p.median_s}, p10 ${p.p10_s}, p90 ${p.p90_s}, ${p.min_s}..${p.max_s})`);
  console.log(`  words    ${w.measured === false ? w.reason : `${(w.on_word_boundary * 100).toFixed(0)} % of ${w.cuts} cuts on a word boundary (+-${w.tolerance_s} s), ${(w.inside_word * 100).toFixed(0)} % inside a word`}`);
  console.log(`  camera   [${s.engines.camera}] by time: ${Object.entries(s.camera.by_time).map(([k, v]) => `${k} ${(v * 100).toFixed(0)}%`).join(', ')}`);
  console.log(`  caption  ${c.y_frac == null ? 'no captions detected' : `y ${c.y_frac} of the frame (${c.y_1920}/1920, band ${c.top_frac}..${c.bottom_frac}); must-read line y ${c.must_read_line_y_1920}: captions are ${c.above_must_read_line ? 'above' : 'BELOW'} it (reported only, nothing is moved)`}`);
  console.log(`  grade    luma ${g.luma_mean}, contrast std ${g.contrast_std}, saturation ${g.saturation}, warmth ${g.warmth}, tint ${g.tint}, black level ${g.black_level}, vignette ${g.vignette}`);
  console.log(`  look     ${JSON.stringify({ ...s.look_defaults, bloom: undefined, scenes: undefined })}`);
  console.log(`  engines  opencv: ${s.engines.opencv}`);
}

const cmd = pos[0];
if (argv.includes('--setup-python')) setupPython();
if (argv.includes('--selftest')) { const { selftest } = await import('./lib/style_selftest.mjs'); process.exit(await selftest({ keep: argv.includes('--keep'), pythonStatus, captureRefs, buildStyle })); }

if (cmd === 'capture') {
  const [, name, ...files] = pos;
  if (!NAME.test(name || '')) usage(`bad style name "${name}"`);
  if (files.length < 2 || files.length > 5) usage(`capture needs 2 to 5 reference videos, got ${files.length}`);
  for (const f of files) if (!existsSync(f)) stop(2, `reference not found: ${f}`);
  if (existsSync(stylePath(name)) && !argv.includes('--force')) stop(2, `${stylePath(name)} exists (--force overwrites)`);
  const transcripts = (val('--transcript') || '').split(',').filter(Boolean);
  if (transcripts.length && transcripts.length !== files.length) usage('--transcript needs one entry per reference (use - for none)');
  const thr = val('--scene-threshold') ? Number(val('--scene-threshold')) : K.SCENE_THRESHOLD;
  if (!(thr > 0 && thr < 1)) usage('--scene-threshold must be between 0 and 1');
  let analysis = files.map((f) => resolve(f));
  if (val('--film')) {
    const dir = join(resolve(val('--film')), 'reference'); mkdirSync(dir, { recursive: true });
    analysis = analysis.map((f) => { const d = join(dir, basename(f)); if (resolve(f) !== d) copyFileSync(f, d); return d; });
    console.log(`analysis copies in ${val('--film')}/reference/ (git-ignored)`);
  }
  let res;
  try { res = captureRefs(analysis, { transcripts, sceneThreshold: thr, usePython: !argv.includes('--no-python') }); } catch (e) { stop(1, e.message); }
  const style = buildStyle(name, res.refs, res.python, val('--description') || '');
  mkdirSync(STYLES, { recursive: true });
  writeFileSync(stylePath(name), JSON.stringify(style, null, 2) + '\n');
  if (JSON_OUT) console.log(JSON.stringify(style, null, 2)); else { printStyle(style); console.log(`saved ${stylePath(name)}`); }
  if (!res.python.ok) console.error(`capture_style: opencv path not used: ${res.python.why}`);
  process.exit(0);
}
if (cmd === 'list') {
  const names = existsSync(STYLES) ? readdirSync(STYLES).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : [];
  for (const n of names) { const s = JSON.parse(readFileSync(stylePath(n), 'utf8')); console.log(`${n}\t${s.pace.cuts_per_min} cuts/min\tASL ${s.pace.asl_s} s\t${s.pace.references} ref(s)\t${s.description || ''}`); }
  if (!names.length) console.log(`no styles in ${STYLES}`);
  process.exit(0);
}
if (cmd === 'show') { const s = loadStyle(pos[1]); if (JSON_OUT) console.log(JSON.stringify(s, null, 2)); else printStyle(s); process.exit(0); }
if (cmd === 'use') {
  const [, filmArg, name] = pos; if (!filmArg || !name) usage();
  const filmDir = resolve(filmArg), s = loadStyle(name);
  if (!existsSync(join(filmDir, 'production-manifest.json'))) stop(2, `${filmArg} has no production-manifest.json`);
  const rec = { version: 1, name, style_hash: sha16(readFileSync(stylePath(name))), source: `styles/${name}.json`, free_look: false,
    style_row: styleRow(s), look: s.look_defaults,
    tempo: { asl_s: s.pace.asl_s, cuts_per_min: s.pace.cuts_per_min, p10_s: s.pace.p10_s, p90_s: s.pace.p90_s },
    camera: { by_time: s.camera.by_time, moving_share_by_time: s.camera.moving_share_by_time },
    cuts_on_words: s.cuts_on_words, captions: { ...s.caption, reported_only: true } };
  console.log(`| Style | ${rec.style_row} |`);
  console.log('\nLook block defaults (copy into the card under "## Look", then adjust per scene):');
  console.log('```json\n' + JSON.stringify(rec.look, null, 2) + '\n```');
  if (argv.includes('--write')) { mkdirSync(join(filmDir, 'direction'), { recursive: true }); writeFileSync(join(filmDir, STYLE_FILE), JSON.stringify(rec, null, 2) + '\n'); console.log(`\nwritten ${join(filmArg, STYLE_FILE)}`); }
  process.exit(0);
}
if (cmd === 'check') {
  if (!pos[1]) usage();
  const filmDir = resolve(pos[1]);
  if (!existsSync(join(filmDir, STYLE_FILE))) { console.log('no direction/style.json: the film follows no captured style'); process.exit(0); }
  const f = styleFindings(filmDir, STYLES);
  for (const x of f) console.log(`  [style] ${x}`);
  console.log(f.length ? `${f.length} finding(s)` : 'style: OK');
  process.exit(f.length ? 1 : 0);
}
usage();
