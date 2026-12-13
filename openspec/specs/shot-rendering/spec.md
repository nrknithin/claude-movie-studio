# shot-rendering Specification

## Purpose
Defines how stage 4 (shots) turns set glbs and the shot plan into one video clip per shot: the deterministic offline three.js player contract, the camera time base and lens interpolation, placeholder fallback, the per-shot clip layout, the inputs hash that decides whether a clip is current, resumable rendering after failures, and adoption of Blender EEVEE hero frames.

## Requirements

### Requirement: Player contract
The player `render/player.html` + `render/player.mjs` SHALL load from a `file://` URL, set `window.READY` to true only after the set glb and all assets are loaded, and expose `window.captureFrame(frame)` that renders exactly that absolute film frame; the same inputs SHALL produce byte-identical frames.

#### Scenario: Determinism check
- **WHEN** `node tools/render.mjs films/<title> --final` runs
- **THEN** `vendor/cinecode/capture.mjs --verify` runs first and rendering does not start (exit 1) if two captures of the same frame differ

### Requirement: Offline three.js
The player SHALL use three.js 0.186.1 from the repo's `node_modules/three` and SHALL NOT fetch any script, model, texture or font from the network.

#### Scenario: No network
- **WHEN** a clip renders with networking disabled
- **THEN** it renders identically and the page made no http(s) requests

### Requirement: Set glb and shot camera
For each shot the player SHALL load `export/<set>.glb` for the shot's `set` and view through node `CAM_<shotid>`; if the glb or that camera node is missing the render of that shot SHALL fail with an error naming the missing item, unless `--fallback` is given.

#### Scenario: Missing glb
- **WHEN** S04's set has no `export/<set>.glb` and `--fallback` is not given
- **THEN** S04 is `failed` with an `error` naming the glb path, and other shots still render

### Requirement: Camera time base and lens
The player SHALL sample each camera clip at absolute film time (frame / fps), matching cameras keyed at absolute frames (see `blender-build`), and SHALL set the focal length by interpolating from glTF extras `lens_mm_start` to `lens_mm_end` across the shot's frames; other animation clips in the glb SHALL be sampled at absolute time and clamped, never looped.

#### Scenario: Mid-film shot camera
- **WHEN** frame 100 of S02 (frames 72–144) is captured
- **THEN** `CAM_S02` is posed as keyed at frame 100 in Blender

#### Scenario: Zoom
- **WHEN** a shot has `lens_mm_start` 35 and `lens_mm_end` 50
- **THEN** the first frame uses 35 mm, the last frame 50 mm, and frames between are interpolated

#### Scenario: No looping
- **WHEN** a character clip is 2 s long and the film time passes 2 s
- **THEN** the character holds its last pose instead of restarting

### Requirement: Placeholder fallback and debug variants
`--fallback` SHALL render missing characters, props or sets as placeholder geometry and `--debug` SHALL overlay shot and dialogue information; clips made with either SHALL record `variant` (`fallback`, `debug` or `debug+fallback`) and SHALL never be accepted for the final compose (see `edit-compose`).

#### Scenario: Fallback variant recorded
- **WHEN** S04 renders with `--fallback`
- **THEN** `clips.draft.variant` is `fallback`

### Requirement: Per-shot clips
`node tools/render.mjs films/<title> --draft|--final [--shots S01,S03] [--force] [--workers N]` SHALL write one H.264 (BT.709) clip per shot at `render/clips/<mode>/<shot>.mp4` covering frames `start` to `end-1`; draft is half size (crf 23, maxrate 4M), final is full manifest size (crf 17). Frames stay under `render/frames/` and are removed unless `--keep-frames`.

#### Scenario: Draft clip
- **WHEN** S01 (frames 0–72) renders in draft for a 1920×1080 film
- **THEN** `render/clips/draft/S01.mp4` is 960×540 with 72 frames
- **AND** manifest `shots[S01].clips.draft` records path, hash, frames and `rendered_at`

#### Scenario: Unknown shot
- **WHEN** `--shots S99` names a shot not in the manifest
- **THEN** render.mjs exits 2

### Requirement: Inputs hash recipe
A shot's `inputs_hash` SHALL be a hash of the shot's shots.json entry excluding `status` and `dialogue`, the set glb hash, the film's look, look_params and seed, fps, size and the player version (hash of player.mjs + player.html). The clip `hash` SHALL be a hash of `inputs_hash`, mode, pixel size, `variant`, and the dialogue hash only when `debug` is in the variant.

#### Scenario: Dialogue edit
- **WHEN** only a shot's dialogue text changes
- **THEN** its normal (non-debug) clips stay current

#### Scenario: Set re-export
- **WHEN** a set glb is re-exported with different content
- **THEN** every shot on that set has a new `inputs_hash` and its clips become `stale`

#### Scenario: Variant changes hash
- **WHEN** a shot is rendered with and without `--fallback`
- **THEN** the two clip hashes differ

### Requirement: Resumable rendering
render.mjs SHALL skip shots whose clip for the mode exists and whose stored clip hash equals the current one, render shots that are missing, `stale` or `failed`, re-render everything selected with `--force`, record each shot's result in the manifest as soon as it finishes, keep going after a shot fails, and exit 1 if any shot failed.

#### Scenario: Re-run after failure
- **WHEN** S01–S02 are `rendered`, S03 `failed`, and render.mjs runs again
- **THEN** only S03 is rendered and S01–S02 files are unchanged

#### Scenario: Interrupted mid-run
- **WHEN** the render process is killed during S03
- **THEN** S01–S02 remain `rendered` in the manifest and a re-run starts at S03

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
