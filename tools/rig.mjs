#!/usr/bin/env node
// rig.mjs - rig a character glb with one backend, rename its bones to the standard humanoid names and verify it.
// Usage: node tools/rig.mjs <in.glb> <out.glb> --backend manual|make-it-animatable|unirig [--json]
// Backends (each: get a rigged glb, rename bones (tools/lib/glb.mjs canonicalBone), write <out.glb>, run the rig check):
//   manual              <in.glb> is already rigged (supplied by the user, or the output of another rigger). Offline.
//   make-it-animatable  hosted rigger (Hugging Face Space, ZeroGPU; about 60 s of GPU quota per rig). Needs HF_TOKEN
//                       (repo .env or the environment's credential form); anonymous calls are refused (HTTP 429).
//                       Space: env MIA_SPACE (default jasongzy/Make-It-Animatable). Uploads the glb, calls /pipeline with the
//                       Space's own default settings and downloads the "Animatable Model" file. NETWORK + QUOTA: ask first.
//                       Env RIG_OFFLINE=1 refuses before any network call (npm run e2e sets it).
//   unirig              not run by this tool: UniRig needs a CUDA GPU with more than 8 GB. Run it on a machine that has
//                       one (see .claude/skills/character-build/SKILL.md), then pass its output through --backend manual.
// A failed rig never blocks the film (design decision 2): when the backend or the rig check fails, <out.glb> still gets
//   the unrigged or partly rigged model, so the player shows the character in a static pose, and the exit code is 1.
// Writes next to the output <out>.rig.json: { backend, status: ok|failed, problems[], renamed[[old,new]], bones, lip_sync }.
// Exit: 0 rigged and verified, 1 rig failed (static fallback written when the input is readable), 2 usage.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { readGlb, retargetBoneNames, rigReport, writeGlb } from './lib/glb.mjs';

const argv = process.argv.slice(2);
const BACKENDS = ['manual', 'make-it-animatable', 'unirig'];
const USAGE = `usage: node tools/rig.mjs <in.glb> <out.glb> --backend ${BACKENDS.join('|')} [--json]`;
const bi = argv.indexOf('--backend'), backend = bi >= 0 ? argv[bi + 1] : null;
const pos = argv.filter((a, i) => !a.startsWith('--') && argv[i - 1] !== '--backend');
if (pos.length !== 2 || !BACKENDS.includes(backend) || argv.some((a) => a.startsWith('--') && !['--backend', '--json'].includes(a))) { console.error(USAGE); process.exit(2); }
const [inFile, outFile] = pos.map((p) => resolve(p)), asJson = argv.includes('--json');
const say = (s) => { if (!asJson) console.log(s); };

// ---- hosted backend: Gradio HTTP API of the Space (upload -> call -> event stream -> download)
async function makeItAnimatable(file) {
  if (process.env.RIG_OFFLINE) throw new Error('make-it-animatable not called: RIG_OFFLINE is set (no network call)');
  await import('./lib/env.mjs');
  const token = process.env.HF_TOKEN;
  if (!token) throw new Error('make-it-animatable needs HF_TOKEN (add it to .env or the environment credential form; anonymous calls get HTTP 429)');
  const base = `https://${(process.env.MIA_SPACE || 'jasongzy/Make-It-Animatable').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.hf.space/gradio_api`;
  const auth = { Authorization: `Bearer ${token}` };
  const need = async (r, what) => { if (!r.ok) throw new Error(`${what}: HTTP ${r.status} ${(await r.text()).slice(0, 200)}`); return r; };
  const info = await (await need(await fetch(`${base}/info`, { headers: auth }), 'info')).json();
  const ep = info.named_endpoints?.['/pipeline'];
  if (!ep) throw new Error('the Space has no /pipeline endpoint (its API changed)');
  const form = new FormData();
  form.append('files', new Blob([readFileSync(file)]), basename(file));
  const [path] = await (await need(await fetch(`${base}/upload`, { method: 'POST', headers: auth, body: form }), 'upload')).json();
  const fileArg = { path, orig_name: basename(file), meta: { _type: 'gradio.FileData' } };
  let used = false;   // the first file parameter is the input model; everything else keeps the Space's default
  const data = ep.parameters.map((p) => { if (!used && p.component === 'Model3d') { used = true; return fileArg; } return p.parameter_default ?? null; });
  const { event_id: id } = await (await need(await fetch(`${base}/call/pipeline`, { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ data }) }), 'call')).json();
  const stream = await (await need(await fetch(`${base}/call/pipeline/${id}`, { headers: auth }), 'result')).text();
  const done = /event: complete\s*\ndata: (.*)/.exec(stream), failed = /event: error\s*\ndata: (.*)/.exec(stream);
  if (!done) throw new Error(`the Space reported: ${(failed?.[1] || stream).slice(0, 300)}`);
  const out = JSON.parse(done[1]).flat().filter((x) => x && typeof x === 'object' && x.url);
  const result = out.reverse().find((x) => /\.(glb|fbx)$/i.test(x.orig_name || x.path || x.url));
  if (!result) throw new Error('the Space returned no model file');
  if (!/\.glb$/i.test(result.orig_name || result.path || result.url)) throw new Error('the Space returned an FBX; convert it to glb (Blender) and use --backend manual');
  return Buffer.from(await (await need(await fetch(result.url, { headers: auth }), 'download')).arrayBuffer());
}

const rec = { backend, input: basename(inFile), output: basename(outFile), status: 'failed', problems: [], renamed: [], bones: [], lip_sync: 'none' };
let exit = 1;
try {
  mkdirSync(dirname(outFile), { recursive: true });
  let source = inFile;
  if (backend === 'unirig') rec.problems.push('unirig is not run by this tool: it needs a CUDA GPU with more than 8 GB; run it there and pass the result through --backend manual');
  else if (backend === 'make-it-animatable') {
    try { writeFileSync(outFile, await makeItAnimatable(inFile)); source = outFile; say('make-it-animatable: rigged model downloaded'); }
    catch (e) { rec.problems.push(String(e.message || e)); }
  }
  const { gltf, bin } = readGlb(source);
  rec.renamed = retargetBoneNames(gltf);
  writeGlb(outFile, gltf, bin);
  const rig = rigReport(gltf, bin);
  rec.bones = rig.bones; rec.lip_sync = rig.jaw ? 'jaw' : rig.mouth_open ? 'mouthOpen' : 'none';
  if (rec.problems.length) rec.problems.push(...(rig.ok ? [] : rig.problems.map((p) => `input: ${p}`)));
  else rec.problems.push(...rig.problems);
  if (!rec.problems.length) { rec.status = 'ok'; exit = 0; }
} catch (e) {
  rec.problems.push(`${basename(inFile)}: ${e.message}`);
  try { if (inFile !== outFile) copyFileSync(inFile, outFile); } catch { /* unreadable input: nothing to fall back to */ }
}
try { writeFileSync(outFile.replace(/\.glb$/i, '') + '.rig.json', JSON.stringify(rec, null, 2) + '\n'); } catch { /* output folder missing */ }
if (asJson) console.log(JSON.stringify(rec, null, 2));
else {
  if (rec.renamed.length) say(`renamed ${rec.renamed.length} bone(s): ${rec.renamed.slice(0, 4).map(([a, b]) => `${a} -> ${b}`).join(', ')}${rec.renamed.length > 4 ? ', ...' : ''}`);
  for (const p of rec.problems) say(`RIG ERROR  ${p}`);
  say(exit === 0 ? `RIG OK (${backend}): ${outFile} (${rec.bones.length} standard bones, lip sync: ${rec.lip_sync})`
    : `RIG FAILED (${backend}): ${outFile} holds the model without a usable rig; it will show in a static pose`);
}
process.exit(exit);
