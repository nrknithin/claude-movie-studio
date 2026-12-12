#!/usr/bin/env node
// tts_mock.mjs - offline stand-in for the voices stage's Gemini TTS calls (npm run e2e). Needs ffmpeg. Zero deps.
// Usage: node tools/tts_mock.mjs films/<t>
// For every dialogue line that dialogue_lines.mjs reports missing or stale: casts the cue to voice "Mock" when it has no
// cast_voices entry, writes a tone WAV (one pitch per cue, length = words / 2.5 s, at most 85 % of the line's window) to
// films/_tts-out/mock/, runs tools/voice_post.mjs on it into audio/dialogue/<shot>_<nn>_<cue-slug>.wav, and writes the
// manifest audio.dialogue[] entry the voices skill would write, plus `mock: true`. compose --final refuses mock lines
// unless --allow-mock (which only e2e passes), so tone placeholders never reach a real final.
// Sets audio.status and stages.voices.status done when every line is ok. Makes no network call.
// Exit: 0 ok, 1 a line failed, 2 usage.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ROOT, loadManifest, saveManifest, touchStage } from './lib/manifest_lib.mjs';

const dir = process.argv[2];
if (!dir || dir.startsWith('--')) { console.error('usage: node tools/tts_mock.mjs films/<t>'); process.exit(2); }
const filmDir = resolve(dir);
const node = (args) => execFileSync(process.execPath, args, { encoding: 'utf8' });

const m = loadManifest(filmDir);
m.cast_voices ||= {};
const lines0 = JSON.parse(node([join(ROOT, 'tools', 'dialogue_lines.mjs'), filmDir, '--json'])).lines;
for (const l of lines0) if (!m.cast_voices[l.cue]) m.cast_voices[l.cue] = { voice: 'Mock', reason: 'e2e mock (no TTS call)' };
saveManifest(filmDir, m);

const { fps, lines } = JSON.parse(node([join(ROOT, 'tools', 'dialogue_lines.mjs'), filmDir, '--json']));
const rawDir = join(ROOT, 'films', '_tts-out', 'mock');
mkdirSync(rawDir, { recursive: true }); mkdirSync(join(filmDir, 'audio', 'dialogue'), { recursive: true });
const cues = [...new Set(lines.map((l) => l.cue))];
let made = 0, failed = 0;
const m2 = loadManifest(filmDir);
m2.audio.dialogue ||= [];
for (const l of lines) {
  if (l.wav === 'ok') continue;
  const words = l.line.split(/\s+/).filter(Boolean).length;
  const dur = Math.max(0.4, Math.min(words / 2.5, l.window_s * 0.85));
  const freq = 180 + 60 * cues.indexOf(l.cue);
  const raw = join(rawDir, `${l.shot}_${String(l.n).padStart(2, '0')}.wav`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `sine=f=${freq}:d=${dur.toFixed(2)}`, '-af', 'afade=t=in:d=0.05,afade=t=out:st=' + (dur - 0.05).toFixed(2) + ':d=0.05', '-ar', '24000', '-ac', '1', raw]);
  let out;
  try { out = node([join(ROOT, 'tools', 'voice_post.mjs'), raw, join(filmDir, l.file)]); }
  catch (e) { console.error(`${l.shot}_${l.n} ${l.cue}: voice_post failed: ${String(e.stdout || e.message).trim()}`); failed++; continue; }
  const d = Number((out.match(/dur=([\d.]+)/) || [])[1]);
  const entry = { shot: l.shot, cue: l.cue, line: l.line, voice: l.voice, direction: l.direction, hash: l.hash, file: l.file,
    start: +(l.start / fps).toFixed(3), dur: d, end: +(l.start / fps + d).toFixed(3), status: d > l.window_s ? 'overrun' : 'ok', mock: true };
  const i = m2.audio.dialogue.findIndex((x) => x.shot === l.shot && x.cue === l.cue && x.line === l.line);
  if (i >= 0) m2.audio.dialogue[i] = { ...m2.audio.dialogue[i], ...entry }; else m2.audio.dialogue.push(entry);
  made++;
  console.log(`${l.shot}_${String(l.n).padStart(2, '0')} ${l.cue}: mock ${d.toFixed(2)} s (${freq} Hz) -> ${l.file}`);
}
if (!failed) { m2.audio.status = 'done'; touchStage(m2, 'voices', { status: 'done', note: `${made} mock line(s), no TTS calls` }); }
saveManifest(filmDir, m2);
console.log(`${made} mock line(s) written, ${lines.length - made} already ok${failed ? `, ${failed} failed` : ''}`);
process.exit(failed ? 1 : 0);
