# Claude Movie Studio

Private, local Claude Code project that takes a film from idea to MP4. **Do not publish** (see NOTICE.md).

```
/film "a lighthouse keeper finds a letter from her future self"  [--auto] [--format short|micro|feature|tv-episode|tv-pilot]
/film --resume <title>
/film --from <stage> <title>   # plot|screenplay|preproduction|shots|voices|sound|edit|final
```

First film: a 30–60 s short (Milestone 1). `--auto` skips the screenplay, director and final_cut gates but never the plot gate.

## Stages (one ledger: `films/<title>/production-manifest.json`)

| # | Stage | What happens | Review |
|---|---|---|---|
| 1 | Plot | Questions → story bible (story skills) → **plot-doctor** checks holes & continuity | ⛳ plot |
| 2 | Screenplay | Fountain, scene by scene → `fountain_check` continuity | ⛳ screenplay |
| 3 | Pre-production | Sets, assets, characters, renderer per scene; director card (cinecode) | |
| 4 | Shots | `shots.json` → Blender sets via MCP (escapement builders) → `.glb` → per-shot clips (three.js); scene continuity enforced | ⛳ director |
| 5 | Voices | Dialogue via Gemini TTS (`studio-tts` MCP), one voice per character | |
| 6 | Sound | Ambience/SFX from Freesound (CC0/CC-BY only), music, mix to −14 LUFS | |
| 7 | Edit | Compose clips + audio + titles + transitions + auto end credits (ffmpeg; HyperFrames optional; compose auto-runs `tools/mix.mjs` when audio exists and the mix is stale) | ⛳ final cut |
| 8 | Final | `out/<title>-final.mp4` + `out/credits.txt` | |

## One-time setup

1. Blender 5.3 with the MCP add-on updated: `uvx mcp-for-blender install-addon`, re-enable the add-on, click Connect.
2. Copy `.env.example` → `.env` (git-ignored; ALL tokens live only there, loaded by `tools/lib/env.mjs` and, for the `studio-tts` MCP, by `node --env-file-if-exists` in `.mcp.json`) and fill in `GEMINI_API_KEY`, `FREESOUND_CLIENT_ID`, `FREESOUND_CLIENT_SECRET` (the secret doubles as the Freesound API key). Approve the `studio-tts` project MCP server when Claude Code asks.
3. For original-quality Freesound downloads run `node tools/freesound.mjs oauth`, authorize in the browser, then `node tools/freesound.mjs oauth --code <code>` (`FREESOUND_OAUTH_TOKEN` / `FREESOUND_REFRESH_TOKEN` are written into `.env`).
4. `npm install` at the repo root (three.js 0.186.1) and in `mcp/gemini-tts`.

## Tools

See `CLAUDE.md` → Commands. Everything is project-scoped; nothing is installed into `~/.claude`.
