# Verification

## Studio

- `npm run test:performance` passed. Covers keyed holds and easing, Theatre numeric sample playback, stale tracks at render and release, changes to shot hashes, local capture access boundaries and caption interchange.
- `npm run test:crew` passed. Includes successful timing export, an early protected reveal and a premature replay in an earlier part.
- `npm run test:canon`, `npm run workflow:check` and `npm run spec:validate` passed.
- In an isolated fixture copy, `STUDIO_LOOPBACK=1 node tools/e2e.mjs --no-cuts --keep` passed all eight stages with a 22.79 s mock film, resume and two language versions. This run preceded the final frame-seeking, rest-weight and release-check refinements. The separate multi-cut suite remains outstanding before archive.
- Rendered a 48-frame tracked draft in Chromium with software WebGL. On a centered test character, comparing frame captures with and without the camera, expression and lip-sync produced distinct images. Revisiting the first sampled frame after jumping to another shot reproduced the original image.

## Private illustrated rehearsal

- The manifest validated. Timing export produced five sets of local frames, caption JSON and SRT. Verified 35 contiguous shot ranges within the parts, 52 cues and 4,128 frames at 24 fps. Checked subtitle content and times against the authored cues. Checked the durations of five split MP3s against the rehearsal.
- In Chromium at 375 px width, tested all shot boundaries, stepping forward and back, looping, part navigation and the live Malayalam caption. The proposed Part 4 sightline changes at frame 321. The protected narration starts at 15.92 s.
- No shot performance tracks were baked into the illustrated film. Its picture map still differs from the proposed 172 s audio. Voice performance, staging and final mix require review. No release status changed. The generated audio, listening page and interchange files remain outside Git.
