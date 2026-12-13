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
// Look (change improve-render-look): the fixture card carries a look block (bloom, LUT, depth of field, scene 1 one stop
// darker and cool) and the yard set an HDRI fetched with polyhaven.mjs (POLYHAVEN_MOCK=1); the yard glb is first written
// with Blender's default photometric light units, so glb_lights and render --check-exposure must fail, then pass after
// glb_lights --convert; the check's numbers must show scene 1 darker and cooler than scene 2 and darker than without look.json.
// Gates are recorded `approved` with note `e2e`, the way --auto records them; the plot gate only after plot_lint --gate passes.
// Passes when: every step exits as expected, the resumed render skipped the shot finished before the interrupt, manifest
// validate exits 0, all eight stages are done, and out/<id>-final.mp4 exists with the draft's duration (±0.25 s).
// Then language versions (tools/lib/e2e_langs.mjs): Malayalam is added to the finished English film (fixture langs/, mock
// voices), and the run checks line-id failures, untouched English WAVs, one mix and one final per language, the same
// picture without captions and the Malayalam caption frame against tools/fixtures/e2e/reference/caption-ml.png.
// On success films/_e2e-run/ is deleted (kept with --keep); on failure it is kept and its path printed.
// Env: CAPTURE_FLAGS defaults to --enable-unsafe-swiftshader on Linux (software WebGL). No network, no paid call; the one
// exception is the first run on a machine, when voice_qa installs its Python venv (tools/py/.venv) from PyPI.
// Exit: 0 pass, 1 fail, 2 usage.
import { spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './lib/manifest_lib.mjs';
import { languageVersions } from './lib/e2e_langs.mjs';

const argv = process.argv.slice(2);
if (argv.some((a) => !['--keep', '--json'].includes(a))) { console.error('usage: node tools/e2e.mjs [--keep] [--json]'); process.exit(2); }
const KEEP = argv.includes('--keep');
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

function run(stage, name, cmd, args, { expect = 0, quiet = false } = {}) {
  const t = Date.now();
  const r = spawnSync(cmd, args, { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 64 << 20 });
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
  set('preproduction', [['stages.preproduction.status', 'done']]);

  // 4 shots
  set('shots', [['stages.shots.status', 'in_progress']]);
  stageFiles('shots');
  run('shots', 'validate_shots.py', PY, [join(ROOT, 'vendor', 'cinecode', 'validate_shots.py'), join(DIR, 'direction', 'shots.json')]);
  node('shots', 'validate_shots_ext', 'tools/validate_shots_ext.mjs', [join(FILM, 'direction', 'shots.json'), '--sets', join(FILM, 'direction', 'sets.json'), '--manifest', join(FILM, 'production-manifest.json')]);
  node('shots', 'dialogue_coverage', 'tools/dialogue_coverage.mjs', [FILM]);
  node('shots', 'manifest sync', 'tools/manifest.mjs', ['sync', FILM]);
  node('shots', 'scene_continuity', 'tools/scene_continuity.mjs', [FILM]);
  set('shots', [['reviews.director.status', 'approved'], ['reviews.director.note', 'e2e']]);
  for (const s of Object.keys(JSON.parse(readFileSync(join(DIR, 'direction', 'sets.json'), 'utf8')).sets))
    node('shots', `set glb ${s} (fixture builder)`, 'tools/fixtures/make_fixture_glb.mjs', [join(FILM, 'direction', 'shots.json'), s, join(FILM, 'export', `${s}.glb`), '--animate', 'abs', '--light-units', s === 'yard' ? 'spec' : 'three']);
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
  node('shots', 'manifest sync (converted glb)', 'tools/manifest.mjs', ['sync', FILM]);
  const finished = await interruptedRender();
  const resumed = node('shots', 'render --draft (resume)', 'tools/render.mjs', [FILM, '--draft', '--workers', '1']);
  const skipped = ((resumed.match(/skipped=\[([^\]]*)\]/) || [])[1] || '').split(',').map((s) => s.trim()).filter(Boolean);
  const missed = finished.filter((s) => !skipped.includes(s));
  if (missed.length) fail('shots/resume', `finished before the interrupt but rendered again: ${missed.join(',')} (skipped=[${skipped}])`);
  console.log(`ok   ${'shots'.padEnd(13)} ${'resume skipped finished shots'.padEnd(34)} ${finished.join(',')}`);
  log.push({ stage: 'shots', step: 'resume skipped finished shots', ok: true, skipped });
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
  node('sound', `voice_qa --lines ${badId} (re-check)`, 'tools/voice_qa.mjs', [FILM, '--lines', badId]);
  if (manifest().audio.dialogue[0].qa !== 'pass') fail('sound/qa-fail', 're-check did not restore qa pass');
  node('sound', 'mix', 'tools/mix.mjs', [FILM]);

  // 7 edit
  node('edit', 'compose --draft', 'tools/compose.mjs', [FILM, '--draft']);
  const draft = join(DIR, 'out', `${ID}-draft.mp4`);
  if (!existsSync(draft)) fail('edit/draft', `missing ${draft}`);
  if (!/^ASSETS$/m.test(readFileSync(join(DIR, 'out', 'credits.txt'), 'utf8')) || !/Poly Haven/.test(readFileSync(join(DIR, 'out', 'credits.txt'), 'utf8'))) fail('edit/credits', 'out/credits.txt has no ASSETS line for the Poly Haven hdri');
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
  // language versions: a second language added to the finished film
  const langs = languageVersions({ ROOT, DIR, FILM, ID, FIX, node, set, fail, log, manifest, duration });
  return { final: join(FILM, 'out', `${ID}-final.mp4`), duration: fd, resumed: finished, langs };
}

main().then((res) => {
  console.log(`\nE2E PASS in ${((Date.now() - t0) / 1000).toFixed(0)} s: ${res.final} (${res.duration.toFixed(2)} s), resume skipped ${res.resumed.join(',')}; languages ${res.langs.languages.join(',')}`);
  if (argv.includes('--json')) console.log(JSON.stringify({ pass: true, ...res, steps: log }, null, 2));
  if (!KEEP) rmSync(DIR, { recursive: true, force: true });
  process.exit(0);
}, (e) => {
  console.log(`\nE2E FAIL in ${((Date.now() - t0) / 1000).toFixed(0)} s at ${failed?.step || '?'}: ${failed?.msg || e.message}\nkept for inspection: ${FILM}`);
  if (argv.includes('--json')) console.log(JSON.stringify({ pass: false, failed, steps: log }, null, 2));
  process.exit(1);
});
