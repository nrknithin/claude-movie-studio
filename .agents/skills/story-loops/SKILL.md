---
name: story-loops
description: This skill should be used when the user asks to "split the story into reels", "make it a series of parts", "hook the viewer", "make it addictive", "story loop", "open loop", "dopamine loop", "head fake", "plot twist", "rehook", "retention", "keep them watching", "first 3 seconds", "make a reel", "make a short", "cold open", or wants a premise, plot, screenplay or shot plan checked for whether it pulls the viewer to the next moment. It tests and strengthens four steps (stakes, big question, head fake, rehook) and maps the cascading loops; the plot-doctor and studio skills call it at the plot stage, and cine-direction uses its timing rules for short formats. NOT for plot holes or continuity (use plot-doctor or revision-continuity) or book-level pacing (use plot-structure).
---

# Story Loops

A story keeps people watching the way a card table keeps people playing: they want to see the next card. One loop has four steps; a good story has one loop, a great one has loops that start before the last one closes.

| # | Step | The viewer's feeling | It needs |
|---|---|---|---|
| 1 | **Stakes** | "I care." | a **character** to root for, something **at risk**, and **urgency** (a clock) |
| 2 | **Big question** | "What happens next?" | just enough context that one specific question forms on its own, without being asked aloud |
| 3 | **Head fake** | "I knew it... wait, what?" | the viewer is led to expect outcome **A** (the obvious ending), then **B** is revealed, and B is fair (set up earlier, see plot-doctor's setups and payoffs) |
| 4 | **Rehook** | "One more." | before the twist settles, a new question opens: the next loop starts at once |

Worked example and a filled-in check: `references/examples.md` (The Estate House). Report template: `references/loop-check-template.md`. How to open a part: `references/openings.md`.

## When it runs

- **Premise** (with premise-workshop, before story-init): test the logline on the four steps. A premise that can't name its stakes and big question in one line each isn't ready.
- **Plot stage** (studio stage 1, called by plot-doctor at its checklist step): write `films/<t>/plot/loop-check.md` and copy the findings into a `## Story-loops` section of `plot/plot-check.md`.
- **Screenplay stage**: check that the stakes and big question land on the first page, the head fake's setup is on the page before the reveal, and the last scene carries the rehook.
- **Muted test** (every format, at the plot stage and again at the shots stage): see "The muted test" below.
- **Reels from a longer story**: split it into 30-60 s parts, each a full loop (see "Splitting a story into reels").
- **Shots stage** (short formats: `micro`, `short`, reels): apply the timing rules below to `direction/shots.json`.
- **On request** for any existing film, script or idea ("is this hooky?", "make a reel of this").

## Method

1. **Find the loops.** From `plot/beat-table.md` (or the user's text), list every open question the story raises: where it opens (beat #) and where it closes. The main loop is the one the ending answers. Every other loop is a sub-loop.
2. **Score the main loop**, one row per step: present / weak / missing, the beat number, a quote, and a fix.
   - Stakes: all three parts. Urgency is the one most often missing: give it a visible or audible clock (a battery, a deadline, a light going out, footsteps).
   - Big question: write it as one sentence ending in "?". If you need two sentences, it isn't clear yet.
   - Head fake: name A (what the audience is led to assume) and B (what is true), and the beat that pushes them towards A. A twist with no A is just a surprise. A twist whose B wasn't set up is a cheat (a plot-doctor blocker).
   - Rehook: the new question opened in the last beat. For a self-contained short this may be a closing image that reframes the opening.
3. **Cascade.** Check that a new loop opens before the current one closes. Look for flat stretches where no question is open: they are where viewers leave. List each gap with its beats.
4. **Fix, don't rewrite.** Propose the smallest change that strengthens a weak step: reorder beats (cold open), add a prop clock, move a reveal later, plant A earlier. Never change the story's ending or theme without the user's OK; ask with AskUserQuestion.
5. **Report** to `films/<t>/plot/loop-check.md` (template) and add its table to `plot/plot-check.md` as `## Story-loops`, with severities:
   - **warning**: missing stakes or missing big question (any format); missing head fake in a film marketed as a twist; any flat stretch longer than 20 % of the runtime.
   - **note**: weak urgency, weak rehook, gaps under 20 %, polish.
   - Loop findings are never **blocker**: they make a film less gripping, not broken. A cheat twist is a plot-doctor setups-payoffs blocker, not a loop finding.

## Splitting a story into reels (30-60 s parts)

A story longer than one reel becomes a series of parts. **Every part is a complete loop on its own**: someone who sees only part 3 must still get stakes, a question, a head fake and a rehook. The parts chain: part N's rehook is part N+1's big question.

1. **Budget.** Each part is 30-60 s. Estimate seconds per beat from the beat table (dialogue at about 2.5 words a second, plus action); the number of parts follows from the runtime, not the other way round.
2. **Cut at open questions, never at answers.** A part ends on a moment that opens a question (a sound, a figure, a line). If the natural end of a part closes a loop, move the cut earlier, or carry the reveal over to open the next part.
3. **Give every part all four steps.**
   - *Stakes* in the first 3 s, restated for a new viewer: who, what's at risk, the clock (a 1-2 s visual reminder, not a "previously on" recap).
   - *Big question*: one per part, written as one sentence.
   - *Head fake*: each part leads the viewer to expect an A and shows a B. Small fakes are fine (a noise that turns out to be a cat, a door that's locked when it was open); only the last part carries the main twist. Every B must be set up in this part or an earlier one.
   - *Rehook* in the last 2 s; for the last part it reframes part 1.
   - *Opening line* (optional): the first spoken or captioned line, 3 s or less, starting inside the situation, never "Part 3" or a recap.
   - *Muted* line: what picture or caption carries the stakes and the big question with the sound off (see "The muted test").
4. **Even out the parts.** Each part needs a peak at least as strong as the one before. If a part has no peak, merge it with a neighbour or reorder beats into it (a flash-forward cold open).
5. **Write `films/<t>/plot/reel-split.md`**, one block per part in exactly this form (the tools read it):
   ```
   ## Part 1 · beats 1-4 · ~45 s

   - Stakes: <who, what is at risk, the clock>
   - Big question: <one sentence ending in "?">
   - Head fake: A: <what the viewer assumes>. B: <what is true>.
   - Rehook: <the question that opens the next part; the last part reframes part 1>
   - Cut point: <the moment the part ends on>
   - Opening line: "<first line, 3 s or less>" (~2 s)          (optional)
   - Muted: <the image or caption that shows the stakes and the question>
   - Opening shots: S01 | R02[0:96] | R03[0:48]          (optional: 2 or 3 opening variants, then `Shots:` is the shared body)
   - Opening pick: a                                      (optional: which variant is composed, default the first)
   - Shots: S01, S02, R01[24:672]
   ```
   Parts are numbered from 1 without gaps. The `Shots:` line is added at the shots stage by cine-direction (shot ids, `S01-S03` for a range, `[in:out]` in frames inside a shot). Then run the main-loop check on each part.
6. **Check.** `node tools/plot_lint.mjs films/<t> --gate` exits 1 naming any part that lacks one of the four steps or whose estimate is outside 30-60 s (and when the reels cut is on but the file is missing). It prints every rehook beside the next part's big question (the last part's beside part 1's): read them side by side. It also prints warnings and notes that never fail it: a big question that is not one sentence ending in "?", an opening line over 3 s (2.5 words a second when it has no `(~N s)`) or with a "part 3" or recap lead-in, and a `Muted:` line that is missing (note) or leans on sound (warning).

With `/film --cuts full,reels` the later stages read this plan: reel-only beats are marked `[[reel: part N]]` in the screenplay, `tools/cut_plan.mjs` turns the `Shots:` lines into `direction/cuts.json`, and render, mix and compose take `--cut reels` (9:16 re-render with the cameras re-aimed at the subject, one mix and one captioned MP4 per part in `out/reels/`).

## The muted test

A viewer who scrolls with the sound off still has to get the stakes and the big question. For every part (and for a short's single loop), say how each is read without sound: an expression, a prop that is wrong, a clock in frame, a caption, a reaction shot. Dialogue, score and sound effects add to it; they do not carry it. Write it in the `Muted:` line of the part (reel-split.md) and in the loop-check table. Fix a part that fails by moving the carrying image into the first 3 s or by adding a read to the shot's `reads[]`; do not rewrite the story. A failed muted test is a **warning** (never a blocker), like missing stakes. `plot_lint` checks only what a tool can see: the line exists and does not lean on sound words (hear, voice, says, music ...); whether the picture really carries it is for the reviewer at the director gate (watch the draft with the sound off).

## Opening a part

`references/openings.md` has the rules and shapes for fiction: move from frame 1, a person and a problem by 3 s, one question, an opening line of 3 s or less. The checks are mechanical where they can be: `validate_shots_ext.mjs` requires `action_from_frame_1` or `camera.move.moving_at_start` on the first shot of every reel part (and of every opening variant), and `tools/qc_final.mjs` runs the first-second gate (frames at 0, 0.5, 1, 1.5, 2 s: black or still opening, fade-in from black) on each finished part; the final-cut gate shows both. Optional opening variants: `Opening shots:` / `Opening pick:` in reel-split.md; all variants are rendered as clips, only the picked one is composed.

## Timing rules for short formats (micro, short, reels)

Apply at the shots stage with cine-direction, and record each result in `stages.shots.note` when a rule is broken on purpose (`S01: stakes at 4 s kept because ...`).

- **0-3 s:** the first shot shows a character AND something at risk, or poses the big question visually. No titles, logos or establishing shots before it.
- **Cold open:** if the story's strongest question comes later, open on that moment (a flash-forward of 1-3 s) and cut back. Mark the shot `"hook": "cold open: <what>"`.
- **Every 5-10 s:** a new visual or story beat (cut, reveal, sound cue). In a 60 s short, no flat stretch longer than 10 s.
- **Head fake:** in the last third, at least 5 s before the end, so the twist has room to land.
- **Last 2 s:** the rehook: an image or line that reopens the question or starts the next one. For a series or reel set, it points to the next episode.

`shots.json` already has `hook` and `action_from_frame_1` fields: use them for the first shot, and name the rehook in the last shot's `description`. In a reel set the same holds for the first shot of EVERY part (`action_from_frame_1: true` or `camera.move.moving_at_start: true`); a part that breaks it on purpose gets a `part N: ... kept because ...` line in `stages.shots.note`.

## Output for the gate

At the plot gate, studio shows one line per step (✅ / ⚠ with the fix) plus the cascade gaps, next to the plot-doctor counts. With reels it also shows, per part, the muted line and each rehook beside the next part's big question (the output of `plot_lint.mjs`). At the final-cut gate it shows the first-second gate of every part (from `qc_final.mjs --summary`).
