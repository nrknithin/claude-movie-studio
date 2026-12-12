## 1. Contract

- [x] 1.1 Write `tools/workflow.json` for the current 8 stages from `.claude/skills/studio/SKILL.md` and the tools' usage headers.
- [x] 1.2 Write `tools/workflow_check.mjs` per design 1-2 (`--json` option); add it to CLAUDE.md Commands.
- [x] 1.3 Fix whatever it finds. Expected: `plot/reel-split.md` has no reader until `add-story-cuts` lands, so declare it a deliverable for now.

## 2. End-to-end run

- [x] 2.1 Build `tools/fixtures/e2e/<stage>/`: 3-beat story, plot check, 2-scene screenplay, sets.json, 3-shot `shots.json` (glbs generated, manifest created by the run).
- [x] 2.2 Write `tools/tts_mock.mjs` and the compose `--allow-mock` guard (design 5).
- [x] 2.3 Write `tools/e2e.mjs` per the proposal and design 3-6; `npm run e2e`.
- [x] 2.4 Governance: add the Single-workflow rule to the archive checklist in `.github/pull_request_template.md` and CLAUDE.md.

## 3. Verify

- [x] 3.1 `node tools/workflow_check.mjs` exits 0.
- [x] 3.2 Delete one `writes` entry from a copy of the contract → exit 1 naming the stage and file.
- [x] 3.3 `npm run e2e` exits 0 in the cloud session; the log shows 8 stages `done`, the resume skip, and the final MP4 duration.
- [x] 3.4 `compose.mjs --final` on a film with a mock line and no `--allow-mock` → exit 1 naming the line.
