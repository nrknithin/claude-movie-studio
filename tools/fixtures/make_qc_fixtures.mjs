#!/usr/bin/env node
// Tiny 9:16 test MP4s for the delivered-file checks (tools/qc_final.mjs): one good file and one per failure mode, made with ffmpeg
// only (270x480, 30 fps, h264 + AAC 48 kHz, 5-6 s). Used by tools/e2e.mjs and callable on its own:
//   node tools/fixtures/make_qc_fixtures.mjs <outDir>      prints one JSON line per file: { name, file, expect }
// expect = what tools/lib/qc.mjs must report for that file: { check id: level }.
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const S = '270x480', R = 30;
const motion = (d) => `testsrc2=s=${S}:r=${R}:d=${d}`;
const flat = (d, c = '0x707070') => `color=c=${c}:s=${S}:r=${R}:d=${d}`;
const black = (d) => flat(d, 'black');
const tone = (d, db = 7) => `sine=f=440:r=48000:d=${d},volume=${db}dB`;
const quiet = (d) => `anullsrc=r=48000:cl=mono:d=${d}`;

// videoParts / audioParts: lavfi sources joined with concat
function make(file, videoParts, audioParts) {
  const n = videoParts.length, m = audioParts ? audioParts.length : 0;
  const inputs = [...videoParts, ...(audioParts || [])].flatMap((s) => ['-f', 'lavfi', '-i', s]);
  const vin = videoParts.map((_, i) => `[${i}:v]format=yuv420p,setsar=1`).map((s, i) => `${s}[v${i}]`).join(';');
  const vcat = `${videoParts.map((_, i) => `[v${i}]`).join('')}concat=n=${n}:v=1:a=0[v]`;
  const ain = (audioParts || []).map((_, i) => `[${n + i}:a]aresample=48000,aformat=channel_layouts=mono[a${i}]`).join(';');
  const acat = m ? `${audioParts.map((_, i) => `[a${i}]`).join('')}concat=n=${m}:v=0:a=1[a]` : '';
  const graph = [vin, vcat, ain, acat].filter(Boolean).join(';');
  const r = spawnSync('ffmpeg', ['-v', 'error', '-nostdin', '-y', ...inputs, '-filter_complex', graph, '-map', '[v]', ...(m ? ['-map', '[a]'] : []),
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', ...(m ? ['-c:a', 'aac', '-b:a', '128k', '-ar', '48000'] : []), '-movflags', '+faststart', file], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`ffmpeg failed for ${file}: ${(r.stderr || '').slice(-400)}`);
}

export const FIXTURES = [
  { name: 'good', video: [motion(5)], audio: [tone(5)], expect: { first_second: 'pass', black: 'pass', frozen: 'pass', silent: 'pass', loudness: 'pass', true_peak: 'pass', start_pts: 'pass' } },
  { name: 'black-open', video: [black(1), motion(4)], audio: [tone(5)], expect: { first_second: 'error', black: 'warn' } },
  { name: 'still-open', video: [flat(2.6), motion(2.4)], audio: [tone(5)], expect: { first_second: 'error' } },
  { name: 'frozen', video: [motion(2), flat(3), motion(1)], audio: [tone(6)], expect: { first_second: 'pass', frozen: 'warn' } },
  { name: 'silent', video: [motion(6)], audio: [tone(1), quiet(3), tone(2)], expect: { first_second: 'pass', silent: 'warn' } },
  { name: 'hot-peak', video: [motion(5)], audio: [`aevalsrc=exprs=clip(6*sin(2*PI*440*t)\\,-1\\,1):s=48000:d=5`], expect: { first_second: 'pass', true_peak: 'error' } },
  { name: 'no-audio', video: [motion(5)], audio: null, expect: { streams: 'error' } },
];

export function makeQcFixtures(outDir) {
  mkdirSync(outDir, { recursive: true });
  return FIXTURES.map((f) => { const file = join(outDir, `${f.name}.mp4`); make(file, f.video, f.audio); return { name: f.name, file, expect: f.expect }; });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) { console.error('usage: node tools/fixtures/make_qc_fixtures.mjs <outDir>'); process.exit(2); }
  for (const f of makeQcFixtures(resolve(process.argv[2]))) console.log(JSON.stringify(f));
}
