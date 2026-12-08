#!/usr/bin/env node
// voice_post.mjs - post-process one TTS take into a dialogue WAV. Needs ffmpeg. Zero deps.
// Usage: node tools/voice_post.mjs <raw.wav> <out.wav>
//   1. trim leading and trailing silence (-50 dB, 50 ms)
//   2. loudnorm pass 1 measures (print_format=json); pass 2 applies the measured values (linear=true)
//      to -16 LUFS integrated, -1.5 dBTP true peak, LRA 11; output 48 kHz mono 16-bit PCM
//   3. measure the result with ebur128=peak=true
// Prints "I=<lufs> TP=<dbtp> dur=<s>". Exit 0 ok, 1 when |I+16| > 1 or TP > -1.5 (or ffmpeg fails), 2 usage.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const args = process.argv.slice(2);
if (args.length !== 2 || args.some((a) => a.startsWith('--'))) { console.error('Usage: node tools/voice_post.mjs <raw.wav> <out.wav>'); process.exit(2); }
const [raw, out] = args.map((a) => resolve(a));
if (!existsSync(raw)) { console.error(`no such file: ${raw}`); process.exit(2); }
const TARGET = { I: -16, TP: -1.5, LRA: 11 };
const ff = (a) => spawnSync('ffmpeg', ['-hide_banner', '-nostdin', ...a], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const trim = 'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse,' +
  'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse';
const fail = (msg) => { console.error(`voice_post: ${msg}`); process.exit(1); };

// pass 1: measure the trimmed take
const p1 = ff(['-i', raw, '-af', `${trim},loudnorm=I=${TARGET.I}:TP=${TARGET.TP}:LRA=${TARGET.LRA}:print_format=json`, '-f', 'null', '-']);
const js = /\{[^{}]*"input_i"[^{}]*\}/.exec(p1.stderr || '');
if (p1.status !== 0 || !js) fail(`loudnorm measurement failed\n${(p1.stderr || '').slice(-1500)}`);
const me = JSON.parse(js[0]);
if (!Number.isFinite(+me.input_i)) fail(`take is silent or too short to measure (input_i=${me.input_i})`);

// pass 2: apply the measured values
mkdirSync(dirname(out), { recursive: true });
const tmp = out.replace(/\.wav$/i, '') + `.part${process.pid}.wav`;
const ln = `loudnorm=I=${TARGET.I}:TP=${TARGET.TP}:LRA=${TARGET.LRA}:measured_I=${me.input_i}:measured_TP=${me.input_tp}:` +
  `measured_LRA=${me.input_lra}:measured_thresh=${me.input_thresh}:offset=${me.target_offset}:linear=true`;
const p2 = ff(['-y', '-loglevel', 'error', '-i', raw, '-af', `${trim},${ln}`, '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le', tmp]);
if (p2.status !== 0) { rmSync(tmp, { force: true }); fail(`loudnorm pass 2 failed\n${(p2.stderr || '').slice(-1500)}`); }

// measure the result
const p3 = ff(['-i', tmp, '-af', 'ebur128=peak=true', '-f', 'null', '-']);
const sum = (p3.stderr || '').slice((p3.stderr || '').lastIndexOf('Summary:'));
const I = +(/I:\s*(-?[\d.]+|-inf)\s*LUFS/.exec(sum)?.[1]);
const TP = +(/Peak:\s*(-?[\d.]+|-inf)\s*dBFS/.exec(sum.slice(sum.indexOf('True peak')))?.[1]);
const pr = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', tmp], { encoding: 'utf8' });
const dur = +(+pr.stdout.trim()).toFixed(3);
if (p3.status !== 0 || !Number.isFinite(I) || !Number.isFinite(dur)) { rmSync(tmp, { force: true }); fail(`measurement failed\n${(p3.stderr || '').slice(-1500)}`); }
renameSync(tmp, out);
console.log(`I=${I.toFixed(1)} TP=${Number.isFinite(TP) ? TP.toFixed(1) : '-inf'} dur=${dur}`);
const bad = [];
if (Math.abs(I - TARGET.I) > 1) bad.push(`integrated ${I.toFixed(1)} LUFS is outside ${TARGET.I} ±1 LU`);
if (Number.isFinite(TP) && TP > TARGET.TP) bad.push(`true peak ${TP.toFixed(1)} dBTP is above ${TARGET.TP}`);
if (bad.length) { console.error(`voice_post: ${bad.join('; ')} (${out} written for inspection; do not keep it)`); process.exit(1); }
