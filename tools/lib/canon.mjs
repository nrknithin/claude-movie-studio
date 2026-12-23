import { cueName } from './screenplay.mjs';
import { createHash } from 'node:crypto';
import { openSync, closeSync, readSync, existsSync, lstatSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual as equal } from 'node:util';

// Rules are resolved from the active snapshot. Draft directories never feed production.
export const root = fileURLToPath(new URL('../../', import.meta.url));
export const domains =
  'story characters roles relationships worldbuilding timeline locations props costumes visual-style cinematography shots voices sound continuity'.split(
    ' ',
  );
export const hash = (data) =>
  createHash('sha256')
    .update(Buffer.isBuffer(data) ? data : JSON.stringify(data))
    .digest('hex');
export function requireThat(ok, msg) {
  if (!ok) throw Error('canon: ' + msg);
}
export const json = (value) => JSON.stringify(value, null, 2) + '\n';
export const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
export const active = 'openspec/active.json',
  journal = 'openspec/publishing.json',
  manifest = 'production-manifest.json';

export function filmRoot(path) {
  const dir = resolve(path);
  requireThat(
    dirname(dir) === resolve(root, 'films') && realpathSync(dir) === dir,
    'expected a real films/<title> directory',
  );
  return dir;
}
export function local(dir, name) {
  let file = dir;
  for (const part of name.split('/')) {
    requireThat(part && part !== '.' && part !== '..' && !/[\\:\0]/.test(part), 'invalid path ' + name);
    file = join(file, part);
    requireThat(!lstatSync(file, { throwIfNoEntry: false })?.isSymbolicLink(), 'symlink ' + name);
  }
  return file;
}
export function workspace(dir) {
  filmRoot(dir);
  const meta = read(local(dir, 'openspec/film.json'));
  requireThat(meta.title === basename(dir) && meta.id, 'wrong film root');
  requireThat(
    readFileSync(local(dir, 'openspec/config.yaml'), 'utf8') === 'schema: spec-driven\n',
    'unexpected creative configuration',
  );
  return meta;
}
export function current(dir, m) {
  const info = workspace(dir);
  requireThat(!existsSync(local(dir, journal)), 'publication interrupted, run recover');
  const c = read(local(dir, active)),
    { digest, ...rest } = c;
  requireThat(
    info.id === c.film &&
      hash(rest) === digest &&
      (!m || (m.canon?.digest === digest && m.canon.revision === c.revision)),
    'revision mismatch',
  );
  for (const [path, fp] of Object.entries({ ...c.specs, ...c.refs }))
    requireThat(hash(readFileSync(local(dir, path))) === fp, 'reference drift ' + path);
  verifyRegistry(dir, c);
  return c;
}

// A registry field can be checked without inferring meaning from prose.
export function verifyRegistry(dir, c, edits = {}) {
  for (const r of c.rules) {
    if (
      r.level !== 'locked' ||
      r.from != null ||
      r.until != null ||
      r.scene != null ||
      r.shot ||
      !['role', 'look', 'voice'].includes(r.property)
    )
      continue;
    if (!/^characters\/[^/]+\.md$/.test(r.source)) continue;
    const file = local(dir, r.source);
    const body = edits[r.source] ?? readFileSync(file, 'utf8');
    const observed = body.match(new RegExp('^' + r.property + ':[ \t]*(.+)$', 'm'))?.[1]?.trim();
    requireThat(observed === r.value, r.id + ' expected ' + r.value + ' proposed ' + observed + ' in ' + r.source);
  }
}
const token = (x) => typeof x === 'string' && x.trim() && !/[\r\n/\\]/.test(x) && !(x in Object.prototype);
const applies = (r, t) => t >= (r.from ?? -Infinity) && t < (r.until ?? Infinity);
function values(r, t, events) {
  if (r.level === 'flexible') return r.allowed;
  return [events.some((e) => e.rule === r.id && e.at <= t) ? r.then : r.value];
}
export function validateRules({ rules, events = [], times = {} }) {
  requireThat(
    Array.isArray(rules) && Array.isArray(events) && times && !Array.isArray(times) && typeof times === 'object',
    'invalid snapshot',
  );
  const ids = new Set();
  const fields = new Set(
    'id subject domain property source level value from until scene shot name language trigger then ref allowed'.split(
      ' ',
    ),
  );
  for (const r of rules) {
    requireThat(token(r.id) && !ids.has(r.id), 'duplicate or invalid rule ' + r.id);
    ids.add(r.id);
    requireThat(
      Object.keys(r).every((k) => fields.has(k)),
      'unknown rule field ' + r.id,
    );
    requireThat(
      domains.includes(r.domain) && token(r.subject) && token(r.property) && r.source?.trim(),
      'invalid fields ' + r.id,
    );
    requireThat(['locked', 'conditional', 'flexible'].includes(r.level), 'unknown level ' + r.id);
    requireThat(
      [r.from, r.until].every((x) => x === undefined || Number.isFinite(x)) &&
        (r.from ?? -Infinity) < (r.until ?? Infinity),
      'invalid scope ' + r.id,
    );
    for (const x of [r.shot, r.scene, r.language, r.name])
      requireThat(x === undefined || token(String(x)), 'invalid selector ' + r.id);
    requireThat(
      r.level === 'conditional' || (r.trigger === undefined && r.then === undefined),
      'trigger on non-conditional rule ' + r.id,
    );
    requireThat(r.level === 'flexible' || r.allowed === undefined, 'unexpected bounds ' + r.id);
    if (r.level === 'flexible') requireThat(Array.isArray(r.allowed) && r.allowed.length, 'missing bounds ' + r.id);
    else requireThat(r.value != null, 'missing value ' + r.id);
    if (r.level === 'conditional')
      requireThat(token(r.trigger) && r.then != null, 'missing trigger or outcome ' + r.id);
    if (r.language) requireThat(['voices', 'sound'].includes(r.domain), 'language scope requires an audio rule');
    if (r.ref !== undefined) requireThat(typeof r.ref === 'string' && r.ref.length, 'invalid reference');
  }
  for (const t of Object.values(times)) requireThat(Number.isFinite(t), 'invalid story time');
  for (const e of events) {
    const r = rules.find((x) => x.id === e.rule);
    requireThat(events.find((x) => x.rule === e.rule) === e, 'ambiguous transition ' + e.rule);
    requireThat(
      r?.level === 'conditional' &&
        r.trigger === e.trigger &&
        Number.isFinite(e.at) &&
        applies(r, e.at) &&
        e.evidence?.trim(),
      'unverified event ' + e.rule,
    );
  }
  for (const [i, a] of rules.entries())
    for (const b of rules.slice(i + 1)) {
      if (
        a.subject !== b.subject ||
        a.property !== b.property ||
        ['scene', 'shot', 'language'].some((k) => a[k] != null && b[k] != null && String(a[k]) !== String(b[k]))
      )
        continue;
      const start = Math.max(a.from ?? -Infinity, b.from ?? -Infinity);
      for (const t of [start, ...events.map((e) => e.at)])
        if (applies(a, t) && applies(b, t))
          requireThat(
            values(a, t, events).some((x) => values(b, t, events).some((y) => equal(x, y))),
            'conflicting rules ' + a.id + ' and ' + b.id,
          );
    }
}
// A cast-wide dialogue reference is distinct from a particular actor's voice.
const castLines = (r) => r.domain === 'voices' && r.subject === 'cast' && r.property === 'lines';
const speakerMatches = (r, cue) => castLines(r) || (r.name || r.subject) === cueName(cue);
export function resolveRules(c, shot, language, facts = {}) {
  const scene = shot.scene?.number ?? shot.scene;
  const t = c.times?.[shot.id] ?? c.times?.[scene] ?? scene;
  requireThat(Number.isFinite(t), 'missing chronology for ' + shot.id);
  const cast = [...(shot.characters || []).map((x) => x.name ?? x), ...(shot.dialogue || []).map((x) => cueName(x.cue))];
  // Off-screen dialogue contributes to audio, never to a visible appearance.
  const visible = (shot.characters || []).map((x) => x.name ?? x);
  const result = [];
  for (const r of c.rules) {
    if (
      !applies(r, t) ||
      (r.scene != null && String(r.scene) !== String(scene)) ||
      (r.shot && r.shot !== shot.id) ||
      (r.language && r.language !== language)
    )
      continue;
    const name = r.name || r.subject;
    if (['characters', 'costumes'].includes(r.domain) && !visible.includes(name)) continue;
    if (castLines(r) ? !shot.dialogue?.length : ['roles', 'voices'].includes(r.domain) && !cast.includes(name)) continue;
    if (r.domain === 'props' && !shot.props?.some((x) => (x.name ?? x) === name)) continue;
    const allowed = values(r, t, c.events || []);
    const candidates = [facts[r.id], shot.facts?.[r.id], shot.state?.[r.subject]?.[r.property]];
    const field = (obj) => r.property.split('.').reduce((o, k) => (Object.hasOwn(o || {}, k) ? o[k] : undefined), obj);
    if (['shots', 'cinematography'].includes(r.domain)) candidates.push(field(shot));
    if (['characters', 'roles', 'costumes'].includes(r.domain))
      candidates.push(field(shot.characters?.find((x) => x.name === name)));
    if (r.domain === 'props') candidates.push(field(shot.props?.find((x) => x.name === name)));
    if (r.domain === 'costumes') candidates.push(shot.wardrobe?.[name]);
    for (const v of candidates)
      if (v !== undefined)
        requireThat(
          allowed.some((x) => equal(x, v)),
          shot.id + ' ' + r.id + ' expected ' + JSON.stringify(allowed) + ' proposed ' + JSON.stringify(v),
        );
    result.push({
      id: r.id,
      subject: r.subject,
      name,
      property: r.property,
      domain: r.domain,
      allowed,
      ref: r.ref || null,
      asset: c.refs?.[r.ref] || null,
    });
  }
  for (const id of Object.keys(shot.facts || {}))
    requireThat(
      result.some((r) => r.id === id) || c.rules.some((r) => r.id === id && r.language && r.language !== language),
      'unknown or inactive observed rule ' + id,
    );
  for (const r of result) {
    const matching = result.filter((x) => x.subject === r.subject && x.property === r.property);
    requireThat(
      r.allowed.some((v) => matching.every((x) => x.allowed.some((w) => equal(v, w)))),
      'incompatible rules ' + matching.map((x) => x.id),
    );
  }
  return result.sort((a, b) => a.id.localeCompare(b.id));
}

export function baseline(dir) {
  const chars = local(dir, 'characters'),
    rules = [],
    conflicts = [],
    evidence = {};
  for (const f of existsSync(chars)
    ? readdirSync(chars)
        .filter((x) => x.endsWith('.md'))
        .sort()
    : []) {
    const source = 'characters/' + f,
      text = readFileSync(local(dir, source), 'utf8');
    const name = text.match(/^name:[ \t]*(.+)$/m)?.[1] || f.slice(0, -3);
    for (const [, property, value] of text.matchAll(/^(role|look|voice):[ \t]*(.+)$/gm)) {
      const id = name + '.' + property;
      if (rules.some((r) => r.id === id)) conflicts.push(id);
      else
        rules.push({
          id,
          subject: name,
          domain: property === 'role' ? 'roles' : property === 'voice' ? 'voices' : 'characters',
          property,
          value,
          source,
          level: 'locked',
        });
    }
  }
  const plan = local(dir, 'direction/shots.json');
  if (existsSync(plan))
    for (const s of read(plan).shots) {
      evidence[s.id] = { scene: s.scene, characters: s.characters, camera: s.camera };
      try {
        resolveRules({ rules }, s);
      } catch (e) {
        conflicts.push(e.message);
      }
    }
  return { reason: 'Review inferred baseline', rules, conflicts, evidence };
}

export function dependencies(dir, c, m, plan) {
  const shots = plan?.shots || [];
  const deps = {};
  const langs = m.languages?.length ? m.languages : ['primary'];
  for (const s of shots) {
    requireThat(token(s.id) && !Object.hasOwn(deps, s.id), 'invalid or duplicate shot ID');
    const all = resolveRules(c, s, langs[0]);
    const picture = all.filter((x) => !['voices', 'sound'].includes(x.domain));
    deps[s.id] = { scene: s.scene?.number, picture, audio: {} };
    for (const lang of langs) {
      const rules = resolveRules(c, s, lang).filter(
        (x) => x.domain === 'sound' || (x.domain === 'voices' && s.dialogue?.some((d) => speakerMatches(x, d.cue))),
      );
      const cast = lang === langs[0] ? m.cast_voices : m.cast_voices?.[lang];
      for (const r of rules) {
        const cue = c.rules.find((x) => x.id === r.id).name || r.subject;
        if (
          r.domain === 'voices' &&
          ['voice', 'voice_id'].includes(r.property) &&
          s.dialogue?.some((d) => speakerMatches(r, d.cue))
        ) {
          const voice = cast?.[cue]?.voice ?? cast?.[cue];
          requireThat(
            r.allowed.includes(voice),
            s.id + ' ' + lang + ' ' + r.id + ' expected ' + r.allowed + ' proposed ' + voice,
          );
        }
      }
      deps[s.id].audio[lang] = rules;
    }
  }
  return deps;
}
// Revision numbers and approval metadata never enter any clip hash.
export function changes(before, after) {
  const result = [];
  for (const id of new Set([...Object.keys(before), ...Object.keys(after)])) {
    const a = before[id],
      b = after[id];
    const picture = !equal(a?.picture || [], b?.picture || []);
    const languages = [...new Set([...Object.keys(a?.audio || {}), ...Object.keys(b?.audio || {})])].filter(
      (k) => !equal(a?.audio[k] || [], b?.audio[k] || []),
    );
    if (picture || languages.length)
      result.push({
        id,
        scene: (b || a).scene,
        picture,
        languages,
        assets: [
          ...new Set(
            [a, b].flatMap((x) =>
              x ? [...x.picture, ...Object.values(x.audio).flat()].map((r) => r.ref).filter(Boolean) : [],
            ),
          ),
        ],
      });
  }
  return result;
}
export function reconcile(m, c, deps) {
  const old = m.canon?.dependencies || {};
  const impact = changes(old, deps);
  const reviews = m.canon?.reviews || {};
  const reopen = (stage, gate) => {
    const stages = ['plot', 'screenplay', 'preproduction', 'shots', 'voices', 'sound', 'edit', 'final'];
    for (const s of stages.slice(stages.indexOf(stage)))
      Object.assign(m.stages[s], { status: 'todo', note: 'canon revision ' + c.revision });
    if (gate) Object.assign(m.reviews[gate], { status: 'pending', date: null });
  };
  for (const item of impact) {
    if (item.picture) {
      reopen('shots', 'director');
      const shot = m.shots.find((s) => s.id === item.id);
      if (shot) {
        shot.status = 'stale';
        for (const clips of [shot.clips, ...Object.values(shot.cut_clips || {})])
          for (const clip of Object.values(clips || {})) clip.status = 'stale';
      }
    }
    for (const lang of item.languages) {
      const primary = lang === (m.languages?.[0] || 'primary');
      const audio = primary ? m.audio : m.audio?.languages?.[lang];
      const affected = [old[item.id], deps[item.id]].flatMap((x) => x?.audio[lang] || []);
      const voices = affected.filter(
        (x) =>
          x.domain === 'voices' &&
          !equal(
            old[item.id]?.audio[lang]?.find((v) => v.id === x.id),
            deps[item.id]?.audio[lang]?.find((v) => v.id === x.id),
          ),
      );
      if (voices.length) reopen('voices');
      if (primary && m.audio?.cut_mixes && m.shots.find((s) => s.id === item.id)?.cuts?.includes('reels')) {
        for (const mix of m.audio.cut_mixes.reels || []) mix.hash = 'stale';
      }
      if (audio) {
        delete audio.mix_hash;
        for (const line of audio.dialogue || [])
          if (line.shot === item.id && voices.some((r) => speakerMatches(r, line.cue))) {
            delete line.hash;
            delete line.qa;
            line.status = 'todo';
          }
      }
      reopen('sound');
    }
    reopen('edit', 'final_cut');
    reopen('final');
  }
  // Report dependent output paths without deleting earlier versions.
  for (const item of impact) {
    const shot = m.shots.find((s) => s.id === item.id);
    item.outputs = [];
    if (item.picture && shot)
      for (const clips of [shot.clips, ...Object.values(shot.cut_clips || {})])
        for (const clip of Object.values(clips || {})) if (clip.path) item.outputs.push(clip.path);
    for (const lang of item.languages) {
      const audio = lang === (m.languages?.[0] || 'primary') ? m.audio : m.audio?.languages?.[lang];
      if (audio?.mix) item.outputs.push(audio.mix);
    }
    if (
      (!shot?.cuts || shot.cuts.includes('full')) &&
      (item.picture || item.languages.includes(m.languages?.[0] || 'primary'))
    ) {
      item.outputs.push(m.outputs.draft, m.outputs.final);
    }
    if (item.picture || item.languages.includes(m.languages?.[0] || 'primary')) {
      for (const part of [...(m.outputs.reels || []), ...(m.outputs.reels_draft || [])])
        if (!shot?.cuts || shot.cuts.includes('reels')) item.outputs.push(part.file);
    }
    for (const [lang, out] of Object.entries(m.outputs.languages || {}))
      if ((!shot?.cuts || shot.cuts.includes('full')) && (item.picture || item.languages.includes(lang)))
        item.outputs.push(out.draft, out.final);
    item.outputs = [...new Set(item.outputs.filter(Boolean))];
  }
  const media = m.canon?.media || {};
  for (const item of impact) {
    for (const path of item.outputs) delete media[path];
    for (const [path, record] of Object.entries(media))
      if (
        record.shots.includes(item.id) &&
        ((record.kind !== 'sound' && item.picture) || item.languages.includes(record.language))
      )
        delete media[path];
  }
  m.canon = {
    media,
    revision: c.revision,
    digest: c.digest,
    dependencies: deps,
    reviews,
    impact: impact.length || m.canon?.revision !== c.revision ? impact : m.canon.impact,
  };
}
export function guard(dir, m) {
  requireThat(!existsSync(join(dir, journal)), 'publication interrupted, run recover');
  if (!m.canon && !existsSync(join(dir, active))) return;
  const c = current(dir, m);
  const f = local(dir, 'direction/shots.json');
  return { c, deps: dependencies(dir, c, m, existsSync(f) ? read(f) : null) };
}
// Keep each generated file linked to the shot IDs and language used to make it.
export function recordMedia(m, path, kind, shots, language) {
  if (!m.canon) return;
  (m.canon.media ||= {})[path] = {
    kind,
    shots: shots || Object.keys(m.canon.dependencies),
    language: language || m.languages?.[0] || 'primary',
  };
}
// Media files may be multi-gigabyte. Keep the review check bounded in memory.
function mediaHash(path) {
  const digest = createHash('sha256');
  const file = openSync(path, 'r');
  const buf = Buffer.allocUnsafe(1024 * 1024);
  try {
    for (let n; (n = readSync(file, buf, 0, buf.length, null)) > 0; ) digest.update(buf.subarray(0, n));
    return digest.digest('hex');
  } finally {
    closeSync(file);
  }
}

export function pending(dir, m) {
  if (!m.canon) return [];
  const items = [];
  function add(path, rules, kind = 'clip') {
    if (!path || !rules?.length) return;
    requireThat(existsSync(local(dir, path)), 'missing output ' + path);
    const fingerprint = hash([rules, mediaHash(local(dir, path))]);
    if (m.canon.reviews[path]?.fingerprint !== fingerprint) items.push({ path, rules, fingerprint, kind });
  }
  for (const s of m.shots) {
    const d = m.canon.dependencies[s.id];
    for (const clips of [s.clips, ...Object.values(s.cut_clips || {})])
      for (const clip of Object.values(clips || {})) if (clip.status === 'rendered') add(clip.path, d?.picture);
  }
  for (const [lang, audio] of Object.entries({ [m.languages?.[0] || 'primary']: m.audio, ...m.audio?.languages }))
    for (const line of audio?.dialogue || []) {
      const rules = m.canon.dependencies[line.shot]?.audio[lang]?.filter(
        (r) => r.domain === 'voices' && speakerMatches(r, line.cue),
      );
      if (rules?.length && (line.status === 'todo' || !line.file))
        items.push({ path: line.file, rules, reason: 'regenerate voice', kind: 'voice', shot: line.shot, cue: line.cue, language: lang });
      else add(line.file, rules, 'voice');
    }
  for (const [path, { kind, shots, language }] of Object.entries(m.canon.media || {})) {
    const rules = shots.flatMap((id) => {
      const dep = m.canon.dependencies[id];
      if (!dep) return [];
      return [...(kind === 'sound' ? [] : dep.picture), ...(kind === 'still' ? [] : dep.audio[language] || [])];
    });
    add(path, [...new Map(rules.map((r) => [r.id, r])).values()], kind);
  }
  return items;
}
