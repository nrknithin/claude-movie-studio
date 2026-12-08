# Director card: <title>

Every line a number, a hex or a named thing from cinecode's vocabulary.

| Field | Value |
|---|---|
| Format | <fps> fps, <W>x<H> (<aspect>), <runtime> s, <N> shots, average <X> s |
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

## Look params (copied into shots.json `look_params`)
```json
{"tone_mapping":"AgX","exposure":1.0,"contrast":1.1,"saturation":0.95,"gamma":1.0,"lift":[0,0,0],"gain":[1,1,1],
 "vignette":0.3,"grain":0.012,"background":"#14161c","fog":0.0,"ambient":0.45,
 "key":{"color":"#fff1dc","intensity":2.6,"azimuth_deg":40,"elevation_deg":45}}
```
