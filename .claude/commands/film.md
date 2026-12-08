---
description: One-touch film pipeline — plot → screenplay → preproduction → shots → voices → sound → edit → final MP4
argument-hint: "<idea or logline>" [--auto] [--format feature|short|tv-episode|tv-pilot|micro] [--resume <title>] [--from <stage>]
---

Run the `studio` skill on: $ARGUMENTS

- No arguments: ask for the idea first.
- `--resume <title>`: run `node tools/manifest.mjs sync films/<title>` then `node tools/manifest.mjs status films/<title>`, and continue at the first stage not `done` (and re-render stale shots).
- `--from <stage>`: rerun from that stage; stages in order: plot, screenplay, preproduction, shots, voices, sound, edit, final.
- `--auto`: skips the screenplay, director and final_cut review gates but NEVER the plot gate (the stage-1 questions and plot approval always happen); stops on the first failed check. Review gates: plot, screenplay, director, final_cut.
- Default format for the first film is a 30–60 s short (Milestone 1). `--format micro` (≤ 1 min) is recorded in story-init as `screenplay-format: short` with `target-pages: 1`; other formats: feature, short, tv-episode, tv-pilot.
