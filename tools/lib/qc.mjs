// Delivered-file checks shared by tools/qc_final.mjs and tools/compose.mjs (and importable by other tools: the first-second gate
// is `firstSecondGate`). Zero dependencies: ffmpeg and ffprobe on PATH, Node only.
//
// Levels (see openspec/changes/add-final-file-check/design.md):
//   error  the file must not be delivered as it is. qc_final exits 1; compose --draft/--final exits 1 after writing the file.
//          unreadable file, no video stream, no audio stream, wrong size or fps, a reel part whose first second is black or
//          still (or whose first timeline item fades from black), a true peak above TP_ERROR_DBTP.
//   warn   probably wrong, a person decides: black / frozen / silent stretches, loudness off target, true peak above
//          TP_WARN_DBTP, start_pts offsets, duration or size outside the expected range, the same first-second failure on the
//          FULL film (a film may open on a title card or a fade, a reel may not).
//   note   information only (caption placement against the reference line, stream layout).
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

// ---- named constants (each one is an option of qcFile via `opts.limits`; defaults documented in design.md) -----------------
export const QC = Object.freeze({
  FIRST_SECOND_TIMES: [0, 0.5, 1, 1.5, 2],   // seconds: the frames the first-second gate looks at
  BLACK_WINDOW: 0.5,                         // seconds: a black opening = every frame of this first window is black
  BLACK_LUMA_MAX: 24,                        // mean gray (0-255) at or below this = a black frame (TV-range black is 16)
  STILL_DIFF_MAX: 1.5,                       // largest mean absolute gray difference between the 5 frames below this = a still opening
  BLACK_MIN_DUR: 0.5,                        // blackdetect: shortest black stretch reported (s)
  BLACK_PIX_TH: 0.10,                        // blackdetect: pixel luma threshold (0-1)
  FREEZE_NOISE_DB: -60,                      // freezedetect noise tolerance
  FREEZE_MIN_DUR: 2,                         // frozen picture of at least this many seconds is reported
  SILENCE_DB: -50,                           // silencedetect threshold
  SILENCE_MIN_DUR: 2,                        // silence of at least this many seconds is reported
  LUFS_TARGET: -14,                          // tools/mix.mjs target
  LUFS_TOLERANCE: 2,                         // integrated loudness outside target +- this = warn
  TP_WARN_DBTP: -1,                          // true peak above this = warn (the mix targets -1 dBTP)
  TP_ERROR_DBTP: 0,                          // true peak above this = error (will clip on playback)
  START_PTS_TOL: 0.05,                       // seconds: start_time of a stream, and the video-audio start gap
  DURATION_TOL: 0.25,                        // seconds: measured against the recorded duration
  SIZE_WARN_MB: 250,                         // file size above this = warn
  CAPTION_REF_Y_1920: 1248,                  // reference: must-read text stays above this y on a 1080x1920 frame
  CAPTION_LINE_FACTOR: 1.15,                 // approximate libass line height / font size
});

const run = (cmd, args, opt = {}) => spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 256 << 20, ...opt });
const r1 = (x) => (Number.isFinite(x) ? Math.round(x * 10) / 10 : x);
const r2 = (x) => (Number.isFinite(x) ? Math.round(x * 100) / 100 : x);

export function ffprobeJson(file) {
  const r = run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file]);
  if (r.status !== 0) return null;
  try { return JSON.parse(r.stdout); } catch { return null; }
}
const frac = (s) => { const [a, b] = String(s || '0/1').split('/').map(Number); return b ? a / b : a; };

// ---- first-second gate --------------------------------------------------------------------------------------------------
// Decodes the first `times.at(-1)` seconds as 96x96 gray and compares the frames at `times`. Returns
//   { pass, reasons: [{id, message}], frames: [{t, frame, mean, diff}], maxDiff, fps, checked }
// reasons ids: black_open (every frame of the first BLACK_WINDOW s is black), still_open (the five frames barely differ), fade_black_first
// (opts.firstTransition === 'fade_black'), unreadable. A clip shorter than the times uses the frames it has.
export function firstSecondGate(file, opts = {}) {
  const times = opts.times || QC.FIRST_SECOND_TIMES, blackMax = opts.blackMax ?? QC.BLACK_LUMA_MAX, stillMax = opts.stillMax ?? QC.STILL_DIFF_MAX;
  const reasons = [];
  if (opts.firstTransition === 'fade_black') reasons.push({ id: 'fade_black_first', message: 'the first timeline item fades in from black (transition fade_black): the opening frame is black' });
  const info = opts.probe || ffprobeJson(file);
  const vs = info?.streams?.find((s) => s.codec_type === 'video');
  if (!vs) return { pass: false, reasons: [...reasons, { id: 'unreadable', message: 'no video stream to check' }], frames: [], maxDiff: null, fps: null, checked: false };
  const fps = frac(vs.avg_frame_rate) || frac(vs.r_frame_rate) || 30;
  const S = 96, last = Math.max(...times);
  const r = spawnSync('ffmpeg', ['-v', 'error', '-nostdin', '-i', file, '-t', String(last + 1.5 / fps + 0.05), '-an', '-vf', `scale=${S}:${S}:flags=area,format=gray`, '-f', 'rawvideo', '-pix_fmt', 'gray', '-'],
    { maxBuffer: 256 << 20 });
  const buf = r.stdout || Buffer.alloc(0), n = Math.floor(buf.length / (S * S));
  if (r.status !== 0 || n === 0) return { pass: false, reasons: [...reasons, { id: 'unreadable', message: 'could not decode the first frames' }], frames: [], maxDiff: null, fps, checked: false };
  const mean = (i) => { let s = 0; const o = i * S * S; for (let k = 0; k < S * S; k++) s += buf[o + k]; return s / (S * S); };
  const frames = [], seen = new Set();
  for (const t of times) {
    const i = Math.min(n - 1, Math.round(t * fps));
    if (seen.has(i) && t > 0) continue;       // clip shorter than this time: do not count the last frame twice
    seen.add(i); frames.push({ t, frame: i, mean: r1(mean(i)), idx: i });
  }
  let maxDiff = 0;
  const absDiff = (a, b) => { let s = 0; for (let k = 0; k < S * S; k++) s += Math.abs(buf[a * S * S + k] - buf[b * S * S + k]); return s / (S * S); };
  frames.forEach((f, j) => { f.diff = j ? r2(absDiff(frames[j - 1].idx, f.idx)) : 0; });
  for (let a = 0; a < frames.length; a++) for (let b = a + 1; b < frames.length; b++) maxDiff = Math.max(maxDiff, absDiff(frames[a].idx, frames[b].idx));
  maxDiff = r2(maxDiff);
  for (const f of frames) delete f.idx;
  // black opening: EVERY frame of the first BLACK_WINDOW seconds is black (a flickering light that starts on a dark frame is not a black opening)
  const win = Math.min(n - 1, Math.max(1, Math.round(QC.BLACK_WINDOW * fps)));
  let winMax = 0; for (let i = 0; i <= win; i++) winMax = Math.max(winMax, mean(i));
  if (winMax <= blackMax) reasons.push({ id: 'black_open', message: `the first ${QC.BLACK_WINDOW} s are black (brightest frame in that window: mean gray ${r1(winMax)}, limit ${blackMax})` });
  if (frames.length >= 3 && maxDiff < stillMax) reasons.push({ id: 'still_open', message: `the first ${frames.at(-1).t} s are still: the largest difference between the sampled frames is ${maxDiff} (limit ${stillMax})` });
  return { pass: reasons.length === 0, reasons, frames, maxDiff, fps, checked: true };
}

// First-second frames as JPEG files (for a contact strip: the dashboard embeds them as data URIs). Returns the written paths.
export function saveFirstSecondFrames(file, outDir, { times = QC.FIRST_SECOND_TIMES, width = 180 } = {}) {
  mkdirSync(outDir, { recursive: true });
  const out = [];
  for (const t of times) {
    const p = join(outDir, `t${String(Math.round(t * 1000)).padStart(4, '0')}.jpg`);
    const r = run('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-ss', String(t), '-i', file, '-frames:v', '1', '-vf', `scale=${width}:-2`, '-q:v', '4', p]);
    if (r.status === 0 && existsSync(p)) out.push(p);
  }
  return out;
}

// ---- stretches and loudness: one ffmpeg pass ------------------------------------------------------------------------------
export function analyse(file, { hasAudio = true, duration = null, limits = {} } = {}) {
  const L = { ...QC, ...limits };
  const vf = `blackdetect=d=${L.BLACK_MIN_DUR}:pix_th=${L.BLACK_PIX_TH},freezedetect=n=${L.FREEZE_NOISE_DB}dB:d=${L.FREEZE_MIN_DUR}`;
  const af = `silencedetect=n=${L.SILENCE_DB}dB:d=${L.SILENCE_MIN_DUR},ebur128=peak=true:framelog=quiet`;
  const r = run('ffmpeg', ['-nostats', '-hide_banner', '-nostdin', '-i', file, '-vf', vf, ...(hasAudio ? ['-af', af] : ['-an']), '-f', 'null', '-']);
  const log = r.stderr || '';
  const out = { black: [], frozen: [], silent: [], loudness: null, ok: r.status === 0 };
  for (const m of log.matchAll(/black_start:([\d.]+)\s+black_end:([\d.]+)\s+black_duration:([\d.]+)/g)) out.black.push({ start: +m[1], end: +m[2], duration: +m[3] });
  const fs = [...log.matchAll(/freeze_start:\s*([\d.]+)/g)].map((m) => +m[1]), fd = [...log.matchAll(/freeze_duration:\s*([\d.]+)/g)].map((m) => +m[1]);
  fs.forEach((s, i) => out.frozen.push({ start: s, duration: fd[i] ?? (duration != null ? r2(duration - s) : null), end: fd[i] != null ? r2(s + fd[i]) : duration }));
  const ss = [...log.matchAll(/silence_start:\s*(-?[\d.]+)/g)].map((m) => Math.max(0, +m[1])), sd = [...log.matchAll(/silence_duration:\s*([\d.]+)/g)].map((m) => +m[1]);
  ss.forEach((s, i) => out.silent.push({ start: s, duration: sd[i] ?? (duration != null ? r2(duration - s) : null), end: sd[i] != null ? r2(s + sd[i]) : duration }));
  if (hasAudio) {
    const sum = log.slice(log.lastIndexOf('Summary:'));
    const I = /\bI:\s*(-?[\d.]+|-inf)\s*LUFS/.exec(sum)?.[1], LRA = /LRA:\s*(-?[\d.]+)\s*LU/.exec(sum)?.[1], TP = /Peak:\s*(-?[\d.]+|-inf)\s*dBFS/.exec(sum.slice(sum.indexOf('True peak') >= 0 ? sum.indexOf('True peak') : 0))?.[1];
    if (I != null) out.loudness = { integrated: I === '-inf' ? -Infinity : +I, lra: LRA != null ? +LRA : null, true_peak: TP == null || TP === '-inf' ? -Infinity : +TP };
  }
  return out;
}

// ---- caption placement (reel parts) -------------------------------------------------------------------------------------------
// The geometry compose.mjs gives its burned-in captions (size 7 % of H, bottom margin 22 % of H on a portrait frame, alignment 2 =
// bottom centre). Reported against the reference line; the captions are NOT moved by any tool.
export function captionPlacement(W, H, { lines = 1 } = {}) {
  const size = Math.round(H * 0.07), bottom = H - Math.round(H * 0.22), line = size * QC.CAPTION_LINE_FACTOR;
  const ref = Math.round(QC.CAPTION_REF_Y_1920 / 1920 * H);
  return { frame: `${W}x${H}`, font_px: size, bottom_y: bottom, top_y_one_line: Math.round(bottom - line), top_y_two_lines: Math.round(bottom - 2 * line), reference_y: ref,
    one_line_below_reference_by: Math.round(bottom - line - ref), two_lines_cross_reference: bottom - 2 * line < ref };
}

// ---- the whole file -----------------------------------------------------------------------------------------------------------
// opts: { kind: 'film'|'reel', mode, expect: { width, height, fps, duration, audio (bool: sound is expected), captions (count) },
//         firstTransition, limits, skipGate }
// Returns the report: { version, file, kind, mode, checked, bytes, probe, checks: [{id, level, message, data?}], counts, status }
export function qcFile(file, opts = {}) {
  const L = { ...QC, ...(opts.limits || {}) }, kind = opts.kind || 'film', exp = opts.expect || {};
  const checks = [];
  const add = (id, level, message, data) => checks.push({ id, level, message, ...(data !== undefined ? { data } : {}) });
  const report = (extra = {}) => {
    const counts = { error: 0, warn: 0, note: 0, pass: 0 };
    for (const c of checks) counts[c.level]++;
    return { version: 1, file: opts.rel || file, kind, mode: opts.mode || null, part: opts.part ?? null, checked: new Date().toISOString(), checks, counts, status: counts.error ? 'fail' : counts.warn ? 'warn' : 'pass', ...extra };
  };
  if (!existsSync(file)) { add('file', 'error', 'file does not exist'); return report(); }
  const bytes = statSync(file).size;
  const info = ffprobeJson(file);
  if (!info) { add('file', 'error', 'ffprobe cannot read the file'); return report({ bytes }); }
  const vs = info.streams.filter((s) => s.codec_type === 'video'), as = info.streams.filter((s) => s.codec_type === 'audio');
  const v = vs[0], a = as[0], dur = +info.format.duration;
  const probe = { duration: r2(dur), bytes, video: v ? { codec: v.codec_name, pix_fmt: v.pix_fmt, width: v.width, height: v.height, fps: r2(frac(v.avg_frame_rate)), start_time: +v.start_time || 0, color_space: v.color_space || null } : null,
    audio: a ? { codec: a.codec_name, sample_rate: +a.sample_rate, channels: a.channels, start_time: +a.start_time || 0 } : null };

  // streams: one video, one audio; codecs and size as compose writes them
  if (!v) add('streams', 'error', 'no video stream');
  else if (!a) add('streams', 'error', 'no audio stream (compose always writes one, silent when the film has no sound)', probe);
  else {
    const odd = [];
    if (v.codec_name !== 'h264') odd.push(`video codec ${v.codec_name}, expected h264`);
    if (v.pix_fmt !== 'yuv420p') odd.push(`pix_fmt ${v.pix_fmt}, expected yuv420p`);
    if (a.codec_name !== 'aac') odd.push(`audio codec ${a.codec_name}, expected aac`);
    if (+a.sample_rate !== 48000) odd.push(`audio ${a.sample_rate} Hz, expected 48000`);
    if (vs.length > 1 || as.length > 1) odd.push(`${vs.length} video and ${as.length} audio streams, expected 1 and 1`);
    add('streams', odd.length ? 'warn' : 'pass', odd.length ? odd.join('; ') : `1 video (${v.codec_name} ${v.pix_fmt}) + 1 audio (${a.codec_name} ${a.sample_rate} Hz, ${a.channels} ch)`, probe);
  }
  if (!v) return report({ bytes, probe });

  // size and fps: wrong values are errors (the compositor is deterministic, so a mismatch is a real fault)
  if (exp.width && exp.height) add('size', v.width === exp.width && v.height === exp.height ? 'pass' : 'error', v.width === exp.width && v.height === exp.height ? `${v.width}x${v.height}` : `${v.width}x${v.height}, expected ${exp.width}x${exp.height}`);
  if (exp.fps) { const f = frac(v.avg_frame_rate); add('fps', Math.abs(f - exp.fps) < 0.01 ? 'pass' : 'error', Math.abs(f - exp.fps) < 0.01 ? `${r2(f)} fps` : `${r2(f)} fps, expected ${exp.fps}`); }
  if (exp.duration != null) { const d = Math.abs(dur - exp.duration); add('duration', d <= L.DURATION_TOL ? 'pass' : 'warn', d <= L.DURATION_TOL ? `${r2(dur)} s` : `${r2(dur)} s, recorded ${exp.duration} s (off by ${r2(d)} s, tolerance ${L.DURATION_TOL})`); }
  const mb = bytes / 1048576;
  add('file_size', mb > L.SIZE_WARN_MB ? 'warn' : 'pass', `${r1(mb)} MB${mb > L.SIZE_WARN_MB ? ` (above ${L.SIZE_WARN_MB} MB)` : ''}`);

  // start_pts of both streams, and the gap between them
  const sv = probe.video.start_time, sa = probe.audio ? probe.audio.start_time : null;
  const off = [];
  if (Math.abs(sv) > L.START_PTS_TOL) off.push(`video starts at ${sv} s`);
  if (sa != null && Math.abs(sa) > L.START_PTS_TOL) off.push(`audio starts at ${sa} s`);
  if (sa != null && Math.abs(sa - sv) > L.START_PTS_TOL) off.push(`audio starts ${r2(sa - sv)} s after the video`);
  add('start_pts', off.length ? 'warn' : 'pass', off.length ? off.join('; ') : `both streams start at 0 (video ${sv}, audio ${sa ?? 'n/a'})`, { video: sv, audio: sa });

  // first-second gate: an error for a reel part, a warning for the full film
  if (!opts.skipGate) {
    const g = firstSecondGate(file, { probe: info, firstTransition: opts.firstTransition, blackMax: L.BLACK_LUMA_MAX, stillMax: L.STILL_DIFF_MAX });
    const level = g.pass ? 'pass' : kind === 'reel' ? 'error' : 'warn';
    add('first_second', level, g.pass ? `frames at ${g.frames.map((f) => f.t).join(', ')} s pass (means ${g.frames.map((f) => f.mean).join('/')}, largest difference ${g.maxDiff})` : `first-second gate: ${g.reasons.map((x) => x.message).join('; ')}`, { frames: g.frames, max_diff: g.maxDiff, reasons: g.reasons.map((x) => x.id) });
  }

  // black / frozen / silent stretches and loudness (one pass)
  const audioExpected = exp.audio !== false;
  const an = analyse(file, { hasAudio: !!a, duration: dur, limits: L });
  if (!an.ok) add('analysis', 'warn', 'the analysis pass (blackdetect, freezedetect, silencedetect, ebur128) failed');
  const span = (x) => `${r2(x.start)}-${r2(x.end ?? x.start + x.duration)} s`;
  const stretch = (id, list, what) => add(id, list.length ? 'warn' : 'pass', list.length ? `${list.length} ${what} stretch(es): ${list.map(span).join(', ')}` : `no ${what} stretch`, list.length ? { stretches: list } : undefined);
  // opening or closing black is common (title cards, fades): still listed, as a warning, by the stretch check
  stretch('black', an.black, `black (>= ${L.BLACK_MIN_DUR} s)`);
  stretch('frozen', an.frozen, `frozen picture (>= ${L.FREEZE_MIN_DUR} s)`);
  if (a) {
    if (!audioExpected) add('silent', 'note', 'no sound in this film (silent track by design)');
    else stretch('silent', an.silent, `silent (>= ${L.SILENCE_MIN_DUR} s, below ${L.SILENCE_DB} dB)`);
    const lo = an.loudness;
    if (lo && audioExpected) {
      const dI = lo.integrated - L.LUFS_TARGET;
      add('loudness', Number.isFinite(dI) && Math.abs(dI) <= L.LUFS_TOLERANCE ? 'pass' : 'warn', `integrated ${r1(lo.integrated)} LUFS (target ${L.LUFS_TARGET} +- ${L.LUFS_TOLERANCE}), loudness range ${lo.lra} LU`, lo);
      const tp = lo.true_peak;
      add('true_peak', tp > L.TP_ERROR_DBTP ? 'error' : tp > L.TP_WARN_DBTP ? 'warn' : 'pass', `true peak ${r1(tp)} dBTP after encoding (warn above ${L.TP_WARN_DBTP}, error above ${L.TP_ERROR_DBTP})`, { true_peak: tp });
    } else if (lo) add('loudness', 'note', `silent track by design: ${r1(lo.integrated)} LUFS`, lo);
  }

  // caption placement: information for the maintainer, never an error
  if (kind === 'reel' && v.height > v.width && (exp.captions ?? 0) > 0) {
    const c = captionPlacement(v.width, v.height);
    add('caption_placement', 'note', `captions: ${exp.captions} line(s), bottom edge at y ${c.bottom_y} of ${v.height} (one line spans ~${c.top_y_one_line}-${c.bottom_y}, two lines ~${c.top_y_two_lines}-${c.bottom_y}); the reference keeps must-read text above y ${c.reference_y}, so a one-line caption sits ${c.one_line_below_reference_by} px below it. Captions are not moved: confirm on a real Instagram preview, then the maintainer decides`, c);
  }
  return report({ bytes, probe });
}

// ---- writing and reading reports ----------------------------------------------------------------------------------------------
export const qcReportRel = (fileRel) => `out/qc/${basename(fileRel).replace(/\.mp4$/, '')}.json`;
export function writeReport(filmDir, fileRel, rep) {
  const rel = qcReportRel(fileRel), p = join(filmDir, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, JSON.stringify(rep, null, 2) + '\n');
  return rel;
}
export function summaryLine(rep) {
  const bad = rep.checks.filter((c) => c.level === 'error' || c.level === 'warn');
  return `${rep.status.toUpperCase().padEnd(4)} ${rep.file}: ${rep.counts.error} error(s), ${rep.counts.warn} warning(s)${bad.length ? '\n' + bad.map((c) => `       ${c.level === 'error' ? 'ERROR' : 'warn '} ${c.id}: ${c.message}`).join('\n') : ''}`;
}
