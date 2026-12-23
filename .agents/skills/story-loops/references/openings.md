# Openings for fiction (shorts and reel parts)

How a part, a short or a cold open earns its first three seconds. Written for stories with characters and stakes, not for selling anything. Read it when you write a part's first shot, its `Opening line:`, or its optional opening variants.

## What the first second must do

1. **Move.** Something in the picture changes from frame 1: a person acts, a door swings, steam rises, the camera travels. A held title, a black frame or a locked-off still reads as "nothing yet", and the thumb moves on. The checks: `validate_shots_ext.mjs` (the first shot of every part needs `action_from_frame_1` or `camera.move.moving_at_start`) and, on the finished file, the first-second gate of `tools/qc_final.mjs` (frames at 0, 0.5, 1, 1.5 and 2 s; a black or still opening fails).
2. **Show a person and a problem.** By 3 s the viewer knows who this is about and what is wrong or about to go wrong. If the problem comes later, open on that later moment (a cold open of 1-3 s) and cut back.
3. **Make one question form.** Not two. The big question is one sentence ending in "?" and the viewer should be able to say it to themselves.

## The opening line

The first thing said or captioned in a part is short: 3 s or less, about seven words at the dialogue rate. It starts inside the situation. It never announces the part ("Part 3"), never recaps ("Previously..."), never greets. A viewer who has not seen part 2 must still be inside the scene.

Record it in `plot/reel-split.md` as `- Opening line: "<text>" (~2 s)`; without the estimate the lint counts 2.5 words a second.

## The muted test

Turn the sound off. Can a stranger still tell who is at risk, what from, and what the question is? The picture and the burned-in caption must carry it: an expression, a prop that is wrong, a caption, a cut that shows the thing. Dialogue and score are a bonus. Write what carries it as `- Muted: <the image or caption that shows the stakes and the question>`. Describe pictures and words on screen, not what is heard. The lint warns when the line leans on sound.

## Shapes that work for fiction

- **The wrong detail.** One thing in a familiar place is off (a kettle gone cold, a gate that should be locked). The viewer asks why before anyone speaks.
- **Mid-action.** Start in the middle of the movement and let the cut back give the context. A hand already on the latch beats a hand reaching for it.
- **The face and the sound it reacts to.** A close reaction to something off screen; the question is what.
- **The clock in frame.** A visible deadline (a battery, a light going out, footsteps) in the first shot gives urgency without a line.
- **The reframe.** For a later part: open on the image that changes what the last part's ending meant, then show the part's own stakes.

## Weak openings

- A long establishing shot of the place before any person is in it.
- A title or a logo card first.
- A character standing still while the first line explains the situation.
- Black, then a slow fade up.
- A recap of the last part before the new one starts.
- The answer to the last part's rehook given away in the first second.

## Opening variants (optional)

When two or three openings are plausible, write them all and pick one on the real frames. Each variant is a short list of shots; the rest of the part (the body) is shared and the variants all lead into it unchanged. In `plot/reel-split.md`:

```
- Opening shots: S01 | R02[0:96] | R03[0:48]
- Opening pick: a
- Shots: S02, R01[24:672]
```

Every variant plus the body must stay within 30-60 s, the first shot of every variant must move from frame 1, and none may be a shot of the body. `tools/cut_plan.mjs` plans the picked variant into the part; `render` makes a clip of every variant; `mix` and `compose` build only the picked one. To try another, change `Opening pick:`, run `cut_plan`, `mix --cut reels` and `compose --cut reels` again.
