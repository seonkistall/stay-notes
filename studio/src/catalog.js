// Fetch the chain's public branch index at run time. Branch IDs, room IDs,
// photo identifiers and room descriptions come from that index and its links.
// The user's text is only compared locally and never becomes a fetch path.
const chainRoots={glad:'https://www.glad-hotels.com/hub/index.do',ken:'https://www.kensington.co.kr/'};
for(const address of Object.values(chainRoots)){
 const hostname=new URL(address).hostname;
 hotelOrigins.add(hostname);mediaOrigins.add(hostname)
}
const cleanText=s=>String(s||'').replace(/<[^>]*>/g,' ').replace(/&(?:nbsp|#160);/ig,' ').replace(/&amp;/ig,'&').replace(/\s+/g,' ').trim();
function catalogHref(url,base){
 try{
  const u=new URL(String(url).trim().replace(/&amp;/gi,'&'),base);
  return u.origin===new URL(base).origin&&!u.username&&!u.password&&!u.hash&&u.href.length<550?u:null
 }catch{return null}
}
function galleryAnchors(html,base){
 const seen=new Set(),out=[];
 for(const [,a,b] of html.matchAll(/<a\b[^>]*?\shref\s*=\s*["']([^"']{1,512})["'][^>]*>([\s\S]{0,800}?)<\/a\s*>/ig)){
  const u=catalogHref(a,base),title=cleanText(b);
  if(!u||seen.has(u.href)||!title||title.length>75)continue;
  seen.add(u.href);out.push({u,title})
 }
 return out
}
function chainFor(s){
 const k=propertyKey(s);return /글래드|glad/.test(k)?'glad':/켄싱턴|kensington|켄트호텔|글로리콘도/.test(k)?'ken':''
}
function chainNames(s){
 const k=propertyKey(s).replace(/호텔|hotel/g,'');
 return [k,k.replace(/^서울|서울$/,'')].filter(v=>v.length>3)
}
function sourceRooms(kind,html,branch){
 const slug=branch.pathname.split('/')[1];
 return galleryAnchors(html,branch).filter(({u,title})=>{
  if(u.pathname.split('/')[1]!==slug||/overview|^all$|전체|^객실$|예약|프로모션|조식|패키지|event|offer|할인/i.test(title))return false;
  return kind==='glad'?/^\/[a-z0-9]+\/rooms\/(?!all\.do)[a-z0-9]+\.do$/i.test(u.pathname)&&!u.search:/^\/[a-z0-9]+\/room_info\/detail$/i.test(u.pathname)&&/^\?idx=\d{1,8}$/.test(u.search)
 })
}
// Extract official room facts only from the labelled room overview. These
// describe the full unit, not the positions of objects or connected spaces.
function roomFacts(body){
 const section=cleanText(body).split(/객실\s*개요/)[1]?.slice(0,400);
 if(!section)return;
 const labels=/침대\s*타입|객실\s*구성|객실\s*크기|전망|인원|체크인|체크아웃|어메니티|객실비품/g;
 const all=Array.from(section.matchAll(labels)),facts={};
 for(let i=0;i<all.length;i++){
  const k=all[i],key=({'침대타입':'bed','객실구성':'rooms','객실크기':'size'})[k[0].replace(/\s/g,'')];
  if(!key||facts[key])continue;
  const v=section.slice(k.index+k[0].length,all[i+1]?.index).trim();
  if(key==='size'){
   const m=v.match(/^([0-9]{1,4}(?:\.[0-9]{1,3})?)\s*(?:㎡|m²|m2)/i);
   if(m)facts.size=m[1]+'㎡'
  }else if(key==='rooms'&&!/방|실|주방|발코니|거실|객실|침실|욕조|욕실|온돌|침대|테라스|룸/.test(v))continue;
  else if(/^[\p{L}0-9\s()/·.,+&~:*-]{2,66}$/u.test(v))facts[key]=v;
 }
 return Object.keys(facts).length?facts:undefined
}
function catalogImages(kind,html,link){
 const {u,title}=link,seen=new Set(),rows=[];
 function add(url){
  if(!url||seen.has(url.href)||rows.length>=8)return;
  seen.add(url.href);rows.push({url:url.href,caption:title,room:title,credit:u.hostname,roomSource:u.href})
 }
 if(kind==='glad'){
  let group='';
  for(const [tag] of html.matchAll(/<img\b[^>]{1,3200}>/gi)){
   const alt=cleanText(tag.match(/\balt\s*=\s*["']([^"']+)["']/i)?.[1]);
   if(!/image\s*\d+$/i.test(alt)||propertyKey(alt.replace(/image\s*\d+$/i,''))!==propertyKey(title))continue;
   const img=catalogHref(tag.match(/\b(?:data-src|src)\s*=\s*["']([^"']+)["']/i)?.[1],u);
   if(!img||img.pathname!=='/revolution/content/fileImage.do'||!/^\?cntntsSn=\d{1,12}&fileId=\d{1,12}$/.test(img.search))continue;
   const sn=img.searchParams.get('cntntsSn');if(!group)group=sn;
   if(group===sn)add(img)
  }
 }else{
  const section=[...html.matchAll(/<h[1-4]\b[^>]*>([\s\S]{0,200}?)<\/h[1-4]>/gi)].find(m=>propertyKey(cleanText(m[1]))===propertyKey(title));
  if(!section)return [];
  const detail=html.slice(section.index,section.index+42000).split(/다른 객실|<footer/i)[0];
  const body=detail.split(/객실 개요|객실개요/i)[0].slice(0,32000);
  for(const [src] of body.matchAll(/(?:https:\/\/www\.kensington\.co\.kr)?\/files\/img\/[a-z0-9_/-]+\.(?:jpg|jpeg|webp|png)/ig)){
   const img=catalogHref(src,u);if(img&&/\/(?:room|basic|hotel|branch|product|room_info)\//i.test(img.pathname))add(img)
  }
  const facts=roomFacts(detail);if(facts)for(const row of rows)row.facts=facts;
 }
 return rows
}
async function findCatalogRooms(input,kind,fetchAsset,checks){
 const root=chainRoots[kind],key=chainNames(input),match=s=>chainNames(s).some(n=>key.includes(n));
 async function page(url){
  try{
   const r=await fetchAsset(url,false);
   return r?.bytes&&['text/html','application/xhtml+xml'].includes(r.type)?new TextDecoder().decode(r.bytes):''
  }catch{return ''}
 }
 const index=await page(root);
 const branches=galleryAnchors(index,root).filter(({u,title})=>!u.search&&(kind==='glad'?/^\/(?!hub\/)[a-z0-9]+\/index\.do$/i.test(u.pathname)&&/glad/i.test(title):/^\/[a-z]{2,6}\/?$/i.test(u.pathname)&&/켄싱턴|글로리콘도|켄트호텔/.test(title)));
 const direct=branches.filter(b=>match(b.title));
 const pool=direct.length?direct:kind==='glad'?branches.slice(0,6):[];
 const props=(await Promise.all(pool.map(async b=>{
  const html=await page(b.u.href);
  const names=cleanText(html.match(/<title\b[^>]*>([^<]+)<\/title>/i)?.[1]).split('|').map(s=>s.replace(/공식.*|official.*/i,'').trim());
  if(!html||(!match(b.title)&&!names.some(match)))return;
  return {...b,name:names.find(match)||b.title,rooms:sourceRooms(kind,html,b.u)}
 }))).filter(Boolean);
 const check={stage:'catalog',host:new URL(root).hostname,status:index?200:0,properties:branches.length,matches:props.length,details:props[0]?.rooms.length||0};
 checks.push(check);
 if(props.length>1)return {ambiguous:true};
 const b=props[0];if(!b)return null;
 const score=t=>/키즈|온돌|kids|캐릭터|connecting|커넥팅|family/i.test(t)?-2:/suite|스위트|house|king|코너|corner/i.test(t)?3:/디럭스|deluxe/i.test(t)?2:/double|더블/i.test(t)?1:0;
 const candidates=b.rooms.sort((a,b)=>score(b.title)-score(a.title)).slice(0,4);
 const galleries=await Promise.all(candidates.map(async item=>{
  const html=await page(item.u.href);
  return catalogImages(kind,html,item)
 }));
 check.images=galleries.map(g=>g.length);
 // Prefer standard interiors over kids, pet or themed detail shots.
 const groups=galleries.filter(g=>g.length).sort((a,b)=>{
  const merit=g=>Math.min(4,g.length)+(g.length>1&&/키즈|펫|반려|pet|kids|캐릭터/i.test(g[0].room)?-1.5:0);
  return merit(b)-merit(a)||b.length-a.length
 });
 // Keep the eight-photo budget, reserving up to three for a second room.
 const first=8-Math.min(3,groups[1]?.length||0);
 const rows=groups.slice(0,2).flatMap((g,i)=>g.slice(0,i?8-Math.min(first,groups[0].length):first));
 return {name:b.name,source:rows[0]?.roomSource||b.u.href,catalog:root,rows,groups:groups.length}
}
