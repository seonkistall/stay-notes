// Local room lookup. No account or cloud service bindings.
const privateHeaders={'cache-control':'private, no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'};
const reply=(data,status=200)=>Response.json(data,{status,headers:privateHeaders});
const reject=(status,message,code=400)=>reply({status,message},code);
async function business(req,path){
 if(req.method!=='POST')return reject('invalid_request','잘못된 요청입니다.',405);
 if(!['gallery','lookup'].includes(path))return reject('unavailable','지원하지 않는 로컬 요청입니다.',403);
 if(req.headers.get('Origin')!==new URL(req.url).origin||req.headers.get('X-Stay-Action')!==path||req.headers.get('Content-Type')!=='application/json'||(req.headers.get('Sec-Fetch-Site')||'same-origin')!=='same-origin')return reject('permission','앱에서 직접 실행하세요.',403);
 if(Number(req.headers.get('content-length'))>48000)return reject('invalid_request','입력이 너무 깁니다.',413);
 const body=await req.text();if(body.length>48000)return reject('invalid_request','입력이 너무 깁니다.',413);
 let a;try{a=JSON.parse(body)}catch{return reject('invalid_request','입력을 확인하세요.')}
 if(!a||typeof a!=='object'||Array.isArray(a))return reject('invalid_request','입력을 확인하세요.');
 const {SNCore:C}=adapter();
 try{
  let value;
  if(path==='lookup'){
   if(Object.keys(a).length!==1||typeof a.name!=='string')return reject('invalid_request','숙소 이름만 입력하세요.');
   const x=C.named(a.name);
   value=await discoverRooms(x,C,{resolve:true});
  }else if(path==='gallery'&&a.x){
   const entry=C.fromEntry(a.x);
   if(entry.code!==a.x.code)return reject('invalid_request','숙소 정보가 일치하지 않습니다.');
   value=await discoverRooms(entry,C,a);
  }else return reject('invalid_request','입력을 확인하세요.');
  return reply({status:'success',value});
 }catch(err){
  const code=err.code||'invalid_request';
  return reject(code,/[가-힣]/.test(err.message)?err.message.slice(0,260):'조회에 실패했습니다.',code==='rate_limited'?429:code==='permission'?403:400)
 }
}
export default {
 async fetch(req,env,ctx){
  const path=new URL(req.url).pathname;
  if(path.startsWith('/api/stay/'))return business(req,path.slice(10));
  if(!['GET','HEAD'].includes(req.method))return new Response(null,{status:405});
  const file=assets[['/','/dashboard','/demo','/tour'].includes(path)?'/index.html':path];
  if(!file)return new Response('Not found',{status:404});
  const [type,data]=file;
  const headers={...privateHeaders,'content-type':type};
  if(path==='/Stay-Notes-Desktop.html')headers['content-disposition']='attachment; filename="Stay-Notes-Desktop.html"';
  return new Response(req.method==='HEAD'?null:Uint8Array.from(atob(data),c=>c.charCodeAt(0)),{headers});
 }
}
