# Verification: add-dashboard-reels-and-needs-you

Run 2026-12-13 in a Linux cloud container (ffmpeg 6.1.1, Node 22, no GPU). Branch `claude/fs-dashboard`, created from the local branch `claude/fs-final-check` (it supplies `tools/lib/qc.mjs`), which already contains origin/main.

**Status: not archived.** 6 of 7 tasks done; 3.3 (full `npm run e2e` with the reels cut) is left to the integrator.

| task | command | expected | actual | result |
|---|---|---|---|---|
| 1.x, 3.1 | `node tools/fixtures/make_dashboard_fixtures.mjs <scratch>/dfx`, then `node tools/dashboard.mjs --films <scratch>/dfx --out <scratch>/dfx/out.html` and `--json` | reel film: 2 parts, 7 waiting items (director changes_requested, final_cut pending, reels cut pending, voice QA fail, TTS waiting, sound needed, failed shot); plain film: none, no reel tab | exactly that; page has 2 x 5 JPEG data URIs, part 1 `first-second gate: pass`, part 2 `first-second gate: still_open`; page script passes `node --check` | PASS |
| 1.2 | second `dashboard.mjs` run on the same folder | no `(new)` frames: cache by file hash hit | 0 `(new)` markers; `render/dashboard-frames/<hash>/` holds t0000..t2000.jpg + gate.json per part | PASS |
| 3.1 | `node tools/e2e.mjs --no-cuts` (with the new marked block) | exit 0 | `E2E PASS in 158 s`, exit 0. Block checks: needs kinds, rehook beside next big question, strip verdicts, button prompt in `data-prompt`, storage panel, cache hit, `--no-frames`, empty PATH (page says ffmpeg is not on PATH, exit 0), film tree and fixture tree unchanged, source has no delete/rename call, `--watch --interval 0.3` rebuilt after a file edit and exited 0 on SIGINT (`stopped after 2 build(s)`), `--watch --json` exits 2 | PASS |
| 3.2 | `node tools/workflow_check.mjs` | exit 0 | `workflow contract: 8 stage(s), 19 skill(s), 29 stage tool(s)` `OK` | PASS |
| 3.2 | `npm run spec:validate` | exit 0 | `Totals: 20 passed, 0 failed (20 items)` | PASS |
| 3.3 | `npm run e2e` (reels cut) | exit 0 | NOT RUN (10+ min; the integrator runs it). The branch of the block that needs the real reel film (2 parts with draft and final, 10 frames, four loop fields on the film) only executes there | NOT RUN |
| - | clicking the copy buttons in a browser (clipboard API on https/localhost, textarea fallback on file://) | works | NOT RUN: no browser in this container; only the page script's syntax and the button markup / prompt text were checked | NOT RUN |

## Decisions where the brief is silent

See design.md 3-7: frame width 160 px; gate "waiting" only once its stage is under way; voice QA `fail` only; TTS lines waiting = status `todo` while the voices stage is open; watch interval 2 s (min 0.2); signature skips the page and cache folders; shot clips and reference videos are "keep" with no command.

## Not run

The reels-cut e2e; a real browser; the dashboard on a film with real (non-fixture) reel parts.


## Integration run (branch claude/favstash-borrowings, 2026-12-13)

`node tools/workflow_check.mjs` exit 0; `npm run spec:validate` exit 0 (25 passed); `npm run e2e` as one command exit 0 (no-cuts run PASS in 161 s, full reels run PASS in 901 s) with this change's e2e steps in the output.

## Review follow-up (integration)

Fixed after review: blink times no longer overlap spoken words after frame rounding (fuzz: 700 of 5267 overlapped before, 0 after; e2e now has a dense-speech check); the first-shot opening rule is skipped with a warning when a part opens mid-shot (`in` > 0); the synced-mix peak tolerance is the named constant `SFX_TP_TOLERANCE` (0.3 dB, so the real limit is -2.2 dBTP) and `--tp` over the ceiling prints a notice; `capture_style --setup-python` exits 2 when the venv would sit inside the repo (unless `--force`); the storage panel marks TTS output and render/tmp as not safe to clear and prints a PowerShell command on Windows; e2e reports whether the opencv selftest ran or was skipped; the dashboard header says it writes one git-ignored frame cache.
Checks (one command, after merging origin/main, which had not moved): `node tools/workflow_check.mjs && npm run spec:validate && npm run e2e` exit 0 in 1144 s (--no-cuts pass 188 s, reels pass 956 s). opencv selftest path: SKIPPED in e2e (no scratch venv here).
