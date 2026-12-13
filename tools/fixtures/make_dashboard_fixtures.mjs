#!/usr/bin/env node
// Tiny film folders for the dashboard checks (tools/dashboard.mjs): made with ffmpeg and plain JSON only, no pipeline run.
//   node tools/fixtures/make_dashboard_fixtures.mjs <outDir>     writes <outDir>/reelfilm and <outDir>/plainfilm, prints their paths
// reelfilm: two reel parts (final + draft each), plot/reel-split.md, direction/cuts.json, a pending final_cut cut, one voice QA fail,
//           a sound still needed, a failed shot, TTS lines waiting, a still-opening part 2 (the first-second gate must say so).
// plainfilm: no reels, nothing waiting.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const clip = (file, src) => {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-f', 'lavfi', '-i', src, '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-t', '3', file], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`ffmpeg failed for ${file}: ${(r.stderr || '').slice(-300)}`);
};
const SPLIT = `# Reel split: dash fixture

## Part 1 · beat 1 · ~31 s

- Stakes: The lamp is out and the house is listening.
- Big question: Who lit the lamp?
- Head fake: A: the wind. B: the housekeeper.
- Rehook: Why is the second lamp warm?
- Cut point: on the second lamp.
- Shots: S01, S02

## Part 2 · beat 2 · ~33 s

- Stakes: The door will not stay shut.
- Big question: What is behind it?
- Head fake: A: a draught. B: the dog.
- Rehook: Who knocked from inside?
- Cut point: on the knock.
- Shots: S03
`;
export function makeDashboardFixtures(root) {
  root = resolve(root);
  const stages = (done) => Object.fromEntries(['plot', 'screenplay', 'preproduction', 'shots', 'voices', 'sound', 'edit', 'final'].map((s) => [s, { status: done.includes(s) ? 'done' : 'todo', outputs: [], note: '' }]));
  // ---- reelfilm
  const R = join(root, 'reelfilm');
  for (const d of ['plot', 'direction', 'out/reels']) mkdirSync(join(R, d), { recursive: true });
  writeFileSync(join(R, 'story.md'), '---\ntitle: Reel fixture\nlogline: Two parts for the dashboard.\n---\n# Reel fixture\n');
  writeFileSync(join(R, 'plot', 'reel-split.md'), SPLIT);
  writeFileSync(join(R, 'direction', 'cuts.json'), JSON.stringify({ cuts: [{ id: 'reels', aspect: '9:16', width: 1080, height: 1920, shots: ['S01', 'S02', 'S03'], parts: [
    { part: 1, title: 'beat 1', estimate_s: 31, duration_s: 3, cut_point: 'on the second lamp.', shots: [{ shot: 'S01', in: 0, out: 45 }, { shot: 'S02', in: 0, out: 45, reel_only: true }] },
    { part: 2, title: 'beat 2', estimate_s: 33, duration_s: 3, cut_point: 'on the knock.', shots: [{ shot: 'S03', in: 0, out: 90 }] }] }] }, null, 2));
  clip(join(R, 'out', 'reels', 'reelfilm-part-01.mp4'), 'testsrc2=s=90x160:r=30');
  clip(join(R, 'out', 'reels', 'reelfilm-part-01-draft.mp4'), 'testsrc2=s=90x160:r=30');
  clip(join(R, 'out', 'reels', 'reelfilm-part-02.mp4'), 'color=c=0x707070:s=90x160:r=30');   // still opening
  clip(join(R, 'out', 'reels', 'reelfilm-part-02-draft.mp4'), 'color=c=0x707070:s=90x160:r=30');
  const m = { title: 'Reel fixture', format: 'short', width: 1080, height: 1920, fps: 30, updated: '2026-12-13T00:00:00Z', stages: stages(['plot', 'screenplay', 'preproduction', 'shots', 'edit']),
    reviews: { plot: { status: 'approved' }, screenplay: { status: 'approved' }, director: { status: 'changes_requested', note: 'S02 is too dark' }, final_cut: { status: 'pending', cuts: { reels: 'pending' } } },
    shots: [{ id: 'S01', status: 'rendered' }, { id: 'S02', status: 'failed', error: 'render crashed: no camera' }, { id: 'S03', status: 'rendered' }],
    audio: { dialogue: [{ shot: 'S01', cue: 'MARA', line: 'Who lit it?', status: 'ok', qa: 'fail', qa_reasons: ['heard "Who let it?"'] }, { shot: 'S03', cue: 'ODD', line: 'Open up.', status: 'todo' }, { shot: 'S03', cue: 'MARA', line: 'No.', status: 'todo' }],
      ambience: [{ label: 'draught', status: 'needed' }], sfx: [], music: [] },
    outputs: { reels: [1, 2].map((n) => ({ part: n, file: `out/reels/reelfilm-part-0${n}.mp4`, duration: 3, captions: 2 })), reels_draft: [1, 2].map((n) => ({ part: n, file: `out/reels/reelfilm-part-0${n}-draft.mp4`, duration: 3, captions: 2 })) } };
  writeFileSync(join(R, 'production-manifest.json'), JSON.stringify(m, null, 2));
  // ---- plainfilm
  const P = join(root, 'plainfilm');
  mkdirSync(P, { recursive: true });
  writeFileSync(join(P, 'story.md'), '---\ntitle: Plain fixture\nlogline: No reels, nothing waiting.\n---\n# Plain fixture\n');
  writeFileSync(join(P, 'production-manifest.json'), JSON.stringify({ title: 'Plain fixture', format: 'short', width: 1920, height: 1080, fps: 24, updated: '2026-12-12T00:00:00Z', stages: stages([]),
    reviews: { plot: { status: 'pending' }, screenplay: { status: 'pending' }, director: { status: 'pending' }, final_cut: { status: 'pending' } }, shots: [], audio: { dialogue: [], ambience: [], sfx: [], music: [] }, outputs: {} }, null, 2));
  return { reel: R, plain: P, root };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const o = makeDashboardFixtures(process.argv[2] || 'dashboard-fixtures'); console.log(JSON.stringify(o)); }
