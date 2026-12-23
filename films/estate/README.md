# ആരാ അവിടെ? • Who’s There?

Private production workspace for **@1.kadha.sollattuma**. Working title. Owner-approved production copy, revision 2. Anagha believes Fathima and Sree are mimics because she has seen them dead. Keep this README, the loop map and the source archive out of audience-facing captions.

## Current crew rehearsal

Use `node tools/crew.mjs build films/estate` from the repo root. Open `render/review/crew/rehearsal.html` locally to hear the newer Gemini recordings alongside proposed direction. This is a private 172-second rehearsal with 39, 40, 31, 30 and 32 seconds per part. The 276-second cut map still supplies the original IDs and timing. The 203-second illustrated edit below is superseded. Do not deliver either picture edit.

The film is enrolled in crew review. See direction/crew.json for the new staging proposal and the five reel arcs. Start with R04B04–05. Test the three sightlines in Blender and retain one standing perspective for the double reveal. In the revised private rehearsal the sightline changes at 13.375 s, followed by Sree’s warning and narrator cue 6 at 15.92 s. Preserve this order in the picture edit. Use `node tools/crew.mjs timing films/estate` to regenerate the five part-local edit lists and subtitles. Review R05B02–06 from both sides of the almirah. Inspect the actual blocking in the shared Blender file before signing off. Preserve the revision 2 locks.

The private recordings in out/recut/cast are rehearsal sources. Map them to the approved shot windows and manifest dialogue entries, check acting and lip sync and review the mixes before selecting picture takes. The audio files alone confer no approval. Run `node tools/crew.mjs check films/estate` to audit open work.

## Earlier revision 2 review

Review the five independently edited parts under `out/recut`. Their durations are 44, 45, 36, 39 and 39 seconds. The storyboard still uses the original timing grid for shot identity. The .edl files specify the actual cut times. The later Anagha never sees the riders. Keep the exterior replay separate from her point of view. Riya alone sees both faces. Keep the strike from behind. The final match between the living friends and their remembered deaths motivates the attack.

Dialogue 14, 27 and 36 needs new Gemini recordings. No captions should appear for missing audio. Riya’s calls in part four reuse an existing take until replacements arrive. The part-four and part-five storyteller lines are pending. The original ZIP and 01-Writing are preserved sources. Use the current story, screenplay, beat table and OpenSpec snapshot for production.

## Earlier anime edition on Drive

The current Drive packages and the ignored local delivery folder contain the anime cut. The five parts run 56, 55, 54, 56 and 59 seconds at 720×1280 and 24 fps. The first three parts have storyteller narration. All five have Malayalam dialogue and captions. The mimic explanation in part 2, Riya’s identity question in part 3 and the call for help in part 4 are caption-only pending voice pickups. The approved preview sets the visual direction. Full-cut approval is outstanding.

## Rejected Blender review cuts

The five parts run 52, 55, 54, 56 and 59 seconds. Watch in order. The working files use six poses per second with four-frame holds in a 24 fps vertical master. The ink pass renders 540×960 and the encoder scales it to 1080×1920. The earlier audio contains a synthesized guide score and effects. The Malayalam dialogue appears as captions. No spoken performance or actor voice has been approved.

| Part | Draft | Writer's question |
|---|---|---|
| 1 | [ഇവിടെ നമ്മൾ മാത്രമാണോ?](out/estate-01-draft.mp4) | Does the empty room feel reassuring before the last line? |
| 2 | [അതിന് നിന്റെ മുഖമായിരിക്കും](out/estate-02-draft.mp4) | Does the mirror hold make you watch the wrong door? |
| 3 | [എന്നെ നോക്ക്](out/estate-03-draft.mp4) | Does the pleading change how you read the attack? |
| 4 | [കഴിഞ്ഞു](out/estate-04-draft.mp4) | Does the engine initially sound like help? |
| 5 | [ആരാ അവിടെ?](out/estate-05-draft.mp4) | Can you identify the earlier check and the two pieces of glass? |

## Sources and decisions

- The original archive is `Estate-House-Production.zip` from [Drive](https://drive.google.com/file/d/16Ayu0KAO4QhBg1YVu2jT4gBe67GlekoD/view). Its MD5 was `a8018c9b77afca2c623c9a90c67350d4`. Folders 01 through 04 preserve the supplied writing, cast, art and revision 08 plan. The shared `story-rehook` skill comes from folder 05.
- [Story](story.md) · [Screenplay](screenplay/estate.fountain) · [Breakdown](screenplay/breakdown.md) · [Reel plan](plot/reel-split.md) · [Reveal map](plot/reveal-map.md) · [Continuity](01-Writing/Continuity.txt).
- [Approval](openspec/changes/archive/1-estate-production/decision.json) · [Active rules](openspec/active.json) · [Director card](direction/director-card.md) · [Camera takes](direction/cameras.json) · [Blender project](blender/estate.blend).
- The ID `R04B03` means the third timed beat of part four. One Blender camera carries 91 takes across the 35 beats. Each marker gives the source beat and framing. If a take spans two beats, its marker belongs to the first one. Convert plan coordinates to Blender with `(x, -y, height)` relative to the finished floor.
- Approval covers story canon. Drafts need separate review. Use [the canon workflow](../../STORY.md) for revisions. Treat the five local videos as editorial previews. Do not post them automatically.

## Rebuilding the review

Use a fresh Linux cloud checkout with the repository dependencies from `npm ci`. The project-specific renderer uses Python 3.13 with `bpy==5.3.0` in a scratch virtual environment, plus a Python 3 environment with NumPy, SciPy and Pillow with RAQM, Noto Sans and Noto Sans Malayalam fonts, FFmpeg, ffprobe, and a C++17 compiler. The project has no paid API dependency.

```sh
cd films/estate
node production/review.mjs
BLENDER_PYTHON=/tmp/estate313/bin/python bash production/build.sh
```

The build rewrites the generated Blender file, camera markers, scratch frames, SRTs and local drafts. Preserve any hand-edited versions first. The review check verifies the approved references, source actions, scene IDs, dialogue scope, take order, durations and output streams. It records review dependencies in the manifest. A human still needs to judge expressions, costume fidelity, geography and contact animation.

The houses and actors are editable meshes with joint hierarchies. The ink shader in `production/ink.cpp` uses the positions, normals, depth and camera of those meshes. Blender's viewport will show the underlying models. The CPU pass applies edge lines, shadow bands and selective concealment. The native Blender path bypasses the studio's web player and GLB clip exporter. Rebuild through the script above for this edition.

## Finishing notes

The hair, costume embroidery, house dressing, road, mirror, bottle label and action poses are simplified. The phone charge, impact, handoffs and headlight sweep use insert shots or lighting cues. Check for sliding, hand intersections and prop visibility around the table. Match the final face and body animation to the Malayalam read-through before judging pacing. Keep the spoken cast consistent, replay the same recordings, leave Sreelakshmi silent at 16–24 seconds in part four, and finish part five on the scrape.

## Opening preview and riding continuity

Use the original cast artwork for the anime finish and the Blender scene for blocking and sightlines. Every driver and passenger wears a helmet with a fastened chin strap while riding, including the replay. Keep Riya in charcoal and Anagha in ivory. Check the helmets before rendering. Keep the single flash behind W9 and preserve the identity reveal.

The first five cuts were rejected. The approved 13-second preview uses a Malayalam storyteller leading into Anagha’s recorded warning. It expands the opening for review only. The approved screenplay timing remains unchanged. Keep all exported media outside Git.
