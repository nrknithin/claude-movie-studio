---
name: voices
description: Cast Gemini TTS voices per character and generate, normalise and time every dialogue line of a film as WAV files, recorded in production-manifest.json. Use after the director gate (shots.json exists) and before the edit/compose stage.
---

# voices — dialogue audio via Gemini TTS

Inputs: `films/<t>/direction/shots.json` (`shots[].dialogue[] {cue,line,start,end}`), characters (`characters/<id>.md`), `production-manifest.json`. Fallback if shots.json has no dialogue: parse `screenplay/<id>.fountain` (character cue + dialogue; parentheticals become direction) and map to shots by scene.
Outputs: `films/<t>/audio/dialogue/<shot>_<nn>_<cue>.wav`, `films/<t>/audio/cast-voices.md`, manifest `cast_voices` and `audio.dialogue[]`.

## Cost and safety
- Each line is ONE paid Gemini API call on the user's key. Run `node tools/dialogue_lines.mjs films/<t>` first, tell the user how many lines need generating (wav = missing|stale), and get their OK before the first call of a session. Prefer a one-line test before a batch.
- Never read, print or write the API key. It lives only in the repo-root `.env` (git-ignored); the `studio-tts` server gets it via `node --env-file-if-exists` in `.mcp.json`.
- Do not regenerate lines whose hash (text + voice + direction) is unchanged: `dialogue_lines.mjs` reports `ok` only when the manifest entry's `hash` matches and the file exists. Use `--force`-style regeneration only when the user asks.

## Tool
Prefer MCP server `studio-tts` (tools `generate_speech`, `list_voices`; appears as `mcp__studio-tts__generate_speech`). If not loaded, use the global `mcp__gemini-tts__generate_speech` (same server, output dir differs).
`generate_speech` params: `text`, `voice` (default Kore), `style` (natural-language direction, prepended as "style: text"), `speakers` (max 2 `{speaker,voice}`, text as `Name: line`), `model` (default gemini-3.8-flash-tts), `temperature`, `filename` (no extension). Output: WAV (24 kHz mono 16-bit) saved into TTS_OUTPUT_DIR (`films/_tts-out/`), returns the saved path.
Voices (work on every model): Zephyr Puck Charon Kore Fenrir Leda Orus Aoede Callirrhoe Autonoe Enceladus Iapetus Umbriel Algieba Despina Erinome Algenib Rasalgethi Laomedeia Achernar Alnilam Schedar Gacrux Pulcherrima Achird Zubenelgenubi Vindemiatrix Sadachbia Sadaltager Sulafat; 3.x adds Sami. Call `list_voices` once if unsure.

## Steps
1. **Cast.** For each speaking character pick ONE distinct voice (contrast between characters sharing a scene: pitch, age, energy). Write `cast_voices` into the manifest (`node tools/manifest.mjs set films/<t> cast_voices '{"Mara":{"voice":"Kore","reason":"..."}}'`; if `set` rejects JSON, edit the file directly) and `films/<t>/audio/cast-voices.md` (table: character | voice | reason | default style). Cast is stable across the film; changing it makes all that character's lines stale.
2. **List.** `node tools/dialogue_lines.mjs films/<t> --json`. Each row: shot, cue, line, frame window, `window_s` (seconds available), hash, wav status.
3. **Direction.** Per line build `style`: parenthetical (if any) + scene mood from the slugline/action/director card + character default, e.g. "Say quietly, controlled anger, tired". Keep it short and concrete. Store it on the manifest `audio.dialogue[]` entry as `direction` (not in shots.json) so the hash is stable and clips never stale.
4. **Generate** missing/stale lines only, one `generate_speech` call each (`voice` from cast, `style`, `filename` = `<shot>_<nn>_<cue-slug>`). Two-person exchanges may use `speakers` in one call only if the user wants to save calls; default is one file per line.
5. **Post** each raw WAV (from `films/_tts-out/`) into `films/<t>/audio/dialogue/<shot>_<nn>_<cue>.wav`:
   `ffmpeg -y -i raw.wav -af "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse,loudnorm=I=-16:TP=-1.5:LRA=11" -ar 48000 -ac 1 out.wav`
   (single-pass loudnorm is acceptable for a draft; use two-pass for final.) Keep the raw in `films/_tts-out/` (git-ignored).
6. **Measure.** `ffprobe -v error -show_entries format=duration -of csv=p=0 out.wav`.
7. **Write back** to manifest `audio.dialogue[]`, one entry per line: `{shot, cue, line, voice, direction, hash, file:"audio/dialogue/...wav", start:<dialogue.start/fps seconds on the timeline>, dur, status:"ok"|"overrun", label}`. Use the `hash` printed by `dialogue_lines.mjs`. Set `audio.status` to `partial` or `dialogue-done`, and the stage with `node tools/manifest.mjs set films/<t> stages.voices.status in_progress|done` (enum todo|in_progress|done|failed; never invent values).
8. **Flag overruns.** If `dur > window_s` set `status:"overrun"` and list it for the edit stage (options: widen dialogue window / extend shot, speed the style ("say faster"), shorten line). Do not silently time-stretch. Report the overruns to the user.
9. Run `node tools/manifest.mjs validate films/<t>`; report lines generated vs reused, overruns, and API calls made.
