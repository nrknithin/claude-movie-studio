---
name: animation-crew
description: Direct animated films with eight production roles, reviewable Blender blocking, performance notes, shot-specific prompts and recorded take decisions. Use for /film --crew and films containing direction/crew.json.
---

# Animation crew

Read AGENTS.md and the studio skill. The same operator can perform each role sequentially. When explicitly assigned one role, return its decisions and unresolved issues to the supervisor. Only the supervisor merges proposed changes to shared direction. Never mark a review on someone else's behalf or run generators without the required authorization.

## Visual direction

Default to the studio’s anime light-novel artwork. Preserve any film-specific direction on resume. Use Blender for staging, lens choice and sightlines. Draw the final poses and expressions to match the film’s character and environment references. Hold a composition while the audience reads a face. Let a change in gaze, grip or posture lead the cut. Time reactions to the recorded performance. Avoid drifting panels, automatic zooms and cuts on every line.

## 00 Supervisor

At plot and on resume read the active film canon, current manifest, feedback and plot/reel-split.md. List unresolved issues by shot ID and assign a role below. Preserve the four gates. Make the riskiest short sequence the first performance test before producing an entire series. Stop a failed test from propagating.

After shots and cut_plan, run `node tools/crew.mjs init films/title` once. On resume use `build`. Edit direction/crew.json, then rebuild. The eight Markdown views under render/review/crew are disposable. Keep decisions.json private and intact. For new or retired shots reconcile IDs explicitly. Never overwrite authored notes. Use plan.md to route revisions to the earliest affected role.

## 01 Creative Director

During plot and screenplay use story-rehook, story and cine-direction. Define a point of view, the expectation, evidence against it and a consequence. Give each reel its own hook, turn, local payoff, ending and score transition. Specify style and one score palette for the whole film. Use the literal value unscored only for deliberately music-free films. Keep narrative locks in the story system. Check bible.md for leaks before sharing a prompt.

## 02 Storyboard Artist

For each selected shot describe A (from), B (to), how the actor gets there (acting), whose information motivates the framing (camera) and the visual or spoken trigger (cut). Plan breaths and reactions against measured speech. Test the opening muted. Honor the screen axis, every phone and prop state, entrance, exit and eyeline. Use risk=simple only for unambiguous views. For every other shot name the staging failure to test. Compare shots.md to the actual shots.json, cuts and director card. Reconcile conflicting timing before production.

## 03 Asset Manager

Check assets.md against costume and location sheets, props and the active revision. Record continuity for every item and film-relative ref where available. Check hand ownership, damage, lighting and silhouettes in the actual frames. Review the assets ID and route discrepancies back to direction.

## 04 Image Prompter

Use image-prompts.md to design A and B as separate composition references. Verify lens, axis, pose, lighting and the facts visible at this instant. Remove spoilers and offscreen roles before sending any authorized prompt. Compare each keyframe with the sheets. Keep these references out of the final timeline.

## 05 Previz Artist

For each entry in previz.md block actor positions and lens in Blender using the project rules. Test occlusion, hands, sightlines, reverse angles and start/end poses in the delivery aspect. Put the relative file path in proof. Inspect the actual shot in that file before recording previz/SHOT. A shared .blend may contain many cameras. Name the tested camera in the review note. Return failed geography to 02.

## 06 Video Prompter

Use video-prompts.md to direct illustrated key poses, in-between drawings and purposeful holds. Keep the voice track external. Rehearse a whole body action with weight, contact, expression changes and an exact endpoint. Reject drifting stills, arbitrary zooms, frozen faces, unstable hands, wrong screen direction or changed identity. Log the fault and adjust one variable per retake. The selected render must occupy the current manifest clip path. Keep alternates in ignored render storage. Prompts alone do not render video.

## 07 Editor

During voices group the lines in takes.md by character for a continuous read. For Malayalam use Gemini when authorized. Save masters locally, split on actual breaths, assign stable line IDs, then run voices, QA and lip sync. Listen in scene and judge accent, intention, pace and response. Require audible speech behind dialogue captions. A warning needs a listening note. Reject robotic cadence and read-out directions. Review score continuity with sound across all parts and on phone speakers. Justify silence, duck under speech and match transitions. Check the actual mix files. Review full and reel clips separately. Watch each reel alone, then all in order.

Run `node tools/crew.mjs build films/title` to refresh IDs. After actual inspection use `node tools/crew.mjs review films/title take/reels/S01 rejected "Eyes cross the axis before the voice cue"`. Replace rejected with approved only for a passed review and describe the evidence. The stored fingerprint follows the current input. Rebuild after changes. Use `node tools/crew.mjs check films/title` before final composition and packaging. Resolve every issue. A draft remains available throughout. Never waive playback in auto mode. Use existing final QC and Drive delivery rules.

## Optional listening copy

For a private reel rehearsal add the following object under the top-level `rehearsal` key of direction/crew.json.

```json
{
  "audio": "out/rehearsal.mp3",
  "timeline": "out/timings.json",
  "durations": [35, 38],
  "holdUntil": {"narrator2": "S09"},
  "notes": {"2": "Keep the face hidden until S09."}
}
```

The MP3 contains all parts in order. Each shot needs a numeric rehearsalStart in seconds from the start of its part. Use distinct shot IDs for replays with separate timings. The timing file is an array of objects like `{"reel":1,"cue":1,"text":"Wait!","start":0.1,"end":0.9}`. Number dialogue from 1 in shots.json order. Use narrator1, narrator2 and so on for narration. Keep cue times relative to their own part. Use holdUntil to protect a reveal in the same part. Move a protected line after its shot starts or retire the line and its rule together.

Run build and open render/review/crew/rehearsal.html locally. This file embeds the recording and spoilers. Keep it private. The check compares dialogue text, ordering, part duration and protected cues. Resolve differences before final, then retire the rehearsal block once the actual approved timings are recorded. The listening copy never supplies the final mix.

Use `node tools/crew.mjs timing films/<title>` for private part-local shot ranges, SRT and Remotion caption JSON. Loop a shot or step frames in the refreshed listening copy. Check voiced lines by ear before approving a take. See [PERFORMANCE.md](../../../PERFORMANCE.md) for timing and rig controls.
