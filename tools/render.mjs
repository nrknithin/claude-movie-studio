#!/usr/bin/env node
// Per-shot, resumable render. Each shot that is not up to date is rendered to films/<t>/render/clips/<mode>/<shot>.mp4
// and recorded in films/<t>/production-manifest.json. Joining the clips (+ audio, titles, transitions) is tools/compose.mjs.
//
//   node tools/render.mjs films/<t> --draft|--final [--shots S01,S03] [--force] [--workers N] [--verify] [--debug] [--fallback]
//                         [--keep-frames] [--ignore-gate] [--cut full|reels]
//
//   --cut <id>: render that cut's shots (direction/cuts.json from tools/cut_plan.mjs) at the cut's aspect into
//   render/clips/<mode>/<cut>/<shot>.mp4, recorded per shot in manifest shots[].cut_clips.<cut>.<mode>. The cut id, aspect, size
//   and camera rule are in the clip hash, so cuts resume independently; a cut is never made by cropping another cut's clips.
//   The player is unchanged: the cut renders from a derived view of the film in render/cuts/<cut>/ (shots.json with the cut's
//   size and shots; set glbs with the cameras re-aimed for the aspect by tools/lib/reframe.mjs, report in reframe.json).
//   The view also holds a copy of what the look needs (direction/look.json, direction/sets.json, film-relative LUT files, the
//   sets' HDRI files), so a cut is rendered with the same look.json grade, post effects and HDRI light as the full film,
//   and of what the character models need (export/characters/<slug>.glb of the cut's shots, direction/lipsync.json), so a
//   cut shows the same models, motion and lip sync. A 9:16 camera whose subject is a character model is re-aimed at the
//   model where it stands or walks in each frame (its MARK_ nodes), not at a CHR_ node.
//   Without --cut (or with --cut full) the full cut is rendered exactly as before, into render/clips/<mode>/<shot>.mp4; a film
//   with reel-only shots renders its full cut from a view that leaves those shots out (same pixels, same hashes).
//   Director gate: exits 1 before touching anything while manifest reviews.director.status is not "approved"
//   (--ignore-gate for fixtures and debugging; its clips are recorded like any other).
//   draft: half size, crf 23, maxrate 4M          final: full size, crf 17, runs capture --verify first
//   A shot is skipped when manifest clip hash == H(shot.inputs_hash, mode, size) and the clip file exists.
//   Partial frames of an interrupted shot stay in render/frames/<mode>/<shot>/ and capture resumes them.
//   Missing items: without --fallback a shot whose export/<set>.glb or CAM_<id> node is missing is marked failed with that
//   error, the run continues with the next shot and exits 1 at the end. A shot whose glb has no CAM_<id> but whose shots.json
//   camera block has position + target is rendered with that camera; the log says `[<shot>] camera: shots.json` (else `camera: glb`).
//   Lights and animated pieces listed for the set in direction/sets.json (lights[], animations[]) are added by the player. --fallback fills only what is missing (placeholder
//   set, derived camera, labelled CHR_/PROP_ placeholders) and keeps every glb that exists; its clips carry variant "fallback".
//   renderer=blender shots are not rendered here: a complete PNG frame set in render/hero/<shot>/ named by absolute frame
//   number (4-6 digits, e.g. 0096.png or 000096.png, frames start..end-1) is encoded to render/clips/<mode>/<shot>.mp4;
//   an incomplete set is reported with its missing frame numbers and not adopted; otherwise the shot stays `planned`.
//   node tools/render.mjs films/<t> --check-exposure [--draft|--final] [--fallback] [--json] [--cut full|reels]
//   Exposure check (no clips, no manifest write, no director gate): renders the middle frame of every set (the median
//   frame of the frames its shots cover) through the full look (after post-processing), counts the pixels with any of
//   R, G, B >= 254 and exits 1 when a set has more than 5 % of them: "exposure <set>: frame <f> (<shot>) clipped <p> %".
//   Typical cause: a glb whose lights are still in Blender's watt-based glTF units (node tools/glb_lights.mjs films/<t>).
//   Default size: draft. Run after each set glb export and after changing look.json or an hdri.
//   A film with cuts is checked through the cut's view: by default the full cut (reel-only shots left out), with --cut reels
//   the reels cut at its own size and re-aimed cameras.
// Look: the player applies direction/look.json (tools/look.mjs) and the sets.json hdri; both are part of inputs_hash.
// The page is render/player.html opened from file:// by vendor/cinecode/capture.mjs; three.js comes from node_modules.
// Env CAPTURE_FLAGS: extra Chrome flags passed to capture --flags (e.g. "--enable-unsafe-swiftshader" for software WebGL in a
//   GPU-less Linux container). Flags change how pixels are produced, not the shot inputs, so they are not part of any hash.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { renderSource } from './lib/render_source.mjs';
import { MODES, ROOT, clipHash, clipPath, defaultManifest, hashOf, heroInfo, loadManifest, manifestPath, modeSize, now, saveManifest, syncManifest, touchStage, variantOf } from './lib/manifest_lib.mjs';
import { copyFileSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { cutClipHash, cutClipRel, cutShotIds, cutSize, getCut, inCut, usesCuts } from './lib/cuts.mjs';
import { reframeGlb } from './lib/reframe.mjs';
import { CLIP_LEVEL, CLIP_LIMIT } from './lib/look.mjs';
import { actionItems, charEntries, charGlbRel } from './lib/characters.mjs';
import { cameraSource } from './lib/sets_lib.mjs';

const argv = process.argv.slice(2);
const flag = (n) => argv.includes(`--${n}`);
const val = (n) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : undefined; };
const filmArg = argv.find((a, i) => !a.startsWith('--') && !['--workers', '--shots', '--cut'].includes(argv[i - 1]));
const mode = flag('final') ? 'final' : flag('draft') ? 'draft' : flag('check-exposure') ? 'draft' : null;
if (!filmArg || !mode) {
  console.error('usage: node tools/render.mjs films/<title> --draft|--final [--shots S01,S03] [--force] [--workers N] [--verify] [--debug] [--fallback] [--keep-frames] [--ignore-gate] [--cut full|reels]\n'
    + '       node tools/render.mjs films/<title> --check-exposure [--draft|--final] [--fallback] [--json] [--cut full|reels]');
  process.exit(2);
}
const filmDir = resolve(filmArg);
if (!existsSync(join(filmDir, 'direction', 'shots.json'))) { console.error(`missing ${join(filmDir, 'direction', 'shots.json')}`); process.exit(2); }
const log = (s) => console.log(s);

// cut: null = the full cut on the legacy paths. A cut other than full has its own size, shots, clip folder and clip records.
const cutId = val('cut') && val('cut') !== 'full' ? val('cut') : null;
if (flag('cut') && !val('cut')) { console.error('--cut needs a cut id (full|reels)'); process.exit(2); }
// Exposure previews also need canon checks before they launch a browser.
if (flag('check-exposure') && existsSync(manifestPath(filmDir))) loadManifest(filmDir);
const filmJson = JSON.parse(readFileSync(join(filmDir, 'direction', 'shots.json'), 'utf8'));
if (existsSync(join(filmDir,'direction/performance.json')) || filmJson.shots.some(s=>s.performance)) {
  const {checkPerformance} = await import('./lib/performance.mjs');
  checkPerformance(filmDir,filmJson);
}
let cut = null;
if (cutId) { try { cut = getCut(filmDir, cutId); } catch (e) { console.error(e.message); process.exit(2); } }
const cutIds = cut ? new Set(cutShotIds(cut)) : usesCuts(filmJson) ? new Set(filmJson.shots.filter((s) => inCut(s, 'full')).map((s) => String(s.id))) : null;

// view: the film as the player sees it for this cut (only when the film uses cuts). Derived files live under render/cuts/<cut>/:
// shots.json with the cut's size and shots, the set glbs (cameras re-aimed for the cut's aspect) and a copy of everything the
// look needs (direction/look.json, direction/sets.json, film-relative LUT files, the sets' HDRI files) and the character models
// need (export/characters/<slug>.glb, direction/lipsync.json) at the same relative paths.
function readJson(f) { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } }
function mirror(viewDir, rel) {   // copy a film-relative file into the view (only when it changed); a file the film lacks is removed, so the player reports it missing as for the film
  if (rel.startsWith('/') || /^[A-Za-z]:/.test(rel) || rel.split(/[\\/]/).includes('..')) return;
  const src = join(filmDir, rel), dst = join(viewDir, rel);
  if (!existsSync(src)) { rmSync(dst, { force: true }); return; }
  const a = statSync(src), b = existsSync(dst) ? statSync(dst) : null;
  if (b && b.size === a.size && b.mtimeMs >= a.mtimeMs) return;
  mkdirSync(dirname(dst), { recursive: true }); copyFileSync(src, dst);
}
// A cut camera whose subject is a character model (cuts.json cameras.<shot>.subject_character, tools/cut_plan.mjs): the
// model is not a node of the set glb, it stands on the set's MARK_ nodes and may walk between them. The track gives the
// re-aim the same path the player walks it on (render/player.mjs updateCharacters): start mark, then every `to` move.
function subjectTrack(shot, cam) {
  if (!cam.subject_character) return null;
  const e = charEntries(shot).find((x) => x.name === cam.subject_character);
  if (!e) return null;
  return { label: `${e.name} (character model)`, at: e.at, moves: actionItems(e, shot).filter((i) => i.to).map((i) => ({ to: i.to, start: i.start ?? shot.start, end: i.move_end })) };
}
function buildView(quiet = false) {
  if (!cutIds) return filmDir;
  const viewDir = join(filmDir, 'render', 'cuts', cut ? cut.id : 'full');
  mkdirSync(join(viewDir, 'direction'), { recursive: true }); mkdirSync(join(viewDir, 'export'), { recursive: true });
  const vShots = filmJson.shots.filter((s) => cutIds.has(String(s.id)));
  const view = { ...filmJson, shots: vShots.map((s) => ({ ...s })), ...(cut ? { width: cut.width, height: cut.height } : {}) };
  const report = [];
  for (const setName of new Set(vShots.map((s) => s.set))) {
    const srcGlb = join(filmDir, 'export', `${setName}.glb`), dst = join(viewDir, 'export', `${setName}.glb`);
    if (!existsSync(srcGlb)) { rmSync(dst, { force: true }); continue; }
    if (!cut) { copyFileSync(srcGlb, dst); continue; }
    try {
      const r = reframeGlb(readFileSync(srcGlb), { fps: filmJson.fps || 24, aspect: cut.width / cut.height, srcAspect: (filmJson.width || 16) / (filmJson.height || 9),
        shots: vShots.filter((s) => s.set === setName).map((s) => { const c = cut.cameras?.[s.id] || {}; return { id: String(s.id), start: s.start, end: s.end, subject: c.subject || null, track: subjectTrack(s, c), camera: c, from: c.from || null, plan: s.camera || null }; }) });
      writeFileSync(dst, r.buf); report.push(...r.report.map((x) => ({ set: setName, ...x })));
      // a shot filmed from the shot plan (a set glb without camera nodes): the view's shots.json carries the re-aimed camera block
      for (const x of r.report) if (x.plan_camera) { const vs = view.shots.find((s) => String(s.id) === String(x.shot)); if (vs) vs.camera = { ...vs.camera, ...x.plan_camera }; }
    } catch (e) { console.error(`cut ${cut.id}: cannot re-aim the cameras of export/${setName}.glb (${e.message}); using it as exported`); copyFileSync(srcGlb, dst); report.push({ set: setName, shot: null, note: `not re-aimed: ${e.message}` }); }
  }
  writeFileSync(join(viewDir, 'direction', 'shots.json'), JSON.stringify(view, null, 2) + '\n');
  // the look travels with the view: the player reads look.json, sets.json, film-relative LUTs and the sets' HDRIs from the
  // folder it is given, so a cut gets the same grade, post effects and image-based light as the full film
  const lookJ = readJson(join(filmDir, 'direction', 'look.json')), setsJ = readJson(join(filmDir, 'direction', 'sets.json'));
  const lutNames = [lookJ?.film, ...Object.values(lookJ?.scenes || {}), filmJson.look_params, ...vShots.map((s) => s.look_params)].map((l) => l?.grade?.lut).filter((n) => typeof n === 'string' && /[/.]/.test(n));
  const hdris = [...new Set(vShots.map((s) => s.set))].map((n) => setsJ?.sets?.[n]?.hdri).filter((h) => typeof h === 'string' && h);
  // so do the character models: the player loads export/characters/<slug>.glb and direction/lipsync.json from the folder it
  // is given (motion clips come from the repo's assets/library/motions/, not from the film), so a cut shows the same
  // models, in the same poses and with the same lip sync as the full film
  const charGlbs = vShots.flatMap((s) => charEntries(s).map((e) => charGlbRel(e.name)));
  for (const rel of new Set(['direction/look.json', 'direction/sets.json', ...lutNames, ...hdris, ...charGlbs, ...(charGlbs.length ? ['direction/lipsync.json'] : [])])) mirror(viewDir, rel);
  if (cut) {
    writeFileSync(join(viewDir, 'reframe.json'), JSON.stringify({ cut: cut.id, aspect: cut.aspect, keep: 'centre third', shots: report }, null, 2) + '\n');
    if (!quiet) for (const x of report) if (x.shot) log(`[${x.shot}] ${cut.id} camera: ${x.mode}${x.subject ? ` on ${x.subject}` : ''}, yaw ${x.yaw_deg[0]}..${x.yaw_deg[1]} deg${x.ndc_before != null ? `, subject |x| ${x.ndc_before} -> ${x.ndc_after}` : ''}${x.note ? ` (${x.note})` : ''}`);
  }
  return viewDir;
}

// exposure check: one frame per set, read-only, exits here
if (flag('check-exposure')) {
  // a film with cuts is checked through the cut's view (default: the full cut without its reel-only shots; --cut reels: the reel cameras and size)
  const film = { ...filmJson, shots: cutIds ? filmJson.shots.filter((s) => cutIds.has(String(s.id))) : filmJson.shots };
  const [W, H] = cut ? cutSize(cut, mode) : modeSize({ width: film.width || 1920, height: film.height || 1080 }, mode);
  const viewDir = buildView(true);
  const picks = [...new Set(film.shots.map((s) => s.set))].map((set) => {
    const frames = film.shots.filter((s) => s.set === set).flatMap((s) => Array.from({ length: s.end - s.start }, (_, i) => s.start + i)).sort((a, b) => a - b);
    const frame = frames[Math.floor(frames.length / 2)];
    return { set, frame, shot: film.shots.find((s) => frame >= s.start && frame < s.end).id };
  });
  const {player,film:sourceFilm} = await renderSource(viewDir), out = join(filmDir, 'render', 'tmp', 'exposure');
  const params = new URLSearchParams({ film: sourceFilm, w: String(W), h: String(H), mode });
  if (flag('fallback')) params.set('fallback', '1');
  rmSync(out, { recursive: true, force: true });
  const results = [];
  for (const p of picks) {   // one capture per set, so a broken set does not hide the others
    const dir = join(out, p.set);
    const r = spawnSync('node', [join(ROOT, 'vendor', 'cinecode', 'capture.mjs'), '--url', player, '--params', params.toString(), '--out', dir, '--frames', String(p.frame),
      ...(process.env.CAPTURE_FLAGS?.trim() ? ['--flags', process.env.CAPTURE_FLAGS.trim()] : [])], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    const png = existsSync(dir) ? readdirSync(dir).find((f) => f.endsWith('.png')) : null;
    if (r.status !== 0 || !png) { results.push({ ...p, ok: false, error: (/missing (?:export\/\S+\.glb|node (?:CAM|MARK)_\S+ in export\/\S+\.glb|hdri \S+|lut \S+)|missing motion clip \"[^\"]+\"/.exec(r.stderr || '') || [`capture failed (exit ${r.status})`])[0] }); continue; }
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
  if (flag('json')) console.log(JSON.stringify({ film: filmArg, mode, ...(cut ? { cut: cut.id } : {}), size: [W, H], limit: CLIP_LIMIT, ok: !bad.length, sets: results }, null, 2));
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
if (m.canon && m.reviews.director.status !== 'approved' && !flag('ignore-gate')) {
  console.error('Canon inputs changed. Review the updated shot plan before rendering.');
  process.exit(1);
}

const [W, H] = cut ? cutSize(cut, mode) : modeSize(m, mode);
const clipRel = (id) => (cut ? cutClipRel(cut.id, mode, id) : `render/clips/${mode}/${id}.mp4`);
const clipRecOf = (sh) => (cut ? sh.cut_clips?.[cut.id]?.[mode] : sh.clips?.[mode]);
const hashFor = (s, cur, v) => (cut ? cutClipHash(s.inputs_hash, cut, mode, cut.cameras?.[s.id] || null, v, s.dialogue_hash) : clipHash(s.inputs_hash, mode, cur, v, s.dialogue_hash));
const setClip = (s, rec) => { if (cut) ((s.cut_clips ||= {})[cut.id] ||= {})[mode] = rec; else s.clips[mode] = rec; };

const viewDir = buildView();
const filmShots = filmJson.shots || [];
const variant = variantOf({ debug: flag('debug'), fallback: flag('fallback') });   // folded into the clip hash: burn-in/placeholder clips are not "up to date" for a normal render
const wanted = val('shots') ? val('shots').split(',').map((s) => s.trim()) : null;
if (wanted) for (const id of wanted) if (!m.shots.some((s) => s.id === id)) { console.error(`unknown shot ${id}`); process.exit(2); }

const {player,film:sourceFilm} = await renderSource(viewDir);
const params = new URLSearchParams({ film: sourceFilm, w: String(W), h: String(H), mode });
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
  const miss = /missing (?:export\/\S+\.glb|node (?:CAM|MARK)_\S+ in export\/\S+\.glb|hdri \S+|lut \S+)|missing motion clip \"[^\"]+\"|CAM_\S+ keyed from 0, expected frame_start \d+ \(re-export with slide_to_zero off\)|sets\.json animation node \S+ is not in export\/\S+\.glb/.exec(r.stderr || '');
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
if (mode === 'final') { if (!cut || m.stages.final?.status !== 'done') touchStage(m, 'final', { status: 'in_progress' }); }   // a cut added later never reopens a finished final stage
else if (m.stages.shots?.status !== 'done') touchStage(m, 'shots', { status: 'in_progress' });
saveManifest(filmDir, m);

for (const shot of m.shots) {
  if (wanted && !wanted.includes(shot.id)) continue;
  if (cutIds && !cutIds.has(shot.id)) continue;                       // not in this cut
  const clipRec = clipRecOf(shot), clipFile = cut ? join(filmDir, clipRel(shot.id)) : clipPath(filmDir, mode, shot.id);
  const fresh = clipRec?.status === 'rendered' && existsSync(join(filmDir, clipRec.path)) && (shot.renderer === 'blender' || (clipRec.variant || '') === variant);
  if (fresh && !flag('force')) { log(`[${shot.id}] skip: ${mode} clip up to date (${clipRec.path})`); summary.skipped.push(shot.id); continue; }

  if (shot.renderer === 'blender' && cut) { log(`[${shot.id}] renderer=blender: hero frames are 16:9 only; set this shot's renderer to three for the ${cut.id} cut, or leave it out of the cut`); summary.needs_blender.push(shot.id); continue; }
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
  const dir = join(filmDir, 'render', 'frames', mode, ...(cut ? [cut.id] : []), shot.id, ...(m.canon ? [shot.inputs_hash] : [])), n = shot.end - shot.start;
  const have = existsSync(dir) ? readdirSync(dir).filter((f) => /^\d{6}\.png$/.test(f)).length : 0;
  log(`[${shot.id}] render ${mode} frames ${shot.start}-${shot.end - 1} (${n} frames, ${have} already on disk)`);
  // character models of this shot: where each stands, which clips it plays, whether its model is there
  const src = filmShots.find((s) => s.id === shot.id);
  // where the camera comes from: the glb (CAM_<id>, in a cut the re-aimed copy in the view) or, for a set without cameras (Sculta), the shots.json camera block
  const camSrc = src ? cameraSource(src, join(viewDir, 'export', `${shot.set}.glb`)) : 'glb';
  log(`[${shot.id}] camera: ${camSrc === 'missing' ? (flag('fallback') ? 'derived (fallback)' : 'missing') : camSrc}`);
  for (const e of charEntries(src || {})) log(`[${shot.id}] character ${e.name} at ${e.at}: ${actionItems(e, src).map((i) => `clip ${i.clip}${i.to ? ` to ${i.to}` : ''} from frame ${i.start}`).join(', ') || 'no clip (rest pose)'}`
    + `${e.line ? `, speaks ${e.line}` : ''}${existsSync(join(filmDir, charGlbRel(e.name))) ? '' : ` (no ${charGlbRel(e.name)}: placeholder)`}`);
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
    setClip(s, { path: clipRel(shot.id), hash: hashFor(s, cur, variant), variant, status: 'rendered', frames: n, rendered_at: now() });
    if (!cut || !(s.cuts || ['full']).includes('full')) s.status = 'rendered';
    s.error = null;
  });
  if (!flag('keep-frames')) rmSync(dir, { recursive: true, force: true });
  log(`[${shot.id}] done in ${((Date.now() - t0) / 1000).toFixed(1)} s -> ${clipRel(shot.id)}`);
  summary.rendered.push(shot.id);
}

const final = loadManifest(filmDir); syncManifest(filmDir, final); saveManifest(filmDir, final);
log(`summary: rendered=[${summary.rendered}] skipped=[${summary.skipped}] failed=[${summary.failed}] needs_blender=[${summary.needs_blender}]`);
log(`${mode === "final" ? "final" : "shots"} stage: ${final.stages[mode === "final" ? "final" : "shots"].status}. Next: node tools/compose.mjs ${filmArg} --${mode}${cut ? ` --cut ${cut.id}` : ''}`);
process.exit(summary.failed.length ? 1 : 0);
