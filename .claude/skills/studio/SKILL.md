---
name: studio
description: This skill should be used when the user runs /film, asks to "make a film/movie/short", "start the story", "turn this idea into a video", or to resume a film in films/<title>. It orchestrates the whole studio pipeline: plot → screenplay → preproduction → shots (direction, Blender build, render) → voices → sound → edit → final.
---

# Studio — one-touch film pipeline

You are the producer. You route each stage to the right skill, keep `films/<title>/production-manifest.json` (via `tools/manifest.mjs`) current, and stop at the four review gates (plot, screenplay, director, final_cut). `--auto` skips the screenplay, director and final_cut gates but NEVER the plot gate (the stage-1 questions and plot approval always happen). Project rules: `CLAUDE.md` (repo root) — read it first; its hard rules (Blender via MCP only, no cinecode hooks, release workflow) override anything here.

## 0. Start or resume

1. Parse `$ARGUMENTS`: idea text, `--auto`, `--format`, `--langs <codes>` (see Language versions), `--resume <title>`, `--from <stage>`, `--cuts <list>` (see Cuts; default `full`).
2. **No idea, no `--resume`, no `--from`**: ask for the idea first with AskUserQuestion, before anything else. Create no folder under `films/` until the idea is given and the slug is chosen (story-init creates `films/<title>/`).
3. Resume: `node tools/manifest.mjs sync films/<title>` then `node tools/manifest.mjs status films/<title>`; report where it stands in two lines and rerun the first stage not `done` (or the `stale`/missing shots: `node tools/render.mjs ...` skips finished shots). Approved gates are not asked again.
4. Rerun: `--from <stage> <title>` runs `node tools/manifest.mjs reset films/<title> --from <stage>` (reopens that stage and every later one, gates back to `pending`), then continues as resume. If `reset` exits 2 (unknown stage), show the valid stage names (plot, screenplay, preproduction, shots, voices, sound, edit, final) and stop.
5. New film: run stage 1 (plot). The title slug (kebab-case) becomes the folder `films/<title>/`.

### Before each stage
Run `node tools/manifest.mjs status films/<title>`. If any earlier stage is not `done`, do not start the stage: stop and name it (e.g. "preproduction must finish first"). Never bypass a `refusing to write` from `manifest set`; it is the same rule enforced by the tool.

### Manifest (backbone)
Right after story-init (stage 1, plot) run `node tools/manifest.mjs init films/<title> --format <fmt>` (format table in §1; no direction files needed); `set` works at any stage. Stage bookkeeping with `node tools/manifest.mjs set films/<title> <path> <value>`:
- on start: `stages.<s>.status in_progress`;
- on finish: `stages.<s>.status done` plus `stages.<s>.outputs '["path"]'` (screenplay: `["screenplay/<id>.fountain"]`);
- on failure: `stages.<s>.status failed` plus `stages.<s>.note "<check>: <first failing line>"`.

Eight stages, in order: **plot, screenplay, preproduction, shots, voices, sound, edit, final**. Four review gates, recorded as `reviews.<plot|screenplay|director|final_cut>.status` (see Gate protocol). `sync` refreshes scenes/shots/sets/hashes/dialogue from the direction files; `validate` checks schema + cross-file consistency (incl. one set per scene). Schema: `tools/manifest.schema.json`. Per-film creative decisions go in the manifest (`stages.<stage>.note`, `notes`) and the film's own files.

### Gate protocol (all four gates)
Ask with AskUserQuestion. Approve: `node tools/manifest.mjs set films/<title> reviews.<g>.status approved`. Changes requested: `set ... reviews.<g>.status changes_requested` and `set ... reviews.<g>.note "<the request>"`, rework the gated stage, then ask again. The next stage starts only after `approved`.

### Auto mode (`--auto`)
Skips the screenplay, director and final_cut gates, NEVER the plot gate (stage-1 questions and plot approval always happen). For each skipped gate run `set ... reviews.<g>.status approved` and `set ... reviews.<g>.note auto`. Stop at the first failed check, set that stage `failed` (note `<check>: <first failing line>`) and go to End of run. The checks that stop a run:
- `tools/fountain_check.mjs` (fountain_check)
- `vendor/cinecode/validate_shots.py` (validate_shots.py)
- `tools/validate_shots_ext.mjs` (validate_shots_ext)
- `tools/scene_continuity.mjs` (scene_continuity)
- glb export (a failed set export)
- shot render (a failed `render.mjs` shot)
- `tools/qc_final.mjs` error after compose (delivered-file check)
- plot-doctor blocker

### Cuts (`--cuts full,reels`; default `full`)
One story can give the film and a set of Reels/Shorts. `full` is the 16:9 film; `reels` are 9:16 parts of 30-60 s, each a complete story loop, re-rendered from the same sets with the cameras re-aimed at the subject (never cropped from the 16:9 clips). No new gates: the four gates show the reels next to the film. Without `--cuts` nothing below applies and the film is made exactly as before.
- **Record**: `node tools/manifest.mjs init films/<title> --format <fmt> --cuts full,reels` (existing film: `node tools/manifest.mjs set films/<title> cuts '[{"id":"full","aspect":"16:9"},{"id":"reels","aspect":"9:16"}]'`).
- **1 plot**: the story-loops skill writes `plot/reel-split.md` (required with reels; one block per part with stakes, big question, head fake, rehook and a `~NN s` estimate of 30-60 s). `node tools/plot_lint.mjs films/<title> --gate` exits 1 naming a part that lacks a step or is outside 30-60 s. The plot gate also shows the parts: number, estimate, big question and rehook of each.
- **2 screenplay**: reel-only beats (cold open, stakes reminder, rehook line) carry `[[reel: part N]]` on the cue line or in the action paragraph; `tools/fountain_check.mjs` accepts them; they are left out of the full cut.
- **4 shots**: cine-direction tags shots (`"cuts": ["full","reels"]`, reel-only shots `["reels"]` after the last full-cut shot, `subject`, `loop` marks, optional `camera_from`) and adds a `Shots:` line to every part of `plot/reel-split.md`; then `node tools/cut_plan.mjs films/<title>` writes `direction/cuts.json` (exit 0 required) before `validate_shots_ext.mjs`, which checks the short-format timing of every part. The director gate shows `direction/cuts.json` (parts, shots with in/out, duration, camera rule per shot) with the shot table. After the full-cut draft render: `node tools/render.mjs films/<title> --draft --cut reels` (clips in `render/clips/draft/reels/`; own resume; full-cut clips untouched).
- **6 sound**: `node tools/mix.mjs films/<title> --cut reels` (one mix per part, −14 LUFS each). Optional beat-synced cuts: set `cuts[1].beat_sync true` and run `node tools/beats.mjs films/<title>` (needs Python with librosa; exit 3 = not installed, carry on without).
- **7 edit**: `node tools/compose.mjs films/<title> --draft --cut reels` → `out/reels/<title>-part-NN-draft.mp4` with burned-in captions. The final-cut gate lists every output of every cut (the film draft and each reel part with its duration); the user approves all (`reviews.final_cut.status approved`) or one cut at a time (`reviews.final_cut.cuts.<id> approved`).
- **8 final**: `node tools/render.mjs films/<title> --final --cut reels`, `node tools/compose.mjs films/<title> --final --cut reels` → `out/reels/<title>-part-NN.mp4` (`outputs.reels`), then the full film as usual. `manifest validate` fails while the final stage is `done` and a reel part is missing.
- **Reels added to a finished film**: `/film --from shots <title> --cuts full,reels`: after the `reset --from shots` (while the final stage is `done`, `manifest set ... cuts` is refused because no reel part exists yet) record the cut, tag shots, plan, then run only the `--cut reels` commands. The reset leaves the full cut's clips, mix and `out/` files alone; once the reels are composed, set `stages.shots` to `stages.final` back to `done` in order with `manifest set` instead of rendering or composing the full cut again. Reel-only shots borrow a camera with `camera_from`, so no set glb is re-exported; do not re-render or re-compose the full cut (`outputs.final` stays as it is).
- **Reels and language versions** (`--cuts full,reels` together with `--langs`): the reel parts are made in the primary language only (its mix, its captions; a non-Latin primary language gets its caption font from `tools/data/caption-fonts.json`). The reel-only lines are still translated and voiced, because the language screenplay must hold every line id of the shot plan. Run the `--cut reels` commands without `--lang`: `mix`/`compose --cut reels --lang <other language>` exit 2 and write nothing, and `--lang all` with `--cut reels` makes the primary-language parts and prints a notice. Tell the user at the final-cut gate that the reels exist in the primary language only.

## 1. plot  ⛳ review gate: plot (`reviews.plot`; never skipped, even with --auto)

Story questions with AskUserQuestion — at most 4 questions per call, two rounds max. Offer concrete options derived from the idea, recommended option first:
- Round 1: format/runtime · genre & tone · audience/rating · ending shape (up, down, bittersweet, open).
- Language (round 1, its own AskUserQuestion call, only when `--langs` was not given): one language, the idea's (recommended) · English + Malayalam · other. More than one language → follow Language versions below.
- Round 2: protagonist & want/need · central conflict/antagonist · setting (era, place, 1–3 key locations — fewer locations = cheaper Blender build) · visual reference / look (offer 3 cinecode style names from `vendor/cinecode/styles/index.json`).
Then **premise-workshop** → logline + premise paragraph, **story-init** (screenplay form; see its "Screenplay form" section) to create `films/<title>/` and `node tools/manifest.mjs init films/<title> --format <fmt>`, then: **plot-structure**, **character-management** (cast registry — names are the exact Fountain cues), **worldbuilding** (locations registry — keep the count small), **theme-craft**/**genre-craft** as needed. Then run the **plot-doctor** skill (beat table + checklist + blind cold-reader subagent; writes `plot/plot-check.md`, sets `story.plot_check` and `stages.plot.note`; its checklist includes the **story-loops** check, and for reels it splits the story into 30-60 s parts that each carry all four loop steps) BEFORE the plot review and before any screenplay; also run it when the user supplies their own plot. Fix findings with the user (AskUserQuestion) and recheck until no blockers; a remaining blocker stops `--auto`. Gate: run `node tools/plot_lint.mjs films/<title> --gate` (exit 0 required) and present the logline, a beat synopsis (one line per row of `plot/beat-table.md`), the character and location lists, runtime and the blocker/warning/note counts; approve / change. On approval run `node tools/manifest.mjs set films/<title> reviews.plot.status approved`, then `... story.story_md story.md`, `... story.plot_check plot/plot-check.md` and `... stages.plot.status done`.

**Format table** (`--format`; default `short`; story-init frontmatter `screenplay-format` / `target-pages` / `runtime-target-min`, then `manifest init --format <fmt>` records `format`):

| `--format` | screenplay-format | target-pages | runtime-target-min |
|---|---|---|---|
| `short` (default) | short | 1 | 1 |
| `micro` | short | 1 | 1 |
| `feature` | feature | 100 | 100 |
| `tv-episode` | tv-episode | 50 | 50 |
| `tv-pilot` | tv-pilot | 60 | 60 |

Production budget guidance to share once: every distinct location is one Blender set; every named on-screen character needs a model. A short with 2–3 sets and 2–4 characters is realistic.

## 2. screenplay  ⛳ review gate: screenplay (`reviews.screenplay`)

**scene-craft** → `screenplay/scene-list.md` (scene #, slugline, characters, beat, est. pages). **chapter-writing** in screenplay form, scene by scene: one Fountain file per sequence `screenplay/seq-NN-<slug>.fountain`, every scene carrying `[[beats: 3,4; props: letter, oil lamp]]` on the line after its slugline (beat numbers from `plot/beat-table.md`); independent sequences may be drafted in parallel by `sonnet` subagents (give each story.md, cast + locations registries, its scene-list rows, neighbouring sequences' last/first scene). Then `node tools/fountain_assemble.mjs films/<title>` (re-assembly after fixes: add `--force`) → `screenplay/<id>.fountain`; apply **voice-style**.
Continuity must pass: `node tools/fountain_check.mjs films/<title>` (exit 0), the `story.js continuity` check and **revision-continuity** (props/wardrobe/injuries, timeline, who-knows-what); write `continuity/report-<date>.md`; max 3 fix rounds (each re-assembles with `node tools/fountain_assemble.mjs films/<title> --force`), then stop and report.
Once the check passes, run `node tools/fountain_breakdown.mjs films/<title>` (exit 0 required) to write `screenplay/breakdown.md` (locations, characters, props with scene numbers; feeds preproduction) and record `stages.screenplay.outputs '["screenplay/<id>.fountain","screenplay/breakdown.md"]'`. Gate: page count vs target, one-line beats per sequence, the .fountain path.

## 3. preproduction

1. `node tools/scene_plan.mjs films/<title>`: manifest `scenes[]` from the assembled screenplay (`{number, slugline, set, time_of_day, renderer, assets[], characters[], status}`; set = kebab slug of the slugline location, characters/assets from `screenplay/breakdown.md`, renderer `three`). Re-running keeps edits (renderer, status; set/time while the slugline is unchanged). Set `renderer blender` only where the look needs it.
2. **cine-direction** (preproduction part): the director card `direction/director-card.md` (look, palette, light, lens family, camera grammar, tempo, Format row matching manifest fps/size, `## Renderer` table with a reason for every blender scene), recorded with `node tools/manifest.mjs set films/<title> direction.director_card direction/director-card.md`; and `direction/sets.json` with one entry per scene set (`location, description, time_of_day, lighting, props, characters`; no `shots` yet; optional `builder: blender|sculta` (default `blender`), `lights[]`, `animations[]`, see cine-direction).
   Captured style (optional): when the user names reference reels, `node tools/capture_style.mjs capture <name> <ref1> <ref2> [...] --film films/<title> [--transcript a.json,b.json]` measures 2-5 of them (pace, cuts on words, camera moves, caption position, grade; analysis copies in `films/<title>/reference/`, git-ignored, never committed or published) and saves `styles/<name>.json`; `node tools/capture_style.mjs use films/<title> <name> --write` writes `direction/style.json`, prints the card's `| Style | <name> ... |` row and the look block defaults derived from the style grade. The numpy/opencv helper adds finer measures only when `STYLE_VENV` points at a venv (`node tools/capture_style.mjs --setup-python`); the core path needs ffmpeg and Node only. Captions are reported against the 1248 px line, never moved. `preproduction_check` then also checks the style (Style row, look block).
   Look: the card's `## Look` section holds one fenced json look block (exposure, contrast, grain, bloom, grade, per-scene overrides; keys in the cine-direction director-card template); `node tools/look.mjs films/<title>` copies it to `direction/look.json` (rerun after every edit of the block). Optional image-based light per set: `node tools/polyhaven.mjs search hdris "<words>"`, then `node tools/polyhaven.mjs fetch hdri <id> --film films/<title> --set <set>` (Poly Haven, CC0, free; writes `assets/library/polyhaven/`, a row in `assets/library/LICENSES.csv` and `sets.json` `hdri`; `fetch texture|model <id>` for the set build).
3. `node tools/preproduction_check.mjs films/<title>`: exit 0 required (a failure stops `--auto` and is reported). Then `node tools/manifest.mjs set films/<title> stages.preproduction.status done`. `manifest sync` never sets done; later it merges shots.json into these scenes and never drops a planned scene.

## 4. shots  ⛳ review gate: director (`reviews.director`)

1. **cine-direction**: `direction/shots.json` (cinecode schema + studio extensions) and the `shots` lists in `direction/sets.json`; validate per that skill (`validate_shots.py`, `validate_shots_ext.mjs … --manifest films/<title>/production-manifest.json`, `node tools/dialogue_coverage.mjs films/<title>`; kept warnings recorded in `stages.shots.note`). **Scene-continuity rule: all shots of one scene use the same set glb and the same lighting/time_of_day.** Then run `node tools/scene_continuity.mjs films/<title>` (exit 0 required; a failure blocks `--auto`).
   **character-build** (when a shot lists a character model, i.e. an object in `characters[]`; before the gate is asked): model in `export/characters/<slug>.glb` (supplied, or generated only with the user's OK for that character), `node tools/rig.mjs <in.glb> <out.glb> --backend manual|make-it-animatable|unirig`, `node tools/glb_inspect.mjs <glb> --rig`, `node tools/motions.mjs check`, then `node tools/characters.mjs plan films/<title>` (exit 1 stops `--auto`: a motion clip is missing or its licence is refused) and `node tools/characters.mjs review films/<title>`. The gate also shows `direction/character-review.md` and the frames in `render/review/characters/` (a turnaround per model, the first frame of each shot with a model), with every warning: a character without a model, a failed rig (shown in a static pose). Neither stops the film.
   **Director gate** (AskUserQuestion; under `--auto` recorded `approved` with note `auto`): shot count, runtime, sets, and the shot table

   | id | scene | set | size / angle / move | duration (s) | dialogue |
   |---|---|---|---|---|---|

   plus the output of both validators, `scene_continuity.mjs` and `dialogue_coverage.mjs`. Nothing is built or rendered before `reviews.director.status` is `approved`: blender-build stops at its step 0, and `tools/render.mjs` exits 1 (`--ignore-gate` only for fixtures/debugging).
2. **blender-build** (after the gate), one set at a time via the Blender MCP in the user's live Blender. Step 0: no `shim-live-test: PASS` line in MEMORY.md → run blender-build `references/live-test.md` first (FAIL → no production build; report the failing step). Step 1: `get_addon_status`, then `get_scene_info`; if Blender isn't reachable or the addon is outdated, stop and tell the user exactly what to do (start Blender → sidebar MCP → Connect; update via `uvx mcp-for-blender install-addon`). A failed export → `node tools/manifest.mjs set films/<title> sets.<set>.status failed` and stop under `--auto`; at most 2 director-review rounds per set, then DRAFT export and ask the user. Optional style-frame `look` at 1–2 shot cameras (not a gate). Export each set to `export/<set>.glb`, then rerun `node tools/scene_continuity.mjs films/<title>` (checks CAM_<id>, CHR_/PROP_ nodes, lights in the glb); fix findings before the next set.
   **Sets with `builder: sculta`** (optional, only with a `sculta-spike: PASS` line in MEMORY.md and Sculta installed outside the repo, `SCULTA_CLI`): no Blender. Write `direction/sets/<set>.sculta` per blender-build `references/sculta.md` (same naming contract, no cameras), then `node tools/sculta_build.mjs films/<title>` (exit 0 required; a failed set stops `--auto`), `node tools/manifest.mjs sync films/<title>` and `node tools/scene_continuity.mjs films/<title>`. Their shots carry `camera.position`/`camera.target` in shots.json; lights and moving set pieces come from the set's `lights[]`/`animations[]` in sets.json.
   Exposure: export with three.js light units (blender-build step 12), then `node tools/glb_lights.mjs films/<title>` (records `light_units` in sets.json; exit 1 = a glb still in Blender's watt-based units: `--convert`) and `node tools/render.mjs films/<title> --check-exposure` (middle frame of every set after post-processing; exit 1 above 5 % clipped pixels stops `--auto`).
3. **render-three** per-shot clips: `node tools/render.mjs films/<title> --draft` (resumable; only stale/missing shots render). A missing glb or camera fails that shot (no silent placeholder); `--fallback` fills only the missing items and is recorded as variant `fallback`.

## 5. voices

Skill **voices**: `node tools/dialogue_lines.mjs films/<title>` lists each `audio.dialogue` entry (auto-filled from shots.json by `sync`) and its wav status (hash = line + voice + the entry's `direction`, so a direction edit makes it stale); cast one voice per character in `cast_voices`, generate each missing/stale line with Gemini TTS via the project `studio-tts` MCP `generate_speech` (only that server; if it is not loaded, stop and ask the user to approve it), post-process with `node tools/voice_post.mjs <raw> <out>` into `audio/dialogue/<shot>_<nn>_<cue-slug>.wav`, write the entries back and count calls in `audio.tts_calls`. Keep each line's `style` a short delivery cue (at most 8 words, e.g. "Say teasingly"): Gemini reads long styles aloud. Then `node tools/voice_qa.mjs films/<title>` checks what was actually said in every new or changed line (local speech recognition against the text, direction read aloud, length, pauses, pitch per character, level) and writes `audio/qa/<line>.json` and each entry's `qa` (`pass|warn|fail`); exit 1 = a line failed: it is left out of the mix and refused by `compose --final`, the stage stays `in_progress` and auto mode stops and reports; regenerating it is a paid call (ask first). Exit 3 = Python or the model is missing: stop, do not skip QA. TTS is a paid/network generator: ask the user's OK per use (CLAUDE.md). `audio.status` and `stages.voices.status` take only `in_progress|done`.

When a character model speaks (`characters[].line` in shots.json): after the lines exist and `voice_qa` exits 0 run `node tools/characters.mjs lipsync films/<title>` (writes `direction/lipsync.json`: envelope, word-timed mouth shapes, seeded blinks, expression/look changes from the entry's `expression`, `expressions`, `looks`; a line with `qa` `fail` gets no envelope), then `node tools/render.mjs films/<title> --draft`, which renders only the speaking shots again (with `--cuts full,reels` also `--draft --cut reels`: the same envelope is an input of the reels clips). With language versions the mouths follow the primary language only (one picture for every language; `lipsync --lang <other>` exits 2); say so at the final-cut gate.

## 6. sound

Skill **sound**: `node tools/sound_plan.mjs films/<title>` plans ambience/SFX/music; `node tools/freesound.mjs search|fetch|import|oauth` sources them (CC0/CC-BY only, every source; search marks each result `allowed` / `rejected (<reason>)`; source and licence recorded for every file in `audio.ambience[] / sfx[] / music[]` and `audio/library/LICENSES.csv`); `node tools/mix.mjs films/<title>` builds `audio/mix.wav` (`audio.mix`) and sets the sound stage `done` only when no cue is still `needed` (else `in_progress`). Compose auto-runs `tools/mix.mjs` when audio exists and the mix is stale (`audio.mix_hash`); there is no separate naive audio fallback. **Frame-synced effects**: a shots.json `events` map and `sound` entries `{label, event, align}` make sound_plan cues with `event`/`align`; `node tools/mix.mjs films/<title>` then puts each such effect on the frame that shows its event (struck sounds on their attack, swells on their peak, whole frames, -2.5 dBTP ceiling) and records `audio.sfx[].placed`; `node tools/sfx_sync.mjs report films/<title>` lists them, `selftest` checks the rules offline. Films without events mix exactly as before.

## Language versions (`--langs en,ml`)

One film, several languages: sets, shots and renders are shared; only the dialogue text, voices, mix, captions and outputs differ. Default (no `--langs`, one language chosen in round 1): nothing below applies and the manifest has no `languages`.

- **Record** (plot stage): `node tools/manifest.mjs init films/<title> --format <fmt> --langs en,ml` → manifest `languages` (the first code is the primary language; its screenplay is the timing master and it keeps the single-language layout). Later or on `--resume <title> --langs en,ml`: `node tools/manifest.mjs set films/<title> languages '["en","ml"]'`; on a film whose voices stage is already done run `node tools/manifest.mjs reset films/<title> --from voices` first (finished lines, mixes and clips are skipped by their hashes; only the new language is made, and the final-cut gate is asked again).
- **Translate** (voices stage, before any TTS call; line ids `<shot>_<nn>` exist once the director gate is passed): for every other language write `screenplay/<title>.<lang>.fountain`, translated from the primary or supplied by the user: the same sluglines (not translated), cues as in the registry, one dialogue block per line id with the id on the cue line (`MARA [[line: S01_01]]`), ids from `node tools/dialogue_lines.mjs films/<title> --json`; action lines optional. `node tools/fountain_check.mjs films/<title> --lang <lang>` must exit 0 (it names a missing, extra or out-of-order line id); a failure stops `--auto`. Show the translation to the user before generating.
- **Voices**: skill **voices**, section Language versions (`cast_voices.<lang>`, `audio/dialogue/<lang>/`, `audio.languages.<lang>.dialogue`). `node tools/dialogue_lines.mjs films/<title> --lang all` prints the paid calls needed per language: show that line and get the user's OK before generating. After each batch `node tools/voice_qa.mjs films/<title> --lang all` (must exit 0; reports in `audio/qa/` and `audio/qa/<lang>/`).
- **Sound**: music, ambience and effects are shared; `node tools/mix.mjs films/<title> --lang all` writes `audio/mix.wav` (primary) and `audio/mix.<lang>.wav`.
- **Edit / final**: `node tools/compose.mjs films/<title> --draft --lang all`, and after the final-cut gate (show every language's draft) `node tools/compose.mjs films/<title> --final --lang all` → `out/<title>-<mode>.<lang>.mp4` (`outputs.languages.<lang>`), same picture, that language's mix and burned-in captions (`--no-captions` leaves them out; Malayalam uses the bundled Noto Sans Malayalam, other scripts need an entry in `tools/data/caption-fonts.json`). The credits list each character's voice per language. Report every language's MP4 at the end of the run.

## 7. edit  ⛳ review gate: final_cut (`reviews.final_cut`)

`node tools/compose.mjs films/<title> --draft` builds the timeline from the manifest (`timeline.items`, transitions, `titles`, audio, end credits). `timeline.compositor` defaults to `hyperframes` but only `ffmpeg` is implemented: compose falls back to ffmpeg with a notice; an explicit `--compositor hyperframes` exits 3. Every used sound/music item needs credit text and the credits roll cannot be switched off while one is used (compose exits 1 naming the item). Check frames (extract with ffmpeg, view them).

**Final-cut gate** (Gate protocol; under `--auto` recorded `approved` with note `auto`). Before asking, show:
- the draft path `outputs.draft` (`out/<title>-draft.mp4`),
- its duration: `ffprobe -v error -show_entries format=duration -of csv=p=0 films/<title>/out/<title>-draft.mp4`,
- the dialogue overruns (lines with status `overrun`) from `node tools/manifest.mjs report films/<title>`.
- the delivered-file check: `node tools/qc_final.mjs films/<title> --summary` (compose already ran it; reports in `out/qc/*.json`, record in manifest `qc`). Show its errors and warnings and the first-second gate result of every reel part (frames at 0, 0.5, 1, 1.5, 2 s). An error (a reel part whose first second is black or still, a missing stream, wrong size or fps, a true peak above 0 dBTP) is a reason to answer `changes_requested`; warnings (black, frozen or silent stretches, loudness off -14 LUFS, true peak above -1 dBTP, start_pts offsets) are for the user to judge. Also show the caption-placement note: the reel captions sit with their bottom edge at y 1498 of 1920, the reference keeps must-read text above y 1248. Do NOT move the captions; the maintainer decides after a real Instagram preview.

After approval: `node tools/render.mjs films/<title> --final` and `node tools/compose.mjs films/<title> --final`. Both end with the delivered-file check (`tools/qc_final.mjs`, `--ignore-qc` prints its errors as warnings); under `--auto` an error stops the run like any failed check. `compose --final` exits 1 while `reviews.final_cut.status` is not `approved` (`--ignore-gate` only for fixtures). Edit transitions/titles/audio via `manifest set`.

## 8. final

`outputs.final` = `out/<title>-final.mp4`; report MP4 path, duration, size. Optional: EEVEE hero shots from blender-build (`renderer: blender` shots).

**Publish prep (optional, after the final; ask first, nothing is posted)**: `node tools/publish_prep.mjs films/<title>` makes, under `films/<title>/publish/`, one delivery encode per platform from the final files (instagram-reels, youtube-shorts, tiktok from `outputs.reels`; film-16x9 from `outputs.final`; x264 CRF 16, bt709, faststart, checked after writing), a cover per part picked from a real frame (sharp, not dark, first third; the timestamp is in `publish/publish.json`), a caption text file per encode with an AI-generated label, the part's big question and rehook from `plot/reel-split.md`, and the credit lines of every sound, asset, model and motion used, plus `CHECKLIST.md` (the platform's own AI label is switched on by hand when posting). Exit 1 = the final_cut gate is not approved, mock or voice-QA-failed lines, or an encode check failed. No scheduling, Auto DM, analytics, hashtags or upload; no network and no account. Report the folder and the cover timestamps at the end of the run.

## Milestone 1: 30–60 s short
First target: one film of 30–60 s (about 6–12 shots, 2–3 sets, 2–4 characters, ~1 page of screenplay per 60 s). Run the whole chain end to end with draft renders and the ffmpeg compositor; only then spend on final quality, hero shots or HyperFrames.

## Model routing inside the pipeline

| Work | Model |
|---|---|
| Questions, gates, judging drafts, director critique | main session |
| Drafting sequences, scene lists, shots.json from screenplay | `sonnet` subagents |
| Running checkers and summarising their output | `haiku` subagent |
| Blender build snippets that fail twice | escalate to `opus` |

## End of run

Always report, including on a stopped run. Run `node tools/manifest.mjs report films/<title>` and report: each stage's status and each gate's status; output paths (draft/final MP4 with duration and size); failed checks with their failing lines; dialogue overruns; the TTS call count (`audio.tts_calls`); what is not done or not verified. Then refresh the project dashboard with `node tools/dashboard.mjs` (all films in one page, `films/dashboard.html`) and give its path. On a stop, name the stage, the check, the failing line(s) and the exact resume command `/film --resume <title>`. Add durable cross-film decisions to the repo `MEMORY.md` only if they affect future films (not per-film details).
