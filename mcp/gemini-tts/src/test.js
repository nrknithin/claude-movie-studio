import assert from "node:assert";
import { pcmToWav, toWav } from "./wav.js";
const w = pcmToWav(Buffer.alloc(48000));
assert.equal(w.toString("ascii", 0, 4), "RIFF");
assert.equal(w.length, 44 + 48000);
assert.equal(w.readUInt32LE(24), 24000);
// Raw PCM (Gemini 2.x): rate comes from the MIME type.
const p = toWav(Buffer.alloc(1000), "audio/L16;codec=pcm;rate=44100");
assert.equal(p.length, 1044);
assert.equal(p.readUInt32LE(24), 44100);
assert.equal(toWav(Buffer.alloc(1000), "audio/L16;codec=pcm").readUInt32LE(24), 24000);
// Finished WAV (Gemini 3.x): returned unchanged, never double-wrapped.
assert.strictEqual(toWav(w, "audio/wav"), w);
assert.strictEqual(toWav(w, ""), w);
console.log("ok");
