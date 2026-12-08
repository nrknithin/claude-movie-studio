# Screenplay Writing Guidelines

Used when `story.md` has `medium: screenplay`. The unit is the sequence, written directly in Fountain to `screenplay/seq-NN-<slug>.fountain`. (Added for claude-movie-studio.)

## What goes on the page

- Present tense, always. "Mara crosses the deck", never "Mara crossed".
- Only what can be seen or heard. No thoughts, backstory, or "she remembers". Externalize interior life: an action, an object, a look, a line, a sound.
- Short action paragraphs (1-4 lines). One idea per paragraph; white space is pacing.
- Introduce each character in CAPS on first appearance with a one-line visual hook (age, bearing, one telling detail).
- Camera directions (CLOSE ON, ANGLE ON, POV) only when the shot is the story. The direction stage handles coverage later.
- Sound and music cues only when they carry meaning (a foghorn, silence).

## Sluglines

- Format: `INT. LOCATION - DAY` or `EXT. LOCATION - NIGHT`. Also `INT./EXT.` and `I/E`.
- LOCATION must match a name in `worldbuilding/locations/` exactly (same spelling, upper-cased). Sub-areas use a dash: `INT. HARBOR LIGHTHOUSE - LAMP ROOM - NIGHT` is accepted when the first part matches a location.
- Time: DAY, NIGHT, DAWN, DUSK, MORNING, EVENING, CONTINUOUS, LATER, MOMENTS LATER. Prefer DAY/NIGHT so the timeline stays checkable.
- A new slugline whenever place or time changes. Do not reuse a slugline for a different place.

## Dialogue

- Cue = the character's registry name, upper-cased, exactly (`MARA VOSS`, or the registry alias if one is listed). One name per character across the whole script.
- Extensions: `(V.O.)`, `(O.S.)`, `(O.C.)`, `(CONT'D)`, `(FILTERED)`. Cues with extensions still resolve to the base name.
- Parentheticals sparingly: only for delivery that is not obvious from the line, or who is addressed. Keep to a few words.
- Subtext: characters rarely say what they mean. Cut lines that explain the scene.

## Transitions

- `CUT TO:` is implied; leave it out. Use `SMASH CUT TO:`, `MATCH CUT TO:`, `DISSOLVE TO:`, `FADE OUT.` rarely and only when the edit is the point. Transitions end in `TO:` or are `FADE IN:` / `FADE OUT.`

## Length and timing

- About 1 page = 1 minute of screen time. The check tool estimates pages from lines (about 55 lines per page, Fountain-style) and seconds per scene from action lines, dialogue words, and slugline overhead.
- Targets: feature 100 pages, short 15, tv-episode 50, tv-pilot 60. Dialogue-heavy scenes run long per page; action-heavy run short.

## Fountain syntax reminders

- Title page keys at the top (`Title:`, `Credit:`, `Author:`), then a blank line. The assembler writes this from `story.md`.
- Force a scene heading with a leading `.`, action with `!`, character with `@`. Avoid unless needed.
- Notes `[[like this]]` and boneyard `/* ... */` are ignored by the checker for line counting.
- Sections `# Act One` and synopses `= text` may mark structure. The checker ignores them.
