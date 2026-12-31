const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const src=['gallery','names','catalog','japan'].map(f=>fs.readFileSync('src/'+f+'.js','utf8')).join('\n');
const provider=Function(src+'\nreturn JapanProvider')();
const origin='https://www.hotelmonterey.co.jp';
async function resolve(name,html){
 const checks=[],calls=[];
 const result=await provider.discover(name,async (url,media)=>{
  calls.push(url);
  const path=new URL(url).pathname;
  return !media&&html[path]?{bytes:new TextEncoder().encode(html[path]),type:'text/html'}:null
 },checks);
 return {result,calls,trace:checks[0]}
}
test('몬토레 신규 지점의 공식 객실 사진·도면·면적과 출처 구분',async()=>{
 const name='호텔 몬토레 봄날';
 assert.ok(provider.supports(name));assert.ok(!provider.supports('서울의 호텔'));
 const map={
  '/kr/hotellist/':'<a href="/kr/spring/">호텔 몬토레 봄날 스파＆리조트</a><a href="/kr/spring/">호텔 몬토레 봄날 스파＆리조트</a><a href="/kr/other/">호텔 몬토레 봄날 별관</a>',
  '/kr/spring/stay/':'<a href="./room/new.html"><span>디럭스 트윈</span></a><a href="/kr/other/stay/room/2.html">다른 호텔</a><a href="room/k.html?ignored_param=example">추적</a>',
  '/kr/spring/stay/room/new.html':'<title>디럭스 트윈｜호텔 몬토레 봄날</title><img src="/upload_file/monxyz/stay/first.JPG"><img data-src="/upload_file/monxyz/stay/second.jpg"><a href="/upload_file/monxyz/stay/first.JPG">사진 확대</a><img src="https://other.example/upload_file/monxyz/stay/third.jpg"><img src="/upload_file/monxyz/facility/lobby.jpg"><li>객실크기｜37㎡</li><img src="/upload_file/monxyz/stay/fig_twin.jpg"><img src="/upload_file/monxyz/stay/other.jpg">'
 };
 const {result,calls,trace}=await resolve(name,map);
 assert.deepEqual(calls,Object.keys(map).map(path=>origin+path));
 assert.equal(trace.matches,1);assert.equal(trace.details,1);
 assert.deepEqual(result.rows.map(r=>r.url),['first.JPG','second.jpg'].map(id=>origin+'/upload_file/monxyz/stay/'+id));
 for(const row of result.rows){
  assert.equal(row.room,'디럭스 트윈');
  assert.equal(row.roomSource,origin+'/kr/spring/stay/room/new.html');
  assert.equal(row.planURL,origin+'/upload_file/monxyz/stay/fig_twin.jpg');
  assert.equal(row.facts.size,'37㎡')
 }
});
test('몬토레 동명 지점이나 제3자 도메인 검색은 중단',async()=>{
 const name='Hotel Monterey Spring',key='/en/hotellist/';
 const ambiguous=await resolve(name,{[key]:'<a href="/en/a/">Hotel Monterey Spring</a><a href="/en/b/">Hotel Monterey Spring</a>'});
 assert.equal(ambiguous.calls.length,1);assert.equal(ambiguous.result.ambiguous,true);
 const ignored=await resolve(name,{[key]:'<a href="https://example.org/en/aaa/">Hotel Monterey Spring</a><a href="/en/other/">Hotel Monterey Spring Annex</a>'});
 assert.equal(ignored.calls.length,1);assert.equal(ignored.result,null)
});
test('다른 객실과 섞지 않고 공식 자료 여덟 장까지만 반환',async()=>{
 const key='/en/hotellist/',rooms=['a','b','c','d','e'];
 const map={
  [key]:'<a href="/en/spring/">Hotel Monterey Spring</a>',
  '/en/spring/stay/':rooms.map(r=>'<a href="room/'+r+'.html">Room '+r+'</a>').join('')
 };
 for(const r of rooms)map['/en/spring/stay/room/'+r+'.html']='<title>Room '+r+' | Hotel Monterey Spring</title>'+[1,2,3,4,5].map(k=>'<img src="/upload_file/monxyz/stay/'+r+k+'.jpg">').join('');
 const {calls,result}=await resolve('Hotel Monterey Spring',map);
 assert.equal(calls.length,6);assert.equal(result.rows.length,8);
 for(const row of result.rows)assert.equal(row.room.at(-1),row.url.split('/').at(-1)[0])
});
