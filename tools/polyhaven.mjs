#!/usr/bin/env node
// polyhaven.mjs - Poly Haven client (https://polyhaven.com, every asset CC0). Zero deps (Node fetch), no API key.
//   node tools/polyhaven.mjs search <hdris|textures|models> ["<words>"] [--n 10] [--json]
//   node tools/polyhaven.mjs fetch <hdri|texture|model> <id> --film films/<t> [--res 1k] [--set <slug>] [--json]
// search  lists assets whose id, name, tags or categories contain every word, most downloaded first.
// fetch   downloads into films/<t>/assets/library/polyhaven/ and records the asset in films/<t>/assets/library/LICENSES.csv
//         (source polyhaven, licence CC0, licence_url, source_url https://polyhaven.com/a/<id>, sha256, credit, files):
//           hdri     hdris/<id>_<res>.hdr                        (image-based light: sets.json sets.<set>.hdri)
//           texture  textures/<id>/<id>_<map>_<res>.jpg          (diffuse, nor_gl, rough, ao, arm, disp: those the asset has)
//           model    models/<id>/<id>_<res>.gltf + .bin + textures/   (glTF with its included files)
//         --res 1k|2k|4k|8k (default 1k). --set <slug> (hdri only) writes the path into direction/sets.json sets.<slug>.hdri.
//         Every file is checked against the md5 the API gives. An asset already on disk with the same md5 is not downloaded again.
// The end credits list every asset in LICENSES.csv (tools/lib/credits.mjs; CC0 needs no credit, we give one anyway).
// Env: POLYHAVEN_MOCK=1 reads tools/fixtures/polyhaven/ instead of the network (POLYHAVEN_MOCK=<dir> another folder):
//      assets-<type>.json, info-<id>.json, files-<id>.json and the files by base name. Mock rows are marked mock=1.
// Network: api.polyhaven.com (lists, file index) and dl.polyhaven.org (downloads); nothing else is contacted.
// Exit: 0 ok, 1 runtime/network/checksum failure or nothing found, 2 usage.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeAssetRow } from './lib/assets_lib.mjs';

const API = 'https://api.polyhaven.com', DL_HOST = 'dl.polyhaven.org';
const UA = 'film-asset-fetcher/1.0';
const argv = process.argv.slice(2), cmd = argv[0], rest = argv.slice(1);
const VALUE_FLAGS = new Set(['n', 'film', 'res', 'set']);
const flags = {}, pos = [];
for (let i = 0; i < rest.length; i++) {
  const a = rest[i];
  if (a.startsWith('--')) { const k = a.slice(2); if (VALUE_FLAGS.has(k)) flags[k] = rest[++i]; else flags[k] = true; } else pos.push(a);
}
const die = (code, msg) => { console.error(`polyhaven: ${msg}`); process.exit(code); };
const usage = () => die(2, 'usage: search <hdris|textures|models> ["<words>"] [--n N] [--json] | fetch <hdri|texture|model> <id> --film films/<t> [--res 1k] [--set <slug>] [--json]');
for (const k of Object.keys(flags)) if (!VALUE_FLAGS.has(k) && k !== 'json') usage();
const MOCK = !process.env.POLYHAVEN_MOCK ? null
  : process.env.POLYHAVEN_MOCK === '1' ? join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'polyhaven')
  : resolve(process.env.POLYHAVEN_MOCK);
const TYPES = { hdri: 'hdris', texture: 'textures', model: 'models' };
const md5 = (buf) => createHash('md5').update(buf).digest('hex');

async function getJson(path) {
  if (MOCK) {
    const f = join(MOCK, path.replace(/^\/assets\?t=/, 'assets-').replace(/^\/(info|files)\//, '$1-') + '.json');
    if (!existsSync(f)) die(1, `mock: no fixture ${basename(f)} for ${path}`);
    return JSON.parse(readFileSync(f, 'utf8'));
  }
  let res;
  try { res = await fetch(API + path, { headers: { 'User-Agent': UA, Accept: 'application/json' }, redirect: 'follow' }); }
  catch (e) { die(1, `network error for api.polyhaven.com: ${e.cause?.code || e.message} (offline, or the host is not allowed here; POLYHAVEN_MOCK=1 uses fixtures)`); }
  if (!res.ok) die(1, `HTTP ${res.status} ${res.statusText} from api.polyhaven.com${path}${res.status === 404 ? ' (unknown asset id?)' : res.status === 403 || res.status === 407 ? ' (host not allowed in this environment?)' : ''}`);
  return res.json();
}
async function getFile(url) {
  const u = new URL(url);
  if (u.protocol !== 'https:' || u.hostname !== DL_HOST) die(1, `refusing to download from ${u.hostname} (only ${DL_HOST})`);
  if (MOCK) {
    const f = join(MOCK, basename(u.pathname));
    if (!existsSync(f)) die(1, `mock: no fixture file ${basename(u.pathname)}`);
    return readFileSync(f);
  }
  let res;
  try { res = await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow' }); }
  catch (e) { die(1, `network error for ${DL_HOST}: ${e.cause?.code || e.message} (offline, or the host is not allowed here)`); }
  if (!res.ok) die(1, `HTTP ${res.status} ${res.statusText} from ${DL_HOST}${u.pathname}`);
  return Buffer.from(await res.arrayBuffer());
}

if (cmd === 'search') {
  const type = pos[0];
  if (!Object.values(TYPES).includes(type)) usage();
  const words = (pos[1] || '').toLowerCase().split(/\s+/).filter(Boolean), n = Math.max(1, +flags.n || 10);
  const all = await getJson(`/assets?t=${type}`);
  const hits = Object.entries(all).map(([id, a]) => ({ id, name: a.name, authors: Object.keys(a.authors || {}), categories: a.categories || [], tags: a.tags || [], downloads: a.download_count || 0 }))
    .filter((a) => { const hay = [a.id, a.name, ...a.categories, ...a.tags].join(' ').toLowerCase(); return words.every((w) => hay.includes(w)); })
    .sort((a, b) => b.downloads - a.downloads || a.id.localeCompare(b.id)).slice(0, n);
  if (flags.json) console.log(JSON.stringify({ type, query: words.join(' '), total: Object.keys(all).length, results: hits }, null, 2));
  else {
    for (const h of hits) console.log(`${h.id}  "${h.name}"  by ${h.authors.join(', ') || '?'}  [${h.categories.slice(0, 5).join(', ')}]  CC0  https://polyhaven.com/a/${h.id}`);
    console.log(`${hits.length} of ${Object.keys(all).length} ${type}${words.length ? ` matching "${words.join(' ')}"` : ''}`);
  }
  process.exit(hits.length ? 0 : 1);
}

if (cmd === 'fetch') {
  const [kind, id] = pos;
  if (!TYPES[kind] || !id || !flags.film || typeof flags.film !== 'string') usage();
  if (!/^[A-Za-z0-9_-]+$/.test(id)) die(2, `bad asset id "${id}"`);
  if (flags.set && kind !== 'hdri') die(2, '--set only applies to fetch hdri');
  const res = typeof flags.res === 'string' ? flags.res : '1k';
  if (!/^\d+k$/.test(res)) die(2, `bad --res "${res}" (1k, 2k, 4k, 8k)`);
  const filmDir = resolve(flags.film);
  if (!existsSync(filmDir)) die(2, `no film folder ${flags.film}`);
  const setsFile = join(filmDir, 'direction', 'sets.json');
  let setsDoc = null;
  if (flags.set) {
    if (!existsSync(setsFile)) die(2, `--set needs ${join(flags.film, 'direction', 'sets.json')}`);
    setsDoc = JSON.parse(readFileSync(setsFile, 'utf8'));
    if (!(setsDoc.sets ?? setsDoc)[flags.set]) die(2, `set "${flags.set}" is not in direction/sets.json`);
  }
  const info = await getJson(`/info/${id}`), files = await getJson(`/files/${id}`);
  const typeIdx = { hdri: 0, texture: 1, model: 2 }[kind];
  if (info.type !== undefined && info.type !== typeIdx) die(1, `${id} is not a ${kind} on Poly Haven (type ${info.type})`);
  // [film-relative path under assets/library/polyhaven/, {url, md5}]
  const base = `assets/library/polyhaven/${TYPES[kind]}`, want = [];
  const pick = (node, fmt) => node?.[res]?.[fmt] || null;
  if (kind === 'hdri') {
    const f = pick(files.hdri, 'hdr');
    if (!f) die(1, `${id}: no ${res} .hdr (have ${Object.keys(files.hdri || {}).join(', ') || 'none'})`);
    want.push([`${base}/${id}_${res}.hdr`, f]);
  } else if (kind === 'texture') {
    for (const map of ['Diffuse', 'nor_gl', 'Rough', 'AO', 'arm', 'Displacement']) { const f = pick(files[map], 'jpg'); if (f) want.push([`${base}/${id}/${basename(new URL(f.url).pathname)}`, f]); }
    if (!want.length) die(1, `${id}: no ${res} jpg maps`);
  } else {
    const g = pick(files.gltf, 'gltf');
    if (!g) die(1, `${id}: no ${res} glTF (have ${Object.keys(files.gltf || {}).join(', ') || 'none'})`);
    want.push([`${base}/${id}/${id}_${res}.gltf`, g]);
    for (const [rel, f] of Object.entries(g.include || {})) {
      if (rel.includes('..') || /^([\\/]|[A-Za-z]:)/.test(rel) || !/^[A-Za-z0-9_./ -]+$/.test(rel)) die(1, `${id}: unsafe include path "${rel}"`);
      want.push([`${base}/${id}/${rel}`, f]);
    }
  }
  let bytes = 0, downloaded = 0;
  for (const [rel, f] of want) {
    const dest = join(filmDir, rel);
    if (existsSync(dest) && f.md5 && md5(readFileSync(dest)) === f.md5) continue;      // already there, same content
    const buf = await getFile(f.url);
    if (f.md5 && md5(buf) !== f.md5) die(1, `${basename(rel)}: md5 mismatch (got ${md5(buf)}, expected ${f.md5}); nothing recorded`);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest + '.part', buf); renameSync(dest + '.part', dest);
    bytes += buf.length; downloaded++;
  }
  const authors = Object.keys(info.authors || {}).join(', ') || 'Poly Haven';
  const rec = { slug: `polyhaven-${id}`, source: 'polyhaven', id, type: kind, name: info.name || id, author: authors, licence: 'CC0',
    licence_url: 'https://creativecommons.org/publicdomain/zero/1.0/', source_url: `https://polyhaven.com/a/${id}`, downloaded: new Date().toISOString(),
    sha256: createHash('sha256').update(readFileSync(join(filmDir, want[0][0]))).digest('hex'),
    credit: `"${info.name || id}" by ${authors} (Poly Haven${MOCK ? ' mock fixture' : ''}, CC0)`, files: want.map(([rel]) => rel), mock: !!MOCK };
  writeAssetRow(filmDir, rec);
  if (setsDoc) { (setsDoc.sets ?? setsDoc)[flags.set].hdri = want[0][0]; writeFileSync(setsFile, JSON.stringify(setsDoc, null, 2) + '\n'); }
  if (flags.json) console.log(JSON.stringify({ ...rec, downloaded_files: downloaded, bytes, set: flags.set || null }, null, 2));
  else console.log(`${kind} ${id} (${res}): ${want.length} file(s), ${downloaded} downloaded (${(bytes / 1e6).toFixed(2)} MB) -> ${dirname(want[0][0])}/; CC0 row in assets/library/LICENSES.csv${flags.set ? `; sets.json ${flags.set}.hdri = ${want[0][0]}` : ''}${MOCK ? ' [mock]' : ''}`);
  process.exit(0);
}
usage();
