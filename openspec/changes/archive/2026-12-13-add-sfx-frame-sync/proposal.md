## Why

`tools/mix.mjs` places every sound effect by a number of seconds into its shot. A slam, a strike or a swell into a reveal then lands a few frames early or late, and the file's own lead-in (a rustle before the hit, a quiet rise before the peak) shifts the hit further. In a short horror film one sound a few frames off the picture reads as a mistake. The ideas here come from FavStash's frame-synced effects (Apache-2.0, ideas only, no code or text copied).

## What Changes

- **Event times in the shot plan (optional).** `shots.json` shots may carry `events`: `{ "<name>": <global frame inside the shot> }`, and `sound` entries may be an object `{ label, event, align, offset_frames }` instead of text. `event` is a name or `"start"` (the shot's first frame). Old films have neither and are untouched.
- **Cue fields.** `sound_plan.mjs` copies `event`, `align` and `offset_frames` onto the sfx cue. The manifest `audio.sfx[]` schema gains `event`, `align` (`attack` | `peak` | `start`), `offset_frames` and `placed`.
- **Placement in whole frames.** For an sfx item with `event`, `mix.mjs` measures the file's attack (struck sounds) or peak (swells) with ffmpeg and Node, then starts the file on the whole frame that puts that point on the event frame (within half a frame). A file that would have to start before the film is trimmed at its head. The result is written to `audio.sfx[].placed`.
- **True-peak ceiling.** A mix that holds frame-synced effects is normalised to -2.5 dBTP instead of -1, and the written file is measured back; over the ceiling by more than 0.3 dB fails.
- **`tools/sfx_sync.mjs`**: `onset <file>`, `report <film>`, `selftest`.
- **Validation.** `validate_shots_ext.mjs` checks `events` and object `sound` entries; `manifest validate` checks that an sfx `event` resolves.
- **mix_hash** adds `event`, `align`, `off` and the event frame for items with `event` only, so films without events keep their hash.

## Capabilities

### Modified Capabilities

- `sound`: frame-synced effects, true-peak ceiling.
- `shot-direction`: `events` and object `sound` entries in shots.json.

## Impact

- New: `tools/lib/sfx_sync.mjs`, `tools/sfx_sync.mjs`. Changed: `tools/mix.mjs`, `tools/sound_plan.mjs`, `tools/validate_shots_ext.mjs`, `tools/manifest.mjs`, `tools/manifest.schema.json`, `tools/lib/timeline.mjs` (mix_hash), `tools/lib/manifest_lib.mjs` (events carried to the shot record, left out of `inputs_hash`), `tools/workflow.json`, the sound and studio skills, `tools/e2e.mjs` (one marked block).
- No new dependency, no network, no paid call.
- Needs from the maintainer: the shot-plan authoring step (who writes `events`) is cine-direction's; this change only defines the fields.
