#!/usr/bin/env node
// Local-only. No generators, stage changes or uploads.
import { mkdirSync, writeFileSync, renameSync, lstatSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { timingFiles } from './lib/rehearsal_export.mjs';
import { player } from './lib/crew_player.mjs';
import { inputs, inspect, template, planFile, desk } from './lib/crew.mjs';

const [cmd, film, id, decision, ...words] = process.argv.slice(2);
const json = v => JSON.stringify(v,null,2)+'\n';
try {
  if (!film || !['init','build','check','review','timing'].includes(cmd) || (cmd!=='review' && id))
    throw Error('Usage: node tools/crew.mjs init|build|check|timing films/title OR review films/title ID approved|rejected "playback note"');
  const dir = resolve(film);
  const ctx = inputs(dir);
  const file = name => join(dir,desk,name);
  const save = (name, text) => {
    const tmp = file(name+'.'+process.pid+'.tmp');
    writeFileSync(tmp,text,{flag:'wx'});
    renameSync(tmp,file(name));
  };
  if (cmd==='init') {
    if (ctx.plan) throw Error('Direction already exists. Use build to refresh the views.');
    ctx.plan = template(ctx);
    writeFileSync(join(dir,planFile),json(ctx.plan),{flag:'wx'});
  }
  let base = dir;
  for (const part of desk.split('/')) {
    base = join(base,part);
    if (lstatSync(base,{throwIfNoEntry:false})?.isSymbolicLink()) throw Error('Linked review folder refused');
    mkdirSync(base,{recursive:true});
  }
  let result = inspect(ctx);
  if (cmd==='timing') {
    const exports=timingFiles(result.listening,ctx.film.fps);
    for (const [name,text] of exports) save(name,text);
    console.log('Private timing files:',exports.size,'(rehearsal only)');
  }
  if (cmd==='review') {
    const note = words.join(' ').trim();
    const r = result.reviews.find(x=>x.id===id);
    if (!r || !['approved','rejected'].includes(decision) || !note)
      throw Error('Use an ID from takes.md, approved or rejected, and a playback note');
    if (r.problem && decision==='approved') throw Error(id+' — '+r.problem);
    result.history.push({at:new Date().toISOString(),id,status:decision,token:r.token,note});
    save('decisions.json',json(result.history));
    result = inspect(ctx);
  }
  for (const [name,text] of Object.entries(result.pages)) save(name,text);
  if (result.listening && ['build','init','timing'].includes(cmd))
    save('rehearsal.html',player(dir,ctx.film.title,result.listening));
  const counts = {};
  for (const r of result.reviews) counts[r.status]=(counts[r.status]||0)+1;
  console.log(ctx.film.title, Object.keys(result.pages).length+' handoffs',counts);
  console.log(result.issues.length+' open checks. See '+file('plan.md'));
  if (cmd==='check' && result.issues.length) {
    console.error(result.issues.join('\n'));
    process.exitCode=1;
  }
} catch (error) { console.error('crew: '+error.message); process.exitCode=1; }
