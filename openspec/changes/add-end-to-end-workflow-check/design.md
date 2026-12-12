## Decisions

1. **Contract format.** `tools/workflow.json` = `{ "stages": [ { "id": "plot", "skills": [...], "tools": [...], "reads": [...], "writes": [...], "deliverable": [...] } ] }`. Paths are relative to `films/<title>/`; manifest paths start with `manifest:` (for example `manifest:reviews.plot.status`). Globs are allowed (`render/clips/draft/*.mp4`). A path may carry `"when": "<flag>"` (for example `cuts:reels`), so optional features are checked only when they are switched on.
2. **What workflow_check proves.** It is static, so it catches dangling outputs, missing producers, and skills or tools the studio never calls. It cannot prove behaviour; e2e does that. Both are needed.
3. **Fixture.** `films/_e2e` is separate from `films/_smoke` (which the earlier changes' checks use) and is never edited by a run: e2e copies it to `$TMPDIR/e2e-<pid>` and deletes the copy on success (kept on failure, path printed).
4. **Gates in e2e.** e2e sets `reviews.*.status approved` with note `e2e` through `manifest.mjs set`, the same path `--auto` uses. It never sets the plot gate without a plot check present, mirroring the rule that `--auto` never skips plot.
5. **Mock audio guard.** `tts_mock` entries carry `mock: true`. `compose --final` exits 1 on any mock entry unless `--allow-mock`. The final MP4 of a real film can never contain tone placeholders.
6. **Interrupt and resume.** e2e starts `render.mjs --draft --workers 1`, kills it after the first clip lands, reruns it, and checks the log says `skip` for that shot. This is the same evidence Milestone 1 needs, automated.
