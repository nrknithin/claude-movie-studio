#!/usr/bin/env node
// Derive a sound cue sheet from the manifest scenes[] + direction/shots.json.
// shots.json `sound` entries may be {label, event, align, offset_frames}: the sfx cue then carries `event`/`align` and mix.mjs places it
// on the frame of shot.events.<event> (or "start") with its attack/peak on that frame (tools/lib/sfx_sync.mjs).
//   node tools/sound_plan.mjs films/<t>        -> films/<t>/audio/sound-plan.md + manifest audio.ambience[]/sfx[] entries (status "needed")
// Mapping table: tools/data/ambience-map.json (editable). Idempotent: existing entries (same scene+label / shot+label) are kept untouched.
// shots.json `sound` (string or string[]) becomes an sfx cue verbatim; action/description text is matched against map.sfx keywords.
// Exit: 0 ok, 1 error, 2 usage.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defaultAlign } from './lib/sfx_sync.mjs';
import { loadManifest, saveManifest, touchStage } from './lib/manifest_lib.mjs';

const filmArg = process.argv[2];
if (!filmArg || filmArg.startsWith('--')) { console.error('usage: node tools/sound_plan.mjs films/<title>'); process.exit(2); }
const filmDir = resolve(filmArg), here = dirname(fileURLToPath(import.meta.url));
const map = JSON.parse(readFileSync(join(here, 'data', 'ambience-map.json'), 'utf8'));
let m; try { m = loadManifest(filmDir); } catch (e) { console.error(e.message); process.exit(1); }
const shotsFile = join(filmDir, 'direction', 'shots.json');
const film = existsSync(shotsFile) ? JSON.parse(readFileSync(shotsFile, 'utf8')) : { shots: [] };
m.audio ||= {}; m.audio.ambience ||= []; m.audio.sfx ||= []; m.audio.music ||= [];
const has = (w, t) => new RegExp(`\\b${w}`, 'i').test(t);

const addedAmb = [], addedSfx = [], sheet = [];
for (const sc of m.scenes || []) {
  const ie = /^\s*(INT|EXT)/i.exec(sc.slugline || '')?.[1]?.toUpperCase() || 'INT';
  const tod = (sc.time_of_day || '').toLowerCase();
  const text = `${sc.slugline || ''} ${sc.set || ''}`;
  const beds = [];
  const push = (b) => { if (!beds.some((x) => x.label === b.label)) beds.push(b); };
  for (const l of map.locations) if ((l.ie === 'any' || l.ie === ie) && l.match.some((w) => has(w, text))) l.beds.forEach(push);
  const t = map.time_of_day[tod]; if (t && (t.ie === 'any' || t.ie === ie)) t.beds.forEach(push);
  if (!beds.length) (map.default[ie] || []).forEach(push);
  const chosen = beds.slice(0, map.max_beds_per_scene || 3);
  for (const b of chosen) {
    if (!m.audio.ambience.some((e) => e.scene === sc.number && e.label === b.label)) {
      m.audio.ambience.push({ file: null, scene: sc.number, label: b.label, query: b.query, volume: b.volume, status: 'needed', source_url: null, licence: null });
      addedAmb.push(`S${sc.number} ${b.label}`);
    }
  }
  const shots = film.shots.filter((s) => s.scene?.number === sc.number);
  const sfxRows = [];
  for (const sh of shots) {
    const cues = [];
    const sound = [].concat(sh.sound || []).filter(Boolean);
    for (const s0 of sound) {   // text, or {label, event, align, offset_frames}: an object makes a frame-synced cue
      const s = typeof s0 === 'string' ? s0 : String(s0.label || '');
      const c = { label: s, query: s.replace(/\b(the|a|an|of|and|then|we hear|hear)\b/gi, '').replace(/\s+/g, ' ').trim(), volume: 0.8 };
      if (typeof s0 === 'object' && s0.event) Object.assign(c, { event: s0.event, align: s0.align || defaultAlign(s), ...(s0.offset_frames ? { offset_frames: s0.offset_frames } : {}) });
      cues.push(c);
    }
    const txt = `${sh.action || ''} ${sh.description || ''} ${(sh.props || []).join(' ')}`;
    for (const k of map.sfx) if (k.match.some((w) => has(w, txt)) && !cues.some((c) => c.label === k.label)) cues.push({ label: k.label, query: k.query, volume: k.volume });
    for (const c of cues.slice(0, map.max_sfx_per_shot || 3)) {
      if (!m.audio.sfx.some((e) => e.shot === sh.id && e.label === c.label)) {
        m.audio.sfx.push({ file: null, shot: sh.id, start: 0, label: c.label, query: c.query, volume: c.volume, ...(c.event ? { event: c.event, align: c.align, ...(c.offset_frames ? { offset_frames: c.offset_frames } : {}) } : {}), status: 'needed', source_url: null, licence: null });
        addedSfx.push(`${sh.id} ${c.label}`);
      } else if (c.event) {   // the plan names an event: keep an existing entry (file, licence) and only bring its sync fields up to date
        const ex = m.audio.sfx.find((e) => e.shot === sh.id && e.label === c.label);
        Object.assign(ex, { event: c.event, align: c.align, ...(c.offset_frames ? { offset_frames: c.offset_frames } : {}) });
      }
      sfxRows.push(`| ${sh.id} | ${c.label} | \`${c.query}\` | ${c.event ? `${c.event} (${c.align}${c.offset_frames ? `, ${c.offset_frames > 0 ? '+' : ''}${c.offset_frames} f` : ''})` : ''} |`);
    }
  }
  sheet.push(`## Scene ${sc.number}: ${sc.slugline} (${tod || 'n/a'})\n\n**Ambience beds**\n\n| Label | Search query | Vol | Status |\n|---|---|---|---|\n${
    m.audio.ambience.filter((e) => e.scene === sc.number).map((e) => `| ${e.label} | \`${e.query || ''}\` | ${e.volume ?? ''} | ${e.status || (e.file ? 'done' : 'needed')} |`).join('\n') || '| - | | | |'}\n\n**SFX**\n\n${
    sfxRows.length ? `| Shot | Label | Search query | Frame sync |\n|---|---|---|---|\n${sfxRows.join('\n')}` : '_none derived_'}\n`);
}
mkdirSync(join(filmDir, 'audio'), { recursive: true });
writeFileSync(join(filmDir, 'audio', 'sound-plan.md'), `# Sound plan: ${m.title}\n\nGenerated by tools/sound_plan.mjs from manifest scenes + shots.json. Mapping: tools/data/ambience-map.json.\nNext: \`node tools/freesound.mjs search "<query>"\`, then \`fetch <id> --film ${filmArg} --kind ambience|sfx --assign <kind>:<label>\`, then \`node tools/mix.mjs ${filmArg}\`.\n\n${sheet.join('\n')}\n`);
touchStage(m, 'sound', { status: 'in_progress', outputs: ['audio/sound-plan.md'] });
saveManifest(filmDir, m);
console.log(`sound_plan: ${m.scenes.length} scenes; +${addedAmb.length} ambience (${addedAmb.join(', ') || '-'}), +${addedSfx.length} sfx (${addedSfx.join(', ') || '-'}); wrote audio/sound-plan.md`);
