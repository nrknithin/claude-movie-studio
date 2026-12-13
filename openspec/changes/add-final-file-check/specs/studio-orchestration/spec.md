## ADDED Requirements

### Requirement: Final-cut gate shows the delivered-file check
Before the final_cut gate question the studio SHALL show the output of `node tools/qc_final.mjs films/<title> --summary`: its errors and warnings, each reel part's first-second result and the caption-placement note. An error SHALL be offered as a reason for `changes_requested`; under `--auto` an error SHALL stop the run like any failed check.

#### Scenario: Error at the gate
- **WHEN** a reel part's first second is black at the final_cut gate
- **THEN** the summary names the part and the gate recommends `changes_requested`
