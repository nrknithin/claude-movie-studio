## ADDED Requirements

### Requirement: Scene plan tool
`node tools/scene_plan.mjs films/<title>` SHALL write one manifest `scenes[]` record per scene of `screenplay/<id>.fountain` in screenplay order, with slugline, default kebab-case `set` from the slugline location, lowercase `time_of_day`, `renderer` `three`, `characters` and `assets` from `screenplay/breakdown.md`, and `status` `planned`, keeping fields already set for the same scene number; it SHALL record each set slug in manifest `sets` as `planned`. Exit 0 ok, 1 error, 2 usage.

#### Scenario: Scenes from screenplay
- **WHEN** the assembled screenplay has 4 scenes and scene_plan runs
- **THEN** manifest `scenes` has 4 records numbered 1–4 whose sluglines equal the screenplay's

#### Scenario: Edits kept
- **WHEN** scene 2's `renderer` was set to `blender` and scene_plan runs again
- **THEN** scene 2's `renderer` is still `blender`

### Requirement: Preproduction check tool
`node tools/preproduction_check.mjs films/<title>` SHALL report every violation of the preproduction requirements (scene count and sluglines versus the screenplay, set per location, breakdown coverage, renderer reasons, director card path and format, sets.json coverage and fields, unused sets), exiting 0 when clean, 1 with one line per finding, 2 on usage errors; preproduction SHALL be marked `done` only after it exits 0.

#### Scenario: Location with two sets
- **WHEN** scenes 1 and 4 have the location `LIGHTHOUSE - LAMP ROOM` but different `set` values
- **THEN** the check exits 1 naming both scenes

#### Scenario: Card format mismatch
- **WHEN** the director card says `25 fps` and manifest `fps` is 24
- **THEN** the check exits 1 naming fps

#### Scenario: Blender scene without reason
- **WHEN** scene 2 has `renderer` `blender` and the card's Renderer table has no reason for scene 2
- **THEN** the check exits 1 naming scene 2
