// Local-file capture remains the default. On managed Chromium, serve only the current render inputs.
// A worker keeps serving while render.mjs waits for synchronous capture subprocesses.
import { Worker, workerData, parentPort, isMainThread } from 'node:worker_threads';
import { createServer } from 'node:http';
import { createReadStream, realpathSync, statSync } from 'node:fs';
import { dirname, extname, isAbsolute, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const root=fileURLToPath(new URL('../../',import.meta.url));
export async function renderSource(view, loopback=process.env.STUDIO_LOOPBACK==='1') {
  const player=join(root,'render/player.html');
  if (!loopback) return {player,film:relative(dirname(player),view).split('\\').join('/')};
  const worker=new Worker(new URL(import.meta.url),{workerData:{view,token:randomUUID()},execArgv:[]});
  const url=await new Promise((ok,fail)=>worker.once('message',ok).once('error',fail));
  worker.unref();
  return {player:url+'render/player.html',film:'../film/',close:()=>worker.terminate()};
}

if (!isMainThread && workerData?.token) {
  const {view,token}=workerData;
  const types={'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.json':'application/json'};
  const input=realpathSync(view);
  const paths=[
    [/^render\/(player\.(html|mjs)|luts\/[\w.-]+\.cube)$/,root],
    [/^node_modules\/three\/(build|examples\/jsm)\/[\w./-]+\.js$/,root],
    [/^assets\/library\/motions\/[\w./-]+\.(json|glb)$/,root],
    [/^film\/(direction\/(shots|sets|look|lipsync)\.json|export\/.+\.glb|.+\.(cube|hdr))$/,input]
  ];
  const server=createServer((req,res)=>{
    const no=()=>{res.writeHead(404);res.end();};
    try {
      if (req.method!=='GET'||req.headers.host!=='127.0.0.1:'+server.address().port) return no();
      const prefix='/'+token+'/';
      if (!req.url.startsWith(prefix)) return no();
      const path=decodeURIComponent(req.url.split('?')[0].slice(prefix.length));
      if (path.includes('\\') || path.split('/').some(p=>!p || p.startsWith('.'))) return no();
      const route=paths.find(([re])=>re.test(path));
      if (!route) return no();
      const base=route[1], file=realpathSync(join(base,path.replace(/^film\//,'')));
      const rel=relative(base,file);
      if (isAbsolute(rel)||rel.startsWith('..')||!statSync(file).isFile()) return no();
      res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream',
        'Cache-Control':'no-store','Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin'});
      createReadStream(file).on('error',()=>res.destroy()).pipe(res);
    } catch { no(); }
  });
  server.listen(0,'127.0.0.1',()=>parentPort.postMessage('http://127.0.0.1:'+server.address().port+'/'+token+'/'));
}
