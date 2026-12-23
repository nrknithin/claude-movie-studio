---
name: character-build
description: This skill should be used when the film pipeline reaches the character build inside the shots stage, or when the user asks to "add a character model", "rig a character", "make the cast move", "add a motion clip" or "lip sync". It gives each on-screen character a rigged glb in films/<title>/export/characters/, checks the rig, manages the motion clip library and its licences, writes the character review for the director gate, and writes the lip-sync envelopes after the voices stage.
---

# character-build (shots stage)

Pipeline position: stage 4 (shots), after `direction/shots.json` validates and **before the director gate is asked**, so the gate can show the review frames. Nothing here needs Blender. State lives in the manifest (`characters`, `motions`).

## Hard rules

- **Generating a model is paid and needs the user's OK for each character** (AskUserQuestion: which character, which generator, the look text and reference image that will be sent). Without that OK call no generator: `characters.mjs plan` lists the character as missing and the director gate shows it. Generators: the `generate_3d` tool of the Blender MCP or the Higgsfield MCP, whichever the session has.
- The hosted rigger (`--backend make-it-animatable`) uses network and the user's Hugging Face ZeroGPU quota (about 60 s per rig; 3-5 rigs a day on a free token). Ask before the first call of a session. It needs `HF_TOKEN` (repo `.env` or the cloud environment's credential form; never print it).
- UniRig needs a CUDA GPU with more than 8 GB of video memory. It cannot run in the cloud session. Run it on a machine that has one, then pass its output through `--backend manual`.
- Motion clips: CC0 and CC-BY only in git. NC, ND, SA and Sampling+ are refused. A clip that may be used in a film but not redistributed (for example a store or Mixamo download) goes to `assets/library/motions/local/` (git-ignored) with `--local` and is still credited.
- A failed rig never stops the film: the character is shown in a static pose and the review lists a warning.

## Steps

1. **Registry.** Each cast file `characters/<id>.md` gets three frontmatter fields: `look:` (one line the generator can use: build, clothes, hair, age), `reference_image:` (a path under the film folder, or empty) and `model:` (`supplied`, `generate` or empty).
2. **Model.** Put the glb at `films/<title>/export/characters/<slug>.glb` (`<slug>` = the name in lower-case kebab). Either the user supplies it, or, after the per-use OK, generate it from `look` and `reference_image` and record it: `node tools/manifest.mjs set films/<title> characters.<Name>.model.source generated`, `...model.generator "<tool and model>"`, `...model.approved "<date, who>"`, and `...model.credit "<text>"` when the licence asks for credit. The model must stand in a T-pose, facing +Z, feet on y = 0, in metres.
3. **Rig.** `node tools/rig.mjs <in.glb> films/<title>/export/characters/<slug>.glb --backend manual|make-it-animatable|unirig`. It renames the bones to the standard names (Hips, Spine, Neck, Head, Left/Right UpLeg, Leg, Foot, Arm, ForeArm, Hand; Mixamo and common Blender spellings are recognised), checks the rig and writes `<slug>.rig.json`. Exit 1 = failed: the output still holds the model, shown static.
4. **Check.** `node tools/glb_inspect.mjs films/<title>/export/characters/<slug>.glb --rig` must print `RIG OK` (exit 1 names each missing bone and counts vertices without a skin weight).
5. **Shot plan.** In `direction/shots.json` a character with a model is an object in `characters[]` (rules in `tools/lib/characters.mjs`, checked by `validate_shots_ext.mjs`):
   ```jsonc
   { "name": "Mara", "at": "MARK_door",
     "action": [ { "clip": "walk", "to": "MARK_gate", "end": 130 }, { "clip": "idle", "start": 130 } ],
     "look_at": "MARK_gate",        // a mark, "camera" or another character of the shot
     "line": "S03_01" }             // the dialogue line this character speaks: <shot>_<nn>
   ```
   `at` and `to` are empty nodes named `MARK_<name>` in the set glb (blender-build adds them; `scene_continuity.mjs` reports `GLB_MARK_MISSING`). A plain name in `characters[]` still means a `CHR_<NAME>` node of the set.
6. **Motion library.** `node tools/motions.mjs list` shows the clips (idle, walk, run, sit, crouch, turn, look, fall, scared, reach: procedural CC0 placeholders). Add a clip with `node tools/motions.mjs import <file.glb> --as <clip> --licence <id> --url <source> --credit "<text>" [--loop] [--local]`; `node tools/motions.mjs check` must exit 0. Clips play on any rig with the standard bone names; the clip and the character must both rest in a T-pose.
7. **Plan and review.** `node tools/characters.mjs plan films/<title>` writes the manifest `characters` and `motions` and `direction/character-review.md` (exit 1: a clip is missing or its licence is refused). `node tools/characters.mjs review films/<title>` also renders a turnaround per model and the first frame of every shot with a model into `render/review/characters/`. Show the review file and the frames at the director gate, with every warning (no model, static pose, no lip sync).
8. **Render.** `node tools/render.mjs` logs each character, its mark and its clips per shot. Character glbs and clip files are part of the shot's inputs hash, so a changed model or clip renders the shot again and nothing else. The model stands in the set's own scene, so the set's lights, HDRI, fog, `direction/look.json` grade and post effects apply to it, and `render --check-exposure` checks frames with the model in them. With `--cut reels` the cut's view (`render/cuts/reels/`) gets a copy of the model glbs and `lipsync.json`, and a 9:16 camera whose subject is a character model (`subject: "CHR_<NAME>"`, or the first character by default) is re-aimed at the model where it stands or walks on its marks.
9. **Lip sync (voices stage, after the lines exist and pass voice QA; a `qa` `fail` line gets no envelope).** `node tools/characters.mjs lipsync films/<title>` writes `direction/lipsync.json` (loudness per 1/30 s of each spoken line). Word-timed (change add-word-timed-lipsync): the file also holds, per line, the words with times (`timing`: QA word timestamps when the recogniser gave as many words as the text, else an even split by syllables over the speech span), `mouth` shapes held at least 2 frames, and per character seeded `blinks` (every 2.4-4.2 s, never inside a word; need a blink morph target); a shots.json character entry may add `expression`, `expressions` [{word, name}] and `looks` [{word, target}], switched 0.1 s before the word. An older lipsync.json (envelope only) still renders. The speaking shots turn stale; `node tools/render.mjs films/<title> --draft` renders only those again. The jaw opens on a `Jaw` bone or a `mouthOpen` morph target; a model with neither keeps its mouth shut (the review warns). **Language versions**: one picture for every language, so the envelopes come from the primary language (manifest `languages[0]`); `--lang <other>` exits 2, and the other versions are dubbed over those mouths. **Cuts**: the speaking shots' clips of every cut turn stale too (`node tools/render.mjs films/<title> --draft --cut reels`).

## Close-ups

Generated faces are often weak. The director card records per film whether close-ups show the character model or cut away (hands, silhouettes, objects). Follow it when writing shots.

## Limits (say so when they matter)

- Retargeting is by bone name and rest pose: a model that does not rest in a T-pose facing +Z will move wrongly. Fix the rest pose in Blender first.
- The library clips are procedural placeholders. Replace them with captured clips when licensed ones are available.
- Lip sync is loudness only (no visemes).
