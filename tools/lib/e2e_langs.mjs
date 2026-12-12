// e2e part for language versions (tools/lib/lang.mjs), called by tools/e2e.mjs after the single-language film is finished:
// Malayalam is added to the finished English film, the way `/film --resume <title> --langs en,ml` does it.
// Files a skill would write come from tools/fixtures/e2e/langs/ (the translated screenplay); voices are tts_mock tones.
// Checks: a language screenplay with a missing, an extra or an out-of-order line id fails fountain_check --lang naming the id;
// only the Malayalam lines are generated and the English WAVs are untouched; a second run generates nothing; one mix per
// language; without captions the two finals have the same video frame hash and different audio; with captions the
// Malayalam frame matches tools/fixtures/e2e/reference/caption-ml.png and the English frame does not; the credits list
// the voice per language; manifest validate passes and all eight stages are done again.
// E2E_UPDATE_REFERENCE=1 rewrites the reference image from this run (look at it before committing).
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const LANGS = ['en', 'ml'];
const CAPTION_T = 0.9;                 // seconds: inside line S01_01 (starts at 0.5 s)
const MATCH_MIN = 0.85, OTHER_MAX = 0.6;

// white caption pixels of the bottom quarter of a frame -> { w, h, mask }
function captionMask(file, t, w, h) {
  const args = ['-v', 'error', ...(t == null ? [] : ['-ss', String(t)]), '-i', file, '-frames:v', '1', '-vf', t == null ? 'format=gray' : `crop=${w}:${h}:0:ih-${h},format=gray`, '-f', 'rawvideo', '-'];
  const r = spawnSync('ffmpeg', args, { maxBuffer: 64 << 20 });
  if (r.status !== 0 || r.stdout.length !== w * h) throw new Error(`cannot read a ${w}x${h} frame from ${file}: ${String(r.stderr).trim()}`);
  return Uint8Array.from(r.stdout, (v) => (v > 200 ? 1 : 0));
}
// share of the pixels of `a` that have a pixel of `b` within one pixel; score = the smaller of both directions
function overlap(a, b, w, h) {
  const near = (m, x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < w && Y < h && m[Y * w + X]) return true; } return false; };
  const dir = (p, q) => { let n = 0, hit = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (p[y * w + x]) { n++; if (near(q, x, y)) hit++; } return n ? hit / n : 0; };
  return Math.min(dir(a, b), dir(b, a));
}
const streamMd5 = (file, sel) => { const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-map', sel, '-f', 'md5', '-'], { encoding: 'utf8' }); return r.status === 0 ? r.stdout.trim() : null; };
const fileSig = (f) => `${createHash('sha256').update(readFileSync(f)).digest('hex')}:${Math.round(statSync(f).mtimeMs)}`;

export function languageVersions({ ROOT, DIR, FILM, ID, FIX, node, set, fail, log, manifest, duration }) {
  const S = 'languages';
  const ok = (name, detail = '') => { log.push({ stage: S, step: name, ok: true }); console.log(`ok   ${S.padEnd(13)} ${name.padEnd(34)} ${detail}`); };
  const check = (args, opts) => node(S, `fountain_check ${args.slice(1).join(' ')}`, 'tools/fountain_check.mjs', args, opts);

  // adding a language to a finished film: reopen from voices, then record the languages (primary first)
  node(S, 'set languages refused (film done)', 'tools/manifest.mjs', ['set', FILM, 'languages', JSON.stringify(LANGS)], { expect: 1 });
  node(S, 'manifest reset --from voices', 'tools/manifest.mjs', ['reset', FILM, '--from', 'voices']);
  set(S, [['languages', JSON.stringify(LANGS)]]);

  // language screenplay: bad versions fail naming the line id, the fixture passes
  const fixture = readFileSync(join(FIX, 'langs', 'screenplay', '_e2e-run.ml.fountain'), 'utf8').replace(/\r\n/g, '\n');   // a Windows checkout may have CRLF
  const target = join(DIR, 'screenplay', `${ID}.ml.fountain`);
  const blocks = fixture.split(/\n(?=[A-Z]+ \[\[line:)/);                       // [head, MARA block, ODD block + rest]
  const odd = blocks[2].split('\n\n')[0], rest = blocks[2].slice(odd.length);
  const bad = [
    ['missing S02_01', blocks[0] + '\n' + blocks[1] + rest.replace(/^\n\n/, '\n'), ['missing-line', 'S02_01']],
    ['extra S09_01', fixture + '\nMARA [[line: S09_01]]\nഅധികം.\n', ['extra-line', 'S09_01']],
    ['S02_01 before S01_01', blocks[0] + '\n' + odd + '\n\n' + blocks[1] + rest, ['out-of-order', 'S02_01']],
  ];
  check([FILM, '--lang', 'ml'], { expect: 1 });                                  // no file yet
  for (const [name, text, needles] of bad) {
    writeFileSync(target, text);
    const out = node(S, `fountain_check --lang ml (${name})`, 'tools/fountain_check.mjs', [FILM, '--lang', 'ml'], { expect: 1 });
    for (const n of needles) if (!out.includes(n)) fail(`${S}/fountain_check`, `${name}: output does not name ${n}:\n${out}`);
  }
  cpSync(join(FIX, 'langs'), DIR, { recursive: true });
  check([FILM, '--lang', 'ml']);

  // voices: only the new language is generated
  const dlg = join(DIR, 'audio', 'dialogue');
  const enWavs = readdirSync(dlg).filter((f) => f.endsWith('.wav')).map((f) => join(dlg, f));
  const before = enWavs.map(fileSig);
  set(S, [['stages.voices.status', 'in_progress']]);
  const counts = node(S, 'dialogue_lines --lang all', 'tools/dialogue_lines.mjs', [FILM, '--lang', 'all']);
  if (!counts.includes(`paid TTS calls needed per language: en 0, ml ${enWavs.length} (total ${enWavs.length})`)) fail(`${S}/dialogue_lines`, `per-language call count not shown as "en 0, ml ${enWavs.length}":\n${counts}`);
  const mock = node(S, 'tts_mock --lang all', 'tools/tts_mock.mjs', [FILM, '--lang', 'all']);
  if (!mock.includes('[en] 0 mock line(s) written') || !mock.includes(`[ml] ${enWavs.length} mock line(s) written`)) fail(`${S}/tts_mock`, `expected 0 en and ${enWavs.length} ml lines:\n${mock}`);
  if (enWavs.map(fileSig).join() !== before.join()) fail(`${S}/voices`, 'an English WAV changed when Malayalam was added');
  const mlWavs = readdirSync(join(dlg, 'ml')).filter((f) => f.endsWith('.wav'));
  if (mlWavs.length !== enWavs.length) fail(`${S}/voices`, `audio/dialogue/ml has ${mlWavs.length} WAV(s), expected ${enWavs.length}`);
  const again = node(S, 'tts_mock --lang ml (second run)', 'tools/tts_mock.mjs', [FILM, '--lang', 'ml']);
  if (!again.includes(`[ml] 0 mock line(s) written, ${mlWavs.length} already ok`)) fail(`${S}/tts_mock`, `second run generated lines again:\n${again}`);
  ok('only ml generated, en untouched', `${mlWavs.length} ml WAV(s), ${enWavs.length} en WAV(s) unchanged`);

  // sound: shared ambience/effects/music, one mix per language
  set(S, [['stages.sound.status', 'in_progress']]);
  node(S, 'mix --lang all', 'tools/mix.mjs', [FILM, '--lang', 'all']);
  if (!existsSync(join(DIR, 'audio', 'mix.ml.wav'))) fail(`${S}/mix`, 'audio/mix.ml.wav missing');

  // edit + final per language
  node(S, 'compose --draft --lang all', 'tools/compose.mjs', [FILM, '--draft', '--lang', 'all']);
  set(S, [['reviews.final_cut.status', 'approved'], ['reviews.final_cut.note', 'e2e']]);
  const out = (l) => join(DIR, 'out', `${ID}-final.${l}.mp4`);
  const plain = {};
  for (const l of LANGS) {                                                       // same picture: no captions -> identical video stream
    node(S, `compose --final --lang ${l} --no-captions`, 'tools/compose.mjs', [FILM, '--final', '--lang', l, '--no-captions', '--allow-mock']);
    plain[l] = { video: streamMd5(out(l), '0:v'), audio: streamMd5(out(l), '0:a') };
  }
  if (!plain.en.video || plain.en.video !== plain.ml.video) fail(`${S}/same picture`, `video frame hash differs without captions: en ${plain.en.video} ml ${plain.ml.video}`);
  if (!plain.en.audio || plain.en.audio === plain.ml.audio) fail(`${S}/audio`, `audio hash of en and ml is the same (${plain.en.audio})`);
  ok('same picture, different audio', `video md5 ${plain.en.video.replace('MD5=', '').slice(0, 12)} (both), audio differs`);
  node(S, 'compose --final --lang all', 'tools/compose.mjs', [FILM, '--final', '--lang', 'all', '--allow-mock']);
  for (const l of LANGS) if (!existsSync(out(l))) fail(`${S}/final`, `missing ${out(l)}`);
  const [de, dm] = LANGS.map((l) => duration(out(l)));
  if (!(Math.abs(de - dm) <= 0.05)) fail(`${S}/final`, `en ${de} s and ml ${dm} s differ in length`);
  if (streamMd5(out('en'), '0:v') === streamMd5(out('ml'), '0:v')) fail(`${S}/captions`, 'en and ml video are identical although captions are on');

  // Malayalam captions render: caption pixels of a frame inside line S01_01 against the reference image
  const m = manifest(), w = m.width, h = Math.round(m.height / 4);
  const refFile = join(FIX, 'reference', 'caption-ml.png');
  const ml = captionMask(out('ml'), CAPTION_T, w, h), en = captionMask(out('en'), CAPTION_T, w, h);
  if (process.env.E2E_UPDATE_REFERENCE) {
    mkdirSync(join(FIX, 'reference'), { recursive: true });
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', `${w}x${h}`, '-i', '-', '-frames:v', '1', refFile], { input: Buffer.from(ml.map((v) => v * 255)) });
    if (r.status !== 0) fail(`${S}/captions`, `cannot write ${refFile}: ${String(r.stderr).trim()}`);
    console.log(`     reference rewritten: ${refFile}`);
  }
  const ref = captionMask(refFile, null, w, h);
  const [sm, se] = [overlap(ml, ref, w, h), overlap(en, ref, w, h)];
  if (!(sm >= MATCH_MIN)) fail(`${S}/captions`, `Malayalam caption frame matches the reference only ${sm.toFixed(3)} (needs >= ${MATCH_MIN}); wrong font or shaping?`);
  if (!(se <= OTHER_MAX)) fail(`${S}/captions`, `the English caption frame also matches the Malayalam reference (${se.toFixed(3)}); the check does not discriminate`);
  ok('ml captions match reference', `match ${sm.toFixed(3)} (>= ${MATCH_MIN}); en frame vs ml reference ${se.toFixed(3)} (<= ${OTHER_MAX})`);

  const credits = readFileSync(join(DIR, 'out', 'credits.txt'), 'utf8');
  if (!/voice: \S+ \(en\), \S+ \(ml\)/.test(credits)) fail(`${S}/credits`, `credits do not list the voice per language:\n${credits}`);
  node(S, 'manifest validate', 'tools/manifest.mjs', ['validate', FILM]);
  const after = manifest();
  const notDone = Object.entries(after.stages).filter(([, s]) => s.status !== 'done').map(([k, s]) => `${k}=${s.status}`);
  if (notDone.length) fail(`${S}/stages`, `not done after the language pass: ${notDone.join(', ')}`);
  for (const l of LANGS) if (after.outputs?.languages?.[l]?.final !== `out/${ID}-final.${l}.mp4`) fail(`${S}/outputs`, `outputs.languages.${l}.final is ${after.outputs?.languages?.[l]?.final}`);
  ok('two finals, all 8 stages done', LANGS.map((l) => `out/${ID}-final.${l}.mp4`).join(', '));
  return { languages: LANGS, finals: LANGS.map((l) => join(FILM, 'out', `${ID}-final.${l}.mp4`)), caption_match: +sm.toFixed(3) };
}
