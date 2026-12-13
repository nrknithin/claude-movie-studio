## ADDED Requirements

### Requirement: Cut plan
`tools/cut_plan.mjs` SHALL write `direction/cuts.json` from `shots.json` and `plot/reel-split.md`: per cut its aspect, resolution and ordered shots with in and out points, and for 9:16 cuts the camera adjustment that keeps each shot's subject in the centre third. Reel cuts SHALL pass the short-format timing checks (stakes or question by 3 s, a beat every 5-10 s, head fake at least 5 s before the end, rehook in the last 2 s) in `validate_shots_ext`, or carry a kept-because note.

#### Scenario: Late stakes flagged
- **WHEN** a reel part's first character on screen appears at 4.5 s
- **THEN** `validate_shots_ext` warns naming the part and the 3 s rule
