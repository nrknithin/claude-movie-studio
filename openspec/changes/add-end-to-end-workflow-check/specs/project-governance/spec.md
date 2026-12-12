## ADDED Requirements

### Requirement: Single-workflow rule
Every skill, tool and output added to the repo SHALL be reachable from `/film` and declared in `tools/workflow.json`. A change SHALL NOT be archived until `node tools/workflow_check.mjs` and `npm run e2e` both exit 0 and the e2e run exercises the change's new outputs. A tool that only runs by hand MAY exist for debugging, but no stage SHALL depend on a manual step outside the four review gates and the per-use consent for paid generators.

#### Scenario: Orphan output blocked
- **WHEN** a change adds a skill that writes `plot/reel-split.md` and no later stage reads it
- **THEN** `workflow_check` exits 1 naming the file, and the change cannot be archived

#### Scenario: Archive needs a green e2e
- **WHEN** a change is archived
- **THEN** its `verification.md` records an `npm run e2e` exit 0 on the archive commit
