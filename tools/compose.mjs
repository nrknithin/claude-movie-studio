#!/usr/bin/env node
// Final compositor: builds the timeline from production-manifest.json and writes films/<t>/out/<t>-<mode>.mp4.
//
//   node tools/compose.mjs films/<t> --draft|--final [--compositor ffmpeg] [--ignore-gate] [--lang <code>|all] [--no-captions]
//
//   --lang <code>: the version of one language of the manifest languages[] (tools/lib/lang.mjs): the SAME picture (clips, titles,
//   transitions, credits) with that language's mix (tools/mix.mjs --lang, re-run when stale) and its dialogue burned in as captions
//   (libass; fonts for scripts the system lacks come from assets/fonts/ via tools/data/caption-fonts.json), written to
//   out/<t>-<mode>.<code>.mp4 and recorded as outputs.languages.<code>.<mode>. --no-captions leaves the captions out (the video
//   stream is then identical for every language). --lang all: every language in turn. Without --lang nothing changes:
//   out/<t>-<mode>.mp4, primary language, no captions. With two or more languages the edit/final stage is marked done only when
//   every language has its <mode> output.
//
//   --final exits 1 before any work while manifest reviews.final_cut.status is not "approved" (--ignore-gate for fixtures).
//   --draft is never gated. --final also exits 1 when any audio.dialogue entry is a mock line (tools/tts_mock.mjs), unless --allow-mock (e2e only).
//   --final exits 1 first of all, naming the lines, when any audio.dialogue entry has `qa: "fail"` (tools/voice_qa.mjs); no flag overrides it.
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
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadManifest, modeSize, saveManifest, touchStage, now } from './lib/manifest_lib.mjs';
import { buildTimeline, hasAudioItems, mixHash } from './lib/timeline.mjs';
import { buildCredits, creditsEnabled } from './lib/credits.mjs';
import { filterScriptArgs } from './lib/ffmpeg.mjs';
import { ROOT } from './lib/manifest_lib.mjs';
import { assCaptions, audioView, captionFont, langArg, languageOutputsMissing, languagesOf, mixRel, resolveLang, runForAllLanguages } from './lib/lang.mjs';
import { composedTime } from './lib/timeline.mjs';

const argv = process.argv.slice(2);
const flag = (n) => argv.includes(`--${n}`);
const val = (n) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : undefined; };
const filmArg = argv.find((a, i) => !a.startsWith('--') && !['--compositor', '--lang'].includes(argv[i - 1]));
let lang, L;
try { lang = langArg(argv); } catch (e) { console.error(`compose: ${e.message}`); process.exit(2); }
const mode = flag('final') ? 'final' : flag('draft') ? 'draft' : null;
if (!filmArg || !mode) { console.error('usage: node tools/compose.mjs films/<title> --draft|--final [--compositor ffmpeg|hyperframes] [--ignore-gate] [--allow-mock] [--lang <code>|all] [--no-captions]'); process.exit(2); }
const filmDir = resolve(filmArg);
const m0 = loadManifest(filmDir);
if (lang === 'all') process.exit(runForAllLanguages(fileURLToPath(import.meta.url), argv, m0));
try { L = resolveLang(m0, lang); } catch (e) { console.error(`compose: ${e.message}`); process.exit(2); }
const m = audioView(m0, L);          // that language's dialogue, mix and mix_hash; everything else is shared
if (mode === 'final' && !flag('ignore-gate') && m.reviews?.final_cut?.status !== 'approved') {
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

const [W, H] = modeSize(m, mode), FPS = m.fps;
const fail = (msg) => { console.error(`compose: ${msg}`); process.exit(1); };

// ---- segments (timeline math lives in tools/lib/timeline.mjs, shared with mix.mjs) ------------------------------------
let tl;
try { tl = buildTimeline(m); } catch (e) { fail(e.message); }
const seg = tl.seg;
for (const s of seg) {
  if (s.kind !== 'clip') continue;
  const c = s.shot.clips?.[mode];
  if (!c || c.status !== 'rendered' || !existsSync(join(filmDir, c.path))) fail(`shot ${s.id} has no up-to-date ${mode} clip (status ${c?.status || 'none'}); run: node tools/render.mjs ${filmArg} --${mode}`);
  if (c.variant) { if (mode === 'final') fail(`shot ${s.id} final clip is a "${c.variant}" render; re-render without --debug/--fallback`); console.warn(`compose: shot ${s.id} clip is a "${c.variant}" render`); }
  s.file = join(filmDir, c.path);
}
// end credits: black cards scrolling after the last segment (rules in tools/lib/credits.mjs)
let credits = null;
try { if (creditsEnabled(m, filmDir)) credits = buildCredits(m, filmDir); } catch (e) { fail(e.message); }
if (credits) {
  seg.push({ kind: 'credits', id: 'credits', frames: Math.round(credits.dur * FPS), trans: { type: 'cut', frames: 0 }, credits });
  mkdirSync(join(filmDir, 'out'), { recursive: true });
  writeFileSync(join(filmDir, 'out', 'credits.txt'), credits.text);
}

// ---- font ---------------------------------------------------------------------------------------------------------
const fontCandidates = ['C:/Windows/Fonts/arial.ttf', 'C:/Windows/Fonts/segoeui.ttf', 'C:/Windows/Fonts/calibri.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/System/Library/Fonts/Supplemental/Arial.ttf'];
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
let mixFile = m.audio?.mix ? join(filmDir, m.audio.mix) : null;
const langArgs = L ? ['--lang', L.code] : [], mixName = m.audio?.mix || mixRel(L);
const mixHashNow = () => audioView(loadManifest(filmDir), L).audio?.mix_hash;
let audioNote;
const nIn = seg.length;
if (hasAudioItems(m)) {
  const want = mixHash(m, filmDir, tl, credits ? credits.dur : 0);
  if (!mixFile || !existsSync(mixFile) || mixHashNow() !== want) {
    console.log(`compose: ${mixName} missing or stale (mix_hash differs); running tools/mix.mjs`);
    const r = spawnSync(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), 'mix.mjs'), filmDir, ...langArgs], { stdio: 'inherit' });
    if (r.status !== 0) fail('mix.mjs failed; cannot compose with a stale or missing mix');
    const after = audioView(loadManifest(filmDir), L);
    if (after.audio?.mix_hash !== want) fail('mix.mjs finished but audio.mix_hash still differs from the current timeline/audio state');
    mixFile = join(filmDir, after.audio.mix || mixRel(L));
  }
  inputs.push('-i', mixFile);
  chains.push(`[${nIn}:a]aresample=48000,apad,atrim=0:${dur.toFixed(4)},asetpts=PTS-STARTPTS[aout]`);
  audioNote = `mix ${mixName}`;
} else {
  inputs.push('-f', 'lavfi', '-i', `anullsrc=r=48000:cl=stereo:d=${dur.toFixed(4)}`);
  chains.push(`[${nIn}:a]anull[aout]`);
  audioNote = 'silent track';
}

const filmName = basename(filmDir);
const outDir = join(filmDir, 'out'); mkdirSync(outDir, { recursive: true });
const outName = `${filmName}-${mode}${L ? '.' + L.code : ''}.mp4`;
const outFile = join(outDir, outName), part = outFile.replace(/\.mp4$/, '.part.mp4');
// captions (--lang only): the language's spoken lines, burned in after the picture is assembled
let captionNote = '';
if (L && !flag('no-captions')) {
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
    captionNote = `, ${cues.length} ${L.code} caption(s) in ${font.family}`;
  }
}
const graph = [...chains, `[${cur}]setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv[vout]`].join(';\n');
const graphFile = join(tmp, 'graph.txt'); writeFileSync(graphFile, graph);
const crf = mode === 'final' ? '17' : '23', maxrate = mode === 'final' ? '10M' : '4M';
const args = ['-hide_banner', '-nostdin', '-loglevel', 'error', '-y', ...inputs, ...filterScriptArgs(graphFile),
  '-map', '[vout]', '-map', '[aout]', '-c:v', 'libx264', '-preset', mode === 'final' ? 'slow' : 'medium', '-crf', crf, '-maxrate', maxrate, '-bufsize', maxrate.replace(/^\d+/, (n) => String(2 * n)),
  '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-g', String(FPS * 2),
  '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-t', dur.toFixed(4), '-movflags', '+faststart', part];
console.log(`compose[${compositor}] ${mode} ${W}x${H}@${FPS}: ${seg.length} segments (${seg.filter((s) => s.kind === 'title').length} titles${credits ? ', end credits ' + credits.dur.toFixed(1) + ' s' : ''}), ${totalFrames} frames = ${dur.toFixed(3)} s, audio: ${audioNote}${captionNote}`);
const r = spawnSync('ffmpeg', args, { stdio: ['ignore', 'inherit', 'inherit'] });
if (r.status !== 0) { rmSync(part, { force: true }); console.error(`ffmpeg failed (graph kept: ${graphFile})`); process.exit(1); }
rmSync(tmp, { recursive: true, force: true });
renameSync(part, outFile);

const mm = loadManifest(filmDir);
if (L) {
  ((mm.outputs.languages ||= {})[L.code] ||= {})[mode] = `out/${outName}`;
  if (L.primary && !mm.outputs[mode]) mm.outputs[mode] = `out/${outName}`;      // the primary version is the film's main output when no plain one exists
} else mm.outputs[mode] = `out/${outName}`;
const langOuts = (k) => languagesOf(mm).map((c) => mm.outputs.languages?.[c]?.[k]);
const missing = languageOutputsMissing(mm, mode), note = `${mode}${L ? ' ' + L.code : ''} composed ${now()} (${totalFrames} frames, ${audioNote}${captionNote})`;
if (missing.length) console.log(`compose: ${mode} stage status left as is: no ${mode} output yet for language(s) ${missing.join(', ')} (node tools/compose.mjs ${filmArg} --${mode} --lang all)`);
// edit first: the stage-order guard only lets final become done after edit is done
touchStage(mm, 'edit', { ...(missing.length && mode === 'draft' ? {} : { status: 'done' }), outputs: [mm.outputs.draft, mm.outputs.final, ...langOuts('draft'), ...langOuts('final')].filter((p, i, a) => p && a.indexOf(p) === i), note });
if (mode === 'final' && !missing.length) touchStage(mm, 'final', { status: 'done', outputs: [mm.outputs.final, ...langOuts('final')].filter((p, i, a) => p && a.indexOf(p) === i) });
saveManifest(filmDir, mm);
console.log(`done: ${outFile}`);
