#!/usr/bin/env node
// Stage three private Drive files per part. No network access or posting.
import { requireCrew } from './lib/crew.mjs';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadManifest } from './lib/manifest_lib.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const [film, handle, title, mode] = process.argv.slice(2);
if (!/^films\/[a-z0-9][a-z0-9-]*$/.test(film || '') || !/^[a-zA-Z0-9_][a-zA-Z0-9_.]{0,29}$/.test(handle || '') ||
    !title?.trim() || /[\/\\\x00-\x1f]/.test(title) || /^\.+$/.test(title) || ![undefined,'--review'].includes(mode))
  throw Error('Usage: node tools/instagram_delivery.mjs films/slug handle "Film name" [--review]');
const dir = resolve(root,film);
const m = loadManifest(dir);
const review = mode === '--review';
if (!review) requireCrew(dir);
if (m.reviews.final_cut.status === 'changes_requested') throw Error('This cut needs revisions before delivery');
if (!review && m.reviews.final_cut.status !== 'approved') throw Error('Final cut approval required');
const id = basename(dir);
const run = (cmd,args) => execFileSync(cmd,args,{cwd:root,encoding:'utf8'});
const git = (...args) => run('git',args);
const paths = ['out','publish','delivery','final','exports'].map(k=>join(film,k));
if (git('ls-files','--',...paths).trim()) throw Error('Tracked film deliverables detected. Keep outputs out of Git.');
function safe(rel) {
  let p = dir;
  for (const step of rel.split('/')) {
    if (!step || step==='..' || step==='.') throw Error('Invalid path');
    p = join(p,step);
    if (existsSync(p) && (lstatSync(p).isSymbolicLink() || realpathSync(p)!==p)) throw Error('Unexpected link '+p);
  }
  return p;
}
const read = rel => readFileSync(safe(rel),'utf8');
const parts = JSON.parse(read('direction/cuts.json')).cuts.find(c => c.id==='reels')?.parts;
if (!parts?.length) throw Error('No reel parts');
const config = review ? JSON.parse(read('direction/instagram.json')) : null;
const ledger = review ? null : JSON.parse(read('publish/publish.json'));
const staged = [];
for (const [i,part] of parts.entries()) {
  const n = i + 1;
  if (part.part !== n) throw Error('Unexpected part order');
  const nn = String(n).padStart(2,'0');
  const key = 'instagram-reels/part-' + nn;
  const meta = ledger?.encodes[key];
  if (!review && (!meta || meta.issues.length || !Object.values(meta.checks).every(Boolean))) throw Error('Unverified delivery '+key);
  const video = safe(review ? 'out/'+id+'-'+nn+'-draft.mp4' : 'publish/'+meta.file);
  const description = review ? config.parts[i].description : read('publish/'+ledger.captions[key].file);
  if (!description?.trim() || description.length>2200) throw Error('Invalid caption for '+key);
  const info = JSON.parse(run('ffprobe',['-v','error','-show_streams','-of','json',video])).streams;
  const v = info.find(x=>x.codec_type==='video');
  if (v?.width!==1080 || v?.height!==1920 || !info.some(x=>x.codec_type==='audio') ||
      Math.abs(+v.duration-part.duration_s)>.2) throw Error('Wrong media for '+key);
  const folder = safe('delivery/instagram/'+handle+'/'+title+'/part'+n);
  const files = ['real.mp4','cover.jpg','description.txt'].map(f=>safe(relative(dir,join(folder,f))));
  for (const f of files) git('check-ignore','-q','--',relative(root,f));
  mkdirSync(folder,{recursive:true});
  const [mp4,jpg,txt] = files;
  copyFileSync(video,mp4);
  if (review) {
    const at = config.parts[i].cover_s;
    if (!(at>=0 && at<part.duration_s/3)) throw Error('Choose an opening frame for '+key);
    run('ffmpeg',['-v','error','-y','-ss',String(at),'-threads','2','-i',video,'-frames:v','1','-q:v','2',jpg]);
  } else copyFileSync(safe('publish/covers/'+id+'-part-'+nn+'.jpg'),jpg);
  writeFileSync(txt,description.trim()+'\n');
  staged.push({part:n,files});
}
console.log(JSON.stringify({handle,title,review,staged},null,2));
