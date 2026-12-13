## Why

`tools/characters.mjs lipsync` (change add-character-pipeline) writes one loudness envelope per spoken line, and the player opens the jaw with it, frame by frame. That moves the mouth, but it flickers (a new value every 1/30 s), it knows nothing about words, and the character never blinks, glances or changes expression. The result reads as a puppet. A public lip-sync workflow (FavStash, Apache-2.0) uses a few simple rules that fix this without any 3D-software dependency: hold each mouth shape at least two frames, blink on a seeded 2.4-4.2 s rhythm but never in the middle of a word, give the character look targets, and switch expressions 0.1 s before the word they belong to. We take those rules only. The code is our own, and nothing from that project is copied.

## What Changes

- **`tools/lib/lipsync.mjs`** (new, zero dependencies): the rules as pure functions and one table of named constants (`LIP`).
- **Word timing.** Each line's text is split into words. Times come from the voice QA transcript when the recogniser recorded word timestamps (`audio/qa/<line>.json` `metrics.word_times`, new in `tools/py/voice_qa.py`) and the count equals the text's word count; otherwise from a deterministic even split by syllables across the speech span measured in the envelope (mock voices always take this path). The source is recorded per line (`timing`) and for the film (`timing.lines`).
- **Mouth shapes.** `lipsync.json` lines gain `mouth`: `[frame, level]` runs, levels in steps of 0.25 from the word's vowels and the loudness, every run at least 2 frames. The player shows these instead of the raw envelope.
- **Blinks.** Per character with a blink morph target, `blinks.<name>.times` (film seconds): seeded by film seed + character name, 2.4-4.2 s apart, never while a word is said.
- **Look targets and expressions.** shots.json character entries may add `expression`, `expressions: [{word, name}]` and `looks: [{word, target}]`. A change starts 0.1 s before its word (`lipsync.json` stores film times), the expression fades in over those 0.1 s, the head eases to a new look target in 0.15 s. `validate_shots_ext` checks the new keys.
- **Backward compatible.** Every new field is additive; a `lipsync.json` with only `env` renders as before, and a shot's inputs hash gains a `blink` entry only when blinks exist.
- No Blender, no network, no generator.

## Capabilities

### Modified Capabilities

- `shot-rendering`: word-timed lip sync.

## Impact

- New: `tools/lib/lipsync.mjs`. Changed: `tools/characters.mjs` (lipsync), `tools/lib/characters.mjs` (inputs hash, marks), `tools/validate_shots_ext.mjs`, `render/player.mjs`, `tools/py/voice_qa.py` (word timestamps), `tools/fixtures/make_character_glb.mjs` (`--morphs`), e2e fixtures and steps, skills `character-build`, `voices`, `studio`, docs.
- Changing the player changes its version hash, so existing clips render again once.
- Credit: ideas from FavStash (Apache-2.0), recorded in `NOTICE.md`; no code, text or asset copied.
