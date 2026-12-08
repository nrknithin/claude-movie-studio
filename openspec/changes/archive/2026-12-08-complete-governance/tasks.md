## 1. Repository hygiene

- [x] 1.1 Add the four ignore lines to `.gitignore` (draft MP4, mix.wav, dialogue WAVs, library WAVs).
- [x] 1.2 Add `FREESOUND_API_KEY=<token>` (commented as the optional alias) to `.env.example`.
- [x] 1.3 Write `tools/env_keys_check.mjs` (parses key names only from `.env` and `.env.example`, `# KEY=` counts, prints missing names, exit 0/1/2, never prints a value); add it to `CLAUDE.md` Commands.

## 2. User decisions

- [x] 2.1 Record in MEMORY.md `openspec` line: the user's global openspec 2.2.0 predates the studio and is left untouched; project scripts and skills always use the pinned local 2.3.0 (`npx openspec` / `npm run spec:*`).
- [x] 2.2 USER ACTION: confirm the "Upstream assumptions removed" spec correction (or choose instead to patch `vendor/escapement/lib/common.py:20` and record it in `vendor/escapement/UPSTREAM.md`).

## 3. Verify

- [x] 3.1 No global writes: `ls -la ~/.cinecode` → "No such file"; the full-film check (no new or changed files under `~/.claude` from the studio) is done in milestone-1-short-film.
- [x] 3.2 Telemetry off (regression): `node -p "require('./.claude/settings.json').env"` shows `OPENSPEC_TELEMETRY: '0'` and `DO_NOT_TRACK: '1'`.
- [x] 3.3 Ignored and templated: `git check-ignore .env` → prints `.env`; `node tools/env_keys_check.mjs` → exit 0 and prints no key value (output contains only key names or `ok`).
- [x] 3.4 Real env wins (regression): `GEMINI_API_KEY=testval node -e "import('./tools/lib/env.mjs').then(()=>console.log(process.env.GEMINI_API_KEY==='testval'))"` → `true`.
- [x] 3.5 Hooks absent: `grep -rlwE "hook\.cjs|guard\.py|DIRECTOR NOTE" --exclude-dir=.upstream --exclude-dir=node_modules --exclude-dir=.git .` → only `UPSTREAM.md` files, `openspec/**`, `CLAUDE.md`, `MEMORY.md`.
- [x] 3.6 Upstream machine path: `git -C .upstream/escapement show 02cf7a4:lib/common.py | diff - vendor/escapement/lib/common.py` → no output; `grep -n "experimentswithclaude" vendor/escapement/UPSTREAM.md` → match; `grep -n "HDRI_DIR\|BLENDER" vendor/escapement/studio_live.py` → shows the override before import/use.
- [x] 3.7 Ignored paths: `git check-ignore films/x/render/clips/draft/S01.mp4 films/x/export/a.glb films/_tts-out/a.wav films/x/out/x-draft.mp4 films/x/audio/mix.wav films/x/audio/dialogue/S01_01_mara.wav films/x/audio/library/rain.wav` → all seven printed; `git check-ignore films/x/audio/library/LICENSES.csv films/x/out/x-final.mp4` → exit 1 (tracked).
- [x] 3.8 `npm run spec:validate` → exit 0.
