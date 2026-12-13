# HANDOVER — continue in Claude Code on the web

Written 2026-12-08 when the maintainer left the laptop. Read this, then `MEMORY.md` (decisions), then `CLAUDE.md` (rules). Delete or update this file when the work it describes is done.

## 1. Where things stand

Pipeline (8 stages, 4 review gates) and all tooling exist; see `README.md`. Development is **spec-driven with OpenSpec**: `openspec/specs/` holds 12 capability specs (the source of truth); every change goes through `openspec/changes/<id>/` → validate → maintainer approval → build → verify → archive → commit + push.

Archived (built, verified against their scenarios, pushed):

| Change | Commit |
|---|---|
| complete-governance | 12b25b9 |
| harden-manifest-tooling | 12b25b9 |
| open-source-release | 12b25b9 |
| complete-studio-orchestration | 7ae3eda |
| complete-story-and-screenplay | cbf423c |
| complete-preproduction | e29fdf2 |
| complete-shot-direction-and-rendering | 3f11148 |

Still open — **in this order** (`npx openspec list`):

| # | Change | State |
|---|---|---|
| 6 | complete-audio-and-edit | Built, verified in the cloud and merged to `main` (PR #1, 79edd71); **not archived** (maintainer's choice, 2026-12-08): 28/31 tasks. Open, laptop only: 4.1 live `list_voices` with `studio-tts` approved; 4.2 `diff -r mcp/gemini-tts/src <laptop origin>/src`; 4.10 `node tools/freesound.mjs oauth` then `oauth --code <code>` in the browser. Record them in its `verification.md`, then `npx openspec archive complete-audio-and-edit -y`. |
| 7 | validate-blender-live-path | Group 1 static fixes (1.1–1.5) and the Blender-free verify tasks (3.10, 3.13–3.16) are done in the cloud (see its `verification.md`; 3.14 found and fixed a player bug: finished character/set clips showed their first pose instead of holding the last). Merged via PR #2 (5b90f54), not archived. 1.6 done: the `.claude/settings.json` deny rules are in (approved 2026-12-08). Open, laptop only: group 2 live session (update the MCP add-on with `uvx mcp-for-blender install-addon`, start Blender 5.3, Connect; run `references/live-test.md`); the LIVE verify tasks; record `shim-live-test: PASS …` in MEMORY.md. |
| 8 | milestone-1-short-film | Laptop only: needs live Blender, the maintainer's OK for paid Gemini TTS, and gate answers. |

## Next steps (when the maintainer is back at the laptop)

1. Change 6: run 4.1, 4.2, 4.10 → record in `verification.md` → archive → commit + push.
2. Change 7: check once that a headless Blender Bash call is refused (3.2); update the add-on, start Blender 5.3, connect the MCP; run the LIVE tasks; archive.
3. Change 8: Milestone 1 (approve paid TTS per use, answer the gates). After it is archived every change goes through a pull request.

The maintainer approved all of these on 2026-12-08. Changes 4–5 are archived; 6–8 wait on the laptop steps above.

## 2. How to work each change (same loop every time)

1. Read `openspec/changes/<id>/proposal.md`, `design.md` (if any), `tasks.md`, `specs/**`, and the affected baseline `openspec/specs/<cap>/spec.md`.
2. Implement tasks in order; tick `- [x]` as each is done.
3. Run every task in the final `## N. Verify` group exactly as written; record `task | command | expected | actual | PASS/FAIL` in `openspec/changes/<id>/verification.md`. Tick only on PASS; never fake; write scratch paths as `<scratch>/…` (public repo).
4. `npx openspec validate <id> --strict --no-interactive` → valid.
5. Independently re-run 2–3 of the verify commands, then `npx openspec archive <id> -y` and `npx openspec validate --all --strict --no-interactive`.
6. Secret scan, then commit and push to `main` (pre-MVP rule):
   ```bash
   git add -A
   git diff --cached --name-only | grep -E '(^|/)\.env$|\.env\.tmp$'          # must print nothing
   git grep --cached -nIE 'AIza[0-9A-Za-z_-]{30,}|ghp_[A-Za-z0-9]{30,}|sk-[A-Za-z0-9]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY-----'   # must print nothing
   git commit -m "<what the change delivers>"   # NO Co-Authored-By / "Generated with" lines
   git push origin main
   ```
7. Add any new cross-change decision to `MEMORY.md` (one line, keyed).

Always set `OPENSPEC_TELEMETRY=0 DO_NOT_TRACK=1` (the project `.claude/settings.json` does this for Claude Code sessions).

## 3. Cloud environment notes

- **Setup:** `npm install` (root: three.js 0.186.1 + OpenSpec 2.3.0, pinned) and `npm install` in `mcp/gemini-tts`. Node ≥ 22.20.
- **Binaries:** the render/compose/mix tools need `ffmpeg`/`ffprobe` and Google Chrome/Chromium (`CHROME_PATH` env var if not on a standard path). If the container lacks them, implement and unit-check what you can and mark render-dependent verify tasks FAIL with reason "needs ffmpeg/Chrome — rerun on laptop", don't archive that change.
- **Secrets:** there is no `.env` in git (by design). If a task truly needs keys, they must be set as environment variables in the cloud environment settings by the maintainer — never write them into files. `tools/lib/env.mjs` reads real env vars first. Without keys, use the mock paths (`FREESOUND_MOCK=<fixture dir>`), never real paid calls.
- **MCP:** `.mcp.json` runs `node mcp/gemini-tts/start.mjs` (relative path, same on Windows, macOS, Linux and cloud; since 2026-12-11). The launcher installs the server's dependencies on first run, loads the repo `.env` without overriding real environment variables (cloud keys win), defaults `TTS_OUTPUT_DIR` to `films/_tts-out` and starts `src/server.js`. In the cloud `GEMINI_API_KEY` comes from the environment's variables. The Blender MCP is laptop-only.
- **WebGL in the container:** no GPU, so set `CAPTURE_FLAGS="--enable-unsafe-swiftshader"` for `tools/render.mjs`; `films/_smoke` draft clips are git-ignored, so render them (`node tools/render.mjs films/_smoke --draft --fallback --ignore-gate`: `_smoke` has no glbs and a pending director gate) before `manifest validate films/_smoke`, then `git checkout films/_smoke/production-manifest.json` (only `rendered_at` and `updated` change; clip hashes match).
- **Paths:** `films/_smoke/` is the test fixture film (no Blender; placeholder sets). Keep it passing: `node tools/manifest.mjs validate films/_smoke`.

## 4. Rules that normally come from the maintainer's global config (not in the repo)

- Never add `Co-Authored-By`, "Generated with Claude Code" or any AI attribution to commits or PRs.
- Never claim done/fixed without command output proving it; say what was not verified.
- Irreversible actions (force-push, deleting branches/history, publishing elsewhere) need the maintainer's explicit go-ahead. Normal pushes to `main` for archived changes are pre-approved until Milestone 1.
- Blender work only through the Blender MCP in the maintainer's live Blender — never headless `blender -b`, never shell Python touching bpy. Cloud-only exception (user-approved 2026-12-11): in a Linux cloud session with no live Blender, the `bpy` Python module (PyPI `bpy==5.3.0`, same version as the laptop) may be installed in a scratchpad venv and run headless to import the shim and build/export sets; never on the laptop, never the `blender` binary, and the shim's `reset()`/`finish()`/`arg()`/`install_lock_fix()` ban still holds.
- Keep the main context lean: delegate heavy reading to subagents; decisions go to `MEMORY.md`, rules to `CLAUDE.md`.
- End each work session with: Result · Verified (and not verified) · Memory lines added · Next step.

## 5. When the maintainer is back

They need to: update the Blender MCP add-on (`uvx mcp-for-blender install-addon`, re-enable, Connect) for change 7; approve paid Gemini TTS use and answer the gates for change 8 (Milestone 1 = the MVP; after it, every change goes through a pull request).
