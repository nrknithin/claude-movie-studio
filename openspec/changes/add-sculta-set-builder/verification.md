# Verification: add-sculta-set-builder

Run on 2026-12-12 in a Linux cloud session (4 cores, no GPU, software WebGL via `CAPTURE_FLAGS="--enable-unsafe-swiftshader"`,
Node 22.23.5, ffmpeg 6.1.1, Chrome for Testing 158). Scratch paths are written `<scratch>/…`. No paid or generative call was
made. Spike (tasks 1.1-1.3): see `feasibility.md` (2026-12-11, PASS).

## What was built

| Area | Files |
|---|---|
| Shared set rules (builder, `lights[]`, `animations[]`, shots.json camera block, glb reader, spike gate) | `tools/lib/sets_lib.mjs` (new) |
| Preproduction gate | `tools/preproduction_check.mjs`: validates `builder`, `lights[]`, `animations[]`; refuses `builder: sculta` without `sculta-spike: PASS` in MEMORY.md (`--memory <file>` for tests) |
| Shot validation | `tools/validate_shots_ext.mjs`: `camera.position/target/ease/keys`; every shot of a sculta set needs position + target; rig shapes |
| Scene continuity | `tools/scene_continuity.mjs`: a missing `CAM_<id>` is fine when the shot has a shots.json camera; `GLB_NO_LIGHTS` only when sets.json lists none; `ANIM_NODE_MISSING` |
| Player | `render/player.mjs`: camera from shots.json when the glb has no `CAM_<id>` (glb camera wins), `lights[]` and `animations[]` from sets.json |
| Render | `tools/render.mjs`: logs `[<shot>] camera: shots.json|glb`; records the animation-node error on the shot |
| Hash | `tools/lib/manifest_lib.mjs`: the set's `{lights, animations}` is part of `inputs_hash` (only when the set lists any) |
| Sculta builder | `tools/sculta_build.mjs` (new): runs the external Sculta CLI (`SCULTA_CLI`), checks the naming contract, writes `export/<set>.glb`; `--recorded` / `--record` for the fixture |
| e2e | `tools/e2e.mjs`, `tools/fixtures/e2e/`: the kitchen is a sculta set (`direction/sets/kitchen.sculta`, recorded build in `sculta/`), its shots take the camera from shots.json, the set has 3 lights and 2 animations |
| Docs | blender-build `SKILL.md` + `references/sculta.md` (new), cine-direction, render-three, studio skills, `CLAUDE.md` (one command line), `NOTICE.md`, `.env.example` (`SCULTA_CLI` placeholder), `MEMORY.md`, `tools/workflow.json` |

## Choices where the proposal is silent (simplest option that fits the existing tools)

- **Set source**: one Sculta-Pipe script per set, `direction/sets/<set>.sculta`, written in the shots stage (where sets are
  built) and declared in `tools/workflow.json`. The glb can always be rebuilt from the repo.
- **CLI, not MCP, in the pipeline**: `tools/sculta_build.mjs` runs the CLI found through env `SCULTA_CLI` (a path, not a
  secret; placeholder in `.env.example`). Only `.glb` is requested: Sculta's `.blend` export starts a Blender binary,
  which the Blender rule forbids.
- **Axes**: everything outside the Sculta script is in glTF axes (Y up, metres). Sculta `(x, y, z)` exports as `(x, z, -y)`.
- **Camera block**: `camera.position`, `camera.target`, `lens_mm` (36 mm sensor, same formula as the shim), optional `ease`
  and `keys[{frame, position, target, lens_mm}]` at absolute film frames, held outside the keyed range.
- **Lights**: types point, spot, directional, ambient with three.js intensities. A set that lists lights gets no automatic
  key + ambient (same rule as a glb that brings its own lights).
- **Animations**: `translate` and `rotate_deg` (about a `pivot`) relative to the exported pose, or `intensity` of a listed
  light; keys at absolute film frames. Sculta bakes vertices in world space with every node at the origin, hence the pivot.
- **Missing animation node**: fails the shots of that set (no silent skip), like a missing camera.
- **Characters in a sculta set**: plain mannequin solids named `CHR_<KEY>` (the character pipeline is another change).
- **e2e without Sculta**: the repo cannot contain Sculta (GPL), so the e2e builds the kitchen live when `SCULTA_CLI` is set
  and otherwise uses the recorded build `tools/fixtures/e2e/sculta/kitchen.glb`, accepted only when the recorded script hash
  equals the current script. A live build with the recorded Sculta version must give the recorded glb byte for byte.
- **`.mcp.json`**: not changed. The Sculta MCP server path is machine-specific and an entry for a tool that is not
  installed fails at session start for everyone. The entry is an opt-in snippet in blender-build `references/sculta.md`.
  This is why task 2.3 stays open: it needs the maintainer's decision.
- **Skill name**: the skill folder stays `blender-build` (the contract and the studio skill name it); its docs call the
  step "set build" and describe both builders.
- **README roadmap row**: not edited (it changes when the change is archived).

## Install (task 1.1 repeated for this build)

| Step | Command | Result |
|---|---|---|
| Fetch | `npm view sculta-3d@0.4.6 …`, `npm pack sculta-3d@0.4.6 --ignore-scripts` in `<scratch>/sculta-dl` | GPL-3.0-or-later, no dependencies, no install scripts, 635 KB tarball, 36 files. registry.npmjs.org reachable, no blocked host |
| Read | `bin/sculta.mjs`, `lib/index.mjs`, head of `bin/sculta-mcp.mjs` read before the first run | CLI: reads the script, writes only the named outputs; no network. `bin/blend-bridge.mjs` runs a Blender binary for `.blend` export: never used (glb only) |
| Version | `node <scratch>/sculta/package/bin/sculta.mjs version` | `sculta 0.4.6` |
| MCP | `initialize` + `tools/list` piped to `bin/sculta-mcp.mjs` | answers as `sculta-mcp 0.4.6` with tools (`eval`, …): the opt-in snippet works |

Nothing from Sculta is in the repo (`git ls-files | grep -i sculta` lists only this repo's own files: the tool, the
fixture script, the recorded glb + record, the reference and this change).

## Results

| Task | Command | Expected | Actual | Result |
|---|---|---|---|---|
| 2.1 | `node tools/preproduction_check.mjs films/_e2e-run` (inside `npm run e2e`; kitchen has `builder: sculta`, 3 lights, 2 animations) | exit 0 | exit 0 | PASS |
| 2.1 spec scenario "Spike not passed" | `node tools/preproduction_check.mjs films/_e2e-run --memory package.json` (a file without the marker; inside e2e) | exit 1 naming the set | exit 1, `[builder] sets.json "kitchen": builder sculta is not enabled (no "sculta-spike: PASS" line in …)` | PASS |
| 2.1 | `node tools/validate_shots_ext.mjs <scratch>/neg/direction/shots.json --sets <scratch>/neg/sets_bad.json` (builder `maya`, light type `laser`, light without position, key `colour`, descending keys, intensity on an unknown light) | exit 1, one error each | exit 1, 6 errors, one per defect | PASS |
| 2.1 | `node tools/sculta_build.mjs <scratch>/film1 --memory /dev/null` | exit 1, nothing built | `sculta build: refused for kitchen: no "sculta-spike: PASS" line in /dev/null`, exit 1 | PASS |
| 2.2 spec scenario "Camera built in three.js" | `npm run e2e` final render: kitchen glb has no `CAM_S01`/`CAM_S02` | shots render with the shots.json camera, log says `camera: shots.json` | `[S01] camera: shots.json`, `[S02] camera: shots.json`, both clips rendered; e2e step `camera sources S01:shots.json S02:shots.json S03:glb` | PASS |
| 2.2 glb camera wins | `<scratch>/neg2`: S03 has `CAM_S03` in the glb and a shots.json camera; render S03, remove the shots.json camera, render again, compare frame 100 | `camera: glb` both times, same frame | `[S03] camera: glb` twice, frame sha256 `2e26a2cf5f0d55a8…` both times | PASS |
| 2.2 no camera anywhere | same film, S01 without `position/target` | shot fails, no placeholder | `[S01] FAILED: missing node CAM_S01 in export/kitchen.glb` | PASS |
| 2.2 lights + animations | stills of the e2e clips S01 (frames 0, 24, 47) and S02 (viewed) | warm practical + cool fill light the room; door closed at f0, open at f24 (keys 12→40); dolly and orbit follow the keys | as expected (contact sheets `<scratch>/work/sheet.png`, `<scratch>/work/cmp/cmp_sheet.png`) | PASS |
| 2.2 missing animation node | `<scratch>/neg2` with `animations[0].node = PROP_HATCH`: `render.mjs --shots S02`, `scene_continuity.mjs`, `sculta_build.mjs` | all three refuse | `[S02] FAILED: sets.json animation node PROP_HATCH is not in export/kitchen.glb`; `ERROR ANIM_NODE_MISSING`; `kitchen: FAILED: glb lacks node(s) PROP_HATCH`, exit 1 | PASS |
| 2.2 rig in the hash | `manifest sync`, change `lights[0].intensity` 14→20, `manifest sync` | kitchen shots get a new `inputs_hash`, the yard shot keeps its hash | S01 `da11b9ef…`→`5797e900…`, S02 `c882fcd7…`→`69d49b60…`, S03 unchanged `63ad8f3f…` | PASS |
| 2.2 shot validation | `validate_shots_ext.mjs <scratch>/neg/shots_bad.json` (sculta shot without position, key frame 200 outside 48..95) | exit 1 | 3 errors, exit 1 | PASS |
| 2.3 Sculta path, naming contract | `SCULTA_CLI=<scratch>/sculta/package/bin/sculta.mjs node tools/sculta_build.mjs <scratch>/film1 --record tools/fixtures/e2e/sculta` | glb with `PROP_KETTLE`, `CHR_MARA`, `CHR_ODD`, `PROP_DOOR` | `kitchen: built by Sculta 0.4.6 in 222 ms -> export/kitchen.glb (32.9 KB, 11 nodes, 9 materials)`; nodes `CHR_MARA, CHR_ODD, FLOOR, LAMP_SHADE, PROP_DOOR, PROP_KETTLE, PROP_TABLE, WALL_BACK, WALL_LEFT, WALL_RIGHT, WINDOW_GLASS`; no cameras, no lights | PASS |
| 2.3 contract failures | prop `Tea Pot` added to the set; broken script; no `SCULTA_CLI` | exit 1 each, old glb kept | `glb lacks node(s) PROP_TEA_POT`; `sculta eval exit 1: line 33: expected ')', got end of input`; `SCULTA_CLI is not set …`; exit 1 each | PASS |
| 2.3 determinism | two live builds of the same script | same bytes | sha256 identical (`55b975c1…`); e2e live build equals the recorded glb | PASS |
| 2.3 NOTICE.md | Sculta listed as optional external tool, GPL, not in the repo | present | present | PASS |
| 2.3 `.mcp.json` entry | — | optional `sculta` entry | **not added** (opt-in snippet in `references/sculta.md`, see Choices) | OPEN: maintainer's decision |
| 3.1 | Blender build: `<scratch>/bpyvenv/bin/python <scratch>/work/cmp/build_kitchen_bpy.py` (PyPI `bpy==5.3.0` in a scratchpad venv, shim `studio_live` imported, `S.new_set` + `S.export_set_glb`, same dimensions and materials, no cameras; never the `blender` binary, no `reset()/finish()/arg()/install_lock_fix()`). Then `node tools/render.mjs <film> --final --ignore-gate --keep-frames --shots S01,S02` for a film with the Sculta glb and one with the Blender glb (same shots.json, same sets.json), and `<scratch>/work/cmp/framing.py`: Sobel edge maps of frames 0, 24, 47 (S01) and 48, 72, 95 (S02), share of edge pixels that have an edge pixel of the other render within 1 px (criterion set before the final run: ≥ 97 % both ways on every frame) | same framing | both renders log `camera: shots.json`; all six frames: 100.0 % both ways, edge bounding boxes identical (offset 0 px), about 8 000-20 000 edge pixels per frame → `SAME FRAMING` | PASS |
| 3.2 | `node tools/workflow_check.mjs` | exit 0 | `workflow contract: 8 stage(s), 18 skill(s), 19 stage tool(s)` / `OK`, exit 0 | PASS |
| 3.2 | `SCULTA_CLI=<scratch>/sculta/package/bin/sculta.mjs npm run e2e` | exit 0, kitchen built by Sculta | `set glb kitchen (sculta, live) exit 0`, `camera sources S01:shots.json S02:shots.json S03:glb`, `E2E PASS in 28 s`, exit 0 | PASS |
| 3.2 | `npm run e2e` without `SCULTA_CLI` (what a machine without Sculta runs) | exit 0 from the recorded Sculta build | `set glb kitchen (sculta, recorded) exit 0`, `E2E PASS in 29 s`, exit 0 | PASS |
| — | `OPENSPEC_TELEMETRY=0 DO_NOT_TRACK=1 npm run spec:validate` | all valid | `Totals: 19 passed, 0 failed (19 items)`, exit 0 | PASS |
| — | `node tools/env_keys_check.mjs` | exit 0 | `ok (no .env present)`, exit 0 | PASS |
| — | `node tools/render.mjs films/_smoke --draft --fallback --ignore-gate`, `node tools/manifest.mjs validate films/_smoke` | valid | 3 shots rendered (`camera: derived (fallback)`), `manifest valid`; the committed `_smoke` manifest carries the new hashes (the player changed) | PASS |

First attempt notes for 3.1 (kept for honesty): the first Blender build pieced the back wall from six boxes and exported
double-sided materials; its render showed wall seams and a lighter window pane, and the first two comparison scripts
(colour masks, then edge maps with a bounding-box rule) reported differences caused by those, not by the camera. The
Blender build was corrected (boolean-cut wall, single-sided materials, like the Sculta set) and the criterion fixed
before the run recorded above.

## Independent re-check (2026-12-12, second pass, same kind of box)

Everything above was run again from a fresh checkout of the branch (`npm ci`), with Sculta 0.4.6 fetched again into the
scratchpad (`npm pack --ignore-scripts`, CLI read before the first run).

| Check | Result |
|---|---|
| `node tools/workflow_check.mjs` | exit 0 |
| `npm run e2e` without `SCULTA_CLI` | exit 0, `set glb kitchen (sculta, recorded)`, `camera sources S01:shots.json S02:shots.json S03:glb` |
| `SCULTA_CLI=<scratch>/sculta/package/bin/sculta.mjs npm run e2e` | exit 0, `set glb kitchen (sculta, live)`; the live glb equals the recorded one (sha256 `55b975c1…`) |
| `npm run spec:validate` | exit 0, 19 passed, 0 failed |
| Stills of the final clips S01 (frames 0, 24, 47) and S02 (first, last) | room lit by the listed lights, door closed then open, dolly-in and orbit follow the keys |
| 3.1 again: both films re-rendered with this branch's player, `framing.py` | all six frames 100.0 % both ways, offset 0 px, `SAME FRAMING` (the Blender glb is the one built above: generator `Khronos glTF Blender I/O v5.3.43`; it was not rebuilt) |
| By hand: no marker, no `SCULTA_CLI`, stale record, CRLF script (recorded and live), missing `PROP_` node, sculta shot without camera (`validate_shots_ext`, `render`, `scene_continuity`) | each refuses as described above; the CRLF script gives the same hash and the same glb |
| `node tools/render.mjs films/_smoke --draft --fallback --ignore-gate`, `manifest validate films/_smoke` | 3 shots rendered, valid; only timestamps differ from the committed manifest |

Found and fixed in this pass:

- **Spike gate accepted a mention of the marker.** `scultaSpikePassed` matched any `sculta-spike: PASS` text, so a file that
  only documents the marker (for example ``needs `sculta-spike: PASS` here``, or the template `sculta-spike: PASS|FAIL`)
  enabled the builder even with the real line removed or set to FAIL. The new MEMORY.md line of this change contains such a
  mention. Now text in backticks and the `PASS|FAIL` form do not count. Before: `preproduction_check --memory <file with only
  the mention>` exit 0. After: exit 1; a file with `sculta-spike: FAIL` exit 1; a file with a plain `sculta-spike: PASS`
  exit 0; the repo MEMORY.md exit 0. The e2e refusal step now uses CLAUDE.md as the memory file (it mentions the marker in
  backticks), so the e2e fails if this comes back.

Known and left as they are (small):

- `sculta_build.mjs` accepts a node name case-insensitively and with a `.001` suffix; the player and `scene_continuity`
  need the exact name for `animations[].node`. A differently-cased animated node passes the build and then fails the render
  with a clear message.
- `animations[]` `translate` / `rotate_deg` are applied in the node's parent space. That equals world space for a Sculta glb
  (all nodes at the root); on a Blender-built set with parented nodes the pivot would be off.
- `tools/lib/manifest_lib.mjs` reads the rig only from the wrapped form `{ "sets": { … } }` of sets.json (the form every
  tool writes); the player also accepts an unwrapped table.
- `SCULTA_CLI` must be the `.mjs` file or a real executable; a Windows `.cmd` shim is not started (no shell).

## Merge of main (2026-12-13)

Merged `origin/main` at 9386b99 (voice QA, PR #10). Conflicts only in `MEMORY.md` (both notes kept) and the header comment of
`tools/e2e.mjs` (both descriptions kept); the e2e steps of both changes merged without overlap. After the merge:
`node tools/workflow_check.mjs` exit 0 (8 stages, 18 skills, 20 stage tools), `npm run e2e` exit 0 (47 s; kitchen built by
`sculta_build` from the recorded build, sculta refusal without the spike marker, camera sources S01/S02 `shots.json` and S03
`glb`; `voice_qa`, its rerun, `--selftest`, the qa-fail line left out of the mix and refused by `compose --final`),
`npm run spec:validate` 19 passed, 0 failed. Sculta was not installed for this run, so the live build path was not repeated.

## Not verified

- **Laptop live Blender**: the Blender side of 3.1 is the headless `bpy` 5.3.0 module (cloud exception), not the
  maintainer's live Blender through the MCP. Same Blender version and exporter; the live path was not run.
- **Windows**: `tools/sculta_build.mjs` was run on Linux only (script hashes are normalised for CRLF; untested there).
- **Spot lights, `translate` animations, `cast_shadow`**: validated and implemented, but the e2e fixture uses point,
  directional and ambient lights, a `rotate_deg` and an `intensity` animation only.
- **Look quality**: the fixture room is a plain test set; no judgement of the look was made beyond "lit, readable, framed".
- **Sculta versions other than 0.4.6**.

## Open

- Task 2.3: decide on the `.mcp.json` entry (accept the opt-in snippet, or add the entry). After that the change can be archived.
- Proposal scope note: "the rest after Milestone 1 (scope gate)". This build was done before Milestone 1 at the maintainer's request to add all pending changes; nothing here changes the default builder (still `blender`).
- `films/_smoke/production-manifest.json` will conflict with any other branch that changes `render/player.mjs`: re-render `_smoke` after merging and commit the manifest again.

## Merge of main, 2026-12-13

Main (voice QA, language versions, render look, story cuts, character pipeline) was merged into this branch. Checks run
after the merge: `node --check` on every touched `.mjs`, JSON validity, `node tools/workflow_check.mjs` (OK),
`npm run spec:validate` (18 passed), `node tools/manifest.mjs validate films/_smoke` (valid, main's manifest kept) and
`node tools/e2e.mjs --no-cuts` (PASS, with the recorded Sculta kitchen build, `camera: shots.json` for it, the door and
lamp animations and the Mara model standing on the kitchen's MARK_ nodes). The e2e kitchen script gained two invisible
MARK_ pads and was re-recorded with Sculta 0.4.6; its sets.json lights are cooler so the look comparison (scene 1 darker
and cooler than scene 2) still holds. The reels e2e run (with cuts, about 6 min) was NOT run: the cuts overlay fixtures
were updated by hand to carry the kitchen's builder, lights, animations and camera blocks, but that path is unverified.
A cut view of a Sculta set uses the shots.json camera as it is (no CAM node to re-aim: reframe notes it).
