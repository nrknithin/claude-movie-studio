#!/usr/bin/env node
// List every dialogue line of a film: shot, cue, frame window, seconds available, WAV status.
// Usage: node tools/dialogue_lines.mjs films/<t> [--json]
// WAV status: missing | stale | ok. "ok" = manifest audio.dialogue[] entry has same hash and file exists.
// hash = H(line, voice, direction of the manifest entry or ""), so a direction edit makes the line stale.
// Also shows the voice QA result (qa=pass|warn|fail, tools/voice_qa.mjs) and flags a direction of more than 8 words
// (STYLE-TOO-LONG; `style_words` in --json): Gemini reads long styles aloud, so shorten it before generating.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const args = process.argv.slice(2);
const json = args.includes("--json");
const dir = args.find((a) => !a.startsWith("--"));
if (!dir) { console.error("usage: node tools/dialogue_lines.mjs films/<title> [--json]"); process.exit(2); }
const rd = (f) => { try { return JSON.parse(fs.readFileSync(f, "utf8").replace(/^\uFEFF/, "")); } catch { return null; } };
const shots = rd(path.join(dir, "direction", "shots.json"));
if (!shots) { console.error(`no readable ${dir}/direction/shots.json (Fountain fallback is done by the voices skill)`); process.exit(2); }
const man = rd(path.join(dir, "production-manifest.json")) || {};
const fps = shots.fps || man.fps || 24;
const voices = man.cast_voices || {};
const entries = man.audio?.dialogue || [];
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const lineHash = (line, voice, direction) =>
  crypto.createHash("sha1").update(JSON.stringify([line, voice || "", direction || ""])).digest("hex").slice(0, 12);

// WAV naming (voices skill): audio/dialogue/<shot>_<nn>_<cue-slug>.wav. Locate an existing file case-insensitively and ignoring - _ space
// differences in the cue part (Mara -> S01_01_mara.wav, S01_01_Mara.wav and S01_01_MARA.wav all count).
const alnum = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "");
let dlgFiles = [];
try { dlgFiles = fs.readdirSync(path.join(dir, "audio", "dialogue")).filter((f) => /[.]wav$/i.test(f)); } catch {}
const findWav = (id, nn, cue) => {
  const pre = `${id}_${nn}_`.toLowerCase();
  const hit = dlgFiles.find((f) => f.toLowerCase().startsWith(pre) && alnum(f.slice(pre.length).replace(/[.]wav$/i, "")) === alnum(cue));
  return hit ? `audio/dialogue/${hit}` : null;
};
const rows = [];
for (const s of shots.shots || []) {
  (s.dialogue || []).forEach((d, i) => {
    const nn = String(i + 1).padStart(2, "0");
    const voice = voices[d.cue]?.voice || voices[d.cue] || "";
    const file = findWav(s.id, nn, d.cue) || `audio/dialogue/${s.id}_${nn}_${slug(d.cue)}.wav`;
    // delivery direction lives on the manifest entry (shots.json dialogue carries only cue/line/start/end)
    const e = entries.find((x) => x.shot === s.id && x.cue === d.cue && x.line === d.line) || entries.find((x) => x.file === file);
    const direction = e?.direction ?? "";
    const hash = lineHash(d.line, voice, direction);
    const exists = fs.existsSync(path.join(dir, file));
    const status = !exists ? "missing" : e && e.hash === hash ? "ok" : "stale";
    const window = d.start != null && d.end != null ? d.end - d.start : s.end - s.start;
    rows.push({ shot: s.id, n: i + 1, cue: d.cue, line: d.line, start: d.start ?? s.start, end: d.end ?? s.end,
      window_s: +(window / fps).toFixed(2), voice: voice || null, direction, file, hash, wav: status,
      dur: e?.dur ?? null, overrun: e?.dur != null && e.dur > window / fps,
      style_words: direction.trim() ? direction.trim().split(/\s+/).length : 0, qa: e?.qa ?? null });
  });
}
if (json) { console.log(JSON.stringify({ title: shots.title, fps, lines: rows }, null, 2)); process.exit(0); }
console.log(`${shots.title}: ${rows.length} dialogue line(s) @ ${fps} fps`);
for (const r of rows) {
  console.log(`${r.shot}_${String(r.n).padStart(2, "0")}  ${r.cue.padEnd(10)} f${r.start}-${r.end}  ${String(r.window_s).padStart(5)}s  voice=${r.voice || "-"}  wav=${r.wav}${r.overrun ? " OVERRUN" : ""}${r.qa ? ` qa=${r.qa}` : ""}${r.style_words > 8 ? ` STYLE-TOO-LONG(${r.style_words} words, max 8)` : ""}  "${r.line}"`);
}
const need = rows.filter((r) => r.wav !== "ok").length;
console.log(`${need} need generation, ${rows.length - need} up to date`);
