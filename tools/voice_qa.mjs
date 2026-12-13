#!/usr/bin/env node
// voice_qa.mjs - check what was actually said in each dialogue WAV (voices stage, after voice_post, before the mix).
// Usage: node tools/voice_qa.mjs films/<t> [--lines S01_01,S02_01] [--force] [--recogniser whisper|mock|none]
//                                          [--transcripts <file.json>] [--dry-run] [--json] [--lang <code>|all]
//        node tools/voice_qa.mjs --selftest
// Runs tools/py/voice_qa.py (the checks are documented there) in a Python venv this tool manages: tools/py/.venv
// (git-ignored), created with `python -m venv` and `pip install -r tools/py/requirements.txt` on first use and again when
// requirements.txt changes (progress on stderr). Speech recognition is a local Whisper model (faster-whisper `small`,
// CPU; downloaded once from the Hugging Face Hub into tools/py/.cache, no token).
// Lines checked: every audio.dialogue entry with a WAV whose text/voice/direction hash or WAV bytes changed since its
// last check (`qa_hash`); --force or --lines re-check. Per line it writes audio/qa/<wav name>.json (findings, metrics,
// transcript) and the manifest entry's `qa` (pass|warn|fail), `qa_reasons` and `qa_hash`. mix.mjs leaves out lines with
// qa fail and compose --final refuses them. A style (direction) of more than 8 words is warned: Gemini reads long
// styles aloud. Lines marked `mock: true` (tools/tts_mock.mjs) skip recognition, so e2e needs no model and no network.
// --lang <code>: the lines of one language of the manifest languages[] (tools/lib/lang.mjs). The primary language is the
// same run as without the flag; another language checks audio.languages.<code>.dialogue[] (text from the language
// screenplay, WAVs in audio/dialogue/<code>/, recognised as <code>), writes audio/qa/<code>/<wav name>.json and the qa
// fields on those entries; mix --lang and compose --final --lang then leave out / refuse that language's failed lines.
// --lang all: every language in turn (worst exit status). A film without languages[] needs no flag.
// --recogniser mock reads transcripts from --transcripts {"<shot>_<nn>": "<heard text>"} (tests). --dry-run writes nothing.
// --selftest: builds tone WAVs with ffmpeg and runs fixed cases through the helper with the mock recogniser (direction
// read aloud, wrong pitch, Malayalam transliteration, clean line); exit 0 when every case gets its expected result.
// Env (optional, not secrets): VOICE_QA_VENV, VOICE_QA_CACHE (folders), VOICE_QA_PYTHON (interpreter used to create the
// venv), VOICE_QA_RECOGNISER, VOICE_QA_MODEL (default small).
// Exit: 0 no line fails, 1 a line fails (or a selftest case is wrong), 2 usage, 3 Python/venv/recogniser not available.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { ROOT, fileHash, loadManifest, saveManifest } from './lib/manifest_lib.mjs';
import { loadEnv } from './lib/env.mjs';
import { fileURLToPath } from 'node:url';
import { audioView, langArg, langAudio, resolveLang, runForAllLanguages } from './lib/lang.mjs';

loadEnv();
const argv = process.argv.slice(2);
const VALUE = ['--lines', '--recogniser', '--transcripts', '--lang'], FLAGS = ['--force', '--dry-run', '--json', '--selftest'];
const usage = () => { console.error('usage: node tools/voice_qa.mjs films/<t> [--lines S01_01,...] [--force] [--recogniser whisper|mock|none] [--transcripts <file.json>] [--dry-run] [--json] [--lang <code>|all]\n       node tools/voice_qa.mjs --selftest'); process.exit(2); };
const val = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
if (argv.some((a, i) => a.startsWith('--') ? !(VALUE.includes(a) ? argv[i + 1] && !argv[i + 1].startsWith('--') : FLAGS.includes(a)) : false)) usage();
const filmArg = argv.find((a, i) => !a.startsWith('--') && !VALUE.includes(argv[i - 1]));
const SELFTEST = argv.includes('--selftest'), DRY = argv.includes('--dry-run'), JSON_OUT = argv.includes('--json');
if (!SELFTEST && !filmArg) usage();
const recogniser = val('--recogniser') || process.env.VOICE_QA_RECOGNISER || 'whisper';
if (!['whisper', 'mock', 'none'].includes(recogniser)) usage();

const PYDIR = join(ROOT, 'tools', 'py');
const VENV = resolve(process.env.VOICE_QA_VENV || join(PYDIR, '.venv'));
const CACHE = resolve(process.env.VOICE_QA_CACHE || join(PYDIR, '.cache'));
const REQ = join(PYDIR, 'requirements.txt');
const venvPy = join(VENV, process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
const stop = (code, msg) => { console.error(`voice_qa: ${msg}`); process.exit(code); };

// ---- venv (design 6): created on first use, reinstalled when requirements.txt changes ---------------------------------
function ensureVenv() {
  const want = createHash('sha256').update(readFileSync(REQ)).digest('hex');
  const stamp = join(VENV, '.requirements.sha256');
  if (existsSync(venvPy) && existsSync(stamp) && readFileSync(stamp, 'utf8').trim() === want) return;
  if (!existsSync(venvPy)) {
    const candidates = process.env.VOICE_QA_PYTHON ? [process.env.VOICE_QA_PYTHON] : process.platform === 'win32' ? ['python', 'py'] : ['python3', 'python'];
    const py = candidates.find((c) => spawnSync(c, ['--version'], { encoding: 'utf8' }).status === 0);
    if (!py) stop(3, `Python 3 not found (tried ${candidates.join(', ')}). Install Python 3.10 or newer, or set VOICE_QA_PYTHON to its path. Voice QA cannot run without it, so the voices stage stops here.`);
    console.error(`voice_qa: creating the Python venv ${VENV}`);
    if (spawnSync(py, ['-m', 'venv', VENV], { stdio: ['ignore', 2, 2] }).status !== 0) stop(3, `could not create the venv with ${py} -m venv`);
  }
  console.error('voice_qa: installing tools/py/requirements.txt into the venv (one-off, a few minutes; needs PyPI)');
  const r = spawnSync(venvPy, ['-m', 'pip', 'install', '--quiet', '--disable-pip-version-check', '-r', REQ], { stdio: ['ignore', 2, 2] });
  if (r.status !== 0) stop(3, 'pip install failed (see above); voice QA cannot run');
  writeFileSync(stamp, want + '\n');
}
function helper(job) {
  ensureVenv();
  const tmp = mkdtempSync(join(tmpdir(), 'voiceqa-')), jf = join(tmp, 'job.json');
  writeFileSync(jf, JSON.stringify(job));
  const r = spawnSync(venvPy, [join(PYDIR, 'voice_qa.py'), '--job', jf], { encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 2] });
  rmSync(tmp, { recursive: true, force: true });
  if (r.status === 3) process.exit(3);
  if (r.status !== 0) stop(3, `tools/py/voice_qa.py exited ${r.status}`);
  return JSON.parse(r.stdout).lines;
}
// language of a line: the entry's `lang` when set, else by script (Indic blocks), else the manifest language, else en
const SCRIPT = [[0x0900, 'hi'], [0x0980, 'bn'], [0x0A00, 'pa'], [0x0A80, 'gu'], [0x0B00, 'or'], [0x0B80, 'ta'], [0x0C00, 'te'], [0x0C80, 'kn'], [0x0D00, 'ml']];
const langOf = (text, fallback) => { for (const ch of text) { const b = ch.codePointAt(0) & ~0x7F, hit = SCRIPT.find(([s]) => s === b); if (hit) return hit[1]; } return fallback || 'en'; };
const words = (s) => String(s || '').trim().split(/\s+/).filter(Boolean).length;
const STYLE_MAX_WORDS = 8;

// ---- selftest -----------------------------------------------------------------------------------------------------
function selftest() {
  const tmp = mkdtempSync(join(tmpdir(), 'voiceqa-self-'));
  // a "voice": tone with slow vibrato (about +-1.9 semitones), normalised by the real tools/voice_post.mjs
  const tone = (name, hz, dur) => {
    const raw = join(tmp, `raw-${name}`), f = join(tmp, name);
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `aevalsrc=0.2*sin(2*PI*${hz}*t+${(hz * 0.11 / 1.5).toFixed(2)}*sin(2*PI*1.5*t)):s=24000:d=${dur}`,
      '-af', `afade=t=in:d=0.03,afade=t=out:st=${dur - 0.03}:d=0.03`, '-ac', '1', '-c:a', 'pcm_s16le', raw], { encoding: 'utf8' });
    if (r.status !== 0) stop(1, `selftest: ffmpeg failed: ${r.stderr}`);
    const p = spawnSync(process.execPath, [join(ROOT, 'tools', 'voice_post.mjs'), raw, f], { encoding: 'utf8' });
    if (p.status !== 0) stop(1, `selftest: voice_post failed: ${p.stderr}`);
    return f;
  };
  const LONG = 'Say in Malayalam, teasing and relaxed, a young woman standing at a doorway at night';
  const ML = 'ശൂന്യം. നിന്റെ പ്രേതം നാണക്കാരിയാണ്.';
  const L = (id, wav, text, direction, cue, voice, extra = {}) => ({ id, wav, text, direction, cue, voice, lang: langOf(text), window_s: 10, mock: false, ...extra });
  const cases = [
    { line: L('clean', tone('clean.wav', 200, 1.5), 'You are late again, Odd.', 'Say quietly', 'Mara', 'Kore'), heard: 'You are late again, Odd.', status: 'pass' },
    { line: L('second', tone('second.wav', 205, 1.2), 'Sit down and drink.', 'Say flatly', 'Mara', 'Kore'), heard: 'Sit down and drink.', status: 'pass' },
    { line: L('leak', tone('leak.wav', 200, 7.0), ML, LONG, 'Riya', 'Leda'), heard: `Sain Malayalam, teasing and relaxed, a young woman standing at a doorway at night. Shunyam, Nindya prethan naanakari anu.`,
      status: 'fail', has: ['direction leak', 'length 3.2x'] },
    { line: L('short-style', tone('short.wav', 200, 2.0), ML, 'Say teasingly', 'Riya', 'Leda'), heard: 'Shunyam, Nindya prethan naanakari anu.', status: 'pass', cerMax: 0.45 },
    { line: L('wrong-voice', tone('wrong.wav', (200 * 2 ** (6 / 12)).toFixed(1), 1.2), 'I was not late.', 'Say quietly', 'Mara', 'Kore'), heard: 'I was not late.',
      status: 'fail', has: ['pitch: Mara median', 'semitones above Mara\'s baseline'] },
    { line: L('wrong-words', tone('words.wav', 300, 1.5), 'The kettle is still warm.', 'Say warmly', 'Odd', 'Puck'), heard: 'Thank you for watching, see you next time.', status: 'fail', has: ['words: character error rate'] },
    { line: L('same-word', tone('same.wav', 300, 1.3), 'Say it quietly, please.', 'Say quietly', 'Odd', 'Puck'), heard: 'Say it quietly, please.', status: 'pass' },
    // short lines: a slow one-word take is not added speech (0.6 s for 1 syllable is 2.4x the estimate), and a Malayalam
    // transcript in Malayalam script must survive the pipe from the helper (Windows code pages) and compare equal
    { line: L('one-word', tone('one.wav', 300, 0.6), 'No.', 'Say flatly', 'Odd', 'Puck'), heard: 'No.', status: 'pass' },
    { line: L('ml-script', tone('mlscript.wav', 200, 2.0), ML, 'Say teasingly', 'Riya', 'Leda'), heard: ML, status: 'pass', cerMax: 0 },
    { line: L('mock-tone', tone('mock.wav', 300, 1.0), 'Fine.', '', 'Odd', 'Puck', { mock: true }), status: 'pass' },
  ];
  const transcripts = Object.fromEntries(cases.filter((c) => c.heard).map((c) => [c.line.id, c.heard]));
  const res = helper({ recogniser: 'mock', transcripts, baselines: {}, lines: cases.map((c) => c.line) });
  rmSync(tmp, { recursive: true, force: true });
  let bad = 0;
  for (const c of cases) {
    const r = res.find((x) => x.id === c.line.id), msgs = r.findings.map((f) => f.msg);
    const miss = (c.has || []).filter((h) => !msgs.some((m) => m.includes(h)));
    const ok = r.status === c.status && !miss.length && (c.cerMax == null || r.metrics.cer <= c.cerMax);
    if (!ok) bad++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${c.line.id.padEnd(12)} ${r.status.padEnd(5)} (expected ${c.status})${r.metrics.cer != null ? ` cer ${r.metrics.cer}` : ''}${msgs.length ? '  ' + msgs.join(' | ') : ''}${miss.length ? `  MISSING: ${miss.join(' | ')}` : ''}`);
  }
  console.log(bad ? `voice_qa selftest: ${bad} of ${cases.length} case(s) wrong` : `voice_qa selftest: ${cases.length} case(s) ok`);
  process.exit(bad ? 1 : 0);
}
if (SELFTEST) selftest();

// ---- film run -----------------------------------------------------------------------------------------------------
const filmDir = resolve(filmArg);
const m = loadManifest(filmDir);
// language versions: one run per language; another language than the primary has its own entries, WAV folder and reports
let lang, L;
try { lang = langArg(argv); } catch (e) { stop(2, e.message); }
if (lang === 'all') process.exit(runForAllLanguages(fileURLToPath(import.meta.url), argv, m));
try { L = resolveLang(m, lang); } catch (e) { stop(2, e.message); }
const other = !!L && !L.primary, QA_DIR = other ? `audio/qa/${L.code}` : 'audio/qa', TAG = L ? ` [${L.code}]` : '';
const listed = spawnSync(process.execPath, [join(ROOT, 'tools', 'dialogue_lines.mjs'), filmDir, '--json', ...(lang ? ['--lang', lang] : [])], { encoding: 'utf8', maxBuffer: 64 << 20 });
// exit 1 = untranslated line(s) of another language: they have no WAV and are listed as such
if (listed.status !== 0 && !(other && listed.status === 1)) stop(2, `dialogue_lines failed: ${(listed.stderr || '').trim()}`);
const rows = JSON.parse(listed.stdout).lines;
const only = val('--lines')?.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
let transcripts = {};
if (val('--transcripts')) { try { transcripts = JSON.parse(readFileSync(resolve(val('--transcripts')), 'utf8')); } catch (e) { stop(2, `cannot read --transcripts: ${e.message}`); } }

const entries = audioView(m, L).audio?.dialogue || [];
const items = [];            // every line with its entry
for (const r of rows) {
  const id = `${r.shot}_${String(r.n).padStart(2, '0')}`;
  const e = entries.find((x) => x.shot === r.shot && x.cue === r.cue && x.line === r.line);
  const wav = join(filmDir, r.file), has = !!e && existsSync(wav);
  const qaHash = has ? createHash('sha1').update(JSON.stringify([r.hash, fileHash(wav)])).digest('hex').slice(0, 12) : null;
  const picked = only ? only.includes(id.toLowerCase()) : true;
  const due = has && picked && (argv.includes('--force') || !!only || !e.qa || e.qa_hash !== qaHash);
  items.push({ id, r, e, wav, has, qaHash, due, report: `${QA_DIR}/${basename(r.file).replace(/\.wav$/i, '')}.json` });
}
if (only) for (const o of only) if (!items.some((i) => i.id.toLowerCase() === o)) stop(2, `--lines: no dialogue line ${o} (ids look like S01_01)`);

// pitch baselines per character and voice: lines that passed earlier and are not re-checked now
const baselines = {};
for (const it of items) {
  if (it.due || !it.has || !['pass', 'warn'].includes(it.e.qa) || !existsSync(join(filmDir, it.report))) continue;
  let hz; try { hz = JSON.parse(readFileSync(join(filmDir, it.report), 'utf8')).metrics?.pitch_hz; } catch { /* unreadable report: no baseline from it */ }
  if (hz) (baselines[`${it.r.cue}|${it.e.voice ?? null}`] ||= []).push(hz);
}
const due = items.filter((i) => i.due);
const results = due.length ? helper({ recogniser, model: process.env.VOICE_QA_MODEL || 'small', cache: CACHE, transcripts, baselines,
  lines: due.map((it) => ({ id: it.id, wav: it.wav, text: it.r.line, direction: it.e.direction || '', lang: it.e.lang || (other ? L.code : langOf(it.r.line, L?.code || m.language)),
    cue: it.r.cue, voice: it.e.voice ?? null, window_s: it.r.window_s, mock: !!it.e.mock })) }) : [];

const LEVEL = { pass: 0, warn: 1, fail: 2 };
if (!DRY && due.length) mkdirSync(join(filmDir, QA_DIR), { recursive: true });
for (const it of due) {
  const res = results.find((x) => x.id === it.id);
  const n = words(it.e.direction);
  if (n > STYLE_MAX_WORDS) res.findings.push({ check: 'style', level: 'warn', msg: `style has ${n} words (at most ${STYLE_MAX_WORDS}: a short delivery cue such as "Say teasingly")`, fix: 'shorten the direction; descriptions belong in casting' });
  res.status = ['pass', 'warn', 'fail'][Math.max(LEVEL[res.status], ...res.findings.map((f) => LEVEL[f.level]))];
  it.res = res;
  if (DRY) continue;
  writeFileSync(join(filmDir, it.report), JSON.stringify({ id: it.id, shot: it.r.shot, cue: it.r.cue, line: it.r.line, direction: it.e.direction || '', voice: it.e.voice ?? null,
    file: it.r.file, mock: !!it.e.mock, lang: res.lang, recogniser: res.recogniser, status: res.status, findings: res.findings, metrics: res.metrics, qa_hash: it.qaHash }, null, 2) + '\n');
  Object.assign(it.e, { qa: res.status, qa_reasons: res.findings.map((f) => f.msg), qa_hash: it.qaHash });
}
if (!DRY && due.length) {
  const mm = loadManifest(filmDir);
  for (const it of due) { const e = (langAudio(mm, L).dialogue || []).find((x) => x.shot === it.r.shot && x.cue === it.r.cue && x.line === it.r.line); if (e) Object.assign(e, { qa: it.e.qa, qa_reasons: it.e.qa_reasons, qa_hash: it.e.qa_hash }); }
  saveManifest(filmDir, mm);
}

const table = items.map((it) => {
  const status = it.res?.status ?? (it.has ? it.e.qa ?? 'unchecked' : 'no wav');
  return { id: it.id, cue: it.r.cue, file: it.r.file, status, checked: !!it.res, mock: !!it.e?.mock,
    reasons: it.res ? it.res.findings.map((f) => f.msg) : it.e?.qa_reasons || [], fixes: it.res ? it.res.findings.filter((f) => f.fix && f.level === 'fail').map((f) => f.fix) : [],
    report: it.has ? it.report : null };
});
const count = (s) => table.filter((t) => t.status === s).length;
const failed = table.filter((t) => t.status === 'fail');
if (JSON_OUT) console.log(JSON.stringify({ film: basename(filmDir), ...(L ? { lang: L.code } : {}), recogniser, dry_run: DRY, checked: due.length, pass: count('pass'), warn: count('warn'), fail: failed.length, lines: table }, null, 2));
else {
  for (const t of table) {
    console.log(`${t.id}  ${t.cue.padEnd(10)} ${t.status.padEnd(9)} ${t.checked ? 'checked' : 'kept   '}${t.mock ? ' mock' : ''}${t.reasons.length ? '  ' + t.reasons.join(' | ') : ''}`);
    for (const f of t.fixes) console.log(`        fix: ${f}`);
  }
  console.log(`voice_qa:${TAG} ${due.length} line(s) checked${DRY ? ' (dry run, nothing written)' : ''}, ${items.length - due.length} kept; ${count('pass')} pass, ${count('warn')} warn, ${failed.length} fail${count('no wav') ? `, ${count('no wav')} without a WAV` : ''}${count('unchecked') ? `, ${count('unchecked')} unchecked` : ''}`);
  if (failed.length) console.log(`failed line(s)${TAG} are left out of the mix and refused by compose --final: ${failed.map((t) => t.id).join(', ')}. Regenerating is a paid TTS call: ask the user first.`);
}
process.exit(failed.length ? 1 : 0);
