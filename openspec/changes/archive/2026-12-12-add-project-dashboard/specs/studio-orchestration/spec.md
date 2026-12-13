## ADDED Requirements

### Requirement: Project dashboard
`node tools/dashboard.mjs` SHALL write one self-contained HTML page listing every film project in `films/` in a summary table (stages, next step, gates, shot, voice and sound counts, final film), with per-project details for story, screenplay in screenplay layout, direction, generated assets with players, results and every file in readable form. It SHALL only read film folders, and the studio SHALL refresh it at the end of every run.

#### Scenario: Finished film
- **WHEN** the dashboard runs on the finished e2e film
- **THEN** it exits 0, reports 8 of 8 stages done with next step `complete`, and the page links the final MP4 and shows the formatted screenplay

#### Scenario: Story-only project
- **WHEN** a project folder has only `story.md` and registries
- **THEN** it appears in the table with plot `in_progress` and its story tab shows the story and registries
