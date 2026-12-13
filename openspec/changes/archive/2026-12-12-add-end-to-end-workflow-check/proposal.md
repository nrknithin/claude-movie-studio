## Why

The studio is meant to run as one workflow: `/film "<idea>"` goes from the idea to the final MP4 without a tool run by hand in between. Nothing checks this today. The full chain has never run end to end (Milestone 1 is still open), and a new skill can write a file that no later stage reads: the `story-loops` skill's `reel-split.md` is an example. Before more features land (reels, languages, characters, a second set builder), the repo needs a contract for what each stage reads and writes, plus one test that runs the whole chain and fails when a link is missing.

## What Changes

- **Stage I/O contract** `tools/workflow.json`: for each of the 8 stages, the skills and tools it runs, the files and manifest paths it reads, and those it writes.
- **`tools/workflow_check.mjs`** (static, no network): every input has a producer in the same or an earlier stage; every output is read by a later stage or is a declared deliverable; every skill and tool named in `.claude/skills/studio/SKILL.md` exists and appears in the contract, and the other way round. Exit 1 lists the broken links.
- **`tools/e2e.mjs`** (`npm run e2e`): builds the scratch film `films/_e2e-run` from the committed fixture `tools/fixtures/e2e/<stage>/` (a tiny story with the plot and screenplay already written, 3 shots; set glbs made by `tools/fixtures/make_fixture_glb.mjs`) and runs every tool stage in order: plot lint, fountain checks, scene plan, preproduction check, shot validators, render (draft, software WebGL), voices (mock), sound (`FREESOUND_MOCK=1`), mix, compose draft, final-cut approval, compose final. Then it interrupts a render, resumes it, and checks that finished shots were skipped. Exit 0 only when the manifest shows all 8 stages `done` and the final MP4 exists with the expected duration.
- **Voice mock** `tools/tts_mock.mjs`: writes a tone WAV per dialogue line and marks the entry `mock: true`. `compose --final` refuses mock audio unless `--allow-mock`, which only e2e passes.
- **Single-workflow rule** (project-governance): a change that adds a skill, tool or output also updates `workflow.json`. Before it is archived, `workflow_check` and `npm run e2e` must pass, and the change's own outputs must appear in the e2e run.
- The LLM-driven parts (story questions, writing, gates) can't run in a script. They are covered by a manual `/film --auto` checklist in `verification.md` for changes that touch them.

## Capabilities

### New Capabilities

### Modified Capabilities

- `project-governance`: adds the Single-workflow rule.
- `studio-orchestration`: adds the Stage I/O contract and the End-to-end test.

## Impact

- New: `tools/workflow.json`, `tools/workflow_check.mjs`, `tools/e2e.mjs`, `tools/tts_mock.mjs`, `tools/fixtures/e2e/` (text files only), `package.json` script `e2e`.
- `tools/compose.mjs`: refuses mock audio in `--final` without `--allow-mock`.
- Runs in the cloud (Linux, software WebGL) and on the laptop. No paid calls, no network.
- Scope gate: this adds tests, not a capability, so it can be built before Milestone 1 closes. It is built first, so that Milestone 1 and every later change are checked against it.
- Risk: low. The e2e run takes a few minutes on 2 cores (3 short draft shots).

Feasibility test runs: see `feasibility.md` in this change.
