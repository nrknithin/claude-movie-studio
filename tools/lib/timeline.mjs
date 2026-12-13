// Composed-timeline math shared by tools/compose.mjs and tools/mix.mjs. Zero dependencies.
// buildTimeline(m) -> { seg[], totalFrames, dur, fps }. Each seg: {kind:'clip'|'title', id, in, frames, trans:{type,frames}, title?, start}
// where `start` = first frame of that segment on the COMPOSED timeline (a dissolve of n frames starts n frames before the previous
// segment ends; titles inserted per timeline.titles[].at). Throws Error on structural problems. End credits are NOT part of this.
export function buildTimeline(m) {
  const FPS = m.fps, seg = [];
  for (const it of m.timeline.items) {
    const sh = m.shots.find((s) => s.id === it.shot);
    if (!sh) throw new Error(`timeline references unknown shot ${it.shot}`);
    const a = it.in ?? 0, b = it.out ?? (sh.end - sh.start);
    seg.push({ kind: 'clip', id: sh.id, shot: sh, item: it, in: a, frames: b - a, trans: it.transition || { type: 'cut', frames: 0 } });
  }
  for (const t of m.timeline.titles || []) {
    const card = { kind: 'title', id: 'title', title: t, frames: Math.round(t.dur * FPS), trans: { type: 'cut', frames: 0 } };
    const at = t.at || 'start';
    if (at === 'start') seg.unshift(card);
    else if (at === 'end') seg.push(card);
    else { const i = seg.findIndex((s) => s.id === at.slice(7)); if (i < 0) throw new Error(`title at "${at}": shot not on timeline`); seg.splice(i, 0, card); }
  }
  if (!seg.length) throw new Error('empty timeline');
  let curFrames = seg[0].frames; seg[0].start = 0;
  for (let i = 1; i < seg.length; i++) {
    const n = seg[i].trans.frames || 0;
    if (seg[i].trans.type === 'cut' || n <= 0) { seg[i].start = curFrames; curFrames += seg[i].frames; }
    else {
      if (n >= seg[i].frames || n >= curFrames) throw new Error(`transition into item ${i} (${n} frames) longer than its neighbours`);
      seg[i].start = curFrames - n; curFrames += seg[i].frames - n;
    }
  }
  return { seg, totalFrames: curFrames, dur: curFrames / FPS, fps: FPS };
}

// Seconds on the composed timeline for a source-timeline frame (shots.json frame space) of a shot. null if the shot is not on the timeline.
export function composedTime(tl, shotId, srcFrame) {
  const s = tl.seg.find((x) => x.kind === 'clip' && x.id === shotId);
  if (!s) return null;
  return (s.start + (srcFrame - s.shot.start - s.in)) / tl.fps;
}
export function shotSpan(tl, shotId) {
  const s = tl.seg.find((x) => x.kind === 'clip' && x.id === shotId);
  return s ? { start: s.start / tl.fps, end: (s.start + s.frames) / tl.fps } : null;
}
export function sceneSpan(tl, m, sceneNo) {
  const ss = tl.seg.filter((x) => x.kind === 'clip' && x.shot.scene === sceneNo);
  if (!ss.length) return null;
  return { start: Math.min(...ss.map((s) => s.start)) / tl.fps, end: Math.max(...ss.map((s) => s.start + s.frames)) / tl.fps };
}

// ---- mix_hash: is audio/mix.wav up to date? -----------------------------------------------------------------------------
// RECIPE  mix_hash = H({ fps,
//   dialogue : [{shot, start, volume, file, f}]            (text/voice/status are NOT included: only what the mixer reads)
//   ambience / sfx / music : [{file, f, start, dur, shot, scene, volume}]   (an sfx with `event` adds {event, align, off: offset_frames, ev: event frame})
//   timeline : composed segment structure [{kind, id, start, frames, in, trans:{type,frames}, title:{text,dur}}] (titles, transitions, trims)
//   credits  : end-credits duration in seconds (0 when disabled)
// })   where f = [size, round(mtimeMs)] of the file on disk (null when missing). compose.mjs re-runs mix.mjs when this differs
// from manifest audio.mix_hash (written by mix.mjs) or audio/mix.wav is absent.
import { existsSync as _exists, statSync as _stat } from 'node:fs';
import { join as _join } from 'node:path';
import { hashOf } from './manifest_lib.mjs';
import { eventFrame } from './sfx_sync.mjs';
export function mixHash(m, filmDir, tl, creditsDur = 0) {
  const fstat = (f) => { if (!f) return null; const p = _join(filmDir, f); if (!_exists(p)) return null; const s = _stat(p); return [s.size, Math.round(s.mtimeMs)]; };
  const au = m.audio || {};
  const item = (e) => ({ file: e.file || null, f: fstat(e.file), start: e.start ?? null, dur: e.dur ?? null, shot: e.shot ?? null, scene: e.scene ?? null, volume: e.volume ?? null });
  return hashOf({
    fps: m.fps,
    dialogue: (au.dialogue || []).map((d) => ({ shot: d.shot, start: d.start ?? null, volume: d.volume ?? null, file: d.file || null, f: fstat(d.file), ...(d.qa === 'fail' ? { qa: 'fail' } : {}) })),
    ambience: (au.ambience || []).map(item), sfx: (au.sfx || []).map((e) => (e.event ? { ...item(e), event: e.event, align: e.align ?? null, off: e.offset_frames ?? null, ev: eventFrame(m, e) } : item(e))),   // event keys only when set: films without them hash as before
     music: (au.music || []).map(item),
    timeline: tl.seg.filter((s) => s.kind !== 'credits').map((s) => ({ kind: s.kind, id: s.id, start: s.start, frames: s.frames, in: s.in ?? null, trans: s.trans,
      title: s.title ? { text: s.title.text, dur: s.title.dur } : null })),
    credits: +creditsDur.toFixed(3),
  });
}
export const hasAudioItems = (m) => ['dialogue', 'ambience', 'sfx', 'music'].some((k) => (m.audio?.[k] || []).some((e) => e.file));
