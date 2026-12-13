## 1. Data and page

- [x] 1.1 `tools/lib/dashboard_data.mjs`: `reelParts`, `needsYou`, `reviewPrompt`, `frameStrip` (cache by file hash), `storageRows`, `treeSignature` (design 1-7).
- [x] 1.2 `tools/dashboard.mjs`: Reel parts tab, Needs you strip (page and Overview), review buttons with textarea fallback, frame strip, storage panel, `--watch`, `--interval`, `--no-frames`, `--json` fields.

## 2. Workflow

- [x] 2.1 `tools/workflow.json` (dashboard, lib, fixture stand-in), `.gitignore`, studio skill End-of-run text, CLAUDE.md, README, MEMORY, NOTICE.

## 3. Proof

- [x] 3.1 `tools/fixtures/make_dashboard_fixtures.mjs` and the marked e2e block (reel tab, needs, strip, cache hit, no ffmpeg, no frames, read-only, watch).
- [x] 3.2 `node tools/workflow_check.mjs`, `npm run spec:validate`, `node tools/e2e.mjs --no-cuts` pass.
- [x] 3.3 Full `npm run e2e` (with the reels cut) passes: the integrator runs it once (the reel-parts tab on the real fixture film is asserted there).
