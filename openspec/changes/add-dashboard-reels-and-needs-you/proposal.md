## Why

The project dashboard (`tools/dashboard.mjs`) shows a lot per film but never reads the reel parts (`outputs.reels`, `outputs.reels_draft`, `direction/cuts.json`, `reviews.final_cut.cuts`, `plot/reel-split.md`), does not say what is waiting for the maintainer, and gives no way to start a review without typing the prompt. Ideas (only ideas, from a written brief; no FavStash file, text or image was read or copied) come from FavStash (Apache-2.0).

## What Changes

- **Reel parts tab** per film that has the reels cut: draft and final players per part, the four loop fields (stakes, big question, head fake, rehook) from `plot/reel-split.md` with each rehook printed beside the next part's big question, cut point, shots (reel-only marked), the final_cut approval of the reels cut and the delivered-file check result of the part.
- **First-second frame strip** per part: frames at 0, 0.5, 1, 1.5 and 2 s as small JPEG data URIs plus the first-second gate verdict, from `tools/lib/qc.mjs` (`saveFirstSecondFrames`, `firstSecondGate`). Cached by the file's content hash in `films/<t>/render/dashboard-frames/<hash>/`; skipped with a note without ffmpeg or with `--no-frames`.
- **Needs you** strip (page top and each film's Overview): gates pending (once their stage is under way) or with changes requested, the reels cut's final_cut state, voice QA fails, TTS lines waiting for the maintainer's OK, sounds still needed, failed shots, a failed delivered-file check.
- **Review buttons** that copy a ready prompt (`/film --resume <title>` plus the gate question and how to record the answer). Clipboard API when the page can use it; otherwise a visible, selected textarea appears next to the button (file:// pages).
- **`--watch [--interval <s>]`**: polls `films/` and rebuilds the page on change; Ctrl-C stops.
- **Storage panel**: sizes of `render/frames`, `render/tmp`, `render/cuts`, `render/clips`, the dashboard frame cache, `audio/tts-out`, imported-sound sources, reference videos, `films/_tts-out` and the Python venvs; which are safe to clear and why; the command to run. Nothing is ever deleted by the dashboard.
- Still read-only and zero-dependency (one self-contained HTML page, no CDN); the frame cache is the only thing it writes besides the page.

## Capabilities

### Modified Capabilities

- `studio-orchestration`: dashboard requirements.

## Impact

- New: `tools/lib/dashboard_data.mjs`, `tools/fixtures/make_dashboard_fixtures.mjs`; changed: `tools/dashboard.mjs`, `tools/e2e.mjs` (marked block), `tools/workflow.json`, `.gitignore` (frame cache), studio skill text, CLAUDE.md, README, MEMORY, NOTICE.
- No dependency added. Skipped on purpose: show mode, brand map, sign-in, scheduling, token telemetry, any studio.json.
