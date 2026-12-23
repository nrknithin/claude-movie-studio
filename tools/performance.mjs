#!/usr/bin/env node
import { readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { checkPerformance } from './lib/performance.mjs';
import { guard } from './lib/canon.mjs';

try {
  const [cmd,film,...rest]=process.argv.slice(2);
  if (!['check','bake'].includes(cmd) || !film || rest.length)
    throw Error('Usage: node tools/performance.mjs check|bake films/title');
  const dir=resolve(film), path=join(dir,'direction/shots.json');
  const manifest=join(dir,'production-manifest.json');
  const shots=JSON.parse(readFileSync(path,'utf8'));
  guard(dir, existsSync(manifest)?JSON.parse(readFileSync(manifest,'utf8')):{});
  const changed=checkPerformance(dir,shots,cmd==='bake');
  if (changed.length) {
    const tmp=path+'.'+process.pid+'.tmp';
    writeFileSync(tmp,JSON.stringify(shots,null,2)+'\n',{flag:'wx'});
    renameSync(tmp,path);
    console.log('Baked '+changed.join(', ')+'. Sync the manifest and review changed shots.');
  } else console.log('Performance tracks current. '+shots.shots.filter(s=>s.performance).length+' directed shots.');
} catch (err) {console.error(err.message); process.exitCode=1;}
