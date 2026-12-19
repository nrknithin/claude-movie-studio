## 1. Fields and validation

- [x] 1.1 shots.json `events` and object `sound` entries: `validate_shots_ext.mjs` (design 1), `events` left out of `inputs_hash` and carried to the manifest shot (design 2).
- [x] 1.2 Manifest schema `audio.sfx[]`: `event`, `align`, `offset_frames`, `placed`; `manifest validate` resolves the event.
- [x] 1.3 `sound_plan.mjs` copies `event`/`align`/`offset_frames` to the cue and shows them in `sound-plan.md`.

## 2. Placement

- [x] 2.1 `tools/lib/sfx_sync.mjs`: attack and peak measurement, whole-frame placement (design 3-7).
- [x] 2.2 `mix.mjs`: synced cues, `placed` written back, -2.5 dBTP ceiling with measurement (design 8), mix_hash keys only when set (design 9).
- [x] 2.3 `tools/sfx_sync.mjs` (onset, report, selftest), workflow.json, sound and studio skills, README, CLAUDE.md, MEMORY.md, NOTICE.md.

## 3. Verify

- [x] 3.1 `node tools/sfx_sync.mjs selftest` (generated clicks and swells).
- [x] 3.2 e2e block: a generated click (attack at 0.3 s) and swell (peak at 0.7 s) mixed in a mini film; whole-frame start frames; the written mix measured back within one frame of the event frame; true peak under the ceiling.
- [x] 3.3 Films without events: `mix_hash` equal to the one the base code computes.
- [x] 3.4 `npm run e2e` (full, with reels) once by the integrator.
