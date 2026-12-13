# gemini-tts-mcp

Private stdio MCP server wrapping the Gemini API TTS models (what AI Studio's *Generate speech* uses).

- Tools: `generate_speech` (single or 2-speaker, style prompt, model choice, `temperature`), `list_voices` (voices + the TTS models your key can use, fetched live)
- Models: default `gemini-3.8-flash-tts`; also `gemini-3.8-flash-lite-tts`, `gemini-3.1-flash-tts-preview`, `gemini-2.5-pro-preview-tts`, `gemini-2.5-flash-preview-tts`. Any model id is accepted, so new releases work without a code change. Change the default with `GEMINI_TTS_MODEL`.
- Voices: any name. The 30 classic voices (Kore, Puck, …) work on every model; 3.x models add more (e.g. `Sami`). An unknown voice returns the API's error.
- Dialogue: the request format differs by model (2.5/3.1 take `Name: line` text, 3.8 tags each line with its speaker). The server picks one format and switches automatically if the API asks for the other.
- Output: WAV in `$TTS_OUTPUT_DIR` (default `./tts-output`). 3.x returns a finished WAV that is saved as-is; 2.x returns raw PCM that is wrapped using the sample rate it reports (24 kHz mono today).
- Self-test a specific model/voice: `node src/server.js --check "Hello" --model gemini-3.8-flash-lite-tts --voice Sami`
- Setup: `cd gemini-tts-mcp && npm install`
- API key: put `GEMINI_API_KEY=your_key` in `gemini-tts-mcp/.env` (git-ignored, loaded automatically), or have the MCP client pass it (env, `--api-key`, or an HTTP header). Precedence: `--api-key` > real env var > `.env`. Get one at https://aistudio.google.com/apikey.

```bash
claude mcp add gemini-tts -e GEMINI_API_KEY=YOUR_KEY -- node /abs/path/gemini-tts-mcp/src/server.js
```

Or in any client's MCP config:

```json
{ "mcpServers": { "gemini-tts": {
  "command": "node",
  "args": ["/abs/path/gemini-tts-mcp/src/server.js"],
  "env": { "GEMINI_API_KEY": "YOUR_KEY" }
} } }
```

`--api-key YOUR_KEY` as an argument also works.

### Claude Desktop (one command)

```bash
node src/install-desktop.js
```

Adds `gemini-tts` to Claude Desktop's config (regular and Microsoft Store installs on Windows, plus macOS/Linux), backs up the old file, and uses the absolute `node` path. Then quit Claude Desktop from the tray and reopen it. Self-test without any client: `node src/server.js --check "Hello"`.

### HTTP mode (key sent as a header)

Run the server over HTTP and let each client send its own key per request (the server stores nothing):

```bash
node gemini-tts-mcp/src/server.js --http=3333   # listens on 127.0.0.1:3333/mcp
```

```bash
claude mcp add --transport http gemini-tts http://127.0.0.1:3333/mcp --header "X-Gemini-Api-Key: YOUR_KEY"
```

`Authorization: Bearer YOUR_KEY` is accepted too; requests without a key get 401. Put it behind TLS if you expose it beyond localhost.

The repo's `.mcp.json` carries no key.

AI Studio's *Generate speech* uses).

- Tools: `generate_speech` (single or 2-speaker, style prompt, model choice), `list_voices`
- Output: 24 kHz mono WAV in `$TTS_OUTPUT_DIR` (default `./tts-output`)
- Setup: `cd gemini-tts-mcp && npm install`
- API key: put `GEMINI_API_KEY=your_key` in `gemini-tts-mcp/.env` (git-ignored, loaded automatically), or have the MCP client pass it (env, `--api-key`, or an HTTP header). Precedence: `--api-key` > real env var > `.env`. Get one at https://aistudio.google.com/apikey.

```bash
claude mcp add gemini-tts -e GEMINI_API_KEY=YOUR_KEY -- node /abs/path/gemini-tts-mcp/src/server.js
```

Or in any client's MCP config:

```json
{ "mcpServers": { "gemini-tts": {
  "command": "node",
  "args": ["/abs/path/gemini-tts-mcp/src/server.js"],
  "env": { "GEMINI_API_KEY": "YOUR_KEY" }
} } }
```

`--api-key YOUR_KEY` as an argument also works. The repo's `.mcp.json` carries no key; add yours via the command above (or `claude mcp add --scope local`).

AI Studio's *Generate speech* uses).

- Tools: `generate_speech` (single or 2-speaker, style prompt, model choice), `list_voices`
- Output: 24 kHz mono WAV in `$TTS_OUTPUT_DIR` (default `./tts-output`)
- Setup: `cd gemini-tts-mcp && npm install`, `export GEMINI_API_KEY=...` (https://aistudio.google.com/apikey)
- Register: project `.mcp.json` already points at it; or `claude mcp add gemini-tts -e GEMINI_API_KEY=$GEMINI_API_KEY -- node /abs/path/src/server.js`

AI Studio's web UI has no public API, so this calls the Gemini API directly (same models/voices).

## In this repo (studio-tts)

`.mcp.json` starts the server with `node mcp/gemini-tts/start.mjs`. It's the same command on every OS. The launcher:
- installs the dependencies on first run;
- loads the repo-root `.env` without overriding variables that are already set;
- defaults `TTS_OUTPUT_DIR` to `films/_tts-out`;
- starts `src/server.js`.
