# Verification: improve-render-look

Run 2026-12-12 in a Linux cloud container (4 cores, no GPU; Node 22, ffmpeg 6.1.1, Chrome with software WebGL:
`CAPTURE_FLAGS="--enable-unsafe-swiftshader"` for every render; three.js 0.186.1). `<scratch>` is the session scratch
folder (nothing from it is committed). `E` = `films/_e2e-run` kept from `npm run e2e -- --keep`.
The Blender part ran under the cloud-only exception in CLAUDE.md: PyPI `bpy==5.3.0` in a venv under `<scratch>`, the
shim `vendor/escapement/studio_live.py` imported headless, never the `blender` binary, never `reset()`/`finish()`/
`arg()`/`install_lock_fix()`. `vendor/` is unchanged.

## Results

| task | command | expected | actual | result |
|---|---|---|---|---|
| 1.1 | bpy 5.3.0: sun 3 W/m2, point 1000 W, spot 1000 W exported with `export_import_convert_lighting_mode` SPEC (default), COMPAT, RAW | the factor between Blender's default and three.js units | SPEC: sun 2049, point/spot 54351.41; COMPAT: sun 3, point/spot 79.577 (= W/4pi); RAW: 3, 1000. SPEC/COMPAT = 683 for every light type; AREA lights are not exported | PASS |
| 1.1 | shim headless: live-test set `smoke` (steps 3-5, 8 at 128 px, 9); `S.export_set_glb(SET, path, expect_shots=[...], export_import_convert_lighting_mode="COMPAT")`; `node tools/glb_lights.mjs <scratch>/bpyfilm` | exporter takes the override (kwargs show COMPAT, nothing dropped); sun 3; factor recorded | `COMPAT kwargs mode: COMPAT dropped []`; `smoke: 1 light(s) key directional 3 -> ok`; sets.json `light_units {convention: three, factor: 1, ...}`; exit 0 | PASS |
| 1.1 | same set exported with Blender's default; `node tools/glb_lights.mjs <scratch>/bpyfilm_spec`; then `--convert`; then `--convert` again | exit 1 naming the set; converted x 1/683 and recorded; second run converts nothing | `smoke: 1 light(s) key directional 2049 -> unconverted`, exit 1; `-> converted now (factor 0.001464129)`, sets.json `light_units.factor 0.001464129`; second run `-> converted`, intensity still 3 | PASS |
| 1.2 | e2e step "look applied (darker, cooler)": `render.mjs E --check-exposure --json` with look.json (ACES, scene 1 `exposure_ev -1`, cool grade + `cool-night` LUT) and with look.json moved away | scene 1 darker and cooler than scene 2, and than itself without look.json | mean RGB kitchen (scene 1) 0.1594, 0.1917, 0.2588; yard (scene 2) 0.2962, 0.2914, 0.3150; kitchen without look.json 0.2884, 0.2950, 0.3467 | PASS |
| 1.3 | `node tools/render.mjs <scratch>/bpyfilm_spec --check-exposure` (default Blender units) | exit 1 naming the set and the clipped share | `exposure smoke: frame 60 (S02) clipped 19.41 % (limit 5 %), mean luma 0.2354  OVEREXPOSED`, `1 of 1 set(s) failed (smoke)`, exit 1 | PASS |
| 1.3 | e2e steps "glb_lights (yard unconverted)" exit 1, "render --check-exposure (over)" exit 1 with `exposure yard: ... OVEREXPOSED` and kitchen not named, "glb_lights --convert" exit 0, "render --check-exposure (ok)" exit 0 | as listed | all four steps `ok` in the run below | PASS |
| 2.1 | `git diff main -- package.json package-lock.json`; imports in `render/player.mjs` | no new dependency; only `three/addons/*` | no diff; EffectComposer, RenderPass, ShaderPass, UnrealBloomPass, BokehPass, OutputPass, LUTPass, HDRLoader, LUTCubeLoader from `node_modules/three/examples/jsm` | PASS |
| 2.1 / 2.2 | old player (`git show main:render/player.mjs`) against the new one, `capture.mjs --frames 24,72,120`, `films/_smoke` (`fallback=1`, no look.json), `cmp` on the PNGs | existing film unchanged | 3 of 3 frames byte-identical | PASS |
| 2.1 / 2.2 | the same on the e2e film with look.json and the hdri removed (fixture glbs), frames 24 and 120, `psnr` on the ground rows and on the rows above the horizon | glb content unchanged | ground rows PSNR inf (identical); rows above the horizon differ (average 24.4 dB): the empty background now shows `look_params.background` (#1b2230) where it was black, see Decisions | PASS (one intended difference) |
| 2.2 | e2e `render --final` (runs `capture.mjs --verify` first) on the fixture look: bloom 0.2, LUT, depth of field, vignette, grain | deterministic, clips rendered | exit 0, 19.9 s; frame 24 of S01 looked at: darker, blue grade, horizon edge blurred (depth of field), background colour shown | PASS |
| 2.3 | e2e steps "preproduction_check (no look block)" (card cut before `## Look`) and "(no look.json)" | exit 1 naming each | `[look] director card: no "## Look" section with a json look block`; `[look] direction/look.json missing (run node tools/look.mjs ...)`; both exit 1 | PASS |
| 2.3 | by hand on `E`: `"exposure": -3, "glow": 1`; scene key `"7"` and `"lut": "nope"`; card edited after look.json was written; restored card | exit 1 naming each; exit 0 at the end | `look.exposure: expected a number > 0 and <= 16, got -3`, `look: unknown key "glow"`; `look.scenes.7: no scene 7 in the manifest`, `LUT "nope" not found (render/luts/nope.cube)`; `direction/look.json differs from the card's look block`; restored: `OK`, exit 0 | PASS |
| 3.1 | e2e steps "polyhaven search (mock)", "polyhaven fetch hdri (mock)" with `POLYHAVEN_MOCK=1`, then file and CSV check | file under `assets/library/polyhaven/`, CC0 row with the source URL | `assets/library/polyhaven/hdris/fixture_sky_1k.hdr`; row `"polyhaven-fixture_sky","polyhaven",...,"CC0","https://creativecommons.org/publicdomain/zero/1.0/","https://polyhaven.com/a/fixture_sky",...,"1"` (mock marked) | PASS |
| 3.1 | live, no key: `node tools/polyhaven.mjs search hdris "overcast" --n 3`; `fetch hdri kloofendal_48d_partly_cloudy_puresky --film <scratch>/bpyfilm --set smoke` (twice); `fetch texture rock_wall_10`; `fetch model Camera_01`; `fetch hdri nope_not_real` | results; files with md5 checked; second run downloads nothing; unknown id exit 1 | `3 of 1003 hdris matching "overcast"`; hdri 1 file 1.44 MB, second run `0 downloaded`; texture 6 files 4.69 MB; model 11 files 2.44 MB; three CC0 rows; `HTTP 404 ... (unknown asset id?)` exit 1 | PASS |
| 3.2 | e2e: yard set with `hdri` + `hdri_intensity 0.6`, draft and final renders; by hand: hdri file moved away, `render.mjs E --check-exposure` and `--draft --shots S03 --force`; real Poly Haven hdri on the bpy set, `--check-exposure` | renders; missing file fails that set only | e2e renders exit 0; missing: `exposure yard: frame 120 (S03) FAILED: missing hdri assets/library/polyhaven/hdris/fixture_sky_1k.hdr` (kitchen ok), shot error `draft: missing hdri ...`; real hdri: `clipped 0.00 %, mean luma 0.1874` (0.1465 without it) | PASS |
| 3.3 | e2e check on `out/credits.txt` after `compose --draft` | an ASSETS section naming the asset | `ASSETS` / `"Fixture Sky (generated test gradient, not a Poly Haven asset)" by claude-movie-studio fixture (Poly Haven mock fixture, CC0)` | PASS |
| 4.1 | `node tools/render.mjs <scratch>/bpyfilm --check-exposure` (bpy set exported COMPAT) and on the converted default export | under 5 % clipped | `exposure smoke: frame 60 (S02) clipped 0.00 % (limit 5 %), mean luma 0.1465`, exit 0, for both (19.41 % before conversion) | PASS |
| 4.2 | see 1.2 (same frame with and without the look block, mean RGB) | the grade shows | 0.1594, 0.1917, 0.2588 with against 0.2884, 0.2950, 0.3467 without: luma 0.190 against 0.297 (36 % darker), blue/red 1.62 against 1.20 | PASS |
| 4.3 | `node tools/workflow_check.mjs`; `npm run e2e`; `npm run spec:validate` | exit 0 each; e2e uses a look block and an HDRI | `workflow contract: 8 stage(s), 18 skill(s), 21 stage tool(s)` / `OK`, exit 0; `E2E PASS in 52 s: films/_e2e-run/out/_e2e-run-final.mp4 (19.79 s), resume skipped S01`, exit 0; `Totals: 19 passed, 0 failed (19 items)`, exit 0 (after archiving, rerun: workflow_check OK, `E2E PASS in 55 s`, `Totals: 18 passed, 0 failed (18 items)`) | PASS |

Also: `node tools/render.mjs films/_smoke --draft --fallback --ignore-gate` then `node tools/manifest.mjs validate films/_smoke` -> `manifest valid`. The committed `_smoke` manifest carries the new clip hashes (the player version is part of every hash; the frames themselves are identical, see 2.1).

## Decisions where the proposal was silent (the simplest option that fits the existing tools)

- **No shim edit.** `vendor/` stays untouched. `S.export_set_glb` already passes extra keyword arguments to the exporter, so the blender-build skill exports with `export_import_convert_lighting_mode="COMPAT"`. For glbs that were exported with Blender's default, `tools/glb_lights.mjs --convert` multiplies every light by 1/683 and marks the glb. The factor is recorded in `sets.json` `sets.<set>.light_units`.
- **"three.js physical units"** means the scale the player needs without an exposure of 1/683: sun = Blender strength, point/spot = W/(4 pi) (Blender's COMPAT mode). The measured factor from Blender's default is 1/683 for every light type.
- **Clipped pixel** = any of R, G, B >= 254 in the 8-bit frame after the whole chain. The check renders at draft size unless `--final` is given, ignores the director gate and writes nothing.
- **Middle frame of a set** = the median of all frames its shots cover.
- **Look block format**: one fenced json block under `## Look` in the director card; `tools/look.mjs` writes `direction/look.json` `{version, source, film, scenes}`. Required keys: `exposure, contrast, grain, bloom, grade, scenes`. "Palette or LUT" is `grade` (`temperature`, `tint`, `lut`).
- **`exposure` stays a multiplier** (as in `look_params`); stops are `exposure_ev`. The spec's "exposure -1" for a night scene is `exposure_ev: -1`.
- **Order**: defaults < shots.json `look_params` < look.json film < look.json `scenes.<n>` < the shot's `look_params`. ACES is the default tone mapping only when a look.json exists; a film without one renders as before.
- **Post chain only when needed**: a shot with no bloom, LUT or depth of field uses the old single grade pass, so its frames do not change. Depth of field runs only with `mode=final`; draft bloom is half resolution.
- **LUTs**: `.cube` files; two small built-ins written for this repo (`render/luts/cool-night.cube`, `warm-day.cube`), or a film-relative path.
- **HDRI**: `sets.json` `hdri` (+ `hdri_intensity`, `hdri_rotation_deg`, `hdri_background`). A set with an hdri gets no hemisphere fill. "The set builder can use it too" is a line in the blender-build skill (`C.world_hdri` with the same file), not code.
- **Poly Haven files** go to `films/<t>/assets/library/polyhaven/` (git-ignored, like the sound library's audio); `assets/library/LICENSES.csv` is tracked. Every row is credited under `ASSETS` in the end credits.
- **Test HDRI**: `tools/fixtures/polyhaven/fixture_sky_1k.hdr` is a 558-byte gradient written by `make_fixture_hdr.mjs` in the same folder. It is not a Poly Haven asset; mock rows carry `mock=1`.
- **No new secret**: Poly Haven needs no key, so `.env.example` is unchanged.

## Behaviour change to know about

A set glb is now wrapped in a `THREE.Scene`. Before, `look_params.background` and `fog` had no effect on glb sets (three.js ignores both on a plain group) and the empty part of the frame was black. Now it shows the look's background colour, and fog applies when it is above 0. Placeholder sets are unchanged. This was needed for the environment light and matches what the director card states.

## Not verified here

- The COMPAT export in the maintainer's **live** Blender through the MCP (the laptop). The same exporter option was run with the `bpy` 5.3.0 module, the version on the laptop.
- A GPU render: every frame here is software WebGL (SwiftShader).
- Poly Haven textures and models are downloaded and recorded, but no set build here used them (that is blender-build work in a live session).

## Network

`api.polyhaven.com` and `dl.polyhaven.org` were reachable from this cloud environment (HTTP 200, md5 of every download matched). No host was blocked. PyPI served `bpy==5.3.0`.

## Independent re-check (2026-12-12, second pass, fresh worktree, same kind of container)

| what | command | actual |
|---|---|---|
| checks | `node tools/workflow_check.mjs`; `npm run e2e`; `npm run spec:validate` | exit 0 (`8 stage(s), 18 skill(s), 21 stage tool(s)`, `OK`); exit 0 (`E2E PASS in 38 s`, all look, polyhaven, glb_lights and exposure steps `ok`); exit 0 (`18 passed, 0 failed`) |
| 1.1 / 1.3 / 4.1 | `bpy==5.3.0` in a scratch venv, shim headless (live-test steps 3-5 and 9, no bake), default export and `export_import_convert_lighting_mode="COMPAT"`; `glb_lights`, `render.mjs --check-exposure`, `glb_lights --convert` (twice) | default: sun 2049, `unconverted` exit 1, `clipped 19.43 %` exit 1; COMPAT: sun 3, `clipped 0.00 %` exit 0; converted: sun 3, factor 0.001464129, second run converts nothing, `clipped 0.00 %` exit 0 |
| 2.1 / 2.2 | old player (`origin/main`) against the new one on `films/_smoke`, frames 24, 72, 120, `cmp` | 3 of 3 byte-identical |
| 2.3 | card with CRLF line endings; bad values; missing `grain`/`bloom`; card edited after look.json | CRLF: `OK`; findings named as in the table above; `look: missing "grain"`, `missing "bloom"` exit 1; `look.json differs from the card's look block` |
| hash | scene 1 `exposure_ev` edited, `look.mjs`, `manifest sync` | `stale: S01, S02` (scene 2's S03 stays rendered) |
| 3.1 live | `polyhaven.mjs search hdris "overcast" --n 2`; `fetch hdri kloofendal_48d_partly_cloudy_puresky --film <scratch> --set a` | `2 of 1003 hdris`; 1 file 1.44 MB, CC0 row, sets.json `hdri` written |
| 3.2 | hdri file moved away: `--check-exposure`, `preproduction_check`, `render --draft --shots S03 --force` | yard `FAILED: missing hdri ...` (kitchen ok) exit 1; `[hdri] ... not found`; `[S03] FAILED: missing hdri ...` |

Found and fixed in this pass: git treated `tools/fixtures/polyhaven/fixture_sky_1k.hdr` as text, so a checkout with
`core.autocrlf=true` (the Git for Windows default) turned it into 562 bytes with another md5 and the mock fetch in
`npm run e2e` would fail on the laptop. `.gitattributes` now marks `*.hdr` binary (checked: a clone with
`core.autocrlf=true` gives the 558-byte file with md5 `e96b3ef4...`).

Known limit, not changed: `glb_lights.mjs` detects default-unit glbs by size (directional >= 100, point/spot >= 4000).
A default export whose only lights are weak (point/spot under about 73 W, sun under 0.15 W/m2) is reported `ok`;
`render.mjs --check-exposure` is the check that counts.
