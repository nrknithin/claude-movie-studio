## 1. Models and rigs

- [x] 1.1 Character registry: `look`, reference image path, `model` source; character-build skill.
- [ ] 1.2 Generation through the available `generate_3d` tool with per-use consent; save to `export/characters/`.
  - Open: no model was generated (paid, needs the user's OK for each character). Built and tested without it: the consent rule in the character-build skill, the manifest fields `characters.<name>.model.{source, generator, approved, credit}`, and the "no model, nothing generated, listed at the gate" path.
- [ ] 1.3 `tools/rig.mjs` with `manual` and `make-it-animatable` backends; `unirig` documented for the laptop GPU.
  - Done: `manual` (tested in e2e), `unirig` documented (skill and tool help). Open: the `make-it-animatable` backend is written from the Space's published API description but has never been run; it needs `HF_TOKEN` and the user's OK to spend ZeroGPU quota (about 60 s per rig).
- [x] 1.4 `glb_inspect --rig` (design 1).

## 2. Motion and player

- [x] 2.1 Motion library with licence records (design 3).
- [x] 2.2 `shots.json` `characters[]`; `validate_shots_ext` checks marks, clips and line ids.
- [x] 2.3 Player: load, retarget, place, blend, lip sync (design 4-5).
- [x] 2.4 Director gate: turnaround and first frames.

## 3. Verify

- [x] 3.1 One CC0 rigged character walks to a mark and speaks one mock line in the e2e film; `npm run e2e` exits 0.
- [x] 3.2 A rig missing `LeftUpLeg` → `glb_inspect --rig` exits 1 naming the bone.
- [x] 3.3 Interrupt and resume a character shot: finished frames skipped, the hash unchanged on rerun.
