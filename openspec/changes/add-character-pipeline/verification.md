# Verification: add-character-pipeline

Run on 2026-12-12 in a Linux cloud session (4 cores, no GPU, software WebGL with `CAPTURE_FLAGS=--enable-unsafe-swiftshader`, Node 22.23, ffmpeg and Chrome present). No paid or generative call was made: no `generate_3d`, no TTS, no hosted rig.

State: 9 of 11 tasks done. Tasks 1.2 and 1.3 are open (see "Open tasks"). The change is **not archived**.

## Checks

| check | command | result |
|---|---|---|
| workflow contract | `node tools/workflow_check.mjs` | exit 0: `8 stage(s), 19 skill(s), 21 stage tool(s)`, `OK` |
| end-to-end | `npm run e2e` | exit 0: `E2E PASS in 36 s`, final 20.42 s, resume skipped S01 |
| specs | `npm run spec:validate` | exit 0: `19 passed, 0 failed` |
| this change | `npx openspec validate add-character-pipeline --strict --no-interactive` | `Change 'add-character-pipeline' is valid` |
| smoke film | `node tools/render.mjs films/_smoke --draft --fallback --ignore-gate`, then `node tools/manifest.mjs validate films/_smoke` | 3 shots rendered, `manifest valid` (the film has no character models; its manifest was put back with `git checkout`) |
| env keys | `node tools/env_keys_check.mjs` | exit 0 (no `.env` in the cloud) |

## Verify tasks

| task | command | expected | actual | result |
|---|---|---|---|---|
| 3.1 | `npm run e2e` | the fixture character walks to a mark, speaks one mock line, e2e exits 0 | S01: Mara (`export/characters/mara.glb`, built by `tools/fixtures/make_character_glb.mjs`, rigged with `rig.mjs --backend manual`) walks from `MARK_stove` to `MARK_table`, then idles, looks at Odd and speaks line `S01_01` (mock WAV); S03: she walks from `MARK_door` to `MARK_gate`. Exit 0. Frames from the final clips were looked at: the figure walks with the arms down and the legs swinging. | PASS |
| 3.2 | e2e step `glb_inspect --rig (no LeftUpLeg)`: `node tools/glb_inspect.mjs <run>/export/characters/src/noleg.glb --rig` | exit 1, names the bone | exit 1, `RIG ERROR  missing bone LeftUpLeg` (e2e fails if that text is absent) | PASS |
| 3.3 | e2e steps `render --draft (interrupted)`, `(resume)`, `(rerun)`, `character shot hash stable` | the finished character shot is skipped, its hash does not move | the render was killed after S01 (the character shot); the resume skipped S01 and rendered S02, S03; every `inputs_hash` equals the value before the interrupt; a third run printed `rendered=[]` | PASS |

## What the e2e run exercises (new steps)

- `make_character_glb` writes a rigged model with `mixamorig:` bone names; `glb_inspect --rig` exits 1 on it; `rig.mjs --backend manual` renames the bones; `glb_inspect --rig` exits 0.
- Broken rigs: no `LeftUpLeg` (exit 1, bone named), head vertices without weights (exit 1, `vertices have no skin weight`), `rig.mjs` on the broken rig (exit 1, the static fallback glb is written), `rig.mjs --backend make-it-animatable` with `RIG_OFFLINE=1` (exit 1 before any network call).
- `motions.mjs check` exits 0 on the 10 committed clips.
- `characters.mjs plan`: manifest `characters` (Mara `rigged`, backend `manual`; Odd `missing`), manifest `motions` (walk, idle with credit), `direction/character-review.md` with the line `Odd: no model`. Nothing is generated for Odd.
- `characters.mjs review`: `render/review/characters/mara_turnaround.png`, `S01_first.png`, `S03_first.png` exist. The tool fails when a turnaround looks the same from every side.
- Render log: `[S03] character Mara at MARK_door: clip walk to MARK_gate from frame 96`.
- Retarget: frame 120 rendered with the plain rig and with a rig whose bones have different local axes (`make_character_glb --twist`); PSNR `inf` (identical; the step needs 40 dB or more).
- `characters.mjs lipsync` after the mock voices: `direction/lipsync.json` has an envelope for `S01_01`; only S01 turns stale; `render --draft` prints `rendered=[S01]`.
- `out/credits.txt` has the section `ANIMATION` with `Motion "walk": procedural clip, claude-movie-studio (CC0)`.
- `render --final` runs the capture determinism check with the character in the scene (passes).

## Checks done by hand (not in e2e)

| what | command | result |
|---|---|---|
| lip sync changes the picture | frame 20 of S01 captured with and without `direction/lipsync.json` | the two PNG files differ |
| jaw and head turn on a twisted rig | frame 30 of S01, plain rig vs `--twist` rig | PSNR `inf` |
| unknown clip | shots.json with clip `dance`: `validate_shots_ext`, `characters.mjs plan`, `render.mjs --shots S01` | warning; `ERROR clip "dance" (S01) is not in assets/library/motions/`, exit 1; the shot fails with `missing motion clip "dance"` |
| bad character entries | `validate_shots_ext` on an entry with a bad mark, clip, start, look_at, line id and an extra key | 6 errors, exit 1 |
| motion licences | `motions.mjs import` with `CC-BY-NC-4.0`; with `Store licence`; with `Store licence --local`; then the local clip copied into the git folder and `check` | refused, exit 1; refused, exit 1 (`pass --local`); imported into `local/`; `check` reports it, exit 1. The test clip was removed afterwards. |
| generated model record | `manifest set <film> characters.Odd.model.source generated`, then `characters.mjs plan` and `manifest validate` | the value is kept by `plan`; `manifest valid` |
| rig backends | `rig.mjs --backend unirig`; `--backend make-it-animatable` without `HF_TOKEN`; a missing input file; no arguments | exit 1 with the reason and a static copy; exit 1 `needs HF_TOKEN`; exit 1; exit 2 |
| library is reproducible | `make_character_glb --motions <scratch>/motions` compared with `assets/library/motions/` | identical files |

## Review pass (second run, same day, same kind of box)

All three checks were run again from a fresh checkout: `node tools/workflow_check.mjs` exit 0, `npm run e2e` exit 0 (`E2E PASS`, 36 s and 48 s), `npm run spec:validate` exit 0 (`19 passed, 0 failed`). The smoke film rendered (3 shots) and validated. No paid or hosted call was made.

Found and fixed:

| finding | fix | proof |
|---|---|---|
| A failed rig was animated, not shown static. The player called a model static only without a skinned mesh or a Hips bone, so a rig without `LeftUpLeg`, or with weightless vertices, played its clips while the review said "static pose" (spec: a failed rig falls back to a static pose). | `render/player.mjs` checks the raw glb with the rule of `rigReport` (no skin, a required bone missing, a mesh without the skin, a vertex without a weight). Such a model keeps its rest pose (no clip, no head turn, no jaw) and READY returns a `qc` line that capture and the render log print. A missing model is reported the same way. | by hand: frame 8 of S01 with `noleg-out.glb` and with `unweighted.glb` as Mara shows the T-pose at the mark; the good rig renders the same file as before the fix. New e2e step `failed rig -> static pose (player)` needs the line `qc: character Mara: ... missing bone LeftUpLeg ...; static pose`. |

Run by hand in this pass: the spec scenario "Character placed" (S03 of the kept e2e film with `{name: Mara, at: MARK_door, action: crouch}`: the render log prints `[S03] character Mara at MARK_door: clip crouch from frame 96`, frame 40 of the clip shows the figure crouched at the mark); the library rebuilt by `make_character_glb --motions` is identical to the committed files; `motions.mjs import` refuses `CC-BY-NC-4.0` and a store licence without `--local` (exit 1, nothing written); `rig.mjs` without `HF_TOKEN`, with `unirig` and with a missing input exits 1.

Left as they are (small):

- `vendor/escapement/studio_live.py` reads `characters[]` as names when it picks a camera target; an object entry is skipped there (no error), so the Blender auto-framing does not aim at character models. Needs the live Blender to change and test.
- Credits come from manifest `motions`, written by `characters.mjs plan`: run `plan` again after changing a clip in shots.json, before `compose`.
- The loop flag in a clip's `<clip>.json` is not in the inputs hash (the clip glb is).
- `characters.mjs lipsync` writes an empty `direction/lipsync.json` for a film without speaking models.

## Decisions where the design is silent or two parts disagree

1. **`characters[]` holds names or objects.** A name keeps its old meaning (a `CHR_<NAME>` node of the set glb), so existing films, the Blender shim and the other tools keep working. An object `{name, at, action, look_at, line}` is a character model. Rules live in `tools/lib/characters.mjs`.
2. **Line id** = `<shot id>_<nn>` (1-based index in the shot's `dialogue[]`), the prefix the voices stage already uses for WAV names.
3. **Character build runs before the director gate**, not after the sets. The proposal asks for both "after the sets" and "the gate shows a turnaround and first frames", and the gate comes before the sets are built. The review renders first frames with the placeholder set when the set glb does not exist yet.
4. **Lip sync is a file**, `direction/lipsync.json`, written after the voices stage by `characters.mjs lipsync`. The draft render happens before the voices exist, so the speaking shots render once with the mouth shut, then turn stale and render again. The envelope is in the inputs hash only for shots whose character model speaks.
5. **Standard bones**: 16 required (Hips, Spine, Neck, Head, and Left/Right UpLeg, Leg, Foot, Arm, ForeArm, Hand); Spine1, Spine2, shoulders, toes and Jaw are optional.
6. **Retarget** is by bone name and rest pose in model space: the clip and the character must both rest in a T-pose facing +Z. Rigs with other local bone axes work (tested); rigs with another rest pose do not.
7. **Motion library**: the 10 committed clips are procedural (sine swings and eased poses, written by `make_character_glb --motions`), released CC0. They keep the pipeline testable offline; they are not captured motion. `crouch` was added to the nine names in the proposal because the spec scenario uses it.
8. **A missing model does not fail the render**: the shot shows a labelled capsule at the mark and the review lists the character. A missing `MARK_` node or motion clip fails the shot (`--fallback` fills in).
9. **Fixture character**: built in code, so it is CC0 project work, not a downloaded model.
10. **`_smoke` manifest** was not re-committed: its hashes move with every player change, and the fixture has no character models.

## Open tasks

| task | what is missing | what it needs from the user |
|---|---|---|
| 1.2 | No model has been generated. The consent rule, the manifest fields and the "listed as missing" path are built. | An OK per character for a paid `generate_3d` call (Blender MCP or Higgsfield), then one real model through rig, review and render. |
| 1.3 | The `make-it-animatable` backend has never been run. Its request sequence follows the Space's `/gradio_api/info` (fetched once, read-only): upload, `/pipeline` with the Space's defaults, download the `Animatable Model` file. | `HF_TOKEN` in `.env` or the environment's credential form, and an OK to spend ZeroGPU quota (about 60 s per rig). UniRig stays a laptop or rented GPU job. |

## Not verified

- A generated or downloaded humanoid (real proportions, fingers, a non-identity bind pose from another tool). Only the box figure was rendered.
- The `mouthOpen` morph path (the fixture has a Jaw bone, not a morph target).
- Lip sync with a real voice: the mock line is a steady tone, so its envelope is flat.
- The `unirig` path (no GPU here) and the hosted rig (no token).
- `MARK_` empties exported from Blender: the set fixture writes them directly. The facing convention (+Z of the node) needs one check in the live Blender.
- Windows: the new tools use only Node and ffmpeg calls already used elsewhere, but were run on Linux only.

## Blocked hosts

None. `jasongzy-make-it-animatable.hf.space` answered one read-only request for its API description (HTTP 200). No rig call was sent to it.

## Merge of main, 2026-12-13

Merged `origin/main` (9386b99, voice QA, PR #10) into this branch. Voices stage order is now: lines, voice_post, `voice_qa`, then `characters lipsync` and the re-render of the speaking shots. `characters.mjs lipsync` gives a line with `qa: "fail"` no envelope (the mix leaves that line out, so the mouth stays shut) and restores it after the re-check. After the merge: `node tools/workflow_check.mjs` exit 0 (8 stages, 19 skills, 22 stage tools); `npm run e2e` exit 0 (102 steps, 53 s), with the voice QA steps (`voice_qa`, rerun, `--selftest`, qa-fail line left out of the mix and refused by `compose --final`) and this change's steps (rig, review, lip sync, the qa-fail line without an envelope and with it again after the re-check, no clip left stale); `npm run spec:validate` 19 passed, 0 failed.
