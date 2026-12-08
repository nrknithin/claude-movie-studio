Conventions: `SK` = `.claude/skills/studio/SKILL.md`, `FM` = `.claude/commands/film.md`; `F` = scratch copy of `films/_smoke`. Skill text is checked with `grep -n`, and the tool behaviour it relies on is checked with commands. The full live run is in `milestone-1-short-film`.

## 1. Start, order and bookkeeping

- [ ] 1.1 SK §0 and FM: with no idea, `--resume` or `--from`, ask for the idea via AskUserQuestion first; create `films/<title>/` only after the slug is chosen (story-init creates it).
- [ ] 1.2 SK §0: add a "Before each stage" rule: run `node tools/manifest.mjs status films/<title>`; if an earlier stage is not `done`, stop and name it; never bypass a `refusing to write` from `manifest set`.
- [ ] 1.3 SK §0 Manifest: on start `set stages.<s>.status in_progress`; on finish `done` + `stages.<s>.outputs` (screenplay: `["screenplay/<id>.fountain"]`); on failure `failed` + `stages.<s>.note "<check>: <first failing line>"`.

## 2. Gates and auto mode

- [ ] 2.1 SK: add a "Gate protocol" paragraph used by all four gates: AskUserQuestion; approve → `set reviews.<g>.status approved`; changes → `changes_requested` + `reviews.<g>.note`, rework the gated stage, ask again; the next stage starts only after `approved`.
- [ ] 2.2 SK + FM: under `--auto`, for each skipped gate run `set reviews.<g>.status approved` and `set reviews.<g>.note auto`; the stop list names fountain_check, `validate_shots.py`, `validate_shots_ext.mjs`, `scene_continuity.mjs`, glb export, shot render and plot-doctor blocker; on a stop set the stage `failed` (task 1.3) and go to the end-of-run report.

## 3. Format and rerun

- [ ] 3.1 SK §1 + FM: format table: short (default) and micro → `screenplay-format: short`, `target-pages: 1`, `runtime-target-min: 1`; feature 100/100; tv-episode 50/50; tv-pilot 60/60; after story-init run `node tools/manifest.mjs init films/<title> --format <fmt>`.
- [ ] 3.2 SK §0 + FM: `--from <stage> <title>`: run `node tools/manifest.mjs reset films/<title> --from <stage>` (exit 2 → show the valid names and stop), then continue as resume.

## 4. End-of-run report

- [ ] 4.1 Replace SK "End of run" with: run `node tools/manifest.mjs report films/<title>`, and report stage and gate statuses, draft/final path + duration + size, failed checks with failing lines, overruns, TTS call count (`audio.tts_calls`), not-done items, and on a stop the exact `/film --resume <title>`; always report, including on a stopped run.

## 5. Verify

- [ ] 5.1 Idea given: `grep -n "kebab-case" SK` shows the slug rule under §0 → exit 0.
- [ ] 5.2 No arguments: `grep -n "no folder" SK FM` (case-insensitive) → a match in both; `ls films` before and after a `/film` call with no arguments in a scratch session lists the same folders (recorded in milestone-1 as well).
- [ ] 5.3 Normal run: `grep -n "Before each stage" SK` → exit 0; full-run evidence is milestone-1 task "all eight stages done with non-decreasing `updated`".
- [ ] 5.4 Earlier stage incomplete: on `F` with preproduction `todo`, `node tools/manifest.mjs set "$F" stages.shots.status in_progress` → exit 1 naming `preproduction`; SK tells the producer to stop and name it (`grep -n "name it" SK`).
- [ ] 5.5 Stage finishes: `grep -n 'screenplay/<id>.fountain' SK` within the bookkeeping rule → exit 0.
- [ ] 5.6 Stage fails: `grep -n "<check>: <first failing line>" SK` → exit 0.
- [ ] 5.7 Gate approved: `grep -n "Gate protocol" SK` → exit 0; `set "$F" reviews.screenplay.status approved` → exit 0, and `reviews.screenplay.date` is today.
- [ ] 5.8 Changes requested: the Gate protocol text contains `changes_requested`, "ask again" and "only after `approved`" (grep each → exit 0).
- [ ] 5.9 Plot gate under auto: `grep -n "NEVER the plot gate" SK FM` → match in both.
- [ ] 5.10 Skipped gates are recorded: `grep -n "note auto" SK FM` → match in both; `set "$F" reviews.director.note auto` → exit 0.
- [ ] 5.11 Failed check stops auto: SK stop list names all seven checks (`grep -c "fountain_check\|validate_shots.py\|validate_shots_ext\|scene_continuity\|glb export\|shot render\|blocker" SK` ≥ 7).
- [ ] 5.12 Default format: SK format table has `short` → `target-pages: 1`; `node tools/manifest.mjs init <new scratch film>` without `--format` → `format` is `short`.
- [ ] 5.13 Micro format: `init <new scratch film> --format micro` → `format` is `micro`; SK maps micro to `screenplay-format: short`, `target-pages: 1`.
- [ ] 5.14 Rerun from screenplay: SK and FM call `manifest.mjs reset films/<title> --from <stage>` (grep → exit 0); the tool behaviour is covered by harden-manifest-tooling 5.16.
- [ ] 5.15 Unknown stage: SK says to show the valid names on exit 2 (grep `exit 2` → exit 0); `node tools/manifest.mjs reset "$F" --from render` → exit 2 listing the eight names.
- [ ] 5.16 Completed run report: SK End of run calls `manifest.mjs report` and lists duration, size and TTS call count (grep each → exit 0).
- [ ] 5.17 Stopped run report: SK End of run includes `/film --resume <title>` and "including on a stopped run" (grep → exit 0).
- [ ] 5.18 `npm run spec:validate` → exit 0.
