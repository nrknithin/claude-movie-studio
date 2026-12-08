# cinecode (vendored subset)

- Source: https://github.com/sarpstar/cinecode (author: Sarp Yildiz, MIT; see `LICENSE`)
- Commit: c8a3e7552699360a2b0142c9620882af2069eedb (pristine clone kept at `.upstream/cinecode`, git-ignored)
- Style recipes: lemo-opuscar by LemoLab, MIT (`styles/LICENSE-lemo-opuscar`)
- Modifications: NONE. Every file is a byte copy of upstream. Scripts moved from `scripts/` to the folder root
  (they find each other through their own folder, so `capture.mjs` and `animatic.py` still sit together).

## Kept

| File | Notes |
|---|---|
| `LICENSE`, `styles/LICENSE-lemo-opuscar` | licences |
| `capture.mjs` | zero-dep Node deterministic frame capture (headless Chrome, CDP) |
| `validate_shots.py` | stdlib only. Tolerates extra shot fields. Its optional `import words_check` is guarded by `except ImportError`, so the dash/"generated tell" check is simply skipped |
| `direction.py` | subcommands `measure` and `compare` are standalone (stdlib + ffmpeg). `board` needs `styles.py` (dropped) and fails with ImportError; do not use it |
| `animatic.py` | stdlib + ffmpeg + Chrome; only needs `capture.mjs` next to it. Writes a `.animatics.json` record next to its output (harmless) |
| `mix.py` | stdlib + ffmpeg. CAUTION: if a `STATE.md` exists in the plan's folder or up to two parents it demands `review/sound-audit.md` with an "events N · sounded M · silent by choice K" line before mixing (`audit_missing`). Either write that file or keep mix plans outside a folder tree with STATE.md |
| `master_audio.py` | stdlib + ffmpeg, standalone |
| `beat_grid.py` | stdlib + ffmpeg, standalone |
| `starter/` | `scene.html`, `camera.mjs`, `looks.mjs`, `type.mjs`, `index.html` (reference code; three.js via jsdelivr importmap three@0.186.1) |
| `templates/shots.example.json` | shots.json schema example |
| `references/{camera-moves,motion,looks,craft,finish,sound,characters}.md` | reference text; they mention `make.py`, `STATE.md`, `qc.py` and Turkish-first conventions that do not exist here: treat those as upstream context only |
| `styles/*.md`, `styles/index.json`, `styles/aliases.json` | 58 style recipes + index |

## Dropped

| File(s) | Why |
|---|---|
| `SKILL.md` frontmatter hooks, `hook.cjs`, `guard.py`, `usage.py`, `keys.py` | fire on every tool call and clash with the user's CLAUDE.md (decision in MEMORY.md) |
| `make.py`, `init_film.py`, `snapshot.py`, `handoff.py`, `brief.py`, `deal.py`, `dice.py`, `scene_check.py` | workflow driver tied to STATE.md / make.py conventions; replaced by this project's own skills |
| `styles.py`, `moves.py`, `formats.py`, `samples.py`, `fonts.py`, `type_*.py` | only needed by dropped workflow or by `direction.py board` |
| `asset_search.py`, `ref_video.py`, `footage_cut.py`, `lyrics_align.py`, `captions.py`, `tts.py`, `voice_treat.py`, `sounds.py`, `qc.py`, `words_check.py` | not needed for the three.js render path (qc/words_check are candidates to add later) |
| other `references/*.md`, `docs/`, READMEs, `templates/` markdown + `quick/` | Turkish-first / make.py / STATE.md workflow text; available in `.upstream/cinecode` if needed |
