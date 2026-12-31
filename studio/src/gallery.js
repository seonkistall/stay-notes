// Only public, explicitly scoped hotel websites. Never replay a referral, session, map or search URL.
const hotelOrigins=new Set(['www.lottehotel.com','www.hotel-relaxia.com','www.hyatt.com','www.kobe.hotelokura.co.jp','www.shilla.net','www.hotel28.co.kr','www.fourseasons.com','www.hilton.com','www.marriott.com','www.ihg.com','www.aman.com','www.peninsula.com','www.mandarinoriental.com','www.ritzcarlton.com','www.okura-nikko.com','www.walkerhill.com','www.paradisecity.co.kr','www.josunhotel.com','www.angsana.com','www.banyantree.com','www.shangri-la.com','www.anantara.com','www.kempinski.com','all.accor.com','www.accor.com','www.hoshinoresorts.com','hoshinoresorts.com','www.nikko-jalcity.com','www.princehotels.com','www.tokyuhotels.co.jp','www.signiel.com']);
const mediaOrigins=new Set([...hotelOrigins,'img.lottehotel.com','assets.hyatt.com','image.shilla.net','cache.marriott.com','www.hilton.com','digital.ihg.com','cf.bstatic.com','pix10.agoda.net',...Array.from({length:9},(_,n)=>'pix'+(n+1)+'.agoda.net'),'q-xx.bstatic.com','ak-d.tripcdn.com','dimg04.c-ctrip.com','dimg01.c-ctrip.com','photos.hotelbeds.com']);
const directory=[
 {names:['미네야마 고원 호텔 릴랙시아','미네야마 고원 호텔 릴랙시아 효고','峰山高原ホテルRelaXia','Mineyama Kogen Hotel Relaxia','Relaxia Mineyama Kogen Hotel'],name:'미네야마 고원 호텔 릴랙시아',source:'https://www.hotel-relaxia.com/hotel/'},
 {names:['시그니엘 서울','시그니엘 서울 프리미어','시그니엘 서울 시그니엘 프리미어 룸','signiel seoul','signiel seoul premier'],name:'시그니엘 서울',label:'시그니엘 프리미어 룸',source:'https://www.lottehotel.com/seoul-signiel/ko/rooms/signiel-premier-room'},
 {names:['그랜드 하얏트 서울','서울 그랜드 하얏트','grand hyatt seoul'],name:'그랜드 하얏트 서울',source:'https://www.hyatt.com/grand-hyatt/ko-KR/selrs-grand-hyatt-seoul/rooms'},
 {names:['하얏트 리젠시 와이키키','hyatt regency waikiki beach resort and spa','hyatt regency waikiki beach resort spa'],name:'하얏트 리젠시 와이키키',source:'https://www.hyatt.com/hyatt-regency/en-US/hnlrw-hyatt-regency-waikiki-beach-resort-and-spa/rooms'},
 {names:['고베 오쿠라 호텔','호텔 오쿠라 고베','hotel okura kobe','ホテルオークラ神戸'],name:'호텔 오쿠라 고베',source:'https://www.kobe.hotelokura.co.jp/en/mainfloor.html'}
];
// Official room galleries that render their image list with JavaScript.
// Images are still retrieved at run time, with the same source, robots and MIME checks.
const officialGalleries=new Map([
 [directory[1].source,["https://img.lottehotel.com/cms/asset/2025/01/31/351/180708-1-2000-acc-seoul-signiel.webp","https://img.lottehotel.com/cms/asset/2025/02/21/17941/180708-79-2000-acc-seoul-signiel.jpg.thumb.1440.1440.webp","https://img.lottehotel.com/cms/asset/2025/01/31/355/2838-02-2000-roo-LTSG.webp","https://img.lottehotel.com/cms/asset/2025/01/31/354/181114-2000-roo-LTSG.webp","https://img.lottehotel.com/cms/asset/2025/01/31/353/180708-4-2000-acc-seoul-signiel.webp"].map(url=>({url,room:directory[1].label}))],
 [directory[2].source,["https://assets.hyatt.com/content/dam/hyatt/hyattdam/images/2016/07/14/1449/Grand-Hyatt-Seoul-P706-Grand-Suite-King-Night-with-TV.jpg/Grand-Hyatt-Seoul-P706-Grand-Suite-King-Night-with-TV.16x9.jpg?imwidth=2560","https://assets.hyatt.com/content/dam/hyatt/hyattdam/images/2016/07/14/1449/Grand-Hyatt-Seoul-P705-Grand-Suite-King-Night-Riverview.jpg/Grand-Hyatt-Seoul-P705-Grand-Suite-King-Night-Riverview.16x9.jpg?imwidth=2560"].map(url=>({url,room:'그랜드 스위트 킹'}))]
]);
function propertyMedia(prop){
 const origin=new URL(prop.source).hostname;
 const specific={'app.lottehotel.com':['img.lottehotel.com'],'www.lottehotel.com':['img.lottehotel.com'],'www.hyatt.com':['assets.hyatt.com'],'www.shilla.net':['image.shilla.net'],'www.marriott.com':['cache.marriott.com'],'www.ihg.com':['digital.ihg.com']};
 return [origin,...(specific[origin]||[])];
}
function galleryReferences(prop,refs){
 const hosts=propertyMedia(prop),origin=hosts[0];
 return (Array.isArray(refs)?refs:[]).slice(0,8).flatMap(r=>{
  const url=safeGalleryURL(r?.url,prop.source,true);
  if(!url||!hosts.includes(new URL(url).hostname)||!r.room||typeof r.room!=='string'||!r.room.trim()||r.room.length>75)return [];
  if(prop.label&&r.room!==prop.label)return [];
  const markers=Array.isArray(r.markers)?r.markers.slice(0,12).filter(b=>b&&typeof b.type==='string'&&b.type.length<=5&&[b.x0,b.y0,b.x1,b.y1].every(v=>Number.isFinite(v)&&v>=0&&v<=1)&&b.x0<b.x1&&b.y0<b.y1).map(({type,x0,y0,x1,y1})=>({type,x0,y0,x1,y1})):[];
  return [{url,room:r.room,caption:String(r.caption||r.room).slice(0,100),credit:origin,markers}];
 })
}
function fromProperty(x,C,source){
 let u,search='';
 if(x.kind==='name')search=x.raw;
 else{
  const keys=x.key.split(':');
  const clean=x.landing||x.raw;
  u=new URL(clean);
  if(keys[0]==='a'||keys[0]==='b')search=decodeURIComponent(keys[1].split('/')[keys[0]==='a'?0:1]||'');
  if(keys[0]==='t')search=decodeURIComponent(u.pathname.split('/').filter(Boolean).at(-1)||'');
  if(googleListing(u))search=decodeURIComponent(u.pathname.split('/place/')[1]?.split('/')[0]||'').replaceAll('+',' ');
 }
 const compact=t=>t.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
 const hit=search&&directory.find(e=>e.names.some(n=>compact(n)===compact(search)));
 if(hit&&!source){
  // A matching slug in another country or city is not a sufficient identity check.
  const dest=hit.dest||{'시그니엘 서울':['kr','seoul-kr'],'그랜드 하얏트 서울':['kr','seoul-kr'],'호텔 오쿠라 고베':['jp','kobe-jp'],'하얏트 리젠시 와이키키':['us','honolulu-hi-us','honolulu-hi-us-us'],'미네야마 고원 호텔 릴랙시아':['jp','kamikawa-jp']}[hit.name]||[];
  if(x.key.startsWith('a:')&&!dest.includes(x.key.split('/')[1])||x.key.startsWith('b:')&&!dest.includes(x.key.split(':')[1].split('/')[0]))return null;
  return hit
 }
 // For a registered official page, remove all queries, anchors and tracking information.
 if(!source&&(!u||!x.organic||C.parse(x.raw).signal))return null;
 const target=source?new URL(source):u;
 if(source&&(target.search||target.hash))return null;
 if(!hotelOrigins.has(target.hostname)||target.protocol!=='https:'||target.port||target.username||target.password)return null;
 if(!directory.some(p=>p.source===target.origin+target.pathname)&&!/room|suite|guest|accommodation|stay|lodging|gallery|객실|客室|숙박/i.test(decodeURIComponent(target.pathname)))return null;
 const url=target.origin+target.pathname;C.parse(url);
 return directory.find(e=>e.source===url)||{name:search||target.hostname,source:url}
}
function googleListing(u){return ['www.google.com','maps.google.com','www.google.co.kr'].includes(u.hostname)&&u.pathname.startsWith('/maps/place/')}
function safeGalleryURL(raw,base,media=false){
 let u;try{u=new URL(String(raw).trim().replace(/&amp;/gi,'&'),base)}catch{return ''}
 if(u.protocol!=='https:'||u.username||u.password||u.port||u.href.length>1900||!(media?mediaOrigins:hotelOrigins).has(u.hostname))return '';
 if(!media&&fixedRoomPages.has(u.href))return u.href;
 if(/token|auth|session|password|email|redirect|returnurl|signature|access_key|callback|login|checkout|account|%0[ad]|%25|%2f|%5c/i.test(u.href))return '';
 u.hash='';
 if(media){
  if(!/\.(?:jpg|jpeg|webp|png)(?:\/|$)/i.test(u.pathname)||/logo|avatar|amenit|icon|sprite|spinner|banner|badge|(?:^|\/)(?:ico_|ttl_|img_header|sp_|madori|title)|customer-review|traveler|ugc|profile|placeholder/i.test(u.pathname))return '';
  for(const [k,v] of u.searchParams)if(!/^(?:w|h|width|height|imwidth|imheight|fit|q|quality|format|auto|resize|imageView2|s|impolicy|crop)$/i.test(k)||!/^[-A-Za-z0-9_,.]+$/.test(v))return '';
 }else if(u.search)return '';
 return u.href
}
function galleryRules(text,target){
 // Parse applicable groups, longest matching allow/disallow. A denied robots fetch fails closed.
 const groups=[];let group;
 for(const raw of text.split(/\r?\n/)){
  const row=raw.replace(/#.*/,'').trim(),a=row.indexOf(':');if(a<0)continue;
  const key=row.slice(0,a).toLowerCase().trim(),v=row.slice(a+1).trim();
  if(key==='user-agent'){if(!group||group.rules.length){group={names:[],rules:[]};groups.push(group)}group.names.push(v.toLowerCase())}
  else if(group&&['allow','disallow'].includes(key))group.rules.push({ok:key==='allow',v});
 }
 const exact=groups.filter(g=>g.names.includes('staynotes'));const applicable=exact.length?exact:groups.filter(g=>g.names.includes('*'));
 let score=-1,allowed=true;
 for(const {v,ok} of applicable.flatMap(g=>g.rules)){
  if(!v)continue;
  const pattern=v.replace(/\$$/,'').split('*'),end=v.endsWith('$');let pos=0,match=true;
  for(let n=0;n<pattern.length;n++){const i=target.indexOf(pattern[n],pos);if(i<0||(!n&&i!==0)){match=false;break}pos=i+pattern[n].length}
  if(match&&(!end||pos===target.length)&&(v.length>score||v.length===score&&ok)){score=v.length;allowed=ok}
 }
 return allowed
}
async function galleryRequest(url,limit,accept,signal){
 const r=await fetch(url,{redirect:'manual',credentials:'omit',headers:{'User-Agent':'StayNotes/1.0 (hotel room research)','Accept':accept},signal});
 if(!r.ok||Number(r.headers.get('content-length'))>limit||!r.body){await r.body?.cancel();return {status:r.ok?413:r.status}}
 const reader=r.body.getReader(),parts=[];let total=0;
 for(;;){const v=await reader.read();if(v.done)break;total+=v.value.length;if(total>limit){await reader.cancel();return{status:413}}parts.push(v.value)}
 const bytes=new Uint8Array(total);let pos=0;for(const a of parts){bytes.set(a,pos);pos+=a.length}
 return {status:r.status,bytes,type:r.headers.get('content-type')?.split(';')[0].trim().toLowerCase()}
}
function galleryParse(html,property){
 const rows=[],seen=new Set(),label=property.label||'',hosts=propertyMedia(property);
 const attr=(s,k)=>(s.match(new RegExp('(?:^|\\s)'+k+'\\s*=\\s*(?:"([^"]*)"|\\x27([^\\x27]*)\\x27|([^\\s>]+))','i'))||[]).slice(1).find(Boolean)||'';
 const add=(uri,caption='',room='')=>{
  const url=safeGalleryURL(uri,property.source,true);if(!url||!hosts.includes(new URL(url).hostname)||/\.(?:agoda\.net|bstatic\.com|tripcdn\.com|c-ctrip\.com)$/.test(new URL(url).hostname)||rows.length>=20||seen.has(url))return;
  const description=String(caption||'').replace(/<[^>]*>/g,'').trim().slice(0,115),roomType=officialRoom(property,url,description,room);
  if(roomType===false)return;
  const name=String(roomType).trim().slice(0,70);
  if(!name&&!/bed|room|twin|double|suite|interior|객실|침실|트윈|더블|룸|スイート|客室|ベッド/i.test(description+' '+url))return;
  if(/dining room|club lounge|guest review|travell?er|floorplan|gym|pool|lobby|spa\b|breakfast|restaurant|exterior|floor.?plan|restaurant|logo|평면|도면|로비|수영|조식|외관|부대시설|다이닝|투숙객|후기|리뷰/i.test(description+' '+url))return;
  if(label&&description&&!description.includes(label)&&!/room|객실|침실|bed/i.test(description))return;
  seen.add(url);rows.push({url,room:name,caption:description,credit:new URL(property.source).hostname})
 };
 const walk=(o,depth=0)=>{
  if(!o||typeof o!=='object'||depth>10)return;
  if(Array.isArray(o)){o.slice(0,80).forEach(x=>walk(x,depth+1));return}
  if(/^(?:HotelRoom|Suite|Accommodation|Room)$/i.test(o['@type'])&&typeof o.name==='string'){
   const photos=[].concat(o.photo||[],o.image||[]);for(const item of photos.slice(0,16))if(item)add(typeof item==='string'?item:item.contentUrl||item.url,item.caption||o.name,o.name)
  }
  for(const k of ['@graph','containsPlace','itemListElement','item','accommodation'])if(o[k])walk(o[k],depth+1)
 };
 for(const m of html.matchAll(/<script\b([^>]{0,1200})>([\s\S]*?)<\/script\s*>/gi))if(/application\/ld\+json/i.test(m[1]))try{walk(JSON.parse(m[2]))}catch{}
 const markup=html.replace(/<!--[\s\S]*?-->|<(script|style|nav|footer)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'');
 for(const [tag] of markup.matchAll(/<img\s[^>]{0,5000}>/ig)){
   const variants=(attr(tag,'data-srcset')||attr(tag,'srcset')).split(',').map(t=>t.trim().split(/\s+/)).filter(([u,size])=>u&&size&&/^[0-9]+w$/.test(size)&&parseInt(size)<=2100).sort((a,b)=>parseInt(b[1])-parseInt(a[1]));
   const src=variants[0]?.[0]||attr(tag,'data-src')||attr(tag,'data-original')||attr(tag,'src');
   const alt=attr(tag,'alt')||attr(tag,'title');
   const caption=alt.replace(/^\d+\s*\/\s*\d+\s*/,'').replace(/^.*? [–—] /,'').trim();
   if(src)add(src,alt,attr(tag,'data-room-name')||(!label&&/twin|double|suite|king|queen|객실|트윈|더블|스위트|ツイン/i.test(caption)?caption:''))
 }
 return rows
}
function imageData(bytes){
 const type=bytes[0]===255&&bytes[1]===216&&bytes[2]===255?'jpeg':bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71?'png':String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP'?'webp':'';
 if(!type)return '';
 let raw='';for(let i=0;i<bytes.length;i+=16384)raw+=String.fromCharCode(...bytes.subarray(i,i+16384));
 return 'data:image/'+type+';base64,'+btoa(raw)
}
// Listing URLs are an identity hint only. Never follow an affiliate URL,
// forward its query, or use a member photo as a hotel-supplied photograph.
function catalogSearch(x,C){
 if(x.kind==='name')return x.raw;
 try{
  const url=new URL(x.landing||x.raw),code=C.parse(url.href);
  if(code.target||code.i<0&&!googleListing(url))return '';
  const parts=decodeURIComponent(url.pathname).split('/').filter(Boolean);
  if(googleListing(url))return C.named(parts[2].replaceAll('+',' ')).raw;
  let slug='',region='',city='';
  if(code.i===1&&code.key.startsWith('a:')){
   const pair=code.key.slice(2).split('/');
   slug=decodeURIComponent(pair[0]);city=pair[1];region=city.split('-').at(-1);
  }else if(code.i===2&&code.key.startsWith('b:')){
   const pair=code.key.slice(2).split('/');slug=decodeURIComponent(pair[1]);region=pair[0]
  }else if(code.i===0&&code.key.startsWith('t:')){
   city=parts.at(-2)?.match(/^([a-z][a-z-]+)-hotel-detail-\d+$/i)?.[1]||'';
   slug=parts.at(-1);
   if(!city)return ''
  }else return '';
  const result=C.named(slug.replace(/[-_]+/g,' ')).raw;
  const key=propertyKey(result);
  const jp=JapanProvider.supports(result)||typeof TravelProvider!=='undefined'&&TravelProvider.supports(result);
  const kr=KoreaProvider.supports(result)||typeof DomesticProvider!=='undefined'&&DomesticProvider.supports(result);
  if(!jp&&!kr||jp&&kr)return '';
  if(region&&region!==(jp?'jp':'kr'))return '';
  if(city){
   const place=propertyKey(city.replace(/-(jp|kr)$/,'').replace(/-main-island$/,''));
   if(place.length<3||!key.includes(place))return ''
  }
  return result
 }catch{return ''}
}
async function discoverRooms(x,C,opts={}){
 const checks=[];
 const query=!opts.source&&!opts.feed&&(opts.resolve||x.kind!=='name')?catalogSearch(x,C):'';
 const network=query&&[JapanProvider,KoreaProvider,NHProvider,VirtualProvider,
  typeof TravelProvider!=='undefined'&&TravelProvider,typeof DomesticProvider!=='undefined'&&DomesticProvider,
  typeof SphereProvider!=='undefined'&&SphereProvider
 ].find(site=>site&&site.supports(query));
 const empty={rows:[],checks,reason:'검색 대기열에서 숙소 공식 갤러리와 허용된 제휴 자료를 찾습니다.'};
 let prop=fromProperty(x,C,opts.source);
 const stop=new AbortController(),timeout=setTimeout(()=>stop.abort(),42000),rules=new Map();
 const isSphere=url=>typeof SphereProvider!=='undefined'&&network===SphereProvider&&SphereProvider.isAsset(url);
 const fetchAsset=async(url,media)=>{
  const u=new URL(url),origin=u.origin;if(!rules.has(origin))rules.set(origin,galleryRequest(origin+'/robots.txt',196608,'text/plain',stop.signal));
  const r=await rules.get(origin);
  if(r.status!==404&&(!r.bytes||!/^text\/plain/.test(r.type)||!galleryRules(new TextDecoder().decode(r.bytes),u.pathname+u.search))){
   checks.push({stage:'robots',host:u.hostname,status:r.status});return null
  }
  const out=await galleryRequest(url,media?(isSphere(url)?6000000:2600000):3300000,media?'image/jpeg, image/png, image/webp':'text/html',stop.signal);
  checks.push({stage:media?'photo':'page',host:u.hostname,status:out.status,type:out.type});return out
 };
 try{
  let rows,info={};
  if(opts.feed&&Array.isArray(opts.feed)&&opts.partnerAccess===true){
   // A supplied hotel feed may grant image download, never broader crawling or publication.
   const platform=x.key.split(':')[0],bases={t:['tripcdn.com','c-ctrip.com'],a:['agoda.net'],aid:['agoda.net'],b:['bstatic.com'],bid:['bstatic.com']}[platform]||[];
   rows=opts.feed.slice(0,8).flatMap(r=>{
    const url=safeGalleryURL(r?.url,undefined,true);
    if(!url||!bases.some(d=>new URL(url).hostname.endsWith('.'+d)))return [];
    return [{url,caption:String(r.caption||'').slice(0,100),room:String(r.room||'').slice(0,75),credit:x.program}]
   });info={partner:true}
  }else if(!prop&&query&&(network||chainFor(query))&&!opts.source){
   const found=network?await network.discover(query,fetchAsset,checks):await findCatalogRooms(query,chainFor(query),fetchAsset,checks);
   if(found?.ambiguous)return {...empty,ambiguous:true,reason:'이름이 비슷한 여러 지점이 있습니다. 지역과 지점명을 함께 입력하세요.'};
   if(!found)return {...empty,reason:checks.some(c=>c.stage==='robots')?'숙소 사이트가 자동 조회를 허용하는지 확인할 수 없습니다.':'공식 지점 목록에서 일치하는 숙소를 찾지 못했습니다. 지점명을 확인하세요.'};
   const {rows:items,...record}=found;info=record;rows=items;
   if(info.tourURL&&!rows.length)return {...info,checks,rows:[],reason:'숙소의 360° 투어를 찾았습니다. 제공자가 촬영한 지점 사이를 이동할 수 있습니다.'};
  }else{
   if(!prop&&opts.resolve&&x.kind==='name'&&!opts.source)prop=await resolvePublicProperty(x.raw,stop.signal,checks);
   if(prop?.ambiguous)return {...empty,ambiguous:true,reason:'동일한 숙소명이 여러 곳에 있습니다. 도시를 포함하거나 상세 페이지를 입력해 주세요.'};
   if(!prop||prop.unlisted)return {...empty,entity:prop?.entity};
   const url=safeGalleryURL(prop.source,undefined,false);
   if(!url)return empty;
   info={name:prop.name,source:prop.source,entity:prop.entity};
   let r=await fetchAsset(url,false);
   if(prop.landingPage&&r?.bytes){
    const next=roomPage(new TextDecoder().decode(r.bytes),url);
    if(!next)return {...empty,...info,reason:'공식 사이트는 확인했지만 객실별 갤러리를 구분하지 못했습니다. 상세 조사를 계속합니다.'};
    prop={...prop,source:next};info.source=next;r=await fetchAsset(next,false)
   }
   if(!r?.bytes||!['text/html','application/xhtml+xml'].includes(r.type))return {...empty,...info,reason:checks.some(o=>o.stage==='robots')?'공식 사이트의 자동 수집 허용 여부를 확인할 수 없어 중단했습니다. 승인된 자료 또는 예약 조사를 이용하세요.':'공식 사진 페이지를 자동으로 읽을 수 없습니다. 예약 작업에서 다른 공식 출처를 확인합니다.'};
   const parsed=galleryParse(new TextDecoder().decode(r.bytes),prop);
   const enriched=galleryReferences(prop,opts.references);
   const known=galleryReferences(prop,officialGalleries.get(prop.source));
   const used=new Set();
   rows=[...enriched,...parsed,...known].filter(row=>!used.has(row.url)&&used.add(row.url));
  }
  const photos=[];let bytes=0;
  if(info.partner){
   const urls=new Set();
   rows=rows.filter(p=>!urls.has(p.url)&&urls.add(p.url)&&!/guest review|travell?er|ugc|customer|투숙객|후기|리뷰/i.test(p.caption+' '+p.room));
  }
  for(let n=0;n<Math.min(8,rows.length)&&bytes<4000000&&!stop.signal.aborted;n+=3){
   await Promise.all(rows.slice(n,Math.min(8,n+3)).map(async(row,j)=>{
    try{
     const r=await fetchAsset(row.url,true);
     const sphere=isSphere(row.url);
     const image=inspectRoomPhoto(r?.bytes,r?.type,false,sphere);
     if(sphere&&r?.bytes&&!image)checks.push({stage:'panorama',status:'size-or-format',bytes:r.bytes.length});
     if(!image||bytes+r.bytes.length>(sphere?6000000:5500000))return;
     const data=imageData(r.bytes);if(data&&data.startsWith('data:'+image.type+';')){
      photos[n+j]={...(info.partner?row:describePhoto(row)), ...image,provider:sphere?'licensed':info.partner?'partner':'official',data};bytes+=r.bytes.length
     }
    }catch{}
   }))
  }
  // A floor plan is reference material for exactly one room. Never feed it to image matching.
  const plans=[],seenPlans=new Set();
  if(network)for(const photo of photos.filter(Boolean)){
   if(!photo.planURL||!photo.roomSource||seenPlans.has(photo.roomSource)||plans.length>=3||stop.signal.aborted)continue;
   seenPlans.add(photo.roomSource);
   try{
    const u=catalogHref(photo.planURL,photo.roomSource);
    if(!u||!validPlan(u)||u.href===photo.url)continue;
    const r=await fetchAsset(u.href,true);
    const meta=inspectRoomPhoto(r?.bytes,r?.type,true);
    if(!meta||r.bytes.length>1150000||bytes+r.bytes.length>7150000)continue;
    const data=imageData(r.bytes);if(!data?.startsWith('data:'+meta.type+';base64,'))continue;
    plans.push({...meta,room:photo.room,roomSource:photo.roomSource,url:u.href,data});bytes+=r.bytes.length
   }catch{}
  }
  return {...info,checks,...(plans.length?{plans}:{}),rows:photos.filter(Boolean),candidates:rows.length,reason:photos.some(Boolean)?'':'현재 페이지에서 분석 가능한 객실 사진을 가져오지 못했습니다. 예약 조사 결과를 확인하세요.'}
 }catch{return {...empty,stage:stop.signal.aborted?'timeout':'network',reason:'공식 페이지가 응답하지 않았습니다. 예약 조사를 계속합니다.'}}
 finally{clearTimeout(timeout)}
}

function validPlan(u){
 if(u.protocol!=='https:'||u.port||u.username||u.password||u.hash||u.href.length>540)return false;
 if(u.hostname==='www.lahanhotels.com')return u.pathname==='/revolution/content/fileImage.do'&&/^\?cntntsSn=\d{1,12}&fileId=\d{1,12}$/.test(u.search);
 return u.hostname==='www.hotelmonterey.co.jp'&&!u.search&&/^\/upload_file\/[a-z0-9_/-]+\.(?:png|jpe?g|webp)$/i.test(u.pathname)
}
