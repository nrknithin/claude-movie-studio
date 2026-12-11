## Feasibility runs (2026-12-11, Linux cloud session: 4 cores, 16 GB, no GPU, software WebGL)

Test runs to find out what works on the cloud box before building anything. Scratch files only; nothing was committed from them.

| Check | Result |
|---|---|
| Malayalam captions | `Noto Sans Malayalam` Bold (OFL, 118 KB) from the Noto repository, burned in with the ffmpeg `ass` filter and `fontsdir`. Malayalam conjuncts shape correctly next to an English line. No Malayalam font is installed system-wide, so the font has to be bundled. |
| Gemini TTS | `list_voices` (free) returns 30 voices and 5 TTS models, including the default `gemini-3.8-flash-tts`. The list doesn't give languages. Google's documentation lists Malayalam among the supported languages, but **a paid one-line test is still to do, after the user's OK**. |
