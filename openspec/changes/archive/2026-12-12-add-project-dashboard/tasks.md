## 1. Build

- [x] 1.1 Write `tools/dashboard.mjs` (summary table, per-project tabs, Markdown/Fountain/CSV/JSON rendering, media players, `--films --out --only --json`).
- [x] 1.2 Register it: `tools/workflow.json` support tool, `workflow_check` accepts studio-named support tools, studio SKILL End of run, `package.json` script, `.gitignore`.
- [x] 1.3 e2e: dashboard steps on the finished film.
- [x] 1.4 Docs: CLAUDE.md Commands, README Tools and Usage.

## 2. Verify

- [x] 2.1 `npm run e2e` exits 0 with the dashboard steps.
- [x] 2.2 `node tools/workflow_check.mjs` exits 0.
- [x] 2.3 Page on all local projects opens in Chromium with no console errors; every tab renders (screenshots).
- [x] 2.4 Story-only project (`films/_lint`) shows plot `in_progress` and its story.
- [x] 2.5 Usage error exits 2; no projects exits 1.
- [x] 2.6 `npm run spec:validate` passes.
