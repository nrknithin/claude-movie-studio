#!/usr/bin/env node
// production-manifest.json CLI (zero deps).
//   node tools/manifest.mjs init <film>            create from existing files (idempotent: existing manifest is kept, then synced); works before direction/shots.json exists
//   node tools/manifest.mjs sync <film>            pull shots/sets from direction/ (skipped while it does not exist), detect glb + clips, recompute hashes, mark stale
//   node tools/manifest.mjs status <film>          stage/review/shot table + next action
//   node tools/manifest.mjs set <film> <path> <value>   e.g. stages.shots.status done | reviews.director.status approved |
//                                                   timeline.items[1].transition '{"type":"dissolve","frames":24}'
//   node tools/manifest.mjs validate <film>        schema + cross-file checks (exit 0 ok, 1 problems, 2 usage)
// Writes are atomic (temp + rename). Value is parsed as JSON, else kept as a string.
import { existsSync, readFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { REVIEWS, STAGES, defaultManifest, glbFor, loadManifest, loadSchema, manifestPath, modeSize, now, saveManifest, syncManifest, validateSchema } from './lib/manifest_lib.mjs';

const [cmd, filmArg, ...rest] = process.argv.slice(2);
if (!cmd || !filmArg) { console.error('usage: node tools/manifest.mjs init|sync|status|set|validate <films/title> [path value]'); process.exit(2); }
const filmDir = resolve(filmArg);

function crossCheck(m) {
  const errs = [];
  const sf = join(filmDir, 'direction', 'shots.json');
  if (existsSync(sf)) {
    const film = JSON.parse(readFileSync(sf, 'utf8'));
    const ids = film.shots.map((s) => s.id);
    for (const id of ids) if (!m.shots.some((s) => s.id === id)) errs.push(`shot ${id} in shots.json but not in manifest (run sync)`);
    for (const s of m.shots) {
      if (!ids.includes(s.id)) errs.push(`manifest shot ${s.id} not in shots.json (run sync)`);
      const src = film.shots.find((x) => x.id === s.id);
      if (src && (src.start !== s.start || src.end !== s.end)) errs.push(`shot ${s.id} range differs from shots.json (run sync)`);
      if (s.set && !m.sets[s.set]) errs.push(`shot ${s.id} uses unknown set "${s.set}"`);
      for (const [mode, c] of Object.entries(s.clips || {})) if (!existsSync(join(filmDir, c.path))) errs.push(`shot ${s.id} ${mode} clip missing: ${c.path}`);
    }
    if (film.fps !== m.fps || film.width !== m.width || film.height !== m.height) errs.push('fps/size differ from shots.json (run sync)');
  } else if (m.shots.length) errs.push('direction/shots.json missing');
  for (const [slug, s] of Object.entries(m.sets)) {
    if (s.status === 'exported' && !(s.glb && existsSync(join(filmDir, s.glb)))) errs.push(`set ${slug} marked exported but glb missing`);
    if (s.glb && !glbFor(filmDir, slug) && s.status === 'exported') errs.push(`set ${slug}: export/${slug}.glb not found`);
  }
  // scene continuity: every shot of a scene uses the scene's set
  for (const sc of m.scenes || []) for (const s of m.shots.filter((x) => x.scene === sc.number)) if (sc.set && s.set && s.set !== sc.set) errs.push(`scene ${sc.number}: shot ${s.id} uses set ${s.set}, scene set is ${sc.set} (one set glb per scene)`);
  const ids = new Set(m.shots.map((s) => s.id));
  m.timeline.items.forEach((it, i) => {
    const sh = m.shots.find((s) => s.id === it.shot);
    if (!ids.has(it.shot)) { errs.push(`timeline.items[${i}] references unknown shot ${it.shot}`); return; }
    const len = sh.end - sh.start, a = it.in ?? 0, b = it.out ?? len;
    if (b > len || a >= b) errs.push(`timeline.items[${i}] (${it.shot}) range ${a}..${b} outside 0..${len}`);
    const t = it.transition;
    if (t && t.type !== 'cut' && (t.frames ?? 0) > 0) {
      if (t.frames >= b - a) errs.push(`timeline.items[${i}] transition frames ${t.frames} >= item length ${b - a}`);
      const prev = m.timeline.items[i - 1];
      if (prev && t.frames >= (prev.out ?? 1) - (prev.in ?? 0)) errs.push(`timeline.items[${i}] transition longer than previous item`);
    }
  });
  (m.timeline.titles || []).forEach((t, i) => {
    if (t.at && !/^(start|end|before:\S+)$/.test(t.at)) errs.push(`timeline.titles[${i}].at "${t.at}" invalid`);
    const b = /^before:(\S+)$/.exec(t.at || ''); if (b && !ids.has(b[1])) errs.push(`timeline.titles[${i}] before unknown shot ${b[1]}`);
  });
  const au = m.audio || {};
  for (const k of ['dialogue', 'ambience', 'music', 'sfx']) for (const a of au[k] || []) if (a.file && !existsSync(join(filmDir, a.file))) errs.push(`audio.${k}: ${a.file} missing`);
  return errs;
}
export function validate(m) { return [...validateSchema(m, loadSchema()), ...crossCheck(m)]; }

function setPath(obj, path, value) {
  const keys = [...path.matchAll(/[^.\[\]]+/g)].map((x) => x[0]);
  let o = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    const k = /^\d+$/.test(keys[i]) ? +keys[i] : keys[i];
    if (o[k] == null) o[k] = /^\d+$/.test(keys[i + 1]) ? [] : {};
    o = o[k];
  }
  const last = /^\d+$/.test(keys.at(-1)) ? +keys.at(-1) : keys.at(-1);
  o[last] = value;
  return keys;
}

function status(m) {
  const pad = (s, n) => String(s ?? '').padEnd(n);
  console.log(`${m.title}  ${m.width}x${m.height}@${m.fps}  compositor=${m.timeline.compositor}  updated ${m.updated}`);
  console.log('\nSTAGE        STATUS       NOTE');
  for (const s of STAGES) console.log(`${pad(s, 12)} ${pad(m.stages[s].status, 12)} ${m.stages[s].note || ''}`);
  console.log('\nREVIEW       STATUS');
  for (const r of REVIEWS) console.log(`${pad(r, 12)} ${m.reviews[r].status}${m.reviews[r].date ? ' ' + m.reviews[r].date : ''}`);
  console.log('\nSETS: ' + Object.entries(m.sets).map(([k, v]) => `${k}=${v.status}`).join('  '));
  console.log('\nSHOT  SET        RANGE       RENDERER  STATUS    DRAFT     FINAL');
  for (const s of m.shots) console.log(`${pad(s.id, 5)} ${pad(s.set, 10)} ${pad(`${s.start}-${s.end}`, 11)} ${pad(s.renderer, 9)} ${pad(s.status, 9)} ${pad(s.clips?.draft?.status || '-', 9)} ${s.clips?.final?.status || '-'}${s.error ? '  ERR ' + s.error : ''}`);
  console.log('\nOUTPUTS: draft=' + (m.outputs.draft || '-') + '  final=' + (m.outputs.final || '-'));
  console.log('NEXT: ' + next(m));
}
function next(m) {
  const t = `films/${basename(filmDir)}`;
  for (const g of REVIEWS) if (m.reviews[g].status === 'changes_requested') return `address ${g} review changes (${m.reviews[g].note || 'see note'}), then re-request approval`;
  const first = STAGES.find((s) => m.stages[s].status !== 'done');
  if (!first) return 'all stages done';
  const todo = m.shots.filter((s) => s.clips?.draft?.status !== 'rendered');
  const hint = todo.length ? `node tools/render.mjs ${t} --draft  (needs: ${todo.map((x) => x.id + ':' + x.status).join(', ')})` : `node tools/compose.mjs ${t} --draft`;
  if (first === 'shots') return hint;
  if (first === 'edit') return `node tools/compose.mjs ${t} --draft`;
  return `first non-done stage: ${first} (${m.stages[first].status}); shots: ${hint}`;
}

try {
  if (cmd === 'init') {
    let m;
    if (existsSync(manifestPath(filmDir))) { m = loadManifest(filmDir); console.log('manifest exists; syncing'); }
    else {
      // works on a fresh story-init project (no direction/ yet): empty shots/sets/scenes, title from story.md frontmatter or the folder name
      const sf = join(filmDir, 'direction', 'shots.json'), hasShots = existsSync(sf);
      m = defaultManifest(filmDir, hasShots ? JSON.parse(readFileSync(sf, 'utf8')) : {});
      if (existsSync(join(filmDir, 'story.md'))) m.stages.plot.status = hasShots ? 'done' : 'in_progress';
      if (existsSync(join(filmDir, 'screenplay'))) m.stages.screenplay.status = hasShots ? 'done' : 'in_progress';
      if (existsSync(join(filmDir, 'direction', 'director-card.md'))) m.direction.director_card = 'direction/director-card.md'; else m.direction.director_card = null;
    }
    syncManifest(filmDir, m); saveManifest(filmDir, m);
    const errs = validate(m);
    console.log(`manifest: ${manifestPath(filmDir)} (${m.shots.length} shots, ${Object.keys(m.sets).length} sets)`);
    if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
  } else if (cmd === 'sync') {
    const m = loadManifest(filmDir); syncManifest(filmDir, m); saveManifest(filmDir, m);
    const st = m.shots.map((s) => `${s.id}:${s.status}`).join(' ');
    console.log(`synced: ${st}`);
    const stale = m.shots.filter((s) => s.status === 'stale').map((s) => s.id);
    if (stale.length) console.log(`stale: ${stale.join(', ')}`);
  } else if (cmd === 'status') {
    status(loadManifest(filmDir));
  } else if (cmd === 'set') {
    const [path, ...vals] = rest;
    if (!path || !vals.length) { console.error('usage: set <film> <path> <value>'); process.exit(2); }
    const raw = vals.join(' ');
    let v; try { v = JSON.parse(raw); } catch { v = raw; }
    const m = loadManifest(filmDir), keys = setPath(m, path, v);
    if (keys[0] === 'stages' && keys[1]) m.stages[keys[1]].updated = now();
    if (keys[0] === 'reviews' && keys[1] && keys[2] === 'status') m.reviews[keys[1]].date = now().slice(0, 10);
    const errs = validate(m);
    if (errs.length) { console.error('refusing to write, result invalid:\n' + errs.join('\n')); process.exit(1); }
    saveManifest(filmDir, m); console.log(`set ${path} = ${JSON.stringify(v)}`);
  } else if (cmd === 'validate') {
    const m = loadManifest(filmDir), errs = validate(m);
    if (errs.length) { console.error(errs.join('\n')); console.error(`${errs.length} problem(s)`); process.exit(1); }
    console.log('manifest valid');
  } else { console.error(`unknown command ${cmd}`); process.exit(2); }
} catch (e) { console.error(e.message); process.exit(2); }
