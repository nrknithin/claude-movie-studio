## ADDED Requirements

### Requirement: Delivered-file check record
The manifest MAY hold `qc`: `status` (`pass`, `warn`, `fail`), `checked`, and `files.<path>` with `status`, `errors`, `warnings`, `report` (`out/qc/<file>.json`), `kind`, `mode`, `part`. `tools/manifest.mjs validate` SHALL accept it and `report` SHALL print a line for it.

#### Scenario: Recorded after compose
- **WHEN** compose has written `out/<id>-final.mp4`
- **THEN** `qc.files["out/<id>-final.mp4"]` exists and its report file exists
