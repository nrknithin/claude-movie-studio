# Verification: add-project-dashboard

Run 2026-12-12 in a Linux cloud container (Node 22, ffmpeg 6.1.1, Playwright Chromium). Projects present: `_e2e-run` (finished e2e film, kept with `npm run e2e -- --keep`), `_smoke` (stages to shots), `_lint` (story only).

**Status: archived 2026-12-12.**

| task | command | expected | actual | result |
|---|---|---|---|---|
| 2.1 | `npm run e2e` | exit 0 with dashboard steps | `ok check dashboard exit 0`, `ok check dashboard --json exit 0`, `E2E PASS in 23 s … (17.42 s), resume skipped S01` | PASS |
| 2.2 | `node tools/workflow_check.mjs` | exit 0 | `8 stage(s), 18 skill(s), 18 stage tool(s)` `OK` | PASS |
| 2.3 | `node tools/dashboard.mjs`; Playwright opens the page, opens `_e2e-run`, clicks every tab, screenshots | no console errors; every tab renders; video plays | `dashboard: 3 project(s) -> films/dashboard.html`; `errors: []`; screenshots of the table and all 7 tabs checked (screenplay in screenplay layout with title page and numbered scenes; shots with time, camera, description, dialogue; dialogue and sound with players, licence, credit, source); final MP4 loads metadata in the page, duration 17.417 s | PASS |
| 2.4 | `node tools/dashboard.mjs --only _lint --json`; screenshot of its Story tab | plot `in_progress`, story shown | `"plot": "in_progress"`, others `todo`; story front matter table, body, characters (1), locations (1), beat table, plot check | PASS |
| 2.5 | `node tools/dashboard.mjs --bogus`; `--only nope` | exit 2; exit 1 | usage line, exit 2; `dashboard: no projects … matching nope`, exit 1 | PASS |
| 2.6 | `npm run spec:validate` | exit 0 | `Totals: 20 passed, 0 failed` | PASS |

Found while building: shot cameras are objects (`size`, `angle`, `lens_mm`, `move.line`), first shown as `[object Object]`; fixed. Root files were split into two folder groups in the Files tab; files are now sorted root first.
