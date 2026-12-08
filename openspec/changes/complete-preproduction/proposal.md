## Why

The gap audit found that preproduction has no producer of its own. `scenes[]` is derived only from `direction/shots.json`, after the shots stage, and never compared with the screenplay. `sets.json` is written in the shots stage without time of day or lighting. The director card is not required for `preproduction=done`, and its path, fps and aspect are never checked. Breakdown coverage, the reasons for using the Blender renderer, and "one set per screenplay location" are unchecked. Unused sets only produce a warning.

## What Changes

- New requirement **Scene plan tool**: `node tools/scene_plan.mjs films/<title>` builds `scenes[]` from the assembled screenplay's sluglines and `screenplay/breakdown.md`, keeps edits made earlier, and records `sets.<slug>` as `planned` (closes **Per-scene plan**, **Scene contents complete**).
- New requirement **Preproduction check tool**: `node tools/preproduction_check.mjs films/<title>` checks the scene count and sluglines against the screenplay, one set slug (kebab-case) per screenplay location, breakdown coverage, a director card with a Renderer reason for every `blender` scene and a Format row matching manifest fps/size, every scene set present in `sets.json` and manifest `sets`, no unused sets, and `time_of_day` + `lighting` on every sets.json entry (closes **One set per scene**, **Renderer per scene**, **Director card**, **Set build list**).
- `sync` keeps planned scenes that have no shots yet, creates `sets.<slug>` from `sets.json` before shots exist, and records `direction.director_card` when the file exists.
- `validate_shots_ext.mjs`: an unused set becomes an error, and `time_of_day` and `lighting` become required entry fields.
- cine-direction writes the director card (with `## Renderer` table and Format row) and `sets.json` (without `shots`) in preproduction. The shots stage adds each set's `shots` list.
- Studio §3: scene_plan → director card + sets.json → preproduction_check (exit 0) → `stages.preproduction.status done`.

## Capabilities

### New Capabilities

### Modified Capabilities
- `preproduction`: ADDED Scene plan tool, Preproduction check tool.

## Impact

- Code: new `tools/scene_plan.mjs` and `tools/preproduction_check.mjs`; `tools/lib/manifest_lib.mjs` (sync), `tools/manifest.schema.json` (`scenes[].set` pattern `^[a-z0-9][a-z0-9-]*$`), `tools/validate_shots_ext.mjs`; skills `cine-direction/SKILL.md`, `cine-direction/references/director-card-template.md`, `studio/SKILL.md` §3–4; `CLAUDE.md` Commands; fixture `films/_smoke` gains a director card and sets.json fields.
- Depends on `harden-manifest-tooling` (sync never sets `done`) and `complete-story-and-screenplay` (`screenplay/breakdown.md`).
- Risk: medium (changes what preproduction produces). No Blender, network or paid calls.
