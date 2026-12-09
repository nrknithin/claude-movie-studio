# voices Specification

## Purpose
Defines stage 5 (voices): generating every dialogue line with the user's Gemini TTS server, run as the project-scoped `studio-tts` MCP server from the project folder; casting one voice per character; naming, normalising and timing one WAV per line; skipping unchanged lines; flagging lines that overrun their shot; and asking before paid generation.

## Requirements

### Requirement: Project-scoped TTS server
Dialogue SHALL be generated only through the `studio-tts` MCP server registered in the repo's `.mcp.json`, running the user's gemini-tts server copied unmodified to `mcp/gemini-tts/` (origin in `mcp/gemini-tts/ORIGIN.md`), with `GEMINI_API_KEY` loaded from the repo-root `.env` via `node --env-file-if-exists` and raw output in `films/_tts-out/`. It SHALL NOT be registered in any global Claude configuration.

#### Scenario: Server available
- **WHEN** Claude Code is opened in the repo and the server is approved
- **THEN** `list_voices` on `studio-tts` returns voices without the key appearing in `.mcp.json`

#### Scenario: Server unmodified
- **WHEN** `mcp/gemini-tts/src` is compared with the origin recorded in ORIGIN.md
- **THEN** no file differs

### Requirement: Dialogue line list
`node tools/dialogue_lines.mjs films/<title> [--json]` SHALL list every dialogue line from `direction/shots.json` with shot, cue, line, frame window, `window_s` (seconds available), hash and WAV status (missing, stale or ok), and SHALL exit 2 if shots.json is missing or unreadable.

#### Scenario: Status listing
- **WHEN** 3 of 9 lines have current WAVs
- **THEN** the list shows 3 `ok` and 6 missing or stale

### Requirement: Ask before paid generation
Before the first `generate_speech` call of a session, the voices skill SHALL tell the user how many lines need generating and get their OK; it SHOULD offer a one-line test before a batch, and SHALL report the number of API calls made.

#### Scenario: No OK, no calls
- **WHEN** the user has not approved generation in this session
- **THEN** no `generate_speech` call is made, even under `--auto`

### Requirement: Voice casting
Each speaking character SHALL be cast to one Gemini voice recorded in manifest `cast_voices.<CHARACTER>` (`voice`, optional default `style`) and in `audio/cast-voices.md`; two characters SHALL NOT share a voice unless the user asks.

#### Scenario: Distinct voices
- **WHEN** two characters speak in the film
- **THEN** `cast_voices` has two entries with different `voice` values

### Requirement: One WAV per line
By default each line SHALL be one `generate_speech` call (voice from `cast_voices`, `filename` `<shot>_<nn>_<cue-slug>`, where `<cue-slug>` is the cue in lowercase kebab-case) and SHALL end as `films/<title>/audio/dialogue/<shot>_<nn>_<cue-slug>.wav`, recorded in `audio.dialogue[]` with `shot`, `cue`, `line`, `voice`, `direction`, `hash`, `file`, `start` (seconds on the film timeline), `dur` and `status`.

#### Scenario: Line file
- **WHEN** the second line of S03 by MARA is generated
- **THEN** `audio/dialogue/S03_02_mara.wav` exists and its manifest entry has `file` equal to that path

### Requirement: Normalisation
Each generated WAV SHALL be trimmed of leading and trailing silence and normalised to 48 kHz, mono, −16 LUFS integrated (true peak ≤ −1.5 dBTP) before it is recorded.

#### Scenario: Normalised file
- **WHEN** ffprobe and a loudness measurement read a dialogue WAV
- **THEN** it reports 48000 Hz, 1 channel, and integrated loudness within ±1 LU of −16 LUFS

### Requirement: Hash-based skip
A line's `hash` SHALL be computed from its text, voice and direction; a line whose manifest hash matches and whose WAV exists SHALL NOT be regenerated unless the user asks.

#### Scenario: Unchanged rerun
- **WHEN** the voices stage reruns with no text, voice or direction changes
- **THEN** zero `generate_speech` calls are made

### Requirement: Direction stored in the manifest
Per-line voice direction (parenthetical, scene mood, character default) SHALL be stored on the manifest `audio.dialogue[]` entry as `direction` and SHALL NOT be written into shots.json, so changing direction never stales rendered clips.

#### Scenario: Direction edit
- **WHEN** a line's direction changes
- **THEN** that line is regenerated and no shot's `inputs_hash` changes

### Requirement: Overrun flagging
When a line's `dur` exceeds its `window_s`, its status SHALL be `overrun` and it SHALL be reported to the user with options (widen the window or extend the shot, faster delivery, shorter line); audio SHALL NOT be silently time-stretched.

#### Scenario: Overrun reported
- **WHEN** a 3.4 s line has a 2.5 s window
- **THEN** its `status` is `overrun` and the end-of-stage report lists it

### Requirement: Status values
`audio.dialogue[].status` SHALL be one of todo, done, failed, ok, overrun; `audio.status` and `stages.voices.status` SHALL be one of todo, in_progress, done, failed; no other value (for example `partial` or `dialogue-done`) SHALL be written, and the stage SHALL end with `node tools/manifest.mjs validate` exiting 0.

#### Scenario: Stage end
- **WHEN** all lines are `ok` or `overrun`
- **THEN** `stages.voices.status` is `done` and `validate` exits 0

### Requirement: Voice post-processing tool
`node tools/voice_post.mjs <raw.wav> <out.wav>` SHALL trim leading and trailing silence, normalise with two-pass loudnorm to −16 LUFS integrated and −1.5 dBTP true peak at 48 kHz mono, measure the result, print its integrated loudness, true peak and duration, and exit 1 when loudness is outside ±1 LU of −16 or true peak is above −1.5 dBTP, 2 on usage errors.

#### Scenario: Normalised output
- **WHEN** voice_post runs on a 24 kHz mono speech WAV
- **THEN** it exits 0 and the output reads 48000 Hz, 1 channel, integrated loudness within ±1 LU of −16 LUFS and true peak ≤ −1.5 dBTP
