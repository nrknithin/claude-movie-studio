# Verification: add-sfx-frame-sync

Run 2026-12-13 in a Linux cloud container (Node 22, ffmpeg 6.1). No paid call, no network media download, no Blender. Not archived (the integrator decides after the full run).

| task | command | expected | actual | result |
|---|---|---|---|---|
| 3.1 | `node tools/sfx_sync.mjs selftest` | generated clicks and swells detected, whole-frame placement | click attack 0.3000 s and 0.0000 s, swell peaks 0.696 s (want 0.70) and 0.263 s (want 0.25); 4 placements frame-aligned (event 113, 100, 111); an anchor before frame 0 trims the head; unknown event skipped; `selftest: ok`, exit 0 | PASS |
| 3.2 | `node tools/e2e.mjs --no-cuts` (block `add-sfx-frame-sync`, mini film `_sfxsync` inside the run dir, generated click and swell) | manifest sync carries `events` and leaves `inputs_hash` equal; validate refuses an unknown event; `validate_shots_ext` refuses an event outside the shot; mix puts both effects on whole frames; the written `audio/mix.wav`, measured independently, has the attack and peak within 1/24 s of the event frame; peak under the ceiling | all steps ok; `door slam attack 8 ms, light swell peak 13 ms off the event frame (limit 41.7 ms); frames 6,54; peak -5.2 dBTP`; `E2E PASS in 117 s`, exit 0 | PASS |
| 3.3 | a manifest with sfx without `event`, `mixHash` from the base code (`origin/main` timeline.mjs) and from the new code | equal | `6551b5b1d24698cf` both; with `event` set it changes (`b2515f7529d8c604`) | PASS |
| — | `node tools/sound_plan.mjs` on a film whose shot has `sound: [{label, event}, ...]` | cue carries event/align; swell label defaults to peak; text entries unchanged; table has a Frame sync column | `door slam` event door_slam attack; `rising swell` start peak; `kettle clink` plain | PASS |
| — | `python3 vendor/cinecode/validate_shots.py` on that shots.json | still passes (ignores unknown keys) | `0 error(s), 1 warning(s)` (shot count) | PASS |
| — | `node tools/workflow_check.mjs` | exit 0 | `OK`, exit 0 | PASS |
| — | `npm run spec:validate`; `npx openspec validate add-sfx-frame-sync` | exit 0 | 19 passed; `Change 'add-sfx-frame-sync' is valid` | PASS |
| — | `node tools/env_keys_check.mjs` | exit 0 | exit 0 | PASS |

Not run: the full `npm run e2e` with the reels cut (the integrator runs it once); a reel part mix with a synced effect (the code uses the part's own timeline; only the full-film mix is exercised); a mix of a real Freesound effect (only generated tones); listening tests.


## Integration run (branch claude/favstash-borrowings, 2026-12-13)

`node tools/workflow_check.mjs` exit 0; `npm run spec:validate` exit 0 (25 passed); `npm run e2e` as one command exit 0 (no-cuts run PASS in 161 s, full reels run PASS in 901 s) with this change's e2e steps in the output.
