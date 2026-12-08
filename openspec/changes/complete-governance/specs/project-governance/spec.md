## MODIFIED Requirements

### Requirement: Upstream assumptions removed
The repo SHALL NOT contain cinecode's SKILL.md hooks block, `hook.cjs`, `guard.py`, `usage.py` or `keys.py`, escapement's `tools/` (including `rb.py` with its DIRECTOR NOTE injection, `gpu_guard`, `render_queue`, `assemble`), any instruction text inherited from upstream agents, or hard-coded upstream machine paths, except a path inside an unmodified vendored upstream file that its `UPSTREAM.md` records and the studio overrides at runtime.

#### Scenario: Hooks absent
- **WHEN** the repo (excluding git-ignored `.upstream/` and `node_modules/`) is searched for the whole names `hook.cjs`, `guard.py` and `DIRECTOR NOTE`
- **THEN** no match is found outside UPSTREAM.md, spec documentation, and the prohibition rules in `CLAUDE.md` and `MEMORY.md`

#### Scenario: Upstream machine path
- **WHEN** a vendored upstream file contains a machine path such as `E:\experimentswithclaude`
- **THEN** the file is byte-identical to the pinned upstream commit, its `UPSTREAM.md` names the path, and the studio code that imports it overrides the path before use
