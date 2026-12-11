## 1. Screenplay and voices

- [x] 1.0 With the user's OK: one paid Gemini TTS call for one Malayalam line; record the voice and the result in `feasibility.md`. (Done 2026-12-11; the user still has to listen, see feasibility.)
- [ ] 1.0b The user confirms the Malayalam test line sounds right; if not, try direction in the text or another model.

- [ ] 1.1 `--langs`; manifest `languages[]`; studio skill asks the language question in round 1.
- [ ] 1.2 Per-language fountain files with matching line ids; `fountain_check --lang`.
- [ ] 1.3 voices: per-language casting and folders; cost shown per language.

## 2. Mix and edit

- [ ] 2.1 `mix.mjs --lang`; shared music and effects.
- [ ] 2.2 `compose.mjs --lang`; captions per language; bundled Malayalam font (OFL) in NOTICE.md.

## 3. Verify

- [ ] 3.1 `npm run e2e` with `--langs en,ml`: two final MP4s, same picture (frame hash equal), different audio, Malayalam captions render (frame check against a reference).
- [ ] 3.2 A missing line id in the second language → `fountain_check --lang ml` exits 1 naming it.
