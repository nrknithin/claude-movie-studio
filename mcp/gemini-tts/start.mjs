#!/usr/bin/env node
// start.mjs - OS-independent launcher for the studio-tts MCP server (Windows, macOS, Linux, cloud containers).
// .mcp.json runs `node mcp/gemini-tts/start.mjs`; everything else is resolved from this file's own location:
//   1. installs the server's dependencies on first run (npm ci, output to stderr: stdout is the MCP channel),
//   2. loads the repo-root .env without overriding variables already set (cloud environment variables win),
//   3. defaults TTS_OUTPUT_DIR to <repo>/films/_tts-out,
//   4. starts src/server.js.
// Never prints key values.
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseEnv } from 'node:util';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');

if (!existsSync(join(HERE, 'node_modules', '@modelcontextprotocol', 'sdk'))) {
  console.error('[studio-tts] installing dependencies (first run) ...');
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const args = existsSync(join(HERE, 'package-lock.json')) ? ['ci', '--omit=dev', '--no-audit', '--no-fund'] : ['install', '--omit=dev', '--no-audit', '--no-fund'];
  const r = spawnSync(npm, args, { cwd: HERE, stdio: ['ignore', 2, 2], shell: process.platform === 'win32' });
  if (r.status !== 0) { console.error(`[studio-tts] npm ${args[0]} failed (exit ${r.status}); run it by hand in ${HERE}`); process.exit(1); }
}

const envFile = join(ROOT, '.env');
if (existsSync(envFile)) {
  for (const [k, v] of Object.entries(parseEnv(readFileSync(envFile, 'utf8').replace(/^﻿/, '')))) {
    if (process.env[k] === undefined || process.env[k] === '') process.env[k] = v;
  }
}
process.env.TTS_OUTPUT_DIR ||= join(ROOT, 'films', '_tts-out');

await import(pathToFileURL(join(HERE, 'src', 'server.js')).href);
