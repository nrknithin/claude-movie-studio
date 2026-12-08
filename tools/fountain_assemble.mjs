#!/usr/bin/env node
// fountain_assemble.mjs - concatenate screenplay/seq-*.fountain under a title page into screenplay/<id>.fountain. Zero deps.
// Usage: node tools/fountain_assemble.mjs <film-project-dir> [--force]
// <id> is the project folder name (kebab-case title). Refuses to overwrite without --force. Exit: 0 ok, 1 refused/error, 2 usage.
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const force = args.includes('--force');
const pos = args.filter(a => !a.startsWith('--'));
if (pos.length !== 1 || args.some(a => a.startsWith('--') && a !== '--force')) {
  console.error('Usage: node tools/fountain_assemble.mjs <film-project-dir> [--force]');
  process.exit(2);
}
const dir = path.resolve(pos[0]);
const storyFile = path.join(dir, 'story.md');
if (!fs.existsSync(storyFile)) { console.error(`Not a story project (no story.md): ${dir}`); process.exit(2); }
const fm = {};
const m = fs.readFileSync(storyFile, 'utf8').replace(/^﻿/, '').match(/^---\r?\n([\s\S]*?)\r?\n---/);
if (m) for (const l of m[1].split(/\r?\n/)) { const r = l.match(/^([A-Za-z0-9_-]+):\s*(.*)$/); if (r) fm[r[1]] = r[2].trim().replace(/^(["'])(.*)\1$/, '$2'); }
const sp = path.join(dir, 'screenplay');
const seqs = fs.existsSync(sp) ? fs.readdirSync(sp).filter(f => /^seq-.*\.fountain$/.test(f)).sort() : [];
if (!seqs.length) { console.error(`No screenplay/seq-*.fountain files in ${dir}`); process.exit(1); }
const id = path.basename(dir);
const out = path.join(sp, `${id}.fountain`);
if (fs.existsSync(out) && !force) { console.error(`Refusing to overwrite ${out} (use --force)`); process.exit(1); }
const date = new Date().toISOString().slice(0, 10);
const title = [`Title: ${fm.title || id}`, `Credit: Written by`, `Author: ${fm.author || ''}`.trimEnd(), `Draft date: ${date}`].filter(Boolean).join('\n');
const body = seqs.map(f => fs.readFileSync(path.join(sp, f), 'utf8').replace(/^﻿/, '').replace(/\s+$/, '')).join('\n\n');
fs.writeFileSync(out, `${title}\n\n${body}\n`, 'utf8');
console.log(`Wrote ${out} (${seqs.length} sequences: ${seqs.join(', ')})`);
