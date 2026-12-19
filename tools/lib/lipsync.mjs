// lipsync.mjs - word-timed lip sync rules (change add-word-timed-lipsync). Pure functions, zero dependencies, no Blender,
// no network. Used by tools/characters.mjs lipsync (writes direction/lipsync.json) and by tools/validate_shots_ext.mjs.
// The rules (hold length, blink spacing, expression lead) are ideas taken from a public lip-sync workflow; the code is ours.
//
// Every number a rule needs is a named constant in LIP, and the whole table is copied into lipsync.json (`rules`), so a
// film's picture can be traced back to the values that made it.
import { createHash } from 'node:crypto';

export const LIP = {
  FPS: 30,                  // envelope / mouth sampling rate (same as LIPSYNC_FPS in lib/characters.mjs)
  MIN_HOLD_FRAMES: 2,       // a mouth shape stays on screen at least this many 1/30 s frames
  BLINK_MIN_S: 2.4,         // seconds from one blink to the next: uniform in [BLINK_MIN_S, BLINK_MAX_S]
  BLINK_MAX_S: 4.2,
  BLINK_DUR_S: 0.12,        // the lid closes and opens again within this time (triangle, peak in the middle)
  EXPR_LEAD_S: 0.1,         // an expression change starts this long before the word it belongs to, and is complete at the word
  LOOK_LEAD_S: 0.1,         // a look change starts this long before its word (the eyes lead the speech)
  LOOK_EASE_S: 0.15,        // the head takes this long to turn to a new look target
  SPAN_ENV_MIN: 0.1,        // envelope value that counts as speech when the speech span is measured
  PAUSE_COMMA: 0.5,         // pause after a word, in syllable units, for , ; : (even split only)
  PAUSE_STOP: 1.5,          // ... for . ! ? and the ellipsis
  LEVEL_STEP: 0.25,         // mouth openness is quantised to multiples of this (0, .25, .5, .75, 1)
  LEVEL_FLOOR: 0.6,         // a syllable's loudness scales its opening between LEVEL_FLOOR and 1
};

// sha1 of the parts -> 32 bit seed -> mulberry32: the same numbers on every machine
export function seedOf(...parts) {
  return createHash('sha1').update(parts.map((p) => String(p ?? '')).join('|')).digest().readUInt32LE(0);
}
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---- words and syllables
const VIRAMA = new Set([0x94d, 0x9cd, 0xa4d, 0xacd, 0xb4d, 0xbcd, 0xc4d, 0xccd, 0xd4d]);
const VOWEL_OPEN = { a: 1, e: 0.5, i: 0.25, o: 0.75, u: 0.5, y: 0.25 };
const CYCLE = [0.75, 0.5, 1, 0.5];   // non-Latin scripts: no letter-to-shape table, a fixed rhythm of openings

// "You are late." -> [{ text, norm, pause }]: pause = trailing pause weight in syllable units. Tokens without a letter or digit are dropped.
export function wordsOf(text) {
  const out = [];
  for (const raw of String(text || '').split(/\s+/).filter(Boolean)) {
    const norm = raw.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
    const tail = raw.slice(raw.lastIndexOf(norm) + norm.length);
    if (!norm) { if (out.length) out[out.length - 1].pause = Math.max(out[out.length - 1].pause, pauseOf(raw)); continue; }
    out.push({ text: raw, norm, pause: pauseOf(tail) });
  }
  return out;
}
const pauseOf = (tail) => (/[.!?…。]/.test(tail) ? LIP.PAUSE_STOP : /[,;:—–]/.test(tail) ? LIP.PAUSE_COMMA : 0);

// opening level of every syllable of one word: Latin by its vowel groups, other scripts by letter count and a fixed rhythm
export function syllableLevels(norm) {
  const s = [...norm.toLowerCase()];
  if (s.every((c) => /[a-z0-9]/.test(c) || /[À-ɏ]/.test(c))) {
    const plain = norm.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const groups = plain.match(/[aeiouy]+/g) || [];
    let n = groups.length;
    if (n > 1 && /[^aeiouy]e$/.test(plain) && !/[^aeiouy]le$/.test(plain)) { groups.pop(); n--; }   // silent final e
    if (!n) return [/^\d+$/.test(plain) ? 0.5 : 0.25];                                              // "mm", "hmm", digits
    return groups.map((g) => VOWEL_OPEN[g[0]] ?? 0.5);
  }
  let n = 0;
  const chars = [...norm];
  chars.forEach((c, i) => { const cp = c.codePointAt(0); if (/\p{L}/u.test(c) && !VIRAMA.has(chars[i + 1]?.codePointAt(0))) n++; });
  return Array.from({ length: Math.max(1, n) }, (_, i) => CYCLE[i % CYCLE.length]);
}

// ---- word timing
// Even split: the words share [spanStart, spanEnd] by syllables (plus the pause weights of their punctuation).
export function evenSplit(words, spanStart, spanEnd) {
  const syl = words.map((w) => syllableLevels(w.norm).length), total = syl.reduce((a, b) => a + b, 0) + words.reduce((a, w, i) => a + (i < words.length - 1 ? w.pause : 0), 0);
  if (!words.length || !(spanEnd > spanStart)) return [];
  const unit = (spanEnd - spanStart) / total;
  let t = spanStart;
  return words.map((w, i) => {
    const start = t, end = i === words.length - 1 ? spanEnd : start + syl[i] * unit;
    t = end + (i < words.length - 1 ? w.pause * unit : 0);
    return { w: w.text, start: +start.toFixed(3), end: +end.toFixed(3) };
  });
}
// Recogniser words ([[word, start, end], ...] from the QA report) are used only when there are as many as the line has
// words; a different count means the recogniser heard something else and the split cannot be matched word to word.
export function recogniserWords(timed, words) {
  if (!Array.isArray(timed) || timed.length !== words.length || !timed.every((x) => Array.isArray(x) && x.length >= 3 && x[2] > x[1] && x[1] >= 0)) return null;
  for (let i = 1; i < timed.length; i++) if (timed[i][1] < timed[i - 1][2] - 0.02) return null;
  return timed.map((x, i) => ({ w: words[i].text, start: +x[1].toFixed(3), end: +x[2].toFixed(3) }));
}
// first and last 1/30 s window of the envelope that carries speech -> [start_s, end_s] relative to the line's WAV, or null
export function speechSpan(env) {
  const a = env.findIndex((v) => v >= LIP.SPAN_ENV_MIN);
  let z = -1;
  env.forEach((v, i) => { if (v >= LIP.SPAN_ENV_MIN) z = i; });
  return a < 0 ? null : [+(a / LIP.FPS).toFixed(4), +((z + 1) / LIP.FPS).toFixed(4)];
}

// ---- mouth shapes
// Quantised openness per 1/30 s frame, every value held at least MIN_HOLD_FRAMES. -> [[frame, level], ...] (changes only)
export function holdRuns(levels, minHold = LIP.MIN_HOLD_FRAMES) {
  let runs = [];
  levels.forEach((v, f) => { if (runs.length && runs[runs.length - 1].v === v) runs[runs.length - 1].n++; else runs.push({ v, n: 1 }); });
  for (let guard = 0; guard < levels.length + 2; guard++) {
    const k = runs.findIndex((r) => r.n < minHold && runs.length > 1);
    if (k < 0) break;
    const into = k > 0 ? k - 1 : 1;                     // a short run is absorbed by its predecessor (the first one by its successor)
    runs[into].n += runs[k].n; runs.splice(k, 1);
    runs = runs.reduce((acc, r) => { if (acc.length && acc[acc.length - 1].v === r.v) acc[acc.length - 1].n += r.n; else acc.push({ ...r }); return acc; }, []);
  }
  let f = 0;
  return runs.map((r) => { const e = [f, r.v]; f += r.n; return e; });
}
// words: [{w, start, end}] relative to the WAV start; env: loudness per frame -> runs for the line's whole length
export function mouthRuns(text, words, env) {
  const ws = wordsOf(text), q = (x) => Math.round(x / LIP.LEVEL_STEP) * LIP.LEVEL_STEP;
  const levels = env.map((e, f) => {
    if (!(e > 0)) return 0;
    const t = (f + 0.5) / LIP.FPS, i = words.findIndex((w) => t >= w.start && t < w.end);
    if (i < 0) return 0;
    const lv = syllableLevels(ws[i]?.norm ?? words[i].w), per = (words[i].end - words[i].start) / lv.length;
    return +q(lv[Math.min(lv.length - 1, Math.floor((t - words[i].start) / per))] * (LIP.LEVEL_FLOOR + (1 - LIP.LEVEL_FLOOR) * e)).toFixed(2);
  });
  return holdRuns(levels);
}
export function runLevel(runs, frame) {            // player and tests: the level shown at a frame
  let v = 0;
  for (const [f, lv] of runs) { if (f > frame) break; v = lv; }
  return v;
}

// ---- blinks
// Seeded (film seed + character), one blink every BLINK_MIN_S..BLINK_MAX_S seconds, never while a word is being said:
// the closed-and-opening window [t, t + BLINK_DUR_S] does not touch a word interval. spoken: [[start_s, end_s]] in film time.
// A blink that finds no free moment inside its allowed range moves to the first free moment after it (counted in `late`).
export function blinkTimes(seed, duration, spoken) {
  const rand = rng(seed), busy = spoken.map(([a, z]) => [a - LIP.BLINK_DUR_S, z]).sort((a, b) => a[0] - b[0]);
  const free = (t) => !busy.some(([a, z]) => t > a + 1e-6 && t < z - 1e-6);
  const nextFree = (t) => { let x = t; for (let i = 0; i < busy.length + 1; i++) { const hit = busy.find(([a, z]) => x > a + 1e-6 && x < z - 1e-6); if (!hit) return x; x = hit[1]; } return x; };
  const times = []; let late = 0, prev = 0;
  for (;;) {
    const lo = prev + LIP.BLINK_MIN_S, hi = prev + LIP.BLINK_MAX_S;
    if (lo + LIP.BLINK_DUR_S > duration) break;
    let t = lo + rand() * (hi - lo);
    if (!free(t)) {
      // nearest free moment inside [lo, hi], searched outwards in 1/30 s steps; else the first free moment after hi
      let found = null;
      for (let d = 1 / LIP.FPS; d <= hi - lo && found === null; d += 1 / LIP.FPS) for (const c of [t + d, t - d]) if (c >= lo && c <= hi && free(c)) { found = c; break; }
      if (found === null) { found = nextFree(hi); late++; }
      t = found;
    }
    t = Math.round(t * LIP.FPS) / LIP.FPS;                               // blinks start on a 1/30 s frame
    // rounding may land back inside a word: test the frame time itself and step forward to the first frame at or after the word end
    for (let i = 0; i < busy.length + 1 && !free(t); i++) { const hit = busy.find(([a, z]) => t > a + 1e-6 && t < z - 1e-6); t = Math.ceil((hit[1] - 1e-6) * LIP.FPS) / LIP.FPS; late++; }
    if (t + LIP.BLINK_DUR_S > duration) break;
    times.push(+t.toFixed(6)); prev = t;
  }
  return { times, late };
}
export function blinkAt(times, gt) {                // 0..1 lid closure at film time gt
  for (const t of times) {
    if (gt < t) break;
    const x = (gt - t) / LIP.BLINK_DUR_S;
    if (x <= 1) return 1 - Math.abs(2 * x - 1);
  }
  return 0;
}

// ---- expressions and looks anchored to words (1-based word index of the line's text)
// -> [{ t_s, word, name|target }] in film time: the change starts `lead` seconds before the word (never before the line's WAV start 0)
export function anchored(list, key, words, lineStart, lead) {
  return (list || []).filter((x) => x && Number.isInteger(x.word) && x.word >= 1 && x.word <= words.length)
    .map((x) => ({ t_s: +(lineStart + Math.max(0, words[x.word - 1].start - lead)).toFixed(3), word: x.word, [key]: x[key === 'name' ? 'name' : 'target'] }))
    .sort((a, b) => a.t_s - b.t_s);
}
