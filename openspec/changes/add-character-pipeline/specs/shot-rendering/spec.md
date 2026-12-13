## ADDED Requirements

### Requirement: Characters in shots
The player SHALL load each shot's characters from `export/characters/`, place them on the named set marks, play their actions retargeted to the standard skeleton at film time, and drive the jaw or `mouthOpen` from the speaking line's WAV loudness. The inputs hash SHALL include the character glbs and motion clips used.

#### Scenario: Character placed
- **WHEN** shot S04 lists `Anagha` at mark `MARK_almirah` with action `crouch`
- **THEN** the rendered frame shows her rig at that mark in the crouch pose and the render log names the clip

#### Scenario: Lip sync with language versions
- **WHEN** the manifest lists languages `en` and `ml` and a character model speaks line `S01_01`
- **THEN** `characters.mjs lipsync` builds the envelope from the primary language's WAV, says that the mouths follow `en`, exits 2 for `--lang ml` without writing anything, and no clip turns stale when the `ml` lines are generated

#### Scenario: Character in a 9:16 cut
- **WHEN** a shot with a character model is rendered with `--cut reels`
- **THEN** the cut's view holds the model glb and `direction/lipsync.json`, the camera is re-aimed at the model on its marks, and a new lip-sync envelope turns that shot's reels clip stale
