// Compile only numeric samples. The browser never starts a clock or needs the authoring libraries.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

const fail = msg => { throw Error('performance: '+msg); };
const read = path => JSON.parse(readFileSync(path,'utf8'));
const easeNames = /^(none|linear|(sine|power[1-4]|expo|circ)\.(in|out|inOut))$/;
const axes = new Set(['truck','lift','dolly']);
const round = n => Math.round(n * 1e6) / 1e6;

// [local frame, value, easing to the next key]. Never extrapolate beyond endpoints.
function curve(keys, frames, label) {
  if (!Array.isArray(keys) || !keys.length) fail(label+' needs keys');
  const { gsap } = require('gsap');
  let prev = -1;
  const spans = keys.map(k=>{
    if (!Array.isArray(k) || k.length<2 || k.length>3) fail(label+' invalid key');
    const [f,v,ease='none'] = k;
    if (!Number.isInteger(f) || f<=prev || f>=frames || !Number.isFinite(v))
      fail(label+' needs strictly increasing local frames and numeric values');
    if (typeof ease!=='string' || (!easeNames.test(ease) && ease!=='hold')) fail(label+' unsupported easing '+ease);
    prev=f;
    return {f,v,ease:ease==='hold'?()=>0:gsap.parseEase(ease)};
  });
  let i=0;
  return Array.from({length:frames},(_,f)=>{
    while (spans[i+1]?.f<=f) i++;
    const a=spans[i], b=spans[i+1];
    return f<=a.f || !b ? a.v : a.v+(b.v-a.v)*a.ease((f-a.f)/(b.f-a.f));
  });
}

function theatreCurve(state, sheetName, source, fps, frames, label) {
  if (!state || typeof source!=='string' || !/^[^.]+\.[a-zA-Z][\w]*$/.test(source))
    fail(label+' needs a Theatre project and an Object.property binding');
  const [obj,prop] = source.split('.');
  const sheet = state.sheetsById?.[sheetName];
  const def = sheet?.sequence?.tracksByObject?.[obj];
  const trackId = def?.trackIdByPropPath?.[JSON.stringify([prop])];
  const track = def?.trackData?.[trackId];
  if (!track?.keyframes?.length || track.keyframes.some(k=>!Number.isFinite(k.value)))
    fail(label+' missing numeric Theatre track '+sheetName+'/'+source);
  if (sheet.sequence.length < (frames-1)/fps) fail(label+' Theatre sheet is too short');
  const key = createHash('sha256').update(JSON.stringify(state)).digest('hex').slice(0,20);
  const { getProject } = require('@theatre/core');
  const scene = getProject('Film '+key,{state}).sheet(sheetName);
  // Use the same shape on every call, even when two channels share an object.
  const props = Object.fromEntries(Object.keys(def.trackIdByPropPath).map(path=>JSON.parse(path))
    .filter(path=>path.length===1).map(([name])=>[name,0]));
  const actor = scene.object(obj,props);
  return Array.from({length:frames},(_,i)=>{
    scene.sequence.position=i/fps;
    return actor.value[prop];
  });
}

export function compilePerformance(film, plan, state) {
  if (plan?.version!==1 || !plan.shots || Array.isArray(plan.shots) || typeof plan.shots!=='object' ||
      !Number.isFinite(film.fps) || film.fps<=0) fail('expected version 1, shots and a positive film fps');
  const results = new Map();
  for (const [id,d] of Object.entries(plan.shots)) {
    const shot = film.shots.find(s=>s.id===id);
    if (!shot) fail('unknown shot '+id);
    const frames = shot.end-shot.start;
    if (!Number.isInteger(frames) || frames<1 || !d?.reason?.trim()) fail(id+' needs a duration and direction reason');
    const tracks = [];
    for (const [path,source] of Object.entries(d.tracks||{})) {
      const [target,channel,...extra] = path.split('.');
      const label=id+' '+path;
      const camera=target==='Camera';
      if (!channel || extra.length || (camera && !axes.has(channel))) fail(label+' invalid channel');
      if (!camera && (!shot.characters?.some(c=>c.name===target) || !/^(blink|expr_[\w-]+)$/.test(channel)))
        fail(label+' needs a named model and blink or expr_* channel');
      const values = Array.isArray(source) ? curve(source,frames,label)
        : theatreCurve(state,d.sheet||id,source?.theatre,film.fps,frames,label);
      if (values.some(v=>!Number.isFinite(v) || (!camera && (v<0 || v>1))))
        fail(label+' invalid sample. Face weights must be 0–1');
      tracks.push({target,channel,values:values.map(round)});
    }
    if (!tracks.length) fail(id+' needs at least one track');
    results.set(id,{version:1,reason:d.reason,tracks});
  }
  return results;
}

export function checkPerformance(dir, film, bake=false) {
  const path=join(dir,'direction/performance.json');
  const theatre=join(dir,'direction/theatre.json');
  if (!existsSync(path) && !film.shots.some(s=>s.performance)) return [];
  if (!existsSync(path)) fail('missing direction/performance.json for baked shots');
  const expected=compilePerformance(film,read(path),existsSync(theatre)?read(theatre):undefined);
  const changes=[];
  for (const s of film.shots) {
    if (isDeepStrictEqual(s.performance,expected.get(s.id))) continue;
    changes.push(s.id);
    if (bake) {
      if (expected.has(s.id)) s.performance=expected.get(s.id);
      else delete s.performance;
    }
  }
  if (changes.length && !bake) fail('stale tracks for '+changes.join(', ')+'. Run performance.mjs bake before rendering.');
  return changes;
}
