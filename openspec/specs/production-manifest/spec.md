# production-manifest Specification

## Purpose
Defines `production-manifest.json`, the single per-film ledger and shared contract that every stage, skill and tool reads and writes, so agents never invent incompatible state files, and so a production can resume after any interruption. Also defines the `tools/manifest.mjs` commands that create, reconcile, inspect, edit and validate it.

## Requirements

### Requirement: One ledger per film
Each film SHALL have exactly one ledger at `films/<title>/production-manifest.json` conforming to `tools/manifest.schema.json` (`version` 1), with all paths relative to the film folder. Stages SHALL keep per-film state only there and in the named direction, story and audio files; no other state file (such as `STATE.md`) SHALL be created.

#### Scenario: Schema conformance
- **WHEN** `node tools/manifest.mjs validate films/<title>` runs on any film at any stage
- **THEN** the file has the required keys `version`, `title`, `fps`, `width`, `height`, `stages`, `reviews`, `scenes`, `shots`, `sets`, `timeline`, `outputs`

#### Scenario: No parallel ledger
- **WHEN** a film run finishes
- **THEN** no `STATE.md` or other status file exists in `films/<title>/`

### Requirement: Init in the plot stage
`node tools/manifest.mjs init films/<title> [--format short|micro|feature|tv-episode|tv-pilot]` SHALL create the manifest right after story-init, without needing any direction file, with `stages.plot` `in_progress` when `story.md` exists and every other stage `todo`, all four reviews `pending`, empty `scenes`, `shots` and `sets`, and `format` from `--format` (default `short`). It SHALL NOT modify an existing manifest.

#### Scenario: Init before direction files
- **WHEN** `init` runs on a film folder containing only `story.md` and the story registries
- **THEN** it exits 0 and writes a manifest that passes `validate`
- **AND** `stages.plot.status` is `in_progress` and the other seven stages are `todo`

#### Scenario: Format recorded
- **WHEN** `init films/<title> --format micro` runs on a new film
- **THEN** manifest `format` is `micro`

#### Scenario: Init on existing manifest
- **WHEN** `init` runs where `production-manifest.json` already exists
- **THEN** it exits 0, says the manifest is unchanged, and the file's bytes are unchanged

### Requirement: Stage and review enums
`stages` SHALL have exactly the keys plot, screenplay, preproduction, shots, voices, sound, edit, final, each with `status` in todo|in_progress|done|failed. `reviews` SHALL have exactly plot, screenplay, director, final_cut, each with `status` in pending|approved|changes_requested.

#### Scenario: Invalid stage value
- **WHEN** `node tools/manifest.mjs set films/<title> stages.voices.status dialogue-done` runs
- **THEN** it exits 1 with "refusing to write" and the file is unchanged

#### Scenario: Unknown stage key
- **WHEN** a manifest contains `stages.render`
- **THEN** `validate` exits 1

### Requirement: Sync reconciles with disk
`node tools/manifest.mjs sync films/<title>` SHALL reconcile the manifest with `direction/shots.json`, `direction/sets.json` and files on disk: add or update shot and scene-linked records, recompute each shot's `inputs_hash`, mark clips whose hash no longer matches as `stale`, record exported set glbs with their hash, and fill `audio.dialogue` entries from shots.json, while preserving stage, review and audio decisions.

#### Scenario: Changed shot becomes stale
- **WHEN** a rendered shot's camera in shots.json is edited and `sync` runs
- **THEN** that shot's `status` and its clip `status` are `stale`, and unedited shots stay `rendered`

#### Scenario: Exported glb recorded
- **WHEN** `export/<set>.glb` exists and `sync` runs
- **THEN** `sets.<set>.glb` is `export/<set>.glb`, `sets.<set>.hash` is the first 16 hex characters of its sha256, and `sets.<set>.status` is `exported`

#### Scenario: Reviews preserved
- **WHEN** `sync` runs after the director gate was approved
- **THEN** `reviews.director.status` is still `approved`

### Requirement: Status report
`node tools/manifest.mjs status films/<title>` SHALL print, without modifying the file, each stage and review status, shot counts by status, and the exact next command to run.

#### Scenario: Next command shown
- **WHEN** shots S03 is `failed` and `status` runs
- **THEN** the output includes `node tools/render.mjs films/<title> --draft` naming S03
- **AND** the manifest file's bytes are unchanged

### Requirement: Set a field
`node tools/manifest.mjs set films/<title> <dotted.path> <value>` SHALL write one field at any stage, validate the whole result, and refuse with exit 1 leaving the file unchanged if the result is invalid; wrong arguments SHALL exit 2.

#### Scenario: Valid set
- **WHEN** `set films/<title> reviews.plot.status approved` runs
- **THEN** it exits 0 and `reviews.plot.status` is `approved`

#### Scenario: Missing value
- **WHEN** `set films/<title> reviews.plot.status` runs without a value
- **THEN** it exits 2

### Requirement: Validate schema and cross-file links
`node tools/manifest.mjs validate films/<title>` SHALL check the schema plus cross-file consistency (shot ids match shots.json, every shot's set exists in `sets`, timeline items name existing shots, referenced files exist: `outputs.*`, `story.*`, `direction.*` and every `stages.*.outputs` entry), stage order, scene `set`/`time_of_day` once preproduction is `done`, and licence fields of `done` audio items, and exit 0 when clean, 1 on problems with a count, 2 on usage errors.

#### Scenario: Timeline references missing shot
- **WHEN** `timeline.items` contains shot `S99` that is not in `shots`
- **THEN** `validate` exits 1 and names `S99`

#### Scenario: Missing referenced file
- **WHEN** `outputs.final` or a `stages.plot.outputs` entry names a file that does not exist
- **THEN** `validate` exits 1 and names the path

#### Scenario: Stage order broken
- **WHEN** `stages.sound.status` is `done` while `stages.voices.status` is `todo`
- **THEN** `validate` exits 1 naming both stages

#### Scenario: Scene incomplete after preproduction
- **WHEN** `stages.preproduction.status` is `done` and a scene has a null `set` or no `time_of_day`
- **THEN** `validate` exits 1 naming the scene number

#### Scenario: Done audio item without licence
- **WHEN** an ambience, sfx or music entry has `status` `done` and lacks a non-empty `source`, `source_url`, `licence`, `licence_url` or `credit`
- **THEN** `validate` exits 1 naming the entry's label and the missing field

### Requirement: Atomic writes
Every write of the manifest SHALL be atomic (write a temporary file in the same folder, then rename) and SHALL refresh the top-level `updated` timestamp, so an interruption never leaves a truncated or half-written manifest.

#### Scenario: Interrupted write
- **WHEN** a tool is killed while writing the manifest
- **THEN** `production-manifest.json` is either the previous or the new complete version and parses as JSON

### Requirement: Scene records
`scenes[]` SHALL hold one record per screenplay scene with `number`, `slugline`, `set`, `time_of_day`, `renderer` (three|blender), `assets[]`, `characters[]` and `status` (planned|built|rendered|failed). Content is owned by `preproduction`.

#### Scenario: Scene record shape
- **WHEN** preproduction has finished
- **THEN** every scene record has a non-null `set`, a `time_of_day` and a `renderer` of `three` or `blender`

### Requirement: Shot records and clips
`shots[]` SHALL hold one record per shot with `id`, `scene`, `slugline`, `set`, `start` and `end` (absolute film frames, end exclusive), `renderer`, `status` (planned|built|rendered|stale|failed), `inputs_hash`, optional `error`, and `clips.draft` / `clips.final` each with `path`, `hash`, `status` (rendered|stale), `frames`, `variant`, `rendered_at`.

#### Scenario: Per-mode clips
- **WHEN** shot S01 has been rendered in draft mode only
- **THEN** `clips.draft.path` is `render/clips/draft/S01.mp4` and `clips.final` is absent

### Requirement: Audio, timeline and outputs sections
The manifest SHALL carry `audio` (`dialogue[]`, `ambience[]`, `sfx[]`, `music[]`, `mix`, `mix_hash`, `status`), `cast_voices`, `credits.crew[]`, `timeline` (`compositor`, `items[]`, `titles[]`) and `outputs` (`draft`, `final`) with the field shapes in `tools/manifest.schema.json`; their content is owned by `voices`, `sound` and `edit-compose`.

#### Scenario: Audio entry licence fields
- **WHEN** an ambience entry has `status` `done`
- **THEN** it has `file`, `source`, `source_url`, `licence`, `licence_url` and `credit`

### Requirement: Resume source of truth
After `sync`, the manifest SHALL be sufficient to resume a production: every stage, gate, set, shot, clip and audio item records whether it is complete and current, so no stage needs to be repeated to learn its state.

#### Scenario: Resume needs no re-run
- **WHEN** a session ends mid-render and a new session runs `sync` then `status`
- **THEN** the status output identifies exactly the shots still to render and the stage to continue

### Requirement: Sync preserves stage and set decisions
`sync` SHALL NOT set any stage `done`, SHALL NOT change a stage whose status is `done` or `failed`, and MAY only move a stage from `todo` to `in_progress`; a set whose status is `failed` SHALL stay `failed` until `export/<set>.glb` exists with a hash different from the recorded `sets.<set>.hash`.

#### Scenario: Manual stage status preserved
- **WHEN** `stages.shots.status` was set to `failed` with `set` and `sync` runs
- **THEN** `stages.shots.status` is still `failed`

#### Scenario: Derived stage never done
- **WHEN** every shot has a current rendered clip, `stages.shots.status` is `in_progress` and `sync` runs
- **THEN** `stages.shots.status` is still `in_progress`

#### Scenario: Failed set kept until re-export
- **WHEN** `sets.<set>.status` is `failed`, the old `export/<set>.glb` is unchanged and `sync` runs
- **THEN** `sets.<set>.status` is still `failed`
- **AND** after a glb with different content is written and `sync` runs again, it is `exported`

### Requirement: Stage-order guard
Moving a stage to `in_progress` or `done` while an earlier stage (plot, screenplay, preproduction, shots, voices, sound, edit, final) is not `done` SHALL be refused: `manifest.mjs set` exits 1 with "refusing to write" naming the earlier stage and leaves the file unchanged, and tools that update stages leave that stage's status unchanged and print a notice. Setting `todo` or `failed` is always allowed.

#### Scenario: Out-of-order set refused
- **WHEN** `set films/<title> stages.shots.status in_progress` runs while `stages.preproduction.status` is `todo`
- **THEN** it exits 1 with "refusing to write" naming `preproduction` and the file is unchanged

#### Scenario: Tool does not advance out of order
- **WHEN** `tools/mix.mjs` finishes a mix while `stages.voices.status` is `todo`
- **THEN** the mix is written, `stages.sound.status` keeps its previous value, and the output names `voices`

### Requirement: Reset from a stage
`node tools/manifest.mjs reset films/<title> --from <stage>` SHALL set the named stage and every later stage to `todo`, set the review of every gate belonging to those stages (plot, screenplay, director for shots, final_cut for edit) to `pending`, and keep earlier stages, all records and all files; an unknown stage SHALL exit 2 listing the valid stage names.

#### Scenario: Reset from screenplay
- **WHEN** `reset films/<title> --from screenplay` runs on a film whose stages are all `done` and reviews all `approved`
- **THEN** `stages.plot` is `done`, stages screenplay through final are `todo`, `reviews.plot` is `approved`, and reviews screenplay, director and final_cut are `pending`

#### Scenario: Unknown stage
- **WHEN** `reset films/<title> --from render` runs
- **THEN** it exits 2 and prints the eight valid stage names, and the file is unchanged

### Requirement: Run report
`node tools/manifest.mjs report films/<title> [--json]` SHALL print, without modifying the file, each stage status with its note, each gate status, `outputs.draft` and `outputs.final` with duration and size, failed stages and shots with their notes or errors, dialogue lines with status `overrun`, `audio.tts_calls`, the items not done, and `/film --resume <title>` when any stage is not `done`.

#### Scenario: Report on stopped run
- **WHEN** `stages.shots.status` is `failed` with note `render: S03 failed` and `report` runs
- **THEN** the output contains `render: S03 failed` and `/film --resume <title>`
- **AND** the manifest file's bytes are unchanged

#### Scenario: Report on finished run
- **WHEN** all stages are `done` and `out/<title>-final.mp4` exists
- **THEN** the output gives that path with its duration in seconds and size, and the TTS call count
