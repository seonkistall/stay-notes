const {test}=require('node:test'),assert=require('node:assert/strict');
global.window=global;
for(const f of ['core','feed','vision','walk','space','studio'])require('../client/'+f+'.js');
const url='https://pix10.agoda.net/hotelImages/77/7.jpg',trip='https://ak-d.tripcdn.com/real-1.jpg';
const a={hotelName:'Coast Hotel',hotelNameKo:'코스트 호텔',city:'Seoul',cityNameKo:'서울',hotelId:77,rooms:[{roomTypeName:'Twin',images:[{imageUrl:url,authorType:'hotel'}]}]};
const json=data=>new File([JSON.stringify({data:{hotels:data}})],'rooms.json');
test('제휴 자료의 호텔 번호, 한영 이름, 도시 일치와 중복 행',async()=>{
 const r=await SNFeed.load(json([a,a]),SNCore.named('서울 코스트호텔'));
 assert.equal(r.x.key,'aid:77');assert.equal(r.feed.length,1);assert.equal(r.feed[0].room,'Twin');
 assert.equal(r.edit,undefined);assert.equal(r.feed[0].ok,undefined);
 const other={...a,city:'Busan',cityNameKo:'부산',hotelId:78};
 await assert.rejects(SNFeed.load(json([a,other]),SNCore.named('코스트호텔')),/이름이 같은/);
 assert.equal((await SNFeed.load(json([a,other]),SNCore.named('Coast Hotel Busan'))).x.key,'aid:78');
 await assert.rejects(SNFeed.install(json([a]),{owner:false}),/조회 권한/)
});
test('CSV의 따옴표, 다중 행, 번역명과 외부 매개변수 제거',async()=>{
 const csv=new File(['\ufeffhotel_id,hotel_name,city,url,hotel_name_translated,description,photo1,room_name\r\n77,"Sea, ""Inn""",Jeju,http://www.agoda.com/sea/hotel/jeju-kr.html?cid=1,바다호텔,"first\nsecond",'+url+',더블\r\n'],'hotels.csv');
 const r=await SNFeed.load(csv,SNCore.named('바다호텔'));
 assert.equal(r.x.raw,'https://www.agoda.com/sea/hotel/jeju-kr.html');assert.equal(r.feed[0].room,'더블');
 assert.equal((await SNFeed.load(csv,SNCore.general('https://www.agoda.com/partners/partnersearch.aspx?hid=77'))).x.key,'a:sea/jeju-kr')
});
test('후기, 제3자 사진, 허용되지 않은 매개변수, 숙소 ID 불일치 제외',async()=>{
 for(const row of [{...a,is_guest:true},{...a,source:'review'},{...a,isHotelProvided:false},{...a,hotel_url:'https://www.trip.com/hotels/detail/?hotelId=88'},{...a,rooms:[{photos:[{url,author_type:'user'}]}]},{...a,rooms:[],photo1:url+'?unlisted=example'},{...a,rooms:[],photo1:'https://pix10.agoda.net.other.example/a.jpg'}])assert.equal(SNFeed.record(row),undefined);
 const t={hotelId:34,hotelName:'테스트 숙소',roomTypeName:'더블',hotelPictures:[{pictureUrl:trip},{pictureUrl:trip+'?q=50',isReview:true}]};
 const out=await SNFeed.load(json([t]),SNCore.named(t.hotelName));assert.equal(out.x.key,'t:34');assert.deepEqual(out.feed,[{room:'더블',url:trip,caption:''}])
});
test('단일 시점 또는 미연결 사진은 다중 시점 검토용 파일을 만들지 않음',()=>{
 for(const k of [[],[1]])assert.throws(()=>SNStudio.reviewFrames({inf:{connected:[0],edges:4},walk:{fused:k},used:[{provider:'official'}]}),/겹치는/);
 assert.throws(()=>SNStudio.reviewFrames({inf:{connected:[0,1],edges:4},walk:{fused:[]},used:[{provider:'official'}]}),/겹치는/)
});
test('후면 유리벽으로 잘못 좁아진 공간을 보이는 가구 접점으로 보정',()=>{
 const p={data:new Uint8ClampedArray(8*8*4),width:8,height:8};
 const markers=[['의자',.05,.14,.57],['테이블',.09,.22,.66],['TV',.27,.37,.61]].map(([type,x0,x1,y1])=>({type,x0,x1,y1,y0:.38}));
 const inf={wall:[.37,.25,.85,.72],vp:[.8,.35],anchor:0,connected:[0],matches:[],notes:[],edges:3};
 const v=SNSpace.create({images:[p],photos:[{markers}],inf},{backend:'cpu'});
 assert.equal(v.inf.adjusted,true);assert.equal(v.marks.length,3);assert.ok(new Set(v.marks.map(m=>m.z)).size===3);
 assert.ok(v.marks.every(m=>Number.isFinite(m.x)&&m.z<1));v.walk.dispose();
 const fixed=SNSpace.create({images:[p],photos:[{markers,wallBox:[.2,.2,.8,.8]}],inf},{backend:'cpu'});
 assert.equal(fixed.inf.manual,true);assert.deepEqual(fixed.plan.wall,[.2,.2,.8,.8]);fixed.walk.dispose()
});
test('제휴사 권한이 있어도 편집이 확인되지 않은 공식 사진을 섞어 내보낼 수 없음',()=>{
 const p={data:new Uint8ClampedArray(4*4*4),width:4,height:4};
 const v=SNSpace.create({images:[p,p],photos:[{provider:'partner',origin:'hotel',ok:true},{provider:'official',origin:'hotel',ok:false}],inf:{wall:[.2,.2,.8,.8],vp:[.5,.5],connected:[0,1],matches:[],anchor:0}},{backend:'cpu'});
 assert.equal(v.authorized(),false);v.walk.dispose()
});
