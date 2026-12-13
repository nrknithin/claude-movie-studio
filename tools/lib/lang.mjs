// Language versions (one film, several languages; shared picture). Zero dependencies.
// Shared by fountain_check --lang, dialogue_lines, tts_mock, mix, compose, manifest validate and the credits builder.
//
// Manifest: `languages: ["en","ml"]` (codes; the FIRST is the primary language). A film without `languages` is a
// single-language film and every tool behaves as before.
// Layout: the primary language keeps the single-language layout, every other language <lang> has its own:
//   text      primary: direction/shots.json dialogue[].line     other: screenplay/<id>.<lang>.fountain, by line id
//   casting   primary: cast_voices.<Character>                  other: cast_voices.<lang>.<Character>
//   WAVs      primary: audio/dialogue/*.wav                     other: audio/dialogue/<lang>/*.wav
//   entries   primary: audio.dialogue[]                         other: audio.languages.<lang>.dialogue[]
//   mix       primary: audio/mix.wav (audio.mix, mix_hash)      other: audio/mix.<lang>.wav (audio.languages.<lang>.mix, mix_hash)
//   output    every language: out/<id>-<mode>.<lang>.mp4 (outputs.languages.<lang>.<mode>); without --lang: out/<id>-<mode>.mp4
// Line id = <shot>_<nn> (nn = 1-based index in that shot's dialogue[], two digits): the id tools/dialogue_lines.mjs prints
// and the WAV name starts with. A language screenplay has the primary's sluglines and one dialogue block per line id, the
// id in a note on the cue line; cues stay the registry names (Latin, upper case), action lines are optional:
//   MARA [[line: S01_01]]
//   നീ വൈകി.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import { cueName, readDialogue, readScenes, screenplayFile } from './screenplay.mjs';

export const LANG_CODE = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/;
export const languagesOf = (m) => (Array.isArray(m?.languages) ? m.languages : []);
export const otherLanguages = (m) => languagesOf(m).slice(1);

// --lang value from argv: undefined (no flag), a code, or 'all'. Throws on a missing value.
export function langArg(argv) {
  const i = argv.indexOf('--lang');
  if (i < 0) return undefined;
  const v = argv[i + 1];
  if (!v || v.startsWith('--')) throw new Error('--lang needs a language code (or "all")');
  return v;
}
// -> null (no --lang: single-language behaviour) | { code, primary }. Throws when the code is not in manifest languages[].
export function resolveLang(m, lang) {
  if (!lang) return null;
  const ls = languagesOf(m);
  if (!ls.includes(lang)) throw new Error(`language "${lang}" is not in the manifest languages [${ls.join(', ') || 'none set'}]; add it first: node tools/manifest.mjs set films/<title> languages '${JSON.stringify([...ls, lang])}'`);
  return { code: lang, primary: lang === ls[0] };
}
const isOther = (L) => !!L && !L.primary;

// `--lang all`: run the same tool once per manifest language (in order, primary first); a film without languages[] runs
// once without --lang. Returns the worst exit status.
export function runForAllLanguages(script, argv, m) {
  const ls = languagesOf(m), i = argv.indexOf('--lang');
  const base = [...argv.slice(0, i), ...argv.slice(i + 2)];
  let worst = 0;
  for (const l of ls.length ? ls : [null]) {
    const r = spawnSync(process.execPath, [script, ...base, ...(l ? ['--lang', l] : [])], { stdio: 'inherit' });
    worst = Math.max(worst, r.status ?? 1);
  }
  return worst;
}

// ---- where a language's data lives ---------------------------------------------------------------------------------
export const langFountain = (filmDir, code) => join(filmDir, 'screenplay', `${basename(filmDir)}.${code}.fountain`);
export const dialogueDir = (L) => (isOther(L) ? `audio/dialogue/${L.code}` : 'audio/dialogue');
export const mixRel = (L) => (isOther(L) ? `audio/mix.${L.code}.wav` : 'audio/mix.wav');
// the object that holds dialogue[], mix, mix_hash, status for a language (created on demand for another language)
export function langAudio(m, L) {
  m.audio ||= {};
  if (!isOther(L)) return m.audio;
  m.audio.languages ||= {};
  return (m.audio.languages[L.code] ||= { dialogue: [], status: 'todo' });
}
// manifest view whose audio.dialogue / mix / mix_hash are those of the language (music, ambience and effects are shared)
export function audioView(m, L) {
  if (!isOther(L)) return m;
  const la = m.audio?.languages?.[L.code] || {};
  return { ...m, audio: { ...m.audio, dialogue: la.dialogue || [], mix: la.mix ?? null, mix_hash: la.mix_hash ?? null } };
}
// character -> { voice, ... } for a language. Primary: the flat cast_voices entries (language maps skipped).
export function castFor(m, L) {
  const cv = m.cast_voices || {}, others = otherLanguages(m);
  if (isOther(L)) return cv[L.code] || {};
  return Object.fromEntries(Object.entries(cv).filter(([k, v]) => !(others.includes(k) && typeof v === 'object' && v && !('voice' in v))));
}
// every language has its <mode> output recorded (always true for a film with fewer than two languages)
export function languageOutputsMissing(m, mode) {
  const ls = languagesOf(m);
  return ls.length < 2 ? [] : ls.filter((l) => !m.outputs?.languages?.[l]?.[mode]);
}

// ---- line ids ------------------------------------------------------------------------------------------------------
export const lineId = (shotId, n) => `${shotId}_${String(n).padStart(2, '0')}`;
export function readShots(filmDir) {
  const f = join(filmDir, 'direction', 'shots.json');
  if (!existsSync(f)) return null;
  return JSON.parse(readFileSync(f, 'utf8').replace(/^﻿/, ''));
}
// [{id, shot, n, cue, line, scene}] in shots.json order
export const expectedLines = (film) => (film?.shots || []).flatMap((s) => (s.dialogue || []).map((d, i) => ({ id: lineId(s.id, i + 1), shot: s.id, n: i + 1, cue: d.cue, line: d.line, scene: s.scene?.number ?? null })));
// Map id -> translated text from screenplay/<id>.<lang>.fountain (empty map when the file is missing)
export function langTexts(filmDir, code) {
  const f = langFountain(filmDir, code);
  const out = new Map();
  if (existsSync(f)) for (const l of readDialogue(f)) if (l.id && !out.has(l.id)) out.set(l.id, l.text);
  return out;
}

// fountain_check --lang: the language screenplay against the primary screenplay (scenes) and the shot plan (line ids).
// -> { file, lines, expected, findings: [{type, id?, message}] }
export function checkLanguage(filmDir, code) {
  const file = langFountain(filmDir, code), rel = `screenplay/${basename(file)}`;
  const findings = [], add = (type, message, id) => findings.push({ type, ...(id ? { id } : {}), message });
  const film = readShots(filmDir);
  if (!film) { add('no-shot-plan', 'direction/shots.json is missing: line ids (<shot>_<nn>) come from the shot plan, so language screenplays are checked from the shots stage on'); return { file: rel, lines: 0, expected: 0, findings }; }
  const want = expectedLines(film);
  if (!existsSync(file)) { add('missing-file', `${rel} does not exist (${want.length} line(s) to translate: ${want.map((w) => w.id).join(', ')})`); return { file: rel, lines: 0, expected: want.length, findings }; }
  // same scenes
  const primary = screenplayFile(filmDir);
  if (existsSync(primary)) {
    const a = readScenes(primary), b = readScenes(file);
    if (a.length !== b.length) add('scene-count', `${rel} has ${b.length} scene(s), the primary screenplay has ${a.length}`);
    a.forEach((s, i) => { if (b[i] && b[i].slugline !== s.slugline) add('scene-mismatch', `scene ${s.number}: slugline "${b[i].slugline}" differs from the primary "${s.slugline}" (sluglines are not translated)`); });
  }
  // same line ids, one to one, in order
  const got = readDialogue(file), byId = new Map(want.map((w) => [w.id, w])), seen = new Set(), order = [];
  for (const g of got) {
    if (!g.id) { add('untagged', `${rel}:${g.at} ${g.cue}: dialogue block has no [[line: <id>]] note on its cue line`); continue; }
    const w = byId.get(g.id);
    if (!w) { add('extra-line', `${g.id} (${rel}:${g.at}) is not a line of the shot plan`, g.id); continue; }
    if (seen.has(g.id)) { add('duplicate-line', `${g.id} appears more than once (${rel}:${g.at})`, g.id); continue; }
    seen.add(g.id); order.push(g.id);
    if (cueName(w.cue).toUpperCase() !== g.cue.toUpperCase()) add('cue-mismatch', `${g.id}: cue "${g.cue}" differs from the shot plan's "${w.cue}" (cues are not translated)`, g.id);
    if (w.scene != null && g.scene !== w.scene) add('wrong-scene', `${g.id} is under scene ${g.scene}, its shot ${w.shot} is in scene ${w.scene}`, g.id);
  }
  for (const w of want) if (!seen.has(w.id)) add('missing-line', `${w.id} is missing (${w.cue}: "${w.line}")`, w.id);
  const present = want.filter((w) => seen.has(w.id)).map((w) => w.id);
  const k = order.findIndex((id, i) => id !== present[i]);
  if (k >= 0) add('out-of-order', `${order[k]} is out of order (${present[k]} comes next in the shot plan)`, order[k]);
  return { file: rel, lines: got.length, expected: want.length, findings };
}

// ---- dialogue rows (tools/dialogue_lines.mjs) ------------------------------------------------------------------------
export const lineHash = (line, voice, direction) => createHash('sha1').update(JSON.stringify([line, voice || '', direction || ''])).digest('hex').slice(0, 12);
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const alnum = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '');
// One row per dialogue line of the shot plan, for the primary language (L null or primary) or another language.
// WAV status: missing | stale | ok, plus `untranslated` when another language has no text for the line id.
// WAV naming (voices skill): <dir>/<shot>_<nn>_<cue-slug>.wav; an existing file is found case-insensitively, ignoring - _ space
// differences in the cue part (Mara -> S01_01_mara.wav, S01_01_Mara.wav and S01_01_MARA.wav all count).
export function dialogueRows(filmDir, m, film, L) {
  const fps = film.fps || m.fps || 24, voices = castFor(m, L), sub = dialogueDir(L);
  const entries = audioView(m, L).audio?.dialogue || [];
  const texts = isOther(L) ? langTexts(filmDir, L.code) : null;
  let files = [];
  try { files = readdirSync(join(filmDir, ...sub.split('/'))).filter((f) => /[.]wav$/i.test(f)); } catch {}
  const findWav = (id, nn, cue) => {
    const pre = `${id}_${nn}_`.toLowerCase();
    const hit = files.find((f) => f.toLowerCase().startsWith(pre) && alnum(f.slice(pre.length).replace(/[.]wav$/i, '')) === alnum(cue));
    return hit ? `${sub}/${hit}` : null;
  };
  const rows = [];
  for (const s of film.shots || []) (s.dialogue || []).forEach((d, i) => {
    const nn = String(i + 1).padStart(2, '0'), id = lineId(s.id, i + 1);
    const line = texts ? texts.get(id) ?? null : d.line;
    const voice = voices[d.cue]?.voice || (typeof voices[d.cue] === 'string' ? voices[d.cue] : '') || '';
    const file = findWav(s.id, nn, d.cue) || `${sub}/${s.id}_${nn}_${slug(d.cue)}.wav`;
    // delivery direction lives on the manifest entry (shots.json dialogue carries only cue/line/start/end)
    const e = entries.find((x) => x.shot === s.id && x.cue === d.cue && x.line === line) || entries.find((x) => x.file === file);
    const direction = e?.direction ?? '';
    const hash = lineHash(line, voice, direction);
    const exists = existsSync(join(filmDir, file));
    const status = line == null ? 'untranslated' : !exists ? 'missing' : e && e.hash === hash ? 'ok' : 'stale';
    const window = d.start != null && d.end != null ? d.end - d.start : s.end - s.start;
    rows.push({ shot: s.id, n: i + 1, cue: d.cue, line, start: d.start ?? s.start, end: d.end ?? s.end,
      window_s: +(window / fps).toFixed(2), voice: voice || null, direction, file, hash, wav: status,
      dur: e?.dur ?? null, overrun: e?.dur != null && e.dur > window / fps,
      style_words: direction.trim() ? direction.trim().split(/\s+/).length : 0, qa: e?.qa ?? null });
  });
  return { fps, rows };
}

// ---- captions (compose --lang) ---------------------------------------------------------------------------------------
// Fonts for scripts the system fonts may lack: tools/data/caption-fonts.json { <lang>: { family, file, licence } } (files in assets/fonts/).
export function captionFont(root, code) {
  const all = JSON.parse(readFileSync(join(root, 'tools', 'data', 'caption-fonts.json'), 'utf8'));
  return all[code] || all.default;
}
const assTime = (t) => { const cs = Math.max(0, Math.round(t * 100)); return `${Math.floor(cs / 360000)}:${String(Math.floor(cs / 6000) % 60).padStart(2, '0')}:${String(Math.floor(cs / 100) % 60).padStart(2, '0')}.${String(cs % 100).padStart(2, '0')}`; };
// cues: [{start, end, text}] in composed seconds -> ASS text (bottom centre, white with a black outline, sized from the frame height)
export function assCaptions(cues, { width, height, family, bold = true }) {
  const size = Math.max(14, Math.round(height / 13)), outline = Math.max(1, +(height / 240).toFixed(1)), margin = Math.round(height * 0.07);
  const clean = (s) => String(s).replace(/[{}]/g, '').replace(/\r?\n/g, '\\N');
  return ['[Script Info]', 'ScriptType: v4.00+', `PlayResX: ${width}`, `PlayResY: ${height}`, 'WrapStyle: 0', 'ScaledBorderAndShadow: yes', '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    `Style: Caption,${family},${size},&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,${bold ? -1 : 0},0,0,0,100,100,0,0,1,${outline},0,2,${Math.round(width * 0.06)},${Math.round(width * 0.06)},${margin},1`, '',
    '[Events]', 'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
    ...cues.map((c) => `Dialogue: 0,${assTime(c.start)},${assTime(c.end)},Caption,,0,0,0,,${clean(c.text)}`), ''].join('\n');
}
