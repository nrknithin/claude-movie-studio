## ADDED Requirements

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
