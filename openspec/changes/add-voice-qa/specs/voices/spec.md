## ADDED Requirements

### Requirement: Voice QA
Every generated or changed dialogue line SHALL be checked by `tools/voice_qa.mjs` after normalisation and before it is mixed, and SHALL get `qa` `pass`, `warn` or `fail` in the manifest. A line with `qa: fail` SHALL NOT be mixed or used in a final.

#### Scenario: Failed line left out
- **WHEN** a line has `qa: fail`
- **THEN** `mix.mjs` leaves it out and `compose --final` exits 1 naming it

### Requirement: Voice QA checks
voice_qa SHALL check the spoken words against the expected text (local speech recognition, transliterated for non-Latin scripts), the direction read aloud, speech length against an estimate and the shot window, pauses, the character's pitch against their baseline, and clipping.

#### Scenario: Direction read aloud
- **WHEN** a line's WAV begins with its style text spoken in English
- **THEN** voice_qa marks it `fail` with reason `direction leak`, and the mix leaves it out

#### Scenario: Wrong voice
- **WHEN** a character's new line has a median pitch 6 semitones from that character's baseline
- **THEN** voice_qa marks it `fail` naming the character and both pitches

#### Scenario: Offline mock lines
- **WHEN** voice_qa runs on lines marked `mock: true`
- **THEN** it skips speech recognition, runs the other checks, and needs no network

### Requirement: Short voice directions
The `style` sent with a line SHALL be a short delivery cue (at most 8 words, for example "Say teasingly"); character descriptions SHALL live in casting, not in the style.

#### Scenario: Long style rejected
- **WHEN** the voices stage builds a style of 14 words for a line
- **THEN** it shortens it before the call, and the manifest `direction` stores the short form
