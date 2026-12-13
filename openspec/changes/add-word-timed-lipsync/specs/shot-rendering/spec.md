## ADDED Requirements

### Requirement: Word-timed lip sync
`tools/characters.mjs lipsync` SHALL give every spoken line of a character model word times (from the voice QA transcript's word timestamps when it has as many words as the line text, else a deterministic even split by syllables across the measured speech span), SHALL record in `direction/lipsync.json` which source was used, and SHALL write mouth shapes that the player holds for at least 2 frames of 1/30 s. A `lipsync.json` that holds only an envelope SHALL keep rendering.

#### Scenario: Mock voices
- **WHEN** the dialogue WAVs are mock voices with no recogniser transcript
- **THEN** each line has `timing: "syllable-split"`, one time per word inside the speech span, and no mouth shape shorter than 2 frames

#### Scenario: Earlier file
- **WHEN** `lipsync.json` has lines with only `file`, `start_s` and `env`
- **THEN** the player still opens the mouth from the envelope and the shots keep their inputs hash

### Requirement: Seeded blinks
A character model with a blink morph target SHALL blink every 2.4 to 4.2 seconds on a rhythm seeded by the film seed and the character's name, and a blink SHALL NOT overlap any word that character says.

#### Scenario: Same seed, same blinks
- **WHEN** `lipsync` runs twice on the same film
- **THEN** `blinks` is identical, and no blink time falls inside a word interval

### Requirement: Look targets and expressions
A shots.json character entry with a `line` MAY set `expression`, `expressions` [{word, name}] and `looks` [{word, target}]. An expression or look change SHALL start 0.1 s before its word; `validate_shots_ext` SHALL reject a word number outside the line or a look target that is not a mark, "camera" or another character of the shot.

#### Scenario: Expression before the word
- **WHEN** an entry has `expressions: [{ "word": 2, "name": "afraid" }]`
- **THEN** `lipsync.json` holds the change at the film time of word 2 minus 0.1 s

#### Scenario: Bad word number
- **WHEN** `looks` names word 9 of a three-word line
- **THEN** `validate_shots_ext` exits 1 naming the entry
