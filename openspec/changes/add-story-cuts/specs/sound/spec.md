## ADDED Requirements

### Requirement: Mix per cut
`mix.mjs --cut <id>` SHALL produce one mix per output of the cut (one per reel part), with music starting and ending inside the part and loudness −14 LUFS per output.

#### Scenario: Part mix
- **WHEN** `mix.mjs films/<title> --cut reels` runs for a 3-part reel split
- **THEN** three mixes exist, each measuring −14 ± 1 LUFS
