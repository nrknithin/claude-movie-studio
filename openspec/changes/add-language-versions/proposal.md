## Why

The Estate House exists in English and Malayalam. The pipeline makes one language per film. The picture (sets, shots, renders) does not depend on the language, so the expensive part can be shared, and only dialogue, mix and captions change.

## What Changes

- **`/film --langs en,ml`** (default: the screenplay's language). The manifest records `languages[]` with a primary language.
- **Screenplay:** the primary screenplay stays the timing master. Each other language gets `screenplay/<id>.<lang>.fountain` with the same scenes and the same dialogue line ids, translated or supplied by the user (the Malayalam narration document is one source). `fountain_check --lang` checks the line ids match one to one.
- **Voices:** per-language casting (`cast_voices.<lang>`, Gemini TTS voices that support the language) and WAVs in `audio/dialogue/<lang>/`. Paid calls still need the user's OK per use, with the count per language shown first. A line longer than its shot in another language is flagged `overrun` like today; the fix is a tighter translation, not a re-cut.
- **Sound:** music and effects are shared; `mix.mjs --lang` makes one mix per language.
- **Edit:** `compose.mjs --lang` writes `out/<title>-final.<lang>.mp4` (and per reel part when cuts are on), captions in that language (Malayalam needs a font with Malayalam script, bundled under `assets/fonts/` with its OFL licence). Credits list the voice per language.
- Works together with `add-story-cuts`: outputs are cut × language.

## Capabilities

### Modified Capabilities

- `screenplay`: Language versions.
- `voices`: Per-language voices.
- `edit-compose`: Per-language outputs.

## Impact

- `fountain_check`, `dialogue_lines`, `mix`, `compose`, the voices skill, manifest schema (`languages[]`, `cast_voices.<lang>`, `outputs.languages`), `workflow.json` (`when: langs`), `films/_e2e` (second language with mock voices).
- Paid: one TTS call per line per language.
- After Milestone 1 (scope gate).

Feasibility test runs: see `feasibility.md` in this change.
