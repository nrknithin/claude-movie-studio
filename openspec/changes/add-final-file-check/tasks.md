## 1. Checks

- [x] 1.1 `tools/lib/qc.mjs`: constants, `firstSecondGate`, `saveFirstSecondFrames`, `analyse` (black, frozen, silent, loudness, true peak), `captionPlacement`, `qcFile` (design 2-4).
- [x] 1.2 `tools/lib/qc_film.mjs` and `tools/qc_final.mjs`: targets from the manifest, reports in `out/qc/`, manifest `qc`, `--summary`, `--json`, `--strict`, `--file`.
- [x] 1.3 `compose.mjs` runs the check after each file; errors exit 1 after writing; `--ignore-qc`.

## 2. Workflow

- [x] 2.1 Manifest schema `qc`; `manifest.mjs report` line; `workflow.json` (edit and final stage tools and outputs, fixture stand-in).
- [x] 2.2 Studio skill: final_cut gate shows the check (design 5); CLAUDE.md, README, MEMORY, NOTICE.

## 3. Proof

- [x] 3.1 `tools/fixtures/make_qc_fixtures.mjs` and e2e steps (design 9).
- [x] 3.2 `node tools/workflow_check.mjs`, `npm run spec:validate`, `node tools/e2e.mjs --no-cuts` pass.
- [x] 3.3 Full `npm run e2e` (with the reels cut) passes: the integrator runs it once (the reel parts' first-second gate and caption note are asserted there).
- [ ] 3.4 Maintainer: confirm the caption position on a real Instagram preview (design 6).
