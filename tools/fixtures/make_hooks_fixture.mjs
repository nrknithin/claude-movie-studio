#!/usr/bin/env node
// A small film folder for the opening-hook rules (add-opening-hook-rules), made from the e2e fixture files WITHOUT rendering anything:
// plot (with `Opening line`, `Muted`), shots.json with two extra reel-only shots (R02 moves from frame 1, R03 does not), and a
// reel-split.md whose part 1 has three opening variants (`Opening shots: S01 | R02[0:72] | R03[0:24]`), part 2 none.
//   node tools/fixtures/make_hooks_fixture.mjs <dir>      writes the film folder, prints its path
// Used by tools/e2e.mjs (hooks steps). The film is plot + direction files only; cut_plan, validate_shots_ext and plot_lint run on it.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const FIX = join(dirname(fileURLToPath(import.meta.url)), 'e2e');

export function makeHooksFilm(dir) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(join(dir, 'direction'), { recursive: true });
  cpSync(join(FIX, 'plot'), dir, { recursive: true });
  cpSync(join(FIX, 'cuts', 'plot'), dir, { recursive: true });
  const shots = JSON.parse(readFileSync(join(FIX, 'cuts', 'shots', 'direction', 'shots.json'), 'utf8'));
  const sets = JSON.parse(readFileSync(join(FIX, 'cuts', 'shots', 'direction', 'sets.json'), 'utf8'));
  const r01 = shots.shots.find((s) => s.id === 'R01');
  let start = Math.max(...shots.shots.map((s) => s.end));
  for (const [id, frames, moves] of [['R02', 96, true], ['R03', 48, false]]) {
    const s = JSON.parse(JSON.stringify(r01));
    Object.assign(s, { id, start, end: start + frames, camera_object: `CAM_${id}`, dialogue: [], reads: [], text_on_screen: [], loop: undefined,
      description: `Reel-only opening variant ${id}.`, hook: moves ? 'motion from frame 1: the gate swings' : 'a locked-off look at the gate' });
    s.camera = { ...s.camera, move: moves ? { ...s.camera.move, moving_at_start: true } : { line: 'locked, 2 s', type: 'locked' } };
    if (moves) s.action_from_frame_1 = true; else delete s.action_from_frame_1;
    shots.shots.push(s); sets.sets.yard.shots.push(id); start += frames;
  }
  shots.duration_frames = start;
  writeFileSync(join(dir, 'direction', 'shots.json'), JSON.stringify(shots, null, 2) + '\n');
  writeFileSync(join(dir, 'direction', 'sets.json'), JSON.stringify(sets, null, 2) + '\n');
  const rs = join(dir, 'plot', 'reel-split.md');
  let t = readFileSync(rs, 'utf8');
  // part 1: S01 becomes opening variant a (the 2 s kitchen shot); b = R02 (4 s), c = R03 (2 s, does not move); the body is S02 + R01
  t = t.replace('- Shots: S01, S02, R01[24:672]', [
    '- Opening line: "Odd is late." (~2 s)',
    '- Muted: the cold kettle and the empty chair read as "someone is missing"; the caption "Why was Odd late?" sits over the kettle.',
    '- Opening shots: S01 | R02[0:96] | R03[0:48]',
    '- Opening pick: a',
    '- Shots: S02, R01[24:672]'].join('\n'));
  writeFileSync(rs, t);
  return dir;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) { console.error('usage: node tools/fixtures/make_hooks_fixture.mjs <dir>'); process.exit(2); }
  console.log(makeHooksFilm(resolve(process.argv[2])));
}
