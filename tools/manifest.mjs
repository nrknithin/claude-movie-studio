#!/usr/bin/env node
// production-manifest.json CLI (zero deps).
//   node tools/manifest.mjs init <film> [--format short|micro|feature|tv-episode|tv-pilot] [--cuts full,reels] [--langs en,ml]   (--cuts records cuts[]; later: set <film> cuts '[{"id":"full","aspect":"16:9"},{"id":"reels","aspect":"9:16"}]'; --langs: language versions, first = primary; later: set <film> languages '["en","ml"]')   create right after story-init (plot in_progress when story.md exists, other stages todo); an existing manifest is left untouched (exit 0, "unchanged")
//   node tools/manifest.mjs sync <film>            pull shots/sets from direction/ (skipped while it does not exist), detect glb + clips, recompute hashes, mark stale
//   node tools/manifest.mjs status <film>          stage/review/shot table + next action
//   node tools/manifest.mjs set <film> <path> <value>   e.g. stages.shots.status done | reviews.director.status approved |
//                                                   timeline.items[1].transition '{"type":"dissolve","frames":24}'
//   node tools/manifest.mjs validate <film>        schema + cross-file checks (exit 0 ok, 1 problems, 2 usage)
//   node tools/manifest.mjs reset <film> --from <stage>   stage + all later stages -> todo, their gates -> pending (stage: plot|screenplay|preproduction|shots|voices|sound|edit|final; unknown = exit 2)
//   node tools/manifest.mjs report <film> [--json]  read-only end-of-run report (stages, gates, outputs with duration/size, failures, overruns, tts_calls, items not done, resume hint)
// set refuses stages.<s>.status in_progress|done while an earlier stage is not done (stage-order guard).
// Writes are atomic (temp + rename). Value is parsed as JSON, else kept as a string.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename, join, resolve } from 'node:path';
import { cutsFromList } from './lib/cuts.mjs';
import { LANG_CODE, langFountain, languagesOf, otherLanguages } from './lib/lang.mjs';
import { pending } from './lib/canon.mjs';
import { ADVANCING, REVIEWS, STAGES, canAdvance, defaultManifest, glbFor, loadManifest, loadSchema, manifestPath, modeSize, now, saveManifest, syncManifest, validateSchema } from './lib/manifest_lib.mjs';

const [cmd, filmArg, ...rest] = process.argv.slice(2);
const COMMANDS = ['init', 'sync', 'status', 'set', 'validate', 'reset', 'report'];
if (!cmd || !filmArg || !COMMANDS.includes(cmd)) {
  console.error(`usage: node tools/manifest.mjs <command> <films/title> [args]
commands:
  init <film> [--format short|micro|feature|tv-episode|tv-pilot] [--cuts full,reels] [--langs en,ml]
  sync <film>
  status <film>
  set <film> <path> <value>
  validate <film>
  reset <film> --from <stage>
  report <film> [--json]`);
  process.exit(2);
}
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
      for (const [cid, modes] of Object.entries(s.cut_clips || {})) for (const [mode, c] of Object.entries(modes || {})) if (!existsSync(join(filmDir, c.path))) errs.push(`shot ${s.id} ${cid} ${mode} clip missing: ${c.path}`);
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
  // referenced files must exist (null/empty skipped)
  const need = (where, p) => { if (typeof p === 'string' && p && !existsSync(join(filmDir, p))) errs.push(`${where}: file missing: ${p}`); };
  for (const k of ['draft', 'final']) need(`outputs.${k}`, m.outputs?.[k]);
  for (const k of ['reels', 'reels_draft']) for (const r of m.outputs?.[k] || []) need(`outputs.${k} part ${r.part}`, r.file);
  for (const [cid, list] of Object.entries(au.cut_mixes || {})) for (const r of list || []) need(`audio.cut_mixes.${cid} part ${r.part}`, r.file);
  // every listed cut is produced: the final stage is not done while the reels cut has no (or too few) final parts
  const reels = (m.cuts || []).find((c) => c.id === 'reels');
  if (reels && m.stages?.final?.status === 'done' && (m.outputs?.reels || []).length < (reels.parts || 1)) errs.push(`stages.final is done but the reels cut has ${(m.outputs?.reels || []).length} of ${reels.parts || '?'} final part(s) in outputs.reels (run compose --final --cut reels)`);
  // language versions (tools/lib/lang.mjs): languages[0] is the primary; every other language has its own lines, mix and outputs
  const langs = languagesOf(m);
  if (new Set(langs).size !== langs.length) errs.push(`languages: duplicate code in [${langs.join(', ')}]`);
  for (const c of langs) if (!LANG_CODE.test(c) || c === 'all') errs.push(`languages: "${c}" is not a language code (en, ml, pt-BR)`);
  for (const [where, o] of [['audio.languages', au.languages], ['outputs.languages', m.outputs?.languages]]) for (const c of Object.keys(o || {}))
    if (!(where === 'outputs.languages' ? langs : langs.slice(1)).includes(c)) errs.push(`${where}.${c}: "${c}" is not ${where === 'outputs.languages' ? 'in languages[]' : 'a non-primary language of languages[]'}`);
  for (const [c, la] of Object.entries(au.languages || {})) {
    for (const a of la.dialogue || []) if (a.file && !existsSync(join(filmDir, a.file))) errs.push(`audio.languages.${c}.dialogue: ${a.file} missing`);
    if (la.mix_hash) need(`audio.languages.${c}.mix`, la.mix);
  }
  for (const [c, o] of Object.entries(m.outputs?.languages || {})) for (const k of ['draft', 'final']) need(`outputs.languages.${c}.${k}`, o?.[k]);
  for (const c of otherLanguages(m)) {
    if (m.stages?.voices?.status === 'done') {
      if (!existsSync(langFountain(filmDir, c))) errs.push(`language ${c}: stages.voices is done but screenplay/${basename(filmDir)}.${c}.fountain is missing (adding a language to a finished film: node tools/manifest.mjs reset <film> --from voices first)`);
      else if (au.languages?.[c]?.status !== 'done') errs.push(`language ${c}: stages.voices is done but audio.languages.${c}.status is ${au.languages?.[c]?.status ?? 'unset'} (reset --from voices, then generate the ${c} lines)`);
    }
  }
  if (langs.length > 1 && m.stages?.final?.status === 'done') for (const c of langs) if (!m.outputs?.languages?.[c]?.final) errs.push(`language ${c}: stages.final is done but outputs.languages.${c}.final is not set (node tools/compose.mjs <film> --final --lang all)`);
  for (const [k, p] of Object.entries(m.story || {})) need(`story.${k}`, p);
  for (const [k, p] of Object.entries(m.direction || {})) need(`direction.${k}`, p);
  for (const st of STAGES) for (const p of m.stages?.[st]?.outputs || []) need(`stages.${st}.outputs`, p);
  // stage order
  for (const st of STAGES) if (ADVANCING.includes(m.stages?.[st]?.status)) {
    const b = canAdvance(m, st);
    if (b) errs.push(`stage order: ${st} is ${m.stages[st].status} but earlier stage ${b} is ${m.stages[b].status}`);
  }
  // scenes complete once preproduction is done
  if (m.stages?.preproduction?.status === 'done') for (const sc of m.scenes || []) {
    if (!sc.set) errs.push(`scene ${sc.number}: set is null (preproduction is done)`);
    if (!sc.time_of_day) errs.push(`scene ${sc.number}: time_of_day missing (preproduction is done)`);
  }
  // the sound stage cannot be done while a cue is still needed
  if (m.stages?.sound?.status === 'done') for (const k of ['ambience', 'sfx', 'music']) for (const a of au[k] || []) if (a.status === 'needed') errs.push(`stages.sound is done but audio.${k} "${a.label ?? '?'}" is still needed`);
  // licence fields on done audio items
  for (const k of ['ambience', 'sfx', 'music']) for (const a of au[k] || []) if (a.status === 'done')
    for (const f of ['source', 'source_url', 'licence', 'licence_url', 'credit']) if (typeof a[f] !== 'string' || !a[f].trim()) errs.push(`audio.${k} "${a.label ?? a.file}": done item lacks ${f}`);
  // frame-synced effects (tools/lib/sfx_sync.mjs): `event` needs its shot and a frame that exists
  for (const a of au.sfx || []) if (a.event != null) {
    const w = `audio.sfx "${a.label ?? a.file}"`, sh = (m.shots || []).find((s) => s.id === a.shot);
    if (!a.shot) errs.push(`${w}: event "${a.event}" needs a shot`);
    else if (!sh) { if ((m.shots || []).length) errs.push(`${w}: shot ${a.shot} is not in the manifest`); }
    else if (a.event !== 'start' && !Number.isInteger(sh.events?.[a.event])) errs.push(`${w}: shot ${a.shot} has no event "${a.event}" (shots.json events: ${Object.keys(sh.events || {}).join(', ') || 'none'})`);
    if (a.align != null && !['attack', 'peak', 'start'].includes(a.align)) errs.push(`${w}: align must be attack|peak|start`);
  }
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
  if (m.canon) {
    const items = pending(filmDir, m);
    console.log('Canon revision', m.canon.revision, 'impact', m.canon.impact.map(x => x.id).join(', ') || 'none');
    for (const item of items)
      console.log('  pending', item.path || [item.shot, item.cue, item.language, item.reason].join(' · '));
  }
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
  if (m.cuts?.length) console.log('CUTS: ' + m.cuts.map((c) => `${c.id} ${c.aspect}${c.parts ? ` (${c.parts} parts)` : ''}`).join('  ') + ((m.outputs.reels || []).length ? '\nREELS: ' + m.outputs.reels.map((r) => r.file).join('  ') : ''));
  if (languagesOf(m).length) console.log('LANGUAGES: ' + languagesOf(m).map((c, i) => `${c}${i ? '' : ' (primary)'} draft=${m.outputs.languages?.[c]?.draft || '-'} final=${m.outputs.languages?.[c]?.final || '-'}`).join('  |  '));
  console.log('NEXT: ' + next(m));
}
function next(m) {
  const t = `films/${basename(filmDir)}`;
  for (const g of REVIEWS) if (m.reviews[g].status === 'changes_requested') return `address ${g} review changes (${m.reviews[g].note || 'see note'}), then re-request approval`;
  const first = STAGES.find((s) => m.stages[s].status !== 'done');
  if (!first) return 'all stages done';
  const todo = m.shots.filter((s) => (!s.cuts || s.cuts.includes('full')) && s.clips?.draft?.status !== 'rendered');
  const hint = todo.length ? `node tools/render.mjs ${t} --draft  (needs: ${todo.map((x) => x.id + ':' + x.status).join(', ')})` : `node tools/compose.mjs ${t} --draft`;
  if (first === 'shots') return hint;
  if (first === 'edit') return `node tools/compose.mjs ${t} --draft`;
  return `first non-done stage: ${first} (${m.stages[first].status}); shots: ${hint}`;
}

function fileInfo(p) {
  if (!p) return null;
  const f = join(filmDir, p), o = { path: p, exists: existsSync(f), size: null, duration: null };
  if (!o.exists) return o;
  o.size = statSync(f).size;
  const pr = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' });
  const d = pr.status === 0 ? parseFloat(pr.stdout) : NaN;
  o.duration = Number.isFinite(d) ? +d.toFixed(2) : null;
  return o;
}
function report(m) {
  const name = basename(filmDir), notDone = [];
  const stages = Object.fromEntries(STAGES.map((s) => [s, { status: m.stages[s].status, note: m.stages[s].note || '' }]));
  for (const s of STAGES) if (stages[s].status !== 'done') notDone.push(`stage ${s} (${stages[s].status})`);
  for (const s of m.shots) if (s.status !== 'rendered') notDone.push(`shot ${s.id} (${s.status})`);
  for (const k of ['dialogue', 'ambience', 'sfx', 'music']) for (const a of m.audio?.[k] || []) if (!['done', 'ok'].includes(a.status)) notDone.push(`audio.${k} ${a.label ?? a.cue + ': ' + a.line} (${a.status})`);
  return { title: m.title, film: name, stages, gates: Object.fromEntries(REVIEWS.map((g) => [g, { status: m.reviews[g].status, date: m.reviews[g].date }])),
    outputs: { draft: fileInfo(m.outputs?.draft), final: fileInfo(m.outputs?.final), ...(m.cuts?.length ? { reels: (m.outputs?.reels || []).map((r) => ({ part: r.part, captions: r.captions ?? null, ...fileInfo(r.file) })) } : {}) },
    ...(m.cuts?.length ? { cuts: m.cuts } : {}),
    ...(m.qc?.files ? { qc: { status: m.qc.status, files: Object.entries(m.qc.files).map(([f, v]) => ({ file: f, status: v.status, errors: v.errors, warnings: v.warnings })) } } : {}),   // add-final-file-check
    failed: { stages: STAGES.filter((s) => m.stages[s].status === 'failed').map((s) => ({ stage: s, note: m.stages[s].note || '' })),
      shots: m.shots.filter((s) => s.status === 'failed' || s.error).map((s) => ({ shot: s.id, status: s.status, error: s.error || null })) },
    overrun: (m.audio?.dialogue || []).filter((d) => d.status === 'overrun').map((d) => ({ shot: d.shot, cue: d.cue, line: d.line })),
    tts_calls: m.audio?.tts_calls ?? 0, not_done: notDone, resume: STAGES.some((s) => m.stages[s].status !== 'done') ? `/film --resume ${name}` : null };
}
function printReport(r) {
  console.log(`REPORT ${r.title} (${r.film})\nSTAGES`);
  for (const [s, v] of Object.entries(r.stages)) console.log(`  ${s.padEnd(14)}${v.status.padEnd(12)}${v.note}`);
  console.log('GATES: ' + Object.entries(r.gates).map(([g, v]) => `${g}=${v.status}`).join('  '));
  for (const k of ['draft', 'final']) { const o = r.outputs[k]; console.log(`OUTPUT ${k}: ` + (!o ? '-' : !o.exists ? `${o.path} (missing)` : `${o.path}  duration: ${o.duration ?? 'unknown'}${o.duration != null ? ' s' : ''}  size: ${o.size} bytes`)); }
  if (r.cuts) console.log('CUTS: ' + r.cuts.map((c) => `${c.id} ${c.aspect}${c.parts ? ` (${c.parts} parts)` : ''}`).join('  '));
  for (const o of r.outputs.reels || []) console.log(`OUTPUT reels part ${o.part}: ` + (!o.exists ? `${o.path} (missing)` : `${o.path}  duration: ${o.duration ?? 'unknown'}${o.duration != null ? ' s' : ''}  size: ${o.size} bytes${o.captions != null ? `  captions: ${o.captions} line(s)` : ''}`));
  if (r.qc) console.log('DELIVERED-FILE CHECK ' + r.qc.status + ': ' + r.qc.files.map((x) => `${x.file} ${x.status} (${x.errors} error, ${x.warnings} warn)`).join(' | '));   // add-final-file-check
  if (r.failed.stages.length || r.failed.shots.length) console.log('FAILED: ' + [...r.failed.stages.map((x) => `stage ${x.stage}: ${x.note}`), ...r.failed.shots.map((x) => `shot ${x.shot}: ${x.error || x.status}`)].join(' | '));
  if (r.overrun.length) console.log('OVERRUN: ' + r.overrun.map((d) => `${d.shot} ${d.cue}: ${d.line}`).join(' | '));
  console.log(`TTS calls: ${r.tts_calls}`);
  console.log('NOT DONE: ' + (r.not_done.length ? r.not_done.join(', ') : 'none'));
  if (r.resume) console.log(`RESUME: ${r.resume}`);
}

try {
  if (cmd === 'init') {
    if (existsSync(manifestPath(filmDir))) { console.log(`manifest exists; unchanged (run sync to reconcile): ${manifestPath(filmDir)}`); process.exit(0); }
    const fi = rest.indexOf('--format'), FORMATS = ['short', 'micro', 'feature', 'tv-episode', 'tv-pilot'];
    const format = fi >= 0 ? rest[fi + 1] : 'short';
    if (!FORMATS.includes(format)) { console.error(`--format must be one of: ${FORMATS.join(', ')}`); process.exit(2); }
    // works on a fresh story-init project (no direction/ yet): empty shots/sets/scenes, title from story.md frontmatter or the folder name
    const sf = join(filmDir, 'direction', 'shots.json');
    const m = defaultManifest(filmDir, existsSync(sf) ? JSON.parse(readFileSync(sf, 'utf8')) : {});
    m.format = format;
    const ci = rest.indexOf('--cuts');
    if (ci >= 0) { try { m.cuts = cutsFromList(rest[ci + 1] || ''); } catch (e) { console.error(e.message); process.exit(2); } }
    const li = rest.indexOf('--langs');
    if (li >= 0) {
      const langs = String(rest[li + 1] || '').split(',').map((x) => x.trim()).filter(Boolean);
      if (!langs.length || langs.some((c) => !LANG_CODE.test(c) || c === 'all') || new Set(langs).size !== langs.length) { console.error('--langs needs comma-separated language codes without repeats, primary first (e.g. en,ml)'); process.exit(2); }
      m.languages = langs;
    }
    if (existsSync(join(filmDir, 'story.md'))) m.stages.plot.status = 'in_progress';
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
    if (keys[0] === 'canon') throw Error('use tools/story.mjs for canon');
    if (m.canon && (keys[0] === 'stages' && v === 'done' || keys[0] === 'reviews' && v === 'approved')) {
      const stages = {still:'shots', clip:'shots', voice:'voices', sound:'sound', edit:'edit', final:'final'};
      const target = {director:'shots', final_cut:'edit'}[keys[1]] || keys[1];
      if (pending(filmDir,m).some(item => STAGES.indexOf(stages[item.kind] || 'voices') <= STAGES.indexOf(target)))
        throw Error('pending canon review for ' + target);
    }
    if (keys[0] === 'stages' && STAGES.includes(keys[1]) && keys[2] === 'status' && ADVANCING.includes(v)) {
      const b = canAdvance(m, keys[1]);
      if (b) { console.error(`refusing to write: stage ${keys[1]} cannot be ${v}: earlier stage ${b} is ${m.stages[b].status}`); process.exit(1); }
    }
    if (keys[0] === 'stages' && keys[1]) m.stages[keys[1]].updated = now();
    if (keys[0] === 'reviews' && keys[1] && keys[2] === 'status') m.reviews[keys[1]].date = now().slice(0, 10);
    const errs = validate(m);
    if (errs.length) { console.error('refusing to write, result invalid:\n' + errs.join('\n')); process.exit(1); }
    saveManifest(filmDir, m); console.log(`set ${path} = ${JSON.stringify(v)}`);
  } else if (cmd === 'reset') {
    const fi = rest.indexOf('--from'), from = fi >= 0 ? rest[fi + 1] : undefined;
    if (!STAGES.includes(from)) { console.error(`unknown or missing stage "${from ?? ''}"; --from must be one of: ${STAGES.join(', ')}`); process.exit(2); }
    const m = loadManifest(filmDir), GATE = { plot: 'plot', screenplay: 'screenplay', shots: 'director', edit: 'final_cut' };
    for (const st of STAGES.slice(STAGES.indexOf(from))) {
      m.stages[st] = { ...m.stages[st], status: 'todo', note: `reset --from ${from}`, updated: now() };
      if (GATE[st]) m.reviews[GATE[st]] = { ...m.reviews[GATE[st]], status: 'pending', date: null };
    }
    const errs = validate(m);
    if (errs.length) { console.error('refusing to write, result invalid:\n' + errs.join('\n')); process.exit(1); }
    saveManifest(filmDir, m);
    console.log(`reset from ${from}: ${STAGES.slice(STAGES.indexOf(from)).join(', ')} -> todo`);
  } else if (cmd === 'report') {
    const r = report(loadManifest(filmDir));
    if (rest.includes('--json')) console.log(JSON.stringify(r, null, 2)); else printReport(r);
  } else if (cmd === 'validate') {
    const m = loadManifest(filmDir), errs = validate(m);
    if (errs.length) { console.error(errs.join('\n')); console.error(`${errs.length} problem(s)`); process.exit(1); }
    console.log('manifest valid');
  } else { console.error(`unknown command ${cmd}`); process.exit(2); }
} catch (e) { console.error(e.message); process.exit(2); }
