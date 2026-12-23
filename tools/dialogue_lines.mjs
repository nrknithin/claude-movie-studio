#!/usr/bin/env node
// List every dialogue line of a film: shot, cue, frame window, seconds available, WAV status.
// Usage: node tools/dialogue_lines.mjs films/<t> [--json] [--lang <code>|all]
// WAV status: missing | stale | ok. "ok" = manifest audio.dialogue[] entry has same hash and file exists.
// hash = H(line, voice, direction of the manifest entry or ""), so a direction edit makes the line stale.
// Also shows the voice QA result (qa=pass|warn|fail, tools/voice_qa.mjs) and flags a direction of more than 8 words
// (STYLE-TOO-LONG; `style_words` in --json): Gemini reads long styles aloud, so shorten it before generating.
// --lang <code>: the lines of one language of the manifest languages[] (tools/lib/lang.mjs). The primary language is the
//   same list as without the flag; another language takes its text from screenplay/<id>.<code>.fountain (by line id), its
//   voices from cast_voices.<code>, its WAVs from audio/dialogue/<code>/ and its entries from audio.languages.<code>.dialogue;
//   a line without a translation shows wav=untranslated and the tool exits 1 (run fountain_check --lang <code>).
// --lang all: every language in turn, then the number of lines that need generation (= paid TTS calls) per language.
// Exit: 0 listed, 1 untranslated line(s), 2 usage.
import fs from "node:fs";
import path from "node:path";
import { dialogueRows, langArg, languagesOf, resolveLang } from "./lib/lang.mjs";

const args = process.argv.slice(2);
const json = args.includes("--json");
let lang;
try { lang = langArg(args); } catch (e) { console.error(e.message); process.exit(2); }
const dir = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--lang");
if (!dir) { console.error("usage: node tools/dialogue_lines.mjs films/<title> [--json] [--lang <code>|all]"); process.exit(2); }
const rd = (f) => { try { return JSON.parse(fs.readFileSync(f, "utf8").replace(/^﻿/, "")); } catch { return null; } };
const shots = rd(path.join(dir, "direction", "shots.json"));
if (!shots) { console.error(`no readable ${dir}/direction/shots.json (Fountain fallback is done by the voices skill)`); process.exit(2); }
const man = rd(path.join(dir, "production-manifest.json")) || {};

import {guard} from './lib/canon.mjs';
guard(dir,man);
function list(code) {
  const L = resolveLang(man, code);
  const { fps, rows } = dialogueRows(dir, man, shots, L);
  return { lang: code ?? null, fps, rows, need: rows.filter((r) => r.wav !== "ok").length, untranslated: rows.filter((r) => r.wav === "untranslated").length };
}
function print(r) {
  console.log(`${shots.title}${r.lang ? ` [${r.lang}]` : ""}: ${r.rows.length} dialogue line(s) @ ${r.fps} fps`);
  for (const x of r.rows) {
    console.log(`${x.shot}_${String(x.n).padStart(2, "0")}  ${x.cue.padEnd(10)} f${x.start}-${x.end}  ${String(x.window_s).padStart(5)}s  voice=${x.voice || "-"}  wav=${x.wav}${x.overrun ? " OVERRUN" : ""}${x.qa ? ` qa=${x.qa}` : ""}${x.style_words > 8 ? ` STYLE-TOO-LONG(${x.style_words} words, max 8)` : ""}  "${x.line ?? ""}"`);
  }
  console.log(`${r.need} need generation, ${r.rows.length - r.need} up to date`);
}
let lists;
try { lists = lang === "all" ? (languagesOf(man).length ? languagesOf(man) : [undefined]).map(list) : [list(lang)]; } catch (e) { console.error(e.message); process.exit(2); }
const bad = lists.some((r) => r.untranslated);
if (json) {
  if (lang === "all") console.log(JSON.stringify({ title: shots.title, fps: lists[0].fps, languages: Object.fromEntries(lists.map((r) => [r.lang ?? "", { lines: r.rows, need: r.need }])) }, null, 2));
  else console.log(JSON.stringify({ title: shots.title, fps: lists[0].fps, ...(lang ? { lang } : {}), lines: lists[0].rows }, null, 2));
} else {
  for (const r of lists) { print(r); if (r.untranslated) console.log(`${r.untranslated} line(s) have no ${r.lang} text: run node tools/fountain_check.mjs ${dir} --lang ${r.lang}`); }
  if (lang === "all") console.log(`paid TTS calls needed per language: ${lists.map((r) => `${r.lang ?? "primary"} ${r.need}`).join(", ")} (total ${lists.reduce((a, r) => a + r.need, 0)})`);
}
process.exit(bad ? 1 : 0);
