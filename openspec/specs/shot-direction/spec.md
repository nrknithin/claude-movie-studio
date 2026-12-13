# shot-direction Specification

## Purpose
Defines the shot plan of stage 4 (shots): the `direction/shots.json` schema (cinecode schema plus studio extensions), the two shot validators, cinecode camera and pacing rules, the scene-continuity rules and the `tools/scene_continuity.mjs` check that keep every angle of one scene on the same set, lighting and screen direction, and the director review gate.

## Requirements

### Requirement: Shot list schema
cine-direction SHALL write `direction/shots.json` in the cinecode schema (top level `title`, `fps`, `width`, `height`, `shots`; per shot `id`, `start`, `end`, `description`, `reads`, `camera`, `action`) plus the studio fields `scene`, `set`, `camera_object`, `characters`, `props`, `dialogue[]`, `look_params` and continuity fields `camera.side`, `screen_direction`, `crosses_line`, `continuity_break`, `blocking`, `wardrobe`.

#### Scenario: Studio fields present
- **WHEN** shots.json is written
- **THEN** every shot has `scene`, `set` and `camera_object` equal to `CAM_<id>`

#### Scenario: Frames are absolute
- **WHEN** shot S02 follows S01 ending at frame 72
- **THEN** S02 `start` is 72 (absolute film frame) and `end` is exclusive

### Requirement: Both validators pass
The shot plan SHALL pass `python vendor/cinecode/validate_shots.py films/<title>/direction/shots.json` and `node tools/validate_shots_ext.mjs films/<title>/direction/shots.json --sets films/<title>/direction/sets.json`, each exiting 0; warnings do not fail but each kept warning SHALL have a one-line reason in manifest `stages.shots.note`.

#### Scenario: Set missing from sets.json
- **WHEN** a shot names set `cellar` that is not in sets.json
- **THEN** `validate_shots_ext.mjs` exits 1 naming the shot

#### Scenario: Kept warning
- **WHEN** a validator warning is kept rather than fixed
- **THEN** `stages.shots.note` gives the shot id and the reason

### Requirement: Cinecode timing and camera rules
Shots SHALL satisfy the cinecode rules: unique ids; integer frames with end > start; the first shot starts at frame 0; no gap or overlap between consecutive shots; each shot has one `action`, at least one `reads` entry inside the shot, and a camera move line of the form name, seconds, speed easing, target; the first shot moves from frame 1 (hook rule); no two shots repeat the same framing unless both are marked `motif`.

#### Scenario: Gap between shots
- **WHEN** S03 starts at frame 150 and S02 ends at frame 144
- **THEN** `validate_shots.py` exits 1 reporting a gap

#### Scenario: Static opening
- **WHEN** the first shot is locked-off with no action from frame 1
- **THEN** `validate_shots.py` exits 1 citing the hook rule

### Requirement: Dialogue placed in shots
Every dialogue line of the assembled screenplay SHALL appear exactly once in a shot's `dialogue[]` with its character `cue`, `line` text and a frame window inside the shot; voice direction SHALL NOT be stored in shots.json (it lives in the manifest, see `voices`).

#### Scenario: Line coverage
- **WHEN** the screenplay has 9 dialogue lines
- **THEN** shots.json `dialogue[]` entries total 9 with the same cues and text

### Requirement: Scene continuity rules
All shots of one scene SHALL use the same set, the same `time_of_day` and lighting, and consistent `wardrobe`; a change of `camera.side` between adjacent shots SHALL require `crosses_line: true` (180-degree rule); a character's start mark SHALL equal its previous end mark unless shown as movement `A>B`; adjacent shots with the same size and angle are jump cuts. `continuity_break: true` waives these for one cut.

#### Scenario: Two sets in one scene
- **WHEN** scene 2 has shots on sets `lamp-room` and `stairwell`
- **THEN** the scene-continuity check reports an error for scene 2

#### Scenario: Line crossed
- **WHEN** S04 has `camera.side` left, S05 has right, and S05 has neither `crosses_line` nor `continuity_break`
- **THEN** the check reports `LINE_CROSSED` as an error

#### Scenario: Jump cut
- **WHEN** S06 and S07 are both medium/eye-level without `continuity_break`
- **THEN** the check reports `JUMP_CUT` as a warning

### Requirement: Scene continuity tool
`node tools/scene_continuity.mjs films/<title> [--json]` SHALL apply the scene continuity rules, and when `export/<set>.glb` exists SHALL check that every shot's `camera_object`, characters (`CHR_<NAME>`) and props (`PROP_<NAME>`) exist as glb nodes, comparing names after normalisation (each run of non-alphanumerics to `_`, trimmed, uppercase) identical to the Blender shim's `obj_key`. Exit 0 clean, 1 findings with errors, 2 usage or unreadable input.

#### Scenario: Missing camera node
- **WHEN** `export/lamp-room.glb` has no node `CAM_S03` and S03 is on `lamp-room`
- **THEN** the tool exits 1 naming S03 and `CAM_S03`

#### Scenario: Name normalisation
- **WHEN** shots.json lists prop `old letter` and the glb has node `PROP_OLD_LETTER`
- **THEN** no finding is reported for that prop

#### Scenario: When it runs
- **WHEN** shots.json is written and again after each set glb export
- **THEN** the studio runs the tool, and exit 1 stops `--auto`

### Requirement: Director review gate
Before any Blender build or render, the studio SHALL present the shot plan (shot table with id, scene, set, size/angle/move, duration, dialogue), the validator and continuity results, and ask the director gate; the decision SHALL be recorded in `reviews.director` (skipped only under `--auto`, where it is recorded `approved` with note `auto`). `tools/render.mjs` SHALL exit 1 without rendering while `reviews.director.status` is not `approved`, unless `--ignore-gate` is given.

#### Scenario: Build waits for gate
- **WHEN** `reviews.director.status` is `pending` outside `--auto`
- **THEN** no blender-build step and no `tools/render.mjs` run happens for the film

#### Scenario: Render refuses a pending gate
- **WHEN** `node tools/render.mjs films/<title> --draft` runs while `reviews.director.status` is `pending`
- **THEN** it exits 1 naming the director gate and no clip or manifest record changes

#### Scenario: Gate override for fixtures
- **WHEN** the same command runs with `--ignore-gate`
- **THEN** rendering proceeds as normal

### Requirement: Dialogue coverage check
`node tools/dialogue_coverage.mjs films/<title>` SHALL compare every dialogue line of `screenplay/<id>.fountain` (cue without extensions, text) with `direction/shots.json` `shots[].dialogue[]`, report each line that is missing, duplicated, differs in text or exists only in shots.json, and exit 0 when every line appears exactly once, 1 on findings, 2 on usage or missing files; `validate_shots_ext.mjs` SHALL reject dialogue entry keys other than `cue`, `line`, `start` and `end`.

#### Scenario: Line missing from shots
- **WHEN** the screenplay has 9 lines and shots.json carries 8 of them
- **THEN** dialogue_coverage exits 1 naming the missing cue and line

#### Scenario: Direction in shots.json
- **WHEN** a shots.json dialogue entry has a `direction` key
- **THEN** `validate_shots_ext.mjs` exits 1 naming the shot and the key

### Requirement: Shot events for sound timing
A shot MAY have `events`, an object of lowercase slug names to integer global frames inside the shot. `validate_shots_ext.mjs` SHALL refuse an event outside the shot, the reserved name `start`, and a `sound` object that names an event the shot does not have. `events` SHALL NOT change a shot's `inputs_hash`.

#### Scenario: Event outside the shot
- **WHEN** a shot of frames 0-48 has `events: {"hit": 9999}`
- **THEN** `validate_shots_ext.mjs` exits 1 naming the shot and the event
