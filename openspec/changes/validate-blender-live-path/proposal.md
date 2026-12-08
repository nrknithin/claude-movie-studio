## Why

Six requirements could not be tested without the user's live Blender: one scene per set, absolute-time camera keys, the non-destructive bake, the player's camera time base and lens, plus the live test itself. MEMORY records the shim as untested live. The audit also found static gaps in the build workflow:
- It never calls `get_scene_info` and never refuses to build before a recorded live-test pass.
- It never writes `sets.<set>.status failed` and never runs `scene_continuity` after an export.
- Hero frames come out with 4-digit names.
- The player silently tolerates a camera action slid to frame 0.
- The review loop is capped at 2 rounds, while the spec says "until it passes".

## What Changes

- **Live Blender via MCP only**: workflow step 1 is `get_addon_status`, then `get_scene_info`. Add `permissions.deny` entries for shell `blender` commands in `.claude/settings.json` (user approval needed).
- **Live test before first production use**: new step 0 reads MEMORY.md for `shim-live-test: PASS <date> Blender <version>`. Without that line, it runs `references/live-test.md` first and refuses production builds until the test passes, then records the result.
- **One glb per set**: on an export exception, `manifest set sets.<set>.status failed` and stop under `--auto`. On success, `manifest sync`, then `node tools/scene_continuity.mjs`.
- **Director review loop and exposure discipline** (MODIFIED) + new requirement **Review round cap** (spec correction): at most 2 fix rounds per shot. After that, export as DRAFT, log the open items and ask the user. Log one line per shot and round: `review: <shot> r<N>: <problem> -> <fix>`.
- **Optional EEVEE hero frames**: `hero_render` writes `######.png` absolute frame numbers (shim change recorded in `vendor/escapement/UPSTREAM.md`).
- **Camera time base and lens**: outside fallback mode, the player fails a shot whose camera clip starts at 0 while `frame_start` > 0 (slid export). `--debug` burn-in shows the current lens in mm. `tools/fixtures/make_fixture_glb.mjs` gains `--animate abs|slid` and a lens ramp. New `tools/glb_inspect.mjs <glb>` prints nodes, extras and animation time ranges.
- Live validation of all six untestable requirements, with the result recorded in MEMORY.md.

## Capabilities

### New Capabilities

### Modified Capabilities
- `blender-build`: MODIFIED Director review loop and exposure discipline ("fixed until it passes" becomes "within the review round cap"); ADDED Review round cap.

## Impact

- Files: `.claude/skills/blender-build/SKILL.md`, `references/director-review.md`, `references/live-test.md`, `studio/SKILL.md` §4 step 2, `vendor/escapement/studio_live.py` (`hero_render` only) + `vendor/escapement/UPSTREAM.md`, `render/player.mjs`, `tools/fixtures/make_fixture_glb.mjs`, new `tools/glb_inspect.mjs`, `.claude/settings.json` (deny rules), `MEMORY.md` (`blender` line).
- Depends on `harden-manifest-tooling` (sync keeps failed sets) and `complete-shot-direction-and-rendering` (player errors, fixture glb tool, hero adoption).
- USER ACTION: the user updates the Blender MCP addon (`uvx mcp-for-blender install-addon`), starts Blender 5.3 and connects the MCP, approves the settings.json deny rules, and confirms the spec correction. The optional hero step blocks the Blender window for about a minute. No paid generators are used (`generate_*` is never called).
- Risk: high for the user's Blender file (the live test opens and saves `films/_smoke/blender/smoke.blend`). The test stops and asks if the open file has unsaved changes.
