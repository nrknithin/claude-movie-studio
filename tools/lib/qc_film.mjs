// Film-level driver of the delivered-file checks (tools/lib/qc.mjs): which files a film has, what each is expected to be, the
// reports under out/qc/ and the manifest `qc` record. Shared by tools/qc_final.mjs and tools/compose.mjs.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { loadManifest, modeSize, now, saveManifest } from './manifest_lib.mjs';
import { buildTimeline, hasAudioItems } from './timeline.mjs';
import { CUT_DEFAULTS, cutSize, getCut } from './cuts.mjs';
import { qcFile, writeReport } from './qc.mjs';

const even = (n) => 2 * Math.round(n / 2);

// Every delivered file the manifest records: the full film (draft, final, per language) and the reel parts (draft, final).
export function collectTargets(filmDir, m, { modes = ['draft', 'final'] } = {}) {
  const out = [], audio = hasAudioItems(m);
  let firstTr = 'cut';
  try { firstTr = buildTimeline(m).seg[0]?.trans?.type || 'cut'; } catch { /* stale timeline: the gate still looks at the pictures */ }
  for (const mode of modes) {
    const [W, H] = modeSize(m, mode);
    const film = (rel) => out.push({ rel, kind: 'film', mode, expect: { width: W, height: H, fps: m.fps, audio }, firstTransition: firstTr });
    if (m.outputs?.[mode]) film(m.outputs[mode]);
    for (const [, v] of Object.entries(m.outputs?.languages || {})) if (v?.[mode]) film(v[mode]);
    let cut;
    try { cut = getCut(filmDir, 'reels'); } catch { cut = (m.cuts || []).some((c) => c.id === 'reels') ? { ...CUT_DEFAULTS.reels, ...(m.cuts.find((c) => c.id === 'reels')) } : null; }
    for (const r of m.outputs?.[mode === 'final' ? 'reels' : 'reels_draft'] || []) {
      const [w, h] = cut ? cutSize(cut, mode) : mode === 'draft' ? [even(1080 / 2), even(1920 / 2)] : [1080, 1920];
      out.push({ rel: r.file, kind: 'reel', mode, part: r.part, expect: { width: w, height: h, fps: m.fps, duration: r.duration, audio, captions: r.captions ?? 0 }, firstTransition: 'cut' });
    }
  }
  return out.filter((t, i) => out.findIndex((u) => u.rel === t.rel) === i);
}

// Checks the targets (those whose file exists unless `all`), writes out/qc/<name>.json and records manifest.qc.files[rel].
// Returns { reports: [{target, rep, reportRel}], errors, warnings }.
export function runFilmQc(filmDir, targets, { record = true, limits } = {}) {
  const reports = [];
  for (const t of targets) {
    const rep = qcFile(join(filmDir, t.rel), { ...t, limits });
    rep.file = t.rel;
    reports.push({ target: t, rep, reportRel: writeReport(filmDir, t.rel, rep) });
  }
  if (record && reports.length) {
    const mm = loadManifest(filmDir);
    mm.qc ||= { files: {} };
    mm.qc.files ||= {};
    for (const { target, rep, reportRel } of reports) mm.qc.files[target.rel] = { kind: target.kind, mode: target.mode, ...(target.part ? { part: target.part } : {}), status: rep.status, errors: rep.counts.error, warnings: rep.counts.warn, report: reportRel, checked: rep.checked };
    mm.qc.checked = now();
    mm.qc.status = Object.values(mm.qc.files).some((f) => f.status === 'fail') ? 'fail' : Object.values(mm.qc.files).some((f) => f.status === 'warn') ? 'warn' : 'pass';
    saveManifest(filmDir, mm);
  }
  return { reports, errors: reports.reduce((n, r) => n + r.rep.counts.error, 0), warnings: reports.reduce((n, r) => n + r.rep.counts.warn, 0) };
}
export const existingTargets = (filmDir, targets) => targets.filter((t) => existsSync(join(filmDir, t.rel)));
