# Verification: add-final-file-check

Run 2026-12-13 in a Linux cloud container (ffmpeg 6.1.1, Node 22, no GPU, `CAPTURE_FLAGS=--enable-unsafe-swiftshader` by e2e default).

**Status: not archived.** 7 of 9 tasks done; 3.3 (full `npm run e2e` with the reels cut) is left to the integrator, 3.4 is the maintainer's.

| task | command | expected | actual | result |
|---|---|---|---|---|
| 1.1, 3.1 | `node tools/fixtures/make_qc_fixtures.mjs <scratch>/fx`, then `node tools/qc_final.mjs --file <f> --reel --size 270x480 --fps 30` on each | good passes; each failure mode fails its own check | good: PASS; black-open: ERROR first_second (first 0.5 s black) exit 1; still-open: ERROR first_second (still, difference 0) exit 1; frozen: warn frozen 2-5 s exit 0; silent: warn silent 1-4 s exit 0; hot-peak: ERROR true_peak 4.7 dBTP exit 1; no-audio: ERROR streams exit 1 | PASS |
| 1.2 | `node tools/qc_final.mjs films/_e2e-run --summary` on the kept `--no-cuts` run (draft, final, en, ml files) | no errors; warnings listed | 0 errors; warnings only for black stretches (title/credits cards), a silent stretch (mock tone voices end at 4.5 s) | PASS |
| 1.2 | `firstSecondGate` on the fixture film's S01-S03 clips, draft and final | pass | all 6 pass (final S01 flickers: every other frame dark, which the 0.5 s window does not call black) | PASS |
| 1.3 | `node tools/e2e.mjs --no-cuts` (compose runs the check after the draft, final and language files) | exit 0 | `E2E PASS in 144 s`, exit 0; steps `qc_final --summary (the film)`, `manifest validate (qc record)`, `manifest report (qc line)`, 7 fixture files, fade_black, full-film black = exit 0, `--strict` = exit 1 | PASS |
| 2.1 | `node tools/workflow_check.mjs` | exit 0 | `workflow contract: 8 stage(s), 19 skill(s), 29 stage tool(s)` `OK` | PASS |
| 2.2 | `npm run spec:validate` | exit 0 | `Totals: 19 passed, 0 failed (19 items)` | PASS |
| 1.3 | `collectTargets` on a synthetic manifest with reel outputs | reel parts at 1080x1920 (final) and 540x960 (draft) | `[["out/reels/x-part-01-draft.mp4",540,960],["out/reels/x-part-01.mp4",1080,1920]]` | PASS |
| 3.3 | `npm run e2e` (reels cut) | exit 0 | NOT RUN (10+ min; the integrator runs it). The reel-part branch of compose, the first-second gate on real reel parts and the caption note (bottom y 1498, reference 1248) are asserted there but were only exercised here on fixtures and on the 16:9 clips | NOT RUN |
| 3.4 | caption position on a real Instagram preview | maintainer decides | NOT DONE (no tool moves the captions) | OPEN |

## Decisions where the brief is silent

See design.md 3: black window 0.5 s at mean gray 24, still limit 1.5, black/frozen/silent minimum 0.5/2/2 s at -50 dB, loudness -14 +- 2 LUFS, true peak warn above -1 and error above 0 dBTP, `start_pts` tolerance 0.05 s, duration tolerance 0.25 s, 250 MB. A black opening needs every frame of the first 0.5 s black (a flickering opening is not one).

## Not run

The reels-cut e2e; real Instagram preview; any check against a real (non-fixture) film.


## Integration run (branch claude/favstash-borrowings, 2026-12-13)

`node tools/workflow_check.mjs` exit 0; `npm run spec:validate` exit 0 (25 passed); `npm run e2e` as one command exit 0 (no-cuts run PASS in 161 s, full reels run PASS in 901 s) with this change's e2e steps in the output.

## Review follow-up (integration)

Fixed after review: blink times no longer overlap spoken words after frame rounding (fuzz: 700 of 5267 overlapped before, 0 after; e2e now has a dense-speech check); the first-shot opening rule is skipped with a warning when a part opens mid-shot (`in` > 0); the synced-mix peak tolerance is the named constant `SFX_TP_TOLERANCE` (0.3 dB, so the real limit is -2.2 dBTP) and `--tp` over the ceiling prints a notice; `capture_style --setup-python` exits 2 when the venv would sit inside the repo (unless `--force`); the storage panel marks TTS output and render/tmp as not safe to clear and prints a PowerShell command on Windows; e2e reports whether the opencv selftest ran or was skipped; the dashboard header says it writes one git-ignored frame cache.
Checks (one command, after merging origin/main, which had not moved): `node tools/workflow_check.mjs && npm run spec:validate && npm run e2e` exit 0 in 1144 s (--no-cuts pass 188 s, reels pass 956 s). opencv selftest path: SKIPPED in e2e (no scratch venv here).
