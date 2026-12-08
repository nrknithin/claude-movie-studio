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

export function creditsEnabled(m, filmDir) {
  const ec = m.timeline?.end_credits;
  if (ec?.enabled === false) return false;
  if (ec?.enabled === true) return true;
  return !!(m.credits || loadSidecars(filmDir).length);
}

// -> { lines[], text, dur } ; dur = end_credits.dur || max(5, lines * 0.6)
export function buildCredits(m, filmDir) {
  const sidecars = loadSidecars(filmDir), bySlug = new Map(sidecars.map((s) => [s.slug, s]));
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
  L.push('MADE WITH', '', 'cinecode (MIT) — Sarp Yıldız', 'escapement (MIT) — Leon Lin', 'three.js (MIT)', 'FFmpeg', '');
  while (L.length && L[L.length - 1] === '') L.pop();
  const dur = m.timeline?.end_credits?.dur ?? Math.max(5, L.length * 0.6);
  return { lines: L, text: L.join('\n') + '\n', dur };
}
