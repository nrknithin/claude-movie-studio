## ADDED Requirements

### Requirement: Look block and Poly Haven assets
The director card SHALL contain a `look` block (exposure, contrast, palette or LUT, grain, bloom, per-scene overrides), written to `direction/look.json` and validated by `preproduction_check`. `tools/polyhaven.mjs` SHALL fetch CC0 HDRIs, textures and models into `assets/library/polyhaven/` and record each in `LICENSES.csv`; a set MAY name an `hdri` in `sets.json`.

#### Scenario: Look missing
- **WHEN** the director card has no `look` block
- **THEN** `preproduction_check` exits 1 naming it

#### Scenario: HDRI recorded
- **WHEN** `polyhaven.mjs fetch hdri <id>` runs
- **THEN** the file is under `assets/library/polyhaven/` and `LICENSES.csv` has a CC0 row with its source URL
