Conventions: `P` = a scratch copy of `films/_lint` (from complete-story-and-screenplay) after `node tools/manifest.mjs init "$P"`; `get <path>` reads `P/production-manifest.json`.

## 1. Tools

- [ ] 1.1 Write `tools/scene_plan.mjs` per design decision 1; add the `scenes[].set` pattern to `tools/manifest.schema.json`.
- [ ] 1.2 Write `tools/preproduction_check.mjs` per design decisions 2–4.
- [ ] 1.3 `syncManifest`: merge shots.json data into the existing scenes by number (never drop planned scenes); create `sets.<slug>` from sets.json when shots.json is absent; set `direction.director_card` when `direction/director-card.md` exists.
- [ ] 1.4 `validate_shots_ext.mjs`: unused set → error; require `time_of_day` and `lighting` per entry. Update `films/_smoke/direction/sets.json` and add `films/_smoke/direction/director-card.md` so `_smoke` still passes.

## 2. Skills and docs

- [ ] 2.1 cine-direction `SKILL.md` + `references/director-card-template.md`: card written in preproduction with `## Renderer` table and Format row; `node tools/manifest.mjs set films/<t> direction.director_card direction/director-card.md`; sets.json written in preproduction (no `shots`), `shots` added in the shots stage.
- [ ] 2.2 Studio §3: `scene_plan.mjs` → card + sets.json → `preproduction_check.mjs` (exit 0 required) → `set stages.preproduction.status done`; add both tools to `CLAUDE.md` Commands.

## 3. Verify

- [ ] 3.1 Scene count matches / Scenes from screenplay: `node tools/scene_plan.mjs "$P"` → exit 0; the number of `scenes` equals the number of sluglines in `P/screenplay/_lint.fountain`, numbered from 1, with equal sluglines.
- [ ] 3.2 Edits kept: `set "$P" scenes.1.renderer blender` (scene 2), re-run scene_plan → `get scenes[1].renderer` prints `blender`.
- [ ] 3.3 Shared location: JSON-edit two scenes with the same location to different sets → `node tools/preproduction_check.mjs "$P"` exit 1 naming both scene numbers.
- [ ] 3.4 Time of day: a `- NIGHT` slugline → `time_of_day` is `night` after scene_plan.
- [ ] 3.5 Breakdown coverage: remove `letter` from the scene's `assets` → preproduction_check exit 1 naming `letter` and the scene.
- [ ] 3.6 Default renderer: after scene_plan every scene without an edit has `renderer` `three`.
- [ ] 3.7 Blender scene without reason: scene 2 `blender` with no Renderer row → exit 1 naming scene 2; add the row → that finding disappears.
- [ ] 3.8 Card recorded: write `P/direction/director-card.md`, run `sync` → `get direction.director_card` prints `direction/director-card.md`; delete the card → preproduction_check exit 1 naming the card.
- [ ] 3.9 Card matches manifest format / Card format mismatch: Format row `25 fps, 1920x1080` with manifest fps 24 → exit 1 naming fps; `24 fps` → no fps finding.
- [ ] 3.10 Every scene set listed: remove one set from `sets.json` → exit 1 naming it.
- [ ] 3.11 No unused sets: add an unused set to `sets.json` → preproduction_check exit 1; `node tools/validate_shots_ext.mjs films/_smoke/direction/shots.json --sets <copy with extra set>` → exit 1 naming it.
- [ ] 3.12 Full pass: on `P` with card, sets.json and scenes complete → preproduction_check exit 0; then `set "$P" stages.preproduction.status done` → exit 0 (plot and screenplay JSON-set to `done` first).
- [ ] 3.13 Regression: `node tools/validate_shots_ext.mjs films/_smoke/direction/shots.json --sets films/_smoke/direction/sets.json` → exit 0; `node tools/manifest.mjs validate films/_smoke` → exit 0; `npm run spec:validate` → exit 0.
