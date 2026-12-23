#!/usr/bin/env node
// publish_prep.mjs - publish prep after the final stage: one delivery encode per platform, a cover per part picked from a real
// frame, and caption text with an AI label. Nothing is posted, uploaded or scheduled; no network, no account. Zero dependencies
// (ffmpeg + ffprobe on PATH).
//
//   node tools/publish_prep.mjs films/<title> [--platforms instagram-reels,youtube-shorts,tiktok,film-16x9]
//        [--parts 1,2] [--preset <x264 preset>] [--force] [--allow-mock] [--ignore-gate] [--dry-run] [--json]
//
// Input: the FINAL files only (manifest outputs.reels[] = the 9:16 parts, outputs.final = the 16:9 film).
// Output (films/<title>/publish/):
//   <platform>/<id>-part-NN.mp4 + .txt     delivery encode + caption text of one part (film-16x9: <id>.mp4 + .txt, title + description)
//   covers/<id>-part-NN.jpg (+ <id>-film.jpg)   a real frame of the final, picked by the rule below
//   credits-part-NN.txt                    the sound/asset credits when a caption cannot hold them
//   publish.json                           ledger: sources + hashes, encodes with their checks, covers with the chosen timestamp, warnings
//   CHECKLIST.md                           what to do by hand on each platform (the platform's own AI label, the cover, the post)
//   Heavy files (*.mp4, covers/) are git-ignored; the text files may be tracked.
// Encode (named constants below, one place): x264 CRF 16, preset medium, yuv420p, BT.709 tags, faststart, AAC 48 kHz (the final's
// audio is copied when it already is AAC 48 kHz). The frame size is the platform's; a source of another aspect is refused.
// Each encode is checked after writing: h264 / yuv420p / bt709, size, fps (capped per platform), duration within DUR_TOL_S of the
// source, moov atom before mdat (faststart). A failed check exits 1.
// Cover rule (deterministic, no randomness): candidate frames = every COVER_STEP_FRAMES-th frame (about 0.25 s) from frame 0 to
// the first third of the part, read as a COVER_W x COVER_H grey image; a candidate is "not dark" when its mean luma >= COVER_MIN_LUMA
// (0-255); the cover is the not-dark candidate with the highest sharpness (mean absolute gradient), the earliest on a tie; when no
// frame is bright enough the brightest one is taken and a warning says so. The frame is extracted at full size from the final;
// its timestamp, luma and sharpness are written to publish.json.
// Caption text: title (+ "Part N of M"), the part's big question (and, except for the last part, its rehook as the teaser) from
// plot/reel-split.md, an AI label that states the film is AI-generated, and the credit lines of every sound, music, character model,
// animation and asset used (tools/lib/credits.mjs; a used item without credit text stops the run). Hashtags, calls to action,
// scheduling, Auto DM and analytics are not made.
// Gates (as compose --final): exits 1 while reviews.final_cut is not approved (the cut's own approval counts), --ignore-gate for fixtures;
// exits 1 on mock voice lines unless --allow-mock (e2e only).
// Resumable: an encode or cover whose inputs hash (source bytes + parameters) is unchanged is kept; --force redoes everything.
// Exit: 0 ok, 1 a check or gate failed, 2 usage, 3 ffmpeg missing.
import { requireCrew } from './lib/crew.mjs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { loadManifest, now } from './lib/manifest_lib.mjs';
import { buildCredits } from './lib/credits.mjs';
import { parseReelSplit, pad2 } from './lib/cuts.mjs';
import { languagesOf } from './lib/lang.mjs';

// ---- named constants (design.md decision table) -------------------------------------------------------------------------
export const CRF = 16, PRESET = 'medium', DUR_TOL_S = 0.15, AUDIO_BITRATE = '192k', AUDIO_RATE = 48000;
export const COVER_STEP_FRAMES = 8, COVER_W = 90, COVER_H = 160, COVER_MIN_LUMA = 35, COVER_WINDOW = 1 / 3, COVER_JPEG_Q = 2;
export const CREDIT_SECTIONS = ['SOUND', 'MUSIC', 'CHARACTER MODELS', 'ANIMATION', 'ASSETS'];
export const AI_LABEL = 'AI-generated film: the pictures were rendered from AI-assisted 3D scenes and the voices were synthesised by an AI voice model. No real people were filmed or recorded.';
// the platform table: size = delivery frame size (null = keep the source size), max_fps, max_s (a longer part only warns), caption_max
// (characters), title_max. `source` is which final feeds it: parts (outputs.reels[]) or film (outputs.final).
export const PLATFORMS = {
  'instagram-reels': { label: 'Instagram Reels', source: 'parts', aspect: '9:16', size: [1080, 1920], max_fps: 30, max_s: 90, caption_max: 2200, ai_label: 'switch on "AI info" (the AI label) in the Reels advanced settings' },
  'youtube-shorts': { label: 'YouTube Shorts', source: 'parts', aspect: '9:16', size: [1080, 1920], max_fps: 60, max_s: 180, caption_max: 5000, title_max: 100, ai_label: 'answer "Yes" to altered or synthetic content in the upload details' },
  'tiktok': { label: 'TikTok', source: 'parts', aspect: '9:16', size: [1080, 1920], max_fps: 60, max_s: 600, caption_max: 2200, ai_label: 'switch on "AI-generated content" in the post settings' },
  'film-16x9': { label: 'The 16:9 film (YouTube or a site)', source: 'film', aspect: '16:9', size: null, max_fps: 60, max_s: 43200, caption_max: 5000, title_max: 100, ai_label: 'answer "Yes" to altered or synthetic content in the upload details' },
};

const argv = process.argv.slice(2);
const flag = (n) => argv.includes(`--${n}`);
const val = (n) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : undefined; };
const VALUE_FLAGS = ['--platforms', '--parts', '--preset'];
const usage = () => { console.error('usage: node tools/publish_prep.mjs films/<title> [--platforms ' + Object.keys(PLATFORMS).join(',') + '] [--parts 1,2] [--preset <x264 preset>] [--force] [--allow-mock] [--ignore-gate] [--dry-run] [--json]'); process.exit(2); };
if (argv.some((a, i) => a.startsWith('--') && !['--platforms', '--parts', '--preset', '--force', '--allow-mock', '--ignore-gate', '--dry-run', '--json'].includes(a))) usage();
const filmArg = argv.find((a, i) => !a.startsWith('--') && !VALUE_FLAGS.includes(argv[i - 1]));
if (!filmArg) usage();
for (const f of VALUE_FLAGS) if (flag(f.slice(2)) && !val(f.slice(2))) { console.error(`publish_prep: ${f} needs a value`); process.exit(2); }
const wantPlatforms = val('platforms') ? val('platforms').split(',').map((s) => s.trim()).filter(Boolean) : Object.keys(PLATFORMS);
const badP = wantPlatforms.filter((p) => !PLATFORMS[p]);
if (badP.length) { console.error(`publish_prep: unknown platform ${badP.join(', ')} (known: ${Object.keys(PLATFORMS).join(', ')})`); process.exit(2); }
const wantParts = val('parts') ? val('parts').split(',').map((s) => Number(s)) : null;
if (wantParts && wantParts.some((n) => !Number.isInteger(n) || n < 1)) { console.error('publish_prep: --parts takes part numbers, e.g. 1,2'); process.exit(2); }
const preset = val('preset') || PRESET;
if (!/^(ultrafast|superfast|veryfast|faster|fast|medium|slow|slower|veryslow)$/.test(preset)) { console.error(`publish_prep: unknown x264 preset ${preset}`); process.exit(2); }
for (const t of ['ffmpeg', 'ffprobe']) if (spawnSync(t, ['-version'], { encoding: 'utf8' }).status !== 0) { console.error(`publish_prep: ${t} not found on PATH`); process.exit(3); }

const filmDir = resolve(filmArg);
const m = loadManifest(filmDir);
requireCrew(filmDir);
const id = basename(filmDir);
const FORCE = flag('force'), DRY = flag('dry-run'), JSONOUT = flag('json');
const fail = (msg) => { console.error(`publish_prep: ${msg}`); process.exit(1); };
const warnings = [];
const warn = (msg) => { warnings.push(msg); if (!JSONOUT) console.warn(`warn  ${msg}`); };
const say = (msg) => { if (!JSONOUT) console.log(msg); };

// ---- gates ----------------------------------------------------------------------------------------------------------------
const fc = m.reviews?.final_cut;
const approved = (cut) => fc?.status === 'approved' || fc?.cuts?.[cut] === 'approved';
if (!flag('ignore-gate')) for (const [src, cut] of [['parts', 'reels'], ['film', 'full']]) {
  if (wantPlatforms.some((p) => PLATFORMS[p].source === src) && !approved(cut) && (src === 'parts' ? (m.outputs?.reels || []).length : m.outputs?.final)) fail(`final_cut gate is ${fc?.status ?? 'pending'}${src === 'parts' ? ' (and reviews.final_cut.cuts.reels is not approved)' : ''}; approve the final cut first or pass --ignore-gate`);
}
const mocks = (m.audio?.dialogue || []).filter((d) => d.mock);
if (mocks.length && !flag('allow-mock')) fail(`${mocks.length} mock voice line(s) (${mocks.map((d) => `${d.shot} ${d.cue}`).join(', ')}); a delivery of mock voices is refused, or pass --allow-mock (e2e only)`);
const qaFail = (m.audio?.dialogue || []).filter((d) => d.qa === 'fail');
if (qaFail.length) fail(`${qaFail.length} dialogue line(s) failed voice QA (${qaFail.map((d) => `${d.shot} ${d.cue}`).join(', ')}); fix them before publishing`);

// ---- sources --------------------------------------------------------------------------------------------------------------
const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const fileSha = (f) => sha(readFileSync(f));
const probe = (f) => {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=index,codec_type,codec_name,width,height,pix_fmt,color_space,color_primaries,color_transfer,r_frame_rate,sample_rate,channels:format=duration', '-of', 'json', f], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`ffprobe failed on ${f}: ${r.stderr.trim()}`);
  const j = JSON.parse(r.stdout), v = j.streams.find((s) => s.codec_type === 'video'), a = j.streams.find((s) => s.codec_type === 'audio');
  const [n, d] = String(v?.r_frame_rate || '0/1').split('/').map(Number);
  return { v, a, fps: d ? n / d : 0, dur: Number(j.format?.duration), w: v?.width, h: v?.height };
};
const sources = { parts: [], film: null };
for (const r of m.outputs?.reels || []) {
  if (wantParts && !wantParts.includes(r.part)) continue;
  const f = join(filmDir, r.file);
  if (!existsSync(f)) fail(`outputs.reels part ${r.part}: ${r.file} is missing; run compose --final --cut reels`);
  sources.parts.push({ part: r.part, rel: r.file, abs: f });
}
if (m.outputs?.final) {
  const f = join(filmDir, m.outputs.final);
  if (!existsSync(f)) fail(`outputs.final ${m.outputs.final} is missing; run compose --final`);
  sources.film = { rel: m.outputs.final, abs: f };
}
const active = wantPlatforms.filter((p) => (PLATFORMS[p].source === 'parts' ? sources.parts.length : sources.film));
const skipped = wantPlatforms.filter((p) => !active.includes(p));
if (!active.length) fail(`no final output for ${wantPlatforms.join(', ')}: run the final stage (compose --final${wantPlatforms.some((p) => PLATFORMS[p].source === 'parts') ? ' [--cut reels]' : ''}) first`);
for (const p of skipped) warn(`${p}: no ${PLATFORMS[p].source === 'parts' ? 'reel part (outputs.reels)' : 'final film (outputs.final)'}; skipped`);
if (languagesOf(m).length > 1) warn(`the film has languages ${languagesOf(m).join(', ')}: publish prep covers the primary language (${languagesOf(m)[0]}) only`);

// reel-split.md: stakes / big question / rehook per part (optional)
const splitFile = join(filmDir, 'plot', 'reel-split.md');
const split = existsSync(splitFile) ? parseReelSplit(readFileSync(splitFile, 'utf8')) : [];
const partCount = Math.max(split.length, (m.outputs?.reels || []).length);

// ---- credits --------------------------------------------------------------------------------------------------------------
function creditLines(cut) {
  let c;
  try { c = buildCredits(m, filmDir, cut); } catch (e) { fail(e.message); }
  const out = []; let sec = null;
  for (const l of c.text.split('\n')) {
    if (/^[A-Z][A-Z ]+$/.test(l.trim()) && l.trim() === l) { sec = l; continue; }
    if (sec && CREDIT_SECTIONS.includes(sec) && l.trim()) out.push(l.trim());
  }
  return [...new Set(out)];
}

// ---- encode ---------------------------------------------------------------------------------------------------------------
function moovBeforeMdat(f) {
  const fd = openSync(f, 'r'); const size = statSync(f).size; let pos = 0, moov = -1, mdat = -1;
  try {
    const hdr = Buffer.alloc(16);
    while (pos < size && (moov < 0 || mdat < 0)) {
      if (readSync(fd, hdr, 0, 16, pos) < 8) break;
      let len = hdr.readUInt32BE(0); const type = hdr.toString('latin1', 4, 8);
      if (len === 1) len = Number(hdr.readBigUInt64BE(8));
      if (type === 'moov' && moov < 0) moov = pos;
      if (type === 'mdat' && mdat < 0) mdat = pos;
      if (len < 8) break;
      pos += len;
    }
  } finally { closeSync(fd); }
  return moov >= 0 && (mdat < 0 || moov < mdat);
}

function encode(src, plat, outAbs) {
  const sp = probe(src.abs);
  const P = PLATFORMS[plat];
  const issues = [];
  let size = [sp.w, sp.h];
  if (P.size) {
    const asp = (a) => Math.round((a[0] / a[1]) * 100);
    if (asp(P.size) !== asp([sp.w, sp.h])) fail(`${plat}: ${src.rel} is ${sp.w}x${sp.h}, not ${P.aspect}; the delivery encode does not crop or pad`);
    size = P.size;
  }
  size = size.map((x) => x - (x % 2));
  const fpsOut = Math.min(sp.fps, P.max_fps), vf = [];
  if (size[0] !== sp.w || size[1] !== sp.h) vf.push(`scale=${size[0]}:${size[1]}:flags=lanczos:out_color_matrix=bt709:out_range=tv`);
  vf.push('setsar=1');
  if (sp.fps > P.max_fps + 0.01) vf.push(`fps=${P.max_fps}`);
  const copyAudio = sp.a && sp.a.codec_name === 'aac' && Number(sp.a.sample_rate) === AUDIO_RATE;
  const args = ['-hide_banner', '-v', 'error', '-y', '-i', src.abs, '-map', '0:v:0', '-map', '0:a:0?', '-vf', vf.join(','),
    '-c:v', 'libx264', '-crf', String(CRF), '-preset', preset, '-profile:v', 'high', '-pix_fmt', 'yuv420p',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    ...(copyAudio ? ['-c:a', 'copy'] : ['-c:a', 'aac', '-b:a', AUDIO_BITRATE, '-ar', String(AUDIO_RATE)]),
    '-movflags', '+faststart', outAbs + '.part.mp4'];
  const t = Date.now();
  const r = spawnSync('ffmpeg', args, { encoding: 'utf8', maxBuffer: 64 << 20 });
  if (r.status !== 0) { rmSync(outAbs + '.part.mp4', { force: true }); fail(`${plat}: ffmpeg failed on ${src.rel}: ${(r.stderr || '').trim().split('\n').slice(-3).join(' | ')}`); }
  renameSync(outAbs + '.part.mp4', outAbs);
  // checks on the written file
  const op = probe(outAbs), chk = {};
  chk.codec = op.v?.codec_name === 'h264'; chk.pix_fmt = op.v?.pix_fmt === 'yuv420p';
  chk.bt709 = op.v?.color_space === 'bt709' && op.v?.color_primaries === 'bt709' && op.v?.color_transfer === 'bt709';
  chk.size = op.w === size[0] && op.h === size[1];
  chk.fps = Math.abs(op.fps - fpsOut) < 0.05;
  chk.duration = Math.abs(op.dur - sp.dur) <= DUR_TOL_S;
  chk.faststart = moovBeforeMdat(outAbs);
  chk.audio = !sp.a || (op.a?.codec_name === 'aac' && Number(op.a.sample_rate) === AUDIO_RATE);
  for (const [k, ok] of Object.entries(chk)) if (!ok) issues.push(`${k} check failed`);
  if (op.dur > P.max_s) warn(`${plat}: ${basename(outAbs)} is ${op.dur.toFixed(1)} s, over the platform limit of ${P.max_s} s`);
  return { file: outAbs, width: op.w, height: op.h, fps: +op.fps.toFixed(3), duration: +op.dur.toFixed(3), bytes: statSync(outAbs).size, checks: chk, issues, encode_s: +((Date.now() - t) / 1000).toFixed(1) };
}

// ---- cover ----------------------------------------------------------------------------------------------------------------
function pickCover(src, outJpg) {
  const sp = probe(src.abs);
  const lastN = Math.max(0, Math.floor(sp.dur * COVER_WINDOW * sp.fps));
  const w = sp.w >= sp.h ? COVER_H : COVER_W, h = sp.w >= sp.h ? COVER_W : COVER_H;   // grey thumbnail, portrait or landscape
  const [tw, th] = sp.w >= sp.h ? [160, 90] : [w, h];
  const r = spawnSync('ffmpeg', ['-hide_banner', '-v', 'error', '-i', src.abs, '-an', '-vf', `select='lte(n,${lastN})*not(mod(n,${COVER_STEP_FRAMES}))',scale=${tw}:${th}:flags=area,format=gray`, '-fps_mode', 'passthrough', '-f', 'rawvideo', '-'], { maxBuffer: 256 << 20 });
  if (r.status !== 0) fail(`cover: ffmpeg could not read ${src.rel}: ${String(r.stderr).trim()}`);
  const fsz = tw * th, n = Math.floor(r.stdout.length / fsz), cands = [];
  for (let k = 0; k < n; k++) {
    const px = r.stdout.subarray(k * fsz, (k + 1) * fsz);
    let sum = 0, grad = 0;
    for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
      const v = px[y * tw + x]; sum += v;
      if (x + 1 < tw) grad += Math.abs(v - px[y * tw + x + 1]);
      if (y + 1 < th) grad += Math.abs(v - px[(y + 1) * tw + x]);
    }
    cands.push({ frame: k * COVER_STEP_FRAMES, luma: sum / fsz, sharp: grad / fsz });
  }
  if (!cands.length) fail(`cover: no candidate frame in ${src.rel}`);
  const bright = cands.filter((c) => c.luma >= COVER_MIN_LUMA);
  let best, note = null;
  if (bright.length) best = bright.reduce((a, c) => (c.sharp > a.sharp + 1e-9 ? c : a));
  else { best = cands.reduce((a, c) => (c.luma > a.luma + 1e-9 ? c : a)); note = `no frame reached mean luma ${COVER_MIN_LUMA}; took the brightest (${best.luma.toFixed(1)})`; warn(`cover ${basename(outJpg)}: ${note}`); }
  const e = spawnSync('ffmpeg', ['-hide_banner', '-v', 'error', '-y', '-i', src.abs, '-vf', `select='eq(n,${best.frame})'`, '-frames:v', '1', '-fps_mode', 'passthrough', '-q:v', String(COVER_JPEG_Q), outJpg], { encoding: 'utf8' });
  if (e.status !== 0 || !existsSync(outJpg)) fail(`cover: could not extract frame ${best.frame} of ${src.rel}: ${(e.stderr || '').trim()}`);
  return { file: outJpg, frame: best.frame, at_s: +(best.frame / sp.fps).toFixed(3), luma: +best.luma.toFixed(1), sharpness: +best.sharp.toFixed(2), candidates: cands.length, note };
}

// ---- caption text ---------------------------------------------------------------------------------------------------------
const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();
function captionFor(plat, src, creditsOutRel) {
  const P = PLATFORMS[plat], title = clean(m.title || id);
  const isPart = P.source === 'parts', part = src.part, sp = split.find((s) => s.part === part);
  const heading = isPart ? (partCount > 1 ? `${title} · Part ${part} of ${partCount}` : title) : title;
  const hook = [];
  if (isPart && sp?.steps.big_question) hook.push(clean(sp.steps.big_question));
  const teaser = isPart && sp?.steps.rehook && part < partCount ? `Next: ${clean(sp.steps.rehook).replace(/\s*\(.*\)\s*$/, '')}` : '';
  const credits = creditLines(isPart ? 'reels' : 'full');
  const credBlock = credits.length ? ['Credits', ...credits].join('\n') : '';
  const label = AI_LABEL;
  const build = (cb) => [hook.join('\n'), teaser, label, cb].filter(Boolean).join('\n\n');
  let body = build(credBlock), short = false;
  if (heading.length + 2 + body.length > P.caption_max) { short = true; body = build(credits.length ? `Credits: ${credits.length} sound and asset credit(s); the full list is in the first comment (publish/${creditsOutRel}).` : ''); warn(`${plat} ${basename(creditsOutRel)}: the caption with credits is over ${P.caption_max} characters; the credits go to ${creditsOutRel} and the caption points to them`); }
  let text = `${heading}\n\n${body}\n`;
  if (text.length > P.caption_max + 2) warn(`${plat}: caption of ${heading} is ${text.length} characters, over ${P.caption_max}`);
  if (P.title_max && heading.length > P.title_max) warn(`${plat}: title "${heading}" is ${heading.length} characters, over ${P.title_max}`);
  return { text, credits, credits_short: short, heading, chars: text.length };
}

// ---- main -----------------------------------------------------------------------------------------------------------------
const pub = join(filmDir, 'publish');
const ledgerFile = join(pub, 'publish.json');
let old = null;
try { old = JSON.parse(readFileSync(ledgerFile, 'utf8')); } catch { /* none */ }
const keep = (key, hash) => !FORCE && old?.encodes?.[key]?.hash === hash && existsSync(join(pub, old.encodes[key].file));
const ledger = { version: 1, film: id, title: m.title || id, generated: now(), constants: { crf: CRF, preset, pix_fmt: 'yuv420p', color: 'bt709', faststart: true, audio: `aac ${AUDIO_RATE} Hz (copied when already so)`, cover_step_frames: COVER_STEP_FRAMES, cover_min_luma: COVER_MIN_LUMA, cover_window: COVER_WINDOW }, platforms: [...new Set([...(old?.platforms || []), ...active])], skipped, encodes: { ...(old?.encodes || {}) }, covers: { ...(old?.covers || {}) }, captions: { ...(old?.captions || {}) }, warnings, nothing_posted: true };
const jobs = [];
for (const p of active) {
  if (PLATFORMS[p].source === 'parts') for (const s of sources.parts) jobs.push({ plat: p, src: { ...s, key: `part-${pad2(s.part)}`, name: `${id}-part-${pad2(s.part)}` } });
  else jobs.push({ plat: p, src: { ...sources.film, part: null, key: 'film', name: id } });
}
if (DRY) {
  for (const j of jobs) say(`would encode ${j.src.rel} -> publish/${j.plat}/${j.src.name}.mp4 + .txt`);
  for (const s of [...sources.parts, ...(sources.film ? [sources.film] : [])]) say(`would pick a cover from ${s.rel}`);
  process.exit(0);
}
mkdirSync(join(pub, 'covers'), { recursive: true });
let bad = 0;
const srcHash = new Map();
const hashOfSrc = (s) => { if (!srcHash.has(s.abs)) srcHash.set(s.abs, fileSha(s.abs)); return srcHash.get(s.abs); };
// covers first (one per source, shared by every platform)
const coverDone = new Set();
for (const j of jobs) {
  const ck = j.src.key;
  if (coverDone.has(ck)) continue; coverDone.add(ck);
  const out = join(pub, 'covers', `${j.src.name}.jpg`), hash = sha(`${hashOfSrc(j.src)}|${COVER_STEP_FRAMES}|${COVER_MIN_LUMA}|${COVER_WINDOW}|${COVER_JPEG_Q}`).slice(0, 16);
  const prev = old?.covers?.[ck];
  if (!FORCE && prev?.hash === hash && existsSync(out)) { ledger.covers[ck] = prev; say(`kept   cover ${basename(out)} (frame ${prev.frame}, ${prev.at_s} s)`); continue; }
  const c = pickCover(j.src, out);
  ledger.covers[ck] = { hash, source: j.src.rel, ...c, file: `covers/${basename(out)}` };
  say(`cover  ${basename(out)} frame ${c.frame} at ${c.at_s} s (luma ${c.luma}, sharpness ${c.sharpness}, ${c.candidates} candidates)`);
}
for (const j of jobs) {
  const { plat, src } = j, dir = join(pub, plat);
  mkdirSync(dir, { recursive: true });
  const outMp4 = join(dir, `${src.name}.mp4`), key = `${plat}/${src.key}`;
  const hash = sha(`${hashOfSrc(src)}|${plat}|${JSON.stringify(PLATFORMS[plat].size)}|${PLATFORMS[plat].max_fps}|${CRF}|${preset}`).slice(0, 16);
  let enc;
  if (keep(key, hash)) { enc = old.encodes[key]; say(`kept   ${plat}/${basename(outMp4)}`); }
  else {
    const e = encode(src, plat, outMp4);
    enc = { hash, source: src.rel, file: `${plat}/${basename(outMp4)}`, width: e.width, height: e.height, fps: e.fps, duration: e.duration, bytes: e.bytes, checks: e.checks, issues: e.issues, encode_s: e.encode_s };
    say(`${e.issues.length ? 'FAIL  ' : 'encode'} ${plat}/${basename(outMp4)} ${e.width}x${e.height} ${e.fps} fps ${e.duration.toFixed(2)} s ${(e.bytes / 1e6).toFixed(1)} MB in ${e.encode_s} s${e.issues.length ? `: ${e.issues.join(', ')}` : ''}`);
  }
  if (enc.issues?.length) bad++;
  ledger.encodes[key] = enc;
  // caption text (always rewritten: cheap, and follows the manifest)
  const credRel = `credits-${src.key}.txt`;
  const cap = captionFor(plat, src, credRel);
  if (cap.credits_short) writeFileSync(join(pub, credRel), cap.credits.join('\n') + '\n');
  const txt = `${plat}/${src.name}.txt`;
  writeFileSync(join(pub, txt), cap.text);
  ledger.captions[key] = { file: txt, chars: cap.chars, ai_label: true, credits: cap.credits.length, credits_in_caption: !cap.credits_short };
}
// checklist
const cl = ['# Publish checklist', '', `Film: ${ledger.title} (${id}). Generated ${ledger.generated}. Nothing has been posted or uploaded; every step below is by hand.`, '',
  '1. Check the files first: play each delivery encode on a phone, and look at the cover frame (a real frame picked by rule, not a designed thumbnail).',
  '2. Paste the text file next to each video as the caption. It already says the film is AI-generated and carries the credits.',
  '3. Switch on each platform\'s own AI label when you post (the names change; check the current wording):', '',
  ...active.map((p) => `   - ${PLATFORMS[p].label}: ${PLATFORMS[p].ai_label}`), '',
  '4. Caption placement: the captions burned into the reel parts sit low in the frame; confirm on a real Instagram preview that they clear the interface (see the delivery check, not decided here).',
  '5. Not done here, on purpose: scheduling, Auto DM, analytics, hashtags and calls to action.', '', '## Files', '',
  ...Object.entries(ledger.encodes).map(([k, e]) => `- ${e.file} (${e.width}x${e.height}, ${e.duration.toFixed(1)} s, ${(e.bytes / 1e6).toFixed(1)} MB), caption ${ledger.captions[k].file}`),
  ...Object.values(ledger.covers).map((c) => `- ${c.file}: frame ${c.frame} at ${c.at_s} s of ${c.source}`), ''];
writeFileSync(join(pub, 'CHECKLIST.md'), cl.join('\n'));
writeFileSync(ledgerFile, JSON.stringify(ledger, null, 2) + '\n');
if (JSONOUT) console.log(JSON.stringify(ledger, null, 2));
else say(`\npublish prep: ${Object.keys(ledger.encodes).length} encode(s), ${Object.keys(ledger.covers).length} cover(s), ${Object.keys(ledger.captions).length} caption file(s) in ${join('films', id, 'publish')}; nothing posted or uploaded`);
process.exit(bad ? 1 : 0);
