## ADDED Requirements

### Requirement: Stage I/O contract
`tools/workflow.json` SHALL list, for each of the eight stages, the skills and tools it runs and the files and manifest paths it reads and writes. `tools/workflow_check.mjs` SHALL exit 1 when an input has no producer in the same or an earlier stage, when an output has neither a later reader nor a deliverable mark, or when the studio skill and the contract name different skills or tools.

#### Scenario: Contract complete
- **WHEN** `node tools/workflow_check.mjs` runs on the main branch
- **THEN** it exits 0

#### Scenario: Missing producer
- **WHEN** the shots stage reads `direction/sets.json` and no stage writes it
- **THEN** workflow_check exits 1 naming `direction/sets.json` and the shots stage

### Requirement: End-to-end test
`npm run e2e` SHALL build the scratch film `films/_e2e-run` stage by stage from the fixture `tools/fixtures/e2e` and run every tool stage in order with offline mocks (TTS mock, `FREESOUND_MOCK=1`, software WebGL), including one interrupted and resumed render, and SHALL exit 0 only when all eight stages are `done`, the final MP4 exists with the expected duration and the resume skipped finished shots.

#### Scenario: Whole chain
- **WHEN** `npm run e2e` runs in a Linux cloud session with no network
- **THEN** it exits 0 and prints the final MP4 path, its duration and the skipped shot ids

### Requirement: Mock audio guard
Dialogue written by `tools/tts_mock.mjs` SHALL be marked `mock: true` in `audio.dialogue`, and `compose --final` SHALL exit 1 on any mock line unless `--allow-mock` is given.

#### Scenario: No mock audio in a real final
- **WHEN** `compose.mjs films/<title> --final` runs on a film with a `mock: true` line and no `--allow-mock`
- **THEN** it exits 1 naming the line
