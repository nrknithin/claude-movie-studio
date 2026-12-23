# How `S.add_shot_camera(shot)` turns shots.json into CAM_<id>

Source: `vendor/escapement/studio_live.py` (`SIZE_FRAME`, `SIZE_AIM`, `ANGLE_EL`, `_move`, `add_shot_camera`).

## Inputs read

`shot.id`, `shot.start`, `shot.end` (frames, `[start, end)`), `shot.characters`, `shot.props`,
`shot.camera.size`, `.angle`, `.lens_mm` (default 35), `.move.type` + `.move.line` + `.move.speed` +
`.move.moving_at_start` (a bare string camera or move is read as the line). Optional: `camera.azimuth_deg`,
`camera.distance_m`, `camera.fstop`.

## Target

`target=` argument, else every `CHR_<NAME>` of `shot.characters` found in the set, else `PROP_<NAME>`s, else the
origin. Subject height = `obj["studio_height"]` or its bounding box (1.7 m for a point). Two or more targets:
aim at their centroid and widen until all fit across the frame.

## Size → distance

Distance = (fraction × subject height) / (2 tan(vFOV/2)), vFOV from `lens_mm`, 36 mm sensor (AUTO fit) and the
set's aspect. Aim height = aim fraction × subject height.

| size | fraction of subject height in frame | aim at |
|---|---|---|
| ECU / XCU / INSERT | 0.07 | 0.93 |
| BCU | 0.11 | 0.92 |
| CU | 0.20 | 0.90 |
| MCU | 0.34 | 0.86 |
| MS (also OTS, POV) | 0.52 | 0.76 |
| MLS (cowboy, two-shot) | 0.75 | 0.65 |
| FS | 1.15 | 0.52 |
| LS | 1.35 | 0.50 |
| MWS | 1.7 | 0.48 |
| WS | 2.4 | 0.45 |
| VWS | 4.0 | 0.42 |
| EWS / ELS / establishing | 6.5 | 0.40 |

## Angle → elevation / roll

eye 0° · high +25° · low -18° · bird's-eye +70° · overhead/top +85° · worm's-eye -40° · dutch/canted: roll 12°.
Camera never goes below ground + 8 cm. Azimuth 0 = camera on -Y looking +Y (sees a placeholder's face).

## Move → keys (sampled every 2 frames, linear interpolation, easing applied to the parameter)

| move words | keys (m = speed: slow 0.6, medium 1, fast 1.5) |
|---|---|
| locked / static / none | 2 identical keys |
| push in, dolly in, push to | distance 1+0.2m → 1-0.2m of nominal |
| pull out/back, dolly out, reveal | distance 1-0.2m → 1+0.3m |
| zoom in / zoom out | lens ×(1+0.25m)^∓1 → ^±1, camera fixed |
| dolly zoom / vertigo | distance and lens ×0.75 → ×1.35 together (subject size held); "dolly in"/"zoom out" reverses |
| pan (left/right) | aim yaws 30°·m across the shot; whip pan 90° |
| tilt up / down | aim pitches 24°·m |
| tracking, truck, crab, follow (left/right) | camera and aim slide 0.36·m·distance sideways |
| orbit / arc (left/right) | azimuth ±15°·m around the target |
| crane / pedestal up/down | camera height ±0.25·m·distance; crane keeps the aim, pedestal moves it too |
| handheld (alone or with any move) | `common.shake` noise (0.008·m m, 0.0035·m rad) over the shot |

Easing: "linear"/"constant" linear · "ease-in" · "ease-out" · "ease-in-out"/"inertia" smoothstep · default
smoothstep, or ease-out when `moving_at_start` is true.

## Tweaks after `look`

`azimuth_deg` (side), `distance_scale` (0.8 tighter, 1.2 looser), `target` (object, name, list of names or xyz),
`subject_height`, `step`. Hand edits: key `CAM_<id>` directly with `C.key_vec`; keep keys inside the shot range.
Lens animation also lands in extras `lens_mm_start` / `lens_mm_end` in case the exporter drops it.
