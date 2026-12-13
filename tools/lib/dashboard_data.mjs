// dashboard_data.mjs - data collectors for tools/dashboard.mjs: reel parts, the "Needs you" list, review prompts, the first-second
// frame strip and the storage panel. Zero dependencies (ffmpeg only for the frame strip). Everything here only READS a film; the one
// thing written is the frame cache under films/<t>/render/dashboard-frames/<file hash>/ (git-ignored, safe to delete, rebuilt on demand;
// folders of changed files are not pruned: nothing here deletes, the storage panel lists the cache with a command to clear it).
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, lstatSync, readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { basename, join, relative, sep } from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseReelSplit, loadCutPlan } from './cuts.mjs';
import { QC, firstSecondGate, saveFirstSecondFrames } from './qc.mjs';

// ---- named constants (design.md of add-dashboard-reels-and-needs-you) -------------------------------------------------------
export const DASH = Object.freeze({
  FRAME_WIDTH: 160,           // px: width of a strip frame (JPEG from qc.saveFirstSecondFrames, about 3-6 KB each, five per part)
  WATCH_INTERVAL_S: 2,        // --watch polling period
  STORAGE_MIN_BYTES: 1 << 20, // storage rows below this are listed as "< 1 MB" and not flagged
  CACHE_DIR: 'render/dashboard-frames',
});

const GATE_STAGE = { plot: 'plot', screenplay: 'screenplay', director: 'shots', final_cut: 'edit' };
const GATE_WHAT = {
  plot: 'the plot (story.md, beat table, plot check)',
  screenplay: 'the screenplay (screenplay/<id>.fountain and the continuity report)',
  director: 'the shot plan (direction/shots.json, director card, set exports)',
  final_cut: 'the cut (out/*-draft.mp4, the reel parts and the delivered-file check)',
};

// ---- helpers ---------------------------------------------------------------------------------------------------------------
const readJson = (f) => { try { return JSON.parse(readFileSync(f, 'utf8').replace(/^﻿/, '')); } catch { return null; } };
const readText = (f) => { try { return readFileSync(f, 'utf8'); } catch { return null; } };
export const hasFfmpeg = () => spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' }).status === 0;

function fileHash(file) {   // sha1 of the content, streamed in the sync way (files are small clips); falls back to size+mtime on error
  try { return createHash('sha1').update(readFileSync(file)).digest('hex').slice(0, 16); }
  catch { const s = statSync(file); return createHash('sha1').update(`${s.size}:${s.mtimeMs}`).digest('hex').slice(0, 16); }
}

// ---- review prompts (the buttons copy these; nothing is sent anywhere) ------------------------------------------------------
export function reviewPrompt(film, gate, { cut = null } = {}) {
  const what = GATE_WHAT[gate] || gate;
  const cutTxt = cut ? ` (cut "${cut}")` : '';
  return [
    `/film --resume ${film}`,
    `Review gate "${gate}"${cutTxt} of films/${film}: show me ${what} and ask me with AskUserQuestion to approve it or request changes.`,
    `Record my answer in production-manifest.json reviews.${gate}${cut ? `.cuts.${cut}` : ''} (node tools/manifest.mjs set films/${film} reviews.${gate}.status approved|changes_requested) and continue only when it is approved.`,
  ].join('\n');
}
export const fixPrompt = (film, what) => `/film --resume ${film}\nFix this first: ${what}\nThen re-run the check that found it and show me the result.`;

// ---- reel parts ------------------------------------------------------------------------------------------------------------
// One row per part: the four loop fields from plot/reel-split.md, the cut plan's shots, the draft and final files, the final_cut
// approval of the cut, the delivered-file check of the part. Returns null when the film has no reel data at all.
export function reelParts(dir, m) {
  const splitTxt = readText(join(dir, 'plot', 'reel-split.md'));
  let split = []; try { split = splitTxt ? parseReelSplit(splitTxt) : []; } catch { split = []; }
  let plan = null; try { plan = loadCutPlan(dir); } catch { plan = null; }
  const planCut = (plan?.cuts || []).find((c) => c.id === 'reels') || null;
  const finals = m?.outputs?.reels || [], drafts = m?.outputs?.reels_draft || [];
  const nums = new Set([...split.map((p) => p.part), ...(planCut?.parts || []).map((p) => p.part), ...finals.map((p) => p.part), ...drafts.map((p) => p.part)]);
  if (!nums.size) return null;
  const file = (rec) => {
    if (!rec) return null;
    const abs = join(dir, rec.file), ex = existsSync(abs);
    return { path: rec.file, abs, exists: ex, duration: rec.duration ?? null, size: ex ? statSync(abs).size : null, captions: rec.captions ?? null };
  };
  const approval = m?.reviews?.final_cut?.cuts?.reels || null;
  const qcFiles = m?.qc?.files || {};
  return [...nums].sort((a, b) => a - b).map((n) => {
    const sp = split.find((p) => p.part === n), pc = (planCut?.parts || []).find((p) => p.part === n);
    const fin = file(finals.find((p) => p.part === n)), dr = file(drafts.find((p) => p.part === n));
    const qcRec = [fin, dr].map((x) => x && qcFiles[x.path]).find(Boolean) || null;
    return {
      part: n, title: sp?.title || pc?.title || '', estimate_s: sp?.estimate_s ?? pc?.estimate_s ?? null,
      steps: { stakes: sp?.steps?.stakes || '', big_question: sp?.steps?.big_question || '', head_fake: sp?.steps?.head_fake || '', rehook: sp?.steps?.rehook || '' },
      cut_point: sp?.cut_point || pc?.cut_point || '',
      shots: (pc?.shots || []).map((s) => ({ shot: s.shot, in: s.in, out: s.out, reel_only: !!s.reel_only })),
      plan_duration_s: pc?.duration_s ?? null,
      draft: dr, final: fin, approval, qc: qcRec ? { status: qcRec.status, report: qcRec.report } : null,
    };
  });
}

// ---- first-second frame strip ----------------------------------------------------------------------------------------------
// Five frames (0, 0.5, 1, 1.5, 2 s) of a part as JPEG data URIs. Cached by the file's content hash in
// films/<t>/render/dashboard-frames/<hash>/ (t0000.jpg ... plus gate.json), so a rerun on unchanged files does no ffmpeg work.
// Returns { status: 'ok'|'missing_file'|'no_ffmpeg'|'failed', frames: [{t, uri}], gate, cached, note }.
export function frameStrip(dir, file, { ffmpeg = hasFfmpeg(), times = QC.FIRST_SECOND_TIMES, noFrames = false } = {}) {
  if (noFrames) return { status: 'skipped', frames: [], gate: null, cached: false, note: 'frame strips switched off (--no-frames)' };
  if (!file?.exists) return { status: 'missing_file', frames: [], gate: null, cached: false, note: 'no rendered file for this part yet' };
  if (!ffmpeg) return { status: 'no_ffmpeg', frames: [], gate: null, cached: false, note: 'ffmpeg is not on PATH: the first-second strip is skipped' };
  const hash = fileHash(file.abs), cdir = join(dir, DASH.CACHE_DIR, hash);
  const names = times.map((t) => `t${String(Math.round(t * 1000)).padStart(4, '0')}.jpg`);
  let cached = names.every((n) => existsSync(join(cdir, n))) && existsSync(join(cdir, 'gate.json'));
  if (!cached) {
    try {
      mkdirSync(cdir, { recursive: true });
      const made = saveFirstSecondFrames(file.abs, cdir, { times, width: DASH.FRAME_WIDTH }).length;   // tools/lib/qc.mjs (first-second gate module)
      if (made < 1) return { status: 'failed', frames: [], gate: null, cached: false, note: 'ffmpeg could not decode the opening of this file' };
      let gate = null; try { gate = firstSecondGate(file.abs); } catch { gate = null; }
      writeFileSync(join(cdir, 'gate.json'), JSON.stringify({ pass: gate?.pass ?? null, reasons: gate?.reasons || [], maxDiff: gate?.maxDiff ?? null, checked: !!gate?.checked }));
    } catch (e) { return { status: 'failed', frames: [], gate: null, cached: false, note: `cannot write the frame cache: ${e.message}` }; }
  }
  const frames = times.map((t, i) => (existsSync(join(cdir, names[i])) ? { t, uri: `data:image/jpeg;base64,${readFileSync(join(cdir, names[i])).toString('base64')}` } : null)).filter(Boolean);
  return { status: frames.length ? 'ok' : 'failed', frames, gate: readJson(join(cdir, 'gate.json')), cached, note: '' };
}

// ---- Needs you -------------------------------------------------------------------------------------------------------------
// Items: { kind, severity: 'block'|'ask'|'todo', text, prompt, gate? }. A pending gate counts only once the stage it guards is under
// way or done (a gate nobody can review yet is not "needs you").
export function needsYou(name, m) {
  const out = [];
  if (!m) return out;
  const stage = (s) => m.stages?.[s]?.status || 'todo';
  for (const g of Object.keys(GATE_STAGE)) {
    const st = m.reviews?.[g]?.status || 'pending', sst = stage(GATE_STAGE[g]);
    if (st === 'changes_requested') out.push({ kind: 'gate', severity: 'block', gate: g, text: `${g} gate: changes requested${m.reviews[g].note ? ` (${m.reviews[g].note})` : ''}`, prompt: reviewPrompt(name, g) });
    else if (st === 'pending' && (sst === 'done' || sst === 'in_progress')) out.push({ kind: 'gate', severity: 'ask', gate: g, text: `${g} gate waits for your review (stage ${GATE_STAGE[g]} is ${sst})`, prompt: reviewPrompt(name, g) });
  }
  for (const [cid, st] of Object.entries(m.reviews?.final_cut?.cuts || {})) {
    if (st === 'changes_requested' || (st === 'pending' && stage('edit') === 'done')) out.push({ kind: 'gate', severity: st === 'pending' ? 'ask' : 'block', gate: 'final_cut', cut: cid, text: `final_cut gate, cut "${cid}": ${st.replace('_', ' ')}`, prompt: reviewPrompt(name, 'final_cut', { cut: cid }) });
  }
  const dl = m.audio?.dialogue || [];
  for (const d of dl.filter((x) => x.qa === 'fail')) out.push({ kind: 'voice_qa', severity: 'block', text: `voice QA fail ${d.shot} ${d.cue || ''}: ${(d.qa_reasons || []).join('; ') || d.line || ''}`.trim(), prompt: fixPrompt(name, `voice QA failed for ${d.shot} ${d.cue || ''} (node tools/voice_qa.mjs films/${name})`) });
  const todo = dl.filter((x) => x.status === 'todo');
  if (todo.length && stage('voices') !== 'done') out.push({ kind: 'tts', severity: 'ask', text: `${todo.length} dialogue line(s) not generated yet: the voices skill asks your OK before each Gemini TTS call`, prompt: `/film --resume ${name}\nGenerate the ${todo.length} waiting dialogue line(s) with the voices skill. I give my OK for per-line Gemini TTS for this film; list the lines and the cost first.` });
  for (const k of ['ambience', 'sfx', 'music']) {
    const need = (m.audio?.[k] || []).filter((x) => x.status === 'needed');
    if (need.length) out.push({ kind: 'sound', severity: 'todo', text: `${need.length} ${k} cue(s) still needed: ${need.slice(0, 4).map((x) => x.label || '?').join(', ')}${need.length > 4 ? ', ...' : ''}`, prompt: fixPrompt(name, `${need.length} ${k} cue(s) are still "needed" (sound skill: node tools/freesound.mjs search|fetch|import)`) });
  }
  for (const s of m.shots || []) if (s.status === 'failed' || s.error) out.push({ kind: 'shot', severity: 'block', text: `shot ${s.id} failed${s.error ? `: ${String(s.error).slice(0, 120)}` : ''}`, prompt: fixPrompt(name, `shot ${s.id} failed to render: ${String(s.error || s.status).slice(0, 200)}`) });
  for (const [f, rec] of Object.entries(m.qc?.files || {})) if (rec.status === 'fail') out.push({ kind: 'qc', severity: 'block', text: `delivered-file check failed for ${f}`, prompt: fixPrompt(name, `node tools/qc_final.mjs films/${name} reports an error for ${f}`) });
  return out;
}

// ---- storage ---------------------------------------------------------------------------------------------------------------
export function dirBytes(dir) {   // like du: lstat, never follows symlinks, never throws
  let total = 0, files = 0;
  const stack = [dir];
  while (stack.length) {
    const d = stack.pop();
    let names = []; try { names = readdirSync(d); } catch { continue; }
    for (const n of names) {
      const p = join(d, n); let st; try { st = lstatSync(p); } catch { continue; }
      if (st.isDirectory()) stack.push(p); else { total += st.size; files++; }
    }
  }
  return { bytes: total, files };
}
// Rows: { path (relative to repo root or absolute), label, bytes, files, safe, why, cmd }. `cmd` is printed for the maintainer; this
// module never runs it. Anything not "safe" has no command.
// Platform-specific text for the maintainer to run; the dashboard never runs it. Paths are shown relative to the repo when inside it.
const removeCmd = (abs) => process.platform === 'win32' ? `Remove-Item -Recurse -Force "${abs}"` : `rm -rf '${abs.replace(/'/g, `'\\''`)}'`;
export function storageRows(repoRoot, filmsDir, filmNames) {
  const rows = [], rel = (p) => relative(repoRoot, p).split(sep).join('/') || p;
  const add = (abs, label, safe, why) => {
    if (!existsSync(abs)) return;
    const { bytes, files } = dirBytes(abs);
    rows.push({ path: rel(abs), label, bytes, files, safe, why, cmd: safe ? removeCmd(abs) : '' });
  };
  for (const n of filmNames) {
    const d = join(filmsDir, n);
    add(join(d, 'render', 'frames'), `${n}: render frames`, true, 'PNG frames of the last render; render.mjs makes them again, the clips are kept');
    add(join(d, 'render', 'tmp'), `${n}: render tmp`, false, 'scratch of a render that may be running: clear only when no render is running');
    add(join(d, 'render', 'cuts'), `${n}: cut views`, true, 'per-cut work copy (reframed glb and direction); cut_plan and render --cut rebuild it');
    add(join(d, 'render', 'clips'), `${n}: shot clips`, false, 'rendered shot clips: deleting means rendering every shot again (slow); clear only to start over');
    add(join(d, 'render', 'dashboard-frames'), `${n}: dashboard frame cache`, true, 'this dashboard\'s first-second JPEG cache; the next run makes it again');
    add(join(d, 'audio', 'tts-out'), `${n}: tts-out`, false, 'raw PAID Gemini TTS output; voice_post needs it to re-normalise a line, and making it again costs per use');
    add(join(d, 'audio', 'library', '_src'), `${n}: sound sources`, true, 'downloaded originals of imported sounds; the trimmed files in audio/library stay');
    add(join(d, 'reference'), `${n}: reference videos`, false, 'analysis copies of reference reels: git-ignored, never published; keep until the style is captured');
  }
  add(join(filmsDir, '_tts-out'), 'films/_tts-out (TTS scratch)', false, 'raw PAID Gemini TTS output of every film (voices skill step 5 reads it); only the mock/ subfolder is free to recreate');
  add(join(filmsDir, '_tts-out', 'mock'), 'films/_tts-out/mock (mock TTS)', true, 'tone WAVs of tools/tts_mock.mjs; free to recreate');
  const venvs = [process.env.VOICE_QA_VENV, join(repoRoot, 'tools', 'py', '.venv'), join(repoRoot, 'tools', 'py', '.cache')].filter(Boolean);
  for (const v of [...new Set(venvs)]) add(v, `venv / cache ${basename(v)}`, true, 'Python environment made from tools/py/requirements.txt; the tool makes it again on first use');
  return rows;
}
export const sizeText = (n) => (n < DASH.STORAGE_MIN_BYTES ? '< 1 MB' : n < 1073741824 ? `${(n / 1048576).toFixed(1)} MB` : `${(n / 1073741824).toFixed(2)} GB`);

// ---- watch signature -------------------------------------------------------------------------------------------------------
// One string that changes when any file under films/ changes (path, size, mtime). The dashboard's own output and frame cache are left out
// so a rebuild never triggers the next one.
export function treeSignature(dir, skip = new Set()) {
  const h = createHash('sha1');
  const stack = [dir];
  while (stack.length) {
    const d = stack.pop();
    let names = []; try { names = readdirSync(d).sort(); } catch { continue; }
    for (const n of names) {
      const p = join(d, n);
      if (skip.has(p) || n === 'node_modules' || n === 'frames' || n === 'dashboard-frames' || n === '.git') continue;
      let st; try { st = lstatSync(p); } catch { continue; }
      if (st.isDirectory()) stack.push(p); else h.update(`${p}\0${st.size}\0${Math.round(st.mtimeMs)}\n`);
    }
  }
  return h.digest('hex');
}
