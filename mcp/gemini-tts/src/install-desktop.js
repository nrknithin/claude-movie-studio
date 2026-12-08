#!/usr/bin/env node
// Registers this server in Claude Desktop's config: node src/install-desktop.js
// Finds the config (regular + Microsoft Store installs), backs it up, and uses the absolute node path.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const serverJs = path.join(root, "src", "server.js");
const outDir = path.join(root, "tts-output");
const home = os.homedir();

function candidateDirs() {
  if (process.platform === "win32") {
    const dirs = [path.join(process.env.APPDATA || path.join(home, "AppData", "Roaming"), "Claude")];
    const local = process.env.LOCALAPPDATA || path.join(home, "AppData", "Local");
    const pk = path.join(local, "Packages");
    try {
      for (const d of fs.readdirSync(pk))
        if (/^(Anthropic\.)?Claude/i.test(d)) dirs.push(path.join(pk, d, "LocalCache", "Roaming", "Claude"));
    } catch {}
    // Newer Microsoft Store builds move user data (and the live config) to %LOCALAPPDATA%\Claude-Data\claude_<id>.
    const moved = path.join(local, "Claude-Data");
    try {
      for (const d of fs.readdirSync(moved))
        if (/^claude/i.test(d)) dirs.push(path.join(moved, d));
    } catch {}
    return dirs;
  }
  if (process.platform === "darwin") return [path.join(home, "Library", "Application Support", "Claude")];
  return [path.join(process.env.XDG_CONFIG_HOME || path.join(home, ".config"), "Claude")];
}

const entry = { command: process.execPath, args: [serverJs], env: { TTS_OUTPUT_DIR: outDir } };
const dirs = candidateDirs();
const existing = dirs.filter((d) => fs.existsSync(d));
const targets = existing.length ? existing : [dirs[0]];
let ok = 0;

for (const dir of targets) {
  const file = path.join(dir, "claude_desktop_config.json");
  let cfg = {};
  if (fs.existsSync(file)) {
    const raw = fs.readFileSync(file, "utf8").replace(/^﻿/, "");
    try { cfg = raw.trim() ? JSON.parse(raw) : {}; }
    catch (e) { console.log(`SKIPPED ${file}\n  invalid JSON (${e.message}). Fix or delete it, then re-run.`); continue; }
    fs.copyFileSync(file, `${file}.bak-${Date.now()}`);
  } else fs.mkdirSync(dir, { recursive: true });
  cfg.mcpServers = { ...(cfg.mcpServers || {}), "gemini-tts": entry };
  fs.writeFileSync(file, JSON.stringify(cfg, null, 2));
  console.log(`UPDATED ${file}`);
  ok++;
}

console.log(`\nnode:   ${process.execPath}\nserver: ${serverJs}\noutput: ${outDir}`);
console.log(fs.existsSync(path.join(root, ".env")) ? ".env:   found" : ".env:   NOT FOUND (put GEMINI_API_KEY=... next to package.json)");
if (process.env.GEMINI_API_KEY) console.log("WARNING: a GEMINI_API_KEY environment variable is set; it overrides .env. Remove it.");
if (ok) console.log("\nNow fully quit Claude Desktop (system tray -> Quit) and reopen it.");
