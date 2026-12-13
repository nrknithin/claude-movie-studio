// Frame-exact sound-effect placement helpers (change add-sfx-frame-sync). Zero dependencies: ffmpeg decodes, Node measures.
//   eventFrame(m, e)            global shots.json frame of an sfx item's event ("start" or a name in shot.events), null if unresolvable
//   onsetOf(file)               { attack, peak, dur } in seconds, measured on the decoded audio (cached by path+size+mtime)
//   placeSfx(tl, m, e, onsets)  { start_frame, trim, event_frame, ... } on timeline tl, or { skip: reason }
// Rules (constants below are named so they can be tuned; recorded in openspec/changes/add-sfx-frame-sync/design.md):
//   attack = first ATTACK_WIN window whose RMS reaches ATTACK_REL of the loudest window of the file
//   peak   = centre of the loudest PEAK_WIN window
//   the cue starts on a WHOLE frame: start_frame = round((event_time - anchor) * fps), so the anchor lands within half a frame
import { existsSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

export const SR = 48000;
export const ATTACK_WIN = 0.001;     // s, RMS window for the attack search
export const ATTACK_REL = 0.25;      // -12 dB below the loudest window: the first window above it is "the hit"
export const PEAK_WIN = 0.05;        // s, smoothing window for the swell peak
export const SFX_TP_TOLERANCE = 0.3;   // dB: loudnorm's measured output peak may sit this far above its target; the check fails beyond it (so the real limit is -2.2 dBTP)
export const SFX_TP_CEILING = -2.5;  // dBTP ceiling of a mix that holds frame-synced effects
export const ALIGNS = ['attack', 'peak', 'start'];
export const PEAK_WORDS = /\b(swell|rise|riser|build|crescendo|surge|ramp|growl up|sting up)/i;   // label words that default to align "peak"
export const defaultAlign = (label) => (PEAK_WORDS.test(String(label || '')) ? 'peak' : 'attack');

export function eventFrame(m, e) {
  if (!e?.event || !e.shot) return null;
  const sh = (m.shots || []).find((s) => s.id === e.shot);
  if (!sh) return null;
  if (e.event === 'start') return sh.start;
  const f = sh.events?.[e.event];
  return Number.isInteger(f) ? f : null;
}

export function measure(samples, sr = SR) {
  const w = Math.max(1, Math.round(ATTACK_WIN * sr)), n = Math.floor(samples.length / w);
  const rms = new Float64Array(n);
  let top = 0;
  for (let i = 0; i < n; i++) { let a = 0; for (let k = 0; k < w; k++) { const v = samples[i * w + k]; a += v * v; } rms[i] = Math.sqrt(a / w); if (rms[i] > top) top = rms[i]; }
  let ai = 0;
  while (ai < n && rms[ai] < top * ATTACK_REL) ai++;
  // peak: loudest PEAK_WIN window, hop = 1 window of ATTACK_WIN (running sum of squares over the rms windows)
  const span = Math.max(1, Math.round(PEAK_WIN / ATTACK_WIN)); let sum = 0, best = -1, bi = 0;
  for (let i = 0; i < n; i++) { sum += rms[i] * rms[i]; if (i >= span) sum -= rms[i - span] * rms[i - span]; if (i >= span - 1 && sum > best) { best = sum; bi = i - (span - 1) / 2; } }
  return { attack: n ? ai * ATTACK_WIN : 0, peak: n ? (bi + 0.5) * ATTACK_WIN : 0, dur: samples.length / sr };
}

const cache = new Map();
export function decodeMono(file) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', '-loglevel', 'error', '-i', file, '-vn', '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 29 });
  if (r.status !== 0) throw new Error(`ffmpeg could not decode ${file}: ${String(r.stderr).trim().split('\n').slice(-1)[0]}`);
  const b = r.stdout; return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength - (b.byteLength % 4)));
}
export function onsetOf(file) {
  if (!existsSync(file)) throw new Error(`${file}: missing`);
  const s = statSync(file), key = `${file}:${s.size}:${s.mtimeMs}`;
  if (!cache.has(key)) cache.set(key, measure(decodeMono(file)));
  return cache.get(key);
}

// Place one sfx item on timeline tl (buildTimeline result, any cut). `ons` = onsetOf(file). Returns
//   { skip } | { event_frame, comp_frame, anchor, anchor_s, start_frame, start, trim }
//   comp_frame = frame of the event on the composed timeline; start_frame = whole frame where the file's first sample is put
//   (negative start: the first `trim` s of the file are cut so the anchor still lands on the event frame).
export function placeSfx(tl, m, e, ons) {
  const ef = eventFrame(m, e);
  if (ef == null) return { skip: `event "${e.event}" not found on shot ${e.shot}` };
  const seg = tl.seg.find((x) => x.kind === 'clip' && x.id === e.shot);
  if (!seg) return { skip: 'its shot is not on the timeline' };
  const rel = ef - seg.shot.start - seg.in;
  if (rel < 0 || rel >= seg.frames) return { skip: `event frame ${ef} is outside the trimmed shot` };
  const fps = tl.fps, comp = seg.start + rel + (e.offset_frames || 0);
  const align = e.align || 'attack';
  const anchor = align === 'peak' ? ons.peak : align === 'start' ? 0 : ons.attack;
  const sf = Math.round(comp - anchor * fps);
  return { event_frame: ef, comp_frame: comp, align, anchor, anchor_s: +anchor.toFixed(4), start_frame: Math.max(0, sf), start: Math.max(0, sf) / fps, trim: sf < 0 ? -sf / fps : 0 };
}

// ---- test signals (tools/sfx_sync.mjs selftest, tools/e2e.mjs): generated, nothing downloaded ----
// 16-bit mono WAV from samples
export function wavOf(samples) {
  const n = samples.length, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), 44 + i * 2);
  return b;
}
// a struck sound: `lead` s of very quiet noise (a rustle, 5 % of full scale), then a 1 kHz burst decaying over `tail` s
export const clickSamples = (lead, tail) => { const n = Math.round((lead + tail) * SR), a = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; a[i] = t < lead ? 0.02 * Math.sin(i * 0.37) * Math.sin(i * 0.011) : 0.9 * Math.exp(-(t - lead) * 30) * Math.sin(2 * Math.PI * 1000 * t); } return a; };
// a swell: 220 Hz tone, amplitude ramps up to a peak at `peakAt` s and falls to nothing at `dur`
export const swellSamples = (peakAt, dur) => { const n = Math.round(dur * SR), a = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR, g = t < peakAt ? (t / peakAt) ** 2 : ((dur - t) / (dur - peakAt)) ** 2; a[i] = 0.8 * g * Math.sin(2 * Math.PI * 220 * t); } return a; };

