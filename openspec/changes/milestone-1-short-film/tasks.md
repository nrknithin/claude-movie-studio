Conventions: `T` = `films/<title>` chosen at the plot stage; `M` = `T/production-manifest.json`. Keep the console logs of the interrupted render and the resume run in the scratchpad (not in the repo).

## 1. Preconditions

- [x] 1.1 Changes 1–8 are built and their Verify groups are green; `npm run spec:validate` → exit 0.
- [x] 1.2 `grep -n "shim-live-test: PASS" MEMORY.md` → exit 0.
- [x] 1.3 Make a no-global-writes marker: `touch "$SCRATCH/m1-start"`; `ls ~/.cinecode` → "No such file".
- [ ] 1.4 USER ACTION: the user picks the idea and confirms the budget (2–3 sets, 2–4 characters, about 6–12 shots) and that TTS calls may be made after the count is shown.

## 2. Production run

- [ ] 2.1 `/film "<idea>"` (no `--auto`, default short): story questions → plot-doctor (`node tools/plot_lint.mjs T --gate` exit 0) → plot gate approved.
- [ ] 2.2 Screenplay: fountain_check exit 0, `fountain_breakdown.mjs` exit 0 → screenplay gate approved.
- [ ] 2.3 Preproduction: `scene_plan.mjs`, director card, sets.json, `preproduction_check.mjs` exit 0 → stage `done`.
- [ ] 2.4 Shots: shots.json, both validators, `dialogue_coverage.mjs`, `scene_continuity.mjs` exit 0 → director gate approved → blender-build per set (scene_continuity after each export).
- [ ] 2.5 Interrupt: start `node tools/render.mjs T --draft` and stop it (stop the task) after at least one shot is `rendered` and before the last; note the rendered shot ids from `node tools/manifest.mjs status T`; end the session.
- [ ] 2.6 Fresh session: `/film --resume <title>` (sync → status → render resumes); save its log.
- [ ] 2.7 Voices (TTS count approved first), sound (CC0/CC-BY only), edit draft → final_cut gate approved → `compose.mjs T --final`.
- [ ] 2.8 Record `milestone-1: DONE <date> films/<title> <seconds> s` in MEMORY.md (edit the existing `milestone-1` line).

## 3. Verify

- [ ] 3.1 Milestone evidence, stages: `node -p "Object.entries(require('./T/production-manifest.json').stages).map(([k,v])=>k+'='+v.status).join(' ')"` → all eight `=done`; `node tools/manifest.mjs validate T` → exit 0 `manifest valid`.
- [ ] 3.2 Milestone evidence, length: `ffprobe -v error -show_entries format=duration -of csv=p=0 T/out/<title>-final.mp4` → a value from 30 to 60.
- [ ] 3.3 Milestone evidence, resume: the saved resume log shows every shot noted in 2.5 as skipped/current and renders only the others; `rendered_at` of those shots in `M` is earlier than the resume run's start.
- [ ] 3.4 Fixed stage order (normal run): stage `updated` timestamps in `M` are non-decreasing from plot to final (node one-liner → `true`).
- [ ] 3.5 Four review gates: all four `reviews.*.status` are `approved` with a `date` and no `note` `auto`.
- [ ] 3.6 Resume after interruption: the resume run did not ask any approved gate again (the session transcript has no gate question before the voices stage).
- [ ] 3.7 End-of-run report: `node tools/manifest.mjs report T` → shows the final MP4 path, duration, size and `tts_calls` equal to the number of TTS calls made; no stage not `done`.
- [ ] 3.8 No global writes: `find ~/.claude -newer "$SCRATCH/m1-start" -type f` lists only Claude Code's own session files (`projects/`, `todos/`, `shell-snapshots/`, `statsig/`, history), nothing written by studio tools; `ls ~/.cinecode` → "No such file".
- [ ] 3.9 Credits: `T/out/credits.txt` lists every used sound and music item and every cast voice; `git check-ignore T/out/<title>-draft.mp4` → ignored; `T/out/<title>-final.mp4` → not ignored.
