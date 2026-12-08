# NOTICE — third-party material in this repo

**Private repository. Do not publish:** the story skills below carry no licence.

| Component | Where | Source | Licence |
|---|---|---|---|
| cinecode (curated subset) | `vendor/cinecode/` | https://github.com/sarpstar/cinecode @ c8a3e7552699360a2b0142c9620882af2069eedb | MIT — Copyright (c) 2026 Sarp Yıldız (@sarpstar). Some styles: MIT — Copyright (c) 2026 LemoLab (`styles/LICENSE-lemo-opuscar`) |
| escapement (lib/ + reference shots) | `vendor/escapement/` | https://github.com/Leonxlnx/escapement @ 02cf7a489e10975f6e18ab3af68d103758220b36 | MIT — Copyright (c) 2026 Leon Lin |
| Story Skills (24 skills + Story CLI `story.js`) | `.claude/skills/<skill>/` | user's own upload, copied from `D:\movie\estate-house\.claude\skills` | none found — unknown terms; local use only |
| gemini-tts MCP server | `mcp/gemini-tts/` (registered as `studio-tts`) | user's own server, copied from `C:\Users\nrkni\Desktop\test\gemini-tts-mcp` (see `mcp/gemini-tts/ORIGIN.md`) | none (no licence file); local use only |
| gemini-tts npm deps | `mcp/gemini-tts/node_modules` | `@modelcontextprotocol/sdk`, `zod` | MIT, MIT; transitive deps keep their own licences (see `mcp/gemini-tts/node_modules`) |
| three.js 0.186.1 | `node_modules/three` (npm) | https://github.com/mrdoob/three.js | MIT |

Sound assets (Freesound and others) are not vendored: each file carries its own licence (CC0 or CC-BY only), recorded per film in `films/<t>/audio/library/LICENSES.csv`.

What was left out and why: see `vendor/cinecode/UPSTREAM.md` and `vendor/escapement/UPSTREAM.md`.
