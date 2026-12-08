Conventions for checks: all commands run from the repo root; `npx openspec` is the pinned local 2.3.0 with `OPENSPEC_TELEMETRY=0 DO_NOT_TRACK=1`.

## 1. Licence and notices

- [x] 1.1 Create `LICENSE` (standard MIT text, `Copyright (c) 2026 nrknithin`).
- [x] 1.2 `package.json`: `license` MIT, `repository`, `description`, `keywords`; keep `private: true` (blocks accidental `npm publish`).
- [x] 1.3 NOTICE.md: remove the private/do-not-publish banner; story pack and gemini-tts rows become the user's own work under MIT; add OpenSpec row; keep the other rows and the sound-assets note.
- [x] 1.4 Remove "do not publish"/"private" wording from `mcp/gemini-tts/ORIGIN.md`, `.claude/skills/studio/SKILL.md`, `openspec/config.yaml`, MEMORY.md (if any).

## 2. Workflow rule

- [x] 2.1 CLAUDE.md: replace the "Do not publish" hard rule with the release workflow rule.

## 3. Presentation

- [x] 3.1 Rewrite README.md (all required sections; every command, flag and path checked against the tool headers).
- [x] 3.2 Add `.github/ISSUE_TEMPLATE/bug_report.md`, `feature_request.md`, `.github/pull_request_template.md` and a short `CONTRIBUTING.md`.

## 4. Verify

- [x] 4.1 Licence files: `head -3 LICENSE; grep -c "Copyright (c) 2026 nrknithin" LICENSE; node -p "const p=require('./package.json');p.license+' '+p.private"` → `MIT License`, `1`, `MIT true`.
- [x] 4.2 Notice complete: `grep -ciE "do not publish|private repository" NOTICE.md` → `0`; `grep -ciE "cinecode|escapement|three.js|story|gemini-tts|modelcontextprotocol|zod|openspec" NOTICE.md` ≥ 8 rows; each of the eight names found by `grep -ci`.
- [x] 4.3 Vendored licences kept: `ls vendor/cinecode/LICENSE vendor/escapement/LICENSE` → both listed.
- [x] 4.4 Secret scan: `git ls-files | grep -E '(^|/)\.env$'` → empty; `git grep -nE 'AIza[0-9A-Za-z_-]{30,}'` → no hit, exit 1; `node tools/env_keys_check.mjs` → exit 0.
- [x] 4.5 No AI attribution: `git log --format=%B | grep -ciE "co-authored-by|generated with"` → `0`.
- [x] 4.6 Rule documented: `grep -n "Release workflow" CLAUDE.md` finds the hard rule; `grep -riE "do not publish|never push this repo" CLAUDE.md README.md NOTICE.md mcp/gemini-tts/ORIGIN.md .claude/skills/studio` → no match.
- [x] 4.7 README covers every skill and tool: a loop over `.claude/skills/*` directory names and `tools/*.mjs` file names with `grep -qF` against README.md prints no `MISSING`; required section headings present.
- [x] 4.8 Templates present: `ls .github/ISSUE_TEMPLATE/bug_report.md .github/ISSUE_TEMPLATE/feature_request.md .github/pull_request_template.md` → all listed.
- [x] 4.9 Repository metadata: after the maintainer sets them, `gh repo view nrknithin/claude-movie-studio --json description,repositoryTopics` → description non-empty, ≥ 8 topics (deferred to the push step).
- [x] 4.10 `npx openspec validate --all --strict --no-interactive` → exit 0.
