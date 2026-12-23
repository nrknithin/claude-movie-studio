#!/usr/bin/env node
// dialogue_coverage.mjs - every screenplay dialogue line lands in shots.json exactly once. Zero deps.
// Usage: node tools/dialogue_coverage.mjs films/<title> [--json]
// Compares screenplay/<id>.fountain dialogue (cue without extensions, text without parentheticals, whitespace collapsed;
// see readDialogue in tools/lib/screenplay.mjs) with direction/shots.json shots[].dialogue[] {cue, line}, in screenplay order.
// Cues compare case-insensitively (shots.json may write "Mara" for the cue MARA); text compares exactly after collapsing spaces.
// Findings: missing (no shot carries the line), duplicate (more than one shot carries it), text differs (a shot line for the
// same cue differs from the screenplay), extra (a shots.json line that is not in the screenplay).
// Cuts: a screenplay line marked [[reel: part N]] is reel-only; it must sit exactly once in a reel-only shot ("cuts": ["reels"])
// and is not counted for the full cut. Lines without the mark are checked against the shots of the full cut, as before.
// Exit: 0 every line exactly once, 1 findings, 2 usage or missing files.
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { collapse, cueName, readDialogue, screenplayFile } from './lib/screenplay.mjs';
import { reelOnly } from './lib/cuts.mjs';

const args = process.argv.slice(2);
const json = args.includes('--json');
const pos = args.filter((a) => !a.startsWith('--'));
if (pos.length !== 1 || args.some((a) => a.startsWith('--') && a !== '--json')) { console.error('Usage: node tools/dialogue_coverage.mjs films/<title> [--json]'); process.exit(2); }
const filmDir = resolve(pos[0]);
const spFile = screenplayFile(filmDir), shotsFile = join(filmDir, 'direction', 'shots.json');
if (!existsSync(spFile)) { console.error(`No assembled screenplay ${spFile} (run node tools/fountain_assemble.mjs first)`); process.exit(2); }
if (!existsSync(shotsFile)) { console.error(`No ${shotsFile}`); process.exit(2); }
let film;
try { film = JSON.parse(readFileSync(shotsFile, 'utf8')); } catch (e) { console.error(`${shotsFile}: ${e.message}`); process.exit(2); }

const up = (s) => cueName(s).toUpperCase();
const sp = readDialogue(spFile);
const entries = (film.shots || []).flatMap((s) => (s.dialogue || []).map((d, k) => ({ shot: s.id, scene: s.scene?.number, k, cue: up(d.cue ?? ''), rawCue: d.cue, text: collapse(d.line ?? ''), used: false, reel: reelOnly(s) })));
const spKeys = new Set(sp.map((l) => `${l.cue.toUpperCase()}|${l.text}`));
// A replay is a separate occurrence. Match repeated lines within their own
// scene when shot metadata is available. Never spend the same entry twice.
const lineKey = (cue, text, reel) => JSON.stringify([cue.toUpperCase(), text, !!reel]);
const occurrences = new Map();
for (const l of sp) {
  const key = lineKey(l.cue, l.text, l.reel);
  occurrences.set(key, (occurrences.get(key) || 0) + 1);
}
const findings = [];
const add = (kind, msg) => findings.push({ kind, msg });
for (const l of sp) {
  const cue = l.cue.toUpperCase(), isReel = !!l.reel;
  const repeated = occurrences.get(lineKey(cue, l.text, isReel)) > 1;
  const hits = entries.filter((e) => !e.used && e.cue === cue && e.text === l.text && e.reel === isReel &&
    (!repeated || e.scene == null || String(e.scene) === String(l.scene)));
  const wrong = entries.find((e) => !e.used && e.cue === cue && e.text === l.text && e.reel !== isReel);
  if (!hits.length && wrong) { wrong.used = true; add(isReel ? 'reel line in the full cut' : 'full-cut line in a reel-only shot', `${l.cue}: "${l.text}" (scene ${l.scene}) is in ${wrong.shot}; ${isReel ? 'a [[reel: part N]] line belongs in a reel-only shot ("cuts": ["reels"])' : 'only [[reel: part N]] lines go in reel-only shots'}`); continue; }
  if (hits.length === 1 || (repeated && hits.length)) { hits[0].used = true; continue; }
  if (hits.length > 1) { hits.forEach((e) => { e.used = true; }); add('duplicate', `${l.cue}: "${l.text}" (scene ${l.scene}) is in ${hits.length} shots: ${hits.map((e) => e.shot).join(', ')}`); continue; }
  const near = entries.find((e) => !e.used && e.reel === isReel && e.cue === cue && !spKeys.has(`${e.cue}|${e.text}`));
  if (near) { near.used = true; add('text differs', `${l.cue} (scene ${l.scene}): screenplay "${l.text}" vs ${near.shot} "${near.text}"`); continue; }
  add('missing', `${l.cue}: "${l.text}" (scene ${l.scene}) is in no shot`);
}
for (const e of entries) if (!e.used) {
  const duplicate = occurrences.has(lineKey(e.cue, e.text, e.reel));
  add(duplicate ? 'duplicate' : 'extra', `${e.shot} dialogue[${e.k}] ${e.rawCue}: "${e.text}" has no matching screenplay occurrence`);
}

const nReel = sp.filter((l) => l.reel).length;
if (json) console.log(JSON.stringify({ film: pos[0], screenplay_lines: sp.length, shot_lines: entries.length, reel_only_lines: nReel, ok: !findings.length, findings }, null, 2));
else {
  console.log(`dialogue coverage: ${sp.length} screenplay line(s), ${entries.length} shot line(s)${nReel ? ` (${nReel} reel-only)` : ''}`);
  for (const f of findings) console.log(`  [${f.kind}] ${f.msg}`);
  console.log(findings.length ? `${findings.length} finding(s)` : 'OK');
}
process.exit(findings.length ? 1 : 0);
