# Verification: harden-manifest-tooling

Run 2026-12-08 by a scratch script (fixtures in the session scratchpad ch1/w; F = copy of films/_smoke, N = story.md-only folder). 5.8 and 5.10-5.20 each used a fresh copy of films/_smoke so state does not leak between tasks. 5.5 used a stand-in byte file as the glb (no .glb exists in the repo; sync only hashes it).

| task | command | expected | actual key output | result |
|---|---|---|---|---|
| 5.1 | init "$N"; validate "$N" | exit 0; manifest valid; plot in_progress, 7 others todo | init rc=0; validate rc=0 'manifest valid'; plot=in_progress screenplay=todo preproduction=todo shots=todo voices=todo sound=todo edit=todo final=todo | PASS |
| 5.2 | init "$N2" --format micro; get format | exit 0; format micro | rc=0 format=micro | PASS |
| 5.3 | sha256sum; init "$F"; sha256sum | exit 0; output has "unchanged"; hashes equal | rc=0 'manifest exists; unchanged (run sync to reconcile): <scratch>\ch1\w\f\_smoke\production-manifest.json '; hashes equal=yes | PASS |
| 5.4 | edit S02 camera.lens_mm; sync "$F" | S02:stale, S01/S03 rendered | warning: stage shots is done but clips are stale or missing: S02:stale (re-render) synced: S01:rendered S02:stale S03:rendered stale: S02  | PASS |
| 5.5 | write glb "$F/export/kitchen.glb"; sync; get sets.kitchen | {glb:'export/kitchen.glb', status:'exported', hash=first16 sha256} | {"blend":null,"glb":"export/kitchen.glb","status":"exported","hash":"9ddd9f536aaeaa36"} (sha256 first16 9ddd9f536aaeaa36; glb is a stand-in byte file, no real glb in repo) | PASS |
| 5.6 | set reviews.director.status approved; sync; get | approved | approved | PASS |
| 5.7 | set stages.shots.status failed; sync; get | failed | failed | PASS |
| 5.8 | fresh copy, all clips current; set stages.shots.status in_progress; sync; get | in_progress | in_progress (all shots rendered=true) | PASS |
| 5.9 | set sets.kitchen.status failed; sync; write different glb; sync | failed then exported | failed then exported | PASS |
| 5.10 | JSON-edit timeline.items += {shot:S99}; validate | exit 1; names S99; ends "1 problem(s)" | rc=1 'timeline.items[3] references unknown shot S99 1 problem(s) ' | PASS |
| 5.11 | set outputs.final out/nope.mp4; JSON-edit stages.plot.outputs ["nope.md"]; validate | set exit 1 "refusing to write" naming out/nope.mp4, file unchanged; validate exit 1 naming nope.md | set rc=1 'refusing to write, result invalid: outputs.final: file missing: out/nope.mp4 '; validate rc=1 'stages.plot.outputs: file missing: nope.md 1 problem(s) ' | PASS |
| 5.12 | JSON-edit stages.sound.status done (voices todo); validate | exit 1 naming sound and voices | rc=1 'stage order: sound is done but earlier stage voices is todo 1 problem(s) ' | PASS |
| 5.13 | JSON-edit scenes[0].set null (preproduction done); validate | exit 1 naming scene 1 | rc=1 'scene 1: set is null (preproduction is done) 1 problem(s) ' | PASS |
| 5.14 | JSON-edit ambience "room tone" done without credit; validate | exit 1 naming label and credit | rc=1 'audio.ambience "room tone": done item lacks credit 1 problem(s) ' | PASS |
| 5.15 | set "$N" stages.shots.status in_progress | exit 1 "refusing to write" naming preproduction; hash unchanged | rc=1 'refusing to write: stage shots cannot be in_progress: earlier stage preproduction is todo '; unchanged=yes | PASS |
| 5.16 | rm audio/mix.wav; node tools/mix.mjs "$F"; get stages.sound.status | exit 0; mix.wav written; output has "stage order" and voices; sound todo | rc=0 mix.wav=yes sound=todo 'stage order: sound left todo (earlier stage voices is todo) ' | PASS |
| 5.17 | JSON-edit all done/approved; reset "$F" --from screenplay | exit 0; plot done, rest todo; reviews plot approved, others pending | rc=0 plot=done screenplay=todo preproduction=todo shots=todo voices=todo sound=todo edit=todo final=todo  /  plot=approved screenplay=pending director=pending final_cut=pending | PASS |
| 5.18 | reset "$F" --from render | exit 2; lists 8 stage names; hash unchanged | rc=2 'unknown or missing stage "render"; --from must be one of: plot, screenplay, preproduction, shots, voices, sound, edit, final '; unchanged=yes | PASS |
| 5.19 | set shots failed + note; report "$F" | exit 0; has "render: S03 failed" and "/film --resume _smoke"; hash unchanged | rc=0   shots         failed      render: S03 failed NOT DONE: stage shots (failed), stage voices (todo), stage sound (todo), stage edit (todo), stage final (todo), audio.ambience fridge hum (needed), audio; unchanged=yes | PASS |
| 5.20 | all done; outputs.final=mp4 copy; tts_calls=3; report "$F" --json | JSON outputs.final.duration number, size number, tts_calls | rc=0 duration/size/tts: ok 18.42 185275 3 | PASS |
| 5.21 | validate films/_smoke; npm run spec:validate | both exit 0 | validate rc=0 'manifest valid'; spec:validate rc=0 '✓ change/validate-blender-live-path ✓ spec/voices Totals: 20 passed, 0 failed (20 items) ' | PASS |
