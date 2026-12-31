const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const src=['gallery','names','catalog','domestic'].map(f=>fs.readFileSync('src/'+f+'.js','utf8')).join('\n');
const provider=Function(src+'\nreturn DomesticProvider')();
const base='https://www.sonohotelsresorts.com',root='/calm_ys/roomsviewall',room=root+'/detail/RM00123456';
const a='/api/hms/user/management/file/image/ABCDEF123%3D%3D/1',b=a.slice(0,-1)+'2';
const card='<a href="'+room+'?disableReserveBtn=Y"><span>소노캄 여수 / 호텔 프리미어 퍼시픽 스위트 오션뷰 더블+더블 호텔</span></a>';
const detail='<img src="'+a+'" alt="소노캄_여수_퍼시픽_스위트_01_거실_1440_960.jpg"><img alt="소노캄_여수_퍼시픽_스위트_02_침실1.jpg" data-src="'+b+'"><h1>퍼시픽 스위트 오션뷰</h1><h2>소노캄 여수 호텔</h2><p>객실타입 호텔</p><p>면적 127㎡</p> 객실구성 침실, 거실, 욕실 위치 12F';
async function run(query,index,body){
 const calls=[],checks=[];
 const result=await provider.discover(query,async(url,media)=>{
  calls.push(url);assert.equal(false,media);
  const html=url===base+root?index:url===base+room?body:null;
  return html?{bytes:new TextEncoder().encode(html),type:'text/html'}:null
 },checks);
 return {result,calls,checks}
}
test('소노캄 공식 객실 페이지의 같은 객실 유형에 표시된 실제 사진만 수집',async()=>{
 const {calls,result}=await run('Sono Calm Yeosu',card+card,detail);
 assert.deepEqual(calls,[base+root,base+room]);
 assert.deepEqual(result.rows.map(p=>p.url),[base+a,base+b]);
 assert.deepEqual(result.rows.map(p=>p.zone),['거실','침실1']);
 assert.equal(result.rows[0].roomSource,base+room);
 assert.equal(result.rows[0].room,'퍼시픽 스위트 오션뷰');
 assert.equal(result.rows[0].facts.size,'127㎡');assert.equal(result.rows[0].facts.rooms,'침실, 거실, 욕실');
 assert.equal(result.rows[0].room,result.rows[1].room)
});
test('지점, 링크가 다르거나 등록된 객실과 무관한 자료는 제외',async()=>{
 const ext=card.replace(room,'https://other.test'+room);
 const ads=detail.replace(a,'https://other.test'+a).replace(b,b+'?ignore=sample');
 const {calls,result}=await run('소노캄 여수',ext+card+card.replace('여수','고양'),ads+detail);
 assert.deepEqual(calls,[base+root,base+room]);
 assert.equal(result.rows.length,0);
 assert.equal((await run('소노캄 여수',card,detail.replaceAll('여수','고양'))).result.rows.length,0);
 assert.equal((await run('소노캄 여수',card,detail.replaceAll('퍼시픽_스위트','팰리스_스위트'))).result.rows.length,0);
 assert.equal((await run('소노캄 여수',card,detail.replaceAll('퍼시픽_스위트','퍼시픽_스위트_스탠다드'))).result.rows.length,0);
 assert.equal((await run('소노캄',card,detail)).calls.length,0);
 assert.equal((await run('소노캄 여수',null,detail)).result,null)
});
test('더본 제주 객실명과 주소, 파일, 상세 설명의 일치를 확인하고 동일 사진 및 부대시설 제외',async()=>{
 const host='https://hoteltheborn.com',catalog=host+'/accommodations/',suite=catalog+'suite/ocean/';
 const image=n=>host+'/wp-content/themes/hoteltheborn/assets/images/slide_'+n+'.jpg';
 const index='<nav><a href="'+suite+'">Ocean</a><a href="'+suite+'">Ocean Suite</a><a href="'+suite.replace('ocean','royal')+'">Ocean</a></nav>';
 const img=n=>'<img src="'+image(n)+'">';
 const seen=[];
 const content='<h1><span>OCEAN SUITE</span></h1>'+img('ocean01')+img('ocean01')+img('royal02')+img('ocean02')+
   img('ocean03').replace(host,'https://other.invalid')+'<h2>Overview</h2>Extent <b>42.1㎡</b> Room 침실1, 거실1, 욕실1 Bed 1700*2000'+img('ocean04');
 const mock=async(url,media)=>{
  seen.push([url,media]);return {type:'text/html',bytes:new TextEncoder().encode(url===catalog?index:content)}
 };
 assert.equal(provider.supports('Jeju Theborn Hotel'),true);
 assert.equal(provider.supports('더본 호텔 서울'),false);
 const {rows}=await provider.discover('제주 더본 호텔',mock);
 assert.deepEqual(seen,[[catalog,false],[suite,false]]);
 assert.deepEqual(rows.map(r=>r.url),[image('ocean01'),image('ocean02')]);
 assert.deepEqual(rows[0].facts,{size:'42.1㎡',rooms:'침실1, 거실1, 욕실1'});
 assert.equal(rows[0].room,'OCEAN SUITE');assert.equal(rows[0].roomSource,suite)
});
test('image/jpg also requires a real JPEG header and dimensions',()=>{
 const inspect=Function(src+'\nreturn inspectRoomPhoto')();
 const jpg=fs.readFileSync('client/room.jpg');
 assert.equal(inspect(jpg,'image/jpg').type,'image/jpeg');
 assert.equal(inspect(jpg,'image/png'),null);
 assert.equal(inspect(jpg,'image/jpeg',false,true),null);
 assert.equal(inspect(new Uint8Array(1000),'image/jpg'),null);
});
