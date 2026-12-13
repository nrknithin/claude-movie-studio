## 1. Tool

- [x] 1.1 `tools/publish_prep.mjs`: platform table, delivery encode (CRF 16, bt709, faststart) with post-encode checks (design 2-4).
- [x] 1.2 Cover pick by the deterministic rule, timestamp in `publish/publish.json` (design 5).
- [x] 1.3 Caption text with AI label, big question / rehook and credits; a used sound without credit text stops the run (design 6).
- [x] 1.4 Gates, mock/QA refusals, resume and `--force`, `--dry-run`, `--json`, merge on `--platforms`/`--parts` (design 8-9).

## 2. Workflow

- [x] 2.1 `tools/workflow.json` final stage (tool, writes, deliverables), `.gitignore`, studio skill text, CLAUDE.md, README, MEMORY, NOTICE.
- [x] 2.2 e2e block `add-publish-prep steps` on the fixture film.

## 3. Verify

- [x] 3.1 `node tools/workflow_check.mjs` exit 0 and `npm run spec:validate` exit 0.
- [x] 3.2 `node tools/e2e.mjs --no-cuts` exit 0 with the publish steps.
- [x] 3.3 Full `npm run e2e` (reels cut: three platforms x two parts, credit line of the reel music in the part caption). Left to the integrator; the same logic was run on a hand-made two-part film (see verification.md).
- [ ] 3.4 Maintainer: check the platform limits in design 2 and the AI-label wording of each platform, and look at a real cover and a real Instagram preview.
