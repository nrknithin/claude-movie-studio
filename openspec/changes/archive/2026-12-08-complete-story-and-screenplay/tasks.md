Conventions: `L` = scratch copy of the fixture `films/_lint` (task 1.1). The checks edit `L`, never the fixture itself.

## 1. Fixture

- [x] 1.1 Create fixture `films/_lint/`: `story.md` (medium: screenplay, screenplay-format: short, target-pages: 1, runtime-target-min: 1), `characters/mara.md`, `worldbuilding/locations/lamp-room.md`, `plot/beat-table.md` (beats 1–3, who `Mara`, where `Lamp room`), `plot/plot-check.md` (eight category sections + cold-reader, no blockers), `screenplay/seq-01-arrival.fountain` and `seq-02-letter.fountain` with scene notes, assembled `screenplay/_lint.fountain`. Check: `node tools/fountain_check.mjs films/_lint` → exit 0.

## 2. Plot stage

- [x] 2.1 Write `tools/plot_lint.mjs` per design decision 5 (registry coverage, section structure, severities, counts, `--gate`).
- [x] 2.2 plot-doctor `SKILL.md` + `references/checklist.md`: severities blocker|warning|note; report template with one `##` section per category (findings table or "none found") + `## Cold-reader`; new step 1b "run `node tools/plot_lint.mjs films/<t>`; create missing registry files via character-management/worldbuilding before step 2"; record note `plot check round N: <b> blockers, <w> warnings`.
- [x] 2.3 Plot gate text in plot-doctor and studio §1: logline, beat synopsis from `plot/beat-table.md`, characters, locations, counts from `plot_lint --gate`; on approval `set reviews.plot.status approved`, `story.story_md story.md`, `story.plot_check plot/plot-check.md`, `stages.plot.status done`.
- [x] 2.4 story-init `SKILL.md` "Screenplay form": when run by `/film`, defaults come from the studio format table (short/micro `target-pages: 1`, `runtime-target-min: 1`); keep 15 pages only for standalone use; keep "never `--form`".

## 3. Screenplay stage

- [x] 3.1 chapter-writing screenplay section + studio §2: every scene gets `[[beats: …; props: …]]` after its slugline.
- [x] 3.2 `tools/fountain_check.mjs`: `missing-scene-note`, sequence naming/gap findings, uncovered-beat findings, `bad-prefix` per design decision 4 (narrow `HEAD_STRICT` to `INT.`, `EXT.`, `INT./EXT.`).
- [x] 3.3 Write `tools/fountain_breakdown.mjs` (locations, characters, props with scene numbers → `screenplay/breakdown.md`; registry check; exit 0/1/2).
- [x] 3.4 Studio §2: run `fountain_breakdown.mjs` after the check passes and list `screenplay/breakdown.md` in `stages.screenplay.outputs`; add both new tools to `CLAUDE.md` Commands.

## 4. Verify

- [x] 4.1 Registries filled before check: delete `L/characters/mara.md`, `node tools/plot_lint.mjs "$L"` → exit 1 naming `mara`; restore → exit 0. plot-doctor step 1b runs plot_lint before step 2 (`grep -n "plot_lint" .claude/skills/plot-doctor/SKILL.md` → exit 0).
- [x] 4.2 All categories reported: remove the `knowledge` section from `L/plot/plot-check.md` → plot_lint exit 1 naming `knowledge`; restore → exit 0.
- [x] 4.3 Budget finding: checklist.md budget item says a short over 3 sets or 4 speaking characters is a `warning` with a proposed cut (`grep -n "warning" .claude/skills/plot-doctor/references/checklist.md` in section 11 → match); `grep -c "major\|minor"` over plot-doctor SKILL.md and checklist.md → 0.
- [x] 4.4 Plot approved: studio §1 gate text contains `beat-table`, `stages.plot.status done`, `story.plot_check` (grep each → exit 0). On `L` after `manifest init`, running the four `set` commands from task 2.3 → each exit 0 and `stages.plot.status` is `done`.
- [x] 4.5 Plot lint missing registry file: same as 4.1 (exit 1, names `tom` when `Tom` is added to the who column).
- [x] 4.6 Plot lint wrong severity: change one severity to `major` in `L` → exit 1 naming that row.
- [x] 4.7 Plot lint open blocker at the gate: add a `blocker` finding → `plot_lint "$L" --gate` exit 1 and prints `blocker: 1`; without `--gate` → exit 0.
- [x] 4.8 Frontmatter present: story-init "Screenplay form" names `target-pages: 1` and `runtime-target-min: 1` for `/film` short/micro (grep → exit 0); `L/story.md` frontmatter has all four keys (`node tools/fountain_check.mjs "$L"` exit 0 reads them).
- [x] 4.9 No form option: `grep -n -- "--form screenplay" .claude/skills/studio/SKILL.md .claude/skills/story-init/SKILL.md` shows only the "never" rule.
- [x] 4.10 Sequence files: rename `L/screenplay/seq-02-letter.fountain` to `seq-03-letter.fountain` → fountain_check exit 1 naming `02`; restore → exit 0.
- [x] 4.11 Every beat covered: remove beat 3 from every scene note in `L` → fountain_check exit 1 naming beat 3.
- [x] 4.12 Unknown character cue: add cue `TOM` → fountain_check exit 1 naming `TOM`, the file and the line.
- [x] 4.13 Standard times of day accepted: a scratch sequence with one slugline per listed time (DAY … SAME) → no time-of-day finding.
- [x] 4.14 Missing time of day: slugline `INT. KITCHEN` → exit 1 for that line.
- [x] 4.15 Page budget: pad `L` to about 1.3 estimated pages with target-pages 1 → exit 1 with a `page-count` finding.
- [x] 4.16 Bad prefix: headings `KITCHEN - DAY`, `EST. KITCHEN - DAY` and `INT KITCHEN - DAY` → three `bad-prefix` findings, exit 1.
- [x] 4.17 Note present / Note missing: delete the note under one slugline → exit 1 `missing-scene-note` with file and line; restore → exit 0.
- [x] 4.18 Prop listed / Prop from scene note: `node tools/fountain_breakdown.mjs "$L"` → exit 0; `L/screenplay/breakdown.md` lists `letter` with its scene number.
- [x] 4.19 Lists match registries / Missing registry file: add cue `TOM` to the assembled screenplay → fountain_breakdown exit 1 naming `TOM`.
- [x] 4.20 `npm run spec:validate` → exit 0.
