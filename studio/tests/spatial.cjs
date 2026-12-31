const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
global.window=global;
for(const f of ['core','feed','walk','space','studio'])require('../client/'+f+'.js');
const C=SNCore,jpg=fs.readFileSync('client/room.jpg');
const worker=import('data:text/javascript;base64,'+fs.readFileSync('dist/server/index.js').toString('base64')).then(v=>v.default);
const base='https://studio.localhost',source='https://www.hotel28.co.kr/rooms/junior-suite';
async function gallery(x,opts={},headers={}){
 const res=await (await worker).fetch(new Request(base+'/api/stay/gallery',{method:'POST',headers:{origin:base,'content-type':'application/json','x-stay-action':'gallery',...headers},body:JSON.stringify({x,...opts})}),{},{});
 const r=await res.json();return {code:res.status,...r.value}
}
function fixture(t,opts={}){
 const calls=[];t.mock.method(global,'fetch',async(url,init)=>{
  calls.push(url);assert.equal(init.redirect,'manual');assert.equal(init.credentials,'omit');
  const u=new URL(url);assert.equal(u.protocol,'https:');
  if(u.pathname==='/robots.txt')return opts.robots?new Response(opts.robots):new Response(null,{status:404});
  if(u.hostname.startsWith('www.')&&!u.pathname.endsWith('.jpg'))return opts.redirect?Response.redirect(opts.redirect):new Response(opts.html||'<body/>',{headers:{'content-type':'text/html'}});
  return new Response(jpg,{headers:{'content-type':opts.type||'image/jpeg'}})
 });
 return calls
}
test('공식 객실 페이지의 사진과 검증된 시그니엘 객실 후보 5장, 추적 주소에는 접근하지 않음',async t=>{
 const calls=fixture(t);const raw='https://www.agoda.com/signiel-seoul/hotel/seoul-kr.html?cid=1';
 const x=C.intake(raw);assert.equal(x.organic,undefined);assert.equal(x.ok,true);assert.ok(C.block(x).endsWith(raw));
 const r=await gallery(x);assert.equal(r.code,200);assert.equal(r.rows.length,5);assert.equal(r.name,'시그니엘 서울');
 assert.ok(r.rows.every(p=>p.room==='시그니엘 프리미어 룸'&&p.data.startsWith('data:image/jpeg')&&!p.ok));
 assert.ok(calls.every(s=>!s.includes('agoda')&&!s.includes('cid=')));assert.equal(calls.filter(s=>s.endsWith('robots.txt')).length,2);
 assert.equal((await gallery(C.intake('https://www.google.com/maps/place/Signiel+Seoul'))).rows.length,5);
 assert.equal((await gallery(C.intake('https://kr.trip.com/hotels/seoul-hotel-detail-1234/signiel-seoul/'))).rows.length,5);
 assert.equal((await gallery(C.intake('https://www.booking.com/hotel/us/signiel-seoul.html'))).rows.length,0);
});
test('호텔 JSON-LD, 확대 가능한 사진, 객실명 및 표식과 출처 중복 확인',async t=>{
 const calls=fixture(t,{html:'<script type="application/ld+json">'+JSON.stringify({'@type':'HotelRoom',name:'주니어 스위트',image:['https://img.lottehotel.com/interior.jpg','https://img.lottehotel.com/lobby.jpg']})+'</script><img alt="객실" src="https://img.lottehotel.com/thumb.jpg" srcset="https://img.lottehotel.com/interior.jpg 400w, https://img.lottehotel.com/large.jpg 1200w">'});
 const x=C.intake('롯데호텔 서울'),r=await gallery(x,{source:'https://www.lottehotel.com/ko/rooms/queen',references:[{url:'https://img.lottehotel.com/interior.jpg',room:'주니어 스위트',markers:[{type:'창',x0:.2,x1:.7,y0:.3,y1:.6},{type:'창',x0:-1}]}]});
 assert.equal(r.rows.length,2);assert.equal(r.rows[0].markers.length,1);
 assert.ok(calls.includes('https://img.lottehotel.com/large.jpg'));assert.ok(!calls.some(s=>/thumb|lobby/.test(s)))
});
test('수집 금지 경로·유효하지 않은 숙소·인증 누락은 차단',async t=>{
 const calls=fixture(t,{robots:'User-agent: *\nDisallow: /rooms/'});
 assert.equal((await gallery(C.intake(source))).rows.length,0);assert.equal(calls.length,1);
 const x=C.intake('서울의 숙소');for(const url of ['http://127.0.0.1/rooms','https://example.net/rooms','https://www.hotel28.co.kr/rooms/?session=12','https://www.hotel28.co.kr/account'])assert.equal((await gallery(x,{source:url})).rows.length,0);
 assert.equal((await gallery(x,{}, {origin:'https://example.invalid'})).code,403);
 assert.equal((await gallery({...x,code:'SN-00000000000000'})).code,400);assert.equal(calls.length,1)
});
test('자동 리디렉션으로 호텔 외부 주소에 접근하지 않음',async t=>{
 const calls=fixture(t,{redirect:'https://external.example/rooms'});assert.equal((await gallery(C.intake(source))).rows.length,0);assert.equal(calls.length,2)
});
test('Agoda 승인 자료와 숙소명 매칭 및 다른 제휴사 이미지 제외',async t=>{
 const calls=fixture(t);
 const f=new File(['hotel_id,hotel_name,city,url,photo1\n7,"Test Hotel",Seoul,https://www.agoda.com/test-hotel/hotel/seoul-kr.html,https://pix10.agoda.net/hotelImages/7/7.jpg\n'],'hotelData.csv');
 const feed=await SNFeed.load(f,C.intake('Test Hotel Seoul'));assert.equal(feed.x.key,'a:test-hotel/seoul-kr');
 await assert.rejects(SNFeed.load(f,C.intake('Other Hotel Seoul')));
 feed.feed.push({url:'https://cf.bstatic.com/photo.jpg'});const r=await gallery(feed.x,feed);
 assert.equal(r.rows.length,1);assert.ok(calls.every(s=>s.startsWith('https://pix10.agoda.net/')));
 const j=new File([JSON.stringify({id:812,rooms:[{name:{ko:'스위트'},photos:[{url:{max1280:'https://ak-d.tripcdn.com/test.jpg'}}]}]})],'trip.json');
 const other=await SNFeed.load(j,C.intake('https://kr.trip.com/hotels/seoul-hotel-detail-812/example/'));
 assert.equal(other.feed[0].room,'스위트');assert.equal((await gallery(other.x,other)).rows.length,1)
});
test('MIME과 디코딩 자료가 다른 사진을 제외',async t=>{
 fixture(t,{type:'image/png'});assert.equal((await gallery(C.intake('시그니엘 서울'))).rows.length,0)
});
test('시점 이동 시 초점거리가 일정하며 벽·바닥 교차점마다 이동량이 다름',()=>{
 const q=SNWalk.plan({wall:[.31,.25,.74,.78],vp:[.5,.5],confidence:.8,connected:[0,1]},1.5);
 const a=SNWalk.camera(q,0,1.6),b=SNWalk.camera(q,1,1.6);
 assert.equal(a.spanX,b.spanX);assert.equal(a.spanY,b.spanY);assert.ok(b.z>a.z&&a.x!==b.x);
 const center=SNWalk.project(q,b,.5,.5),edge=SNWalk.project(q,b,.5,.95);
 assert.notEqual(center.plane,edge.plane);assert.notEqual(edge.z,center.z);
 for(let i=0;i<=20;i++){const p=SNWalk.camera(q,i/20,1.6);for(const u of [0,1])for(const v of [0,1]){
 const uv=SNWalk.project(q,p,u,v);assert.ok(uv.u>=-1e-6&&uv.u<=1.000001&&uv.v>=-1e-6&&uv.v<=1.000001)
 }}
});
test('편집·게시 권한을 확인하기 전에 영상 생성 차단',async()=>{
 const m={groups:[{photos:[]}],walkView:{used:[{}],authorized:()=>false}};
 assert.throws(()=>SNStudio.srt(m),/권한/);await assert.rejects(SNStudio.render(m),/권한/)
});

async function lookup(name,more={},origin=base){
 const url=base+'/api/stay/lookup';
 const res=await (await worker).fetch(new Request(url,{method:'POST',headers:{origin,'X-Stay-Action':'lookup','Content-Type':'application/json'},body:JSON.stringify({name,...more})}),{},{});
 return {status:res.status,...(await res.json()).value}
}
test('이름 검색은 비공개 사이트의 서비스 호출에서도 공개 카탈로그만 처리',async t=>{
 const calls=fixture(t);const r=await lookup('시그니엘 서울');assert.equal(r.status,200);assert.equal(r.rows.length,5);
 const n=calls.length;
 for(const extra of [{source:source},{x:{name:'a'}},{partnerAccess:true},{references:[]},{feed:[]}]){
  assert.equal((await lookup('시그니엘 서울',extra)).status,400)
 }
 assert.equal((await lookup('https://127.0.0.1')).status,400);
 assert.equal((await lookup('시그니엘 서울',{},'https://sample.example')).status,403);
 assert.equal(calls.length,n)
});
test('이름 일치, 호텔 속성 및 등록한 공식 출처를 모두 대조. 동명이면 보류',async t=>{
 const names=['샘플 하나','샘플 둘'];
 t.mock.method(global,'fetch',async url=>{
  const q=new URL(url);
  if(q.hostname!=='www.wikidata.org')return new Response(null,{status:404});
  if(q.searchParams.get('action')==='wbsearchentities'){
   const label=q.searchParams.get('search');
   return Response.json({search:[{id:'Q1234',label},{id:'Q5555',label}]})
  }
  const obj=value=>({labels:{ko:{value}},descriptions:{en:{value:'hotel in Seoul'}},claims:{P856:[{mainsnak:{datavalue:{value:source}}}]}});
  return Response.json({entities:{Q1234:obj(names[0]),Q5555:obj(names[0])}})
 });
 assert.equal((await lookup(names[0])).ambiguous,true);
 assert.equal((await lookup(names[1])).rows.length,0)
})
test('일반 바이너리 응답은 파일 내용과 치수로 검사하며 위장 문서는 제외',async t=>{
 const calls=fixture(t,{type:'application/octet-stream'});
 const r=await lookup('시그니엘 서울');assert.equal(r.rows.length,5);assert.equal(r.rows[0].width,1000);assert.equal(r.rows[0].height,666);
 assert.ok(r.rows.every(p=>!p.ok&&p.provider==='official'));
 t.mock.restoreAll();t.mock.method(global,'fetch',async url=>{
  if(url.endsWith('robots.txt'))return new Response(null,{status:404});
  if(url.startsWith('https://www.'))return new Response('<body></body>',{headers:{'content-type':'text/html'}});
  return new Response(new Uint8Array([255,216,255,0,...Array(200).fill(0)]),{headers:{'content-type':'application/octet-stream'}})
 });
 assert.equal((await lookup('시그니엘 서울')).rows.length,0);
});
test('공식 사이트라도 객실 분류가 다르면 같은 동선으로 묶지 않음',async t=>{
 fixture(t,{html:[1,2,3,4,5,6].map(n=>'<img src="https://www.hotel-relaxia.com/assets/img/hotel/img_room0'+n+'.jpg">').join('')});
 const r=await lookup('미네야마 고원 호텔 릴랙시아');
 assert.equal(new Set(r.rows.map(row=>row.room)).size,4);
 assert.ok(!r.rows.find(p=>p.url.endsWith('06.jpg')))
})
test('객실 이름이 같아도 다른 호텔의 이미지 서버에서는 사진을 가져오지 않음',async t=>{
 const calls=fixture(t,{html:'<img alt="King Room" src="https://img.lottehotel.com/room.jpg">'});
 const r=await gallery(C.intake('서울 호텔'),{source});
 assert.equal(r.rows.length,0);assert.ok(!calls.some(url=>url.includes('lottehotel')))
})
test('같은 페이지의 추천 객실은 이름이 다르면 제거',async t=>{
 fixture(t,{html:'<img alt="Deluxe Twin Room" src="/parktower/dt.jpg"><img alt="Connecting Room" src="/parktower/con.jpg"><img alt="Park Twin Room" src="/parktower/pt.jpg">'});
 const r=await lookup('더 프린스 파크 타워 도쿄');assert.equal(r.rows.length,1);assert.equal(r.rows[0].caption,'Deluxe Twin Room')
});
test('식별된 트윈과 더블 객실, 침실과 욕실은 구분',async t=>{
 fixture(t);const a=await lookup('시그니엘 서울');
 assert.deepEqual(a.rows.map(p=>p.variant),['더블','더블','욕실','트윈','욕실']);
 const b=await lookup('롯데호텔 서울 이그제큐티브 타워');
 assert.equal(b.rows[1].variant,'더블');assert.equal(b.rows[4].variant,'트윈')
});
