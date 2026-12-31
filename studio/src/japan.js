// Resolve Hotel Monterey properties against their current official directory.
// All network requests stay under the public same-origin directory, room
// details and guest room media. No hotel, room or image IDs are stored here.
const JapanProvider=(()=>{
 const base='https://www.hotelmonterey.co.jp',host=new URL(base).hostname;
 hotelOrigins.add(host);mediaOrigins.add(host);
 const brand=/몬토레|몬테레이|몬터레이|モントレ|monterey/i;
 const normalize=s=>propertyKey(cleanText(s).replace(/\s*(?:20\d\d년|rebrand opening:).*$/i,''))
  .replace(/호텔|ホテル|hotel/g,'').replace(/몬테레이|몬터레이/g,'몬토레')
  .replace(/(?:스파리조트|スパリゾート|sparesort|spaandresort)$/,'');
 function links(html,page,accept){
  const found=new Map();
  for(const [,href,body] of html.matchAll(/<a\b[^>]{0,900}?\shref\s*=\s*["']([^"']{1,480})["'][^>]{0,1200}>([\s\S]{0,4800}?)<\/a\s*>/gi)){
   const u=catalogHref(href,page);
   if(!u||u.search||!accept(u.pathname))continue;
   const label=cleanText(body)||cleanText(body.match(/\balt\s*=\s*["']([^"']{1,120})["']/i)?.[1]);
   const prev=found.get(u.href);
   if(!prev||label&&(!prev.title||label.length<prev.title.length))found.set(u.href,{u,title:label.slice(0,130)})
  }
  return [...found.values()]
 }
 function gallery(html,item){
  if(!html)return [];
  const title=cleanText(html.match(/<title\b[^>]*>([\s\S]{1,350}?)<\/title>/i)?.[1]).split(/[｜|]/)[0].replace(/^(?:〖公式〗|【公式】)/,'').trim();
  const room=title&&!brand.test(title)&&title.length<=75?title:item.title.slice(0,75);
  if(!room||/error|not found|アクセスエラー|페이지 오류|사이트맵/i.test(room))return [];
  const page=html.replace(/<!--[\s\S]*?-->|<(script|style|footer|nav)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'');
  const size=cleanText(page).match(/(?:객실\s*크기|ルームサイズ|広さ|客室面積|room size|size of room)\s*[：:｜|]?\s*(\d{1,3}(?:\.\d{1,2})?(?:\s*[-~～]\s*\d{1,3}(?:\.\d{1,2})?)?)\s*(?:㎡|平米|m2|m²|sq\.?\s*m)/i);
  const cut=page.search(/(?:객실\s*크기|ルームサイズ|広さ|客室面積|room size|size of room)\s*(?:[:：｜|]|<\/)/i);
  const photos=new Map(),plans=new Map();
  for(const match of page.matchAll(/(?:\s(?:src|data-src|data-original|href)\s*=\s*["']|url\(\s*["']?)([^"'()<>\s]{1,360}\.(?:jpe?g|png|webp))(?=["')])/gi)){
   const url=catalogHref(match[1],item.u);
   if(!url||url.origin!==base||url.search||!/^\/upload_file\/[a-z0-9_-]+\/stay\/[a-z0-9_.-]+\.(?:jpe?g|webp|png)$/i.test(url.pathname))continue;
   const filename=url.pathname.split('/').pop();
   if(/^(?:fig(?:ure)?[_-]|floor[_-]?plan|madori|layout[_-]|zumen|plan[_-])/i.test(filename)){plans.set(url.href,url);continue}
   if(cut>=0&&match.index>cut||/amenit|breakfast|banner|lobby|facility|exterior|restaurant|thumb|map[_-]|floor[_-]?plan|madori|_plan\.|icon|logo|detail[_-]map/i.test(filename))continue;
   photos.set(url.href,url)
  }
  const plan=plans.size===1?[...plans.values()][0]:undefined;
  return [...photos.values()].slice(0,6).map(url=>({
   room,caption:room,url:url.href,roomSource:item.u.href,credit:host,
   ...(plan&&plan.pathname.split('/')[2]===url.pathname.split('/')[2]?{planURL:plan.href}:{}),
   ...(size?{facts:{size:size[1]+'㎡'}}:{})
  }))
 }
 async function discover(input,fetchAsset,checks){
  const lang=/[가-힣]/.test(input)?'kr/':/[ァ-ンぁ-ん一-龯]/.test(input)?'':'en/';
  const catalog=base+'/'+lang+'hotellist/',key=normalize(input);
  async function read(url){
   try{
    const u=new URL(url);
    if(u.origin!==base||u.username||u.password||u.search||u.hash)return '';
    const r=await fetchAsset(u.href,false);
    return r?.bytes&&['text/html','application/xhtml+xml'].includes(r.type)?new TextDecoder().decode(r.bytes):''
   }catch{return ''}
  }
  const index=await read(catalog),path=new RegExp('^/'+lang+'[a-z0-9_-]+/$','i');
  const properties=links(index,catalog,p=>path.test(p)).filter(p=>brand.test(p.title)&&p.u.href!==catalog);
  const hits=properties.filter(b=>normalize(b.title)===key);
  const stat={stage:'catalog',host,status:index?200:0,properties:properties.length,matches:hits.length,details:0};
  checks.push(stat);
  if(hits.length>1)return {ambiguous:true};
  if(!hits.length)return null;
  const branch=hits[0],stay=new URL('stay/',branch.u),html=await read(stay);
  const rooms=links(html,stay,p=>p.startsWith(stay.pathname)&&/^room\/[a-z0-9_-]{1,85}\.html$/i.test(p.slice(stay.pathname.length)));
  stat.details=rooms.length;
  const score=s=>/디럭스|デラックス|deluxe/i.test(s)?4:/superior|슈페리아|スーペリア|twin|트윈|ツイン/i.test(s)?3:/double|더블|ダブル|suite|스위트|スイート/i.test(s)?2:0;
  const selected=rooms.sort((a,b)=>score(b.title)-score(a.title)).slice(0,4);
  const galleries=await Promise.all(selected.map(async item=>gallery(await read(item.u),item)));
  stat.images=galleries.map(g=>g.length);
  const groups=galleries.filter(g=>g.length).sort((a,b)=>b.length-a.length||Number(!!b[0].planURL)-Number(!!a[0].planURL));
  // A photograph repeated by the provider in several room types is not
  // evidence of a connecting passage between those rooms.
  const seen=new Set(),rows=[];
  for(const group of groups){
   const fresh=group.filter(p=>!seen.has(p.url));
   if(fresh.length<2&&rows.length>=2)continue;
   for(const row of fresh.slice(0,Math.min(5,8-rows.length))){
    seen.add(row.url);rows.push(row)
   }
   if(rows.length>=7)break
  }
  return {name:branch.title,source:rows[0]?.roomSource||stay.href,catalog,rows,groups:groups.length}
 }
 return Object.freeze({supports:s=>brand.test(propertyKey(s)),discover})
})();
