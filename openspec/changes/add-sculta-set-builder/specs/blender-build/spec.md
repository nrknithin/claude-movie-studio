## ADDED Requirements

### Requirement: Selectable set builder
Each set in `direction/sets.json` SHALL name its builder, `blender` (default) or `sculta`, and both builders SHALL produce `export/<set>.glb` that follows the object-naming contract. Sculta SHALL be run as a separate program or MCP server and SHALL NOT be copied into the repo. The Sculta builder SHALL be enabled only after MEMORY.md records `sculta-spike: PASS`.

#### Scenario: Spike not passed
- **WHEN** a set names `builder: sculta` and MEMORY.md has no `sculta-spike: PASS`
- **THEN** `preproduction_check` exits 1 naming the set
