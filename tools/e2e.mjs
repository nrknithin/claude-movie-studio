#!/usr/bin/env node
// e2e.mjs - end-to-end test of the /film workflow: every tool stage in order, offline, on the fixture in tools/fixtures/e2e/.
// Usage: node tools/e2e.mjs [--keep] [--json] [--no-cuts]      (npm run e2e)
// Cuts (default on, like /film --cuts full,reels): the files in tools/fixtures/e2e/cuts/<stage>/ are laid over the fixture
// (reel-split.md, reel-only screenplay lines, shots.json with cut tags and one reel-only shot), and the run also makes two
// 9:16 reel parts: cut_plan, render --cut reels (draft interrupted + resumed, then final), mix --cut reels, beats (librosa when
// installed, else a stand-in beats.json), compose --cut reels. Checked: plot_lint names a part without a rehook; both parts are
// 1080x1920, 30-60 s, captioned, each mix at -14 +/- 1 LUFS; every re-aimed subject sits in the centre third; and no full-cut
// clip, clip record or the full final MP4 changes while the reels are made. --no-cuts runs the fixture without the overlay:
// the one-cut film exactly as before cuts existed.
// `npm run e2e` runs both: --no-cuts first (the path every film without cuts takes), then the run with the reels cut.
// Builds films/_e2e-run/ (git-ignored) from scratch. The files an LLM skill would write at a stage (story, registries, plot
// check, screenplay sequences, director card, sets.json, shots.json) are copied in from tools/fixtures/e2e/<stage>/ at that
// stage; everything else is the real tools: plot_lint, fountain_assemble/check/breakdown, scene_plan, preproduction_check,
// validate_shots.py + validate_shots_ext + dialogue_coverage + scene_continuity, make_fixture_glb (stands in for
// blender-build), render.mjs (draft, interrupted once and resumed, then final), tts_mock (stands in for Gemini TTS) +
// voice_post, voice_qa (mock lines: structural checks; --selftest: the checks on fixed cases; a qa-fail line is left out of
// the mix and refused by compose --final), sound_plan + freesound fetch (FREESOUND_MOCK) + mix, compose --draft and --final --allow-mock.
// Sets: a set that names `builder: "sculta"` in sets.json (the fixture's kitchen) is built by tools/sculta_build.mjs: live when
// env SCULTA_CLI points at an installed Sculta CLI (the glb must then equal the recorded one for the same Sculta version),
// else from the recorded build in tools/fixtures/e2e/sculta/. Its shots have no camera in the glb: the run checks that the
// final render logs `camera: shots.json` for them and `camera: glb` for the fixture-built set (whose shot also carries a
// shots.json camera: the glb camera must win), and that preproduction_check
// refuses a sculta set when the memory file has no recorded `sculta-spike: PASS` (CLAUDE.md is used: it only mentions the marker).
// Character pipeline: make_character_glb (stands in for a supplied or generated model, bones named like Mixamo) -> rig.mjs
// --backend manual -> glb_inspect --rig (a rig without LeftUpLeg must exit 1 naming the bone), motions check, characters
// plan + review (turnaround and first frames for the director gate; the character without a model is listed, nothing is
// generated), the walking and speaking character rendered in S01 (the interrupted shot: same inputs hash after the resume,
// a rerun renders nothing), characters lipsync after the mock voices and voice_qa (only the speaking shot turns stale and
// renders again; while its line is qa-fail it gets no envelope, and the same envelope again after the re-check, so no
// clip is left stale), and the motion clip credits in out/credits.txt.
// Look (change improve-render-look): the fixture card carries a look block (bloom, LUT, depth of field, scene 1 one stop
// darker and cool) and the yard set an HDRI fetched with polyhaven.mjs (POLYHAVEN_MOCK=1); the yard glb is first written
// with Blender's default photometric light units, so glb_lights and render --check-exposure must fail, then pass after
// glb_lights --convert; the check's numbers must show scene 1 darker and cooler than scene 2 and darker than without look.json.
// Characters with the other changes: the exposure check must see the character model (the yard frame changes when the model
// is taken away); in the run with the reels cut the cuts overlay carries the same character models (S01, S03 and the
// reel-only R01), the reels view must hold the model glb and lipsync.json, the 9:16 cameras of S01, S03 and R01 are re-aimed at
// the walking / standing model (S02 at a CHR_ node of the set), and lip sync stales and re-renders the speaking shot's reels clip too.
// After the language pass: lipsync follows the primary language (same envelopes, no clip stale, --lang ml exits 2).
// Gates are recorded `approved` with note `e2e`, the way --auto records them; the plot gate only after plot_lint --gate passes.
// Passes when: every step exits as expected, the resumed render skipped the shot finished before the interrupt, manifest
// validate exits 0, all eight stages are done, and out/<id>-final.mp4 exists with the draft's duration (±0.25 s).
// Then language versions (tools/lib/e2e_langs.mjs): Malayalam is added to the finished English film (fixture langs/, mock
// voices), and the run checks line-id failures, untouched English WAVs, one mix and one final per language, the same
// picture without captions and the Malayalam caption frame against tools/fixtures/e2e/reference/caption-ml.png.
// Cuts and languages together (the run with the reels cut): the Malayalam screenplay also carries the reel-only lines
// (fixture cuts/langs/); reel parts stay primary-language: mix/compose --cut reels --lang ml exit 2 and change nothing,
// --lang all with --cut reels makes the English parts and says so; no full-cut clip, final or language version changes.
// On success films/_e2e-run/ is deleted (kept with --keep); on failure it is kept and its path printed.
// Env: CAPTURE_FLAGS defaults to --enable-unsafe-swiftshader on Linux (software WebGL). No network, no paid call; the one
// exception is the first run on a machine, when voice_qa installs its Python venv (tools/py/.venv) from PyPI.
// Exit: 0 pass, 1 fail, 2 usage.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {story} from './story.mjs';
import assert from 'node:assert/strict';
import { ROOT } from './lib/manifest_lib.mjs';
import { buildTimeline } from './lib/timeline.mjs';
import { SFX_TP_TOLERANCE, clickSamples, measure, swellSamples, wavOf } from './lib/sfx_sync.mjs';
import { renderSource } from './lib/render_source.mjs';
import { languageVersions } from './lib/e2e_langs.mjs';

const argv = process.argv.slice(2);
if (argv.some((a) => !['--keep', '--json', '--no-cuts'].includes(a))) { console.error('usage: node tools/e2e.mjs [--keep] [--json] [--no-cuts]'); process.exit(2); }
const KEEP = argv.includes('--keep');
const CUTS = !argv.includes('--no-cuts');
const ID = '_e2e-run';
const FILM = join('films', ID);
const DIR = join(ROOT, FILM);
const FIX = join(ROOT, 'tools', 'fixtures', 'e2e');
const env = { ...process.env, FREESOUND_MOCK: '1', POLYHAVEN_MOCK: '1' };
if (!env.CAPTURE_FLAGS && process.platform === 'linux') env.CAPTURE_FLAGS = '--enable-unsafe-swiftshader';
const PY = process.platform === 'win32' ? 'python' : 'python3';

const log = [];
const t0 = Date.now();
let failed = null;
const fail = (step, msg) => { failed = { step, msg }; throw new Error(`${step}: ${msg}`); };

function run(stage, name, cmd, args, { expect = 0, quiet = false, env: extra = null } = {}) {
  const t = Date.now();
  const r = spawnSync(cmd, args, { cwd: ROOT, env: extra ? { ...env, ...extra } : env, encoding: 'utf8', maxBuffer: 64 << 20 });
  const out = `${r.stdout || ''}${r.stderr || ''}`;
  const ok = r.status === expect;
  log.push({ stage, step: name, exit: r.status, ms: Date.now() - t, ok });
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${stage.padEnd(13)} ${name.padEnd(34)} exit ${r.status}  ${((Date.now() - t) / 1000).toFixed(1)} s`);
  if (!ok || (!quiet && process.env.E2E_VERBOSE)) console.log(out.trim().split('\n').slice(-15).map((l) => '       | ' + l).join('\n'));
  if (!ok) fail(`${stage}/${name}`, `exit ${r.status}, expected ${expect}`);
  return out;
}
const node = (stage, name, script, args, opts) => run(stage, name, process.execPath, [join(ROOT, script), ...args], opts);
const set = (stage, kv) => { for (const [k, v] of kv) node(stage, `set ${k}`, 'tools/manifest.mjs', ['set', FILM, k, v], { quiet: true }); };
const stageFiles = (stage) => { cpSync(join(FIX, stage), DIR, { recursive: true }); if (CUTS && existsSync(join(FIX, 'cuts', stage))) cpSync(join(FIX, 'cuts', stage), DIR, { recursive: true }); log.push({ stage, step: `fixture files (${stage})`, ok: true }); console.log(`ok   ${stage.padEnd(13)} ${'copy fixture files'.padEnd(34)}`); };
const manifest = () => JSON.parse(readFileSync(join(DIR, 'production-manifest.json'), 'utf8'));
const duration = (f) => Number(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }).stdout.trim());

const sha = (f) => createHash('sha256').update(readFileSync(f)).digest('hex');
const okLine = (stage, name, extra = '') => { log.push({ stage, step: name, ok: true }); console.log(`ok   ${stage.padEnd(13)} ${name.padEnd(34)} ${extra}`); };
// the full cut as it stands: clip records and the bytes + mtime of every full-cut clip (and the final film when it exists)
const fullState = () => JSON.stringify({ recs: manifest().shots.map((s) => [s.id, s.inputs_hash, s.clips]),
  files: ['draft', 'final'].flatMap((mode) => { const d = join(DIR, 'render', 'clips', mode); return existsSync(d) ? readdirSync(d).filter((f) => f.endsWith('.mp4')).sort().map((f) => [mode, f, sha(join(d, f)), statSync(join(d, f)).mtimeMs]) : []; }),
  final: existsSync(join(DIR, 'out', `${ID}-final.mp4`)) ? sha(join(DIR, 'out', `${ID}-final.mp4`)) : null });
const probe = (f) => JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', f], { encoding: 'utf8' }).stdout);
// brightest luma in the caption band (bottom third above the platform interface) of the frame at time t
const bandYmax = (f, t) => { const r = spawnSync('ffmpeg', ['-v', 'error', '-ss', String(t), '-i', f, '-frames:v', '1', '-vf', 'crop=iw*0.8:ih*0.2:iw*0.1:ih*0.6,signalstats,metadata=print:file=-', '-f', 'null', '-'], { encoding: 'utf8' }); return Number((/YMAX=(\d+)/.exec(r.stdout) || [])[1]); };

// interrupted render: start, wait for the first finished clip, kill the whole process tree, return the finished shot ids
async function interruptedRender(cut = null) {
  const t = Date.now();
  const clips = join(DIR, 'render', 'clips', 'draft', ...(cut ? [cut] : []));
  const child = spawn(process.execPath, [join(ROOT, 'tools', 'render.mjs'), FILM, '--draft', '--workers', '1', ...(cut ? ['--cut', cut] : [])], { cwd: ROOT, env, detached: process.platform !== 'win32', stdio: 'ignore' });
  const done = () => (existsSync(clips) ? readdirSync(clips).filter((f) => f.endsWith('.mp4') && !f.includes('.part')) : []);
  while (done().length < 1 && child.exitCode === null && Date.now() - t < 600000) await new Promise((r) => setTimeout(r, 250));
  if (child.exitCode !== null) fail('shots/interrupt', `render finished (exit ${child.exitCode}) before it could be interrupted`);
  const finished = done().map((f) => f.replace(/\.mp4$/, ''));
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F']); else process.kill(-child.pid, 'SIGKILL');
  await new Promise((r) => setTimeout(r, 500));
  const name = `render --draft${cut ? ` --cut ${cut}` : ''} (interrupted)`;
  log.push({ stage: 'shots', step: name, ok: true, ms: Date.now() - t, finished });
  console.log(`ok   ${'shots'.padEnd(13)} ${name.padEnd(34)} killed after ${finished.join(',')}  ${((Date.now() - t) / 1000).toFixed(1)} s`);
  return finished;
}

// retarget check: one frame of the walking character, once with the plain rig and once with a rig whose bones have
// different local axes (make_character_glb --twist). The player retargets in model space, so both must look the same.
function retargetCheck(frame) {
  const t = Date.now(), glb = join(DIR, 'export', 'characters', 'mara.glb'), keep = glb + '.keep', tmp = join(DIR, 'render', 'tmp', 'retarget');
  const shot = (out) => {
    const flags = env.CAPTURE_FLAGS?.trim() ? ['--flags', env.CAPTURE_FLAGS.trim()] : [];
    const r = spawnSync(process.execPath, [join(ROOT, 'vendor', 'cinecode', 'capture.mjs'), '--url', captureSource.player, '--params', `film=${captureSource.film}&w=320&h=180`,
      '--out', out, '--start', String(frame), '--end', String(frame), '--fresh', ...flags], { cwd: ROOT, env, encoding: 'utf8' });
    if (r.status !== 0) fail('shots/retarget', `capture failed: ${(r.stderr || '').trim().split('\n').pop()}`);
    return join(out, `${String(frame).padStart(6, '0')}.png`);
  };
  copyFileSync(glb, keep);
  let a, b;
  try {
    a = shot(join(tmp, 'plain'));
    node('shots', 'twisted rig (fixture builder)', 'tools/fixtures/make_character_glb.mjs', [join(FILM, 'export', 'characters', 'src', 'twisted.glb'), '--twist', '--prefix', 'mixamorig:'], { quiet: true });
    node('shots', 'rig --backend manual (twisted)', 'tools/rig.mjs', [join(FILM, 'export', 'characters', 'src', 'twisted.glb'), join(FILM, 'export', 'characters', 'mara.glb'), '--backend', 'manual'], { quiet: true });
    b = shot(join(tmp, 'twisted'));
  } finally { copyFileSync(keep, glb); rmSync(keep, { force: true }); }
  node('shots', 'rig --backend manual (restore)', 'tools/rig.mjs', [join(FILM, 'export', 'characters', 'src', 'mara.glb'), join(FILM, 'export', 'characters', 'mara.glb'), '--backend', 'manual'], { quiet: true });
  const r = spawnSync('ffmpeg', ['-hide_banner', '-i', a, '-i', b, '-lavfi', 'psnr', '-f', 'null', '-'], { encoding: 'utf8' });
  const m = /average:(inf|[\d.]+)/.exec(r.stderr || ''), psnr = m ? (m[1] === 'inf' ? Infinity : Number(m[1])) : NaN;
  if (!(psnr >= 40)) fail('shots/retarget', `the twisted rig renders differently from the plain rig at frame ${frame} (PSNR ${m?.[1] ?? 'unknown'} dB, need >= 40)`);
  rmSync(tmp, { recursive: true, force: true });
  log.push({ stage: 'shots', step: 'retarget: twisted rig == plain rig', ok: true, ms: Date.now() - t, psnr: m[1] });
  console.log(`ok   ${'shots'.padEnd(13)} ${'retarget: twisted rig == plain rig'.padEnd(34)} frame ${frame}, PSNR ${m[1]} dB  ${((Date.now() - t) / 1000).toFixed(1)} s`);
}

// failed rig: the player must show the model in its rest pose (not animate a broken skeleton) and report it (`qc` line)
function staticRigCheck(frame) {
  const t = Date.now(), glb = join(DIR, 'export', 'characters', 'mara.glb'), keep = glb + '.keep', tmp = join(DIR, 'render', 'tmp', 'static-rig');
  const flags = env.CAPTURE_FLAGS?.trim() ? ['--flags', env.CAPTURE_FLAGS.trim()] : [];
  copyFileSync(glb, keep);
  let r;
  try {
    copyFileSync(join(DIR, 'export', 'characters', 'src', 'noleg-out.glb'), glb);
    r = spawnSync(process.execPath, [join(ROOT, 'vendor', 'cinecode', 'capture.mjs'), '--url', captureSource.player, '--params', `film=${captureSource.film}&w=320&h=180`,
      '--out', tmp, '--start', String(frame), '--end', String(frame), '--fresh', ...flags], { cwd: ROOT, env, encoding: 'utf8' });
  } finally { copyFileSync(keep, glb); rmSync(keep, { force: true }); }
  if (r.status !== 0) fail('shots/static rig', `capture failed: ${(r.stderr || '').trim().split('\n').pop()}`);
  if (!/qc: character Mara: .*missing bone LeftUpLeg.*static pose/.test(`${r.stdout}${r.stderr}`)) fail('shots/static rig', 'the player did not report the failed rig as a static pose');
  rmSync(tmp, { recursive: true, force: true });
  log.push({ stage: 'shots', step: 'failed rig -> static pose in the player', ok: true, ms: Date.now() - t });
  console.log(`ok   ${'shots'.padEnd(13)} ${'failed rig -> static pose (player)'.padEnd(34)} frame ${frame}  ${((Date.now() - t) / 1000).toFixed(1)} s`);
}

let beatStandIn = false, captureSource;
async function main() {
  rmSync(DIR, { recursive: true, force: true });

  // 1 plot
  stageFiles('plot');
  captureSource = await renderSource(DIR);
  node('plot', 'manifest init', 'tools/manifest.mjs', ['init', FILM, '--format', 'short', ...(CUTS ? ['--cuts', 'full,reels'] : [])]);
  set('plot', [['stages.plot.status', 'in_progress']]);
  if (CUTS) {   // a part without a rehook stops the plot gate, named
    const rs = join(DIR, 'plot', 'reel-split.md'), good = readFileSync(rs, 'utf8');
    writeFileSync(rs, good.replace(/(## Part 2[\s\S]*?)^- Rehook:.*\n/m, '$1'));
    const out = node('plot', 'plot_lint --gate (part 2, no rehook)', 'tools/plot_lint.mjs', [FILM, '--gate'], { expect: 1, quiet: true });
    writeFileSync(rs, good);
    if (!/part 2: missing rehook/.test(out)) fail('plot/reel-split', `plot_lint did not name part 2 and the missing rehook:\n${out}`);
    set('plot', [['cuts[1].beat_sync', 'true']]);
  }
  if (!CUTS) {   // a film without the reels cut is not failed by a reel-split.md the tools cannot read (older format)
    const rs = join(DIR, 'plot', 'reel-split.md');
    writeFileSync(rs, '# Reel split\n\nPart 1 · S01-S02 · ~45 s\nPart 2 · S03 · ~70 s\n');
    node('plot', 'plot_lint --gate (reels off, old split)', 'tools/plot_lint.mjs', [FILM, '--gate'], { quiet: true });
    rmSync(rs);
  }
  node('plot', 'plot_lint --gate', 'tools/plot_lint.mjs', [FILM, '--gate']);
  set('plot', [['reviews.plot.status', 'approved'], ['reviews.plot.note', 'e2e'], ['story.story_md', 'story.md'], ['story.plot_check', 'plot/plot-check.md'], ['stages.plot.status', 'done']]);

  // 2 screenplay
  set('screenplay', [['stages.screenplay.status', 'in_progress']]);
  stageFiles('screenplay');
  node('screenplay', 'fountain_assemble', 'tools/fountain_assemble.mjs', [FILM]);
  node('screenplay', 'fountain_check', 'tools/fountain_check.mjs', [FILM]);
  node('screenplay', 'fountain_breakdown', 'tools/fountain_breakdown.mjs', [FILM]);
  set('screenplay', [['stages.screenplay.outputs', JSON.stringify([`screenplay/${ID}.fountain`, 'screenplay/breakdown.md'])], ['reviews.screenplay.status', 'approved'], ['reviews.screenplay.note', 'e2e'], ['stages.screenplay.status', 'done']]);

  // 3 preproduction
  set('preproduction', [['stages.preproduction.status', 'in_progress']]);
  node('preproduction', 'scene_plan', 'tools/scene_plan.mjs', [FILM]);
  stageFiles('preproduction');
  set('preproduction', [['direction.director_card', 'direction/director-card.md'], ['width', '640'], ['height', '360']]);
  const noLook = node('preproduction', 'preproduction_check (no look.json)', 'tools/preproduction_check.mjs', [FILM], { expect: 1 });
  if (!/\[look\] direction\/look\.json missing/.test(noLook)) fail('preproduction/look', 'preproduction_check did not name the missing look.json');
  const cardFile = join(DIR, 'direction', 'director-card.md'), cardText = readFileSync(cardFile, 'utf8');
  writeFileSync(cardFile, cardText.slice(0, cardText.indexOf('## Look')));          // spec scenario "Look missing"
  let noBlock;
  try { noBlock = node('preproduction', 'preproduction_check (no look block)', 'tools/preproduction_check.mjs', [FILM], { expect: 1 }); } finally { writeFileSync(cardFile, cardText); }
  if (!/\[look\] director card: no "## Look" section/.test(noBlock)) fail('preproduction/look', 'preproduction_check did not name the missing look block');
  node('preproduction', 'polyhaven search (mock)', 'tools/polyhaven.mjs', ['search', 'hdris', 'sky']);
  node('preproduction', 'polyhaven fetch hdri (mock)', 'tools/polyhaven.mjs', ['fetch', 'hdri', 'fixture_sky', '--film', FILM, '--set', 'yard']);
  const lic = readFileSync(join(DIR, 'assets', 'library', 'LICENSES.csv'), 'utf8');
  if (!existsSync(join(DIR, 'assets', 'library', 'polyhaven', 'hdris', 'fixture_sky_1k.hdr')) || !/"CC0",.*"https:\/\/polyhaven\.com\/a\/fixture_sky"/.test(lic)) fail('preproduction/polyhaven', 'hdri file or its CC0 row with source URL is missing');
  node('preproduction', 'look (card -> look.json)', 'tools/look.mjs', [FILM]);
  node('preproduction', 'preproduction_check', 'tools/preproduction_check.mjs', [FILM]);
  const refused = node('preproduction', 'check refuses sculta (no spike)', 'tools/preproduction_check.mjs', [FILM, '--memory', join(ROOT, 'CLAUDE.md')], { expect: 1 });
  if (!/\[builder\] sets\.json "kitchen": builder sculta is not enabled/.test(refused)) fail('preproduction/sculta-gate', 'the refusal does not name the set');
  set('preproduction', [['stages.preproduction.status', 'done']]);

  // ---- add-style-capture steps ----
  // a captured style: the synthetic-reference selftest (core path always, opencv path when the scratchpad venv exists), then the
  // film wiring: two tiny grey clips -> capture -> use --write -> preproduction_check wants the card's Style row
  {
    const so = node('preproduction', 'capture_style --selftest', 'tools/capture_style.mjs', ['--selftest'], { quiet: true });
    const cv = /^.*opencv path.*$/mi.exec(so)?.[0]?.trim() || 'opencv path: no line reported';
    okLine('preproduction', 'style opencv path', /SKIP/i.test(cv) ? `SKIPPED (not covered): ${cv}; set STYLE_VENV=<scratch venv>` : `ran: ${cv}`);
  }
  {
    const sd = join(DIR, '_styles'), rd = DIR;
    for (const [n, c] of [['a', '0x606060'], ['b', '0x707070']]) spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `color=c=${c}:s=180x320:r=25:d=3`, '-pix_fmt', 'yuv420p', join(rd, `_ref-${n}.mp4`)]);
    const sEnv = { STYLES_DIR: sd, STYLE_VENV: join(DIR, 'no-venv') };
    node('preproduction', 'capture_style capture (core only)', 'tools/capture_style.mjs', ['capture', 'e2e-style', join(rd, '_ref-a.mp4'), join(rd, '_ref-b.mp4'), '--film', FILM], { env: sEnv, quiet: true });
    if (!existsSync(join(DIR, 'reference', '_ref-a.mp4')) || !JSON.parse(readFileSync(join(sd, 'e2e-style.json'), 'utf8')).engines.opencv.startsWith('not used')) fail('preproduction/style', 'analysis copy missing or the core-only run did not say that opencv was not used');
    node('preproduction', 'capture_style use --write', 'tools/capture_style.mjs', ['use', FILM, 'e2e-style', '--write'], { env: sEnv, quiet: true });
    const noRow = node('preproduction', 'preproduction_check (style, no card row)', 'tools/preproduction_check.mjs', [FILM], { expect: 1, env: sEnv });
    if (!/\[style\] director card has no "\| Style \| e2e-style/.test(noRow)) fail('preproduction/style', 'preproduction_check did not name the missing Style row');
    const row = /^\| Style \|.*$/m.exec(node('preproduction', 'capture_style use (row)', 'tools/capture_style.mjs', ['use', FILM, 'e2e-style'], { env: sEnv, quiet: true }))[0];
    writeFileSync(cardFile, cardText.replace(/^(\| Format \|.*)$/m, `$1\n${row}`));
    try { node('preproduction', 'preproduction_check (style row present)', 'tools/preproduction_check.mjs', [FILM], { env: sEnv }); } finally { writeFileSync(cardFile, cardText); }
    rmSync(join(DIR, 'direction', 'style.json')); rmSync(join(DIR, 'reference'), { recursive: true, force: true });
  }

  // 4 shots
  set('shots', [['stages.shots.status', 'in_progress']]);
  stageFiles('shots');
  node('shots', 'performance tracks', 'tools/lib/performance_test.mjs', [], { quiet: true });
  node('shots', 'animation crew handoffs', 'tools/lib/crew_test.mjs', [], { quiet: true });
  run('shots', 'validate_shots.py', PY, [join(ROOT, 'vendor', 'cinecode', 'validate_shots.py'), join(DIR, 'direction', 'shots.json')]);
  if (CUTS) node('shots', 'cut_plan', 'tools/cut_plan.mjs', [FILM]);
  node('shots', 'validate_shots_ext', 'tools/validate_shots_ext.mjs', [join(FILM, 'direction', 'shots.json'), '--sets', join(FILM, 'direction', 'sets.json'), '--manifest', join(FILM, 'production-manifest.json')]);
  node('shots', 'dialogue_coverage', 'tools/dialogue_coverage.mjs', [FILM]);
  node('shots', 'manifest sync', 'tools/manifest.mjs', ['sync', FILM]);
  node('shots', 'scene_continuity', 'tools/scene_continuity.mjs', [FILM]);
  // character build: model (fixture builder, Mixamo-style bone names) -> rig (manual backend renames the bones) -> rig check
  const chr = (f) => join(FILM, 'export', 'characters', f);
  node('shots', 'character model (fixture builder)', 'tools/fixtures/make_character_glb.mjs', [chr('src/mara.glb'), '--prefix', 'mixamorig:', '--morphs']);
  node('shots', 'glb_inspect --rig (unrigged names)', 'tools/glb_inspect.mjs', [chr('src/mara.glb'), '--rig'], { expect: 1 });
  node('shots', 'rig --backend manual', 'tools/rig.mjs', [chr('src/mara.glb'), chr('mara.glb'), '--backend', 'manual']);
  node('shots', 'glb_inspect --rig', 'tools/glb_inspect.mjs', [chr('mara.glb'), '--rig']);
  node('shots', 'broken rig (fixture builder)', 'tools/fixtures/make_character_glb.mjs', [chr('src/noleg.glb'), '--omit-bone', 'LeftUpLeg']);
  const broken = node('shots', 'glb_inspect --rig (no LeftUpLeg)', 'tools/glb_inspect.mjs', [chr('src/noleg.glb'), '--rig'], { expect: 1 });
  if (!/missing bone LeftUpLeg/.test(broken)) fail('shots/rig', 'glb_inspect --rig did not name the missing bone LeftUpLeg');
  node('shots', 'unweighted rig (fixture builder)', 'tools/fixtures/make_character_glb.mjs', [chr('src/unweighted.glb'), '--unweighted']);
  if (!/vertices have no skin weight/.test(node('shots', 'glb_inspect --rig (no weights)', 'tools/glb_inspect.mjs', [chr('src/unweighted.glb'), '--rig'], { expect: 1 }))) fail('shots/rig', 'glb_inspect --rig did not report the vertices without a skin weight');
  node('shots', 'rig failed -> static fallback', 'tools/rig.mjs', [chr('src/noleg.glb'), chr('src/noleg-out.glb'), '--backend', 'manual'], { expect: 1 });
  if (!existsSync(join(DIR, 'export', 'characters', 'src', 'noleg-out.glb'))) fail('shots/rig', 'a failed rig left no static fallback glb');
  node('shots', 'rig make-it-animatable (offline)', 'tools/rig.mjs', [chr('src/mara.glb'), chr('src/mia-out.glb'), '--backend', 'make-it-animatable'], { expect: 1, env: { RIG_OFFLINE: '1' } });
  node('shots', 'motions check', 'tools/motions.mjs', ['check']);
  node('shots', 'characters plan', 'tools/characters.mjs', ['plan', FILM]);
  node('shots', 'characters review (gate frames)', 'tools/characters.mjs', ['review', FILM]);
  {
    const mc = manifest(), doc = readFileSync(join(DIR, 'direction', 'character-review.md'), 'utf8');
    if (mc.characters?.Mara?.status !== 'rigged' || mc.characters?.Mara?.rig?.backend !== 'manual') fail('shots/characters', `Mara is ${JSON.stringify(mc.characters?.Mara?.status)}, expected rigged by the manual backend`);
    if (mc.characters?.Odd?.status !== 'missing' || !/Odd: no model/.test(doc)) fail('shots/characters', 'the character without a model is not listed as missing for the director gate');
    if (!['idle', 'walk'].every((c) => (mc.motions || []).some((x) => x.clip === c && x.credit))) fail('shots/characters', 'manifest motions lack walk/idle with credit');
    for (const f of ['mara_turnaround.png', 'S01_first.png', 'S03_first.png']) if (!existsSync(join(DIR, 'render', 'review', 'characters', f))) fail('shots/characters', `missing review frame ${f}`);
    console.log(`ok   ${'shots'.padEnd(13)} ${'character review for the gate'.padEnd(34)} Mara rigged, Odd listed without a model, 3 frames`);
  }
  set('shots', [['reviews.director.status', 'approved'], ['reviews.director.note', 'e2e']]);
  const setTable = JSON.parse(readFileSync(join(DIR, 'direction', 'sets.json'), 'utf8')).sets;
  const scultaSets = Object.keys(setTable).filter((s) => setTable[s].builder === 'sculta');
  for (const s of Object.keys(setTable).filter((s) => !scultaSets.includes(s)))
    node('shots', `set glb ${s} (fixture builder)`, 'tools/fixtures/make_fixture_glb.mjs', [join(FILM, 'direction', 'shots.json'), s, join(FILM, 'export', `${s}.glb`), '--animate', 'abs', '--light-units', s === 'yard' ? 'spec' : 'three']);
  const live = !!env.SCULTA_CLI?.trim() && existsSync(env.SCULTA_CLI.trim());
  if (scultaSets.length) {
    const built = JSON.parse(node('shots', `set glb ${scultaSets.join(',')} (sculta, ${live ? 'live' : 'recorded'})`, 'tools/sculta_build.mjs', [FILM, '--json', ...(live ? [] : ['--recorded', join(FIX, 'sculta')])], { quiet: true }));
    for (const b of built.sets) {
      const rec = JSON.parse(readFileSync(join(FIX, 'sculta', `${b.set}.json`), 'utf8'));
      if (live && b.sculta === rec.sculta && b.glb_sha256 !== rec.glb_sha256) fail('shots/sculta', `${b.set}: live Sculta ${b.sculta} build differs from the recorded one (re-record: node tools/sculta_build.mjs <film> --record tools/fixtures/e2e/sculta)`);
    }
  }
  node('shots', 'scene_continuity (with glbs)', 'tools/scene_continuity.mjs', [FILM]);
  // exposure: the yard glb carries Blender's default photometric light units -> both checks must name it; convert; pass
  const hot = node('shots', 'glb_lights (yard unconverted)', 'tools/glb_lights.mjs', [FILM], { expect: 1 });
  if (!/yard: .* -> unconverted/.test(hot)) fail('shots/glb_lights', 'the unconverted yard glb was not named');
  const over = node('shots', 'render --check-exposure (over)', 'tools/render.mjs', [FILM, '--check-exposure'], { expect: 1 });
  if (!/exposure yard: .*clipped \d+\.\d+ %.*OVEREXPOSED/.test(over) || /exposure kitchen: .*OVEREXPOSED/.test(over)) fail('shots/exposure', 'the overexposed yard set was not named with its clipped share (or kitchen was)');
  node('shots', 'glb_lights --convert', 'tools/glb_lights.mjs', [FILM, '--convert']);
  if (JSON.parse(readFileSync(join(DIR, 'direction', 'sets.json'), 'utf8')).sets.yard.light_units?.factor !== +(1 / 683).toPrecision(7)) fail('shots/glb_lights', 'sets.json yard.light_units.factor is not 1/683');
  const expo = (name) => Object.fromEntries(JSON.parse(node('shots', name, 'tools/render.mjs', [FILM, '--check-exposure', '--json'], { quiet: true })).sets.map((x) => [x.set, x]));
  const lit = expo('render --check-exposure (ok)');
  const cool = (x) => x.mean_rgb[2] / x.mean_rgb[0];
  if (!(lit.kitchen.mean_luma < lit.yard.mean_luma && cool(lit.kitchen) > cool(lit.yard))) fail('shots/look', `scene 1 (kitchen, exposure_ev -1, cool grade) is not darker and cooler than scene 2 (yard): ${JSON.stringify([lit.kitchen.mean_rgb, lit.yard.mean_rgb])}`);
  renameSync(join(DIR, 'direction', 'look.json'), join(DIR, 'direction', 'look.json.off'));
  let plain;
  try { plain = expo('render --check-exposure (no look)'); } finally { renameSync(join(DIR, 'direction', 'look.json.off'), join(DIR, 'direction', 'look.json')); }
  if (!(lit.kitchen.mean_luma < plain.kitchen.mean_luma * 0.8 && cool(lit.kitchen) > cool(plain.kitchen) * 1.1)) fail('shots/look', `the look block did not change the kitchen frame: with ${JSON.stringify(lit.kitchen.mean_rgb)}, without ${JSON.stringify(plain.kitchen.mean_rgb)}`);
  console.log(`ok   ${'shots'.padEnd(13)} ${'look applied (darker, cooler)'.padEnd(34)} kitchen ${lit.kitchen.mean_rgb} vs no-look ${plain.kitchen.mean_rgb}, yard ${lit.yard.mean_rgb}`);
  log.push({ stage: 'shots', step: 'look applied (darker, cooler)', ok: true, with: lit.kitchen.mean_rgb, without: plain.kitchen.mean_rgb, yard: lit.yard.mean_rgb });
  // the exposure check renders the character model too: without the model file the yard frame (Mara walking) is another picture
  const maraGlb = join(DIR, 'export', 'characters', 'mara.glb');
  renameSync(maraGlb, maraGlb + '.off');
  let bare;
  try { bare = expo('render --check-exposure (no model)'); } finally { renameSync(maraGlb + '.off', maraGlb); }
  if (JSON.stringify(bare.yard.mean_rgb) === JSON.stringify(lit.yard.mean_rgb)) fail('shots/exposure', `the exposure frame of the yard is the same with and without the character model: ${JSON.stringify(lit.yard.mean_rgb)}`);
  okLine('shots', 'exposure check sees the model', `yard ${lit.yard.mean_rgb} vs without the model ${bare.yard.mean_rgb}`);
  node('shots', 'manifest sync (converted glb)', 'tools/manifest.mjs', ['sync', FILM]);
  const hashBefore = Object.fromEntries(manifest().shots.map((s) => [s.id, s.inputs_hash]));
  const finished = await interruptedRender();
  const resumed = node('shots', 'render --draft (resume)', 'tools/render.mjs', [FILM, '--draft', '--workers', '1']);
  const skipped = ((resumed.match(/skipped=\[([^\]]*)\]/) || [])[1] || '').split(',').map((s) => s.trim()).filter(Boolean);
  const missed = finished.filter((s) => !skipped.includes(s));
  if (missed.length) fail('shots/resume', `finished before the interrupt but rendered again: ${missed.join(',')} (skipped=[${skipped}])`);
  console.log(`ok   ${'shots'.padEnd(13)} ${'resume skipped finished shots'.padEnd(34)} ${finished.join(',')}`);
  log.push({ stage: 'shots', step: 'resume skipped finished shots', ok: true, skipped });
  // character shot: the interrupted shot is the one with the walking character; its hash must not move, and a rerun renders nothing
  if (!finished.includes('S01')) fail('shots/resume', `the character shot S01 was not the shot finished before the interrupt (${finished})`);
  const moved = manifest().shots.filter((s) => s.inputs_hash !== hashBefore[s.id]).map((s) => s.id);
  if (moved.length) fail('shots/resume', `inputs hash changed across the interrupt and resume: ${moved.join(',')}`);
  const rerun = node('shots', 'render --draft (rerun)', 'tools/render.mjs', [FILM, '--draft', '--workers', '1']);
  if (!/rendered=\[\]/.test(rerun)) fail('shots/resume', 'a rerun rendered a shot again');
  if (!/\[S03\] character Mara at MARK_door: clip walk to MARK_gate/.test(resumed)) fail('shots/render', 'the render log does not name the character clip of S03');
  console.log(`ok   ${'shots'.padEnd(13)} ${'character shot hash stable'.padEnd(34)} S01 ${hashBefore.S01}`);
  staticRigCheck(8);
  retargetCheck(120);
  node('shots', 'manifest sync (model restored)', 'tools/manifest.mjs', ['sync', FILM], { quiet: true });
  if (manifest().shots.some((s) => s.inputs_hash !== hashBefore[s.id])) fail('shots/retarget', 'the restored character model changed a shot hash');
  if (CUTS) {   // the reels cut: 9:16 clips of the same shots, own resume, full-cut clips untouched
    const before = fullState();
    const rFinished = await interruptedRender('reels');
    const rResumed = node('shots', 'render --draft --cut reels (resume)', 'tools/render.mjs', [FILM, '--draft', '--cut', 'reels', '--workers', '2']);
    const rSkipped = ((rResumed.match(/skipped=\[([^\]]*)\]/) || [])[1] || '').split(',').map((x) => x.trim()).filter(Boolean);
    const rMissed = rFinished.filter((x) => !rSkipped.includes(x));
    if (rMissed.length) fail('shots/reels resume', `finished before the interrupt but rendered again: ${rMissed.join(',')} (skipped=[${rSkipped}])`);
    node('shots', 'manifest sync (after reels)', 'tools/manifest.mjs', ['sync', FILM], { quiet: true });
    if (fullState() !== before) fail('shots/reels', 'a full-cut clip or clip record changed while the reels cut was rendered');
    const rf = JSON.parse(readFileSync(join(DIR, 'render', 'cuts', 'reels', 'reframe.json'), 'utf8'));
    const off = rf.shots.filter((x) => x.shot && (x.ndc_after == null || x.ndc_after > 1 / 3 + 1e-3));
    if (off.length || rf.shots.length < 4) fail('shots/reaim', `subject outside the centre third (or not re-aimed): ${JSON.stringify(off.length ? off : rf.shots)}`);
    if (!rf.shots.some((x) => x.ndc_before > 1 / 3)) fail('shots/reaim', 'fixture no longer needs a re-aim anywhere: the check proves nothing');
    // character models in the cut: the view carries the model, and the cameras of the shots whose subject is the model
    // (S01 walking then speaking, S03 walking, the reel-only R01 standing) were re-aimed at the model on its marks
    if (!existsSync(join(DIR, 'render', 'cuts', 'reels', 'export', 'characters', 'mara.glb'))) fail('shots/reels', 'the reels view has no export/characters/mara.glb');
    const tracked = rf.shots.filter((x) => x.character).map((x) => x.shot).sort().join(',');
    if (tracked !== 'R01,S01,S03') fail('shots/reaim', `expected S01, S03 and R01 to be re-aimed at the character model, got [${tracked}]`);
    if (!rf.shots.some((x) => x.shot === 'S02' && x.subject === 'CHR_ODD' && !x.character)) fail('shots/reaim', 'S02 (subject: a CHR_ node of the set) was not re-aimed at that node');
    if (!rf.shots.some((x) => x.shot === 'S03' && x.subject === 'MARK_door')) fail('shots/reaim', 'S03 was not re-aimed from the start mark MARK_door of the model');
    okLine('shots', 'reels: resume, full cut untouched', `skipped ${rFinished.join(',')}; subjects |x| ${rf.shots.map((x) => `${x.shot} ${x.ndc_before}->${x.ndc_after}`).join(', ')}`);
  }
  set('shots', [['stages.shots.status', 'done']]);

  // 5 voices
  set('voices', [['stages.voices.status', 'in_progress']]);
  node('voices', 'dialogue_lines', 'tools/dialogue_lines.mjs', [FILM]);
  node('voices', 'tts_mock (+ voice_post)', 'tools/tts_mock.mjs', [FILM]);
  // voice QA: mock lines get the structural checks only (no speech recognition, no model, no network) and must pass
  node('voices', 'voice_qa', 'tools/voice_qa.mjs', [FILM]);
  const dl = manifest().audio.dialogue;
  const notPass = dl.filter((d) => d.qa !== 'pass').map((d) => `${d.shot} ${d.cue}=${d.qa} (${(d.qa_reasons || []).join('; ')})`);
  if (!dl.length || notPass.length) fail('voices/voice_qa', `mock lines should all pass: ${notPass.join(', ') || 'no dialogue lines'}`);
  const reports = readdirSync(join(DIR, 'audio', 'qa')).filter((f) => f.endsWith('.json'));
  if (reports.length !== dl.length) fail('voices/voice_qa', `${reports.length} audio/qa reports for ${dl.length} lines`);
  if (!/0 line\(s\) checked/.test(node('voices', 'voice_qa (rerun keeps all)', 'tools/voice_qa.mjs', [FILM]))) fail('voices/voice_qa', 'an unchanged line was checked again');
  // the checks themselves on fixed cases with the mock recogniser: direction read aloud, wrong pitch, wrong words, Malayalam
  node('voices', 'voice_qa --selftest', 'tools/voice_qa.mjs', ['--selftest']);
  // lip sync, after voice QA (a qa-fail line gets no envelope): the envelope of the line the character model speaks; only
  // that shot turns stale and renders again
  node('voices', 'characters lipsync', 'tools/characters.mjs', ['lipsync', FILM]);
  const lip = JSON.parse(readFileSync(join(DIR, 'direction', 'lipsync.json'), 'utf8')).lines?.S01_01;
  if (!lip || !lip.env.some((v) => v > 0.5)) fail('voices/lipsync', 'direction/lipsync.json has no open-mouth envelope for S01_01');
  {   // dense speech: no blink (0.12 s) overlaps a word window once rounded to its frame
    const { blinkTimes } = await import('./lib/lipsync.mjs');
    let bad = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const sp = []; let t = 1; while (t < 58) { const a = t + ((seed * 13) % 10) / 30, z = a + 0.1 + ((seed * t) % 7) / 20; sp.push([a, z]); t = z + 0.05 + ((seed + t) % 5) / 30; }
      for (const b of blinkTimes(seed, 60, sp).times) if (sp.some(([a, z]) => Math.min(b + 0.12, z) - Math.max(b, a) > 1e-6)) bad++;
    }
    if (bad) fail('voices/lipsync', `${bad} blink(s) overlap a spoken word in the dense-speech check`);
  }
  {   // ---- add-word-timed-lipsync steps: word times, mouth shapes held 2+ frames, seeded blinks, expression/look lead, old files render
    const { LIP } = await import('./lib/lipsync.mjs');
    const lf = join(DIR, 'direction', 'lipsync.json'), text0 = readFileSync(lf, 'utf8'), J = JSON.parse(text0), L = J.lines.S01_01, bad = (m) => fail('voices/word-lipsync', m);
    if (J.version !== 2 || L.timing !== 'syllable-split' || J.timing?.lines?.['syllable-split'] !== 1) bad(`lipsync.json: version ${J.version}, timing ${L.timing} (mock voices must use the syllable split)`);
    if (L.words.length !== 3 || L.words.some((w, i) => !(w.end > w.start) || w.start < L.span[0] - 1e-3 || w.end > L.span[1] + 1e-3 || (i && w.start < L.words[i - 1].end - 1e-3))) bad(`word times are not three ordered words inside the speech span: ${JSON.stringify(L.words)} span ${L.span}`);
    const runs = L.mouth, lens = runs.map((r, i) => (i + 1 < runs.length ? runs[i + 1][0] : L.env.length) - r[0]);
    if (!runs.length || runs[0][0] !== 0 || lens.some((n) => n < LIP.MIN_HOLD_FRAMES) || runs.some((r, i) => i && r[1] === runs[i - 1][1])) bad(`mouth shapes are not held ${LIP.MIN_HOLD_FRAMES}+ frames: ${JSON.stringify(runs)}`);
    const near = (a, b) => Math.abs(a - b) < 0.002;
    if (!near(L.expressions?.[0]?.t_s, L.start_s + L.words[1].start - LIP.EXPR_LEAD_S) || !near(L.looks?.[0]?.t_s, L.start_s + L.words[2].start - LIP.LOOK_LEAD_S) || L.looks[0].target !== 'camera') bad(`expression/look changes are not ${LIP.EXPR_LEAD_S} s before their words: ${JSON.stringify([L.expressions, L.looks])}`);
    const bl = J.blinks?.Mara, spoken = L.words.map((w) => [L.start_s + w.start, L.start_s + w.end]);
    if (!bl?.times?.length || bl.times.some((t, i) => !i ? t < LIP.BLINK_MIN_S - 0.04 : bl.late === 0 && (t - bl.times[i - 1] < LIP.BLINK_MIN_S - 0.04 || t - bl.times[i - 1] > LIP.BLINK_MAX_S + 0.04))
      || bl.times.some((t) => spoken.some(([a, z]) => t + LIP.BLINK_DUR_S > a && t < z))) bad(`blinks are not seeded 2.4-4.2 s apart outside words: ${JSON.stringify(bl)}`);
    node('voices', 'characters lipsync (again, same seed)', 'tools/characters.mjs', ['lipsync', FILM], { quiet: true });
    if (readFileSync(lf, 'utf8') !== text0) bad('a second lipsync run wrote a different lipsync.json (not deterministic)');
    // the picture: each variant of lipsync.json is drawn at one frame; frames must differ where the new data acts and the envelope-only file must still open the mouth
    const frames = join(DIR, 'render', 'tmp', 'wordlip'), flags = env.CAPTURE_FLAGS?.trim() ? ['--flags', env.CAPTURE_FLAGS.trim()] : [];
    const draw = (name, frame, mutate) => {
      const j = JSON.parse(text0); mutate(j.lines.S01_01, j); writeFileSync(lf, JSON.stringify(j) + '\n');
      const r = spawnSync(process.execPath, [join(ROOT, 'vendor', 'cinecode', 'capture.mjs'), '--url', captureSource.player, '--params', `film=${captureSource.film}&w=640&h=360`,
        '--out', join(frames, name), '--start', String(frame), '--end', String(frame), '--fresh', ...flags], { cwd: ROOT, env, encoding: 'utf8' });
      if (r.status !== 0) { writeFileSync(lf, text0); bad(`capture ${name} failed: ${(r.stderr || '').trim().split('\n').pop()}`); }
      return sha(join(frames, name, `${String(frame).padStart(6, '0')}.png`));
    };
    let pics;
    try {
      pics = { full28: draw('full28', 28, () => {}), full20: draw('full20', 20, () => {}), full30: draw('full30', 30, () => {}),
        old28: draw('old28', 28, (l, j) => { for (const k of ['timing', 'span', 'words', 'mouth', 'expressions', 'looks']) delete l[k]; j.blinks = {}; }),
        silent28: draw('silent28', 28, (l, j) => { j.lines = {}; j.blinks = {}; }),
        noexpr20: draw('noexpr20', 20, (l) => { delete l.expressions; }), nolook30: draw('nolook30', 30, (l) => { delete l.looks; }),
        blink109: draw('blink109', 109, (l, j) => { j.blinks.Mara.times = [4.5]; }), noblink109: draw('noblink109', 109, (l, j) => { j.blinks.Mara.times = []; }) };
    } finally { writeFileSync(lf, text0); }
    const diff = (a, b, what) => { if (pics[a] === pics[b]) bad(`${what}: frame ${a} equals frame ${b}`); };
    diff('full28', 'silent28', 'the word-timed mouth does not open'); diff('old28', 'silent28', 'a lipsync.json with only the envelope no longer opens the mouth');
    diff('full20', 'noexpr20', 'the expression morph target is not drawn'); diff('full30', 'nolook30', 'the look change is not drawn'); diff('blink109', 'noblink109', 'the blink is not drawn');
    rmSync(frames, { recursive: true, force: true });
    // validate_shots_ext: a look anchored to a word the line does not have is refused naming the entry
    const vs = JSON.parse(readFileSync(join(DIR, 'direction', 'shots.json'), 'utf8'));
    vs.shots[0].characters[0].looks = [{ word: 9, target: 'camera' }];
    const vf = join(DIR, 'direction', 'shots.badlook.json'); writeFileSync(vf, JSON.stringify(vs));
    const vout = node('voices', 'validate_shots_ext (look on word 9)', 'tools/validate_shots_ext.mjs', [vf, '--sets', join(FILM, 'direction', 'sets.json')], { expect: 1, quiet: true });
    rmSync(vf, { force: true });
    if (!/S01 character Mara looks\[0\]: 'word' must be a whole number from 1 to 3/.test(vout)) bad(`validate_shots_ext did not name the entry and the range:\n${vout}`);
    okLine('voices', 'word-timed lip sync', `${L.words.length} words by ${L.timing}, ${runs.length} mouth shapes (min ${Math.min(...lens)} frames), ${bl.times.length} blink(s), old file renders`);
  }
  // ---- add-word-timed-lipsync steps ----
  const staleNow = manifest().shots.filter((s) => s.clips?.draft?.status === 'stale').map((s) => s.id);
  if (staleNow.join(',') !== 'S01') fail('voices/lipsync', `expected only the speaking shot S01 to turn stale, got [${staleNow}]`);
  const relip = node('voices', 'render --draft (lip sync)', 'tools/render.mjs', [FILM, '--draft', '--workers', '1']);
  if (!/rendered=\[S01\]/.test(relip)) fail('voices/lipsync', 'the speaking shot was not the only shot rendered again');
  const staleCut = () => manifest().shots.filter((s) => Object.values(s.cut_clips?.reels || {}).some((c) => c.status === 'stale')).map((s) => s.id).join(',');
  if (CUTS) {   // the same envelope is an input of the speaking shot's reels clip
    // S01 speaks; R01 (reel-only, Mara on screen for 28 s) holds her seeded blinks, which are part of its picture, so it turns stale too.
    // S02 (Odd only) and S03 (Mara, 4-6 s, between blinks) must stay fresh.
    if (staleCut() !== 'S01,R01') fail('voices/lipsync', `expected the reels clips of the speaking shot S01 and of R01 (blinks inside its frames) to turn stale, got [${staleCut()}]`);
    const relipReels = node('voices', 'render --draft --cut reels (lip sync)', 'tools/render.mjs', [FILM, '--draft', '--cut', 'reels', '--workers', '2']);
    if (((relipReels.match(/rendered=\[([^\]]*)\]/) || [])[1] || '').split(',').map((x) => x.trim()).sort().join(',') !== 'R01,S01') fail('voices/lipsync', 'S01 and R01 were not the only reels clips rendered again');
    const [a, b] = [join(DIR, 'direction', 'lipsync.json'), join(DIR, 'render', 'cuts', 'reels', 'direction', 'lipsync.json')].map((f) => (existsSync(f) ? sha(f) : null));
    if (!a || a !== b) fail('voices/lipsync', 'the reels view does not hold the film\'s direction/lipsync.json');
    okLine('voices', 'reels: lip sync re-rendered S01', 'view holds lipsync.json');
  }

  // 6 sound
  set('sound', [['stages.sound.status', 'in_progress']]);
  node('sound', 'sound_plan', 'tools/sound_plan.mjs', [FILM]);
  const a = manifest().audio;
  let n = 0;
  for (const kind of ['ambience', 'sfx', 'music']) for (const c of a[kind] || []) if (c.status === 'needed') {
    const where = c.shot ? ['--shot', c.shot] : c.scene != null ? ['--scene', String(c.scene)] : [];
    node('sound', `fetch mock -> ${kind}:${c.label}`, 'tools/freesound.mjs', ['fetch', '101', '--film', FILM, '--as', `e2e-${kind}-${++n}`, '--kind', kind, '--assign', `${kind}:${c.label}`, ...where]);
  }
  if (CUTS) {   // music for the reels only ("cuts": ["reels"]): the full film's sound stays as it was
    set('sound', [['audio.music', JSON.stringify([{ file: null, label: 'reel theme', status: 'needed', cuts: ['reels'], source_url: null, licence: null }])]]);
    node('sound', 'fetch mock -> music:reel theme', 'tools/freesound.mjs', ['fetch', '103', '--film', FILM, '--as', 'e2e-music-reels', '--kind', 'music', '--assign', 'music:reel theme']);
  }
  // a line that failed voice QA is left out of the mix and refused by compose --final; then it is re-checked and mixed
  // (voice_qa itself fails the line: the mock recogniser "hears" other words than the line)
  const bad = manifest().audio.dialogue[0], badId = `${bad.shot}_01`, heard = join(DIR, 'e2e-heard.json');
  writeFileSync(heard, JSON.stringify({ [badId]: 'Thank you for watching, see you next time.' }));
  if (!node('sound', `voice_qa --lines ${badId} (wrong words)`, 'tools/voice_qa.mjs', [FILM, '--lines', badId, '--recogniser', 'mock', '--transcripts', heard], { expect: 1 }).includes('words: character error rate')) fail('sound/qa-fail', 'voice_qa did not fail the line for wrong words');
  if (manifest().audio.dialogue[0].qa !== 'fail') fail('sound/qa-fail', 'voice_qa did not write qa fail to the manifest');
  if (!node('sound', 'mix leaves out the qa-fail line', 'tools/mix.mjs', [FILM]).includes(`skipped dialogue ${bad.file}: voice QA fail`)) fail('sound/qa-fail', 'mix did not report the failed line as left out');
  if (!node('sound', 'compose --final refused (qa fail)', 'tools/compose.mjs', [FILM, '--final', '--allow-mock', '--ignore-gate'], { expect: 1 }).includes(`${bad.shot} ${bad.cue}`)) fail('sound/qa-fail', 'compose did not name the failed line');
  // the failed line is the one the character model speaks: no lip-sync envelope while the mix leaves it out
  const lipOf = () => JSON.parse(readFileSync(join(DIR, 'direction', 'lipsync.json'), 'utf8')).lines?.[badId];
  if (!node('sound', 'characters lipsync leaves out the qa-fail line', 'tools/characters.mjs', ['lipsync', FILM]).includes(`${badId} Mara: voice QA fail`) || lipOf()) fail('sound/qa-fail', `lipsync kept an envelope for the failed line ${badId}`);
  if (CUTS && staleCut() !== bad.shot) fail('sound/qa-fail', `the reels clip of ${bad.shot} did not turn stale when its line lost the envelope (stale: [${staleCut()}])`);
  node('sound', `voice_qa --lines ${badId} (re-check)`, 'tools/voice_qa.mjs', [FILM, '--lines', badId]);
  if (manifest().audio.dialogue[0].qa !== 'pass') fail('sound/qa-fail', 're-check did not restore qa pass');
  node('sound', 'characters lipsync (after the re-check)', 'tools/characters.mjs', ['lipsync', FILM]);
  if (!lipOf()) fail('sound/qa-fail', `lipsync did not restore the envelope of ${badId}`);
  const staleAfter = manifest().shots.filter((s) => [...Object.values(s.clips || {}), ...Object.values(s.cut_clips || {}).flatMap((x) => Object.values(x || {}))].some((c) => c.status === 'stale')).map((s) => s.id);
  if (staleAfter.length) fail('sound/qa-fail', `clips left stale after the re-check and lipsync: [${staleAfter}]`);
  node('sound', 'mix', 'tools/mix.mjs', [FILM]);
  if (CUTS) {
    // beat markers: librosa when it is installed; otherwise a stand-in beats.json (a beat every 0.45 s) so beat sync still runs
    const br = spawnSync(process.execPath, [join(ROOT, 'tools', 'beats.mjs'), FILM], { cwd: ROOT, env, encoding: 'utf8' });
    beatStandIn = br.status === 3;
    if (br.status === 3) {
      const mus = manifest().audio.music.find((e) => e.file && e.shot == null && e.scene == null) || manifest().audio.music.find((e) => e.file);
      writeFileSync(join(DIR, 'audio', 'beats.json'), JSON.stringify({ tool: 'e2e stand-in (librosa not installed)', files: { [mus.file]: { tempo: 133.33, duration: 0, beats: Array.from({ length: 140 }, (_, k) => +(0.1 + 0.45 * k).toFixed(3)) } } }, null, 2) + '\n');
    } else if (br.status !== 0) fail('sound/beats', `beats.mjs exit ${br.status}: ${br.stderr}`);
    if (!existsSync(join(DIR, 'audio', 'beats.json'))) fail('sound/beats', `no audio/beats.json: ${br.stdout}`);
    okLine('sound', 'beats', br.status === 3 ? 'librosa not installed: stand-in audio/beats.json' : br.stdout.trim().split('\n')[0]);
    node('sound', 'mix --cut reels', 'tools/mix.mjs', [FILM, '--cut', 'reels']);
    const cm = manifest().audio.cut_mixes?.reels || [];
    if (cm.length !== 2 || cm.some((x) => !(Math.abs(x.lufs + 14) <= 1) || !existsSync(join(DIR, x.file)))) fail('sound/reels', `part mixes: ${JSON.stringify(cm)}`);
    okLine('sound', 'reels: one mix per part', cm.map((x) => `part ${x.part} ${x.lufs} LUFS`).join(', '));
  }

  // ---- add-sfx-frame-sync block: frame-exact sound effects (generated click + swell, own mini film inside the run dir) ----
  node('sound', 'sfx_sync selftest', 'tools/sfx_sync.mjs', ['selftest'], { quiet: true });
  {
    const SUB = join(FILM, '_sfxsync'), SD = join(DIR, '_sfxsync'), subM = () => JSON.parse(readFileSync(join(SD, 'production-manifest.json'), 'utf8'));
    mkdirSync(join(SD, 'direction'), { recursive: true }); mkdirSync(join(SD, 'audio', 'library'), { recursive: true });
    const sj = JSON.parse(readFileSync(join(DIR, 'direction', 'shots.json'), 'utf8')), fps = sj.fps;
    const s1 = sj.shots.find((x) => x.id === 'S01'), s2 = sj.shots.find((x) => x.id === 'S02');
    const EV1 = s1.start + 13, EV2 = s2.start + 23;           // two named frames inside the shots
    writeFileSync(join(SD, 'direction', 'shots.json'), JSON.stringify(sj, null, 2));            // first without events: the baseline hash
    s1.events = { door_slam: EV1 }; s2.events = { light_peak: EV2 };
    writeFileSync(join(SD, 'audio', 'library', 'click.wav'), wavOf(clickSamples(0.3, 0.4)));      // attack at 0.300 s
    writeFileSync(join(SD, 'audio', 'library', 'swell.wav'), wavOf(swellSamples(0.7, 1.2)));      // peak at about 0.700 s
    const mm = JSON.parse(readFileSync(join(DIR, 'production-manifest.json'), 'utf8'));
    const item = (label, file, extra) => ({ file, label, shot: 'S01', start: 0, volume: 0.8, status: 'done', source: 'other', source_url: 'https://example.invalid/', licence: 'CC0', licence_url: 'https://creativecommons.org/publicdomain/zero/1.0/', credit: 'generated test tone (CC0)', ...extra });
    mm.audio = { status: 'in_progress', dialogue: [], ambience: [], music: [], sfx: [item('door slam', 'audio/library/click.wav', { event: 'door_slam', align: 'attack' }), item('light swell', 'audio/library/swell.wav', { shot: 'S02', event: 'light_peak', align: 'peak' })] };
    mm.stages.sound = { ...mm.stages.sound, status: 'in_progress', outputs: [] };
    writeFileSync(join(SD, 'production-manifest.json'), JSON.stringify(mm, null, 2));
    node('sound', 'sfx sync: manifest sync (no events)', 'tools/manifest.mjs', ['sync', SUB], { quiet: true });
    const h0 = subM().shots.map((x) => x.inputs_hash).join();
    writeFileSync(join(SD, 'direction', 'shots.json'), JSON.stringify(sj, null, 2));
    node('sound', 'sfx sync: manifest sync keeps events', 'tools/manifest.mjs', ['sync', SUB], { quiet: true });
    const shotsM = subM().shots; if (shotsM.find((x) => x.id === 'S01')?.events?.door_slam !== EV1) fail('sound/sfx-sync', 'manifest sync did not carry shots.json events onto the shot record');
    if (shotsM.map((x) => x.inputs_hash).join() !== h0) fail('sound/sfx-sync', 'adding events changed a shot inputs_hash (events must not stale clips)');
    // the mini film has no story/direction files, so validate exits 1 on those; the sfx lines must not be among its findings
    if (/audio\.sfx/.test(node('sound', 'sfx sync: manifest validate (no sfx finding)', 'tools/manifest.mjs', ['validate', SUB], { quiet: true, expect: 1 }))) fail('sound/sfx-sync', 'manifest validate flags a valid synced sfx');
    { const bm = subM(); bm.audio.sfx[0].event = 'nope'; writeFileSync(join(SD, 'production-manifest.json'), JSON.stringify(bm, null, 2)); }
    if (!/has no event "nope"/.test(node('sound', 'sfx sync: unknown event refused', 'tools/manifest.mjs', ['validate', SUB], { quiet: true, expect: 1 }))) fail('sound/sfx-sync', 'manifest validate did not refuse an unknown event');
    { const bm = subM(); bm.audio.sfx[0].event = 'door_slam'; writeFileSync(join(SD, 'production-manifest.json'), JSON.stringify(bm, null, 2)); }
    node('sound', 'sfx sync: validate_shots_ext', 'tools/validate_shots_ext.mjs', [join(SUB, 'direction', 'shots.json')], { quiet: true });
    const badShots = JSON.parse(readFileSync(join(SD, 'direction', 'shots.json'), 'utf8')); badShots.shots[0].events = { oops: 9999 };
    writeFileSync(join(SD, 'direction', 'shots-bad.json'), JSON.stringify(badShots));
    node('sound', 'sfx sync: event outside shot refused', 'tools/validate_shots_ext.mjs', [join(SUB, 'direction', 'shots-bad.json')], { quiet: true, expect: 1 });
    const mixOut = node('sound', 'sfx sync: mix', 'tools/mix.mjs', [SUB]);
    const after = subM(), pl = after.audio.sfx.map((x) => x.placed);
    if (pl.some((x) => !x || !Number.isInteger(x.start_frame) || !Number.isInteger(x.comp_frame))) fail('sound/sfx-sync', `sfx not placed on whole frames: ${JSON.stringify(pl)}`);
    if (!/-2\.5 dBTP/.test(mixOut) && !/target -14 \/ -2\.5/.test(mixOut)) fail('sound/sfx-sync', 'the mix did not use the -2.5 dBTP ceiling');
    // measure the written mix back, independent of the placement record
    const tlS = buildTimeline(after), compFrame = (sh, f) => { const g = tlS.seg.find((x) => x.id === sh); return g.start + f - g.shot.start - g.in; };
    const raw = spawnSync('ffmpeg', ['-v', 'error', '-i', join(SD, 'audio', 'mix.wav'), '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'], { maxBuffer: 1 << 29 });
    const all = new Float32Array(raw.stdout.buffer.slice(raw.stdout.byteOffset, raw.stdout.byteOffset + raw.stdout.byteLength - (raw.stdout.byteLength % 4)));
    const probeAt = (frame, lead, len, key, want) => {     // slice [event - lead, event - lead + len]; the sound's point must sit `lead` s into it
      const a = Math.round((frame / fps - lead) * 48000), o = measure(all.subarray(a, a + Math.round(len * 48000)));
      const err = Math.abs(o[key] - lead); return { err, ms: +(err * 1000).toFixed(1), want };
    };
    const c1 = probeAt(compFrame('S01', EV1), 0.4, 0.9, 'attack', 'door slam'), c2 = probeAt(compFrame('S02', EV2), 0.9, 1.8, 'peak', 'light swell');
    for (const c of [c1, c2]) if (!(c.err <= 1 / fps)) fail('sound/sfx-sync', `${c.want}: measured ${c.ms} ms off its event frame in audio/mix.wav (limit ${(1000 / fps).toFixed(1)} ms)`);
    const pk = /Peak:\s+(-?[\d.]+) dBFS/.exec(spawnSync('ffmpeg', ['-hide_banner', '-nostdin', '-i', join(SD, 'audio', 'mix.wav'), '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr.split('Summary')[1] || '');
    if (!pk || Number(pk[1]) > -2.5 + SFX_TP_TOLERANCE) fail('sound/sfx-sync', `true peak of the synced mix is ${pk?.[1]} dBTP, ceiling -2.5`);
    okLine('sound', 'sfx sync: frame-exact', `door slam attack ${c1.ms} ms, light swell peak ${c2.ms} ms off the event frame (limit ${(1000 / fps).toFixed(1)} ms); frames ${pl.map((x) => x.start_frame).join(',')}; peak ${pk[1]} dBTP`);
    node('sound', 'sfx_sync report', 'tools/sfx_sync.mjs', ['report', SUB], { quiet: true });
    rmSync(SD, { recursive: true, force: true });
  }
  // ---- add-sfx-frame-sync steps ----

  // 7 edit
  node('edit', 'compose --draft', 'tools/compose.mjs', [FILM, '--draft']);
  const draft = join(DIR, 'out', `${ID}-draft.mp4`);
  if (!existsSync(draft)) fail('edit/draft', `missing ${draft}`);
  if (CUTS) {
    node('edit', 'compose --draft --cut reels', 'tools/compose.mjs', [FILM, '--draft', '--cut', 'reels']);
    node('edit', 'compose --final --cut reels refused', 'tools/compose.mjs', [FILM, '--final', '--cut', 'reels', '--allow-mock'], { expect: 1 });
  }
  if (!/^ASSETS$/m.test(readFileSync(join(DIR, 'out', 'credits.txt'), 'utf8')) || !/Poly Haven/.test(readFileSync(join(DIR, 'out', 'credits.txt'), 'utf8'))) fail('edit/credits', 'out/credits.txt has no ASSETS line for the Poly Haven hdri');
  const credits = readFileSync(join(DIR, 'out', 'credits.txt'), 'utf8');
  if (!/ANIMATION/.test(credits) || !/Motion "walk"/.test(credits)) fail('edit/credits', 'out/credits.txt does not credit the walk clip');
  node('edit', 'compose --final refused (gate)', 'tools/compose.mjs', [FILM, '--final', '--allow-mock'], { expect: 1 });
  set('edit', [['reviews.final_cut.status', 'approved'], ['reviews.final_cut.note', 'e2e']]);
  node('edit', 'compose --final refused (mock)', 'tools/compose.mjs', [FILM, '--final'], { expect: 1 });

  // 8 final
  const finalLog = node('final', 'render --final', 'tools/render.mjs', [FILM, '--final', '--workers', '2']);
  const allShots = JSON.parse(readFileSync(join(DIR, 'direction', 'shots.json'), 'utf8')).shots.filter((x) => !x.cuts || x.cuts.includes('full'));   // the full-cut render does not draw reel-only shots
  for (const sh of allShots) {
    const want = scultaSets.includes(sh.set) ? 'shots.json' : 'glb';
    if (!finalLog.includes(`[${sh.id}] camera: ${want}`)) fail('final/camera-source', `${sh.id} (set ${sh.set}): the render log lacks "camera: ${want}"`);
  }
  console.log(`ok   ${'final'.padEnd(13)} ${'camera sources'.padEnd(34)} ${allShots.map((sh) => `${sh.id}:${scultaSets.includes(sh.set) ? 'shots.json' : 'glb'}`).join(' ')}`);
  log.push({ stage: 'final', step: 'camera sources', ok: true, sculta_sets: scultaSets, sculta_build: live ? 'live' : 'recorded' });
  node('final', 'compose --final --allow-mock', 'tools/compose.mjs', [FILM, '--final', '--allow-mock']);

  let reels = null;
  if (CUTS) {
    const before = fullState();
    node('final', 'render --final --cut reels', 'tools/render.mjs', [FILM, '--final', '--cut', 'reels', '--workers', '4']);
    node('final', 'compose --final --cut reels', 'tools/compose.mjs', [FILM, '--final', '--cut', 'reels', '--allow-mock']);
    if (fullState() !== before) fail('final/reels', 'a full-cut clip, clip record or the full final MP4 changed while the reels were made');
    reels = manifest().outputs.reels || [];
    if (reels.length !== 2) fail('final/reels', `outputs.reels has ${reels.length} part(s), expected 2`);
    for (const r of reels) {
      const f = join(DIR, r.file), pr = existsSync(f) ? probe(f) : null, st = pr?.streams?.[0], d = Number(pr?.format?.duration);
      if (!st || st.width !== 1080 || st.height !== 1920) fail('final/reels', `${r.file}: ${st?.width}x${st?.height}, expected 1080x1920`);
      if (!(d >= 30 && d <= 60)) fail('final/reels', `${r.file}: ${d} s is outside 30-60 s`);
      if (!(r.captions > 0)) fail('final/reels', `${r.file}: no caption lines`);
    }
    // captions are in the picture: the caption band is brighter while a line is up (part 2: line at 4.0-6.0 s, none at 8 s)
    const p2 = join(DIR, reels[1].file), [on, offY] = [bandYmax(p2, 4.6), bandYmax(p2, 8.0)];
    if (!(on >= 200 && on - offY >= 40)) fail('final/captions', `caption band luma ${on} with a line vs ${offY} without`);
    // the reel music is credited with the reels (text file for the post) and is not in the full film's credits
    const [rc, fc] = [join(DIR, 'out', 'reels', 'credits.txt'), join(DIR, 'out', 'credits.txt')].map((f) => (existsSync(f) ? readFileSync(f, 'utf8') : ''));
    if (!/MUSIC/.test(rc) || /MUSIC/.test(fc)) fail('final/reels', `credits: reels has MUSIC ${/MUSIC/.test(rc)}, full film has MUSIC ${/MUSIC/.test(fc)}`);
    if (beatStandIn && !(manifest().outputs.reels[0].duration < 31)) fail('final/beats', 'part 1 is still 31.00 s: no cut moved to a beat');
    const items = manifest().timeline.items.map((it) => it.shot).join(',');
    if (items !== 'S01,S02,S03') fail('final/full', `full-cut timeline is ${items}, expected S01,S02,S03`);
    okLine('final', 'reels: 2 parts 1080x1920, captions', `${reels.map((r) => `${r.duration.toFixed(2)} s`).join(', ')}; caption band luma ${on} vs ${offY}; full cut unchanged`);
  }

  // checks
  node('check', 'manifest validate', 'tools/manifest.mjs', ['validate', FILM]);
  const m = manifest();
  const notDone = Object.entries(m.stages).filter(([, s]) => s.status !== 'done').map(([k, s]) => `${k}=${s.status}`);
  if (notDone.length) fail('check/stages', `not done: ${notDone.join(', ')}`);
  const final = join(DIR, 'out', `${ID}-final.mp4`);
  if (!existsSync(final)) fail('check/final', `missing ${final}`);
  const [dd, fd] = [duration(draft), duration(final)];
  if (!(Math.abs(dd - fd) <= 0.25)) fail('check/final', `final ${fd} s differs from draft ${dd} s`);
  console.log(`ok   ${'check'.padEnd(13)} ${'all 8 stages done, final MP4'.padEnd(34)} ${fd.toFixed(2)} s (draft ${dd.toFixed(2)} s)`);
  // project dashboard over the finished film (read-only; page written into the run folder)
  const dash = join(DIR, 'out', 'dashboard.html');
  node('check', 'dashboard', 'tools/dashboard.mjs', ['--only', ID, '--out', dash]);
  const dj = JSON.parse(node('check', 'dashboard --json', 'tools/dashboard.mjs', ['--only', ID, '--json'], { quiet: true }));
  const page = readFileSync(dash, 'utf8');
  if (dj[0]?.counts?.done !== 8 || dj[0]?.next !== 'complete' || !dj[0]?.outputs?.final?.exists) fail('check/dashboard', `dashboard data: ${JSON.stringify(dj[0]?.counts)} next ${dj[0]?.next}`);
  if (!page.includes(`${ID}-final.mp4`) || !page.includes('fn-head')) fail('check/dashboard', 'page lacks the final film link or the formatted screenplay');
  // ---- add-publish-prep steps ----
  {
    // publish prep: delivery encodes per platform, a cover from a real frame, caption text with an AI label and the credits.
    // Nothing is posted; files only under publish/. Mock voices are refused without --allow-mock.
    node('publish', 'publish_prep refused (mock voices)', 'tools/publish_prep.mjs', [FILM], { expect: 1 });
    const pp = ['--allow-mock', '--preset', 'ultrafast'];
    node('publish', 'publish_prep', 'tools/publish_prep.mjs', [FILM, ...pp]);
    const led = JSON.parse(readFileSync(join(DIR, 'publish', 'publish.json'), 'utf8'));
    const wantEnc = CUTS ? ['instagram-reels', 'youtube-shorts', 'tiktok'].flatMap((p) => ['part-01', 'part-02'].map((k) => `${p}/${k}`)).concat('film-16x9/film') : ['film-16x9/film'];
    if (JSON.stringify(Object.keys(led.encodes).sort()) !== JSON.stringify(wantEnc.sort())) fail('publish/encodes', `encodes ${Object.keys(led.encodes)} != ${wantEnc}`);
    for (const [k, e] of Object.entries(led.encodes)) {
      const f = join(DIR, 'publish', e.file), pr = probe(f);
      if (e.issues.length || !Object.values(e.checks).every(Boolean)) fail('publish/checks', `${k}: ${JSON.stringify(e.checks)}`);
      if (!/^out\//.test(e.source) || Math.abs(Number(pr.format.duration) - duration(join(DIR, e.source))) > 0.2) fail('publish/duration', `${k}: ${pr.format.duration} s vs source ${e.source}`);
      if (k.startsWith('film') ? false : pr.streams[0].width !== 1080 || pr.streams[0].height !== 1920) fail('publish/size', `${k}: ${pr.streams[0].width}x${pr.streams[0].height}`);
      const txt = readFileSync(join(DIR, 'publish', led.captions[k].file), 'utf8');
      if (!/AI-generated film/.test(txt) || !/Credits/.test(txt)) fail('publish/caption', `${k}: no AI label or credits in ${led.captions[k].file}`);
    }
    for (const [k, c] of Object.entries(led.covers)) {
      const src = join(DIR, c.source), d = duration(src);
      if (!existsSync(join(DIR, 'publish', c.file)) || statSync(join(DIR, 'publish', c.file)).size < 1000) fail('publish/cover', `${k}: cover file missing or empty`);
      if (!(c.at_s >= 0 && c.at_s <= d / 3 + 0.05)) fail('publish/cover', `${k}: cover at ${c.at_s} s is outside the first third of ${d.toFixed(1)} s`);
    }
    if (CUTS) {
      // the credit text of the reels (out/reels/credits.txt, MUSIC block) reaches the caption of every part on every platform
      const rc = readFileSync(join(DIR, 'out', 'reels', 'credits.txt'), 'utf8').split('\n'), mi = rc.indexOf('MUSIC');
      const musicLine = mi >= 0 ? rc[mi + 2] : null;
      if (!musicLine || !readFileSync(join(DIR, 'publish', led.captions['tiktok/part-02'].file), 'utf8').includes(musicLine)) fail('publish/credits', `the reel music credit "${musicLine}" is not in the part caption`);
      if (!/Why was Odd late\?/.test(readFileSync(join(DIR, 'publish', led.captions['instagram-reels/part-01'].file), 'utf8'))) fail('publish/caption', 'part 1 caption lacks the big question from plot/reel-split.md');
    }
    const keptOut = node('publish', 'publish_prep (rerun keeps)', 'tools/publish_prep.mjs', [FILM, ...pp]);
    if (/^encode /m.test(keptOut) || /^cover /m.test(keptOut)) fail('publish/resume', 'a rerun encoded or picked a cover again');
    const frames = JSON.stringify(Object.values(led.covers).map((c) => [c.frame, c.at_s]));
    node('publish', 'publish_prep --force (same covers)', 'tools/publish_prep.mjs', [FILM, ...pp, '--force', '--platforms', 'film-16x9']);
    if (JSON.stringify(Object.values(JSON.parse(readFileSync(join(DIR, 'publish', 'publish.json'), 'utf8')).covers).map((c) => [c.frame, c.at_s])) !== frames) fail('publish/cover', 'the cover pick is not deterministic');
    okLine('publish', 'delivery files', `${Object.keys(led.encodes).length} encode(s), ${Object.keys(led.covers).length} cover(s), captions with AI label + credits; nothing posted`);
  }
  // language versions: a second language added to the finished film (with the reels cut: the reel-only lines are translated too)
  const langs = languageVersions({ ROOT, DIR, FILM, ID, FIX, node, set, fail, log, manifest, duration, CUTS });
  {
    // lip sync x languages: one picture, so the mouths follow the primary language. Running lipsync on the two-language film
    // says so, writes the same envelopes (no clip of any cut turns stale), and another language is refused, changing nothing.
    const lipFile = join(DIR, 'direction', 'lipsync.json'), linesOf = () => JSON.stringify(JSON.parse(readFileSync(lipFile, 'utf8')).lines);
    const linesBefore = linesOf(), fullBefore = fullState();
    const refused = node('languages', 'characters lipsync --lang ml refused', 'tools/characters.mjs', ['lipsync', FILM, '--lang', 'ml'], { expect: 2 });
    if (!/primary language \(en\) only/.test(refused) || linesOf() !== linesBefore) fail('languages/lipsync', `lipsync --lang ml was not refused naming the primary language, or it changed lipsync.json:\n${refused}`);
    const said = node('languages', 'characters lipsync (two languages)', 'tools/characters.mjs', ['lipsync', FILM]);
    if (!/mouths follow the primary language \(en\); ml share/.test(said)) fail('languages/lipsync', `lipsync did not say which language the mouths follow:\n${said}`);
    const lj = JSON.parse(readFileSync(lipFile, 'utf8'));
    if (lj.language !== 'en' || !lj.lines.S01_01?.file || /dialogue\/ml\//.test(lj.lines.S01_01.file) || linesOf() !== linesBefore) fail('languages/lipsync', `lipsync.json does not hold the primary-language envelopes: language ${lj.language}, file ${lj.lines.S01_01?.file}`);
    const staleLang = manifest().shots.filter((s) => [...Object.values(s.clips || {}), ...Object.values(s.cut_clips || {}).flatMap((x) => Object.values(x || {}))].some((c) => c.status === 'stale')).map((s) => s.id);
    if (staleLang.length || fullState() !== fullBefore) fail('languages/lipsync', `lipsync on the two-language film changed or staled a clip: [${staleLang}]`);
    node('languages', 'manifest validate (lip sync)', 'tools/manifest.mjs', ['validate', FILM], { quiet: true });
    okLine('languages', 'lip sync follows the primary', 'en envelopes kept, --lang ml refused (exit 2), no clip stale');
  }
  if (CUTS) {
    // cut x language: reel parts are primary-language only. Another language is refused before any work; --lang all makes the
    // primary-language parts and says so; nothing of the full film, the reel finals or the language versions changes.
    const before = fullState(), sig = (rel) => (existsSync(join(DIR, rel)) ? `${sha(join(DIR, rel))}:${statSync(join(DIR, rel)).mtimeMs}` : null);
    const keep = () => JSON.stringify([...manifest().outputs.reels.map((r) => r.file), ...manifest().audio.cut_mixes.reels.map((x) => x.file), 'audio/mix.wav', 'audio/mix.ml.wav', ...langs.languages.map((l) => `out/${ID}-final.${l}.mp4`)].map((rel) => [rel, sig(rel)]));
    const kept = keep(), mBefore = JSON.stringify([manifest().outputs, manifest().audio.cut_mixes, manifest().audio.languages.ml.mix_hash]);
    for (const [name, script, args] of [['mix --cut reels --lang ml refused', 'tools/mix.mjs', [FILM, '--cut', 'reels', '--lang', 'ml']], ['compose --cut reels --lang ml refused', 'tools/compose.mjs', [FILM, '--final', '--cut', 'reels', '--lang', 'ml', '--allow-mock']]]) {
      const out = node('languages', name, script, args, { expect: 2 });
      if (!/primary language \(en\) only/.test(out)) fail('languages/cuts', `${name}: the refusal does not name the primary language:\n${out}`);
    }
    if (keep() !== kept || JSON.stringify([manifest().outputs, manifest().audio.cut_mixes, manifest().audio.languages.ml.mix_hash]) !== mBefore) fail('languages/cuts', 'a refused --cut reels --lang ml run changed a file or the manifest');
    if (!/primary language \(en\) only/.test(node('languages', 'mix --cut reels --lang all', 'tools/mix.mjs', [FILM, '--cut', 'reels', '--lang', 'all']))) fail('languages/cuts', 'mix --cut reels --lang all did not say that the parts are primary-language only');
    const dr = node('languages', 'compose --draft --cut reels --lang all', 'tools/compose.mjs', [FILM, '--draft', '--cut', 'reels', '--lang', 'all']);
    if (!/primary language \(en\) only/.test(dr)) fail('languages/cuts', 'compose --cut reels --lang all did not say that the parts are primary-language only');
    const stray = [join(DIR, 'out', 'reels'), join(DIR, 'audio')].flatMap((d) => readdirSync(d).filter((f) => /\.(?:en|ml)\.(?:mp4|wav)$/.test(f) && !/^mix\.ml\.wav$/.test(f)));
    if (stray.length) fail('languages/cuts', `per-language reel files were written: ${stray.join(', ')}`);
    const mNow = manifest(), rd = mNow.outputs.reels_draft || [];
    if (rd.length !== 2 || rd.some((r) => !existsSync(join(DIR, r.file)) || !(r.captions > 0))) fail('languages/cuts', `outputs.reels_draft after --lang all: ${JSON.stringify(rd)}`);
    if (Object.keys(mNow.outputs.languages || {}).some((l) => JSON.stringify(mNow.outputs.languages[l]).includes('reels'))) fail('languages/cuts', 'a reel part was recorded under outputs.languages');
    if (fullState() !== before) fail('languages/cuts', 'a full-cut clip, clip record or the full final MP4 changed in the cut x language steps');
    node('languages', 'manifest validate (cuts + languages)', 'tools/manifest.mjs', ['validate', FILM]);
    const open = Object.entries(manifest().stages).filter(([, s]) => s.status !== 'done').map(([k, s]) => `${k}=${s.status}`);
    if (open.length) fail('languages/cuts', `not done after the cut x language steps: ${open.join(', ')}`);
    okLine('languages', 'reels stay primary-language', `--lang ml refused (exit 2), --lang all -> ${rd.length} en part(s); full film and language finals unchanged`);
  }
  // ---- add-final-file-check steps ----
  {
    // delivered-file checks: the finished film (and each reel part) are checked by compose already; run the tool on its own too,
    // then prove every failure mode on tiny ffmpeg-made files (black opening, still opening, frozen, silent, hot true peak, no audio)
    const { makeQcFixtures } = await import('./fixtures/make_qc_fixtures.mjs');
    const { firstSecondGate } = await import('./lib/qc.mjs');
    const sum = node('qc', 'qc_final --summary (the film)', 'tools/qc_final.mjs', [FILM, '--summary']);
    const qm = manifest();
    const wantFiles = [qm.outputs.draft, qm.outputs.final, ...(CUTS ? [...(qm.outputs.reels || []), ...(qm.outputs.reels_draft || [])].map((r) => r.file) : [])].filter(Boolean);
    for (const f of wantFiles) {
      const rec = qm.qc?.files?.[f];
      if (!rec || rec.status === 'fail' || !existsSync(join(DIR, rec.report))) fail('qc/film', `no passing delivered-file record for ${f}: ${JSON.stringify(rec)}`);
    }
    if (!sum.includes(qm.outputs.final)) fail('qc/film', 'the summary does not list the final film');
    if (CUTS) {
      const rep = JSON.parse(readFileSync(join(DIR, qm.qc.files[qm.outputs.reels[0].file].report), 'utf8'));
      const cp = rep.checks.find((c) => c.id === 'caption_placement'), fsr = rep.checks.find((c) => c.id === 'first_second');
      if (fsr?.level !== 'pass') fail('qc/reels', `first-second gate of part 1: ${JSON.stringify(fsr)}`);
      if (!cp || cp.level !== 'note' || cp.data.bottom_y !== 1498 || cp.data.reference_y !== 1248) fail('qc/reels', `caption placement is not reported against y 1248 (caption bottom 1498): ${JSON.stringify(cp?.data)}`);
    }
    node('qc', 'manifest validate (qc record)', 'tools/manifest.mjs', ['validate', FILM], { quiet: true });
    if (!/DELIVERED-FILE CHECK/.test(node('qc', 'manifest report (qc line)', 'tools/manifest.mjs', ['report', FILM], { quiet: true }))) fail('qc/report', 'manifest report does not show the delivered-file check');
    const fx = makeQcFixtures(join(DIR, 'render', 'qc-fixtures'));
    const seen = {};
    for (const f of fx) {
      const wantExit = Object.values(f.expect).includes('error') ? 1 : 0;
      const out = node('qc', `qc_final --file ${f.name}`, 'tools/qc_final.mjs', ['--file', f.file, '--reel', '--size', '270x480', '--fps', '30', '--json'], { expect: wantExit, quiet: true });
      const rep = JSON.parse(out)[0];
      for (const [id, level] of Object.entries(f.expect)) {
        const c = rep.checks.find((x) => x.id === id);
        if (!c || c.level !== level) fail('qc/fixtures', `${f.name}: check ${id} is ${c?.level ?? 'missing'}, expected ${level} (${c?.message ?? ''})`);
      }
      seen[f.name] = rep;
    }
    const g = (name) => firstSecondGate(fx.find((x) => x.name === name).file);
    if (!g('good').pass || g('black-open').reasons[0]?.id !== 'black_open' || g('still-open').reasons[0]?.id !== 'still_open') fail('qc/gate', 'firstSecondGate does not tell the good, black and still openings apart');
    if (firstSecondGate(fx[0].file, { firstTransition: 'fade_black' }).reasons[0]?.id !== 'fade_black_first') fail('qc/gate', 'a fade_black first item does not fail the gate');
    node('qc', 'qc_final fade_black first item (reel)', 'tools/qc_final.mjs', ['--file', fx[0].file, '--reel', '--first-transition', 'fade_black'], { expect: 1, quiet: true });
    node('qc', 'qc_final black opening (full film = warn)', 'tools/qc_final.mjs', ['--file', fx.find((x) => x.name === 'black-open').file], { expect: 0, quiet: true });
    node('qc', 'qc_final --strict (frozen = warn)', 'tools/qc_final.mjs', ['--file', fx.find((x) => x.name === 'frozen').file, '--strict'], { expect: 1, quiet: true });
    okLine('qc', 'delivered-file checks', `${wantFiles.length} film file(s) recorded; black, still, frozen, silent, hot-peak and no-audio files each fail their check`);
  }
  // ---- add-dashboard-reels-and-needs-you steps ----
  {
    // dashboard: reel-parts tab, Needs you strip, review buttons, first-second strip, --watch, storage panel. Read-only throughout.
    const { makeDashboardFixtures } = await import('./fixtures/make_dashboard_fixtures.mjs');
    const { treeSignature } = await import('./lib/dashboard_data.mjs');
    const dfx = makeDashboardFixtures(join(DIR, 'render', 'dash-fixtures')), dpage = join(DIR, 'render', 'dash-out.html');
    const dashRun = (args, opts = {}) => node('dashboard', `dashboard ${args.join(' ').slice(-40)}`, 'tools/dashboard.mjs', args, { quiet: true, ...opts });
    // (a) the real film: with the reels cut it has a reel-parts tab with both parts, draft and final players and a strip; without it, none
    const sigFilm = treeSignature(DIR, new Set([dpage]));
    dashRun(['--only', ID, '--out', dpage]);
    const filmPage = readFileSync(dpage, 'utf8'), fj = JSON.parse(dashRun(['--only', ID, '--json']))[0];
    if (treeSignature(DIR, new Set([dpage])) !== sigFilm) fail('dashboard/read-only', 'a film file changed while the dashboard ran (the frame cache is not counted)');
    if (!filmPage.includes('Needs you') || !filmPage.includes('copyPrompt') || !Array.isArray(fj.needs)) fail('dashboard/needs', 'no Needs you strip or review buttons on the finished film page');
    if (CUTS) {
      if (fj.reels?.length !== 2 || fj.reels.some((p) => !p.final?.exists || !p.draft?.exists)) fail('dashboard/reels', `reel parts: ${JSON.stringify(fj.reels?.map((p) => [p.part, p.draft?.exists, p.final?.exists]))}`);
      if (!filmPage.includes('data-tab="reels"') || (filmPage.match(/data:image\/jpeg;base64,/g) || []).length < 10) fail('dashboard/reels', 'reel-parts tab or the 2 x 5 first-second frames are missing from the page');
      if (fj.reels.some((p) => !p.steps.stakes || !p.steps.big_question || !p.steps.head_fake || !p.steps.rehook)) fail('dashboard/reels', 'a part lacks one of the four loop fields (plot/reel-split.md)');
    } else if (fj.reels || filmPage.includes('data-tab="reels"')) fail('dashboard/reels', 'a film without the reels cut got a reel-parts tab');
    // (b) tiny fixture folders: reel film (waiting items, a still opening) and a plain film
    const sigFx = treeSignature(dfx.root);   // the page is written outside the fixture folders (render/dash-out.html of the film)
    dashRun(['--films', dfx.root, '--out', dpage]);
    const page1 = readFileSync(dpage, 'utf8'), xj = JSON.parse(dashRun(['--films', dfx.root, '--json']));
    const rf = xj.find((f) => f.name === 'reelfilm'), pf = xj.find((f) => f.name === 'plainfilm');
    const kinds = new Set(rf.needs.map((n) => n.kind));
    for (const k of ['gate', 'voice_qa', 'tts', 'sound', 'shot']) if (!kinds.has(k)) fail('dashboard/needs', `Needs you lacks "${k}": ${[...kinds]}`);
    if (!rf.needs.some((n) => n.gate === 'director' && n.severity === 'block') || !rf.needs.some((n) => n.cut === 'reels')) fail('dashboard/needs', 'changes-requested director gate or the pending reels cut is not listed');
    if (pf.needs.length || pf.reels) fail('dashboard/needs', `the plain film should have nothing waiting and no reel tab: ${JSON.stringify([pf.needs, pf.reels])}`);
    if (rf.reels.length !== 2 || !page1.includes('Who lit the lamp?') || !page1.includes('Why is the second lamp warm?')) fail('dashboard/reels', 'loop fields of the fixture parts are not on the page');
    if (!/rehook of part 1 .{0,40}big question of part 2/.test(page1)) fail('dashboard/reels', 'part 1 rehook is not shown beside part 2 big question');
    if (!/first-second gate: pass/.test(page1) || !/first-second gate: still_open/.test(page1)) fail('dashboard/strip', 'the strip does not show pass for the moving part and still_open for the still part');
    if (!/data-prompt="\/film --resume reelfilm\n/.test(page1) || !page1.includes('<textarea') && !page1.includes("createElement('textarea')")) fail('dashboard/buttons', 'review buttons carry no ready prompt or the textarea fallback is missing');
    if (!/<summary>Storage \(/.test(page1)) fail('dashboard/storage', 'no storage panel');
    if (page1.includes('<i>(new)</i>') === false) fail('dashboard/strip', 'first run should build the frames');
    dashRun(['--films', dfx.root, '--out', dpage]);
    if (readFileSync(dpage, 'utf8').includes('<i>(new)</i>')) fail('dashboard/strip', 'second run rebuilt frames: the cache by file hash did not hold');
    dashRun(['--films', dfx.root, '--out', dpage, '--no-frames']);
    if (readFileSync(dpage, 'utf8').includes('data:image/jpeg')) fail('dashboard/strip', '--no-frames still embedded frames');
    const noFf = spawnSync(process.execPath, [join(ROOT, 'tools/dashboard.mjs'), '--films', dfx.root, '--out', dpage, '--only', 'reelfilm'], { encoding: 'utf8', env: { ...process.env, PATH: '' } });
    if (noFf.status !== 0 || !readFileSync(dpage, 'utf8').includes('ffmpeg is not on PATH')) fail('dashboard/strip', `without ffmpeg the page should say the strip is skipped (exit ${noFf.status}): ${noFf.stderr}`);
    if (treeSignature(dfx.root) !== sigFx) fail('dashboard/read-only', 'a fixture film file changed while the dashboard ran');
    const src = ['tools/dashboard.mjs', 'tools/lib/dashboard_data.mjs'].map((f) => readFileSync(join(ROOT, f), 'utf8')).join('\n');
    if (/\b(unlinkSync|rmSync|rmdirSync|renameSync)\b|fs\.(rm|unlink)\b|['"]rm['"]\s*,/.test(src.replace(/`rm -rf[^`]*`/g, ''))) fail('dashboard/read-only', 'the dashboard source calls a delete or rename function (it must only print commands)');
    // (c) --watch: rebuild after a change, stop on SIGINT with exit 0 (non-interactive, with a timeout)
    const watched = await new Promise((resolveW) => {
      const p = spawn(process.execPath, [join(ROOT, 'tools/dashboard.mjs'), '--films', dfx.root, '--out', dpage, '--watch', '--interval', '0.3'], { stdio: ['ignore', 'pipe', 'pipe'] });
      let outTxt = '', touched = false;
      const kill = setTimeout(() => p.kill('SIGKILL'), 30000);
      p.stdout.on('data', (d) => {
        outTxt += d;
        if (!touched && /watching/.test(outTxt)) { touched = true; setTimeout(() => writeFileSync(join(dfx.plain, 'story.md'), readFileSync(join(dfx.plain, 'story.md'), 'utf8') + '\nedited by the watch test\n'), 400); }
        if (/rebuild #2/.test(outTxt) && /dashboard:.*->/.test(outTxt.split('rebuild #2')[1] || '')) p.kill('SIGINT');
      });
      p.on('close', (code, sig) => { clearTimeout(kill); resolveW({ code, sig, outTxt }); });
    });
    if (watched.code !== 0 || !/stopped after 2 build/.test(watched.outTxt)) fail('dashboard/watch', `--watch: exit ${watched.code}/${watched.sig}\n${watched.outTxt}`);
    if (!readFileSync(join(dfx.plain, 'story.md'), 'utf8').includes('edited by the watch test')) fail('dashboard/watch', 'fixture edit lost');
    node('dashboard', 'dashboard --watch with --json refused', 'tools/dashboard.mjs', ['--films', dfx.root, '--watch', '--json'], { expect: 2, quiet: true });
    okLine('dashboard', 'reel tab, Needs you, strip, watch', `${CUTS ? '2 reel parts, 10 frames; ' : 'no reels tab; '}fixture: ${rf.needs.length} waiting items, cache hit on rerun, --watch rebuilt once, nothing changed on disk`);
  }
  // ---- add-dashboard-reels-and-needs-you steps (end) ----
  // ---- add-final-file-check steps (end) ----
  // ---- add-opening-hook-rules steps ----
  {
    // opening-hook rules on a small film folder made from the fixture files (no render): the per-part first-shot rule, opening variants
    // (cut_plan, validate_shots_ext), lintReelSplit (plot_lint) and a film without cuts.json left alone. Fast: about 2 s.
    const { makeHooksFilm } = await import('./fixtures/make_hooks_fixture.mjs');
    const HF = join(FILM, 'render', 'hooks-film'), HD = join(ROOT, HF), shotsJ = join(HD, 'direction', 'shots.json'), rsF = join(HD, 'plot', 'reel-split.md');
    makeHooksFilm(HD);
    node('hooks', 'manifest init (hooks film)', 'tools/manifest.mjs', ['init', HF, '--format', 'short', '--cuts', 'full,reels'], { quiet: true });
    node('hooks', 'cut_plan (3 opening variants)', 'tools/cut_plan.mjs', [HF], { quiet: true });
    const plan = () => JSON.parse(readFileSync(join(HD, 'direction', 'cuts.json'), 'utf8')).cuts.find((c) => c.id === 'reels');
    let p1 = plan().parts[0];
    if (p1.openings?.length !== 3 || p1.opening_pick !== 'a' || p1.shots[0].shot !== 'S01' || p1.shots.some((x) => x.shot === 'R02')) fail('hooks/openings', `part 1 is not the picked opening a + body: ${JSON.stringify(p1)}`);
    if (!['R02', 'R03'].every((id) => plan().shots.includes(id))) fail('hooks/openings', `cuts.json shots must list every variant's shots (they render as clips): ${plan().shots}`);
    const vf = (extra = [], expect = 0) => node('hooks', `validate_shots_ext ${extra.join(' ') || '(plain)'}`.slice(0, 34), 'tools/validate_shots_ext.mjs', [shotsJ, ...extra], { expect, quiet: true });
    if (!/opening c: first shot R03 does not move from frame 1/.test(vf())) fail('hooks/validate', 'the first shot of opening variant c (no motion) is not reported');
    const mf = join(HD, 'production-manifest.json'), withNote = (n) => { const m = JSON.parse(readFileSync(mf, 'utf8')); m.stages.shots.note = n; writeFileSync(mf, JSON.stringify(m, null, 2)); };
    withNote(''); if (!/unexplained/.test(vf(['--manifest', mf], 1))) fail('hooks/validate', 'an unexplained part warning must fail under --manifest');
    withNote('part 1: opening c: first shot R03 does not move from frame 1 kept because the locked shot is the quiet variant'); vf(['--manifest', mf]);
    // pick b: the part now starts on R02, which moves; the body stays shared
    writeFileSync(rsF, readFileSync(rsF, 'utf8').replace('Opening pick: a', 'Opening pick: b'));
    node('hooks', 'cut_plan (opening pick b)', 'tools/cut_plan.mjs', [HF], { quiet: true });
    p1 = plan().parts[0];
    if (p1.opening_pick !== 'b' || p1.shots[0].shot !== 'R02' || p1.shots.length !== 3 || p1.shots.some((x) => x.shot === 'S01')) fail('hooks/openings', `pick b did not give R02 + body: ${JSON.stringify(p1.shots)}`);
    // a part whose first shot does not move (reel-split without variants: part 1 starts on S01, then S01 loses its motion)
    const noMotion = JSON.parse(readFileSync(shotsJ, 'utf8')); const s01 = noMotion.shots.find((s) => s.id === 'S01'); delete s01.action_from_frame_1; s01.camera.move.moving_at_start = false;
    writeFileSync(shotsJ, JSON.stringify(noMotion, null, 2));
    writeFileSync(rsF, readFileSync(rsF, 'utf8').replace('Opening pick: b', 'Opening pick: a'));
    node('hooks', 'cut_plan (pick a, S01 static)', 'tools/cut_plan.mjs', [HF], { quiet: true });
    if (!/part 1 \(reels\): first shot S01 does not move from frame 1/.test(vf())) fail('hooks/validate', 'a part whose first shot does not move is not reported');
    // bad variants: one variant only, and an opening shot that is also in the body
    const goodRs = readFileSync(rsF, 'utf8');
    writeFileSync(rsF, goodRs.replace('Opening shots: S01 | R02[0:96] | R03[0:48]', 'Opening shots: S01'));
    if (!/lists 1 variant/.test(node('hooks', 'cut_plan (1 variant)', 'tools/cut_plan.mjs', [HF], { expect: 1, quiet: true }))) fail('hooks/openings', 'one opening variant is not refused');
    writeFileSync(rsF, goodRs.replace('Opening shots: S01 | R02[0:96] | R03[0:48]', 'Opening shots: S01 | S02'));
    if (!/also in the body/.test(node('hooks', 'cut_plan (variant in body)', 'tools/cut_plan.mjs', [HF], { expect: 1, quiet: true }))) fail('hooks/openings', 'an opening shot that is in the shared body is not refused');
    // plot_lint: a clean split passes with the rehook pairing printed; bad hook lines are warnings, never failures
    writeFileSync(rsF, goodRs);
    const lintOut = node('hooks', 'plot_lint (hook rules, clean)', 'tools/plot_lint.mjs', [HF, '--gate'], { quiet: true });
    if (!/part 1 rehook: So where was he\?\s+part 2 big question: Where was Odd\?/.test(lintOut)) fail('hooks/plot_lint', `the rehook is not printed beside the next part's big question:\n${lintOut}`);
    if (/\n\s+warning /.test(lintOut)) fail('hooks/plot_lint', `a clean split has a warning:\n${lintOut}`);
    writeFileSync(rsF, goodRs.replace('Big question: Why was Odd late?', 'Big question: Where is he. Why was he late?').replace('Opening line: "Odd is late." (~2 s)', 'Opening line: "Part 3: previously, Odd was late and the kettle went cold again." (~4 s)')
      .replace('sits over the kettle', 'is read out by the voice'));
    const bad = JSON.parse(node('hooks', 'plot_lint (bad hook lines = warnings)', 'tools/plot_lint.mjs', [HF, '--gate', '--json'], { quiet: true }));
    for (const re of [/big question is more than one sentence/, /opening line takes 4 s/, /leads in with the part or a recap/, /muted test leans on sound/]) if (!bad.reel_signals.some((x) => x.severity === 'warning' && re.test(x.message))) fail('hooks/plot_lint', `missing warning ${re}: ${JSON.stringify(bad.reel_signals)}`);
    if (bad.counts.blocker || bad.findings.length) fail('hooks/plot_lint', `hook rules must never be findings: ${JSON.stringify(bad.findings)}`);
    // films without cuts.json: the plain fixture shots.json is validated as before (no part rule, no warning about parts)
    const plain = node('hooks', 'validate_shots_ext (no cuts.json)', 'tools/validate_shots_ext.mjs', [join(FIX, 'shots', 'direction', 'shots.json')], { quiet: true });
    if (/part \d/.test(plain)) fail('hooks/validate', `a film without cuts.json got a part finding:\n${plain}`);
    // the first-second gate (tools/lib/qc.mjs) is the one the final_cut gate shows; the opening rule here is its static twin
    okLine('hooks', 'opening-hook rules', '3 opening variants (pick a/b, 1 and a body-clash refused), per-part first-shot rule, lintReelSplit as warnings');
  }
  // ---- add-opening-hook-rules steps (end) ----
  // Exercise the same canon commands on real rendered clips, after the legacy checks.
  const before = manifest();
  const call = (cmd, ...args) => story(cmd, DIR, args);
  call('init');
  const request = join(DIR, 'revision.json');
  writeFileSync(request, JSON.stringify({reason:'lock scene two',rules:[
    {id:'scar',domain:'characters',subject:'Mara',source:'Director',level:'locked',property:'scar',value:'left',from:2}
  ]}));
  call('propose','denied',request);
  call('reject','denied');
  assert.deepEqual(manifest(),before);
  const preview = call('propose','scar',request);
  assert.deepEqual(preview.review.impact.map(x=>x.id),CUTS ? ['S03','R01'] : ['S03']);
  assert.throws(()=>story('approve',DIR,['scar',preview.token,'fixture'],()=>{throw Error('interrupt');}),/interrupt/);
  call('recover');
  node('canon','resume sync','tools/manifest.mjs',['sync',FILM]);
  const after=manifest();
  assert.deepEqual(after.shots[0].clips,before.shots[0].clips);
  assert.deepEqual(after.audio.dialogue,before.audio.dialogue);
  assert.equal(after.shots[2].clips.final.status,'stale');
  if (CUTS) for (const id of ['S03','R01']) {
    const shot = after.shots.find(s => s.id === id);
    assert.equal(shot.cut_clips.reels.final.status, 'stale');
  }
  node('canon','idempotent sync','tools/manifest.mjs',['sync',FILM]);
  assert.deepEqual(manifest().canon,after.canon);
  node('canon','manifest validate','tools/manifest.mjs',['validate',FILM]);
  okLine('canon','denial, recovery, scope','earlier clips and dialogue preserved');
  return { final: join(FILM, 'out', `${ID}-final.mp4`), duration: fd, resumed: finished, reels: reels ? reels.map((r) => ({ file: join(FILM, r.file), duration: r.duration, captions: r.captions })) : null, langs };
}

main().then((res) => {
  console.log(`\nE2E PASS in ${((Date.now() - t0) / 1000).toFixed(0)} s: ${res.final} (${res.duration.toFixed(2)} s), resume skipped ${res.resumed.join(',')}${res.reels ? `; reels ${res.reels.map((r) => `${r.file} (${r.duration.toFixed(2)} s)`).join(', ')}` : ''}; languages ${res.langs.languages.join(',')}`);
  if (argv.includes('--json')) console.log(JSON.stringify({ pass: true, ...res, steps: log }, null, 2));
  if (!KEEP) rmSync(DIR, { recursive: true, force: true });
  process.exit(0);
}, (e) => {
  console.log(`\nE2E FAIL in ${((Date.now() - t0) / 1000).toFixed(0)} s at ${failed?.step || '?'}: ${failed?.msg || e.stack}\nkept for inspection: ${FILM}`);
  if (argv.includes('--json')) console.log(JSON.stringify({ pass: false, failed, steps: log }, null, 2));
  process.exit(1);
});
