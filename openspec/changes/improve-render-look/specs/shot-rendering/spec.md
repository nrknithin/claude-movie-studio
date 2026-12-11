## ADDED Requirements

### Requirement: Film look and exposure
The player SHALL render with ACES filmic tone mapping, a per-scene exposure, and the post-processing chain (bloom, vignette, grain, colour grade, and depth of field in final mode) configured by `direction/look.json`. Light intensities in set glbs SHALL be in three.js physical units. `render.mjs --check-exposure` SHALL exit 1 when more than 5 % of the pixels of a set's middle frame are clipped.

#### Scenario: Overexposure caught
- **WHEN** a set glb carries Blender watt values unconverted
- **THEN** `--check-exposure` exits 1 naming the set and the clipped share

#### Scenario: Look applied per scene
- **WHEN** `look.json` gives a night scene exposure −1 and a cool grade
- **THEN** that scene's clips render darker and cooler than the day scenes
