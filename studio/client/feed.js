;((global)=>{
'use strict';
const compact=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
const text=t=>typeof t==='string'?t.trim().slice(0,120):typeof t==='object'&&t?text(t.ko||t['ko-KR']||t.en||t['en-gb']||t['en-US']):'';
const list=v=>Array.isArray(v)?v:[];
const site={agoda:['pix10.agoda.net','pix8.agoda.net','pix6.agoda.net','pix4.agoda.net','pix1.agoda.net','pix2.agoda.net','pix3.agoda.net','pix5.agoda.net','pix7.agoda.net','pix9.agoda.net'],trip:['ak-d.tripcdn.com','dimg04.c-ctrip.com','dimg01.c-ctrip.com'],booking:['cf.bstatic.com','q-xx.bstatic.com']};
const provider=k=>({a:'agoda',aid:'agoda',t:'trip',b:'booking',bid:'booking'})[k?.split(':')[0]];
const photoSite=addr=>{try{const u=new URL(addr);return Object.keys(site).find(s=>site[s].includes(u.hostname))}catch{}};
function guest(r){
 if(!r||typeof r!=='object')return false;
 const by=r.authorType||r.author_type||r.uploadedBy||r.uploaded_by||r.owner_type||r.source_type||r.sourceType||r.photo_source||r.source||'';
 return [r.is_guest,r.isGuest,r.ugc,r.isUGC,r.is_ugc,r.isReview].some(v=>/^(1|true|yes)$/i.test(v))||
 [r.is_owner,r.isHotelProvided,r.is_hotel_provided].some(v=>/^(0|false|no)$/i.test(v))||
 /guest|review|travell?er|user|ugc|customer|투숙|고객|후기|리뷰|여행자/i.test(String(by)+' '+String(r.caption||''))
}
function photos(row){
 if(guest(row))return [];
 const out=[],seen=new Set();
 function add(a,room=''){
  if(!a||guest(a))return;
  const addr=typeof a==='string'?a:a.url?.original||a.url?.max1280||a.url?.max1024||a.url?.max500||a.url||a.imageUrl||a.image_url||a.photoUrl||a.photo_url||a.pictureUrl;
  if(typeof addr!=='string'||addr.length>1900||out.length>=64)return;
  let url;try{
   const u=new URL(addr);if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.port||!photoSite(addr))return;
   u.protocol='https:';u.hash='';
   if(!/\.(jpe?g|webp|png)(\/|$)/i.test(u.pathname)||/ugc|review|travell?er|avatar|token|password|email|auth|session|signature|secret/i.test(u.href))return;
   for(const [k,v] of u.searchParams)if(!/^(w|h|width|height|fit|q|quality|format|auto|resize|s|impolicy|crop)$/i.test(k)||!/^[-A-Za-z0-9_,.]+$/.test(v))return;
   url=u.href;
  }catch{return}
  if(seen.has(url))return;
  out.push({url,room:text(room||a.room_name||a.roomName||a.roomTypeName||row.room_name||row.roomname||row.roomName||row.roomTypeName||row.room_type_name||row.roomtypename).slice(0,70),caption:text(a.caption||a.description).slice(0,95)});seen.add(url)
 }
 for(const g of [...list(row.rooms),...list(row.roomTypes)])if(g&&!guest(g)){
  for(const p of [...list(g.photos),...list(g.images),...list(g.roomPictures),...list(g.pictures)])add(p,g.name||g.roomName||g.room_name||g.roomTypeName)
 }
 if(!out.length){
  for(const p of [...list(row.photos),...list(row.images),...list(row.hotelPictures)])add(p);
  for(const k of Object.keys(row))if(/^(?:(?:photo|image|picture)_?\d+|(?:image|photo|picture)_?url)$/i.test(k))add(row[k])
 }
 return out
}
function record(r){
 if(!r||typeof r!=='object'||guest(r))return;
 const feed=photos(r);if(!feed.length)return;
 const id=String(r.hotel_id||r.hotelId||r.hotelid||r.id||'');
 const raw=r.hotel_url||r.hotelUrl||r.hotelurl||r.url, C=global.SNCore;
 let x;
 if(raw){
  try{
   const url=new URL(raw);
   if(!['http:','https:'].includes(url.protocol)||url.port||url.username||url.password)return;
   url.protocol='https:';url.hash='';
   const orig=C.general(url.href);if(!provider(orig.key))return;
   url.search='';
   x=/^(?:a:|b:)/.test(orig.key)?C.general(url.href):fromId(provider(orig.key),orig.key.split(':')[1]);
   if(!x||x.key!==orig.key||/^\d+$/.test(id)&&/^(aid|bid|t):/.test(x.key)&&x.key.split(':')[1]!==id)return;
  }catch{return}
 }else{
  const ps=new Set(feed.map(p=>photoSite(p.url)));
  if(ps.size!==1)return;
  x=fromId([...ps][0],id)
 }
 if(!x)return;
 const platform=provider(x.key),items=feed.filter(p=>photoSite(p.url)===platform);if(!items.length)return;
 const brand=compact(r.platform||r.provider);
 if(brand&&({trip:'trip',tripcom:'trip',agoda:'agoda',booking:'booking',bookingcom:'booking'})[brand]!==platform)return;
 const names=[r.hotel_name,r.hotelName,r.hotelname,r.name,r.hotel_name_translated,r.translated_name,r.hotelNameTranslated,r.hotel_name_ko,r.name_ko,r.hotelNameEn,r.hotelNameKo,...list(r.aliases).slice(0,8)];
 const cities=[r.city,r.city_name,r.cityName,r.city_ko,r.cityNameKo].map(text).filter(Boolean), keys=new Set([x.key]);
 for(const s of names){
  const aliases=s&&typeof s==='object'?Object.values(s).slice(0,8):[s];
  for(const a of aliases){
   const n=compact(text(a));if(n.length<2)continue;
   keys.add('n:'+n);
   for(const c of cities){keys.add('n:'+n+compact(c));keys.add('n:'+compact(c)+n)}
  }
 }
 const alt=fromId(platform,id);if(alt&&alt.key!==x.key)keys.add(alt.key);
 return {keys:[...keys].slice(0,85),url:x.raw,key:x.key,platform,feed:items}
}
function fromId(p,id){
 if(!/^[1-9]\d{0,21}$/.test(id))return;
 const prefix={trip:'https://www.trip.com/hotels/detail/?hotelId=',agoda:'https://www.agoda.com/partners/partnersearch.aspx?hid=',booking:'https://www.booking.com/hotel.html?hotel_id='}[p];
 if(prefix)return global.SNCore.general(prefix+id)
}
const indexKey=x=>x.kind==='name'?'n:'+compact(x.raw):x.key;
function match(r,x){
 const item=record(r);if(item?.keys.includes(indexKey(x)))return global.SNCore.general(item.url)
}
function resolve(rows,x){
 const hits=rows.filter(r=>r.keys.includes(indexKey(x)));
 if(!hits.length)return;
 if(new Set(hits.map(r=>r.key)).size>1)throw Error('이름이 같은 숙소가 있습니다. 도시를 함께 입력하거나 숙소 상세 링크로 구분해 주세요.');
 const seen=new Set(),groups=new Map();
 for(const p of hits.flatMap(r=>r.feed)){
  if(seen.has(p.url))continue;seen.add(p.url);
  if(!groups.has(p.room))groups.set(p.room,[]);groups.get(p.room).push(p)
 }
 const feed=[...groups.values()].sort((a,b)=>Number(!!b[0].room)-Number(!!a[0].room)||b.length-a.length).flat().slice(0,8);
 return {x:global.SNCore.general(hits[0].url),feed,partnerAccess:true}
}
// Stream CSV/TSV, including quoted multiline descriptions. Store only normalized
// property identifiers, search keys and hotel media references on this device.
async function* scan(file){
 if(/\.json$/i.test(file.name)){
  if(file.size>32000000)throw Error('32MB 이하 JSON 또는 CSV를 선택하세요.');
  const raw=JSON.parse((await file.text()).replace(/^\uFEFF/,''));
  const items=raw?.data?.hotels||raw?.hotels||raw?.data||raw;
  for(const row of Array.isArray(items)?items:[items])yield row;
  return
 }
 const reader=file.stream().getReader(),decode=new TextDecoder();
 let header,sep,quoted=false,left='',pos=0;
 function row(s){
  if(!s.trim())return;
  if(!header)sep=s.includes('\t')?'\t':',';
  const values=[];let val='',q=false;
  for(let i=0;i<s.length;i++){
   const c=s[i];if(c==='"'){if(q&&s[i+1]==='"'){val+=c;i++}else q=!q}
   else if(c===sep&&!q){values.push(val.trim());val=''}else val+=c
  }
  values.push(val.trim());
  if(!header){header=values.map(k=>k.toLowerCase().replace(/\s+/g,'_'));return}
  if(values.length===header.length)return Object.fromEntries(header.map((k,i)=>[k,values[i]]))
 }
 try{
  for(;;){
   const chunk=await reader.read();left+=decode.decode(chunk.value,{stream:!chunk.done});
   let first=0;
   for(;pos<left.length;pos++){
    if(left[pos]==='"')quoted=!quoted;
    if(left[pos]==='\n'&&!quoted){const item=row(left.slice(first,pos));first=pos+1;if(item)yield item}
   }
   left=left.slice(first);pos-=first;
   if(left.length>2000000||chunk.done&&quoted)throw Error('사진 자료의 따옴표와 줄바꿈을 확인하세요.');
   if(chunk.done)break
  }
  const last=row(left);if(last)yield last;
 }finally{await reader.cancel().catch(()=>{})}
}
async function load(file,x){
 const items=[];
 for await(const row of scan(file)){const a=record(row);if(a?.keys.includes(indexKey(x)))items.push(a)}
 const out=resolve(items,x);
 if(!out)throw Error('같은 숙소 번호 또는 상세 주소와 사진을 함께 찾지 못했습니다.');
 return out
}
let storage;
function open(){
 if(!storage)storage=new Promise((yes,no)=>{
  const r=global.indexedDB.open('stay-room-sources-v1',1);
  r.onupgradeneeded=()=>{
   const db=r.result,st=db.createObjectStore('rows',{keyPath:['batch','n']});
   st.createIndex('name','keys',{multiEntry:true});db.createObjectStore('active',{keyPath:'platform'})
  };
  r.onsuccess=()=>yes(r.result);r.onerror=()=>no(Error('기기 저장소를 열 수 없습니다.'))
 });
 return storage
}
async function transaction(write,fn){
 const db=await open();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(['active','rows'],write?'readwrite':'readonly');
  tx.onabort=()=>reject(Error('저장 공간을 확인하세요. 이전 자료는 유지됩니다.'));
  const result=fn(tx.objectStore('active'),tx.objectStore('rows'));
  tx.oncomplete=()=>resolve(result?.result)
 })
}
const purge=(st,id)=>st.delete(IDBKeyRange.bound([id,0],[id,Number.MAX_SAFE_INTEGER]));
const status=()=>transaction(false,a=>a.getAll());
async function install(file,rights,progress=()=>{}){
 if(!file||rights?.owner!==true)throw Error('숙소 제공 사진과 조회 권한을 먼저 확인하세요.');
 const batch=global.crypto.randomUUID();let n=0,staged=[],skipped=0,platform;
 const flush=async()=>{if(staged.length){await transaction(true,(_,s)=>{for(const item of staged)s.put(item)});progress(n);staged=[]}};
 try{
  for await(const row of scan(file)){
   const item=record(row);
   if(!item||!item.keys.some(k=>k.startsWith('n:'))){skipped++;continue}
   if(platform&&platform!==item.platform)throw Error('제휴사별로 파일을 나눠서 연결하세요.');
   platform=item.platform;staged.push({...item,n:++n,batch});if(staged.length>=400)await flush()
  }
  if(!n)throw Error('숙소명, 숙소 ID 또는 상세 URL, 숙소 제공 이미지 주소가 있는 자료를 선택하세요.');
  await flush();
  const meta={batch,platform,n,skipped,date:Date.now(),edit:rights.edit===true};
  await transaction(true,(a,s)=>{
   const r=a.get(platform);r.onsuccess=()=>{if(r.result)purge(s,r.result.batch);a.put(meta)}
  });
  return meta
 }catch(e){await transaction(true,(_,s)=>purge(s,batch)).catch(()=>{});throw e}
}
async function remove(platform){
 await transaction(true,(a,s)=>{
  const r=a.get(platform);r.onsuccess=()=>{if(r.result)purge(s,r.result.batch);a.delete(platform)}
 })
}
async function lookup(x){
 if(!global.indexedDB)return [];
 let rows;
 const active=await transaction(false,(a,s)=>{rows=s.index('name').getAll(indexKey(x),501);return a.getAll()});
 if(rows.result.length>500)throw Error('일치하는 행이 많습니다. 숙소 상세 링크를 입력하세요.');
 const results=[];
 for(const m of active){
  const hit=resolve(rows.result.filter(i=>i.batch===m.batch),x);
  if(hit)results.push({...hit,edit:m.edit,platform:m.platform})
 }
 return results.sort((a,b)=>Number(b.edit)-Number(a.edit)||b.feed.length-a.feed.length)
}
global.SNFeed=Object.freeze({load,match,photos,record,resolve,install,status,remove,lookup});
})(window);
