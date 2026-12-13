# preproduction Specification

## Purpose
Defines stage 3 (pre-production): planning, for every screenplay scene, which set it plays on, which assets, props and characters must be present, its time of day, and how it will be rendered; writing the director card; and writing the set build list `direction/sets.json` that the Blender build works from.

## Requirements

### Requirement: Per-scene plan
The preproduction stage SHALL write one `scenes[]` record per scene of the assembled screenplay into the manifest, numbered in screenplay order, with `slugline`, `set`, `time_of_day`, `renderer`, `assets[]`, `characters[]` and `status` `planned`.

#### Scenario: Scene count matches
- **WHEN** the screenplay has 4 scenes and preproduction finishes
- **THEN** manifest `scenes` has 4 records numbered 1–4 with sluglines equal to the screenplay's

### Requirement: One set per scene
Each scene SHALL be assigned exactly one set slug (kebab-case); scenes at the same screenplay location SHALL share the same set slug, and `time_of_day` SHALL be the slugline's time of day in lowercase (e.g. `night`, `dawn`).

#### Scenario: Shared location
- **WHEN** scenes 1 and 4 both have the slugline location `LIGHTHOUSE - LAMP ROOM`
- **THEN** both records have the same `set`

#### Scenario: Time of day
- **WHEN** a slugline ends in `- NIGHT`
- **THEN** that scene's `time_of_day` is `night`

### Requirement: Scene contents complete
Every prop and asset that `screenplay/breakdown.md` lists for a scene SHALL appear in that scene's `assets[]`, and every character who appears or speaks in it SHALL appear in its `characters[]`.

#### Scenario: Breakdown coverage
- **WHEN** breakdown.md lists prop `letter` in scene 3
- **THEN** `scenes[2].assets` contains `letter`

### Requirement: Renderer per scene
Each scene SHALL have `renderer` `three` (default, three.js clips from the set glb) or `blender` (EEVEE hero frames from the live Blender), and the choice SHALL be stated with a one-line reason in the director card for every `blender` scene.

#### Scenario: Default renderer
- **WHEN** nothing in the director card requires hero quality for a scene
- **THEN** that scene's `renderer` is `three`

### Requirement: Director card
The preproduction stage SHALL write `direction/director-card.md` with cine-direction (cinecode) stating the look/style, palette, lens language, lighting per time of day, aspect ratio and fps, and SHALL record its path in manifest `direction.director_card`.

#### Scenario: Card recorded
- **WHEN** preproduction is `done`
- **THEN** `direction/director-card.md` exists and `direction.director_card` equals that path

#### Scenario: Card matches manifest format
- **WHEN** the director card states fps and aspect
- **THEN** they equal manifest `fps` and `width`/`height`

### Requirement: Set build list
The preproduction stage SHALL write `direction/sets.json` as `{"sets": {"<slug>": {...}}}` with one entry per set used by any scene, each stating the set description, required assets and props, characters, time of day and lighting, and SHALL record each set in manifest `sets.<slug>` with `status` `planned`.

#### Scenario: Every scene set listed
- **WHEN** preproduction is `done`
- **THEN** every `scenes[].set` value is a key of `sets.json` `sets` and of manifest `sets`

#### Scenario: No unused sets
- **WHEN** sets.json is written
- **THEN** every set in it is used by at least one scene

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

### Requirement: Look block and Poly Haven assets
The director card SHALL contain a `look` block (exposure, contrast, palette or LUT, grain, bloom, per-scene overrides), written to `direction/look.json` and validated by `preproduction_check`. `tools/polyhaven.mjs` SHALL fetch CC0 HDRIs, textures and models into `assets/library/polyhaven/` and record each in `LICENSES.csv`; a set MAY name an `hdri` in `sets.json`.

#### Scenario: Look missing
- **WHEN** the director card has no `look` block
- **THEN** `preproduction_check` exits 1 naming it

#### Scenario: HDRI recorded
- **WHEN** `polyhaven.mjs fetch hdri <id>` runs
- **THEN** the file is under `assets/library/polyhaven/` and `LICENSES.csv` has a CC0 row with its source URL
