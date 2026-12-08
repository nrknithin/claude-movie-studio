## Context

`manifest.mjs set` validates only schema and enums; `syncManifest` ends with a derived-stage block that overwrites `stages.shots/preproduction/final`; `init` on an existing manifest calls `syncManifest`; tools call `touchStage(m, name, patch)` with no order check.

## Goals / Non-Goals

**Goals:** one enforced stage order shared by the CLI and every tool; sync that never undoes a decision; validate that catches dangling paths.
**Non-Goals:** gate enforcement in render/compose (owned by `complete-shot-direction-and-rendering` and `complete-audio-and-edit`); skill wording (owned by `complete-studio-orchestration`).

## Decisions

1. **Stage-order guard lives in the library.** A helper `canAdvance(m, stage)` returns the first earlier stage that is not `done`. "Advancing" means a new status of `in_progress` or `done`; `todo` and `failed` are always allowed.
   - `manifest set stages.<s>.status in_progress|done` exits 1 with `refusing to write: stage <s> cannot be <status>: earlier stage <e> is <status>` and leaves the file unchanged.
   - `touchStage` skips only the status change, applies the rest of the patch (outputs, note), and prints `stage order: <s> left <cur> (earlier stage <e> is <st>)`. The calling tool's exit code is unchanged, so debug renders and composes still work.
   - `validate` reports any stage in `in_progress`/`done` after a stage that is not `done` as an error.
   - Alternative rejected: making render/mix/compose exit 1, because that blocks fixture and debug runs for no gain. The studio checks order before starting a stage.
2. **Sync only fills gaps.** Sync may move a stage from `todo` to `in_progress` when it finds evidence of work (files on disk). It never sets `done` and never touches a `done` or `failed` stage. If a `done` shots stage has stale or missing clips, sync prints a warning, and `status` names the render command as before. A set whose status is `failed` stays `failed` until `export/<set>.glb` exists with a hash different from the recorded `sets.<set>.hash`. Alternative rejected: an mtime comparison, because it is unreliable across copies.
3. **Init never rewrites.** On an existing manifest, `init` prints `manifest exists; unchanged (run sync to reconcile)` and exits 0 without writing.
4. **Reset** maps gates to stages: plot→plot, screenplay→screenplay, director→shots, final_cut→edit. `reset --from <s>` sets `<s>` and every later stage to `todo` with note `reset --from <s>`, sets each gate of those stages to `pending` (date null), and keeps shots, clips, sets, audio and files. Unknown stage: exit 2 and list the valid names.
5. **Report** is read-only. Its output shape is in the spec. Duration comes from `ffprobe` and size from `fs.stat`. A missing ffprobe prints `duration: unknown` instead of failing.

## Risks / Trade-offs

- [Existing manifests out of order become unwritable through `set`] → Fix the `_smoke` fixture in this change. `reset --from` is the documented way to reopen stages.
- [Validate now needs files on disk] → Paths are resolved relative to the film folder, and null or empty values are skipped.
