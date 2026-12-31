// Name-only lookups can run without reading a visitor's Pages or any partner secrets.
// Only approved hotel domains are fetched, even for results from the public entity index.
hotelOrigins.add('app.lottehotel.com');
mediaOrigins.add('app.lottehotel.com');
const propertyKey=t=>String(t||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
for(const [name,english,city,source,label=''] of [
 ['시그니엘 부산','Signiel Busan','busan','https://app.lottehotel.com/busan-signiel/ko/rooms/premier-double-room-ocean-view','프리미어 더블 오션뷰'],
 ['롯데호텔 제주','Lotte Hotel Jeju','jeju','https://app.lottehotel.com/jeju-hotel/ko/rooms/deluxe-room-double-garden-view','디럭스 더블 룸(가든 뷰)'],
 ['파크 하얏트 서울','Park Hyatt Seoul','seoul','https://www.hyatt.com/park-hyatt/ko-KR/selph-park-hyatt-seoul/rooms'],
 ['파크 하얏트 부산','Park Hyatt Busan','busan','https://www.hyatt.com/park-hyatt/ko-KR/busph-park-hyatt-busan/rooms']
]){
 const parts=name.split(' '),end=parts.pop();
 directory.push({names:[name,english,end+' '+parts.join(' '),...label?[name+' '+label]:[]],name,source,label,dest:['kr',city+'-kr']})
}
async function resolvePublicProperty(input,signal,checks){
 const key=propertyKey(input),lang=/[가-힣]/u.test(input)?'ko':/[ァ-ンぁ-ん一-龯]/u.test(input)?'ja':'en';
 if(key.length<3)return null;
 async function query(params){
  const q=new URLSearchParams({...params,format:'json',formatversion:'2'});
  const r=await galleryRequest('https://www.wikidata.org/w/api.php?'+q,900000,'application/json',signal);
  checks.push({stage:'index',host:'www.wikidata.org',status:r.status});
  if(r.type!=='application/json'||!r.bytes)return null;
  return JSON.parse(new TextDecoder().decode(r.bytes))
 }
 try{
  const found=(await query({action:'wbsearchentities',search:input,language:lang,uselang:lang,type:'item',limit:'6'}))?.search||[];
  const ids=found.filter(f=>/^Q[1-9]\d*$/.test(f.id)&&[f.label,f.match?.text,...(f.aliases||[])].some(n=>propertyKey(n)===key)).map(f=>f.id);
  if(!ids.length)return null;
  const data=await query({action:'wbgetentities',ids:ids.join('|'),props:'claims|labels|aliases|descriptions',languages:[...new Set([lang,'en'])].join('|')});
  const hits=[];
  for(const id of ids){
   const e=data?.entities?.[id];
   if(!e||![...Object.values(e.labels||{}),...Object.values(e.aliases||{}).flat()].some(x=>propertyKey(x.value)===key))continue;
   if(!e.claims?.P31?.some(a=>a.mainsnak?.datavalue?.value?.id==='Q27686')&&!Object.values(e.descriptions||{}).some(d=>/hotel|resort|ryokan|호텔|리조트|旅館|ホテル/i.test(d.value)))continue;
   const list=(e.claims?.P856||[]).filter(c=>c.rank!=='deprecated').map(c=>c.mainsnak?.datavalue?.value).filter(u=>typeof u==='string');
   if(list.length)hits.push({id,list})
  }
  if(hits.length>1)return {ambiguous:true};
  if(!hits.length)return null;
  const {id,list}=hits[0];
  for(const url of list){
   let u;try{u=new URL(url)}catch{continue}
   if(!hotelOrigins.has(u.hostname)||u.protocol!=='https:'||u.port||u.username||u.password||u.search||u.pathname==='/')continue;
   let source=safeGalleryURL(u.href,undefined,false);
   if(!source)continue;
   return {name:input,source,entity:'https://www.wikidata.org/wiki/'+id,landingPage:!/(?:room|suite|accommodation|guestroom|\/stay|gallery)/i.test(u.pathname)}
  }
  return {unlisted:true,entity:'https://www.wikidata.org/wiki/'+id}
 }catch{return null}
}
function roomPage(html,home){
 const u=new URL(home),base=u.pathname.replace(/\/$/,'');
 const links=[];
 for(const m of html.matchAll(/<a\b[^>]{0,2400}\bhref\s*=\s*["']([^"'<>]{1,1800})["']/ig)){
  const link=safeGalleryURL(m[1],home,false);if(!link)continue;
  const v=new URL(link);
  if(u.origin!==v.origin||!v.pathname.startsWith(base+'/')||!/\/(?:rooms?|suites?|accommodation[s]?|guest-?rooms?|stay)(?:\/|[.\-]|$)/i.test(v.pathname))continue;
  links.push(link);if(links.length>=28)break;
 }
 return links.sort((a,b)=>a.length-b.length)[0]
}

// These stable image URLs come from the named room pages. Do not infer room
// identity from other properties' filenames or generic image search results.
for(const [hotel,urls] of [
 ['시그니엘 부산',["https://img.lottehotel.com/cms/asset/2026/09/08/46016/1767-1-2000-roo-LTSB.webp","https://img.lottehotel.com/cms/asset/2025/01/31/554/20210122-4-2000-roo-LTSB.webp","https://img.lottehotel.com/cms/asset/2026/09/08/46017/1767-2-2000-roo-LTSB.webp"]],
 ['롯데호텔 제주',["https://img.lottehotel.com/cms/asset/2025/01/31/953/888-1-2000-roo-LTJE.webp"]]
]){
 const p=directory.find(h=>h.name===hotel);
 officialGalleries.set(p.source,urls.map(url=>({url,room:p.label})))
}
function officialRoom(prop,url,caption,room){
 const path=new URL(url).pathname;
 if(prop.name==='더 프린스 파크 타워 도쿄'&&propertyKey(caption)!=='deluxetwinroom')return false;
 if(prop.label&&room&&propertyKey(prop.label)!==propertyKey(room))return false;
 if(prop.source===directory[0].source){
  const file=path.split('/').pop();
  // The property describes each of these photos as a different room class.
  const label=({'img_room_head.jpg':'스위트','img_room01.jpg':'주니어 스위트','img_room02.jpg':'디럭스','img_room03.jpg':'스탠다드','img_room04.jpg':'일본식 객실'})[file];
  return label||false
 }
 if(prop.source===directory[4].source){
  const m=path.match(/\/pic_mainfloor(01|02)_0([12])\.jpg$/);
  // Separate bed configurations unless the property provides matching evidence.
  return m?('메인 플로어 '+(m[1]==='01'?'디럭스':'스탠다드')+' · 사진 '+m[2]):false
 }
 if(prop.label&&caption&&/시그니엘|롯데호텔/.test(caption)){
  if(prop.name==='시그니엘 부산'&&/패밀리|트윈|스위트|미포/.test(caption))return false;
  if(prop.name==='시그니엘 서울'&&!/시그니엘 프리미어 룸/.test(caption))return false;
  if(prop.name==='롯데호텔 제주'&&!/가든/.test(caption))return false;
 }
 return room||prop.label||''
}
// A generic MIME response is accepted only for a supported, bounded, structurally
// valid image. MIME assertions that contradict the signature are never accepted.
function inspectRoomPhoto(bytes,mime,plan=false,sphere=false){
 // Some hotel endpoints return image/jpg. Still require a matching JPEG
 // signature, valid header dimensions, byte limits and a valid image header.
 if(mime==='image/jpg')mime='image/jpeg';
 if(!bytes||bytes.length<32||!['image/jpeg','image/webp','image/png','application/octet-stream','binary/octet-stream'].includes(mime))return null;
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
 const u16=(i,le=false)=>v.getUint16(i,le),u32=(i,le=false)=>v.getUint32(i,le);
 const str=(i)=>String.fromCharCode(...bytes.subarray(i,i+4));
 let width=0,height=0,type='';
 if(u32(0)===0x89504e47&&u32(4)===0x0d0a1a0a&&u32(8)===13&&str(12)==='IHDR'&&str(bytes.length-8)==='IEND'){
  type='image/png';width=u32(16);height=u32(20)
 }else if(str(0)==='RIFF'&&str(8)==='WEBP'&&u32(4,true)+8===bytes.length&&u32(16,true)<=bytes.length-20){
  type='image/webp';
  if(str(12)==='VP8X'&&!(bytes[20]&2)){
   width=1+u16(24,true)+bytes[26]*65536;height=1+u16(27,true)+bytes[29]*65536
  }else if(str(12)==='VP8 '&&bytes[23]===157&&u16(24)===0x012a){
   width=u16(26,true)&16383;height=u16(28,true)&16383
  }else if(str(12)==='VP8L'&&bytes[20]===47){
   const size=u32(21,true);width=(size&16383)+1;height=((size>>>14)&16383)+1
  }
 }else if(u16(0)===0xffd8&&bytes[2]===255){
  type='image/jpeg';let i=2;
  for(let n=0;i+9<bytes.length&&n<128;n++){
   if(bytes[i++]!==255)return null;
   while(bytes[i]===255)i++;
   if(i+8>=bytes.length)return null;
   const marker=bytes[i++],len=u16(i);
   if(len<2||i+len>bytes.length)return null;
   if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)){
    if(len<8)return null;height=u16(i+3);width=u16(i+5);break
   }
   if([217,218].includes(marker))break;
   i+=len
  }
 }
 const short=Math.min(width,height),long=Math.max(width,height);
 if(!type||mime.startsWith('image/')&&mime!==type||short<(plan?90:240)||long<(plan?170:480)||long/short>(plan?5:2.65)||width*height>(sphere?33554432:24000000))return null;
 if(sphere&&(type!=='image/jpeg'||width!==height*2||width<1920))return null;
 return {width,height,type}
}

// A catalogue entry names one representative room, never a property's entire inventory.
// Parameters on these exact, reviewed room pages are fixed hotel content identifiers.
hotelOrigins.add('www.princehotels.com');mediaOrigins.add('www.princehotels.com');
const fixedRoomPages=new Set();
for(const [name,aliases,dest,label,source,media] of [
 ['더그랜드롯데 서울',['롯데호텔 서울','롯데호텔서울 메인타워','Lotte Hotel Seoul','The Grand Lotte Seoul','서울 롯데호텔'],['kr','seoul-kr'],'메인 타워 주니어 스위트 룸','https://www.lottehotel.com/seoul-grand/ko/rooms/main-tower-club-floor-junior-suite-room',["https://img.lottehotel.com/cms/asset/2025/01/31/3796/180821-54-2000-acc-seoul-hotel%20%281%29.webp","https://img.lottehotel.com/cms/asset/2025/01/31/3792/180821-31-2000-acc-seoul-hotel%20%281%29.webp","https://img.lottehotel.com/cms/asset/2025/01/31/3782/180821-25-2000-acc-seoul-hotel%20%281%29.webp","https://img.lottehotel.com/cms/asset/2025/01/31/3784/180821-26-2000-acc-seoul-hotel%20%281%29.webp","https://img.lottehotel.com/cms/asset/2025/01/31/3790/180821-29-2000-acc-seoul-hotel%20%281%29.webp","https://img.lottehotel.com/cms/asset/2025/01/31/3786/180821-27-2000-acc-seoul-hotel%20%281%29.webp"]],
 ['더그랜드롯데 서울 이그제큐티브 타워',['롯데호텔 서울 이그제큐티브 타워','Lotte Hotel Seoul Executive Tower'],['kr','seoul-kr'],'이그제큐티브 타워 주니어 스위트 룸','https://www.lottehotel.com/seoul-grand/ko/rooms/executive-tower-junior-suite-room',["https://img.lottehotel.com/cms/asset/2025/02/13/15319/181026-19-2000-roo-LTSE.webp","https://img.lottehotel.com/cms/asset/2025/02/13/15320/181026-20-2000-roo-LTSE.webp","https://img.lottehotel.com/cms/asset/2025/02/13/15321/181026-22-2000-roo-LTSE.webp","https://img.lottehotel.com/cms/asset/2025/02/13/15323/181026-24-2000-roo-LTSE.webp","https://img.lottehotel.com/cms/asset/2025/02/13/15322/181026-23-2000-roo-LTSE.webp"]],
 ['서울신라호텔',['신라호텔 서울','The Shilla Seoul','Shilla Seoul','서울 신라'],['kr','seoul-kr'],'비즈니스 디럭스','https://www.shilla.net/seoul/accommodation/viewAccmo.do?contId=BD&lang=ja'],
 ['호텔28 명동',['명동 호텔28','Hotel28 Myeongdong','호텔28 명동 서울','서울 호텔28 명동'],['kr','seoul-kr'],'디럭스 더블','https://www.hotel28.co.kr/view/viewLink.do?page=homepage%2FENG%2Frooms%2FdeluxeDouble'],
 ['더 프린스 파크 타워 도쿄',['프린스 파크 타워 도쿄','The Prince Park Tower Tokyo','ザ・プリンス パークタワー東京'],['jp','tokyo-jp'],'디럭스 트윈','https://www.princehotels.com/parktower/guest-rooms/deluxe-twin-room/']
]){
 directory.push({name,names:[name,...aliases,name+' '+label],dest,label,source});
 if(new URL(source).search)fixedRoomPages.add(source);
 if(media)officialGalleries.set(source,media.map(url=>({url,room:label})))
}

// Source-side labels from checking individual official photographs. Coordinates
// are normalized observations on the exact image, never shared across hotels.
// The view solver still requires independent, pixel-level correspondences.
const observations=new Map();
function observe(name,entries){
 const prop=directory.find(d=>d.name===name),images=officialGalleries.get(prop.source);
 entries.forEach(([variant,zone,boxes=[]],i)=>{
  observations.set(images[i].url,{variant,zone,marks:boxes.map(([type,x0,y0,x1,y1])=>({type,x0,y0,x1,y1}))})
 })
}
observe('시그니엘 서울',[
 ['더블','침실',[['침대',.07,.29,.52,.84],['창',.52,.18,.9,.63],['테이블',.5,.58,.67,.77]]],
 ['더블','침대 부분'],['욕실','욕실',[['세면대',.004,.48,.33,.87],['문',.448,.19,.55,.705]]],
 ['트윈','침실'],['욕실','욕실',[['세면대',.04,.49,.41,.88],['문',.424,.1,.55,.65]]]
]);
observe('더그랜드롯데 서울',[
 ['별도 구성','침실'],['별도 거실','거실'],
 ['개방형 더블','거실',[['창',.365,.212,.634,.57],['의자',.417,.459,.55,.64],['테이블',.54,.601,.72,.877],['소파',.003,.49,.299,.982]]],
 ['트윈','침대 부분'],['트윈','침실'],
 ['개방형 더블','침실과 거실',[['창',.001,.198,.184,.494],['의자',.016,.434,.138,.581],['테이블',.076,.518,.213,.663],['TV',.274,.219,.377,.602],['침대',.414,.511,.994,.976]]]
]);
observe('더그랜드롯데 서울 이그제큐티브 타워',[
 ['거실','거실'],['더블','침실'],['거실','거실 정면'],['욕실','욕실'],['트윈','침실']
]);
function describePhoto(row){
 const observation=observations.get(row.url);
 if(!observation)return row;
 const {variant,zone,marks}=observation;
 return {...row,variant,zone,markers:row.markers?.length?row.markers:marks}
}
