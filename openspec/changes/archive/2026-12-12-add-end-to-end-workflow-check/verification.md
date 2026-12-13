# Verification: add-end-to-end-workflow-check

Run 2026-12-12 in a Linux cloud container (4 cores, no GPU, Node 22, ffmpeg 6.1.1, python3, Chrome with software WebGL: `tools/e2e.mjs` sets `CAPTURE_FLAGS=--enable-unsafe-swiftshader` on Linux). No network calls, no paid generators.

**Status: archived 2026-12-12.**

## Found and fixed while building

- **`render.mjs` reopened a finished stage.** `render --final` set `stages.shots` back to `in_progress` after voices, sound and edit were `done`, so `manifest validate` failed on the final film. Now a draft render only opens `shots` when it is not `done` (a rerun goes through `manifest reset --from shots`), and a final render touches the `final` stage. The log line prints the stage that matches the mode.
- **Silent characters are missing from `scenes[]`.** `fountain_breakdown.mjs` takes a scene's characters only from dialogue cues, so a character who is in a shot but never speaks fails `scene_continuity` (`CHAR_NOT_IN_SCENE`). The fixture gives Odd a line. The gap stays open; it belongs to `add-character-pipeline` (characters on screen).
- **Contract findings on the first run (8).** Manifest bookkeeping fields had no declared reader, and the sound stage read `manifest:timeline` before any stage wrote it. Fixed in the contract with true readers: `manifest sync` in the shots stage writes `timeline`; screenplay and preproduction read the previous gate; preproduction_check reads `direction`; compose reads `audio.mix`. `production-manifest.json`, `manifest:story` and the edit `manifest:outputs` are deliverables.
- Fixture and run folder: the tools resolve films under `films/`, so the run folder is `films/_e2e-run` (git-ignored), not `$TMPDIR`. The fixture lives in `tools/fixtures/e2e/<stage>/` (text only; e2e builds the set glbs with `tools/fixtures/make_fixture_glb.mjs`). Proposal, design and spec text were updated to match.

## Results

| task | command | expected | actual | result |
|---|---|---|---|---|
| 1.1-1.3 | `node tools/workflow_check.mjs` | exit 0 | `workflow contract: 8 stage(s), 18 skill(s), 18 stage tool(s)` `OK`, exit 0 | PASS |
| 3.1 | same | exit 0 | as above | PASS |
| 3.2 | copy of the contract with `direction/sets.json` removed from the preproduction and shots `writes`; `workflow_check --contract <copy>` | exit 1 naming the stage and file | `[producer] preproduction: reads "direction/sets.json" but no stage up to preproduction writes it`, `[producer] shots: …`, exit 1. A second copy (extra read `audio/missing.wav`, `tools/mix.mjs` removed) gives `[producer] voices`, `[tools] … tools/mix.mjs …`, `[orphans] tools/mix.mjs`, exit 1. Missing contract file: exit 2 | PASS |
| 3.3 | `npm run e2e` | exit 0; 8 stages done, resume skip, final duration | `E2E PASS in 21 s: films/_e2e-run/out/_e2e-run-final.mp4 (17.42 s), resume skipped S01`; `all 8 stages done, final MP4 17.42 s (draft 17.42 s)`; `manifest validate` exit 0; exit 0. `--json` gives the same steps as JSON | PASS |
| 3.4 | `node tools/compose.mjs films/_e2e-run --final` (run kept with `--keep`, final_cut approved, 2 mock lines) | exit 1 naming the lines | `compose: 2 mock voice line(s) (S01 Mara, S02 Odd); generate real lines in the voices stage, or pass --allow-mock (e2e only)`, exit 1. Also a step of every e2e run (`compose --final refused (mock)`) | PASS |
| - | `npm run spec:validate` | exit 0 | `Totals: 20 passed, 0 failed` | PASS |

Additional checks: e2e also asserts `compose --final` exits 1 before the final_cut gate is approved; `node tools/manifest.mjs validate films/_smoke` → `manifest valid` after the render.mjs change; `node tools/env_keys_check.mjs` exit 0.
