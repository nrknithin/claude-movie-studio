Conventions for checks: `F` is a scratch copy of `films/_smoke` (`cp -r films/_smoke "$F"`, made after task 1.1), `N` is a scratch folder holding only `story.md`, `characters/` and `worldbuilding/`, and `get <path>` is `node -p "require('$F/production-manifest.json').<path>"`.

## 1. Schema and fixture

- [x] 1.1 Add `format` enum (short|micro|feature|tv-episode|tv-pilot), `audio.tts_calls` (integer ≥ 0) and `audio.dialogue[]` properties `hash`, `direction`, `dur`, `end` to `tools/manifest.schema.json`; set `films/_smoke` stage statuses to a valid order (plot through edit `done`, final `todo`, or all `todo` after preproduction). Check: `node tools/manifest.mjs validate films/_smoke` exits 0.

## 2. Stage-order guard

- [x] 2.1 Add `STAGES` order helper `canAdvance(m, stage)` in `tools/lib/manifest_lib.mjs` and use it in `touchStage` (skip only the status change, print `stage order: ...`). Check: unit run on a fixture where voices is `todo` leaves `stages.sound` unchanged.
- [x] 2.2 Make `manifest.mjs set` refuse `stages.<s>.status in_progress|done` out of order (exit 1, "refusing to write", file unchanged).
- [x] 2.3 Add the stage-order check to `validate`.

## 3. Init, sync and validate

- [x] 3.1 `init`: plot `in_progress` only when `story.md` exists, other stages `todo` (drop the screenplay/shots-derived statuses), `--format` flag, no write and exit 0 on an existing manifest.
- [x] 3.2 Sync: replace the derived-stage block at the end of `syncManifest` with "todo→in_progress only"; keep `failed` sets until the glb hash differs from the recorded one; print a warning when a `done` shots stage has stale or missing clips.
- [x] 3.3 Validate: existence checks for `outputs.draft/final`, `story.*`, `direction.*`, `stages.*.outputs[]`; scene `set`/`time_of_day` when preproduction is `done`; `source`, `source_url`, `licence`, `licence_url`, `credit` on `done` ambience/sfx/music entries.

## 4. New commands

- [x] 4.1 `reset films/<t> --from <stage>` per design decision 4 (exit 2 with the valid names on an unknown stage).
- [x] 4.2 `report films/<t> [--json]` per design decision 5 (read-only).
- [x] 4.3 Update the usage header of `tools/manifest.mjs` and the Manifest line in `CLAUDE.md` Commands with `init --format`, `reset --from`, `report`. Check: `node tools/manifest.mjs` with no args lists all commands.

## 5. Verify

- [x] 5.1 Init before direction files: `node tools/manifest.mjs init "$N"` → exit 0; `validate "$N"` → exit 0 `manifest valid`; plot is `in_progress`, the other seven stages are `todo`.
- [x] 5.2 Format recorded: `init "$N2" --format micro` on a fresh copy of `N` → exit 0; `format` is `micro`.
- [x] 5.3 Init on existing manifest: `sha256sum "$F/production-manifest.json"`, `init "$F"`, sha256sum again → exit 0, output contains `unchanged`, hashes equal.
- [x] 5.4 Changed shot becomes stale: edit S02 `camera.lens_mm` in `$F/direction/shots.json`, `sync "$F"` → output `S02:stale`, S01 and S03 `rendered`.
- [x] 5.5 Exported glb recorded: copy any glb to `$F/export/kitchen.glb`, `sync` → `sets.kitchen` is `{glb:'export/kitchen.glb', status:'exported'}` and `hash` equals the first 16 hex of `sha256sum`.
- [x] 5.6 Reviews preserved: `set "$F" reviews.director.status approved`, `sync` → `get reviews.director.status` prints `approved`.
- [x] 5.7 Manual stage status preserved: `set "$F" stages.shots.status failed`, `sync` → `get stages.shots.status` prints `failed`.
- [x] 5.8 Derived stage never done: on `F` with every clip rendered and current, `set "$F" stages.shots.status in_progress`, `sync` → `get stages.shots.status` prints `in_progress`.
- [x] 5.9 Failed set kept until re-export: `set "$F" sets.kitchen.status failed`, `sync` → `failed`; write a different glb to `export/kitchen.glb`, `sync` → `exported`.
- [x] 5.10 Timeline references missing shot: add `{shot:"S99"}` to `timeline.items` (by JSON edit), `validate "$F"` → exit 1, output names `S99` and ends `1 problem(s)`.
- [x] 5.11 Missing referenced file: `set "$F" outputs.final out/nope.mp4` → exit 1 "refusing to write" naming `out/nope.mp4`; a JSON-edited `stages.plot.outputs ["nope.md"]` makes `validate` exit 1 naming `nope.md`.
- [x] 5.12 Stage order broken: JSON-edit `stages.sound.status` to `done` with voices `todo` → `validate` exit 1 naming `sound` and `voices`.
- [x] 5.13 Scene incomplete after preproduction: JSON-edit scene 1 `set` to null with preproduction `done` → `validate` exit 1 naming scene 1.
- [x] 5.14 Done audio item without licence: JSON-edit an ambience entry to `status: done` with no `credit` → `validate` exit 1 naming its label and `credit`.
- [x] 5.15 Out-of-order set refused: on `N` after init, `set "$N" stages.shots.status in_progress` → exit 1, "refusing to write", names `preproduction`, file hash unchanged.
- [x] 5.16 Tool does not advance out of order: on `F` with voices `todo` and sound `todo`, `node tools/mix.mjs "$F"` → exit 0, `audio/mix.wav` written, output contains `stage order` and `voices`, `get stages.sound.status` prints `todo`.
- [x] 5.17 Reset from screenplay: on `F` with all stages `done` and all reviews `approved` (JSON edit), `reset "$F" --from screenplay` → exit 0; plot `done`, screenplay..final `todo`, reviews plot `approved`, others `pending`.
- [x] 5.18 Unknown stage: `reset "$F" --from render` → exit 2, output lists plot, screenplay, preproduction, shots, voices, sound, edit, final; file hash unchanged.
- [x] 5.19 Report on stopped run: `set "$F" stages.shots.status failed`, `set "$F" stages.shots.note "render: S03 failed"`, `report "$F"` → exit 0, output contains `render: S03 failed` and `/film --resume _smoke`; file hash unchanged by `report`.
- [x] 5.20 Report on finished run: on `F` with every stage `done` and `outputs.final` set to an existing mp4 (copy of `out/_smoke-draft.mp4`), `report "$F" --json` → JSON with `outputs.final.duration` (number), `outputs.final.size` (bytes) and `tts_calls`.
- [x] 5.21 `node tools/manifest.mjs validate films/_smoke` → exit 0 and `npm run spec:validate` → exit 0.
