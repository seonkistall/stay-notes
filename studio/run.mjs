// Cross-platform development runner. Builds the portable Studio without
// a cloud account or private deployment manifest. Never bind to a public IP.
import {createServer} from 'node:http';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFileSync,readdirSync,mkdirSync,copyFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const mode=process.argv[2]||'dev';
if(!['dev','test','build'].includes(mode))throw Error('Use node run.mjs [dev|build|test]');
function run(...args){
 const p=spawnSync(process.execPath,args,{stdio:'inherit'});
 if(p.error)throw p.error;
 if(p.status!==0)process.exit(p.status||1)
}
run('offline.cjs');
run('scripts/bundle.cjs');
mkdirSync('dist/server',{recursive:true});
mkdirSync('dist/.openai',{recursive:true});
copyFileSync('worker/index.js','dist/server/index.js');
writeFileSync('dist/.openai/hosting.json','{}\n');
run('scripts/validate-artifact.mjs');
const src=readFileSync('dist/server/index.js');
const {default:worker}=await import('data:text/javascript;base64,'+src.toString('base64'));
const host='127.0.0.1',port=4317,domain=host+':'+port,origin='http://'+domain;
const api='/api/stay/lookup';
// No login header is injected. No private connector or storage is mounted.
// The Worker validates Origin, X-Stay-Action, content type and input schema.
async function dispatch(method,path,headers,body){
 const url=new URL(path,origin);
 if(url.origin!==origin||url.username||url.password)return new Response(null,{status:400});
 if(url.pathname.startsWith('/api/')&&url.pathname!==api)
  return Response.json({status:'unavailable',message:'로컬 앱에서는 숙소명 검색만 지원합니다. Pages 연동은 꺼져 있습니다.'},{status:403});
 const req=new Request(url,{method,headers,body});
 return worker.fetch(req,{},{})
}
if(mode==='test'){
 const r=await dispatch('GET','/tour',{});assert.equal(r.status,200);
 const h=await r.text();assert.ok(h.includes('journey.js')&&h.includes('route.js'));
 assert.equal((await dispatch('POST','/api/stay/enqueue',{},'{}')).status,403);
 assert.equal((await dispatch('POST',api,{'content-type':'application/json','origin':'https://example.org','x-stay-action':'lookup'},'{}')).status,403);
 assert.equal((await dispatch('GET','/.openai/hosting.json',{})).status,404);
 run('--test',...readdirSync('tests').filter(f=>f.endsWith('.cjs')).sort().map(f=>'tests/'+f))
}
if(mode==='dev'){
 const server=createServer(async(req,res)=>{
  try{
   if(req.headers.host!==domain||!['GET','HEAD','POST'].includes(req.method)){
    res.writeHead(403).end();return
   }
   const hdr={},parts=[];let size=0;
   for(const h of ['origin','content-type','x-stay-action','sec-fetch-site'])if(req.headers[h])hdr[h]=req.headers[h];
   for await(const part of req){
    size+=part.length;if(size>48000){res.writeHead(413).end();return}
    parts.push(part)
   }
   const result=await dispatch(req.method,req.url,hdr,req.method==='POST'?Buffer.concat(parts):undefined);
   res.writeHead(result.status,Object.fromEntries(result.headers));
   res.end(Buffer.from(await result.arrayBuffer()))
  }catch{if(!res.headersSent)res.writeHead(400);res.end()}
 });
 server.listen(port,host,()=>console.log('Stay Notes Studio '+origin+'  •  Ctrl+C to stop'))
}
