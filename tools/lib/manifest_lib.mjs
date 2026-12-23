// Shared manifest helpers for tools/manifest.mjs, tools/render.mjs, tools/compose.mjs. Zero dependencies.
import { active, current, guard, reconcile } from './canon.mjs';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setRig } from './sets_lib.mjs';
import { charInputs, charNames } from './characters.mjs';
import { cutClipHash, inCut, loadCutPlan, shotCuts, usesCuts } from './cuts.mjs';
import { lutFile, readLook } from './look.mjs';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const MODES = ['draft', 'final'];
export const STAGES = ['plot', 'screenplay', 'preproduction', 'shots', 'voices', 'sound', 'edit', 'final'];
export const REVIEWS = ['plot', 'screenplay', 'director', 'final_cut'];
export const now = () => new Date().toISOString();
export const sha = (s) => createHash('sha256').update(s).digest('hex');
const stable = (v) => Array.isArray(v) ? `[${v.map(stable).join(',')}]`
  : v && typeof v === 'object' ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${stable(v[k])}`).join(',')}}` : JSON.stringify(v);
export const hashOf = (v) => sha(stable(v)).slice(0, 16);
export const fileHash = (f) => sha(readFileSync(f)).slice(0, 16);
export const rel = (filmDir, p) => p.replace(filmDir, '').replace(/\\/g, '/').replace(/^\/+/, '');
const readJson = (f) => JSON.parse(readFileSync(f, 'utf8'));
const even = (n) => Math.max(2, Math.round(n / 2) * 2);
export const modeSize = (m, mode) => mode === 'draft' ? [even(m.width / 2), even(m.height / 2)] : [m.width, m.height];
export const manifestPath = (filmDir) => join(filmDir, 'production-manifest.json');
export const playerVersion = () => sha(readFileSync(join(ROOT, 'render', 'player.mjs')) + '|' + readFileSync(join(ROOT, 'render', 'player.html'))).slice(0, 12);

export function loadManifest(filmDir) {
  const f = manifestPath(filmDir);
  if (!existsSync(f)) throw new Error(`no manifest: run  node tools/manifest.mjs init ${filmDir}`);
  const m = readJson(f);
  guard(filmDir,m);
  return m;
}
// atomic: write temp in the same folder, then rename over the target
export function saveManifest(filmDir, m) {
  guard(filmDir,m);
  m.updated = now();
  const f = manifestPath(filmDir), tmp = `${f}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(m, null, 2) + '\n');
  renameSync(tmp, f);
}
// Stage-order guard: returns the nearest earlier stage that is not 'done' (null when the stage may advance).
export function canAdvance(m, stage) {
  for (let i = STAGES.indexOf(stage) - 1; i >= 0; i--) if (m.stages?.[STAGES[i]]?.status !== 'done') return STAGES[i];
  return null;
}
export const ADVANCING = ['in_progress', 'done'];
// Applies the patch; a status change to in_progress/done is skipped (with a notice) while an earlier stage is not done.
export function touchStage(m, name, patch) {
  const cur = m.stages[name] || { status: 'todo', outputs: [] };
  if (patch.status && ADVANCING.includes(patch.status)) {
    const blocker = canAdvance(m, name);
    if (blocker) {
      const { status, ...rest } = patch;
      console.log(`stage order: ${name} left ${cur.status} (earlier stage ${blocker} is ${m.stages[blocker]?.status})`);
      patch = rest;
    }
  }
  m.stages[name] = { ...cur, ...patch, updated: now() };
}

// ---- inputs hash ----------------------------------------------------------------------------------------------
// RECIPE (three renderer)
//   inputs_hash = H({ shot: shots.json shot WITHOUT 'status' and WITHOUT 'dialogue',
//                     glb: hash of its set's export/<set>.glb (or 'none'),
//                     look, look_params, seed (film level), fps, width, height, player: playerVersion(),
//                     rig: the set's sets.json { lights, animations } (key present only when the set lists any),
//                     lookj: direction/look.json film level + this shot's scenes.<n> override + hash of every LUT file they name (null without look.json),
//                     env: the set's sets.json hdri, its file hash, hdri_intensity, hdri_rotation_deg, hdri_background (null without an hdri) })
//   `events` (named frames for frame-synced sound effects, tools/lib/sfx_sync.mjs) is left out as well: it is sound timing, not picture.
//   The cut fields 'cuts', 'subject' and 'loop' (tools/lib/cuts.mjs) are left out too: tagging a finished film's shots for
//   another cut never stales a full-cut clip. What a cut adds (id, aspect, size, camera rule) is in the cut clip hash (cutClipHash),
//   which is built on inputs_hash, so a look.json, LUT or HDRI change stales the cut's clips as well.
//   Dialogue text/timing/direction only matter for the debug burn-in, so they are NOT in inputs_hash: running the voices stage
//   (or editing a line) never stales a normal clip. 'status' is workflow state, not render input.
//   clip hash   = H({ i: inputs_hash, mode, size: pixel size of the mode, variant, dlg })
//     variant   = '' for a normal render, else '+'-joined subset of 'debug','fallback' (render.mjs --debug / --fallback), so burn-in or
//                 placeholder clips are never treated as up to date for a normal render (and vice versa); the variant is stored on the clip record.
//     dlg       = dialogueHash(shot) when variant includes 'debug' (the burn-in shows the line), else null.
// Blender hero shots: inputs_hash = H({hero: signature of the complete render/hero/<shot>/ frame set (null if incomplete), shot: [start,end]});
//   clip hash = the same clipHash rule with variant ''.
//   Shots with character model entries (characters[] objects, tools/lib/characters.mjs) add
//                     chars: per entry { name, glb: hash of export/characters/<slug>.glb, clips: { <clip>: file hash },
//                                        lip: hash of the direction/lipsync.json envelope of its line (or null) }
//   so a new model, a changed motion clip or a new voice take of a speaking character stales the clip. Shots without such
//   entries hash exactly as before.
// extra: { lookj, env, chars, rig } (lookInputs, envInputs, charInputs, setRig; rig = the set's sets.json { lights, animations }, key present only when the set lists any)
export function shotInputsHash(shot, film, glbHash, pv, extra = {}) {
  const { status, dialogue, cuts, subject, loop, events, ...shotJson } = shot;
  return hashOf({ shot: shotJson, glb: glbHash || 'none', look: film.look || null, look_params: film.look_params || null,
    seed: film.seed ?? null, fps: film.fps, w: film.width, h: film.height, player: pv, lookj: extra.lookj ?? null, env: extra.env ?? null,
    ...(extra.chars ? { chars: extra.chars } : {}), ...(extra.rig ? { rig: extra.rig } : {}) });
}
const hashIf = (f) => (existsSync(f) ? fileHash(f) : 'missing');
// look.json part of a shot's inputs (film level, the shot's scene override, LUT file hashes)
export function lookInputs(filmDir, look, sceneNumber) {
  if (!look) return null;
  const scene = look.scenes?.[String(sceneNumber)] ?? null;
  const luts = Object.fromEntries([look.film?.grade?.lut, scene?.grade?.lut].filter(Boolean).map((l) => [l, hashIf(lutFile(filmDir, l))]));
  return { film: look.film ?? null, scene, luts };
}
// sets.json hdri part of a shot's inputs
export function envInputs(filmDir, setEntry) {
  if (!setEntry?.hdri) return null;
  return { hdri: setEntry.hdri, hash: hashIf(join(filmDir, setEntry.hdri)), intensity: setEntry.hdri_intensity ?? null, rotation: setEntry.hdri_rotation_deg ?? null, background: setEntry.hdri_background ?? null };
}
export const dialogueHash = (shot) => hashOf((shot.dialogue || []).map((d) => [d.cue, d.line, d.start, d.end]));
export const variantOf = ({ debug, fallback } = {}) => [debug && 'debug', fallback && 'fallback'].filter(Boolean).join('+');
export const clipHash = (inputsHash, mode, m, variant = '', dlg = null) =>
  hashOf({ i: inputsHash, mode, size: modeSize(m, mode), variant: variant || '', dlg: variant.includes('debug') ? dlg : null });
export function storyTitle(filmDir) {
  const f = join(filmDir, 'story.md');
  if (!existsSync(f)) return null;
  const fm = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/.exec(readFileSync(f, 'utf8'));
  const t = fm && /^title:\s*(.+)$/m.exec(fm[1]);
  return t ? t[1].trim().replace(/^["']|["']$/g, '') : null;
}

export function glbFor(filmDir, setSlug) {
  const f = join(filmDir, 'export', `${setSlug}.glb`);
  return existsSync(f) ? f : null;
}
// Blender hero frames: render/hero/<shot>/ holds PNGs named by ABSOLUTE frame number, zero-padded to 4-6 digits (Blender's
// "####" gives 0096.png; the shim writes 000096.png). Only frames start..end-1 count. Returns null when the folder has no
// such PNG, else { dir, pattern ("%0Nd.png"), digits, frames: [names], missing: [frame numbers], sig (null unless complete) }.
// mp4 files are not adopted (their completeness cannot be checked).
export function heroInfo(filmDir, shotId, start, end) {
  const d = join(filmDir, 'render', 'hero', shotId);
  if (!existsSync(d)) return null;
  const pngs = readdirSync(d).filter((f) => /^\d{4,6}\.png$/.test(f));
  if (!pngs.length) return null;
  const want = []; for (let f = start; f < end; f++) want.push(f);
  let best = null;
  const have = new Set(pngs);
  for (const digits of [4, 5, 6]) {
    const names = want.map((f) => String(f).padStart(digits, '0') + '.png');
    const missing = want.filter((f, i) => !have.has(names[i]));
    if (!best || missing.length < best.missing.length) best = { digits, names, missing };
  }
  const sig = best.missing.length ? null
    : hashOf(best.names.map((f) => { const s = statSync(join(d, f)); return [f, s.size, Math.round(s.mtimeMs)]; }));
  return { dir: d, pattern: `%0${best.digits}d.png`, digits: best.digits, frames: best.missing.length ? [] : best.names, missing: best.missing, sig };
}

export function clipPath(filmDir, mode, shotId) { return join(filmDir, 'render', 'clips', mode, `${shotId}.mp4`); }

// ---- build / refresh from direction files ---------------------------------------------------------------------
export function defaultManifest(filmDir, film) {
  const stages = {}; for (const s of STAGES) stages[s] = { status: 'todo', updated: now(), outputs: [], note: '' };
  const reviews = {}; for (const r of REVIEWS) reviews[r] = { status: 'pending', date: null, note: '' };
  return { version: 1, title: film.title || storyTitle(filmDir) || basename(filmDir), format: 'short', fps: film.fps || 24, width: film.width || 1920, height: film.height || 1080,
    created: now(), updated: now(), stages, reviews,
    story: { story_md: existsSync(join(filmDir, 'story.md')) ? 'story.md' : null, screenplay: null, plot_check: null },
    scenes: [],
    direction: Object.fromEntries([['director_card', 'director-card.md'], ['shots_json', 'shots.json'], ['sets_json', 'sets.json']].map(([k, n]) => [k, existsSync(join(filmDir, 'direction', n)) ? `direction/${n}` : null])),
    sets: {}, shots: [], cast_voices: {},
    audio: { dialogue: [], ambience: [], sfx: [], music: [], mix: 'audio/mix.wav', status: 'todo' },
    timeline: { compositor: 'hyperframes', items: [], titles: [], audio_tracks: [] }, outputs: { draft: null, final: null } };
}

// One manifest sets.<slug> record per slug (falsy slugs ignored), status from the files on disk: exported (glb) > built (blend) > planned.
// A failed set stays failed until export/<set>.glb exists with a hash different from the recorded one.
function syncSets(filmDir, m, slugList) {
  const sets = {};
  for (const slug of new Set(slugList.filter(Boolean))) {
    const old = m.sets?.[slug] || {}, glb = glbFor(filmDir, slug), blend = join(filmDir, 'blender', `${slug}.blend`);
    sets[slug] = { blend: existsSync(blend) ? `blender/${slug}.blend` : (old.blend ?? null), glb: glb ? `export/${slug}.glb` : null,
      status: glb ? 'exported' : (old.status === 'failed' ? 'failed' : existsSync(blend) ? 'built' : 'planned'),
      hash: glb ? fileHash(glb) : null };
    if (old.status === 'failed' && (!glb || sets[slug].hash === old.hash)) { sets[slug].status = 'failed'; sets[slug].hash = old.hash ?? null; }
  }
  return sets;
}

// Pulls shots/sets from direction/*.json, detects glb/clips, recomputes hashes, marks stale. Mutates and returns m.
export function syncManifest(filmDir, m) {
  const shotsFile = join(filmDir, 'direction', 'shots.json'), setsFile = join(filmDir, 'direction', 'sets.json');
  const hasShots = existsSync(shotsFile);
  const film = hasShots ? readJson(shotsFile) : null;
  if (!m.canon && !existsSync(manifestPath(filmDir)) && existsSync(join(filmDir,active))) {
    const c=current(filmDir);
    reconcile(m,c,{});
  }
  const checked = guard(filmDir,m);
  if (checked) reconcile(m,checked.c,checked.deps);
  const setsJson = existsSync(setsFile) ? readJson(setsFile).sets || {} : {};
  if (film) Object.assign(m, { title: film.title || m.title, fps: film.fps, width: film.width, height: film.height });
  const pv = playerVersion();
  const lookJ = readLook(filmDir);
  m.story ||= { story_md: null, screenplay: null, plot_check: null };
  if (!m.story.story_md && existsSync(join(filmDir, 'story.md'))) m.story.story_md = 'story.md';
  m.direction ||= {};
  for (const [k, n] of [['director_card', 'director-card.md'], ['shots_json', 'shots.json'], ['sets_json', 'sets.json']]) if (!m.direction[k] && existsSync(join(filmDir, 'direction', n))) m.direction[k] = `direction/${n}`;
  if (!m.story.plot_check && existsSync(join(filmDir, 'plot', 'plot-check.md'))) m.story.plot_check = 'plot/plot-check.md';

  // story
  const sp = join(filmDir, 'screenplay');
  if (existsSync(sp)) {
    const all = readdirSync(sp).filter((f) => f.endsWith('.fountain'));
    // the film's own <id>.fountain first: language versions (<id>.<lang>.fountain) sit in the same folder
    const own = `${basename(filmDir)}.fountain`;
    const full = all.includes(own) ? own : all.find((f) => !/^seq-/.test(f));
    if (full && !m.story.screenplay) m.story.screenplay = `screenplay/${full}`;
  }
  // stage statuses: sync only fills gaps (todo -> in_progress on evidence of work, order permitting); it never sets done and never touches done/failed
  const early = (name, outputs) => { if (m.stages[name].status === 'todo' && !canAdvance(m, name)) touchStage(m, name, { status: 'in_progress', outputs }); };
  m.sets ||= {};
  if (!film) {      // before the shots stage: story/screenplay/direction bookkeeping and sets from sets.json; scenes[] (scene_plan) untouched
    m.audio ||= {}; m.audio.dialogue ||= []; m.audio.ambience ||= []; m.audio.sfx ||= []; m.audio.music ||= []; m.cast_voices ||= {};
    m.sets = syncSets(filmDir, m, [...Object.keys(setsJson), ...(m.scenes || []).map((s) => s.set)]);
    if (existsSync(setsFile)) early('preproduction', ['direction/sets.json', 'direction/director-card.md'].filter((f) => existsSync(join(filmDir, f))));
    return m;
  }
  // scenes: scene_plan.mjs owns scenes[] (from the screenplay); shots.json only fills gaps in existing records and adds
  // records for scene numbers the plan lacks. A planned scene is never dropped, even when no shot uses it yet.
  const byNum = new Map((m.scenes || []).map((s) => [s.number, { ...s }]));
  const nums = [...new Set(film.shots.map((s) => s.scene?.number).filter((n) => n != null))];
  for (const n of nums) {
    const sh = film.shots.filter((s) => s.scene?.number === n), o = byNum.get(n) || {};
    const slugline = o.slugline || sh[0].scene.slugline || '';
    const tod = /-\s*([A-Za-z ]+)\s*$/.exec(slugline)?.[1]?.trim().toLowerCase() || '';
    const uniq = (k) => [...new Set(sh.flatMap((s) => (k === 'characters' ? charNames(s) : s[k] || [])))];
    byNum.set(n, { number: n, slugline, set: o.set ?? sh[0].set ?? null, time_of_day: o.time_of_day || tod, renderer: o.renderer || 'three',
      assets: o.assets?.length ? o.assets : uniq('props'), characters: o.characters?.length ? o.characters : uniq('characters'), status: o.status || 'planned' });
  }
  m.scenes = [...byNum.values()].sort((a, b) => a.number - b.number);
  // dialogue lines from shots.json -> audio.dialogue (voices stage fills voice/file/status; existing entries kept)
  m.audio ||= {}; m.audio.dialogue ||= [];
  // start/end are ALWAYS refreshed from shots.json (frame/fps); file/voice/hash/dur/status/direction of existing entries are preserved.
  const key = (d) => `${d.shot}|${d.cue}|${d.line}`, have = new Map(m.audio.dialogue.map((d) => [key(d), d]));
  m.audio.dialogue = film.shots.flatMap((s) => (s.dialogue || []).map((d) => {
    const win = { start: +(((d.start ?? s.start)) / film.fps).toFixed(3), end: +(((d.end ?? s.end)) / film.fps).toFixed(3) };
    const o = have.get(key({ shot: s.id, cue: d.cue, line: d.line }));
    return o ? { ...o, ...win } : { shot: s.id, cue: d.cue, line: d.line, voice: m.cast_voices?.[d.cue]?.voice ?? null, file: null, ...win, status: 'todo' };
  }));
  m.cast_voices ||= {};
  m.audio.ambience ||= []; m.audio.sfx ||= []; m.audio.music ||= [];

  // sets
  const sets = m.sets = syncSets(filmDir, m, [...Object.keys(setsJson), ...m.scenes.map((s) => s.set), ...film.shots.map((s) => s.set)]);

  // shots
  const oldShots = new Map((m.shots || []).map((s) => [s.id, s]));
  const cutsOn = usesCuts(film), plan = cutsOn ? loadCutPlan(filmDir) : null;
  m.shots = film.shots.map((sh) => {
    const old = oldShots.get(sh.id) || {};
    // renderer: scenes[].renderer is the default; a per-shot value that differs from what the scene dictated at the last sync is an explicit override and stays
    const sceneR = m.scenes.find((x) => x.number === sh.scene?.number)?.renderer || 'three';
    const renderer = old.renderer && old.renderer !== (old.renderer_scene ?? 'three') ? old.renderer : sceneR;
    const hero = renderer === 'blender' ? heroInfo(filmDir, sh.id, sh.start, sh.end) : null;
    const rawInputs = renderer === 'blender' ? hashOf({ hero: hero?.sig || null, shot: [sh.start, sh.end] })
      : shotInputsHash(sh, film, sets[sh.set]?.hash, pv, { lookj: lookInputs(filmDir, lookJ, sh.scene?.number), env: envInputs(filmDir, setsJson[sh.set]), chars: charInputs(filmDir, sh), rig: setRig(setsJson[sh.set]) });
    const rules = m.canon?.dependencies[sh.id]?.picture;
    const inputs = rules?.length ? hashOf([rawInputs,rules]) : rawInputs;
    const rec = { id: sh.id, scene: sh.scene?.number ?? null, slugline: sh.scene?.slugline ?? '', set: sh.set ?? null,
      start: sh.start, end: sh.end, renderer, renderer_scene: sceneR, status: 'planned', inputs_hash: inputs, dialogue_hash: dialogueHash(sh), clips: {}, error: old.error ?? null,
      ...(sh.events ? { events: sh.events } : {}) };
    let anyOk = false, anyStale = false;
    for (const mode of MODES) {
      const o = old.clips?.[mode], f = clipPath(filmDir, mode, sh.id);
      const path = o?.path ? join(filmDir, o.path) : f;
      if (!o || !existsSync(path)) continue;
      const ok = o.hash === clipHash(inputs, mode, m, o.variant || '', rec.dialogue_hash);   // same rule for hero clips (variant '')
      rec.clips[mode] = { ...o, status: ok ? 'rendered' : 'stale' };
      ok ? (anyOk = true) : (anyStale = true);
    }
    // cuts (tools/lib/cuts.mjs): only films that tag shots carry these fields. Cut clips live in cut_clips.<cut>.<mode>.
    if (cutsOn) {
      rec.cuts = shotCuts(sh);
      for (const [cid, modes] of Object.entries(old.cut_clips || {})) {
        const cut = plan?.cuts?.find((c) => c.id === cid);
        for (const mode of MODES) {
          const o = modes?.[mode];
          if (!o || !existsSync(join(filmDir, o.path))) continue;
          const ok = !!cut && rec.cuts.includes(cid) && o.hash === cutClipHash(inputs, cut, mode, cut.cameras?.[sh.id] || null, o.variant || '', rec.dialogue_hash);
          ((rec.cut_clips ||= {})[cid] ||= {})[mode] = { ...o, status: ok ? 'rendered' : 'stale' };
          if (!rec.cuts.includes('full')) ok ? (anyOk = true) : (anyStale = true);   // a reel-only shot has no full-cut clip: its status follows its cut clips
        }
      }
    }
    rec.status = anyOk ? 'rendered' : rec.error ? 'failed' : anyStale ? 'stale' : (sets[sh.set]?.status === 'exported' ? 'built' : 'planned');
    if (anyOk) rec.error = null;
    return rec;
  });

  // timeline: keep user edits, add/remove items to match shots
  const oldItems = new Map((m.timeline.items || []).map((i) => [i.shot, i]));
  // (the timeline is the FULL cut: reel-only shots never enter it; the reel parts are in direction/cuts.json)
  const fullIds = cutsOn ? new Set(film.shots.filter((s) => inCut(s, 'full')).map((s) => s.id)) : null;
  m.timeline.items = m.shots.filter((s) => !fullIds || fullIds.has(s.id)).map((s) => {
    const o = oldItems.get(s.id), len = s.end - s.start;
    return o ? { ...o, in: Math.min(o.in ?? 0, len), out: Math.min(o.out ?? len, len) }
      : { shot: s.id, in: 0, out: len, transition: { type: 'cut', frames: 0 } };
  });

  if (existsSync(setsFile)) early('preproduction', ['direction/sets.json', 'direction/director-card.md'].filter((f) => existsSync(join(filmDir, f))));
  if (m.shots.some((s) => s.status === 'rendered' || s.status === 'stale')) early('shots', ['direction/shots.json']);
  if (m.outputs.final) early('final', [m.outputs.final]);
  if (m.stages.shots.status === 'done') {
    const bad = m.shots.filter((s) => s.status !== 'rendered');
    if (bad.length) console.log(`warning: stage shots is done but clips are stale or missing: ${bad.map((s) => s.id + ':' + s.status).join(', ')} (re-render)`);
  }
  return m;
}

// ---- minimal JSON Schema validator (subset: type, enum, const, required, properties, additionalProperties, items, $ref, minimum, pattern, oneOf) --
export function validateSchema(value, schema, root = schema, path = '$', errs = []) {
  if (schema.$ref) { const t = schema.$ref.replace(/^#\//, '').split('/').reduce((o, k) => o?.[k], root); return validateSchema(value, t, root, path, errs); }
  if (schema.oneOf) {
    const ok = schema.oneOf.some((s) => validateSchema(value, s, root, path, []).length === 0);
    if (!ok) errs.push(`${path}: matches none of oneOf`);
    return errs;
  }
  const ty = value === null ? 'null' : Array.isArray(value) ? 'array' : Number.isInteger(value) ? 'integer' : typeof value;
  if (schema.type) {
    const types = [].concat(schema.type);
    if (!types.some((t) => t === ty || (t === 'number' && ty === 'integer'))) { errs.push(`${path}: expected ${types.join('|')}, got ${ty}`); return errs; }
  }
  if (schema.enum && !schema.enum.includes(value)) errs.push(`${path}: ${JSON.stringify(value)} not in [${schema.enum.join(', ')}]`);
  if (schema.const !== undefined && value !== schema.const) errs.push(`${path}: must be ${JSON.stringify(schema.const)}`);
  if (typeof value === 'number' && schema.minimum !== undefined && value < schema.minimum) errs.push(`${path}: ${value} < minimum ${schema.minimum}`);
  if (typeof value === 'string' && schema.pattern && !new RegExp(schema.pattern).test(value)) errs.push(`${path}: does not match ${schema.pattern}`);
  if (ty === 'object') {
    for (const k of schema.required || []) if (!(k in value)) errs.push(`${path}: missing required "${k}"`);
    const props = schema.properties || {};
    for (const [k, v] of Object.entries(value)) {
      if (props[k]) validateSchema(v, props[k], root, `${path}.${k}`, errs);
      else if (schema.patternProperties) {
        const pk = Object.keys(schema.patternProperties).find((p) => new RegExp(p).test(k));
        if (pk) validateSchema(v, schema.patternProperties[pk], root, `${path}.${k}`, errs);
        else if (schema.additionalProperties === false) errs.push(`${path}: unexpected "${k}"`);
      } else if (schema.additionalProperties === false) errs.push(`${path}: unexpected "${k}"`);
      else if (schema.additionalProperties && typeof schema.additionalProperties === 'object') validateSchema(v, schema.additionalProperties, root, `${path}.${k}`, errs);
    }
  }
  if (ty === 'array' && schema.items) value.forEach((v, i) => validateSchema(v, schema.items, root, `${path}[${i}]`, errs));
  return errs;
}
export const loadSchema = () => readJson(join(ROOT, 'tools', 'manifest.schema.json'));
