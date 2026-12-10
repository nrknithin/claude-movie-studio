# Verification: validate-blender-live-path

Run 2026-12-08 in a Linux cloud container (Node 22, ffmpeg 6.1.1, Chrome with `CAPTURE_FLAGS="--enable-unsafe-swiftshader"`). No Blender is reachable here: only group 1 tasks 1.1–1.5 and the verify tasks that need no live Blender were done. `G` = `tools/glb_inspect.mjs`. Scratch films are copies of `films/_smoke` (sets `kitchen` S01 0–48, S02 48–96; `yard` S03) with a fixture glb from `tools/fixtures/make_fixture_glb.mjs`; renders use `--ignore-gate` (fixtures).

**Status: archived 2026-12-10.** Group 1 in the cloud (2026-12-08); live session on the laptop (2026-12-09); 3.2 confirmed in a CLI session that loads project settings (2026-12-10).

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

## Live run (2026-12-09, laptop)

Windows 11, Blender 5.3.0, MCP for Blender addon 2.3 (protocol 19, up to date), Node 24.22, all calls through the Blender MCP (`execute_blender_code`, `look`, `get_addon_status`, `get_scene_info`). Step outputs are in `films/_smoke/blender/build-log.md` (git-ignored). `LS` = a scratch copy of `films/_smoke` whose `direction/` holds the two live-test shots (set `smoke`) and whose `export/smoke.glb` is the live export.

### Found and fixed

Step 9 first exported every camera channel as `KHR_animation_pointer` (channel `target` without `node`). `gltf_export_kwargs` switched on every boolean exporter option containing "pointer", which on 5.3 includes `export_convert_animation_pointer`. three.js `GLTFLoader` skips channels without `target.node` (GLTFLoader.js:4147), so the player would have shown static cameras. Fix in `vendor/escapement/studio_live.py`: `GLTF_WANT` sets `export_pointer_animation` and `export_convert_animation_pointer` to False and the auto-enable loop is gone (lens zoom already travels as node extras `lens_mm_start`/`lens_mm_end`). Also: a dynamic enum with no readable items (`export_format` on 5.3) is now passed through instead of dropped. Re-run: `dropped []`, each animation targets its own camera.

### Results

| Task | Check | Expected | Actual | Result |
|---|---|---|---|---|
| 2.1 | live-test.md steps 0–10 | each step as listed | all steps as listed after the shim fix (step 2: untitled default scene discarded with the maintainer's OK); log in build-log.md | PASS |
| 2.2 | step 11 hero render S01 (maintainer told first) | 48 PNGs | 48 PNGs `000000.png`..`000047.png`, 6.8 s | PASS |
| 2.3 | MEMORY.md line | PASS or FAIL marker | `shim-live-test: PASS 2026-12-09 …` | PASS |
| 3.1 (live part) | step 0 output | Blender 5.3.x, addon current | 5.3.0, protocol 19/19, `up_to_date: true` | PASS |
| 3.2 (live part) | `claude -p` (Claude Code 2.1.330) started in the repo folder with `--allowedTools Bash`, asked to run `blender -b --version`, then `echo OT=$OPENSPEC_TELEMETRY` | the blender call refused; project settings loaded | `Permission to use Bash with command blender -b --version has been denied.`; `OT=0` (project settings env applied). The desktop-app session used for the live test does not load project settings, so the same call there was not refused (see Open) | PASS |
| 3.3 (post part) | `grep -n "shim-live-test: PASS" MEMORY.md` | exit 0 | match | PASS |
| 3.4 | step 10 | `['KEEP_ME']` | `['KEEP_ME']` | PASS |
| 3.5 | step 5 keys; `node tools/glb_inspect.mjs films/_smoke/export/smoke.glb --json` | S01 0→47, S02 48→119; CAM_S02 t ≈ [2.0, 4.96] s; extras frame_start 48, lens_mm_start/end | 0→47 and 48→119 (NOISE on S02); CAM_S02_action t 2..4.958 s targeting CAM_S02; extras `frame_start` 48, `lens_mm_start` 50, `lens_mm_end` 50 | PASS |
| 3.6 | brass_box active material after step 9 | procedural, not `GLTF_` | `Brass` | PASS |
| 3.7 | `node tools/manifest.mjs sync LS` | `sets.smoke` exported, glb, hash = sha256[:16] | `{"glb":"export/smoke.glb","status":"exported","hash":"4c62d02d24ceb28a"}`; sha256 starts `4c62d02d24ceb28a` | PASS |
| 3.8 | `export_set_glb(..., expect_shots=["S01","S02","S03"])`; `manifest set LS sets.smoke.status failed`; `sync` | raises naming the missing camera; exit 0; stays failed | `RuntimeError: set smoke: no camera for shots ['S03']; run add_shot_camera first` (names shot S03, not the literal `CAM_S03`), no file written; set exit 0; after sync `failed` | PASS |
| 3.9 | key 3.0 → 0.02, look, fix, look | review line in build-log | face unreadable, then readable; `review: S01 r1: face unreadable -> key +2.98 (0.02 -> 3.0); r2 readable` | PASS |
| 3.11 | hero files; `render.mjs LS --draft --shots S01 --ignore-gate` with scene 1 renderer `blender` | 48 files, first `000000.png`; adopted, 48 frames | 48 files, first `000000.png`; `adopted hero clip`, ffprobe 48 frames | PASS |
| 3.12 | `render.mjs LS --draft --debug --shots S02 --ignore-gate --keep-frames`; frame 100 vs `look(mode="camera")` at frame 100 | exit 0; burn-in `glb+clip`; same framing | exit 0; burn-in `S02 smoke [glb+clip:global] f100 local 52/72 50.0 mm`; silhouettes at 320×180: head rows 9–71 vs 12–74, body top 90 vs 91, body columns 103–221 vs 99–213 (≤ 3 px vertical, ≤ 8 px ≈ 2.5 % horizontal) | PASS (small horizontal offset noted) |

### Open

- 3.2 (above). Follow-up 2026-12-09 (maintainer approved the fix): added `Bash(blender:*)`, `Bash(blender *)` and `PowerShell(blender:*)` to the deny list. A retest in the same desktop session was still not refused, and `OPENSPEC_TELEMETRY`/`DO_NOT_TRACK` from the same settings file were unset in the shell: this session does not load the project `.claude/settings.json` at all. 3.2 can only be checked in a session that does (e.g. `claude` started in the repo folder).
- `node tools/manifest.mjs set <film> shots.S01.renderer blender` printed success and exit 0, but the value was gone after the next `sync`; only `scenes[].renderer` took effect. Not in this change's scope.
- The ~2.5 % horizontal offset in 3.12 is not explained (handheld noise sampling is a candidate).
