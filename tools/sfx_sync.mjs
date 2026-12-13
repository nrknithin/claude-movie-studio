#!/usr/bin/env node
// Frame-synced sound effects: measure and report (change add-sfx-frame-sync). Zero dependencies (ffmpeg + Node).
//   node tools/sfx_sync.mjs onset <file.wav> [--json]      attack and peak time of a sound (the rule mix.mjs uses)
//   node tools/sfx_sync.mjs report films/<t> [--json]      every sfx with `event`: event frame, align, anchor, start frame, and the
//                                                          error in ms if audio/mix.wav is measured back (exit 1: an item cannot be
//                                                          placed, or is more than one frame off)
//   node tools/sfx_sync.mjs selftest                       generated clicks and swells: detection and whole-frame placement (offline)
// Rules and constants: tools/lib/sfx_sync.mjs, openspec/changes/add-sfx-frame-sync/design.md. Exit: 0 ok, 1 findings, 2 usage.
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { loadManifest } from './lib/manifest_lib.mjs';
import { buildTimeline } from './lib/timeline.mjs';
import { ATTACK_REL, clickSamples, eventFrame, measure, onsetOf, placeSfx, swellSamples, wavOf } from './lib/sfx_sync.mjs';

const argv = process.argv.slice(2), cmd = argv[0], json = argv.includes('--json');
const usage = () => { console.error('usage: node tools/sfx_sync.mjs onset <file> | report films/<title> | selftest  [--json]'); process.exit(2); };
if (!['onset', 'report', 'selftest'].includes(cmd)) usage();

if (cmd === 'onset') {
  const f = argv[1]; if (!f || f.startsWith('--')) usage();
  try { const o = onsetOf(resolve(f)); console.log(json ? JSON.stringify(o) : `attack ${o.attack.toFixed(4)} s, peak ${o.peak.toFixed(4)} s, length ${o.dur.toFixed(4)} s (attack = first 1 ms window within ${(20 * Math.log10(ATTACK_REL)).toFixed(0)} dB of the loudest)`); }
  catch (e) { console.error(`sfx_sync: ${e.message}`); process.exit(1); }
}

if (cmd === 'selftest') {
  const bad = [], tol = 0.004;   // detection tolerance 4 ms
  const want = [['click, 0.30 s lead', clickSamples(0.30, 0.4), 'attack', 0.30], ['click, no lead', clickSamples(0, 0.3), 'attack', 0], ['swell, peak 0.70 s', swellSamples(0.7, 1.2), 'peak', 0.7], ['swell, peak 0.25 s', swellSamples(0.25, 1.0), 'peak', 0.25]];
  const dir = mkdtempSync(join(tmpdir(), 'sfxsync-'));
  for (const [name, s, key, t] of want) {
    const f = join(dir, 'x.wav'); writeFileSync(f, wavOf(s));
    const o = measure(Float32Array.from(s)), got = o[key];
    const ok = Math.abs(got - t) <= tol + (key === 'attack' ? 0 : 0.01);
    if (!ok) bad.push(`${name}: ${key} ${got.toFixed(4)} s, expected ${t} s`);
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${key} ${got.toFixed(4)} s (expected ${t})`);
  }
  // whole-frame placement on a fake timeline: shot of 48 frames at 24 fps starting at composed frame 100, event frame 13 -> frame 113
  const tl = { fps: 24, seg: [{ kind: 'clip', id: 'S1', shot: { start: 0 }, in: 0, frames: 48, start: 100 }] }, m = { shots: [{ id: 'S1', start: 0, end: 48, events: { hit: 13 } }] };
  for (const [e, o] of [[{ shot: 'S1', event: 'hit', align: 'attack' }, { attack: 0.30, peak: 0.3 }], [{ shot: 'S1', event: 'hit', align: 'peak' }, { attack: 0, peak: 0.7 }], [{ shot: 'S1', event: 'start', align: 'attack' }, { attack: 0.5, peak: 0 }], [{ shot: 'S1', event: 'hit', align: 'attack', offset_frames: -2 }, { attack: 0.1, peak: 0 }]]) {
    const p = placeSfx(tl, m, e, o), want = (p.comp_frame / 24 - p.anchor_s);
    const ok = Number.isInteger(p.start_frame) && Math.abs(p.start_frame / 24 + p.anchor_s - p.comp_frame / 24) <= 0.5 / 24 + 1e-9 && p.comp_frame === (e.event === 'start' ? 100 : 113) + (e.offset_frames || 0);
    if (!ok) bad.push(`placement ${JSON.stringify(e)}: ${JSON.stringify(p)}`);
    console.log(`${ok ? 'ok  ' : 'FAIL'} place ${e.event}/${e.align}${e.offset_frames ? ` ${e.offset_frames} f` : ''}: event frame ${p.comp_frame}, file starts on frame ${p.start_frame} (want ${want.toFixed(4)} s)`);
  }
  const early = placeSfx(tl, m, { shot: 'S1', event: 'start', align: 'attack' }, { attack: 9, peak: 0 });   // anchor before the film starts: head trimmed
  if (!(early.start_frame === 0 && Math.abs(early.trim - (9 - 100 / 24)) < 0.03)) bad.push(`early anchor: ${JSON.stringify(early)}`); else console.log(`ok   an anchor before frame 0 trims the head (${early.trim.toFixed(3)} s)`);
  if (!placeSfx(tl, m, { shot: 'S1', event: 'nope', align: 'attack' }, { attack: 0, peak: 0 }).skip) bad.push('an unknown event was placed');
  rmSync(dir, { recursive: true, force: true });
  if (bad.length) { console.error(`sfx_sync selftest: ${bad.length} failure(s)\n  ${bad.join('\n  ')}`); process.exit(1); }
  console.log('sfx_sync selftest: ok');
}

if (cmd === 'report') {
  const filmDir = resolve(argv[1] || ''); let m;
  try { m = loadManifest(filmDir); } catch (e) { console.error(e.message); process.exit(1); }
  const items = (m.audio?.sfx || []).filter((e) => e.event), rows = [], bad = [];
  let tl = null; try { tl = buildTimeline(m); } catch (e) { console.error(`sfx_sync: ${e.message}`); process.exit(1); }
  const mix = join(filmDir, 'audio', 'mix.wav');
  for (const e of items) {
    const r = { label: e.label, shot: e.shot, event: e.event, align: e.align || 'attack', event_frame: eventFrame(m, e) };
    if (!e.file || !existsSync(join(filmDir, e.file))) { r.note = 'no file yet'; rows.push(r); continue; }
    const p = placeSfx(tl, m, e, onsetOf(join(filmDir, e.file)));
    if (p.skip) { r.note = p.skip; bad.push(`${e.label}: ${p.skip}`); rows.push(r); continue; }
    Object.assign(r, { comp_frame: p.comp_frame, start_frame: p.start_frame, anchor_s: p.anchor_s, placed: e.placed?.start_frame === p.start_frame ? 'matches the mix record' : e.placed ? `mix record differs (frame ${e.placed.start_frame}): run mix.mjs` : 'not mixed yet' });
    rows.push(r);
  }
  if (json) console.log(JSON.stringify({ mix: existsSync(mix), items: rows, findings: bad }, null, 1));
  else { console.log(`sfx_sync: ${items.length} frame-synced effect(s)`); for (const r of rows) console.log(`  ${r.shot} "${r.label}": ${r.event}/${r.align} -> frame ${r.comp_frame ?? '?'}${r.start_frame != null ? `, file starts on frame ${r.start_frame}, anchor ${r.anchor_s} s, ${r.placed}` : ''}${r.note ? ` (${r.note})` : ''}`); }
  if (bad.length) { console.error(`sfx_sync: ${bad.length} item(s) cannot be placed:\n  ${bad.join('\n  ')}`); process.exit(1); }
}
