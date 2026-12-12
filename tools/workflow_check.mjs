#!/usr/bin/env node
// workflow_check.mjs - static check of the /film stage I/O contract (tools/workflow.json). Zero deps, no network.
// Usage: node tools/workflow_check.mjs [--contract <file>] [--json]
// Checks:
//   producer     every `reads` path is written by the same or an earlier stage
//   reader       every `writes` path is read by the same or a later stage, or is listed in that stage's `deliverable`
//   deliverable  every `deliverable` path is written by its stage
//   skills       the skills named in bold in .claude/skills/studio/SKILL.md equal the contract's stage skills; each has a SKILL.md
//   tools        the tools/ and vendor/ scripts named in the studio SKILL.md are stage tools or support tools; every stage tool is named there and exists
//   orphans      every tools/*.mjs file is a stage tool, the e2e runner, an e2e stand-in or a listed support tool
// A path with `when` (e.g. cuts:reels) is checked like any other: an optional output still needs a reader or a deliverable mark.
// Exit: 0 clean, 1 findings (each printed), 2 usage or unreadable contract.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ROOT } from './lib/manifest_lib.mjs';

const argv = process.argv.slice(2);
const ci = argv.indexOf('--contract');
const json = argv.includes('--json');
if (argv.some((a, i) => a.startsWith('--') ? !['--contract', '--json'].includes(a) : argv[i - 1] !== '--contract')) {
  console.error('usage: node tools/workflow_check.mjs [--contract <file>] [--json]'); process.exit(2);
}
const file = ci >= 0 ? resolve(argv[ci + 1] || '') : join(ROOT, 'tools', 'workflow.json');
let c;
try { c = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { console.error(`cannot read contract ${file}: ${e.message}`); process.exit(2); }
const stages = c.stages || [];
const findings = [];
const add = (check, where, message) => findings.push({ check, where, message });
const p = (x) => (typeof x === 'string' ? x : x.path);

// producer / reader / deliverable
stages.forEach((s, i) => {
  for (const r of s.reads || []) if (!stages.slice(0, i + 1).some((t) => (t.writes || []).map(p).includes(p(r))))
    add('producer', s.id, `reads "${p(r)}" but no stage up to ${s.id} writes it`);
  for (const w of s.writes || []) {
    const path = p(w);
    const read = stages.slice(i).some((t) => (t.reads || []).map(p).includes(path));
    if (!read && !(s.deliverable || []).includes(path)) add('reader', s.id, `writes "${path}"${w.when ? ` (when ${w.when})` : ''} but no later stage reads it and it is not a deliverable`);
  }
  for (const d of s.deliverable || []) if (!(s.writes || []).map(p).includes(d)) add('deliverable', s.id, `deliverable "${d}" is not in its writes`);
});

// skills and tools named by the studio skill
const studio = readFileSync(join(ROOT, '.claude', 'skills', 'studio', 'SKILL.md'), 'utf8');
const skillDirs = new Set(readdirSync(join(ROOT, '.claude', 'skills')));
const named = new Set([...studio.matchAll(/\*\*([a-z0-9-]+)\*\*/g)].map((m) => m[1]).filter((n) => skillDirs.has(n)));
const cSkills = new Set(stages.flatMap((s) => s.skills || []));
for (const n of named) if (!cSkills.has(n)) add('skills', 'studio SKILL.md', `skill "${n}" is run by the studio but is in no stage of the contract`);
for (const n of cSkills) {
  if (!named.has(n)) add('skills', 'contract', `skill "${n}" is in the contract but the studio SKILL.md never runs it (**${n}**)`);
  if (!existsSync(join(ROOT, '.claude', 'skills', n, 'SKILL.md'))) add('skills', 'contract', `skill "${n}" has no .claude/skills/${n}/SKILL.md`);
}
const namedTools = new Set([...studio.matchAll(/((?:tools|vendor)\/[A-Za-z0-9_/.-]+\.(?:mjs|py))/g)].map((m) => m[1]));
const cTools = new Set(stages.flatMap((s) => s.tools || []));
for (const t of namedTools) if (!cTools.has(t) && !(c.support_tools || {})[t]) add('tools', 'studio SKILL.md', `tool "${t}" is run by the studio but is in no stage of the contract`);
for (const t of cTools) {
  if (!namedTools.has(t)) add('tools', 'contract', `tool "${t}" is in the contract but the studio SKILL.md never runs it`);
  if (!existsSync(join(ROOT, t))) add('tools', 'contract', `tool "${t}" does not exist`);
}

// orphan tools
const known = new Set([...cTools, c.e2e?.runner, ...Object.keys(c.e2e?.stand_ins || {}), ...Object.keys(c.support_tools || {})].filter(Boolean));
for (const k of known) if (!existsSync(join(ROOT, k))) add('orphans', 'contract', `"${k}" does not exist`);
for (const f of readdirSync(join(ROOT, 'tools')).filter((f) => f.endsWith('.mjs')))
  if (!known.has(`tools/${f}`)) add('orphans', 'tools/', `tools/${f} is not a stage tool, the e2e runner, an e2e stand-in or a support tool`);

if (json) console.log(JSON.stringify({ contract: file, stages: stages.length, findings }, null, 2));
else {
  console.log(`workflow contract: ${stages.length} stage(s), ${cSkills.size} skill(s), ${cTools.size} stage tool(s)`);
  for (const f of findings) console.log(`  [${f.check}] ${f.where}: ${f.message}`);
  console.log(findings.length ? `${findings.length} finding(s)` : 'OK');
}
process.exit(findings.length ? 1 : 0);
