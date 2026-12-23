#!/usr/bin/env node
// Build films/<t>/audio/mix.wav (48 kHz stereo) from manifest audio.dialogue/ambience/sfx/music on the COMPOSED timeline
// (title cards, dissolve overlaps and end credits accounted for via tools/lib/timeline.mjs), then loudnorm two-pass to -14 LUFS / -1 dBTP.
//   node tools/mix.mjs films/<t> [--lufs -14] [--tp -1] [--lang <code>|all] [--cut reels]
// --lang <code>: the mix of one language of the manifest languages[] (tools/lib/lang.mjs). Music, ambience and effects are shared;
// only the dialogue changes. The primary language is audio/mix.wav as without the flag; another language reads
// audio.languages.<code>.dialogue[] and writes audio/mix.<code>.wav (audio.languages.<code>.mix, mix_hash). --lang all: every language.
// With several languages the sound stage is done only when every language has a mix.
// --cut <id> (a cut with parts, direction/cuts.json): one mix per part, audio/mix-<cut>-part-NN.wav, on that part's own timeline
// (its shots with their in/out points, beat-synced when the cut has beat_sync and audio/beats.json exists). Film-wide music
// (no shot/scene) starts at the part start and ends at the part end with its fades, so it starts and ends inside the part; no
// end credits. Each part is normalised to the target on its own, measured again and recorded in manifest
// audio.cut_mixes.<cut>[] {part, file, hash, lufs, dur}; a part more than 1 LU off target fails. The full mix (audio/mix.wav)
// and its mix_hash are not touched by --cut. An ambience/sfx/music item with "cuts": ["reels"] is used by those cuts only
// (e.g. reel music that the full film does not have); an item without `cuts` is in every cut.
// --cut with --lang: part mixes exist in the PRIMARY language only (per-language reel parts are not built yet). --lang <primary>
// and --lang all build the primary-language part mixes (all prints a notice); --lang <another language> exits 2 and writes nothing.
// Offsets: dialogue.start = seconds in the shots.json frame space (voices stage) -> mapped through its shot; item with `shot`: start = seconds
// into that shot (default 0), dur default = shot length; item with `scene` only: start = seconds into the scene span, dur default = scene span;
// music with neither: start = composed seconds, dur default = rest of film. Ambience/music loop to dur; ambience 0.5 s fades, music 2 s fades.
// Frame-synced effects (change add-sfx-frame-sync): an sfx item with `event` (+ `shot`) is not placed by `start` seconds but on the
// frame that shows its event (shot.events.<name> or "start" = the shot's first frame, + `offset_frames`): `align` attack (default,
// struck sounds: the onset measured in the file lands on the event frame), peak (swells: the loudest point lands on it) or start
// (the file's first sample). The cue starts on a whole frame (anchor within half a frame of the event); a file that would have to
// start before 0 is trimmed at its head. A mix that holds such effects has a true-peak ceiling of -2.5 dBTP (unless --tp is given).
// Result per item: audio.sfx[].placed {event_frame, comp_frame, start_frame, anchor, anchor_s, trim_s}. Items without `event` are
// placed exactly as before (mix_hash included).
// Ambience and music are ducked under dialogue (sidechaincompress). Items without an existing file (status needed) are skipped with a warning.
// Dialogue lines with `qa: "fail"` (tools/voice_qa.mjs) are left out with a warning.
// Exit: 0 ok, 1 failure, 2 usage.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { recordMedia } from './lib/canon.mjs';
import { loadManifest, saveManifest, touchStage } from './lib/manifest_lib.mjs';
import { buildTimeline, composedTime, mixHash, sceneSpan, shotSpan } from './lib/timeline.mjs';
import { getCut, pad2, partItems, partManifest, partMixFile } from './lib/cuts.mjs';
import { buildCredits, creditsEnabled, inAudioCut } from './lib/credits.mjs';
import { filterScriptArgs } from './lib/ffmpeg.mjs';
import { fileURLToPath } from 'node:url';
import { SFX_TP_CEILING, SFX_TP_TOLERANCE, onsetOf, placeSfx } from './lib/sfx_sync.mjs';
import { audioView, langArg, langAudio, languagesOf, mixRel, otherLanguages, resolveLang, runForAllLanguages } from './lib/lang.mjs';

const argv = process.argv.slice(2);
const val = (n, d) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? Number(argv[i + 1]) : d; };
const filmArg = argv.find((a, i) => !a.startsWith('--') && !['--lufs', '--tp', '--lang', '--cut'].includes(argv[i - 1]));
const cutArg = argv.includes('--cut') ? argv[argv.indexOf('--cut') + 1] : null;
let lang;
try { lang = langArg(argv); } catch (e) { console.error(`mix: ${e.message}`); process.exit(2); }
if (!filmArg || (argv.includes('--cut') && (!cutArg || cutArg.startsWith('--')))) { console.error('usage: node tools/mix.mjs films/<title> [--lufs -14] [--tp -1] [--lang <code>|all] [--cut reels]'); process.exit(2); }
const LUFS = val('lufs', -14), TP = val('tp', -1), TP_GIVEN = argv.includes('--tp');
const filmDir = resolve(filmArg), fail = (s) => { console.error(`mix: ${s}`); process.exit(1); };
let m, tl, L;
try { m = loadManifest(filmDir); } catch (e) { fail(e.message); }
const partCut = !!cutArg && cutArg !== 'full';
// cut x language: a cut's part mixes are primary-language only (see the header)
if (partCut && lang === 'all') { if (languagesOf(m).length > 1) console.log(`mix: --cut ${cutArg} part mixes are built in the primary language (${languagesOf(m)[0]}) only; no part mix for ${otherLanguages(m).join(', ')}`); lang = languagesOf(m)[0]; }
if (lang === 'all') process.exit(runForAllLanguages(fileURLToPath(import.meta.url), argv, m));
// a language other than the primary: same manifest with that language's dialogue swapped in (everything else is shared)
try { L = resolveLang(m, lang); } catch (e) { fail(e.message); }
if (partCut && L && !L.primary) { console.error(`mix: --cut ${cutArg} --lang ${L.code}: part mixes exist in the primary language (${languagesOf(m)[0]}) only; per-language reel parts are not built yet. Nothing written.`); process.exit(2); }
try { m = audioView(m, L); tl = partCut ? null : buildTimeline(m); } catch (e) { fail(e.message); }   // a part mix builds its own timelines
const MIX = mixRel(L), other = !!L && !L.primary;
const FPS = m.fps;
const ff = (a) => spawnSync('ffmpeg', ['-hide_banner', '-nostdin', ...a], { encoding: 'utf8', maxBuffer: 1 << 26 });

// One mix: the manifest's audio items placed on timeline `tl` (length `total` s), normalised, written to films/<t>/<outRel>.
// Returns { cues, groups, hasD, me (loudnorm pass-1 measurement), outFile }.
function mixTimeline(tl, total, outRel, isPart = false, cutId = 'full') {
// ---- collect cues: {file, start, dur, vol, kind, fadeIn, fadeOut, loop} -------------------------------------------------
const cues = [], warn = [];
const ok = (e, kind) => { if (!inAudioCut(e, cutId)) return false; if (!e.file) { warn.push(`${kind} "${e.label || '?'}": no file (${e.status || 'needed'})`); return false; } if (!existsSync(join(filmDir, e.file))) { warn.push(`${kind} ${e.file}: missing`); return false; } return true; };
for (const d of m.audio?.dialogue || []) {
  if (d.qa === 'fail') { warn.push(`dialogue ${d.file || `${d.shot} ${d.cue}`}: voice QA fail (${(d.qa_reasons || []).join('; ') || 'see audio/qa'})`); continue; }
  if (!ok(d, 'dialogue')) continue;
  const sh = m.shots.find((s) => s.id === d.shot); if (!sh) { warn.push(`dialogue ${d.file}: unknown shot ${d.shot}`); continue; }
  if (!isPart && sh.cuts && !sh.cuts.includes('full')) continue;      // a reel-only shot's lines are not in the full cut
  const t = composedTime(tl, d.shot, Math.round((d.start ?? sh.start / FPS) * FPS));
  if (isPart) {   // a part holds some of the film's shots, trimmed: lines of other shots or outside the trim are simply not in it
    const sg = tl.seg.find((x) => x.kind === 'clip' && x.id === d.shot);
    if (!sg || t < sg.start / FPS - 1e-6 || t >= (sg.start + sg.frames) / FPS) continue;
  }
  if (t == null) { warn.push(`dialogue ${d.file}: shot ${d.shot} not on timeline`); continue; }
  cues.push({ kind: 'dialogue', file: d.file, start: t, dur: null, vol: d.volume ?? 1 });
}
function place(e, kind, defVol) {
  let span, rel = e.start || 0, abs = false;
  if (e.shot) span = shotSpan(tl, e.shot);
  else if (e.scene != null) span = sceneSpan(tl, m, e.scene);
  else { span = { start: 0, end: total }; abs = true; }
  if (!span && isPart) return;
  if (!span) { warn.push(`${kind} ${e.file}: its shot/scene is not on the timeline`); return; }
  const start = span.start + rel, dur = e.dur ?? Math.max(0.1, (abs ? total : span.end) - start);
  cues.push({ kind, file: e.file, start, dur: kind === 'sfx' ? e.dur ?? null : Math.min(dur, total - start), vol: e.volume ?? defVol });
}
// frame-synced effect: whole-frame start from the event frame and the measured attack/peak
function placeSynced(e, idx) {
  let ons, p;
  try { ons = onsetOf(join(filmDir, e.file)); p = placeSfx(tl, m, e, ons); } catch (x) { warn.push(`sfx ${e.file}: ${x.message}`); return; }
  if (p.skip) { if (!isPart) warn.push(`sfx ${e.file}: ${p.skip}`); return; }
  cues.push({ kind: 'sfx', file: e.file, start: p.start, startFrame: p.start_frame, trim: p.trim, dur: e.dur ?? null, vol: e.volume ?? 0.8, idx, placed: { event_frame: p.event_frame, comp_frame: p.comp_frame, align: p.align, start_frame: p.start_frame, anchor_s: p.anchor_s, trim_s: +p.trim.toFixed(4) } });
}
for (const e of m.audio?.ambience || []) if (ok(e, 'ambience')) place(e, 'ambience', 0.5);
(m.audio?.sfx || []).forEach((e, i) => { if (ok(e, 'sfx')) (e.event && e.shot ? placeSynced(e, i) : place(e, 'sfx', 0.8)); });
for (const e of m.audio?.music || []) if (ok(e, 'music')) place(e, 'music', 0.35);
for (const w of warn) console.warn(`mix: skipped ${w}`);

// ---- filter graph -------------------------------------------------------------------------------------------------
const inputs = [], ch = [];
const STEREO = 'aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo';
const groups = { dialogue: [], ambience: [], sfx: [], music: [] };
cues.forEach((c, k) => {
  const loop = c.kind === 'ambience' || c.kind === 'music';
  inputs.push(...(loop ? ['-stream_loop', '-1'] : []), '-i', join(filmDir, c.file));
  const ms = Math.round(c.start * 1000), f = [`aresample=48000`, STEREO];
  if (c.trim) f.push(`atrim=start=${c.trim.toFixed(5)}`, 'asetpts=PTS-STARTPTS');
  if (c.dur) f.push(`atrim=0:${c.dur.toFixed(3)}`, 'asetpts=PTS-STARTPTS');
  if (c.kind === 'ambience' && c.dur) { const fd = Math.min(0.5, c.dur / 2); f.push(`afade=t=in:st=0:d=${fd}`, `afade=t=out:st=${(c.dur - fd).toFixed(3)}:d=${fd}`); }
  if (c.kind === 'music' && c.dur) { const fd = Math.min(2, c.dur / 2); f.push(`afade=t=in:st=0:d=${fd}`, `afade=t=out:st=${(c.dur - fd).toFixed(3)}:d=${fd}`); }
  const dl = c.startFrame != null ? `${Math.round(c.startFrame * 48000 / FPS)}S` : `${ms}`;   // synced cue: exact sample of its whole frame
  f.push(`volume=${c.vol}`, `adelay=${dl}|${dl}`);
  ch.push(`[${k}:a]${f.join(',')}[c${k}]`);
  groups[c.kind].push(`[c${k}]`);
});
const bus = (kind, name) => {
  const g = groups[kind]; if (!g.length) return false;
  ch.push(g.length === 1 ? `${g[0]}anull[${name}]` : `${g.join('')}amix=inputs=${g.length}:normalize=0:duration=longest[${name}]`);
  return true;
};
const hasD = bus('dialogue', 'dlg'), hasA = bus('ambience', 'amb'), hasS = bus('sfx', 'sfx'), hasM = bus('music', 'mus');
const final = [];
if (hasD) {
  const need = (hasA ? 1 : 0) + (hasM ? 1 : 0);
  if (need) ch.push(`[dlg]asplit=${1 + need}[dmix]${Array.from({ length: need }, (_, i) => `[dsc${i}]`).join('')}`); else ch.push('[dlg]anull[dmix]');
  final.push('[dmix]');
}
let sc = 0;
const duck = (name) => { ch.push(`[${name}][dsc${sc++}]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=400:makeup=1[${name}d]`); final.push(`[${name}d]`); };
if (hasA) hasD ? duck('amb') : final.push('[amb]');
if (hasM) hasD ? duck('mus') : final.push('[mus]');
if (hasS) final.push('[sfx]');
if (!final.length) fail('nothing to mix: no dialogue/ambience/sfx/music entries with existing files');
ch.push(`${final.join('')}amix=inputs=${final.length}:normalize=0:duration=longest,apad,atrim=0:${total.toFixed(4)},asetpts=PTS-STARTPTS[out]`);

const tmp = mkdtempSync(join(tmpdir(), 'mix-')), graph = join(tmp, 'graph.txt'), pre = join(tmp, 'pre.wav');
writeFileSync(graph, ch.join(';\n'));
mkdirSync(join(filmDir, 'audio'), { recursive: true });
let r = ff(['-loglevel', 'error', '-y', ...inputs, ...filterScriptArgs(graph), '-map', '[out]', '-ar', '48000', '-c:a', 'pcm_f32le', pre]);
if (r.status !== 0) fail(`premix failed (graph kept: ${graph}): ${r.stderr.trim().split('\n').slice(-3).join(' | ')}`);
// loudnorm pass 1 (measure) -> pass 2 (linear)
const synced = cues.filter((c) => c.placed), TPX = TP_GIVEN || !synced.length ? TP : Math.min(TP, SFX_TP_CEILING);
if (TP_GIVEN && synced.length && TP > SFX_TP_CEILING) console.error(`mix: --tp ${TP} overrides the ${SFX_TP_CEILING} dBTP ceiling of a mix with frame-synced effects`);
const LN = `I=${LUFS}:TP=${TPX}:LRA=11`;
r = ff(['-y', '-i', pre, '-af', `loudnorm=${LN}:print_format=json`, '-f', 'null', '-']);
const js = /\{[^{}]*"input_i"[^{}]*\}/s.exec(r.stderr || ''); if (!js) fail('loudnorm pass 1 produced no measurement');
const me = JSON.parse(js[0]);
const outFile = join(filmDir, outRel), part = outFile.replace(/\.wav$/, '.part.wav');
const lin = Number.isFinite(+me.input_i) && +me.input_i > -70;           // silent input: measurement is -inf
const af = lin ? `loudnorm=${LN}:measured_I=${me.input_i}:measured_TP=${me.input_tp}:measured_LRA=${me.input_lra}:measured_thresh=${me.input_thresh}:offset=${me.target_offset}:linear=true:print_format=summary,aresample=48000` : 'anull';
r = ff(['-loglevel', 'info', '-y', '-i', pre, '-af', af, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', '-f', 'wav', part]);
if (r.status !== 0) fail(`loudnorm pass 2 failed: ${r.stderr.trim().split('\n').slice(-3).join(' | ')}`);
renameSync(part, outFile); rmSync(tmp, { recursive: true, force: true });
let tpOut = null;
if (synced.length) {   // a mix with frame-synced effects must really stay under the ceiling: measure the written file
  const mj = /\{[^{}]*"input_i"[^{}]*\}/s.exec(ff(['-y', '-i', outFile, '-af', 'loudnorm=print_format=json', '-f', 'null', '-']).stderr || '');
  tpOut = mj ? +JSON.parse(mj[0]).input_tp : null;
  if (tpOut != null && tpOut > TPX + SFX_TP_TOLERANCE) fail(`true peak ${tpOut} dBTP is over the ${TPX} dBTP ceiling of a mix with frame-synced effects (lower the volume of the loudest cue)`);
}
return { cues, groups, hasD, me, outFile, tp: TPX, tpOut };
}

// ---- --cut <id>: one mix per part ---------------------------------------------------------------------------------------
if (partCut) {
  let cut;
  try { cut = getCut(filmDir, cutArg); } catch (e) { fail(e.message); }
  if (!cut.parts) fail(`cut "${cutArg}" has no parts; its mix is audio/mix.wav (run without --cut)`);
  const recs = [];
  for (const p of cut.parts) {
    const { items, moved } = partItems(m, cut, p, filmDir);
    let ptl;
    try { ptl = buildTimeline(partManifest(m, p, items)); } catch (e) { fail(`${cut.id} part ${p.part}: ${e.message}`); }
    const rel = partMixFile(cut.id, p.part);
    const r = mixTimeline(ptl, ptl.dur, rel, true, cut.id);
    // measure the written file: every part must sit on the target by itself
    const meas = ff(['-y', '-i', r.outFile, '-af', `loudnorm=I=${LUFS}:TP=${TP}:LRA=11:print_format=json`, '-f', 'null', '-']);
    const mj = /\{[^{}]*"input_i"[^{}]*\}/s.exec(meas.stderr || '');
    const lufs = mj ? +JSON.parse(mj[0]).input_i : NaN;
    if (!(Math.abs(lufs - LUFS) <= 1)) fail(`${cut.id} part ${p.part}: mix measures ${lufs} LUFS, target ${LUFS} +/- 1`);
    recs.push({ part: p.part, file: rel, hash: mixHash(m, filmDir, ptl, 0), lufs: +lufs.toFixed(2), dur: +ptl.dur.toFixed(3) });
    console.log(`mix ${cut.id} part ${pad2(p.part)}: ${ptl.dur.toFixed(3)} s, ${r.cues.length} cues (${Object.entries(r.groups).map(([k, v]) => `${v.length} ${k}`).join(', ')}), ${lufs.toFixed(2)} LUFS${moved.length ? `, ${moved.length} cut(s) moved to a beat` : ''} -> ${rel}`);
  }
  const mm = loadManifest(filmDir);
  (mm.audio.cut_mixes ||= {})[cut.id] = recs;
  for (const r of recs) recordMedia(mm, r.file, 'sound', mm.shots.filter(s => s.cuts?.includes(cut.id)).map(s => s.id));
  saveManifest(filmDir, mm);
  process.exit(0);
}

// ---- the full mix -----------------------------------------------------------------------------------------------------
let creditsDur = 0;
try { creditsDur = creditsEnabled(m, filmDir) ? buildCredits(m, filmDir).dur : 0; } catch (e) { console.error(`mix: ${e.message}`); process.exit(1); }
const total = tl.dur + creditsDur;
const mixH = mixHash(m, filmDir, tl, creditsDur);          // recipe: tools/lib/timeline.mjs; stored as audio.mix_hash, checked by compose.mjs
const { cues, groups, hasD, me, outFile, tp: TPUSED, tpOut } = mixTimeline(tl, total, MIX);

const mm = loadManifest(filmDir);
if (!other) { for (const it of mm.audio.sfx || []) if (!it.event) delete it.placed; for (const c of cues) if (c.placed) { const it = mm.audio.sfx?.[c.idx]; if (it) it.placed = c.placed; } }   // the record of where each synced effect went
if (other) Object.assign(langAudio(mm, L), { mix: MIX, mix_hash: mixH });
else { mm.audio.mix = 'audio/mix.wav'; mm.audio.status = 'done'; mm.audio.mix_hash = mixH; }
const noMix = [...(mm.audio.mix_hash ? [] : ['primary']), ...otherLanguages(mm).filter((c) => !mm.audio.languages?.[c]?.mix_hash)];
if (noMix.length) console.log(`sound stage stays in_progress: no mix yet for language(s): ${noMix.join(', ')} (node tools/mix.mjs ${filmArg} --lang all)`);
// the sound stage is done only when no ambience/sfx/music cue is still `needed`
const stillNeeded = ['ambience', 'sfx', 'music'].flatMap((k) => (mm.audio[k] || []).filter((e) => e.status === 'needed').map((e) => `${k} "${e.label || '?'}"`));
if (stillNeeded.length) console.log(`sound stage stays in_progress: ${stillNeeded.length} cue(s) still needed: ${stillNeeded.join(', ')}`);
touchStage(mm, 'sound', { status: stillNeeded.length || noMix.length ? 'in_progress' : 'done', outputs: ['audio/mix.wav', ...otherLanguages(mm).map((c) => mm.audio.languages?.[c]?.mix), 'audio/sound-plan.md'].filter((p) => p).filter((p) => existsSync(join(filmDir, p))), note: `mix${L ? ' ' + L.code : ''} ${total.toFixed(2)} s, ${cues.length} cues (${Object.entries(groups).map(([k, v]) => `${v.length} ${k}`).join(', ')}), target ${LUFS} LUFS / ${TPUSED} dBTP${cues.some((c) => c.placed) ? `, ${cues.filter((c) => c.placed).length} frame-synced sfx` : ''}` });
recordMedia(mm, MIX, 'sound', undefined, L?.code);
saveManifest(filmDir, mm);
console.log(`mix: ${total.toFixed(3)} s, ${cues.length} cues (${Object.entries(groups).map(([k, v]) => `${v.length} ${k}`).join(', ')}), ducking ${hasD ? 'on' : 'off'}; measured ${me.input_i} LUFS / ${me.input_tp} dBTP -> target ${LUFS} / ${TPUSED}${tpOut != null ? `; output ${tpOut} dBTP` : ''}\n${cues.filter((c) => c.placed).map((c) => `synced sfx ${c.file}: ${c.placed.align} -> frame ${c.placed.comp_frame} (starts frame ${c.placed.start_frame})`).join('\n')}${cues.some((c) => c.placed) ? '\n' : ''}wrote ${outFile}`);
