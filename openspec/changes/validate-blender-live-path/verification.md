# Verification: validate-blender-live-path

Run 2026-12-08 in a Linux cloud container (Node 22, ffmpeg 6.1.1, Chrome with `CAPTURE_FLAGS="--enable-unsafe-swiftshader"`). No Blender is reachable here: only group 1 tasks 1.1–1.5 and the verify tasks that need no live Blender were done. `G` = `tools/glb_inspect.mjs`. Scratch films are copies of `films/_smoke` (sets `kitchen` S01 0–48, S02 48–96; `yard` S03) with a fixture glb from `tools/fixtures/make_fixture_glb.mjs`; renders use `--ignore-gate` (fixtures).

**Status: not archived.** 1.6 was approved by the maintainer on 2026-12-08 and the rules were added; group 2 and verify tasks 3.1 (live part), 3.2–3.9, 3.11, 3.12 need the live Blender session on the laptop.

## Found and fixed while verifying

3.14 first failed in a way the planned check would have hidden. A finished `LoopOnce` + `clampWhenFinished` three.js action is left `paused`. `AnimationMixer.setTime()` zeroes the action's time, but a paused action never advances again. So once a set/character clip had ended, every frame after the first one a capture process rendered showed the clip's **first** pose instead of holding the last. The first frame showed the correct end pose, so the output also depended on where a resumed capture started. Fix in `render/player.mjs`: `a.reset()` on every world action before `mixerWorld.setTime()`. The camera path was not affected, because `stopAllAction()` resets per frame.

## Results

| task | command | expected | actual | result |
|---|---|---|---|---|
| 3.1 (static part) | `grep -n "get_scene_info" .claude/skills/blender-build/SKILL.md` | in step 1 after `get_addon_status` | line 52 `get_addon_status …`, line 53 `then get_scene_info …` (step 1) | PASS; live part (Blender 5.3.x, addon current) OPEN |
| 3.3 (pre part) | `grep -c "shim-live-test: PASS" MEMORY.md`; `grep -n "live-test.md first" .claude/skills/blender-build/SKILL.md` | 0; match | `0`; line 48 `No marker → run references/live-test.md steps 0-10 first …` exit 0 | PASS; post-2.3 part OPEN |
| 3.2 (first part) | `node -p "require('./.claude/settings.json').permissions.deny"` | the three blender patterns | `[ 'Bash(blender*)', 'Bash(*blender.exe*)', 'PowerShell(*blender*)' ]` | PASS. Observed in the cloud session right after the edit: a Bash call whose text contained the `.exe` pattern was refused by the harness (permission denied), so the rules load. The `blender -b` refusal itself is left for the laptop (not attempted here: it would breach the no-headless rule if the rule did not match) |
| 3.8 (non-live part) | `node tools/manifest.mjs set <slid> sets.kitchen.status failed`; `manifest sync <slid>` | exit 0; `failed` kept | `set sets.kitchen.status = "failed"` exit 0; after sync `status: 'failed'`, `glb: 'export/kitchen.glb'` | PASS; live export raising for `CAM_S03` OPEN |
| 3.10 | `grep -n "no round 3\|at most 2" .claude/skills/blender-build/references/director-review.md` | exit 0; DRAFT export + ask the user | exit 0 (lines 28, 31); text: "export anyway as DRAFT … ask the user for a decision (no round 3)", "At most 2 rounds per set … the user is asked (AskUserQuestion …)" | PASS |
| 3.13 | `make_fixture_glb.mjs … kitchen … --animate abs --lens 35:50`; `render.mjs <zoom> --draft --debug --shots S01,S02 --keep-frames` | burn-in 35 mm first frame, between on middle, 50 mm last | exit 0; burn-in f0 `35.0 mm`, f24 `42.7 mm`, f47 `50.0 mm`; S02 f48 `35.0 mm`; source `glb+clip:global+lens` | PASS |
| 3.14 | `make_fixture_glb.mjs … kitchen … --char-clip 2` (CHR boxes walk 2 m over 0–2 s), grain 0; `render.mjs <loop> --draft --shots S01,S02 --keep-frames --force` | frames after 2 s identical (held pose) | after the fix: S02 (2.0–3.96 s) 1 distinct md5 of 48, equal to the true end pose; a fresh capture of frames 70–72 gives the same md5 (resume-safe); S01 (0–1.96 s) 48 of 48 distinct (it moves). Before the fix: 2 distinct, frames 49–95 at the start pose | PASS (after fix) |
| 3.15 | `make_fixture_glb.mjs … kitchen … --animate slid`; `G` shows `CAM_S02_action t 0.000..1.958 s`; `render.mjs <slid> --draft --shots S02`; then `--fallback` | exit 1, shot `failed`, error contains `keyed from 0`; fallback renders, variant `fallback` | exit 1; `[S02] FAILED: CAM_S02 keyed from 0, expected frame_start 48 (re-export with slide_to_zero off)`; manifest `failed`, `draft: CAM_S02 keyed from 0, …`; with `--fallback` exit 0, `rendered`, clip `variant: "fallback"` | PASS |
| 3.16 | `npm run spec:validate` | exit 0 | `Totals: 15 passed, 0 failed`, exit 0 | PASS |

Additional checks:
- `G` on the zoom fixture lists `CAM_S01`/`CAM_S02` with extras `frame_start` 0/48, `lens_mm_start` 35, `lens_mm_end` 50, and animations `CAM_S01_action t 0.000..1.958`, `CAM_S02_action t 2.000..3.958` (`--json` gives the same numbers). `G` with no argument exits 2; on a non-glb file it exits 1.
- `make_fixture_glb.mjs` without the new options writes byte-identical output to the previous version (`cmp` on the `_smoke` kitchen set).
- `node tools/manifest.mjs validate films/_smoke` → `manifest valid` after the player change.

## Open (maintainer, laptop)

- 2.1–2.3: live-test.md steps 0–10 (11 optional) in Blender 5.3 through the MCP; record the result in MEMORY.md.
- 3.1 live part, 3.2 refusal part, 3.3 post part, 3.4–3.9, 3.11, 3.12.
