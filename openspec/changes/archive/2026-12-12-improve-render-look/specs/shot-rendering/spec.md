## ADDED Requirements

### Requirement: Film look
The player SHALL apply the look from `direction/look.json` per scene: tone mapping and exposure, the existing `look_params` (contrast, saturation, vignette, grain), bloom, colour grade, and depth of field in final mode. Post-processing SHALL use three.js's own add-ons, so the player stays offline with no new dependency.

#### Scenario: Look applied per scene
- **WHEN** `look.json` gives a night scene exposure −1 and a cool grade
- **THEN** that scene's clips render darker and cooler than the day scenes

### Requirement: Exposure check
Light intensities in set glbs SHALL be in three.js physical units, and `render.mjs --check-exposure` SHALL exit 1 when more than 5 % of the pixels of a set's middle frame, measured after post-processing, are clipped.

#### Scenario: Overexposure caught
- **WHEN** a set glb carries Blender watt values unconverted
- **THEN** `--check-exposure` exits 1 naming the set and the clipped share
