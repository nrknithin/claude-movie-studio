---
name: render-three
description: Render a film to MP4 from films/<title>/direction/shots.json and the Blender-exported set .glb files using the three.js player and cinecode's headless-Chrome capture. Works before Blender too (placeholder sets and derived cameras). Use for draft and final renders, determinism checks, frame stills, and muxing the audio mix.
---

# render-three

Pipeline position (stage 4, shots): direction (`cine-direction`) -> Blender sets exported as `.glb` -> **render (per-shot clips)**; stage 7 edit: **compose** (`tools/compose.mjs`: transitions, titles, audio, final MP4). Nothing here talks to Blender. State lives in `films/<title>/production-manifest.json` (`node tools/manifest.mjs status films/<title>`).

## Run
```
node tools/render.mjs films/<title> --draft            # half size, crf 23, maxrate 4M
node tools/render.mjs films/<title> --final            # full size, crf 17, runs capture --verify first (aborts if not deterministic)
options: --shots S01,S03   --force   --workers N   --verify   --debug   --fallback   --keep-frames   --ignore-gate
env:     CAPTURE_FLAGS="--enable-unsafe-swiftshader"   (software WebGL on a GPU-less Linux box)
node tools/compose.mjs films/<title> --draft|--final [--compositor ffmpeg]
```
- render.mjs renders each shot that is **not up to date** to `films/<title>/render/clips/<draft|final>/<shot>.mp4` and records it in the manifest after every shot. A shot is skipped when its clip hash (`inputs_hash` = shot JSON without dialogue (so the voices stage never stales clips) + set .glb hash + look/look_params/seed + fps/size + player version + `--debug`/`--fallback`, plus mode and pixel size) matches. Interrupted run: rerun the same command; finished shots are skipped, partial frames in `render/frames/<mode>/<shot>/` resume. `--force` re-renders. Frames are deleted after the clip is encoded (`--keep-frames` keeps them).
- After editing shots.json run `node tools/manifest.mjs sync films/<title>`: only shots whose inputs changed become `stale`.
- **Director gate**: render.mjs exits 1 before touching the manifest while `reviews.director.status` is not `approved` (`director gate is <status>; approve it or pass --ignore-gate`). `--ignore-gate` is for fixtures and debugging only.
- **No silent fallback**: without `--fallback`, a shot whose `export/<set>.glb` or `CAM_<id>` node is missing is marked `failed` with `error` `missing export/<set>.glb` / `missing node CAM_<id> in export/<set>.glb`; the run continues with the next shot and exits 1. A **slid camera clip** (first key at 0 while the node's extras `frame_start` > 0: the exporter ran with slide_to_zero on) fails the same way with `CAM_<id> keyed from 0, expected frame_start <n> (re-export with slide_to_zero off)`; only `--fallback` plays it on shot-local time. Set/character clips play once and hold their last pose (the player resets each action before seeking, so a resumed capture gives the same frames).
- **Camera from the shot plan**: when the glb has no `CAM_<id>` and the shot's shots.json `camera` has `position` + `target` (a `builder: sculta` set), the player builds the camera (36 mm sensor, `lens_mm`, `keys` at absolute film frames) and render.mjs logs `[<shot>] camera: shots.json` (otherwise `camera: glb`); a camera in the glb always wins. **Set rig**: `lights[]` and `animations[]` of the set in `direction/sets.json` are added by the player (lights replace the automatic key + ambient; animations move glb nodes or a listed light's intensity at film time) and are part of `inputs_hash`. An animation naming a node the glb lacks fails the set's shots with `sets.json animation node <name> is not in export/<set>.glb`. Shapes: blender-build `references/sculta.md`.
- The shot renderer is inherited from the manifest `scenes[].renderer`. `renderer: blender` shots (set in the manifest) are not rendered here: a **complete** PNG set in `render/hero/<shot>/` named by absolute frame number with 4–6 digits (`0096.png` as Blender's `####` writes it, or `000096.png`), frames `start..end-1`, is encoded to `render/clips/<mode>/<shot>.mp4` (same clip settings and hash rule, variant `''`). An incomplete set is reported with its missing frame numbers and not adopted; mp4 files there are ignored. Without frames the shot stays `planned` and is reported as needing the blender-build hero step.
- compose.mjs builds the timeline from the manifest (`timeline.items` in order; `transition` into an item: cut | dissolve | fade_black with `frames` overlap; `timeline.titles`: text cards `{text, dur, at: start|end|before:<shot>}`), audio from `audio.mix` (WAV; compose auto-runs `tools/mix.mjs` when audio exists and `audio.mix_hash` is stale, no separate naive fallback) else silent AAC, and writes `out/<title>-<mode>.mp4` (h264 yuv420p BT.709 + AAC), then sets `outputs.<mode>` and `stages.edit` (`stages.final` for `--final`). manifest `timeline.compositor` defaults to `hyperframes` (falls back to ffmpeg with a notice); an explicit `--compositor hyperframes` exits 3 "not installed yet".
- `--debug` burns in shot id, set, camera source (`glb+clip`, `glb`, `derived`), frame, timecode, the current lens in mm (36 mm sensor; follows a `lens_mm_start`→`lens_mm_end` zoom) and the current dialogue line. Inspect a glb without Blender: `node tools/glb_inspect.mjs export/<set>.glb [--json]` (nodes, extras, per-animation targets and key time range). `--fallback` fills only what is missing (placeholder set for a missing glb, derived camera for a missing `CAM_<id>`, labelled placeholders for missing `CHR_`/`PROP_` nodes) and always uses a glb that exists; its clips carry variant `fallback` (a different clip hash).
- `--workers N` runs N headless Chromes per shot (one GPU; 2-3 is a sensible max).
- One still: `ffmpeg -ss <sec> -i out/<title>-draft.mp4 -frames:v 1 out/check.png`, then look at it.

## How it works
- `render/player.html` + `render/player.mjs`, opened from `file://` by `vendor/cinecode/capture.mjs` (it launches Chrome with `--allow-file-access-from-files`). Verified: module imports, the importmap, `node_modules` and `.glb` loading all work from file://; no server is needed. three.js is vendored at repo-root `node_modules/three` (0.186.1); the importmap points at `../node_modules/three/...`, so renders work offline.
- URL params: `film=<path>` (relative to the page or absolute), `w`, `h`, `seed`, `debug=1`, `fallback=1`. render.mjs sets them; for manual use: `node vendor/cinecode/capture.mjs --url render/player.html --params "film=../films/<title>&w=960&h=540" --probe|--verify|--frames "0,48"`.
- Contract: `window.READY` -> `{frames, fps, width, height, renderer}`; `window.captureFrame(i)` -> PNG data URL. Frame i is a pure function of i, shots.json and the .glb: no wall clock, no Math.random (grain is hashed from the frame index).
- Global frame -> shot by `start <= f < end`. Per shot: load `export/<set>.glb` (cached per set, all preloaded before READY), find camera object `CAM_<id>`, drive it with its clip via `AnimationMixer.setTime` at absolute film time (camera extras `frame_start`, `lens_mm_start`, `lens_mm_end`; lens zoom is interpolated from them). Other clips run on global time.
- **Fallback** (only with `fallback=1`; otherwise a missing set or camera throws) per set when the .glb is missing/unreadable, per shot when the camera is missing, per character/prop when its node is missing: placeholder set (ground, wall, labelled capsules for characters, labelled boxes for props, tinted per set) plus a camera derived from `camera{size, angle, lens_mm, move.line}` (dolly, push, zoom, pan, tilt, truck/tracking, orbit/arc, crane, handheld; speed/easing words honoured; lens is a real 36 mm-wide sensor model). Console shows a warning for each set that fell back.
- Look: `shots.json look_params` (see cine-direction `references/shots-schema.md`): tone mapping (AgX/ACES/...), exposure, then a grade pass (lift/gain/gamma, saturation, contrast, vignette, grain) in linear half-float before tone mapping.

## Checks (do these before a final)
1. `node tools/validate_shots_ext.mjs films/<t>/direction/shots.json` and `python vendor/cinecode/validate_shots.py ...` clean.
2. `node vendor/cinecode/capture.mjs --url render/player.html --params "film=../films/<t>&w=320&h=180" --verify` -> "deterministic: yes" (render.mjs --final does this for you).
3. `ffprobe -v error -show_entries format=duration:stream=r_frame_rate -of default=nw=1 out/<t>-draft.mp4`: duration = sum of item frames - dissolve overlaps + title cards, / fps.
4. Look at frames from the first, a dialogue, and the last shot. The `renderer` line must not say SwiftShader/llvmpipe unless you accept slow renders.

## Blender handoff notes (for the Blender-build step of the shots stage)
- glTF export: include cameras and animation; cameras named `CAM_<shotid>`; one camera clip per shot named `CAM_<shotid>`, keyed at absolute film time (frame/fps), with extras `frame_start`, `lens_mm_start`, `lens_mm_end` on the camera. Use the film fps for the Blender scene.
- The player only understands glTF: baked/PBR materials, KHR_lights_punctual lights, KHR_texture_transform, draco/meshopt are NOT enabled (add loaders in player.mjs if needed). Procedural Blender shader nodes do not export: bake to image textures first.
- A glb without lights gets the look's key + ambient automatically; with lights the glb lights are used as exported.

## Do not
Edit `vendor/cinecode/`. Use `Date.now`, `performance.now` or `Math.random` in the player. Start dev servers or npm installs for rendering (not needed). If a file:// restriction ever blocks a future feature, add a zero-dependency `tools/serve.mjs` bound to 127.0.0.1 and pass `--url http://127.0.0.1:<port>/render/player.html`.
