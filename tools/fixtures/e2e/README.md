# e2e fixture

Used by `tools/e2e.mjs` (`npm run e2e`). Each folder holds the files that a skill (an LLM step) writes at that stage. e2e copies them into a fresh `films/_e2e-run/` at the stage where `/film` would write them, then runs the real tools. Nothing here is edited by a run.

| Folder | Stands in for |
|---|---|
| `plot/` | story-init, character-management, worldbuilding, plot-structure, plot-doctor |
| `screenplay/` | scene-craft, chapter-writing (screenplay form) |
| `preproduction/` | cine-direction (director card, sets.json without shots) |
| `shots/` | cine-direction (shots.json, sets.json with shots), set build (`direction/sets/kitchen.sculta`, the Sculta script of the kitchen) |
| `sculta/` | the recorded Sculta build of the kitchen (`kitchen.glb` + `kitchen.json` with the script and glb hashes), used when `SCULTA_CLI` is not set. Re-record after editing the script: `node tools/sculta_build.mjs <film> --record tools/fixtures/e2e/sculta` |

The kitchen names `builder: sculta` and is built by `tools/sculta_build.mjs` (no cameras or lights in its glb: cameras from shots.json, lights and the door animation from sets.json). The other set glbs come from `tools/fixtures/make_fixture_glb.mjs` (standing in for blender-build), the voice lines from `tools/tts_mock.mjs` (standing in for Gemini TTS), and the sounds from `FREESOUND_MOCK` (`tools/fixtures/freesound/`).
