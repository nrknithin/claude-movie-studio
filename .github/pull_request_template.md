## Change

OpenSpec change: `openspec/changes/<id>/` (link or id)

## What and why

## Checklist

- [ ] `npm run spec:validate` passes (`openspec validate --all --strict --no-interactive`)
- [ ] Verify tasks are ticked with evidence in the change's `verification.md`
- [ ] Single-workflow rule: `node tools/workflow_check.mjs` and `npm run e2e` exit 0, and the e2e run exercises this change's new outputs
- [ ] No secrets: no `.env` tracked, no API keys or tokens in the diff; `.env.example` updated for new keys
- [ ] No AI attribution in commits or this description
- [ ] `NOTICE.md` updated if a third-party component was added
