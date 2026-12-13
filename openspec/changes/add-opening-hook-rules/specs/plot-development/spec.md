## ADDED Requirements

### Requirement: Opening-hook lint of the reel split
`tools/plot_lint.mjs` SHALL warn (never fail) when a part's big question is not one sentence ending in "?", when its `Opening line:` takes more than 3 s (2.5 words a second without a `(~N s)`) or leads in with "part N" or a recap, and when its `Muted:` line leans on sound; it SHALL note a missing `Opening line:` or `Muted:` line, and SHALL print each rehook beside the next part's big question (the last part's beside part 1's).

#### Scenario: Lead-in
- **WHEN** a part's opening line is "Part 3: previously, Odd was late"
- **THEN** plot_lint prints a warning naming the part and still exits 0

### Requirement: Muted test
The story-loops skill SHALL include a muted test (stakes and big question readable with the sound off) in its method, report template and reel-split format, and a failed test SHALL be a warning, never a blocker.

#### Scenario: Test recorded
- **WHEN** a reel split is written
- **THEN** each part carries a `Muted:` line naming the picture or caption that shows its stakes and question
