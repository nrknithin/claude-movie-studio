#!/usr/bin/env node
// Private MCP server: text -> speech via the Gemini API (same models as AI Studio "Generate speech").
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import http from "node:http";
import { z } from "zod";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { toWav } from "./wav.js";

let ENV_FILE = null, ENV_FOUND = false, ENV_FILE_KEY;
// Load gemini-tts-mcp/.env (KEY=VALUE lines) without overriding real env vars.
try {
  const envFile = ENV_FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", ".env");
  const text = (await fs.readFile(envFile, "utf8")).replace(/^\uFEFF/, "");
  ENV_FOUND = true;
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z_]\w*)\s*=\s*(.*?)\s*$/);
    if (!m || line.trim().startsWith("#")) continue;
    const val = m[2].replace(/^(['"])(.*)\1$/, "$2");
    if (m[1] === "GEMINI_API_KEY") ENV_FILE_KEY = val;
    if (process.env[m[1]] === undefined) process.env[m[1]] = val;
  }
} catch {}

const API = "https://generativelanguage.googleapis.com/v1beta/models";
// Known TTS models, newest first. Any model id is accepted, so new releases work without a code change;
// set GEMINI_TTS_MODEL to change the default. list_voices also asks the API which TTS models the key can use.
const KNOWN_MODELS = [
  "gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts", "gemini-3.1-flash-tts-preview",
  "gemini-2.5-pro-preview-tts", "gemini-2.5-flash-preview-tts",
];
const DEFAULT_MODEL = process.env.GEMINI_TTS_MODEL || KNOWN_MODELS[0];
// Classic voices work on every model; 3.x models add more (e.g. "Sami"). Any name is accepted and
// the API's own error is returned if a model doesn't know it.
const VOICES = [
  "Zephyr","Puck","Charon","Kore","Fenrir","Leda","Orus","Aoede","Callirrhoe","Autonoe",
  "Enceladus","Iapetus","Umbriel","Algieba","Despina","Erinome","Algenib","Rasalgethi",
  "Laomedeia","Achernar","Alnilam","Schedar","Gacrux","Pulcherrima","Achird","Zubenelgenubi",
  "Vindemiatrix","Sadachbia","Sadaltager","Sulafat",
];
const EXTRA_VOICES_3X = ["Sami"];
// First guess for dialogue format: 2.x/3.1 take one "Name: line" text, 3.8+ wants one part per line tagged with
// its speaker. synthesize() switches format if the API says the guess was wrong.
const usesTaggedDialogue = (model) => !/^(models\/)?gemini-(2\.|3\.[01]-)/.test(model);
// The key is supplied by the MCP client at registration time: `--api-key <key>` arg or GEMINI_API_KEY env.
function argValue(name) {
  const i = process.argv.indexOf(name);
  if (i >= 0) return process.argv[i + 1];
  const eq = process.argv.find((a) => a.startsWith(name + "="));
  return eq?.slice(name.length + 1);
}
const API_KEY = argValue("--api-key") || process.env.GEMINI_API_KEY;
const OUT_DIR = process.env.TTS_OUTPUT_DIR || path.resolve(process.cwd(), "tts-output");

const NO_KEY = "No Gemini API key configured. Add one in your MCP client config (env GEMINI_API_KEY or --api-key). Get one at https://aistudio.google.com/apikey.";

// Split "Name: line" text into one tagged part per line (lines without a known label continue the previous one).
function dialogueParts(text, speakers) {
  const names = speakers.map((s) => s.speaker);
  const parts = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const m = line.match(/^\s*([^:]+?)\s*:\s*(.*)$/);
    if (m && names.includes(m[1])) parts.push({ text: m[2], speechMetadata: { speaker: m[1] } });
    else if (parts.length) parts[parts.length - 1].text += "\n" + line;
    else throw new Error(`Dialogue must start with a speaker label (${names.map((n) => `'${n}: ...'`).join(" or ")}).`);
  }
  return parts;
}

async function synthesize({ key, text, voice = "Kore", speakers, model = DEFAULT_MODEL, style, temperature }) {
  if (!key) throw new Error(NO_KEY);
  model = model.replace(/^models\//, "");

  const plainParts = () => [{ text: style ? `${style}: ${text}` : text }];
  const taggedParts = () => {
    const parts = dialogueParts(text, speakers);
    // Tagged requests reject untagged parts and system instructions, so the direction rides on the first line.
    if (style) parts[0].text = `${style}: ${parts[0].text}`;
    return parts;
  };
  const speechConfig = speakers?.length
    ? { multiSpeakerVoiceConfig: { speakerVoiceConfigs: speakers.map((s) => ({
        speaker: s.speaker,
        voiceConfig: { prebuiltVoiceConfig: { voiceName: s.voice } },
      })) } }
    : { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } };
  const generationConfig = { responseModalities: ["AUDIO"], speechConfig };
  if (temperature !== undefined) generationConfig.temperature = temperature;

  const call = async (parts) => {
    const res = await fetch(`${API}/${model}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig }),
    });
    return { res, json: await res.json().catch(() => ({})) };
  };

  // Dialogue: models disagree on the format (2.5 and 3.1 take one "Name: line" text, 3.8 wants tagged parts).
  // Start with the likely one; if the API says it wants the other, retry once in that format.
  let tagged = !!speakers?.length && usesTaggedDialogue(model);
  let { res, json } = await call(tagged ? taggedParts() : plainParts());
  const msg = String(json?.error?.message || "");
  if (speakers?.length && res.status === 400 &&
      (tagged ? /speech metadata is not supported/i : /must specify speech_metadata/i).test(msg)) {
    tagged = !tagged;
    ({ res, json } = await call(tagged ? taggedParts() : plainParts()));
  }
  if (!res.ok) throw new Error(`Gemini API ${res.status} (${model}): ${json?.error?.message ?? res.statusText}`);
  const data = json?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData;
  if (!data?.data) {
    const reason = json?.candidates?.[0]?.finishReason;
    throw new Error(`Gemini (${model}) returned no audio${reason ? ` (finishReason ${reason}); retrying or a different model usually helps` : ""}: ` + JSON.stringify(json).slice(0, 300));
  }
  return toWav(Buffer.from(data.data, "base64"), data.mimeType);
}

// TTS models this key can use right now (falls back to the built-in list if the API can't be reached).
async function listTtsModels(key) {
  if (!key) return { models: KNOWN_MODELS, source: "built-in list (no key)" };
  try {
    const res = await fetch(`${API}?pageSize=1000`, { headers: { "x-goog-api-key": key } });
    const json = await res.json();
    const models = (json.models || [])
      .filter((m) => /tts/i.test(m.name) && m.supportedGenerationMethods?.includes("generateContent"))
      .map((m) => m.name.replace(/^models\//, ""));
    if (models.length) return { models, source: "live from the Gemini API" };
  } catch {}
  return { models: KNOWN_MODELS, source: "built-in list (API unreachable)" };
}

function wavInfo(wav) {
  const rate = wav.readUInt32LE(24), ch = wav.readUInt16LE(22);
  return `${Math.round(rate / 1000)} kHz ${ch === 1 ? "mono" : `${ch}-channel`} WAV`;
}

function buildServer(getKey) {
const server = new McpServer({ name: "gemini-tts", version: "0.1.0" });

server.tool(
  "list_voices",
  "List Gemini TTS voices and the TTS models this API key can use (model list is fetched live).",
  {},
  async () => {
    const { models, source } = await listTtsModels(getKey());
    return { content: [{ type: "text", text: JSON.stringify({
      default_model: DEFAULT_MODEL,
      models, models_source: source,
      voices_all_models: VOICES,
      voices_3x_extra: EXTRA_VOICES_3X,
      note: "Any model id or voice name can be passed; unknown ones return the API's error.",
    }, null, 2) }] };
  },
);

server.tool(
  "generate_speech",
  "Convert text to speech with Gemini TTS and save a WAV file. Supports a single voice or multi-speaker dialogue (up to 2 speakers; label lines like 'Joe: ...').",
  {
    text: z.string().min(1).describe("Text to speak. For multi-speaker, write lines as 'SpeakerName: line'."),
    voice: z.string().min(1).default("Kore")
      .describe(`Voice for single-speaker output. Works everywhere: ${VOICES.join(", ")}. Gemini 3.x also has e.g. ${EXTRA_VOICES_3X.join(", ")}.`),
    speakers: z.array(z.object({ speaker: z.string(), voice: z.string().min(1) })).max(2).optional()
      .describe("Two speaker->voice mappings for dialogue; overrides `voice`."),
    style: z.string().optional().describe("Natural-language direction, e.g. 'Say cheerfully' or 'Whisper slowly'."),
    model: z.string().min(1).default(DEFAULT_MODEL)
      .describe(`Gemini TTS model id. Known: ${KNOWN_MODELS.join(", ")}. Newer ids work too (see list_voices).`),
    temperature: z.number().min(0).max(2).optional().describe("Sampling temperature (AI Studio uses 1). Omit for the API default."),
    filename: z.string().optional().describe("Output file name without extension."),
  },
  async ({ text, voice, speakers, style, model, temperature, filename }) => {
    try {
      const wav = await synthesize({ key: getKey(), text, voice, speakers, model, style, temperature });
      await fs.mkdir(OUT_DIR, { recursive: true });
      const name = (filename || `speech-${Date.now()}`).replace(/[^\w.-]/g, "_");
      const file = path.join(OUT_DIR, `${name}.wav`);
      await fs.writeFile(file, wav);
      return { content: [{ type: "text", text: `Saved ${file} (${wav.length} bytes, ${wavInfo(wav)}, ${model})` }] };
    } catch (e) {
      return { isError: true, content: [{ type: "text", text: String(e.message || e) }] };
    }
  },
);
return server;
}

if (process.argv.includes("--check")) {
  // Self-test: node src/server.js --check ["text to speak"]  (no MCP client needed)
  const text = process.argv.slice(process.argv.indexOf("--check") + 1).find((a) => !a.startsWith("--")) || "Hello from Gemini text to speech.";
  console.log(`node ${process.version} on ${process.platform}`);
  console.log(`.env: ${ENV_FILE} -> ${ENV_FOUND ? "found" : "NOT FOUND"}`);
  const fp = (k) => (k ? `${k.length} chars, ${k.slice(0, 4)}...${k.slice(-4)}` : "none");
  const src = argValue("--api-key") ? "--api-key argument"
    : process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY === ENV_FILE_KEY ? ".env file"
    : process.env.GEMINI_API_KEY ? "WINDOWS/SHELL ENVIRONMENT VARIABLE (overrides .env)" : "nowhere";
  console.log(`key in use: ${fp(API_KEY)}  <- from ${src}`);
  console.log(`key in .env: ${fp(ENV_FILE_KEY)}`);
  if (ENV_FILE_KEY && API_KEY && ENV_FILE_KEY !== API_KEY)
    console.log("WARNING: the key in use differs from the key in .env. Remove the GEMINI_API_KEY environment variable (or --api-key arg) to use .env.");
  console.log(`output dir: ${OUT_DIR}`);
  try {
    const model = argValue("--model") || DEFAULT_MODEL;
    console.log(`model: ${model}`);
    const wav = await synthesize({ key: API_KEY, text, voice: argValue("--voice") || "Kore", model });
    await fs.mkdir(OUT_DIR, { recursive: true });
    const file = path.join(OUT_DIR, "check.wav");
    await fs.writeFile(file, wav);
    console.log(`OK: wrote ${file} (${wav.length} bytes, ${wavInfo(wav)}). Play it to confirm.`);
    process.exit(0);
  } catch (e) {
    console.log("FAILED:", e.message || e);
    process.exit(1);
  }
}

const httpPort = argValue("--http");
if (httpPort !== undefined || process.argv.includes("--http")) {
  // HTTP mode: the client sends its key per request in `X-Gemini-Api-Key` or `Authorization: Bearer <key>`.
  const port = Number(httpPort) || Number(process.env.PORT) || 3333;
  http.createServer(async (req, res) => {
    if (req.url?.split("?")[0] !== "/mcp") { res.writeHead(404).end(); return; }
    if (req.method !== "POST") { res.writeHead(405, { allow: "POST" }).end(); return; }
    const auth = req.headers["authorization"];
    const key = req.headers["x-gemini-api-key"] || (auth?.startsWith("Bearer ") ? auth.slice(7) : undefined);
    if (!key) { res.writeHead(401, { "content-type": "application/json" }).end(JSON.stringify({ error: "Missing X-Gemini-Api-Key header" })); return; }
    let raw = ""; for await (const c of req) raw += c;
    const server = buildServer(() => String(key));
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined }); // stateless
    res.on("close", () => { transport.close(); server.close(); });
    await server.connect(transport);
    await transport.handleRequest(req, res, raw ? JSON.parse(raw) : undefined);
  }).listen(port, "127.0.0.1", () => console.error(`gemini-tts MCP (HTTP) on http://127.0.0.1:${port}/mcp`));
} else {
  console.error(`gemini-tts MCP (stdio) started; key ${API_KEY ? "set" : "MISSING"}`);
  process.stdin.resume();
  await buildServer(() => API_KEY).connect(new StdioServerTransport());
}
