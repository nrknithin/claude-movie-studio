# Freesound mock fixtures

Used by `tools/freesound.mjs` when `FREESOUND_MOCK=1` (this folder) or `FREESOUND_MOCK=<dir>`: `search.json` (text search),
`<id>.json` (sound instance), `<id>.wav` (audio served for previews and downloads). No network, no key.

| id | licence | expected |
|---|---|---|
| 101 | CC0 1.0 | allowed |
| 102 | CC BY-NC 4.0 | rejected (non-commercial) |
| 103 | CC BY 4.0 (author with non-ASCII name) | allowed |

The audio files are generated test tones (0.5 s), not field recordings.
