# Verification: add-publish-prep

Run 2026-12-13 in a Linux cloud container (no GPU, ffmpeg and ffprobe on PATH). No paid or network call, no Blender. Not archived.

| task | command | expected | actual | result |
|---|---|---|---|---|
| 1.1-1.4 | hand-made film (`films/_pp`, removed afterwards): two 1080x1920 30 fps testsrc parts, one 1280x720 24 fps 44.1 kHz film, `reel-split.md` of the e2e fixture, final_cut approved; `node tools/publish_prep.mjs films/_pp --preset veryfast` | 7 encodes, 3 covers, 7 captions, exit 0 | exit 0, 12 s; every encode 1080x1920 30 fps (film 1280x720 24 fps), duration 6.00 s; checks (h264, yuv420p, bt709, size, fps, duration, faststart, audio) all true; covers at 0.533 s, 0.533 s, 0.333 s | PASS |
| 1.4 | same, `--platforms tiktok` second run | all kept | `kept cover`, `kept tiktok/...`, ledger keeps the other platforms' entries | PASS |
| 1.4 | `--platforms bogus`; final_cut `pending`; `--dry-run` | exit 2; exit 1 naming the gate; dry run lists the work | `unknown platform bogus` exit 2; `final_cut gate is pending ...` exit 1; dry run printed the planned encodes | PASS |
| 1.2 | a part that is a near-black clip, `--ignore-gate --platforms tiktok --parts 1` | brightest frame taken with a warning | `warn cover ...: no frame reached mean luma 35; took the brightest (5.0)`, frame 0 | PASS |
| 1.3 | two-part film with a music item carrying credit text and `cuts.reels` approved (no `final_cut` approval), `--platforms instagram-reels` | credit line in the part caption; reel approval accepted | the part-2 caption holds heading, big question, AI label, `Credits` and the music credit line | PASS |
| 3.1 | `node tools/workflow_check.mjs` | exit 0 | `workflow contract: 8 stage(s), 19 skill(s), 29 stage tool(s)` `OK`, exit 0 | PASS |
| 3.1 | `npm run spec:validate` | exit 0 | `Totals: 19 passed, 0 failed (19 items)` | PASS |
| 2.2, 3.2 | `node tools/e2e.mjs --no-cuts` | exit 0, publish steps ok | `ok publish publish_prep refused (mock voices) exit 1`, `publish_prep` exit 0 (1.5 s, film-16x9 only: the part platforms are skipped with a warning, there are no reel parts), `rerun keeps` exit 0, `--force (same covers)` exit 0, `delivery files 1 encode(s), 1 cover(s), captions with AI label + credits; nothing posted`; `E2E PASS in 122 s` | PASS |
| 3.3 | `npm run e2e` (with the reels cut) | the same block with 7 encodes | NOT RUN (10+ min; left to the integrator). The block's reels branch (six part encodes, reel music credit in the part caption, big question from `reel-split.md`) has not been executed inside e2e | OPEN |
| 3.4 | maintainer review | limits, AI-label wording, a real cover and Instagram preview | NOT DONE | OPEN |

Secret scan before the commit: `git diff --cached --name-only | grep -E '(^|/)\.env$|\.env\.tmp$'` and the `git grep --cached` token scan both printed nothing.

## Decisions where the brief is silent

See design.md: platform limits (decision 2), CRF 16 with preset medium and `-profile:v high` (3), the cover rule and its constants (5), caption layout, credit sections and the credits fallback file (6), audio copied when already AAC 48 kHz (3), `film-16x9` keeps the source size (2), gate rules (8), primary language only (10).


## Integration run (branch claude/favstash-borrowings, 2026-12-13)

`node tools/workflow_check.mjs` exit 0; `npm run spec:validate` exit 0 (25 passed); `npm run e2e` as one command exit 0 (no-cuts run PASS in 161 s, full reels run PASS in 901 s) with this change's e2e steps in the output.

## Review follow-up (integration)

Fixed after review: blink times no longer overlap spoken words after frame rounding (fuzz: 700 of 5267 overlapped before, 0 after; e2e now has a dense-speech check); the first-shot opening rule is skipped with a warning when a part opens mid-shot (`in` > 0); the synced-mix peak tolerance is the named constant `SFX_TP_TOLERANCE` (0.3 dB, so the real limit is -2.2 dBTP) and `--tp` over the ceiling prints a notice; `capture_style --setup-python` exits 2 when the venv would sit inside the repo (unless `--force`); the storage panel marks TTS output and render/tmp as not safe to clear and prints a PowerShell command on Windows; e2e reports whether the opencv selftest ran or was skipped; the dashboard header says it writes one git-ignored frame cache.
Checks (one command, after merging origin/main, which had not moved): `node tools/workflow_check.mjs && npm run spec:validate && npm run e2e` exit 0 in 1144 s (--no-cuts pass 188 s, reels pass 956 s). opencv selftest path: SKIPPED in e2e (no scratch venv here).
