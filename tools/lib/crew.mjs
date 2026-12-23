// The authored direction, generated views and local playback decisions have separate lifetimes.
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { join, resolve, relative, isAbsolute } from 'node:path';
import { createHash } from 'node:crypto';
import { hasAudioItems } from './timeline.mjs';
import { checkPerformance } from './performance.mjs';
import { rehearsal } from './crew_player.mjs';
import { guard } from './canon.mjs';
import { languagesOf, resolveLang, audioView, dialogueRows } from './lang.mjs';

export const planFile = 'direction/crew.json';
export const desk = 'render/review/crew';
const read = (root, name, fallback) => existsSync(join(root,name))
  ? JSON.parse(readFileSync(join(root,name),'utf8').replace(/^\uFEFF/, '')) : fallback;
const digest = x => createHash('sha256').update(Buffer.isBuffer(x) ? x : JSON.stringify(x)).digest('hex');
const filled = x => typeof x === 'string' && x.trim() && !/^(todo|tbd|pending|\?)$/i.test(x.trim());
const fields = (obj, keys) => keys.split(' ').filter(k => !filled(obj?.[k]));
const unique = values => [...new Set(values)];
const array = xs => (xs || []).map(x => typeof x === 'string' ? x : x.name || x.id).filter(Boolean);
const assetsFor = s => unique([...array(s.characters), s.location || s.set, ...array(s.props)].filter(Boolean));
const fmt = x => typeof x === 'string' ? x : JSON.stringify(x);
const line = (...cells) => cells.filter(Boolean).join(' · ');
const key = (r) => r.shot + '_' + String(r.n).padStart(2,'0');

export function inputs(dir) {
  const m = read(dir, 'production-manifest.json');
  const film = read(dir, 'direction/shots.json');
  if (!m || !film?.shots?.length) throw Error('Run manifest init and prepare direction/shots.json first');
  guard(dir, m);
  checkPerformance(dir,film);
  const canon = read(dir, 'openspec/active.json', {rules:[]});
  const cuts = read(dir, 'direction/cuts.json', {cuts:[]}).cuts;
  const parts = cuts.find(c => c.id === 'reels')?.parts || [];
  const plan = read(dir, planFile);
  return {dir, m, film, canon, parts, plan};
}

export function template({film, parts, canon}) {
  const assets = Object.fromEntries(unique(film.shots.flatMap(assetsFor)).map(name => {
    const look = canon.rules.find(r => r.subject === name && r.domain === 'costumes' && r.ref);
    return [name,{continuity:look?.value || '', ref:look?.ref || ''}];
  }));
  const reels = Object.fromEntries(parts.map(p => [p.part,{
    hook:'', turn:p.steps?.head_fake || '', payoff:'', end:p.cut_point || '', score:''
  }]));
  const shots = Object.fromEntries(film.shots.map(s => [s.id,{
    from:'', to:'', acting:'', camera:'', cut:'', risk:'', proof:''
  }]));
  const style = 'Anime light-novel illustration. Follow the character sheets, use expressive faces and painted environments, and hold compositions until a gesture, discovery or line motivates a change.';
  return {version:1, style, score:'', assets, reels, shots};
}

// Media is local and fingerprints are cached only for this invocation.
function fingerprint(dir) {
  const root = realpathSync(dir), cache = new Map();
  return file => {
    if (!filled(file) || isAbsolute(file)) return null;
    if (!cache.has(file)) {
      const path = resolve(root, file);
      if (!existsSync(path)) return null;
      const rel = relative(root, realpathSync(path));
      if (rel.startsWith('..') || isAbsolute(rel) || !statSync(path).isFile() || !statSync(path).size) return null;
      cache.set(file, digest(readFileSync(path)));
    }
    return cache.get(file);
  };
}

export function inspect({dir, m, film, canon, parts, plan}) {
  if (plan?.version !== 1) throw Error('Expected direction/crew.json v1. Run crew init first.');
  const history = read(dir, desk+'/decisions.json', []);
  const last = new Map(history.map(h => [h.id,h]));
  const reviews = [], issues = [], hash = fingerprint(dir);
  const missing = (id, obj, required) => {
    const keys = fields(obj,required);
    if (keys.length) issues.push(id+' needs '+keys.join(', '));
  };
  const review = (id, evidence, problem) => {
    const token = digest(evidence), old = last.get(id);
    const status = problem ? 'blocked' : !old ? 'pending' : old.token !== token ? 'stale' : old.status;
    reviews.push({id, token, status, problem, note:old?.note});
    if (status !== 'approved') issues.push(id+' '+status+(problem?' — '+problem:''));
    return token;
  };
  const pages = {};
  const add = (file, ...lines) => (pages[file] ||= []).push(...lines,'');
  const roles = ['Supervisor','Creative Director','Storyboard Artist','Asset Manager','Image Prompter','Previz Artist','Video Prompter','Editor'];
  const files = ['plan','bible','shots','assets','image-prompts','previz','video-prompts','takes'];
  files.forEach((f,i) => add(f,'# 0'+i+' '+roles[i]+' — '+film.title,
    'Private working copy. Regenerate from '+planFile+'. '+(files[i+1]?'Next → '+files[i+1]+'.md':'Return failed shots to their owner.')));
  missing('Direction',plan,'style score');
  const shots = new Map(film.shots.map(s => [s.id,s]));
  if (shots.size !== film.shots.length) issues.push('Duplicate shot ID');
  if (m.cuts?.some(c=>c.id==='reels') && !parts.length) issues.push('Run cut_plan for the reel breakdown');
  const trims = [...(m.timeline?.items || []),...parts.flatMap(p=>p.shots)];
  const full = m.timeline?.items?.filter(i=>i.shot).map(i=>i.shot) || [];
  const reels = parts.flatMap(p=>p.shots.map(x=>x.shot));
  const all = unique([...full,...reels]);
  if (!all.length) issues.push('No shots selected in the timeline or reels');
  for (const id of all) if (!shots.has(id)) issues.push('Unknown shot '+id);
  for (const id of Object.keys(plan.shots)) if (!shots.has(id)) issues.push('Retired shot in crew plan '+id);
  add('bible','## Direction',plan.style,plan.score,'## Story rules',
    ...canon.rules.filter(r=>r.level==='locked' && !r.id.endsWith('-action')).map(r=>'- '+r.id+' — '+fmt(r.value)));
  for (const p of parts) {
    const arc = plan.reels[p.part];
    missing('Part '+p.part,arc,'hook turn payoff end score');
    if (!p.shots.length) issues.push('Empty part '+p.part);
    add('bible','## Part '+p.part+' · '+p.duration_s+'s',p.steps?.big_question,
      ...Object.entries(arc||{}).map(([k,v])=>'- '+k+' — '+v),p.shots.map(x=>x.shot).join(' → '));
  }
  const refs = new Map();
  for (const name of unique(film.shots.flatMap(assetsFor))) {
    const a = plan.assets[name];
    missing('Asset '+name,a,'continuity');
    const ref = hash(a?.ref);
    if (a?.ref && !ref) issues.push('Missing reference for '+name+' — '+a.ref);
    refs.set(name,[a,ref]);
    add('assets','## '+name,a?.continuity,a?.ref,film.shots.filter(s=>assetsFor(s).includes(name)).map(s=>s.id).join(', '));
  }
  review('assets',[...refs],issues.some(x=>/^(Asset|Missing reference)/.test(x))?'resolve asset notes and references':'');
  const listening = rehearsal({dir,film,plan,parts},hash);
  if (listening) {
    issues.push(...listening.notes);
    add('shots','## Rehearsal only · '+listening.total+'s','Open rehearsal.html to check these timings against the recordings.');
    for (const p of listening.sections) {
      add('shots','### Part '+p.part,p.note,...p.shots.map(s=>'- '+s.rehearsalStart+'–'+s.end+'s · '+s.id+' · '+s.cut));
    }
  }
  const canonKey = digest(canon);
  const voiceTokens = new Map();
  const langs = languagesOf(m).length ? languagesOf(m) : [undefined];
  for (const code of langs) {
    const L = resolveLang(m,code), label = code || 'primary';
    const {rows} = dialogueRows(dir,m,film,L);
    const audio = audioView(m,L).audio || {};
    const tokens = [];
    for (const actor of unique(rows.map(r=>r.cue))) {
      add('takes','## '+actor+' · '+label,...rows.filter(r=>r.cue===actor).map(r=>'- '+line(key(r),r.line,r.direction,r.window_s+'s')));
    }
    add('takes','## Dialogue · '+label);
    for (const r of rows.filter(r=>all.includes(r.shot))) {
      const e = audio.dialogue?.find(x=>x.file===r.file && x.shot===r.shot && x.cue===r.cue && x.line===r.line);
      const wav = hash(r.file);
      const shot = shots.get(r.shot);
      const start = Math.round(e?.start * film.fps), end = start + Math.ceil(e?.dur * film.fps);
      const clipped = !Number.isFinite(end) || !(e?.dur>0) || start<r.start || end>r.end ||
        trims.filter(it=>it.shot===r.shot).some(it=>start<shot.start+(it.in??0) || end>shot.start+(it.out??(shot.end-shot.start)));
      const bad = clipped || !e || e.mock || e.hash!==r.hash || e.status!=='ok' || e.volume===0 || e.qa!==r.qa || !wav || r.wav!=='ok' || r.overrun || !['pass','warn'].includes(r.qa);
      const id = 'voice/'+label+'/'+key(r);
      const t = review(id,[r,wav,e?.start,e?.end,e?.volume,plan.shots[r.shot]?.acting],bad?'check WAV, line, timing and voice QA':'');
      tokens.push(t);
      if (!voiceTokens.has(r.shot)) voiceTokens.set(r.shot,[]);
      voiceTokens.get(r.shot).push(t);
      add('takes',line(id,r.cue,r.line,r.direction,r.window_s+'s',r.file,r.wav,r.qa));
    }
    for (const e of audio.dialogue || []) {
      if (e.file && all.includes(e.shot) && !rows.some(r=>r.file===e.file && r.shot===e.shot && r.line===e.line && r.cue===e.cue))
        issues.push(label+' '+e.shot+' has an unmatched dialogue entry — '+e.cue);
    }
    const tracks = [...(audio.music||[]),...(audio.ambience||[]),...(audio.sfx||[])];
    const mixes = full.length && hasAudioItems({audio}) ? [audio.mix] : [];
    if (hasAudioItems({audio}) && code===langs[0]) for (const p of parts) mixes.push(audio.cut_mixes?.reels?.find(x=>x.part===p.part)?.file);
    const files = [...mixes,...tracks.map(t=>t.file)];
    const sounds = files.map(f=>[f,hash(f)]);
    review('sound/'+label,[plan.score,plan.reels,tokens,tracks,sounds,m.timeline,parts],
      plan.score!=='unscored' && !audio.music?.length?'score missing from manifest':
      sounds.some(([,h])=>!h)?'missing sound source or mix':'');
    add('takes','## Sound · '+label,plan.score,...files);
  }
  for (const s of film.shots) {
    const id = s.id, d = plan.shots[id] || {}, names = assetsFor(s);
    const heading = '## '+id+' · frames '+s.start+'–'+s.end+' · '+(s.location || s.set);
    const action = fmt(s.action || s.description || s.reads || '');
    const lens = line(s.camera?.size,s.camera?.angle,s.camera?.lens_mm && s.camera.lens_mm+'mm');
    const frame = line(lens,d.camera);
    const motion = line(d.from,'→',d.to,d.acting);
    const speech = (s.dialogue||[]).map(x=>line(x.cue,x.line,'frames '+x.start+'–'+x.end));
    missing(id,d,'from to acting camera cut risk');
    if (filled(d.from) && d.from.trim()===d.to?.trim()) issues.push(id+' needs a visible change');
    const lock = canon.rules.find(r=>r.id===id+'-action' && r.level==='locked');
    if (lock && typeof lock.value==='string' && lock.value!==action) issues.push(id+' differs from locked action');
    add('shots',heading,action,motion,frame,'Cut on '+d.cut,...speech);
    add('image-prompts',heading,plan.style,frame,...names.map(n=>line(n,plan.assets[n]?.continuity,plan.assets[n]?.ref)),
      'A — '+d.from,'B — '+d.to);
    let previz;
    if (filled(d.risk) && d.risk!=='simple') {
      const proof = /\.(blend|glb|png|jpe?g|webp|mp4|mov)$/i.test(d.proof) && hash(d.proof);
      previz = review('previz/'+id,[canonKey,s,d,proof],proof?'':'missing Blender blocking evidence');
      add('previz',heading,d.risk,frame,motion,d.proof || 'Needs a blocking reference.');
    }
    add('video-prompts',heading,plan.style,action,frame,motion,...speech,
      line('Cut on '+d.cut,d.risk,d.proof),'Animate the performance in space. Keep the lens steady unless the shot specifies a move. Use the approved audio separately.');
    const sh = m.shots?.find(x=>x.id===id);
    for (const cut of ['full','reels']) {
      if (!(cut==='full'?full:reels).includes(id)) continue;
      const clip = (cut==='full'?sh?.clips:sh?.cut_clips?.reels)?.final;
      const media = hash(clip?.path);
      const target = 'take/'+cut+'/'+id;
      review(target,[canonKey,plan.style,s,d,previz,names.map(n=>refs.get(n)),voiceTokens.get(id),clip?.path,media],
        !media || clip.status!=='rendered' || clip.variant?'missing current final clip':'');
      add('takes',heading,line(target,clip?.path || 'No final clip',d.cut));
    }
  }
  add('takes','## Review log',...history.map(h=>line(h.at,h.id,h.status,h.note,h.token.slice(0,10))));
  add('takes','## Current decisions',...reviews.map(r=>line(r.id,r.status,r.problem || r.note)));
  add('plan',line(film.shots.length+' shots',parts.length+' reels','canon '+(canon.revision || 'unversioned')),
    roles.map((r,i)=>'0'+i+' '+r+' → '+files[i]+'.md').join('\n\n'),
    '## Open work',...(issues.length?issues.map(x=>'- '+x):['Crew checks clear. Existing film gates still apply.']));
  return {issues,reviews,history,listening,pages:Object.fromEntries(Object.entries(pages).map(([k,v])=>[k+'.md',v.join('\n')]))};
}

export function requireCrew(dir) {
  if (!existsSync(join(dir,planFile))) {
    const film=read(dir,'direction/shots.json');
    if (film?.shots) checkPerformance(dir,film);
    return;
  }
  const {issues} = inspect(inputs(dir));
  if (issues.length) throw Error('Crew review incomplete ('+issues.length+'). '+issues.slice(0,3).join(' / ')+' — run crew check');
}
