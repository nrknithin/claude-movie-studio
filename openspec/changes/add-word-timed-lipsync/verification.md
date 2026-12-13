# Verification: add-word-timed-lipsync

Run 2026-12-13 in a Linux cloud container (no GPU; `CAPTURE_FLAGS="--enable-unsafe-swiftshader"`, `VOICE_QA_VENV=<scratch>/vqa-venv`). No paid call, no network download of media, no Blender. **Not archived.**

| task | command | expected | actual | result |
|---|---|---|---|---|
| 4.1 | `node tools/e2e.mjs --no-cuts --keep` | exit 0 including the new block "word-timed lip sync" | `ok voices word-timed lip sync 3 words by syllable-split, 2 mouth shapes (min 9 frames), 1 blink(s), old file renders`, `E2E PASS in 136 s` (the run shared the CPU with other work), exit 0 | PASS |
| 4.1 | same run, inside the block | second `characters lipsync` gives a byte-identical file; `validate_shots_ext` refuses `looks` on word 9 naming `S01 character Mara looks[0]`; frames differ: word-timed mouth vs silent, envelope-only file vs silent, expression vs none, look change vs none, blink vs none | all asserted, all passed | PASS |
| 2.2 | same run, the existing assertion "only S01 turns stale after lipsync" | still only S01 (the seeded blink at 3.37 s is in no shot with Mara, so no other shot's hash changes) | passed | PASS |
| 3.1 | `node tools/workflow_check.mjs` | exit 0 | `workflow contract: 8 stage(s), 19 skill(s), 28 stage tool(s)` `OK`, exit 0 | PASS |
| - | `npm run spec:validate` | exit 0 | `Totals: 19 passed, 0 failed (19 items)`, exit 0 | PASS |
| 1.2 | faster-whisper `small` from the cached model with `word_timestamps=True` on 5 s of a real WAV (English speech) | one `[word, start, end]` per word | 14 timed words (`['Sain', 0.0, 0.34], ['Malayalam,', 0.34, 0.94], ...`) | PASS (API) |
| 2.1 | on the kept e2e film, a hand-written `metrics.word_times` of 3 words in `audio/qa/S01_01_mara.json`, then `node tools/characters.mjs lipsync` | `timing: recogniser`, the given times, expression 0.1 s before word 2 (0.65 s = 0.5 + 0.25 - 0.1) | as expected; with 2 words in the report it fell back to `syllable-split`; the original files restored byte for byte | PASS |

## Not run

- Task 4.2: `voice_qa.mjs` itself with the real recogniser, end to end, so `metrics.word_times` from a real run was not produced here; only the faster-whisper call it now makes was run directly, and the `lipsync` side was fed a written report.
- Task 4.3: the full `npm run e2e` (reels cut), left to the integrator. `--no-cuts` only.
- The reels fixture also got the same `expression`/`expressions`/`looks` keys on S01 (tools/fixtures/e2e/cuts/shots); it was not run.

## Decisions where the brief is silent

All are named constants in `tools/lib/lipsync.mjs` (`LIP`), copied into `lipsync.json` as `rules`, and explained in design.md: blink length 0.12 s; "never inside a word" means the whole 0.12 s blink must not touch a word; a blink with no free moment in its 2.4-4.2 s range moves to the first free moment after it (`late`); mouth levels in steps of 0.25 from vowels and loudness; pause weights after commas (0.5) and full stops (1.5 syllables) in the even split; look change 0.1 s early and eased over 0.15 s; the look target and expression data live in shots.json (`expression`, `expressions`, `looks`, anchored to 1-based words of the line). Blinks are only written for a model with a blink morph target.


## Integration run (branch claude/favstash-borrowings, 2026-12-13)

`node tools/workflow_check.mjs` exit 0; `npm run spec:validate` exit 0 (25 passed); `npm run e2e` as one command exit 0 (no-cuts run PASS in 161 s, full reels run PASS in 901 s) with this change's e2e steps in the output.
