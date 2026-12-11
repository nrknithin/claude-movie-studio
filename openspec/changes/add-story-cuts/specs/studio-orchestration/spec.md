## ADDED Requirements

### Requirement: Cuts
`/film` SHALL accept `--cuts <list>` with `full` (default) and `reels`, record the cuts in the manifest `cuts[]`, and produce every listed cut in the same run through the existing stages and four gates. Adding a cut to a finished film with `--from shots` SHALL NOT re-render or change the existing cuts' outputs.

#### Scenario: Full and reels in one run
- **WHEN** `/film "<idea>" --cuts full,reels` completes
- **THEN** `out/<title>-final.mp4` and every `out/reels/<title>-part-NN.mp4` in `outputs.reels` exist

#### Scenario: Reels added later
- **WHEN** `/film --from shots <title> --cuts full,reels` runs on a film whose full cut is final
- **THEN** no full-cut clip is re-rendered and `outputs.final` is unchanged
