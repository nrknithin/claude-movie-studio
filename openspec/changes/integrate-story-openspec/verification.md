# Integration verification

- `npm run spec:validate` passed all 26 checks.
- `node tools/workflow_check.mjs` passed for 8 stages, 25 skills and 34 stage tools.
- `npm run test:canon` passed, including scoped changes to voice and mix dependencies and recovery.
- `npm run e2e` completed the no-cuts run in 294 seconds. The workspace restarted during the second run. The command did not exit successfully as a single invocation.
- Resumed the existing cuts fixture with `node tools/render.mjs films/_e2e-run --final --cut reels --workers 4`. It reused 517 frames and rendered 155. Ran the remaining sections of tools/e2e.mjs against that fixture in temporary continuation scripts, correcting their module paths. The final checks passed for denial, approval, interrupted commit recovery, stale S03 and R01, unchanged earlier clips and dialogue, second sync and manifest validation.

Reviewed fixture results for the 22.79 second full film, English and Malayalam outputs, and the 30.71 and 30.00 second reels. The automated checks covered caption placement, audio, opening frames, dashboards and hook selection. These results do not constitute creative approval for a film. Repeat the uninterrupted suite before archive.
