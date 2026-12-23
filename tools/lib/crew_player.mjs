// Self-contained private listening copy. Script and markup never interpolate raw film text.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export function rehearsal(ctx, hash) {
  const {dir,film,plan,parts} = ctx;
  const r = plan.rehearsal;
  if (!r) return null;
  if (!hash(r.timeline) || !hash(r.audio) || !r.audio.endsWith('.mp3'))
    throw Error('Rehearsal needs a film-local timeline and MP3');
  const cues = JSON.parse(readFileSync(join(dir,r.timeline),'utf8'));
  const lines = film.shots.flatMap(s=>(s.dialogue||[]).map(d=>({...d,shot:s.id})));
  const seen = new Set();
  if (!parts.length || r.durations.length!==parts.length || !cues.length) throw Error('Incomplete rehearsal map');
  const errors = [], differences = [];
  let offset = 0;
  const sections = parts.map((p,i)=>{
    const duration = r.durations[i];
    if (!(Number.isFinite(duration) && duration>0)) throw Error('Invalid rehearsal duration');
    const start = offset;
    offset += duration;
    const shots = p.shots.map(x=>({id:x.shot,...plan.shots[x.shot],cues:[]}));
    if (shots[0]?.rehearsalStart!==0) throw Error('Start part '+p.part+' at zero');
    let last = 0;
    for (const [index,s] of shots.entries()) {
      const t = s.rehearsalStart;
      const end = index+1<shots.length ? shots[index+1].rehearsalStart : duration;
      if (!Number.isFinite(t) || !(end>t)) throw Error('Invalid rehearsal timing for '+s.id);
      s.end = end;
    }
    for (const c of cues.filter(c=>c.reel===p.part)) {
      if (!(Number.isFinite(c.start) && Number.isFinite(c.end) && c.start>=last && c.end>c.start && c.end<=duration))
        throw Error('Overlapping or invalid rehearsal cue '+c.cue);
      last = c.end;
      const s = shots.find(x=>x.rehearsalStart<=c.start && c.start<x.end);
      const row = lines[c.cue-1];
      const narration = /^narrator\d+$/.test(c.cue);
      if (!narration && (!Number.isInteger(c.cue) || !row || row.line!==c.text)) throw Error('Rehearsal text mismatch at cue '+c.cue);
      const replay = seen.has(c.cue);
      if (!narration && !replay && s.id!==row.shot) errors.push(s.id+' has dialogue from '+row.shot);
      if (!narration && c.end>s.end) errors.push(s.id+' carries cue '+c.cue+' across the cut');
      seen.add(c.cue);
      s.cues.push({...c,speaker:narration?'Narrator':row.cue,replay});
    }
    if (duration!==p.duration_s) differences.push('Part '+p.part+' timing differs. Rehearsal '+duration+'s, cut map '+p.duration_s+'s.');
    const warnings = [];
    for (const [cue,id] of Object.entries(r.holdUntil || {})) {
      const reveal = shots.find(s=>s.id===id);
      if (!reveal) continue;
      const voice = shots.flatMap(s=>s.cues).find(c=>String(c.cue)===cue);
      if (voice && voice.start < reveal.rehearsalStart)
        warnings.push('Part '+p.part+' · '+cue+' starts at '+voice.start+'s before the reveal in '+id+' at '+reveal.rehearsalStart+'s.');
    }
    errors.push(...warnings);
    return {part:p.part,start,duration,shots,arc:plan.reels[p.part],note:[...warnings,r.notes?.[p.part]].filter(Boolean).join(' ')};
  });
  for (const [cue,id] of Object.entries(r.holdUntil || {})) {
    const section = sections.find(p=>p.shots.some(s=>s.id===id));
    if (section && sections.some(p=>p.start<section.start && p.shots.some(s=>s.cues.some(c=>String(c.cue)===cue))))
      errors.push('A previous part plays '+cue+' before the reveal in '+id);
    if (!section || !section.shots.some(s=>s.cues.some(c=>String(c.cue)===cue)))
      throw Error('Reveal and cue must be in the same part: '+id+' / '+cue);
  }
  if (sections.flatMap(p=>p.shots.flatMap(s=>s.cues)).length!==cues.length) throw Error('Unknown rehearsal part');
  for (let i=1;i<=lines.length;i++) if (!seen.has(i)) errors.push('Missing rehearsal line '+i);
  return {sections,fps:film.fps,errors,notes:[...differences,...errors],audio:r.audio,total:offset};
}

const escape = x => String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function player(dir, title, data) {
  if (!Number.isFinite(data.fps) || data.fps<=0) throw Error('Invalid rehearsal fps');
  const mp3 = readFileSync(join(dir,data.audio)).toString('base64');
  const timed = (t,text) => '<button data-time="'+t.toFixed(8)+'">'+escape(text)+'</button>';
  const parts = data.sections.map(p=>{
    const arc = p.arc || {};
    return '<section id="p'+escape(p.part)+'" data-origin="'+p.start+'"><small>PART '+p.part+' / '+p.duration+' s</small><h2>'+escape(arc.hook)+'</h2>'+
      '<p>'+escape(arc.turn)+' '+escape(arc.payoff)+'</p><p class="score">'+escape(arc.score)+'</p>'+
      (p.note?'<aside>'+escape(p.note)+'</aside>':'')+
      p.shots.map(s=>'<article data-id="'+escape(s.id)+'" data-start="'+(p.start+Math.round(s.rehearsalStart*data.fps)/data.fps)+'" data-end="'+(p.start+Math.round(s.end*data.fps)/data.fps)+'"><small>'+escape(s.id)+' &nbsp; '+(s.risk==='simple'?'':'BLENDER CHECK')+'</small>'+
        '<h3>'+timed(p.start+Math.round(s.rehearsalStart*data.fps)/data.fps,'▶ F'+Math.round(s.rehearsalStart*data.fps))+escape(s.from)+' → '+escape(s.to)+'</h3>'+
        '<p>'+escape(s.acting)+'</p><p><b>Camera</b> '+escape(s.camera)+'</p><p><b>Cut</b> '+escape(s.cut)+'</p>'+
        (s.risk==='simple'?'':'<p class="risk">'+escape(s.risk)+'</p>')+
        s.cues.map(c=>'<div data-in="'+(p.start+c.start)+'" data-out="'+(p.start+c.end)+'">'+timed(p.start+c.start,c.speaker+' · '+c.start.toFixed(2)+'s'+(c.replay?' · replay':''))+' <span lang="ml">'+escape(c.text)+'</span></div>').join('')+'</article>').join('')+
      '<p><b>End</b> '+escape(arc.end)+'</p></section>';
  }).join('');
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)} | Rehearsal</title><style>
*{box-sizing:border-box}body{background:#121b20;color:#e5e9e5;margin:0 auto;max-width:780px;padding:4vw;font:16px/1.55 system-ui}
h1,h2{font:500 clamp(27px,5vw,42px)/1.25 Georgia,serif;margin:12px 0}h3{line-height:1.45;margin:10px 0}p{margin:6px 0 12px}small,b{color:#9dd8ca}small{letter-spacing:.13em;font-weight:600}
nav{position:sticky;top:0;background:#121b20;padding:12px 0;border-bottom:1px solid #365054;z-index:1}audio{display:block;width:100%;height:38px;margin-bottom:13px}a{margin-right:12px;color:#ffd29e}
article{border-top:1px solid #365054;padding:18px 14px;margin-top:14px}article.live{background:#1c3036;border-left:3px solid #f1b474}button{background:#293e46;color:#ffdbad;cursor:pointer;border:0;border-radius:4px;padding:8px 10px;margin:3px 10px 3px 0;font-weight:600}button:hover{background:#39565e}section{padding-top:30px;scroll-margin-top:235px}.risk,aside{color:#ffcb97}aside{padding:14px;border:1px solid #805938}.score,div{color:#b9ccc9}div{padding:5px 0}span{line-height:2}
#bar{display:flex;gap:6px;align-items:center;flex-wrap:wrap}#bar button{margin:0;min-height:36px}#bar button[aria-pressed=true]{background:#97d8c6;color:#13282a}
#position{font:600 13px monospace;color:#9dd8ca;margin-left:auto}
#caption{display:block;min-height:2.1em;max-height:4.6em;overflow-y:auto;margin:.35em 0 0;color:white;line-height:1.6}
a{display:inline-block;font-size:14px}article{scroll-margin-top:240px}nav{box-shadow:0 8px 12px #121b2099}
@media(max-width:520px){#position{width:100%;text-align:left}#bar button{font-size:12px;padding:6px}a{margin-right:10px}}
</style><small>PRIVATE / DIRECTION REHEARSAL</small><h1>${escape(title)}</h1>
<p>${data.total}s · Working audio and proposed blocking. Select a shot or a line to listen. Use the controls to step through the proposed edit at ${data.fps} fps. Frame numbers restart in each part. The picture edit is pending.</p>
<nav><audio controls preload="metadata" src="data:audio/mpeg;base64,${mp3}"></audio>
<div id="bar">
<button id="back" aria-label="Previous shot">Prev</button><button id="minus" aria-label="Previous frame">−1f</button>
<button id="plus" aria-label="Next frame">+1f</button><button id="next" aria-label="Next shot">Next</button>
<button id="loop" aria-pressed="false">Loop shot</button><output id="position"></output></div>
<output id="caption"></output>
${data.sections.map(p=>'<a href="#p'+escape(p.part)+'" data-jump="'+p.start+'">Part '+escape(p.part)+'</a>').join('')}</nav>
${parts}<script>
const fps=${data.fps}, total=${data.total}, byId=id=>document.getElementById(id);
const audio=document.querySelector('audio'), cards=[...document.querySelectorAll('article')];
const lines=[...document.querySelectorAll('[data-in]')];
let active, repeat, live, raf;
// HTMLMediaElement may truncate seeks to microseconds. Use the same tolerance for cards and frames.
const tolerance=0.000002;
function frameAt(t,origin){return Math.floor((t-origin+tolerance)*fps)}
function update(){
  const t=audio.currentTime;
  if(repeat && !audio.paused && t>=Number(repeat.dataset.end)){
    audio.currentTime=Number(repeat.dataset.start);
    return;
  }
  const card=cards.findLast(c=>Number(c.dataset.start)<=t+tolerance)||cards[0];
  if(card!==active){active?.classList.remove('live'); card.classList.add('live');active=card}
  const origin=Number(card.parentElement.dataset.origin);
  const frame=Math.max(0,frameAt(Math.min(t,total-1/fps),origin));
  const label=card.dataset.id+' / F'+frame;
  if(byId('position').textContent!==label)byId('position').textContent=label;
  const line=lines.find(l=>Number(l.dataset.in)<=t+tolerance && Number(l.dataset.out)>t+tolerance);
  if(live!==line){live=line;byId('caption').textContent=line?.querySelector('span').textContent||''}
}
function tick(){update();if(!audio.paused)raf=requestAnimationFrame(tick)}
function loop(card){repeat=card;byId('loop').setAttribute('aria-pressed',String(!!card))}
function seek(time,play=false){
  audio.pause();loop(null);audio.currentTime=Math.max(0,Math.min(total-1/fps,time));update();
  if(play)audio.play();
}
function step(delta){
  const origin=Number(active.parentElement.dataset.origin);
  seek(origin+(frameAt(audio.currentTime,origin)+delta)/fps);
}
function jump(delta){
  const card=cards[cards.indexOf(active)+delta];
  if(card){seek(Number(card.dataset.start),!audio.paused);card.scrollIntoView()}
}
for(const b of document.querySelectorAll('[data-time]'))b.onclick=()=>seek(Number(b.dataset.time),true);
for(const a of document.querySelectorAll('[data-jump]'))a.onclick=()=>seek(Number(a.dataset.jump),!audio.paused);
byId('back').onclick=()=>jump(-1);byId('next').onclick=()=>jump(1);
byId('minus').onclick=()=>step(-1);byId('plus').onclick=()=>step(1);
byId('loop').onclick=()=>{if(repeat){loop(null);return}loop(active);audio.currentTime=Number(active.dataset.start);audio.play()};
audio.onplay=()=>{cancelAnimationFrame(raf);tick()};
audio.onpause=()=>{cancelAnimationFrame(raf);update()};
audio.onended=()=>{if(repeat){audio.currentTime=Number(repeat.dataset.start);audio.play()}};
audio.onseeked=update;audio.ontimeupdate=update;update();
</script></html>`;
}
