## Why

A film's look, pace and camera are chosen from adjectives and a style recipe. A director who wants "like these horror reels" has no way to turn the references into numbers the pipeline can follow. FavStash (Apache-2.0, github.com/alisadiq-ai/favstash-ai-video-editing-skills) has the idea of capturing a reference style by measuring reels; this change takes the idea only and builds it in our own words and code (nothing copied; the maintainer's permission system did not allow reading that repository, so this was built from a written brief).

## What Changes

- **`tools/capture_style.mjs`**: `capture <name> <ref...>` measures 2-5 reference videos and saves `styles/<name>.json`; `show`, `list`, `use <film> <name> [--write]`, `check <film>`, `--setup-python`, `--selftest`.
  - Measures: pace (cuts per minute, shot-length distribution), cuts on words (optional transcript), camera moves (static, pan, tilt, push, pull, handheld), caption position (text band), grade (mean luma, contrast, saturation, warmth, tint, black level, vignette).
  - **Core path: ffmpeg and Node only**, always available and exercised by e2e. **Optional path: `tools/py/measure_style.py`** (numpy + opencv: Farneback optical flow for camera moves, grain, five-colour palette) when a venv exists (`STYLE_VENV`; pinned in `tools/py/requirements-style.txt`). The style file and the printout say which engine measured; a missing venv is reported, never hidden.
  - Reference videos are analysis copies: `films/<t>/reference/` (git-ignored). The style file holds numbers, names and hashes, never a path to a video. Nothing is downloaded, published or uploaded.
- **cine-direction follows a named style**: `use --write` writes `direction/style.json`, prints the director card's `| Style | <name> ... |` row and look-block defaults derived from the style grade; the Tempo and Camera grammar rows follow the style's shot length and camera mix. `preproduction_check` checks the Style row, the style file and the look block.
- **Captions are reported, not moved.** The style records where the reference captions sit against the 1248/1920 must-read line; `compose.mjs` captions (about y 1498) are untouched. The maintainer decides after a real Instagram preview.

## Capabilities

### Modified Capabilities

- `preproduction`: Captured reference style.

## Impact

- New: `tools/capture_style.mjs`, `tools/lib/style.mjs`, `tools/lib/style_selftest.mjs`, `tools/py/measure_style.py`, `tools/py/requirements-style.txt`, `styles/` (saved styles), `direction/style.json` (per film), `films/*/reference/` (git-ignored).
- Changed: `tools/preproduction_check.mjs` (style findings, only when `direction/style.json` exists), `tools/workflow.json`, studio and cine-direction skills, director-card template, `.gitignore`, `tools/e2e.mjs` (marked block).
- Cost: none (local CPU). The optional venv is about 100 MB in a folder outside the repo.
- Credit: ideas from FavStash (Apache-2.0), no code, text or sample copied (NOTICE.md).
