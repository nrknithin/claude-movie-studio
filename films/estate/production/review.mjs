// Check the director's board before generating, then link finished drafts to their exact shot dependencies.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { guard, hash, read, recordMedia } from '../../../tools/lib/canon.mjs';
import { loadManifest, saveManifest } from '../../../tools/lib/manifest_lib.mjs';

const dir = fileURLToPath(new URL('../', import.meta.url));
const data = path => read(join(dir, path));
const m = loadManifest(dir);
const { c, deps } = guard(dir, m);
assert.deepEqual(deps, m.canon.dependencies, 'Run manifest sync after direction changes');
const beats = data('direction/beats.json');
const camera = data('direction/cameras.json');
const shots = data('direction/shots.json').shots;
const parts = data('direction/cuts.json').cuts.find(x => x.id === 'reels').parts;
assert.equal(parts.length, 5);
assert.equal(shots.length, beats.length);
assert.equal(shots.length, 35);
const fingerprint = hash([m.canon.digest, shots, camera, parts]);
const cache = join(dir, 'render/tmp/board.json');
let frames = 0;
for (const [i, part] of parts.entries()) {
  const ids = part.shots.map(x => x.shot);
  const chapter = beats.filter(b => b.reel === i+1);
  assert.deepEqual(ids, chapter.map(b => b.id));
  let end = 0;
  for (const b of chapter) {
    const shot = shots.find(s => s.id === b.id);
    assert.equal(b.start, end);
    assert.equal(shot.action, b.action);
    assert.equal(shot.start, frames + b.start * 24);
    assert.equal(shot.end, frames + b.end * 24);
    assert(deps[b.id].picture.some(x => x.subject === b.id && x.property === 'action'));
    if (shot.dialogue.length) assert(deps[b.id].audio.ml.some(x => x.id === 'cast-lines'));
    end = b.end;
  }
  let cameraEnd = 0;
  for (const take of camera.filter(t => t.reel === i+1)) {
    assert.equal(take.start, cameraEnd);
    assert.equal(chapter.find(b => take.start >= b.start && take.start < b.end).id, take.beat);
    assert(take.end > take.start);
    cameraEnd = take.end;
  }
  assert.equal(cameraEnd, end);
  assert.equal(part.frames, end * 24);
  frames += part.frames;
  if (process.argv.includes('--record')) {
    assert.equal(read(cache).fingerprint, fingerprint, 'Board changed during rendering');
    const file = 'out/estate-0' + part.part + '-draft.mp4';
    const {streams} = JSON.parse(execFileSync('ffprobe', ['-v','error','-show_streams','-of','json',join(dir,file)]));
    const video = streams.find(x => x.codec_type === 'video');
    const audio = streams.find(x => x.codec_type === 'audio');
    assert.deepEqual([video.codec_name,video.width,video.height,video.r_frame_rate,+video.nb_frames],
                     ['h264',1080,1920,'24/1',part.frames]);
    assert.equal(audio.codec_name, 'aac');
    assert.equal(audio.channels, 2);
    assert(Math.abs(+audio.duration - end) < .05);
    recordMedia(m, file, 'edit', ids, 'ml');
    console.log(file, end, 'seconds,', ids.length, 'beats');
  }
}
assert.equal(frames, 276 * 24);
if (process.argv.includes('--record')) saveManifest(dir,m);
if (process.argv.includes('--prepare')) {
  const {mkdirSync,writeFileSync} = await import('node:fs');
  mkdirSync(join(dir,'render/tmp'), {recursive:true});
  writeFileSync(cache,JSON.stringify({fingerprint}));
}
console.log(c.revision,'canon revision,',shots.length,'beats,',camera.length,'camera takes,',frames,'frames');
