---
name: cine-direction
description: Turn a film project's Fountain screenplay into direction - a director card (look, palette, light, lenses, camera grammar, tempo, transitions) plus a timed shot list (shots.json) and a set build list (sets.json) for the Blender stage. Use after the screenplay is locked and before building sets or rendering. Needs films/<title>/screenplay/*.fountain.
---

# cine-direction

Screenplay in, direction out. Method and vocabulary come from the vendored cinecode kit (`vendor/cinecode/`, MIT, see `UPSTREAM.md`); the files here extend its `shots.json` so Blender and the three.js player can use it.

## Input
`films/<title>/screenplay/<id>.fountain` (one or more) and `screenplay/scene-list.md`. Read MEMORY.md and the film's `production-manifest.json` (`node tools/manifest.mjs status films/<title>`) first. Do not edit the screenplay; if timing needs a change, report it.

## Output (all under `films/<title>/direction/`)
| File | Content |
|---|---|
| `director-card.md` | the look, in numbers, with a Format row and a `## Renderer` table (template: `references/director-card-template.md`). Written in **preproduction**. |
| `shots.json` | cinecode schema plus the extensions below (details: `references/shots-schema.md`) |
| `sets.json` | the Blender build list. Written in **preproduction** without `shots`; the shots stage adds each set's `shots`. |

## Steps
1. **Read** the screenplay and scene list. List scenes (number, slugline), characters, props that matter on screen, and the dialogue. Note the story's emotional turns.
   **Preproduction (stage 3) does steps 1, 2 and 5a; the shots stage (stage 4) does 3, 4, 5b, 6 and 7.** Before step 2 run `node tools/scene_plan.mjs films/<title>`: it writes manifest `scenes[]` from the screenplay (one record per slugline, set = kebab slug of the location, time of day, characters/assets from `screenplay/breakdown.md`, renderer `three`).
2. **Director card.** Choose ONE look for the film (cinecode `references/looks.md`, `styles/index.json` for a style recipe; `references/camera-moves.md`, `references/craft.md` for grammar). State: look id and base, palette (5 hex: bg, ground, main, second, accent), light (key colour, azimuth/elevation, ambient, exposure), tone mapping (AgX or ACES), grade (contrast, saturation, vignette, grain), lens family (2-3 focal lengths, all within 18-85 mm), camera grammar (default moves, what is never done), tempo (average shot length in seconds and why), transitions, aspect ratio and fps (default 24 fps, 1920x1080). Every item a number or a hex, not an adjective. The Format row reads `| Format | <fps> fps, <W>x<H> (<aspect>), ...` and must match manifest `fps`, `width`, `height`. Add a `## Renderer` table with one row per scene, `| <scene> | three|blender | <reason> |`; every `blender` scene needs a concrete reason (set `node tools/manifest.mjs set films/<title> scenes.<i>.renderer blender`, i = scene number - 1). Then record the card: `node tools/manifest.mjs set films/<title> direction.director_card direction/director-card.md`. In the shots stage, also write the machine-readable subset as `look_params` into shots.json (see schema) so the player renders what the card says.
   **Look block (required, preproduction).** Under `## Look` in the card write ONE fenced json block (template and key list: `references/director-card-template.md`; validation: `tools/lib/look.mjs`): `tone_mapping` (default ACES), `exposure`, `contrast`, `saturation`, `vignette`, `grain`, `bloom {strength, radius, threshold}`, `grade {temperature, tint, lut, lut_intensity}`, optional `dof {aperture, focus_m, max_blur}` (final renders only), and `scenes {"<n>": {...}}` with only what differs per scene (a night scene: `exposure_ev: -1` and a negative `grade.temperature` or the built-in LUT `cool-night`). Required keys: `exposure, contrast, grain, bloom, grade, scenes`. Then `node tools/look.mjs films/<title>` writes `direction/look.json`; rerun it after every edit (`preproduction_check` fails while they differ). Keep bloom strength at or below about 0.3: the exposure check measures after bloom. Per-scene looks must keep one look inside a scene (scene-continuity rule).
   **Captured style (optional).** When the user gives reference reels, or `direction/style.json` exists, the film follows a named style captured by `node tools/capture_style.mjs capture <name> <refs...>` (it measures pace, cuts on words, camera moves, caption position and grade; styles live in `styles/<name>.json`, read-only here; reference videos are analysis copies and never committed). Do: (1) `node tools/capture_style.mjs use films/<title> <name> --write`; (2) add the row it prints, `| Style | <name> (captured style, ...) |`, to the card; (3) start the `## Look` block from the printed defaults (exposure, contrast, saturation, vignette, grain, `grade.temperature/tint` come from the measured grade) and adjust per scene only for story reasons (keep `grade.temperature` within 0.5 of the style's, or set `free_look: true` in `direction/style.json` and say why in the card); (4) in the Tempo row use the style's average shot length and p10..p90 range, and follow its camera mix (`camera.by_time`: how much of the film is static, pan, push, handheld) when choosing the default moves in Camera grammar; (5) when the style has `cuts_on_words`, prefer cutting on word starts in dialogue shots. Captions: the style reports where the reference captions sit against the 1248/1920 must-read line; do NOT move `compose.mjs` captions because of it (the maintainer decides after a real Instagram preview). `tools/preproduction_check.mjs` checks the Style row, `look.json` validity and the style file.
   **HDRI (optional, per set).** `node tools/polyhaven.mjs search hdris "<words>"` then `node tools/polyhaven.mjs fetch hdri <id> --film films/<title> --set <set>` (Poly Haven, CC0, no key, no cost): the file lands in `assets/library/polyhaven/hdris/`, `assets/library/LICENSES.csv` gets its CC0 row and `sets.json` `sets.<set>.hdri` its path. Optional `hdri_intensity` (default 1), `hdri_rotation_deg`, `hdri_background: true` next to it. The player lights the set with it; the end credits list it.
3. **Time the shots** (rules below), then write shots.json. One shot = one action and at least one read.
4. **Apply the camera rules** below to every shot.
5. **sets.json** (below): (a) in preproduction write one entry per scene set, without `shots`, then run `node tools/preproduction_check.mjs films/<title>` (exit 0 required); (b) in the shots stage add each set's `shots`.
6. **Validate** (both must exit 0; warnings need a reason or a fix):
   ```
   python vendor/cinecode/validate_shots.py films/<title>/direction/shots.json
   node tools/validate_shots_ext.mjs films/<title>/direction/shots.json
   ```
   The Python validator ignores the extension fields; the Node one checks them and cross-checks sets.json. Then check that every screenplay line lands in exactly one shot:
   ```
   node tools/dialogue_coverage.mjs films/<title>
   ```
   (exit 0 required; findings: missing, duplicate, text differs, extra). shots.json dialogue entries carry only `cue`, `line`, `start`, `end`; delivery direction goes in the manifest `audio.dialogue`, not here.
   A warning you keep needs a recorded reason, one line per shot in `stages.shots.note`:
   `node tools/manifest.mjs set films/<title> stages.shots.note "S03: <warning> kept because <reason>"` (several shots: separate lines with `\n` or `; `). Then re-run
   `node tools/validate_shots_ext.mjs films/<title>/direction/shots.json --manifest films/<title>/production-manifest.json`: every warning naming a shot without such a line is an error.
7. **Preview** without Blender: `node tools/render.mjs films/<title> --draft --debug` (placeholder sets, derived cameras) and look at a few frames. Fix pacing here, before anyone builds sets.
8. Record per-film decisions (look id, fps/size, average shot length, set list) in the film's manifest/notes; add to MEMORY.md only decisions that affect other films. Do not paste the card there.

## Timing from the screenplay
- Baseline **1 page of Fountain ~ 1 minute** of screen time. Action lines are the cheap part; dialogue and silences carry the time.
- Dialogue: read aloud at **2.5-3 words per second** (150-180 wpm); add 0.3-0.5 s between speakers and 0.5-1 s for a beat/parenthetical pause. Shot length >= the dialogue it contains plus 0.5 s lead-in and 0.5 s tail. `validate_shots_ext.mjs` warns above 3.4 words/s.
- Pure action: time it as performed (a door opening ~ 1.5 s, a walk across a room ~ 3-4 s); add reaction time after a reveal (>= 1 s).
- Shot length: derive the film's average from the card's tempo (cinecode craft.md section 0: energetic ~ 4 s, standard ~ 6 s, contemplative 8-12 s). Vary it: short runs against long holds; no 5 shots in a row of the same length (validator warns).
- Frames are integers at the film fps; shots are contiguous (start of shot n = end of shot n-1); `duration_frames` = last end. If the cut runs much longer or shorter than pages-in = minutes-out, say so in your report instead of silently padding.

## Camera rules (cinecode, enforced by validate_shots.py)
- Adjacent shots do not repeat the same move or the same size; change size, angle or lens at each cut. Repeating a framing (location + size + lens) is an ERROR unless both shots carry `"motif": true`. In a dialogue scene alternate (WS, MS, OTS, CU) and vary the lens.
- **Opener:** shot 1 starts at frame 0 and moves from frame 1: `camera.move.moving_at_start: true` and `action_from_frame_1: true`. Never start the first shot with ease-in.
- Every beat changes something (size, angle, light, position, or what the subject does). A move alone is not a scene: every shot has an `action` (what the subject does), one primary move at most plus one secondary.
- Camera line for every moving shot: `name, seconds, speed easing, target`, e.g. `dolly in, 3 s, slow ease-in-out, toward Mara`. Names from `references/camera-moves.md` (pan, tilt, dolly in/out, zoom, tracking/truck, orbit/arc, crane up/down, push-in, handheld, locked ...). The seconds must not exceed the shot length.
- Lenses 18-24 mm for space, 35-50 mm natural, 85 mm+ for isolation; keep 2-3 per film.
- `reads`: 1-3 per shot, windows in shot-local seconds, each >= 0.5 s, inside the shot.
- Narration (`vo`) is for off-screen narrator only (<= 9 words per line, <= runtime x 4/3 words). Spoken screenplay dialogue goes in `dialogue[]`, not `vo`.

## shots.json extensions (per shot)
```
"scene":         {"number": 3, "slugline": "INT. KITCHEN - NIGHT"}   // Fountain scene number (order of appearance) + slugline
"set":           "kitchen"            // lowercase slug = location = <set>.glb name; same place -> same slug across scenes
"camera_object": "CAM_S07"            // always CAM_<id>; Blender keys one camera per shot with this name
"characters":    ["Mara", "Odd"]      // as written in the Fountain cues (case as in the script)
                 // a character with a model (export/characters/<slug>.glb, skill character-build) is an object instead of a name:
                 // {"name":"Mara","at":"MARK_door","action":[{"clip":"walk","to":"MARK_gate","end":130},{"clip":"idle","start":130}],
                 //  "look_at":"MARK_gate","line":"S03_01"}   at/to = MARK_<name> nodes of the set; action = one clip name or a list with
                 //  global start frames; look_at = a mark, "camera" or another character; line = "<shot>_<nn>" of a dialogue line it speaks
"props":         ["Kettle"]           // props the shot uses or shows; [] if none
"dialogue":      [{"cue":"Mara","line":"You are late.","start":12,"end":36}]   // global frames inside the shot; [] if none
```
Optional in `camera`: `position` and `target` (`[x, y, z]`, glTF axes: Y up, metres), `ease`, and `keys` (`[{frame, position, target, lens_mm}]` at absolute film frames inside the shot). The player builds the camera from them when the set glb has no `CAM_<id>` (required for every shot of a `builder: sculta` set; a camera in the glb wins).
Shot ids: `S01`, `S02` ... (letters/digits/underscore only; the id becomes the Blender camera name). Top level adds optional `look_params` (see `references/shots-schema.md`). Keep cinecode's `location` as the human place name.

## Cuts (only with `/film --cuts full,reels`)
The reels cut renders the same shots again at 9:16 from the same set glbs. The camera keeps its position, its keyed path and its vertical field of view (so the horizontal field narrows to the tall frame), and the aim yaws just enough to keep the shot's subject in the centre third. Optional per-shot fields (none of `cuts`, `subject`, `loop` changes a shot's `inputs_hash`, so tagging a finished film re-renders nothing):
```
"cuts":        ["full","reels"]       // which cuts use the shot; default ["full"]; a reel-only shot is ["reels"]
"subject":     "CHR_MARA"             // glb node the 9:16 camera keeps in the centre third (default CHR_<first character>); a character MODEL (object entry in characters[]) is followed on its MARK_ nodes, walk included
"loop":        {"head_fake": 624, "rehook": 792}   // global frames of the story-loop marks (story-loops timing rules)
"camera_from": "S03"                  // reel-only shots: reuse that shot's camera (same set), stretched over this shot,
                                      // so no set glb is re-exported for a reel-only shot
"cuts":        {"full": {}, "reels": {"camera": {"mode": "dolly_back", "distance": 1.2}}}   // object form with a camera override:
                                      // "offset" {yaw_deg}, "dolly_back" {distance in m, then re-aim}, "none"; default "reaim"
```
Rules: reel-only shots (cold open, stakes reminder, rehook) come after the last full-cut shot, contiguous in frames, and `duration_frames` covers them; they carry the screenplay lines marked `[[reel: part N]]` (`dialogue_coverage.mjs` checks full-cut lines against full-cut shots and reel lines against reel-only shots). Then:
1. Add a `Shots:` line to every part of `plot/reel-split.md`: `- Shots: S01, S02, R01[24:672]` (`[in:out]` = frames inside the shot; `S01-S03` = a range). Each part must come to 30-60 s.
2. `node tools/cut_plan.mjs films/<title>` writes `direction/cuts.json` (per cut: aspect, size, shots with in/out; for reels the parts, the reel-only shots and the camera rule per shot). Exit 1 lists what to fix; nothing is written.
3. `validate_shots_ext.mjs` then checks each part's short-format timing as warnings that name the part: first character on screen by 3 s, a new beat (cut, dialogue line, `reads[]` entry, loop mark) at least every 10 s, head fake marked at least 5 s before the end, rehook marked in the last 2 s. A rule broken on purpose needs a `stages.shots.note` line `part 2: <warning> kept because ...`.
4. The director gate shows `direction/cuts.json` with the shot table.

## sets.json
One entry per unique scene `set` (manifest `scenes[]`), in order of first appearance. One screenplay location = one set slug (kebab-case), shared by every scene at that location; no entry that no scene uses.
```
{"sets": {"kitchen": {"location": "Kitchen", "description": "<one line from the screenplay + card: size, era, key features>",
                      "time_of_day": "night", "lighting": "<key source, colour, direction; per time of day if scenes differ>",
                      "props": ["Kettle"], "characters": ["Mara","Odd"],
                      "shots": ["S01","S02"]}}}     // "shots" is added in the shots stage
```
Preproduction writes `location, description, time_of_day, lighting, props, characters` (`props`/`characters` = union over the set's scenes); `preproduction_check.mjs` checks them. The shots stage adds `shots` (every shot using the set); `validate_shots_ext.mjs` then requires all seven fields, checks `shots` equality and fails on a set no shot uses. This is the build list for the Blender stage: Blender builds each set, keys `CAM_<id>` per shot, exports `films/<title>/export/<set>.glb`.
Optional per set: `builder` (`blender` default, or `sculta`: built by `tools/sculta_build.mjs` without Blender, allowed only while MEMORY.md has `sculta-spike: PASS`), `lights[]` and `animations[]` (added by the player; required in practice for a sculta set, whose glb has neither). Shapes and axes: blender-build `references/sculta.md`; checked by `preproduction_check.mjs` and `validate_shots_ext.mjs`.

## Notes
- `vendor/cinecode/direction.py measure|compare` can measure reference stills into the look (stdlib + ffmpeg); its `board` subcommand is not available (needs a dropped file).
- Never edit vendor/cinecode (record deviations in `vendor/cinecode/UPSTREAM.md`). References there mention make.py/qc.py and a per-film state file; ignore those workflow parts (the manifest is the ledger).
