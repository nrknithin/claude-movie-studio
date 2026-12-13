# Verification: add-opening-hook-rules

Run 2026-12-13 in a Linux cloud container (ffmpeg, Node 22, no GPU; e2e defaults `CAPTURE_FLAGS=--enable-unsafe-swiftshader`). Branch `claude/fs-opening-hooks`, built on `claude/fs-final-check` (the first-second gate module `tools/lib/qc.mjs` was already there; nothing to merge).

**Status: not archived.** 7 of 9 tasks done (3.3 is the integrator's, 3.4 the maintainer's).

| task | command | expected | actual | result |
|---|---|---|---|---|
| 3.2 | `node tools/workflow_check.mjs` | exit 0 | `workflow contract: 8 stage(s), 19 skill(s), 29 stage tool(s)` `OK` | PASS |
| 3.2 | `npm run spec:validate` | exit 0 | `Totals: 20 passed, 0 failed (20 items)` (also `openspec validate add-opening-hook-rules --type change --strict` clean after shortening one requirement) | PASS |
| 3.1, 3.2 | `node tools/e2e.mjs --no-cuts` (twice: after the code, after the docs) | exit 0 | `E2E PASS in 146 s` and `E2E PASS in 120 s`, exit 0; the 14 `hooks` steps ran (cut_plan with 3 variants, pick a and b, 1 variant and a body clash refused with exit 1, validate part warning, unexplained = exit 1 under `--manifest`, kept-because = exit 0, plot_lint clean, bad hook lines = warnings with exit 0, no cuts.json) | PASS |
| 1.2 | `node tools/plot_lint.mjs` on a copy of the e2e fixture (reel-split without the new fields) | no finding, no warning | `0 warning, 4 note` (no Opening line / Muted line), `No findings.`; rehook pairing printed for both parts | PASS |
| 1.2 | `node tools/plot_lint.mjs films/_lint` | unchanged | `warning: 1`, `note: 1`, `No findings.` (counts come from its plot-check.md, not reel-split) | PASS |
| 1.1 | `node tools/validate_shots_ext.mjs tools/fixtures/e2e/shots/direction/shots.json` (no cuts.json) | no part finding | none | PASS |
| 1.3 | `cut_plan` on the e2e fixture without variants | cuts.json parts unchanged | part 1 `S01 S02 R01[24:672]`, part 2 `S03 R01`, no `openings` key | PASS |
| 3.3 | `npm run e2e` (reels cut) | exit 0 | NOT RUN (10+ min; integrator). The reel-split of the reels e2e is only linted here by a direct run | NOT RUN |
| 3.4 | muted test and opening pick on a real draft | maintainer | NOT DONE | OPEN |

## Decisions where the brief is silent

See design.md 4-5: `OPENING_LINE_MAX_S` 3, `OPENING_WPS` 2.5 (only to estimate an opening line without `(~N s)`), variants 2-3, the sound-word list for the muted line, the lead-in pattern. Missing optional fields are notes, not warnings. The per-part rule is a warning with the existing kept-because mechanism, not a hard error like the film's first shot.

## Not run

The reels e2e; render or compose of opening variants (the variants are planned by `cut_plan` and rendered through the existing `cutShotIds` path, but no clip of an unpicked variant was rendered here); a real draft with the sound off.


## Integration run (branch claude/favstash-borrowings, 2026-12-13)

`node tools/workflow_check.mjs` exit 0; `npm run spec:validate` exit 0 (25 passed); `npm run e2e` as one command exit 0 (no-cuts run PASS in 161 s, full reels run PASS in 901 s) with this change's e2e steps in the output.

## Review follow-up (integration)

Fixed after review: blink times no longer overlap spoken words after frame rounding (fuzz: 700 of 5267 overlapped before, 0 after; e2e now has a dense-speech check); the first-shot opening rule is skipped with a warning when a part opens mid-shot (`in` > 0); the synced-mix peak tolerance is the named constant `SFX_TP_TOLERANCE` (0.3 dB, so the real limit is -2.2 dBTP) and `--tp` over the ceiling prints a notice; `capture_style --setup-python` exits 2 when the venv would sit inside the repo (unless `--force`); the storage panel marks TTS output and render/tmp as not safe to clear and prints a PowerShell command on Windows; e2e reports whether the opencv selftest ran or was skipped; the dashboard header says it writes one git-ignored frame cache.
Checks (one command, after merging origin/main, which had not moved): `node tools/workflow_check.mjs && npm run spec:validate && npm run e2e` exit 0 in 1144 s (--no-cuts pass 188 s, reels pass 956 s). opencv selftest path: SKIPPED in e2e (no scratch venv here).
