---
name: plot-doctor
description: This skill should be used when a film's plot is drafted or supplied by the user and must be checked for plot holes and continuity problems BEFORE the screenplay is written (studio stage 1, "plot check", "plot holes", "does this plot work"). Builds a beat table, runs a checklist (causality, motivation, knowledge, setups/payoffs, timeline, world rules, stakes, agency, loose threads, tone, production budget), adds a blind cold-reader pass, writes films/<t>/plot/plot-check.md and loops until no blockers.
---

# Plot Doctor

Pre-screenplay plot audit. It reuses the story pack's methods instead of inventing new ones:
`plot-structure` (arcs, plot points, setup/payoff records, `plot/timeline.md`), `revision-continuity` (Continuity Audit Checklist: knowledge, state, timeline, world rules), `worldbuilding` (rules, locations), `character-management` (want/need, arcs), `reader-panel` (blind persona read), `series-continuity` only if the film is part of a series.

## Inputs
`films/<t>/story.md` (logline, premise, medium: screenplay, target-pages, runtime-target-min), `plot/_index.md`, `plot/arcs/*.md`, `plot/timeline.md`, `characters/*.md`, `worldbuilding/**`, `continuity/{promises,clues,questions}/*.md`, `continuity/state.md` (frontmatter `character-state`, `object-state`, `knowledge-state` carry the fact ids). A fresh story-init project has EMPTY registries (no arcs, no timeline rows): then the user's plot text (story.md synopsis or a pasted plot) is the only source; first record it with plot-structure (arc file + plot points + timeline rows + promise records) so the check has structure to run on. If the user gave a plot in chat, save it to `films/<t>/plot/plot-input.md` first.

## Method
1. **Beat table.** Build `films/<t>/plot/beat-table.md` (part of the report is fine): `# | beat | who | where | when | cause (beat #) | knowledge gained (fact id) | sets up | pays off`. One row per key beat, in story order; for a short 8-12 rows.
1b. **Registry lint.** Run `node tools/plot_lint.mjs films/<t>` (before step 4 it prints only the registry findings; "plot-check.md: not found" is expected then). For every `missing-registry` finding create the character or location file via **character-management** / **worldbuilding** (names are the exact Fountain cues) BEFORE step 2.
2. **Run `references/checklist.md`** over the table, every item, recording a finding or "ok". Item 13 runs the **story-loops** skill (stakes, big question, head fake, rehook; `plot/loop-check.md`, and `plot/reel-split.md` for reels).
3. **Cold reader.** Spawn an independent `sonnet` subagent given ONLY the plot text (logline + synopsis/beats, no checklist, no registries, no your findings). Prompt: "You are a first-time viewer. Read this plot. List (a) anything you don't understand, (b) 'why didn't they just...' questions, (c) things that happen too conveniently, (d) anything introduced and never mentioned again, (e) what you believe the story is about. Return a short bullet list, each tied to a beat." Merge its items into the findings (tag `cold-reader`); a confusion it raises that the checklist missed is a finding. Do not tell it what you found.
4. **Report** `films/<t>/plot/plot-check.md`:
   ```
   # Plot check - <title> (round N, <date>)
   Verdict: BLOCKED (n blockers) | PASS WITH NOTES | PASS
   Budget: <n> sets (<names>), <n> speaking characters (<names>), est. runtime <min>
   ## Beat table
   ## Causality
   | # | severity | beat | check | issue | suggested fix |     (or the words "none found")
   ## Motivation
   ## Knowledge
   ## Setups-payoffs
   ## Timeline
   ## World-rules
   ## Agency
   ## Budget
   ## Cold-reader
   ## Not checked
   ```
   One `##` section per category (stakes, loose threads and tone go under the closest of these); each holds a findings table or the words "none found". Severity (exactly these words): **blocker** = story breaks or can't be filmed as written (broken causality, coincidence that resolves the climax, character acts on unlearned info, unpaid essential setup, passive protagonist at climax); **warning** = a viewer will notice (missing motivation, weak escalation, loose thread, unpaid small setup, over budget); **note** = polish.
5. **Lint and record**: run `node tools/plot_lint.mjs films/<t>` (exit 0 = every category reported, valid severities, registries complete), then `node tools/manifest.mjs set films/<t> story.plot_check plot/plot-check.md` and `node tools/manifest.mjs set films/<t> stages.plot.note "plot check round N: <b> blockers, <w> warnings"`. (Run `node tools/manifest.mjs init films/<t>` first if no manifest exists; it works right after story-init.)

## Loop
Present blockers and warnings to the user. Where a fix has several reasonable options, use AskUserQuestion (at most 4 questions per call, recommended option first, one question per finding, options = concrete rewrites). Apply the chosen fixes to story.md/plot files/registries (plot-structure rules; keep promise/clue records in step), re-run steps 1-4 (new round; the cold reader is spawned fresh each round), repeat until **zero blockers**. Warnings may remain only if the user accepts them (list them in the gate). Max 4 rounds, then stop and report what is left.

Then the review gate `plot`: run `node tools/plot_lint.mjs films/<t> --gate` (must exit 0) and present the logline, a beat synopsis (one line per row of `plot/beat-table.md`), the character list, the location list, runtime and budget, and the blocker/warning/note counts it printed; AskUserQuestion approve / change. Approved: `node tools/manifest.mjs set films/<t> reviews.plot.status approved`, `... story.story_md story.md`, `... story.plot_check plot/plot-check.md`, `... stages.plot.status done`. Changes requested: `... reviews.plot.status changes_requested` and rework. Never skipped, even with `--auto` (`--auto` skips only the screenplay, director and final_cut gates); with `--auto`, a remaining blocker stops the run.

## Rules
- Findings must cite a beat number and quote the plot text; no vague "pacing feels off".
- Prefer the smallest fix: add a setup earlier rather than delete the payoff; give the protagonist the decisive action rather than cut the coincidence's scene.
- A coincidence may START trouble (inciting incident); it may not END it.
- Do not edit the 24 story skills; do not write the screenplay here.
