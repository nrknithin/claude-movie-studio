# e2e fixture

Used by `tools/e2e.mjs` (`npm run e2e`). Each folder holds the files that a skill (an LLM step) writes at that stage. e2e copies them into a fresh `films/_e2e-run/` at the stage where `/film` would write them, then runs the real tools. Nothing here is edited by a run.

| Folder | Stands in for |
|---|---|
| `plot/` | story-init, character-management, worldbuilding, plot-structure, plot-doctor |
| `screenplay/` | scene-craft, chapter-writing (screenplay form) |
| `preproduction/` | cine-direction (director card, sets.json without shots) |
| `shots/` | cine-direction (shots.json, sets.json with shots) |

The character model comes from `tools/fixtures/make_character_glb.mjs` (a rigged box figure with Mixamo-style bone names, standing in for a supplied or generated model; `tools/rig.mjs --backend manual` then renames the bones), and its motion clips from the committed library `assets/library/motions/`. `shots/direction/shots.json` lists Mara as a character model in S01 (walks to a mark, speaks one line) and S03 (walks); Odd stays a plain name without a model, so the character review lists him as missing.

The set glbs come from `tools/fixtures/make_fixture_glb.mjs` (standing in for blender-build), the voice lines from `tools/tts_mock.mjs` (standing in for Gemini TTS), and the sounds from `FREESOUND_MOCK` (`tools/fixtures/freesound/`).
