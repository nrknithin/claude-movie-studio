# Directing a reaction

The studio has two independent paths. For an illustrated film, time the drawings to an audio rehearsal and export an edit list. For a rigged Three.js shot, bake a measured camera move or expression. Both use the film frame rate. Neither command approves a take.

## Illustrated rehearsal

After the shot breakdown, use `/film --crew` and the [crew rehearsal format](.agents/skills/animation-crew/SKILL.md#optional-listening-copy). For example, Riya can hold her grip for a beat, lift her gaze, then see the second face before the narrator explains it. Set the protected narrator cue's `holdUntil` to the shot where the audience first sees both faces.

```sh
node tools/crew.mjs build films/title
node tools/crew.mjs timing films/title
```

Open `render/review/crew/rehearsal.html` locally. Jump between shots, loop the current performance, or step one frame at a time while checking the Malayalam captions. Frame numbers start at zero in each part. The timing command writes three private files per part under the same directory.

| File | Editor use |
|---|---|
| `part1.edit.json` | Part-local shot boundaries, speaker, cue ID, replay flag and index into the caption array. Frames start at zero. End frames are exclusive. Audio offset is in milliseconds from the start of the full rehearsal. |
| `part1.captions.json` | Remotion Caption records in milliseconds with the original text. Null confidence and word timestamp indicate authored lines. |
| `part1.srt` | UTF-8 subtitles to import beside the corresponding part audio. |

The export refuses an early protected cue, missing dialogue or mismatched text. A difference between proposed duration and the previous picture edit remains a release blocker. Each export describes the submitted timings. Verify the actual recording by ear. Discard old exports after a failed check. Keep all rehearsal files private.

Run `npm run guides:remotion` to install the pinned Remotion markup and captions Markdown locally for Claude and Codex. Requires Python 3, internet access and a working `python3` command. Windows users can run `py -3 tools/install_remotion_guides.py`. The installer verifies the archive digest, skips scripts, refuses local conflicts and keeps the guides out of Git. The interchange files need no Remotion runtime or account.

## Rigged shot

Install the pinned npm dependencies with `npm ci`. Save the following example as `direction/performance.json` inside a film with a 48-frame S01 and a model entry named Mara. The model must have the exact morph target name. Start with camera-only tracks for staging.

```json
{
  "version": 1,
  "shots": {
    "S01": {
      "reason": "Stay with Mara as she hears her name. Move closer only after she recognises the voice.",
      "tracks": {
        "Mara.expr_afraid": [[0, 0, "hold"], [9, 0, "power2.out"], [18, 0.85]],
        "Camera.dolly": [[0, 0, "hold"], [19, 0, "sine.inOut"], [43, 0.12]]
      }
    }
  }
}
```

Each key contains a shot-local frame, a value and optional easing **to the following key**. The first and last values hold. The default is linear. Choose `hold`, `none`, `linear`, or one of `sine`, `power1` through `power4`, `expo`, `circ` with `.in`, `.out` or `.inOut`. Use only motivated moves. Positive camera offsets in metres are `truck` right, `lift` up and `dolly` forward relative to the existing shot camera. Copying the pose for every sample prevents drift across seeks. A character's `blink` or `expr_*` weight is absolute from 0 to 1, overriding the same named expression for that shot. The mouth still follows the recorded dialogue.

For a Theatre.js Studio export, put its project state in `direction/theatre.json`. Replace one curve with e.g. `"Camera.dolly": {"theatre":"Rig.z"}`. Use a keyed numeric property named z on the object Rig. The sheet name defaults to the shot ID and can be overridden with `"sheet":"Closeup"` next to `reason`. Key the sheet from zero seconds through the last frame. Theatre.js Core reads the exported data offline. The visual Theatre editor is separate.

```sh
node tools/performance.mjs bake films/title
node tools/performance.mjs check films/title
node tools/manifest.mjs sync films/title
node tools/render.mjs films/title --draft --shots S01
```

Bake explicitly updates the generated `performance` field of the affected shots in `direction/shots.json`. Keep the source curves. To remove all tracks, bake a version 1 plan with an empty shots object. Changed samples participate in shot hashes and require review. Rendering, crew review and final packaging check for stale tracks. The native Blender timeline stays independent. No rig or animation is inferred from a still image.

### Chromium in cloud workspaces

With Chromium that blocks local file pages, set `STUDIO_LOOPBACK=1` for character review, exposure checks or rendering. This starts a temporary server bound to 127.0.0.1 with a random URL prefix. It serves the player, Three.js, motion library and the current view's render inputs. The server ends with the command. No browser security settings need to change. On software WebGL use `CAPTURE_FLAGS=--enable-unsafe-swiftshader`.
