# Deferred live smoke test (run once, after the Blender MCP addon is updated)

Purpose: prove `vendor/escapement/studio_live.py` on Blender 5.3 in the live window before the first real set.
Run by the main session through the Blender MCP only (no shell, no headless). Each step: one
`execute_blender_code` call that starts with the import snippet from SKILL.md (with
`FILM = r"D:\claude-movie-studio\films\_smoke"`, `SET = "smoke"`). Stop at the first failure and record the
failing line; the "risk" column says which 5.3 API point it exercises.

WHEN the sequence below runs on the user's Blender 5.3, THE shim SHALL produce
`films/_smoke/export/smoke.glb` containing exactly the camera nodes CAM_S01 and CAM_S02, each with its own
animation whose time range matches its shot, without changing any object of another scene.

| # | Call | Expect | Risk exercised |
|---|---|---|---|
| 0 | `get_addon_status` | addon current, Blender 5.3.x | MCP addon outdated |
| 1 | import snippet; `print(bpy.app.version_string, S.C.HDRI_DIR, os.listdir(S.C.HDRI_DIR)[:3])`; `kw, dropped = S.gltf_export_kwargs("x.glb"); print(kw, dropped)` | HDRI dir lists `*.exr`; `dropped` small (record it) | `system_resource`, exporter RNA names/enums |
| 2 | `print(bpy.data.is_dirty, bpy.data.filepath)`; if dirty: ASK THE USER, stop. Else `print(S.open_set_file(FILM + r"\blender\smoke.blend"))` | `created` | `read_homefile`/`save_as_mainfile` from the MCP context |
| 3 | re-import; `k = bpy.data.objects.new("KEEP_ME", None); bpy.context.scene.collection.objects.link(k); keep = bpy.context.scene.name`; `S.new_set(SET, fps=24, res=(1280, 720))`; `S.new_set(SET, fps=24, res=(1280, 720))` (twice: clear path) | `KEEP_ME` still in scene `keep`; scenes = [keep, "SET_smoke"] | scene isolation, window scene switch |
| 4 | `with S.in_set(SET) as (sc, coll):` `g = C.prim("plane", "ground", scale=(12, 12, 1), coll=coll); C.set_mat(g, C.mat_concrete())`; `C.light("SUN", "key", rot=(0.8, 0, 0.6), energy=3.0, coll=coll)`; `S.placeholder_character("Mara", 1.7, (0, 0, 0))`; `S.placeholder_prop("kettle", (0.25, 0.2, 0.25), (0.8, 0.3, 0))`; `b = C.prim("cube", "brass_box", loc=(-1, 0.5, 0.25), scale=(0.5, 0.5, 0.5), coll=coll); C.set_mat(b, C.mat_brass())` | `CHR_MARA` with 3 children, `PROP_KETTLE`, all in `SET_smoke` | `temp_override(scene=...)`, NB/use_nodes on 5.3, bmesh prims |
| 5 | in `S.in_set(SET)`: the two shots below → `cams = [S.add_shot_camera(s) for s in SHOTS]`; print per camera: `[(fc.data_path, fc.array_index, fc.keyframe_points[0].co.x, fc.keyframe_points[-1].co.x, len(fc.modifiers)) for fc in C.fcurves(c)]`, `sc.frame_start, sc.frame_end`, `[(m.name, m.frame, m.camera.name) for m in sc.timeline_markers]` | CAM_S01 keys 0→47, CAM_S02 keys 48→119 with NOISE modifiers; frames 0-119; markers S01@0, S02@48 | slotted actions + `fcurves()`, `shake`, euler compat |
| 6 | run step 5 again for S01 only | still one `CAM_S01` | idempotent replace |
| 7 | `S.use_shot_camera("S01", "start")` → `look(mode="camera", max_size=256)`; `S.use_shot_camera("S02", "end")` → `look(mode="camera", max_size=256)` | Mara framed in both; S01 high and wide, S02 eye-level and tight | framing heuristics |
| 8 | `S.save_set_file()`; in `S.in_set(SET)`: `rep = S.bake_for_gltf(size=256); print(rep)`; `S.save_set_file()` | baked: ground, brass_box; skipped (already plain): CHR_/PROP_ parts; PNGs in `films/_smoke/blender/bake/smoke/` | Cycles id, bake op args (`uv_layer`, `target`), smart_project + mode_set context, `images.new(is_data=)` |
| 9 | `info = S.export_set_glb(SET, FILM + r"\export\smoke.glb", expect_shots=["S01", "S02"]); print({k: v for k, v in info.items() if k != "kwargs"})` | `camera_nodes` == [CAM_S01, CAM_S02]; 2 animations targeting one camera each; `t` ≈ [0, 1.96] and [2.0, 4.96] s (if S02 starts at 0, the exporter slid it: note it for the player, which then uses extras `frame_start`); lights 1; materials include `GLTF_ground`, `GLTF_brass_box`; brass_box shows its procedural material again in Blender afterwards | `export_animation_mode`/merge options, force sampling of noise, material swap/restore |
| 10 | `print([o.name for o in bpy.data.scenes[keep].objects])` | `['KEEP_ME']` | nothing outside the set touched |
| 11 (optional, blocks the window ~1 min) | tell the user first; `with S.in_set(SET): S.setup_render_safe(samples=8); S.hero_render("S01", FILM + r"\render\hero\S01", samples=8, pct=25)` | 48 PNGs | EEVEE id, AgX look names, eevee props |

The two shots (paste as Python in step 5):

```python
SHOTS = [
 {"id": "S01", "start": 0, "end": 48, "set": "smoke", "characters": ["Mara"], "props": [],
  "camera": {"size": "WS", "angle": "high", "lens_mm": 24,
             "move": {"type": "crane-down", "line": "crane down, 2 s, slow ease-out, onto Mara",
                      "speed": "slow", "moving_at_start": True}}},
 {"id": "S02", "start": 48, "end": 120, "set": "smoke", "characters": ["Mara"], "props": ["kettle"],
  "camera": {"size": "MCU", "angle": "eye", "lens_mm": 50,
             "move": {"type": "dolly-in", "line": "dolly in, 3 s, slow ease-in-out, toward Mara, handheld",
                      "speed": "slow"}}},
]
```

Afterwards: record in MEMORY.md (main session) the exporter options dropped on 5.3, the animation time base
(absolute vs slid to zero), and any shim fix. `films/_smoke/` can be deleted once the player has loaded the .glb.
