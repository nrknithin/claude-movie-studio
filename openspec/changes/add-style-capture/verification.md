# Verification: add-style-capture

Run 2026-12-13 in a Linux cloud container (no GPU; Node 22, Python 3.13.18, ffmpeg 6.1.1). The numpy/opencv venv was built in the session scratchpad (`STYLE_VENV=<scratchpad>/style-venv`: `python3 -m venv`, `pip install numpy opencv-python-headless`; numpy 2.5.5, opencv-python-headless 5.1.0.95, the versions pinned in `tools/py/requirements-style.txt`). Nothing was installed in the repo or globally. No real reference reel was used or downloaded; no paid call was made.

**Status: not archived** (the integrator runs the full `npm run e2e` once). Task 3.4 needs the maintainer.

| task | command | expected | actual | result |
|---|---|---|---|---|
| 3.1 | `STYLE_VENV=/nonexistent node tools/capture_style.mjs --selftest` | core path asserts pass; opencv path reported as skipped with a reason | `--- core path`, all checks ok, `SKIP opencv path: no venv at /nonexistent (build it with: ... --setup-python)`, `capture_style selftest: all checks ok`, exit 0 | PASS |
| 3.2 | `STYLE_VENV=<scratchpad>/style-venv node tools/capture_style.mjs --selftest` | core and opencv paths pass, CLI round trip passes | both paths all `ok` (cuts/min 25 and 13.3 and 10 within tolerance, ASL, luma, warmth, saturation, camera static/push/pan_right, caption y 0.78, cuts on words 0.5/0.5, grain and palette present), CLI capture/show/list/use/check, exit 0, about 30 s | PASS |
| 3.1 | `node tools/capture_style.mjs capture x a.mp4` | exit 2, nothing written | `capture needs 2 to 5 reference videos, got 1`, exit 2 | PASS |
| 2.2 | `node tools/workflow_check.mjs` | exit 0 | `workflow contract: 8 stage(s), 19 skill(s), 29 stage tool(s)` `OK`, exit 0 | PASS |
| 2.2 | `npm run spec:validate` | all pass | `Totals: 19 passed, 0 failed (19 items)` | PASS |
| 3.3 | `VOICE_QA_VENV=<scratchpad>/vqa-venv STYLE_VENV=<scratchpad>/style-venv node tools/e2e.mjs --no-cuts` | exit 0 with the new steps | `ok preproduction capture_style --selftest` (29.4 s), `capture_style capture (core only)`, `capture_style use --write`, `preproduction_check (style, no card row)` exit 1 with `[style] director card has no "\| Style \| e2e-style`, `preproduction_check (style row present)` exit 0; `E2E PASS in 156 s`, exit 0 | PASS |

Not run: the full `npm run e2e` with the reels cut (slow; the new block is in the stage-3 section and runs in both passes), a capture from real reels (task 3.4), and a check of caption placement on a real Instagram preview.

Limits seen while building the fixtures (design 8): a fast pan over fine noise lowers the scene score of the cut after it, so the fixture puts the pan last; the core zoom estimate needs smooth footage (the opencv path found the push on noisy footage where the core path did not).
