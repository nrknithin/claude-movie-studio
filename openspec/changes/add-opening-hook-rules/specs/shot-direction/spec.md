## ADDED Requirements

### Requirement: Reel parts open on motion
`tools/validate_shots_ext.mjs` SHALL require, for every part in `direction/cuts.json`, that the part's first shot (and the first shot of each opening variant) has `action_from_frame_1: true` or `camera.move.moving_at_start: true`, and SHALL report a breach as a part warning that names the part. Under `--manifest` a breach without a `part N: ... kept because ...` line in `stages.shots.note` SHALL be an error. A film without `cuts.json` SHALL be unaffected.

#### Scenario: Static first shot
- **WHEN** part 1 starts on a shot with neither flag
- **THEN** the validator warns "part 1 (reels): first shot S01 does not move from frame 1" and fails under `--manifest` until a kept-because line exists

### Requirement: Optional opening variants
A reel part MAY list 2 or 3 opening shot lists (`Opening shots:` and `Opening pick:` in `plot/reel-split.md`), with `Shots:` as the shared body. `tools/cut_plan.mjs` SHALL plan the picked opening followed by the body as the part's `shots` and list every variant in `openings`. It SHALL refuse (exit 1, nothing written) a wrong variant count, an opening shot that is in the body, or a variant plus body outside 30-60 s. A part without the field SHALL plan as before.

#### Scenario: Pick changes the part
- **WHEN** `Opening pick: b` is set and `cut_plan` runs
- **THEN** part 1's first shot is variant b's and the body shots are unchanged
