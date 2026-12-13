## Design

1. **One file, no build.** Plain Node ESM writing one HTML file with inline CSS and about ten lines of JS (tabs, open a project from the table, file filter). It opens from `file://`; no server, no framework, works offline.
2. **Read-only.** The tool only reads film folders. The page goes to `--out` (default `films/dashboard.html`, git-ignored). Durations come from `ffprobe`, as in `manifest.mjs report`.
3. **Readable formats.** A small Markdown renderer (front matter as a table, headings, lists, tables, quotes, code, emphasis, links), a Fountain renderer (title page, numbered scene headings, centred cues and dialogue, parentheticals, transitions, `[[notes]]` dimmed), CSV as a table, JSON pretty-printed. All text is HTML-escaped; only `http(s)` links become anchors.
4. **Media.** `<video>` and `<audio>` use paths relative to the page. Big folders (`render/frames`, `render/tmp`, `audio/library/_src`) are counted, not listed. Text files over 300 KB are linked, not inlined.
5. **Data sources.** Manifest first (stages, gates, scenes, sets, shots, audio, timeline, outputs); files second (story, registries, plot, screenplay, direction, continuity, credits). A project with only `story.md` shows its story and "plot in_progress".
6. **Workflow.** A support tool in `tools/workflow.json`, run by the studio at the end of every run. `workflow_check` now accepts a tool named in the studio skill when it is a support tool. e2e runs it on the finished e2e film and checks the data (8/8 done, next `complete`, final exists) and the page (final MP4 link, formatted screenplay).
