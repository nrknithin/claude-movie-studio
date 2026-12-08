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
| `director-card.md` | the look, in numbers (template: `references/director-card-template.md`) |
| `shots.json` | cinecode schema plus the extensions below (details: `references/shots-schema.md`) |
| `sets.json` | the Blender build list, derived from shots.json |

## Steps
1. **Read** the screenplay and scene list. List scenes (number, slugline), characters, props that matter on screen, and the dialogue. Note the story's emotional turns.
2. **Director card.** Choose ONE look for the film (cinecode `references/looks.md`, `styles/index.json` for a style recipe; `references/camera-moves.md`, `references/craft.md` for grammar). State: look id and base, palette (5 hex: bg, ground, main, second, accent), light (key colour, azimuth/elevation, ambient, exposure), tone mapping (AgX or ACES), grade (contrast, saturation, vignette, grain), lens family (2-3 focal lengths, all within 18-85 mm), camera grammar (default moves, what is never done), tempo (average shot length in seconds and why), transitions, aspect ratio and fps (default 24 fps, 1920x1080). Every item a number or a hex, not an adjective. Also write the machine-readable subset as `look_params` into shots.json (see schema) so the player renders what the card says.
3. **Time the shots** (rules below), then write shots.json. One shot = one action and at least one read.
4. **Apply the camera rules** below to every shot.
5. **Derive sets.json** (below).
6. **Validate** (both must exit 0; warnings need a reason or a fix):
   ```
   python vendor/cinecode/validate_shots.py films/<title>/direction/shots.json
   node tools/validate_shots_ext.mjs films/<title>/direction/shots.json
   ```
   The Python validator ignores the extension fields; the Node one checks them and cross-checks sets.json.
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
"props":         ["Kettle"]           // props the shot uses or shows; [] if none
"dialogue":      [{"cue":"Mara","line":"You are late.","start":12,"end":36}]   // global frames inside the shot; [] if none
```
Shot ids: `S01`, `S02` ... (letters/digits/underscore only; the id becomes the Blender camera name). Top level adds optional `look_params` (see `references/shots-schema.md`). Keep cinecode's `location` as the human place name.

## sets.json
One entry per unique `set`, in order of first appearance:
```
{"sets": {"kitchen": {"location": "Kitchen", "description": "<one line from the screenplay + card: size, era, key features, light source, time of day>",
                      "props": ["Kettle"], "characters": ["Mara","Odd"], "shots": ["S01","S02"]}}}
```
`props`/`characters` are the union over the set's shots; `shots` lists every shot using it (validator checks equality). This is the build list for the Blender stage: Blender builds each set, keys `CAM_<id>` per shot, exports `films/<title>/export/<set>.glb`.

## Notes
- `vendor/cinecode/direction.py measure|compare` can measure reference stills into the look (stdlib + ffmpeg); its `board` subcommand is not available (needs a dropped file).
- Never edit vendor/cinecode (record deviations in `vendor/cinecode/UPSTREAM.md`). References there mention make.py/qc.py and a per-film state file; ignore those workflow parts (the manifest is the ledger).
