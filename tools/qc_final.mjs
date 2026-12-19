#!/usr/bin/env node
// Checks the delivered files after compose: every reel part and the full film (and each language version). Zero dependencies
// (ffmpeg and ffprobe on PATH); the checks themselves are in tools/lib/qc.mjs.
//
//   node tools/qc_final.mjs films/<title> [--draft|--final] [--summary] [--json] [--strict]
//   node tools/qc_final.mjs --file <x.mp4> [--reel] [--size 1080x1920] [--fps 30] [--duration S] [--captions N] [--first-transition fade_black] [--no-audio]
//
// Per film: checks every file in manifest outputs (draft, final, reels, reels_draft, languages) that exists, writes
// out/qc/<file>.json and records manifest `qc` (status per file; tools/manifest.mjs validate accepts it). --summary prints the
// short form shown at the final_cut gate. --file checks one file without a film (no manifest, no report written unless --out).
//
// Checks: streams, size, fps, duration, start_pts of both streams, first-second gate (frames at 0, 0.5, 1, 1.5, 2 s: black or still
// opening, fade_black first item), black / frozen / silent stretches, integrated loudness and true peak after encoding, caption
// placement against the reference line (a note, captions are never moved). Levels error / warn / note: tools/lib/qc.mjs header.
// Exit: 0 no errors (warnings are printed), 1 an error (or a warning with --strict), 2 usage / nothing to check.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { loadManifest } from './lib/manifest_lib.mjs';
import { qcFile, summaryLine } from './lib/qc.mjs';
import { collectTargets, existingTargets, runFilmQc } from './lib/qc_film.mjs';

const argv = process.argv.slice(2);
const flag = (n) => argv.includes(`--${n}`);
const val = (n) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : undefined; };
const valued = ['file', 'size', 'fps', 'duration', 'captions', 'first-transition', 'out'];
const filmArg = argv.find((a, i) => !a.startsWith('--') && !valued.includes((argv[i - 1] || '').slice(2)));
const known = ['draft', 'final', 'summary', 'json', 'strict', 'reel', 'no-audio', ...valued];
const bad = argv.find((a) => a.startsWith('--') && !known.includes(a.slice(2)));
if (bad || (!filmArg && !val('file')) || (filmArg && val('file'))) { console.error('usage: node tools/qc_final.mjs films/<title> [--draft|--final] [--summary] [--json] [--strict]\n       node tools/qc_final.mjs --file <x.mp4> [--reel] [--size WxH] [--fps N] [--duration S] [--captions N] [--first-transition fade_black] [--no-audio] [--out report.json]'); process.exit(2); }

let reports = [];
if (val('file')) {
  const f = resolve(val('file')), [w, h] = (val('size') || '').split('x').map(Number);
  const rep = qcFile(f, { kind: flag('reel') ? 'reel' : 'film', firstTransition: val('first-transition'), rel: val('file'),
    expect: { width: w || undefined, height: h || undefined, fps: val('fps') ? +val('fps') : undefined, duration: val('duration') ? +val('duration') : undefined, captions: val('captions') ? +val('captions') : 0, audio: !flag('no-audio') } });
  reports = [{ rep }];
  if (val('out')) { mkdirSync(dirname(resolve(val('out'))), { recursive: true }); writeFileSync(resolve(val('out')), JSON.stringify(rep, null, 2) + '\n'); }
} else {
  const filmDir = resolve(filmArg);
  if (!existsSync(filmDir)) { console.error(`qc_final: no such film folder ${filmArg}`); process.exit(2); }
  const m = loadManifest(filmDir);
  const modes = flag('draft') && !flag('final') ? ['draft'] : flag('final') && !flag('draft') ? ['final'] : ['draft', 'final'];
  const targets = existingTargets(filmDir, collectTargets(filmDir, m, { modes }));
  if (!targets.length) { console.error('qc_final: no delivered file to check (compose first: node tools/compose.mjs ' + filmArg + ' --draft)'); process.exit(2); }
  reports = runFilmQc(filmDir, targets).reports;
}
const errors = reports.reduce((n, r) => n + r.rep.counts.error, 0), warnings = reports.reduce((n, r) => n + r.rep.counts.warn, 0);
if (flag('json')) console.log(JSON.stringify(reports.map((r) => r.rep), null, 2));
else if (flag('summary')) {
  console.log(`delivered-file check: ${reports.length} file(s), ${errors} error(s), ${warnings} warning(s)`);
  for (const { rep } of reports) {
    const fs = rep.checks.find((c) => c.id === 'first_second'), cp = rep.checks.find((c) => c.id === 'caption_placement');
    console.log(`  ${rep.status.toUpperCase().padEnd(4)} ${rep.file}  first second: ${fs ? fs.level : 'n/a'}${rep.checks.filter((c) => c.level === 'error' || c.level === 'warn').map((c) => `\n       ${c.level === 'error' ? 'ERROR' : 'warn '} ${c.id}: ${c.message}`).join('')}${cp ? `\n       note  ${cp.id}: ${cp.message}` : ''}`);
  }
} else for (const { rep } of reports) console.log(summaryLine(rep) + (rep.checks.find((c) => c.id === 'caption_placement') ? `\n       note  caption_placement: ${rep.checks.find((c) => c.id === 'caption_placement').message}` : ''));
process.exit(errors || (flag('strict') && warnings) ? 1 : 0);
