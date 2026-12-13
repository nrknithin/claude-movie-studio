## ADDED Requirements

### Requirement: Every opening variant is rendered
`render.mjs --cut reels` SHALL render a clip of every shot of every opening variant (they are shots of the cut). `mix` and `compose` SHALL build only the picked variant of each part.

#### Scenario: Unpicked variant has a clip
- **WHEN** part 1 lists variants a, b and c and picks a
- **THEN** clips of all three variants' shots exist and `out/reels/` holds one file for part 1
