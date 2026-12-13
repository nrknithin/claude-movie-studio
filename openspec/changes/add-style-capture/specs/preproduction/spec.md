## ADDED Requirements

### Requirement: Captured reference style
`tools/capture_style.mjs capture` SHALL measure 2 to 5 reference videos for pace, cuts on words (with a transcript), camera moves, caption position and grade, and save the aggregate as `styles/<name>.json`. The core path SHALL need only ffmpeg and Node; the numpy/opencv helper SHALL be used only when a venv is present, and the style file SHALL record the engine and why the helper was not used.

#### Scenario: Core path measures known fixtures
- **WHEN** the selftest builds synthetic references with known cut times and grades and runs the core path
- **THEN** cuts per minute, average shot length, mean luma, warmth, saturation, camera class and caption position are within the documented tolerances

#### Scenario: Optional helper absent
- **WHEN** no numpy/opencv venv exists
- **THEN** capture still succeeds on the core path and says `opencv path not used` with the reason

#### Scenario: Wrong number of references
- **WHEN** `capture` is given 1 or 6 videos
- **THEN** it exits 2 and writes nothing

### Requirement: Reference videos stay analysis copies
Reference videos SHALL be copied only to `films/<t>/reference/` (git-ignored), SHALL NOT be committed, published or uploaded, and SHALL NOT be referenced by path in the style file.

#### Scenario: No path in the style
- **WHEN** a style is saved from references given as paths
- **THEN** the style file names them by file name, size and hash only

### Requirement: Film follows a named style
`tools/capture_style.mjs use <film> <name> --write` SHALL write `direction/style.json` with the look block defaults derived from the style grade, and `tools/preproduction_check.mjs` SHALL fail while that file exists and the director card has no `| Style | <name> ...` row, the look block is invalid, the style file is missing or changed since it was taken, or the card's grade temperature is more than 0.5 from the style's (unless `free_look` is set).

#### Scenario: Style row missing
- **WHEN** `direction/style.json` exists and the card has no Style row
- **THEN** `preproduction_check` exits 1 with a `[style]` finding naming the row

### Requirement: Captions reported, not moved
A captured style SHALL report where the reference captions sit against the 1248/1920 must-read line and SHALL NOT change the position of captions written by `tools/compose.mjs`.

#### Scenario: Caption below the line
- **WHEN** the reference captions sit below y 1248 of 1920
- **THEN** the style reports `above_must_read_line: false` and compose captions are unchanged
