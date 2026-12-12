// End-credits text builder shared by compose.mjs (card + credits.txt) and mix.mjs (duration). Zero dependencies.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export function loadSidecars(filmDir) {
  const d = join(filmDir, 'audio', 'library');
  if (!existsSync(d)) return [];
  return readdirSync(d).filter((f) => f.endsWith('.json')).map((f) => {
    try { return { slug: f.replace(/\.json$/, ''), ...JSON.parse(readFileSync(join(d, f), 'utf8')) }; } catch { return null; }
  }).filter(Boolean);
}
const base = (p) => String(p || '').split('\\').join('/').split('/').pop().replace(/\.[^.]+$/, '');

// Every used sound/music item (it has a file) is credited (user decision 2026-12-08), whatever its licence.
const usedItems = (m) => [['ambience', m.audio?.ambience], ['sfx', m.audio?.sfx], ['music', m.audio?.music]]
  .flatMap(([kind, list]) => (list || []).filter((it) => it.file).map((it) => ({ kind, it })));
export const soundUsed = (m) => usedItems(m).length > 0;

// Throws when credits are switched off although a sound/music item is used.
export function creditsEnabled(m, filmDir) {
  const ec = m.timeline?.end_credits;
  if (ec?.enabled === false && soundUsed(m)) throw new Error(`end credits are required while sound or music is used (${usedItems(m).length} item(s)); remove timeline.end_credits.enabled=false`);
  if (soundUsed(m)) return true;
  if (ec?.enabled === false) return false;
  if (ec?.enabled === true) return true;
  return !!(m.credits || loadSidecars(filmDir).length);
}

// -> { lines[], text, dur } ; dur = end_credits.dur || max(5, lines * 0.6)
// Throws "missing credit: <kind> <label> (<file>)" for every used item without credit text on the entry or its sidecar.
export function buildCredits(m, filmDir) {
  const sidecars = loadSidecars(filmDir), bySlug = new Map(sidecars.map((s) => [s.slug, s]));
  const missing = usedItems(m).filter(({ it }) => !String(it.credit || bySlug.get(base(it.file))?.credit || '').trim())
    .map(({ kind, it }) => `missing credit: ${kind} "${it.label ?? base(it.file)}" (${it.file})`);
  if (missing.length) throw new Error(missing.join('; ') + ' (add credit text to the manifest entry or its audio/library/<slug>.json sidecar)');
  const L = [];
  L.push(String(m.title || '').toUpperCase(), '');
  const crew = m.credits?.crew || [];
  if (crew.length) for (const c of crew) L.push(c.role ? `${c.role}: ${c.name}` : c.name);
  else L.push('A Claude Movie Studio production');
  L.push('');
  const cast = Object.entries(m.cast_voices || {});
  if (cast.length) {
    L.push('CAST', '');
    for (const [name, v] of cast) L.push(`${name.toUpperCase()} — voice: ${v.voice || 'n/a'} (Gemini TTS)`);
    L.push('');
  }
  const section = (title, items) => {
    const lines = [];
    for (const it of items || []) {
      if (!it.file) continue;
      const sc = bySlug.get(base(it.file));
      const c = it.credit || sc?.credit;
      if (c && !lines.includes(c)) lines.push(c);
    }
    if (lines.length) L.push(title, '', ...lines, '');
  };
  section('SOUND', [...(m.audio?.ambience || []), ...(m.audio?.sfx || [])]);
  section('MUSIC', m.audio?.music);
  // character pipeline: every motion clip a shot uses is credited (manifest `motions`, written by tools/characters.mjs plan),
  // and every character model that carries credit text
  const unique = (list) => [...new Set(list.filter(Boolean))];
  const models = unique(Object.values(m.characters || {}).map((c) => c.model?.credit));
  if (models.length) L.push('CHARACTER MODELS', '', ...models, '');
  const motions = unique((m.motions || []).map((c) => c.credit));
  if (motions.length) L.push('ANIMATION', '', ...motions, '');
  L.push('MADE WITH', '', 'cinecode (MIT) — Sarp Yıldız', 'escapement (MIT) — Leon Lin', 'three.js (MIT)', 'FFmpeg', '');
  while (L.length && L[L.length - 1] === '') L.pop();
  const dur = m.timeline?.end_credits?.dur ?? Math.max(5, L.length * 0.6);
  return { lines: L, text: L.join('\n') + '\n', dur };
}
