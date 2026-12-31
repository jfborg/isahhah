// Local-only server for the motion-plate studio. Serves the repository and
// lets the studio page write finished images into public/media/plates/.
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {extname,join,normalize,resolve,sep,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const outputs=[join(root,'public/media/plates')+sep,join(root,'public/icons')+sep];
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.css':'text/css','.woff2':'font/woff2'};
const inside=path=>{const full=resolve(root,'.'+normalize('/'+path));return full.startsWith(root+sep)?full:null;};

createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost'),path=decodeURIComponent(url.pathname);
 try{
  if(req.method==='POST'){
   const file=inside(path);
   if(!file||!outputs.some(o=>file.startsWith(o))||!['.webp','.png','.jpg','.json'].includes(extname(file))){res.writeHead(403).end();return;}
   const chunks=[];for await(const c of req)chunks.push(c);
   await mkdir(dirname(file),{recursive:true});await writeFile(file,Buffer.concat(chunks));
   res.writeHead(200).end(String(Buffer.concat(chunks).length));return;
  }
  const file=inside(path==='/'?'/animation/plates/index.html':path);
  if(!file){res.writeHead(403).end();return;}
  const body=await readFile(file);
  res.writeHead(200,{'Content-Type':types[extname(file)]??'application/octet-stream','Cache-Control':'no-store'}).end(body);
 }catch{res.writeHead(404).end('Not found');}
}).listen(8767,'127.0.0.1',()=>console.log('Motion-plate studio: http://localhost:8767'));
