## ADDED Requirements

### Requirement: Plot lint tool
`node tools/plot_lint.mjs films/<title> [--gate]` SHALL check that every character and location named in `plot/beat-table.md` has its registry file, that `plot/plot-check.md` has one section per plot-check category plus a `cold-reader` section, each listing findings or stating none found, and that every severity is blocker, warning or note; it SHALL print the blocker/warning/note counts, and with `--gate` SHALL also exit 1 while any blocker is open. Exit 0 clean, 1 findings, 2 usage.

#### Scenario: Missing registry file
- **WHEN** beat-table.md names `Tom` in the `who` column and `characters/tom.md` does not exist
- **THEN** plot_lint exits 1 naming `tom`

#### Scenario: Wrong severity
- **WHEN** plot-check.md has a finding with severity `major`
- **THEN** plot_lint exits 1 naming the finding row

#### Scenario: Open blocker at the gate
- **WHEN** plot-check.md lists one blocker and `--gate` is given
- **THEN** plot_lint exits 1 and prints `blocker: 1`
