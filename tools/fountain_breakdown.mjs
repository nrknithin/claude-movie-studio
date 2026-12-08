#!/usr/bin/env node
// fountain_breakdown.mjs - production breakdown of the assembled screenplay. Zero deps.
// Usage: node tools/fountain_breakdown.mjs <film-project-dir>
// Reads: screenplay/<id>.fountain (<id> = project folder name; run tools/fountain_assemble.mjs first),
//        characters/*.md and worldbuilding/locations/*.md (registry files).
// Writes: screenplay/breakdown.md with three tables - locations (from sluglines), characters (from cues) and props
//        (from the scene note [[beats: ...; props: a, b]]) - each with the scene numbers where it appears.
// Exit: 0 ok, 1 a location or character has no registry file (named in the output; breakdown.md is still written),
//       2 usage error, no story.md, or no assembled screenplay.
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const pos = args.filter(a => !a.startsWith('--'));
if (pos.length !== 1 || args.some(a => a.startsWith('--'))) {
  console.error('Usage: node tools/fountain_breakdown.mjs <film-project-dir>');
  process.exit(2);
}
const dir = path.resolve(pos[0]);
if (!fs.existsSync(path.join(dir, 'story.md'))) { console.error(`Not a story project (no story.md): ${dir}`); process.exit(2); }
const id = path.basename(dir);
const spFile = path.join(dir, 'screenplay', `${id}.fountain`);
if (!fs.existsSync(spFile)) { console.error(`No assembled screenplay ${spFile} (run node tools/fountain_assemble.mjs first)`); process.exit(2); }

const norm = s => s.toUpperCase().replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();
const slugOf = s => s.toLowerCase().replace(/['‘’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
function frontmatter(file) {
  const m = fs.readFileSync(file, 'utf8').replace(/^﻿/, '').match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const out = {}; if (!m) return out; let key = null;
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
  const d = path.join(dir, ...sub); const ids = new Set();
  if (!fs.existsSync(d)) return ids;
  for (const f of fs.readdirSync(d)) {
    if (!f.endsWith('.md') || f.startsWith('_')) continue;
    ids.add(norm(path.basename(f, '.md').replace(/-/g, ' ')));
    const fm = frontmatter(path.join(d, f));
    if (fm.name) ids.add(norm(String(fm.name)));
    for (const a of [].concat(fm.aliases || [])) if (a) ids.add(norm(String(a)));
  }
  return ids;
}
const cast = registry(['characters']);
const places = registry(['worldbuilding', 'locations']);

const TIMES = ['DAY', 'NIGHT', 'DAWN', 'DUSK', 'MORNING', 'AFTERNOON', 'EVENING', 'SUNRISE', 'SUNSET', 'CONTINUOUS', 'LATER', 'MOMENTS LATER', 'SAME', 'SAME TIME', 'DAYBREAK', 'MIDNIGHT'];
const HEAD_START = /^(INT\.?\/EXT|EXT\.?\/INT|INT|EXT|EST|I\/E)(\.|\s|$)/i;
const HEAD_PREFIX = /^(INT\.?\/EXT\.?|EXT\.?\/INT\.?|I\/E\.?|INT\.?|EXT\.?|EST\.?)\s+/i;
const TIME_HEAD = new RegExp(' - (?:' + TIMES.join('|') + ')(?: .*)?$');
const NOTE_RE = /^\[\[\s*beats:\s*([0-9,\s]*?)\s*;\s*props:\s*(.*?)\s*\]\]\s*$/i;
const TRANSITION = /^(?:[A-Z ]+ TO:|FADE (?:IN|OUT)\.?|FADE TO BLACK\.?|THE END\.?|FADE IN:)$/;

const raw = fs.readFileSync(spFile, 'utf8').replace(/^﻿/, '').replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ''));
const rawLines = raw.split(/\r?\n/);
const lines = raw.replace(/\[\[[\s\S]*?\]\]/g, m => m.replace(/[^\n]/g, '')).split(/\r?\n/);

const locs = new Map(); const chars = new Map(); const props = new Map();
const hit = (map, key, scene, label) => { if (!map.has(key)) map.set(key, { label, scenes: [] }); const e = map.get(key); if (!e.scenes.includes(scene)) e.scenes.push(scene); };
let i = 0, scene = 0, inDialogue = false, prevBlank = true;
if (/^(Title|Credit|Author|Authors|Source|Draft date|Date|Contact|Copyright|Notes):/i.test(lines[0] || '')) while (i < lines.length && lines[i].trim() !== '') i++;
for (; i < lines.length; i++) {
  const t = lines[i].trim();
  if (t === '') { prevBlank = true; inDialogue = false; continue; }
  const wasBlank = prevBlank; prevBlank = false;
  if (/^(#+\s|=\s|~)/.test(t) || /^={3,}$/.test(t)) continue;
  const forced = t.startsWith('.') && !t.startsWith('..');
  if (forced || (wasBlank && (HEAD_START.test(t) || (t === t.toUpperCase() && TIME_HEAD.test(t))))) {
    inDialogue = false; scene++;
    const slug = (forced ? t.slice(1) : t).replace(/\s*#[^#]+#\s*$/, '').trim();
    const parts = slug.replace(HEAD_PREFIX, '').split(/\s+-\s+/).map(s => s.trim()).filter(Boolean);
    if (parts.length > 1 && TIMES.some(x => parts[parts.length - 1] === x || parts[parts.length - 1].startsWith(x + ' '))) parts.pop();
    const name = (parts[0] || '').trim();
    if (name) hit(locs, norm(name), scene, norm(name));
    const nm = (rawLines[i + 1] || '').trim().match(NOTE_RE);
    if (nm) for (const p of nm[2].split(',').map(x => x.trim().toLowerCase()).filter(Boolean)) hit(props, p.replace(/\s+/g, ' '), scene, p);
    continue;
  }
  if (TRANSITION.test(t) || (t.startsWith('>') && !t.endsWith('<'))) continue;
  const nextLine = (lines[i + 1] || '').trim();
  if (!inDialogue && wasBlank && nextLine !== '' && (t.startsWith('@') || (t === t.toUpperCase() && /[A-Z]/.test(t) && !/^[!>]/.test(t)))) {
    const name = t.replace(/^@/, '').replace(/\s*\^$/, '').replace(/\s*\([^)]*\)/g, '').trim();
    if (name) hit(chars, norm(name), scene || 1, name);
    inDialogue = true;
  }
}

const problems = [];
for (const [k, e] of locs) {
  const ok = places.has(k) || [...places].some(p => k.startsWith(p + ', ') || k.startsWith(p + ' - '));
  if (!ok) problems.push(`location "${e.label}" has no registry file worldbuilding/locations/${slugOf(e.label)}.md`);
}
for (const [k, e] of chars) if (!cast.has(k)) problems.push(`character "${e.label}" has no registry file characters/${slugOf(e.label)}.md`);

const propNode = p => 'PROP_' + p.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
const table = (head, map, extra) => [head, head.replace(/[^|]/g, '-'), ...[...map.values()].map(e => `| ${extra ? extra(e) : e.label} | ${e.scenes.join(', ')} |`)].join('\n');
const md = [
  `# Breakdown - ${id}`, '',
  `Generated by tools/fountain_breakdown.mjs from screenplay/${id}.fountain (${scene} scene(s)).`, '',
  '## Locations', '', table('| Location | Scenes |', locs), '',
  '## Characters', '', table('| Character | Scenes |', chars), '',
  '## Props', '', props.size ? table('| Prop | Scenes |', props, e => `${e.label} (${propNode(e.label)})`) : '(none listed in scene notes)', '',
].join('\n');
fs.writeFileSync(path.join(dir, 'screenplay', 'breakdown.md'), md, 'utf8');
console.log(`Wrote ${path.join(dir, 'screenplay', 'breakdown.md')}: ${locs.size} location(s), ${chars.size} character(s), ${props.size} prop(s)`);
if (problems.length) { console.log(`${problems.length} problem(s):`); for (const p of problems) console.log(`  [missing-registry] ${p}`); }
process.exit(problems.length ? 1 : 0);
