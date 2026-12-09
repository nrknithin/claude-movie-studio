# edit-compose Specification

## Purpose
Defines stages 7 (edit) and 8 (final): composing the per-shot clips, dialogue, sound and title cards along the manifest timeline into a draft and then a final MP4, the compositor choice (ffmpeg by default, HyperFrames optional once installed and smoke-tested), the automatic end-credits roll, output naming, and the final-cut gate.

## Requirements

### Requirement: Timeline
The edit SHALL follow manifest `timeline.items[]` (`shot`, optional shot-local `in`/`out` frames, `transition` into the item of type cut, dissolve or fade_black with `frames`; fade_black on the first item is a fade-in) and `timeline.titles[]` (`text`, `dur`, `at` start, end or `before:<shotId>`, optional `style`). Timeline math SHALL live in `tools/lib/timeline.mjs` and be shared by compose and mix so picture and sound align.

#### Scenario: Dissolve overlap
- **WHEN** S02 has a 12-frame dissolve
- **THEN** S01's last 12 frames overlap S02's first 12 and the film is 12 frames shorter than the sum of the shots

#### Scenario: Title card before shot
- **WHEN** a title has `at` `before:S04` and `dur` 2
- **THEN** a 2 s card appears at the cut into S04 and later audio shifts by 2 s in both compose and mix

### Requirement: Compose command
`node tools/compose.mjs films/<title> --draft|--final [--compositor ffmpeg|hyperframes]` SHALL produce H.264 yuv420p video with BT.709 tags and AAC 48 kHz stereo audio; long ffmpeg filter graphs SHALL be passed from a file and kept on failure for diagnosis. Exit 0 ok, 1 failure, 2 usage or unknown compositor.

#### Scenario: Usage error
- **WHEN** compose runs without `--draft` or `--final`
- **THEN** it exits 2

### Requirement: Compositor selection
ffmpeg SHALL be the compositor used until HyperFrames is installed and adopted; a manifest `timeline.compositor` of `hyperframes` SHALL fall back to ffmpeg with a notice, and `--compositor hyperframes` SHALL exit 3 while HyperFrames is not installed.

#### Scenario: Explicit hyperframes before install
- **WHEN** `compose.mjs films/<title> --draft --compositor hyperframes` runs and HyperFrames is not installed
- **THEN** it exits 3 telling the user to use `--compositor ffmpeg`

#### Scenario: Manifest default falls back
- **WHEN** `timeline.compositor` is `hyperframes` and no `--compositor` is given
- **THEN** compose renders with ffmpeg and says so

### Requirement: HyperFrames adoption criteria
HyperFrames (HeyGen, Apache-2.0, pre-1.0) SHALL be adopted only after the user's OK to install, only as a pinned local npm dependency (never its global plugin or skills), with its licence noted in NOTICE.md, and after a Windows smoke test composes an existing film with the same duration and audio sync as ffmpeg; adoption SHALL go through an OpenSpec change.

#### Scenario: Not yet adopted
- **WHEN** `package.json` has no pinned HyperFrames dependency
- **THEN** every compose uses ffmpeg

### Requirement: Mix refreshed automatically
When the film has any audio, compose SHALL use `audio/mix.wav` if `audio.mix_hash` matches the current audio items, timeline structure and credits duration, and otherwise SHALL run `node tools/mix.mjs films/<title>` first.

#### Scenario: Stale mix
- **WHEN** a title card was added after the last mix
- **THEN** compose re-runs mix.mjs before composing

### Requirement: End-credits roll
Compose SHALL append an automatic end-credits roll listing the title, cast (character and TTS voice from `cast_voices`), crew from `credits.crew`, every used sound and music item with its exact `credit` text (title, author, licence and source URL for CC-BY), and upstream acknowledgements (cinecode, escapement, three.js and their licences), and SHALL write the same text to `out/credits.txt` in UTF-8. The roll SHALL NOT be disabled while any sound or music item is used.

#### Scenario: CC-BY credited
- **WHEN** a CC-BY ambience file is in the mix
- **THEN** its credit text appears in the roll and in `out/credits.txt`

#### Scenario: Missing credit
- **WHEN** a used sound or music item of any licence has no `credit`
- **THEN** compose exits 1 naming the item

#### Scenario: Credits cannot be switched off
- **WHEN** `timeline.end_credits.enabled` is `false` and a sound item is used
- **THEN** compose exits 1 saying the credits are required

#### Scenario: Non-ASCII names
- **WHEN** a credit contains `Sarp Yıldız`
- **THEN** `out/credits.txt` contains it correctly encoded in UTF-8

### Requirement: Output naming
Outputs SHALL be named by the film folder slug: `films/<title>/out/<title>-draft.mp4` and `films/<title>/out/<title>-final.mp4`, recorded in manifest `outputs.draft` and `outputs.final`.

#### Scenario: Draft output
- **WHEN** `compose.mjs films/lighthouse-letter --draft` succeeds
- **THEN** `films/lighthouse-letter/out/lighthouse-letter-draft.mp4` exists and `outputs.draft` points to it

### Requirement: Draft and final clip rules
`--draft` SHALL use draft clips and warn on debug or fallback variants; `--final` SHALL use final clips and SHALL exit 1 if any timeline shot's final clip is missing, `stale`, or a debug or fallback variant.

#### Scenario: Fallback clip in final
- **WHEN** S04's final clip has `variant` `fallback`
- **THEN** `compose.mjs --final` exits 1 naming S04

### Requirement: Final-cut gate and final output
After the draft compose the studio SHALL show the draft path, duration and any overruns and ask the final_cut gate (skipped only under `--auto`, where it is recorded `approved` with note `auto`); after approval it SHALL run `compose.mjs films/<title> --final`, set `outputs.final` and mark stages edit and final `done`. `compose.mjs --final` SHALL exit 1 while `reviews.final_cut.status` is not `approved`, unless `--ignore-gate` is given.

#### Scenario: Final produced
- **WHEN** the final cut is approved
- **THEN** `out/<title>-final.mp4` and `out/credits.txt` exist and `stages.final.status` is `done`

#### Scenario: Final refused before approval
- **WHEN** `compose.mjs films/<title> --final` runs while `reviews.final_cut.status` is `pending`
- **THEN** it exits 1 naming the final_cut gate and writes no final MP4
