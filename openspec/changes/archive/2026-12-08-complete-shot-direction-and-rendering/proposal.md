## Why

The gap audit found these problems in the shots stage:
- A missing set glb or `CAM_<id>` silently falls back to a placeholder set and is recorded as a normal clip.
- `--fallback` ignores every glb instead of filling only the missing items.
- Hero frames named the way Blender writes them (4 digits) cannot be adopted, and an incomplete hero set is adopted and recorded as 48 frames.
- `render.mjs` renders while the director gate is pending.
- Nothing checks that screenplay dialogue lands in shots exactly once.
- Kept validator warnings have no recorded reason.

## What Changes

- **Set glb and shot camera** (code into conformance): when not in fallback mode, the player throws `missing export/<set>.glb` or `missing node CAM_<id>`, and `render.mjs` marks that shot `failed` with the error and keeps going.
- **Placeholder fallback and debug variants** (code into conformance): `--fallback` uses an existing glb and adds placeholders only for the missing set, camera, `CHR_` or `PROP_` items.
- **Blender hero adoption** (MODIFIED): adopt only a complete PNG set named by absolute frame number with 4–6 zero-padded digits; report the missing frame numbers; encode with the real start number; use the standard clip-hash rule; record the clip at `render/clips/<mode>/<shot>.mp4`.
- **Director review gate** (MODIFIED): `render.mjs` exits 1 while `reviews.director.status` is not `approved` unless `--ignore-gate` is given. blender-build refuses to start under the same condition. The studio §4 gate shows id, scene, set, size/angle/move, duration, dialogue, and the validator and continuity output.
- New requirement **Dialogue coverage check**: `node tools/dialogue_coverage.mjs films/<title>` compares screenplay cue/line pairs with `shots[].dialogue[]`. `validate_shots_ext.mjs` rejects dialogue keys other than `cue`, `line`, `start`, `end` (closes **Dialogue placed in shots**).
- **Both validators pass** (code into conformance): `validate_shots_ext.mjs --manifest <path>` turns every warning whose shot id is not explained in `stages.shots.note` into an error. cine-direction documents the note format `S03: <warning> kept because …`.

## Capabilities

### New Capabilities

### Modified Capabilities
- `shot-direction`: MODIFIED Director review gate; ADDED Dialogue coverage check.
- `shot-rendering`: MODIFIED Blender hero adoption.

## Impact

- Code: `render/player.mjs`, `tools/render.mjs`, `tools/lib/manifest_lib.mjs` (`heroInfo`), `tools/validate_shots_ext.mjs`, new `tools/dialogue_coverage.mjs`; skills `render-three/SKILL.md`, `cine-direction/SKILL.md`, `blender-build/SKILL.md` (gate check only), `studio/SKILL.md` §4; `CLAUDE.md` Commands.
- `films/_smoke` has no glbs: after this change, rendering it needs `--fallback` or the fixture glbs from `tools/fixtures/make_fixture_glb.mjs` (generated into scratch copies; `export/` is git-ignored).
- Changing the player version changes every shot's `inputs_hash`, so existing clips become `stale` (expected; re-render).
- Banning `direction`/`parenthetical` in shots.json dialogue removes the source `dialogue_lines.mjs` reads today. `complete-audio-and-edit` switches it to the manifest direction, so build the two back to back.
- Depends on `harden-manifest-tooling` and `complete-preproduction`. Risk: medium. No Blender or paid calls. Headless Chrome is used for rendering.
