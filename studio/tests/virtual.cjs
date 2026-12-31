const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const provider=vm.runInNewContext(fs.readFileSync('src/virtual.js','utf8')+'\nVirtualProvider',{TextDecoder,URL});
const sample='https://my.matterport.com/show/?m=123aBc4567d';
const scene=(room,url=sample)=>'<h3>'+room+'</h3><p><a target="_blank" href="'+url+'">Open virtual tour</a></p>';
function run(input,...docs){
 const calls=[],checks=[];
 async function fetchAsset(url,media){
  assert.equal(media,false);calls.push(url);
  const data=docs.shift();
  return typeof data==='number'?{status:data}:data&&{status:200,type:'text/html',bytes:new TextEncoder().encode(data)}
 }
 return {result:provider.discover(input,fetchAsset,checks),calls,checks}
}
const hotel='Clear Beach Dubai',heading='<h1>'+hotel+'</h1>';
test('허용된 호텔 소개 주소와 정확히 일치하는 지점의 객실별 공개 링크만 읽는다',async()=>{
 const demo=run(hotel,404,heading+scene('Spa Treatment Room')+scene('Ocean Suite')+scene('Meeting Room')+scene('Suite',sample+'#hash'));
 const r=await demo.result;
 assert.equal(r.tourRoom,'Ocean Suite');assert.equal(r.tourURL,sample);
 assert.equal(r.rows.length,0);assert.equal(r.tours.length,1);
 assert.deepEqual(demo.calls,['https://www.virtualworldinternet.com/places/uae/dubai/clear-beach-dubai','https://www.virtualworldinternet.com/places/uae/dubai/clear-beach']);
 assert.equal(demo.checks[1].tourReady,true)
});
test('타 숙소와 자동 조회 제한, 객실 외 구역, 변조 주소는 제외한다',async()=>{
 const bad=run(hotel,403,heading+scene('Suite'));
 assert.equal(await bad.result,null);assert.equal(bad.calls.length,1);
 assert.equal(await run(hotel,'<h1>Other</h1>'+scene('Suite')).result,null);
 assert.equal(await run(hotel,null).result,null);
 for(const url of [sample+'&x=1',sample.replace('.com','.com.evil.org'),sample+'X',sample.replace('https:','http:')]){
  assert.equal(await run(hotel,heading+scene('Beach Villa',url)).result,null)
 }
 assert.equal(await run(hotel,heading+scene('Treatment Room')+scene('Reception')).result,null);
 for(const text of ['https://external.example/Dubai','../Dubai?q=x','Hotel TOKIWAN Kyoto','호텔 토키완 2호점'])assert.equal(provider.supports(text),false)
});
const directory='<a href="/vr/1558/">洋室</a><a href="https://miraicamera.co.jp/vr/1559/">和室</a>';
const room=(type,id)=>'<h1>'+type+'の客室（Granvista角島）</h1><a href="https://my.matterport.com/show/?help=2&amp;lang=jp&#038;m='+id+'&amp;play=1"><span>3Dを見る</span></a>';
const west=room('洋室','qG8He4C1e5G'),east=room('和室','mfoYuKGaNh7');
test('일본 촬영사 목록과 안내·객실 원본을 대조하며 모델 자체는 요청하지 않는다',async()=>{
 const r=run('그란비스타 쓰노시마',directory,west,east),data=await r.result;
 assert.equal(data.tours.length,2);assert.equal(data.linkSource,'live-catalog');assert.equal(data.tours[1].source,'https://miraicamera.co.jp/vr/1559/');
 assert.ok(data.tours[1].url.includes('m=mfoYuKGaNh7&play=1'));
 assert.equal(r.calls.length,3);assert.ok(r.calls.every(s=>s.startsWith('https://miraicamera.co.jp/')));
 assert.equal(r.checks[0].verified,2)
});
test('카탈로그 접근이 차단되면 추가 요청 없이 출처가 있는 공개 링크만 표시한다',async()=>{
 for(const name of ['Granvista Tsunoshima','호텔 요키칸','Hotel TOKIWAN','아메리카무라 대여 별장']){
  const r=run(name,null),data=await r.result;
  assert.equal(r.calls.length,1);assert.equal(r.checks[0].verified,0);
  assert.equal(data.linkSource,'verified-directory');assert.ok(data.source.startsWith('https://miraicamera.co.jp/vr/'));
  assert.equal(data.rows.length,0)
 }
});
test('새로 확인된 삭제 및 제목·모델 불일치에는 과거 링크를 사용하지 않는다',async()=>{
 for(const docs of [[404],[directory,404,404],[directory,east,west],[directory,west.replace('qG8He4C1e5G','xG8He4C1e5G'),east.replace('Granvista角島','Elsewhere')],[directory,west.replace('.com/','.com.example/'),404]]){
  assert.equal(await run('Granvista角島',...docs).result,null)
 }
});
