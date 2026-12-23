import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { compilePerformance, checkPerformance } from './performance.mjs';
import { requireCrew } from './crew.mjs';
import { renderSource } from './render_source.mjs';
import { timingFiles } from './rehearsal_export.mjs';
import { shotInputsHash } from './manifest_lib.mjs';

const film = {fps:24,shots:[{id:'S01',start:48,end:73,characters:[{name:'Mara'}]}]};
const plan = tracks=>({version:1,shots:{S01:{reason:'She recognises the voice.',tracks}}});
const tmp = t=>{
  const dir=mkdtempSync(join(tmpdir(),'performance-'));
  mkdirSync(join(dir,'direction'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  return dir;
};

test('GSAP eases, holds, local frame bounds, and expression limits',()=>{
  const run=tracks=>compilePerformance(film,plan(tracks)).get('S01').tracks;
  const [dolly,face]=run({'Camera.dolly':[[4,0,'sine.inOut'],[20,1]],
    'Mara.expr_afraid':[[0,0,'hold'],[8,1],[20,0]]});
  assert.deepEqual([0,4,8,12,20,24].map(i=>dolly.values[i]),[0,0,0.146447,0.5,1,1]);
  assert.deepEqual([7,8,14,23].map(i=>face.values[i]),[0,1,0.5,0]);
  for(const keys of [[[0,0],[0,1]],[[25,1]],[[0,1,'random']],[[1,'a']]])
    assert.throws(()=>run({'Camera.lift':keys}),/S01 Camera.lift/);
  for(const path of ['Camera.zoom','Mara.mouthOpen','Ghost.blink','Mara.expr_afraid'])
    assert.throws(()=>run({[path]:[[0,2]]}),/S01/);
});

test('Theatre Core reads an exported numeric Bezier track in seconds',()=>{
  const keyframes=[0,1].map(i=>({id:'k'+i,position:i,value:i,handles:[0.5,1,0.5,0],connectedRight:true,type:'bezier'}));
  const obj={trackIdByPropPath:{'["z"]':'z1'},trackData:{z1:{type:'BasicKeyframedTrack',keyframes}}};
  const sequence={type:'PositionalSequence',length:1,subUnitsPerUnit:24,tracksByObject:{Rig:obj}};
  const state={definitionVersion:'0.4.0',revisionHistory:[],sheetsById:{S01:{staticOverrides:{byObject:{}},sequence}}};
  const sample = prop=>compilePerformance(film,plan({'Camera.dolly':{theatre:prop}}),state).get('S01').tracks[0].values;
  const values=sample('Rig.z');
  assert.deepEqual([values[0],values[12],values[24]],[0,0.5,1]);
  assert.deepEqual(sample('Rig.z'),values);
  assert.throws(()=>sample('Rig.w'),/missing numeric/);
});

test('Changed tracks require re-baking and change the existing render hash',t=>{
  const dir=tmp(t), f=structuredClone(film);
  const hash=()=>shotInputsHash(f.shots[0],f,null,'player');
  const original=hash(), file=join(dir,'direction/performance.json');
  assert.deepEqual(checkPerformance(dir,f),[]);
  writeFileSync(file,JSON.stringify(plan({'Camera.truck':[[0,0],[20,0.3]]})));
  assert.throws(()=>checkPerformance(dir,f),/stale tracks/);
  writeFileSync(join(dir,'direction/shots.json'),JSON.stringify(f));
  assert.throws(()=>requireCrew(dir),/stale tracks/);
  assert.equal(hash(),original);
  assert.deepEqual(checkPerformance(dir,f,true),['S01']);
  writeFileSync(join(dir,'direction/shots.json'),JSON.stringify(f));
  assert.doesNotThrow(()=>requireCrew(dir));
  assert.notEqual(hash(),original);
  assert.deepEqual(checkPerformance(dir,f),[]);
  writeFileSync(file,JSON.stringify({version:1,shots:{}}));
  assert.throws(()=>checkPerformance(dir,f),/stale tracks/);
  checkPerformance(dir,f,true);
  assert.equal(hash(),original);
});

test('Loopback permits only the current render resources',async t=>{
  const dir=tmp(t);
  writeFileSync(join(dir,'direction/shots.json'),'{}');
  writeFileSync(join(dir,'direction/crew.json'),'{}');
  const s=await renderSource(dir,true);
  t.after(()=>s.close());
  const get=async rel=>(await fetch(new URL(rel,s.player))).status;
  assert.equal(await get('player.html'),200);
  assert.equal(await get('../film/direction/shots.json'),200);
  assert.equal(await get('../film/direction/crew.json'),404);
  assert.equal(await get('../package.json'),404);
  assert.equal(await get('/render/player.html'),404);
  assert.equal(await get('../film/export/..%2f..%2fother.glb'),404);
});

test('Caption JSON and SRT agree, preserve Malayalam, and refuse early reveals',()=>{
  const cue={cue:1,start:0.125,end:1.5,text:'ആരാ അവിടെ?',speaker:'Mara'};
  const section={part:1,start:0,duration:2,shots:[{id:'S01',rehearsalStart:0,end:2,cues:[cue]}]};
  const data={sections:[section],errors:[]};
  const result=timingFiles(data,24);
  const edit=JSON.parse(result.get('part1.edit.json'));
  assert.equal(edit.frames,48);
  assert.equal(edit.shots[0].cues[0].start,3);
  assert.deepEqual(JSON.parse(result.get('part1.captions.json')),[{text:cue.text,startMs:125,endMs:1500,timestampMs:null,confidence:null}]);
  assert.match(result.get('part1.srt'),/00:00:00,125 --> 00:00:01,500\nആരാ അവിടെ/);
  data.errors.push('Part 1 before reveal');
  assert.throws(()=>timingFiles(data,24),/before reveal/);
});
