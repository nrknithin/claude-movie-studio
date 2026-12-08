## Why

The repository is now public on GitHub under the MIT licence (user decision 2026-12-08). The governance spec still says "Do not publish", NOTICE.md, README.md and CLAUDE.md still call the repo private, the story skills and `mcp/gemini-tts` are described as unlicensed although they are the user's own code, and no LICENSE file exists. The README also does not document the skills, tools and stack for outside readers.

## What Changes

- **Open-source licensing** replaces "Do not publish": `LICENSE` (MIT, `Copyright (c) 2026 nrknithin`), `package.json` licence/repository/keywords (`private: true` stays to block an accidental `npm publish`), NOTICE.md lists every third-party component with its licence, vendored upstreams keep their licences.
- **Release workflow** (new): until Milestone 1 is archived each archived change is committed and pushed to `main`; afterwards every change goes through a pull request; no AI attribution; secret scan before every push.
- **Repository presentation** (new): full README (pipeline, every skill, every tool, stack, setup, usage, licensing, status, credits), GitHub description and topics, issue and pull request templates, short CONTRIBUTING.md.
- Wording fixes: "do not publish" and "private" removed from CLAUDE.md, README.md, NOTICE.md, `mcp/gemini-tts/ORIGIN.md`, the `studio` skill and `openspec/config.yaml`.

## Capabilities

### New Capabilities

### Modified Capabilities
- `project-governance`: "Do not publish" replaced by "Open-source licensing" (REMOVED + ADDED); "Release workflow" and "Repository presentation" ADDED.

## Impact

- Files: `LICENSE`, `package.json`, `NOTICE.md`, `README.md`, `CLAUDE.md`, `MEMORY.md`, `CONTRIBUTING.md`, `.github/*`, `mcp/gemini-tts/ORIGIN.md`, `.claude/skills/studio/SKILL.md`, `openspec/config.yaml`. No tool, render, vendor or main-spec code is touched.
- Risk: high (public release; a leaked key or wrong licence is not reversible). Full verification: secret scan, licence checks, strict spec validation.
- Not done by this change: setting the GitHub description/topics (done by the user with `gh` after approval) and the Purpose line of the `project-governance` spec, which still says "no publishing" (a later archive edit).
