#!/usr/bin/env node
// plot_lint.mjs - structural lint of a film project's plot stage. Zero deps.
// Usage: node tools/plot_lint.mjs <film-project-dir> [--gate] [--json]
// Checks:
//   1. every `who` / `where` name in plot/beat-table.md has a registry file
//      (characters/<slug>.md, worldbuilding/locations/<slug>.md; a registry file whose frontmatter name/aliases match also counts);
//   2. plot/plot-check.md has one `##` section per category (causality, motivation, knowledge, setups-payoffs, timeline,
//      world-rules, agency, budget) plus `cold-reader`; each section holds a findings table or says "none found";
//   3. every finding severity is blocker | warning | note.
//   4. plot/reel-split.md (story-loops skill; required when the manifest cuts[] has `reels`): parts numbered from 1, every
//      part has all four steps (stakes, big question, head fake, rehook) and a "~NN s" estimate of 30-60 s. Format: tools/lib/cuts.mjs.
//      With reels on, plot-check.md also needs its `## Story-loops` section.
//      Without the reels cut an existing plot/reel-split.md is read and its problems are printed, but they are not findings.
//      Opening-hook rules (add-opening-hook-rules): the big question is one sentence ending in "?"; the optional `Opening line:` takes 3 s or
//      less and has no "part 3" lead-in; the `Muted:` line (muted test) exists and does not lean on sound. These print as warning/note under
//      "reel split signals" and never fail the lint. Each rehook is printed beside the next part's big question.
// Prints the blocker/warning/note counts. With --gate, any open blocker (or a missing plot-check.md) is also a failure.
// Exit: 0 clean, 1 findings, 2 usage error (no story.md, no plot/beat-table.md).
import fs from 'node:fs';
import path from 'node:path';
import { lintReelSplit, parseReelSplit, reelLinks } from './lib/cuts.mjs';

const args = process.argv.slice(2);
const flags = new Set(args.filter(a => a.startsWith('--')));
const pos = args.filter(a => !a.startsWith('--'));
if (pos.length !== 1 || [...flags].some(f => !['--gate', '--json'].includes(f))) {
  console.error('Usage: node tools/plot_lint.mjs <film-project-dir> [--gate] [--json]');
  process.exit(2);
}
const dir = path.resolve(pos[0]);
if (!fs.existsSync(path.join(dir, 'story.md'))) { console.error(`Not a story project (no story.md): ${dir}`); process.exit(2); }
const btFile = path.join(dir, 'plot', 'beat-table.md');
if (!fs.existsSync(btFile)) { console.error(`Missing plot/beat-table.md in ${dir} (run plot-doctor step 1 first)`); process.exit(2); }

const read = f => fs.readFileSync(f, 'utf8').replace(/^﻿/, '');
const slug = s => s.toLowerCase().replace(/['‘’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const findings = [];
const add = (type, where, message) => findings.push({ type, where, message });

function frontmatter(file) {
  const m = read(file).match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const out = {};
  if (!m) return out;
  let key = null;
  for (const line of m[1].split(/\r?\n/)) {
    let r;
    if ((r = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/))) {
      key = r[1]; const v = r[2].trim();
      out[key] = v === '' ? [] : v.startsWith('[') ? v.slice(1, -1).split(',').map(x => x.trim().replace(/^["']|["']$/g, '')).filter(Boolean) : v.replace(/^["']|["']$/g, '');
    } else if ((r = line.match(/^\s+-\s+(.*)$/)) && key && Array.isArray(out[key])) out[key].push(r[1].trim().replace(/^["']|["']$/g, ''));
  }
  return out;
}
function registry(sub) {
  const d = path.join(dir, ...sub);
  const ids = new Set();
  if (!fs.existsSync(d)) return ids;
  for (const f of fs.readdirSync(d)) {
    if (!f.endsWith('.md') || f.startsWith('_')) continue;
    ids.add(path.basename(f, '.md'));
    const fm = frontmatter(path.join(d, f));
    if (fm.name) ids.add(slug(String(fm.name)));
    for (const a of [].concat(fm.aliases || [])) if (a) ids.add(slug(String(a)));
  }
  return ids;
}
function tableRows(text) {
  return text.split(/\r?\n/).filter(l => l.trim().startsWith('|')).map(l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim()));
}
const isSep = cells => cells.every(c => /^:?-{2,}:?$/.test(c) || c === '');

// 1. registries
const rows = tableRows(read(btFile));
const header = rows.find(r => r.some(c => /^who$/i.test(c)));
if (!header) add('beat-table', 'plot/beat-table.md', 'no table with a `who` column found');
else {
  const iWho = header.findIndex(c => /^who$/i.test(c));
  const iWhere = header.findIndex(c => /^where$/i.test(c));
  const chars = registry(['characters']); const locs = registry(['worldbuilding', 'locations']);
  const SKIP = /^(-|—|–|n\/a|none|all|everyone|nobody|\?)?$/i;
  const names = (cell) => (cell || '').split(/,|&|\band\b|;/i).map(x => x.trim()).filter(x => !SKIP.test(x));
  const seen = new Set();
  for (const r of rows) {
    if (r === header || isSep(r) || !/^\d+$/.test(r[0] || '')) continue;
    for (const n of names(r[iWho])) { const id = slug(n); const k = 'c:' + id; if (id && !chars.has(id) && !seen.has(k)) { seen.add(k); add('missing-registry', `beat ${r[0]}`, `character "${n}" has no registry file characters/${id}.md`); } }
    if (iWhere >= 0) for (const n of names(r[iWhere])) { const id = slug(n); const k = 'l:' + id; if (id && !locs.has(id) && !seen.has(k)) { seen.add(k); add('missing-registry', `beat ${r[0]}`, `location "${n}" has no registry file worldbuilding/locations/${id}.md`); } }
  }
}

// 2 + 3. plot-check structure and severities
const CATS = [
  ['causality', /causality|causal/i], ['motivation', /motivation/i], ['knowledge', /knowledge/i], ['setups-payoffs', /setups?.{0,4}payoffs?/i],
  ['timeline', /timeline/i], ['world-rules', /world.?rules?|rules of the world/i], ['agency', /agency/i], ['budget', /budget/i], ['cold-reader', /cold.?reader/i],
];
const counts = { blocker: 0, warning: 0, note: 0 };
const pcFile = path.join(dir, 'plot', 'plot-check.md');
let pcMissing = false;
if (!fs.existsSync(pcFile)) pcMissing = true;
else {
  const sections = []; let cur = null;
  for (const line of read(pcFile).split(/\r?\n/)) {
    const h = line.match(/^##\s+(.*?)\s*$/);
    if (h) { cur = { title: h[1], lines: [] }; sections.push(cur); } else if (cur) cur.lines.push(line);
  }
  for (const [key, re] of CATS) {
    const secs = sections.filter(s => re.test(s.title));
    if (!secs.length) { add('missing-section', 'plot/plot-check.md', `no \`## ${key}\` section`); continue; }
    let reported = false;
    for (const sec of secs) {
      const body = sec.lines.join('\n');
      if (/none found/i.test(body)) reported = true;
      const trs = tableRows(body);
      const hdr = trs.find(r => r.some(c => /^severity$/i.test(c)));
      const sevIdx = hdr ? hdr.findIndex(c => /^severity$/i.test(c)) : 1;
      for (const r of trs) {
        if (r === hdr || isSep(r) || r.length < 2) continue;
        if (!hdr && /^#$/.test(r[0])) continue;
        reported = true;
        const sev = (r[sevIdx] || '').toLowerCase().replace(/[*_`]/g, '');
        if (sev in counts) counts[sev]++;
        else add('bad-severity', `plot/plot-check.md (${key}, row ${r[0] || '?'})`, `severity "${r[sevIdx] || ''}" is not blocker|warning|note: ${r.slice(0, 5).join(' | ')}`);
      }
    }
    if (!reported) add('empty-section', 'plot/plot-check.md', `section \`${key}\` lists no findings and does not say "none found"`);
  }
}
// 4. reel split (reels cut)
let reelsOn = false;
try { reelsOn = (JSON.parse(read(path.join(dir, 'production-manifest.json'))).cuts || []).some((c) => c.id === 'reels'); } catch { /* no manifest yet */ }
const rsFile = path.join(dir, 'plot', 'reel-split.md');
let reelParts = null;
const reelNotes = [], reelSignals = [];
if (fs.existsSync(rsFile)) {
  reelParts = parseReelSplit(read(rsFile));
  // a film without the reels cut is never failed by this file (it may predate the block format): the problems are printed only
  for (const f of lintReelSplit(reelParts)) {
    if (f.severity === 'error') { if (reelsOn) add('reel-split', 'plot/reel-split.md', f.message); else reelNotes.push(f.message); }
    else if (reelsOn) reelSignals.push({ severity: f.severity, part: f.part, message: f.message });   // hook rules: warning/note, never a finding
  }
} else if (reelsOn) add('reel-split', 'plot/reel-split.md', 'the reels cut is on but plot/reel-split.md is missing (story-loops skill: "Splitting a story into reels")');
if (reelsOn && !pcMissing && !/^##\s+.*story.?loops/im.test(read(pcFile))) add('missing-section', 'plot/plot-check.md', 'no `## Story-loops` section (the reels cut is on)');
if (flags.has('--gate')) {
  if (pcMissing) add('gate', 'plot/plot-check.md', 'plot-check.md is missing; run plot-doctor before the gate');
  if (counts.blocker > 0) add('gate', 'plot/plot-check.md', `${counts.blocker} open blocker(s)`);
}

if (flags.has('--json')) console.log(JSON.stringify({ project: dir, counts, reel_parts: reelParts ? reelParts.map((p) => ({ part: p.part, estimate_s: p.estimate_s, steps: p.steps })) : null, reel_notes: reelNotes, reel_signals: reelSignals, reel_links: reelParts ? reelLinks(reelParts) : null, findings }, null, 2));
else {
  console.log(`Project: ${dir}`);
  if (pcMissing) console.log('plot-check.md: not found (only registry coverage checked)');
  console.log(`blocker: ${counts.blocker}\nwarning: ${counts.warning}\nnote: ${counts.note}`);
  if (reelParts) console.log(`reel split: ${reelParts.length} part(s)${reelParts.map((p) => ` | part ${p.part} ~${p.estimate_s ?? '?'} s`).join('')}`);
  for (const n of reelNotes) console.log(`  reel split (not checked, the reels cut is off): ${n}`);
  if (reelParts && reelsOn) {
    console.log('rehook -> next big question:');
    for (const l of reelLinks(reelParts)) console.log(`  part ${l.from} rehook: ${l.rehook || '(none)'}\n    ${l.reframes ? `reframes part ${l.to}` : `part ${l.to}`} big question: ${l.big_question || '(none)'}`);
    if (reelSignals.length) console.log(`reel split signals (${reelSignals.filter((x) => x.severity === 'warning').length} warning, ${reelSignals.filter((x) => x.severity === 'note').length} note; never failures):`);
    for (const x of reelSignals) console.log(`  ${x.severity.padEnd(7)} ${x.message}`);
  }
  console.log(findings.length ? `\n${findings.length} finding(s):` : '\nNo findings.');
  for (const f of findings) console.log(`  [${f.type}] ${f.where} ${f.message}`);
}
process.exit(findings.length ? 1 : 0);
