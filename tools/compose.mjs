#!/usr/bin/env node
// Final compositor: builds the timeline from production-manifest.json and writes films/<t>/out/<t>-<mode>.mp4.
//
//   node tools/compose.mjs films/<t> --draft|--final [--compositor ffmpeg] [--ignore-gate] [--lang <code>|all] [--no-captions] [--cut full|reels]
//
//   --lang <code>: the version of one language of the manifest languages[] (tools/lib/lang.mjs): the SAME picture (clips, titles,
//   transitions, credits) with that language's mix (tools/mix.mjs --lang, re-run when stale) and its dialogue burned in as captions
//   (libass; fonts for scripts the system lacks come from assets/fonts/ via tools/data/caption-fonts.json), written to
//   out/<t>-<mode>.<code>.mp4 and recorded as outputs.languages.<code>.<mode>. --no-captions leaves the captions out (the video
//   stream is then identical for every language). --lang all: every language in turn. Without --lang nothing changes:
//   out/<t>-<mode>.mp4, primary language, no captions. With two or more languages the edit/final stage is marked done only when
//   every language has its <mode> output.
//
// --cut reels (a cut with parts, direction/cuts.json from tools/cut_plan.mjs): one film per part from that cut's clips
// (render/clips/<mode>/reels/, tools/render.mjs --cut reels): out/reels/<t>-part-NN.mp4 (--final, recorded in manifest
// outputs.reels [{part, file, duration, captions}]) or out/reels/<t>-part-NN-draft.mp4 (--draft, outputs.reels_draft). Each part
// uses its own mix (audio/mix-reels-part-NN.wav; tools/mix.mjs --cut reels runs when it is missing or stale), has no title
// cards and no credits roll (the credit text every used sound needs goes to out/reels/credits.txt, for the post description),
// and carries burned-in captions from the dialogue lines when the cut has captions: bold, 7 % of the frame height, in the
// bottom third above the Reels/Shorts interface (libass). Cuts between shots move to a music beat when the cut has beat_sync and
// audio/beats.json exists. --cut full is the full film below, with captions when the manifest cut says captions: true.
// The final_cut gate covers every cut: --final --cut <id> also passes when reviews.final_cut.cuts.<id> is "approved" (cuts
// approved one by one). Without --cut nothing here changes the full film.
//
// --cut with --lang: the parts of a cut exist in the PRIMARY language only (per-language reel parts are not built yet).
// --cut reels --lang <primary> is the same as --cut reels; --cut reels --lang all prints a notice and makes the primary-language
// parts once; --cut reels --lang <another language> exits 2 before any work and writes nothing. A film with a non-Latin primary
// language gets its reel captions in that language's font (tools/data/caption-fonts.json). --cut full --lang <code> is the
// full film of that language (out/<t>-<mode>.<code>.mp4) with the language captions. --no-captions also leaves a cut's captions out.
//
//   --final exits 1 before any work while manifest reviews.final_cut.status is not "approved" (--ignore-gate for fixtures).
//   --draft is never gated. --final also exits 1 when any audio.dialogue entry is a mock line (tools/tts_mock.mjs), unless --allow-mock (e2e only).
//   --final exits 1 first of all, naming the lines, when any audio.dialogue entry has `qa: "fail"` (tools/voice_qa.mjs); no flag overrides it.
//   After every compose the delivered file is checked (tools/qc_final.mjs, tools/lib/qc.mjs): reports in out/qc/*.json, manifest `qc`. Errors (a reel part
//   with a black or still first second, a missing stream, wrong size or fps, a true peak above 0 dBTP) exit 1 after the file is written; warnings print only. --ignore-qc.
//
// Timeline = manifest.timeline.items in order (shot clips from render/clips/<mode>/, trimmed to in..out).
// item.transition is the transition INTO that item from the previous one: cut | dissolve | fade_black (xfade, `frames` overlap;
// fade_black on the first item = fade in from black). timeline.titles[] are black cards with text inserted at `at`
// (start | end | before:<shotId>), `dur` seconds. Audio: when any audio item has a file, audio/mix.wav must be up to date
// (manifest audio.mix_hash == mixHash(...) in tools/lib/timeline.mjs); otherwise compose runs tools/mix.mjs first. No audio items -> silent AAC track.
// Output: out/<film folder name>-<mode>.mp4.
// End credits: auto after the last item when any sound/music item is used, audio/library/*.json sidecars exist or manifest.credits is
// set (timeline.end_credits {enabled,dur}); also writes out/credits.txt (UTF-8). While a sound/music item is used the roll cannot be
// disabled, and every used item needs credit text (entry or sidecar): otherwise compose exits 1 naming it. Timeline math: tools/lib/timeline.mjs.
// Output: h264 yuv420p, BT.709 tags, AAC 48 kHz stereo. hyperframes compositor is not installed yet (exit 3).
import { requireCrew } from './lib/crew.mjs';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pending, guard, changes, recordMedia } from './lib/canon.mjs';
import { loadManifest, modeSize, saveManifest, touchStage, now } from './lib/manifest_lib.mjs';
import { buildTimeline, hasAudioItems, mixHash } from './lib/timeline.mjs';
import { buildCredits, creditsEnabled } from './lib/credits.mjs';
import { cutSize, getCut, pad2, partFile, partItems, partManifest, partMixFile } from './lib/cuts.mjs';
import { composedTime } from './lib/timeline.mjs';
import { filterScriptArgs } from './lib/ffmpeg.mjs';
import { ROOT } from './lib/manifest_lib.mjs';
import { collectTargets, runFilmQc } from './lib/qc_film.mjs';
import { summaryLine } from './lib/qc.mjs';
import { assCaptions, audioView, captionFont, langArg, languageOutputsMissing, languagesOf, mixRel, resolveLang, runForAllLanguages } from './lib/lang.mjs';

const argv = process.argv.slice(2);
const flag = (n) => argv.includes(`--${n}`);
const val = (n) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : undefined; };
const filmArg = argv.find((a, i) => !a.startsWith('--') && !['--compositor', '--cut', '--lang'].includes(argv[i - 1]));
const cutArg = val('cut') || null;
let lang, L;
try { lang = langArg(argv); } catch (e) { console.error(`compose: ${e.message}`); process.exit(2); }
const mode = flag('final') ? 'final' : flag('draft') ? 'draft' : null;
if (!filmArg || !mode || (flag('cut') && !cutArg)) { console.error('usage: node tools/compose.mjs films/<title> --draft|--final [--compositor ffmpeg|hyperframes] [--ignore-gate] [--ignore-qc] [--allow-mock] [--lang <code>|all] [--no-captions] [--cut full|reels]'); process.exit(2); }
const filmDir = resolve(filmArg);
const m0 = loadManifest(filmDir);
if (mode === 'final') requireCrew(filmDir);
if (m0.canon) {
  if (m0.canon.needsSync || changes(m0.canon.dependencies, guard(filmDir, m0).deps).length) throw Error('sync canon before composition');
  if (pending(filmDir,m0).some(x => x.kind !== 'edit' && x.kind !== 'final')) throw Error('pending canon review: run story.mjs pending');
}
const partCut = !!cutArg && cutArg !== 'full';
// cut x language: the parts of a cut are primary-language only (see the header)
if (partCut && lang === 'all') { if (languagesOf(m0).length > 1) console.log(`compose: --cut ${cutArg} parts are made in the primary language (${languagesOf(m0)[0]}) only; no parts for ${languagesOf(m0).slice(1).join(', ')}`); lang = languagesOf(m0)[0]; }
if (lang === 'all') process.exit(runForAllLanguages(fileURLToPath(import.meta.url), argv, m0));
try { L = resolveLang(m0, lang); } catch (e) { console.error(`compose: ${e.message}`); process.exit(2); }
if (partCut && L && !L.primary) { console.error(`compose: --cut ${cutArg} --lang ${L.code}: the parts of a cut exist in the primary language (${languagesOf(m0)[0]}) only; per-language reel parts are not built yet. Nothing written.`); process.exit(2); }
const m = audioView(m0, L);          // that language's dialogue, mix and mix_hash; everything else is shared
if (mode === 'final' && !flag('ignore-gate') && m.reviews?.final_cut?.status !== 'approved' && !(cutArg && m.reviews?.final_cut?.cuts?.[cutArg] === 'approved')) {
  console.error(`compose: final_cut gate is ${m.reviews?.final_cut?.status ?? 'pending'}; approve the draft first (reviews.final_cut) or pass --ignore-gate`); process.exit(1);
}
// lines that failed voice QA (tools/voice_qa.mjs) never reach a final; there is no flag to pass them
if (mode === 'final') {
  const bad = (m.audio?.dialogue || []).filter((d) => d.qa === 'fail');
  if (bad.length) { console.error(`compose: ${bad.length} dialogue line(s) failed voice QA: ${bad.map((d) => `${d.shot} ${d.cue} "${d.line}" (${(d.qa_reasons || []).join('; ') || 'see audio/qa'})`).join(', ')}; regenerate them in the voices stage and rerun node tools/voice_qa.mjs`); process.exit(1); }
  const unchecked = (m.audio?.dialogue || []).filter((d) => d.file && !d.qa);
  if (unchecked.length) console.warn(`compose: ${unchecked.length} dialogue line(s) were never checked by tools/voice_qa.mjs (${unchecked.map((d) => `${d.shot} ${d.cue}`).join(', ')})`);
}
// mock voice lines (tools/tts_mock.mjs, e2e only) never reach a real final
if (mode === 'final' && !flag('allow-mock')) {
  const mocks = (m.audio?.dialogue || []).filter((d) => d.mock);
  if (mocks.length) { console.error(`compose: ${mocks.length} mock voice line(s) (${mocks.map((d) => `${d.shot} ${d.cue}`).join(', ')}); generate real lines in the voices stage, or pass --allow-mock (e2e only)`); process.exit(1); }
}
let compositor = val('compositor') || m.timeline.compositor || 'ffmpeg';
if (compositor === 'hyperframes' && !val('compositor')) { console.warn('compose: manifest compositor is hyperframes (not installed yet); falling back to ffmpeg'); compositor = 'ffmpeg'; }
if (compositor === 'hyperframes') { console.error('compositor "hyperframes" is not installed yet (only "ffmpeg" is implemented). Re-run with --compositor ffmpeg.'); process.exit(3); }
if (compositor !== 'ffmpeg') { console.error(`unknown compositor ${compositor}`); process.exit(2); }

const FPS = m.fps;
const fail = (msg) => { console.error(`compose: ${msg}`); process.exit(1); };
const filmName = basename(filmDir);
const fontCandidates = ['C:/Windows/Fonts/arial.ttf', 'C:/Windows/Fonts/segoeui.ttf', 'C:/Windows/Fonts/calibri.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/System/Library/Fonts/Supplemental/Arial.ttf'];
const FONT_FAMILY = { 'arial.ttf': 'Arial', 'segoeui.ttf': 'Segoe UI', 'calibri.ttf': 'Calibri', 'dejavusans.ttf': 'DejaVu Sans' };

// Burned-in captions (design: bold, 7 % of the frame height, bottom third above the platform interface). Returns the ASS text
// and the number of lines, from the manifest dialogue entries that fall inside timeline `tl`.
function captionsAss(tl, W, H) {
  // a film whose primary language needs its own font (tools/data/caption-fonts.json) gets it; otherwise a system font
  const langFont = languagesOf(m).length ? captionFont(ROOT, languagesOf(m)[0]) : null;
  const ownFont = langFont?.file && existsSync(join(ROOT, langFont.file)) ? langFont : null;
  const font = ownFont ? join(ROOT, ownFont.file) : fontCandidates.find((f) => existsSync(f));
  const family = ownFont ? ownFont.family : font ? FONT_FAMILY[basename(font).toLowerCase()] || 'Arial' : 'Arial';
  const portrait = H > W, size = Math.round(H * 0.07), marginV = Math.round(H * (portrait ? 0.22 : 0.08)), marginH = Math.round(W * (portrait ? 0.1 : 0.08));
  const ts = (x) => { const c = Math.max(0, Math.round(x * 100)); return `${Math.floor(c / 360000)}:${String(Math.floor(c / 6000) % 60).padStart(2, '0')}:${String(Math.floor(c / 100) % 60).padStart(2, '0')}.${String(c % 100).padStart(2, '0')}`; };
  const ev = [];
  for (const d of m.audio?.dialogue || []) {
    if (d.qa === 'fail') continue;   // left out of the mix (tools/mix.mjs), so no caption for a line that is not heard
    const sg = tl.seg.find((x) => x.kind === 'clip' && x.id === d.shot); if (!sg) continue;
    const sh = sg.shot, t0 = composedTime(tl, d.shot, Math.round((d.start ?? sh.start / FPS) * FPS)), segEnd = (sg.start + sg.frames) / FPS;
    if (t0 == null || t0 < sg.start / FPS - 1e-6 || t0 >= segEnd) continue;
    const len = Math.max(0.8, d.dur ?? ((d.end ?? 0) - (d.start ?? 0)));
    ev.push({ t0, t1: Math.min(t0 + len, segEnd, tl.dur), text: String(d.line).replace(/[{}]/g, '').replace(/\r?\n/g, '\\N') });
  }
  ev.sort((a, b) => a.t0 - b.t0);
  for (let k = 0; k < ev.length - 1; k++) ev[k].t1 = Math.min(ev[k].t1, ev[k + 1].t0);
  const ass = `[Script Info]\nScriptType: v4.00+\nPlayResX: ${W}\nPlayResY: ${H}\nWrapStyle: 0\nScaledBorderAndShadow: yes\n\n[V4+ Styles]\n`
    + 'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n'
    + `Style: Cap,${family},${size},&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,${Math.max(2, Math.round(H * 0.004))},${Math.max(1, Math.round(H * 0.002))},2,${marginH},${marginH},${marginV},1\n\n`
    + '[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n'
    + ev.map((e) => `Dialogue: 0,${ts(e.t0)},${ts(e.t1)},Cap,,0,0,0,,${e.text}`).join('\n') + '\n';
  return { ass, lines: ev.length, fontsDir: font ? dirname(font) : null };
}

// One output file. job: { tl, clipOf(shotRecord) -> clip record, size [W,H], credits (bool), captions ('lang' | 'cut' | false), outRel, renderHint,
//   mix: { label, args (extra mix.mjs arguments), hash(creditsDur) -> wanted hash, current() -> {file, hash} | null } }. Returns { totalFrames, dur, audioNote, captions, capNote }.
function composeJob(job) {
const [W, H] = job.size, tl = job.tl;
const seg = tl.seg;
for (const s of seg) {
  if (s.kind !== 'clip') continue;
  const c = job.clipOf(s.shot);
  if (!c || c.status !== 'rendered' || !existsSync(join(filmDir, c.path))) fail(`shot ${s.id} has no up-to-date ${mode} clip (status ${c?.status || 'none'}); run: ${job.renderHint}`);
  if (c.variant) { if (mode === 'final') fail(`shot ${s.id} final clip is a "${c.variant}" render; re-render without --debug/--fallback`); console.warn(`compose: shot ${s.id} clip is a "${c.variant}" render`); }
  s.file = join(filmDir, c.path);
}
// end credits: black cards scrolling after the last segment (rules in tools/lib/credits.mjs)
let credits = null;
try { if (job.credits && creditsEnabled(m, filmDir)) credits = buildCredits(m, filmDir); } catch (e) { fail(e.message); }
if (credits) {
  seg.push({ kind: 'credits', id: 'credits', frames: Math.round(credits.dur * FPS), trans: { type: 'cut', frames: 0 }, credits });
  mkdirSync(join(filmDir, 'out'), { recursive: true });
  writeFileSync(join(filmDir, 'out', 'credits.txt'), credits.text);
}

// ---- font ---------------------------------------------------------------------------------------------------------
const fontOf = (t) => [t.style?.font, ...fontCandidates].filter(Boolean).find((f) => existsSync(f));
const esc = (p) => p.replace(/\\/g, '/').replace(/:/g, '\\:');

// ---- filter graph -------------------------------------------------------------------------------------------------
const tmp = mkdtempSync(join(tmpdir(), 'compose-'));
const inputs = [], chains = [], norm = `fps=${FPS},scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2,setsar=1,format=yuv420p,settb=1/${FPS}`;
seg.forEach((s, i) => {
  if (s.kind === 'clip') {
    inputs.push('-i', s.file);
    chains.push(`[${i}:v]trim=start_frame=${s.in}:end_frame=${s.in + s.frames},setpts=PTS-STARTPTS,${norm}[v${i}]`);
  } else if (s.kind === 'credits') {
    inputs.push('-f', 'lavfi', '-i', `color=c=black:s=${W}x${H}:r=${FPS}:d=${credits.dur}`);
    const font = fontOf({}), txtFile = join(tmp, `credits${i}.txt`);
    writeFileSync(txtFile, credits.text);
    if (!font) console.warn('compose: no usable font found; credits card will be blank');
    const fs = Math.max(12, Math.round(H / 24));
    // scroll: text enters at the bottom edge and leaves at the top over the whole card duration
    const dt = font ? `drawtext=fontfile='${esc(font)}':textfile='${esc(txtFile)}':fontcolor=white:fontsize=${fs}:line_spacing=${Math.round(fs * 0.5)}:text_align=center:x=(w-text_w)/2:y=h-(h+text_h)*t/${credits.dur}` : null;
    chains.push(`[${i}:v]${dt ? dt + ',' : ''}${norm}[v${i}]`);
  } else {
    const t = s.title, st = t.style || {};
    inputs.push('-f', 'lavfi', '-i', `color=c=${(st.bg || 'black').replace('#', '0x')}:s=${W}x${H}:r=${FPS}:d=${t.dur}`);
    const font = fontOf(t), txtFile = join(tmp, `title${i}.txt`);
    writeFileSync(txtFile, t.text);
    const dt = font
      ? `drawtext=fontfile='${esc(font)}':textfile='${esc(txtFile)}':fontcolor=${(st.color || 'white').replace('#', '0x')}:fontsize=${st.size || Math.round(H / 10)}:x=(w-text_w)/2:y=(h-text_h)/2`
      : null;
    if (!font) console.warn('compose: no usable font found; title card will be blank');
    chains.push(`[${i}:v]${dt ? dt + ',' : ''}${norm}[v${i}]`);
  }
});
// fold left: cut -> concat, dissolve/fade_black -> xfade; track running length in frames (matches tl.seg[].start)
let cur = 'v0', curFrames = seg[0].frames;
if (seg[0].trans.type === 'fade_black' && seg[0].trans.frames > 0) { chains.push(`[v0]fade=t=in:st=0:d=${seg[0].trans.frames / FPS}[f0]`); cur = 'f0'; }
for (let i = 1; i < seg.length; i++) {
  const tr = seg[i].trans, out = `x${i}`, n = tr.frames || 0;
  if (tr.type === 'cut' || n <= 0) { chains.push(`[${cur}][v${i}]concat=n=2:v=1:a=0,settb=1/${FPS},fps=${FPS}[${out}]`); curFrames += seg[i].frames; }
  else {
    chains.push(`[${cur}][v${i}]xfade=transition=${tr.type === 'dissolve' ? 'fade' : 'fadeblack'}:duration=${n / FPS}:offset=${(curFrames - n) / FPS}[${out}]`);
    curFrames += seg[i].frames - n;
  }
  cur = out;
}
const totalFrames = curFrames, dur = totalFrames / FPS;

// ---- audio --------------------------------------------------------------------------------------------------------
let audioNote;
const nIn = seg.length;
if (hasAudioItems(m)) {
  const want = job.mix.hash(credits ? credits.dur : 0);
  let mixRec = job.mix.current();
  if (!mixRec || !existsSync(join(filmDir, mixRec.file)) || mixRec.hash !== want) {
    if (mode === 'final' && existsSync(join(filmDir,'direction/crew.json')))
      fail('Mix changed. Run mix and review the new soundtrack before final composition.');
    console.log(`compose: ${job.mix.label} missing or stale (mix hash differs); running tools/mix.mjs`);
    const r = spawnSync(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), 'mix.mjs'), filmDir, ...job.mix.args], { stdio: 'inherit' });
    if (r.status !== 0) fail('mix.mjs failed; cannot compose with a stale or missing mix');
    mixRec = job.mix.current();
    if (!mixRec || mixRec.hash !== want) fail('mix.mjs finished but the mix hash still differs from the current timeline/audio state');
  }
  inputs.push('-i', join(filmDir, mixRec.file));
  chains.push(`[${nIn}:a]aresample=48000,apad,atrim=0:${dur.toFixed(4)},asetpts=PTS-STARTPTS[aout]`);
  audioNote = `mix ${mixRec.file}`;
} else {
  inputs.push('-f', 'lavfi', '-i', `anullsrc=r=48000:cl=stereo:d=${dur.toFixed(4)}`);
  chains.push(`[${nIn}:a]anull[aout]`);
  audioNote = 'silent track';
}

const outFile = join(filmDir, job.outRel), part = outFile.replace(/\.mp4$/, '.part.mp4');
mkdirSync(dirname(outFile), { recursive: true });
// captions: burned in last, over the joined picture. job.captions: 'lang' = the language's spoken lines (--lang, full film),
// 'cut' = the cut's captions (reel parts, or the full cut with captions: true), false = none. One caption track at most.
let capNote = '', capLines = 0;
if (job.captions === 'lang') {
  const cues = (m.audio?.dialogue || []).filter((d) => d.line && d.start != null).map((d) => {
    const t = composedTime(tl, d.shot, Math.round(d.start * FPS));
    return t == null ? null : { start: t, end: t + (d.dur ?? Math.max(0.5, (d.end ?? d.start + 2) - d.start)), text: d.line };
  }).filter(Boolean).sort((a, b) => a.start - b.start);
  cues.forEach((c, i) => { if (cues[i + 1] && c.end > cues[i + 1].start) c.end = cues[i + 1].start; });
  if (!cues.length) console.warn(`compose: no ${L.code} dialogue entries with a start time; no captions (run the voices stage for ${L.code})`);
  else {
    const font = captionFont(ROOT, L.code), fontsDir = join(ROOT, 'assets', 'fonts');
    if (font.file && !existsSync(join(ROOT, font.file))) fail(`caption font for ${L.code} is missing: ${font.file}`);
    const assFile = join(tmp, 'captions.ass');
    writeFileSync(assFile, assCaptions(cues, { width: W, height: H, family: font.family }));
    chains.push(`[${cur}]ass=filename='${esc(assFile)}':fontsdir='${esc(fontsDir)}'[capt]`);
    cur = 'capt';
    capLines = cues.length;
    capNote = `, ${cues.length} ${L.code} caption(s) in ${font.family}`;
  }
} else if (job.captions) {
  const cap = captionsAss(tl, W, H);
  capLines = cap.lines;
  if (cap.lines) {
    const assFile = join(tmp, 'captions.ass'); writeFileSync(assFile, cap.ass);
    chains.push(`[${cur}]ass='${esc(assFile)}'${cap.fontsDir ? `:fontsdir='${esc(cap.fontsDir)}'` : ''}[cap]`); cur = 'cap';
  }
  capNote = `, captions ${cap.lines} line(s)`;
}
const graph = [...chains, `[${cur}]setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv[vout]`].join(';\n');
const graphFile = join(tmp, 'graph.txt'); writeFileSync(graphFile, graph);
const crf = mode === 'final' ? '17' : '23', maxrate = mode === 'final' ? '10M' : '4M';
const args = ['-hide_banner', '-nostdin', '-loglevel', 'error', '-y', ...inputs, ...filterScriptArgs(graphFile),
  '-map', '[vout]', '-map', '[aout]', '-c:v', 'libx264', '-preset', mode === 'final' ? 'slow' : 'medium', '-crf', crf, '-maxrate', maxrate, '-bufsize', maxrate.replace(/^\d+/, (n) => String(2 * n)),
  '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-g', String(FPS * 2),
  '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-t', dur.toFixed(4), '-movflags', '+faststart', part];
console.log(`compose[${compositor}] ${mode} ${W}x${H}@${FPS}: ${seg.length} segments (${seg.filter((s) => s.kind === 'title').length} titles${credits ? ', end credits ' + credits.dur.toFixed(1) + ' s' : ''}), ${totalFrames} frames = ${dur.toFixed(3)} s, audio: ${audioNote}${capNote}`);
const r = spawnSync('ffmpeg', args, { stdio: ['ignore', 'inherit', 'inherit'] });
if (r.status !== 0) { rmSync(part, { force: true }); console.error(`ffmpeg failed (graph kept: ${graphFile})`); process.exit(1); }
rmSync(tmp, { recursive: true, force: true });
renameSync(part, outFile);
console.log(`done: ${outFile}`);
return { totalFrames, dur, audioNote, captions: capLines, capNote };
}

// ---- add-final-file-check: delivered-file checks (tools/qc_final.mjs, tools/lib/qc.mjs) after the files are written --------------------
// Reports go to out/qc/*.json and manifest `qc`. An error (a reel part with a black or still first second, a missing stream, a wrong
// size, a true peak above 0 dBTP) exits 1 AFTER the file and the manifest are written; warnings only print. --ignore-qc prints errors as warnings.
function qcDelivered(keep) {
  const mm = loadManifest(filmDir), ts = collectTargets(filmDir, mm, { modes: [mode] }).filter(keep).filter((t) => existsSync(join(filmDir, t.rel)));
  if (!ts.length) return;
  const q = runFilmQc(filmDir, ts);
  for (const { rep } of q.reports) console.log(`qc: ${summaryLine(rep)}`);
  if (q.errors && !flag('ignore-qc')) { console.error(`compose: the delivered-file check found ${q.errors} error(s) (reports in out/qc/; the file is written and recorded; fix it and compose again, or --ignore-qc)`); process.exit(1); }
}

// ---- --cut <id> with parts (reels): one film per part -------------------------------------------------------------------
const cut = partCut ? (() => { try { return getCut(filmDir, cutArg); } catch (e) { return fail(e.message); } })() : null;
if (cut) {
  if (!cut.parts) fail(`cut "${cut.id}" has no parts`);
  const recs = [];
  for (const p of cut.parts) {
    const { items, moved } = partItems(m, cut, p, filmDir);
    let ptl;
    try { ptl = buildTimeline(partManifest(m, p, items)); } catch (e) { fail(`${cut.id} part ${p.part}: ${e.message}`); }
    if (moved.length) console.log(`compose: ${cut.id} part ${pad2(p.part)}: ${moved.map((x) => `cut after ${x.after} ${x.from} s -> ${x.to} s`).join(', ')} (beat sync)`);
    const rel = partFile(filmName, p.part, mode);
    const r = composeJob({ tl: ptl, size: cutSize(cut, mode), credits: false, captions: cut.captions !== false && !flag('no-captions') ? 'cut' : false, outRel: rel,
      clipOf: (sh) => sh.cut_clips?.[cut.id]?.[mode], renderHint: `node tools/render.mjs ${filmArg} --${mode} --cut ${cut.id}`,
      mix: { label: partMixFile(cut.id, p.part), args: ['--cut', cut.id], hash: () => mixHash(m, filmDir, ptl, 0),
        current: () => (loadManifest(filmDir).audio?.cut_mixes?.[cut.id] || []).find((x) => x.part === p.part) || null } });
    recs.push({ part: p.part, file: rel, duration: +r.dur.toFixed(3), captions: r.captions });
  }
  // credit text for the post description (a reel has no credits roll)
  try { if (creditsEnabled(m, filmDir, cut.id)) writeFileSync(join(filmDir, 'out', cut.id, 'credits.txt'), buildCredits(m, filmDir, cut.id).text); } catch (e) { fail(e.message); }
  const mm = loadManifest(filmDir);
  mm.outputs[mode === 'final' ? cut.id : `${cut.id}_draft`] = recs;
  const uniq = (a) => [...new Set(a.filter(Boolean))];
  touchStage(mm, 'edit', { outputs: uniq([...(mm.stages.edit.outputs || []), ...recs.map((x) => x.file)]) });
  if (mode === 'final') touchStage(mm, 'final', { outputs: uniq([...(mm.stages.final.outputs || []), ...recs.map((x) => x.file)]) });
  for (const r of recs) recordMedia(mm, r.file, mode === 'final' ? 'final' : 'edit',
    mm.shots.filter(s => s.cuts?.includes(cut.id)).map(s => s.id));
  saveManifest(filmDir, mm);
  console.log(`${cut.id}: ${recs.length} part(s) ${mode}: ${recs.map((x) => `${x.file} (${x.duration.toFixed(2)} s)`).join(', ')}`);
  qcDelivered((t) => t.kind === 'reel');
  process.exit(0);
}

// ---- the full film (timeline math lives in tools/lib/timeline.mjs, shared with mix.mjs) ---------------------------------
let fullTl;
try { fullTl = buildTimeline(m); } catch (e) { fail(e.message); }
const outName = `${filmName}-${mode}${L ? '.' + L.code : ''}.mp4`;
const { totalFrames, audioNote, capNote: captionNote } = composeJob({ tl: fullTl, size: modeSize(m, mode), credits: true, outRel: `out/${outName}`,
  captions: flag('no-captions') ? false : L ? 'lang' : cutArg === 'full' && (m.cuts || []).some((c) => c.id === 'full' && c.captions === true) ? 'cut' : false,
  clipOf: (sh) => sh.clips?.[mode], renderHint: `node tools/render.mjs ${filmArg} --${mode}`,
  mix: { label: mixRel(L), args: L ? ['--lang', L.code] : [], hash: (creditsDur) => mixHash(m, filmDir, fullTl, creditsDur),
    current: () => { const a = audioView(loadManifest(filmDir), L).audio; return a?.mix ? { file: a.mix, hash: a.mix_hash } : null; } } });

const mm = loadManifest(filmDir);
if (L) {
  ((mm.outputs.languages ||= {})[L.code] ||= {})[mode] = `out/${outName}`;
  if (L.primary && !mm.outputs[mode]) mm.outputs[mode] = `out/${outName}`;      // the primary version is the film's main output when no plain one exists
} else mm.outputs[mode] = `out/${outName}`;
const langOuts = (k) => languagesOf(mm).map((c) => mm.outputs.languages?.[c]?.[k]);
const missing = languageOutputsMissing(mm, mode), note = `${mode}${L ? ' ' + L.code : ''} composed ${now()} (${totalFrames} frames, ${audioNote}${captionNote})`;
if (missing.length) console.log(`compose: ${mode} stage status left as is: no ${mode} output yet for language(s) ${missing.join(', ')} (node tools/compose.mjs ${filmArg} --${mode} --lang all)`);
// edit first: the stage-order guard only lets final become done after edit is done
const reelFiles = (k) => (mm.outputs[k] || []).map((x) => x.file);       // other cuts' outputs stay listed (empty for a film without cuts)
const uniq = (a) => a.filter((p, i) => p && a.indexOf(p) === i);
touchStage(mm, 'edit', { ...(missing.length && mode === 'draft' ? {} : { status: 'done' }), outputs: uniq([mm.outputs.draft, mm.outputs.final, ...langOuts('draft'), ...langOuts('final'), ...reelFiles('reels_draft'), ...reelFiles('reels')]), note });
if (mode === 'final' && !missing.length) touchStage(mm, 'final', { status: 'done', outputs: uniq([mm.outputs.final, ...langOuts('final'), ...reelFiles('reels')]) });
recordMedia(mm, `out/${outName}`, mode === 'final' ? 'final' : 'edit', fullTl.seg.filter(s => s.kind === 'clip').map(s => s.id), L?.code);
saveManifest(filmDir, mm);
qcDelivered((t) => t.rel === `out/${outName}`);   // add-final-file-check
