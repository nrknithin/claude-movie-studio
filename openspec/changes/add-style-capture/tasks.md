## 1. Measurement

- [x] 1.1 `tools/lib/style.mjs`: cuts, pace, cuts on words, camera (core), caption band, grade, aggregation, look defaults (design 3-4).
- [x] 1.2 `tools/py/measure_style.py` + `tools/py/requirements-style.txt`: optical flow, grain, palette; venv via `STYLE_VENV` (design 5).
- [x] 1.3 `tools/capture_style.mjs`: capture, show, list, use, check, --setup-python, --selftest; analysis copies in `films/<t>/reference/` (git-ignored).

## 2. Workflow

- [x] 2.1 cine-direction skill and director-card template: Style row, look defaults, tempo and camera from the style; captions reported only.
- [x] 2.2 studio skill, `tools/workflow.json` (preproduction tool, `direction/style.json`, helper as support tool), `preproduction_check` style findings, `.gitignore`.
- [x] 2.3 CLAUDE.md commands, README tool table, MEMORY.md line, NOTICE.md credit (ideas only).

## 3. Verify

- [x] 3.1 Selftest on synthetic references, core path (cuts/min, ASL, luma, warmth, saturation, camera class, caption y, cuts on words).
- [x] 3.2 Selftest with the numpy/opencv venv (same assertions plus grain and palette).
- [x] 3.3 e2e preproduction block: selftest, core-only capture, `use --write`, `preproduction_check` fails without the Style row and passes with it.
- [ ] 3.4 Maintainer: capture a real style from 2-5 reels the maintainer provides, and confirm the caption line decision on a real Instagram preview.
