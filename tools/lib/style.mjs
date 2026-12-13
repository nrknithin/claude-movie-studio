// Style capture: measurements of reference videos (core path: ffmpeg + Node only), aggregation into a named style,
// and the film-side checks. Used by tools/capture_style.mjs and tools/preproduction_check.mjs. Zero dependencies.
//
// What is measured per reference video (all numbers; the heuristics are described in
// openspec/changes/add-style-capture/design.md):
//   pace          cut times (ffmpeg scene score), cuts per minute, shot lengths (mean, median, p10, p90, min, max, histogram)
//   cuts_on_words every cut against the nearest word start/end of a transcript (optional)
//   camera        per shot: static | pan | tilt | push | pull | handheld | subject_motion (frame differences and a small
//                 shift/scale search on 6 fps thumbnails); the opencv helper replaces it with optical flow
//   caption       the band of outlined bright text (rows that keep bright pixels with dark neighbours across frames)
//   grade         mean luma, contrast (luma std, p5..p95), saturation, warmth (R vs B), tint, black level, vignette
// Every threshold is a named constant in K (recorded in design.md); options of capture_style.mjs override a few.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { extractLookBlock, validateLookBlock } from './look.mjs';
import { ROOT } from './manifest_lib.mjs';

export const K = {
  SCENE_THRESHOLD: 0.25,    // ffmpeg scene score above which a frame starts a new shot
  MIN_SHOT_S: 0.25,         // cuts closer than this to the previous cut or the start are ignored
  MAX_SECONDS: 240,         // analysed per reference (the first N seconds)
  SAMPLE_FPS: 6,            // thumbnails per second for camera and grade
  THUMB_LONG: 160,          // long side of a thumbnail in px
  LAG_S: 0.5,               // camera moves are measured between frames this far apart
  SHIFT_RANGE: 8,           // px searched each way at thumbnail size
  STATIC_ENERGY: 0.004,     // mean |frame difference| / 255 below which a shot is static (also needs no shift)
  PAN_MIN: 0.03,            // frame widths (heights) per second of consistent shift
  ZOOM_MIN: 0.04,           // scale change per second
  ZOOM_WIN: 0.9,            // a zoom must beat the best shift error by this factor
  CONSISTENCY_MIN: 0.6,     // |mean shift| / mean |shift| for a pan or tilt
  HANDHELD_MIN: 0.006,      // mean shift magnitude per lag, in frame widths, for handheld (inconsistent direction)
  MIN_PAIRS: 2,             // a shot needs this many frame pairs to be classified (else "short")
  CAP_W: 360,               // caption pass: thumbnail width
  CAP_FPS: 2,
  CAP_WHITE: 215, CAP_DARK: 90, CAP_NEIGHBOUR: 4,   // outlined text pixel: luma >= WHITE with a pixel <= DARK within NEIGHBOUR px
  CAP_ROW_SCORE: 0.02,      // share of such pixels in a row for the row to count in a frame
  CAP_PERSIST: 0.2,         // share of frames a row must count in
  CAP_MIN_BAND: 0.012,      // minimum band height, share of the frame height
  CAP_MAX_SCORE: 0.6,       // a row this full of outlined pixels is a bright texture, not text
  CAP_MUST_READ_Y: 1248, CAP_FRAME_H: 1920,   // the reference's must-read line (px of 1920); the repo's captions sit at about 1498
  CUT_WORD_TOL: 0.12,       // a cut within this of a word start or end is "on the word"
  REF_LUMA: 118, REF_STD: 55, REF_SAT: 0.35,   // the neutral look that maps to exposure 1, contrast 1, saturation 1
  WARMTH_GAIN: 2.5, TINT_GAIN: 2.5,             // warmth/tint measures -> grade.temperature/tint (-1..1)
  VIGNETTE_GAIN: 1.0,
  HIST_EDGES: [0.5, 1, 1.5, 2, 3, 4, 6, 10],    // shot length histogram bucket edges, seconds
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const r = (v, d = 3) => (v == null || !Number.isFinite(v)) ? null : Math.round(v * 10 ** d) / 10 ** d;
const mean = (a) => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
const pct = (sorted, p) => sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(p * (sorted.length - 1) + 0.5))] : 0;
export const sha16 = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 16);

export function probe(file) {
  const o = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,avg_frame_rate,r_frame_rate:stream_tags=rotate:stream_side_data=rotation:format=duration', '-of', 'json', file], { encoding: 'utf8' });
  if (o.status !== 0) throw new Error(`ffprobe failed for ${file}: ${(o.stderr || '').trim()}`);
  const j = JSON.parse(o.stdout), s = (j.streams || [])[0];
  if (!s) throw new Error(`${file}: no video stream`);
  const rot = Math.abs(Number(s.tags?.rotate ?? s.side_data_list?.[0]?.rotation ?? 0)) % 180 === 90;
  const [n, d] = String(s.avg_frame_rate || s.r_frame_rate || '0/1').split('/').map(Number);
  return { width: rot ? s.height : s.width, height: rot ? s.width : s.height, fps: d ? r(n / d, 3) : null, duration: Number(j.format?.duration) };
}

// pts_time of every frame whose scene score exceeds the threshold (scored on a small copy)
export function detectCuts(file, seconds, threshold) {
  const o = spawnSync('ffmpeg', ['-v', 'error', '-t', String(seconds), '-i', file, '-an', '-vf', `scale=160:-2,select='gt(scene,${threshold})',metadata=print:file=-`, '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 64 << 20 });
  if (o.status !== 0) throw new Error(`ffmpeg scene detection failed: ${(o.stderr || '').trim().split('\n').pop()}`);
  const times = [...(o.stdout || '').matchAll(/pts_time:([0-9.]+)/g)].map((m) => Number(m[1]));
  const cuts = [];
  for (const t of times) if (t >= K.MIN_SHOT_S && t - (cuts.at(-1) ?? 0) >= K.MIN_SHOT_S) cuts.push(r(t, 3));
  return cuts;
}

function rawFrames(file, seconds, fps, w, h, pix) {
  const bpp = pix === 'rgb24' ? 3 : 1;
  const o = spawnSync('ffmpeg', ['-v', 'error', '-t', String(seconds), '-i', file, '-an', '-vf', `fps=${fps},scale=${w}:${h}:flags=area,format=${pix}`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 30 });
  if (o.status !== 0) throw new Error(`ffmpeg thumbnails failed: ${String(o.stderr).trim().split('\n').pop()}`);
  const size = w * h * bpp, n = Math.floor(o.stdout.length / size);
  return Array.from({ length: n }, (_, i) => o.stdout.subarray(i * size, (i + 1) * size));
}

export function thumbSize(width, height) {
  const long = K.THUMB_LONG, f = long / Math.max(width, height);
  return [Math.max(8, Math.round(width * f)), Math.max(8, Math.round(height * f))];
}

// ---- shots ----------------------------------------------------------------------------------------------------------
export function shotsFromCuts(cuts, duration) {
  const edges = [0, ...cuts, duration];
  return edges.slice(0, -1).map((s, i) => ({ start: r(s), end: r(edges[i + 1]), dur: r(edges[i + 1] - s) }));
}
export function paceStats(shots, duration) {
  const d = shots.map((s) => s.dur).sort((a, b) => a - b);
  const hist = {};
  const E = K.HIST_EDGES;
  E.forEach((e, i) => { hist[`<${e}`] = 0; if (i === E.length - 1) hist[`>=${e}`] = 0; });
  for (const x of d) { const i = E.findIndex((e) => x < e); hist[i < 0 ? `>=${E.at(-1)}` : `<${E[i]}`]++; }
  return { shots: shots.length, cuts: shots.length - 1, cuts_per_min: r((shots.length - 1) / duration * 60, 2), asl_s: r(mean(d), 3), median_s: r(pct(d, 0.5), 3),
    p10_s: r(pct(d, 0.1), 3), p90_s: r(pct(d, 0.9), 3), min_s: r(d[0], 3), max_s: r(d.at(-1), 3), histogram: hist };
}

// ---- cuts on words (transcript: [{start,end,word}] | {words:[...]} | {segments:[{words:[...]}]}) -----------------------
export function readWords(file) {
  const j = JSON.parse(readFileSync(file, 'utf8'));
  const list = Array.isArray(j) ? j : j.words || (j.segments || []).flatMap((s) => s.words || []);
  const words = list.map((w) => ({ start: Number(w.start), end: Number(w.end), word: w.word ?? w.text ?? '' })).filter((w) => Number.isFinite(w.start) && Number.isFinite(w.end) && w.end >= w.start);
  if (!words.length) throw new Error(`${file}: no words with start/end (expected [{start,end,word}])`);
  return words.sort((a, b) => a.start - b.start);
}
export function cutsOnWords(cuts, words, tol = K.CUT_WORD_TOL) {
  let on = 0, inside = 0, gap = 0;
  const off = [];
  for (const c of cuts) {
    const near = words.reduce((b, w) => { const d = Math.min(Math.abs(c - w.start), Math.abs(c - w.end)); return d < b.d ? { d, w } : b; }, { d: Infinity, w: null });
    if (near.d <= tol) { on++; off.push(c - near.w.start); }
    else if (words.some((w) => c > w.start + tol && c < w.end - tol)) inside++;
    else gap++;
  }
  const n = cuts.length;
  return { cuts: n, on_word_boundary: n ? r(on / n) : null, inside_word: n ? r(inside / n) : null, in_gap: n ? r(gap / n) : null, tolerance_s: tol,
    median_offset_from_word_start_s: off.length ? r(pct([...off].sort((a, b) => a - b), 0.5)) : null };
}

// ---- camera (core: frame differences and a shift/scale search) -----------------------------------------------------------
function bestShift(a, b, w, h, R) {
  let best = Infinity, bdx = 0, bdy = 0;
  const cnt = (w - 2 * R) * (h - 2 * R);
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    let s = 0;
    for (let y = R; y < h - R; y++) { const ob = y * w, oa = (y - dy) * w - dx; for (let x = R; x < w - R; x++) s += Math.abs(b[ob + x] - a[oa + x]); }
    s /= cnt;
    if (s < best - 1e-9 || (Math.abs(s - best) <= 1e-9 && Math.abs(dx) + Math.abs(dy) < Math.abs(bdx) + Math.abs(bdy))) { best = s; bdx = dx; bdy = dy; }
  }
  return { dx: bdx, dy: bdy, err: best };
}
function scaleErr(a, b, w, h, s, R) {
  const cx = (w - 1) / 2, cy = (h - 1) / 2;
  let e = 0, n = 0;
  for (let y = R; y < h - R; y++) for (let x = R; x < w - R; x++) {
    const sx = cx + (x - cx) / s, sy = cy + (y - cy) / s, x0 = Math.floor(sx), y0 = Math.floor(sy);
    if (x0 < 0 || y0 < 0 || x0 >= w - 1 || y0 >= h - 1) continue;
    const fx = sx - x0, fy = sy - y0, o = y0 * w + x0;
    const v = (a[o] * (1 - fx) + a[o + 1] * fx) * (1 - fy) + (a[o + w] * (1 - fx) + a[o + w + 1] * fx) * fy;
    e += Math.abs(b[y * w + x] - v); n++;
  }
  return n ? e / n : Infinity;
}
const lumaOf = (rgb, n) => { const g = new Uint8Array(n); for (let i = 0; i < n; i++) g[i] = (rgb[3 * i] * 54 + rgb[3 * i + 1] * 183 + rgb[3 * i + 2] * 19) >> 8; return g; };

// classification shared by the core and the opencv path: one measurement record per shot -> class
// m = { energy (0..1), dx, dy (mean shift per second, frame widths/heights), consistency (0..1), jitter (mean |shift| per lag, frame fraction), zoom (scale change per second) }
export function classifyMotion(m, P = K) {
  if (m.energy < P.STATIC_ENERGY && m.jitter < P.HANDHELD_MIN * 0.5 && Math.abs(m.zoom) < P.ZOOM_MIN / 2) return 'static';
  if (Math.abs(m.zoom) >= P.ZOOM_MIN && Math.abs(m.zoom) >= Math.max(Math.abs(m.dx), Math.abs(m.dy))) return m.zoom > 0 ? 'push' : 'pull';
  const mag = Math.max(Math.abs(m.dx), Math.abs(m.dy));
  if (mag >= P.PAN_MIN && m.consistency >= P.CONSISTENCY_MIN) {
    // content moving right in frame = camera panning left (a tilt likewise)
    return Math.abs(m.dx) >= Math.abs(m.dy) ? (m.dx > 0 ? 'pan_left' : 'pan_right') : (m.dy > 0 ? 'tilt_up' : 'tilt_down');
  }
  if (m.jitter >= P.HANDHELD_MIN && m.consistency < P.CONSISTENCY_MIN) return 'handheld';
  return 'subject_motion';
}
export const motionGroup = (c) => c.startsWith('pan_') ? 'pan' : c.startsWith('tilt_') ? 'tilt' : c;
export const MOTION_GROUPS = ['static', 'pan', 'tilt', 'push', 'pull', 'handheld', 'subject_motion'];

export function measureCamera(frames, w, h, shots) {
  const fps = K.SAMPLE_FPS, lag = Math.max(1, Math.round(K.LAG_S * fps)), gray = frames.map((f) => f);
  const out = [];
  for (const sh of shots) {
    const idx = []; for (let i = 0; i < gray.length; i++) { const t = i / fps; if (t >= sh.start + 0.05 && t < sh.end - 0.02) idx.push(i); }
    const pairs = []; for (let k = 0; k + lag < idx.length; k++) pairs.push([idx[k], idx[k + lag]]);
    if (pairs.length < K.MIN_PAIRS) { out.push({ ...sh, class: 'short' }); continue; }
    let e = 0, sdx = 0, sdy = 0, mag = 0, zsum = 0;
    for (const [i, j] of pairs) {
      let d = 0; for (let p = 0; p < w * h; p++) d += Math.abs(gray[j][p] - gray[i][p]);
      e += d / (w * h) / 255;                                       // per pair (one lag apart)
      const s = bestShift(gray[i], gray[j], w, h, K.SHIFT_RANGE);
      sdx += s.dx; sdy += s.dy; mag += Math.hypot(s.dx / w, s.dy / h);
      // zoom: best scale about the centre, kept only when it clearly beats the best shift
      let bz = 1, be = s.err;
      for (const sc of [0.94, 0.97, 0.985, 1.015, 1.03, 1.06]) { const er = scaleErr(gray[i], gray[j], w, h, sc, K.SHIFT_RANGE); if (er < be * K.ZOOM_WIN && er < be) { be = er; bz = sc; } }
      zsum += bz - 1;
    }
    const n = pairs.length, per = fps / lag;                      // per-lag values -> per second
    const mdx = sdx / n / w * per, mdy = sdy / n / h * per, jit = mag / n;
    const consistency = mag > 0 ? Math.hypot(sdx / n / w, sdy / n / h) / jit : 0;
    const m = { energy: e / n, dx: mdx, dy: mdy, consistency, jitter: jit, zoom: zsum / n * per };
    out.push({ ...sh, class: classifyMotion(m), dx_per_s: r(mdx, 4), dy_per_s: r(mdy, 4), zoom_per_s: r(m.zoom, 4), jitter: r(jit, 4), energy: r(m.energy, 4) });
  }
  return out;
}
export function cameraShares(shots) {
  const used = shots.filter((s) => s.class !== 'short');
  const total = used.reduce((a, s) => a + s.dur, 0) || 1;
  const byShots = {}, byTime = {};
  for (const g of MOTION_GROUPS) { byShots[g] = 0; byTime[g] = 0; }
  for (const s of used) { const g = motionGroup(s.class); byShots[g]++; byTime[g] += s.dur; }
  const n = used.length || 1;
  for (const g of MOTION_GROUPS) { byShots[g] = r(byShots[g] / n); byTime[g] = r(byTime[g] / total); }
  return { classified_shots: used.length, short_shots: shots.length - used.length, by_shots: byShots, by_time: byTime, moving_share_by_time: r(1 - byTime.static - byTime.subject_motion) };
}

// ---- grade ------------------------------------------------------------------------------------------------------------
export function measureGrade(rgbFrames, w, h) {
  const n = w * h, cw = Math.max(1, Math.round(w * 0.2)), ch = Math.max(1, Math.round(h * 0.2));
  const hist = new Float64Array(256);
  let R = 0, G = 0, B = 0, sat = 0, ys = 0, y2 = 0, black = 0, cnt = 0, centre = 0, cn = 0, corner = 0, kn = 0, frames = 0;
  for (const f of rgbFrames) {
    let fy = 0; for (let i = 0; i < n; i++) fy += (f[3 * i] * 54 + f[3 * i + 1] * 183 + f[3 * i + 2] * 19) >> 8;
    if (fy / n < 3) { black++; continue; }                       // a black (fade) frame says nothing about the grade
    frames++;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, rr = f[3 * i], gg = f[3 * i + 1], bb = f[3 * i + 2];
      const Y = (rr * 54 + gg * 183 + bb * 19) >> 8, mx = Math.max(rr, gg, bb), mn = Math.min(rr, gg, bb);
      R += rr; G += gg; B += bb; ys += Y; y2 += Y * Y; cnt++; hist[Y]++;
      if (mx > 8) sat += (mx - mn) / mx;
      const cornerish = (x < cw || x >= w - cw) && (y < ch || y >= h - ch);
      if (cornerish) { corner += Y; kn++; } else if (x >= w * 0.3 && x < w * 0.7 && y >= h * 0.3 && y < h * 0.7) { centre += Y; cn++; }
    }
  }
  if (!cnt) return { luma_mean: 0, contrast_std: 0, saturation: 0, warmth: 0, tint: 0, black_level: 0, vignette: 0, frames: 0, black_frames: black };
  const mR = R / cnt, mG = G / cnt, mB = B / cnt, mY = ys / cnt;
  const q = (p) => { let a = 0; for (let v = 0; v < 256; v++) { a += hist[v]; if (a >= p * cnt) return v; } return 255; };
  const cMean = centre / (cn || 1), kMean = corner / (kn || 1);
  return { luma_mean: r(mY, 2), contrast_std: r(Math.sqrt(Math.max(0, y2 / cnt - mY * mY)), 2), p1: q(0.01), p5: q(0.05), p50: q(0.5), p95: q(0.95), p99: q(0.99),
    black_level: q(0.01), saturation: r(sat / cnt, 3), warmth: r((mR - mB) / (mR + mB + 1), 3), tint: r((mG - (mR + mB) / 2) / (mR + mG + mB + 1), 3),
    mean_rgb: [r(mR, 1), r(mG, 1), r(mB, 1)], vignette: r(clamp((cMean - kMean) / (cMean + 1), 0, 1), 3), frames, black_frames: black };
}

// ---- captions: bands of outlined bright text ---------------------------------------------------------------------------
export function measureCaption(grayFrames, w, h) {
  const rowsHit = new Float64Array(h), rowScore = new Float64Array(h);
  const N = K.CAP_NEIGHBOUR;
  for (const f of grayFrames) {
    for (let y = 0; y < h; y++) {
      let c = 0; const o = y * w;
      for (let x = 0; x < w; x++) {
        if (f[o + x] < K.CAP_WHITE) continue;
        let dark = false;
        for (let k = Math.max(0, x - N); k <= Math.min(w - 1, x + N); k++) if (f[o + k] <= K.CAP_DARK) { dark = true; break; }
        if (dark) c++;
      }
      const sc = c / w;
      if (sc >= K.CAP_ROW_SCORE && sc <= K.CAP_MAX_SCORE) { rowsHit[y]++; rowScore[y] += sc; }
    }
  }
  const nF = grayFrames.length || 1;
  const on = Array.from({ length: h }, (_, y) => rowsHit[y] / nF >= K.CAP_PERSIST);
  const bands = [];
  for (let y = 0; y < h;) {
    if (!on[y]) { y++; continue; }
    let e = y, gap = 0;
    for (let k = y + 1; k < h && gap <= 2; k++) { if (on[k]) { e = k; gap = 0; } else gap++; }
    if ((e - y + 1) / h >= K.CAP_MIN_BAND) {
      let ps = 0; for (let k = y; k <= e; k++) ps += rowsHit[k] / nF;
      bands.push({ top: y / h, bottom: (e + 1) / h, persistence: ps / (e - y + 1) });
    }
    y = e + 1;
  }
  if (!bands.length) return { found: false, bands: [] };
  bands.sort((a, b) => b.persistence * (b.bottom - b.top) - a.persistence * (a.bottom - a.top));
  const p = bands[0], yc = (p.top + p.bottom) / 2;
  const f = K.CAP_FRAME_H;
  return { found: true, y_frac: r(yc), top_frac: r(p.top), bottom_frac: r(p.bottom), y_1920: Math.round(yc * f), height_frac: r(p.bottom - p.top), persistence: r(p.persistence),
    must_read_line_y_1920: K.CAP_MUST_READ_Y, above_must_read_line: p.bottom * f <= K.CAP_MUST_READ_Y, bands: bands.slice(0, 3).map((b) => ({ top_frac: r(b.top), bottom_frac: r(b.bottom), persistence: r(b.persistence) })) };
}

// ---- one reference -----------------------------------------------------------------------------------------------------
export function measureRef(file, { transcript = null, sceneThreshold = K.SCENE_THRESHOLD, seconds = K.MAX_SECONDS } = {}) {
  const p = probe(file), dur = Math.min(p.duration, seconds);
  const cuts = detectCuts(file, dur, sceneThreshold).filter((c) => c < dur - K.MIN_SHOT_S);
  const shots = shotsFromCuts(cuts, dur);
  const [w, h] = thumbSize(p.width, p.height);
  const rgb = rawFrames(file, dur, K.SAMPLE_FPS, w, h, 'rgb24');
  const gray = rgb.map((f) => lumaOf(f, w * h));
  const camera = measureCamera(gray, w, h, shots);
  const ch = Math.round(K.CAP_W * p.height / p.width), capFrames = rawFrames(file, dur, K.CAP_FPS, K.CAP_W, ch, 'gray');
  return {
    file: file.split(/[\\/]/).pop(), duration: r(dur, 3), width: p.width, height: p.height, fps: p.fps,
    cuts, shots: shots.length,
    pace: paceStats(shots, dur),
    cuts_on_words: transcript ? cutsOnWords(cuts, readWords(transcript)) : null,
    camera: { shots: camera, ...cameraShares(camera) },
    caption: measureCaption(capFrames, K.CAP_W, ch),
    grade: measureGrade(rgb, w, h),
  };
}

// ---- aggregate several references into one style --------------------------------------------------------------------
export function aggregate(refs) {
  const D = refs.reduce((a, x) => a + x.duration, 0);
  const wmean = (f) => r(refs.reduce((a, x) => a + (f(x) ?? 0) * x.duration, 0) / D, 3);
  const lengths = refs.flatMap((x) => x.camera.shots.map((s) => s.dur)).sort((a, b) => a - b);
  const cuts = refs.reduce((a, x) => a + x.cuts.length, 0);
  const hist = {}; for (const x of refs) for (const [k, v] of Object.entries(x.pace.histogram)) hist[k] = (hist[k] || 0) + v;
  const pace = { references: refs.length, total_seconds: r(D, 2), shots: lengths.length, cuts, cuts_per_min: r(cuts / D * 60, 2), asl_s: r(mean(lengths), 3), median_s: r(pct(lengths, 0.5), 3),
    p10_s: r(pct(lengths, 0.1), 3), p90_s: r(pct(lengths, 0.9), 3), min_s: r(lengths[0], 3), max_s: r(lengths.at(-1), 3), histogram: hist };
  const withWords = refs.filter((x) => x.cuts_on_words && x.cuts_on_words.cuts);
  const nW = withWords.reduce((a, x) => a + x.cuts_on_words.cuts, 0);
  const cow = nW ? { references_with_transcript: withWords.length, cuts: nW,
    on_word_boundary: r(withWords.reduce((a, x) => a + x.cuts_on_words.on_word_boundary * x.cuts_on_words.cuts, 0) / nW),
    inside_word: r(withWords.reduce((a, x) => a + x.cuts_on_words.inside_word * x.cuts_on_words.cuts, 0) / nW),
    in_gap: r(withWords.reduce((a, x) => a + x.cuts_on_words.in_gap * x.cuts_on_words.cuts, 0) / nW), tolerance_s: K.CUT_WORD_TOL }
    : { measured: false, reason: withWords.length ? 'the transcripts cover no cut' : 'no transcript given (--transcript a.json,b.json: [{start,end,word}])' };
  const camShares = (k) => Object.fromEntries(MOTION_GROUPS.map((g) => [g, wmean((x) => x.camera[k][g])]));
  const camera = { by_shots: camShares('by_shots'), by_time: camShares('by_time'), moving_share_by_time: wmean((x) => x.camera.moving_share_by_time) };
  const caps = refs.filter((x) => x.caption.found);
  const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };
  const caption = caps.length ? { found_in: `${caps.length}/${refs.length}`, y_frac: r(med(caps.map((x) => x.caption.y_frac))), top_frac: r(med(caps.map((x) => x.caption.top_frac))), bottom_frac: r(med(caps.map((x) => x.caption.bottom_frac))),
    y_1920: Math.round(med(caps.map((x) => x.caption.y_1920))), height_frac: r(med(caps.map((x) => x.caption.height_frac))), must_read_line_y_1920: K.CAP_MUST_READ_Y,
    above_must_read_line: med(caps.map((x) => x.caption.bottom_frac)) * K.CAP_FRAME_H <= K.CAP_MUST_READ_Y }
    : { found_in: `0/${refs.length}`, y_frac: null };
  const g = (k) => wmean((x) => x.grade[k]);
  const grade = { luma_mean: g('luma_mean'), contrast_std: g('contrast_std'), saturation: g('saturation'), warmth: g('warmth'), tint: g('tint'), black_level: g('black_level'), p5: g('p5'), p95: g('p95'), vignette: g('vignette') };
  return { pace, cuts_on_words: cow, camera, caption, grade };
}

// style grade -> the look block defaults cine-direction starts from (keys: tools/lib/look.mjs). `fine` (opencv) may add grain.
export function lookDefaults(grade, fine = null) {
  const look = {
    tone_mapping: 'ACES',
    exposure: r(clamp(grade.luma_mean / K.REF_LUMA, 0.5, 1.5), 2),
    contrast: r(clamp(grade.contrast_std / K.REF_STD, 0.7, 1.6), 2),
    saturation: r(clamp(grade.saturation / K.REF_SAT, 0.3, 1.6), 2),
    vignette: r(clamp(grade.vignette * K.VIGNETTE_GAIN, 0, 0.6), 2),
    grain: fine?.grain != null ? r(clamp(fine.grain, 0, 0.05), 3) : 0.012,
    bloom: { strength: 0.15, radius: 0.4, threshold: 0.9 },
    grade: { temperature: r(clamp(grade.warmth * K.WARMTH_GAIN, -1, 1), 2), tint: r(clamp(grade.tint * K.TINT_GAIN, -1, 1), 2), lut: null },
    scenes: {},
  };
  return look;
}

// ---- film side ------------------------------------------------------------------------------------------------------------
export const STYLE_FILE = 'direction/style.json';
export function styleRow(style) {
  const p = style.pace, c = style.camera.by_time, cap = style.caption;
  const main = Object.entries(c).filter(([k]) => !['static', 'subject_motion'].includes(k)).sort((a, b) => b[1] - a[1])[0];
  return `${style.name} (captured style, ${style.pace.references} reference(s); ASL ${p.asl_s} s, ${p.cuts_per_min} cuts/min; camera ${r(style.camera.moving_share_by_time * 100, 0)} % moving${main && main[1] > 0 ? `, mostly ${main[0]}` : ''}; captions ${cap.y_frac != null ? `at y ${cap.y_frac} of the frame (reported only)` : 'not detected'}; grade from the measured reels)`;
}
export const STYLES_DIR = () => process.env.STYLES_DIR || join(ROOT, 'styles');   // env override for tests (e2e)
export function styleFindings(filmDir, stylesDir = STYLES_DIR()) {
  const f = join(filmDir, STYLE_FILE);
  if (!existsSync(f)) return [];
  const out = [];
  let rec; try { rec = JSON.parse(readFileSync(f, 'utf8')); } catch (e) { return [`${STYLE_FILE}: ${e.message}`]; }
  if (!rec.name || !rec.look) return [`${STYLE_FILE}: needs name and look (run node tools/capture_style.mjs use ${filmDir} <name>)`];
  const errs = validateLookBlock(rec.look); for (const e of errs) out.push(`${STYLE_FILE}: ${e}`);
  const sf = join(stylesDir, `${rec.name}.json`);
  if (!existsSync(sf)) out.push(`styles/${rec.name}.json is missing (the film follows it)`);
  else if (rec.style_hash && sha16(readFileSync(sf)) !== rec.style_hash) out.push(`styles/${rec.name}.json changed since the film took it (rerun node tools/capture_style.mjs use ${filmDir} ${rec.name} --write)`);
  const card = join(filmDir, 'direction', 'director-card.md');
  if (existsSync(card)) {
    const text = readFileSync(card, 'utf8');
    if (!new RegExp(`^\\|\\s*Style\\s*\\|\\s*${rec.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'mi').test(text)) out.push(`director card has no "| Style | ${rec.name} ..." row (the film follows the captured style ${rec.name})`);
    const { block } = extractLookBlock(text);
    if (block && !rec.free_look && block.grade && Math.abs((block.grade.temperature ?? 0) - rec.look.grade.temperature) > 0.5) out.push(`look block grade.temperature ${block.grade.temperature} is more than 0.5 from the style's ${rec.look.grade.temperature}; keep the style or set "free_look": true in ${STYLE_FILE} with a reason in the card`);
  }
  return out;
}
