## MODIFIED Requirements

### Requirement: One WAV per line
By default each line SHALL be one `generate_speech` call (voice from `cast_voices`, `filename` `<shot>_<nn>_<cue-slug>`, where `<cue-slug>` is the cue in lowercase kebab-case) and SHALL end as `films/<title>/audio/dialogue/<shot>_<nn>_<cue-slug>.wav`, recorded in `audio.dialogue[]` with `shot`, `cue`, `line`, `voice`, `direction`, `hash`, `file`, `start` (seconds on the film timeline), `dur` and `status`.

#### Scenario: Line file
- **WHEN** the second line of S03 by MARA is generated
- **THEN** `audio/dialogue/S03_02_mara.wav` exists and its manifest entry has `file` equal to that path

## ADDED Requirements

### Requirement: Voice post-processing tool
`node tools/voice_post.mjs <raw.wav> <out.wav>` SHALL trim leading and trailing silence, normalise with two-pass loudnorm to −16 LUFS integrated and −1.5 dBTP true peak at 48 kHz mono, measure the result, print its integrated loudness, true peak and duration, and exit 1 when loudness is outside ±1 LU of −16 or true peak is above −1.5 dBTP, 2 on usage errors.

#### Scenario: Normalised output
- **WHEN** voice_post runs on a 24 kHz mono speech WAV
- **THEN** it exits 0 and the output reads 48000 Hz, 1 channel, integrated loudness within ±1 LU of −16 LUFS and true peak ≤ −1.5 dBTP
