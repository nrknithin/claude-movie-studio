// Wrap raw 16-bit little-endian PCM (Gemini TTS output) in a WAV container.
export function pcmToWav(pcm, sampleRate = 24000, channels = 1, bits = 16) {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVE", 8);
  h.write("fmt ", 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20);
  h.writeUInt16LE(channels, 22); h.writeUInt32LE(sampleRate, 24);
  h.writeUInt32LE((sampleRate * channels * bits) / 8, 28);
  h.writeUInt16LE((channels * bits) / 8, 32); h.writeUInt16LE(bits, 34);
  h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

// Gemini returns either a finished WAV (3.x: audio/wav) or raw PCM (2.x: audio/L16;codec=pcm;rate=24000).
// Keep a WAV as-is; wrap raw PCM using the rate/bit depth from its MIME type.
export function toWav(buf, mimeType = "") {
  if (/wav/i.test(mimeType) || buf.toString("ascii", 0, 4) === "RIFF") return buf;
  const rate = Number(mimeType.match(/rate=(\d+)/)?.[1]) || 24000;
  const bits = Number(mimeType.match(/audio\/L(\d+)/i)?.[1]) || 16;
  const channels = Number(mimeType.match(/channels=(\d+)/)?.[1]) || 1;
  return pcmToWav(buf, rate, channels, bits);
}
