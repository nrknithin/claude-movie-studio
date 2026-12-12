## 1. Exposure

- [ ] 1.1 blender-build skill and the shim build path: convert light W to three.js units at export (KHR_lights_punctual); record the factor in `sets.json`.
- [ ] 1.2 Player: ACES tone mapping, `exposure` per scene from `look.json`.
- [ ] 1.3 `render.mjs --check-exposure`: middle frame per set, measured after post effects, fail above 5 % clipped pixels.

## 2. Look

- [ ] 2.1 Use three.js add-ons only (EffectComposer, UnrealBloomPass, BokehPass, LUTPass, OutputPass); keep the existing `look_params`.
- [ ] 2.2 Player post chain: bloom, vignette, grain, LUT, depth of field (final only).
- [ ] 2.3 cine-direction: `look` block in the director card → `direction/look.json`; preproduction_check validates it.

## 3. Poly Haven

- [ ] 3.1 `tools/polyhaven.mjs search|fetch` with `POLYHAVEN_MOCK=1` fixtures; records in `assets/library/LICENSES.csv`.
- [ ] 3.2 `sets.json` `hdri`; the player loads it as environment light.
- [ ] 3.3 Credits line for Poly Haven assets.

## 4. Verify

- [ ] 4.1 The bpy test set renders with under 5 % clipped pixels.
- [ ] 4.2 The same shot with and without the look block: frame diff shows the grade applied.
- [ ] 4.3 `workflow_check` and `npm run e2e` exit 0, the e2e film uses a look block and an HDRI.
