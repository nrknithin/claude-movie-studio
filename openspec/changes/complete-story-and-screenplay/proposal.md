## Why

The gap audit found that the plot and screenplay stages leave several required results unchecked or unproduced:
- Registry completeness is not checked before plot-doctor runs.
- plot-doctor uses blocker/major/minor and a single findings table, where the spec asks for blocker/warning/note and one section per category.
- The plot gate omits the beat synopsis, the character and location lists, and the `stages.plot` done step.
- story-init defaults a short to 15 pages, where the studio default is a 30–60 s short of about 1 page.
- Sequence-number gaps, beat coverage and bad slugline prefixes go undetected.
- `screenplay/breakdown.md`, which preproduction depends on, is never written.

## What Changes

- **Plot recorded in registries** and **Plot-doctor check**: new `node tools/plot_lint.mjs films/<title> [--gate]`. It checks that every `who`/`where` in `plot/beat-table.md` has a registry file, that `plot/plot-check.md` has one section per category (findings or "none found") plus `cold-reader`, and that severities are blocker|warning|note. It prints the counts, and with `--gate` it fails on open blockers. plot-doctor (SKILL.md + checklist.md) switches to blocker/warning/note and the per-category template.
- **Plot gate content**: the studio §1 and plot-doctor gate text present the logline, a beat synopsis from `plot/beat-table.md`, the character and location lists, and the blocker/warning/note counts. On approval, set `reviews.plot`, `story.story_md`, `story.plot_check` and `stages.plot.status done`.
- **Screenplay medium frontmatter**: story-init's "Screenplay form" defaults, when run by `/film`, follow the studio format table (short and micro: `target-pages: 1`, `runtime-target-min: 1`).
- New requirement **Scene annotation notes**: each scene carries a Fountain note `[[beats: …; props: …]]` after its slugline.
- New requirement **Sequence and beat coverage check** in `fountain_check.mjs`: misnamed or gapped `seq-NN` files, and beats from `plot/beat-table.md` that no scene references.
- **Fountain continuity check** (requirement unchanged, code brought into conformance): flag scene headings whose prefix is not `INT.`, `EXT.` or `INT./EXT.`, including all-caps `PLACE - TIME` lines with no prefix.
- New requirement **Breakdown tool**: `node tools/fountain_breakdown.mjs films/<title>` writes `screenplay/breakdown.md` (locations, characters and props with scene numbers) and fails when a location or character has no registry file (closes **Production breakdown lists**).

## Capabilities

### New Capabilities

### Modified Capabilities
- `screenplay`: ADDED Scene annotation notes, Sequence and beat coverage check, Breakdown tool.
- `plot-development`: ADDED Plot lint tool.

## Impact

- Code: new `tools/plot_lint.mjs` and `tools/fountain_breakdown.mjs`; `tools/fountain_check.mjs`; skills `.claude/skills/plot-doctor/SKILL.md`, `plot-doctor/references/checklist.md`, `story-init/SKILL.md` (Screenplay form section), `chapter-writing/SKILL.md` (scene note), `studio/SKILL.md` §1 and §2; `CLAUDE.md` Commands.
- Depends on `harden-manifest-tooling` and `complete-studio-orchestration` (studio SKILL.md edited after it).
- Risk: medium. Story skills are the user's unlicensed pack: they are edited locally only and never published. No Blender, network or paid calls.
