// Project secrets loader. Single source: <repo>/.env (git-ignored; template in .env.example).
// Importing this module loads .env into process.env without overriding variables already set in the real environment.
// Values are never printed. setEnvVar() updates/creates one KEY=value line in .env (used by `freesound.mjs oauth`).
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ENV_FILE = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '.env');

function parse(text) {
  const out = {};
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const i = line.indexOf('=');
    if (i < 1) continue;
    let v = line.slice(i + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    out[line.slice(0, i).trim()] = v;
  }
  return out;
}

export function loadEnv() {
  // A missing .env is fine: keys may come from the real environment (e.g. cloud environment variables).
  if (existsSync(ENV_FILE)) {
    for (const [k, v] of Object.entries(parse(readFileSync(ENV_FILE, 'utf8')))) {
      if (process.env[k] === undefined || process.env[k] === '') process.env[k] = v;
    }
  }
  // Freesound: the app's "Client secret / API key" is the token-auth key.
  if (!process.env.FREESOUND_API_KEY && process.env.FREESOUND_CLIENT_SECRET) process.env.FREESOUND_API_KEY = process.env.FREESOUND_CLIENT_SECRET;
}

export function setEnvVar(name, value) {
  if (!/^[A-Z][A-Z0-9_]*$/.test(name)) throw new Error(`bad env var name: ${name}`);
  const lines = existsSync(ENV_FILE) ? readFileSync(ENV_FILE, 'utf8').split(/\r?\n/) : [];
  const idx = lines.findIndex((l) => l.trim().startsWith(`${name}=`));
  if (idx >= 0) lines[idx] = `${name}=${value}`; else {
    while (lines.length && lines[lines.length - 1] === '') lines.pop();
    lines.push(`${name}=${value}`);
  }
  const tmp = join(dirname(ENV_FILE), '.env.tmp');      // git-ignored (.gitignore: .env.tmp)
  writeFileSync(tmp, lines.join('\n') + '\n', 'utf8');
  renameSync(tmp, ENV_FILE);
  process.env[name] = value;
}

loadEnv();
