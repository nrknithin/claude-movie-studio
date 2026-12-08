## Context

`syncManifest` rebuilds `m.scenes` from shots.json (`m.scenes = nums.map(...)`) and drops scenes that no shot references. Before shots.json exists, sync returns early.

## Decisions

1. **Scenes come from the screenplay, shots enrich them.** `scene_plan.mjs` numbers the scenes in screenplay order. The default `set` is the kebab slug of the slugline location (the text between the prefix and ` - `). `time_of_day` is the lowercased time. `characters` and `assets` come from breakdown.md. `renderer` is `three`. Fields already set for the same scene number (`set`, `renderer`, extra assets) are kept. Sync merges shots.json data into the existing records by `number` and never deletes a planned scene. Alternative rejected: deriving scenes from shots.json, which inverts the stage order.
2. **One check tool for the stage gate.** `preproduction_check.mjs` exits 0/1/2 and is the only condition for setting `stages.preproduction.status done`. The studio runs it; sync never infers `done` (see `harden-manifest-tooling`).
3. **Director card format row.** The template's Format row is `| Format | <fps> fps, <W>x<H> (<aspect>), ...`. The check parses `(\d+) fps, (\d+)x(\d+)` and compares the values with manifest `fps`, `width` and `height`. A `## Renderer` table lists `scene | renderer | reason`, and every `blender` scene needs a non-empty reason.
4. **sets.json in two steps.** Preproduction writes `{location, description, time_of_day, lighting, props, characters}`. The shots stage adds `shots`. `validate_shots_ext.mjs` (shots stage) still requires `shots`. `preproduction_check` does not.

## Risks / Trade-offs

- [Two scenes at one location but different times of day want different lighting] → They share one set slug and glb. Lighting per time of day is in the card, and `scene_continuity` already checks lighting per scene.

## Clarifications made while building

- Relative slugline times (`LATER`, `CONTINUOUS`, `MOMENTS LATER`, `SAME`, `SAME TIME`) inherit the previous scene's `time_of_day`. They say when a scene happens only relative to the one before, so lighting follows that scene. Absolute times are lowercased as designed.
- On a re-run, `set` and `time_of_day` are kept only while the scene's slugline is unchanged; `renderer` and `status` are always kept; `assets`/`characters` are the union of the earlier list and the breakdown. Scenes past the screenplay's last scene are dropped with a notice.
- The scene "location" is the slugline without the INT./EXT. prefix and the trailing time, so `LIGHTHOUSE - LAMP ROOM` stays one location (slug `lighthouse-lamp-room`).
- Scene parsing lives in `tools/lib/screenplay.mjs` and follows the heading rules of `fountain_breakdown.mjs`, so scene numbers agree with `breakdown.md`.
