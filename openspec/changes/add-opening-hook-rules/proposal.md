## Why

The story-loops skill is stronger for fiction than the generic hook checklists it is compared with, but it checks only the film's very first shot (vendor/cinecode `validate_shots.py`) and has no check that a reel part opens on motion, that stakes and the big question survive with the sound off, or that a part's opening line is short and stands alone. Ideas only, from FavStash (Apache-2.0); nothing was copied or read, and the marketing hook formulas, CTAs, comment gates and a words-per-second pace pass are deliberately left out.

## What Changes

- **Per-part opening rule** in `tools/validate_shots_ext.mjs`: the first shot of every reel part (from `direction/cuts.json`) needs `action_from_frame_1` or `camera.move.moving_at_start`. A part warning that follows the existing conventions (error without a `part N: ... kept because ...` line in `stages.shots.note` under `--manifest`). Films without `cuts.json` are unaffected.
- **Optional opening variants**: a part may list 2 or 3 opening shot lists in `plot/reel-split.md` (`Opening shots: A | B | C`, `Opening pick:`), with `Shots:` as the shared body. `cut_plan.mjs` plans the picked variant into the part and lists all variants in `cuts.json` (`openings`, `opening_pick`); `render --cut reels` makes a clip of every variant (they count as used shots); `mix` and `compose` build only the picked one. validate checks each variant's first shot.
- **`lintReelSplit`** (tools/lib/cuts.mjs, used by `plot_lint.mjs`): the big question is one sentence ending in "?", the opening line is 3 s or less with no "part 3" lead-in, the muted line exists and does not lean on sound. These are warnings and notes, never findings; `plot_lint` also prints each rehook beside the next part's big question.
- **Muted test** in the story-loops skill, the loop-check template and the `Muted:` line of reel-split.md; mechanically linted for presence and sound words.
- **`references/openings.md`** for fiction, in our own words.
- **First-second gate at the final_cut gate**: already produced by `tools/qc_final.mjs` (change add-final-file-check); the studio skill now names it as the story-loops hook gate and shows it with the muted test.

## Capabilities

### Modified Capabilities

- `shot-direction`: per-part opening rule, opening variants in the cut plan.
- `shot-rendering`: every opening variant is rendered as a clip.
- `plot-development`: reel-split hook lint, muted test.
- `studio-orchestration`: plot and final-cut gates show the hook results; director gate picks the opening.

## Impact

- Changed: `tools/lib/cuts.mjs`, `tools/cut_plan.mjs`, `tools/validate_shots_ext.mjs`, `tools/plot_lint.mjs`, story-loops and studio skill text, `tools/e2e.mjs` (hooks block), `tools/workflow.json` (stand-in), CLAUDE.md, README, MEMORY, NOTICE.
- New: `.claude/skills/story-loops/references/openings.md`, `tools/fixtures/make_hooks_fixture.mjs`. No new tool, no dependency.
- Existing films: no `Opening line`, `Muted` or `Opening shots` fields means notes only; the e2e reel-split lints with notes and no warning; nothing in an existing `cuts.json` changes.
