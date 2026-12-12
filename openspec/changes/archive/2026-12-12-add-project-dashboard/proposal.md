## Why

A film project is spread over many files: `story.md` and registries, plot checks, Fountain sequences, direction JSON, set glbs, shot clips, voice WAVs, sound with licences, the manifest and the final MP4. Today the only overview is `manifest.mjs status` and `report` in a terminal, one film at a time. The user asked for one dashboard that shows every project as a table, and per project its details, story, files in readable form, generated assets, results and outputs, organised.

## What Changes

- **`tools/dashboard.mjs`** (`npm run dashboard`): reads every project in `films/` (a folder with `story.md` or `production-manifest.json`) and writes one self-contained HTML page, `films/dashboard.html` (git-ignored). No dependencies, no network, read-only on film folders.
- Summary table: project, title and logline, format, 8-stage progress, next step, the four gates, shots rendered, voice lines, sounds sourced, final (or draft) film, last update.
- Per project, in a `<details>` with tabs: Overview (stage cards with notes, gates, film players), Story (story.md, character and location cards, beat table, plot and loop checks, reel split), Screenplay (screenplay layout, breakdown, continuity reports), Direction (director card, scenes, sets, shots with time, camera, what we see, dialogue), Assets (set glbs, shot clips, cast voices, dialogue lines with players, sound cues with licence, credit and source, LICENSES.csv, mix), Results (problems, stage notes, render results, edit timeline, credits, raw manifest), Files (every file grouped by folder; Markdown, Fountain, JSON and CSV rendered, media playable).
- Paths in the page are relative to it, so videos and audio play from the repo.
- The studio refreshes the page at the end of every run (End of run step). `tools/e2e.mjs` checks it on the finished e2e film.

## Capabilities

### New Capabilities

### Modified Capabilities

- `studio-orchestration`: adds the Project dashboard.

## Impact

- New: `tools/dashboard.mjs`; `package.json` script `dashboard`; `.gitignore` `films/dashboard.html`.
- `tools/workflow.json` support tool; `tools/workflow_check.mjs` accepts support tools named by the studio skill.
- `tools/e2e.mjs`: two dashboard steps.
- Docs: CLAUDE.md Commands, README (Tools, Usage), studio SKILL End of run.
- Risk: low. Read-only; a broken page affects nothing else.
