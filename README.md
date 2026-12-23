# Claude Movie Studio

[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)
![Node >= 22.20](https://img.shields.io/badge/node-%3E%3D22.20-339933)
![Blender 5.3](https://img.shields.io/badge/blender-5.3-orange)
[![Spec-driven: OpenSpec](https://img.shields.io/badge/spec--driven-OpenSpec-blue)](https://github.com/Fission-AI/OpenSpec)

A Claude Code project that turns a one-line idea into a finished short film: story, screenplay, shot direction, 3D sets, rendered shots, voices, sound, edit and end credits. It runs locally; Claude Code is the producer and the tools in this repo do the work.

See [Story canon](STORY.md) for standalone writing, per-film rules, approval and recovery.

## Directed animation

See [Directing a reaction](PERFORMANCE.md) for GSAP camera and expression curves, Theatre.js project import, private per-reel edit lists, Remotion captions, SRT and local Chromium rendering.

Use `/film "a story idea" --crew --cuts full,reels` or `/film --resume <title> --crew`. Eight [production roles](.agents/skills/animation-crew/SKILL.md) share the existing stages. Claude and Codex role definitions live in `.agents/agents` and `.codex/agents`. The workflow also works sequentially without launching agents.

After shot planning, run `node tools/crew.mjs init films/<title>` once. Fill in `direction/crew.json`. Use `build` to regenerate the eight briefs under `render/review/crew/` and `check` for unresolved work. Review actual assets, blocking, performances, mixes and final clips with `review`. Replacing evidence reopens its review. The workflow is local and does not call a video service. Crew checks apply to all planned cuts and languages before final export.

## What it is

You type `/film "<idea>"`. The `studio` skill walks eight stages in order and records every decision and output in one ledger per film, `films/<title>/production-manifest.json`. Four review gates stop for your approval. Nothing is rendered twice: each shot and each voice line carries a content hash, so an interrupted run resumes where it stopped.

What is in the box:

- Project skills for writing, direction, animation and delivery through `/film`.
- Node tools in `tools/` (manifest, validation, render, compose, mix, Freesound).
- Vendored subsets of two MIT projects: cinecode (direction, headless capture) and escapement (Blender scene builders).
- A project-scoped MCP server for Gemini text-to-speech.

Example session:

```text
> /film "a lighthouse keeper finds a letter from her future self" --format micro
studio: stage 1 plot - 8 questions (format, tone, ending, protagonist, setting, look)
studio: premise, story bible, plot-doctor check ... 0 blockers
gate plot: approve? (always asked, even with --auto)
studio: stage 2 screenplay -> screenplay/lighthouse.fountain, fountain_check exit 0
...
studio: stage 8 final -> films/lighthouse/out/lighthouse-final.mp4
```

(Illustrative transcript; exact wording depends on the run.)

## How it works

```mermaid
flowchart LR
  A[1 plot] -->|gate: plot| B[2 screenplay]
  B -->|gate: screenplay| C[3 preproduction]
  C --> D[4 shots]
  D -->|gate: director| E[5 voices]
  E --> F[6 sound]
  F --> G[7 edit]
  G -->|gate: final_cut| H[8 final]
  M[(production-manifest.json)] -.- A
  M -.- D
  M -.- H
```

| # | Stage | What happens | Outputs in `films/<title>/` |
|---|---|---|---|
| 1 | plot | Questions, premise, story bible via the story skills, then `plot-doctor` checks plot holes and continuity | `story.md`, registries, `plot/plot-check.md` |
| 2 | screenplay | Scene-by-scene Fountain; `fountain_check` lints it against the registries | `screenplay/seq-NN-*.fountain`, `screenplay/<id>.fountain` |
| 3 | preproduction | Set, assets, characters and renderer (three or blender) per scene; director card | manifest `scenes[]`, `direction/director-card.md` |
| 4 | shots | `cine-direction` writes shots and sets; `blender-build` builds one glb per set in live Blender; `render-three` renders clips | `direction/shots.json`, `direction/sets.json`, `export/<set>.glb`, `render/clips/<mode>/<shot>.mp4` |
| 5 | voices | One Gemini TTS voice per character, every line timed and checked by speech recognition | `audio/dialogue/*.wav`, `audio/qa/*.json` |
| 6 | sound | Ambience, SFX and music from licensed sources, mixed to -14 LUFS with dialogue ducking | `audio/mix.wav`, `audio/library/LICENSES.csv` |
| 7 | edit | ffmpeg compositor: clips, audio, titles, transitions, auto end credits | `out/<title>-draft.mp4` |
| 8 | final | Full-size render and compose | `out/<title>-final.mp4`, `out/credits.txt` |

Review gates (recorded under `reviews` in the manifest, asked with AskUserQuestion): plot, screenplay, director (shot plan), final_cut. `--auto` skips screenplay, director and final_cut, but never the plot gate. A failed check (continuity, shot validation, glb export, render) stops auto mode and reports.

Rules the pipeline enforces:

- Stages run in order; `manifest.mjs set` refuses to start or finish a stage while an earlier one is not done.
- All shots of one scene share one set glb and one lighting setup (`scene_continuity.mjs`).
- Resume: `/film --resume <title>` runs `manifest.mjs sync` (re-detects files, recomputes hashes, marks changed shots `stale`) and continues at the first stage not done. `/film --from <stage> <title>` resets that stage and everything after it.
- Blender is driven only through the Blender MCP in your open Blender window; nothing runs headless Blender, and no shell Python ever touches bpy.
- Paid or network generators (Blender MCP `generate_*`, Gemini TTS) are used only after your OK for that use; `--auto` does not imply consent.

## Skills

All skills live in `.claude/skills/<name>/SKILL.md` and are project-scoped.

### Orchestration

| Skill | Purpose |
|---|---|
| `studio` | Runs the `/film` pipeline: routes each stage to a skill, keeps the manifest current, stops at the four gates |

### Production

| Skill | Purpose |
|---|---|
| `plot-doctor` | Checks a drafted plot for holes and continuity problems (beat table, causality, motivation, setups and payoffs, timeline, stakes) before the screenplay; writes `plot/plot-check.md` |
| `cine-direction` | Turns the Fountain screenplay into a director card, a timed shot list (`shots.json`) and a set build list (`sets.json`) |
| `blender-build` | Builds one Blender scene per set in the live Blender through the Blender MCP, keys one camera per shot, exports a glb |
| `render-three` | Renders shots to MP4 from `shots.json` and the glb files with the three.js player and headless Chrome capture; draft and final modes |
| `voices` | Casts Gemini TTS voices per character, generates, normalises and times every dialogue line, records them in the manifest |
| `sound` | Plans, sources, licence-checks and mixes ambience, SFX and music; feeds the end credits |
| `story-loops` | Checks that a story keeps people watching: stakes, big question, head fake, rehook, and loops that cascade. Splits a long story into 30-60 s reels that each carry all four steps |

### Story pack (24 skills, the repo owner's own work, with a Story CLI)

Used for the plot and screenplay stages. Several carry a screenplay form (Fountain) next to their prose form: `story-init`, `chapter-writing`, `scene-craft`, `revision-continuity` and `adaptation`.

| Group | Skills |
|---|---|
| Start and structure | `premise-workshop` (idea to premise and logline), `story-init` (create the project; screenplay form here), `plot-structure` (arcs, pacing, foreshadowing), `theme-craft` (theme, lie and truth, antagonist design) |
| People and world | `character-management`, `worldbuilding`, `series-continuity` (sequels and canon across books), `research` (facts and sources) |
| Drafting | `chapter-writing` (chapters, and scenes in screenplay form), `scene-craft` (scene structure, subtext, outcomes), `discovery-drafting` (write without an outline), `interactive-fiction` (branching stories), `verse-craft` (poems, lyrics, meter), `genre-craft` (genre conventions) |
| Revision | `revision-continuity` (continuity and structural passes), `line-editing` (sentence-level polish), `voice-style` (style sheet, character voices, prose lint), `editorial-review` (sensitivity, permissions, AI disclosure), `reader-panel` (simulated beta read), `feedback-triage` (real reader feedback) |
| Delivery and tooling | `adaptation` (audiobook, screenplay, picture book, comics), `publishing` (book publishing), `submission` (query letters, submissions), `story-maintenance` (validate, reindex, checks; owns the Story CLI) |

`publishing` and `submission` are about publishing books; the studio does not use them.

Story CLI: `node .claude/skills/story-maintenance/scripts/story.js <cmd>`. It rejects `--form screenplay`, so a screenplay project is initialised without `--form` and then gets `medium: screenplay` in the frontmatter.

### Spec workflow (OpenSpec)

| Skill | Purpose |
|---|---|
| `openspec` | Entry point for any OpenSpec request |
| `openspec-explore` | Think through an idea or problem before or during a change |
| `openspec-propose` | Create a change with proposal, design, specs and tasks in one step |
| `openspec-update-change` | Revise a change's artifacts and keep them consistent |
| `openspec-apply-change` | Implement a change's tasks |
| `openspec-sync-specs` | Merge a change's delta specs into the main specs without archiving |
| `openspec-archive-change` | Archive a finished change |

## Tools

All tools are zero-dependency Node ESM scripts in `tools/` (run from the repo root). Exit codes are read from each script's header.

| Tool | Usage | Exit codes |
|---|---|---|
| `manifest.mjs` | `init <film> [--format short\|micro\|feature\|tv-episode\|tv-pilot]`, `sync`, `status`, `set <film> <path> <value>`, `validate`, `reset <film> --from <stage>`, `report <film> [--json]` | 0 ok, 1 problems, 2 usage |
| `fountain_check.mjs` | `node tools/fountain_check.mjs <film> [--json] [--final]` lints the screenplay against the registries, scene notes, sequence numbering, beat coverage and heading prefixes (55 lines = 1 page = 60 s)
 | 0 clean, 1 findings, 2 usage |
| `fountain_assemble.mjs` | `node tools/fountain_assemble.mjs <film> [--force]` joins `seq-*.fountain` into `<id>.fountain` | 0 ok, 1 refused or error, 2 usage |
| `plot_lint.mjs` | `node tools/plot_lint.mjs <film> [--gate] [--json]` checks registry files for every beat-table character and location, plot-check sections and severities; `--gate` fails on open blockers | 0 clean, 1 findings, 2 usage |
| opening-hook rules | `plot_lint.mjs` prints each rehook beside the next part's big question and never-failing warnings for the big question (one sentence ending in "?"), the opening line (3 s or less, no "part 3" lead-in) and the `Muted:` line (muted test); `validate_shots_ext.mjs` requires motion from frame 1 on the first shot of every reel part; `cut_plan.mjs` handles optional opening variants (`Opening shots:` / `Opening pick:` in `plot/reel-split.md`). See `.claude/skills/story-loops/references/openings.md`. |
| `fountain_breakdown.mjs` | `node tools/fountain_breakdown.mjs <film>` writes `screenplay/breakdown.md` (locations, characters, props with scene numbers) from the assembled screenplay | 0 ok, 1 missing registry file, 2 usage |
| `validate_shots_ext.mjs` | `node tools/validate_shots_ext.mjs <shots.json> [--sets <sets.json>]` checks the project's extended shot fields | 0 ok, 1 errors, 2 usage |
| `scene_continuity.mjs` | `node tools/scene_continuity.mjs <film> [--json]` one set, lighting and screen direction per scene | 0 clean, 1 findings, 2 usage |
| `render.mjs` | `node tools/render.mjs <film> --draft\|--final [--shots S01,S03] [--force] [--workers N] [--verify] [--debug] [--fallback] [--keep-frames]` resumable per-shot clips | 0 ok, 1 failure, 2 usage |
| `dialogue_lines.mjs` | `node tools/dialogue_lines.mjs <film> [--json]` lists dialogue lines with WAV status (missing, stale, ok) | 0 ok, 2 usage |
| `sound_plan.mjs` | `node tools/sound_plan.mjs <film>` cue sheet from scenes and shots into `audio/sound-plan.md` and the manifest | 0 ok, 1 error, 2 usage |
| `freesound.mjs` | `search "<query>" [--max-dur S] [--min-dur S] [--n 10] [--json]`, `fetch <id> --film <film> [...]`, `import <path> --film <film> --source ... --licence ... --author ...`, `oauth [--code <code>\|--refresh]` | 0 ok, 1 failure or licence rejected, 2 usage or missing credentials |
| `look.mjs` | `node tools/look.mjs <film> [--check] [--json]` copies the director card's `## Look` json block (exposure, bloom, grade, depth of field, per-scene overrides) to `direction/look.json` for the player | 0 ok, 1 missing or invalid block, 2 usage |
| `polyhaven.mjs` | `search hdris\|textures\|models "<words>"`, `fetch hdri\|texture\|model <id> --film <film> [--res 1k] [--set <set>]`: Poly Haven assets (CC0, no key) into `assets/library/polyhaven/` with a row in `assets/library/LICENSES.csv`; `POLYHAVEN_MOCK=1` for offline fixtures | 0 ok, 1 failure or nothing found, 2 usage |
| `glb_lights.mjs` | `node tools/glb_lights.mjs <film> [--set <slug>] [--convert]` reports the light units of the set glbs, converts Blender's default photometric units to three.js units (x 1/683) and records `light_units` in `sets.json`; the proof is `node tools/render.mjs <film> --check-exposure` (exit 1 above 5 % clipped pixels) | 0 ok, 1 a glb looks unconverted, 2 usage |
| `sfx_sync.mjs` | `node tools/sfx_sync.mjs onset <file>\|report <film>\|selftest` frame-synced sound effects: measures a file's attack and peak, lists where each `event` effect lands, offline selftest; `mix.mjs` uses the same rules (struck sounds on their attack, swells on their peak, whole frames, -2.5 dBTP ceiling) | 0 ok, 1 findings, 2 usage |
| `mix.mjs` | `node tools/mix.mjs <film> [--lufs -14] [--tp -1]` builds `audio/mix.wav`, ducks ambience and music under dialogue, loudnorm two-pass | 0 ok, 1 failure, 2 usage |
| `compose.mjs` | `node tools/compose.mjs <film> --draft\|--final [--compositor ffmpeg] [--allow-mock]` (`--final` refuses mock dialogue without `--allow-mock`) joins clips, titles, transitions, audio and end credits | 0 ok, 1 failure, 2 usage, 3 compositor not installed (hyperframes) |
| `qc_final.mjs` | `node tools/qc_final.mjs <film> [--draft\|--final] [--summary] [--json] [--strict]` (or `--file <x.mp4> [--reel] [--size WxH] [--fps N]`) checks the delivered files after compose: first-second gate (frames at 0, 0.5, 1, 1.5, 2 s), black, frozen and silent stretches, loudness and true peak after encoding, streams, size, fps, start_pts of both streams, caption placement against y 1248 (reported, never moved); writes `out/qc/*.json` and manifest `qc`; compose runs it after every file | 0 no errors, 1 an error (or a warning with `--strict`), 2 usage |
| `publish_prep.mjs` | `node tools/publish_prep.mjs <film> [--platforms instagram-reels,youtube-shorts,tiktok,film-16x9] [--parts 1,2] [--preset medium] [--force] [--dry-run] [--json]` after the final: one delivery encode per platform (x264 CRF 16, bt709, faststart, checked), a cover per part from a real frame, caption text with an AI-generated label and the credits, a checklist, in `films/<film>/publish/`. Posts, uploads and schedules nothing | 0 ok, 1 gate/check failed, 2 usage, 3 ffmpeg missing |
| `cut_plan.mjs` | `node tools/cut_plan.mjs <film> [--json]` with `/film --cuts full,reels`: writes `direction/cuts.json` (full film 16:9 and 9:16 reel parts of 30-60 s with their shots, in/out points and the re-aimed camera rule per shot) from `plot/reel-split.md` and `shots.json`; then `render.mjs`, `mix.mjs` and `compose.mjs` take `--cut reels` (`out/reels/<film>-part-NN.mp4`, captions burned in) | 0 written, 1 findings, 2 usage |
| `beats.mjs` | `node tools/beats.mjs <film> [--python <exe>]` optional music beat markers (`audio/beats.json`, Python with librosa) for beat-synced reel cuts | 0 written, 1 failure, 2 usage, 3 librosa not available |
| `workflow_check.mjs` | `node tools/workflow_check.mjs [--contract <file>] [--json]` checks the stage I/O contract `tools/workflow.json`: every input has a producer, every output a reader or deliverable mark, the studio skill and the contract name the same skills and tools, no orphan tools | 0 clean, 1 findings, 2 usage |
| `e2e.mjs` | `npm run e2e` (`node tools/e2e.mjs [--keep] [--json] [--no-cuts]`, run twice: `--no-cuts` for the one-cut film, then with the reels cut) runs all 8 stages offline on the fixture `tools/fixtures/e2e` in `films/_e2e-run`, with an interrupted and resumed render, mock voices and `FREESOUND_MOCK=1` | 0 pass, 1 fail (run folder kept) |
| `voice_qa.mjs` | `node tools/voice_qa.mjs <film> [--lines ...] [--force] [--recogniser whisper\|mock\|none] [--dry-run] [--json] [--lang <code>\|all]` checks what was said in each dialogue WAV (local Whisper, direction read aloud, length, pauses, pitch, level); writes `audio/qa/*.json` and `audio.dialogue[].qa`; `--selftest` runs fixed cases offline | 0 ok, 1 a line failed, 2 usage, 3 Python/model missing |
| `capture_style.mjs` | `node tools/capture_style.mjs capture <name> <ref...> [--film films/<t>] [--transcript ...] \| show \| list \| use films/<t> <name> --write \| check films/<t> \| --setup-python \| --selftest` measures 2-5 reference videos (pace, cuts on words, camera moves, caption position, grade; ffmpeg + Node, plus optional numpy/opencv in a venv named by `STYLE_VENV`) and saves `styles/<name>.json`; `use` writes `direction/style.json` for cine-direction (Style row, look defaults). References stay git-ignored analysis copies | 0 ok, 1 findings, 2 usage, 3 venv |
| `tts_mock.mjs` | `node tools/tts_mock.mjs <film>` test stand-in for Gemini TTS: tone WAVs per line, marked `mock: true` | 0 ok, 1 failure, 2 usage |
| `dashboard.mjs` | `npm run dashboard` (`node tools/dashboard.mjs [--films <dir>] [--out <file>] [--only a,b] [--json] [--watch [--interval <s>]] [--no-frames]`) writes `films/dashboard.html`: a "Needs you" strip, a storage panel (sizes and commands, never deletes), a table of every film project, and per project a Reel parts tab (draft and final players, stakes / big question / head fake / rehook, first-second frame strip), its pipeline and gates with copy-prompt review buttons, its pipeline and gates, story and registries, the screenplay in screenplay layout, scenes/sets/shots, generated assets with video and audio players, sound licences, results and every file in readable form | 0 written, 1 no projects, 2 usage |
| `rig.mjs` | `node tools/rig.mjs <in.glb> <out.glb> --backend manual\|make-it-animatable\|unirig` rigs a character glb, renames its bones to the standard humanoid names and verifies it (`glb_inspect.mjs <glb> --rig`); a failed rig leaves a static model | 0 rigged, 1 failed, 2 usage |
| `motions.mjs` | `node tools/motions.mjs list\|check\|import` the motion clip library `assets/library/motions/` with a licence record per clip (CC0/CC-BY in git; no-redistribution clips in `local/`) | 0 ok, 1 findings, 2 usage |
| `characters.mjs` | `node tools/characters.mjs plan\|review\|lipsync <film>` character models and rigs per film (manifest `characters`, `motions`), the director-gate review (`direction/character-review.md`, frames in `render/review/characters/`), word-timed lip sync (`direction/lipsync.json`: envelope, word times, mouth shapes held 2+ frames, seeded blinks, expression and look changes) | 0 ok, 1 findings, 2 usage |
| `env_keys_check.mjs` | `node tools/env_keys_check.mjs [--env <file>] [--example <file>]` key names in `.env` missing from `.env.example` (names only) | 0 ok, 1 missing keys, 2 file error |

`<film>` is `films/<title>`. Shared code is in `tools/lib/` and `tools/data/`; the manifest schema is `tools/manifest.schema.json`.

## Tech stack and what each part does

| Component | Role |
|---|---|
| Claude Code | Runs the skills, asks the gate questions, calls the tools and MCP servers |
| [OpenSpec](https://github.com/Fission-AI/OpenSpec) 2.3.0 | Software changes in `openspec/` and creative changes in `films/<title>/openspec/` |
| Story CLI + story skills | Story bible, registries, continuity checks for plot and screenplay |
| [cinecode](https://github.com/sarpstar/cinecode) (vendored subset) | Direction vocabulary and styles, shot validation, deterministic headless-Chrome frame capture (`vendor/cinecode/`) |
| [escapement](https://github.com/Leonxlnx/escapement) (vendored subset) | Python builders for Blender scenes, run inside the live Blender (`vendor/escapement/`) |
| Blender 5.3 + MCP for Blender | Sets, cameras, glb export, driven only through the MCP in the open Blender window |
| [three.js](https://github.com/mrdoob/three.js) 0.186.1 + headless Chrome | Player (`render/player.html`) that renders each shot from the glb deterministically |
| ffmpeg | Encoding, compositing, mixing, loudness normalisation |
| Gemini TTS via `studio-tts` MCP (`mcp/gemini-tts`) | Dialogue voices; depends on `@modelcontextprotocol/sdk` and `zod` |
| [Freesound](https://freesound.org) API | Ambience, SFX, music (CC0 and CC-BY only), credited in the end credits |
| [Poly Haven](https://polyhaven.com) API | HDRIs (image-based light), textures and models, all CC0; listed in the end credits |
| HyperFrames (HeyGen, Apache-2.0) | Optional compositor, planned; not installed, compose falls back to ffmpeg |

## Repository layout

```text
.claude -> .agents
.agents/
  commands/film.md     /film entry point
  skills/              45 project skills
  settings.json        telemetry off for OpenSpec
.github/               issue and pull request templates
films/<title>/         one folder per film (story, screenplay, direction, audio, out)
mcp/gemini-tts/        studio-tts MCP server (Gemini TTS)
openspec/              specs/ (current requirements), changes/ (proposals), config.yaml
render/                player.html, player.mjs (three.js shot player)
tools/                 Node tools, lib/, data/, manifest.schema.json
vendor/                cinecode and escapement subsets with LICENSE and UPSTREAM.md
.mcp.json              registers studio-tts
CLAUDE.md              project rules
MEMORY.md              decisions later work depends on
NOTICE.md              third-party components and licences
```

Frames, clips, glb files, Blender files, raw sounds, mixes, draft MP4s and TTS scratch output are git-ignored; final MP4s and text artefacts (manifests, sidecars, LICENSES.csv, credits.txt) are tracked. Exception: `films/_smoke/` keeps a few small placeholder WAVs and a draft MP4 as a test fixture.

## Requirements and setup

Developed on Windows 11. The repo path `D:/claude-movie-studio` is hard-coded in `.mcp.json`, `.claude/skills/blender-build/SKILL.md`, `.claude/skills/blender-build/references/live-test.md` and a comment in `render/player.mjs`; edit them for another location or machine; macOS and Linux are untested.

1. Node.js 22.20 or newer (OpenSpec and `--env-file-if-exists` need it), Google Chrome, ffmpeg (9.0.2 here) on `PATH`. Python 3.10 or newer for voice QA: `tools/voice_qa.mjs` builds its own venv (`tools/py/.venv`) and downloads the Whisper `small` model (`tools/py/.cache`) on first use, about 500 MB in all, both git-ignored.
2. Blender 5.3 with the MCP for Blender add-on. Update it with `uvx mcp-for-blender install-addon`, re-enable the add-on in Blender and click Connect.
3. `npm install` in the repo root (three.js, OpenSpec), and `npm install` in `mcp/gemini-tts`.
4. Copy `.env.example` to `.env` (git-ignored; every token lives only there) and fill in:
   - `GEMINI_API_KEY` (optional `GEMINI_TTS_MODEL`)
   - `FREESOUND_CLIENT_ID`, `FREESOUND_CLIENT_SECRET` (the secret doubles as the API key)
5. Optional, for original-quality Freesound downloads: `node tools/freesound.mjs oauth`, authorize in the browser, then `node tools/freesound.mjs oauth --code <code>`. The tokens are written into `.env` and never printed.
6. Open the project in Claude Code and approve the `studio-tts` project MCP server when asked.

## Usage

```text
/film "<idea>" [--auto] [--format short|micro|feature|tv-episode|tv-pilot] [--cuts full,reels]
/film --resume <title>
/film --from <stage> <title>     # plot|screenplay|preproduction|shots|voices|sound|edit|final
```

The first film target is a 30 to 60 second short. `--format micro` (up to 1 minute) is recorded as `screenplay-format: short` with `target-pages: 1`.

Running tools by hand:

```bash
node tools/manifest.mjs status films/<title>
node tools/fountain_check.mjs films/<title>
node tools/render.mjs films/<title> --draft
node tools/compose.mjs films/<title> --draft
node tools/manifest.mjs report films/<title>
```

### Project dashboard

```bash
npm run dashboard        # writes films/dashboard.html, then open it in a browser
```

One page for all projects in `films/`. The top table shows each project's pipeline progress, next step, review gates, shot/voice/sound counts and the final film. Click a project to open its details, in tabs:

- **Overview**: stage cards with notes, gates, and the draft and final film players.
- **Story**: `story.md`, character and location cards, beat table, plot check, story-loop check.
- **Screenplay**: the screenplay in screenplay layout (title page, numbered scenes, centred dialogue), breakdown, continuity reports.
- **Direction**: director card, scenes, sets and shots (time, camera, what we see, dialogue).
- **Assets**: set models, shot clips, cast voices, dialogue lines with players, sound cues with licence and credit, the mix.
- **Results**: problems, stage notes, render results, edit timeline, end credits, the raw manifest.
- **Reel parts** (only when the film has the reels cut): per part the draft and final players, the first-second strip (frames at 0, 0.5, 1, 1.5, 2 s, with the first-second gate verdict), stakes, big question, head fake and rehook from `plot/reel-split.md` (each rehook shown beside the next part's big question), the cut point and shots.

Above the table, **Needs you** lists what waits for a person: gates pending or with changes requested, voice QA fails, sounds still needed, failed shots, a failed delivered-file check, and dialogue lines waiting for your OK to call TTS. Each item and each gate has a button that copies a ready prompt (clipboard API; on a `file://` page, where the browser may refuse, the prompt shows in a selected textarea instead). **Storage** lists the size of render frames, clips, cut views, the dashboard's own frame cache, `_tts-out` and the Python venvs, says which are safe to clear and prints the command; the dashboard never deletes anything. `--watch` rebuilds the page whenever something under `films/` changes (Ctrl-C stops); `--no-frames` skips the frame strips (they are also skipped, with a note, when ffmpeg is missing). Frames are cached by file hash in `films/<t>/render/dashboard-frames/`.
- **Files**: every file grouped by folder; text files open formatted, media files play.

The studio refreshes it at the end of every `/film` run. It only reads the film folders.

### Story loops for shorts and reels

The `story-loops` skill checks the four steps that keep a viewer watching:

1. **Stakes**: a character to root for, something at risk, and a clock.
2. **Big question**: one question the viewer wants answered.
3. **Head fake**: the viewer expects outcome A, and the story reveals B.
4. **Rehook**: a new question opens before the last one closes.

It runs on its own inside `/film` (plot-doctor checklist item 13, reported in `plot/plot-check.md` under `## Story-loops`). You can also ask for it directly:

```text
Run a story loop check on films/<title>
Split films/<title> into 30-60 second reels, each with all four steps
Make a reel cut of films/<title> with a cold open
Is this idea hooky? "<logline>"
```

It writes `films/<title>/plot/loop-check.md` and, for reels, `films/<title>/plot/reel-split.md`: one block per part with its scenes, length and four steps. Each part's rehook is the next part's question. For short formats the shot plan follows its timing rules: stakes or the question in the first 3 seconds, a new beat every 5 to 10 seconds, the head fake at least 5 seconds before the end, and the rehook in the last 2 seconds. A worked example (The Estate House) is in `.claude/skills/story-loops/references/examples.md`.

Loop findings are warnings or notes, never blockers: they make a film less gripping, not broken. The render and compose tools still make one film per folder, so a reel series is cut from one render using the shot ranges in `reel-split.md`.

## Sound licensing and credits

Only CC0 and CC-BY sounds are accepted. NC, ND, SA and Sampling+ licences are rejected at search, fetch and import time. Every sound that ends up in a film is credited in the auto-generated end-credits roll (also written to `out/credits.txt`), and the credits cannot be switched off while sounds are used. Per-film provenance is in `audio/library/LICENSES.csv` and sidecar JSON files. Downloaded sound files are git-ignored and never committed (only their sidecars and LICENSES.csv are); the `films/_smoke/` fixture WAVs are generated test tones.

## Spec-driven development

The repo is built with OpenSpec. `openspec/specs/` holds the current requirements per capability (studio orchestration, plot, screenplay, manifest, direction, rendering, voices, sound, edit, Blender, governance); `openspec/changes/` holds proposed changes, each with `proposal.md`, `tasks.md`, optional `design.md`, and spec deltas.

```bash
npm run spec:list        # active changes
npm run spec:validate    # openspec validate --all --strict --no-interactive
```

To propose a change, use the `openspec-propose` skill (or `npx openspec new change <id>`), get `npm run spec:validate` to pass, build the tasks, record evidence for the verify tasks in `verification.md`, then archive. Rules are in [CONTRIBUTING.md](CONTRIBUTING.md); in short, until Milestone 1 is archived changes are pushed to `main` by the maintainer, and afterwards every change comes in as a pull request.

## Project status

Milestone 1 (one 30 to 60 second short through every stage, with a deliberate interruption and a resume that skips finished shots) is not complete yet.

The earlier build changes are archived (`openspec/changes/archive/`). Active: `milestone-1-short-film`, plus the roadmap below.

### Roadmap: one workflow for full film production

Everything below runs inside `/film` as one workflow. No stage depends on a tool run by hand (the Single-workflow rule in `add-end-to-end-workflow-check`). Every change must keep `node tools/workflow_check.mjs` and `npm run e2e` passing before it is archived.

| Order | Change | What it adds | When |
|---|---|---|---|
| 1 | `add-end-to-end-workflow-check` | Stage input and output contract (`tools/workflow.json`), `workflow_check`, and `npm run e2e`, which runs every stage offline on a fixture film, including an interrupted and resumed render | done 2026-12-12 |
| 2 | `add-voice-qa` | Every voice line checked automatically: words said (local Whisper), voice direction read aloud, length, pauses, pitch per character | before the Milestone 1 restart |
| 3 | `milestone-1-short-film` | The first real short through every stage (paused 2026-12-11, restarts after the specs) | after 1-2 |
| 4 | `improve-render-look` | Correct exposure, ACES tone mapping, post effects (bloom, grain, grade, depth of field), Poly Haven CC0 HDRIs and textures | done 2026-12-12 |
| 5 | `add-story-cuts` | One story, several cuts: the full film (16:9) and 30-60 s reels (9:16) that are each a complete story loop, re-rendered rather than cropped, with captions and a mix per part | after Milestone 1 |
| 6 | `add-language-versions` | One picture, several languages (English and Malayalam first): dialogue, mix and captions per language | after Milestone 1 |
| 7 | `add-sculta-set-builder` | Spike Sculta as a light headless set builder; if it passes, choose the builder per set and build the cameras in three.js from `shots.json` | spike any time, rest after Milestone 1 |
| 8 | `add-character-pipeline` | Characters on screen: generated or supplied models, automatic rigging, a licensed motion library, animation and lip sync in three.js | after Milestone 1 |

Known limitations:

- The live Blender path (MCP add-on, escapement shim in `vendor/escapement/studio_live.py`) has not been tested end to end; the change `validate-blender-live-path` covers it. escapement targets Blender 5.2, the dev machine runs 5.3.
- HyperFrames is not adopted; `compose.mjs --compositor hyperframes` exits 3 and the default falls back to ffmpeg.
- Tested on Windows 11 and in a Linux cloud session (headless `bpy` module for sets, software WebGL for renders).
- Gemini TTS and Freesound need your own keys; TTS calls cost money.

## Credits

- [cinecode](https://github.com/sarpstar/cinecode) by Sarp Yıldız (MIT); one style recipe by LemoLab (MIT)
- [escapement](https://github.com/Leonxlnx/escapement) by Leon Lin (MIT)
- [three.js](https://github.com/mrdoob/three.js) (MIT)
- [OpenSpec](https://github.com/Fission-AI/OpenSpec) by Fission-AI (MIT)
- [Freesound](https://freesound.org) and its contributors (sounds are individually licensed)
- [Poly Haven](https://polyhaven.com) and its contributors (HDRIs, textures, models; CC0)
- [Model Context Protocol SDK](https://github.com/modelcontextprotocol/typescript-sdk) and [zod](https://github.com/colinhacks/zod) (MIT)

Full list with pinned commits: [NOTICE.md](NOTICE.md).

## License

MIT, Copyright (c) 2026 nrknithin. See [LICENSE](LICENSE). Vendored code keeps its own licence files.

### Private Instagram delivery

Keep all generated media out of GitHub. After publish prep and final review, stage the private files with the command below. Use the public title, including the creator's preferred transliteration. The folder slug stays internal.

```sh
node tools/instagram_delivery.mjs films/estate 1.kadha.sollattuma "Aara Avide?"
```

The final workflow reads the Instagram encodes, cover frames and captions from publish prep. For explicitly requested work-in-progress deliveries the native Blender workflow also supports `--review` with an ignored `direction/instagram.json` containing `{"parts":[{"cover_s":3.5,"description":"Audience caption"}]}` and one entry per part.

The command stages local files and checks Git exclusions. In the studio, use the Google Drive connector to upload them to My Drive under `instagram/<handle>/<filmname>/part<number>/`, preserving existing access and verifying each file. Each part contains `real.mp4`, `cover.jpg` and `description.txt`. This step does not post to Instagram.
