## Feasibility runs (2026-12-11, Linux cloud session: 4 cores, 16 GB, no GPU, software WebGL)

Test runs to find out what works on the cloud box before building anything. Scratch files only; nothing was committed from them.

| Check | Result |
|---|---|
| Malayalam captions | `Noto Sans Malayalam` Bold (OFL, 118 KB) from the Noto repository, burned in with the ffmpeg `ass` filter and `fontsdir`. Malayalam conjuncts shape correctly next to an English line. No Malayalam font is installed system-wide, so the font has to be bundled. |
| Gemini TTS | `list_voices` (free) returns 30 voices and 5 TTS models, including the default `gemini-3.8-flash-tts`. The list doesn't give languages. Google's documentation lists Malayalam among the supported languages, but a paid test was needed. |
| Paid test (user OK, 1 call) | `generate_speech` with `gemini-3.8-flash-tts`, voice Kore, the style "Say in Malayalam, teasing and relaxed…", text `ശൂന്യം. നിന്റെ പ്രേതം നാണക്കാരിയാണ്.` (Riya's last line). Saved a 24 kHz mono WAV of 8.96 s; `voice_post` brings it to −15.9 LUFS and −1.5 dBTP (in spec). **Open question:** 9 s is long for two short sentences. Silence detection finds five speech segments, so either the pacing is very slow or the model added speech (for example by reading the style text). The user has to listen and confirm before Malayalam is relied on. If it's wrong, the fix is to put the direction in the text instead of `style`, or to try `gemini-3.1-flash-tts-preview`. |
