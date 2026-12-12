## ADDED Requirements

### Requirement: Render per cut
`render.mjs --cut <id>` SHALL render the cut's shots at the cut's aspect into `render/clips/<mode>/<cut>/` from the same glbs, with the cut id and aspect in the inputs hash, so cuts resume independently and are never produced by cropping another cut's clips.

#### Scenario: Independent resume
- **WHEN** a reels render is interrupted and rerun
- **THEN** finished reel clips are skipped and no full-cut clip is touched
