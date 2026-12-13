// End-credits text builder shared by compose.mjs (card + credits.txt) and mix.mjs (duration). Zero dependencies.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readAssetRows } from './assets_lib.mjs';
import { castFor, languagesOf } from './lang.mjs';

export function loadSidecars(filmDir) {
  const d = join(filmDir, 'audio', 'library');
  if (!existsSync(d)) return [];
  return readdirSync(d).filter((f) => f.endsWith('.json')).map((f) => {
    try { return { slug: f.replace(/\.json$/, ''), ...JSON.parse(readFileSync(join(d, f), 'utf8')) }; } catch { return null; }
  }).filter(Boolean);
}
const base = (p) => String(p || '').split('\\').join('/').split('/').pop().replace(/\.[^.]+$/, '');

// Every used sound/music item (it has a file) is credited (user decision 2026-12-08), whatever its licence.
// An item may carry "cuts": ["reels"] (used by those cuts only; no `cuts` = every cut): `cut` picks whose credits these are.
export const inAudioCut = (it, cut = 'full') => !Array.isArray(it?.cuts) || it.cuts.includes(cut);
const usedItems = (m, cut = 'full') => [['ambience', m.audio?.ambience], ['sfx', m.audio?.sfx], ['music', m.audio?.music]]
  .flatMap(([kind, list]) => (list || []).filter((it) => it.file && inAudioCut(it, cut)).map((it) => ({ kind, it })));
export const soundUsed = (m, cut = 'full') => usedItems(m, cut).length > 0;

// Throws when credits are switched off although a sound/music item is used.
export function creditsEnabled(m, filmDir, cut = 'full') {
  const ec = m.timeline?.end_credits;
  if (ec?.enabled === false && soundUsed(m, cut)) throw new Error(`end credits are required while sound or music is used (${usedItems(m, cut).length} item(s)); remove timeline.end_credits.enabled=false`);
  if (soundUsed(m, cut)) return true;
  if (ec?.enabled === false) return false;
  if (ec?.enabled === true) return true;
  return !!(m.credits || loadSidecars(filmDir).length || readAssetRows(filmDir).length || (m.motions || []).some((c) => c.credit) || Object.values(m.characters || {}).some((c) => c.model?.credit));
}

// -> { lines[], text, dur } ; dur = end_credits.dur || max(5, lines * 0.6)
// Throws "missing credit: <kind> <label> (<file>)" for every used item without credit text on the entry or its sidecar.
export function buildCredits(m, filmDir, cut = 'full') {
  const sidecars = loadSidecars(filmDir), bySlug = new Map(sidecars.map((s) => [s.slug, s]));
  const missing = usedItems(m, cut).filter(({ it }) => !String(it.credit || bySlug.get(base(it.file))?.credit || '').trim())
    .map(({ kind, it }) => `missing credit: ${kind} "${it.label ?? base(it.file)}" (${it.file})`);
  if (missing.length) throw new Error(missing.join('; ') + ' (add credit text to the manifest entry or its audio/library/<slug>.json sidecar)');
  const L = [];
  L.push(String(m.title || '').toUpperCase(), '');
  const crew = m.credits?.crew || [];
  if (crew.length) for (const c of crew) L.push(c.role ? `${c.role}: ${c.name}` : c.name);
  else L.push('A Claude Movie Studio production');
  L.push('');
  // several languages (tools/lib/lang.mjs): one line per character with the voice of every language, so the roll is the
  // same in every language version (same picture); a single-language film lists the one voice as before
  // (a cut other than the full film exists in the primary language only, so its credit text names the primary voice only)
  const langs = cut === 'full' ? languagesOf(m) : languagesOf(m).slice(0, 1), cast = Object.entries(castFor(m, null));
  if (cast.length) {
    L.push('CAST', '');
    for (const [name, v] of cast) L.push(langs.length > 1
      ? `${name.toUpperCase()} — voice: ${langs.map((c, i) => `${(i ? castFor(m, { code: c, primary: false })[name]?.voice : v.voice) || 'n/a'} (${c})`).join(', ')} (Gemini TTS)`
      : `${name.toUpperCase()} — voice: ${v.voice || 'n/a'} (Gemini TTS)`);
    L.push('');
  }
  const section = (title, items) => {
    const lines = [];
    for (const it of items || []) {
      if (!it.file || !inAudioCut(it, cut)) continue;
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
  // visual assets fetched into assets/library/ (tools/polyhaven.mjs): one line each (CC0 needs no credit; we give one anyway)
  const assets = [...new Set(readAssetRows(filmDir).map((r) => r.credit).filter(Boolean))];
  if (assets.length) L.push('ASSETS', '', ...assets, '');
  L.push('MADE WITH', '', 'cinecode (MIT) — Sarp Yıldız', 'escapement (MIT) — Leon Lin', 'three.js (MIT)', 'FFmpeg', '');
  while (L.length && L[L.length - 1] === '') L.pop();
  const dur = m.timeline?.end_credits?.dur ?? Math.max(5, L.length * 0.6);
  return { lines: L, text: L.join('\n') + '\n', dur };
}
