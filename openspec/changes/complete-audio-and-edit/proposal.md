## Why

The gap audit found problems in the voices, sound and edit stages:
- The voices skill allows the global gemini-tts server, writes invalid status values (`partial`, `dialogue-done`), and uses inconsistent cue-slug casing.
- Normalisation is single-pass with no measurement.
- A direction edit never marks a line stale.
- `freesound.mjs import` admits Sonniss/Mixkit licences that are neither CC0 nor CC-BY.
- `search` hides rejected results instead of marking them.
- `mix.mjs` marks the sound stage `done` with cues still `needed`.
- `compose` silently drops a used item with no credit.
- `compose --final` runs without an approved final_cut gate.

## What Changes

- **Project-scoped TTS server**: remove the global fallback; if `studio-tts` is not loaded, stop and tell the user to approve the project server.
- **One WAV per line** (MODIFIED, wording fix): one lowercase `<cue-slug>` in both the TTS filename and the WAV name. Rename the `_smoke` fixture WAV.
- New requirement **Voice post-processing tool**: `node tools/voice_post.mjs <raw.wav> <out.wav>` trims silence, runs two-pass loudnorm to −16 LUFS / −1.5 dBTP at 48 kHz mono, measures the result, and exits 1 when it is outside ±1 LU (closes **Normalisation**).
- **Direction stored in the manifest**: `dialogue_lines.mjs` hashes the manifest entry's `direction` (falling back to empty), so a direction edit makes the line `stale`.
- **Status values**: voices step 7 sets `audio.status` `in_progress`/`done` and `stages.voices.status`, and adds each call to `audio.tts_calls`.
- **Licence policy**: remove the Sonniss/Mixkit bypass, so import accepts only CC0/CC-BY. Import fills `licence_url` from the CC deed, and `source_url` from `--url` or the source's home page. `--source other` without `--url` exits 2.
- **Freesound search**: list every result with an `allowed` / `rejected (<reason>)` marker.
- **OAuth tokens kept in .env**: a live check with a real Freesound code (user action).
- **Stage completion**: `mix.mjs` sets the sound stage `done` only when no ambience/sfx/music entry is `needed`, otherwise `in_progress`. `validate` flags `stages.sound` `done` with `needed` entries.
- **End-credits roll** (MODIFIED): a used sound/music item without credit text makes compose exit 1 naming it (all licences, per the user decision that every used sound is credited). The roll is always appended while any sound/music item is used.
- **Final-cut gate and final output** (MODIFIED): `compose --final` exits 1 unless `reviews.final_cut` is `approved` (or `--ignore-gate`). The studio §7 gate shows the draft path, its duration and the overrun lines.

## Capabilities

### New Capabilities

### Modified Capabilities
- `voices`: MODIFIED One WAV per line; ADDED Voice post-processing tool.
- `edit-compose`: MODIFIED End-credits roll, Final-cut gate and final output.

## Impact

- Code: new `tools/voice_post.mjs`; `tools/dialogue_lines.mjs`, `tools/freesound.mjs`, `tools/mix.mjs`, `tools/manifest.mjs` (sound check), `tools/lib/credits.mjs`, `tools/compose.mjs`; skills `voices/SKILL.md`, `sound/SKILL.md`, `studio/SKILL.md` §5–7; `CLAUDE.md` Commands; fixture `films/_smoke/audio/dialogue/`.
- Depends on `harden-manifest-tooling` (`audio.tts_calls`, dialogue schema fields, validate) and `complete-studio-orchestration` (gate protocol). Build right after `complete-shot-direction-and-rendering` (direction leaves shots.json).
- Risk: medium. User action: task 4.10 needs a real Freesound OAuth code from the user's browser (network). No TTS calls are needed (mock files are used). Credits behaviour needs user confirmation (spec correction).
