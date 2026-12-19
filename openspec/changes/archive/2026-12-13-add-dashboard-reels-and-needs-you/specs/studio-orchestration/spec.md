## ADDED Requirements

### Requirement: Dashboard shows reel parts
For a film with reel data (`outputs.reels`, `outputs.reels_draft`, `direction/cuts.json` or `plot/reel-split.md`) the dashboard SHALL show a Reel parts tab with, per part, draft and final players and the four loop fields from `plot/reel-split.md`, and the final_cut state of the reels cut. Each part SHALL also show a first-second strip (five frames as JPEG data URIs plus the gate verdict), cached by file hash under `films/<title>/render/` and skipped with a note when ffmpeg is missing.

#### Scenario: Part with a still opening
- **WHEN** a reel part's first two seconds do not change
- **THEN** its strip shows five frames and the verdict `still_open`

#### Scenario: Rerun on unchanged files
- **WHEN** the dashboard is built twice and no part file changed
- **THEN** the second build reuses the cached frames

### Requirement: Needs you
The dashboard SHALL list what waits for a person: gates pending (once their stage is under way) or with changes requested, voice QA fails, sounds still needed, failed shots, a failed delivered-file check and dialogue lines waiting for the maintainer's OK to call TTS. Each item and each gate SHALL have a button that copies a ready prompt; where the clipboard API is unavailable it SHALL show the prompt in a visible textarea.

#### Scenario: Changes requested at a gate
- **WHEN** `reviews.director.status` is `changes_requested`
- **THEN** the Needs you strip lists it with its note and a copy-prompt button

### Requirement: Dashboard stays read-only
The dashboard SHALL be one self-contained HTML page with no dependency and no network use, SHALL change no film file except its frame cache, SHALL offer `--watch` (poll, rebuild on change, exit 0 on Ctrl-C), and its storage panel SHALL list sizes, what is safe to clear and the command, and SHALL NOT delete anything.

#### Scenario: Storage panel
- **WHEN** a film has `render/frames`
- **THEN** the panel gives its size, says it is safe to clear and prints the command, and the folder is untouched
