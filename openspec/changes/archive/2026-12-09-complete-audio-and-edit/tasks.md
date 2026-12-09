Conventions: `A` = a scratch copy of `films/_smoke` with stages plot..voices `done` (JSON-set) and `reviews.director` approved; `get <path>` reads `A/production-manifest.json`; Freesound calls use `FREESOUND_MOCK=1` except task 4.10; no `generate_speech` call is made by any check.

## 1. Voices

- [x] 1.1 voices `SKILL.md` Tool section: delete the global-server fallback; if `studio-tts` is not loaded, stop and tell the user to approve the project server.
- [x] 1.2 voices steps 4–5: one lowercase `<cue-slug>` for the filename and the WAV; step 5 calls `node tools/voice_post.mjs <raw> <out>`; rename `films/_smoke/audio/dialogue/S01_01_Mara.wav` to `S01_01_mara.wav` and its manifest `file`.
- [x] 1.3 Write `tools/voice_post.mjs` per design decision 3.
- [x] 1.4 `tools/dialogue_lines.mjs`: resolve the manifest entry first and hash `e?.direction ?? ""` (shots.json no longer carries direction).
- [x] 1.5 voices step 7: `audio.status` `in_progress` while lines remain, `done` when all are `ok`/`overrun`; `stages.voices.status done`; after each call `set audio.tts_calls <n+1>`; step 9 reports `tts_calls`.

## 2. Sound

- [x] 2.1 `tools/freesound.mjs` import: remove the sonniss/mixkit bypass; fill `licence_url` from the CC deed and `source_url` from `--url` or the source home page; `--source other` without `--url` exits 2.
- [x] 2.2 `freesound.mjs search`: print every result with `allowed` / `rejected (<reason>)`; `--json` adds `allowed` and `reason`.
- [x] 2.3 `tools/mix.mjs`: the sound stage becomes `done` only when no ambience/sfx/music entry is `needed`, else `in_progress` (through the stage-order-aware `touchStage`); `tools/manifest.mjs` validate: `stages.sound` `done` with a `needed` entry is an error.
- [x] 2.4 sound `SKILL.md`: licence list (CC0/CC-BY only, Sonniss/Mixkit only when the file itself is CC0/CC-BY) and stage completion rule.

## 3. Edit

- [x] 3.1 `tools/lib/credits.mjs` + `tools/compose.mjs`: missing-credit error and the rule that credits cannot be switched off (design decision 1).
- [x] 3.2 `compose.mjs --final` gate guard + `--ignore-gate` (design decision 2); update the usage header.
- [x] 3.3 Studio §7: before the final_cut gate show `outputs.draft`, its ffprobe duration and the `overrun` lines (from `manifest report`), then use the Gate protocol; add `voice_post.mjs` to `CLAUDE.md` Commands.

## 4. Verify

- [x] 4.1 Server available: `grep -n "gemini-tts__" .claude/skills/voices/SKILL.md` → no match; `grep -c "GEMINI_API_KEY=" .mcp.json` → 0; in a session where `studio-tts` is approved, `list_voices` returns voices (user session check, no cost).
- [x] 4.2 Server unmodified (regression): `diff -r mcp/gemini-tts/src <origin path from mcp/gemini-tts/ORIGIN.md>/src` → no output.
- [x] 4.3 Line file: `node tools/dialogue_lines.mjs "$A" --json` lists S01 line 1 with `file` `audio/dialogue/S01_01_mara.wav` and `wav` `ok`.
- [x] 4.4 Normalised file / Normalised output: make a 24 kHz mono test WAV with `ffmpeg -f lavfi -i "sine=f=220:d=2.5" -ar 24000 -ac 1 t.wav` (with 0.4 s of silence padding), run `node tools/voice_post.mjs t.wav o.wav` → exit 0; `ffprobe` shows 48000 Hz and 1 channel; `ffmpeg -i o.wav -af ebur128=peak=true -f null -` shows I within −17…−15 LUFS and true peak ≤ −1.5 dBFS.
- [x] 4.5 Unchanged rerun (regression): run `dialogue_lines.mjs "$A" --json` twice → every line's `wav` and `hash` are identical; no line `stale`.
- [x] 4.6 Direction edit: JSON-edit the S01 entry's `direction` to `shouting angrily` → `dialogue_lines.mjs "$A"` shows that line `stale`; `node tools/manifest.mjs sync "$A"` shows no shot `stale` (inputs_hash unchanged).
- [x] 4.7 Stage end: with all lines `ok`, `set "$A" audio.status done` and `set "$A" stages.voices.status done` → exit 0; `set "$A" audio.status dialogue-done` → exit 1 "refusing to write"; `grep -c "partial\|dialogue-done" .claude/skills/voices/SKILL.md` counts only the "never" sentence.
- [x] 4.8 Non-commercial sound / Manual import with SA licence (regression): `FREESOUND_MOCK=1 node tools/freesound.mjs fetch 102 --film "$A"` → exit 1, LICENSES.csv unchanged; `import x.wav --film "$A" --source other --url https://example.org --licence "CC BY-SA 4.0" --author a` → exit 1.
- [x] 4.9 Sonniss bypass closed: `import x.wav --film "$A" --source sonniss --licence "Sonniss GDC License" --author Sonniss` → exit 1 naming the licence; `--source other` without `--url` → exit 2.
- [x] 4.10 DEFERRED by the maintainer (2026-12-09): v1 uses Freesound HQ preview MP3s (API key = client secret); original-file download needs this OAuth login later. Code exchange (USER ACTION, network): the user opens the URL from `node tools/freesound.mjs oauth`, then runs `node tools/freesound.mjs oauth --code <code>` → exit 0; output contains "values not shown" and no token; `node -e` listing the key names of `.env` (names only) shows `FREESOUND_OAUTH_TOKEN` and `FREESOUND_REFRESH_TOKEN`. Record the result in MEMORY.md `sound-tools`.
- [x] 4.11 Licence shown: `FREESOUND_MOCK=1 node tools/freesound.mjs search rain` → exit 0; every result line contains `allowed` or `rejected (`, and the mock CC-BY-NC result is listed as `rejected`.
- [x] 4.12 Needed cue left: on `A` with one ambience entry `needed`, `node tools/mix.mjs "$A"` → exit 0, `get stages.sound.status` prints `in_progress`; JSON-set it to `done` → `node tools/manifest.mjs validate "$A"` exit 1 naming the needed entry.
- [x] 4.13 CC-BY credited (regression): on `A` with a used CC-BY ambience entry that has a credit, `compose.mjs "$A" --draft` → exit 0 and `out/credits.txt` contains that credit text.
- [x] 4.14 Missing credit: remove the `credit` of a used CC0 item (entry and sidecar) → `compose.mjs "$A" --draft` exit 1 naming the item's label; the same for a CC-BY item.
- [x] 4.15 Credits cannot be switched off: `set "$A" timeline.end_credits '{"enabled":false}'` with a sound in use → `compose --draft` exit 1 saying the credits are required.
- [x] 4.16 Non-ASCII names (regression): `out/credits.txt` contains `Sarp Yıldız` (`grep -c "Sarp Yıldız"` → 1 or more, file valid UTF-8 via `iconv -f utf-8 -t utf-8`).
- [x] 4.17 Final refused before approval: `reviews.final_cut` `pending` → `compose.mjs "$A" --final` exit 1 naming final_cut, no `out/_smoke-final.mp4`.
- [x] 4.18 Final produced: with final clips rendered (`render.mjs "$A" --final --ignore-gate` with fixture glbs) and `set "$A" reviews.final_cut.status approved` → `compose.mjs "$A" --final` exit 0; `out/_smoke-final.mp4` and `out/credits.txt` exist, `get stages.final.status` prints `done`.
- [x] 4.19 Studio §7 gate text names the draft path, duration and overruns (grep → exit 0); `npm run spec:validate` → exit 0.
