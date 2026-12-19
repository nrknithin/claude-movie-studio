# Verification: add-voice-qa

Run 2026-12-12 in a Linux cloud container (4 cores, no GPU; Node 22.23.5, Python 3.13.18, ffmpeg 6.1.1). The Python venv and the Whisper model cache were kept outside the repo for this run (`VOICE_QA_VENV=<scratch>/vqa-venv`, `VOICE_QA_CACHE=<scratch>/hf-cache`); the defaults are `tools/py/.venv` and `tools/py/.cache` (git-ignored). No paid call was made.

**Status: not archived.** 9 of 10 tasks done; 3.2 needs one paid Gemini TTS call (the maintainer's OK).

| task | command | expected | actual | result |
|---|---|---|---|---|
| 1.1 | `VOICE_QA_VENV=<scratch>/fresh-venv node tools/voice_qa.mjs --selftest` (no venv there) | venv created, requirements installed, helper runs | `creating the Python venv …`, `installing tools/py/requirements.txt …`, `voice_qa selftest: 8 case(s) ok`, exit 0, 25 s (pip cache warm); `.requirements.sha256` written; second run installs nothing | PASS |
| 1.1 | `VOICE_QA_VENV=<scratch>/none VOICE_QA_PYTHON=/nonexistent/python node tools/voice_qa.mjs <film> --force` | exit 3 with an install hint | `Python 3 not found (tried /nonexistent/python). Install Python 3.10 or newer, or set VOICE_QA_PYTHON …`, exit 3 | PASS |
| 1.1 | `HF_HUB_OFFLINE=1 VOICE_QA_CACHE=<scratch>/empty node tools/voice_qa.mjs <film> --lines S02_01 --dry-run` | exit 3, no silent skip | `cannot load the Whisper model: … pass --recogniser none (words and direction leak are then NOT checked)`, exit 3 | PASS |
| 1.2, 1.3 | `node tools/voice_qa.mjs --selftest` | every fixed case gets its expected result | 10 cases ok: clean `pass`; direction read aloud `fail` (`direction leak`, `length 3.2x`, CER 2.81); Malayalam line with the Latin transcript from design 2 `pass`, CER 0.312; wrong voice `fail` (`pitch: Mara median 279 Hz is 5.5 semitones above Mara's baseline 203 Hz`); wrong words `fail`; a cue word that is also in the line `pass`; a one-word line ("No.", 0.6 s) `pass`; a Malayalam transcript in Malayalam script `pass`, CER 0; mock tone `pass` | PASS |
| 1.3 | `node tools/voice_qa.mjs <film>` twice; `--json`; `--bogus`; `--lines S09_01` | second run keeps unchanged lines; usage errors exit 2 | `0 line(s) checked, 2 kept`; JSON with `checked/pass/warn/fail/lines`; exit 2; `no dialogue line s09_01`, exit 2 | PASS |
| 2.3 | `npm run e2e` steps `voice_qa --lines S01_01 (wrong words)`, `mix leaves out the qa-fail line`, `compose --final refused (qa fail)`, `voice_qa --lines S01_01 (re-check)` | voice_qa (mock recogniser hears other words) exit 1 and writes `qa: fail`; mix exit 0 and reports the line left out; compose exit 1 naming it; re-check restores `pass` | all four `ok` (voice_qa exit 1, mix exit 0, compose exit 1, voice_qa exit 0) | PASS |
| 2.3 | `node tools/workflow_check.mjs` | exit 0 | `workflow contract: 8 stage(s), 18 skill(s), 19 stage tool(s)` `OK`, exit 0 | PASS |
| 3.1 | the 2026-12-11 WAV (`feas-ml-riya.wav`, 8.96 s) through `tools/voice_post.mjs`, as line S01_01 of a scratch film with its original 15-word style; `node tools/voice_qa.mjs <scratch>/vfilm` (real Whisper `small`) | `fail` with `direction leak` and `length 3.2x` | `S01_01 Riya fail`: `direction leak: 8 of the direction's content words were spoken (malayalam teasing relaxed young woman standing doorway night)`; `words: character error rate 2.81 is over 0.45 (heard "Sain Malayalam, teasing and relaxed, a young woman standing at a doorway at night. Shunyam, Nindya prethan naanakari anu.")`; `length 3.0x: 6.6 s of speech for a line estimated at 2.2 s (11 syllables)`; also `style has 15 words`. Exit 1. The ratio is 3.0x, not 3.2x: the design does not fix the estimate formula (see Decisions) | PASS (ratio differs) |
| 3.1 | `node tools/mix.mjs <scratch>/vfilm`; `node tools/compose.mjs <scratch>/vfilm --final --allow-mock` | line left out; final refused | `mix: skipped dialogue audio/dialogue/S01_01_riya.wav: voice QA fail (direction leak: …)`, 1 dialogue cue mixed of 3; `compose: 2 dialogue line(s) failed voice QA: S01 Riya "…" (direction leak: …` | PASS |
| 3.2 | regenerate the line with style "Say teasingly", voice_post, voice_qa | `pass`, CER under 0.45 | NOT RUN: needs a paid `generate_speech` call. Text side only: the transcript `Shunyam, Nindya prethan naanakari anu.` against the Malayalam line gives CER 0.312 (selftest case `short-style`) | OPEN |
| 3.3 | first 4.9 s of the same WAV (English speech) as line S02_01 of character Odd; the same audio shifted up 6 semitones (`asetrate=24000*1.41421,aresample=24000,atempo=0.70711`) as S02_02; both through voice_post; `node tools/voice_qa.mjs <scratch>/vfilm` | S02_02 `fail` naming the character and both pitches | `S02_01 Odd warn` (words pass; only `overrun`, the scratch shot window is 0.42 s); `S02_02 Odd fail`: `pitch: Odd median 222 Hz is 6.1 semitones above Odd's baseline 156 Hz`, `fix: regenerate with the cast voice (Leda) …`. This is pitch-shifted real speech, not a second Gemini voice (that would be a paid call) | PASS |
| 3.4 | `npm run e2e` | exit 0; mock lines pass with structural checks only | `ok voices voice_qa exit 0 1.8 s` (both mock lines `pass`, `recogniser: null`, two `audio/qa/*.json`), `ok voices voice_qa (rerun keeps all)`, `ok voices voice_qa --selftest exit 0 5.3 s`, `E2E PASS in 35 s … (17.42 s), resume skipped S01`, exit 0 | PASS |
| — | `npm run spec:validate` | exit 0 | `Totals: 19 passed, 0 failed (19 items)` | PASS |
| — | whole QA run on 3 real lines (18.5 s of audio), model already cached | about 7 s a line (design 1) | 12.4 s wall for 3 lines including model load | PASS |

## Decisions where the design is silent

- **Length estimate.** Speech time is divided by syllables / the slow end of the design's rate range (English 4 per second, Indic scripts 5 per second), so a slow but correct reading is not failed. Malayalam syllables: independent vowels, vowel signs, and consonants that keep their inherent vowel (11 for the test line). This gives 3.0x on the real WAV, where the task text says 3.2x. A long take fails only when it is over 1.6x the estimate AND at least 0.8 s over it: with the ratio alone, every one-word line failed ("No." is estimated at 0.25 s, so 0.4 s of speech was already a fail). Added speech is still caught: a read-aloud cue adds about a second, and the words and leak checks see it as well.
- **First line of a character.** The cast has no gender or age field, so the "broad range" check is only that a pitch is found between 65 and 500 Hz; the first passing line sets the baseline. Baselines are kept per character and voice.
- **Pauses and window.** Leading or trailing silence of 0.3 s or more, internal pauses over 1.0 s and a take longer than its dialogue window are `warn` (the existing `overrun` status still drives the edit stage).
- **Leak check.** Direction words that are also part of the line are not counted, so "Say quietly" with the line "Say it quietly, please." passes.
- **Languages and scripts the recogniser cannot handle.** A `lang` that is not a Whisper code (Odia `or`, or a language name) and a line in a script that is neither Latin nor Indic (Cyrillic, for example) are `warn` "words and direction not checked", not a crash and not a silent pass.
- **One recognition pass** in the line's language. On the real WAV, Whisper with `language=ml` returned the English direction in English, so no second English pass is needed.
- **Mock lines** skip the words and leak checks, the speech-rate estimate and the flatness warning (a tone has no syllables and no melody); window, pauses, pitch consistency per character, loudness and clipping still run.
- **Recogniser is pluggable:** `whisper` (default), `mock` (transcripts from a JSON file; used by `--selftest`) and `none` (remaining checks run and every real line is `warn`). A missing Python or model exits 3; nothing is skipped silently.
- **Manifest fields:** `qa` (`pass|warn|fail`), `qa_reasons`, `qa_hash` (line hash + WAV bytes; a different value means the line is checked again). The mix hash gets a `qa: fail` marker only for failed lines, so existing mixes do not go stale.
- **compose --final** has no flag to pass a failed line, and warns about real lines that were never checked.
- **Audio into Whisper** is a 16 kHz array loaded by the helper: faster-whisper 1.2.1's own file decoder fails with the `av` 19 that pip resolves (`open() got an unexpected keyword argument 'metadata_errors'`).
- **Long style:** `voice_qa` warns on a direction of more than 8 words and `dialogue_lines.mjs` flags it (`STYLE-TOO-LONG`) before generation; the shortening itself is a voices-skill step.

## Not verified

- 3.2 (paid call).
- Windows: venv creation uses `Scripts/python.exe` and `python`/`py`; not run on the laptop. Only the pipe encoding was simulated on Linux (`PYTHONIOENCODING=cp1252`, see the review below).
- The voices skill text (QA step, consent prompt, short cue) is written but was not exercised in a live `/film` run.
- `npm run e2e` on a machine with no venv needs PyPI once (about 740 MB of packages); the Whisper model (464 MB, huggingface.co) is only needed for real lines, never for e2e.

## Network

No host was blocked: `pypi.org` / `files.pythonhosted.org` (packages) and `huggingface.co` (model `Systran/faster-whisper-small`) were reachable.

## Independent review (2026-12-12, second pass on the same container)

Rerun from a fresh checkout of the branch, venv and model cache outside the repo:

| command | result |
|---|---|
| `node tools/workflow_check.mjs` | exit 0, `OK` |
| `npm run e2e` | exit 0, `E2E PASS in 35 s` (before and after the fixes below) |
| `npm run spec:validate` | exit 0, `19 passed, 0 failed` |
| `node tools/voice_qa.mjs --selftest` with a new, empty `VOICE_QA_VENV` | venv created and installed (765 MB), `10 case(s) ok`, exit 0 |
| `HF_HUB_OFFLINE=1 node tools/voice_qa.mjs <scratch>/vfilm --force` (real Whisper, the 3.1 and 3.3 lines) | `S01_01 fail` (direction leak, CER 2.81, `length 3.0x`), `S02_01 warn`, `S02_02 fail` (`pitch: Odd median 222 Hz is 6.1 semitones above Odd's baseline 156 Hz`), exit 1; mix skips both failed lines, `compose --final` names both |
| missing model, missing Python, `--bogus`, `--lines S09_01` | exit 3, 3, 2, 2 as in the table above |

Fixed in this pass:

- **One-word lines always failed the length check** (ratio only). Shown with the selftest case `one-word` on the old helper: `length 2.4x: 0.6 s of speech for a line estimated at 0.2 s`. Now needs 0.8 s over the estimate as well.
- **Windows pipe encoding.** The helper printed JSON with the console code page; a transcript in Malayalam script crashed it (`PYTHONIOENCODING=cp1252`: `UnicodeEncodeError`, helper exit 1, tool exit 3). stdout and stderr are now UTF-8; the selftest case `ml-script` covers it and passes under `PYTHONIOENCODING=cp1252`.
- **Unsupported language or script**: a traceback (`'English' is not a valid language code`) or a silent pass (Cyrillic line: both sides normalised to nothing, CER 0). Now a `warn`.
- **e2e** set `qa: fail` by hand with `manifest set`; it now gets the fail from `voice_qa` itself (mock recogniser, wrong words) before the mix and compose steps.

Known and left as is:

- `films/_smoke/audio/dialogue/S01_01_mara.wav` is a tone that is not marked `mock`. Nothing runs voice_qa on `_smoke`, and `compose --final` only warns that the line was never checked; if voice_qa is run there, the line fails (no words, -22 LUFS), which is correct for a tone.
- mix and compose trust the stored `qa`. A WAV replaced after its check keeps the old result until `voice_qa` runs again (the voices skill runs it after every batch); neither tool compares `qa_hash` itself.
- Two identical lines by the same character in one shot share one manifest entry (the key is shot, cue and line everywhere in the tools), so the second take's result overwrites the first.

## Review follow-up (integration)

Fixed after review: blink times no longer overlap spoken words after frame rounding (fuzz: 700 of 5267 overlapped before, 0 after; e2e now has a dense-speech check); the first-shot opening rule is skipped with a warning when a part opens mid-shot (`in` > 0); the synced-mix peak tolerance is the named constant `SFX_TP_TOLERANCE` (0.3 dB, so the real limit is -2.2 dBTP) and `--tp` over the ceiling prints a notice; `capture_style --setup-python` exits 2 when the venv would sit inside the repo (unless `--force`); the storage panel marks TTS output and render/tmp as not safe to clear and prints a PowerShell command on Windows; e2e reports whether the opencv selftest ran or was skipped; the dashboard header says it writes one git-ignored frame cache.
Checks (one command, after merging origin/main, which had not moved): `node tools/workflow_check.mjs && npm run spec:validate && npm run e2e` exit 0 in 1144 s (--no-cuts pass 188 s, reels pass 956 s). opencv selftest path: SKIPPED in e2e (no scratch venv here).
