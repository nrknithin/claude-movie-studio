# plot-development Specification

## Purpose
Defines stage 1 (plot): asking the user story questions, creating the story project in screenplay medium, recording the plot, characters and world in the story registries, and checking the plot for holes and continuity problems with plot-doctor and a blind cold reader before anything else is written. The plot gate is never skipped.

## Requirements

### Requirement: Story questions first
Before any story file is written, the plot stage SHALL ask the user story questions via AskUserQuestion (at most 4 questions per call, at most two rounds), each with concrete options derived from the idea and the recommended option first. This SHALL happen in every mode, including `--auto`.

#### Scenario: Questions under auto
- **WHEN** `/film "<idea>" --auto` starts
- **THEN** the user is asked at least one round of story questions before `story.md` exists

#### Scenario: Question scope
- **WHEN** the story questions are asked
- **THEN** they cover at least genre/tone, protagonist and goal, ending, and runtime/format

### Requirement: Premise and story project
The plot stage SHALL produce a logline and premise paragraph with premise-workshop, then create the story project with story-init in screenplay medium (as defined in `screenplay`: Screenplay medium frontmatter) and then run `node tools/manifest.mjs init films/<title>`.

#### Scenario: Project created
- **WHEN** story-init completes
- **THEN** `films/<title>/story.md` exists with frontmatter `medium: screenplay`
- **AND** `films/<title>/production-manifest.json` exists with `stages.plot.status` `in_progress`

### Requirement: Plot recorded in registries
Because story-init registries start empty, the plot stage SHALL record the plot with plot-structure, the characters with character-management (`characters/<id>.md`) and the locations and world rules with worldbuilding (`worldbuilding/locations/<id>.md`) before plot-doctor runs.

#### Scenario: Registries filled before check
- **WHEN** plot-doctor starts
- **THEN** every character named in the plot has a `characters/<id>.md` file and every location has a `worldbuilding/locations/<id>.md` file

### Requirement: Plot-doctor check
The plot stage SHALL run the plot-doctor skill and write `films/<title>/plot/plot-check.md` covering causality and coincidence, setups and payoffs, character motivation, character knowledge (who knows what when), timeline, world rules, protagonist agency, and production budget against the format; each finding SHALL carry a severity of blocker, warning or note, the location in the plot, and a proposed fix.

#### Scenario: All categories reported
- **WHEN** `plot/plot-check.md` is written
- **THEN** it has one section for each of the eight categories, each either listing findings or stating none found

#### Scenario: Budget finding
- **WHEN** a `short` plot needs more locations or speaking characters than the format allows
- **THEN** plot-check.md lists a budget finding with a proposed cut

### Requirement: Blind cold reader
The plot check SHALL include a blind cold read by a separate subagent that receives only the plot text (not the author's notes, intentions or the questions' answers) and reports what it found confusing, unmotivated or unresolved; its findings SHALL be merged into `plot/plot-check.md` with a source of `cold-reader`.

#### Scenario: Cold reader isolation
- **WHEN** the cold reader runs
- **THEN** its prompt contains the plot text and no premise-workshop notes or user answers
- **AND** plot-check.md has a `cold-reader` section

### Requirement: Zero blockers before the plot gate
The plot gate SHALL NOT be presented, and `stages.plot` SHALL NOT be `done`, while `plot/plot-check.md` lists any open blocker; after fixes plot-doctor SHALL be re-run until zero blockers remain.

#### Scenario: Blocker open
- **WHEN** plot-check.md lists one open blocker
- **THEN** the studio fixes the plot and re-runs the check instead of asking the plot gate
- **AND** under `--auto` an unfixable blocker stops the run

### Requirement: Plot gate content
At the plot gate the studio SHALL present the logline, a beat-level synopsis, the character and location lists, and the plot-check summary (blocker/warning/note counts), and SHALL record the decision in `reviews.plot`; the gate is never skipped (see `studio-orchestration`).

#### Scenario: Plot approved
- **WHEN** the user approves the plot
- **THEN** `reviews.plot.status` is `approved`, `story.story_md` and `story.plot_check` are set, and `stages.plot.status` is `done`

### Requirement: Plot lint tool
`node tools/plot_lint.mjs films/<title> [--gate]` SHALL check that every character and location named in `plot/beat-table.md` has its registry file, that `plot/plot-check.md` has one section per plot-check category plus a `cold-reader` section, each listing findings or stating none found, and that every severity is blocker, warning or note; it SHALL print the blocker/warning/note counts, and with `--gate` SHALL also exit 1 while any blocker is open. Exit 0 clean, 1 findings, 2 usage.

#### Scenario: Missing registry file
- **WHEN** beat-table.md names `Tom` in the `who` column and `characters/tom.md` does not exist
- **THEN** plot_lint exits 1 naming `tom`

#### Scenario: Wrong severity
- **WHEN** plot-check.md has a finding with severity `major`
- **THEN** plot_lint exits 1 naming the finding row

#### Scenario: Open blocker at the gate
- **WHEN** plot-check.md lists one blocker and `--gate` is given
- **THEN** plot_lint exits 1 and prints `blocker: 1`
