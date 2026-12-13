#!/usr/bin/env node
// look.mjs - copies the director card's look block to direction/look.json (the file the player reads). Zero deps.
// Usage: node tools/look.mjs films/<title> [--check] [--json]
//   default  reads the fenced json block under "## Look" in direction/director-card.md, validates it (keys, ranges, scene
//            numbers against manifest scenes[], LUT files) and writes direction/look.json
//            { version: 1, source, film: {...}, scenes: { "<n>": {...} } }  (tone_mapping defaults to ACES).
//   --check  writes nothing; exit 1 when the block is missing/invalid or look.json differs from the card.
// Format and keys of the block: tools/lib/look.mjs. Run in preproduction after the card is written and again after
// every edit of the block; tools/preproduction_check.mjs fails while look.json is missing or out of date.
// Exit: 0 ok, 1 findings, 2 usage.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { loadManifest, manifestPath } from './lib/manifest_lib.mjs';
import { CARD, LOOK_JSON, lookFindings, lookSyncFinding } from './lib/look.mjs';

const args = process.argv.slice(2);
const pos = args.filter((a) => !a.startsWith('--'));
if (pos.length !== 1 || args.some((a) => a.startsWith('--') && !['--check', '--json'].includes(a))) { console.error('Usage: node tools/look.mjs films/<title> [--check] [--json]'); process.exit(2); }
const filmDir = resolve(pos[0]), check = args.includes('--check'), json = args.includes('--json');
const cardFile = join(filmDir, CARD);
if (!existsSync(cardFile)) { console.error(`missing ${CARD} in ${pos[0]}`); process.exit(2); }

const scenes = existsSync(manifestPath(filmDir)) ? (loadManifest(filmDir).scenes || []).map((s) => s.number) : null;
const { findings, look } = lookFindings(filmDir, scenes);
const outFile = join(filmDir, LOOK_JSON);
const text = look ? JSON.stringify(look, null, 2) + '\n' : null;
let wrote = false;
if (!findings.length) {
  const cur = existsSync(outFile) ? readFileSync(outFile, 'utf8') : null;
  if (check) { const f = lookSyncFinding(filmDir, look, pos[0]); if (f) findings.push(f); }
  else if (cur !== text) { writeFileSync(outFile, text); wrote = true; }
}
if (json) console.log(JSON.stringify({ film: pos[0], ok: !findings.length, wrote, findings, look }, null, 2));
else {
  for (const f of findings) console.log(`  [look] ${f}`);
  console.log(findings.length ? `${findings.length} finding(s)` : `look: ${Object.keys(look.film).length} film key(s), ${Object.keys(look.scenes).length} scene override(s) -> ${LOOK_JSON}${check ? ' (in sync)' : wrote ? ' (written)' : ' (unchanged)'}`);
}
process.exit(findings.length ? 1 : 0);
