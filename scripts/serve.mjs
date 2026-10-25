import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';

const root=fileURLToPath(new URL('../dist/',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const server=http.createServer(async(req,res)=>{
  try{
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
    if(!file.startsWith(root)||!(await stat(file)).isFile()){res.writeHead(404).end('Not found');return;}
    res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});
    res.end(await readFile(file));
  }catch{res.writeHead(404).end('Not found');}
});
let port=4173;
server.on('error',err=>{
  if(err.code==='EADDRINUSE'&&port<4190){server.listen(++port,'127.0.0.1');return;}
  console.error(err.message);process.exitCode=1;
});
server.on('listening',()=>{
  const url=`http://127.0.0.1:${port}/`;
  console.log(`CITY ESCAPE - Stage 03\n${url}\nKeep this window open. Press Ctrl+C to stop.`);
  if(process.platform==='win32'&&!process.argv.includes('--no-open'))execFile('cmd.exe',['/c','start','',url],()=>{});
});
server.listen(port,'127.0.0.1');
