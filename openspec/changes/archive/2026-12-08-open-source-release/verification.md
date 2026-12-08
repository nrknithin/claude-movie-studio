# Verification: open-source-release

Run 2026-12-08 from the repo root (Git Bash). 4.9 needs the GitHub description/topics, which the maintainer sets after approval, so it stays open.

| task | command | expected | actual key output | result |
|---|---|---|---|---|
| 4.1 | `head -1 LICENSE; grep -c "Copyright (c) 2026 nrknithin" LICENSE; node -p "..license+' '+..private"` | MIT License / 1 / MIT true | `MIT License`, `1`, `MIT true` | PASS |
| 4.2 | `grep -ciE "do not publish\|private repository" NOTICE.md`; `grep -ci <name>` for 8 names | 0; each name >= 1 | 0; cinecode 2, escapement 2, three.js 1, Story Skills 1, gemini-tts 2, modelcontextprotocol 1, zod 1, openspec 1 | PASS |
| 4.3 | `ls vendor/cinecode/LICENSE vendor/escapement/LICENSE` | both listed | both listed | PASS |
| 4.4 | `git ls-files \| grep -E '(^\|/)\.env$'`; `git grep -nE 'AIza[0-9A-Za-z_-]{30,}'`; same grep over untracked non-ignored files; `node tools/env_keys_check.mjs` | empty; rc 1 no hit; no hit; exit 0 | tracked-env rc=1 (empty); git grep rc=1; untracked scan no match; `ok` rc=0 | PASS |
| 4.5 | `git log --format=%B \| grep -ciE "co-authored-by\|generated with"` | 0 | 0 (existing commits only; the new commit must be checked again at push) | PASS |
| 4.6 | `grep -n "Release workflow" CLAUDE.md`; `grep -riE "do not publish\|never push this repo" CLAUDE.md README.md NOTICE.md mcp/gemini-tts/ORIGIN.md .claude/skills/studio` | rule found; no match | CLAUDE.md:30 found; grep rc=1 | PASS |
| 4.7 | loop over `.claude/skills/*` names and `tools/*.mjs` with `grep -qF` against README.md; list `## ` headings | no MISSING; sections present | no MISSING output (38 skills, 12 tools); 12 sections listed | PASS |
| 4.8 | `ls .github/ISSUE_TEMPLATE/bug_report.md .github/ISSUE_TEMPLATE/feature_request.md .github/pull_request_template.md` | all listed | all listed | PASS |
| 4.9 | `gh repo view ... --json description,repositoryTopics` | description, >= 8 topics | not run (needs maintainer step) | OPEN |
| 4.10 | `npx openspec validate --all --strict --no-interactive` | exit 0 | `Totals: 20 passed, 0 failed (20 items)` rc=0 | PASS |

Not verified: that the MIT text is legally sufficient (standard text copied), GitHub rendering of the Mermaid diagram and badges, and every README claim about untested paths (live Blender).
| 4.9 | gh repo view --json description,repositoryTopics | description + 11 topics set | set by maintainer session 2026-12-08 | PASS |
