#!/usr/bin/env node
// e2e.mjs - end-to-end test of the /film workflow: every tool stage in order, offline, on the fixture in tools/fixtures/e2e/.
// Usage: node tools/e2e.mjs [--keep] [--json]      (npm run e2e)
// Builds films/_e2e-run/ (git-ignored) from scratch. The files an LLM skill would write at a stage (story, registries, plot
// check, screenplay sequences, director card, sets.json, shots.json) are copied in from tools/fixtures/e2e/<stage>/ at that
// stage; everything else is the real tools: plot_lint, fountain_assemble/check/breakdown, scene_plan, preproduction_check,
// validate_shots.py + validate_shots_ext + dialogue_coverage + scene_continuity, make_fixture_glb (stands in for
// blender-build), render.mjs (draft, interrupted once and resumed, then final), tts_mock (stands in for Gemini TTS) +
// voice_post, voice_qa (mock lines: structural checks; --selftest: the checks on fixed cases; a qa-fail line is left out of
// the mix and refused by compose --final), sound_plan + freesound fetch (FREESOUND_MOCK) + mix, compose --draft and --final --allow-mock.
// Character pipeline: make_character_glb (stands in for a supplied or generated model, bones named like Mixamo) -> rig.mjs
// --backend manual -> glb_inspect --rig (a rig without LeftUpLeg must exit 1 naming the bone), motions check, characters
// plan + review (turnaround and first frames for the director gate; the character without a model is listed, nothing is
// generated), the walking and speaking character rendered in S01 (the interrupted shot: same inputs hash after the resume,
// a rerun renders nothing), characters lipsync after the mock voices and voice_qa (only the speaking shot turns stale and
// renders again; while its line is qa-fail it gets no envelope, and the same envelope again after the re-check, so no
// clip is left stale), and the motion clip credits in out/credits.txt.
// Gates are recorded `approved` with note `e2e`, the way --auto records them; the plot gate only after plot_lint --gate passes.
// Passes when: every step exits as expected, the resumed render skipped the shot finished before the interrupt, manifest
// validate exits 0, all eight stages are done, and out/<id>-final.mp4 exists with the draft's duration (±0.25 s).
// On success films/_e2e-run/ is deleted (kept with --keep); on failure it is kept and its path printed.
// Env: CAPTURE_FLAGS defaults to --enable-unsafe-swiftshader on Linux (software WebGL). No network, no paid call; the one
// exception is the first run on a machine, when voice_qa installs its Python venv (tools/py/.venv) from PyPI.
// Exit: 0 pass, 1 fail, 2 usage.
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './lib/manifest_lib.mjs';

const argv = process.argv.slice(2);
if (argv.some((a) => !['--keep', '--json'].includes(a))) { console.error('usage: node tools/e2e.mjs [--keep] [--json]'); process.exit(2); }
const KEEP = argv.includes('--keep');
const ID = '_e2e-run';
const FILM = join('films', ID);
const DIR = join(ROOT, FILM);
const FIX = join(ROOT, 'tools', 'fixtures', 'e2e');
const env = { ...process.env, FREESOUND_MOCK: '1' };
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
const stageFiles = (stage) => { cpSync(join(FIX, stage), DIR, { recursive: true }); log.push({ stage, step: `fixture files (${stage})`, ok: true }); console.log(`ok   ${stage.padEnd(13)} ${'copy fixture files'.padEnd(34)}`); };
const manifest = () => JSON.parse(readFileSync(join(DIR, 'production-manifest.json'), 'utf8'));
const duration = (f) => Number(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }).stdout.trim());

// interrupted render: start, wait for the first finished clip, kill the whole process tree, return the finished shot ids
async function interruptedRender() {
  const t = Date.now();
  const clips = join(DIR, 'render', 'clips', 'draft');
  const child = spawn(process.execPath, [join(ROOT, 'tools', 'render.mjs'), FILM, '--draft', '--workers', '1'], { cwd: ROOT, env, detached: process.platform !== 'win32', stdio: 'ignore' });
  const done = () => (existsSync(clips) ? readdirSync(clips).filter((f) => f.endsWith('.mp4') && !f.includes('.part')) : []);
  while (done().length < 1 && child.exitCode === null && Date.now() - t < 600000) await new Promise((r) => setTimeout(r, 250));
  if (child.exitCode !== null) fail('shots/interrupt', `render finished (exit ${child.exitCode}) before it could be interrupted`);
  const finished = done().map((f) => f.replace(/\.mp4$/, ''));
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F']); else process.kill(-child.pid, 'SIGKILL');
  await new Promise((r) => setTimeout(r, 500));
  log.push({ stage: 'shots', step: 'render --draft (interrupted)', ok: true, ms: Date.now() - t, finished });
  console.log(`ok   ${'shots'.padEnd(13)} ${'render --draft (interrupted)'.padEnd(34)} killed after ${finished.join(',')}  ${((Date.now() - t) / 1000).toFixed(1)} s`);
  return finished;
}

// retarget check: one frame of the walking character, once with the plain rig and once with a rig whose bones have
// different local axes (make_character_glb --twist). The player retargets in model space, so both must look the same.
function retargetCheck(frame) {
  const t = Date.now(), glb = join(DIR, 'export', 'characters', 'mara.glb'), keep = glb + '.keep', tmp = join(DIR, 'render', 'tmp', 'retarget');
  const shot = (out) => {
    const flags = env.CAPTURE_FLAGS?.trim() ? ['--flags', env.CAPTURE_FLAGS.trim()] : [];
    const r = spawnSync(process.execPath, [join(ROOT, 'vendor', 'cinecode', 'capture.mjs'), '--url', join(ROOT, 'render', 'player.html'), '--params', `film=../${FILM.split('\\').join('/')}&w=320&h=180`,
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
    r = spawnSync(process.execPath, [join(ROOT, 'vendor', 'cinecode', 'capture.mjs'), '--url', join(ROOT, 'render', 'player.html'), '--params', `film=../${FILM.split('\\').join('/')}&w=320&h=180`,
      '--out', tmp, '--start', String(frame), '--end', String(frame), '--fresh', ...flags], { cwd: ROOT, env, encoding: 'utf8' });
  } finally { copyFileSync(keep, glb); rmSync(keep, { force: true }); }
  if (r.status !== 0) fail('shots/static rig', `capture failed: ${(r.stderr || '').trim().split('\n').pop()}`);
  if (!/qc: character Mara: .*missing bone LeftUpLeg.*static pose/.test(`${r.stdout}${r.stderr}`)) fail('shots/static rig', 'the player did not report the failed rig as a static pose');
  rmSync(tmp, { recursive: true, force: true });
  log.push({ stage: 'shots', step: 'failed rig -> static pose in the player', ok: true, ms: Date.now() - t });
  console.log(`ok   ${'shots'.padEnd(13)} ${'failed rig -> static pose (player)'.padEnd(34)} frame ${frame}  ${((Date.now() - t) / 1000).toFixed(1)} s`);
}

async function main() {
  rmSync(DIR, { recursive: true, force: true });

  // 1 plot
  stageFiles('plot');
  node('plot', 'manifest init', 'tools/manifest.mjs', ['init', FILM, '--format', 'short']);
  set('plot', [['stages.plot.status', 'in_progress']]);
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
  node('preproduction', 'preproduction_check', 'tools/preproduction_check.mjs', [FILM]);
  set('preproduction', [['stages.preproduction.status', 'done']]);

  // 4 shots
  set('shots', [['stages.shots.status', 'in_progress']]);
  stageFiles('shots');
  run('shots', 'validate_shots.py', PY, [join(ROOT, 'vendor', 'cinecode', 'validate_shots.py'), join(DIR, 'direction', 'shots.json')]);
  node('shots', 'validate_shots_ext', 'tools/validate_shots_ext.mjs', [join(FILM, 'direction', 'shots.json'), '--sets', join(FILM, 'direction', 'sets.json'), '--manifest', join(FILM, 'production-manifest.json')]);
  node('shots', 'dialogue_coverage', 'tools/dialogue_coverage.mjs', [FILM]);
  node('shots', 'manifest sync', 'tools/manifest.mjs', ['sync', FILM]);
  node('shots', 'scene_continuity', 'tools/scene_continuity.mjs', [FILM]);
  // character build: model (fixture builder, Mixamo-style bone names) -> rig (manual backend renames the bones) -> rig check
  const chr = (f) => join(FILM, 'export', 'characters', f);
  node('shots', 'character model (fixture builder)', 'tools/fixtures/make_character_glb.mjs', [chr('src/mara.glb'), '--prefix', 'mixamorig:']);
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
  for (const s of Object.keys(JSON.parse(readFileSync(join(DIR, 'direction', 'sets.json'), 'utf8')).sets))
    node('shots', `set glb ${s} (fixture builder)`, 'tools/fixtures/make_fixture_glb.mjs', [join(FILM, 'direction', 'shots.json'), s, join(FILM, 'export', `${s}.glb`), '--animate', 'abs']);
  node('shots', 'scene_continuity (with glbs)', 'tools/scene_continuity.mjs', [FILM]);
  node('shots', 'manifest sync (with glbs)', 'tools/manifest.mjs', ['sync', FILM]);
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
  const staleNow = manifest().shots.filter((s) => s.clips?.draft?.status === 'stale').map((s) => s.id);
  if (staleNow.join(',') !== 'S01') fail('voices/lipsync', `expected only the speaking shot S01 to turn stale, got [${staleNow}]`);
  const relip = node('voices', 'render --draft (lip sync)', 'tools/render.mjs', [FILM, '--draft', '--workers', '1']);
  if (!/rendered=\[S01\]/.test(relip)) fail('voices/lipsync', 'the speaking shot was not the only shot rendered again');

  // 6 sound
  set('sound', [['stages.sound.status', 'in_progress']]);
  node('sound', 'sound_plan', 'tools/sound_plan.mjs', [FILM]);
  const a = manifest().audio;
  let n = 0;
  for (const kind of ['ambience', 'sfx', 'music']) for (const c of a[kind] || []) if (c.status === 'needed') {
    const where = c.shot ? ['--shot', c.shot] : c.scene != null ? ['--scene', String(c.scene)] : [];
    node('sound', `fetch mock -> ${kind}:${c.label}`, 'tools/freesound.mjs', ['fetch', '101', '--film', FILM, '--as', `e2e-${kind}-${++n}`, '--kind', kind, '--assign', `${kind}:${c.label}`, ...where]);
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
  node('sound', `voice_qa --lines ${badId} (re-check)`, 'tools/voice_qa.mjs', [FILM, '--lines', badId]);
  if (manifest().audio.dialogue[0].qa !== 'pass') fail('sound/qa-fail', 're-check did not restore qa pass');
  node('sound', 'characters lipsync (after the re-check)', 'tools/characters.mjs', ['lipsync', FILM]);
  if (!lipOf()) fail('sound/qa-fail', `lipsync did not restore the envelope of ${badId}`);
  const staleAfter = manifest().shots.filter((s) => Object.values(s.clips || {}).some((c) => c.status === 'stale')).map((s) => s.id);
  if (staleAfter.length) fail('sound/qa-fail', `clips left stale after the re-check and lipsync: [${staleAfter}]`);
  node('sound', 'mix', 'tools/mix.mjs', [FILM]);

  // 7 edit
  node('edit', 'compose --draft', 'tools/compose.mjs', [FILM, '--draft']);
  const draft = join(DIR, 'out', `${ID}-draft.mp4`);
  if (!existsSync(draft)) fail('edit/draft', `missing ${draft}`);
  const credits = readFileSync(join(DIR, 'out', 'credits.txt'), 'utf8');
  if (!/ANIMATION/.test(credits) || !/Motion "walk"/.test(credits)) fail('edit/credits', 'out/credits.txt does not credit the walk clip');
  node('edit', 'compose --final refused (gate)', 'tools/compose.mjs', [FILM, '--final', '--allow-mock'], { expect: 1 });
  set('edit', [['reviews.final_cut.status', 'approved'], ['reviews.final_cut.note', 'e2e']]);
  node('edit', 'compose --final refused (mock)', 'tools/compose.mjs', [FILM, '--final'], { expect: 1 });

  // 8 final
  node('final', 'render --final', 'tools/render.mjs', [FILM, '--final', '--workers', '2']);
  node('final', 'compose --final --allow-mock', 'tools/compose.mjs', [FILM, '--final', '--allow-mock']);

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
  return { final: join(FILM, 'out', `${ID}-final.mp4`), duration: fd, resumed: finished };
}

main().then((res) => {
  console.log(`\nE2E PASS in ${((Date.now() - t0) / 1000).toFixed(0)} s: ${res.final} (${res.duration.toFixed(2)} s), resume skipped ${res.resumed.join(',')}`);
  if (argv.includes('--json')) console.log(JSON.stringify({ pass: true, ...res, steps: log }, null, 2));
  if (!KEEP) rmSync(DIR, { recursive: true, force: true });
  process.exit(0);
}, (e) => {
  console.log(`\nE2E FAIL in ${((Date.now() - t0) / 1000).toFixed(0)} s at ${failed?.step || '?'}: ${failed?.msg || e.message}\nkept for inspection: ${FILM}`);
  if (argv.includes('--json')) console.log(JSON.stringify({ pass: false, failed, steps: log }, null, 2));
  process.exit(1);
});
