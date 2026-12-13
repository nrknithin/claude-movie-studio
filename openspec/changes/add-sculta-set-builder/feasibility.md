## Feasibility runs (2026-12-11, Linux cloud session: 4 cores, 16 GB, no GPU, software WebGL)

Test runs to find out what works on the cloud box before building anything. Scratch files only; nothing was committed from them.

| Check | Result |
|---|---|
| Install | `npm pack sculta-3d@0.4.6` (GPL-3.0-or-later, no dependencies, no install scripts; CLI read before running: no network or child processes). 1.7 MB unpacked. Run from the scratchpad only. |
| Build | A test room: floor, 4 walls with a door and a window cut, `PROP_DINING_TABLE` (top plus 4 legs), `PROP_ALMIRAH`, `PROP_BOTTLE` (transmission glass). `sculta eval --strict --scene --out room.glb --render room.png`: **184 ms**, every part watertight. |
| glb | 17 KB, 8 named mesh nodes (the `PROP_` names survive), 5 PBR materials. `glb_inspect` reads it. No cameras, lights or animations, as expected. |
| Axes | Sculta is Z-up and converts to Y-up on export. The first test camera ended up outside the room, so the set description has to state axes in glTF terms. |
| Player | `render.mjs --draft --fallback` at 540x960: rendered with the fallback camera, **5.9 fps**, 8.8 s for 48 frames. |
| Lighting | With a Poly Haven HDRI as environment, a point light and ACES tone mapping in a test page: correct look, 0 % clipped pixels. |

**Spike verdict: PASS** for set geometry, materials, naming and glb export. Cameras, lights and animated pieces must come from `shots.json` and `sets.json` (decisions already in this proposal). Tasks 1.1-1.3 are done.
