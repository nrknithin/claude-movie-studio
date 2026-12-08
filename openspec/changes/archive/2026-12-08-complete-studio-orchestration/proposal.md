## Why

The gap audit found that `.claude/skills/studio/SKILL.md` and `.claude/commands/film.md` only partly carry out the `studio-orchestration` requirements. Stage order and the gate rework loop exist only as prose. Under `--auto` the skipped gates are not recorded. `--from` has no reset rule. Formats other than short are never recorded. The end-of-run report misses gates, overruns, TTS calls and the resume command. The requirements are right; the skill text is incomplete.

## What Changes

- **One-touch film command**: with no idea, `--resume` or `--from`, ask for the idea first, and create no `films/` folder until the slug is chosen.
- **Fixed stage order**: before each stage, read the manifest. If an earlier stage is not `done`, stop and name it. The `manifest set` guard from `harden-manifest-tooling` backs this up.
- **Stage status bookkeeping**: set `in_progress` on start, `done` plus `outputs` on finish (screenplay lists `screenplay/<id>.fountain`), and `failed` plus a note `<check>: <first failing line>` on failure.
- **Four review gates**: one gate protocol (AskUserQuestion → `approved`, or `changes_requested` + note → rework → ask again). The next stage waits for `approved`.
- **Auto mode**: each skipped gate is recorded as `approved` with note `auto`. The stop list names the checks (fountain_check, both shot validators, scene_continuity, glb export, shot render, plot-doctor blocker), and a stop sets the stage `failed`.
- **Format selection**: map `--format` to the story-init frontmatter (short and micro: `screenplay-format: short`, `target-pages: 1`, `runtime-target-min: 1`) and run `manifest init --format <fmt>`.
- **Rerun from a stage**: `/film --from <stage> <title>` runs `manifest reset --from <stage>`. An unknown stage is refused with the valid list.
- **End-of-run report**: built from `manifest report`, for completed and stopped runs.

## Capabilities

### New Capabilities

### Modified Capabilities

None: `skip_specs: true` (the requirements are unchanged; this brings the skill into conformance).

## Impact

- Files: `.claude/skills/studio/SKILL.md`, `.claude/commands/film.md`.
- Depends on `harden-manifest-tooling` (`init --format`, stage-order guard, `reset`, `report`, `audio.tts_calls`).
- Risk: low to medium (skill text only). Live `/film` behaviour is proven end to end in `milestone-1-short-film`. No Blender, network or paid calls.
