## Why

The final stage ends at `out/<title>-final.mp4` and `out/reels/<title>-part-NN.mp4`. Those files are compositor output, not something to post: the reel parts carry no cover, the captions people paste next to them are written by hand (and the sound and asset credits that CC-BY requires are easy to forget), nothing says the film is AI-generated, and each platform wants slightly different limits. The idea comes from FavStash (Apache-2.0): prepare one delivery file per platform, pick the cover from a real frame, write caption text with an AI label. This change takes the idea only; the code is this repo's own.

## What Changes

- **`tools/publish_prep.mjs <film> [--platforms ...] [--parts ...] [--preset ...] [--force] [--allow-mock] [--ignore-gate] [--dry-run] [--json]`**, an optional step after the final stage (the studio asks first). It reads only the final files (`outputs.reels[]`, `outputs.final`) and writes under `films/<title>/publish/`:
  - one delivery encode per platform and part (instagram-reels, youtube-shorts, tiktok from the reel parts; film-16x9 from the full film when it exists): x264 CRF 16, yuv420p, BT.709 tags, faststart, AAC 48 kHz. Each encode is checked after writing (codec, pixel format, colour tags, size, fps cap, duration within 0.15 s of the source, moov before mdat, audio).
  - a cover per part (and for the film) picked from a real frame by a documented deterministic rule; the timestamp is written to `publish/publish.json`.
  - a caption text file per encode: title (and "Part N of M"), the part's big question and rehook from `plot/reel-split.md`, an AI-generated label, and the credit lines of every sound, music, asset, character model and motion used (`tools/lib/credits.mjs`).
  - `CHECKLIST.md` with the by-hand steps (each platform's own AI label, the cover, a real preview).
- **Left out on purpose:** scheduling, Auto DM, analytics (paid), hashtags, calls to action, any upload, network access or account. Nothing is posted.
- **Gates:** exits 1 while `reviews.final_cut` (or the cut's own approval) is not approved, on mock voice lines, on voice-QA-failed lines, and on a failed encode check.
- Heavy outputs (`publish/*/*.mp4`, `publish/covers/`) are git-ignored; the text files may be tracked.

## Capabilities

### Modified Capabilities

- `edit-compose`: Publish prep.
- `studio-orchestration`: Publish prep as an optional step of the final stage.

## Impact

- New: `tools/publish_prep.mjs`, `films/<title>/publish/`, `workflow.json` final stage (tool, writes, deliverables), `.gitignore` entries, studio skill text, CLAUDE.md / README / MEMORY / NOTICE lines, an e2e block.
- No new dependency (ffmpeg and ffprobe, already required). No paid or network call.
- Not done here: the delivered-file QC tool (a separate change) and the caption-placement decision (the reel captions are not moved).
