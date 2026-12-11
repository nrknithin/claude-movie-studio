## 1. Tool

- [ ] 1.1 `tools/py/requirements.txt` (pinned librosa, faster-whisper, indic-transliteration) and venv management in `tools/voice_qa.mjs` (design 6).
- [ ] 1.2 `tools/py/voice_qa.py`: checks 1-6 per design 2-5; JSON out per line.
- [ ] 1.3 `voice_qa.mjs`: run on new or changed lines, write `audio/qa/<line>.json` and `audio.dialogue[].qa`, print a table, exit 1 on any fail.

## 2. Workflow

- [ ] 2.1 voices skill: QA after `voice_post`; a failed line is not mixed; regeneration offered with the suggested fix and a paid-call consent prompt.
- [ ] 2.2 voices skill: style = a short delivery cue; descriptions go in casting.
- [ ] 2.3 `mix.mjs` skips lines with `qa: fail`, and `compose --final` refuses them; `workflow.json` updated; `.gitignore` for the venv and the model cache.

## 3. Verify

- [ ] 3.1 The 2026-12-11 Malayalam test WAV (direction read aloud) → `fail` with `direction leak` and `length 3.2x`.
- [ ] 3.2 The same line generated with a short style → `pass`, CER under 0.45.
- [ ] 3.3 An English line in the wrong voice (pitch 6 semitones off the character's baseline) → `fail` naming the character.
- [ ] 3.4 `npm run e2e`: mock lines get structural checks only and pass.
