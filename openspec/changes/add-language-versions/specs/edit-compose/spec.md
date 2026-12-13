## ADDED Requirements

### Requirement: Per-language outputs
`compose.mjs --lang <lang>` SHALL write `out/<title>-final.<lang>.mp4` (and per reel part when reels are on) with that language's mix and captions, using the same video as every other language.

#### Scenario: Same picture
- **WHEN** the English and Malayalam finals are composed
- **THEN** their video frames are identical apart from captions and their audio differs
