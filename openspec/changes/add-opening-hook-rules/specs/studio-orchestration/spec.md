## ADDED Requirements

### Requirement: Hook results at the gates
At the plot gate with reels the studio SHALL show each part's muted line, each rehook beside the next part's big question and the opening-hook warnings. At the director gate it SHALL show the opening variants of a part and let the user pick one. At the final_cut gate it SHALL show the first-second gate of every part (from the delivered-file check) with the muted test.

#### Scenario: Variants at the director gate
- **WHEN** a part has three opening variants
- **THEN** the gate lists them, says which is picked and that the others exist as clips only
