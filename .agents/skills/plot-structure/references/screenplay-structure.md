# Screenplay Structure (claude-movie-studio)

Used when `story.md` has `medium: screenplay`. Beats are placed by page (about 1 page = 1 minute). Record each as a beat on a sequence in `screenplay/scene-list.md` and as plot points in `plot/`.

## Feature (100 pages), three acts, eight sequences

| Beat | Page | Notes |
|---|---|---|
| Opening image | 1 | Visual statement of the world and flaw |
| Setup | 1-10 | Protagonist, want, status quo |
| Inciting incident | 10-12 | Disrupts the status quo |
| Act 1 break | about 25 | Commitment; no way back |
| Fun and games / promise of premise | 25-50 | Sequences 3-4 |
| Midpoint | 50-55 | False victory or false defeat; stakes rise; the want shifts |
| Bad guys close in | 55-75 | Sequences 5-6 |
| All is lost | about 75 | Lowest point |
| Act 2 break | 75-85 | Decision that launches the finale |
| Climax | 85-100 | Sequences 7-8 |
| Final image | 100 | Mirror of the opening |

Eight sequences of about 12-15 pages: each has its own mini goal, obstacle and turn, and ends on a hook into the next. Act 1 = seq 1-2, Act 2 = seq 3-6, Act 3 = seq 7-8.

## Scaling by format

Multiply each page by (target-pages / 100).

| Format | Pages | Inciting | Act 1 break | Midpoint | Act 2 break | Sequences |
|---|---|---|---|---|---|---|
| feature | 100 | 10-12 | 25 | 50-55 | 75-85 | 8 |
| short | 15 | 2 | 4 | 7-8 | 11-12 | 2-4 |
| tv-episode | 50 | 3-5 (after teaser) | end of act 1 | middle of act 3 | end of act 4 | teaser + 4-5 acts |
| tv-pilot | 60 | 5-7 | 15 | 30 | 45-50 | teaser + 4-5 acts, ends on a series hook |

- Short: one idea, one turn, often one location. Inciting by page 2, the twist or turn lands at about page 11-12, ending by 15.
- TV episode (50 min): teaser (2-4 pages), then four or five acts each ending on an act-out hook (a turn that demands the next act). A-plot and B-plot interlock; C-plot is optional.
- TV pilot: as an episode, plus world and cast set-up in the first act and a final image that promises the series engine.

## Rules

- Every sequence needs a goal, an obstacle, and a turn that changes the situation.
- Set-ups before page 25 must pay off after page 75.
- Check the page budget with `node tools/fountain_check.mjs films/{title}`, which estimates page count against `target-pages`.
