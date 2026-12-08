# Verification — complete-governance

| Task | Command | Expected | Actual key line | Result |
|---|---|---|---|---|
| 3.1 | `ls -la ~/.cinecode` | No such file | `ls: cannot access '~/.cinecode': No such file or directory` (full-film check deferred to milestone-1-short-film) | PASS |
| 3.2 | `node -p "require('./.claude/settings.json').env"` | OPENSPEC_TELEMETRY '0', DO_NOT_TRACK '1' | `{ OPENSPEC_TELEMETRY: '0', DO_NOT_TRACK: '1' }` | PASS |
| 3.3 | `git check-ignore .env`; `node tools/env_keys_check.mjs` | `.env`; exit 0, names or `ok` only | `.env`; `ok`, exit 0 (key names only parsed; fixture test with missing key printed name `C` only, exit 1) | PASS |
| 3.4 | `GEMINI_API_KEY=testval node -e "import('./tools/lib/env.mjs')..."` | `true` | `true` | PASS |
| 3.5 | `grep -rlwE "hook\.cjs\|guard\.py\|DIRECTOR NOTE" --exclude-dir=.upstream --exclude-dir=node_modules --exclude-dir=.git .` | only UPSTREAM.md, openspec/**, CLAUDE.md, MEMORY.md | CLAUDE.md, MEMORY.md, openspec/changes/complete-governance/{specs/.../spec.md,tasks.md}, openspec/specs/project-governance/spec.md, vendor/cinecode/UPSTREAM.md, vendor/escapement/UPSTREAM.md | PASS |
| 3.6 | `git -C .upstream/escapement show 02cf7a4:lib/common.py \| diff - vendor/escapement/lib/common.py`; grep UPSTREAM.md; grep studio_live.py | no diff; match; override before use | diff exit 0 no output; UPSTREAM.md:16 matches; studio_live.py sets `$BLENDER` (l.54) before `import common as C` (l.66), patches `C.HDRI_DIR` (l.69) | PASS |
| 3.7 | `git check-ignore` seven paths; then LICENSES.csv + x-final.mp4 | seven printed; exit 1 | all seven printed (exit 0); tracked pair exit 1 | PASS |
| 3.8 | `npm run spec:validate` | exit 0 | `Totals: 21 passed, 0 failed (21 items)`, exit 0 | PASS |
