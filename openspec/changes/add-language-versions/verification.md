# Verification — add-language-versions

Run 2026-12-12 in a Linux cloud session (4 cores, no GPU, software WebGL, ffmpeg 6.1.1 with libass, Node v22.23.5). No paid or generative call was made: every voice line is a `tools/tts_mock.mjs` tone, sounds come from `FREESOUND_MOCK`. Nothing was run on the laptop (Windows, ffmpeg 9.0.2).

## Result

| Check | Command | Exit |
|---|---|---|
| Workflow contract | `node tools/workflow_check.mjs` → `workflow contract: 8 stage(s), 18 skill(s), 18 stage tool(s)` / `OK` | 0 |
| End to end | `npm run e2e` → `E2E PASS in 41 s: films/_e2e-run/out/_e2e-run-final.mp4 (17.42 s), resume skipped S01; languages en,ml` | 0 |
| Specs | `npm run spec:validate` → `Totals: 19 passed, 0 failed (19 items)` | 0 |
| This change | `npx openspec validate add-language-versions --strict --no-interactive` → `Change 'add-language-versions' is valid` | 0 |
| Env key parity | `node tools/env_keys_check.mjs` → `ok (no .env present)`; the change adds no key | 0 |

Not archived: tasks 1.0b, 1.4 and 2.3 are open (see the end).

## Tasks

| Task | Command | Expected | Actual | Result |
|---|---|---|---|---|
| 1.1 | `node tools/manifest.mjs init films/<scratch> --langs en,ml`, then `status` | manifest `languages`, first = primary | `LANGUAGES: en (primary) draft=- final=-  \|  ml draft=- final=-`; `--langs en,EN` exits 2 | PASS |
| 1.1 | studio skill, section 1 and "Language versions"; `.claude/commands/film.md` | `--langs` parsed, language question in round 1 | text in place; `workflow_check` still passes (skills and tools named by the studio equal the contract) | PASS (text only; no `/film` run) |
| 1.2 / 3.2 | e2e `fountain_check --lang ml` on four bad files, then the fixture | exit 1 naming the id; fixture exit 0 | no file: exit 1 `missing-file`; without the ODD block: `[missing-line] S02_01 is missing (Odd: "The gate was locked.")` exit 1; extra block: `extra-line` `S09_01` exit 1; swapped blocks: `out-of-order` `S02_01` exit 1; fixture: `No findings.` exit 0 | PASS |
| 1.3 | e2e `dialogue_lines --lang all` | paid calls per language shown | `paid TTS calls needed per language: en 0, ml 2 (total 2)` | PASS |
| 1.3 | e2e `tts_mock --lang all`, then `tts_mock --lang ml` again | only Malayalam generated, English WAVs untouched, second run generates nothing | `[en] 0 mock line(s) written, 2 already ok`, `[ml] 2 mock line(s) written`; sha256 and mtime of both English WAVs unchanged; `audio/dialogue/ml/` has 2 WAVs; second run `[ml] 0 mock line(s) written, 2 already ok` | PASS (mock voices) |
| 2.1 | e2e `mix --lang all` | one mix per language over the same sounds | `audio/mix.wav` and `audio/mix.ml.wav`, each `11 cues (2 dialogue, 4 ambience, 5 sfx, 0 music)` | PASS |
| 2.2 | e2e `compose --draft --lang all`, `compose --final --lang all` | `out/<id>-<mode>.<lang>.mp4`, captions per language | `2 en caption(s) in DejaVu Sans`, `2 ml caption(s) in Noto Sans Malayalam`; `outputs.languages.en/ml.draft/final` set; `out/credits.txt`: `MARA — voice: Mock (en), Mock (ml) (Gemini TTS)` | PASS |
| 2.2 | `NOTICE.md` | font and licence listed | row for `assets/fonts/NotoSansMalayalam-Bold.ttf` (118 480 bytes, unmodified), licence text in `assets/fonts/OFL-NotoSansMalayalam.txt` | PASS |
| 3.1 same picture | e2e `compose --final --lang en --no-captions`, same for `ml`, md5 of the decoded video and audio streams | video equal, audio different | `video md5 6367dc5b0419 (both), audio differs` (all 418 frames) | PASS |
| 3.1 two finals | e2e `compose --final --lang all --allow-mock` | two MP4s of equal length, video differs only by captions | `out/_e2e-run-final.en.mp4`, `out/_e2e-run-final.ml.mp4` (640x360, 418 frames, h264 + aac); video md5 differs with captions on | PASS |
| 3.1 captions | e2e caption frame (0.9 s, bottom quarter, white pixels) against `tools/fixtures/e2e/reference/caption-ml.png` | match ≥ 0.85; English frame ≤ 0.6 | `match 1.000 (>= 0.85); en frame vs ml reference 0.481 (<= 0.6)`; the frame was also looked at: `നീ വൈകി.` with the vowel sign shaped before the consonant | PASS |
| 3.1 negative control | font file moved away and `file` set to null, `node tools/e2e.mjs` (then restored) | e2e fails at the caption check | `E2E FAIL … at languages/captions: Malayalam caption frame matches the reference only 0.659 (needs >= 0.85)`, exit 1 | PASS |
| backward compatibility | e2e stages 1-8 run first on a film without `languages`; old and new `dialogue_lines.mjs` on `films/_smoke` (text and `--json`) | unchanged behaviour | all former e2e steps pass unchanged; both outputs byte-identical (`cmp`) | PASS |
| guard | e2e `manifest set <film> languages '["en","ml"]'` on the finished film | refused until `reset --from voices` | exit 1, message names the reset; after `reset --from voices` exit 0; at the end `manifest validate` exit 0 and all eight stages `done` | PASS |

## Independent review (2026-12-12, second pass, same kind of Linux cloud session)

Rerun on the branch after the fixes below: `node tools/workflow_check.mjs` exit 0, `npm run e2e` exit 0 (`languages en,ml`), `npm run spec:validate` exit 0 (19 passed). No paid or generative call.

Fixed in this pass:

- `fountain_check` (no `--lang`) on a film that has no `seq-*.fountain` files read every `*.fountain`, so it also linted `<id>.<lang>.fountain` (scenes doubled, `missing-scene-note` findings, exit 1). It now leaves out `<id>.<lang>.fountain` when `<id>.fountain` is next to it. By hand: e2e film with the seq file moved away, before `Files: _e2e-run.fountain, _e2e-run.ml.fountain` and 2 findings, after `Files: _e2e-run.fountain`, `No findings.`, exit 0.
- `manifest sync` with `story.screenplay` unset took the first non-seq fountain file, which is `<id>.de.fountain` for a code that sorts before `fountain`. It now prefers `<id>.fountain`. By hand: `screenplay/_e2e-run.de.fountain` before, `screenplay/_e2e-run.fountain` after.
- `all` passed as a language code (`init --langs all,en`), although `--lang all` means every language. Now exit 2, and `validate` reports it.
- The e2e language part reads its fixture with CRLF turned into LF (a Windows checkout with autocrlf).

Run by hand in addition to e2e (all as expected):

- Language screenplay saved with a BOM and CRLF: `fountain_check --lang ml` `No findings.`, exit 0; `dialogue_lines --lang ml` both lines `ok`.
- One translated block removed: `dialogue_lines --lang ml` shows `wav=untranslated`, exit 1; `tts_mock --lang ml` exit 1 pointing to `fountain_check --lang ml`.
- One translated line changed: only that line `stale` (`en 0, ml 1`), English untouched.
- `--lang fr` (not in `languages`): `dialogue_lines` and `compose` exit 2 with the `manifest set` hint; `--lang` without a value exit 2.
- `compose --final --lang ml` without `--allow-mock`: exit 1, mock lines named.
- Two languages from an empty voices stage with `--lang all` only (no plain `compose`): voices, sound, edit, final `done`, `outputs.final` = `out/<id>-final.en.mp4`, `manifest validate` exit 0. The Malayalam frame at 0.9 s was looked at: `നീ വൈകി.` shaped correctly.
- `films/_smoke`: `dialogue_lines` text and `--json` byte-identical to `origin/main`.

Still open after this pass (in addition to "Not verified" above):

- With two or more languages and only `--lang all` runs, `out/<id>-<mode>.mp4` (no language suffix) is never written; `outputs.<mode>` then points to the primary language's file.
- On the laptop the default caption font (DejaVu Sans) is not installed, so libass picks a fallback for Latin captions; the e2e bound "English frame vs Malayalam reference <= 0.6" (0.481 here) was only measured with DejaVu Sans.

## Decisions where the proposal is silent (there is no design.md)

- **Line id** = `<shot>_<nn>`, the id `dialogue_lines.mjs` already prints and WAV names start with (the spec scenario uses `S03_02`). A language screenplay carries it in a note on the cue line: `MARA [[line: S01_01]]`. Sluglines and cues are not translated; action lines are optional.
- Because these ids come from the shot plan, the language screenplay is written **in the voices stage** (after the director gate), not in the screenplay stage; `fountain_check --lang` reports `no-shot-plan` before that. The file still lives in `screenplay/`.
- **Manifest**: `languages` is a list of codes and the first is the primary. A film without it is a single-language film and no tool changes behaviour.
- **Layout**: the primary language keeps today's layout (`cast_voices.<Character>`, `audio/dialogue/*.wav`, `audio.dialogue[]`, `audio/mix.wav`), so existing films need no migration and adding a language touches nothing that exists. Only the other languages use `cast_voices.<lang>`, `audio/dialogue/<lang>/`, `audio.languages.<lang>` and `audio/mix.<lang>.wav`. The voices spec delta of this change was reworded to say so.
- **Outputs**: `compose --lang <code>` writes `out/<id>-<mode>.<code>.mp4` for every language including the primary. Without `--lang` compose is unchanged (`out/<id>-<mode>.mp4`, no captions).
- **Captions** are burned in by default with `--lang` (libass); `--no-captions` leaves them out, and then the video stream is bit-identical across languages. That is how "same picture (frame hash equal)" is measured; with captions on, an encoded frame hash cannot be equal.
- **Credits** list every language's voice on one line per character in every version, so the credits roll (and its length) is the same picture in all of them.
- **Stage status**: with two or more languages voices/sound/edit/final become `done` only when every language has its lines, mix and output. Adding a language to a finished film is `reset --from voices`, then `set languages`.
- `--lang all` runs a tool once per language. The e2e language part lives in `tools/lib/e2e_langs.mjs` to keep the change to `tools/e2e.mjs` small.

## Not verified

- Real Malayalam speech in a film: no TTS call was made here (tasks 1.0b, 1.4).
- The laptop: the `ass` filter path quoting on Windows drive letters and caption rendering with ffmpeg 9.0.2. The reference image was made with ffmpeg 6.1.1; the check allows one pixel of difference, and `E2E_UPDATE_REFERENCE=1 npm run e2e` rewrites it if the laptop's libass renders differently.
- Reel parts × language (task 2.3): `add-story-cuts` is not on this branch.
- The dashboard only got a cast-table fix; it does not yet show the per-language outputs as players (they appear in its file list).
- Caption fonts for scripts other than Malayalam: `tools/data/caption-fonts.json` has `ml` and a default (DejaVu Sans, a system font here).

## Open tasks

- 1.0b: the user listens to the 2026-12-11 Malayalam test line.
- 1.4: real Malayalam lines for one film (paid, the user's OK per use), then listening.
- 2.3: cut × language outputs, after `add-story-cuts` is merged.

## Blocked hosts

None. `raw.githubusercontent.com` served the font and its licence (HTTP 200).

## Merge of main (2026-12-13)

`origin/main` (9386b99, voice QA, PR #10) merged into this branch. Both changes are kept; where they meet: `dialogue_lines` rows (built in `tools/lib/lang.mjs`) carry `qa` and `style_words` for every language; `tools/voice_qa.mjs` takes `--lang <code>|all` (another language: entries `audio.languages.<code>.dialogue[]`, reports `audio/qa/<code>/`, speech recognised as `<code>`); `mix --lang` leaves out and `compose --final --lang` refuses that language's qa-fail lines only. Run in a Linux cloud container, venv and model cache outside the repo (`VOICE_QA_VENV`, `VOICE_QA_CACHE`), no paid call:

- `node tools/workflow_check.mjs`: `8 stage(s), 18 skill(s), 19 stage tool(s)`, OK, exit 0.
- `npm run e2e`: `E2E PASS` (89 s, rerun 72 s), 105 steps ok, exit 0; includes main's voice QA steps (voice_qa, rerun, `--selftest`, qa-fail line left out of the mix and refused by `compose --final`) and this change's language steps, now with `voice_qa --lang all` (English 0 lines checked, every Malayalam line checked and `pass`, reports in `audio/qa/ml/`) and a failed Malayalam line left out of `mix --lang ml` and refused by `compose --final --lang ml` while English stays `pass`.
- `npm run spec:validate`: 19 passed, 0 failed, exit 0.

Not verified: voice QA with the real Whisper model on a real Malayalam line of a language version (mock lines skip recognition); the dashboard lists QA problems of the primary language only.
