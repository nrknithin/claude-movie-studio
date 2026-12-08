# Contributing

This repo is spec-driven with [OpenSpec](https://github.com/Fission-AI/OpenSpec) 2.3.0 (pinned; use `npx openspec` or `npm run spec:*`).

1. Propose: create `openspec/changes/<id>/` (`npx openspec new change <id>` or the `openspec-propose` skill) with `proposal.md`, `tasks.md` (ending in a `## N. Verify` group with one task per scenario) and spec deltas.
2. Validate: `npm run spec:validate` must exit 0.
3. Build the tasks. Record command, expected and actual output for each verify task in `verification.md`; tick a task only when it passes.
4. Archive the change into `openspec/specs/`.

Release flow:

- Until Milestone 1 (`milestone-1-short-film`) is archived, the maintainer commits and pushes each archived change to `main`.
- After Milestone 1, every change comes in as a pull request using the template in `.github/`.
- No AI attribution in commits or pull requests.
- Secrets live only in the git-ignored `.env`; never commit keys. Before pushing: `git ls-files | grep -E '(^|/)\.env$'` must print nothing and `git grep -nE 'AIza[0-9A-Za-z_-]{30,}'` must find nothing.
- Do not edit `vendor/` except as recorded in `vendor/*/UPSTREAM.md`; keep its LICENSE files.

Project rules are in `CLAUDE.md`; decisions in `MEMORY.md`.
