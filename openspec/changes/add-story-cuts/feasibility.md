## Feasibility runs (2026-12-11, Linux cloud session: 4 cores, 16 GB, no GPU, software WebGL)

Test runs to find out what works on the cloud box before building anything. Scratch files only; nothing was committed from them.

| Check | Result |
|---|---|
| 9:16 render | A copy of `films/_smoke` with `width 1080, height 1920` in `shots.json` renders through the unchanged `render.mjs` at 540x960 draft, so the player already takes its frame size from the shot list. The re-aim rule (subject in the centre third) is not built yet: in the test frame two characters and the prop fill the narrow frame. |
| Captions | ffmpeg here has libass with HarfBuzz, FriBiDi and fontconfig. An ASS style burned into the 9:16 clip renders cleanly in the bottom third. |
| Beat detection | `librosa 1.0.1` installs in a scratch venv (about 9 s per run including import). A 120 BPM test pulse was detected at 117 BPM with 14 beats: good enough for cutting on beats. Beats stay optional, because librosa needs Python. |
