---
name: blender-build
description: This skill should be used when the film pipeline reaches the Blender-build step of the shots stage ("build the sets", "blender build", "make the .glb", "block the shots in Blender", "export the set", "hero shot in EEVEE"), i.e. after direction/shots.json and direction/sets.json exist. It builds one Blender scene per set in the user's LIVE Blender through the Blender MCP, keys one camera CAM_<shotid> per shot, reviews stills, bakes materials and exports films/<title>/export/<set>.glb for the three.js player. A set that names builder sculta in sets.json is built without Blender by the Sculta path (references/sculta.md, tools/sculta_build.mjs). NOT for writing the screenplay or shot list (cine-direction) or for rendering the MP4 (player stage).
---

# Set build: Blender build (shots stage)

**Builder per set** (`direction/sets.json` `builder`): `blender` (default) → everything below. `sculta` → no Blender:
follow `references/sculta.md` (write `direction/sets/<set>.sculta`, run `node tools/sculta_build.mjs films/<title>`;
cameras from shots.json, lights and animated pieces from sets.json). Both write `export/<set>.glb` with the same
`CHR_<NAME>` / `PROP_<NAME>` naming contract. The rules below about Blender stay as they are for both.

Input: `films/<title>/direction/shots.json`, `films/<title>/direction/sets.json`, `films/<title>/direction/director-card.md`.
Output per set: `films/<title>/blender/<set>.blend`, `films/<title>/export/<set>.glb`, notes in
`films/<title>/blender/build-log.md`. Optional: EEVEE hero frames in `films/<title>/render/hero/<shot>/`.

## Hard rules (read first)

- **Live Blender only, through the Blender MCP** (`execute_blender_code`, `look`, `get_scene_info`, ...).
  Never `blender -b`, never launch blender.exe from a shell or subprocess, never run Python from the shell that
  touches `bpy` or the vendored files (no py_compile/ast either). Subagents follow the same rule.
- **Never call `common.reset()`** (it runs `read_factory_settings` and wipes the user's open file), nor
  `finish()` / `arg()`. Use `S.new_set()`; it only creates or clears its own scene `SET_<set>`.
- **Never call `desk_more.install_lock_fix()`**, never import or exec `vendor/escapement/reference-shots/*`
  (they call `reset()` at import). Read them as recipes only.
- **Avoid `tbillow` / `m_cloud_deck3` heavy clouds** unless the user asks: they froze the upstream GPU.
- Never discard unsaved work: `S.open_set_file()` refuses if the open file is dirty; then ask the user.
- `generate_3d` may cost the user money/credits: only with the user's go-ahead (see Characters).
- Vendored `lib/` is unchanged upstream code: do not edit it. Fix things in your snippet or report them.

## The import snippet (start of every `execute_blender_code`)

```python
import sys, importlib
ESC = r"D:\claude-movie-studio\vendor\escapement"
if ESC not in sys.path: sys.path.insert(0, ESC)
import studio_live as S; importlib.reload(S)
C = S.C                       # escapement common: prim, light, camera, NB, mat_* ...
FILM = r"D:\claude-movie-studio\films\<title>"
SET = "<set>"
```

Then do the work inside `with S.in_set(SET) as (sc, coll):` so escapement builders (which use
`bpy.context.scene`) land in the set scene and `coll`. Work in small steps; print what you need.
Shim API and signatures: `vendor/escapement/studio_live.py` (docstring at the top). Builders:
`vendor/escapement/CATALOGUE.md`; quick picks with cost in `references/builders.md`.

## Workflow (per set in sets.json, in order)

0. **Gates.** (a) Director gate: read `reviews.director.status` (`node tools/manifest.mjs status films/<title>`).
   Stop unless it is `approved` (under `--auto` the studio records `approved` with note `auto`): no Blender call,
   no build, no render until the gate is approved. (b) Shim test: `grep -n "shim-live-test: PASS" MEMORY.md`.
   No marker → run `references/live-test.md` steps 0-10 first (on `films/_smoke`, not the film) and record the
   result in MEMORY.md (`shim-live-test: PASS <date> Blender <5.3.x>, addon <ver>; steps 0-10 (11 optional)` or
   `shim-live-test: FAIL <date> step <n>: <error>`). On FAIL refuse production builds: report the failing step
   and stop.
1. **Status.** `get_addon_status` once per session (Blender version, addon up to date, libraries/generators),
   then `get_scene_info` (which file and scenes are open, unsaved state) before the first `execute_blender_code`.
   If Blender is not reachable, stop and tell the user: start Blender, sidebar MCP tab, Connect. If the addon is
   outdated, stop and tell the user to run `uvx mcp-for-blender install-addon` and restart Blender.
   Read the set entry (location, description, props, characters, shots) and those shots from shots.json.
2. **File.** `S.open_set_file(FILM + r"\blender\<set>.blend")` → "opened" | "created" | "already-open".
   If it raises "unsaved changes", ask the user to save. If opening fails inside the MCP, fall back: build in the
   current (clean) file and `S.save_set_file(FILM + r"\blender\<set>.blend")`. Re-run the import snippet after
   any file load.
3. **Set scene.** `S.new_set(SET, fps=film["fps"], res=(film["width"], film["height"]))`
   (clears and rebuilds `SET_<set>` on re-runs; other scenes untouched).
4. **Environment.** Pick escapement builders (`references/builders.md`) or build bespoke geometry inline with
   `C.prim`, `C.mesh_obj`, `tgeo` + `C.NB` materials. Keep real scale (metres, Z up, ground at z = 0).
   Pass `coll=coll` everywhere. World: `C.world_color` / `C.world_sky` / `C.world_hdri` (bundled HDRIs).
5. **Characters and props.** `S.placeholder_character(name, height, loc, yaw_deg)` → `CHR_<NAME>` (capsule +
   head + nose; the nose points to its facing, -Y at yaw 0) for every name in the set's characters;
   `S.placeholder_prop(name, size, loc)` → `PROP_<NAME>` for props you do not build properly. Names go through
   `S.obj_key` (upper-case, `_`), matching shots.json `characters` / `props`. Block movement by keying the
   `CHR_` root (`C.key_vec(root, "location", [(f, (x, y, 0)), ...])`).
   Character models (objects in shots.json `characters[]`, skill character-build) are NOT built here: add one
   empty per mark they name (`at`, action `to`, a `MARK_` `look_at`), named exactly `MARK_<name>`, on the ground
   where the character stands, its local +Z (glTF) pointing the way the character faces; they export with the set.
   Upgrades (only when the placeholder is not enough): `search_assets` + `import_asset` (Poly Haven CC0,
   Sketchfab licences vary, Poly Pizza CC0/CC-BY: record the credit in build-log.md) with `target_size`, or
   `generate_3d` (one object per call, 1-3 min, **may cost the user money or Premium credits: ask first**).
   Name the import `CHR_<NAME>` / `PROP_<NAME>`, scale it with the reported bounding box, put it on the ground,
   set `obj["studio_height"]`, and delete the placeholder.
6. **Lights.** `C.light(...)` key/fill/rim with colour contrast; moderate energies (see exposure criteria in
   `references/director-review.md`). AREA/SPOT/POINT/SUN export to glTF (KHR_lights_punctual); emissive cards,
   volumes and world fog do not.
7. **Cameras.** `S.cameras_for_set(FILM + r"\direction\shots.json", SET)` or per shot
   `S.add_shot_camera(shot, target=None, azimuth_deg=None, distance_scale=1.0)`. Each gets `CAM_<id>`, its own
   action, keys over the shot's frames `[start, end)`, a timeline marker binding, and extras (shot_id,
   frame_start/frame_end/frame_last, lens_mm_start/end, move). Framing and move mapping: `references/camera-heuristics.md`.
   Adjust with `azimuth_deg` (which side), `distance_scale` (tighter/looser), `target` (who/what), re-run:
   it replaces the camera.
8. **Look per shot.** For each shot: `S.use_shot_camera(id, "start")` then `look(mode="camera", max_size=384)`;
   add `"end"` for moving shots, or `look(mode="frames", view="camera", frames=[start, mid, end-1],
   max_size=384)`. Shading: default `rendered` (seconds); `material` for a fast check. Keep `max_size` small.
9. **Director review (gated, max 2 rounds, no round 3)** – `references/director-review.md`. Every fix goes into
   build-log.md as `review: <shot> r<N>: <problem> -> <fix>` (one line per shot and round).
10. **Save.** `S.save_set_file()`.
11. **Bake.** Inside `S.in_set(SET)`: `rep = S.bake_for_gltf(size=1024)` (Cycles; non-destructive: the
    procedural materials stay for EEVEE, the baked `GLTF_<obj>` materials are swapped in only during export).
    Plain Principled/image materials (placeholders) are skipped. Big merged meshes: bake at 2048 or accept
    softness; failed objects get a flat colour fallback (listed in `rep["failed"]`). Save again.
12. **Export.** `info = S.export_set_glb(SET, FILM + rf"\export\{SET}.glb", expect_shots=[...the set's shot ids], export_import_convert_lighting_mode="COMPAT")`.
    **Light units (required).** `COMPAT` writes the lights in the player's units: sun = Blender strength (W/m2),
    point/spot = W / (4 pi). Blender's default (`SPEC`) multiplies all of them by 683 (lux, candela), which three.js
    reads as plain intensities: a sun of strength 3 arrives as 2049 and the frame is white. After the export run
    `node tools/glb_lights.mjs films/<title>` (records `light_units` in sets.json; exit 1 names a glb that is still in
    Blender's units: re-export, or `--convert` rewrites the glb's intensities x 1/683) and
    `node tools/render.mjs films/<title> --check-exposure` (exit 1 when more than 5 % of the set's middle frame is
    clipped; a failed check stops `--auto` like a failed export). AREA lights do not export at all.
    A set may also be lit by an HDRI named in sets.json `hdri` (`node tools/polyhaven.mjs fetch hdri <id> --film
    films/<title> --set <set>`, Poly Haven CC0): the player uses it as environment light; in Blender the same file can
    drive the world (`C.world_hdri` with that path) so the review stills match. Poly Haven textures and models for the
    build: `node tools/polyhaven.mjs fetch texture|model <id> --film films/<title>` (files under
    `assets/library/polyhaven/`, licence row in `assets/library/LICENSES.csv`, credited in the end credits).
    Check `info["camera_nodes"]` contains every `CAM_<id>` and `info["animations"]` has one per camera
    (named after `CAM_<id>_action`, targets `["CAM_<id>"]`);
    `info["dropped"]` lists exporter options this Blender lacks (record them).
    **Failure** (the call raises, e.g. an expected `CAM_<id>` missing, or a check above fails):
    `node tools/manifest.mjs set films/<title> sets.<set>.status failed`, log the error in build-log.md, and
    stop under `--auto` (report the set and the error; do not start the next set). Interactive: fix and re-export.
    **Success:** `node tools/manifest.mjs sync films/<title>` (records `sets.<set>.status exported`, `glb`, `hash`),
    then `node tools/scene_continuity.mjs films/<title>` (exit 0 required; fix findings before the next set).
13. **Log.** Append to `films/<title>/blender/build-log.md` (format below). Save.

## Hero shot option (EEVEE in the live window)

Only for shots the user or director-card marks as hero. Inside `S.in_set(SET)`:
`S.setup_render_safe(samples=32)`, optionally `C.compositor()` (highlight shoulder, capped bloom; wrap in
try/except), then `S.hero_render(shot_id, FILM + rf"\render\hero\{shot_id}", samples=32, pct=100)`. render.mjs adopts only a complete PNG set named by absolute frame number (4–6 digits, frames `start..end-1`) and reports missing frame numbers.
**This blocks the Blender window and the MCP until the sequence finishes**: tell the user first, estimate
(frames x seconds per frame from one test still), and do short shots or `pct=50` drafts. Volumes, motion blur and
raytracing look right here, not in the .glb.

## build-log.md entry

```
## <set>  (<date>, Blender <version>)
- shots: S03 S04 S07 · cameras: CAM_S03 (MCU 50mm push_in), ...
- builders: act2lib.build_studio, car.build_car, bespoke: kitchen counter (C.prim) ...
- characters: CHR_MARA placeholder 1.68 m ... · props: PROP_KETTLE (polyhaven <id>, CC0) ...
- review: S03 r1: face unreadable -> key +40 W, fill warmer
- review: S04 r1: horizon tilted -> camera roll 0; S04 r2: PASS
- review: round 2 PASS | open (DRAFT, user decides): ...
- bake: 23 baked / 4 reused / 9 skipped / 0 failed (1024) · export: export/<set>.glb 12.4 MB, mode ACTIONS,
  7 cameras, 7 animations, 3 lights; dropped options: [...]
- known issues for the player: ...
```

## References

- `references/builders.md` – which escapement builder for which set, typical cost, glTF survival.
- `references/camera-heuristics.md` – size → distance, angle → height/tilt, move → keys.
- `references/director-review.md` – builder-agent + director-review loop and exposure criteria.
- `references/live-test.md` – deferred smoke test of the shim (run once after the addon update).
- `references/sculta.md` – the optional Sculta builder: rules (GPL, outside the repo), axes, workflow, sets.json `lights[]` / `animations[]` and shots.json camera shapes.
- `vendor/escapement/CATALOGUE.md` – all builder signatures; `vendor/escapement/UPSTREAM.md` – provenance, 5.2 API risks.
