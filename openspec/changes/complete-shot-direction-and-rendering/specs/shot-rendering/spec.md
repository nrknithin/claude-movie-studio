## MODIFIED Requirements

### Requirement: Blender hero adoption
When `render/hero/<shot>/` holds a complete numbered PNG frame set for `start` to `end-1` of a shot whose renderer is `blender`, with files named by absolute frame number zero-padded to 4–6 digits (e.g. `0096.png` or `000096.png`), render.mjs SHALL encode those frames as that shot's clip at `render/clips/<mode>/<shot>.mp4` instead of rendering it with three.js, using the same clip settings and hash rules.

#### Scenario: Hero adopted
- **WHEN** `render/hero/S05/` has all 48 frames
- **THEN** `render/clips/final/S05.mp4` is encoded from them and three.js is not run for S05

#### Scenario: Blender-style names
- **WHEN** S05 spans frames 96–144 and `render/hero/S05/` holds `0096.png` to `0143.png`
- **THEN** S05 is adopted and the clip has 48 frames

#### Scenario: Incomplete hero set
- **WHEN** `render/hero/S05/` is missing frames
- **THEN** S05 is not adopted and the report names the missing frame numbers
