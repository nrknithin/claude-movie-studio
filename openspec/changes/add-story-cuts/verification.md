# Verification: add-story-cuts

Run 2026-12-12 in a Linux cloud container (Node 22.23, ffmpeg 6.1.1, Playwright Chromium with software WebGL: `CAPTURE_FLAGS="--enable-unsafe-swiftshader"`). No paid or generative call was made: voices are `tools/tts_mock.mjs` tones, sounds are `FREESOUND_MOCK=1` fixtures. No network host was refused.

**Status: open.** 12 of 13 tasks ticked. Task 3.3 is built and passes, but stays unticked for two maintainer decisions (below), so the change is not archived.

## Checks

| task | command | expected | actual | result |
|---|---|---|---|---|
| all | `npm run e2e` | exit 0, full MP4 + 2 reel MP4s | `E2E PASS in 338 s: … _e2e-run-final.mp4 (17.42 s), resume skipped S01; reels … part-01.mp4 (30.71 s), … part-02.mp4 (30.00 s)`, exit 0 | PASS |
| all | `node tools/workflow_check.mjs` | exit 0 | `8 stage(s), 18 skill(s), 20 stage tool(s)` `OK`, exit 0 | PASS |
| all | `npm run spec:validate` | exit 0 | `Totals: 19 passed, 0 failed`, exit 0 | PASS |
| 1.1 | workflow_check (studio skill vs contract) | `--cuts`, `plot/reel-split.md`, `cut_plan`, `beats` named in the studio skill and in `tools/workflow.json` with `when: cuts:reels` | OK | PASS |
| 1.2, 4.4 | e2e step `plot_lint --gate (part 2, no rehook)` (the Rehook line of part 2 removed) | exit 1 naming the part | exit 1, finding names `part 2` and `rehook`; with the fixture restored `plot_lint --gate` exit 0 | PASS |
| 1.3 | e2e steps `fountain_check`, `dialogue_coverage` on the screenplay with `[[reel: part 1,2]]` notes | exit 0; reel lines covered by reel-only shots only | exit 0 both | PASS |
| 2.1 | e2e step `validate_shots_ext`; scratch film whose part 1 opens on an empty shot | exit 0 on the fixture; warning on the late stakes | fixture exit 0; scratch: `part 1 (reels): first character on screen at 4.50 s; stakes or question must land by 3 s (3 s rule)` plus the 10 s / 5 s / 2 s warnings; with `--manifest` they fail until `part 1: … kept because …` lines exist | PASS |
| 2.2 | e2e step `cut_plan` | `direction/cuts.json` with full + reels, parts, cameras | written; reels: 2 parts (744 and 720 frames), `reel_only: [R01]`, camera rule per shot; manifest `cuts[1].parts = 2` | PASS |
| 3.1, 4.3 | e2e steps `render --draft --cut reels (interrupted)`, `(resume)`, `reels: resume, full cut untouched` | resume skips finished reel clips; full-cut clip files and records unchanged | killed after S01; resume `exit 0`, skipped S01; full-cut clip mtimes, hashes and records identical before and after; subject offset from frame centre (0 = centre, 1 = edge) S01 0.688 -> 0.3, S02 2.25 -> 0.3 (was outside the 9:16 frame), S03 and R01 0 -> 0 | PASS |
| 3.1 | reels render of a set exported by Blender 5.3 (`bpy` module, cloud exception), keyed cameras, subject set to an off-centre prop | renders; camera yawed until the subject is in the centre third | `[S01] reels camera: reaim … yaw -5.24..-4.63 deg, subject 0.663 -> 0.3`; `[S02] … yaw -24.77..-20.57 deg, 4.422 -> 0.3`; with the subject already centred the yaw is 0 and the frame is pixel-identical to the un-aimed one (PSNR inf) | PASS |
| 3.2 | e2e steps `mix --cut reels`, `reels: one mix per part` | one mix per part at -14 LUFS ±1 | `audio/mix-reels-part-01.wav` -14 LUFS, `-part-02.wav` -14.03 LUFS | PASS |
| 3.2 | `node tools/beats.mjs <film> --python <scratch>/lvenv/bin/python` (librosa 1.0.1 in a scratch venv) on an 8 s click track; then without `--python` | `audio/beats.json` with beat times; exit 3 with a clear message when librosa is missing | `62.5 BPM, 9 beat(s) in 8 s` (clicks every 0.96 s found at 0.288, 1.248, …), exit 0; without librosa: `librosa is not available … Beat sync is optional`, exit 3 | PASS |
| 3.2 | e2e beat sync with the stand-in `audio/beats.json` (a beat every 0.45 s; librosa is not installed on the box) | internal cuts of part 1 move to a beat, part stays in 30-60 s | cuts 2.000 -> 1.917 s and 3.917 -> 3.708 s; part 1 = 30.71 s | PASS |
| 3.3 | e2e steps `compose --draft --cut reels`, `compose --final --cut reels refused` (gate pending), `compose --final --cut reels`, `reels: 2 parts …` | parts in `out/reels/`, 1080x1920, 30-60 s, captions, `outputs.reels` | refused with exit 1 before approval; after approval 2 parts 1080x1920, 30.71 s and 30.00 s, 6 and 4 caption lines; caption band mean luma 242 against 146 in the same band of a frame without a line; `outputs.reels` lists both; `out/reels/credits.txt` written | PASS (task left open, see below) |
| 3.4 | e2e steps `manifest validate`, `all 8 stages done`; `manifest report` | schema accepts cuts, cut clips, reel outputs, cut mixes | `manifest validate exit 0`; report shows the cuts line and the reel parts | PASS |
| 4.1 | `npm run e2e` | full MP4 and 2 reel MP4s of 30-60 s, 1080x1920, with captions | see first row and 3.3 | PASS |
| 4.2 | `node tools/e2e.mjs --no-cuts --keep` against a run of the same command on `main` before any edit | same duration and shot list | both: `E2E PASS in 26 s`, final 17.417 s, 640x360, 418 frames; timeline S01, S02, S03 (0..48 each); `inputs_hash` and draft/final clip hashes of all three shots identical (S01 `50c55cd3de291be6`, S02 `cdbac7351226cb97`, S03 `3fde53c570ad4f1d`); same manifest keys. `audio.mix_hash` differs between any two runs because it contains file mtimes (`tools/lib/timeline.mjs`, not touched) | PASS |
| 4.2 | the full cut inside the cuts run | same as the one-cut run | final 17.42 s; `inputs_hash` and final clip hashes of S01-S03 equal the baseline values above | PASS |
| 4.2 | `node tools/manifest.mjs sync films/_smoke` with this branch and with the `main` tools | same manifest | identical apart from `updated` | PASS |
| — | `node tools/env_keys_check.mjs` | exit 0 | exit 0 (no new key; `BEATS_PYTHON` is a path, not a secret) | PASS |

## Open: task 3.3 needs the maintainer

1. **Credits in a reel.** A reel part has no end-credits roll: a roll after the rehook would break the loop and push a 30 s part towards 40 s. The credit text of every sound the reels use is written to `out/reels/credits.txt` to paste into the post description, and compose still fails on a used sound without credit text. The 2026-12-08 decision ("every used sound is credited in the roll") was made for the full film. Please confirm the text file is enough for reels, or ask for a short credits card at the end of each part.
2. **Caption look.** Captions are bold, 7 % of frame height, bottom margin 22 % of the height on 9:16 (above the platform buttons and caption area), white with a black outline. The check here is automatic (band brightness). It needs one look on a phone.

## Where the design is silent: the option picked

- **No change to the player.** `render/player.mjs` and `player.html` are untouched, because their file hash is part of every shot's `inputs_hash` and an edit would mark every film's clips stale. A cut renders from a derived view in `render/cuts/<cut>/` (git-ignored): `shots.json` with the cut's frame size, and copies of the set glbs whose cameras are re-aimed by `tools/lib/reframe.mjs`. A film without `cuts` never enters this path.
- **Camera rule.** Position, keyed path and vertical field of view are kept; the horizontal view narrows with the frame. Per frame the camera yaws about the world up axis by the smallest angle that puts the subject within 0.3 of the half-width from centre (the centre third). Overrides `cuts.reels.camera`: `offset` (yaw by `yaw_deg`), `dolly_back` (move back along the view axis by `distance`), `none`.
- **`cuts` in shots.json** is either a list (`["full","reels"]`) or an object (`{"reels": {"camera": "dolly_back"}}`). `cuts`, `subject` and `loop` are not part of `inputs_hash`; the cut clip hash is the shot hash plus cut id, aspect, size and camera rule.
- **Reel-only shots** come after the last full-cut shot in `shots.json` (the vendored validator wants contiguous frames). They may name `camera_from: "<shot>"` to reuse another shot's camera, stretched to their length, so no set has to be exported again. Shots with renderer `blender` are not rendered for reels (reported as `needs_blender`).
- **`[[reel: part N]]`** is a note on the cue line of a dialogue block (`MARA [[reel: part 1]]`) or inside an action paragraph; that block is in the reels only. Several parts: `[[reel: part 1,2]]`. A note on a line of its own before the block is not read as a mark (the line counts as blank).
- **Loop steps in shots.** A reel-only shot may carry `loop: {head_fake, rehook}` frame marks; `validate_shots_ext` uses them and the first character on screen for the timing rules (first character on screen by 3 s, no stretch over 10 s without a new beat, head fake at least 5 s before the end, rehook in the last 2 s; all warnings).
- **`reel-split.md` format.** `## Part N · <beats> · ~NN s` followed by `- Stakes:`, `- Big question:`, `- Head fake:`, `- Rehook:`, `- Cut point:` and `- Shots:` lines (`S01, S02, R01[24:672]`). The `## Story-loops` section of `plot-check.md` is required only when reels are on.
- **Sound per cut.** An ambience, sfx or music item may carry `cuts: ["reels"]`; without it the item is in every cut. Reel-only dialogue is left out of the full mix.
- **Beat sync** is off unless `cuts[].beat_sync` is true and `audio/beats.json` exists. A cut moves to the nearest beat within 0.25 s by shortening or lengthening the outgoing shot, never past the clip end and never taking the part out of 30-60 s.
- **Gate.** `compose --final --cut reels` passes on `reviews.final_cut.status` or `reviews.final_cut.cuts.reels` being `approved`. Rendering reel finals does not reopen a finished final stage.
- **e2e time.** `npm run e2e` is now two runs: `node tools/e2e.mjs --no-cuts` (the old one-cut run, about 26 s) and then the run with the reels cut, which renders two 1080x1920 parts in software WebGL: about 6 minutes on this box.

## Limits of this verification

- The re-aim was rendered on the fixture sets and on one set exported with the `bpy` module in the cloud. No film made in the laptop's live Blender has been rendered as reels yet.
- Nobody has watched the reels: framing, caption readability and whether the cut points feel right are unjudged. The fixture reels are 31 s of placeholder tones and boxes.
- librosa was run on a synthetic click track only (it reported half tempo, 62.5 instead of 125 BPM, with correct beat positions). Real music was not tried.

## Found while building

- `render --final --cut reels` set a finished final stage back to `in_progress`; fixed (a cut render leaves a `done` final stage).
- Beat times were never found for a music file with no recorded duration (`0 * Infinity`); fixed, and the e2e run now fails if no cut moves with the stand-in beats.
- The committed `films/_smoke/production-manifest.json` is stale against `main` itself (sync changes its hashes with the `main` tools too); left as is.

## Second pass (independent check, 2026-12-12, same kind of box)

Every command below was run again from a fresh checkout of the branch.

| what | command | result |
|---|---|---|
| contract | `node tools/workflow_check.mjs` | exit 0, `8 stage(s), 18 skill(s), 20 stage tool(s)` `OK` |
| e2e | `npm run e2e` (now `--no-cuts` run, then the cuts run) | exit 0: `E2E PASS in 28 s` (17.42 s) then `E2E PASS in 350 s`, reel parts 30.71 s and 30.00 s |
| specs | `npm run spec:validate` | exit 0, `19 passed, 0 failed` |
| 4.2 | `node tools/e2e.mjs --keep` on a copy of `main` against `node tools/e2e.mjs --no-cuts --keep` here | manifests equal apart from timestamps and `mix_hash`; decoded video and audio of the draft film, the final film and the three final clips are identical (ffmpeg `-f md5`) |
| 4.2 | `render --final --shots S01 --force` on a film with cuts (full cut rendered through `render/cuts/full/`) against the `main` clip | decoded frames identical |
| reels added later | finished one-cut film (`--no-cuts --keep`), then `manifest reset --from shots`, `manifest set cuts`, cuts fixture files, `cut_plan`, `tts_mock`, `render --final --cut reels`, `mix --cut reels`, `reviews.final_cut.cuts.reels approved`, `compose --final --cut reels` | 2 parts 1080x1920, 31.00 s and 30.00 s; sha256 and mtime of `out/*-final.mp4`, `out/*-draft.mp4`, every full-cut clip and `audio/mix.wav` unchanged; `outputs.final` unchanged; `compose --final` (full) still refused; stages set back to `done` with `manifest set`; `manifest validate` exit 0 |
| late stakes | fixture with S01 and S02 emptied of characters | `WARNING  part 1 (reels): first character on screen at 4.00 s; stakes or question must land by 3 s (3 s rule)` |
| estimate | part 1 heading changed to `~75 s` | `plot_lint --gate` exit 1, `part 1: estimate 75 s is outside 30-60 s` |
| missing files | `render`, `mix`, `compose --cut reels` on `films/_smoke` (no cut plan); reels on without `plot/reel-split.md` | clear message, no stack trace; `cut_plan` exit 1, nothing written |
| line endings | `plot/reel-split.md` with CRLF | `plot_lint` and `cut_plan` read it the same |
| beats | `node tools/beats.mjs <film> --python <scratch venv>` (librosa 1.0.1) on an 8 s click track at 120 BPM; then without `--python` | `120.19 BPM, 15 beat(s)`, exit 0; exit 3 with the message |
| `films/_smoke` | `manifest sync` with these tools and with the `main` tools | same manifest apart from `updated` |

Found and fixed in this pass:

- **`plot_lint` failed a film that does not use reels.** Any `plot/reel-split.md` was linted, so a file in the earlier free format (the story-loops skill wrote `Part N · S0x-S0y · ~45 s` before this change) made `plot_lint` exit 1 on a film without the reels cut; `main` exits 0 on the same folder. Now the problems of that file are findings only when the reels cut is on; otherwise they are printed and do not fail. The `--no-cuts` e2e run checks it.
- **The default e2e no longer ran a film without cuts.** With the overlay on by default, the path every existing film takes (no `cuts` in shots.json) was only run by `--no-cuts`. `npm run e2e` now runs both.
- **Reels added to a finished film.** `manifest set <film> cuts ...` is refused while the final stage is `done` (no reel part exists yet). The `--from shots` reset comes first; the studio skill now says so, and how the full cut's stages get back to `done` without rendering or composing it again.
- This file said the `[[reel: part N]]` note goes on its own line; the tools read it on the cue line or inside the paragraph (corrected above).

Left as it is, for the maintainer to know:

- The reels-added-later path is checked by hand (row above), not by `npm run e2e`.
- `render.mjs` syncs and saves the manifest before it reports a missing cut plan (it did the same before any other early exit on `main`).
- The commit author field is the cloud session's git identity; a squash merge replaces it.

## Merge of main (voice QA, PR #10), 2026-12-13

`origin/main` at 9386b99 merged into this branch. Conflicts in `MEMORY.md`, `README.md` and `tools/e2e.mjs`: both sides kept. In the e2e sound stage the voice QA round trip (a line fails, the mix leaves it out, `compose --final` refuses, re-check passes) runs after the reels-only music is fetched and before the mix, the beat markers and the part mixes (the first mix sets the sound stage `done`, after which the manifest rightly refuses a new `needed` sound, so the music has to be in place before it). How the two changes meet: `mix.mjs --cut reels` leaves a `qa: "fail"` line out of every part mix (the part's mix hash changes with it), `compose --final --cut reels` is refused like the full film, and the burned-in captions now skip a `qa: "fail"` line (one added line in `compose.mjs`), so a draft reel shows no caption for a line that is not heard. After the merge: `node tools/workflow_check.mjs` exit 0, `npm run spec:validate` 19 passed, `npm run e2e` exit 0 (both runs, with the voice_qa steps and the reel outputs).

## Merge of main (language versions PR #15, render look PR #11), 2026-12-13

`origin/main` at ecf4f28 merged into this branch: 44 conflict hunks in 13 files, every hunk resolved with both sides kept. `tools/workflow.json` and `tools/manifest.schema.json` were merged as JSON (three-way, arrays and objects united), the rest by hand.

Where the three changes meet, and what was decided:

- **A cut gets the film's look.** The player reads `direction/look.json`, `direction/sets.json`, film-relative LUT files and the sets' HDRIs from the folder it is given, and a cut renders from the derived view `render/cuts/<cut>/`, which held only `shots.json` and the set glbs. `render.mjs` now copies those files into the view at the same relative paths (only when changed; a file the film lacks is removed from the view) and passes `mode` to the player (depth of field is final-only). The look and HDRI parts of `inputs_hash` reach the cut clips through `cutClipHash`, so a look change stales them. The cuts fixture `sets.json` lacked the yard `hdri` that the base fixture gained; it has it now, otherwise the cuts run lost the HDRI when the shots-stage files were laid over.
- **`render --check-exposure` on a film with cuts** goes through the same view: the full cut without its reel-only shots by default, the reels cut at its size and cameras with `--cut reels`. Checked by hand on the kept e2e folder: `--check-exposure --cut reels --json` gives kitchen mean RGB 0.168, 0.202, 0.272 with look.json and 0.293, 0.301, 0.359 without (darker and cooler, as for the 16:9 film).
- **Cut x language (language task 2.3) is not built.** Reel parts exist in the primary language only: `mix --cut reels --lang <other>` and `compose --cut reels --lang <other>` exit 2 before any work and write nothing; `--lang all` with `--cut reels` prints a notice and makes the primary-language parts; `--lang <primary>` is the same as no `--lang`. Reel captions use the primary language's font from `tools/data/caption-fonts.json` when it names one. The reel credit text names the primary voice only. Written down in the tool headers and the studio, sound and render-three skills.
- **Reel-only lines are translated and voiced.** A language screenplay must hold every line id of the shot plan, so `R01_01`..`R01_04` are in the cuts fixture's Malayalam screenplay (`tools/fixtures/e2e/cuts/langs/`); the language mix and versions leave them out like the full cut does.
- **One caption track.** `compose` burns the language captions for `--lang` on the full film, the cut captions for reel parts (or the full cut with `captions: true`); `--no-captions` now leaves both out.
- **`screenplay.mjs readDialogue`** returns `id`, `at` (languages) and `reel` (cuts) on every block. `shotInputsHash` leaves out `cuts`/`subject`/`loop` and takes the look and HDRI inputs. `manifest init` takes `--cuts` and `--langs`; `validate` runs both sets of checks; the edit/final stage outputs list the film, the language versions and the reel parts.

| Check | Command | Result |
|---|---|---|
| syntax | `node --check` on every `tools/*.mjs`, `tools/lib/*.mjs`, `render/*.mjs`; JSON parse of `workflow.json`, `manifest.schema.json`, the fixture `sets.json` | all pass |
| contract | `node tools/workflow_check.mjs` | exit 0, `8 stage(s), 18 skill(s), 24 stage tool(s)` `OK` |
| specs | `npm run spec:validate` | exit 0, `18 passed, 0 failed` |
| e2e, one cut | `node tools/e2e.mjs --no-cuts` | exit 0, `E2E PASS in 78 s` (19.79 s film); voice_qa, look/exposure and language steps all `ok` |
| e2e, reels | `node tools/e2e.mjs` | exit 0, `E2E PASS in 604 s`, 142 `ok` lines: voice_qa steps, glb_lights and the three exposure checks (through `render/cuts/full/`), look applied (kitchen 0.159, 0.192, 0.259 against 0.288, 0.295, 0.347 without look.json), reel parts 30.71 s and 30.00 s at 1080x1920 with captions, the language pass (6 ml lines, same picture, Malayalam caption match 1.000), then the cut x language steps (two refusals with exit 2, `--lang all` makes 2 English parts, full film and language finals unchanged, `manifest validate` exit 0) |

The two e2e runs were started one after the other by hand (the same two commands as `npm run e2e`), on the GPU-less cloud box with software WebGL. The reels run takes about 10 minutes there now; `render --final --cut reels` alone took 330 s and `compose --final --cut reels` 89 s.
