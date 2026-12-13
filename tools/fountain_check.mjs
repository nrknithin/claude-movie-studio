#!/usr/bin/env node
// fountain_check.mjs - lint a film project's Fountain screenplay against its registries. Zero deps.
// Usage: node tools/fountain_check.mjs <film-project-dir> [--json] [--final] [--lang <code>]
// Reads: screenplay/seq-*.fountain (preferred) or screenplay/<id>.fountain, story.md frontmatter,
//        characters/*.md (name, aliases), worldbuilding/locations/*.md (name).
// Page estimate: Fountain-style layout heuristic. Every element is wrapped (action 60 cols, dialogue 35 cols,
//        one line for slugline/cue/parenthetical/transition) plus one blank line between elements;
//        55 lines = 1 page, 1 page = 60 s. Notes [[..]], boneyard and title page are excluded.
//        Scene notes: every slugline is followed by [[beats: 3,4; props: letter, oil lamp]] (else missing-scene-note).
//        Sequence files must be seq-NN-<slug>.fountain numbered from 01 without gaps; every beat # in plot/beat-table.md
//        must appear in some scene note (uncovered-beat). Scene headings must start INT. / EXT. / INT./EXT. (bad-prefix).
//        Reel-only beats: a dialogue block or action paragraph with [[reel: part N]] (or [[reel: part 1,2]]) on one of its lines
//        belongs to the reels cut only (tools/lib/cuts.mjs). Accepted; a malformed one is bad-reel-note, a part number that
//        plot/reel-split.md does not have is unknown-reel-part.
// Exit: 0 clean, 1 findings, 2 usage error. --final also flags a page count under target (over target by >20% is always flagged)
//        and a missing plot/beat-table.md.
// --lang <code>: check a language version instead (tools/lib/lang.mjs): screenplay/<id>.<code>.fountain must have the primary
//        screenplay's sluglines and exactly the shot plan's dialogue line ids (<shot>_<nn>, `[[line: S03_02]]` on the cue line),
//        one to one and in order. Findings name the id: missing-line, extra-line, duplicate-line, out-of-order, untagged,
//        cue-mismatch, wrong-scene, scene-count, scene-mismatch, missing-file, no-shot-plan. Exit 1 on any finding.
import fs from 'node:fs';
import path from 'node:path';
import { REEL_NOTE } from './lib/screenplay.mjs';
import { parseReelSplit } from './lib/cuts.mjs';

const args = process.argv.slice(2);
const li = args.indexOf('--lang');
const lang = li >= 0 ? args.splice(li, 2)[1] : null;
const flags = new Set(args.filter(a => a.startsWith('--')));
const pos = args.filter(a => !a.startsWith('--'));
if (pos.length !== 1 || [...flags].some(f => !['--json', '--final'].includes(f)) || (li >= 0 && (!lang || lang.startsWith('--')))) {
  console.error('Usage: node tools/fountain_check.mjs <film-project-dir> [--json] [--final] [--lang <code>]');
  process.exit(2);
}
const dir = path.resolve(pos[0]);
if (lang) {
  const { checkLanguage } = await import('./lib/lang.mjs');
  const r = checkLanguage(dir, lang);
  if (flags.has('--json')) console.log(JSON.stringify({ project: dir, lang, ...r }, null, 2));
  else {
    console.log(`Language ${lang}: ${r.file}, ${r.lines} dialogue line(s), shot plan has ${r.expected}`);
    console.log(r.findings.length ? `\n${r.findings.length} finding(s):` : '\nNo findings.');
    for (const f of r.findings) console.log(`  [${f.type}] ${f.message}`);
  }
  process.exit(r.findings.length ? 1 : 0);
}
if (!fs.existsSync(path.join(dir, 'story.md'))) {
  console.error(`Not a story project (no story.md): ${dir}`);
  process.exit(2);
}

function frontmatter(file) {
  if (!fs.existsSync(file)) return {};
  const m = fs.readFileSync(file, 'utf8').replace(/^﻿/, '').match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return {};
  const out = {}; let key = null;
  for (const line of m[1].split(/\r?\n/)) {
    let r;
    if ((r = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/))) {
      key = r[1]; let v = r[2].trim();
      if (v === '') out[key] = [];
      else if (v.startsWith('[')) out[key] = v.slice(1, -1).split(',').map(s => unq(s.trim())).filter(Boolean);
      else out[key] = unq(v.replace(/\s+#.*$/, ''));
    } else if ((r = line.match(/^\s+-\s+(.*)$/)) && key && Array.isArray(out[key])) out[key].push(unq(r[1].trim()));
  }
  return out;
}
function unq(s) { return s.replace(/^(["'])(.*)\1$/, '$2'); }
function mdFiles(d) {
  return fs.existsSync(d) ? fs.readdirSync(d).filter(f => f.endsWith('.md') && !f.startsWith('_')).map(f => path.join(d, f)) : [];
}
const norm = s => s.toUpperCase().replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();
const fromId = f => norm(path.basename(f, '.md').replace(/-/g, ' '));

const story = frontmatter(path.join(dir, 'story.md'));
const cast = new Set();
for (const f of mdFiles(path.join(dir, 'characters'))) {
  const fm = frontmatter(f);
  if (fm.name) cast.add(norm(fm.name));
  cast.add(fromId(f));
  for (const a of [].concat(fm.aliases || [])) if (a) cast.add(norm(a));
}
const places = new Set();
for (const f of mdFiles(path.join(dir, 'worldbuilding', 'locations'))) {
  const fm = frontmatter(f);
  if (fm.name) places.add(norm(fm.name));
  places.add(fromId(f));
}

const spDir = path.join(dir, 'screenplay');
let files = fs.existsSync(spDir) ? fs.readdirSync(spDir).filter(f => /^seq-.*\.fountain$/.test(f)).sort() : [];
if (!files.length && fs.existsSync(spDir)) {
  // language versions (<id>.<lang>.fountain next to <id>.fountain, tools/lib/lang.mjs) are checked with --lang, not here
  const all = fs.readdirSync(spDir).filter(f => f.endsWith('.fountain'));
  const isLangVersion = f => { const x = /^(.+)\.[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})?\.fountain$/.exec(f); return !!x && all.includes(`${x[1]}.fountain`); };
  files = all.filter(f => !isLangVersion(f)).sort();
}
if (!files.length) {
  console.error(`No screenplay/*.fountain files in ${dir}`);
  process.exit(2);
}

const SEQ_RE = /^seq-(\d{2})-[a-z0-9-]+\.fountain$/;
const seqNums = new Set(); const seqFindings = [];
for (const f of files.filter(f => f.startsWith('seq-'))) {
  const m = f.match(SEQ_RE);
  if (!m) seqFindings.push({ type: 'sequence-name', file: f, line: 0, message: `"${f}" does not match seq-NN-<slug>.fountain (two-digit number, lower-case kebab slug)` });
  else if (seqNums.has(Number(m[1]))) seqFindings.push({ type: 'sequence-name', file: f, line: 0, message: `Duplicate sequence number ${m[1]}` });
  else seqNums.add(Number(m[1]));
}
if (seqNums.size) {
  const mx = Math.max(...seqNums);
  for (let n = 1; n <= mx; n++) if (!seqNums.has(n)) seqFindings.push({ type: 'sequence-gap', file: '', line: 0, message: `Sequence number ${String(n).padStart(2, "0")} is missing (numbers must run from 01 without gaps)` });
}

const TIMES = ['DAY', 'NIGHT', 'DAWN', 'DUSK', 'MORNING', 'AFTERNOON', 'EVENING', 'SUNRISE', 'SUNSET', 'CONTINUOUS', 'LATER', 'MOMENTS LATER', 'SAME', 'SAME TIME', 'DAYBREAK', 'MIDNIGHT'];
const HEAD_START = /^(INT\.?\/EXT|EXT\.?\/INT|INT|EXT|EST|I\/E)(\.|\s|$)/i;
const HEAD_STRICT = /^(INT\.\/EXT\.|INT\.|EXT\.) (.+)$/i; // the only valid prefixes; anything else is bad-prefix
const HEAD_ANY_PREFIX = /^(INT\.?\/EXT\.?|EXT\.?\/INT\.?|I\/E\.?|INT\.?|EXT\.?|EST\.?)\s+/i;
const NOTE_RE = /^\[\[\s*beats:\s*([0-9,\s]*?)\s*;\s*props:\s*(.*?)\s*\]\]\s*$/i;
const TRANSITION = /^(?:[A-Z ]+ TO:|FADE (?:IN|OUT)\.?|FADE TO BLACK\.?|THE END\.?|FADE IN:)$/;
const TIME_HEAD = new RegExp(' - (?:' + TIMES.join('|') + ')(?: .*)?$');
const wrap = (text, w) => Math.max(1, Math.ceil(text.length / w));

const coveredBeats = new Set();
const rsPath = path.join(dir, 'plot', 'reel-split.md');
const reelPartNumbers = new Set(fs.existsSync(rsPath) ? parseReelSplit(fs.readFileSync(rsPath, 'utf8')).map((p) => p.part) : []);
const findings = [...seqFindings]; const scenes = []; let totalLines = 0;
const add = (type, file, line, msg) => findings.push({ type, file, line, message: msg });

for (const file of files) {
  let text = fs.readFileSync(path.join(spDir, file), 'utf8').replace(/^﻿/, '');
  text = text.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ''));
  text = text.replace(/\[\[[\s\S]*?\]\]/g, m => m.replace(/[^\n]/g, ''));
  const lines = text.split(/\r?\n/);
  const rawLines = fs.readFileSync(path.join(spDir, file), 'utf8').split(/\r?\n/); // notes intact; same line numbers as `lines`
  rawLines.forEach((rl, k) => {
    if (!/\[\[\s*reel\b/i.test(rl)) return;
    const rm = REEL_NOTE.exec(rl);
    if (!rm) { add('bad-reel-note', file, k + 1, `Reel note must read [[reel: part N]] or [[reel: part 1,2]]: ${rl.trim()}`); return; }
    for (const n of rm[1].split(',').map((x) => +x.trim())) if (!reelPartNumbers.has(n)) add('unknown-reel-part', file, k + 1, `[[reel: part ${n}]] but plot/reel-split.md has no part ${n}`);
  });
  let i = 0;
  // title page: leading "Key: value" block
  if (/^(Title|Credit|Author|Authors|Source|Draft date|Date|Contact|Copyright|Notes):/i.test(lines[0] || "")) { while (i < lines.length && lines[i].trim() !== '') i++; }
  let cur = null; let inDialogue = false; let prevBlank = true;
  const startScene = (slug, n) => { cur = { n: scenes.length + 1, file, line: n, slugline: slug, chars: new Set(), lines: 1 }; scenes.push(cur); totalLines += 2; };
  for (; i < lines.length; i++) {
    const raw = lines[i]; const t = raw.trim(); const ln = i + 1;
    if (t === '') { prevBlank = true; inDialogue = false; continue; }
    const wasBlank = prevBlank; prevBlank = false;
    if (/^(#+\s|=\s|~)/.test(t) || /^={3,}$/.test(t)) continue; // sections, synopses, lyrics, page break
    const forced = t.startsWith('.') && !t.startsWith('..');
    const isHead = forced || (wasBlank && (HEAD_START.test(t) || (t === t.toUpperCase() && TIME_HEAD.test(t))));
    if (isHead) {
      inDialogue = false;
      const slug = (forced ? t.slice(1) : t).replace(/\s*#[^#]+#\s*$/, '').trim();
      startScene(slug, ln);
      const nm = (rawLines[i + 1] || '').trim().match(NOTE_RE);
      if (nm) { for (const b of nm[1].split(',').map(x => x.trim()).filter(Boolean)) coveredBeats.add(Number(b)); }
      else add('missing-scene-note', file, ln, `Scene "${slug}" has no [[beats: ...; props: ...]] note on the line after its slugline`);
      const m = slug.match(HEAD_STRICT);
      if (!m) add('bad-prefix', file, ln, `Scene heading "${slug}" must start with INT., EXT. or INT./EXT.`);
      else if (slug !== slug.toUpperCase().replace(/\s+/g, ' ')) add('malformed-slugline', file, ln, `Malformed slugline "${slug}" (expected e.g. INT. LOCATION - DAY, upper case)`);
      const body = (m ? m[2] : slug.replace(HEAD_ANY_PREFIX, '')).trim();
      const parts = body.split(/\s+-\s+/).map(s => s.trim()).filter(Boolean);
      let time = null;
      if (parts.length > 1 && TIMES.some(x => parts[parts.length - 1] === x || parts[parts.length - 1].startsWith(x + ' ') )) time = parts.pop();
      else if (parts.length === 1 && /(?:\s-\s*)$/.test(body)) { /* trailing dash, no time */ }
      if (!time) add('missing-time', file, ln, `Scene has no DAY/NIGHT (or other time) in slugline "${slug}"`);
      else if (!/(DAY|NIGHT|DAWN|DUSK|MORNING|AFTERNOON|EVENING|SUNRISE|SUNSET|DAYBREAK|MIDNIGHT)/.test(time) && parts.length) { /* CONTINUOUS/LATER ok */ }
      cur.time = time;
      const loc = norm(parts[0] || '');
      cur.location = loc;
      if (!loc || !(places.has(loc) || [...places].some(p => loc === p || loc.startsWith(p + ', ')))) {
        add('unknown-location', file, ln, `Location "${parts[0] || ''}" is not in worldbuilding/locations (slugline "${slug}")`);
      }
      continue;
    }
    // transitions
    if (TRANSITION.test(t) || (t.startsWith(">") && !t.endsWith("<"))) { if (cur) { totalLines += 2; cur.lines += 2; } continue; }
    if (!cur) { startScene("(before first slugline)", ln); cur.location = ""; }
    // character cue: all caps, preceded by blank, followed by text line
    const nextLine = (lines[i + 1] || '').trim();
    const isCue = !inDialogue && wasBlank && nextLine !== '' && (t.startsWith('@') || (t === t.toUpperCase() && /[A-Z]/.test(t) && !/^[!>]/.test(t)));
    if (isCue) {
      let name = t.replace(/^@/, '').replace(/\s*\^$/, '');
      name = name.replace(/\s*\([^)]*\)/g, '').trim(); // (V.O.) (O.S.) (CONT'D) etc.
      const key = norm(name);
      cur.chars.add(name);
      if (!cast.has(key)) add('unknown-character', file, ln, `Cue "${name}" is not in the characters registry`);
      inDialogue = true; totalLines += 1; cur.lines += 1; continue;
    }
    if (inDialogue) {
      const isParen = /^\(.*\)$/.test(t);
      const n = isParen ? 1 : wrap(t, 35);
      totalLines += n; cur.lines += n;
      if (!isParen) { totalLines += 0; }
      continue;
    }
    // action
    const n = wrap(t.replace(/^!/, ''), 60);
    totalLines += n; cur.lines += n;
    if (wasBlank) { totalLines += 1; cur.lines += 1; }
  }
}

// beat coverage: every beat # in plot/beat-table.md must be listed by some scene note
const btFile = path.join(dir, 'plot', 'beat-table.md');
if (fs.existsSync(btFile)) {
  for (const l of fs.readFileSync(btFile, 'utf8').split(/\r?\n/)) {
    const c = l.trim().startsWith('|') ? l.trim().split('|')[1] : null;
    if (c && /^\s*\d+\s*$/.test(c) && !coveredBeats.has(Number(c))) add('uncovered-beat', 'plot/beat-table.md', 0, `Beat ${Number(c)} is referenced by no scene note`);
  }
} else if (flags.has('--final')) add('beat-table-missing', 'plot/beat-table.md', 0, 'beat-table missing: cannot check beat coverage');

const pages = Math.round((totalLines / 55) * 10) / 10;
const target = Number(story['target-pages']) || null;
if (target) {
  if (pages > target * 1.2) add('page-count', '', 0, `Estimated ${pages} pages is more than 20% over target-pages ${target}`);
  else if (flags.has('--final') && pages < target * 0.8) add('page-count', '', 0, `Estimated ${pages} pages is more than 20% under target-pages ${target}`);
}
const rows = scenes.map(s => ({ scene: s.n, file: s.file, line: s.line, slugline: s.slugline, characters: [...s.chars], seconds: Math.round(s.lines / 55 * 60) }));
const report = { project: dir, format: story['screenplay-format'] || null, targetPages: target, estimatedPages: pages, estimatedMinutes: Math.round(pages), method: '55 lines/page, action wrapped at 60 cols, dialogue at 35; 1 page = 60 s', files, findings, scenes: rows };

if (flags.has('--json')) console.log(JSON.stringify(report, null, 2));
else {
  console.log(`Project: ${dir}\nFiles: ${files.join(', ')}\nEstimated pages: ${pages}${target ? ` (target ${target})` : ''}  ~${Math.round(pages)} min`);
  console.log('\n#  | Slugline | Characters | ~sec');
  for (const r of rows) console.log(`${String(r.scene).padEnd(2)} | ${r.slugline} | ${r.characters.join(', ') || '-'} | ${r.seconds}`);
  console.log(findings.length ? `\n${findings.length} finding(s):` : '\nNo findings.');
  for (const f of findings) console.log(`  [${f.type}] ${f.file}${f.line ? ':' + f.line : ''} ${f.message}`);
}
process.exit(findings.length ? 1 : 0);
