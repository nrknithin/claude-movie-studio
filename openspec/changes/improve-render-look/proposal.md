## Why

The three.js player renders the sets flat, and the bpy-built test glb came out badly overexposed (the sun's Blender watt values are read as three.js intensities). The director card already describes a look (palette, contrast, grain), but the renderer has no way to apply it. Poly Haven offers free CC0 HDRIs and textures that give realistic light and surfaces without hand-modelling materials.

## What Changes

- **Exposure fix:** when building a set, light intensities are converted to three.js physical units (the KHR_lights_punctual convention), and the player uses `ACESFilmicToneMapping` with a per-scene exposure. A check renders the middle frame of each set and fails when more than 5 % of pixels clip.
- **Post-processing** in the player (the plain `postprocessing` library, vendored into `node_modules` like three.js, MIT): tone mapping, bloom, vignette, film grain, colour grade (LUT) and depth of field. A `look` block in `direction/director-card.md`, copied to `direction/look.json`, sets the values per film and per scene (for example night scenes darker and cooler).
- **Poly Haven assets:** `tools/polyhaven.mjs search|fetch` downloads HDRIs, textures and models (CC0) into `assets/library/polyhaven/` with a licence record in `LICENSES.csv`. `sets.json` may name an `hdri` per set: the player uses it as environment light, and the set builder can use it too. Credits list Poly Haven (not required by CC0, but good practice).
- Draft renders keep the cheap path (no depth of field, low bloom resolution) so the 2-core box stays usable.

## Capabilities

### Modified Capabilities

- `shot-rendering`: Film look and exposure.
- `preproduction`: Look block and Poly Haven assets.

## Impact

- `tools/player/` (post chain), `tools/render.mjs` (exposure check), new `tools/polyhaven.mjs`, `direction/look.json`, cine-direction skill (look block), blender-build skill (light unit conversion), `workflow.json`, `npm run e2e` (fixture gains a look block and one HDRI).
- Network: `api.polyhaven.com` and `dl.polyhaven.org` added to the cloud environment's allowed hosts (user approval).
- After Milestone 1 (scope gate).
