---
description: One-touch film pipeline — plot → screenplay → preproduction → shots → voices → sound → edit → final MP4
argument-hint: "<idea or logline>" [--crew] [--auto] [--format feature|short|tv-episode|tv-pilot|micro] [--langs en,ml] [--resume <title>] [--from <stage>]
---

Run the `studio` skill on: $ARGUMENTS

- `--crew`: use the animation-crew skill throughout. Resume automatically when direction/crew.json exists.
- No arguments (no idea, `--resume` or `--from`): ask for the idea first (AskUserQuestion); no folder under `films/` is created until the idea is given and the slug is chosen.
- `--resume <title>`: run `node tools/manifest.mjs sync films/<title>` then `node tools/manifest.mjs status films/<title>`, and continue at the first stage not `done` (and re-render stale shots).
- `--from <stage>`: run `node tools/manifest.mjs reset films/<title> --from <stage>` (exit 2 = unknown stage: show the valid names and stop), then continue as resume; stages in order: plot, screenplay, preproduction, shots, voices, sound, edit, final.
- `--auto`: skips the screenplay, director and final_cut review gates but NEVER the plot gate (the stage-1 questions and plot approval always happen); each skipped gate is recorded `approved` with `note auto`; stops on the first failed check (fountain_check, `validate_shots.py`, `validate_shots_ext.mjs`, `scene_continuity.mjs`, glb export, shot render, plot-doctor blocker) and reports. Review gates: plot, screenplay, director, final_cut.
- `--langs <codes>`: language versions of one film (first code = primary; default: one language, no `languages` in the manifest). Picture is shared; dialogue, voices, mix, captions and `out/<title>-final.<lang>.mp4` are per language (studio skill, Language versions).
- Default format for the first film is a 30–60 s short (Milestone 1). `--format micro` (≤ 1 min) is recorded in story-init as `screenplay-format: short`, `target-pages: 1`, `runtime-target-min: 1`; other formats: feature, short, tv-episode, tv-pilot. After story-init the studio runs `node tools/manifest.mjs init films/<title> --format <fmt>`.
