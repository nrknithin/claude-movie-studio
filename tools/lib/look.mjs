// Film look shared by tools/look.mjs (card -> look.json), preproduction_check.mjs (validation), manifest_lib.mjs (hash) and
// render.mjs. Zero dependencies. The player (render/player.mjs) reads direction/look.json itself.
//
// The look block lives in direction/director-card.md under a "## Look" heading as ONE fenced json block:
//
//   ## Look
//   ```json
//   { "tone_mapping": "ACES", "exposure": 1.0, "contrast": 1.05, "saturation": 1.0, "vignette": 0.3, "grain": 0.01,
//     "bloom": { "strength": 0.15, "radius": 0.4, "threshold": 0.9 },
//     "grade": { "temperature": 0, "tint": 0, "lut": null },
//     "dof": { "aperture": 0.002, "focus_m": "auto", "max_blur": 0.01 },
//     "scenes": { "1": { "exposure_ev": -1, "grade": { "temperature": -0.5 } } } }
//   ```
//
// tools/look.mjs copies it to direction/look.json as { version: 1, film: {...}, scenes: { "<n>": {...} } }.
// Keys (film level and every scenes.<n> override; a scene only lists what differs):
//   tone_mapping  none|linear|reinhard|cineon|aces|agx|neutral (any case). look.json default: ACES
//   exposure      multiplier > 0 (1 = as lit)            exposure_ev   stops added on top (-1 = half the light)
//   contrast, saturation, gamma (> 0), vignette (0..1), grain (0..0.2), lift [r,g,b], gain [r,g,b]
//   background    "#rrggbb"   fog >= 0   ambient >= 0   key {color, intensity, azimuth_deg, elevation_deg}   (sets without glb lights)
//   bloom         { strength 0..3 (0 = off), radius 0..1, threshold >= 0 }       three.js UnrealBloomPass, linear light
//   grade         { temperature -1..1 (- cool/blue, + warm), tint -1..1 (- green, + magenta),
//                   lut: null | "<built-in name>" (render/luts/<name>.cube) | "<film-relative path>.cube", lut_intensity 0..1 }
//   dof           null | { aperture >= 0 (blur per metre off the focus plane, 0 = off), focus_m: number > 0 | "auto", max_blur 0..0.05 }
//                 final renders only; "auto" focuses on the shot's CHR_ nodes (else the set centre)
// REQUIRED at film level (spec: exposure, contrast, palette or LUT, grain, bloom, per-scene overrides):
//   exposure, contrast, grain, bloom, grade, scenes (an object, may be {}).
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

export const CARD = 'direction/director-card.md';
export const LOOK_JSON = 'direction/look.json';
export const TONEMAPS = ['none', 'linear', 'reinhard', 'cineon', 'aces', 'agx', 'neutral'];
export const REQUIRED = ['exposure', 'contrast', 'grain', 'bloom', 'grade', 'scenes'];
export const CLIP_LIMIT = 0.05;         // exposure check: share of clipped pixels that fails a set
export const CLIP_LEVEL = 254;          // a pixel is clipped when any of R, G, B is >= this (8 bit)

const num = (lo, hi, excl) => (v) => (typeof v === 'number' && Number.isFinite(v) && (excl ? v > lo : v >= lo) && v <= hi) ? null : `a number ${excl ? '>' : '>='} ${lo}${hi === Infinity ? '' : ` and <= ${hi}`}`;
const rgb = (v) => (Array.isArray(v) && v.length === 3 && v.every((x) => typeof x === 'number' && Number.isFinite(x))) ? null : '[r, g, b] numbers';
const hex = (v) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) ? null : '"#rrggbb"';
const obj = (keys) => ({ keys });
const SCHEMA = {
  tone_mapping: (v) => (typeof v === 'string' && TONEMAPS.includes(v.toLowerCase())) ? null : `one of ${TONEMAPS.join('|')}`,
  exposure: num(0, 16, true), exposure_ev: num(-8, 8), contrast: num(0, 4, true), saturation: num(0, 4), gamma: num(0, 4, true),
  vignette: num(0, 1), grain: num(0, 0.2), lift: rgb, gain: rgb, background: hex, fog: num(0, 1), ambient: num(0, 20),
  key: obj({ color: hex, intensity: num(0, 100), azimuth_deg: num(-360, 360), elevation_deg: num(-90, 90) }),
  bloom: obj({ strength: num(0, 3), radius: num(0, 1), threshold: num(0, 100) }),
  grade: obj({ temperature: num(-1, 1), tint: num(-1, 1), lut_intensity: num(0, 1),
    lut: (v) => (v === null || (typeof v === 'string' && /^[A-Za-z0-9_./-]+$/.test(v) && !v.includes('..') && !v.startsWith('/'))) ? null : 'null, a built-in LUT name or a film-relative .cube path' }),
  dof: obj({ aperture: num(0, 1), max_blur: num(0, 0.05), focus_m: (v) => (v === 'auto' || (typeof v === 'number' && v > 0 && Number.isFinite(v))) ? null : 'a number > 0 or "auto"' }),
};

// -> { block: object|null, error: string|null }   (error = heading without a parsable json block)
export function extractLookBlock(cardText) {
  const sec = /^##\s+Look\s*$([\s\S]*?)(?=^##\s|(?![\s\S]))/mi.exec(cardText || '');
  if (!sec) return { block: null, error: `no "## Look" section with a json look block` };
  const fence = /```(?:json)?[^\n]*\n([\s\S]*?)```/.exec(sec[1]);
  if (!fence) return { block: null, error: `"## Look" section has no fenced json block` };
  try {
    const block = JSON.parse(fence[1]);
    if (!block || typeof block !== 'object' || Array.isArray(block)) return { block: null, error: 'look block is not a JSON object' };
    return { block, error: null };
  } catch (e) { return { block: null, error: `look block is not valid JSON (${e.message})` }; }
}

function checkLevel(level, where, errs) {
  for (const [k, v] of Object.entries(level)) {
    const rule = SCHEMA[k];
    if (!rule) { errs.push(`${where}: unknown key "${k}"`); continue; }
    if (typeof rule === 'function') { const e = rule(v); if (e) errs.push(`${where}.${k}: expected ${e}, got ${JSON.stringify(v)}`); continue; }
    if (k === 'dof' && v === null) continue;
    if (!v || typeof v !== 'object' || Array.isArray(v)) { errs.push(`${where}.${k}: expected an object {${Object.keys(rule.keys).join(', ')}}`); continue; }
    for (const [kk, vv] of Object.entries(v)) {
      if (!rule.keys[kk]) { errs.push(`${where}.${k}: unknown key "${kk}"`); continue; }
      const e = rule.keys[kk](vv); if (e) errs.push(`${where}.${k}.${kk}: expected ${e}, got ${JSON.stringify(vv)}`);
    }
  }
}

// block = the card's look block ({...film keys, scenes}). sceneNumbers = manifest scene numbers (or null to skip that check).
export function validateLookBlock(block, sceneNumbers = null) {
  const errs = [];
  for (const k of REQUIRED) if (!(k in block)) errs.push(`look: missing "${k}"`);
  const { scenes, ...film } = block;
  checkLevel(film, 'look', errs);
  if (scenes !== undefined) {
    if (!scenes || typeof scenes !== 'object' || Array.isArray(scenes)) errs.push('look.scenes: expected an object keyed by scene number');
    else for (const [n, lv] of Object.entries(scenes)) {
      if (!/^\d+$/.test(n)) { errs.push(`look.scenes: key "${n}" is not a scene number`); continue; }
      if (sceneNumbers && !sceneNumbers.includes(+n)) errs.push(`look.scenes.${n}: no scene ${n} in the manifest`);
      if (!lv || typeof lv !== 'object' || Array.isArray(lv)) { errs.push(`look.scenes.${n}: expected an object`); continue; }
      checkLevel(lv, `look.scenes.${n}`, errs);
    }
  }
  return errs;
}

// card block -> look.json content
export function lookFromBlock(block) {
  const { scenes, ...film } = block;
  return { version: 1, source: CARD, film: { tone_mapping: 'ACES', ...film }, scenes: scenes || {} };
}

export function readLook(filmDir) {
  const f = join(filmDir, LOOK_JSON);
  if (!existsSync(f)) return null;
  return JSON.parse(readFileSync(f, 'utf8'));
}

// LUT name/path -> absolute file (built-in render/luts/<name>.cube, else film-relative)
export function lutFile(filmDir, lut) {
  if (!lut) return null;
  return /[/.]/.test(lut) ? join(filmDir, lut) : join(ROOT, 'render', 'luts', `${lut}.cube`);
}
export function lutsOf(look) {
  if (!look) return [];
  return [...new Set([look.film, ...Object.values(look.scenes || {})].map((l) => l?.grade?.lut).filter(Boolean))];
}

// Everything wrong with a film's look block. sceneNumbers = manifest scene numbers (null/empty: not checked).
// -> { findings: string[], look: look.json content | null }
export function lookFindings(filmDir, sceneNumbers = null) {
  const cardFile = join(filmDir, CARD);
  if (!existsSync(cardFile)) return { findings: [`director card ${CARD} missing`], look: null };
  const { block, error } = extractLookBlock(readFileSync(cardFile, 'utf8'));
  if (!block) return { findings: [`director card: ${error}`], look: null };
  const findings = validateLookBlock(block, sceneNumbers?.length ? sceneNumbers : null);
  const look = lookFromBlock(block);
  for (const l of lutsOf(look)) if (!existsSync(lutFile(filmDir, l))) findings.push(`look: LUT "${l}" not found (${/[/.]/.test(l) ? `films/<title>/${l}` : `render/luts/${l}.cube`})`);
  return { findings, look };
}
// look.json vs the card: null when in sync, else the finding text
export function lookSyncFinding(filmDir, look, filmArg = 'films/<title>') {
  const f = join(filmDir, LOOK_JSON);
  if (!existsSync(f)) return `${LOOK_JSON} missing (run node tools/look.mjs ${filmArg})`;
  let cur; try { cur = JSON.parse(readFileSync(f, 'utf8')); } catch (e) { return `${LOOK_JSON}: ${e.message}`; }
  return JSON.stringify(cur) === JSON.stringify(look) ? null : `${LOOK_JSON} differs from the card's look block (run node tools/look.mjs ${filmArg})`;
}
