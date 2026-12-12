## 1. Models and rigs

- [ ] 1.1 Character registry: `look`, reference image path, `model` source; character-build skill.
- [ ] 1.2 Generation through the available `generate_3d` tool with per-use consent; save to `export/characters/`.
- [ ] 1.3 `tools/rig.mjs` with `manual` and `make-it-animatable` backends; `unirig` documented for the laptop GPU.
- [ ] 1.4 `glb_inspect --rig` (design 1).

## 2. Motion and player

- [ ] 2.1 Motion library with licence records (design 3).
- [ ] 2.2 `shots.json` `characters[]`; `validate_shots_ext` checks marks, clips and line ids.
- [ ] 2.3 Player: load, retarget, place, blend, lip sync (design 4-5).
- [ ] 2.4 Director gate: turnaround and first frames.

## 3. Verify

- [ ] 3.1 One CC0 rigged character walks to a mark and speaks one mock line in the e2e film; `npm run e2e` exits 0.
- [ ] 3.2 A rig missing `LeftUpLeg` → `glb_inspect --rig` exits 1 naming the bone.
- [ ] 3.3 Interrupt and resume a character shot: finished frames skipped, the hash unchanged on rerun.
