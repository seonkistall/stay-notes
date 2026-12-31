const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=['catalog','korea'].map(n=>fs.readFileSync('src/'+n+'.js','utf8')).join('\n');
const provider=vm.runInNewContext(source+'\nKoreaProvider',{URL,TextDecoder,hotelOrigins:new Set(),mediaOrigins:new Set(),
 propertyKey:t=>String(t||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')});
const base='https://www.lahanhotels.com',hub='/hub/ko/main.do',branch='/spring/ko/main.do',room='/spring/ko/rooms/suite/springSuite.do';
const image=(id,n,alt='')=>'<img alt="'+alt+'" src="/revolution/content/fileImage.do?cntntsSn='+id+'&amp;fileId='+n+'">';
const url=n=>base+'/revolution/content/fileImage.do?cntntsSn=182&fileId='+n;
async function run(input,pages){
 const calls=[],reports=[];
 const result=await provider.discover(input,async(u,media)=>{
  calls.push([u,media]);
  const html=pages[new URL(u).pathname];
  return html?{type:'text/html',bytes:new TextEncoder().encode(html)}:null
 },reports);
 return {calls,reports,result}
}
test('공식 목록과 같은 지점의 객실에 한해 도면과 실내 사진을 분리한다',async()=>{
 const {calls,reports,result}=await run('라한호텔 봄날',{
  [hub]:'<a href="/hub/ko/hotel/springDc.do">라한호텔 봄날</a><a href="//other.example/spring/ko/main.do">라한호텔 봄날</a><a href="'+branch+'">라한호텔 봄날</a>',
  [branch]:'<a href="/winter/ko/rooms/suite/another.do">다른 방</a><a href="'+room+'">스위트</a><a href="'+room+'">로열 스위트</a>',
  [room]:image(8,44)+image(182,901)+image(182,901)+image(182,903)+
    '<img src="https://other.example/revolution/content/fileImage.do?cntntsSn=182&fileId=991"><img src="/revolution/content/fileImage.do?cntntsSn=182&fileId=992&token=x">'+
    '<h2>로열 스위트</h2><button>도면보기</button><p>투숙인원 3인 침대타입 더블베드 1 객실 침실, 욕실, 거실 면적 64.5m<sup>2</sup> (19평) </p>'+
    image(182,905)+'<h3>도면보기</h3><li>'+image(182,910,'로열 스위트 도면')+'</li>'
 });
 assert.deepEqual(calls,[[base+hub,false],[base+branch,false],[base+room,false]]);
 assert.equal(result.name,'라한호텔 봄날');assert.equal(result.rows.length,2);
 assert.equal(reports[0].plans,1);
 assert.deepEqual(Array.from(result.rows,p=>p.url),[url(901),url(903)]);
 for(const p of result.rows){
  assert.equal(p.room,'로열 스위트');assert.equal(p.roomSource,base+room);assert.equal(p.planURL,url(910));
  assert.equal(p.facts.size,'64.5㎡');assert.equal(p.facts.bed,'더블베드 1');assert.equal(p.facts.rooms,'침실, 욕실, 거실')
 }
});
test('모호한 지점명 또는 허용되지 않은 포털은 객실 조회를 중단한다',async()=>{
 const index='<a href="/spring/ko/main.do">라한셀렉트 봄날</a><a href="/summer/ko/main.do">라한호텔 봄날</a>';
 const dup=await run('봄날 라한호텔',{[hub]:index});
 assert.equal(dup.result.ambiguous,true);assert.equal(dup.calls.length,1);
 assert.equal((await run('라한호텔 봄날',{})).result,null);
 assert.equal((await run('타호텔 봄날',{})).calls.length,0);
 assert.equal((await run('라한호텔 봄날',{[hub]:'<a href="/spring/ko/main.do?token=x">라한호텔 봄날</a>'})).result,null);
});
test('다른 객실의 평면도와 프로모션은 수집하지 않는다',async()=>{
 const {result}=await run('라한 봄날',{[hub]:'<a href="'+branch+'">라한셀렉트 봄날</a>',
   [branch]:'<a href="'+room+'">프리미엄 스위트</a>',
   [room]:image(182,111)+'<button>도면보기</button>'+image(182,115)+'<h3>도면보기</h3>'+image(183,114,'도면')});
 assert.equal(result.rows.length,1);assert.equal(result.rows[0].url,url(111));assert.equal(result.rows[0].planURL,undefined)
})
test('공식 지점 경로에 명시된 도시의 영문 이름도 식별한다',async()=>{
 const pages={[hub]:'<a href="'+branch+'">라한셀렉트 봄날</a>'};
 const {result,calls}=await run('Lahan Select Spring',pages);
 assert.equal(result.name,'라한셀렉트 봄날');
 assert.equal(calls[1][0],base+branch);
 assert.equal((await run('Lahan Select elsewhere',pages)).result,null)
})
test('분리된 도면 라벨과 지연 로딩, CSS, HTML 엔티티 및 공백까지 허용한다',async()=>{
 const {result,reports}=await run('라한 봄날',{[hub]:'<a href="'+branch+'">라한셀렉트 봄날</a>',
   [branch]:'<a href="'+room+'">프리미엄 스위트</a>',
   [room]:'<header>도면보기</header><img data-lazy = " /revolution/content/fileImage.do?cntntsSn=182&amp;amp;fileId=111 ">'+
      '<li style="background-image:url( /revolution/content/fileImage.do?fileId = 112 &#38; cntntsSn = 182 )"></li>'+
      '<img src="https://example.com/revolution/content/fileImage.do?cntntsSn=182&fileId=991">'+
      '<img src="//www.lahanhotels.com.evil.example/revolution/content/fileImage.do?cntntsSn=182&fileId=992">'+
      '<button>도면<span>보기</span></button><span>투숙인원</span>'+image(182,115)+'<h3>도면보기</h3>'+image(182,114)});
 assert.equal(result.rows.length,2);assert.equal(result.rows[0].url,url(111));assert.equal(result.rows[1].url,url(112));
 assert.equal(result.rows[0].planURL,url(114));assert.equal(reports[0].parse,undefined)
})
test('사진을 찾지 못한 경우 HTML이나 개인 정보를 제외한 진단 숫자만 남긴다',async()=>{
 const {result,reports}=await run('라한 봄날',{[hub]:'<a href="'+branch+'">라한셀렉트 봄날</a>',
   [branch]:'<a href="'+room+'">프리미엄 스위트</a>',
   [room]:'<img src="https://other.example/revolution/content/fileImage.do?cntntsSn=182&fileId=553"><button>도면보기</button>'});
 assert.equal(result.rows.length,0);
 const parsed=reports[0].parse[0];assert.equal(parsed.same,0);assert.equal(parsed.fileImages,1);
 assert.ok(Object.values(parsed).every(Number.isFinite))
})
test('gallery budget allows five overlapping views while reserving three for a second room',async()=>{
 const extra=room.replace('springSuite','summerSuite');
 const gallery=(id,label)=>Array.from({length:9},(_,k)=>image(id,991+k)).join('')+'<h2>'+label+'</h2><p>침대타입 더블베드 1 객실 침실, 욕실 면적 50㎡</p>';
 const pages={
  [hub]:'<a href="'+branch+'">라한호텔 봄날</a>',
  [branch]:'<a href="'+room+'">로열 스위트</a><a href="'+extra+'">더블</a>',
  [room]:gallery(182,'로열 스위트'),[extra]:gallery(188,'더블')
 };
 const a=await run('라한호텔 봄날',pages);
 assert.equal(a.result.rows.length,8);
 assert.deepEqual(Array.from(a.result.rows,x=>x.roomSource),[...Array(5).fill(base+room),...Array(3).fill(base+extra)]);
 delete pages[extra];
 const b=await run('라한호텔 봄날',pages);
 assert.equal(b.result.rows.length,8);assert.ok(b.result.rows.every(p=>p.roomSource===base+room))
});
