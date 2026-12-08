// Shared sound helpers (licence policy, slug, ffmpeg conversion, sidecar + LICENSES.csv). Zero dependencies.
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

// ---- licence policy (MEMORY sound-licences): CC0 + CC-BY any version allowed; NC, ND, SA, Sampling+ rejected ----------
const BLOCK = /(^|[^a-z])(nc|nd|sa)([^a-z]|$)|non-?commercial|no-?deriv|share-?alike|sampling|remarc|bbc/i;
export function classifyLicence(text) {           // text = URL or name -> {ok, name, url?, reason?}
  const t = String(text || '').trim();
  if (!t) return { ok: false, reason: 'no licence given' };
  const u = t.toLowerCase();
  if (/creativecommons\.org\/publicdomain\/zero|^cc0|cc[ -]?0|creative commons 0|public domain/.test(u) && !BLOCK.test(u.replace(/cc0/g, ''))) return { ok: true, name: 'CC0', url: /^https?:/.test(u) ? t : 'https://creativecommons.org/publicdomain/zero/1.0/' };
  const mUrl = /creativecommons\.org\/licenses\/([a-z+-]+)\/([\d.]+)/.exec(u);
  if (mUrl) {
    if (mUrl[1] !== 'by') return { ok: false, reason: `licence "${mUrl[1]}" is not CC0/CC-BY (NC/ND/SA/Sampling+ are rejected)` };
    return { ok: true, name: `CC-BY ${mUrl[2]}`, url: t };
  }
  if (BLOCK.test(u)) return { ok: false, reason: `licence "${t}" contains NC/ND/SA/Sampling+ terms (rejected)` };
  if (u === 'attribution') return { ok: true, name: 'CC-BY', url: null };          // freesound filter-style name, version unknown
  const by = /cc[ -]?by(?:[ -]?(\d(?:\.\d)?))?|attribution(?: (\d(?:\.\d)?))?/.exec(u);
  if (by) return { ok: true, name: `CC-BY${by[1] || by[2] ? ' ' + (by[1] || by[2]) : ''}`, url: null };
  return { ok: false, reason: `unrecognised licence "${t}" (allowed: CC0, CC-BY, or a named source licence via --source sonniss|mixkit)` };
}
export const slugify = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'sound';
export const sha256File = (f) => createHash('sha256').update(readFileSync(f)).digest('hex');

export function libDir(filmDir) { const d = join(filmDir, 'audio', 'library'); mkdirSync(d, { recursive: true }); return d; }

// convert any audio to 48 kHz 16-bit WAV; ambience/music stereo, sfx mono
export function toWav(src, dest, kind) {
  const ch = kind === 'sfx' ? 1 : 2;
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', '-loglevel', 'error', '-y', '-i', src, '-vn', '-ar', '48000', '-ac', String(ch), '-c:a', 'pcm_s16le', dest], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`ffmpeg conversion failed: ${(r.stderr || r.error?.message || '').trim().split('\n').slice(-2).join(' | ')}`);
}

const CSV_HEAD = 'slug,source,id,name,author,licence,licence_url,source_url,downloaded,sha256,credit';
const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
export function writeSidecar(filmDir, slug, rec) {
  const dir = libDir(filmDir);
  writeFileSync(join(dir, `${slug}.json`), JSON.stringify(rec, null, 2) + '\n');
  const csv = join(dir, 'LICENSES.csv');
  let rows = existsSync(csv) ? readFileSync(csv, 'utf8').split(/\r?\n/).filter(Boolean) : [CSV_HEAD];
  rows = rows.filter((r, i) => i === 0 || !r.startsWith(`${q(slug)},`));
  rows.push([slug, rec.source, rec.id ?? '', rec.name, rec.author, rec.licence, rec.licence_url ?? '', rec.source_url ?? '', rec.downloaded, rec.sha256, rec.credit].map(q).join(','));
  writeFileSync(csv, rows.join('\n') + '\n');
}

// fill a `needed` manifest entry: assign = "<ambience|sfx|music>:<label>" (+ optional scene/shot filter). Returns the entry or null.
export function assignToManifest(m, assign, rec, relFile, { scene, shot } = {}) {
  const [kind, ...rest] = String(assign).split(':'), label = rest.join(':').toLowerCase();
  if (!['ambience', 'sfx', 'music'].includes(kind)) throw new Error(`--assign kind must be ambience|sfx|music, got "${kind}"`);
  m.audio[kind] ||= [];
  const hit = m.audio[kind].find((e) => e.status === 'needed' && (e.label || '').toLowerCase().includes(label)
    && (scene == null || e.scene === Number(scene)) && (shot == null || e.shot === shot));
  if (!hit) return null;
  Object.assign(hit, { file: relFile, source: rec.source, source_url: rec.source_url, licence: rec.licence, licence_url: rec.licence_url, credit: rec.credit, status: 'done' });
  return hit;
}
