## Why

The `project-governance` requirement "Milestone 1 scope gate" forbids expanding any capability until one 30–60 s short has gone through all eight stages, including one deliberate interruption during rendering followed by `/film --resume <title>` that does not re-render finished shots. The only film so far is the `films/_smoke` fixture (18.4 s, voices and final not done, no resume log), so the gate is open. This change is the run that closes it, after changes 1–8 have been built.

## What Changes

- Run `/film "<idea>"` (default format short) through plot, screenplay, preproduction, shots, voices, sound, edit and final, asking all four gates (no `--auto`, so every gate is exercised).
- Interrupt `tools/render.mjs` deliberately after at least one shot has finished, end the session, and in a fresh session run `/film --resume <title>`.
- Collect the evidence: manifest with all stages `done`, final MP4 of 30–60 s, a resume log showing finished shots skipped, the `manifest report` output, and no global writes.
- Record `milestone-1: DONE <date> films/<title> <seconds> s` in MEMORY.md.
- No requirement text changes (`skip_specs: true`). It verifies **Milestone 1 scope gate** and, end to end, the studio-orchestration requirements Fixed stage order, Four review gates, Resume after interruption and End-of-run report.

## Capabilities

### New Capabilities

### Modified Capabilities

None: `skip_specs: true` (a verification run, no requirement changes).

## Impact

- Creates `films/<title>/` (tracked text artefacts plus the final MP4; heavy outputs are git-ignored).
- Depends on all of: `harden-manifest-tooling`, `complete-studio-orchestration`, `complete-story-and-screenplay`, `complete-preproduction`, `complete-shot-direction-and-rendering`, `complete-audio-and-edit`, `complete-governance`, `validate-blender-live-path` (MEMORY must record `shim-live-test: PASS`).
- USER ACTION throughout: answer the story questions and all four gates; approve the paid Gemini TTS calls (count shown first, about 6–15 lines); Freesound network access (key in `.env`); live Blender 5.3 with the MCP connected for the set builds; agree on when to interrupt the render.
- Risk: high. It uses paid calls, the network and the user's live Blender file. Nothing is published or pushed.
