// Public, human-facing Korean resort directories only. Every room URL and
// photograph must be linked by the branch and the room respectively.
const DomesticProvider=(()=>{
 const base='https://www.sonohotelsresorts.com',credit=new URL(base).hostname,jeju='https://hoteltheborn.com';
 for(const origin of [base,jeju]){
  const host=new URL(origin).hostname;
  hotelOrigins.add(host);mediaOrigins.add(host)
 }
 const branches=[
  ['쏠비치 삼척','Sol Beach Samcheok','solbeach_sc/hotel'],
  ['쏠비치 진도','Sol Beach Jindo','solbeach_jd/resort'],
  ['쏠비치 양양','Sol Beach Yangyang','solbeach_yy/roomsviewall'],
  ['소노캄 여수','Sono Calm Yeosu','calm_ys/roomsviewall'],
  ['소노캄 고양','Sono Calm Goyang','calm_gy/roomsviewall'],
  ['호텔 더본 제주','Hotel Theborn Jeju','accommodations/',jeju]
 ];
 const key=s=>propertyKey(s).replace(/호텔|hotel/g,'').replace(/^솔비치/,'쏠비치').replace(/^제주더본$/,'더본제주').replace(/^jejutheborn$/,'thebornjeju');
 const find=s=>branches.find(([ko,en])=>[ko,en].some(n=>key(n)===key(s)));
 function attr(tag,k){
  return tag.match(new RegExp('\\s'+k+'\\s*=\\s*["\']([^"\'<>]{1,430})["\']','i'))?.[1]||''
 }
 function jejuRows(item,html,stats){
  // Match the suite's own headline and file prefix against the directory
  // slug. The general hotel gallery, amenities and other suites are excluded.
  const {u,slug}=item;
  const heading=[...html.matchAll(/<h1\b[^>]*>([\s\S]{1,260}?)<\/h1\s*>/gi)]
   .find(m=>propertyKey(cleanText(m[1]))===slug+'suite');
  stats.chars=html.length;
  if(!heading)return [];
  const room=cleanText(heading[1]),body=html.slice(heading.index);
  const cut=body.search(/<h2\b[^>]*>(?:\s|<[^>]{1,150}>)*overview/i);
  if(cut<0)return [];
  const description=cleanText(body.slice(cut)).slice(0,450);
  const size=description.match(/\bExtent\s*(\d{1,3}(?:\.\d{1,2})?)\s*(?:㎡|m²|m2)/i)?.[1];
  const spaces=description.match(/\bRoom\s*([가-힣0-9 ,+/()]{2,68}?)\s*Bed\b/i)?.[1];
  const facts={...(size?{size:size+'㎡'}:{}),...(spaces?{rooms:spaces.trim()}:{})};
  const rows=new Map(),imgs=[...body.slice(0,cut).matchAll(/<img\b[^>]{1,2500}>/gi)];
  stats.img=imgs.length;
  for(const [tag] of imgs){
   const img=catalogHref(attr(tag,'data-src')||attr(tag,'src'),u);
   const photo=img?.pathname.match(/^\/wp-content\/themes\/hoteltheborn\/assets\/images\/slide_([a-z_-]+)\d{1,3}\.(?:jpe?g|png|webp)$/i);
   if(!photo||img.search||photo[1]!==slug)continue;
   rows.set(img.href,{url:img.href,room,caption:room,roomSource:u.href,credit:u.hostname,facts})
  }
  return [...rows.values()].slice(0,8)
 }
 function roomRows(item,branch,html,parse){
  html=html.replace(/<nav\b[^>]*>[\s\S]*?<\/nav\s*>/gi,' ');
  const text=cleanText(html);
  parse.chars=html.length;
  const at=text.search(/객실\s*타입/);
  if(at<0||!propertyKey(text.slice(0,at)).includes(propertyKey(branch[0])))return [];
  const plain=text.slice(at,at+500);
  const size=plain.match(/면적\s*(\d{1,3}(?:\.\d{1,3})?)\s*(?:㎡|m²|m2)/i)?.[1];
  const spaces=plain.match(/객실\s*구성\s*([가-힣0-9 ,+/()]{2,68}?)\s*위치/)?.[1];
  const facts={...(size?{size:size+'㎡'}:{}),...(spaces?{rooms:spaces.trim()}:{})};
  const cut=html.search(/객실\s*타입/),hero=html.slice(0,cut<0?html.length:cut);
  const imgs=[...hero.matchAll(/<img\b[^>]{1,2500}>/gi)];
  parse.img=imgs.length;
  const rows=new Map();
  const title=item.title.replace(/^[^/]*\/\s*/,'').replace(/\s+(?:더블|싱글|트윈|온돌|킹베드).*/,'')
   .replace(/^(호텔|리조트|노블리안)\s+/,'').replace(/^(?:프리미어|슈페리어|디럭스|패밀리|스위트|(?:실버|골드|로얄)\s*스위트)\s+(?=\S+\s+)/,'').trim();
  const view=/(?:스퀘어오션뷰|파셜오션뷰|오션뷰|스탠다드|파노라마)/,roomKey=propertyKey(title).replace(view,'');
  if(!roomKey||title.length>75||!propertyKey(text.slice(0,at)).includes(roomKey))return [];
  for(const match of imgs){
   const tag=match[0],alt=cleanText(attr(tag,'alt'));
   if(!propertyKey(alt).startsWith(propertyKey(branch[0]))||/평면|외관|야외|동선|도면|조식|라운지|배너|amenit|logo|map|thumb|비품|어메니티/i.test(alt))continue;
   const file=propertyKey(alt).slice(propertyKey(branch[0]).length).replace(/^(호텔|리조트|노블리안)/,'');
   if(!file.startsWith(roomKey)||view.test(file)&&file.match(view)[0]!==propertyKey(title).match(view)?.[0])continue;
   // Only public img[src] attachments. The site itself supplies the complete
   // path and opaque attachment identifier; neither is inferred or replayed.
   const raw=attr(tag,'data-src')||attr(tag,'src'),u=catalogHref(raw,item.u);
   if(!u||u.origin!==base||u.search||!/^\/api\/hms\/user\/management\/file\/image\/(?:[a-z0-9_+=-]|%2B|%2F|%3D){8,150}\/\d{1,3}$/i.test(u.pathname))continue;
   const zone=alt.match(/침실\d?|거실|욕실|화장실|주방|테라스|발코니|현관/)?.[0];
   const variant=alt.match(/트윈|더블|온돌|싱글/)?.[0];
   rows.set(u.href,{url:u.href,credit,room:title,caption:alt.slice(0,98),roomSource:item.u.href,facts,...(zone?{zone}:{}),...(variant?{variant}:{})})
  }
  return [...rows.values()].slice(0,6)
 }
 async function discover(input,fetchAsset,checks=[]){
  const branch=find(input);if(!branch)return null;
  const [name,,path,origin=base]=branch,catalog=origin+'/'+path;
  async function read(url){
   try{
    const r=await fetchAsset(url,false);
    if(!r?.bytes||!['text/html','application/xhtml+xml'].includes(r.type))return '';
    return new TextDecoder().decode(r.bytes).replace(/<!--[\s\S]*?-->|<(script|style|footer)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ')
   }catch{return ''}
  }
  const index=await read(catalog);
  const seen=new Set(),rooms=[];
  for(const [,link,body] of index.matchAll(/<a\b[^>]{0,1200}?\shref\s*=\s*["']([^"'<>]{1,480})["'][^>]{0,950}>([\s\S]{1,4900}?)<\/a\s*>/gi)){
   const u=catalogHref(link,catalog),title=cleanText(body);
   if(origin===jeju){
    const slug=u?.pathname.match(/^\/accommodations\/suite\/([a-z_-]{2,40})\/$/)?.[1];
    if(!slug||u.search||seen.has(u.pathname)||![slug,slug+'suite'].includes(propertyKey(title)))continue;
    seen.add(u.pathname);rooms.push({u,title,slug});continue
   }
   if(!u||!u.pathname.startsWith('/'+path+'/detail/')||!/^RM\d{6,11}$/.test(u.pathname.split('/detail/')[1])||seen.has(u.pathname)||!propertyKey(title).startsWith(propertyKey(name)))continue;
   if(/키즈|엑세서블|펫|pet friendly/i.test(title))continue;
   u.search='';seen.add(u.pathname);rooms.push({u,title})
  }
  const stat={stage:'catalog',host:new URL(origin).hostname,status:index?200:0,properties:branches.filter(b=>(b[3]||base)===origin).length,matches:rooms.length?1:0,details:rooms.length,length:index.length};
  checks.push(stat);
  if(!rooms.length)return null;
  const score=s=>/퍼시픽|팰리스|골드|로얄|실버|프레지덴셜/.test(s)?4:/스위트|이그제큐티브/.test(s)?3:/디럭스/.test(s)?2:1;
  const selected=rooms.sort((a,b)=>score(b.title)-score(a.title)).slice(0,4);
  const parse=selected.map(()=>({}));
  const groups=await Promise.all(selected.map(async(item,k)=>{
   const html=await read(item.u.href);
   return origin===jeju?jejuRows(item,html,parse[k]):roomRows(item,branch,html,parse[k])
  }));
  stat.images=groups.map(g=>g.length);if(!groups.some(g=>g.length))stat.parse=parse;
  const used=new Set(),rows=[];
  for(const g of groups.sort((a,b)=>b.length-a.length)){
   for(const row of g)if(!used.has(row.url)&&rows.length<8){used.add(row.url);rows.push(row)}
  }
  return {name,source:rows[0]?.roomSource||catalog,catalog,rows}
 }
 return Object.freeze({supports:s=>!!find(s),discover})
})();
