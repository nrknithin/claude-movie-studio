import { spawnSync } from 'node:child_process';
import { basename } from 'node:path';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync, readFileSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { story } from '../story.mjs';
import { defaultManifest, loadManifest, saveManifest, syncManifest } from './manifest_lib.mjs';
import {
  domains,
  active,
  manifest,
  root,
  read,
  json,
  validateRules,
  resolveRules,
  local,
  dependencies,
  changes,
  reconcile,
  pending,
  recordMedia,
} from './canon.mjs';

const lock = {
  id: 'face',
  domain: 'characters',
  subject: 'Arjun',
  property: 'beard',
  level: 'locked',
  value: false,
  source: 'Character brief',
};
const shot = { id: 'A', scene: 1, characters: ['Arjun'] };
const before = { ...lock, until: 12 },
  after = { ...lock, id: 'later', value: true, from: 12 };
const event = { rule: 'injury', trigger: 'healed', at: 7, evidence: 'doctor scene' };
const injury = {
  ...lock,
  id: 'injury',
  property: 'injury',
  level: 'conditional',
  value: true,
  trigger: 'healed',
  then: false,
};
const flex = { ...lock, id: 'mood', property: 'expression', level: 'flexible', allowed: ['smile', 'frown'] };
const snapshot = { rules: [before, after, injury, flex], events: [event], times: { flashback: 5 } };
validateRules(snapshot);
validateRules({ rules: domains.map((domain) => ({ ...lock, domain, id: domain })) });
assert.throws(() => validateRules({ rules: [lock, lock] }), /duplicate/);
assert.throws(() => validateRules({ rules: [lock, after] }), /conflicting/);
assert.throws(() => validateRules({ ...snapshot, events: [{ ...event, evidence: '' }] }), /unverified/);
assert.throws(() => resolveRules(snapshot, shot, null, { mood: 'shout' }), /mood/);
assert.throws(() => resolveRules(snapshot, shot, null, { injury: false }), /injury/);
for (const id of ['A', 'B'])
  resolveRules(snapshot, { ...shot, id, scene: 12 }, null, { later: true, mood: 'smile', injury: false });
resolveRules(snapshot, { ...shot, id: 'flashback', scene: 14 }, null, { face: false, injury: true });
assert.throws(
  () =>
    resolveRules(
      { rules: [{ ...lock, domain: 'shots', property: 'camera.move.type', value: 'fixed' }] },
      { ...shot, camera: { move: { type: 'pan' } } },
    ),
  /expected.*fixed.*pan/,
);
assert.throws(
  () =>
    resolveRules(
      { rules: [{ ...lock, domain: 'roles', property: 'role', value: 'hero' }] },
      { ...shot, characters: [{ name: 'Arjun', role: 'villain' }] },
    ),
  /hero.*villain/,
);
const voices = {
  rules: [{ ...lock, id: 'ml-voice', domain: 'voices', language: 'ml', property: 'voice', value: 'B' }],
};
const plan = { shots: [{ ...shot, dialogue: [{ cue: 'Arjun' }] }] };
const m = { languages: ['en', 'ml'], cast_voices: { ml: { Arjun: { voice: 'A' } } } };
assert.throws(() => dependencies('', voices, m, plan), /expected B/);
const memory = { ...shot, characters: [], dialogue: [{ cue: 'Arjun (V.O.)' }] };
assert.throws(() => dependencies('', voices, m, { shots: [memory] }), /expected B/);
const script = { rules: [{ ...voices.rules[0], subject: 'cast', property: 'lines', value: 'Keep the original lines' }] };
assert.equal(resolveRules(script, memory, 'ml').length, 1);
assert.equal(resolveRules(script, memory, 'en').length, 0);
assert.equal(resolveRules(script, { ...memory, dialogue: [] }, 'ml').length, 0);
m.cast_voices.ml.Arjun.voice = 'B';
const audio = dependencies('', voices, m, plan);
assert.deepEqual(changes({}, audio)[0].languages, ['ml']);
const software = () => readFileSync(join(root, 'openspec/specs/production-manifest/spec.md'), 'utf8');
const initialSoftware = software();
const knowledge = { ...injury, id: 'secret', property: 'knowledge', trigger: 'learned', value: false, then: true };
assert.throws(() => resolveRules({ rules: [knowledge] }, shot, null, { secret: true }), /secret/);
resolveRules(
  { rules: [knowledge], events: [{ ...event, trigger: 'learned', rule: 'secret' }] },
  { ...shot, scene: 8 },
  null,
  { secret: true },
);
const a = mkdtempSync(join(root, 'films', '_canon-')),
  b = mkdtempSync(join(root, 'films', '_canon-'));
try {
  const call = (cmd, ...args) => story(cmd, a, args);
  const input = join(a, 'input.json'),
    out = join(a, manifest);
  const put = (data) => writeFileSync(input, json(data));
  assert.throws(() => call('propose', 'bad', input));
  mkdirSync(join(a, 'characters'));
  for (const f of ['one', 'two']) writeFileSync(join(a, 'characters', f + '.md'), 'name: Arjun\nrole: hero\n');
  assert.deepEqual(call('baseline').conflicts, ['Arjun.role']);
  assert(!existsSync(join(a, 'openspec')));
  if (process.platform !== 'win32') {
    symlinkSync(b, join(a, 'escape'));
    assert.throws(() => local(a, 'escape/file'), /symlink/);
  }
  call('init');
  story('init', b);
  saveManifest(a, defaultManifest(a, {}));
  const evidence = readFileSync(join(a, 'characters/one.md'), 'utf8');
  put({
    reason: 'role',
    rules: [{ ...lock, domain: 'roles', property: 'role', value: 'hero', source: 'characters/one.md' }],
    edits: { 'characters/one.md': 'name: Arjun\nrole: villain\n' },
  });
  assert.throws(() => call('propose', 'role', input), /expected hero/);
  assert.equal(readFileSync(join(a, 'characters/one.md'), 'utf8'), evidence);
  const untouched = readFileSync(out, 'utf8');
  put({ reason: 'base', rules: [{ ...lock, ref: 'missing.png' }] });
  assert.throws(() => call('propose', 'missing', input), /missing.png/);
  put({ reason: 'base', rules: [lock] });
  const p = call('propose', 'initial', input);
  assert.throws(() => call('approve', 'initial', p.token, '--auto'), /explicit/);
  assert.throws(() => call('approve', 'initial', 'wrong', 'author'), /approval/);
  assert.equal(readFileSync(out, 'utf8'), untouched);
  call('approve', 'initial', p.token, 'author');
  assert(!existsSync(join(b, active)));
  assert(!existsSync(join(a, 'openspec/changes/initial')));
  const original = read(join(a, active));
  put({ reason: 'grow beard', rules: [before, after] });
  const change = call('propose', 'beard', input);
  call('propose', 'older', input);
  const draft = join(a, 'openspec/changes/beard/draft.json');
  const saved = read(draft);
  writeFileSync(draft, json({ ...saved, input: { ...saved.input, rules: [] } }));
  assert.throws(() => call('approve', 'beard', change.token, 'author'), /approval/);
  writeFileSync(draft, json(saved));
  assert.throws(
    () =>
      story('approve', a, ['beard', change.token, 'author'], () => {
        throw Error('interrupt');
      }),
    /interrupt/,
  );
  assert.throws(() => loadManifest(a), /interrupted/);
  const log = read(join(a, 'openspec/publishing.json'));
  for (let n = 1; n <= log.files.length; n++) {
    let count = 0;
    assert.throws(
      () =>
        story('recover', a, [], () => {
          if (++count === n) throw Error('interrupt');
        }),
      /interrupt/,
    );
  }
  call('recover');
  assert.equal(loadManifest(a).canon.revision, 2);
  assert.throws(() => call('approve', 'older', change.token, 'author'), /stale/);
  call('reject', 'older');
  put({ rules: original.rules, reason: 'restore' });
  const reverse = call('propose', 'reverse', input);
  call('approve', 'reverse', reverse.token, 'author');
  assert.equal(read(join(a, active)).revision, 3);
  const removal = read(join(a, active));
  put({ rules: [], events: [], reason: 'remove' });
  call('propose', 'removal', input);
  call('reject', 'removal');
  assert.deepEqual(read(join(a, active)), removal);
  assert.equal(read(join(a, original.archive, 'decision.json')).user, 'author');
  assert.equal(read(join(a, removal.archive, 'decision.json')).review.previous.revision, 2);
  const ledger = loadManifest(a);
  const line = { shot: 'A', cue: 'Arjun', hash: 'test' };
  Object.assign(ledger, m, {
    audio: { dialogue: [{ ...line }], languages: { ml: { dialogue: [{ ...line }], mix_hash: 'old' } } },
  });
  reconcile(ledger, removal, audio);
  assert.equal(ledger.audio.dialogue[0].hash, 'test');
  assert(!ledger.audio.languages.ml.mix_hash && !ledger.audio.languages.ml.dialogue[0].hash);
  ledger.audio.languages.ml.dialogue = [];
  ledger.canon.dependencies.A.picture = [lock];
  ledger.shots = [{ id: 'A', clips: { draft: { status: 'rendered', path: 'clip.mp4' } } }];
  writeFileSync(join(a, 'clip.mp4'), 'fixture');
  assert.equal(pending(a, ledger).length, 1);
  const review = pending(a, ledger)[0];
  saveManifest(a, ledger);
  assert.throws(() => call('confirm', review.path, 'wrong', 'reviewer'), /fingerprint/);
  call('confirm', review.path, review.fingerprint, 'reviewer');
  assert.deepEqual(call('pending'), []);
  writeFileSync(join(a, 'clip.mp4'), 'new bytes');
  assert.equal(call('pending').length, 1);
  for (const kind of ['still', 'sound', 'edit', 'final']) {
    const file = 'test-' + kind;
    writeFileSync(join(a, file), 'generated bytes');
    recordMedia(ledger, file, kind, ['A'], 'ml');
  }
  assert.deepEqual(
    pending(a, ledger).map((x) => x.kind),
    ['clip', 'still', 'sound', 'edit', 'final'],
  );
  assert.equal(software(), initialSoftware);
  for (const skill of ['story', 'story-canon', 'story-state', 'story-change', 'story-continuity'])
    assert.equal(
      readFileSync(join(root, '.agents/skills', skill, 'SKILL.md'), 'utf8'),
      readFileSync(join(root, '.claude/skills', skill, 'SKILL.md'), 'utf8'),
    );
  const examples = [...readFileSync(join(root, 'STORY.md'), 'utf8').matchAll(/```json\n([^`]+)```/g)].map((x) =>
    JSON.parse(x[1]),
  );
  assert.equal(examples.length, 2);
  for (const [i, example] of examples.entries()) {
    put(example);
    const id = ['original', 'beard'][i];
    const { token } = story('propose', b, [id, input]);
    story('approve', b, [id, token, 'test']);
  }
  put({ id: 'flashback', scene: 14, characters: ['Arjun'], facts: { face: false } });
  assert.equal(story('check', b, [input, 'en'])[0].allowed[0], false);
  assert(!existsSync(join(b, 'render')) && !existsSync(join(b, manifest)));
  // Update a real working file, then try a failed candidate without touching its published bytes.
  const file = join(b, 'story.md');
  const rules = examples[1].rules;
  put({ reason: 'new page', rules, edits: { 'story.md': '# Chapter one' } });
  const page = story('propose', b, ['page', input]);
  story('approve', b, ['page', page.token, 'test']);
  assert.equal(readFileSync(file, 'utf8'), '# Chapter one');
  put({
    reason: 'invalid draft',
    rules,
    edits: { 'story.md': 'invalid', 'screenplay/seq-01-bad.fountain': 'not a valid screenplay' },
  });
  const invalid = story('propose', b, ['invalid', input]);
  assert.throws(() => story('approve', b, ['invalid', invalid.token, 'test']), /canon:/);
  assert.equal(readFileSync(file, 'utf8'), '# Chapter one');
  assert.equal(read(join(b, active)).revision, 3);
  // A standalone project can later acquire a production manifest and language-specific voices.
  const production = defaultManifest(b, {});
  production.languages = ['en', 'ml'];
  production.cast_voices = { Arjun: { voice: 'A' }, ml: { Arjun: { voice: 'old' } } };
  const direction = join(b, 'direction');
  mkdirSync(direction);
  const shots = {
    title: 'Demo',
    width: 640,
    height: 360,
    fps: 24,
    shots: [
      {
        id: 'intro',
        scene: { number: 1 },
        characters: ['Arjun'],
        start: 0,
        end: 24,
        dialogue: [{ cue: 'Arjun', line: 'Hi' }],
      },
      { id: 'voyage', scene: { number: 12 }, characters: ['Arjun'], start: 24, end: 48 },
    ],
  };
  writeFileSync(join(direction, 'shots.json'), json(shots));
  syncManifest(b, production);
  saveManifest(b, production);
  const originalShot = production.shots[0].inputs_hash;
  const changedShot = production.shots[1].inputs_hash;
  put({
    reason: 'change voice',
    rules: [...rules, ...voices.rules],
    casting: [{ language: 'ml', cue: 'Arjun', voice: 'B' }],
  });
  const voice = story('propose', b, ['voice', input]);
  assert.deepEqual(
    voice.review.impact.map((i) => [i.id, i.languages]),
    [['intro', ['ml']]],
  );
  story('approve', b, ['voice', voice.token, 'reviewer']);
  const final = loadManifest(b);
  assert.equal(final.cast_voices.ml.Arjun.voice, 'B');
  assert.equal(final.cast_voices.Arjun.voice, 'A');
  syncManifest(b, final);
  assert.deepEqual(
    final.shots.map((s) => s.inputs_hash),
    [originalShot, changedShot],
  );
  const ref = join(b, 'portrait.png');
  writeFileSync(ref, 'first');
  put({
    reason: 'add reference',
    rules: rules.map((r) => (r.id === 'voyage' ? { ...r, ref: 'portrait.png' } : r)).concat(voices.rules),
  });
  const portrait = story('propose', b, ['portrait', input]);
  story('approve', b, ['portrait', portrait.token, 'reviewer']);
  const revised = loadManifest(b);
  syncManifest(b, revised);
  assert.equal(revised.shots[0].inputs_hash, originalShot);
  assert.notEqual(revised.shots[1].inputs_hash, changedShot);
  writeFileSync(ref, 'unapproved replacement');
  assert.throws(() => loadManifest(b), /reference drift/);
  // Two intentional occurrences need two corresponding shots, one per scene.
  const replay = mkdtempSync(join(root, 'films', '_replay-'));
  try {
    for (const d of ['screenplay', 'direction']) mkdirSync(join(replay, d));
    writeFileSync(join(replay, 'screenplay', basename(replay) + '.fountain'),
      ['HALL', 'DINING'].map(loc => `INT. ${loc} - NIGHT\n\nRIYA\nഎവിടെ?\n\n`).join(''));
    function coverage(numbers) {
      const shots = numbers.map((number, i) => ({
        id: 'S' + i, scene: { number }, dialogue: [{ cue: 'Riya', line: 'എവിടെ?' }],
      }));
      writeFileSync(join(replay, 'direction/shots.json'), json({ shots }));
      const run = spawnSync(process.execPath, [join(root, 'tools/dialogue_coverage.mjs'), replay, '--json'], { encoding: 'utf8' });
      return JSON.parse(run.stdout).findings.map(x => x.kind);
    }
    assert.deepEqual(coverage([1, 2]), []);
    assert.deepEqual(coverage([1]), ['missing']);
    assert.deepEqual(coverage([1, 1]), ['missing', 'duplicate']);
    assert.deepEqual(coverage([1, 2, 2]), ['duplicate']);
  } finally {
    rmSync(replay, { recursive: true, force: true });
  }
  console.log('Canon checks passed');
} finally {
  for (const dir of [a, b]) rmSync(dir, { recursive: true, force: true });
}
