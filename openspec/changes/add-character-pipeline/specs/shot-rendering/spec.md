## ADDED Requirements

### Requirement: Characters in shots
The player SHALL load each shot's characters from `export/characters/`, place them on the named set marks, play their actions retargeted to the standard skeleton at film time, and drive the jaw or `mouthOpen` from the speaking line's WAV loudness. The inputs hash SHALL include the character glbs and motion clips used.

#### Scenario: Character placed
- **WHEN** shot S04 lists `Anagha` at mark `MARK_almirah` with action `crouch`
- **THEN** the rendered frame shows her rig at that mark in the crouch pose and the render log names the clip
