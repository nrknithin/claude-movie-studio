#!/usr/bin/env node
// tts_mock.mjs - offline stand-in for the voices stage's Gemini TTS calls (npm run e2e). Needs ffmpeg. Zero deps.
// Usage: node tools/tts_mock.mjs films/<t> [--lang <code>|all]
// For every dialogue line that dialogue_lines.mjs reports missing or stale: casts the cue to voice "Mock" when it has no
// cast_voices entry, writes a tone WAV (one pitch per cue, length = words / 2.5 s, at most 85 % of the line's window) to
// films/_tts-out/mock/, runs tools/voice_post.mjs on it into audio/dialogue/<shot>_<nn>_<cue-slug>.wav, and writes the
// manifest audio.dialogue[] entry the voices skill would write, plus `mock: true`. compose --final refuses mock lines
// unless --allow-mock (which only e2e passes), so tone placeholders never reach a real final.
// Sets audio.status and stages.voices.status done when every line is ok. Makes no network call.
// --lang <code>: mock lines for one language of the manifest languages[] (tools/lib/lang.mjs): another language reads its
// text from screenplay/<id>.<code>.fountain, casts into cast_voices.<code>, writes audio/dialogue/<code>/ and
// audio.languages.<code>.dialogue[] (tone pitch shifted per language), and leaves the primary language's files alone.
// --lang all: every language in turn. With several languages the voices stage is done only when every language is.
// Exit: 0 ok, 1 a line failed, 2 usage.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, loadManifest, saveManifest, touchStage } from './lib/manifest_lib.mjs';
import { dialogueDir, langArg, langAudio, languagesOf, otherLanguages, resolveLang, runForAllLanguages } from './lib/lang.mjs';

const argv = process.argv.slice(2);
const dir = argv.find((a, i) => !a.startsWith('--') && argv[i - 1] !== '--lang');
let lang, L;
try { lang = langArg(argv); } catch (e) { console.error(e.message); process.exit(2); }
if (!dir || argv.some((a, i) => a.startsWith('--') ? a !== '--lang' : a !== dir && argv[i - 1] !== '--lang')) { console.error('usage: node tools/tts_mock.mjs films/<t> [--lang <code>|all]'); process.exit(2); }
const filmDir = resolve(dir);
const node = (args) => execFileSync(process.execPath, args, { encoding: 'utf8' });

const m = loadManifest(filmDir);
if (lang === 'all') process.exit(runForAllLanguages(fileURLToPath(import.meta.url), argv, m));
try { L = resolveLang(m, lang); } catch (e) { console.error(`tts_mock: ${e.message}`); process.exit(2); }
const other = !!L && !L.primary, langArgs = L ? ['--lang', L.code] : [], tag = L ? `[${L.code}] ` : '';
const listLines = () => {
  try { return JSON.parse(node([join(ROOT, 'tools', 'dialogue_lines.mjs'), filmDir, '--json', ...langArgs])); }
  catch (e) { console.error(`tts_mock: ${tag}dialogue_lines failed (untranslated lines? run node tools/fountain_check.mjs ${dir} --lang ${L?.code})`); process.exit(1); }
};
m.cast_voices ||= {};
const cast = other ? (m.cast_voices[L.code] ||= {}) : m.cast_voices;
for (const l of listLines().lines) if (!cast[l.cue]) cast[l.cue] = { voice: 'Mock', reason: 'e2e mock (no TTS call)' };
saveManifest(filmDir, m);

const { fps, lines } = listLines();
const rawDir = join(ROOT, 'films', '_tts-out', 'mock', ...(other ? [L.code] : []));
mkdirSync(rawDir, { recursive: true }); mkdirSync(join(filmDir, ...dialogueDir(L).split('/')), { recursive: true });
const cues = [...new Set(lines.map((l) => l.cue))];
let made = 0, failed = 0;
const m2 = loadManifest(filmDir);
const la = langAudio(m2, L);
la.dialogue ||= [];
for (const l of lines) {
  if (l.wav === 'ok') continue;
  const words = l.line.split(/\s+/).filter(Boolean).length;
  const dur = Math.max(0.4, Math.min(words / 2.5, l.window_s * 0.85));
  const freq = 180 + 60 * cues.indexOf(l.cue) + (other ? 35 * languagesOf(m).indexOf(L.code) : 0);
  const raw = join(rawDir, `${l.shot}_${String(l.n).padStart(2, '0')}.wav`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `sine=f=${freq}:d=${dur.toFixed(2)}`, '-af', 'afade=t=in:d=0.05,afade=t=out:st=' + (dur - 0.05).toFixed(2) + ':d=0.05', '-ar', '24000', '-ac', '1', raw]);
  let out;
  try { out = node([join(ROOT, 'tools', 'voice_post.mjs'), raw, join(filmDir, l.file)]); }
  catch (e) { console.error(`${l.shot}_${l.n} ${l.cue}: voice_post failed: ${String(e.stdout || e.message).trim()}`); failed++; continue; }
  const d = Number((out.match(/dur=([\d.]+)/) || [])[1]);
  const entry = { shot: l.shot, cue: l.cue, line: l.line, voice: l.voice, direction: l.direction, hash: l.hash, file: l.file,
    start: +(l.start / fps).toFixed(3), dur: d, end: +(l.start / fps + d).toFixed(3), status: d > l.window_s ? 'overrun' : 'ok', mock: true };
  const i = la.dialogue.findIndex((x) => x.shot === l.shot && x.cue === l.cue && x.line === l.line);
  if (i >= 0) la.dialogue[i] = { ...la.dialogue[i], ...entry }; else la.dialogue.push(entry);
  made++;
  console.log(`${tag}${l.shot}_${String(l.n).padStart(2, '0')} ${l.cue}: mock ${d.toFixed(2)} s (${freq} Hz) -> ${l.file}`);
}
if (!failed) {
  la.status = 'done';
  // several languages: the stage is done only when the primary and every other language are done
  const open = [...(m2.audio.status === 'done' ? [] : [languagesOf(m2)[0] || 'primary']), ...otherLanguages(m2).filter((c) => m2.audio.languages?.[c]?.status !== 'done')];
  if (open.length) console.log(`${tag}voices stage stays ${m2.stages.voices.status}: language(s) not done: ${open.join(', ')}`);
  else touchStage(m2, 'voices', { status: 'done', note: `${other || languagesOf(m2).length > 1 ? 'mock lines for ' + (languagesOf(m2).join(', ') || 'the film') : made + ' mock line(s)'}, no TTS calls` });
}
saveManifest(filmDir, m2);
console.log(`${tag}${made} mock line(s) written, ${lines.length - made} already ok${failed ? `, ${failed} failed` : ''}`);
process.exit(failed ? 1 : 0);
