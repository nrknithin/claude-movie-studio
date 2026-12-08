## Why

The gap audit found that `tools/manifest.mjs` and `tools/lib/manifest_lib.mjs` do not hold the contract the other stages rely on: stage order is documented but never enforced, `sync` overwrites stage decisions made by hand, `init` re-syncs an existing manifest and hard-codes `format: short`, and `validate` misses dangling output paths, incomplete scene records and unlicensed `done` audio items. Every later change builds on this ledger, so it goes first.

## What Changes

- **Init in the plot stage** (spec correction): `init` sets `stages.plot` to `in_progress` when `story.md` exists (matching `plot-development`), all other stages `todo`; takes `--format short|micro|feature|tv-episode|tv-pilot` (default `short`); on an existing manifest it prints a notice and writes nothing (no implicit sync).
- New requirement **Sync preserves stage and set decisions** (clarifies "preserving stage decisions" in Sync reconciles with disk): sync never changes a stage whose status is `done` or `failed`, never sets a stage `done`, and keeps a set marked `failed` until its glb content changes.
- **Validate schema and cross-file links**: also checks that referenced files exist (`outputs.*`, `story.*`, `direction.*`, every `stages.*.outputs` entry), stage order, non-null `set`/`time_of_day` on every scene once preproduction is `done`, and licence fields on every `done` ambience/sfx/music entry.
- New requirement **Stage-order guard**: `set` and the shared stage helper refuse to move a stage to `in_progress`/`done` while an earlier stage is not `done`.
- New requirement **Reset from a stage**: `manifest.mjs reset films/<title> --from <stage>` (used by `/film --from`).
- New requirement **Run report**: read-only `manifest.mjs report films/<title> [--json]` for the end-of-run report (used by `studio-orchestration`).
- Schema: `format` enum; `audio.tts_calls` integer; `audio.dialogue[]` gains `hash`, `direction`, `dur`, `end`.
- Fixture `films/_smoke` stage statuses made consistent with the stage order.

## Capabilities

### New Capabilities

### Modified Capabilities
- `production-manifest`: Init in the plot stage, Validate schema and cross-file links (MODIFIED); Sync preserves stage and set decisions, Stage-order guard, Reset from a stage, Run report (ADDED).

## Impact

- Code: `tools/manifest.mjs`, `tools/lib/manifest_lib.mjs`, `tools/manifest.schema.json`, `films/_smoke/production-manifest.json`; docs `CLAUDE.md` Commands line for manifest.
- Tools that call the stage helper (`tools/render.mjs`, `tools/mix.mjs`, `tools/compose.mjs`) stop advancing a stage out of order (they still do their work).
- Behaviour change for existing films: a manifest that is out of stage order now fails `validate` and every `set` until fixed (only `films/_smoke` exists today).
- Risk: medium (ledger used by every stage). No Blender, network or paid calls. No dependencies; all later changes depend on this one.
- Requires user confirmation of the Init spec correction.
