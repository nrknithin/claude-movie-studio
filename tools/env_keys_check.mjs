// Key-parity check: names present in .env but missing from .env.example. Reads KEY NAMES only; values are discarded
// at parse time and never printed. A commented `# KEY=` line in .env.example counts as present.
// Exit 0 = every .env key has a template line, 1 = missing keys (names printed), 2 = file error.
// Usage: node tools/env_keys_check.mjs [--env <file>] [--example <file>]
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] ? resolve(args[i + 1]) : d; };
const envFile = opt('--env', join(root, '.env'));
const exampleFile = opt('--example', join(root, '.env.example'));

const NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;
function keyNames(file, allowCommented) {
  const names = new Set();
  for (const raw of readFileSync(file, 'utf8').replace(/^﻿/, '').split(/\r?\n/)) {
    let line = raw.trim();
    if (line.startsWith('#')) { if (!allowCommented) continue; line = line.replace(/^#+\s*/, ''); }
    const i = line.indexOf('=');
    if (i < 1) continue;
    const name = line.slice(0, i).trim().replace(/^export\s+/, '');
    if (NAME.test(name)) names.add(name);          // value (line.slice(i+1)) is never kept
  }
  return names;
}

try {
  if (!existsSync(exampleFile)) { console.error(`missing: ${exampleFile}`); process.exit(2); }
  if (!existsSync(envFile)) { console.log('ok (no .env present)'); process.exit(0); }
  const have = keyNames(exampleFile, true);
  const missing = [...keyNames(envFile, false)].filter((k) => !have.has(k));
  if (missing.length) { console.log('keys in .env missing from .env.example:\n' + missing.map((k) => `  ${k}`).join('\n')); process.exit(1); }
  console.log('ok');
} catch (e) { console.error(`error: ${e.code || 'read failure'}`); process.exit(2); }
