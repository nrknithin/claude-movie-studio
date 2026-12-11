## ADDED Requirements

### Requirement: Compose per cut and captions
`compose.mjs --cut <id>` SHALL write the full cut to `out/<title>-final.mp4` (`--final`) and each reel part to `out/reels/<title>-part-NN.mp4`, recorded in `outputs.reels`. Reel outputs SHALL carry burned-in captions from the dialogue lines inside the platform safe area. The final-cut gate SHALL list every output of every cut.

#### Scenario: Reel output
- **WHEN** `compose.mjs films/<title> --final --cut reels` runs after approval
- **THEN** each part is 1080x1920, 30-60 s long, with captions, and listed in `outputs.reels`
