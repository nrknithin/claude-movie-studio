#!/usr/bin/env node
// Usage and examples in STORY.md. The journal is a redo log, published before any active file.
import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import {
  readdirSync,
  statSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
  unlinkSync,
} from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import {
  active,
  baseline,
  changes,
  current,
  dependencies,
  domains,
  filmRoot,
  hash,
  journal,
  json,
  local,
  manifest,
  pending,
  read,
  reconcile,
  requireThat,
  resolveRules,
  root,
  validateRules,
  verifyRegistry,
  workspace,
} from './lib/canon.mjs';
import { readScenes } from './lib/screenplay.mjs';
import { loadManifest, saveManifest } from './lib/manifest_lib.mjs';

function put(dir, path, body) {
  const dest = local(dir, path);
  mkdirSync(dirname(dest), { recursive: true });
  const tmp = dest + '.' + randomUUID() + '.tmp';
  writeFileSync(tmp, body, { flag: 'wx' });
  renameSync(tmp, dest);
}
function run(dir, script, ...args) {
  const res = spawnSync(process.execPath, [join(root, script), ...args], {
    cwd: dir,
    encoding: 'utf8',
    env: { ...process.env, OPENSPEC_TELEMETRY: '0', DO_NOT_TRACK: '1' },
  });
  if (res.error) throw res.error;
  requireThat(res.status === 0, res.stdout + res.stderr);
  return res.stdout;
}
const cli = 'node_modules/@fission-ai/openspec/bin/openspec.js';
function verifyRoot(dir) {
  const info = workspace(dir);
  requireThat(JSON.parse(run(dir, cli, 'list', '--json')).root?.path === dir, 'wrong OpenSpec root');
  return info;
}
function documents(c) {
  const specs = {};
  for (const domain of domains) {
    const records = c.rules.filter((r) => r.domain === domain);
    const body = [
      '# ' + domain,
      '## Purpose',
      'Preserve the approved ' + domain + ' constraints across all scenes and production revisions.',
      '## Requirements',
      '### Requirement: Approved ' + domain + ' constraints',
      'Every scene SHALL satisfy the applicable approved rules for ' + domain + '.',
      '#### Scenario: Check a proposed scene',
      '- **WHEN** a scene is reviewed\n- **THEN** all applicable rules below are checked',
      '```json\n' + json(records) + '```\n',
    ];
    specs['openspec/specs/' + domain + '/spec.md'] = body.join('\n\n');
  }
  return specs;
}
function draftDocuments(id, review) {
  const files = {
    'proposal.md': '# ' + id + '\n\n' + review.reason + '\n\n```json\n' + json(review) + '```\n',
    '.openspec.yaml': 'schema: spec-driven\n',
    'tasks.md':
      '# Revision\n\n- [ ] 1.1 Review the exact scope and evidence with the author.\n- [ ] 1.2 Validate and publish the approved revision.\n',
  };
  for (const [path, text] of Object.entries(documents(review.candidate))) {
    const op = review.base ? 'MODIFIED' : 'ADDED';
    const delta = review.base ? text.slice(text.indexOf('## Requirements')) : text;
    files[path.slice('openspec/'.length)] = delta.replace('## Requirements', '## ' + op + ' Requirements');
  }
  return files;
}
const editable =
  /^(story\.md|(?:characters|worldbuilding|plot|screenplay)\/[^\\:]+\.(?:md|fountain)|direction\/(?:shots|sets|look)\.json)$/;
const content = (dir, path) => (existsSync(local(dir, path)) ? readFileSync(local(dir, path), 'utf8') : null);
// Recompute at approval and again before publication. The token binds the film, inputs,
// scoped edits and impact preview rather than just a freely reusable change name.
function prepare(dir, input, base) {
  const info = verifyRoot(dir);
  const m = existsSync(local(dir, manifest)) ? read(local(dir, manifest)) : null;
  const prev = existsSync(local(dir, active)) ? current(dir, m) : null;
  requireThat(!m?.canon || prev, 'missing active canon');
  requireThat((prev?.revision || 0) === base, 'stale draft');
  requireThat(input.reason?.trim() && !input.conflicts?.length, 'reason required or unresolved conflicts');
  const fields = ['reason', 'rules', 'events', 'times', 'edits', 'conflicts', 'evidence', 'casting'];
  requireThat(
    Object.keys(input).every((k) => fields.includes(k)),
    'unsupported proposal field',
  );
  const { rules, events = prev?.events || [], times = prev?.times || {}, edits = {} } = input;
  requireThat(edits && !Array.isArray(edits) && typeof edits === 'object', 'edits must map paths to replacement text');
  const casting = input.casting || [];
  requireThat(Array.isArray(casting), 'casting must be an array');
  const oldCast = structuredClone(m?.cast_voices || {});
  for (const { language, cue, voice } of casting) {
    requireThat(
      m &&
        (m.languages?.length ? m.languages : ['primary']).includes(language) &&
        typeof cue === 'string' &&
        cue.trim() &&
        !(cue in Object.prototype) &&
        typeof voice === 'string' &&
        voice.trim(),
      'invalid casting',
    );
    const voices = (m.cast_voices ||= {});
    const map = language === (m.languages?.[0] || 'primary') ? voices : (voices[language] ||= {});
    requireThat(
      rules.some(
        (r) =>
          r.domain === 'voices' &&
          (r.name || r.subject) === cue &&
          (!r.language || r.language === language) &&
          ['voice', 'voice_id'].includes(r.property) &&
          r.level === 'locked' &&
          r.value === voice,
      ),
      'casting needs a matching locked voice',
    );
    map[cue] = { ...(typeof map[cue] === 'object' ? map[cue] : {}), voice };
  }
  const c = { film: info.id, revision: base + 1, rules, events, times, refs: {} };
  validateRules(c);
  const before = {};
  for (const [path, text] of Object.entries(edits)) {
    requireThat(editable.test(path) && typeof text === 'string', 'unsupported working file ' + path);
    before[path] = content(dir, path);
  }
  for (const r of rules)
    if (r.ref) {
      requireThat(!r.ref.startsWith('openspec/') && r.ref !== manifest, 'reference must identify source material');
      c.refs[r.ref] = hash(Object.hasOwn(edits, r.ref) ? Buffer.from(edits[r.ref]) : readFileSync(local(dir, r.ref)));
    }
  const path = 'direction/shots.json';
  const original = JSON.parse(content(dir, path) || 'null');
  verifyRegistry(dir, c, edits);
  const plan = Object.hasOwn(edits, path) ? JSON.parse(edits[path]) : original;
  const deps = dependencies(dir, c, m || {}, plan);
  const prior = m?.canon?.dependencies || (prev ? dependencies(dir, prev, m || {}, original) : {});
  const impact = changes(prior, deps);
  if (m) {
    const simulation = structuredClone(m);
    reconcile(simulation, c, deps);
    for (const item of impact) item.outputs = simulation.canon.impact.find((x) => x.id === item.id)?.outputs || [];
  }
  for (const shot of plan?.shots || []) {
    if (
      hash(shot) !== hash(original?.shots.find((s) => s.id === shot.id) || null) &&
      !impact.some((i) => i.id === shot.id)
    )
      impact.push({ id: shot.id, scene: shot.scene?.number, edited: true });
  }
  for (const shot of original?.shots || [])
    if (!plan?.shots.some((s) => s.id === shot.id) && !impact.some((i) => i.id === shot.id))
      impact.push({ id: shot.id, scene: shot.scene?.number, removed: true });
  const review = {
    film: info.id,
    casting,
    oldCast,
    base,
    reason: input.reason,
    previous: prev,
    candidate: c,
    before,
    edits,
    impact,
    inputs: hash([original, m?.languages, m?.cast_voices, m?.shots, m?.outputs, m?.audio]),
  };
  return { review, token: hash(review), m, deps };
}

function checkCandidate(dir, edits, specs) {
  const scratch = mkdtempSync(join(tmpdir(), 'studio-canon-'));
  const tmp = join(scratch, basename(dir));
  try {
    put(tmp, 'openspec/config.yaml', 'schema: spec-driven\n');
    for (const [path, text] of Object.entries(specs)) put(tmp, path, text);
    run(tmp, cli, 'validate', '--all', '--strict', '--no-interactive');
    if (!Object.keys(edits).length) return;
    for (const path of ['story.md', 'characters', 'worldbuilding', 'plot', 'screenplay', 'direction', manifest]) {
      if (existsSync(local(dir, path))) copyInputs(dir, tmp, path);
    }
    for (const [path, text] of Object.entries(edits)) {
      put(tmp, path, text);
      if (path.endsWith('.fountain')) requireThat(readScenes(local(tmp, path)).length, 'no scenes in ' + path);
      if (path.endsWith('.json')) read(local(tmp, path));
    }
    if (existsSync(join(tmp, 'plot/beat-table.md'))) run(root, 'tools/plot_lint.mjs', tmp, '--gate');
    if (existsSync(join(tmp, 'screenplay'))) run(root, 'tools/fountain_check.mjs', tmp);
    if (existsSync(join(tmp, 'direction/shots.json'))) {
      run(root, 'tools/scene_continuity.mjs', tmp);
      run(root, 'tools/validate_shots_ext.mjs', join(tmp, 'direction/shots.json'));
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}
function copyInputs(src, dst, path) {
  const file = local(src, path);
  if (statSync(file).isDirectory()) {
    for (const name of readdirSync(file)) copyInputs(src, dst, path + '/' + name);
  } else if (/\.(json|fountain|md)$/.test(path)) put(dst, path, readFileSync(file));
}

function complete(dir, afterWrite) {
  const { files, digest } = read(local(dir, journal));
  requireThat(hash(files) === digest && files.at(-1)[0] === active, 'broken journal');
  for (const [path, text] of files) {
    requireThat(
      path === active ||
        path === manifest ||
        editable.test(path) ||
        /^openspec\/(?:specs\/[\w-]+\/spec.md|changes\/archive\/[\w-]+\/decision.json)$/.test(path),
      'invalid journal target',
    );
    put(dir, path, text);
    afterWrite?.(path);
  }
  const archive = JSON.parse(files.at(-1)[1]).archive;
  const decision = read(local(dir, archive + '/decision.json'));
  requireThat(/^[a-z0-9-]+$/.test(decision.id), 'invalid change id');
  const draft = local(dir, 'openspec/changes/' + decision.id);
  if (existsSync(draft)) renameSync(draft, local(dir, archive + '/proposal'));
  const taskFile = archive + '/proposal/tasks.md';
  put(dir, taskFile, content(dir, taskFile).replaceAll('- [ ]', '- [x]'));
  unlinkSync(local(dir, journal));
}
function locked(dir, fn) {
  const path = local(dir, 'openspec/write.lock');
  writeFileSync(path, String(process.pid), { flag: 'wx' });
  try {
    return fn();
  } finally {
    unlinkSync(path);
  }
}
export function story(command, film, args = [], afterWrite) {
  const dir = filmRoot(film);
  const [id, arg, user] = args;
  if (command === 'baseline') {
    requireThat(!existsSync(local(dir, journal)), 'run recover first');
    return baseline(dir);
  }
  if (command === 'init') {
    requireThat(!existsSync(local(dir, manifest)) || !read(local(dir, manifest)).canon, 'restore missing canon first');
    const dest = local(dir, 'openspec');
    mkdirSync(dest);
    put(dir, 'openspec/config.yaml', 'schema: spec-driven\n');
    put(dir, 'openspec/film.json', json({ title: basename(dir), id: randomUUID() }));
    return verifyRoot(dir);
  }
  workspace(dir);
  if (command === 'recover') {
    const lock = local(dir, 'openspec/write.lock');
    if (existsSync(lock)) {
      try {
        process.kill(Number(readFileSync(lock, 'utf8')), 0);
        throw Error('writer still active');
      } catch (e) {
        if (e.code !== 'ESRCH') throw e;
      }
      unlinkSync(lock);
    }
    return locked(dir, () => {
      if (existsSync(local(dir, journal))) complete(dir, afterWrite);
      return { recovered: true };
    });
  }
  requireThat(!existsSync(local(dir, journal)), 'run recover first');
  if (command === 'state' || command === 'check') {
    const m = existsSync(local(dir, manifest)) ? read(local(dir, manifest)) : null;
    const c = current(dir, m);
    const shot = read(id);
    const language = arg || m?.languages?.[0] || 'primary';
    if (command === 'check' && m) dependencies(dir, c, m, { shots: [shot] });
    return resolveRules(c, shot, language, shot.facts);
  }
  if (command === 'pending' || command === 'confirm') {
    const m = loadManifest(dir);
    const items = pending(dir, m);
    if (command === 'pending') return items;
    requireThat(
      user?.trim() && arg && items.some((x) => x.path === id && x.fingerprint === arg),
      'review requires exact output fingerprint and reviewer',
    );
    m.canon.reviews[id] = { fingerprint: arg, user, at: new Date().toISOString() };
    saveManifest(dir, m);
    return { confirmed: id };
  }
  requireThat(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id || '') && id !== 'archive', 'expected change slug');
  const folder = 'openspec/changes/' + id;
  return locked(dir, () => {
    if (command === 'propose') {
      const input = read(arg);
      const base = existsSync(local(dir, active)) ? read(local(dir, active)).revision : 0;
      const { review, token } = prepare(dir, input, base);
      requireThat(!existsSync(local(dir, folder)), 'duplicate change');
      for (const [path, text] of Object.entries(draftDocuments(id, review))) put(dir, folder + '/' + path, text);
      put(dir, folder + '/draft.json', json({ input, base, token }));
      return { review, token };
    }
    const draft = read(local(dir, folder + '/draft.json'));
    if (command === 'reject') {
      const out = local(dir, 'openspec/changes/archive/rejected-' + id + '-' + randomUUID());
      mkdirSync(dirname(out), { recursive: true });
      renameSync(local(dir, folder), out);
      return { rejected: id };
    }
    requireThat(
      command === 'approve' && user?.trim() && args.length === 3 && !args.includes('--auto'),
      'explicit approve <slug> <token> <reviewer> required',
    );
    const { review, token, m, deps } = prepare(dir, draft.input, draft.base);
    requireThat(token === draft.token && token === arg, 'approval does not match preview');
    run(dir, cli, 'validate', id, '--type', 'change', '--strict', '--no-interactive');
    const c = review.candidate;
    const specs = documents(c);
    const artifacts = draftDocuments(id, review);
    for (const [path, expected] of Object.entries(artifacts))
      requireThat(content(dir, folder + '/' + path) === expected, 'draft differs from preview: ' + path);
    checkCandidate(dir, review.edits, specs);
    requireThat(prepare(dir, draft.input, draft.base).token === token, 'inputs changed during validation');
    const archive = 'openspec/changes/archive/' + c.revision + '-' + id;
    const decision = { id, token, user, at: new Date().toISOString(), review };
    requireThat(!existsSync(local(dir, archive)), 'archive collision');
    const next = {
      ...c,
      archive,
      specs: Object.fromEntries(Object.entries(specs).map(([k, v]) => [k, hash(Buffer.from(v))])),
    };
    next.digest = hash(next);
    const files = { ...review.edits, ...specs, [archive + '/decision.json']: json(decision) };
    if (m) {
      reconcile(m, next, deps);
      if (Object.keys(review.edits).length) {
        m.canon.needsSync = true;
        const stage = Object.keys(review.edits).every((p) => p.startsWith('direction/')) ? 'shots' : 'plot';
        const order = ['plot', 'screenplay', 'preproduction', 'shots', 'voices', 'sound', 'edit', 'final'];
        for (const s of order.slice(order.indexOf(stage))) m.stages[s].status = 'todo';
        for (const gate of stage === 'shots' ? ['director', 'final_cut'] : Object.keys(m.reviews))
          Object.assign(m.reviews[gate], { status: 'pending', date: null });
      }
      files[manifest] = json(m);
    }
    files[active] = json(next);
    const entries = Object.entries(files);
    for (const [path] of entries) local(dir, path);
    put(dir, journal, json({ files: entries, digest: hash(entries) }));
    complete(dir, afterWrite);
    return { revision: c.revision, impact: review.impact, archive };
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    console.log(json(story(process.argv[2], process.argv[3], process.argv.slice(4))));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
