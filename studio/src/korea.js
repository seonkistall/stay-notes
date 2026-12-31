// The Korean hotel hub is the sole source of branch names and room URLs.
// A room has a hero gallery, then amenities and a separately labelled plan.
// Never use the amenities, offers or the plan as photos of the room.
const KoreaProvider=(()=>{
 const root='https://www.lahanhotels.com/hub/ko/main.do',host=new URL(root).hostname;
 hotelOrigins.add(host);mediaOrigins.add(host);
 function supports(input){return /라한|lahan/.test(propertyKey(input))}
 function names(input){
  const k=propertyKey(input).replace(/lahan/g,'라한').replace(/select|셀렉트|호텔|hotel|현대바이|hyundaiby/g,'');
  return [k,k.replace(/^(.+)라한$/,'라한$1')].filter(t=>t.length>2)
 }
 // The CMS emits lazy image attributes and inline CSS as well as plain
 // img src. Decode only HTML separators, then rebuild the two numeric keys.
 function images(html,base){
  const list=[];
  const re=/(?:^|[\s"'(=])((?:(?:https?:)?\/\/[a-z0-9.:-]+)?\/?revolution\/content\/fileImage\.do\s*\?[^"'<>\s)\\]{1,240})(?=$|[\s"')<>\\])/ig;
  for(const match of html.matchAll(re)){
   const raw=match[1].replace(/\s*\?/,'?').replace(/^http:\/\//i,'https://').replace(/^revolution\//,'/revolution/');
   const u=catalogHref(raw,base);
   if(!u||u.hostname!==host||u.pathname!=='/revolution/content/fileImage.do')continue;
   const id=u.searchParams.get('cntntsSn'),file=u.searchParams.get('fileId');
   if([...u.searchParams].length!==2||!/^\d{1,12}$/.test(id)||!/^\d{1,12}$/.test(file))continue;
   const start=html.lastIndexOf('<',match.index),end=html.indexOf('>',match.index);
   const tag=start>=0&&end>start&&end-start<4500?html.slice(start,end+1):'';
   const alt=cleanText(tag.match(/\balt\s*=\s*["']([^"']*)["']/i)?.[1]);
   if(!/^<(?:img|source|picture|div|span|li|figure|a|i|section|video|p)\b/i.test(tag))continue;
   list.push({id,url:u.origin+u.pathname+'?cntntsSn='+id+'&fileId='+file,alt,at:match.index})
  }
  return list
 }
 function roomPageRows({u,title},html,stats){
  const clean=html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'')
   .replace(/&(?:amp;){1,3}|&#(?:0*38|x0*26);/ig,'&').replace(/&(?:nbsp|#160);/ig,' ')
   .replace(/(?:&quot;|&#34;|&#39;)/gi,'"').replace(/\\\//g,'/').replace(/\\u0026/g,'&')
   .replace(/\s*([?&])\s*(cntntsSn|fileId)\s*=\s*(\d+)/g,'$1$2=$3');
  const labels=[...clean.matchAll(/(?:도면|평면도)(?:\s|<[^>]{1,150}>)*보기/g)];
  const all=images(clean,u);
  const photos=all.filter(i=>!/아이콘|도면|logo|로고|평면|이벤트|프로모션|예약문의|후기|배너/i.test(i.alt));
  const specs=clean.search(/(?:투숙\s*인원|침대\s*타입|객실\s*어메니티)/);
  const before=labels.find(i=>i.index>(photos[0]?.at??0)&&(specs<0||i.index<specs));
  const stop=before?.index??specs;
  Object.assign(stats,{length:html.length,fileImages:html.match(/fileImage\.do/ig)?.length||0,
   query:clean.match(/fileImage\.do\?(?:cntntsSn|fileId)=\d+&(?:cntntsSn|fileId)=\d+/ig)?.length||0,
   img:clean.match(/<img\b/ig)?.length||0,labels:labels.length,stop,specs,same:all.length,
   first:all[0]?.at??-1,last:all.at(-1)?.at??-1});
  if(stop<0)return [];
  const hero=clean.slice(0,stop);
  const photo=photos.filter(i=>i.at<stop);
  const id=photo.at(-1)?.id;
  if(!id)return [];
  // Category and first room links can be identical. Prefer the full name
  // printed between the final gallery photo and the plan button.
  const visible=cleanText(hero.slice(-900).replace(/<[^>]*$/,''));
  const room=visible.match(/(?:^|\s)((?:디럭스|코너|패밀리|로열|셀렉트|프리미엄|스위트|슈페리어|스탠다드)(?:\s+[가-힣A-Za-z0-9]{1,14}){0,3})$/)?.[1]||title;
  const facts={},plain=cleanText(clean.slice(stop,stop+13000)).replace(/&sup2;|&#178;/ig,'²');
  const bed=plain.match(/침대\s*타입\s+([가-힣A-Za-z0-9 ,/+()×x·-]{1,55}?)\s+객실\s/);
  const spaces=(bed?plain.slice(bed.index+bed[0].lastIndexOf('객실')):plain).match(/객실\s+([가-힣A-Za-z0-9 ,/+()×x·-]{1,60}?)\s+면적\s/);
  const size=plain.match(/면적\s*([0-9]{1,4}(?:\.[0-9]{1,3})?)\s*(?:㎡|m\s*[²2])/i);
  if(bed)facts.bed=bed[1];
  if(spaces)facts.rooms=spaces[1];
  if(size)facts.size=size[1]+'㎡';
  const planStart=labels.at(-1)?.index;
  const plan=all.find(i=>i.id===id&&i.at>stop&&/도면|평면|floor\s*plan/i.test(i.alt))||
    (planStart>stop?all.find(i=>i.id===id&&i.at>planStart&&i.at<planStart+5500&&!i.alt):null);
  const unique=[...new Set(photo.filter(i=>i.id===id&&i.url!==plan?.url).map(i=>i.url))];
  return unique.slice(0,8).map(url=>({url,room,caption:room,credit:host,roomSource:u.href,
    ...(plan?{planURL:plan.url}:{}),...(Object.keys(facts).length?{facts}:{})}))
 }
 async function discover(input,fetchAsset,checks=[]){
  if(!supports(input))return null;
  async function page(url){
   try{
    const r=await fetchAsset(url,false);
    return r?.bytes&&['text/html','application/xhtml+xml'].includes(r.type)?new TextDecoder().decode(r.bytes):''
   }catch{return ''}
  }
  const hub=await page(root);
  const branches=galleryAnchors(hub,root).filter(({u,title})=>!u.search&&/^\/(?!hub\/)[a-z0-9-]{2,24}\/ko\/main\.do$/.test(u.pathname)&&supports(title));
  // Accept the Romanized city advertised by the branch slug too.
  const query=names(input),matches=branches.filter(b=>[...names(b.title),
    '라한'+propertyKey(b.u.pathname.split('/')[1])].some(k=>query.includes(k)));
  const report={stage:'catalog',host,status:hub?200:0,properties:branches.length,matches:matches.length,details:0};
  checks.push(report);
  if(matches.length!==1)return matches.length?{ambiguous:true}:null;
  const branch=matches[0],body=await page(branch.u.href),folder=branch.u.pathname.split('/')[1];
  const rooms=galleryAnchors(body,branch.u).filter(({u,title})=>!u.search&&u.pathname.split('/')[1]===folder&&
    /^\/[a-z0-9-]+\/ko\/rooms\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+\.do$/.test(u.pathname)&&
    !/전체|예약|라운지|목록|이벤트|오퍼/.test(title));
  report.details=rooms.length;
  const score=t=>/키즈|온돌|컨셉|캐릭터/.test(t)?0:/로열|셀렉트|프리미엄/.test(t)?4:/스위트/.test(t)?3:/디럭스/.test(t)?2:1;
  const best=rooms.sort((a,b)=>score(b.title)-score(a.title)).slice(0,4);
  const stats=best.map(()=>({}));
  const sets=await Promise.all(best.map(async(item,index)=>roomPageRows(item,await page(item.u.href),stats[index])));
  // Some pages are served as a transient empty template. Only retry
  // successful HTML pages that matched the branch but contained no media.
  if(!sets.some(s=>s.length)){
   const retry=stats.flatMap((stat,k)=>stat.length>100&&!stat.same?[k]:[]).slice(0,2);
   if(retry.length){
    report.retried=retry.length;
    await Promise.all(retry.map(async k=>{const item=best[k];sets[k]=roomPageRows(item,await page(item.u.href),stats[k])}))
   }
  }
  if(!sets.some(s=>s.length))report.parse=stats;
  report.images=sets.map(s=>s.length);
  report.plans=sets.filter(s=>s[0]?.planURL).length;
  const groups=sets.filter(s=>s.length).sort((a,b)=>Math.min(5,b.length)-Math.min(5,a.length)||Number(!!b[0].planURL)-Number(!!a[0].planURL));
  // Keep the eight-photo budget, reserving up to three for a second room.
  const first=8-Math.min(3,groups[1]?.length||0);
  const rows=groups.slice(0,2).flatMap((g,i)=>g.slice(0,i?8-Math.min(first,groups[0].length):first));
  return {name:branch.title,source:rows[0]?.roomSource||branch.u.href,catalog:root,rows,groups:groups.length}
 }
 return Object.freeze({supports,discover})
})();
