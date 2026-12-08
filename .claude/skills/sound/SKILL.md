---
name: sound
description: Plan, source, license-check and mix ambience, SFX and music for a film (Freesound API, manual Sonniss/Kevin MacLeod imports), build audio/mix.wav at -14 LUFS and feed the auto end-credits. Use after voices and before compose.
---

# sound — ambience, SFX, music, mix, credits

Inputs: manifest `scenes[]`, `direction/shots.json` (optional `sound` per shot), `audio.dialogue` from the voices stage. Outputs: `audio/sound-plan.md`, `audio/library/<slug>.wav|json`, `audio/library/LICENSES.csv`, `audio/mix.wav`, manifest `audio.ambience/sfx/music[]`, end credits (compose).

## Licence rules (MEMORY: `sound-licences`, `sound-tools`)
- Allowed: CC0 and CC-BY (any version). Rejected: NC, ND, SA, Sampling+. NEVER BBC RemArc (non-commercial). The tools enforce this at search, fetch and import time; do not override.
- Every used sound/music, CC0 included, is credited: the sidecar `credit` text is rolled into the end credits and `out/credits.txt` (paste that into the YouTube description).
- Sources: Freesound API (primary); Sonniss GDC bundles (manual download, import with `--source sonniss`); music = Kevin MacLeod (incompetech, CC-BY 4.0) or Mixkit.
- Keys live only in the repo-root `.env` (git-ignored; template `.env.example`), loaded by `tools/lib/env.mjs`: `FREESOUND_CLIENT_ID`, `FREESOUND_CLIENT_SECRET` (doubles as the Freesound API key for search + HQ previews; `FREESOUND_API_KEY` is optional), `FREESOUND_OAUTH_TOKEN`, `FREESOUND_REFRESH_TOKEN` (originals; `node tools/freesound.mjs oauth --code <code>` writes them into `.env`). Never print or read back values. If a key is missing the tool says what to add to `.env`; stop and tell the user.

## Steps
1. **Plan.** `node tools/sound_plan.mjs films/<t>`. Creates `needed` ambience (per scene) and sfx (per shot) entries with a `query` each. Edit beds in `tools/data/ambience-map.json`, or add `"sound": "..."` to a shot in shots.json (then re-run). Review `audio/sound-plan.md`; delete entries that do not belong.
2. **Search** per needed item: `node tools/freesound.mjs search "<query>" --min-dur 5 --max-dur 120 --n 8` (ambience: long, >=20 s so loops hide; sfx: `--max-dur 6`). We cannot listen. Pick by: query fit in name+tags, sensible duration, avg rating, high download count (>100 is a good sign), clean tags (not "loop pack", "music", "voice"). Prefer the top-rated CC0/CC-BY hit. If nothing fits, rephrase once, then tell the user.
3. **Fetch**: `node tools/freesound.mjs fetch <id> --film films/<t> --kind ambience|sfx|music --assign ambience:<label> [--scene N | --shot S01]`. Default is the HQ preview mp3 (adequate for drafts); `--original` needs `FREESOUND_OAUTH_TOKEN` (`node tools/freesound.mjs oauth` explains the steps; tokens expire after 24 h, renew with `oauth --refresh`). Output is 48 kHz WAV (stereo ambience/music, mono sfx). The licence is re-checked at download time.
4. **Assign.** `--assign` fills the matching `needed` entry (file, source_url, licence, credit, status done). Tune by hand in the manifest: `start` (shot-local seconds for `shot` items; scene-relative for `scene` items; composed seconds for music with neither), `dur`, `volume`. Ambience loops across its scene with 0.5 s fades and is ducked under dialogue.
5. **Music.** Download manually from incompetech.com (Kevin MacLeod, CC-BY 4.0), then `node tools/freesound.mjs import <file> --film films/<t> --source incompetech --licence "CC-BY 4.0" --author "Kevin MacLeod" --url https://incompetech.com/ --title "<Track>" --kind music --assign music:<label>`. Add a `music` manifest entry first if needed (`{"label":"theme","status":"needed","file":null}`). The credit line is exactly: `"<Track>" by Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0`. Mixkit/Sonniss/Kenney: same `import` with `--source` and `--licence`; NC/ND/SA licence strings are refused.
6. **Mix.** `node tools/mix.mjs films/<t>` builds `audio/mix.wav` on the composed timeline (title cards, dissolves, end credits included), loudnorm two-pass to -14 LUFS / -1 dBTP. Items still `needed` are skipped with a warning.
7. **Verify loudness.** `ffmpeg -hide_banner -nostdin -i films/<t>/audio/mix.wav -af ebur128=peak=true -f null - 2>&1 | tail -12` must show `I: -14.0 LUFS` (+-0.5) and true peak <= -1 dBFS.
8. **Compose.** `node tools/compose.mjs films/<t> --draft`: uses `audio.mix` (auto-runs `tools/mix.mjs` when audio exists and the mix is stale; no naive fallback), appends the end-credits roll (disable with `timeline.end_credits.enabled=false`, set `dur`, add crew via `credits.crew[{role,name}]`) and writes `out/credits.txt`.
9. `node tools/manifest.mjs validate films/<t>`; report items sourced, any left `needed`, licences used, loudness.
