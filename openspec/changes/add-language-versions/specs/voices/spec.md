## ADDED Requirements

### Requirement: Per-language voices
Each language other than the primary SHALL have its own casting (`cast_voices.<lang>`) and WAVs under `audio/dialogue/<lang>/`, hashed and skipped like the primary language (which keeps `cast_voices.<Character>` and `audio/dialogue/`), and the user SHALL be shown the number of paid calls per language before generation.

#### Scenario: Second language only
- **WHEN** English lines are done and Malayalam is added
- **THEN** only the Malayalam lines are generated and the English WAVs are untouched
