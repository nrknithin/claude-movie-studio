## Why

The gap audit found four governance gaps:
- Draft MP4s and generated WAVs (mix, dialogue, library) are not git-ignored.
- `FREESOUND_API_KEY`, which the code reads, has no `.env.example` line, and `.env`/`.env.example` key parity cannot be checked without reading values.
- A global `@fission-ai/openspec@2.2.0` of unknown origin exists outside the repo.
- The "Upstream assumptions removed" scenario is literally broken by `CLAUDE.md`/`MEMORY.md`, which name the forbidden files as prohibitions, and by the unmodified vendored `vendor/escapement/lib/common.py:20` machine path, which UPSTREAM.md documents and the shim overrides. MEMORY records the user decision that the vendored `lib/` stays unchanged.

## What Changes

- **Git-ignored heavy outputs**: ignore `films/*/out/*-draft.mp4`, `films/*/audio/mix.wav`, `films/*/audio/dialogue/*.wav`, `films/*/audio/library/*.wav` (sidecars and `LICENSES.csv` stay tracked).
- **Secrets only in .env**: add the `FREESOUND_API_KEY=<token>` placeholder (optional alias of `FREESOUND_CLIENT_SECRET`) and `node tools/env_keys_check.mjs`. The tool prints only the key names present in `.env` but missing from `.env.example` (commented `# KEY=` lines count) and never prints values.
- **Project-scoped configuration**: the user's global openspec 2.2.0 predates the studio and stays untouched; the project always uses its pinned local 2.3.0.
- **Upstream assumptions removed** (MODIFIED, spec correction): the search is by whole filename, `CLAUDE.md` and `MEMORY.md` may name the forbidden files as prohibitions, and an unmodified vendored upstream file may keep a machine path that its `UPSTREAM.md` records and the studio overrides at runtime.

## Capabilities

### New Capabilities

### Modified Capabilities
- `project-governance`: MODIFIED Upstream assumptions removed.

## Impact

- Files: `.gitignore`, `.env.example`, new `tools/env_keys_check.mjs`, `CLAUDE.md` Commands.
- No dependencies on other changes; can be built at any time.
- User action: none (spec correction 3 confirmed by the user 2026-12-08; global openspec 2.2.0 left untouched).
- Risk: low.
