# Director card: E2E

Test fixture card (no Blender; placeholder sets).

| Field | Value |
|---|---|
| Format | 24 fps, 640x360 (16:9), 6 s, 3 shots, average 2 s |
| Look | smoke-neutral (base: cinematic-realistic; style recipe: none) |
| Palette | bg #1b2230, ground #2a2f38, main #d9c7a0, second #6c7a89, accent #e0703a |
| Light | key #fff1dc, azimuth 40, elevation 45, intensity 2.6; ambient 0.45; fog 0 |
| Exposure / tone map | exposure 1.0, AgX |
| Grade | contrast 1.08, saturation 1.05, lift [0,0,0], gain [1,1,1], vignette 0.3, grain 0.01 |
| Lens family | 24 mm space, 50 mm faces |
| Camera grammar | locked or slow dolly in; never handheld |
| Tempo | average shot 2 s (fixture) |
| Transitions | hard cut |
| Sets | kitchen: warm night interior; yard: cold dawn exterior |
| Motifs | none |

## Renderer

| Scene | Renderer | Reason |
|---|---|---|
| 1 | three | default |
| 2 | three | default |

## Look

The machine-readable look (copied to `direction/look.json` by `node tools/look.mjs`). Scene 1 is the night kitchen: one stop darker and cool.

```json
{
  "tone_mapping": "ACES",
  "exposure": 1.0,
  "contrast": 1.08,
  "saturation": 1.05,
  "vignette": 0.3,
  "grain": 0.01,
  "bloom": { "strength": 0.2, "radius": 0.4, "threshold": 0.8 },
  "grade": { "temperature": 0.1, "tint": 0, "lut": null },
  "dof": { "aperture": 0.002, "focus_m": "auto", "max_blur": 0.01 },
  "scenes": {
    "1": { "exposure_ev": -1, "grade": { "temperature": -0.6, "lut": "cool-night", "lut_intensity": 0.8 } }
  }
}
```
