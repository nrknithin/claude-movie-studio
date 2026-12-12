## Why

One story should give both a short film or movie and a set of Reels and Shorts. The pipeline makes one 16:9 film per folder. The `story-loops` skill can plan reels (`plot/reel-split.md`: 30-60 s parts, each with stakes, big question, head fake and rehook, each rehook opening the next part), but no later stage reads that plan. Cropping the 16:9 film to 9:16 would cut off faces and action. In a 3D pipeline it doesn't have to: the same cameras can render again at 9:16, re-aimed at the subject.

## What Changes

- **`/film --cuts full,reels`** (default `full`). The cuts are recorded in the manifest (`cuts[]`), and `/film --from shots <title> --cuts full,reels` adds reels to a finished film without touching the full cut.
- **Plot stage:** the story-loops check is part of the plot check (plot-doctor item 13). With reels on, `plot/reel-split.md` is required, and the plot gate shows the parts. Each part is a complete loop, and `plot_lint` checks each part's block has all four steps and a length of 30-60 s.
- **Screenplay stage:** reel-only beats (cold open, stakes reminder, rehook card or line) are marked in the screenplay with a `[[reel: part N]]` note and are left out of the full cut.
- **Shots stage:** `tools/cut_plan.mjs` writes `direction/cuts.json` from `reel-split.md` and `shots.json`: per cut, aspect, resolution, the shots in order with their in and out points, the reel-only shots, and for 9:16 a re-aimed camera (subject kept in the centre third, same position, narrower horizontal field of view). The director gate reviews the full shot plan and the reel plan together. Short-format timing rules (stakes by 3 s, a beat every 5-10 s, head fake 5 s before the end, rehook in the last 2 s) are checked by `validate_shots_ext`.
- **Render:** `render.mjs --cut <id>` renders that cut's shots at its aspect into `render/clips/<mode>/<cut>/`; shots shared between cuts are rendered once per aspect.
- **Sound:** `mix.mjs --cut <id>` makes one mix per part: music starts and ends inside the part, loudness −14 LUFS per part.
- **Edit and final:** `compose.mjs --cut <id>` writes `out/<title>-final.mp4` for full and `out/reels/<title>-part-NN.mp4` for each part. Reels get burned-in captions from the dialogue (large, safe area for Reels and Shorts UI) and optional beat-synced cuts (music beat markers from librosa, `audio/beats.json`). The final-cut gate shows every cut, and the user approves them together or one by one.
- The full cut keeps working exactly as now when `--cuts` is not given.

## Capabilities

### Modified Capabilities

- `studio-orchestration`: Cuts.
- `plot-development`: Story loops and reel split.
- `shot-direction`: Cut plan.
- `shot-rendering`: Render per cut.
- `sound`: Mix per cut.
- `edit-compose`: Compose per cut and captions.

## Impact

- New: `tools/cut_plan.mjs`, `direction/cuts.json`, `out/reels/`, `audio/beats.json` (optional, Python librosa in the scratch venv or the laptop's Python).
- Changed: `render.mjs`, `mix.mjs`, `compose.mjs`, `plot_lint.mjs`, `validate_shots_ext.mjs`, `manifest.schema.json` (`cuts[]`, `outputs.reels[]`), studio, story-loops, cine-direction and sound skills, `workflow.json` (`when: cuts:reels`), `films/_e2e` (two 30 s reels from its 3 shots plus one reel-only shot).
- Render time: every reel shot is rendered a second time at 9:16. That's fine on the 2-core box, just slower.
- Depends on: `add-end-to-end-workflow-check`. After Milestone 1 (scope gate).

Feasibility test runs: see `feasibility.md` in this change.
