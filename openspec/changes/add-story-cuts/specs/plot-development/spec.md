## ADDED Requirements

### Requirement: Story loops and reel split
The plot check SHALL include the story-loops check (stakes with character, risk and clock; big question; head fake; rehook; cascade). When the reels cut is on, `plot/reel-split.md` SHALL split the story into parts of 30-60 s, each with all four steps and each part's rehook opening the next part's question, and `plot_lint --gate` SHALL exit 1 when a part lacks a step or its estimate is outside 30-60 s.

#### Scenario: Part without a rehook
- **WHEN** part 2 of `reel-split.md` has no rehook
- **THEN** `plot_lint --gate` exits 1 naming part 2 and the missing step
