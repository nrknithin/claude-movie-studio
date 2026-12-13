## 1. Rules

- [x] 1.1 `validate_shots_ext.mjs`: first shot of each reel part (and each opening variant) needs action_from_frame_1 or moving_at_start; part warning, kept-because mechanism (design 1).
- [x] 1.2 `tools/lib/cuts.mjs` `lintReelSplit` (severities, big question, opening line, muted) and `reelLinks`; `plot_lint.mjs` prints signals and the rehook pairing (design 4-6).
- [x] 1.3 Opening variants: reel-split fields, `cut_plan.mjs`, `cutShotIds`, validation (design 2-3).

## 2. Skills and docs

- [x] 2.1 story-loops: muted test, opening section, loop-check template, `references/openings.md`.
- [x] 2.2 Studio skill: plot, director and final-cut gate text; CLAUDE.md, README, MEMORY, NOTICE.

## 3. Proof

- [x] 3.1 `tools/fixtures/make_hooks_fixture.mjs` and e2e `hooks` steps (design 9).
- [x] 3.2 `node tools/workflow_check.mjs`, `npm run spec:validate`, `node tools/e2e.mjs --no-cuts` pass.
- [x] 3.3 Full `npm run e2e` (with the reels cut) passes and the e2e reel-split still lints with notes only: the integrator runs it once.
- [ ] 3.4 Maintainer: watch one real draft with the sound off (muted test) and pick the opening variants on real frames.
