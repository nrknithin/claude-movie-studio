# shots.json (cinecode schema + project extensions)

Base schema: `vendor/cinecode/templates/shots.example.json` and the checks in `vendor/cinecode/validate_shots.py`.

Top level: `title, version, fps, width, height, duration_frames, seed, look, look_params?, shots[]`.
- `look_params` (optional, read by `render/player.mjs`; per-shot `look_params` overrides keys for that shot): `tone_mapping` (none|linear|reinhard|cineon|aces|agx|neutral), `exposure`, `contrast`, `saturation`, `gamma`, `lift[3]`, `gain[3]`, `vignette`, `grain`, `background` (hex), `fog` (exp density), `ambient`, `key{color,intensity,azimuth_deg,elevation_deg}`. These drive the placeholder sets and add a key/fill only when a .glb has no lights. Order (later wins): built-in defaults, film `look_params`, `direction/look.json` film level, `look.json` `scenes.<n>`, the shot's `look_params`. look.json adds `exposure_ev`, `bloom`, `grade`, `dof` (see `director-card-template.md`); those keys are also accepted in a shot's `look_params`.
- `direction/sets.json` `sets.<set>`: optional `hdri` (film-relative `.hdr`, from `tools/polyhaven.mjs fetch hdri ... --set <set>`), `hdri_intensity`, `hdri_rotation_deg`, `hdri_background`; `light_units` is written by `tools/glb_lights.mjs`.

Shot (cinecode): `id, start, end` (frames, contiguous), `location, description, action, reads[{t:[s,e],read}], camera{size, angle, lens_mm, move{line,type,speed,moving_at_start}}, hook, action_from_frame_1, sound, transition, status, vo, text_on_screen[], motif?`.
- `camera.size`: ECU, CU, MCU, MS, MWS, WS, EWS, OTS, 2S. `camera.angle`: eye, low, high, top. (The placeholder camera uses these; Blender's camera is authoritative when present.)

Project extensions (validated by `tools/validate_shots_ext.mjs`): `scene{number,slugline}`, `set`, `camera_object` (= `CAM_<id>`), `characters[]`, `props[]`, `dialogue[{cue,line,start,end}]` (global frames, within the shot, in order, no overlap).

Blender contract: set `<set>.glb` holds camera objects `CAM_<id>` for each shot of that set. Camera clips from Blender are at ABSOLUTE film time (frame/fps); the camera object carries glTF extras `frame_start`, `lens_mm_start`, `lens_mm_end`, and the player interpolates lens zoom from them. Other clips (characters, props) also play at global time.

## Scene continuity fields (optional, read by `tools/scene_continuity.mjs`)

All shots of one scene share one `set`, one slugline/time of day and one lighting. These optional per-shot fields let the checker verify it (unknown fields are ignored by `validate_shots_ext.mjs`, no schema change needed):

- `camera.side`: `"A"` or `"B"`, which side of the action line (the 180-degree line) the camera is on. A change between consecutive shots of a scene is flagged unless the later shot has `crosses_line: true`.
- `screen_direction`: e.g. `"L2R"` / `"R2L"`, the direction the main subject travels or faces across the frame; a flip between consecutive shots is flagged unless `crosses_line: true`.
- `crosses_line`: `true` on the shot that deliberately crosses the line (show a neutral shot, a camera move across, or a character turn as the cue).
- `continuity_break`: `"<reason>"`, a deliberate break (a flashback look, a lighting change that is the story point, a jump cut). Suppresses the light, line, blocking, wardrobe and jump-cut findings for that shot.
- `blocking`: `{ "<character>": { "mark": "<named floor mark>", "facing": "<direction/target>" } }`. A mark may be `"A>B"` for movement during the shot; the next shot must start at the mark where the previous one ended.
- `wardrobe`: `{ "<character>": "<label>" }`, must not change inside a scene.
- Per-shot `look_params` that change `key`, `ambient`, `background`, `exposure`, `fog`, `tone_mapping`, `gamma`, `lift`, `gain`, `contrast`, `saturation` inside a scene need `continuity_break`.
- Shots of consecutive same `camera.size` + `camera.angle` in one scene are a jump-cut warning: change size by two steps or angle by about 30 degrees.
- `camera.position` + `camera.target` (`[x, y, z]`, glTF axes, metres; optional `ease`, `keys[{frame, position, target, lens_mm}]` at absolute film frames): the camera the player builds when the glb has no `CAM_<shotid>`; then that node is not required in the glb.
- Set .glb nodes: cameras `CAM_<shotid>`, characters `CHR_<Name>`, props `PROP_<Name>` (spaces become `_`, case-insensitive; Blender `.001` suffixes allowed).

Run `node tools/scene_continuity.mjs films/<title>` after shots.json and after each set export; exit 1 blocks `--auto`.
