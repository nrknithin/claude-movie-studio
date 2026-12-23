# Director card: <title>

Every line a number, a hex or a named thing from cinecode's vocabulary.

| Field | Value |
|---|---|
| Format | <fps> fps, <W>x<H> (<aspect>), <runtime> s, <N> shots, average <X> s |
| Style | <captured style name (captured style, N reference(s); ASL, cuts/min, camera mix, caption y, grade)> or omit the row when no style is followed; text from `node tools/capture_style.mjs use films/<title> <name>` |
| Look | <look id> (base: <cinematic-realistic / ...>; style recipe: <styles/*.md or none>) |
| Palette | bg #______, ground #______, main #______, second #______, accent #______ |
| Light | key <colour hex>, azimuth <deg> (180 = from camera, 90 = frame right), elevation <deg>, intensity <n>; ambient <0-1>; fog <density or 0> |
| Exposure / tone map | exposure <n>, AgX or ACES |
| Grade | contrast <n>, saturation <n>, lift [r,g,b], gain [r,g,b], vignette <0-1>, grain <0-0.05> |
| Lens family | <24 mm / 40 mm / 85 mm>: what each is for |
| Camera grammar | default moves (e.g. slow dolly in at 10 %/s on dialogue, locked on silence); handheld only in <scene>; never <...> |
| Tempo | average shot <X> s; fastest <a> s in <where>; longest hold <b> s in <where>; rises toward <turn> |
| Transitions | default hard cut; <dissolve/fade/match cut> only at <where>, <n> frames |
| Sets | <set slugs with one-line mood each> |
| Motifs | <repeated framings marked motif: true, and why> |

The Format row must match manifest `fps`, `width`, `height` (default 24 fps, 1920x1080); `tools/preproduction_check.mjs` parses `<fps> fps, <W>x<H>`.

## Renderer

One row per scene. Default `three`; `blender` only where the look needs it, with a concrete reason (checked).

| Scene | Renderer | Reason |
|---|---|---|
| 1 | three | default |
| 2 | blender | <what three.js cannot do here: volumetric light, cloth, caustics ...> |

## Look

One fenced json block. `node tools/look.mjs films/<title>` copies it to `direction/look.json`, which the player applies
per scene on top of shots.json `look_params` (a shot's own `look_params` still wins). Required: `exposure`, `contrast`,
`grain`, `bloom`, `grade`, `scenes`. `preproduction_check` fails without the block or when look.json differs from it.

```json
{
  "tone_mapping": "ACES",
  "exposure": 1.0,
  "contrast": 1.05,
  "saturation": 1.0,
  "vignette": 0.3,
  "grain": 0.012,
  "bloom": { "strength": 0.15, "radius": 0.4, "threshold": 0.9 },
  "grade": { "temperature": 0.0, "tint": 0.0, "lut": null },
  "dof": { "aperture": 0.002, "focus_m": "auto", "max_blur": 0.01 },
  "scenes": {
    "2": { "exposure_ev": -1, "grade": { "temperature": -0.5, "lut": "cool-night", "lut_intensity": 0.8 } }
  }
}
```

| Key | Meaning |
|---|---|
| `tone_mapping` | none, linear, reinhard, cineon, aces, agx, neutral (default ACES when look.json exists) |
| `exposure`, `exposure_ev` | multiplier (> 0) and stops on top: `exposure_ev: -1` halves the light |
| `contrast`, `saturation`, `gamma`, `lift`, `gain`, `vignette`, `grain`, `background`, `fog`, `ambient`, `key` | as in `look_params` |
| `bloom` | `strength` 0-3 (0 = off; keep <= 0.3), `radius` 0-1, `threshold` in linear light |
| `grade` | `temperature` -1 (cool) .. 1 (warm), `tint` -1 (green) .. 1 (magenta), `lut`: null, a built-in name (`cool-night`, `warm-day` in `render/luts/`) or a film-relative `.cube` path, `lut_intensity` 0-1 |
| `dof` | null or `aperture` (blur per metre off the focus plane, 0 = off), `focus_m` (metres or `"auto"` = the shot's characters), `max_blur`; final renders only |
| `scenes` | `{ "<scene number>": { only the keys that differ } }`; `{}` when every scene shares the film look |

## Look params (copied into shots.json `look_params`)
```json
{"tone_mapping":"AgX","exposure":1.0,"contrast":1.1,"saturation":0.95,"gamma":1.0,"lift":[0,0,0],"gain":[1,1,1],
 "vignette":0.3,"grain":0.012,"background":"#14161c","fog":0.0,"ambient":0.45,
 "key":{"color":"#fff1dc","intensity":2.6,"azimuth_deg":40,"elevation_deg":45}}
```
