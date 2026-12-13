## Decisions

1. **Bone names.** Rigs are retargeted to one humanoid naming (the Mixamo-style set: Hips, Spine, Neck, Head, LeftUpLeg, ...), so every motion clip works on every character. `glb_inspect --rig` checks the required bones.
2. **Backends are adapters.** `tools/rig.mjs <in.glb> <out.glb> --backend <id>`. Each backend is a small module that uploads or runs, downloads, renames bones and verifies. A failed rig never blocks the film: the character falls back to a static pose and a director-gate warning.
3. **Motion licences.** Same rule as sound: each clip has `licence`, `source_url`, `credit`. Clips with licences that forbid redistribution in a public repo are kept out of git (`assets/library/motions/local/`, git-ignored) and still credited.
4. **Lip sync.** Amplitude envelope of the line's WAV at 30 fps → jaw bone rotation or a `mouthOpen` morph target when present. Visemes are out of scope here.
5. **Determinism.** Character animation is sampled at film time like the cameras, so renders stay resumable and hashes stable (the inputs hash includes character glbs and clip files).
