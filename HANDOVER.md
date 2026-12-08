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

Approved, still to build — **in this order** (`npx openspec list`):

| # | Change | Can run in the cloud? |
|---|---|---|
| 3 | complete-story-and-screenplay | Done — archived and pushed (see git log). |
| 4 | complete-preproduction | Done — archived and pushed (see git log). |
| 5 | complete-shot-direction-and-rendering | Done — archived and pushed (see git log). |
| 6 | complete-audio-and-edit | Built and verified in the cloud, **not archived**: 3 tasks need the maintainer — 4.1 live `list_voices` with `studio-tts` approved, 4.2 `diff -r` against the laptop origin of `mcp/gemini-tts`, 4.10 Freesound OAuth code exchange. Record them in its `verification.md`, then archive and merge. |
| 7 | validate-blender-live-path | **No** — needs the maintainer's live Blender 5.3 + updated MCP add-on on the laptop. Skip. |
| 8 | milestone-1-short-film | **No** — needs live Blender, paid TTS approval and gate answers. Skip. |

The maintainer approved all of these on 2026-12-08, so build 4 → 6 without asking again; stop at 7.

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
- **MCP:** `.mcp.json` uses absolute Windows paths (`D:/claude-movie-studio/...`), so the `studio-tts` server will not start in a Linux container; the Blender MCP is laptop-only. Don't "fix" `.mcp.json` for the cloud — it is the laptop's working config.
- **WebGL in the container:** no GPU, so set `CAPTURE_FLAGS="--enable-unsafe-swiftshader"` for `tools/render.mjs`; `films/_smoke` draft clips are git-ignored, so render them (`node tools/render.mjs films/_smoke --draft --fallback --ignore-gate`: `_smoke` has no glbs and a pending director gate) before `manifest validate films/_smoke`, then `git checkout films/_smoke/production-manifest.json` (only `rendered_at` and `updated` change; clip hashes match).
- **Paths:** `films/_smoke/` is the test fixture film (no Blender; placeholder sets). Keep it passing: `node tools/manifest.mjs validate films/_smoke`.

## 4. Rules that normally come from the maintainer's global config (not in the repo)

- Never add `Co-Authored-By`, "Generated with Claude Code" or any AI attribution to commits or PRs.
- Never claim done/fixed without command output proving it; say what was not verified.
- Irreversible actions (force-push, deleting branches/history, publishing elsewhere) need the maintainer's explicit go-ahead. Normal pushes to `main` for archived changes are pre-approved until Milestone 1.
- Blender work only through the Blender MCP in the maintainer's live Blender — never headless `blender -b`, never shell Python touching bpy.
- Keep the main context lean: delegate heavy reading to subagents; decisions go to `MEMORY.md`, rules to `CLAUDE.md`.
- End each work session with: Result · Verified (and not verified) · Memory lines added · Next step.

## 5. When the maintainer is back

They need to: update the Blender MCP add-on (`uvx mcp-for-blender install-addon`, re-enable, Connect) for change 7; approve paid Gemini TTS use and answer the gates for change 8 (Milestone 1 = the MVP; after it, every change goes through a pull request).
