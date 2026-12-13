## 1. Rules

- [x] 1.1 `tools/lib/lipsync.mjs`: words and syllables, even split, recogniser words, mouth runs held 2+ frames, seeded blinks, anchored expression/look changes; every number a named constant (design 1-7).
- [x] 1.2 `tools/py/voice_qa.py`: Whisper word timestamps into `metrics.word_times` (design 2).

## 2. Tools and player

- [x] 2.1 `tools/characters.mjs lipsync`: word timing source recorded, `mouth`, `blinks`, `expressions`, `looks`, `rules` in `lipsync.json`; the envelope fields stay (design 8).
- [x] 2.2 `tools/lib/characters.mjs`: blink window in the shot inputs hash only when it has a blink; `looks` marks in `marksOf`.
- [x] 2.3 `tools/validate_shots_ext.mjs`: `expression`, `expressions`, `looks` keys and their word and target checks.
- [x] 2.4 `render/player.mjs`: held mouth shapes, blink and expression morph targets, look changes eased; an envelope-only file renders as before.

## 3. Workflow and docs

- [x] 3.1 Skills `character-build`, `voices`, `studio`; CLAUDE.md, README.md, MEMORY.md, NOTICE.md (idea credit, no code copied). No new tool, so `tools/workflow.json` is unchanged.

## 4. Verify

- [x] 4.1 e2e (`--no-cuts`): word times by syllable split with mock voices, mouth shapes held 2+ frames, blinks seeded and outside words and identical on a second run, expression and look 0.1 s before the word, the five picture differences, an envelope-only file still opens the mouth, `validate_shots_ext` refuses a look on word 9.
- [ ] 4.2 Word times from a real recogniser on a real line (needs the Whisper model in the venv cache; see verification.md).
- [ ] 4.3 The full `npm run e2e` with the reels cut (run once by the integrator).
