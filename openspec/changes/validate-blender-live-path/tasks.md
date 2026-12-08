Conventions: "LIVE" tasks need the user's Blender 5.3 with the updated MCP addon, connected, and are run by the main session through the Blender MCP only (`execute_blender_code`, `look`, `get_addon_status`, `get_scene_info`): no shell Blender, no headless, no Python scripts outside Blender. `FILM` = `films/_smoke`. `G` = `tools/glb_inspect.mjs`.

## 1. Static workflow fixes (no Blender needed)

- [ ] 1.1 blender-build `SKILL.md`: step 0 (MEMORY pass marker, else run live-test.md first; refuse production builds on FAIL); step 1 `get_addon_status` then `get_scene_info`; step 12 failure path (`node tools/manifest.mjs set films/<t> sets.<set>.status failed`, stop under `--auto`) and success path (`manifest sync`, `node tools/scene_continuity.mjs films/<t>`); build-log `review: <shot> r<N>: <problem> -> <fix>` lines. Mirror steps 0–1 in studio §4 step 2.
- [ ] 1.2 `references/director-review.md`: per-shot/round log lines; keep the 2-round cap (spec correction).
- [ ] 1.3 `vendor/escapement/studio_live.py` `hero_render`: `sc.render.filepath = os.path.join(out_dir, "######")`; record the change in `vendor/escapement/UPSTREAM.md`.
- [ ] 1.4 `render/player.mjs`: slid camera error outside fallback (design decision 2); lens mm in the `--debug` burn-in.
- [ ] 1.5 `tools/fixtures/make_fixture_glb.mjs`: `--animate abs|slid` (camera translation keyed over the shot), `--lens 35:50` extras; write `tools/glb_inspect.mjs <glb> [--json]` (nodes, extras, per-animation channel targets and min/max key time).
- [ ] 1.6 USER ACTION: approve adding `permissions.deny` `Bash(blender*)`, `Bash(*blender.exe*)`, `PowerShell(*blender*)` to `.claude/settings.json`, then add them.

## 2. Live session (USER ACTION: update addon, start Blender 5.3, connect MCP)

- [ ] 2.1 LIVE: run `references/live-test.md` steps 0–10 exactly; record each step's printed output in `films/_smoke/blender/build-log.md`.
- [ ] 2.2 LIVE (optional, tell the user first: blocks the window ~1 min): step 11 hero render of S01.
- [ ] 2.3 Record the result in MEMORY.md per design decision 3 (PASS or FAIL with failing step), replacing "shim untested live".

## 3. Verify

- [ ] 3.1 Build session start: `grep -n "get_scene_info" .claude/skills/blender-build/SKILL.md` shows it in step 1 after `get_addon_status`; LIVE 2.1 step 0 output shows Blender 5.3.x and addon current (with an outdated addon the session stops and prints `uvx mcp-for-blender install-addon`).
- [ ] 3.2 No headless process: `node -p "require('./.claude/settings.json').permissions.deny"` lists the three blender patterns; a `blender -b` Bash call is refused by the harness (check once, expect a permission denial).
- [ ] 3.3 Untested shim: before 2.3, MEMORY.md has no `shim-live-test: PASS` and blender-build step 0 says to run live-test.md first (grep → exit 0); after 2.3, `grep -n "shim-live-test: PASS" MEMORY.md` → exit 0.
- [ ] 3.4 Other scenes untouched: LIVE step 10 prints `['KEEP_ME']`.
- [ ] 3.5 Keys at film time: LIVE step 5 prints first/last keys 0→47 for S01 and 48→119 for S02 (shots per live-test.md); `node G FILM/export/smoke.glb --json` shows CAM_S02 animation key range ≈ [2.0, 4.96] s and node extras `frame_start` 48, `lens_mm_start`, `lens_mm_end`.
- [ ] 3.6 Materials restored: after LIVE step 9, `execute_blender_code` printing `brass_box`'s active material name shows the procedural (non-`GLTF_`) material.
- [ ] 3.7 Export recorded: `node tools/manifest.mjs sync films/_smoke` after LIVE step 9 → `sets.smoke.status` `exported`, `glb` `export/smoke.glb`, `hash` = first 16 hex of its sha256.
- [ ] 3.8 Expected camera missing: LIVE `S.export_set_glb(SET, ..., expect_shots=["S01","S02","S03"])` raises naming `CAM_S03`; following step 12 `node tools/manifest.mjs set films/_smoke sets.smoke.status failed` → exit 0; `sync` keeps `failed` (glb unchanged).
- [ ] 3.9 Underexposed still: LIVE step 7: drop the key light energy to make Mara's face unreadable, `look`, fix, `look` again; build-log.md gets `review: S01 r1: face unreadable -> key +…` (grep → exit 0).
- [ ] 3.10 Still failing after two rounds: `grep -n "no round 3\|at most 2" .claude/skills/blender-build/references/director-review.md` → exit 0 and the text says to export as DRAFT and ask the user.
- [ ] 3.11 Hero frames written (if 2.2 run): `ls FILM/render/hero/S01 | grep -cE '^[0-9]{6}\.png$'` → 48 and the first file is `000000.png`; `node tools/render.mjs` on a scratch copy with S01's scene `blender` adopts it (48 frames, ffprobe).
- [ ] 3.12 Mid-film shot camera: on a scratch film whose `direction/shots.json` holds the two live-test shots (S01 frames 0–48, S02 48–120, set `smoke`) and whose `export/smoke.glb` is the LIVE 2.1 export, `node tools/render.mjs <copy> --draft --debug --shots S02 --ignore-gate --keep-frames` → exit 0; frame 100's burn-in reads camera source `glb+clip`; compare the frame with a LIVE `look(mode="camera")` at frame 100 of CAM_S02: same framing (screenshot pair recorded in build-log.md).
- [ ] 3.13 Zoom: a fixture glb with `--lens 35:50` → the `--debug` burn-in reads 35 mm on the shot's first frame, 50 mm on its last, and a value strictly between on the middle frame.
- [ ] 3.14 No looping: a fixture glb whose character clip is 2 s → frames after 2 s show the same character pose (frame hashes of the character region equal; `--keep-frames`).
- [ ] 3.15 Slid camera rejected: a fixture glb with `--animate slid` → render exit 1, shot `failed`, `error` contains `keyed from 0`; with `--fallback` → renders, variant `fallback`.
- [ ] 3.16 `npm run spec:validate` → exit 0.
