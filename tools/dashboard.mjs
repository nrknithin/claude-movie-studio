#!/usr/bin/env node
// dashboard.mjs - one self-contained HTML page with every film project in films/: a summary table, then per project
// (in a <details>) its status, story, screenplay, direction, generated assets, results and every file in readable form.
// Usage: node tools/dashboard.mjs [--films <dir>] [--out <file>] [--only <name,name>] [--json] [--watch [--interval <s>]] [--no-frames]
//   default --films films, --out films/dashboard.html (git-ignored). Links, video and audio players use paths relative to
//   the output file, so open it from the repo (file:// or any static server). Read-only except one git-ignored cache: films/<t>/render/dashboard-frames/ (frame strips; the storage panel lists it).
//   A project = a folder under --films with story.md or production-manifest.json (scratch folders like _tts-out are skipped).
//   --json prints the collected data instead of writing HTML.
//   Reel parts tab (outputs.reels / reels_draft, direction/cuts.json, plot/reel-split.md, reviews.final_cut.cuts) with draft and final
//   players and the four loop fields; a "Needs you" strip (gates, voice QA fails, sounds needed, failed shots, TTS lines waiting for
//   your OK); review buttons that copy a ready prompt (clipboard API, visible textarea when the page is opened from file://); a
//   first-second strip per part (frames at 0, 0.5, 1, 1.5, 2 s as JPEG data URIs, cached by file hash in films/<t>/render/dashboard-frames/;
//   skipped with a note when ffmpeg is missing or with --no-frames); a storage panel (sizes, what is safe to clear, the command to
//   run yourself: this tool never deletes anything).
//   --watch rebuilds the page when anything under --films changes (polling every --interval seconds, default 2; Ctrl-C stops).
// Exit: 0 written, 1 no projects found or write failed, 2 usage.
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, STAGES, REVIEWS } from './lib/manifest_lib.mjs';
import { DASH, reelParts, frameStrip, hasFfmpeg, needsYou, reviewPrompt, storageRows, sizeText, treeSignature } from './lib/dashboard_data.mjs';

const argv = process.argv.slice(2);
const opt = (k) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : null; };
const known = ['--films', '--out', '--only', '--json', '--watch', '--interval', '--no-frames'], bool = ['--json', '--watch', '--no-frames'];
for (let i = 0; i < argv.length; i++) {
  if (!known.includes(argv[i]) || (!bool.includes(argv[i]) && (argv[i + 1] == null || argv[i + 1].startsWith('--')))) { console.error('usage: node tools/dashboard.mjs [--films <dir>] [--out <file>] [--only <name,name>] [--json] [--watch [--interval <s>]] [--no-frames]'); process.exit(2); }
  if (!bool.includes(argv[i])) i++;
}
const WATCH = argv.includes('--watch'), NO_FRAMES = argv.includes('--no-frames');
const INTERVAL_S = opt('interval') != null ? Number(opt('interval')) : DASH.WATCH_INTERVAL_S;
if (!(INTERVAL_S >= 0.2)) { console.error('dashboard: --interval must be a number of seconds, 0.2 or more'); process.exit(2); }
if (WATCH && argv.includes('--json')) { console.error('dashboard: --watch writes the page; it cannot be combined with --json'); process.exit(2); }
const filmsDir = resolve(opt('films') || join(ROOT, 'films'));
const outFile = resolve(opt('out') || join(filmsDir, 'dashboard.html'));
const only = opt('only') ? opt('only').split(',').map((s) => s.trim()) : null;
const outDir = dirname(outFile);

// ---------- helpers ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const href = (abs) => relative(outDir, abs).split(sep).map(encodeURIComponent).join('/');
const readText = (f) => { try { return readFileSync(f, 'utf8').replace(/^﻿/, ''); } catch { return null; } };
const readJson = (f) => { const t = readText(f); try { return t == null ? null : JSON.parse(t); } catch { return null; } };
const size = (n) => n == null ? '' : n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`;
const TEXT_EXT = new Set(['.md', '.fountain', '.json', '.csv', '.txt', '.yaml', '.yml']);
const MEDIA_EXT = { '.mp4': 'video', '.webm': 'video', '.wav': 'audio', '.mp3': 'audio', '.ogg': 'audio', '.flac': 'audio', '.png': 'image', '.jpg': 'image', '.jpeg': 'image', '.webp': 'image' };
const SKIP_DIRS = new Set(['frames', 'tmp', '_src', 'node_modules']);
function duration(f) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' });
  const d = r.status === 0 ? parseFloat(r.stdout) : NaN;
  return Number.isFinite(d) ? +d.toFixed(2) : null;
}
function walk(dir, base = dir, out = []) {
  let names = [];
  try { names = readdirSync(dir).sort(); } catch { return out; }
  for (const n of names) {
    const f = join(dir, n), st = statSync(f);
    if (st.isDirectory()) { if (!SKIP_DIRS.has(n)) walk(f, base, out); else out.push({ rel: relative(base, f).split(sep).join('/') + '/', dir: true, skipped: true, files: readdirSync(f).length }); }
    else out.push({ rel: relative(base, f).split(sep).join('/'), abs: f, size: st.size, mtime: st.mtime.toISOString() });
  }
  return out;
}
function frontmatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text || '');
  if (!m) return { meta: {}, body: text || '' };
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) { const kv = /^([\w-]+):\s*(.*)$/.exec(line); if (kv) meta[kv[1]] = kv[2].replace(/^["']|["']$/g, ''); }
  return { meta, body: text.slice(m[0].length) };
}

// ---------- markdown (headings, lists, tables, quotes, code, emphasis, links) ----------
function inline(s) {
  return esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, '$1<em>$2</em>').replace(/(^|\W)_([^_\n]+)_(?!\w)/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
}
function markdown(text) {
  const { meta, body } = frontmatter(text);
  const lines = body.split(/\r?\n/), out = [];
  if (Object.keys(meta).length) out.push(kv(meta));
  for (let i = 0; i < lines.length;) {
    const l = lines[i];
    if (/^```/.test(l)) { const buf = []; i++; while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]); i++; out.push(`<pre>${esc(buf.join('\n'))}</pre>`); continue; }
    const h = /^(#{1,6})\s+(.*)$/.exec(l);
    if (h) { const n = Math.min(6, h[1].length + 2); out.push(`<h${n}>${inline(h[2])}</h${n}>`); i++; continue; }
    if (/^\s*\|/.test(l)) {
      const rows = []; while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(lines[i++]);
      const cells = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const sepRow = rows.length > 1 && /^[\s|:-]+$/.test(rows[1]);
      const head = sepRow ? cells(rows[0]) : null, bodyRows = rows.slice(sepRow ? 2 : 0).map(cells);
      out.push(`<div class="scroll"><table>${head ? `<thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead>` : ''}<tbody>${bodyRows.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }
    if (/^\s*([-*+]|\d+[.)])\s+/.test(l)) {
      const ordered = /^\s*\d/.test(l), items = [];
      while (i < lines.length && /^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) {
        let it = lines[i++].replace(/^\s*([-*+]|\d+[.)])\s+/, '');
        while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) it += ' ' + lines[i++].trim();
        items.push(it.replace(/^\[( |x)\]\s*/i, (m0, x) => (x.trim() ? '☑ ' : '☐ ')));
      }
      out.push(`<${ordered ? 'ol' : 'ul'}>${items.map((x) => `<li>${inline(x)}</li>`).join('')}</${ordered ? 'ol' : 'ul'}>`); continue;
    }
    if (/^>\s?/.test(l)) { const buf = []; while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, '')); out.push(`<blockquote>${inline(buf.join(' '))}</blockquote>`); continue; }
    if (/^(-{3,}|\*{3,})\s*$/.test(l)) { out.push('<hr>'); i++; continue; }
    if (!l.trim()) { i++; continue; }
    const buf = []; while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|```|\s*\||\s*([-*+]|\d+[.)])\s+|>)/.test(lines[i])) buf.push(lines[i++]);
    out.push(`<p>${inline(buf.join(' '))}</p>`);
  }
  return `<div class="md">${out.join('\n')}</div>`;
}

// ---------- fountain (screenplay layout) ----------
function fountain(text) {
  const lines = (text || '').split(/\r?\n/), out = [];
  const isHead = (l) => /^(INT\.?\/EXT|EXT\.?\/INT|INT|EXT|EST|I\/E)[.\s]/i.test(l) || /^\.[A-Z0-9]/.test(l);
  const isCue = (l, next) => l.trim() && next !== undefined && next.trim() !== '' && (/^@/.test(l) || (l === l.toUpperCase() && /[A-Z]/.test(l) && !/^[!>]/.test(l) && !/TO:$/.test(l)));
  let scene = 0, start = 0;
  if (/^[A-Za-z][\w ]*:/.test(lines[0] || '')) {
    const tp = [];
    while (start < lines.length && lines[start].trim()) { const kv2 = /^([A-Za-z][\w ]*):\s*(.*)$/.exec(lines[start]); if (kv2) tp.push([kv2[1], kv2[2]]); else if (tp.length) tp.at(-1)[1] += ' ' + lines[start].trim(); start++; }
    const get = (k) => tp.find(([a]) => a.toLowerCase() === k)?.[1] || '';
    out.push(`<div class="fn-title"><h3>${esc(get('title'))}</h3>${[get('credit'), get('author') || get('authors'), get('source')].filter(Boolean).map((x) => `<p>${esc(x)}</p>`).join('')}${tp.filter(([a]) => !['title', 'credit', 'author', 'authors', 'source'].includes(a.toLowerCase())).map(([a, v]) => v ? `<p class="muted">${esc(a)}: ${esc(v)}</p>` : '').join('')}</div>`);
  }
  for (let i = start; i < lines.length; i++) {
    const l = lines[i], prevBlank = i === 0 || !lines[i - 1].trim();
    if (!l.trim()) continue;
    if (/^\s*\[\[.*\]\]\s*$/.test(l)) { out.push(`<div class="fn-note">${esc(l.trim().slice(2, -2))}</div>`); continue; }
    if (/^#+\s/.test(l)) { out.push(`<div class="fn-section">${esc(l.replace(/^#+\s*/, ''))}</div>`); continue; }
    if (/^=\s/.test(l)) { out.push(`<div class="fn-note">${esc(l.slice(2))}</div>`); continue; }
    if (prevBlank && isHead(l)) { scene++; out.push(`<div class="fn-head"><span class="fn-num">${scene}</span>${esc(l.replace(/^\./, '').toUpperCase())}</div>`); continue; }
    if (prevBlank && (/^>.*[^<]$/.test(l) || (/TO:$/.test(l.trim()) && l === l.toUpperCase()))) { out.push(`<div class="fn-trans">${esc(l.replace(/^>\s*/, ''))}</div>`); continue; }
    if (prevBlank && isCue(l, lines[i + 1])) {
      out.push(`<div class="fn-cue">${esc(l.replace(/^@/, ''))}</div>`);
      while (i + 1 < lines.length && lines[i + 1].trim()) {
        const d = lines[++i];
        out.push(/^\s*\(.*\)\s*$/.test(d) ? `<div class="fn-paren">${esc(d.trim())}</div>` : `<div class="fn-dlg">${inline(d.replace(/^\s+/, ''))}</div>`);
      }
      continue;
    }
    out.push(`<div class="fn-action">${inline(l.replace(/^!/, ''))}</div>`);
  }
  return `<div class="fountain">${out.join('')}</div>`;
}

// ---------- small render helpers ----------
const kv = (o) => `<table class="kv">${Object.entries(o).map(([k, v]) => `<tr><th>${esc(k)}</th><td>${typeof v === 'string' ? inline(v) : esc(JSON.stringify(v))}</td></tr>`).join('')}</table>`;
function table(head, rows, empty = 'none') {
  if (!rows.length) return `<p class="muted">${esc(empty)}</p>`;
  return `<div class="scroll"><table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c ?? ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
const pill = (s, cls = s) => `<span class="pill s-${esc(String(cls || 'none').replace(/[^a-z_]/gi, ''))}">${esc(s || '—')}</span>`;
const fileLink = (abs, label) => `<a href="${href(abs)}" target="_blank">${esc(label || basename(abs))}</a>`;
function media(abs, kind) {
  const h = href(abs);
  if (kind === 'video') return `<video controls preload="metadata" src="${h}"></video>`;
  if (kind === 'audio') return `<audio controls preload="none" src="${h}"></audio>`;
  if (kind === 'image') return `<img loading="lazy" src="${h}" alt="${esc(basename(abs))}">`;
  return '';
}
const section = (title, body, open = false) => `<details class="sub"${open ? ' open' : ''}><summary>${esc(title)}</summary><div class="sub-body">${body}</div></details>`;
function doc(film, rel, title) {
  const abs = join(film.dir, rel), t = readText(abs);
  if (t == null) return '';
  const body = rel.endsWith('.fountain') ? fountain(t) : rel.endsWith('.json') ? `<pre>${esc(JSON.stringify(JSON.parse(t), null, 2))}</pre>` : rel.endsWith('.csv') ? csv(t) : rel.endsWith('.md') ? markdown(t) : `<pre>${esc(t)}</pre>`;
  return section(title || rel, `<p class="path">${fileLink(abs, rel)}</p>${body}`);
}
function csv(t) {
  const rows = t.trim().split(/\r?\n/).map((line) => { const cells = []; let cur = '', q = false; for (let i = 0; i < line.length; i++) { const c = line[i]; if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; } else if (c === '"') q = true; else if (c === ',') { cells.push(cur); cur = ''; } else cur += c; } cells.push(cur); return cells; });
  return table(rows[0] || [], rows.slice(1).map((r) => r.map((c) => /^https?:/.test(c) ? `<a href="${esc(c)}" target="_blank" rel="noopener">link</a>` : esc(c))));
}

// ---------- collect ----------
function collect(dir) {
  const name = basename(dir), m = readJson(join(dir, 'production-manifest.json'));
  const storyTxt = readText(join(dir, 'story.md')), story = frontmatter(storyTxt);
  const files = walk(dir).sort((a, b) => (a.rel.includes('/') - b.rel.includes('/')) || a.rel.localeCompare(b.rel));
  const has = (rel) => existsSync(join(dir, rel));
  const listMd = (sub) => files.filter((f) => !f.dir && f.rel.startsWith(sub + '/') && f.rel.endsWith('.md')).map((f) => f.rel);
  const outputs = {};
  for (const k of ['draft', 'final']) {
    const p = m?.outputs?.[k] || (has(`out/${name}-${k}.mp4`) ? `out/${name}-${k}.mp4` : null);
    if (p) { const abs = join(dir, p); outputs[k] = { path: p, exists: existsSync(abs), size: existsSync(abs) ? statSync(abs).size : null, duration: existsSync(abs) ? duration(abs) : null }; }
  }
  const stages = Object.fromEntries(STAGES.map((s) => [s, m?.stages?.[s]?.status || (s === 'plot' && storyTxt ? 'in_progress' : 'todo')]));
  const shots = m?.shots || readJson(join(dir, 'direction/shots.json'))?.shots || [];
  return {
    name, dir, title: m?.title || story.meta.title || name, logline: story.meta.logline || '', format: m?.format || story.meta['screenplay-format'] || '',
    size: m ? `${m.width}x${m.height}@${m.fps}` : '', updated: m?.updated || files.map((f) => f.mtime).filter(Boolean).sort().at(-1) || '',
    manifest: m, story, storyTxt, files, stages, outputs, shots, listMd, has,
    reels: reelParts(dir, m), needs: needsYou(name, m),
    reviews: Object.fromEntries(REVIEWS.map((r) => [r, m?.reviews?.[r] || { status: 'pending' }])),
    counts: {
      done: STAGES.filter((s) => stages[s] === 'done').length, shots: shots.length,
      rendered: shots.filter((s) => s.status === 'rendered').length,
      lines: (m?.audio?.dialogue || []).length, voiced: (m?.audio?.dialogue || []).filter((d) => d.status === 'ok').length,
      sounds: ['ambience', 'sfx', 'music'].reduce((a, k) => a + (m?.audio?.[k] || []).length, 0),
      soundsDone: ['ambience', 'sfx', 'music'].reduce((a, k) => a + (m?.audio?.[k] || []).filter((x) => x.status === 'done').length, 0),
      characters: listMd('characters').length, locations: listMd('worldbuilding/locations').length,
    },
  };
}
function nextStep(f) {
  const st = STAGES.find((s) => f.stages[s] !== 'done');
  if (!st) return 'complete';
  const gateOf = { plot: 'plot', screenplay: 'screenplay', shots: 'director', edit: 'final_cut' }[st];
  const g = gateOf && f.reviews[gateOf]?.status;
  if (g === 'changes_requested') return `${st}: address ${gateOf} review changes`;
  return `${st} (${f.stages[st]})` + (gateOf && g !== 'approved' ? ` · ${gateOf} gate ${g}` : '');
}

// ---------- per-film tabs ----------
function overviewTab(f) {
  const m = f.manifest;
  const pipe = `<ol class="pipe">${STAGES.map((s) => `<li class="s-${f.stages[s]}"><span>${esc(s)}</span>${pill(f.stages[s])}${m?.stages?.[s]?.note ? `<small>${esc(m.stages[s].note)}</small>` : ''}</li>`).join('')}</ol>`;
  const gates = table(['gate', 'status', 'date', 'note', 'review'], REVIEWS.map((r) => [esc(r), pill(f.reviews[r].status), esc(f.reviews[r].date || ''), esc(f.reviews[r].note || ''), copyButton(reviewPrompt(f.name, r), 'Copy review prompt')]));
  const outs = ['final', 'draft'].filter((k) => f.outputs[k]?.exists).map((k) => `<figure>${media(join(f.dir, f.outputs[k].path), 'video')}<figcaption>${esc(k)} · ${fileLink(join(f.dir, f.outputs[k].path), f.outputs[k].path)} · ${f.outputs[k].duration ?? '?'} s · ${size(f.outputs[k].size)}</figcaption></figure>`).join('');
  const c = f.counts;
  const stats = [['stages done', `${c.done}/8`], ['shots rendered', `${c.rendered}/${c.shots}`], ['voice lines', `${c.voiced}/${c.lines}`], ['sounds sourced', `${c.soundsDone}/${c.sounds}`], ['characters', c.characters], ['locations', c.locations], ['TTS calls', m?.audio?.tts_calls ?? 0]];
  return `${needsStrip([f], false)}<div class="stats">${stats.map(([k, v]) => `<div><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join('')}</div>
    <p><b>Next:</b> ${esc(nextStep(f))}${m && STAGES.some((s) => f.stages[s] !== 'done') ? ` · resume with <code>/film --resume ${esc(f.name)}</code>` : ''}</p>
    ${f.logline ? `<blockquote>${esc(f.logline)}</blockquote>` : ''}
    <h3>Pipeline</h3>${pipe}<h3>Review gates</h3>${gates}
    <h3>Outputs</h3>${outs ? `<div class="grid">${outs}</div>` : ''}${outs ? '' : '<p class="muted">no rendered film yet</p>'}`;
}
function storyTab(f) {
  const parts = [];
  if (f.storyTxt) parts.push(section('Story (story.md)', markdown(f.storyTxt), true));
  const chars = f.listMd('characters');
  if (chars.length) parts.push(section(`Characters (${chars.length})`, `<div class="cards">${chars.map((r) => { const fm = frontmatter(readText(join(f.dir, r))); return `<div class="card"><h4>${esc(fm.meta.name || basename(r, '.md'))}</h4>${fm.meta.role ? `<p class="muted">${esc(fm.meta.role)}</p>` : ''}${markdown(fm.body)}<p class="path">${fileLink(join(f.dir, r), r)}</p></div>`; }).join('')}</div>`));
  const locs = f.listMd('worldbuilding/locations');
  if (locs.length) parts.push(section(`Locations (${locs.length})`, `<div class="cards">${locs.map((r) => { const fm = frontmatter(readText(join(f.dir, r))); return `<div class="card"><h4>${esc(fm.meta.name || basename(r, '.md'))}</h4>${markdown(fm.body)}<p class="path">${fileLink(join(f.dir, r), r)}</p></div>`; }).join('')}</div>`));
  for (const r of f.listMd('worldbuilding').filter((r) => !r.startsWith('worldbuilding/locations/'))) parts.push(doc(f, r));
  for (const r of f.listMd('plot')) parts.push(doc(f, r, { 'plot/beat-table.md': 'Beat table', 'plot/plot-check.md': 'Plot check', 'plot/loop-check.md': 'Story-loop check', 'plot/reel-split.md': 'Reel split' }[r] || r));
  return parts.join('') || '<p class="muted">no story files yet</p>';
}
function screenplayTab(f) {
  const parts = [], main = `screenplay/${f.name}.fountain`;
  if (f.has(main)) parts.push(section('Screenplay (assembled)', `<p class="path">${fileLink(join(f.dir, main), main)}</p>${fountain(readText(join(f.dir, main)))}`, true));
  else for (const s of f.files.filter((x) => /^screenplay\/seq-.*\.fountain$/.test(x.rel))) parts.push(doc(f, s.rel));
  for (const r of ['screenplay/scene-list.md', 'screenplay/breakdown.md']) if (f.has(r)) parts.push(doc(f, r));
  for (const r of f.files.filter((x) => /^continuity\/.*\.md$/.test(x.rel))) parts.push(doc(f, r.rel));
  return parts.join('') || '<p class="muted">no screenplay yet</p>';
}
function directionTab(f) {
  const m = f.manifest, parts = [];
  if (f.has('direction/director-card.md')) parts.push(doc(f, 'direction/director-card.md', 'Director card'));
  if (m?.scenes?.length) parts.push(section(`Scenes (${m.scenes.length})`, table(['#', 'slugline', 'set', 'time', 'renderer', 'characters', 'assets', 'status'], m.scenes.map((s) => [s.number, esc(s.slugline), esc(s.set), esc(s.time_of_day), esc(s.renderer), esc((s.characters || []).join(', ')), esc((s.assets || []).join(', ')), pill(s.status)])), true));
  if (m?.sets && Object.keys(m.sets).length) parts.push(section(`Sets (${Object.keys(m.sets).length})`, table(['set', 'status', 'glb', 'blend'], Object.entries(m.sets).map(([k, s]) => [esc(k), pill(s.status), s.glb && existsSync(join(f.dir, s.glb)) ? fileLink(join(f.dir, s.glb), s.glb) : esc(s.glb || '—'), esc(s.blend || '—')]))));
  const sj = readJson(join(f.dir, 'direction/shots.json'));
  const shotDefs = new Map((sj?.shots || []).map((s) => [s.id, s]));
  const fps = m?.fps || sj?.fps || 24, secs = (fr) => fr == null ? '?' : (fr / fps).toFixed(2);
  const camText = (c) => !c ? '' : [c.size, c.angle && `${c.angle} angle`, c.lens_mm && `${c.lens_mm} mm`, typeof c.move === 'string' ? c.move : c.move?.line || c.move?.type].filter(Boolean).join(' · ');
  if (f.shots.length) parts.push(section(`Shots (${f.shots.length})`, table(['shot', 'scene', 'set', 'time', 'camera', 'what we see', 'dialogue', 'status'], f.shots.map((s) => {
    const d = shotDefs.get(s.id) || s, start = s.start ?? d.start, end = s.end ?? d.end, sc = s.scene ?? d.scene?.number ?? d.scene;
    return [esc(s.id), esc(sc ?? ''), esc(s.set || d.set || ''), `${secs(start)}–${secs(end)} s<br><small class="muted">frames ${start}–${end}</small>`, esc(camText(d.camera)),
      [d.description, d.action && `<i>${esc(d.action)}</i>`, d.hook && `<small class="muted">hook: ${esc(d.hook)}</small>`].filter(Boolean).map((x, i) => i === 0 ? esc(x) : x).join('<br>'),
      (d.dialogue || []).map((x) => `<b>${esc(x.cue)}</b>: ${esc(x.line)}`).join('<br>'), pill(s.status || d.status || '')];
  })), true));
  for (const r of ['direction/sets.json', 'direction/shots.json']) if (f.has(r)) parts.push(doc(f, r, `${r} (raw)`));
  return parts.join('') || '<p class="muted">no direction yet</p>';
}
function assetsTab(f) {
  const m = f.manifest, parts = [];
  const glbs = f.files.filter((x) => /^export\/.*\.glb$/.test(x.rel));
  parts.push(section(`Set models (${glbs.length})`, table(['file', 'size', 'modified'], glbs.map((g) => [fileLink(g.abs, g.rel), size(g.size), esc(g.mtime.slice(0, 16).replace('T', ' '))]), 'no set glb exported yet'), glbs.length > 0));
  for (const mode of ['draft', 'final']) {
    const clips = f.files.filter((x) => x.rel.startsWith(`render/clips/${mode}/`) && x.rel.endsWith('.mp4'));
    if (clips.length) parts.push(section(`Shot clips: ${mode} (${clips.length})`, `<div class="grid">${clips.map((c) => `<figure>${media(c.abs, 'video')}<figcaption>${fileLink(c.abs, basename(c.rel, '.mp4'))} · ${size(c.size)}</figcaption></figure>`).join('')}</div>`));
  }
  const hero = f.files.filter((x) => x.rel.startsWith('render/hero/') && MEDIA_EXT[extname(x.rel)] === 'image');
  if (hero.length) parts.push(section(`Hero frames (${hero.length})`, `<div class="grid">${hero.slice(0, 60).map((h) => `<figure>${media(h.abs, 'image')}<figcaption>${esc(h.rel)}</figcaption></figure>`).join('')}</div>${hero.length > 60 ? `<p class="muted">first 60 of ${hero.length}</p>` : ''}`));
  const dl = m?.audio?.dialogue || [];
  const castRows = Object.entries(m?.cast_voices || {}).flatMap(([c, v]) => ((m.languages || []).slice(1).includes(c) && typeof v === 'object' && !v.voice ? Object.entries(v).map(([n, x]) => [`${n} [${c}]`, x]) : [[c, v]])).map(([c, v]) => [esc(c), esc(typeof v === 'string' ? v : v.voice || JSON.stringify(v)), esc(typeof v === 'object' ? v.direction || v.style || '' : '')]);
  if (castRows.length) parts.push(section(`Cast voices (${castRows.length})`, table(['character', 'voice', 'direction'], castRows)));
  parts.push(section(`Dialogue audio (${dl.length})`, table(['shot', 'character', 'line', 'voice', 'time', 'status', 'play'], dl.map((d) => [esc(d.shot), esc(d.cue), esc(d.line), esc(d.voice || ''), d.start != null ? `${d.start}–${d.end ?? '?'} s` : '', pill(d.status) + (d.mock ? ' <span class="pill s-failed">mock</span>' : ''), d.file && existsSync(join(f.dir, d.file)) ? media(join(f.dir, d.file), 'audio') : '<span class="muted">missing</span>']), 'no dialogue lines'), dl.length > 0));
  const snd = ['ambience', 'sfx', 'music'].flatMap((k) => (m?.audio?.[k] || []).map((x) => ({ ...x, kind: k })));
  parts.push(section(`Sound: ambience, SFX, music (${snd.length})`, table(['kind', 'cue', 'scene/shot', 'status', 'licence', 'credit', 'source', 'play'], snd.map((x) => [esc(x.kind), esc(x.label || x.query || ''), esc(x.shot || (x.scene != null ? `scene ${x.scene}` : '')), pill(x.status), esc(x.licence || ''), esc(x.credit || ''), x.source_url ? `<a href="${esc(x.source_url)}" target="_blank" rel="noopener">source</a>` : '', x.file && existsSync(join(f.dir, x.file)) ? media(join(f.dir, x.file), 'audio') : '']), 'no sound cues'), snd.length > 0));
  if (f.has('audio/library/LICENSES.csv')) parts.push(doc(f, 'audio/library/LICENSES.csv', 'Sound licences (LICENSES.csv)'));
  if (f.has('audio/mix.wav')) parts.push(section('Mix', `${media(join(f.dir, 'audio/mix.wav'), 'audio')}<p class="path">${fileLink(join(f.dir, 'audio/mix.wav'), 'audio/mix.wav')}${m?.audio?.mix_hash ? ` · mix hash ${esc(m.audio.mix_hash)}` : ''}</p>`, true));
  for (const r of ['audio/cast-voices.md', 'audio/sound-plan.md']) if (f.has(r)) parts.push(doc(f, r));
  return parts.join('');
}
function resultsTab(f) {
  const m = f.manifest, parts = [];
  if (!m) return '<p class="muted">no production-manifest.json yet (created by <code>node tools/manifest.mjs init</code> in the plot stage)</p>';
  const issues = [];
  for (const s of STAGES) if (m.stages[s]?.status === 'failed') issues.push(['stage', esc(s), esc(m.stages[s].note || '')]);
  for (const s of m.shots || []) if (s.status === 'failed' || s.error) issues.push(['shot', esc(s.id), esc(s.error || s.status)]);
  for (const d of m.audio?.dialogue || []) if (d.status === 'overrun') issues.push(['voice overrun', esc(`${d.shot} ${d.cue}`), esc(d.line)]);
  for (const d of m.audio?.dialogue || []) if (d.qa === 'fail' || d.qa === 'warn') issues.push([`voice QA ${d.qa}`, esc(`${d.shot} ${d.cue}`), esc((d.qa_reasons || []).join('; '))]);
  for (const k of ['ambience', 'sfx', 'music']) for (const x of m.audio?.[k] || []) if (x.status === 'needed') issues.push([`sound ${k}`, esc(x.label || ''), 'still needed']);
  parts.push(section(`Problems (${issues.length})`, table(['kind', 'item', 'detail'], issues, 'none'), true));
  parts.push(section('Stage notes', table(['stage', 'status', 'outputs', 'note'], STAGES.map((s) => [esc(s), pill(m.stages[s]?.status), esc((m.stages[s]?.outputs || []).join(', ')), esc(m.stages[s]?.note || '')])), true));
  const clipRows = (m.shots || []).flatMap((s) => Object.entries(s.clips || {}).map(([mode, c]) => [esc(s.id), esc(mode), pill(c.status), esc(c.frames ?? ''), esc(c.variant || ''), esc((c.rendered_at || '').slice(0, 16).replace('T', ' '))]));
  parts.push(section('Render results', table(['shot', 'mode', 'status', 'frames', 'variant', 'rendered'], clipRows, 'nothing rendered yet')));
  const tl = m.timeline || {};
  parts.push(section('Edit timeline', table(['#', 'shot', 'in', 'out', 'transition'], (tl.items || []).map((it, i) => [i + 1, esc(it.shot), esc(it.in ?? ''), esc(it.out ?? ''), esc(it.transition ? `${it.transition.type} ${it.transition.frames ?? ''}` : 'cut')])) + `<p class="muted">compositor ${esc(tl.compositor || '')}</p>`));
  // read-only views of the delivered-file check (manifest qc), publish prep (publish/publish.json) and the captured style (direction/style.json)
  const qcRows = Object.entries(m.qc?.files || {}).map(([p, r]) => [esc(p), pill(r.status, r.status === 'fail' ? 'changes_requested' : r.status === 'pass' ? 'approved' : 'pending'), esc(r.report || '')]);
  if (qcRows.length) parts.push(section(`Delivered-file check (${qcRows.length})`, table(['file', 'status', 'report'], qcRows)));
  const pub = readJson(join(f.dir, 'publish/publish.json'));
  if (pub) parts.push(section('Publish prep (nothing is posted)', `${pub.encodes ? table(['encode', 'detail'], Object.entries(pub.encodes).map(([k, v]) => [esc(k), esc(typeof v === 'string' ? v : JSON.stringify(v))])) : ''}${f.has('publish/CHECKLIST.md') ? doc(f, 'publish/CHECKLIST.md', 'Publish checklist') : ''}`));
  const sty = readJson(join(f.dir, 'direction/style.json'));
  if (sty) parts.push(section('Captured style', kv(Object.fromEntries(Object.entries(sty).filter(([, v]) => typeof v !== 'object')))));
  if (f.has('out/credits.txt')) parts.push(doc(f, 'out/credits.txt', 'End credits'));
  parts.push(section('production-manifest.json (raw)', `<pre>${esc(JSON.stringify(m, null, 2))}</pre>`));
  return parts.join('');
}
function filesTab(f) {
  const rows = f.files.map((x) => {
    if (x.dir) return [`<span class="muted">${esc(x.rel)}</span>`, '', `<span class="muted">${x.files} item(s), not listed</span>`];
    const ext = extname(x.rel).toLowerCase(), kind = MEDIA_EXT[ext];
    let view = '';
    if (kind) view = kind === 'audio' ? media(x.abs, kind) : `<details><summary>${kind === 'video' ? 'play' : 'view'}</summary>${media(x.abs, kind)}</details>`;
    else if (TEXT_EXT.has(ext) && x.size < 300000) {
      const t = readText(x.abs) || '';
      let body;
      try { body = ext === '.fountain' ? fountain(t) : ext === '.md' ? markdown(t) : ext === '.csv' ? csv(t) : ext === '.json' ? `<pre>${esc(JSON.stringify(JSON.parse(t), null, 2))}</pre>` : `<pre>${esc(t)}</pre>`; } catch { body = `<pre>${esc(t)}</pre>`; }
      view = `<details><summary>read</summary>${body}</details>`;
    }
    return [fileLink(x.abs, x.rel), size(x.size), view];
  });
  // group by top folder: a header row before each group
  const grouped = []; let last = null;
  f.files.forEach((x, i) => { const top = x.rel.includes('/') ? x.rel.split('/')[0] + '/' : '(project root)'; if (top !== last) { grouped.push([`<b>${esc(top)}</b>`, '', '']); last = top; } grouped.push(rows[i]); });
  return `<input class="filter" placeholder="filter files…" oninput="filterRows(this)">` + table(['file', 'size', 'view'], grouped, 'empty folder');
}

// ---------- review buttons, Needs you, reel parts, storage ----------
// A button that copies a ready prompt. navigator.clipboard needs a secure context (a file:// page often is not one): when it is missing
// or refuses, the prompt appears in a visible, selected textarea next to the button so it can be copied by hand.
const copyButton = (prompt, label = 'Copy prompt') => `<span class="cp"><button type="button" class="copy" data-prompt="${esc(prompt)}" onclick="copyPrompt(this)">${esc(label)}</button></span>`;
const SEV_ORDER = { block: 0, ask: 1, todo: 2 };
function needsStrip(films, withName = true) {
  const rows = films.flatMap((f) => (f.needs || []).map((n) => ({ f, n }))).sort((a, b) => SEV_ORDER[a.n.severity] - SEV_ORDER[b.n.severity]);
  if (!rows.length) return `<div class="needs ok"><b>Needs you</b> <span class="muted">nothing is waiting for you${films.length === 1 ? '' : ' in any project'}</span></div>`;
  return `<div class="needs"><b>Needs you (${rows.length})</b><ul>${rows.map(({ f, n }) => `<li class="sev-${n.severity}">${withName ? `<a href="#film-${esc(f.name)}" onclick="openFilm('film-${esc(f.name)}');return false"><code>${esc(f.name)}</code></a> ` : ''}${pill(n.kind, n.severity)} ${esc(n.text)} ${copyButton(n.prompt, n.kind === 'gate' ? 'Copy review prompt' : 'Copy prompt')}</li>`).join('')}</ul></div>`;
}
const FFMPEG = hasFfmpeg();
const stripCache = new Map();
const strip = (f, file) => { const k = file?.abs; if (!stripCache.has(k)) stripCache.set(k, frameStrip(f.dir, file, { ffmpeg: FFMPEG, noFrames: NO_FRAMES })); return stripCache.get(k); };
function stripHtml(label, st) {
  if (st.status !== 'ok') return `<p class="muted">first-second strip (${esc(label)}): ${esc(st.note || st.status)}</p>`;
  const g = st.gate, verdict = g?.checked ? (g.pass ? pill('first-second gate: pass', 'approved') : pill(`first-second gate: ${(g.reasons || []).map((r) => r.id).join(', ') || 'fail'}`, 'changes_requested')) : '';
  return `<div class="strip"><small class="muted">first second of the ${esc(label)} file ${verdict}${st.cached ? '' : ' <i>(new)</i>'}</small><div>${st.frames.map((x) => `<figure><img src="${x.uri}" alt="frame at ${x.t} s"><figcaption>${x.t} s</figcaption></figure>`).join('')}</div>${g?.reasons?.length ? `<ul class="muted">${g.reasons.map((r) => `<li>${esc(r.message || r.id)}</li>`).join('')}</ul>` : ''}</div>`;
}
const LOOP_LABEL = [['stakes', 'Stakes'], ['big_question', 'Big question'], ['head_fake', 'Head fake'], ['rehook', 'Rehook']];
function reelsTab(f) {
  const parts = f.reels || [];
  const approval = f.reviews.final_cut?.cuts?.reels;
  const head = `<p>${parts.length} part(s) of the reels cut${approval ? ` · final_cut gate for the reels: ${pill(approval, approval)}` : ''} · ${f.outputs.final?.exists ? 'full film: ' + fileLink(join(f.dir, f.outputs.final.path), 'final') : 'no full film yet'}${FFMPEG || NO_FRAMES ? '' : ' · <b>ffmpeg not found: the first-second strips are skipped</b>'}</p>`;
  const cards = parts.map((p, i) => {
    const next = parts[i + 1];
    const loop = table(['step', 'text'], LOOP_LABEL.map(([k, l]) => [esc(l), p.steps[k] ? esc(p.steps[k]) : '<span class="muted">missing</span>']));
    const players = ['draft', 'final'].map((k) => (p[k]?.exists ? `<figure>${media(p[k].abs, 'video')}<figcaption>${esc(k)} · ${fileLink(p[k].abs, p[k].path)} · ${p[k].duration != null ? p[k].duration.toFixed(2) : '?'} s · ${size(p[k].size)}${p[k].captions != null ? ` · ${p[k].captions} caption(s)` : ''}</figcaption></figure>` : `<figure class="empty"><span class="muted">no ${esc(k)} file for this part</span></figure>`)).join('');
    const src = p.final?.exists ? ['final', p.final] : p.draft?.exists ? ['draft', p.draft] : [null, null];
    return `<div class="reelpart"><h3>Part ${p.part}${p.title ? ` · ${esc(p.title)}` : ''} ${p.estimate_s != null ? `<small class="muted">~${p.estimate_s} s planned</small>` : ''} ${p.qc ? pill(`file check: ${p.qc.status}`, p.qc.status === 'fail' ? 'changes_requested' : p.qc.status === 'pass' ? 'approved' : 'pending') : ''}</h3>
      <div class="grid">${players}</div>
      ${stripHtml(src[0] || 'part', src[0] ? strip(f, src[1]) : { status: 'missing_file', note: 'no rendered file for this part yet' })}
      ${loop}
      ${p.steps.rehook && next ? `<p class="muted">rehook of part ${p.part} → big question of part ${next.part}: <b>${esc(p.steps.rehook)}</b> → <b>${esc(next.steps.big_question || '(missing)')}</b></p>` : ''}
      ${p.cut_point ? `<p class="muted">cut point: ${esc(p.cut_point)}</p>` : ''}
      ${p.shots.length ? `<p class="muted">shots: ${p.shots.map((s) => `${esc(s.shot)}[${esc(s.in)}:${esc(s.out)}]${s.reel_only ? '*' : ''}`).join(' ')}${p.shots.some((s) => s.reel_only) ? ' (* reel-only shot)' : ''}</p>` : ''}
      ${copyButton(reviewPrompt(f.name, 'final_cut', { cut: 'reels' }).replace('Review gate', `Part ${p.part}: review gate`), 'Copy review prompt')}</div>`;
  }).join('');
  return head + cards;
}
function storagePanel(rows) {
  const total = rows.reduce((a, r) => a + r.bytes, 0);
  const body = table(['what', 'size', 'files', 'safe to clear?', 'why', 'command (run it yourself)'], rows.map((r) => [esc(r.label), esc(sizeText(r.bytes)), esc(r.files), r.safe ? pill('safe', 'approved') : pill('keep', 'pending'), esc(r.why), r.cmd ? `<code>${esc(r.cmd)}</code>` : '<span class="muted">no command: not safe to clear casually</span>']), 'nothing large lives under films/ or the venvs');
  return `<details class="sub storage"><summary>Storage (${esc(sizeText(total))} in ${rows.length} place(s))</summary><div class="sub-body"><p class="muted">Sizes only. This dashboard never deletes anything: "safe" means it can be made again; the command is for you to run if you want the space back.</p>${body}</div></details>`;
}

// ---------- page ----------
const CSS = `
:root{--bg:#f6f7f9;--fg:#1d2330;--mut:#667085;--card:#fff;--line:#e3e6ec;--acc:#3b5bdb;--ok:#2f9e44;--run:#e67700;--bad:#e03131;--todo:#adb5bd}
@media(prefers-color-scheme:dark){:root{--bg:#14171d;--fg:#e6e8ec;--mut:#98a2b3;--card:#1c2028;--line:#2c323d;--acc:#7c9cff}}
*{box-sizing:border-box}body{margin:0;font:15px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans","Noto Sans Malayalam",sans-serif;background:var(--bg);color:var(--fg)}
header{padding:24px 32px 8px}h1{margin:0;font-size:24px}header p{margin:4px 0;color:var(--mut)}main{padding:8px 32px 48px;max-width:1400px}
h2{font-size:18px;margin:0}h3{font-size:15px;margin:22px 0 8px}h4{margin:0 0 4px}a{color:var(--acc)}code{font:13px ui-monospace,Consolas,monospace;background:var(--line);padding:1px 4px;border-radius:4px}
table{border-collapse:collapse;width:100%;background:var(--card)}th,td{border-bottom:1px solid var(--line);padding:6px 10px;text-align:left;vertical-align:top}th{font-size:12px;text-transform:uppercase;letter-spacing:.03em;color:var(--mut);font-weight:600}
.scroll{overflow-x:auto;border:1px solid var(--line);border-radius:8px;margin:6px 0 12px}.scroll table{border:0}
table.kv{width:auto;margin:4px 0 12px;border:1px solid var(--line);border-radius:8px}table.kv th{text-transform:none;font-size:13px}
.summary tbody tr{cursor:pointer}.summary tbody tr:hover{background:var(--bg)}
.pill{display:inline-block;padding:1px 8px;border-radius:999px;font-size:12px;background:var(--line);color:var(--fg);white-space:nowrap}
.s-done,.s-approved,.s-ok,.s-rendered{background:#d3f9d8;color:#1b5e20}.s-in_progress,.s-pending,.s-planned,.s-needed{background:#fff3bf;color:#7a4a00}
.s-failed,.s-changes_requested,.s-overrun,.s-stale{background:#ffe3e3;color:#8b1a1a}.s-todo,.s-none{background:var(--line);color:var(--mut)}
.dots{display:flex;gap:3px}.dots i{width:12px;height:12px;border-radius:3px;background:var(--todo)}.dots i.s-done{background:var(--ok)}.dots i.s-in_progress{background:var(--run)}.dots i.s-failed{background:var(--bad)}
details.film{background:var(--card);border:1px solid var(--line);border-radius:12px;margin:16px 0;overflow:hidden}details.film>summary{padding:14px 18px;cursor:pointer;display:flex;gap:12px;align-items:center;flex-wrap:wrap}
details.film>summary small{color:var(--mut)}.tabs{display:flex;gap:2px;border-bottom:1px solid var(--line);padding:0 12px;flex-wrap:wrap;background:var(--bg)}
.tabs button{border:0;background:none;padding:10px 14px;font:inherit;color:var(--mut);cursor:pointer;border-bottom:2px solid transparent}.tabs button.on{color:var(--fg);border-color:var(--acc);font-weight:600}
.panel{display:none;padding:16px 20px}.panel.on{display:block}
details.sub{border:1px solid var(--line);border-radius:8px;margin:10px 0;background:var(--card)}details.sub>summary{padding:8px 12px;cursor:pointer;font-weight:600}.sub-body{padding:4px 14px 12px}
.stats{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px;margin-bottom:12px}.stats div{border:1px solid var(--line);border-radius:8px;padding:10px 12px}.stats b{display:block;font-size:20px}.stats span{color:var(--mut);font-size:12px}
.pipe{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.pipe li{border:1px solid var(--line);border-left:4px solid var(--todo);border-radius:6px;padding:8px 10px;display:flex;flex-direction:column;gap:4px}
.pipe li.s-done{border-left-color:var(--ok);background:none;color:inherit}.pipe li.s-in_progress{border-left-color:var(--run);background:none;color:inherit}.pipe li.s-failed{border-left-color:var(--bad);background:none;color:inherit}.pipe small{color:var(--mut);font-size:12px}.pipe .pill{align-self:flex-start}.fn-title{text-align:center;margin:0 0 28px;padding-bottom:16px;border-bottom:1px dashed var(--line)}.fn-title h3{text-transform:uppercase;margin:0 0 6px}.fn-title p{margin:2px 0}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px}.card{border:1px solid var(--line);border-radius:8px;padding:12px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:12px}figure{margin:0 0 12px}figcaption{font-size:12px;color:var(--mut)}video,img{width:100%;max-width:720px;border-radius:6px;background:#000}audio{height:32px;max-width:260px}
pre{background:var(--bg);border:1px solid var(--line);border-radius:6px;padding:10px;overflow:auto;max-height:480px;font:12.5px/1.45 ui-monospace,Consolas,monospace}
blockquote{margin:8px 0;padding:6px 14px;border-left:3px solid var(--acc);color:var(--mut)}.muted{color:var(--mut)}.path{font-size:12px;color:var(--mut);margin:2px 0 8px}
.md h3,.md h4,.md h5{margin:16px 0 6px}
.fountain{font:14px/1.5 "Courier Prime","Courier New",monospace;max-width:640px;margin:8px auto;padding:24px 32px;background:var(--card);border:1px solid var(--line);border-radius:4px}
.fn-head{font-weight:700;margin:22px 0 10px;text-transform:uppercase}.fn-num{display:inline-block;min-width:2.2em;color:var(--mut)}.fn-action{margin:0 0 12px}.fn-cue{margin:12px 0 0 38%;text-transform:uppercase}
.fn-paren{margin-left:30%}.fn-dlg{margin:0 18% 0 22%}.fn-trans{text-align:right;margin:12px 0;text-transform:uppercase}.fn-note{color:var(--mut);font-size:12px;margin:-6px 0 10px;font-family:system-ui,sans-serif}.fn-section{color:var(--acc);font-weight:600;margin:18px 0 6px;font-family:system-ui,sans-serif}
.filter{width:100%;max-width:360px;padding:6px 10px;border:1px solid var(--line);border-radius:6px;background:var(--card);color:var(--fg);margin:4px 0 8px}
`;
const CSS2 = `
.needs{border:1px solid var(--line);border-left:4px solid #d9822b;border-radius:8px;background:var(--card);padding:8px 14px;margin:10px 0}.needs.ok{border-left-color:#3a9d5d}.needs ul{margin:6px 0;padding-left:0;list-style:none}
.needs li{padding:4px 0;border-top:1px solid var(--line)}.needs li.sev-block{border-left:3px solid #c0392b;padding-left:8px}.needs li.sev-ask{border-left:3px solid #d9822b;padding-left:8px}
.cp{display:inline-block}.cp button{font:inherit;font-size:12px;padding:2px 8px;border:1px solid var(--line);border-radius:6px;background:var(--card);color:var(--fg);cursor:pointer}.cp textarea{display:block;width:100%;min-width:320px;height:7em;margin-top:4px;font:12px monospace;background:var(--card);color:var(--fg);border:1px solid var(--acc);border-radius:6px}
.reelpart{border:1px solid var(--line);border-radius:8px;padding:6px 14px;margin:10px 0}.strip>div{display:flex;gap:6px;flex-wrap:wrap}.strip figure{margin:0}.strip img{display:block;border:1px solid var(--line);border-radius:3px}.strip figcaption{font-size:11px;color:var(--mut);text-align:center}
.grid figure.empty{display:flex;align-items:center;padding:10px}.storage{margin:10px 0}
`;
const JS = `
function copyPrompt(b){var t=b.dataset.prompt,w=b.parentElement;function fallback(){var o=w.querySelector('textarea');if(!o){o=document.createElement('textarea');o.readOnly=true;o.setAttribute('aria-label','prompt to copy by hand');w.appendChild(o);}o.value=t;o.focus();o.select();try{if(document.execCommand&&document.execCommand('copy')){b.textContent='Copied (or press Ctrl+C)';return;}}catch(e){}b.textContent='Copy it by hand (Ctrl+C)';}
if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(t).then(function(){b.textContent='Copied';var o=w.querySelector('textarea');if(o)o.remove();},fallback);}else{fallback();}}
function tab(b,id){const f=b.closest('.film');f.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on',x===b));f.querySelectorAll('.panel').forEach(p=>p.classList.toggle('on',p.dataset.tab===id));}
function openFilm(id){const d=document.getElementById(id);if(d){d.open=true;d.scrollIntoView({behavior:'smooth'});}}
function filterRows(i){const q=i.value.toLowerCase();i.parentElement.querySelectorAll('tbody tr').forEach(r=>r.style.display=r.textContent.toLowerCase().includes(q)?'':'none');}
`;
function page(films, storage = []) {
  const summary = table(['project', 'title / logline', 'format', 'pipeline', 'next', 'gates', 'shots', 'voices', 'sound', 'final film', 'updated'], films.map((f) => [
    `<a href="#film-${esc(f.name)}" onclick="openFilm('film-${esc(f.name)}');return false"><b>${esc(f.name)}</b></a>`,
    `<b>${esc(f.title)}</b>${f.logline ? `<br><small class="muted">${esc(f.logline)}</small>` : ''}`,
    esc([f.format, f.size].filter(Boolean).join(' · ')),
    `<div class="dots" title="${esc(STAGES.map((s) => `${s}: ${f.stages[s]}`).join('\n'))}">${STAGES.map((s) => `<i class="s-${f.stages[s]}"></i>`).join('')}</div><small>${f.counts.done}/8 done</small>`,
    esc(nextStep(f)),
    REVIEWS.map((r) => pill(`${r}: ${f.reviews[r].status}`, f.reviews[r].status)).join(' '),
    `${f.counts.rendered}/${f.counts.shots}`, `${f.counts.voiced}/${f.counts.lines}`, `${f.counts.soundsDone}/${f.counts.sounds}`,
    f.outputs.final?.exists ? `${fileLink(join(f.dir, f.outputs.final.path), 'final')} · ${f.outputs.final.duration ?? '?'} s` : f.outputs.draft?.exists ? `${fileLink(join(f.dir, f.outputs.draft.path), 'draft')} · ${f.outputs.draft.duration ?? '?'} s` : '<span class="muted">—</span>',
    esc((f.updated || '').slice(0, 16).replace('T', ' ')),
  ]), 'no projects');
  const ALL_TABS = [['overview', 'Overview', overviewTab], ['story', 'Story', storyTab], ['screenplay', 'Screenplay', screenplayTab], ['direction', 'Direction', directionTab], ['reels', 'Reel parts', reelsTab, (f) => !!f.reels], ['assets', 'Assets', assetsTab], ['results', 'Results', resultsTab], ['files', `Files`, filesTab]];
  const blocks = films.map((f) => { const TABS = ALL_TABS.filter((t) => !t[3] || t[3](f)); return `<details class="film" id="film-${esc(f.name)}"><summary><h2>${esc(f.title)}</h2><code>${esc(f.name)}</code><div class="dots">${STAGES.map((s) => `<i class="s-${f.stages[s]}"></i>`).join('')}</div><small>${esc(nextStep(f))}</small></summary>
    <nav class="tabs">${TABS.map(([id, label], i) => `<button class="${i ? '' : 'on'}" onclick="tab(this,'${id}')">${esc(label)}${id === 'files' ? ` (${f.files.filter((x) => !x.dir).length})` : ''}</button>`).join('')}</nav>
    ${TABS.map(([id, , fn], i) => `<section class="panel${i ? '' : ' on'}" data-tab="${id}">${fn(f)}</section>`).join('')}</details>`; }).join('\n');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Claude Movie Studio · projects</title><style>${CSS}${CSS2}</style></head>
<body><header><h1>Claude Movie Studio · projects</h1><p>${films.length} project(s) in <code>${esc(relative(ROOT, filmsDir) || filmsDir)}</code> · generated ${esc(new Date().toISOString().slice(0, 16).replace('T', ' '))} UTC by <code>node tools/dashboard.mjs</code> · click a project to open its details</p></header>
<main>${needsStrip(films)}<div class="summary">${summary}</div>${storagePanel(storage)}${blocks}</main><script>${JS}</script></body></html>`;
}

// ---------- main ----------
if (!existsSync(filmsDir)) { console.error(`dashboard: no folder ${filmsDir}`); process.exit(1); }
function loadFilms() {
  stripCache.clear();
  return readdirSync(filmsDir).map((n) => join(filmsDir, n))
    .filter((d) => statSync(d).isDirectory() && (existsSync(join(d, 'story.md')) || existsSync(join(d, 'production-manifest.json'))))
    .filter((d) => !only || only.includes(basename(d)))
    .map(collect)
    .sort((a, b) => (a.name.startsWith('_') - b.name.startsWith('_')) || String(b.updated).localeCompare(String(a.updated)));
}
const storageOf = (films) => storageRows(ROOT, filmsDir, films.map((f) => f.name));
function build(films) {
  mkdirSync(outDir, { recursive: true });
  writeFileSync(outFile, page(films, storageOf(films)));
  console.log(`dashboard: ${films.length} project(s) -> ${relative(ROOT, outFile) || outFile}`);
  for (const f of films) console.log(`  ${f.name.padEnd(20)} ${String(f.counts.done).padStart(1)}/8 stages  next: ${nextStep(f)}${f.needs.length ? `  needs you: ${f.needs.length}` : ''}${f.reels ? `  reel parts: ${f.reels.length}` : ''}`);
}
const films = loadFilms();
if (!films.length) { console.error(`dashboard: no projects in ${filmsDir}${only ? ` matching ${only.join(',')}` : ''}`); process.exit(1); }
if (argv.includes('--json')) {
  console.log(JSON.stringify(films.map((f) => ({ name: f.name, title: f.title, logline: f.logline, format: f.format, stages: f.stages, reviews: Object.fromEntries(REVIEWS.map((r) => [r, f.reviews[r].status])), counts: f.counts, outputs: f.outputs, next: nextStep(f), files: f.files.filter((x) => !x.dir).length,
    needs: f.needs.map(({ prompt, ...n }) => n),
    reels: f.reels && f.reels.map((p) => ({ part: p.part, title: p.title, steps: p.steps, cut_point: p.cut_point, shots: p.shots, draft: p.draft && { path: p.draft.path, exists: p.draft.exists, duration: p.draft.duration }, final: p.final && { path: p.final.path, exists: p.final.exists, duration: p.final.duration }, approval: p.approval, qc: p.qc })),
    storage: storageOf([f]).map(({ cmd, ...r }) => r) })), null, 2));
  process.exit(0);
}
try { build(films); } catch (e) { console.error(`dashboard: cannot write ${outFile}: ${e.message}`); process.exit(1); }
if (WATCH) {
  // polling, no dependencies: one hash over path/size/mtime of everything under films/ (the page itself and the frame cache are left out)
  const sig = () => treeSignature(filmsDir, new Set([outFile]));
  let last = sig(), builds = 1;
  console.log(`dashboard: watching ${relative(ROOT, filmsDir) || filmsDir} every ${INTERVAL_S} s (Ctrl-C to stop)`);
  const timer = setInterval(() => {
    const now = sig();
    if (now === last) return;
    last = now;
    try { const fs = loadFilms(); if (fs.length) { builds++; console.log(`dashboard: change detected, rebuild #${builds}`); build(fs); last = sig(); } } catch (e) { console.error(`dashboard: rebuild failed: ${e.message}`); }
  }, INTERVAL_S * 1000);
  const stop = () => { clearInterval(timer); console.log(`dashboard: stopped after ${builds} build(s)`); process.exit(0); };
  process.on('SIGINT', stop); process.on('SIGTERM', stop);
}
