#!/usr/bin/env node
// characters.mjs - character build bookkeeping for one film (shots stage): which characters have a model and a rig, which
// motion clips the shots use, the director-gate review frames, and the lip-sync envelopes. No network, no generator.
// Usage: node tools/characters.mjs plan films/<t> [--json]
//        node tools/characters.mjs review films/<t>
//        node tools/characters.mjs lipsync films/<t> [--lang <primary>|all]
// plan    Reads direction/shots.json, the registry characters/*.md (frontmatter look, reference_image, model),
//         export/characters/<slug>.glb (+ <slug>.rig.json from tools/rig.mjs) and the motion library. Writes the manifest
//         `characters` ({ <name>: { slug, look, reference_image, model {source, ...}, glb, hash, rig {status, backend,
//         problems}, lip_sync, status rigged|static|missing, shots } }) and `motions` ([{ clip, file, licence, source_url,
//         credit, local, shots }]), and direction/character-review.md for the director gate: one row per on-screen
//         character, a warning for every character without a model (nothing is generated here: a paid generator runs only
//         with the user's OK, see the character-build skill) and for every failed rig (the character shows in a static pose).
//         model.source is kept when already set in the manifest (generated models record their generator there); otherwise
//         "supplied" when the glb exists. Exit 1: a shot uses a clip that is not in the library or whose licence is refused.
// review  plan, then renders with render/player.html: a turnaround per character model (4 views, 90 degrees apart, joined
//         into render/review/characters/<slug>_turnaround.png) and the first frame of every shot with a character model
//         (render/review/characters/<shot>_first.png; a set that is not built yet is drawn as the placeholder set), and lists
//         them in character-review.md. Exit 1 when a frame cannot be rendered or a turnaround shows the same picture
//         from every side (the model is not visible).
// lipsync Reads the dialogue WAV of every line a character model speaks (shots.json characters[].line) and writes
//         direction/lipsync.json: { fps: 30, lines: { <line id>: { file, start_s, env: [0..1 per 1/30 s] } } }
//         (RMS loudness per window, normalised to the line's peak; design decision 4). The envelopes are part of the
//         speaking shots' inputs hash, so those shots turn stale and `render.mjs` renders them again. A line that failed
//         voice QA (audio.dialogue[].qa "fail", tools/voice_qa.mjs) gets no envelope: tools/mix.mjs leaves it out, so the
//         mouth stays shut; run lipsync again once the line passes. Exit 1: a WAV is missing.
//         Language versions (manifest `languages`, tools/lib/lang.mjs): every version shares ONE picture, so the mouths can
//         follow one language only. Rule: the PRIMARY language (languages[0], the timing master; its lines are
//         audio.dialogue[] and audio/dialogue/*.wav). lipsync.json then records `language`, the run says which language the
//         mouths follow, and the other versions keep that picture (their lines are dubbed over it). `--lang <primary>` and
//         `--lang all` do the same as no flag; `--lang <other language>` exits 2 and writes nothing. Adding or regenerating
//         another language's lines never changes lipsync.json, so it never stales a clip.
//         Cuts: the envelopes are part of the shot inputs hash that every cut's clip hash is built on, so the speaking
//         shots' clips of every cut (render/clips/<mode>/<cut>/) turn stale too: render each cut again (`render --cut <id>`).
//         Word-timed lip sync (change add-word-timed-lipsync; every field is additive, a lipsync.json written before it, with
//         only `env`, still renders as before). Per line: the words of the line text get times, from the QA transcript's word
//         timestamps (audio/qa/<line>.json metrics.word_times, written by tools/voice_qa.mjs with a real recogniser, used only
//         when it has as many words as the text and was made from the current WAV), else a deterministic even split by
//         syllables across the speech span measured in the envelope (mock voices always use this). `timing` says which
//         ("recogniser" | "syllable-split"), `words` holds the times, `mouth` the mouth shapes as [frame, level] runs: levels in
//         steps of 0.25 from the word's vowels and the loudness, each held at least 2 frames. A model with a blink morph
//         target (blink, eyeBlink, eyesClosed) gets seeded blinks per character in `blinks` (film seed + character name, one
//         every 2.4-4.2 s, never while a word is said). shots.json characters[] entries may carry `expression` (a morph
//         target "expr_<name>" or "<name>", from the start), `expressions` [{word, name}] and `looks` [{word, target}] (word =
//         1-based word of the line): `expressions` and `looks` are written per line in film time, 0.1 s before the word.
//         The constants are in tools/lib/lipsync.mjs (LIP) and are copied into lipsync.json as `rules`.
// Env CAPTURE_FLAGS as for tools/render.mjs. Exit: 0 ok, 1 findings, 2 usage.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { renderSource } from './lib/render_source.mjs';
import { join, relative, resolve } from 'node:path';
import { LIP, anchored, blinkTimes, evenSplit, holdRuns, mouthRuns, recogniserWords, seedOf, speechSpan, wordsOf } from './lib/lipsync.mjs';
import { LIPSYNC_FPS, actionItems, charEntries, charGlbRel, charNames, charSlug, findClip, licenceVerdict, shotLines } from './lib/characters.mjs';
import { readGlb, rigReport } from './lib/glb.mjs';
import { langArg, languagesOf } from './lib/lang.mjs';
import { recordMedia } from './lib/canon.mjs';
import { ROOT, fileHash, loadManifest, modeSize, saveManifest, syncManifest } from './lib/manifest_lib.mjs';

const argv = process.argv.slice(2), cmd = argv[0], filmArg = argv[1];
const USAGE = 'usage: node tools/characters.mjs plan|review films/<t> [--json]\n       node tools/characters.mjs lipsync films/<t> [--json] [--lang <primary language>|all]';
let LANG;
try { LANG = langArg(argv); } catch (e) { console.error(`${e.message}\n${USAGE}`); process.exit(2); }
if (!['plan', 'review', 'lipsync'].includes(cmd) || !filmArg || filmArg.startsWith('--') || (LANG !== undefined && cmd !== 'lipsync')
  || argv.slice(2).some((a, i, rest) => a !== '--json' && a !== '--lang' && rest[i - 1] !== '--lang')) {
  console.error(USAGE); process.exit(2);
}
const filmDir = resolve(filmArg), asJson = argv.includes('--json');
const shotsFile = join(filmDir, 'direction', 'shots.json');
if (!existsSync(shotsFile)) { console.error(`missing ${shotsFile}`); process.exit(2); }
const film = JSON.parse(readFileSync(shotsFile, 'utf8'));
const say = (s) => { if (!asJson) console.log(s); };

function registry() {                // characters/*.md frontmatter -> Map(lower-case name or alias -> fields)
  const dir = join(filmDir, 'characters'), map = new Map();
  if (!existsSync(dir)) return map;
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.md'))) {
    const fm = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/.exec(readFileSync(join(dir, f), 'utf8'))?.[1];
    if (!fm) continue;
    const get = (k) => { const v = new RegExp(`^${k}:[ \\t]*(.*)$`, 'm').exec(fm)?.[1]?.trim().replace(/^["']|["']$/g, ''); return v || null; };
    const rec = { file: `characters/${f}`, name: get('name') || f.replace(/\.md$/, ''), look: get('look'), reference_image: get('reference_image'), model: get('model') };
    const aliases = (get('aliases') || '').replace(/^\[|\]$/g, '').split(',').map((s) => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
    for (const n of [rec.name, ...aliases]) map.set(n.toLowerCase(), rec);
  }
  return map;
}

function plan() {
  const m = loadManifest(filmDir), reg = registry(), old = m.characters || {}, errors = [], warnings = [];
  const names = [...new Set(film.shots.flatMap(charNames))];
  const characters = {};
  for (const name of names) {
    const r = reg.get(name.toLowerCase()) || {}, prev = old[name] || {};
    const rel = charGlbRel(name), file = join(filmDir, rel), has = existsSync(file);
    const entryShots = film.shots.filter((s) => charEntries(s).some((e) => e.name === name)).map((s) => s.id);
    const rec = { slug: charSlug(name), look: r.look ?? null, reference_image: r.reference_image ?? null,
      model: { ...(prev.model || {}), source: prev.model?.source || (has ? 'supplied' : null), wanted: r.model ?? prev.model?.wanted ?? null },
      glb: has ? rel : null, hash: has ? fileHash(file) : null, rig: { status: 'none', backend: null, problems: [] }, lip_sync: 'none',
      placement: entryShots.length ? 'marks' : 'set node', status: 'missing', shots: film.shots.filter((s) => charNames(s).includes(name)).map((s) => s.id) };
    if (has) {
      let side = {};
      try { side = JSON.parse(readFileSync(file.replace(/\.glb$/, '.rig.json'), 'utf8')); } catch { /* no rig record: a supplied model */ }
      try {
        const { gltf, bin } = readGlb(file), rig = rigReport(gltf, bin);
        rec.rig = { status: rig.ok ? 'ok' : 'failed', backend: side.backend ?? null, problems: rig.problems };
        rec.lip_sync = rig.jaw ? 'jaw' : rig.mouth_open ? 'mouthOpen' : 'none';
      } catch (e) { rec.rig = { status: 'failed', backend: side.backend ?? null, problems: [`unreadable glb: ${e.message}`] }; }
      rec.status = rec.rig.status === 'ok' ? 'rigged' : 'static';
      if (rec.status === 'static') warnings.push(`${name}: rig failed (${rec.rig.problems.slice(0, 3).join('; ')}); the character shows in a static pose`);
      else if (film.shots.some((s) => charEntries(s).some((e) => e.name === name && e.line)) && rec.lip_sync === 'none') warnings.push(`${name}: speaks but the model has no Jaw bone or mouthOpen morph target; no lip sync`);
    } else warnings.push(`${name}: no model (${rel} is missing)${entryShots.length ? `; ${entryShots.join(', ')} show a labelled placeholder` : ''}. Supply a glb, or approve a paid generation for this character`);
    characters[name] = rec;
  }
  const used = new Map();
  for (const s of film.shots) for (const e of charEntries(s)) for (const it of actionItems(e, s)) if (it.clip) { if (!used.has(it.clip)) used.set(it.clip, new Set()); used.get(it.clip).add(s.id); }
  const motions = [];
  for (const [clip, ids] of [...used].sort()) {
    const shots = [...ids], own = [...new Set(shots.flatMap((id) => charEntries(film.shots.find((s) => s.id === id)).map((e) => e.name)))];
    const hit = findClip(clip);
    if (!hit) { errors.push(`clip "${clip}" (${shots.join(', ')}) is not in assets/library/motions/ (node tools/motions.mjs list)`); continue; }
    const v = hit.record ? licenceVerdict(hit.record, hit.local) : { ok: false, why: `no licence record ${clip}.json` };
    if (!v.ok) { errors.push(`clip "${clip}": ${v.why}`); continue; }
    motions.push({ clip, file: relative(ROOT, hit.file).split('\\').join('/'), licence: hit.record.licence, source_url: hit.record.source_url, credit: hit.record.credit, local: hit.local, shots, characters: own });
  }
  m.characters = characters; m.motions = motions;
  syncManifest(filmDir, m); saveManifest(filmDir, m);
  return { characters, motions, warnings, errors };
}

function reviewDoc(p, frames) {
  const L = [`# Character review: ${film.title ?? ''}`, '', 'Written by `node tools/characters.mjs plan|review` for the director gate. Do not edit: it is rewritten on every run.', '',
    '| character | model | source | rig | lip sync | placed by | shots | status |', '|---|---|---|---|---|---|---|---|'];
  for (const [n, c] of Object.entries(p.characters)) L.push(`| ${n} | ${c.glb ?? 'none'} | ${c.model.source ?? 'none'} | ${c.rig.status}${c.rig.backend ? ` (${c.rig.backend})` : ''} | ${c.lip_sync} | ${c.placement} | ${c.shots.join(', ')} | ${c.status} |`);
  L.push('', '## Warnings', '', ...(p.warnings.length ? p.warnings.map((w) => `- ${w}`) : ['None.']));
  if (p.errors.length) L.push('', '## Errors', '', ...p.errors.map((e) => `- ${e}`));
  L.push('', '## Motion clips', '', ...(p.motions.length ? ['| clip | licence | credit | shots |', '|---|---|---|---|', ...p.motions.map((c) => `| ${c.clip}${c.local ? ' (local)' : ''} | ${c.licence} | ${c.credit} | ${c.shots.join(', ')} |`)] : ['None used.']));
  L.push('', '## Frames', '', ...(frames ? (frames.length ? frames.map((f) => `- ${f.what}: \`${f.path}\``) : ['Nothing to render.']) : ['Not rendered yet: run `node tools/characters.mjs review films/<title>`.']));
  writeFileSync(join(filmDir, 'direction', 'character-review.md'), L.join('\n') + '\n');
}
function report(p, extra = {}) {
  if (asJson) console.log(JSON.stringify({ ...p, ...extra }, null, 2));
  else {
    for (const [n, c] of Object.entries(p.characters)) say(`${n.padEnd(12)} ${c.status.padEnd(8)} model ${c.glb ?? '-'}  rig ${c.rig.status}${c.rig.backend ? ` (${c.rig.backend})` : ''}  lip sync ${c.lip_sync}  ${c.placement}  shots ${c.shots.join(',')}`);
    for (const c of p.motions) say(`clip ${c.clip.padEnd(8)} ${c.licence}  ${c.shots.join(',')}`);
    for (const w of p.warnings) say(`WARNING  ${w}`);
    for (const e of p.errors) say(`ERROR    ${e}`);
    say(`${Object.keys(p.characters).length} character(s): ${Object.values(p.characters).filter((c) => c.status === 'rigged').length} rigged, ${Object.values(p.characters).filter((c) => c.status === 'static').length} static, ${Object.values(p.characters).filter((c) => c.status === 'missing').length} without a model; ${p.motions.length} clip(s); ${p.errors.length} error(s), ${p.warnings.length} warning(s) -> direction/character-review.md`);
  }
}

const source = cmd==='review' ? await renderSource(filmDir) : null;
function capture(params, out, start, end) {
  const {player} = source;
  const flags = process.env.CAPTURE_FLAGS?.trim() ? ['--flags', process.env.CAPTURE_FLAGS.trim()] : [];
  const q = new URLSearchParams({ film: source.film, ...params });
  rmSync(out, { recursive: true, force: true });
  const r = spawnSync(process.execPath, [join(ROOT, 'vendor', 'cinecode', 'capture.mjs'), '--url', player, '--params', q.toString(), '--out', out, '--start', String(start), '--end', String(end), '--fresh', ...flags], { encoding: 'utf8', maxBuffer: 64 << 20 });
  if (r.status !== 0) return (r.stderr || r.stdout || '').trim().split('\n').slice(-3).join(' | ') || `capture exit ${r.status}`;
  return null;
}
function review() {
  const p = plan(), m = loadManifest(filmDir), [w, h] = modeSize(m, 'draft');
  const dir = join(filmDir, 'render', 'review', 'characters'), tmp = join(filmDir, 'render', 'tmp', 'character-review'), frames = [], failed = [];
  mkdirSync(dir, { recursive: true });
  const name6 = (f) => `${String(f).padStart(6, '0')}.png`;
  for (const [name, c] of Object.entries(p.characters)) {
    if (!c.glb) continue;
    const err = capture({ turnaround: c.slug, w: '360', h: '480' }, tmp, 0, 3);
    const views = [0, 1, 2, 3].map((i) => join(tmp, name6(i)));
    if (err || !views.every((f) => existsSync(f))) { failed.push(`${name}: turnaround not rendered (${err || 'frames missing'})`); continue; }
    if (new Set(views.map((f) => createHash('sha1').update(readFileSync(f)).digest('hex'))).size < 3) { failed.push(`${name}: the turnaround looks the same from every side (model not visible)`); continue; }
    const out = join(dir, `${c.slug}_turnaround.png`);
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...views.flatMap((f) => ['-i', f]), '-filter_complex', 'hstack=inputs=4', '-frames:v', '1', out]);
    if (r.status !== 0) { failed.push(`${name}: ffmpeg could not join the turnaround`); continue; }
    frames.push({ what: `${name} turnaround (front, right side, back, left side)`, path: `render/review/characters/${c.slug}_turnaround.png` });
  }
  for (const s of film.shots) {
    const es = charEntries(s);
    if (!es.length) continue;
    const err = capture({ w: String(w), h: String(h), fallback: '1' }, tmp, s.start, s.start);
    if (err || !existsSync(join(tmp, name6(s.start)))) { failed.push(`${s.id}: first frame not rendered (${err || 'frame missing'})`); continue; }
    renameSync(join(tmp, name6(s.start)), join(dir, `${s.id}_first.png`));
    frames.push({ what: `${s.id} first frame (${es.map((e) => `${e.name} at ${e.at}`).join(', ')})`, path: `render/review/characters/${s.id}_first.png` });
  }
  rmSync(tmp, { recursive: true, force: true });
  if (m.canon) {
    for (const frame of frames) {
      const shot = film.shots.find(s => frame.path.endsWith('/' + s.id + '_first.png'));
      recordMedia(m, frame.path, 'still', shot ? [shot.id] : undefined);
    }
    saveManifest(filmDir, m);
  }
  p.errors.push(...failed);
  reviewDoc(p, frames); report(p, { frames });
  for (const f of frames) say(`frame  ${f.path}`);
  return p.errors.length ? 1 : 0;
}

// ---- lip sync: WAV loudness envelope
function wavEnvelope(file) {
  const b = readFileSync(file);
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WAVE') throw new Error('not a WAV file');
  let off = 12, fmt = null, data = null;
  while (off + 8 <= b.length) {
    const id = b.toString('ascii', off, off + 4), len = b.readUInt32LE(off + 4);
    if (id === 'fmt ') fmt = { tag: b.readUInt16LE(off + 8), ch: b.readUInt16LE(off + 10), rate: b.readUInt32LE(off + 12), bits: b.readUInt16LE(off + 22) };
    else if (id === 'data') data = b.subarray(off + 8, Math.min(b.length, off + 8 + len));
    off += 8 + len + (len % 2);
  }
  if (!fmt || !data) throw new Error('WAV without fmt or data chunk');
  const bytes = fmt.bits / 8, frame = bytes * fmt.ch;
  const read = fmt.tag === 3 && fmt.bits === 32 ? (o) => data.readFloatLE(o) : fmt.bits === 16 ? (o) => data.readInt16LE(o) / 32768
    : fmt.bits === 24 ? (o) => data.readIntLE(o, 3) / 8388608 : fmt.bits === 32 ? (o) => data.readInt32LE(o) / 2147483648 : null;
  if (!read) throw new Error(`WAV format ${fmt.tag}/${fmt.bits} bit is not supported`);
  const total = Math.floor(data.length / frame), win = fmt.rate / LIPSYNC_FPS, n = Math.ceil(total / win), rms = [];
  for (let k = 0; k < n; k++) {
    const a = Math.floor(k * win), z = Math.min(total, Math.floor((k + 1) * win));
    let sum = 0;
    for (let i = a; i < z; i++) { const v = read(i * frame); sum += v * v; }
    rms.push(Math.sqrt(sum / Math.max(1, z - a)));
  }
  const peak = Math.max(...rms, 1e-9);
  let prev = 0;                    // opens at once, closes over a few frames (a mouth does not snap shut between syllables)
  return rms.map((v) => { const x = v / peak < 0.05 ? 0 : v / peak; prev = Math.max(x, prev * 0.6); return +prev.toFixed(3); });
}
// morph target names of a character glb (mesh.extras.targetNames, as written by the exporters)
function morphNames(glbFile) {
  try { const { gltf } = readGlb(glbFile); return [...new Set((gltf.meshes || []).flatMap((x) => x.extras?.targetNames || []))]; } catch { return []; }
}
const BLINK_MORPH = /^(blink|eyeblink|eyesclosed|eyes_closed)$/i;
function qaWords(entry, file) {     // word timestamps recorded by voice_qa for the current WAV, or null
  const rel = `audio/qa/${file.split('/').pop().replace(/\.wav$/i, '')}.json`;
  try {
    const r = JSON.parse(readFileSync(join(filmDir, rel), 'utf8'));
    if (entry?.qa_hash && r.qa_hash && r.qa_hash !== entry.qa_hash) return null;
    return r.metrics?.word_times ?? null;
  } catch { return null; }
}
function lipsync() {
  const fps = film.fps || 24, lines = {}, missing = [], skipped = [], timingCount = {}, m = existsSync(join(filmDir, 'production-manifest.json')) ? loadManifest(filmDir) : null;
  // language versions share one picture: the mouths follow the primary language (see the header)
  const langs = languagesOf(m), primary = langs[0] ?? null;
  if (LANG !== undefined && LANG !== 'all' && LANG !== primary) {
    console.error(primary ? `lip sync follows the primary language (${primary}) only: every language version shares one picture, so "${LANG}" cannot have its own mouths. Run it without --lang (or with --lang ${primary}).`
      : `--lang ${LANG}: this film has no manifest languages; run lipsync without --lang`);
    return 2;
  }
  const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  for (const s of film.shots) for (const e of charEntries(s)) {
    if (!e.line) continue;
    const d = shotLines(s).find((l) => l.id === e.line);
    if (!d) { missing.push(`${s.id} ${e.name}: line id "${e.line}" is not a line of this shot`); continue; }
    const entry = m?.audio?.dialogue?.find((x) => x.shot === s.id && x.cue === d.cue && x.line === d.line);
    if (entry?.qa === 'fail') { skipped.push(`${e.line} ${e.name}: voice QA fail (${(entry.qa_reasons || []).join('; ') || 'see audio/qa'}); no envelope until it passes`); continue; }
    const file = entry?.file || `audio/dialogue/${e.line}_${slug(d.cue)}.wav`;
    if (!existsSync(join(filmDir, file))) { missing.push(`${e.line} ${e.name}: ${file} is missing (run the voices stage first)`); continue; }
    try {
      const env = wavEnvelope(join(filmDir, file)), start_s = +(d.start / fps).toFixed(4), ws = wordsOf(d.line), span = speechSpan(env);
      let words = [], timing = 'none';
      if (span && ws.length) {
        words = recogniserWords(qaWords(entry, file), ws); timing = words ? 'recogniser' : 'syllable-split';
        if (!words) words = evenSplit(ws, span[0], span[1]);
      }
      const mouth = words.length ? mouthRuns(d.line, words, env) : holdRuns(env.map((v) => Math.round(v / LIP.LEVEL_STEP) * LIP.LEVEL_STEP));
      timingCount[timing] = (timingCount[timing] || 0) + 1;
      const expressions = anchored(e.expressions, 'name', words, start_s, LIP.EXPR_LEAD_S), looks = anchored(e.looks, 'target', words, start_s, LIP.LOOK_LEAD_S);
      lines[e.line] = { file, start_s, env, timing, span, words, mouth, ...(expressions.length ? { expressions } : {}), ...(looks.length ? { looks } : {}) };
    } catch (err) { missing.push(`${e.line} ${e.name}: ${file}: ${err.message}`); }
  }
  // blinks: one seeded track per character whose model has a blink morph target; the words of its lines are no-go times
  const blinks = {}, noBlink = [], dur = Math.max(0, ...film.shots.map((s) => s.end)) / fps;
  for (const name of [...new Set(film.shots.flatMap(charNames))].filter((n) => film.shots.some((s) => charEntries(s).some((e) => e.name === n)))) {
    const glb = join(filmDir, charGlbRel(name));
    if (!existsSync(glb)) continue;
    if (!morphNames(glb).some((x) => BLINK_MORPH.test(x))) { noBlink.push(name); continue; }
    const spoken = film.shots.flatMap((s) => charEntries(s).filter((e) => e.name === name && e.line && lines[e.line]).flatMap((e) => lines[e.line].words.map((w) => [lines[e.line].start_s + w.start, lines[e.line].start_s + w.end])));
    const seed = seedOf(film.seed ?? 0, name), b = blinkTimes(seed, dur, spoken);
    blinks[name] = { seed, film_fps: fps, dur_s: LIP.BLINK_DUR_S, late: b.late, times: b.times };
  }
  writeFileSync(join(filmDir, 'direction', 'lipsync.json'), JSON.stringify({ fps: LIPSYNC_FPS, version: 2, ...(primary ? { language: primary } : {}), film_seed: film.seed ?? 0, rules: LIP,
    timing: { policy: 'recogniser word timestamps when the QA report has as many words as the line text, else even split by syllables across the speech span', lines: timingCount }, blinks, lines }) + '\n');
  if (m) { syncManifest(filmDir, m); saveManifest(filmDir, m); }
  const stale = m ? m.shots.filter((s) => Object.values(s.clips || {}).some((c) => c.status === 'stale')).map((s) => s.id) : [];
  // clips of other cuts (render/clips/<mode>/<cut>/): the same shots, their own records
  const staleCuts = {};
  for (const s of m?.shots || []) for (const [cid, modes] of Object.entries(s.cut_clips || {})) if (Object.values(modes || {}).some((c) => c.status === 'stale')) (staleCuts[cid] ||= []).push(s.id);
  const others = langs.slice(1);
  if (asJson) console.log(JSON.stringify({ ...(primary ? { language: primary, other_languages: others } : {}), stale_cuts: staleCuts, lines: Object.fromEntries(Object.entries(lines).map(([k, v]) => [k, { file: v.file, start_s: v.start_s, windows: v.env.length, open: v.env.filter((x) => x > 0).length, timing: v.timing, words: v.words.length, shapes: v.mouth.length }])), blinks: Object.fromEntries(Object.entries(blinks).map(([k, v]) => [k, v.times.length])), no_blink_morph: noBlink, missing, skipped, stale }, null, 2));
  else {
    for (const [id, v] of Object.entries(lines)) say(`${id}  ${v.file}  ${v.env.length} window(s) at ${LIPSYNC_FPS} fps, mouth open in ${v.env.filter((x) => x > 0).length}; ${v.words.length} word(s) timed by ${v.timing}, ${v.mouth.length} mouth shape(s)${v.expressions ? `, ${v.expressions.length} expression change(s)` : ''}${v.looks ? `, ${v.looks.length} look change(s)` : ''}`);
    for (const [n, b] of Object.entries(blinks)) say(`blinks ${n}  ${b.times.length} (seed ${b.seed}${b.late ? `, ${b.late} later than ${LIP.BLINK_MAX_S} s because a word was in the way` : ''})`);
    for (const n of noBlink) say(`NOTE     ${n}: the model has no blink morph target (blink, eyeBlink or eyesClosed); no blinks are drawn`);
    for (const x of skipped) say(`WARNING  ${x}`);
    for (const x of missing) say(`ERROR    ${x}`);
    if (others.length) say(`language versions: the mouths follow the primary language (${primary}); ${others.join(', ')} share this picture and are not lip-synced`);
    say(`${Object.keys(lines).length} line(s) -> direction/lipsync.json${stale.length ? `; stale clips: ${stale.join(', ')} (render them again: node tools/render.mjs ${filmArg} --draft)` : ''}`
      + Object.entries(staleCuts).map(([cid, ids]) => `; stale ${cid} clips: ${ids.join(', ')} (node tools/render.mjs ${filmArg} --draft --cut ${cid})`).join(''));
  }
  return missing.length ? 1 : 0;
}

if (cmd === 'plan') { const p = plan(); reviewDoc(p, null); report(p); process.exit(p.errors.length ? 1 : 0); }
else if (cmd === 'review') process.exit(review());
else process.exit(lipsync());
