# Builder agents + director review (gated loop)

Adapted from escapement's production: one builder agent per act built in parallel, a director agent critiqued
each act, a second pass applied the fixes. Here every agent shares ONE live Blender window, so builders run
**one set at a time** (never two agents driving Blender at once); the loop below is per set.

## Roles

- **Builder** (subagent, `sonnet`; `opus` for temple/canyon-scale sets). Prompt it with: the set entry from
  sets.json, its shots from shots.json, the relevant director-card.md lines, the hard rules and import snippet
  from SKILL.md, the `.blend` path. It runs workflow steps 2-8 and returns RESULT / CHANGED / EVIDENCE with the
  list of still images it looked at (shot id + frame) and the build-log draft.
- **Director** (fresh subagent, one tier up from the builder, never the builder itself). It gets
  director-card.md, the shots' `description` / `reads` / `camera` fields, and the stills (it calls
  `S.use_shot_camera` + `look(mode="camera", max_size=384)` itself). It does NOT get the builder's reasoning.
  It returns a numbered critique: `shot · problem · concrete fix · severity (must / should)`.

If `films/<title>/direction/director-card.md` is missing, the director judges against the shots' descriptions,
the film's `look` field and the criteria below, and says so.

## Loop (max 2 rounds)

```
build (builder) -> stills (start/mid/end of every shot) -> director critique
   no "must" items                -> GATE PASS -> bake + export
   "must" items, round < 2        -> builder fixes ONLY the listed items -> new stills -> director re-checks those
   "must" items left after round 2 -> stop: export anyway as DRAFT, list the open items in build-log.md and
                                     ask the user for a decision (no round 3)
```

At most 2 rounds per set: there is no round 3, also not under `--auto`. After round 2 the set is exported as
DRAFT (build-log `review: round 2 open (DRAFT, user decides): ...`) and the user is asked (AskUserQuestion;
under `--auto` the open items are reported and the run stops) whether to accept, fix by hand, or rebuild.

Log every critique item the builder acts on, one line per shot and round, in `films/<title>/blender/build-log.md`:

```
- review: S01 r1: face unreadable -> key +40 W, fill warmer
- review: S01 r2: PASS
- review: S02 r1: camera inside wall -> distance_scale 0.8
```

`<problem>` is the director's words (short), `<fix>` what was changed; a shot with no "must" item gets `PASS`.

## Review criteria

Framing and story (every shot):
- The subject of `shot.action` reads first; size and lens match `camera.size` / `lens_mm`; the move goes the
  way `camera.move.line` says (compare start and end stills).
- Nothing cuts the subject awkwardly at frame edges; no camera inside geometry; horizon level unless dutch.
- Consecutive shots of the set differ in size or angle (no accidental repeats).
- Scale is believable (doors ~2.1 m, tables ~0.75 m, characters at their height).

Exposure discipline (escapement's client rules; numbers from its `tools/exposure_check.py`):
- **No blown highlights.** Clipped pixels (any channel > 0.985) at most 0.5 % of the frame; near-white area
  (luma > 0.92) at most 2 %. Practical lights, LED strips, lamps and their reflections must keep colour and
  texture: Emission Strength ~2-8, not 20-100; let area lights do the lighting.
- **Rich mid-tones, dark shadows.** Median luma 0.12-0.45 for interiors / macro (≤ 0.58 daylight exteriors);
  p5 luma < 0.08 interiors (< 0.15 daylight): fog or haze must not lift the blacks into milky grey.
- **Contrast** p95 - p5 > 0.45; not murky (median < 0.04 with p95 < 0.25 is a failure).
- **Colour** deliberate palette with warm/cool contrast, saturated but natural; no grey, desaturated frames.
- Deliberate exceptions (a flash frame, inside dust) must be named as such in the critique.
- Fix brightness in the scene (lower energy, rougher/darker materials, smaller highlights), not by fighting
  the compositor; `C.compositor()` already rolls highlights off and caps bloom for hero renders.

The `look` image is a quick denoised render; for a hero shot, measure instead of eyeballing (live Blender only):

```python
# inside the import snippet + `with S.in_set(SET):`, after S.use_shot_camera(shot_id, "mid")
import numpy as np, os
sc = bpy.context.scene; p = os.path.join(FILM, "blender", "review", f"{shot_id}.png"); os.makedirs(os.path.dirname(p), exist_ok=True)
sc.render.resolution_percentage = 25; sc.render.filepath = p; sc.render.image_settings.file_format = "PNG"
bpy.ops.render.render(write_still=True)          # blocks briefly
img = bpy.data.images.load(p, check_existing=False); a = np.empty(len(img.pixels), np.float32); img.pixels.foreach_get(a)
im = a.reshape(-1, 4)[:, :3]; lum = im @ np.array([0.2126, 0.7152, 0.0722], np.float32)
p5, p50, p95 = np.percentile(lum, [5, 50, 95]); clipped = (im.max(1) > 0.985).mean() * 100; white = (lum > 0.92).mean() * 100
print(dict(p5=round(p5, 3), p50=round(p50, 3), p95=round(p95, 3), clipped=round(clipped, 2), white=round(white, 2)))
bpy.data.images.remove(img); sc.render.resolution_percentage = 100
```

(Pixel values read back from a PNG are display-referred 0-1, matching the upstream thresholds.)

For player-bound sets the final look comes from the three.js renderer; judge lighting ratios and material
values here and leave final exposure to the player stage, but never ship lights that already clip in Blender.
