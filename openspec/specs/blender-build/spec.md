# blender-build Specification

## Purpose
Defines how sets are built in the user's live Blender for stage 4 (shots): Blender MCP only, the vendored escapement builders driven through the studio shim `vendor/escapement/studio_live.py`, the object naming and camera keying contract the three.js player depends on, non-destructive material baking, one glb per set, the director review loop with exposure discipline, optional EEVEE hero frames, and the live test required before first production use.

## Requirements

### Requirement: Live Blender via MCP only
All Blender work SHALL run in the user's live Blender through the Blender MCP (`execute_blender_code`, `look`); `blender -b`, launching blender.exe from a shell, and shell Python touching bpy are forbidden. The vendored `vendor/escapement/lib/*.py` and the shim MAY be imported inside the live Blender only; escapement's `reset()`, `finish()`, `arg()` and `desk_more.install_lock_fix()` SHALL NOT be called.

#### Scenario: Build session start
- **WHEN** a set build starts
- **THEN** the first MCP calls are `get_addon_status` and `get_scene_info`
- **AND** if Blender is unreachable or the add-on is outdated the build stops and tells the user the exact fix

#### Scenario: No headless process
- **WHEN** a full film is produced
- **THEN** no command containing `blender` with `-b` or `--background` was run from any shell

### Requirement: Live test before first production use
Before the shim is used on any production film, the procedure in `.claude/skills/blender-build/references/live-test.md` SHALL be run in the live Blender (Blender 5.3, while escapement targets 5.2) and pass, and its result SHALL be recorded in `MEMORY.md`; until then blender-build SHALL refuse production builds.

#### Scenario: Untested shim
- **WHEN** MEMORY.md does not record a passed shim live test
- **THEN** blender-build runs the live test first and does not build a production set if it fails

### Requirement: One Blender scene per set
`S.new_set(name, fps, res)` SHALL create or clear a Blender scene for exactly that set without calling escapement's `common.reset()` and without deleting or changing any other scene, object or data block in the user's file.

#### Scenario: Other scenes untouched
- **WHEN** `new_set("lamp-room")` runs in a file that has a scene `stairwell`
- **THEN** `stairwell` and its objects are unchanged

### Requirement: Object naming contract
Objects exported for the player SHALL be named `CAM_<shotid>` for each shot camera, `CHR_<NAME>` for characters and `PROP_<NAME>` for props, where `<NAME>` is the shim's `obj_key` normalisation (runs of non-alphanumerics to `_`, trimmed, uppercase).

#### Scenario: Prop name
- **WHEN** shots.json lists prop `old letter`
- **THEN** the Blender object is `PROP_OLD_LETTER`

### Requirement: Cameras keyed at absolute film time
Each shot camera `CAM_<shotid>` SHALL have its own action keyed at absolute film frames `start` through `end-1` (no slide to zero) and SHALL carry custom properties `frame_start`, `lens_mm_start` and `lens_mm_end` that are exported as glTF extras, because glTF cannot carry focal-length animation.

#### Scenario: Keys at film time
- **WHEN** S02 spans frames 72–144
- **THEN** `CAM_S02`'s action has keys at frames 72 and 143 and none outside 72–143
- **AND** its glTF node extras contain `frame_start` 72, `lens_mm_start` and `lens_mm_end`

### Requirement: Non-destructive material bake
Before export, `S.bake_for_gltf` SHALL bake procedural materials into image-textured `GLTF_<obj>` materials that are swapped in only during export, leaving the original procedural materials on the objects for EEVEE.

#### Scenario: Materials restored
- **WHEN** a set has been exported
- **THEN** every object again uses its original procedural material in the .blend

### Requirement: One glb per set
Each set SHALL be exported with `S.export_set_glb(<set>, films/<title>/export/<set>.glb, expect_shots=...)` to exactly one file per set containing all its `CAM_`, `CHR_` and `PROP_` nodes; on success manifest `sets.<set>` SHALL be `exported` with `glb` and `hash`; on failure it SHALL be `failed` and `--auto` stops. `tools/scene_continuity.mjs` SHALL run after each export.

#### Scenario: Export recorded
- **WHEN** `lamp-room` exports successfully
- **THEN** `films/<title>/export/lamp-room.glb` exists and `sets.lamp-room.status` is `exported`

#### Scenario: Expected camera missing
- **WHEN** `expect_shots` names S03 and `CAM_S03` is not in the export
- **THEN** the export is reported failed and `sets.lamp-room.status` is `failed`

### Requirement: Director review loop and exposure discipline
For every shot, a still SHALL be taken through `look` from the shot camera at start (and end for moving shots), reviewed against the director card and the exposure criteria in `references/director-review.md` (subject readable, no clipped key highlights or crushed faces, moderate light energies), and fixed within the review round cap; each round SHALL be logged in `films/<title>/blender/build-log.md` as one line per shot with the problem and the fix.

#### Scenario: Underexposed still
- **WHEN** a still shows the subject's face unreadable in shadow
- **THEN** lighting is changed and a new still is reviewed before export
- **AND** build-log.md records the shot, the problem and the fix

### Requirement: Optional EEVEE hero frames
EEVEE hero frames SHALL be rendered only for shots marked hero (renderer `blender` in the scene plan or director card), only in the live window with `S.hero_render(<shot>, films/<title>/render/hero/<shot>/, ...)`, and SHALL be one numbered PNG per frame from `start` to `end-1`; adoption into clips is owned by `shot-rendering`.

#### Scenario: Hero frames written
- **WHEN** hero shot S05 spans 48 frames
- **THEN** `render/hero/S05/` holds 48 numbered PNG frames

### Requirement: Review round cap
The director review SHALL run at most 2 fix rounds per shot; a shot whose still still fails after round 2 SHALL NOT get a third round: the set SHALL be exported as a draft, the open items SHALL be listed in build-log.md, and the user SHALL be asked to decide.

#### Scenario: Still failing after two rounds
- **WHEN** a shot's still still fails after the second fix round
- **THEN** no third round runs, the set is exported as a draft, build-log.md lists the open item for that shot, and the user is asked to decide
