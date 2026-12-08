## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Dialogue coverage check
`node tools/dialogue_coverage.mjs films/<title>` SHALL compare every dialogue line of `screenplay/<id>.fountain` (cue without extensions, text) with `direction/shots.json` `shots[].dialogue[]`, report each line that is missing, duplicated, differs in text or exists only in shots.json, and exit 0 when every line appears exactly once, 1 on findings, 2 on usage or missing files; `validate_shots_ext.mjs` SHALL reject dialogue entry keys other than `cue`, `line`, `start` and `end`.

#### Scenario: Line missing from shots
- **WHEN** the screenplay has 9 lines and shots.json carries 8 of them
- **THEN** dialogue_coverage exits 1 naming the missing cue and line

#### Scenario: Direction in shots.json
- **WHEN** a shots.json dialogue entry has a `direction` key
- **THEN** `validate_shots_ext.mjs` exits 1 naming the shot and the key
