# Verification: complete-studio-orchestration

`SK` = `.claude/skills/studio/SKILL.md`, `FM` = `.claude/commands/film.md`, `F` = scratch copy of `films/_smoke` at `<scratch>/ch2/F`. Run 2026-12-08.

| Task | Command | Expected | Actual key line | Result |
|---|---|---|---|---|
| 5.1 | `grep -n "kebab-case" SK` | exit 0, under §0 | `16:5. New film: ... The title slug (kebab-case) becomes the folder` | PASS |
| 5.2 | `grep -in "no folder" SK FM`; `ls films` before/after | match in both; same folders | SK:13 and FM:8 match; `ls films` diff empty (`_smoke`). Static check only: no live `/film` session was run (covered in milestone-1) | PASS |
| 5.3 | `grep -n "Before each stage" SK` | exit 0 | `18:### Before each stage` | PASS |
| 5.4 | on `F` with preproduction set `todo`: `manifest set <scratch>/ch2/F stages.shots.status in_progress`; `grep -n "name it" SK` | exit 1 naming preproduction; SK match | `refusing to write: stage shots cannot be in_progress: earlier stage preproduction is todo` (rc=1); `19:... stop and name it` (note: the copied `_smoke` had preproduction `done`, so the fixture was first set to `todo` as the task assumes) | PASS |
| 5.5 | `grep -n 'screenplay/<id>.fountain' SK` | exit 0 in bookkeeping rule | `24:- on finish: ... (screenplay: ["screenplay/<id>.fountain"])` | PASS |
| 5.6 | `grep -n "<check>: <first failing line>" SK` | exit 0 | `25:- on failure: ... "<check>: <first failing line>"` | PASS |
| 5.7 | `grep -n "Gate protocol" SK`; `set F reviews.screenplay.status approved` | exit 0; date today | `29:### Gate protocol`; rc=0; `{"status":"approved","date":"2026-12-08"}` | PASS |
| 5.8 | grep `changes_requested`, `ask again`, ``only after `approved` `` in SK | each exit 0 | counts 1, 1, 1 (line 30) | PASS |
| 5.9 | `grep -n "NEVER the plot gate" SK FM` | match in both | SK:8, SK:33, FM:11 | PASS |
| 5.10 | `grep -n "note auto" SK FM`; `set F reviews.director.note auto` | match in both; exit 0 | SK:33, FM:11; `set reviews.director.note = "auto"` rc=0 | PASS |
| 5.11 | `grep -c "fountain_check\|validate_shots.py\|validate_shots_ext\|scene_continuity\|glb export\|shot render\|blocker" SK` | >= 7 | 11 | PASS |
| 5.12 | SK format table; `manifest init <scratch>/ch2/N1` | `short` -> target-pages 1; format `short` | `53:\| short (default) \| short \| 1 \| 1 \|`; manifest format `short` | PASS |
| 5.13 | `manifest init <scratch>/ch2/N2 --format micro` | format `micro`; SK maps micro | manifest format `micro`; `54:\| micro \| short \| 1 \| 1 \|` | PASS |
| 5.14 | `grep -n "manifest.mjs reset films/<title> --from <stage>" SK FM` | exit 0 | SK:15, FM:10 | PASS |
| 5.15 | `grep -n "exit 2" SK`; `reset F --from render` | exit 0; exit 2 listing eight names | SK:15; `unknown or missing stage "render"; --from must be one of: plot, screenplay, preproduction, shots, voices, sound, edit, final` rc=2 | PASS |
| 5.16 | grep `manifest.mjs report`, duration, size, TTS call count in SK | each exit 0 | SK:107 (counts 2, 3, 1) | PASS |
| 5.17 | grep `/film --resume <title>`, "including on a stopped run" in SK | exit 0 | SK:107 both | PASS |
| 5.18 | `npm run spec:validate` | exit 0 | `Totals: 19 passed, 0 failed (19 items)` | PASS |

Not verified: a live `/film` run (milestone-1-short-film).
