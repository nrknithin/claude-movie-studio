## Why

The Malayalam feasibility test (2026-12-11) produced a WAV that the user, listening casually, judged fine. A speech-recognition check showed that the first 4.8 s was the voice direction read aloud in English ("Say in Malayalam, teasing and relaxed, a young woman standing at a doorway at night"), and the real line only started at 6.3 s. The TTS server sends `"<style>: <text>"`, and with a long, descriptive style Gemini reads the style as speech. Nothing in the voices stage checks what was actually said, so a bad line would go straight into the mix and the final film. With English and Malayalam versions and dozens of lines per film, this has to be automatic.

## What Changes

- **`tools/voice_qa.mjs <film> [--lines S01_01,...] [--json]`**, run by the voices stage after `voice_post` for every new or changed line. It calls a Python helper (`tools/py/voice_qa.py`) in a project-managed venv (`tools/py/.venv`, git-ignored, created on first use from pinned `tools/py/requirements.txt`: librosa, faster-whisper), the same way the TTS launcher installs its own dependencies. No manual setup step.
- **Checks per line** (results in `audio/qa/<line>.json` and on the manifest `audio.dialogue[].qa`):
  1. **Words:** a local Whisper model (`small`, CPU, int8; the model comes from the Hugging Face Hub, cached and git-ignored, no token needed) transcribes the line in its language. The transcript is compared with the expected text by character error rate. For Malayalam and other Indic scripts, Whisper often answers in Latin letters, so both sides are transliterated to Latin first.
  2. **Direction leak:** a fail when the transcript contains most words of the line's `direction` (style).
  3. **Length:** speech time against an estimate from the text (syllables per second per language) and against the shot's dialogue window. More than 1.6x the estimate is a fail, which catches added speech.
  4. **Pauses:** leading and trailing silence after trimming under 0.3 s; internal pauses over 1.0 s warned.
  5. **Pitch and voice consistency:** median pitch (pyin) and its 10-90 % range. Each character's lines must stay within ±3 semitones of that character's median across the film, which catches a wrong voice or a model drift. A range under 2 semitones is warned as flat.
  6. **Level:** loudness and true peak as `voice_post` already checks, plus no clipped samples.
- **Results:** `pass`, `warn` (listed in the stage report) or `fail`. A failed line is not mixed. The voices skill offers a regeneration, a paid call that needs the user's OK, with a fix suggested by the failure: shorter style, direction moved into the text, or another model.
- **Voices skill fix:** keep `style` to a short delivery cue ("Say teasingly"). Character descriptions belong in casting, not in the style, because a long style is what got read aloud.
- Mock lines (`mock: true`, used by `npm run e2e`) skip the Whisper check and still run the structural checks, so e2e exercises the tool offline.

## Capabilities

### Modified Capabilities

- `voices`: Voice QA.

## Impact

- New: `tools/voice_qa.mjs`, `tools/py/voice_qa.py`, `tools/py/requirements.txt`, `audio/qa/`, manifest `audio.dialogue[].qa`, `workflow.json` voices stage outputs, `.gitignore` entries for the venv and the model cache.
- Cost: none per line (local CPU, about 7 s a line with the small model on 4 cores, plus a one-off download of about 500 MB for the model and the Python packages).
- Works with `add-language-versions` (per-language checks) and `add-end-to-end-workflow-check` (mock lines).
- Scope gate: this tightens an existing stage rather than adding a capability. Build it before the Milestone 1 restart, because it fixes a defect the restart would hit.
