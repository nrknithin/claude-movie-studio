#!/usr/bin/env node
// dialogue_coverage.mjs - every screenplay dialogue line lands in shots.json exactly once. Zero deps.
// Usage: node tools/dialogue_coverage.mjs films/<title> [--json]
// Compares screenplay/<id>.fountain dialogue (cue without extensions, text without parentheticals, whitespace collapsed;
// see readDialogue in tools/lib/screenplay.mjs) with direction/shots.json shots[].dialogue[] {cue, line}, in screenplay order.
// Cues compare case-insensitively (shots.json may write "Mara" for the cue MARA); text compares exactly after collapsing spaces.
// Findings: missing (no shot carries the line), duplicate (more than one shot carries it), text differs (a shot line for the
// same cue differs from the screenplay), extra (a shots.json line that is not in the screenplay).
// Exit: 0 every line exactly once, 1 findings, 2 usage or missing files.
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { collapse, cueName, readDialogue, screenplayFile } from './lib/screenplay.mjs';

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
const entries = (film.shots || []).flatMap((s) => (s.dialogue || []).map((d, k) => ({ shot: s.id, k, cue: up(d.cue ?? ''), rawCue: d.cue, text: collapse(d.line ?? ''), used: false })));
const spKeys = new Set(sp.map((l) => `${l.cue.toUpperCase()}|${l.text}`));
const findings = [];
const add = (kind, msg) => findings.push({ kind, msg });
for (const l of sp) {
  const cue = l.cue.toUpperCase();
  const hits = entries.filter((e) => e.cue === cue && e.text === l.text);
  if (hits.length === 1) { hits[0].used = true; continue; }
  if (hits.length > 1) { hits.forEach((e) => { e.used = true; }); add('duplicate', `${l.cue}: "${l.text}" (scene ${l.scene}) is in ${hits.length} shots: ${hits.map((e) => e.shot).join(', ')}`); continue; }
  const near = entries.find((e) => !e.used && e.cue === cue && !spKeys.has(`${e.cue}|${e.text}`));
  if (near) { near.used = true; add('text differs', `${l.cue} (scene ${l.scene}): screenplay "${l.text}" vs ${near.shot} "${near.text}"`); continue; }
  add('missing', `${l.cue}: "${l.text}" (scene ${l.scene}) is in no shot`);
}
for (const e of entries) if (!e.used) add('extra', `${e.shot} dialogue[${e.k}] ${e.rawCue}: "${e.text}" is not in the screenplay`);

if (json) console.log(JSON.stringify({ film: pos[0], screenplay_lines: sp.length, shot_lines: entries.length, ok: !findings.length, findings }, null, 2));
else {
  console.log(`dialogue coverage: ${sp.length} screenplay line(s), ${entries.length} shot line(s)`);
  for (const f of findings) console.log(`  [${f.kind}] ${f.msg}`);
  console.log(findings.length ? `${findings.length} finding(s)` : 'OK');
}
process.exit(findings.length ? 1 : 0);
