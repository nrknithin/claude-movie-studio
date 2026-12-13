## ADDED Requirements

### Requirement: Publish prep
`tools/publish_prep.mjs` SHALL write under `films/<title>/publish/`, from the final files only, one delivery encode per platform and part (x264 CRF 16, BT.709, faststart), a cover per part picked from a real frame by a deterministic rule, and a caption text file per encode with an AI-generated label and the credit lines of the sounds and assets used. It SHALL check each encode after writing and exit 1 on a failed check.

#### Scenario: Delivery files
- **WHEN** `tools/publish_prep.mjs films/<title>` runs on a film with two final reel parts
- **THEN** each of instagram-reels, youtube-shorts and tiktok holds an MP4 and a caption text per part, `covers/` holds one JPEG per part taken inside the part's first third, and `publish.json` lists the cover timestamps and the passed checks

#### Scenario: Credits in the caption
- **WHEN** a reel part's mix uses a CC-BY sound with credit text
- **THEN** that credit line is in the part's caption text, and a used sound without credit text stops the run with exit 1

#### Scenario: Gate and mock lines
- **WHEN** `reviews.final_cut` is not approved, or a dialogue line is a mock line, or a line has `qa: fail`
- **THEN** `publish_prep` exits 1 and writes nothing

#### Scenario: Rerun
- **WHEN** it runs again with unchanged finals
- **THEN** no encode is redone and the covers are the same frames

### Requirement: Publish prep posts nothing
`tools/publish_prep.mjs` SHALL NOT post, upload, schedule or use the network, and SHALL NOT make hashtags or calls to action.

#### Scenario: Local files only
- **WHEN** publish prep finishes
- **THEN** `publish.json` has `nothing_posted: true` and the only files written are under `films/<title>/publish/`
