# Verification: complete-preproduction

Run 2026-12-08 in a Linux cloud container (Node 22.23). `P` = `<scratch>/_lint`, a copy of `films/_lint` after `node tools/manifest.mjs init "$P"` and `node tools/fountain_breakdown.mjs "$P"` (exit 0). The `_lint` screenplay has 2 scenes: `INT. LAMP ROOM - NIGHT`, `INT. LAMP ROOM - LATER`. Before 3.3–3.12, `P/direction/director-card.md` (Format row `24 fps, 1920x1080`, Renderer row for scene 1) and `P/direction/sets.json` (`lamp-room` with all six preproduction fields) were written; each negative case was restored afterwards.

| task | command | expected | actual | result |
|---|---|---|---|---|
| 3.1 | `node tools/scene_plan.mjs "$P"` | exit 0; scenes = sluglines, numbered from 1 | exit 0; 2 sluglines in `_lint.fountain`; scenes `[[1,"INT. LAMP ROOM - NIGHT"],[2,"INT. LAMP ROOM - LATER"]]` | PASS |
| 3.2 | `set "$P" scenes.1.renderer blender`; re-run scene_plan; `get scenes[1].renderer` | `blender` | `"blender"` | PASS |
| 3.3 | scene 2 JSON-edited to set `lamp-room-b`; `node tools/preproduction_check.mjs "$P"` | exit 1 naming both scenes | exit 1: `location "LAMP ROOM" has 2 sets: scene 1=lamp-room, scene 2=lamp-room-b` | PASS |
| 3.4 | `get scenes[0].time_of_day` (slugline `- NIGHT`) | `night` | `"night"` | PASS |
| 3.5 | `letter` removed from scene 2 assets; preproduction_check | exit 1 naming `letter` and the scene | exit 1: `scene 2: prop "letter" from breakdown.md is not in assets` | PASS |
| 3.6 | `get scenes.map(s=>s.renderer)` after scene_plan | unedited scenes `three` | `["three","blender"]` (scene 2 edited in 3.2) | PASS |
| 3.7 | scene 2 blender, no Renderer row; preproduction_check; then add row `\| 2 \| blender \| volumetric lamp beam ... \|` | exit 1 naming scene 2; finding gone after the row | exit 1: `scene 2: renderer blender has no reason ...`; after the row (and sync from 3.8): exit 0, `OK` | PASS |
| 3.8 | card written; `node tools/manifest.mjs sync "$P"`; `get direction.director_card`; card deleted; preproduction_check | `direction/director-card.md`; exit 1 naming the card | `"direction/director-card.md"`; exit 1: `director card direction/director-card.md missing` | PASS |
| 3.9 | Format row `25 fps` (manifest 24); preproduction_check; back to `24 fps` | exit 1 naming fps; then no fps finding | exit 1: `director card fps 25 differs from manifest fps 24`; after revert, 0 lines matching `fps` | PASS |
| 3.10 | sets.json `{"sets":{}}`; preproduction_check | exit 1 naming the set | exit 1: `set "lamp-room" (scenes 1, 2) is not in sets.json` | PASS |
| 3.11 | extra set `attic` in sets.json; preproduction_check; `node tools/validate_shots_ext.mjs films/_smoke/direction/shots.json --sets <scratch>/smoke-sets-extra.json` | exit 1 both | preproduction_check exit 1: `set "attic" in sets.json is used by no scene`; validate_shots_ext exit 1: `sets.json lists "attic" but no shot uses it` | PASS |
| 3.12 | preproduction_check on complete `P`; plot+screenplay JSON-set done; `set "$P" stages.preproduction.status done` | exit 0; exit 0 | exit 0 `OK`; set exit 0; `manifest validate "$P"` valid | PASS |
| 3.13 | `node tools/validate_shots_ext.mjs films/_smoke/direction/shots.json --sets films/_smoke/direction/sets.json`; `node tools/manifest.mjs validate films/_smoke`; `npm run spec:validate` | exit 0 ×3 | `0 error(s), 0 warning(s)` exit 0; `manifest valid` exit 0; `17 passed, 0 failed` exit 0 | PASS |

Extra checks (task 1.3):
- Copy of `_smoke` with a planned scene 3 (`attic`) and no shots for it → `manifest sync` keeps scenes `1:kitchen 2:yard 3:attic`, sets `kitchen,yard,attic`, records `direction.director_card`, clips stay `rendered`.
- Same copy without `shots.json` and empty `sets` → `sync` creates `sets.kitchen`, `sets.yard`, `sets.attic` as `planned`.

Environment note: `films/_smoke` draft clips are git-ignored, so `manifest validate films/_smoke` needs them rendered first. In this GPU-less container WebGL needs software GL: `CAPTURE_FLAGS="--enable-unsafe-swiftshader" node tools/render.mjs films/_smoke --draft` (new env passthrough in `tools/render.mjs`) rendered S01–S03 with clip hashes equal to the committed manifest's (529e4e8bc5bc60e7, 4727d0ca4fdf71a0, f6e3433f024f3418); the committed manifest was then restored.
