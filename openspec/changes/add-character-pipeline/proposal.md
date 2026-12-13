## Why

The sets and cameras work, but the cast doesn't appear as moving people: the pipeline has no character models, rigs or animation. The tools for this are now available: text- or image-to-3D generators (Hunyuan3D, and the `generate_3d` tools of the Blender and Higgsfield MCPs) make models, automatic riggers (Make-It-Animatable, UniRig, its successor SkinTokens) add skeletons and skin weights, and three.js plays skeletal animation from glb.

## What Changes

- **Character build stage** (new capability, run inside the shots stage after the sets): for each character in the registry:
  1. **Model:** a user-supplied glb, or a generated one (paid generator, user OK per use, the character registry's look description and a reference image as input). Saved to `export/characters/<name>.glb`.
  2. **Rig:** an automatic rigger through `tools/rig.mjs` with backends `make-it-animatable` (hosted, runs anywhere), `unirig` (needs a CUDA GPU with more than 8 GB, so laptop or hosted) and `manual` (the user supplies a rigged glb). The result must pass `glb_inspect --rig`: a humanoid skeleton with the standard bone names after retargeting, and skin weights on every vertex.
  3. **Motion library:** `assets/library/motions/` with clips (idle, walk, run, sit, turn, look, fall, scared, reach), each with a licence record. Only licences that allow redistribution and use in a film, like the sound policy.
- **Shot plan:** each shot lists `characters[]` with `at` (a set mark node), `action` (a motion clip or sequence with start times), `look_at`, and for speaking characters the dialogue line id.
- **Player:** loads character glbs, retargets the clips to the skeleton, places characters on set marks, blends actions, and drives the jaw or visemes from the dialogue WAV's loudness (simple lip sync).
- **Director gate:** shows a character turnaround frame per character and the first frame of each shot with characters.
- Faces and close-ups with generated models are often weak. The director card records per film whether close-ups use characters or cut away (hands, silhouettes, objects), which suits the horror of The Estate House.

## Capabilities

### New Capabilities

- `character-build`: Character models, Automatic rigging, Motion library.

### Modified Capabilities

- `shot-rendering`: Characters in shots.

## Impact

- New: `tools/rig.mjs`, `glb_inspect --rig`, `export/characters/`, `assets/library/motions/` with `LICENSES.csv`, a `character-build` skill, player character loader, retargeting and lip sync.
- Paid and GPU: generation is paid per use. UniRig needs a GPU, and the cloud box has none. The hosted Make-It-Animatable backend needs a Hugging Face token (`HF_TOKEN`, a `<token>` line in `.env.example`, saved through the environment's credential form) and is limited by ZeroGPU quota: anonymous calls from the cloud are rate-limited (HTTP 429, see `feasibility.md`).
- `workflow.json`: character build inside the shots stage. `films/_e2e` gets one character (a small CC0 rigged model, no generation in e2e).
- Depends on: `add-end-to-end-workflow-check`, `improve-render-look`. After Milestone 1 (scope gate). Largest change of the set; risk high.

Feasibility test runs: see `feasibility.md` in this change.
