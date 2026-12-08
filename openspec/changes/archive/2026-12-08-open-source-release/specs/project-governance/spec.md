## ADDED Requirements

### Requirement: Open-source licensing
The repo SHALL be published under the MIT licence: `LICENSE` SHALL hold the MIT text with the line `Copyright (c) 2026 nrknithin`, and `package.json` SHALL declare `"license": "MIT"` and keep `"private": true`. NOTICE.md SHALL list every third-party component with its licence, and every vendored upstream SHALL keep its own LICENSE file.

#### Scenario: Licence files
- **WHEN** `LICENSE` and `package.json` are read
- **THEN** `LICENSE` starts with `MIT License` and contains `Copyright (c) 2026 nrknithin`
- **AND** `package.json` has `license` `MIT` and `private` `true`

#### Scenario: Notice complete
- **WHEN** NOTICE.md is read
- **THEN** it has a row with a licence for cinecode, escapement, three.js, the story pack, gemini-tts, `@modelcontextprotocol/sdk`, `zod` and OpenSpec
- **AND** it contains neither "Do not publish" nor "Private repository"

#### Scenario: Vendored licences kept
- **WHEN** `vendor/cinecode/` and `vendor/escapement/` are listed
- **THEN** each still contains its upstream `LICENSE`

### Requirement: Release workflow
Until the change `milestone-1-short-film` is archived, each archived change SHALL be committed and pushed to `main`; afterwards every change SHALL reach `main` through a pull request. Commits and pull requests SHALL carry no AI attribution. A secret scan SHALL pass before every push: no `.env` file tracked and no API-key pattern in tracked files.

#### Scenario: Secret scan before push
- **WHEN** the scan runs before a push
- **THEN** `git ls-files` lists no `.env` (only `.env.example`)
- **AND** `git grep` for Google API key patterns finds no match

#### Scenario: No AI attribution
- **WHEN** commit messages are listed with `git log --format=%B`
- **THEN** none contains `Co-Authored-By` or `Generated with`

#### Scenario: Rule documented
- **WHEN** CLAUDE.md is read
- **THEN** its hard rules state the release workflow (push to main until the MVP, pull requests after, no AI attribution, secret scan)

### Requirement: Repository presentation
README.md SHALL describe the project for outside readers with these sections: pitch, how it works (pipeline and review gates), skills (every skill in `.claude/skills`), tools (every `tools/*.mjs`), tech stack, layout, setup, usage, sound licensing, spec-driven development, status, credits and licence. The GitHub repository SHALL have a description and topics, and `.github/` SHALL hold issue and pull request templates.

#### Scenario: Skills and tools covered
- **WHEN** each directory name in `.claude/skills` and each file name in `tools/*.mjs` is searched for in README.md
- **THEN** every name is found

#### Scenario: Templates present
- **WHEN** `.github/` is listed
- **THEN** it contains `ISSUE_TEMPLATE/bug_report.md`, `ISSUE_TEMPLATE/feature_request.md` and `pull_request_template.md`

#### Scenario: Repository metadata
- **WHEN** `gh repo view nrknithin/claude-movie-studio --json description,repositoryTopics` runs
- **THEN** the description is non-empty and at least 8 topics are set

## REMOVED Requirements

### Requirement: Do not publish
**Reason**: The repository is public and MIT-licensed; the story skills and `mcp/gemini-tts` are the user's own code and carry the same licence.
**Migration**: Replaced by "Open-source licensing" and "Release workflow".
