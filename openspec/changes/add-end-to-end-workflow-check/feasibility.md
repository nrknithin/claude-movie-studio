## Feasibility runs (2026-12-11, Linux cloud session: 4 cores, 16 GB, no GPU, software WebGL)

Test runs to find out what works on the cloud box before building anything. Scratch files only; nothing was committed from them.

| Check | Result |
|---|---|
| Render speed | Software WebGL draft at 540x960: about 6 fps on 4 cores. A 3-shot e2e fixture of about 6 s (144 frames) at draft size renders in under a minute, so `npm run e2e` stays within a few minutes. |
| Tools present | ffmpeg (with libass, ebur128), Chrome with SwiftShader, Playwright and Node 22 are all available in the cloud image. |
