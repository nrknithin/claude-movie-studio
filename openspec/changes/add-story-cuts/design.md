## Decisions

1. **One render source.** Cuts never copy or crop clips. Each cut renders from the same glbs and `shots.json`, with its own aspect and camera adjustment. The inputs hash includes the cut id and aspect, so full and reel clips resume independently.
2. **9:16 camera rule.** The camera keeps its position and keyed path. The horizontal field of view narrows to the 9:16 frame, and the aim yaws so that the shot's `subject` (a node name in shots.json, new optional field) stays in the centre third. A shot can override this with `cuts.reels.camera` (`dolly_back`, `offset`).
3. **Reel-only shots** live in `shots.json` with `"cuts": ["reels"]`; full-cut shots default to `["full"]` and shared shots list both. `dialogue_coverage` counts reel-only shots only for the reels cut.
4. **Captions.** Generated from the manifest dialogue lines and their timing (voices stage). Burned in with ffmpeg `subtitles` and an ASS style: bold, 7 % of frame height, bottom third above the platform UI safe area. Full cut: off by default, `captions: true` per cut.
5. **Gates.** No new gates. Plot gate shows the reel split; director gate shows `cuts.json`; final_cut gate lists every output. `--auto` treats them like today.
6. **Manifest.** `cuts: [{ id, aspect, parts? }]`, `outputs.final` stays the full cut, `outputs.reels: [{ part, file, duration }]`.
