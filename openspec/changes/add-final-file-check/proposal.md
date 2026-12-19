## Why

Today nothing looks at the file compose delivers. A reel part can open on black or on a frozen frame, carry a silent stretch or a clipped peak, or lose a stream, and the first anyone knows is on the phone. The idea of checking the encoded file (not the inputs) comes from FavStash (Apache-2.0, ideas only; nothing was copied or read). The vendored cinecode references mention a `qc.py` hook check that is not in our vendor copy, so the check is written here, in Node, with ffmpeg and ffprobe only.

## What Changes

- **`tools/qc_final.mjs`** (+ `tools/lib/qc.mjs`, `tools/lib/qc_film.mjs`), run by `compose.mjs` after every file it writes and callable on its own (`<film>` or `--file <x.mp4>`). Checks per file: streams (one h264 video + one AAC 48 kHz audio), size and fps against the manifest, duration against the recorded one, `start_pts` of both streams and their gap, the **first-second gate**, black / frozen / silent stretches, integrated loudness and true peak after encoding, file size, and caption placement.
- **First-second gate** (`firstSecondGate(file, opts)` in `tools/lib/qc.mjs`, reusable by other tools): looks at the frames at 0, 0.5, 1, 1.5 and 2 s. Fails on a black opening (every frame of the first 0.5 s black), a still opening (the five frames barely differ) and a `fade_black` first timeline item.
- **Levels.** `error` blocks: a reel part whose first second fails the gate, no video or audio stream, wrong size or fps, a true peak above 0 dBTP. `warn` is for a person: black / frozen / silent stretches, loudness outside -14 +- 2 LUFS, true peak above -1 dBTP, `start_pts` offsets, duration or size out of range, and the same first-second failure on the full film (a film may open on a title card). `note` is information: caption placement.
- **Caption placement** is reported, never changed: compose puts reel captions with their bottom edge at y 1498 of 1920 (a one-line caption spans about 1364-1498); the reference keeps must-read text above y 1248. The note says where the captions sit against that line and leaves the decision to the maintainer after a real Instagram preview.
- **Records.** `out/qc/<file>.json` per file and manifest `qc` (status per file, report path). `manifest.mjs report` prints a line. The studio skill shows `qc_final.mjs --summary` at the final_cut gate; an error is a reason for `changes_requested`, and under `--auto` it stops the run.
- **Tests.** `tools/fixtures/make_qc_fixtures.mjs` builds tiny 9:16 MP4s with ffmpeg (one good, one per failure mode); `tools/e2e.mjs` runs the tool on the fixture film and on those files and checks each failure.

## Capabilities

### Modified Capabilities

- `edit-compose`: Delivered-file check.
- `studio-orchestration`: Final-cut gate shows the check.
- `production-manifest`: `qc` record.

## Impact

- New: `tools/qc_final.mjs`, `tools/lib/qc.mjs`, `tools/lib/qc_film.mjs`, `tools/fixtures/make_qc_fixtures.mjs`, `out/qc/*.json`, manifest `qc`; `workflow.json` (edit and final stage tools, outputs), manifest schema, `compose.mjs` (`--ignore-qc`, runs the check), `manifest.mjs report`, studio skill text, CLAUDE.md, README, MEMORY, NOTICE.
- No dependency added. Cost: about 1-2 s of ffmpeg per checked file.
- Other changes import `firstSecondGate` (hooks: first-second gate at the final_cut gate, per-part rule in `validate_shots_ext`).
