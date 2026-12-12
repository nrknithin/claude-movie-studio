## Feasibility runs (2026-12-11, Linux cloud session: 4 cores, 16 GB, no GPU, software WebGL)

Test runs to find out what works on the cloud box before building anything. Scratch files only; nothing was committed from them.

| Check | Result |
|---|---|
| What exists | `render/player.mjs` already supports `look_params` in `shots.json`: tone mapping (AgX, ACES, Neutral and others), exposure, contrast, saturation, vignette and grain, plus an `AnimationMixer`. |
| Post effects | three.js 0.186.1's own add-ons (`EffectComposer`, `UnrealBloomPass`, `BokehPass`, `OutputPass`, also `LUTPass` and `FilmPass`) run in headless Chrome with SwiftShader. Test frame at 540x960 in about 1.3 s, including load. **No new dependency is needed**, so the plain `postprocessing` library is dropped from this change. |
| Poly Haven | `api.polyhaven.com` and `dl.polyhaven.org` are reachable from the cloud. A 1k HDRI (1.6 MB) loads with `HDRLoader` and lights the scene as the environment. |
| Clipping | 0.00 % clipped without post effects, 0.43 % with bloom at strength 0.8 (too strong). The exposure check must measure the final frame **after** post effects. |
