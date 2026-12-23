import {createServer} from 'node:http';
import {randomBytes} from 'node:crypto';
import {readFileSync} from 'node:fs';
const editor=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const platforms=['Trip.com','Agoda','Booking.com','Airbnb'],origins=['mine','hotel',...platforms,'other'],hosts=[['trip.com'],['agoda.com','agoda.cn'],['booking.com','bstatic.com'],['airbnb.com','airbnb.co.kr','airbnb.co.uk','airbnb.co.jp','airbnb.ca','airbnb.com.au','airbnb.fr','airbnb.de','airbnb.es','airbnb.it','airbnb.com.tw','airbnb.co.nz','airbnb.mx','airbnb.com.br','airbnb.com.sg','airbnb.com.hk','abnb.me']];
function parseUrl(t){try{if(!/^https?:\/\/[^\\/]/i.test(t)||t.includes('\\'))return null;const u=new URL(t);return /^https?:$/.test(u.protocol)&&!u.username&&!u.password&&u.hostname&&!/[\u0000-\u0020]/.test(t)?u:null}catch{return null}}
function detect(t){let u=parseUrl(t);if(!u)return -1;const h=u.hostname.toLowerCase().replace(/\.$/,'');return hosts.findIndex(d=>d.some(v=>h===v||h.endsWith('.'+v)))}
function isSafe(t){return !!parseUrl(t)&&parseUrl(t).protocol==='https:'}


function pageKey(raw){
 const s=String(raw||'').trim().replace(/^http:\/\//i,'https://'),i=detect(s);
 if(i<0)return '';
 const u=parseUrl(s);if(!u||u.port)return '';
 let p=(u.pathname||'/').replace(/\/+$/,'').replace(/\/+/g,'/'),q=u.searchParams;
 const id=(...names)=>names.map(n=>q?.get(n)).find(n=>/^\d{1,22}$/.test(n||''))||'';
 let a;
 if(i===2){
 a=/^\/(?:hotel|property)\/([a-z]{2})\/([^/]+?)(?:\.[A-Za-z]{2}(?:-[A-Za-z]{2,4})?)?\.html?$/i.exec(p);
 if(a)return 'b:'+a[1].toLowerCase()+'/'+a[2].toLowerCase();
 if(id('hotel_id','hotelId'))return 'bid:'+id('hotel_id','hotelId')
 }
 if(i===1){
 a=/^\/(?:[a-z]{2}-[a-z]{2}\/)?([^/]+)\/hotel\/([^/]+)\.html?$/i.exec(p);
 if(a)return 'a:'+a[1].toLowerCase()+'/'+a[2].toLowerCase();
 if(id('hid','hotel_id','hotelId'))return 'aid:'+id('hid','hotel_id','hotelId')
 }
 if(i===0){a=/-hotel-detail-(\d+)/i.exec(p);let h=a?.[1]||id('hotelId','hotelid');if(h)return 't:'+h}
 if(i===3){a=/^\/rooms\/(\d+)(?:\/|$)/.exec(p);if(a)return 'r:'+a[1]}
 if((/^(?:\/share-|\/sl\/|\/slink\/|\/l\/|\/t\/)/i.test(p)||u.hostname==='abnb.me')&&p.length>3)return 'short:'+i+':'+u.hostname+p;
 return ''
}
function sitePhoto(raw,platform){
 if(typeof raw!=='string'||raw.length>8192||!Number.isInteger(platform))return '';
 let url=raw.trim().replace(/^http:\/\//i,'https://').replace(/^\/\//,'https://').replace(/&amp;/g,'&');
 const u=parseUrl(url);
 if(!u||u.protocol!=='https:'||u.port||!u.pathname||u.pathname==='/')return '';
 const bases=[['tripcdn.com','ctrip.com','trip.com'],['agoda.net','agoda.com','agodausercontent.com'],['bstatic.com'],['muscache.com','airbnb.com']][platform];
 if(!bases?.some(b=>u.hostname===b||u.hostname.endsWith('.'+b)))return '';
 if(!/\.(jpg|jpeg|png|webp|avif)(?:$|\/)/i.test(u.pathname)&&!/(?:\/hotelimages\/|\/xdata\/images\/hotel\/|\/images\/|\/im\/pictures\/|\/pictures\/)/i.test(u.pathname))return '';
 return u.href
}
function unpackData(row,i){
 const nameOf=x=>typeof x==='string'?x:x?.ko||x?.['ko-kr']||x?.['en-gb']||x?.fallback||'';
 let hotel=nameOf(row.hotel_name||row.hotelName||row.hotelname||row.name||row.property_name),url=row.property_url||row.hotel_url||row.hotelUrl||row.landingURL||row.url?.web||row.url||'',id=String(row.hotel_id||row.hotelId||row.hotelid||row.id||'');
 const parentRoom=nameOf(row.room_type||row.roomName||row.room_name)||'';
 let shots=[],seen=new Set();
 function add(item,room=parentRoom){
 if(!item)return;
 let raw=item.url||item,src=typeof raw==='string'?raw:raw.large||raw.standard||raw.original||raw.thumbnail_large||raw.src||raw.imageURL;
 src=sitePhoto(src,i);if(!src||seen.has(room+'\n'+src))return;
 seen.add(room+'\n'+src);shots.push({src,room:String(room||'').slice(0,100)})
 }
 for(let room of Array.isArray(row.rooms)?row.rooms:[]){
 const n=nameOf(room?.name||room?.room_name)||parentRoom;
 for(let p of Array.isArray(room?.photos)?room.photos:[])add(p,n)
 }
 for(let p of Array.isArray(row.photos)?row.photos:[])add(p,nameOf(p?.room_type||p?.room||p?.room_name)||parentRoom);
 for(let k of Object.keys(row))if(/^(?:photo_?\d+|image_?url|photo_url|image_?\d+|photourl)$/i.test(k))add(row[k],parentRoom);
 if(typeof row.photos==='string')for(let s of row.photos.split('|'))add(s);
 return {id,url,hotel,shots}
}
function csvRecords(raw,fn){
 raw=raw.replace(/^\uFEFF/,'');let first=raw.split(/\r?\n/,1)[0],delim=[',','\t',';','|'].sort((a,b)=>first.split(b).length-first.split(a).length)[0];
 let quote=false,val='',row=[],keys=null;
 for(let j=0;j<=raw.length;j++){
 let c=raw[j]??'\n';
 if(c==='"'){if(quote&&raw[j+1]==='"'){val+='"';j++}else quote=!quote;continue}
 if(!quote&&(c===delim||c==='\n'||c==='\r')){
 row.push(val.trim());val='';if(c===delim)continue;if(c==='\r'&&raw[j+1]==='\n')j++;
 if(!keys&&row.some(Boolean))keys=row.map(s=>s.trim().toLowerCase().replace(/[\s-]+/g,'_'));
 else if(keys&&row.some(Boolean))fn(Object.fromEntries(keys.map((k,n)=>[k,row[n]||''])));
 row=[];continue
 }
 val+=c
 }
 if(quote)throw Error('CSV 따옴표가 닫히지 않았습니다.')
}
function locateRows(raw,link,manual=''){
 let key=pageKey(link),i=detect(link),items=[],providerID=String(manual||'').trim();
 if(!key||i<0)throw Error('단축 링크 대신 숙소 상세 페이지의 전체 주소를 사용하세요.');
 function add(row){
 if(!row||typeof row!=='object')return;
 const id=String(row.hotel_id||row.hotelId||row.hotelid||row.id||''),actual=row.property_url||row.hotel_url||row.hotelUrl||row.hotelurl||row.landingURL||row.landingurl||row.url?.web||(typeof row.url==='string'?row.url:'');
 let other=pageKey(actual),known=String(actual||'').trim();
 if(known&&detect(known)!==i)return;
 let explicit=!!providerID&&providerID===id;
 if(!known&&!explicit&&!key.match(/^(?:aid|bid|t|r):\d+$/))return;
 if(id&&/^(?:aid|bid|t|r):\d+$/.test(key)&&key.split(':')[1]!==id)return;
 if(id&&/^(?:aid|bid|t|r):\d+$/.test(other)&&other.split(':')[1]!==id)return;
 if(other!==key&&(!id||![i===1?'aid:'+id:i===2?'bid:'+id:i===0?'t:'+id:'r:'+id].includes(key))&&!(explicit&&(!other||/^(?:aid|bid):/.test(other))))return;
 if(known&&other&&other!==key&&!/^(?:aid|bid):/.test(other)&&!/^(?:aid|bid):/.test(key))return;
 if(providerID&&id&&providerID!==id)return;
 let normalized=unpackData(row,i);if(normalized.shots.length)items.push(normalized)
 }
 if(typeof raw==='string'&&!/^[\s\uFEFF]*[\[{]/.test(raw))csvRecords(raw,add);
 else{let d=typeof raw==='string'?JSON.parse(raw.replace(/^\uFEFF/,'')):raw;let arr=d?.data||d?.results||d?.hotels||d?.properties||d;for(let row of Array.isArray(arr)?arr:[arr])add(row)}
 let ids=new Set(items.map(x=>x.id).filter(Boolean));if(ids.size>1)throw Error('여러 숙소 ID가 일치합니다. 숙소 ID를 확인하세요.');
 const links=new Set();let shots=items.flatMap(x=>x.shots).filter(x=>{let k=x.room+'|'+x.src;if(links.has(k))return false;links.add(k);return true});
 return {hotel:items[0]?.hotel||'',id:items[0]?.id||'',shots}
}
const nonce=randomBytes(24).toString('hex');
let origin='';
function sourcesFromPage(raw,i){
 let shots=[],seen=new Set(),hotel='';
 const decode=s=>s.replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&').replace(/&#x2f;/ig,'/');
 const add=(v,room='')=>{
 if(Array.isArray(v)){for(let x of v)add(x,room);return}
 if(!v)return;
 let s=typeof v==='string'?v:v.contentUrl||v.url;if(typeof s!=='string')return;
 const u=sitePhoto(decode(s),i);const key=String(room||'')+'\n'+u;if(!u||seen.has(key)||shots.length>=96)return;
 seen.add(key);shots.push({src:u,room:String(room||'').slice(0,90)})
 };
 function parse(v,depth=0){
 if(!v||depth>8)return;if(Array.isArray(v)){v.forEach(x=>parse(x,depth+1));return}
 if(typeof v!=='object')return;
 let type=String(v['@type']||'');
 if(/Hotel|LodgingBusiness|Resort|VacationRental|Hostel|Apartment|Accommodation|BedAndBreakfast|GuestHouse|House|Room/i.test(type)){
 const room=/Room/i.test(type)?v.name||'':'';
 if(!room&&!hotel&&typeof v.name==='string')hotel=v.name.slice(0,120);
 parse(v.containsPlace,depth+1);add(v.image,room);add(v.photo,room)
 }
 parse(v['@graph'],depth+1);parse(v.mainEntity,depth+1)
 }
 for(let part of raw.matchAll(/<script\b[^>]*\btype\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/ig)){try{parse(JSON.parse(part[1]))}catch{}}
 for(let m of raw.matchAll(/<meta\b[^>]{1,12000}>/ig)){
 let at=Object.fromEntries([...m[0].matchAll(/\s([\w:-]+)\s*=\s*["']([^"']*)["']/g)].map(x=>[x[1].toLowerCase(),x[2]]));
 if(/^(?:og:image(?::secure_url|:url)?|twitter:image(?::src)?)$/i.test(at.property||at.name||''))add(at.content)
 }
 if(!shots.length)throw Error('공식 페이지의 공개 사진 정보가 없습니다. 제휴 데이터 파일 또는 제공받은 사진을 선택하세요.');
 return {hotel,shots}
}
async function request(url,opt={},limit=6000000){
 const r=await fetch(url,{...opt,redirect:'error',signal:AbortSignal.timeout(18000)});
 if(!r.ok||!r.body)throw Error('공식 서버 응답 '+r.status+' · 접근 권한과 링크를 확인하세요.');
 const chunks=[];let size=0;for await(let piece of r.body){size+=piece.length;if(size>limit)throw Error('응답이 너무 큽니다. 개별 사진 파일을 사용하세요.');chunks.push(piece)}
 return {buf:Buffer.concat(chunks),mime:(r.headers.get('content-type')||'').split(';')[0].toLowerCase()}
}
async function lookup(q){
 const link=q.link,i=detect(link),key=pageKey(link);
 if(i<0||!isSafe(link)||!key||key.startsWith('short:'))throw Error('리디렉션을 마친 HTTPS 숙소 상세 주소를 사용하세요.');
 if(q.method==='api'){
 const id=String(q.id||'')||key.match(/^bid:(\d+)$/)?.[1],token=process.env.BOOKING_API_TOKEN,affiliate=process.env.BOOKING_AFFILIATE_ID;
 if(i!==2||!id||!/^[1-9]\d{0,11}$/.test(id))throw Error('Booking.com의 숫자 숙소 ID가 필요합니다. 제휴 자료에 있는 ID를 확인하세요.');
 if(!token||!affiliate)throw Error('실행 전 BOOKING_API_TOKEN, BOOKING_AFFILIATE_ID 환경 변수를 설정해야 합니다. 키를 브라우저나 채팅에 붙여 넣지 마세요.');
 const r=await request('https://demandapi.booking.com/3.2/accommodations/details',{method:'POST',headers:{Authorization:'Bearer '+token,'X-Affiliate-Id':affiliate,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({accommodations:[+id],languages:['en-gb'],extras:['photos','rooms']})});
 const result=locateRows(JSON.parse(r.buf.toString('utf8')),link,id);
 if(!result.shots.length)throw Error('요청한 숙소의 URL·ID에 맞는 사진이 없습니다. 링크와 제휴 계약의 사진 제공 범위를 확인하세요.');
 return result
 }
 if(q.method!=='approved'||q.written!==true)throw Error('자동 조회 서면 허가가 있는 숙소만 공개 페이지 조회를 사용할 수 있습니다.');
 const u=new URL(link);
 if(u.port||!['www.booking.com','booking.com','www.agoda.com','agoda.com','www.trip.com','kr.trip.com','www.airbnb.com','www.airbnb.co.kr'].includes(u.hostname)||!/^(?:a|b|t|r):/.test(key))throw Error('공식 도메인의 전체 숙소 상세 주소가 필요합니다. 단축 링크는 펼쳐서 붙여 넣으세요.');
 const safe=new URL(u.pathname,u.origin);
 if(u.origin!==safe.origin)throw Error('올바르지 않은 주소입니다.');
 if(i===0&&u.searchParams.get('hotelId'))safe.searchParams.set('hotelId',key.slice(2));
 const r=await request(safe.href,{headers:{Accept:'text/html'}},10000000);
 if(r.mime!=='text/html')throw Error('숙소 안내 HTML이 아닙니다.');
 return sourcesFromPage(r.buf.toString('utf8'),i)
}
async function deliver(req,res){
 let send=(code,mime,response)=>{res.writeHead(code,{'Content-Type':mime,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Cross-Origin-Resource-Policy':'same-origin'});res.end(response)};
 if('http://'+req.headers.host!==origin)return send(403,'text/plain','Forbidden');
 if(req.method==='GET'&&req.url==='/')return send(200,'text/html;charset=utf-8',editor.replace('/*LOCAL_BRIDGE*/""',()=>JSON.stringify(nonce)));
 if(req.method!=='POST'||!['/lookup','/photo'].includes(req.url)||req.headers.origin!==origin||req.headers['x-stay']!==nonce)return send(403,'text/plain','Forbidden');
 try{
 let data='',total=0;req.setEncoding('utf8');for await(let piece of req){total+=piece.length;if(total>24000)throw Error('입력이 너무 깁니다.');data+=piece}
 const q=JSON.parse(data);
 if(req.url==='/lookup')return send(200,'application/json',JSON.stringify(await lookup(q)));
 const src=sitePhoto(q.src,q.platform);if(!src)throw Error('허용된 플랫폼 사진 주소가 아닙니다.');
 const r=await request(src,{headers:{Accept:'image/jpeg,image/png,image/webp,image/avif'}},18000000);
 if(!/^image\/(?:jpeg|webp|png|avif)$/.test(r.mime))throw Error('이미지 형식이 지원되지 않습니다.');
 return send(200,r.mime,r.buf)
 }catch(err){let msg=String(err.message||'');if(!/[가-힣]/.test(msg))msg='서버에 연결할 수 없습니다. 페이지 이동·접근 제한·응답 형식을 확인하세요.';return send(400,'application/json',JSON.stringify({error:msg.slice(0,200)}))}
}
const service=createServer((req,res)=>{deliver(req,res).catch(()=>res.destroy())});
service.listen(0,'127.0.0.1',()=>{
 origin='http://127.0.0.1:'+service.address().port;
 console.log('\nStay Notes\n브라우저에서 아래 주소를 여세요.\n'+origin+'/\n끝내려면 이 창에서 Ctrl+C를 누르세요.\n');
});
