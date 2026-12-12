#!/usr/bin/env node
// Per-shot, resumable render. Each shot that is not up to date is rendered to films/<t>/render/clips/<mode>/<shot>.mp4
// and recorded in films/<t>/production-manifest.json. Joining the clips (+ audio, titles, transitions) is tools/compose.mjs.
//
//   node tools/render.mjs films/<t> --draft|--final [--shots S01,S03] [--force] [--workers N] [--verify] [--debug] [--fallback]
//                         [--keep-frames] [--ignore-gate]
//
//   Director gate: exits 1 before touching anything while manifest reviews.director.status is not "approved"
//   (--ignore-gate for fixtures and debugging; its clips are recorded like any other).
//   draft: half size, crf 23, maxrate 4M          final: full size, crf 17, runs capture --verify first
//   A shot is skipped when manifest clip hash == H(shot.inputs_hash, mode, size) and the clip file exists.
//   Partial frames of an interrupted shot stay in render/frames/<mode>/<shot>/ and capture resumes them.
//   Missing items: without --fallback a shot whose export/<set>.glb or CAM_<id> node is missing is marked failed with that
//   error, the run continues with the next shot and exits 1 at the end. --fallback fills only what is missing (placeholder
//   set, derived camera, labelled CHR_/PROP_ placeholders) and keeps every glb that exists; its clips carry variant "fallback".
//   renderer=blender shots are not rendered here: a complete PNG frame set in render/hero/<shot>/ named by absolute frame
//   number (4-6 digits, e.g. 0096.png or 000096.png, frames start..end-1) is encoded to render/clips/<mode>/<shot>.mp4;
//   an incomplete set is reported with its missing frame numbers and not adopted; otherwise the shot stays `planned`.
//   node tools/render.mjs films/<t> --check-exposure [--draft|--final] [--fallback] [--json]
//   Exposure check (no clips, no manifest write, no director gate): renders the middle frame of every set (the median
//   frame of the frames its shots cover) through the full look (after post-processing), counts the pixels with any of
//   R, G, B >= 254 and exits 1 when a set has more than 5 % of them: "exposure <set>: frame <f> (<shot>) clipped <p> %".
//   Typical cause: a glb whose lights are still in Blender's watt-based glTF units (node tools/glb_lights.mjs films/<t>).
//   Default size: draft. Run after each set glb export and after changing look.json or an hdri.
// Look: the player applies direction/look.json (tools/look.mjs) and the sets.json hdri; both are part of inputs_hash.
// The page is render/player.html opened from file:// by vendor/cinecode/capture.mjs; three.js comes from node_modules.
// Env CAPTURE_FLAGS: extra Chrome flags passed to capture --flags (e.g. "--enable-unsafe-swiftshader" for software WebGL in a
//   GPU-less Linux container). Flags change how pixels are produced, not the shot inputs, so they are not part of any hash.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { MODES, ROOT, clipHash, clipPath, defaultManifest, hashOf, heroInfo, loadManifest, manifestPath, modeSize, now, saveManifest, syncManifest, touchStage, variantOf } from './lib/manifest_lib.mjs';
import { readFileSync } from 'node:fs';
import { CLIP_LEVEL, CLIP_LIMIT } from './lib/look.mjs';

const argv = process.argv.slice(2);
const flag = (n) => argv.includes(`--${n}`);
const val = (n) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : undefined; };
const filmArg = argv.find((a, i) => !a.startsWith('--') && !['--workers', '--shots'].includes(argv[i - 1]));
const mode = flag('final') ? 'final' : flag('draft') ? 'draft' : flag('check-exposure') ? 'draft' : null;
if (!filmArg || !mode) {
  console.error('usage: node tools/render.mjs films/<title> --draft|--final [--shots S01,S03] [--force] [--workers N] [--verify] [--debug] [--fallback] [--keep-frames] [--ignore-gate]\n'
    + '       node tools/render.mjs films/<title> --check-exposure [--draft|--final] [--fallback] [--json]');
  process.exit(2);
}
const filmDir = resolve(filmArg);
if (!existsSync(join(filmDir, 'direction', 'shots.json'))) { console.error(`missing ${join(filmDir, 'direction', 'shots.json')}`); process.exit(2); }
const log = (s) => console.log(s);

// exposure check: one frame per set, read-only, exits here
if (flag('check-exposure')) {
  const film = JSON.parse(readFileSync(join(filmDir, 'direction', 'shots.json'), 'utf8'));
  const [W, H] = modeSize({ width: film.width || 1920, height: film.height || 1080 }, mode);
  const picks = [...new Set(film.shots.map((s) => s.set))].map((set) => {
    const frames = film.shots.filter((s) => s.set === set).flatMap((s) => Array.from({ length: s.end - s.start }, (_, i) => s.start + i)).sort((a, b) => a - b);
    const frame = frames[Math.floor(frames.length / 2)];
    return { set, frame, shot: film.shots.find((s) => frame >= s.start && frame < s.end).id };
  });
  const player = join(ROOT, 'render', 'player.html'), out = join(filmDir, 'render', 'tmp', 'exposure');
  const params = new URLSearchParams({ film: relative(dirname(player), filmDir).split('\\').join('/'), w: String(W), h: String(H), mode });
  if (flag('fallback')) params.set('fallback', '1');
  rmSync(out, { recursive: true, force: true });
  const results = [];
  for (const p of picks) {   // one capture per set, so a broken set does not hide the others
    const dir = join(out, p.set);
    const r = spawnSync('node', [join(ROOT, 'vendor', 'cinecode', 'capture.mjs'), '--url', player, '--params', params.toString(), '--out', dir, '--frames', String(p.frame),
      ...(process.env.CAPTURE_FLAGS?.trim() ? ['--flags', process.env.CAPTURE_FLAGS.trim()] : [])], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    const png = existsSync(dir) ? readdirSync(dir).find((f) => f.endsWith('.png')) : null;
    if (r.status !== 0 || !png) { results.push({ ...p, ok: false, error: (/missing (?:export\/\S+\.glb|node CAM_\S+ in export\/\S+\.glb|hdri \S+|lut \S+)/.exec(r.stderr || '') || [`capture failed (exit ${r.status})`])[0] }); continue; }
    const raw = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', '-loglevel', 'error', '-i', join(dir, png), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 30 });
    if (raw.status !== 0 || !raw.stdout?.length) { results.push({ ...p, ok: false, error: 'ffmpeg could not decode the frame' }); continue; }
    const px = raw.stdout, n = px.length / 3;
    let clipped = 0;
    const rgb = [0, 0, 0];
    for (let i = 0; i < px.length; i += 3) { if (px[i] >= CLIP_LEVEL || px[i + 1] >= CLIP_LEVEL || px[i + 2] >= CLIP_LEVEL) clipped++; rgb[0] += px[i]; rgb[1] += px[i + 1]; rgb[2] += px[i + 2]; }
    const share = clipped / n, mean = rgb.map((v) => +(v / n / 255).toFixed(4));
    results.push({ ...p, clipped: +share.toFixed(5), mean_luma: +(0.2126 * mean[0] + 0.7152 * mean[1] + 0.0722 * mean[2]).toFixed(4), mean_rgb: mean, ok: share <= CLIP_LIMIT });
  }
  rmSync(out, { recursive: true, force: true });
  const bad = results.filter((r) => !r.ok);
  if (flag('json')) console.log(JSON.stringify({ film: filmArg, mode, size: [W, H], limit: CLIP_LIMIT, ok: !bad.length, sets: results }, null, 2));
  else {
    for (const r of results) console.log(r.error ? `exposure ${r.set}: frame ${r.frame} (${r.shot}) FAILED: ${r.error}`
      : `exposure ${r.set}: frame ${r.frame} (${r.shot}) clipped ${(r.clipped * 100).toFixed(2)} % (limit ${CLIP_LIMIT * 100} %), mean luma ${r.mean_luma}${r.ok ? '' : '  OVEREXPOSED'}`);
    console.log(bad.length ? `exposure check: ${bad.length} of ${results.length} set(s) failed (${bad.map((r) => r.set).join(', ')}); check light units (node tools/glb_lights.mjs ${filmArg}), look.json exposure and bloom` : `exposure check: ${results.length} set(s) OK`);
  }
  process.exit(bad.length ? 1 : 0);
}

// director gate: checked before any manifest write or render
if (!flag('ignore-gate')) {
  const gate = existsSync(manifestPath(filmDir)) ? loadManifest(filmDir).reviews?.director?.status ?? 'pending' : 'pending';
  if (gate !== 'approved') { console.error(`director gate is ${gate}; approve it or pass --ignore-gate`); process.exit(1); }
}

// manifest: create if needed, always refresh before deciding what is stale
let m;
if (existsSync(manifestPath(filmDir))) m = loadManifest(filmDir);
else { m = defaultManifest(filmDir, JSON.parse(readFileSync(join(filmDir, 'direction', 'shots.json'), 'utf8'))); log('no manifest: created'); }
syncManifest(filmDir, m); saveManifest(filmDir, m);

const [W, H] = modeSize(m, mode);
const variant = variantOf({ debug: flag('debug'), fallback: flag('fallback') });   // folded into the clip hash: burn-in/placeholder clips are not "up to date" for a normal render
const wanted = val('shots') ? val('shots').split(',').map((s) => s.trim()) : null;
if (wanted) for (const id of wanted) if (!m.shots.some((s) => s.id === id)) { console.error(`unknown shot ${id}`); process.exit(2); }

const player = join(ROOT, 'render', 'player.html');
const params = new URLSearchParams({ film: relative(dirname(player), filmDir).split('\\').join('/'), w: String(W), h: String(H), mode });
if (flag('debug')) params.set('debug', '1');
if (flag('fallback')) params.set('fallback', '1');
const capture = join(ROOT, 'vendor', 'cinecode', 'capture.mjs');
const captureFlags = process.env.CAPTURE_FLAGS?.trim() ? ['--flags', process.env.CAPTURE_FLAGS.trim()] : [];
const crf = mode === 'final' ? '17' : '23', maxrate = mode === 'final' ? '10M' : '4M';
const run = (cmd, args, quiet) => { if (!quiet) log(`> ${cmd} ${args.join(' ')}`); return spawnSync(cmd, args, { stdio: quiet ? 'ignore' : 'inherit' }).status; };
// capture run that keeps stderr (echoed) so a player error ("missing export/<set>.glb", a missing camera, a slid camera clip) can be recorded on the shot
const runCapture = (args) => {
  log(`> node ${args.join(' ')}`);
  const r = spawnSync('node', args, { stdio: ['ignore', 'inherit', 'pipe'], encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.stderr) process.stderr.write(r.stderr);
  const miss = /missing (?:export\/\S+\.glb|node CAM_\S+ in export\/\S+\.glb|hdri \S+|lut \S+)|CAM_\S+ keyed from 0, expected frame_start \d+ \(re-export with slide_to_zero off\)/.exec(r.stderr || '');
  return { status: r.status, error: miss ? miss[0] : null };
};

// same encode settings as capture.mjs --video (H.264, BT.709 tags), from a numbered PNG sequence
function encodeFrames(dir, startNumber, count, out, scaleTo, pattern = '%06d.png') {
  const vf = (scaleTo ? `scale=${scaleTo[0]}:${scaleTo[1]}:flags=lanczos,` : '') + 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,' +
    'setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv';
  mkdirSync(dirname(out), { recursive: true });
  const tmp = out.replace(/\.mp4$/, '.part.mp4');
  const st = run('ffmpeg', ['-hide_banner', '-nostdin', '-loglevel', 'error', '-y', '-framerate', String(m.fps), '-start_number', String(startNumber),
    '-i', join(dir, pattern), '-frames:v', String(count), '-vf', vf, '-c:v', 'libx264', '-preset', 'slow', '-crf', crf, '-g', String(m.fps * 2),
    '-maxrate', maxrate, '-bufsize', maxrate.replace(/^\d+/, (n) => String(2 * n)), '-movflags', '+faststart', tmp], true);
  if (st !== 0) { rmSync(tmp, { force: true }); return false; }
  renameSync(tmp, out); return true;
}

function record(id, fn) {            // read-modify-write the manifest so an interrupted run keeps everything finished so far
  const cur = loadManifest(filmDir), sh = cur.shots.find((s) => s.id === id);
  fn(sh, cur); saveManifest(filmDir, cur);
}

let verified = false;
const summary = { rendered: [], skipped: [], failed: [], needs_blender: [] };
// stage bookkeeping: a draft render opens the shots stage but never reopens a finished one (a rerun goes through
// `manifest reset --from shots`); a final render belongs to the final stage, after the final_cut gate.
if (mode === 'final') touchStage(m, 'final', { status: 'in_progress' });
else if (m.stages.shots?.status !== 'done') touchStage(m, 'shots', { status: 'in_progress' });
saveManifest(filmDir, m);

for (const shot of m.shots) {
  if (wanted && !wanted.includes(shot.id)) continue;
  const clipRec = shot.clips?.[mode], clipFile = clipPath(filmDir, mode, shot.id);
  const fresh = clipRec?.status === 'rendered' && existsSync(join(filmDir, clipRec.path)) && (shot.renderer === 'blender' || (clipRec.variant || '') === variant);
  if (fresh && !flag('force')) { log(`[${shot.id}] skip: ${mode} clip up to date (${clipRec.path})`); summary.skipped.push(shot.id); continue; }

  if (shot.renderer === 'blender') {
    const n = shot.end - shot.start, hero = heroInfo(filmDir, shot.id, shot.start, shot.end);
    if (!hero) { log(`[${shot.id}] needs blender-build hero step: no hero frames in render/hero/${shot.id}/ (expect ${shot.start}..${shot.end - 1} as 0096.png or 000096.png); left planned`); summary.needs_blender.push(shot.id); continue; }
    if (hero.missing.length) {
      log(`[${shot.id}] hero frames incomplete in render/hero/${shot.id}/: missing frame(s) ${hero.missing.join(', ')} (${hero.missing.length} of ${n}); not adopted`);
      summary.needs_blender.push(shot.id); continue;
    }
    log(`[${shot.id}] encoding ${n} hero frames (${hero.pattern} from ${shot.start})`);
    if (!encodeFrames(hero.dir, shot.start, n, clipFile, [W, H], hero.pattern)) { log(`[${shot.id}] FAILED encoding hero frames`); summary.failed.push(shot.id); continue; }
    record(shot.id, (s, cur) => { s.clips[mode] = { path: `render/clips/${mode}/${shot.id}.mp4`, hash: clipHash(s.inputs_hash, mode, cur, '', s.dialogue_hash), variant: '', status: 'rendered', frames: n, rendered_at: now() }; s.status = 'rendered'; s.error = null; });
    log(`[${shot.id}] adopted hero clip -> render/clips/${mode}/${shot.id}.mp4`); summary.rendered.push(shot.id); continue;
  }

  if ((mode === 'final' || flag('verify')) && !verified) {
    if (run('node', [capture, '--url', player, '--params', params.toString(), '--verify', ...captureFlags]) !== 0) { console.error('determinism check failed; not rendering'); process.exit(1); }
    verified = true;
  }
  const dir = join(filmDir, 'render', 'frames', mode, shot.id), n = shot.end - shot.start;
  const have = existsSync(dir) ? readdirSync(dir).filter((f) => /^\d{6}\.png$/.test(f)).length : 0;
  log(`[${shot.id}] render ${mode} frames ${shot.start}-${shot.end - 1} (${n} frames, ${have} already on disk)`);
  const args = [capture, '--url', player, '--params', params.toString(), '--out', dir, '--start', String(shot.start), '--end', String(shot.end - 1), '--workers', val('workers') ?? '1', ...captureFlags];
  if (flag('force')) args.push('--fresh');
  const t0 = Date.now();
  const cap = runCapture(args);
  const ok = cap.status === 0 && readdirSync(dir).filter((f) => /^\d{6}\.png$/.test(f)).length >= n && encodeFrames(dir, shot.start, n, clipFile, null);
  if (!ok) {
    log(`[${shot.id}] FAILED${cap.error ? ': ' + cap.error : ''} (frames kept for resume)`); summary.failed.push(shot.id);
    record(shot.id, (s) => { s.status = 'failed'; s.error = cap.error ? `${mode}: ${cap.error}` : `${mode} render failed ${now()}`; }); continue;
  }
  record(shot.id, (s, cur) => {
    s.clips[mode] = { path: `render/clips/${mode}/${shot.id}.mp4`, hash: clipHash(s.inputs_hash, mode, cur, variant, s.dialogue_hash), variant, status: 'rendered', frames: n, rendered_at: now() };
    s.status = 'rendered'; s.error = null;
  });
  if (!flag('keep-frames')) rmSync(dir, { recursive: true, force: true });
  log(`[${shot.id}] done in ${((Date.now() - t0) / 1000).toFixed(1)} s -> render/clips/${mode}/${shot.id}.mp4`);
  summary.rendered.push(shot.id);
}

const final = loadManifest(filmDir); syncManifest(filmDir, final); saveManifest(filmDir, final);
log(`summary: rendered=[${summary.rendered}] skipped=[${summary.skipped}] failed=[${summary.failed}] needs_blender=[${summary.needs_blender}]`);
log(`${mode === "final" ? "final" : "shots"} stage: ${final.stages[mode === "final" ? "final" : "shots"].status}. Next: node tools/compose.mjs ${filmArg} --${mode}`);
process.exit(summary.failed.length ? 1 : 0);
