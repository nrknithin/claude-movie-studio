#!/usr/bin/env node
// beats.mjs - optional music beat markers for beat-synced reel cuts: films/<t>/audio/beats.json. Needs Python with librosa.
// Usage: node tools/beats.mjs films/<title> [--python <python exe>]
// For every manifest audio.music item that has a file: tempo, duration and beat times (seconds from the file start), from
// librosa.beat.beat_track. Output: { tool, files: { "<audio path>": { tempo, duration, beats: [s] } } }.
// Read by tools/mix.mjs --cut and tools/compose.mjs --cut when the cut has "beat_sync": true (manifest cuts[]): a cut between
// two shots of a part moves to the nearest beat when one is within 0.25 s (tools/lib/cuts.mjs snapToBeats).
// librosa is not a dependency of this repo: install it where you like (`python -m venv <dir>` + `pip install librosa`, never
// into the repo) and pass that interpreter with --python or env BEATS_PYTHON. Without librosa the tool exits 3 and nothing
// changes: cuts stay where the cut plan puts them. No network.
// Exit: 0 written, 1 a file failed, 2 usage, 3 librosa (or Python) not available.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { loadManifest } from './lib/manifest_lib.mjs';

const argv = process.argv.slice(2);
const pi = argv.indexOf('--python');
const filmArg = argv.find((a, i) => !a.startsWith('--') && argv[i - 1] !== '--python');
if (!filmArg || argv.some((a) => a.startsWith('--') && a !== '--python') || (pi >= 0 && !argv[pi + 1])) { console.error('usage: node tools/beats.mjs films/<title> [--python <python exe>]'); process.exit(2); }
const filmDir = resolve(filmArg);
let m;
try { m = loadManifest(filmDir); } catch (e) { console.error(e.message); process.exit(2); }
const files = [...new Set((m.audio?.music || []).map((e) => e.file).filter((f) => f && existsSync(join(filmDir, f))))];
if (!files.length) { console.log('beats: no music file in the manifest; nothing to do'); process.exit(0); }

const PY = `
import sys, json
try:
    import librosa, numpy as np
except Exception as e:
    sys.stderr.write("NO_LIBROSA: %s\\n" % e); sys.exit(3)
y, sr = librosa.load(sys.argv[1], sr=None, mono=True)
tempo, frames = librosa.beat.beat_track(y=y, sr=sr)
print(json.dumps({"tempo": round(float(np.atleast_1d(tempo)[0]), 2), "duration": round(float(len(y)) / sr, 3),
                  "beats": [round(float(t), 3) for t in librosa.frames_to_time(frames, sr=sr)], "librosa": librosa.__version__}))
`;
const candidates = pi >= 0 ? [argv[pi + 1]] : process.env.BEATS_PYTHON ? [process.env.BEATS_PYTHON] : process.platform === 'win32' ? ['python', 'py'] : ['python3', 'python'];
let py = null;
for (const c of candidates) { const r = spawnSync(c, ['-c', 'import librosa'], { encoding: 'utf8' }); if (r.status === 0) { py = c; break; } }
if (!py) { console.error(`beats: librosa is not available (tried: ${candidates.join(', ')}). Beat sync is optional: install librosa in a venv outside the repo and pass --python <exe> or set BEATS_PYTHON.`); process.exit(3); }

const out = { tool: 'librosa', files: {} };
let failed = 0;
for (const f of files) {
  const r = spawnSync(py, ['-c', PY, join(filmDir, f)], { encoding: 'utf8', maxBuffer: 1 << 24 });
  if (r.status !== 0) { console.error(`beats: ${f}: ${String(r.stderr).trim().split('\n').pop()}`); failed++; continue; }
  const j = JSON.parse(r.stdout.trim().split('\n').pop());
  out.tool = `librosa ${j.librosa}`;
  out.files[f] = { tempo: j.tempo, duration: j.duration, beats: j.beats };
  console.log(`beats: ${f}: ${j.tempo} BPM, ${j.beats.length} beat(s) in ${j.duration} s`);
}
if (failed) process.exit(1);
mkdirSync(join(filmDir, 'audio'), { recursive: true });
writeFileSync(join(filmDir, 'audio', 'beats.json'), JSON.stringify(out, null, 2) + '\n');
console.log(`wrote ${join(filmDir, 'audio', 'beats.json')}`);
