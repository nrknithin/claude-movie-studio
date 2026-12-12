# e2e fixture

Used by `tools/e2e.mjs` (`npm run e2e`). Each folder holds the files that a skill (an LLM step) writes at that stage. e2e copies them into a fresh `films/_e2e-run/` at the stage where `/film` would write them, then runs the real tools. Nothing here is edited by a run.

| Folder | Stands in for |
|---|---|
| `plot/` | story-init, character-management, worldbuilding, plot-structure, plot-doctor |
| `screenplay/` | scene-craft, chapter-writing (screenplay form) |
| `preproduction/` | cine-direction (director card, sets.json without shots) |
| `shots/` | cine-direction (shots.json, sets.json with shots) |

| `cuts/<stage>/` | the same skills when `/film --cuts full,reels` is on: laid over the stage's files (reel split, reel-only screenplay lines, shots.json with cut tags and the reel-only shot `R01`, sets.json). Not used by `node tools/e2e.mjs --no-cuts`. |

The set glbs come from `tools/fixtures/make_fixture_glb.mjs` (standing in for blender-build), the voice lines from `tools/tts_mock.mjs` (standing in for Gemini TTS), and the sounds from `FREESOUND_MOCK` (`tools/fixtures/freesound/`).
