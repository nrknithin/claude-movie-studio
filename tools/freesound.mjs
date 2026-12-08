#!/usr/bin/env node
// Freesound client + manual-import tool (zero deps, Node fetch). Library lands in films/<t>/audio/library/.
//   node tools/freesound.mjs search "<query>" [--max-dur S] [--min-dur S] [--n 10] [--json]
//   node tools/freesound.mjs fetch <id> --film films/<t> [--as <slug>] [--kind ambience|sfx|music] [--original] [--assign sfx:<label> [--scene N|--shot ID]]
//   node tools/freesound.mjs import <path> --film films/<t> --source sonniss|kenney|incompetech|mixkit|other --licence "<CC0|CC BY x.y>" --author "<a>" [--url U (required for other)] [--title T] [--kind ..] [--as slug] [--credit "text"] [--assign ..]
//   node tools/freesound.mjs oauth                      print the authorize URL (needs FREESOUND_CLIENT_ID)
//   node tools/freesound.mjs oauth --code <code>        exchange it (FREESOUND_CLIENT_ID + FREESOUND_CLIENT_SECRET); tokens saved to repo .env only, never printed
//   node tools/freesound.mjs oauth --refresh            renew using FREESOUND_REFRESH_TOKEN
// Env: FREESOUND_API_KEY (search + preview download), FREESOUND_OAUTH_TOKEN (original-file download). FREESOUND_MOCK=<dir> reads
// fixtures instead of the network (FREESOUND_MOCK=1 = the built-in tools/fixtures/freesound/): search.json, <id>.json (sound instance), <id>.mp3|wav|ogg (audio). Keys are never printed or written.
// Licences: only CC0 and CC-BY (any version) are accepted; NC/ND/SA/Sampling+ and every other licence (Sonniss GDC, Mixkit ...)
// are rejected at fetch and import time; search lists every result marked allowed / rejected (<reason>).
// import: --source other needs --url (the page the file came from); other sources default source_url to their home page;
// licence_url is the Creative Commons deed (CC-BY needs its version, e.g. "CC BY 4.0").
// Exit: 0 ok, 1 runtime/network/licence failure, 2 usage / missing credentials.
import { setEnvVar } from './lib/env.mjs';            // loads <repo>/.env first (secrets live only there)
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadManifest, saveManifest, touchStage, now } from './lib/manifest_lib.mjs';
import { assignToManifest, classifyLicence, libDir, sha256File, slugify, toWav, writeSidecar } from './lib/sound_lib.mjs';

const API = 'https://freesound.org/apiv2';
const argv = process.argv.slice(2), cmd = argv[0], rest = argv.slice(1);
const VALUE_FLAGS = new Set(['max-dur', 'min-dur', 'n', 'film', 'as', 'kind', 'source', 'licence', 'author', 'url', 'title', 'code', 'credit', 'assign', 'scene', 'shot']);
const flags = {}, pos = [];
for (let i = 0; i < rest.length; i++) {
  const a = rest[i];
  if (a.startsWith('--')) { const k = a.slice(2); if (VALUE_FLAGS.has(k)) flags[k] = rest[++i]; else flags[k] = true; } else pos.push(a);
}
const die = (code, msg) => { console.error(`freesound: ${msg}`); process.exit(code); };
const usage = () => die(2, 'usage: search "<q>" [--max-dur S --min-dur S --n N --json] | fetch <id> --film <dir> | import <path> --film <dir> --source S --licence L --author A | oauth [--code C]');
const MOCK = !process.env.FREESOUND_MOCK ? null
  : process.env.FREESOUND_MOCK === '1' ? join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'freesound')
  : resolve(process.env.FREESOUND_MOCK);

function needKey() {
  const k = process.env.FREESOUND_API_KEY;
  if (!k && !MOCK) die(2, 'No Freesound key. Add FREESOUND_CLIENT_SECRET (the app\'s client secret / API key) to the repo .env (git-ignored; see .env.example).\n  Create the app at https://freesound.org/apiv2/apply');
  return k || 'mock';
}
async function http(url, { headers = {}, method = 'GET', body, bin = false } = {}) {
  if (MOCK) {                                      // fixture mode
    const u = new URL(url), p = u.pathname;
    if (p.includes('/search/text')) return JSON.parse(readFileSync(join(MOCK, 'search.json'), 'utf8'));
    const m = /\/sounds\/(\d+)\/?$/.exec(p);
    if (m) return JSON.parse(readFileSync(join(MOCK, `${m[1]}.json`), 'utf8'));
    const id = /(\d+)/.exec(basename(p))?.[1] || /\/sounds\/(\d+)\//.exec(p)?.[1];
    const f = readdirSync(MOCK).find((x) => x.startsWith(`${id}.`) && !x.endsWith('.json'));
    if (bin && f) return { buf: readFileSync(join(MOCK, f)), name: f };
    throw new Error(`mock: no fixture for ${url}`);
  }
  let res;
  try { res = await fetch(url, { method, headers, body, redirect: 'follow' }); }
  catch (e) { die(1, `network error for ${new URL(url).host}: ${e.cause?.code || e.message} (offline?)`); }
  if (!res.ok) {
    const hint = res.status === 401 || res.status === 403 ? ' (check the key / token; OAuth tokens expire after 24 h)' : res.status === 429 ? ' (rate limited; wait a minute)' : '';
    die(1, `HTTP ${res.status} ${res.statusText} from ${new URL(url).host}${new URL(url).pathname}${hint}`);
  }
  if (bin) return { buf: Buffer.from(await res.arrayBuffer()), name: /filename="?([^";]+)/.exec(res.headers.get('content-disposition') || '')?.[1] || basename(new URL(url).pathname) };
  return res.json();
}
const auth = () => ({ Authorization: `Token ${needKey()}` });
const FIELDS = 'id,name,username,license,duration,previews,url,tags,avg_rating,num_downloads,type,filesize';
const num = (v, d) => (v == null ? d : Number.isFinite(+v) ? +v : die(2, `bad number "${v}"`));

// ---- search -----------------------------------------------------------------------------------------------------
async function search() {
  const query = pos.join(' ').trim(); if (!query) usage();
  const n = num(flags.n, 10), lo = num(flags['min-dur'], null), hi = num(flags['max-dur'], null);
  const f = [];
  if (lo != null || hi != null) f.push(`duration:[${lo ?? 0} TO ${hi ?? '*'}]`);
  f.push('license:("Creative Commons 0" OR "Attribution")');   // server-side narrowing; verified again client-side below
  const url = `${API}/search/text/?${new URLSearchParams({ query, filter: f.join(' '), fields: FIELDS, sort: 'downloads_desc', page_size: String(Math.min(150, n * 4)) })}`;
  const data = await http(url, { headers: auth() });
  const all = (data.results || []).map((r) => {
    const lic = classifyLicence(r.license);
    return { id: r.id, name: r.name, author: r.username, licence: lic.ok ? lic.name : String(r.license || '?'), licence_url: r.license, allowed: lic.ok, reason: lic.ok ? null : lic.reason,
      duration: r.duration, rating: r.avg_rating ?? 0, downloads: r.num_downloads ?? 0,
      url: r.url || `https://freesound.org/s/${r.id}/`, preview: r.previews?.['preview-hq-mp3'] || null, tags: (r.tags || []).slice(0, 8) };
  });
  all.sort((a, b) => (b.allowed - a.allowed) || b.rating - a.rating || b.downloads - a.downloads);   // allowed first, rejected still listed
  const out = all.slice(0, n), nRej = out.filter((r) => !r.allowed).length;
  if (flags.json) { console.log(JSON.stringify({ query, count: out.length, allowed: out.length - nRej, rejected: nRej, results: out }, null, 2)); return; }
  console.log(`freesound: "${query}" -> ${out.length} result(s): ${out.length - nRej} allowed, ${nRej} rejected for licence`);
  for (const r of out) console.log(`${String(r.id).padStart(8)}  ${(r.duration ?? 0).toFixed(1).padStart(6)}s  ${r.allowed ? 'allowed' : `rejected (${r.reason})`}  ${r.allowed ? r.licence : ''} r${r.rating.toFixed(1)} dl${r.downloads}  ${r.name} — ${r.author}  ${r.url}  [${r.tags.join(', ')}]`);
}

// ---- fetch ------------------------------------------------------------------------------------------------------
function filmOf() { if (!flags.film) die(2, 'missing --film films/<title>'); const d = resolve(flags.film); if (!existsSync(d)) die(1, `film folder not found: ${d}`); return d; }
function finish(filmDir, rec, tmpSrc, slug, kind) {
  const lib = libDir(filmDir), wav = join(lib, `${slug}.wav`);
  toWav(tmpSrc, wav, kind);
  rec.sha256 = sha256File(tmpSrc); rec.downloaded = now(); rec.file = `audio/library/${slug}.wav`;
  writeSidecar(filmDir, slug, rec);
  let note = '';
  if (flags.assign) {
    const m = loadManifest(filmDir);
    const hit = assignToManifest(m, flags.assign, rec, rec.file, { scene: flags.scene, shot: flags.shot });
    if (hit) { touchStage(m, 'sound', { status: 'in_progress' }); saveManifest(filmDir, m); note = ` | assigned to manifest audio.${flags.assign.split(':')[0]} "${hit.label}"`; }
    else note = ` | no 'needed' manifest entry matches --assign ${flags.assign} (nothing assigned)`;
  }
  console.log(`ok: ${rec.file} (${kind}, 48 kHz ${kind === 'sfx' ? 'mono' : 'stereo'}) — ${rec.credit}${note}`);
}
async function fetchOne() {
  const id = pos[0]; if (!/^\d+$/.test(id || '')) usage();
  const filmDir = filmOf(); const kind = flags.kind || 'sfx';
  if (!['ambience', 'sfx', 'music'].includes(kind)) die(2, '--kind must be ambience|sfx|music');
  const meta = await http(`${API}/sounds/${id}/?${new URLSearchParams({ fields: FIELDS })}`, { headers: auth() });
  const lic = classifyLicence(meta.license);                       // re-check at download time
  if (!lic.ok) die(1, `sound ${id} refused: ${lic.reason}`);
  const lib = libDir(filmDir), srcDir = join(lib, '_src'); mkdirSync(srcDir, { recursive: true });
  let file, original = false;
  if (flags.original) {
    const tok = process.env.FREESOUND_OAUTH_TOKEN;
    if (!tok) die(2, 'FREESOUND_OAUTH_TOKEN is not set; original-file download needs your Freesound OAuth2 login.\n  1. Register an app at https://freesound.org/apiv2/apply and put its client id + secret in the repo .env (FREESOUND_CLIENT_ID / FREESOUND_CLIENT_SECRET)\n  2. node tools/freesound.mjs oauth   (open the URL, approve, copy the code)\n  3. node tools/freesound.mjs oauth --code <code>   (the tokens are saved to the repo .env automatically; the access token expires in 24 h, renew with oauth --refresh)\n  Or drop --original to use the HQ preview.');
    file = await http(`${API}/sounds/${id}/download/`, { headers: { Authorization: `Bearer ${tok}` }, bin: true }); original = true;
  } else {
    const pv = meta.previews?.['preview-hq-mp3'] || meta.previews?.['preview-hq-ogg']; if (!pv) die(1, `sound ${id} has no HQ preview`);
    file = await http(pv, { headers: new URL(pv).hostname === 'freesound.org' ? auth() : {}, bin: true });
  }
  const ext = extname(file.name) || (original ? `.${meta.type || 'wav'}` : '.mp3');
  const src = join(srcDir, `${id}${original ? '' : '.preview'}${ext}`); writeFileSync(src, file.buf);
  const slug = flags.as ? slugify(flags.as) : `${slugify(meta.name.replace(/\.(wav|mp3|ogg|flac|aif+)$/i, ''))}-${id}`;
  const rec = { source: 'freesound', id: Number(id), name: meta.name, author: meta.username, source_url: meta.url || `https://freesound.org/s/${id}/`, licence: lic.name, licence_url: meta.license,
    original_file: original ? `audio/library/_src/${basename(src)}` : `audio/library/_src/${basename(src)} (HQ preview mp3, not the original)`, credit: `"${meta.name}" by ${meta.username} (freesound.org/s/${id}) — ${lic.name}` };
  finish(filmDir, rec, src, slug, kind);
}

// ---- import (manual downloads) ------------------------------------------------------------------------------------
const HOME = { sonniss: 'https://sonniss.com/gameaudiogdc', kenney: 'https://kenney.nl/assets', incompetech: 'https://incompetech.com/music/royalty-free/',
  mixkit: 'https://mixkit.co/free-sound-effects/', other: null };
const deedUrl = (name) => name === 'CC0' ? 'https://creativecommons.org/publicdomain/zero/1.0/'
  : /^CC-BY (\d(?:\.\d)?)$/.exec(name) ? `https://creativecommons.org/licenses/by/${/^CC-BY (\d(?:\.\d)?)$/.exec(name)[1].replace(/^(\d)$/, '$1.0')}/` : null;
async function importOne() {
  const p = pos[0]; if (!p) usage();
  if (!flags.source || !flags.licence || !flags.author) die(2, 'import needs --source, --licence and --author');
  if (!Object.hasOwn(HOME, flags.source)) die(2, `--source must be ${Object.keys(HOME).join('|')}`);
  if (flags.source === 'other' && !flags.url) die(2, '--source other needs --url <page the file came from> (recorded as source_url)');
  const filmDir = filmOf(); const kind = flags.kind || (flags.source === 'incompetech' ? 'music' : 'sfx');
  if (!existsSync(p)) die(1, `file not found: ${p}`);
  const lic = classifyLicence(flags.licence);   // CC0 / CC-BY only, for every source (a Sonniss or Mixkit file only if that file itself is CC0/CC-BY)
  if (!lic.ok) die(1, `import refused: ${lic.reason}`);
  const deed = lic.url || deedUrl(lic.name);
  if (!deed) die(2, `import: give the CC-BY version (e.g. --licence "CC BY 4.0") so the deed URL is exact`);
  const title = flags.title || basename(p, extname(p)), slug = flags.as ? slugify(flags.as) : slugify(title);
  const credit = flags.credit || (flags.source === 'incompetech' && /^cc-by 4/i.test(lic.name)
    ? `"${title}" by Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0`
    : `"${title}" by ${flags.author}${flags.url ? ` (${flags.url.replace(/^https?:\/\//, '')})` : ''} — ${lic.name === flags.licence ? lic.name : flags.licence}`);
  const srcDir = join(libDir(filmDir), '_src'); mkdirSync(srcDir, { recursive: true });
  const src = join(srcDir, basename(p)); copyFileSync(p, src);
  const rec = { source: flags.source, id: null, name: title, author: flags.author, source_url: flags.url || HOME[flags.source], licence: lic.name, licence_url: deed,
    original_file: `audio/library/_src/${basename(p)}`, credit };
  finish(filmDir, rec, src, slug, kind);
}

// ---- oauth ------------------------------------------------------------------------------------------------------
// App callback URL (registered by the user): https://freesound.org/home/app_permissions/permission_granted/ -- that page shows the code.
// Tokens are NEVER printed: they are written only to the git-ignored repo .env (FREESOUND_OAUTH_TOKEN / FREESOUND_REFRESH_TOKEN).
async function oauth() {
  const cid = process.env.FREESOUND_CLIENT_ID, sec = process.env.FREESOUND_CLIENT_SECRET;
  const setup = ['Register an app at https://freesound.org/apiv2/apply (callback URL https://freesound.org/home/app_permissions/permission_granted/),',
    'then put FREESOUND_CLIENT_ID and FREESOUND_CLIENT_SECRET in the repo .env (see .env.example).'].join('\n');
  if (!flags.code && !flags.refresh) {
    if (!cid) die(2, `FREESOUND_CLIENT_ID is not set. ${setup}`);
    console.log(['Open this URL in your browser, log in and click Authorize; the permission_granted page shows a code. Copy it.',
      `  ${API}/oauth2/authorize/?${new URLSearchParams({ client_id: cid, response_type: 'code' })}`, 'Next: node tools/freesound.mjs oauth --code <code>'].join('\n'));
    return;
  }
  if (!cid || !sec) die(2, `set FREESOUND_CLIENT_ID and FREESOUND_CLIENT_SECRET first. ${setup}`);
  const form = { client_id: cid, client_secret: sec };
  if (flags.refresh) {
    const rt = process.env.FREESOUND_REFRESH_TOKEN;
    if (!rt) die(2, 'FREESOUND_REFRESH_TOKEN is not in .env yet: run `oauth` then `oauth --code <code>` first.');
    Object.assign(form, { grant_type: 'refresh_token', refresh_token: rt });
  } else Object.assign(form, { grant_type: 'authorization_code', code: flags.code });
  const t = await http(`${API}/oauth2/access_token/`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(form).toString() });
  if (!t.access_token) die(1, 'no access_token in response');
  setEnvVar('FREESOUND_OAUTH_TOKEN', t.access_token);
  if (t.refresh_token) setEnvVar('FREESOUND_REFRESH_TOKEN', t.refresh_token);
  console.log([`Token exchange ok (access token valid ~${Math.round((t.expires_in || 86400) / 3600)} h).`,
    `Saved FREESOUND_OAUTH_TOKEN${t.refresh_token ? ' and FREESOUND_REFRESH_TOKEN' : ''} to the repo .env (git-ignored; values not shown).`,
    'Renew later with: node tools/freesound.mjs oauth --refresh'].join('\n'));
}

const cmds = { search, fetch: fetchOne, import: importOne, oauth };
if (!cmds[cmd]) usage();
try { await cmds[cmd](); } catch (e) { die(1, e.message); }
