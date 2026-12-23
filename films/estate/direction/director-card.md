# ആരാ അവിടെ? • director card

| Field | Value |
|---|---|
| Format | 24 fps, 1080x1920, 276 seconds in five 9:16 parts |
| Palette | Rust red oxide, turmeric gold, ink blue and black hair |
| Light | Amber practicals in the hall. Cool ambient through W9. |
| Lens | 36 mm, vertical sensor. Move the camera closer for faces. |
| Tempo | Six distinct poses per second held for four frames in the review edit |
| Camera | Preserve the sofa to door axis. Reverse it in part five. |
| Cuts | Leave on the last sensory cue. No title after the scrape. |

All 35 beats use the same house. See cameras.json for the 87 timed framing changes inside them. The camera and articulated models live in blender/estate.blend. The ink pass uses the actual evaluated Blender meshes and lens. Set lights are guides for the solid scene. The CPU pass calculates its own light bands.

## Separate reel cuts

| Reel | Opening | What changes | Cut on |
|---|---|---|---|
| 1 | Anagha calls for a stop | Riya checks the locked house and finds nothing | Anagha remembers tears |
| 2 | Sree asks what meeting yourself would feel like | The prank ends. Two friends leave together. A different door opens | Fathima’s question |
| 3 | Fathima calls out and a figure rushes her | The shatter cuts to Anagha still inside the bathroom | The attacker pleads in Anagha’s voice |
| 4 | Riya restrains her as the glass comes within reach | Follow Riya’s eyes. Both faces appear in one view. The returning woman never gets a reverse view of the attacker | A dying phone |
| 5 | The phone supplies the first reel’s flash | Collapse before the road replay. Wake on Fathima’s voice. Pair each friend’s smile with her remembered death | A defensive grip and the first movement of the attack |

## Renderer

| Scene | Renderer | Reason |
|---|---|---|
| 1 | blender | Preserve Rear Road sightlines in the revision 08 set and animate R01B01 on the shared timeline. |
| 2 | blender | Preserve Rear Road sightlines in the revision 08 set and animate R01B02 on the shared timeline. |
| 3 | blender | Preserve Sit Out sightlines in the revision 08 set and animate R01B03 on the shared timeline. |
| 4 | blender | Preserve Hall sightlines in the revision 08 set and animate R01B04 on the shared timeline. |
| 5 | blender | Preserve Dining sightlines in the revision 08 set and animate R01B05 on the shared timeline. |
| 6 | blender | Preserve Hall sightlines in the revision 08 set and animate R01B06 on the shared timeline. |
| 7 | blender | Preserve Hall sightlines in the revision 08 set and animate R02B01 on the shared timeline. |
| 8 | blender | Preserve Hall sightlines in the revision 08 set and animate R02B02 on the shared timeline. |
| 9 | blender | Preserve Hall sightlines in the revision 08 set and animate R02B03 on the shared timeline. |
| 10 | blender | Preserve Hall sightlines in the revision 08 set and animate R02B04 on the shared timeline. |
| 11 | blender | Preserve Dressing sightlines in the revision 08 set and animate R02B05 on the shared timeline. |
| 12 | blender | Preserve Hall sightlines in the revision 08 set and animate R02B06 on the shared timeline. |
| 13 | blender | Preserve Hall sightlines in the revision 08 set and animate R02B07 on the shared timeline. |
| 14 | blender | Preserve Hall sightlines in the revision 08 set and animate R03B01 on the shared timeline. |
| 15 | blender | Preserve Hall sightlines in the revision 08 set and animate R03B02 on the shared timeline. |
| 16 | blender | Preserve Hall sightlines in the revision 08 set and animate R03B03 on the shared timeline. |
| 17 | blender | Preserve Washroom sightlines in the revision 08 set and animate R03B04 on the shared timeline. |
| 18 | blender | Preserve Hall sightlines in the revision 08 set and animate R03B05 on the shared timeline. |
| 19 | blender | Preserve Hall sightlines in the revision 08 set and animate R03B06 on the shared timeline. |
| 20 | blender | Preserve Hall sightlines in the revision 08 set and animate R03B07 on the shared timeline. |
| 21 | blender | Preserve Hall sightlines in the revision 08 set and animate R04B01 on the shared timeline. |
| 22 | blender | Preserve Hall sightlines in the revision 08 set and animate R04B02 on the shared timeline. |
| 23 | blender | Preserve Hall sightlines in the revision 08 set and animate R04B03 on the shared timeline. |
| 24 | blender | Preserve Hall sightlines in the revision 08 set and animate R04B04 on the shared timeline. |
| 25 | blender | Preserve Hall sightlines in the revision 08 set and animate R04B05 on the shared timeline. |
| 26 | blender | Preserve Hall sightlines in the revision 08 set and animate R04B06 on the shared timeline. |
| 27 | blender | Preserve Dining sightlines in the revision 08 set and animate R04B07 on the shared timeline. |
| 28 | blender | Preserve Dining sightlines in the revision 08 set and animate R05B01 on the shared timeline. |
| 29 | blender | Preserve Dining sightlines in the revision 08 set and animate R05B02 on the shared timeline. |
| 30 | blender | Preserve Dining sightlines in the revision 08 set and animate R05B03 on the shared timeline. |
| 31 | blender | Preserve Dining sightlines in the revision 08 set and animate R05B04 on the shared timeline. |
| 32 | blender | Preserve Dining sightlines in the revision 08 set and animate R05B05 on the shared timeline. |
| 33 | blender | Preserve Dining sightlines in the revision 08 set and animate R05B06 on the shared timeline. |
| 34 | blender | Preserve Dining sightlines in the revision 08 set and animate R05B07 on the shared timeline. |
| 35 | blender | Preserve Dining sightlines in the revision 08 set and animate R05B08 on the shared timeline. |

## Look

```json
{
  "tone_mapping": "none",
  "exposure": 1,
  "contrast": 1,
  "saturation": 1,
  "vignette": 0.3,
  "grain": 0.015,
  "bloom": {"strength": 0, "radius": 0, "threshold": 1},
  "grade": {"temperature": 0, "tint": 0, "lut": null},
  "dof": {"aperture": 0, "focus_m": "auto", "max_blur": 0},
  "scenes": {}
}
```
