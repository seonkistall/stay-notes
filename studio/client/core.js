;(()=>{
"use strict";
const programs=['Trip.com','Agoda 일반','Agoda Ambassador','Booking.com','Airbnb'],display=['Trip.com','Agoda','Booking.com','Airbnb'],media=['네이버 블로그','Instagram','Threads','YouTube','네이버 클립','TikTok'],channels=['네이버 블로그','Instagram 릴스','Threads','YouTube Shorts','네이버 클립','TikTok'];
const hosts=[['trip.com'],['agoda.com','agoda.cn'],['booking.com'],['airbnb.com','airbnb.co.kr','airbnb.co.uk','airbnb.co.jp','airbnb.ca','airbnb.com.au','airbnb.fr','airbnb.de','airbnb.es','airbnb.it','airbnb.com.tw','airbnb.co.nz','airbnb.mx','airbnb.com.br','airbnb.com.sg','airbnb.com.hk','abnb.me']];
const notice='광고 · 제휴 링크로 예약하면 수수료를 받습니다.',both='광고 · 숙박 지원 및 제휴 예약 수수료를 받습니다.';
const bad=m=>{throw Error(m)},brand=p=>[0,1,1,2,3][programs.indexOf(p)],idx=h=>hosts.findIndex(v=>v.some(d=>h===d||h.endsWith('.'+d)));

function decodeSafe(s){try{return decodeURIComponent(s)}catch{return s}}
function parse(s,depth=0){
 if(typeof s!=='string'||s.length>8192||!/^https:\/\/[a-z0-9.-]+(?:[/?#]|$)/i.test(s)||/[\s\\|<>"'\x00-\x1f\x7f\u200b-\u200f\u202a-\u202e\u2066-\u2069]|&amp;|%(?![a-f\d]{2})/i.test(s))bad('공유용 HTTPS 링크 전체를 원문 그대로 넣으세요.');
 let u;try{u=new URL(s)}catch{bad('주소 형식을 확인하세요.')}
 const h=u.hostname,i=idx(h),p=u.pathname;
 let decoded=p;
 try{decoded=decodeURIComponent(p)}catch{bad('주소 인코딩을 확인하세요.')}
 if(/(?:^|\/)(?:login|sign-?in|logout|account|checkout|mytrips|manage-booking|confirmation|reservations?|payment|trips|auth|password|reset|signin|my-bookings)(?:[/.;]|$)/i.test(decoded)||/[\x00-\x1f\\]/.test(decoded)||/(?:[?&#/]|^)(?:session|password|token|email|phone|booking_id|jwt|authkey|api_key|access_token)[=:/]/i.test(decodeSafe(u.hash)))bad('개인용 주소는 사용할 수 없습니다.');
 if(/(?:^|\.)(?:localdomain|home\.arpa|nip\.io|sslip\.io|localtest\.me|lvh\.me|localhost\.direct)$/i.test(h))bad('공개 숙소 주소만 등록할 수 있습니다.');
 if(/%(?:0d|0a|00)/i.test(s)||/[\x00-\x1f]/.test(p)||/^[^?]*\/(?:auth|password|reset|signin|my-bookings)\b/i.test(p))bad('개인용 주소는 사용할 수 없습니다.');
 if(i<0&&/(?:^|\.)(?:trip|agoda|booking|airbnb)\.(?:co|com|cn)\./.test(h))bad('플랫폼 주소가 올바르지 않습니다.');
 if(u.port||u.username||u.password||!/^([a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(h)||/\.(?:internal|local|localhost|test|invalid|example)$/.test(h)||h.includes('xn--')||/(?:^|\.)(?:localhost|example\.com|example\.net|example\.org)$/.test(h))bad('공개 숙소 주소만 등록할 수 있습니다.');
 if(/(?:^|\/)(?:login|sign-?in|logout|account|checkout|mytrips|manage-booking|confirmation|reservations?|payment|trips)(?:[/.]|$)/i.test(p))bad('로그인·예약내역·결제 주소는 사용할 수 없습니다.');
 let q=new Map(),target=null;
 for(const [k,v] of [...u.searchParams,...new URLSearchParams(u.hash.slice(1))]){
 const name=k.toLowerCase();
 if(/^(?:accesscode|access_token|signature|sig|passcode|id_token|user_email|authorization|auth|pw|passwd|guestname|mobile|login|sessionid|privatekey|apikey)$/i.test(name)||/^(?:next|return|returnurl|redirect_to|continue|forward|redirectto|r|redirecturl)$/i.test(name)&&/^(?:https?:|\/\/)/i.test(decodeSafe(v))||/^(?:[a-z]+:)?\/\//i.test(decodeSafe(v))&&!/^(?:url|u|destination|redirect(?:_?url|_?uri)?|target|landing_?page|deeplink|dest|link|to)$/i.test(name))bad('개인 정보나 알 수 없는 연결 주소가 있습니다.');
 if(/(?:token|session|password|passwd|secret|authkey|authorization|api[_-]?key|email|phone|reservation[_-]?id|booking[_-]?(?:id|no|number)|confirmation|^pin$|^jwt$|^access_key$)/i.test(k)||name==='sid'&&i!==0||/[\r\n\x00]/.test(v))bad('개인 정보 또는 세션 값이 있습니다. 파트너 도구에서 공개 링크를 다시 발급하세요.');
 if(q.has(name)&&q.get(name)!==v&&/^(?:hid|hotel_?id|cid|aid|allianceid|sid|url|destination|redirect|target)$/.test(name))bad('서로 다른 추적값이나 목적지가 중복되어 있습니다.');
 q.set(name,v);
 if(/^(url|u|destination|redirect(?:_?url|_?uri)?|target|landing_?page|deeplink|dest|link|to)$/i.test(k)&&v){
 let x=v;for(let n=0;n<2&&/^https?%3a/i.test(x);n++){try{x=decodeURIComponent(x)}catch{bad('도착지 인코딩을 확인하세요.')}}
 if(!/^https:\/\//i.test(x)||depth||target)bad('도착지 경로를 자동 판별할 수 없습니다. 공식 링크를 다시 확인하세요.');
 target=parse(x,depth+1);
 if(target.i<0||i>=0&&target.i!==i)bad('연결 주소의 플랫폼이 일치하지 않습니다.');
 }
 }
 const num=(...keys)=>keys.map(k=>q.get(k)).find(v=>/^\d{1,22}$/.test(v||''))||'';
 let key='',m;
 if(i===0){const id=p.match(/-hotel-detail-(\d+)/i)?.[1]||num('hotelid','hotel_id');if(id)key='t:'+id}
 if(i===1){m=p.match(/^\/(?:[a-z]{2}-[a-z]{2}\/)?([^/]+)\/hotel\/([^/]+)\.html?\/?$/i);if(m)key='a:'+m[1].toLowerCase()+'/'+m[2].toLowerCase();else if(num('hid','hotelid','hotel_id'))key='aid:'+num('hid','hotelid','hotel_id')}
 if(i===2){m=p.match(/^\/(?:hotel|property)\/([a-z]{2})\/([^/]+?)(?:\.[a-z]{2}(?:-[a-z]{2,4})?)?\.html?\/?$/i);if(m)key='b:'+m[1].toLowerCase()+'/'+m[2].toLowerCase();else if(num('hotelid','hotel_id'))key='bid:'+num('hotelid','hotel_id')}
 if(i===3&&(m=p.match(/^\/rooms\/(\d+)(?:\/|$)/)))key='r:'+m[1];
 if(key&&target?.key&&key!==target.key)bad('링크 안에 서로 다른 숙소가 있습니다.');
 if(i===0&&key&&num('hotelid','hotel_id')&&key!=='t:'+num('hotelid','hotel_id'))bad('링크의 숙소 번호가 서로 다릅니다.');
 if(i===3&&key&&num('roomid','room_id')&&key!=='r:'+num('roomid','room_id'))bad('링크의 숙소 번호가 서로 다릅니다.');
 if(i===0&&num('hotelid')&&num('hotel_id')&&num('hotelid')!==num('hotel_id'))bad('서로 다른 숙소 번호가 있습니다.');
 if(i===1&&num('hid')&&num('hotelid','hotel_id')&&num('hid')!==num('hotelid','hotel_id'))bad('서로 다른 숙소 번호가 있습니다.');
 const signal=[+num('allianceid')>0&&+num('sid')>0,+num('cid')>0,+num('aid')>0,false][i]||false;
 return {h,i,key:key||target?.key||'',signal,target,p};
}
function makeId(program,channel,raw){
 let a=2166136261,b=5381;for(const c of new TextEncoder().encode([program,channel,raw].join('|'))){a=Math.imul(a^c,16777619);b=(Math.imul(b,33)^c)>>>0}
 return 'SN-'+[a,b].map(v=>(v>>>0).toString(36).padStart(7,'0').toUpperCase()).join('');
}
function item(raw,program='',channel=media[0],landing='',verified=false){
 if(typeof raw==='string')raw=raw.trim();
 if(typeof landing==='string')landing=landing.trim();
 if(typeof landing!=='string')bad('일반 상세 주소를 확인하세요.');
 const a=parse(raw),l=landing?parse(landing):null;
 if(!program&&(a.i>=0||a.target?.i>=0))program=programs[[0,1,3,4][a.i>=0?a.i:a.target.i]];
 if(!programs.includes(program)||!media.includes(channel))bad('프로그램을 직접 선택하세요. 외부 추적 도메인은 발급처와 도착지 확인이 필요합니다.');
 const i=brand(program);
 if([a,a.target,l].some(v=>v&&v.i>=0&&v.i!==i))bad('선택한 프로그램과 숙소 플랫폼이 다릅니다.');
 if(l&&(!l.key||l.i!==i||l.target||l.signal||landing===raw))bad('같은 플랫폼의 일반 숙소 상세 주소를 따로 넣으세요.');
 if(a.key&&l&&a.key!==l.key&&a.key.split(':')[0]===l.key.split(':')[0])bad('링크 두 개가 서로 다른 숙소를 가리킵니다.');
 if(a.i<0&&!l&&!a.target?.key)bad('외부 제휴망 주소는 최종 숙소의 일반 상세 주소를 함께 넣으세요.');
 if(a.i<0&&/(?:trip\.com|booking\.com|agoda\.com|airbnb\.com)\./i.test(a.h))bad('플랫폼을 가장한 주소를 등록할 수 없습니다.');
 if(a.p==='/'&&!a.key&&a.i>=0)bad('홈페이지 대신 숙소별 발급 링크를 넣으세요.');
 const key=a.key||l?.key||'',ok=!!key&&((a.signal&&!!a.key&&!a.target&&a.i===i&&(!l||l.key===a.key))||verified===true);
 return {code:makeId(program,channel,raw),program,channel,raw,landing,key,verified:verified===true,ok};
}

function general(raw){
 if(typeof raw==='string')raw=raw.trim();
 const a=parse(raw),u=new URL(raw),channel=media[0];
 if(a.target)bad('제휴망 주소는 제휴 링크 입력을 이용하세요. 일반 숙소 상세 주소를 넣으세요.');
 if(a.i>=0&&a.p==='/'&&!a.key)bad('숙소 상세 주소를 입력하세요.');
 const program=a.i<0?'공식 홈페이지':programs[[0,1,3,4][a.i]];
 const clean=new URL(raw);clean.hash='';
 for(const k of [...clean.searchParams.keys()])if(/^(?:utm_.*|gclid|fbclid|msclkid|mc_eid|mc_cid|yclid)$/i.test(k))clean.searchParams.delete(k);
 clean.searchParams.sort();
 const key=a.key||'web:'+clean.hostname+clean.pathname+clean.search;
 return {organic:true,code:makeId('organic',channel,key),program,channel,raw,landing:'',key,verified:false,ok:false};
}
function named(input){
 if(typeof input!=='string'||/[\x00-\x1f\x7f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/u.test(input))bad('숙소명과 도시를 한 줄로 입력하세요.');
 const raw=input.normalize('NFC').trim().replace(/ +/g,' '),channel=media[0];
 if(raw.length<2||raw.length>120||!/[\p{L}]/u.test(raw)||!/^([\p{L}\p{M}\p{N} .,&'’()·_・-])+$/u.test(raw)||/https?:|www\.|\.(?:com|net|org|co|kr|jp)\b|\d{9,}/i.test(raw))bad('숙소명과 도시 또는 HTTPS 숙소 주소를 입력하세요.');
 const key='name:'+raw.toLowerCase();
 return {kind:'name',organic:true,code:makeId('name',channel,key),program:'숙소명 검색',raw,channel,landing:'',verified:false,ok:false,key}
}
function fromEntry(x){
 if(x?.kind==='name')return named(x.raw);
 return x?.organic===true?general(x.raw):item(x.raw,x.program,x.channel,x.landing,x.verified)
}
function intake(value,mode='auto',program='',channel=media[0],landing='',verified=false){
 const u=value.trim();
 if(!/^https?:\/\//i.test(u))return named(u);
 if(mode==='org')return general(u);
 const p=parse(u);
 if(mode==='auto'&&!p.signal&&!p.target&&!program&&!landing&&!verified)return general(u);
 return item(u,program,channel,landing,verified)
}
function checked(x){
 if(!x||typeof x!=='object')bad('입력된 링크를 확인하세요.');
 const y=fromEntry(x);
 if(x.code&&x.code!==y.code)bad('관리번호와 등록 주소가 일치하지 않습니다.');
 if(x.ok!==true)y.ok=false;
 return y;
}
// Explicit hand-off to the private Page queue. Never use this line as a public CTA.
function line(x){x=checked(x);if(x.kind==='name')return '숙소명 | '+x.code+' | '+x.raw;return x.organic?x.raw:['제휴',x.code,x.program,x.channel,x.verified?'도착지확인':'자동판별',x.raw,x.landing].filter(Boolean).join(' | ')}
function block(x){if(!x||x.organic||x.ok!==true)return '';x=checked(x);return x.ok?notice+'\n\n'+display[brand(x.program)]+'에서 객실과 요금 확인하기\n'+x.raw:''}
function detail(x){
 x=checked(x);
 if(x.kind==='name')return '';
 if(x.landing)return x.landing;
 const u=new URL(x.raw),i=brand(x.program);
 if(x.organic&&i===undefined)return x.raw;
 if(idx(u.hostname)!==i||!x.key)return '';
 const candidate=u.origin+u.pathname;
 if((candidate!==x.raw||x.organic)&&parse(candidate).key===x.key&&/^(?:t|a|b|r):/.test(x.key))return candidate;
 return x.organic&&!parse(x.raw).signal?x.raw:'';
}
function skeleton(){
 return {schema:'stay-notes-1',route:'official',type:'room',basis:'info',hotel:'',city:'',lead:'',reviews:'',tip:'',myNote:'',sponsor:'',month:'',ad:'none',platform:-1,channel:channels[0],groups:[{name:'',info:'',photos:[]}],links:Array.from({length:4},()=>({url:'',partner:'',note:'',share:false})),drafts:{},music:false,placement:'low',seconds:'0',subs:true,privateNote:''};
}
function project(x,src){
 x=checked(x);
 const i=brand(x.program)??-1,m=src?JSON.parse(JSON.stringify(src)):skeleton();
 if(!m||m.schema!=='stay-notes-1'||m.viewer||!Array.isArray(m.groups)||!m.groups.length||!m.groups.every(g=>g&&Array.isArray(g.photos))||!Array.isArray(m.links)||m.links.length!==4||!m.links.every(l=>l&&typeof l==='object'&&!Array.isArray(l)))bad('3.1 편집용 프로젝트 JSON을 선택하세요.');
 const link=m.links[i],prev=link?.url||link?.partner||'';
 if(src&&(m.groups.some(g=>typeof g.name!=='string'||g.name.length>75||String(g.info??'').length>150||g.photos.some(p=>!p||typeof p.data!=='string'||!/^data:image\/(?:jpeg|png|webp);base64,[a-zA-Z0-9+/]+=*$/.test(p.data)))||m.links.some(l=>typeof l.url!=='string'||typeof l.partner!=='string')))bad('원본의 객실·사진·링크 형식을 확인하세요.');
 if(src){
  if(!prev&&!(i<0&&String(m.privateNote||'').split('\n').includes(x.raw)))bad('기존 프로젝트에 같은 숙소 주소가 없습니다. 원고를 자동으로 합치지 않았습니다.');
  if(prev&&prev!==x.raw){
   const k=parse(prev);if(k.i!==i||!k.key||![x.key,x.landing?parse(x.landing).key:''].includes(k.key))bad('프로젝트의 숙소와 링크가 일치하는지 확인할 수 없습니다.');
  }
  if(m.links.some((v,j)=>j!==i&&v.share)||link?.partner&&link.partner!==x.raw)bad('기존 공개 주소 또는 다른 제휴 링크가 있습니다. 원본을 유지했습니다.');
 }
 m.platform=i;m.channel=channels[media.indexOf(x.channel)];
 if(!m.drafts||typeof m.drafts!=='object'||Array.isArray(m.drafts))m.drafts={};
 if(!x.ok){
  if(x.kind==='name'&&!src)m.hotel=x.raw;
  if(src&&(Object.values(m.drafts).some(t=>/https?:\/\//i.test(t))||m.links.some(l=>l.share||l.partner)))bad('기존 공개 링크가 있습니다. 비공개용 새 프로젝트로 받으세요.');
  m.ad=m.ad==='sponsor'||m.ad==='both'?'sponsor':'none';
  if(link)Object.assign(link,{url:detail(x),partner:'',share:false});
  m.privateNote=[m.privateNote,x.code+' · '+(x.organic?'일반 숙소 자료':'제휴 링크 확인 대기'),x.organic?x.raw:''].filter(Boolean).join('\n');
  return m;
 }
 m.ad=['sponsor','both'].includes(m.ad)?'both':'affiliate';
 const ad=m.ad==='both'?both:notice;
 link.url=x.landing||(prev&&prev!==x.raw?prev:detail(x));link.partner=x.raw;link.share=x.channel==='네이버 블로그';link.note=[link.note,x.code+' · '+x.program+' · '+x.channel].filter(Boolean).join('\n');
 m.privateNote=[m.privateNote,x.code+' · '+x.key+' · '+x.channel+' / 제휴사 실적 확인 전'].filter(Boolean).join('\n');
 for(const ch of channels){
  let t=String(m.drafts[ch]||'').trim().replace(/^(광고 · (?:제휴 링크로 예약하면 수수료를 받습니다\.|숙박 지원을 받았습니다\.|숙박 지원 및 제휴 예약 수수료를 받습니다\.))\s*/,'');
  if(/https?:\/\//i.test(t))bad('기존 원고에 URL이 있습니다. 링크 중복을 막기 위해 새 프로젝트로 받으세요.');
  if(t||ch===m.channel)m.drafts[ch]=[ad,t,ch===m.channel&&link.share?block(x).split('\n\n')[1]:''].filter(Boolean).join('\n\n');
 }
 return m;
}
const monthRe=/^\d{4}-(0[1-9]|1[0-2])$/,keyOf=r=>[r.month,r.platform,r.channel].join('|'),postKey=r=>keyOf(r)+'|'+r.code;
const header='정산월,게시물ID,클릭수,완료예약,확정수수료KRW';
function checkLedger(d){
 if(d?.schema!=='stay-ledger-1'||!d.values||!Array.isArray(d.rows)||!Array.isArray(d.posts)||!['month','target','fee','conversion','blog','ig','threads','followers','handle','apply'].every(k=>typeof d.values[k]==='string')||!programs.includes(d.values.apply))bad('정산 도구의 개인용 JSON을 선택하세요.');
 for(const [list,post] of [[d.rows,false],[d.posts,true]]){
 let seen=new Set();
 for(const r of list){
 if(!r||!monthRe.test(r.month)||!programs.includes(r.platform)||![...media,'분류 전'].includes(r.channel)||![r.bookings,r.income,...(r.clicks===null?[]:[r.clicks])].every(n=>Number.isSafeInteger(n)&&n>=0&&n<1e12)||r.income&&!r.bookings||post&&(typeof r.code!=='string'||!/^[\p{L}\p{N}_-]{1,48}$/u.test(r.code)||typeof r.title!=='string'||r.title.length>120||/[\x00-\x1f]/.test(r.title)))bad('정산 월, 관리번호, 확정 예약 수와 원화 금액을 확인하세요.');
 const k=post?postKey(r):keyOf(r);if(seen.has(k))bad('정산 기록에 중복 항목이 있습니다.');seen.add(k);
 }
 }
 return d;
}
function reconcile(data,items,existing){
 let lines=data.replace(/^\uFEFF/,'').trim().split(/\r?\n/).filter(s=>s.trim()),d=existing?JSON.parse(JSON.stringify(checkLedger(existing))):{schema:'stay-ledger-1',values:{month:'',target:'3000000',fee:'15000',conversion:'2',blog:'',ig:'',threads:'',followers:'',handle:'',apply:'Trip.com'},rows:[],posts:[]};
 let seen=new Set(),months=new Set(),added=0,same=0,covered=0,total=0,bookings=0,clicks=0;
 if(lines[0]?.replaceAll('\t',',')===header)lines.shift();
 for(const [j,l] of lines.entries()){
 const parts=l.split(l.includes('\t')?'\t':',').map(v=>v.trim().replace(/^"([^"]*)"$/,'$1')), [month,code,c,b,n]=parts,x=items.find(v=>v.code===code);
 if(parts.length!==5||!x||x.organic||!monthRe.test(month)||![b,n,...(c===''?[]:[c])].every(v=>/^\d{1,12}$/.test(v))||+n>0&&+b===0)bad('데이터 '+(j+1)+'행을 확인하세요. 등록한 ID와 5개 열, 쉼표 없는 원화 정수만 허용합니다.');
 if(seen.has(month+'|'+code))bad('같은 정산 월과 게시물 ID가 두 번 입력됐습니다. 한 줄로 합쳐 주세요.');
 seen.add(month+'|'+code);months.add(month);
 const r={month,platform:x.program,channel:x.channel,code,title:(x.program+' · '+(x.key||x.code)).slice(0,120),clicks:c===''?null:+c,bookings:+b,income:+n};
 const prior=d.posts.find(y=>y.month===month&&y.code===code);
 if(prior){
 if(postKey(r)!==postKey(prior)||['clicks','bookings','income'].some(k=>r[k]!==prior[k]))bad('이미 기록된 '+code+'의 실적이 다릅니다. 정산 도구에서 먼저 대조하세요.');
 same++;
 }else{d.posts.push(r);added++}
 total+=r.income;bookings+=r.bookings;clicks=clicks===null||r.clicks===null?null:clicks+r.clicks;
 if(d.rows.some(v=>keyOf(v)===keyOf(r)))covered++;
 if(d.rows.some(v=>v.month===month&&v.platform===r.platform&&v.channel==='분류 전'))bad('분류 전 월 합계가 있습니다. 다른 채널과 겹치는지 먼저 정산 도구에서 대조하세요.');
 }
 if(!seen.size)bad('게시물별 확정 실적을 한 줄 이상 입력하세요.');
 for(const r of d.rows){
 if(!months.has(r.month))continue;
 const list=d.posts.filter(v=>keyOf(v)===keyOf(r));
 for(const k of ['income','bookings','clicks'])if(r[k]!==null&&list.reduce((s,v)=>s+(v[k]||0),0)>r[k])bad(r.month+' '+r.platform+'의 게시물 합계가 기존 월 합계를 초과합니다.');
 }
 d.values.month=[...months].sort()[months.size-1];
 return {data:checkLedger(d),summary:'입력분 '+months.size+'개월 · 완료 '+bookings.toLocaleString('ko-KR')+'건 · 확정 '+total.toLocaleString('ko-KR')+'원\n'+(clicks===null?'클릭 미상 · 클릭당 수익 계산 제외':clicks>0?'클릭 '+clicks.toLocaleString('ko-KR')+'회 · 클릭당 '+Math.round(total/clicks).toLocaleString('ko-KR')+'원 · 완료율 '+(100*bookings/clicks).toFixed(2)+'%':'클릭 0회 · 비율 계산 제외')+'\n추가 '+added+'건 · 기존 동일 '+same+'건 · 월 합계에 포함 '+covered+'건'};
}

for(const xs of [programs,media,channels])Object.freeze(xs);
window.SNCore=Object.freeze({item,general,named,fromEntry,intake,line,block,project,reconcile,checkLedger,programs,media,channels,notice,parse,detail,header});
})();
