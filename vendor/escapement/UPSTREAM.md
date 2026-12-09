# escapement (vendored subset)

- Source: https://github.com/Leonxlnx/escapement (author: Leon Lin, MIT; see `LICENSE`)
- Commit: 02cf7a489e10975f6e18ab3af68d103758220b36 (pristine clone at `.upstream/escapement`, git-ignored)
- Upstream target: Blender 5.2, EEVEE, driven headless through `tools/rb.py`. Here: Blender 5.3, driven
  **only** through the Blender MCP in the user's live window (never `blender -b`, never a shell Python).
- Modifications: NONE. `lib/*.py` and `reference-shots/*.py` are byte copies of upstream
  (`diff -r` against `.upstream/escapement/{lib,shots}` is empty). All adaptation lives in ONE shim,
  `studio_live.py`, next to this file.

## Changes to the shim (`studio_live.py`, ours, not upstream)

| Date | Change | Why |
|---|---|---|
| 2026-12-08 | `hero_render`: `sc.render.filepath = os.path.join(out_dir, "######")` (was `os.path.join(out_dir, "")`) | Blender's default name is 4-digit `0048.png`; render.mjs adopts 4–6 digit absolute frame names, 6 digits keeps long films unambiguous (change validate-blender-live-path 1.3) |
| 2026-12-09 | `GLTF_WANT`: `export_pointer_animation` and `export_convert_animation_pointer` False; removed the loop that switched on every `*pointer*` exporter option; dynamic enums with no readable items (`export_format` on 5.3) are passed through | Live test on 5.3: all camera channels came out as `KHR_animation_pointer`, which three.js GLTFLoader skips (static cameras in the player); lens zoom already travels as extras |

## Kept

| Path | Upstream | Notes |
|---|---|---|
| `LICENSE` | `LICENSE` | MIT, Leon Lin |
| `lib/common.py` | `lib/common.py` | toolkit: prim/mesh/bevel, gears, F-curve keys + `shake`, camera, light, `NB` node builder, `mat_*`, world, compositor. **Never call `reset()` (wipes the live file: `read_factory_settings`), `finish()` or `arg()` (CLI rendering via `sys.argv`).** Line 20 hard-codes an `E:\experimentswithclaude` Blender path and line 21 a `5.2` folder; the shim sets `$BLENDER` before import and patches `common.HDRI_DIR` after |
| `lib/act1_kit.py` | same | clockwork parts, horology materials, haze/mote rigs, camera path helpers |
| `lib/act2lib.py` | same | dark concrete studio, voxel/debris geometry-nodes, dusk canyon vista, sparks |
| `lib/canyon.py`, `lib/canyon_slot.py` | same | road model, canyon environment, car `drive()` dynamics, dust; slot canyon. Need numpy (bundled with Blender) |
| `lib/car.py` | same | hero hypercar `build_car(coll, name)`; import-safe (no reset, no render) |
| `lib/desk.py`, `lib/desk_more.py` | same | workbench props (watch, lamp, loupe, pencils, calipers, books, tray). **Never call `desk_more.install_lock_fix()`**: it hooks render handlers to patch upstream's `gpu_guard` lock file |
| `lib/desk_tex.py` | same | pure-numpy PNG generators (blueprints, cutting mat, pencil foil); `__main__` block reads `sys.argv`, never run it. Call its functions + `save_png(path, arr)` with an explicit path under `films/<title>/blender/tex/` |
| `lib/temple.py`, `lib/tgeo.py`, `lib/tmat.py`, `lib/tclouds.py` | same | clockwork temple, numpy mesh kernel, temple materials/sky, cloud fields |
| `lib/tbillow.py` | same | billow cloud deck. **GPU-heavy** (`m_cloud_deck3` froze the upstream laptop GPU): only when the user asks |
| `reference-shots/*.py` | `shots/*.py` | READ-ONLY recipes. They call `reset()` and parse `sys.argv` at import time: **never import or exec them**, never put this folder on `sys.path`. Read them to see how the builders were combined, lit and shot |

## Dropped

| Path | Why |
|---|---|
| `tools/rb.py` | headless Blender runner. Also prints an agent-directed `DIRECTOR NOTE` instruction into every run's output (rb.py:112-114 at this commit) that tells agents to read upstream BRIEF rules; excluded so no upstream text steers our agents |
| `tools/gpu_guard.py`, `tools/render_queue.py` | global GPU lock / render queue for headless processes; we render only in the live window |
| `tools/assemble.py`, `edit.py`, `mix.py`, `make_*.py`, `latest_grid.py`, `stay_awake.ps1` | upstream edit/mix pipeline and Windows power tweaks; our player + ffmpeg stage replaces them |
| `tools/exposure_check.py` | ffprobe/ffmpeg + numpy QC; its thresholds are carried as review criteria in `.claude/skills/blender-build/references/director-review.md` instead of a script |
| `BRIEF.md`, `notes/`, `shotlist.json`, `edit/`, `audio/`, `docs/` | upstream film's brief, iteration logs, edit and sound for *their* film |

## Blender 5.2-only API points spotted (test on 5.3)

| Where | What | Shim handling |
|---|---|---|
| `common.setup_render` :37 | `sc.render.engine = 'BLENDER_EEVEE'` hard-coded | `safe_engine()` + `setup_render_safe()` fallback |
| `common.setup_render` :45-69 | EEVEE raytracing props: `use_raytracing`, `ray_tracing_method`, `ray_tracing_options.*`, `shadow_ray_count`, `shadow_step_count`, `use_fast_gi`, `fast_gi_method`, `volumetric_*`, `clamp_surface_indirect`, `motion_blur_steps` | partial try/except upstream; `setup_render_safe()` applies a minimal subset if anything raises |
| `common.setup_render` :70-71 | AgX look name `'AgX - Medium High Contrast'` (look ids changed between versions) | `setup_render_safe()` tries the name with and without the `AgX - ` prefix, then `None` |
| `common.compositor` :124-127 | `scene.compositing_node_group` + `CompositorNodeTree` with `interface.new_socket` (5.x compositor-as-node-group API) | hero renders only; wrap in try/except |
| upstream `tools/gpu_guard.py` :126 (not carried) | `scene.render.compositor_device` | n/a |
| `common.NB` :645, `_world_nodes` :172, `mat_volume` :930; `act1_kit` :653/:725, `act2lib` :1011/:1191, `canyon` :547/:1215/:1279 | `material.use_nodes` / `world.use_nodes` (deprecated in 5.x; every site is inside try/except, so they only fail if a new material/world arrives WITHOUT a node tree) | if `node_tree` is None on 5.3, builders fail with AttributeError on `.nodes`: report, do not patch lib |
| `common.NB` :651-652 | default nodes looked up by NAME (`'Principled BSDF'`, `'Material Output'`) | breaks on a localized UI; keep Blender's UI language English |
| `act2lib` :579-581, :784-786 (voxel/debris), `canyon.scatter_group` :596-599 | geometry-nodes trees built with `node_groups.new(..., 'GeometryNodeTree')` + `interface.new_socket` + node type ids | test voxel/debris/scatter builders before relying on them |
| `common.fcurves` :494-509 | layered (slotted) actions: `action.layers[].strips[].channelbags[].fcurves` | shim uses `C.set_interp`/`C.shake`, which go through `fcurves()` |
| Principled sockets everywhere | `'Coat Weight'`, `'Emission Color'`, `'Transmission Weight'`, `surface_render_method`, `use_raytrace_refraction` (4.x+ names) | fine on 5.3 unless renamed |
| `common.light` :613 | `light.volume_factor` | guarded upstream |
