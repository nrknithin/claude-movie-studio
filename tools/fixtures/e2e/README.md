# e2e fixture

Used by `tools/e2e.mjs` (`npm run e2e`). Each folder holds the files that a skill (an LLM step) writes at that stage. e2e copies them into a fresh `films/_e2e-run/` at the stage where `/film` would write them, then runs the real tools. Nothing here is edited by a run.

| Folder | Stands in for |
|---|---|
| `plot/` | story-init, character-management, worldbuilding, plot-structure, plot-doctor |
| `screenplay/` | scene-craft, chapter-writing (screenplay form) |
| `preproduction/` | cine-direction (director card, sets.json without shots) |
| `shots/` | cine-direction (shots.json, sets.json with shots), set build (`direction/sets/kitchen.sculta`, the Sculta script of the kitchen) |
| `sculta/` | the recorded Sculta build of the kitchen (`kitchen.glb` + `kitchen.json` with the script and glb hashes), used when `SCULTA_CLI` is not set. Re-record after editing the script: `node tools/sculta_build.mjs <film> --record tools/fixtures/e2e/sculta` |
| `langs/` | the translated language screenplay (`screenplay/_e2e-run.ml.fountain`), written in the voices stage when a film has `--langs` |
| `cuts/<stage>/` | the same skills when `/film --cuts full,reels` is on: laid over the stage's files (reel split, reel-only screenplay lines, shots.json with cut tags and the reel-only shot `R01`, sets.json with the same yard `hdri` as `shots/`; `cuts/langs/` is the Malayalam screenplay with the reel-only lines `R01_01`..`R01_04` added). Not used by `node tools/e2e.mjs --no-cuts`. |

`reference/caption-ml.png` is not copied: it is the expected caption pixels (white text, bottom quarter of the frame at 0.9 s) of the Malayalam final, compared by `tools/lib/e2e_langs.mjs`. Rewrite it with `E2E_UPDATE_REFERENCE=1 npm run e2e` after a deliberate caption change, and look at it before committing.

The character model comes from `tools/fixtures/make_character_glb.mjs` (a rigged box figure with Mixamo-style bone names, standing in for a supplied or generated model; `tools/rig.mjs --backend manual` then renames the bones), and its motion clips from the committed library `assets/library/motions/`. `shots/direction/shots.json` lists Mara as a character model in S01 (walks to a mark, speaks one line) and S03 (walks); Odd stays a plain name without a model, so the character review lists him as missing. The cuts overlay (`cuts/shots/direction/shots.json`) carries the same entries and Mara standing at `MARK_gate` in the reel-only `R01`; the reels subject of S01, S03 and R01 is `CHR_MARA`, which names the model, so those 9:16 cameras follow the model on its marks, while S02 is re-aimed at the set node `CHR_ODD`.

The kitchen names `builder: sculta` and is built by `tools/sculta_build.mjs` (no cameras or lights in its glb: cameras from shots.json, lights and the door animation from sets.json). The other set glbs come from `tools/fixtures/make_fixture_glb.mjs` (standing in for blender-build), the voice lines from `tools/tts_mock.mjs` (standing in for Gemini TTS), and the sounds from `FREESOUND_MOCK` (`tools/fixtures/freesound/`).

Look: the preproduction card carries a `## Look` block (bloom, the built-in `cool-night` LUT, depth of field, scene 1 one stop darker and cool) that `tools/look.mjs` copies to `direction/look.json`. The yard set names an HDRI (`sets.json` `hdri`) that `tools/polyhaven.mjs` fetches from `POLYHAVEN_MOCK` (`tools/fixtures/polyhaven/`, a generated 16x8 `.hdr`). The yard glb is first written with `--light-units spec` (Blender's default photometric units), so `tools/glb_lights.mjs` and `render.mjs --check-exposure` must fail before `glb_lights --convert` and pass after it.
