# screenplay Specification

## Purpose
Defines stage 2 (screenplay): writing the entire approved story as a movie screenplay in Fountain format, scene by scene, assembling it into one file, checking its continuity and page budget with `tools/fountain_check.mjs`, and producing the location, character and prop lists that feed pre-production.

## Requirements

### Requirement: Screenplay medium frontmatter
Story projects SHALL be initialised as screenplays without the Story CLI `--form` option (it rejects `--form screenplay`), and `story.md` frontmatter SHALL contain `medium: screenplay`, `screenplay-format` (feature|short|tv-episode|tv-pilot), `target-pages` and `runtime-target-min`.

#### Scenario: Frontmatter present
- **WHEN** story-init has run for a default short
- **THEN** `story.md` frontmatter has `medium: screenplay`, `screenplay-format: short`, a numeric `target-pages` and a numeric `runtime-target-min`

#### Scenario: No form option
- **WHEN** the studio initialises the story
- **THEN** the Story CLI is not called with `--form`

### Requirement: Fountain per sequence
The screenplay SHALL be written in Fountain, one file per sequence at `screenplay/seq-NN-<slug>.fountain` (NN two digits from 01), covering every beat of the approved plot scene by scene with sluglines, action lines, uppercase character cues, parentheticals and dialogue. Shot-by-shot breakdown is owned by `shot-direction`.

#### Scenario: Sequence files
- **WHEN** the screenplay stage has written the story
- **THEN** `screenplay/seq-01-<slug>.fountain` exists and sequence numbers have no gaps

#### Scenario: Every beat covered
- **WHEN** the screenplay is compared with the plot recorded by plot-structure
- **THEN** every plot beat maps to at least one scene

### Requirement: Assembly
`node tools/fountain_assemble.mjs films/<title>` SHALL concatenate the sequence files in order into `screenplay/<id>.fountain`, where `<id>` is the film folder name; it SHALL refuse to overwrite an existing file unless `--force` is given. Exit codes: 0 ok, 1 refused or error, 2 usage or not a story project.

#### Scenario: Re-assembly needs force
- **WHEN** `screenplay/<id>.fountain` exists and the tool runs without `--force`
- **THEN** it exits 1 and the file is unchanged

#### Scenario: Rebuild after fixes
- **WHEN** sequence files were fixed and the tool runs with `--force`
- **THEN** it exits 0 and `screenplay/<id>.fountain` reflects the fixed sequences

### Requirement: Fountain continuity check
`node tools/fountain_check.mjs films/<title> [--json] [--final]` SHALL flag: a slugline location missing from the locations registry, a character cue missing from the cast registry, a slugline not starting INT., EXT. or INT./EXT., a slugline with a missing or non-standard time of day, and an estimated page count (55 lines per page, 1 page = 60 s) over `target-pages` by more than 20%, or under it by more than 20% with `--final`. Exit 0 clean, 1 findings, 2 usage.

#### Scenario: Unknown character cue
- **WHEN** a sequence has a cue `MARA` and no `characters/mara.md` exists
- **THEN** the check exits 1 and names the cue, file and line

#### Scenario: Standard times of day accepted
- **WHEN** sluglines end in DAY, NIGHT, DAWN, DUSK, MORNING, AFTERNOON, EVENING, SUNRISE, SUNSET, DAYBREAK, MIDNIGHT, CONTINUOUS, LATER, MOMENTS LATER or SAME
- **THEN** none of them produces a time-of-day finding

#### Scenario: Missing time of day
- **WHEN** a slugline is `INT. KITCHEN` with no time of day
- **THEN** the check exits 1 for that slugline

#### Scenario: Page budget
- **WHEN** a 1-page micro screenplay estimates 1.3 pages
- **THEN** the check exits 1 with a page-count finding

### Requirement: Continuity must pass before the gate
The screenplay stage SHALL NOT be `done` and the screenplay gate SHALL NOT be asked until `fountain_check.mjs` exits 0, the Story CLI continuity check passes, and revision-continuity (props, wardrobe, injuries, timeline, who knows what) has written `continuity/report-<date>.md` with no open errors.

#### Scenario: Check failing
- **WHEN** fountain_check exits 1
- **THEN** the studio fixes the sequences, re-assembles with `--force`, and re-runs the check before the gate

### Requirement: Production breakdown lists
The screenplay stage SHALL output `screenplay/breakdown.md` listing every location, every character and every prop in the assembled screenplay, each with the scene numbers where it appears, as the input to `preproduction`.

#### Scenario: Prop listed
- **WHEN** an action line in scene 3 says the keeper picks up a letter
- **THEN** `screenplay/breakdown.md` lists the prop `letter` with scene 3

#### Scenario: Lists match registries
- **WHEN** breakdown.md is written
- **THEN** every listed location and character has a registry file

### Requirement: Screenplay gate content
At the screenplay gate the studio SHALL present the page count versus `target-pages`, a one-line beat per sequence and the assembled `.fountain` path, and SHALL record `story.screenplay` in the manifest.

#### Scenario: Screenplay recorded
- **WHEN** the screenplay stage is `done`
- **THEN** manifest `story.screenplay` is `screenplay/<id>.fountain`

### Requirement: Scene annotation notes
Every scene in the sequence files SHALL carry, on the line after its slugline, one Fountain note `[[beats: <n>[,<n>...]; props: <name>[, <name>...]]]` listing the plot beat numbers from `plot/beat-table.md` it covers and the props it uses (`props:` may be empty); `fountain_check.mjs` SHALL report a scene without this note as a `missing-scene-note` finding.

#### Scenario: Note present
- **WHEN** scene 3 begins `INT. LAMP ROOM - NIGHT` followed by `[[beats: 5; props: letter]]`
- **THEN** fountain_check reports no `missing-scene-note` for scene 3

#### Scenario: Note missing
- **WHEN** a scene has no `[[beats: ...]]` note after its slugline
- **THEN** fountain_check exits 1 with `missing-scene-note` naming the file and line

### Requirement: Sequence and beat coverage check
`node tools/fountain_check.mjs films/<title>` SHALL report a finding when a `screenplay/seq-*` file does not match `seq-NN-<slug>.fountain`, when sequence numbers do not run from 01 without gaps, and when a beat number in `plot/beat-table.md` is referenced by no scene note.

#### Scenario: Sequence gap
- **WHEN** the screenplay folder has `seq-01-a.fountain` and `seq-03-c.fountain` but no `seq-02-*`
- **THEN** fountain_check exits 1 with a finding naming the missing number 02

#### Scenario: Uncovered beat
- **WHEN** `plot/beat-table.md` has beats 1–8 and no scene note lists beat 6
- **THEN** fountain_check exits 1 with a finding naming beat 6

### Requirement: Breakdown tool
`node tools/fountain_breakdown.mjs films/<title>` SHALL write `screenplay/breakdown.md` from the assembled `screenplay/<id>.fountain`, listing each location (from sluglines), character (from cues) and prop (from scene notes) with the scene numbers where it appears, and SHALL exit 1 naming any location or character without a registry file, 2 on usage errors or a missing assembled screenplay.

#### Scenario: Prop from scene note
- **WHEN** scene 3's note lists `props: letter`
- **THEN** breakdown.md lists `letter` with scene 3

#### Scenario: Missing registry file
- **WHEN** a cue `TOM` appears and `characters/tom.md` does not exist
- **THEN** the tool exits 1 naming `TOM`
