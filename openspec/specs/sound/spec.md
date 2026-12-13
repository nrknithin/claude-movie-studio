# sound Specification

## Purpose
Defines stage 6 (sound): planning ambience beds and sound effects from the scene plan (for example crickets for an exterior night), sourcing them and any music only under free licences that allow use with credit, recording source and licence for every file, and mixing dialogue, ambience, effects and music into one loudness-normalised track.

## Requirements

### Requirement: Licence policy
Only sounds and music licensed CC0 or CC-BY (any version) SHALL be used; files licensed NC, ND, SA or Sampling+, files with an unknown licence, and anything from BBC RemArc SHALL be rejected. Every CC-BY item used SHALL be credited in the end credits (see `edit-compose`).

#### Scenario: Non-commercial sound
- **WHEN** `node tools/freesound.mjs fetch <id> --film films/<title>` targets a CC-BY-NC sound
- **THEN** it exits 1, downloads nothing and records nothing

#### Scenario: Manual import with SA licence
- **WHEN** `import` is given `--licence "CC BY-SA 4.0"`
- **THEN** it exits 1 and the file is not added to the library

### Requirement: Sound plan from scenes
`node tools/sound_plan.mjs films/<title>` SHALL derive ambience beds per scene from `scenes[]` slugline and `time_of_day` via `tools/data/ambience-map.json`, and sfx cues from shots, write `audio/sound-plan.md`, and add manifest `audio.ambience[]` / `audio.sfx[]` entries with `label`, `query`, `scene` or `shot` and `status` `needed`, without duplicating existing entries. Exit 0 ok, 1 error, 2 usage.

#### Scenario: Night exterior
- **WHEN** scene 2 is `EXT. CLIFF PATH - NIGHT`
- **THEN** the plan has an ambience bed for scene 2 whose query names night insects such as crickets

#### Scenario: Re-run idempotent
- **WHEN** sound_plan runs twice
- **THEN** the number of `needed` entries does not grow

### Requirement: Freesound search
`node tools/freesound.mjs search "<query>" [--max-dur S] [--min-dur S] [--n N] [--json]` SHALL list matching sounds with id, name, duration, licence and author, marking which are allowed by the licence policy; missing credentials SHALL exit 2.

#### Scenario: Licence shown
- **WHEN** a search returns results
- **THEN** every result line shows its licence and whether it is allowed

### Requirement: Fetch and import
`fetch <id> --film films/<title> [--as <slug>] [--kind ambience|sfx|music] [--original] [--assign sfx:<label> [--scene N|--shot ID]]` and `import <path> --film films/<title> --source sonniss|kenney|incompetech|mixkit|other --licence "<name>" --author "<a>"` SHALL place the file in `films/<title>/audio/library/`, apply the licence policy, and fill the matching `needed` manifest entry. `--original` without an OAuth token SHALL exit 2 with setup steps.

#### Scenario: Assigned fetch
- **WHEN** an allowed CC0 sound is fetched with `--assign sfx:door-creak --shot S03`
- **THEN** the `sfx` entry labelled `door-creak` for S03 has `file`, `source` `freesound` and `status` `done`

#### Scenario: Import missing licence
- **WHEN** `import` is run without `--licence`
- **THEN** it exits 2

### Requirement: OAuth tokens kept in .env
`node tools/freesound.mjs oauth` SHALL print the authorise URL; `oauth --code <code>` SHALL exchange it using `FREESOUND_CLIENT_ID` and `FREESOUND_CLIENT_SECRET` and write `FREESOUND_OAUTH_TOKEN` and `FREESOUND_REFRESH_TOKEN` into the repo-root `.env` only; `oauth --refresh` SHALL renew them. Token values SHALL never be printed or logged.

#### Scenario: Code exchange
- **WHEN** `oauth --code <code>` succeeds
- **THEN** `.env` contains both token keys and the command's output contains neither token value

### Requirement: Licence records
Every library file SHALL have a sidecar recording source, source URL, title, author, licence, licence deed URL and exact credit text, and a row in `films/<title>/audio/library/LICENSES.csv`; the manifest entry using it SHALL carry `source`, `source_url`, `licence`, `licence_url` and `credit`.

#### Scenario: CSV row
- **WHEN** a sound is fetched or imported
- **THEN** LICENSES.csv gains exactly one row for it with a non-empty licence and source URL or source name

### Requirement: Mix
`node tools/mix.mjs films/<title> [--lufs -14] [--tp -1]` SHALL mix dialogue at its timeline positions, ambience beds looped across their scene's span, sfx and music into `audio/mix.wav`, ducking ambience and music under dialogue, normalised to −14 LUFS integrated and −1 dBTP true peak, using the timeline math in `tools/lib/timeline.mjs`; it SHALL write `audio.mix` and `audio.mix_hash`. Exit 0 ok, 1 failure, 2 usage.

#### Scenario: Scene-span ambience
- **WHEN** a 4 s crickets file is the bed for a 12 s scene
- **THEN** crickets play continuously from the scene's first to last frame in the mix

#### Scenario: Loudness
- **WHEN** `audio/mix.wav` is measured
- **THEN** integrated loudness is within ±1 LU of −14 LUFS and true peak ≤ −1 dBTP

#### Scenario: Ducking
- **WHEN** a dialogue line plays over an ambience bed
- **THEN** the bed's level during the line is lower than outside it

### Requirement: Stage completion
The sound stage SHALL be `done` only when no `audio.ambience`, `audio.sfx` or `audio.music` entry is `needed` (each is `done` or `skipped` with a note) and `node tools/manifest.mjs validate` exits 0.

#### Scenario: Needed cue left
- **WHEN** one ambience entry is still `needed`
- **THEN** `stages.sound.status` is not `done`

### Requirement: Frame-synced sound effects
A sound effect with an `event` SHALL be placed so that its attack (struck sounds, default), its peak (swells) or its first sample lands on the first frame of that event, with the file starting on a whole frame of the film's fps. The event is `"start"` (the shot's first frame) or a name in the shot's `events` map in shots.json. Effects without `event` SHALL be placed by their `start` seconds as before, and a film without events SHALL keep its `mix_hash`.

#### Scenario: Struck sound
- **WHEN** an sfx file has its attack 0.30 s into the file and its event is frame 13 of a shot
- **THEN** `mix.mjs` starts the file on a whole frame and the attack in `audio/mix.wav` is within one frame of frame 13, and `audio.sfx[].placed` records the frames

#### Scenario: Swell
- **WHEN** an sfx has `align: "peak"`
- **THEN** the loudest point of the file lands on the event frame within one frame

#### Scenario: Unknown event
- **WHEN** an sfx names an event that the shot does not have
- **THEN** `node tools/manifest.mjs validate` exits 1 naming the sound and the shot

### Requirement: True-peak ceiling with synced effects
A mix that holds frame-synced effects SHALL be normalised to a true-peak ceiling of -2.5 dBTP, and the written mix SHALL be measured against it.

#### Scenario: Ceiling
- **WHEN** `mix.mjs` builds a mix with a synced effect
- **THEN** the measured true peak is at most -2.2 dBTP, else the run exits 1

### Requirement: Frame-synced sound cue planning
`sound_plan.mjs` SHALL, besides its existing derivation, treat a shots.json `sound` entry given as `{label, event, align}` as a request for a cue that carries `event` and `align`: it SHALL produce an sfx cue with `event` and `align`.

#### Scenario: Object sound entry
- **WHEN** a shot has `"sound": [{"label": "door slam", "event": "door_slam"}]`
- **THEN** the cue has `event: "door_slam"` and `align: "attack"`
