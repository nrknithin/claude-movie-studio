# Origin
Copied 2026-12-08 from the owner's local `gemini-tts-mcp` project (the repo owner's own server, now released under the repo's MIT licence).
Copied: src/{server,wav,test,install-desktop}.js, package.json, package-lock.json, README.md.
NOT copied: .env, tts-output/, node_modules/ (reinstalled with `npm ci`).
Unmodified. Registered project-scoped as `studio-tts` in ../../.mcp.json.

## API key
The key lives only in the repo-root `.env` (git-ignored; template `.env.example`). `.mcp.json` starts the server with `node --env-file-if-exists`, so it receives `GEMINI_API_KEY` from there. Never commit or print it.

## Warnings (server code is unmodified)
- `server.js --check` makes a PAID TTS call and prints the first/last 4 characters of the key. Do not use it.
- `src/install-desktop.js` edits the Claude Desktop config. Never run it.
