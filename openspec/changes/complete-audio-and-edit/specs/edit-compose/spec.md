## MODIFIED Requirements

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

### Requirement: Final-cut gate and final output
After the draft compose the studio SHALL show the draft path, duration and any overruns and ask the final_cut gate (skipped only under `--auto`, where it is recorded `approved` with note `auto`); after approval it SHALL run `compose.mjs films/<title> --final`, set `outputs.final` and mark stages edit and final `done`. `compose.mjs --final` SHALL exit 1 while `reviews.final_cut.status` is not `approved`, unless `--ignore-gate` is given.

#### Scenario: Final produced
- **WHEN** the final cut is approved
- **THEN** `out/<title>-final.mp4` and `out/credits.txt` exist and `stages.final.status` is `done`

#### Scenario: Final refused before approval
- **WHEN** `compose.mjs films/<title> --final` runs while `reviews.final_cut.status` is `pending`
- **THEN** it exits 1 naming the final_cut gate and writes no final MP4
