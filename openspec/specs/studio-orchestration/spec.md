# studio-orchestration Specification

## Purpose
Defines the one-touch `/film` entry point and the `studio` skill that runs the eight production stages in order, stops at the review gates, routes each stage to its skills, supports auto, resume and rerun modes, and reports the outcome. Per-stage behaviour is owned by the stage capabilities; the shared ledger is owned by `production-manifest`.

## Requirements

### Requirement: One-touch film command
The project SHALL provide a project-scoped `/film` command (`.claude/commands/film.md`) that runs the `studio` skill and takes a film from an idea to a final MP4 in `films/<title>/` without the user invoking any other command.

#### Scenario: Idea given
- **WHEN** the user runs `/film "a lighthouse keeper finds a letter from her future self"`
- **THEN** the `studio` skill starts the plot stage for that idea
- **AND** every artefact of the run is written under one folder `films/<title>/`, where `<title>` is a kebab-case slug of the working title

#### Scenario: No arguments
- **WHEN** the user runs `/film` with no idea, `--resume` or `--from`
- **THEN** the studio asks the user for the idea before doing anything else
- **AND** no folder under `films/` is created until an idea is given

### Requirement: Fixed stage order
The studio SHALL run the stages in this exact order and SHALL NOT skip a stage: plot, screenplay, preproduction, shots, voices, sound, edit, final. A stage SHALL NOT start while an earlier stage is not `done` in the manifest.

#### Scenario: Normal run
- **WHEN** a fresh `/film` run completes
- **THEN** `stages.plot` through `stages.final` in `films/<title>/production-manifest.json` are all `done`
- **AND** each stage's `updated` timestamp is not earlier than the previous stage's

#### Scenario: Earlier stage incomplete
- **WHEN** the shots stage would start while `stages.preproduction.status` is not `done`
- **THEN** the studio does not start the shots stage and reports which earlier stage must finish first

### Requirement: Stage status bookkeeping
The studio SHALL mark each stage `in_progress` when it starts, `done` with its output paths when it finishes, and `failed` with a note when it fails, using `node tools/manifest.mjs set` (status values per `production-manifest`).

#### Scenario: Stage finishes
- **WHEN** the screenplay stage finishes
- **THEN** `stages.screenplay.status` is `done` and `stages.screenplay.outputs` lists the assembled `.fountain` path

#### Scenario: Stage fails
- **WHEN** any check owned by a stage fails and is not fixed in that run
- **THEN** that stage's status is `failed` with a `note` naming the failing check and its first failing line

### Requirement: Four review gates
The studio SHALL stop at four review gates, plot (after plot), screenplay (after screenplay), director (after the shot plan, before any Blender build or render) and final_cut (after the draft compose, before final), ask the user via AskUserQuestion, and record the answer in manifest `reviews.<gate>`.

#### Scenario: Gate approved
- **WHEN** the user approves the screenplay gate
- **THEN** `reviews.screenplay.status` is `approved` with a `date`
- **AND** the preproduction stage starts

#### Scenario: Changes requested
- **WHEN** the user requests changes at a gate
- **THEN** `reviews.<gate>.status` is `changes_requested` with the request in `note`
- **AND** the studio reworks the gated stage and asks the gate again; the next stage does not start until the gate is `approved`

### Requirement: Auto mode
With `--auto` the studio SHALL skip the screenplay, director and final_cut gates and SHALL NEVER skip the plot gate or the stage-1 story questions. Auto mode SHALL stop at the first failed check and report it instead of continuing.

#### Scenario: Plot gate under auto
- **WHEN** the user runs `/film "<idea>" --auto`
- **THEN** the story questions are asked and the plot gate waits for the user's approval
- **AND** after plot approval the run continues to the final stage without asking the screenplay, director or final_cut gates

#### Scenario: Skipped gates are recorded
- **WHEN** a gate is skipped because of `--auto`
- **THEN** `reviews.<gate>.status` is `approved` with `note` `auto`

#### Scenario: Failed check stops auto
- **WHEN** under `--auto` any of these fails: `tools/fountain_check.mjs`, either shot validator, `tools/scene_continuity.mjs`, a glb export, a shot render, or plot-doctor reports a blocker
- **THEN** the run stops at that point, the stage is `failed`, and the report names the check and its failing line(s)

### Requirement: Format selection
The studio SHALL accept `--format short|micro|feature|tv-episode|tv-pilot`, default to `short` with a 30–60 s runtime target, and record the format in manifest `format`.

#### Scenario: Default format
- **WHEN** `/film "<idea>"` is run without `--format`
- **THEN** manifest `format` is `short` and the story targets 30–60 s

#### Scenario: Micro format
- **WHEN** `--format micro` is given
- **THEN** the story is initialised with `screenplay-format: short` and `target-pages: 1` (runtime ≤ 1 min) and manifest `format` is `micro`

### Requirement: Resume after interruption
`/film --resume <title>` SHALL run `node tools/manifest.mjs sync films/<title>` then `node tools/manifest.mjs status films/<title>` and continue at the first stage not `done`, re-rendering only missing, `stale` or `failed` shots, without redoing completed work.

#### Scenario: Resume after failed render
- **WHEN** a render was interrupted after shots S01 and S02 finished and S03 failed, and the user runs `/film --resume <title>`
- **THEN** only S03 (and any shot whose clip is missing or `stale`) is rendered
- **AND** approved gates are not asked again

### Requirement: Rerun from a stage
`/film --from <stage> <title>` SHALL rerun the named stage and every later stage, keeping the outputs of earlier stages, and SHALL reset the review of every rerun gated stage to `pending`.

#### Scenario: Rerun from screenplay
- **WHEN** the user runs `/film --from screenplay <title>`
- **THEN** stages screenplay through final are rerun, `stages.plot` stays `done`, and `reviews.screenplay`, `reviews.director` and `reviews.final_cut` are `pending` until asked again

#### Scenario: Unknown stage
- **WHEN** `--from` names anything other than plot, screenplay, preproduction, shots, voices, sound, edit or final
- **THEN** the studio refuses and lists the valid stage names

### Requirement: Stage routing
The studio SHALL route each stage to its owning skills: plot to premise-workshop, story-init, plot-structure, character-management, worldbuilding and plot-doctor; screenplay to scene-craft, chapter-writing, voice-style and revision-continuity; preproduction and shot planning to cine-direction; set builds to blender-build; clips to render-three; voices to voices; sound to sound; edit and final to `tools/compose.mjs`.

#### Scenario: Shots stage routing
- **WHEN** the shots stage runs
- **THEN** the shot plan is written by cine-direction, sets are built by blender-build after the director gate, and clips are produced by render-three

### Requirement: End-of-run report
At the end of every run, including a stopped one, the studio SHALL report: each stage's status, each gate's status, output paths (draft/final MP4 with duration and size), failed checks, dialogue overruns, paid API calls made, and what was not done or not verified.

#### Scenario: Completed run report
- **WHEN** the final stage completes
- **THEN** the report gives the `out/<title>-final.mp4` path, its duration and size, and the count of Gemini TTS calls made

#### Scenario: Stopped run report
- **WHEN** a run stops on a failed check
- **THEN** the report names the stage, the check, the failing line(s) and the exact command to resume (`/film --resume <title>`)

### Requirement: Stage I/O contract
`tools/workflow.json` SHALL list, for each of the eight stages, the skills and tools it runs and the files and manifest paths it reads and writes. `tools/workflow_check.mjs` SHALL exit 1 when an input has no producer in the same or an earlier stage, when an output has neither a later reader nor a deliverable mark, or when the studio skill and the contract name different skills or tools.

#### Scenario: Contract complete
- **WHEN** `node tools/workflow_check.mjs` runs on the main branch
- **THEN** it exits 0

#### Scenario: Missing producer
- **WHEN** the shots stage reads `direction/sets.json` and no stage writes it
- **THEN** workflow_check exits 1 naming `direction/sets.json` and the shots stage

### Requirement: End-to-end test
`npm run e2e` SHALL build the scratch film `films/_e2e-run` stage by stage from the fixture `tools/fixtures/e2e` and run every tool stage in order with offline mocks (TTS mock, `FREESOUND_MOCK=1`, software WebGL), including one interrupted and resumed render, and SHALL exit 0 only when all eight stages are `done`, the final MP4 exists with the expected duration and the resume skipped finished shots.

#### Scenario: Whole chain
- **WHEN** `npm run e2e` runs in a Linux cloud session with no network
- **THEN** it exits 0 and prints the final MP4 path, its duration and the skipped shot ids

### Requirement: Mock audio guard
Dialogue written by `tools/tts_mock.mjs` SHALL be marked `mock: true` in `audio.dialogue`, and `compose --final` SHALL exit 1 on any mock line unless `--allow-mock` is given.

#### Scenario: No mock audio in a real final
- **WHEN** `compose.mjs films/<title> --final` runs on a film with a `mock: true` line and no `--allow-mock`
- **THEN** it exits 1 naming the line

### Requirement: Project dashboard
`node tools/dashboard.mjs` SHALL write one self-contained HTML page listing every film project in `films/` in a summary table (stages, next step, gates, shot, voice and sound counts, final film), with per-project details for story, screenplay in screenplay layout, direction, generated assets with players, results and every file in readable form. It SHALL only read film folders, and the studio SHALL refresh it at the end of every run.

#### Scenario: Finished film
- **WHEN** the dashboard runs on the finished e2e film
- **THEN** it exits 0, reports 8 of 8 stages done with next step `complete`, and the page links the final MP4 and shows the formatted screenplay

#### Scenario: Story-only project
- **WHEN** a project folder has only `story.md` and registries
- **THEN** it appears in the table with plot `in_progress` and its story tab shows the story and registries

### Requirement: Dashboard shows reel parts
For a film with reel data (`outputs.reels`, `outputs.reels_draft`, `direction/cuts.json` or `plot/reel-split.md`) the dashboard SHALL show a Reel parts tab with, per part, draft and final players and the four loop fields from `plot/reel-split.md`, and the final_cut state of the reels cut. Each part SHALL also show a first-second strip (five frames as JPEG data URIs plus the gate verdict), cached by file hash under `films/<title>/render/` and skipped with a note when ffmpeg is missing.

#### Scenario: Part with a still opening
- **WHEN** a reel part's first two seconds do not change
- **THEN** its strip shows five frames and the verdict `still_open`

#### Scenario: Rerun on unchanged files
- **WHEN** the dashboard is built twice and no part file changed
- **THEN** the second build reuses the cached frames

### Requirement: Needs you
The dashboard SHALL list what waits for a person: gates pending (once their stage is under way) or with changes requested, voice QA fails, sounds still needed, failed shots, a failed delivered-file check and dialogue lines waiting for the maintainer's OK to call TTS. Each item and each gate SHALL have a button that copies a ready prompt; where the clipboard API is unavailable it SHALL show the prompt in a visible textarea.

#### Scenario: Changes requested at a gate
- **WHEN** `reviews.director.status` is `changes_requested`
- **THEN** the Needs you strip lists it with its note and a copy-prompt button

### Requirement: Dashboard stays read-only
The dashboard SHALL be one self-contained HTML page with no dependency and no network use, SHALL change no film file except its frame cache, SHALL offer `--watch` (poll, rebuild on change, exit 0 on Ctrl-C), and its storage panel SHALL list sizes, what is safe to clear and the command, and SHALL NOT delete anything.

#### Scenario: Storage panel
- **WHEN** a film has `render/frames`
- **THEN** the panel gives its size, says it is safe to clear and prints the command, and the folder is untouched
