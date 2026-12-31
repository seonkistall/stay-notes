const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const provider=vm.runInNewContext(fs.readFileSync('src/nh.js','utf8')+'\nNHProvider',{TextDecoder,URL});
const index='https://www.nh-hotels.com/en/highlights/virtual-tour';
const approved='https://www.nhvirtualtour.com/en/nhc-coast/';
const card=(address,hotel='NH Collection<br>Coást')=>'<article><h3>'+hotel+'</h3><a class="action" href="'+address+'">Explore the hotel</a></article>';
const page=body=>({type:'text/html',bytes:new TextEncoder().encode(body),status:200});
const viewer=page('<html><title>360 Tour</title><script src="tour.js"></script></html>');
function setup(html,player=viewer){
 const calls=[],checks=[];
 async function fetchAsset(url,media){calls.push({url,media});return url===index?page(html):player}
 return {checks,calls,lookup:(name='NH Collection Coast')=>provider.discover(name,fetchAsset,checks)}
}
test('NH 목록에서 이름이 정확히 일치하는 지점의 검증된 공식 360 투어만 제공',async()=>{
 const ctx=setup(card(approved)+card(approved)+card('https://nhvirtualtour.com/en/nhc-other/','NH Collection Coást City'));
 const result=await ctx.lookup();
 assert.equal(result.name,'NH Collection Coást');
 assert.equal(result.source,index);
 assert.equal(result.tourURL,approved);
 assert.equal(result.rows.length,0);
 assert.deepEqual(ctx.calls,[{url:index,media:false},{url:approved,media:false}]);
 assert.equal(ctx.checks[0].matches,1);
 assert.equal(ctx.checks[0].tourReady,true);
 assert.equal((await setup(card('//nhvirtualtour.com/en/nhow-kennedy/','nhow&nbsp;Kennedy')).lookup('nhow Kennedy')).tourURL,'https://nhvirtualtour.com/en/nhow-kennedy/')
});
test('NH 투어 외부 주소, 숨겨진 링크, 경로 조작, 다중 일치, 다른 지점 차단',async()=>{
 const fake=[approved+'?ignored_param=example',approved+'#x',approved.replace('https:','http:'),approved.replace('.com','.com.bad.org'),approved.replace('/en/','/en/../')];
 const ctx=setup(fake.map(url=>card(url)).join('')+'<script>'+card(approved)+'</script><!--'+card(approved)+'-->'+card(approved,'NH Collection Coast City'));
 assert.equal(await ctx.lookup(),null);
 assert.equal(ctx.calls.length,1);
 const dupe=setup(card(approved)+card('https://nhvirtualtour.com/en/nhc-distinct/'));
 assert.equal((await dupe.lookup()).ambiguous,true);assert.equal(dupe.calls.length,1);
 const none=setup(card(approved));assert.equal(await none.lookup('Another hotel'),null);assert.equal(none.calls.length,0)
});
test('NH 자동 수집 거부, 리디렉션, 오류 페이지를 동작하는 투어로 표시하지 않음',async()=>{
 for(const response of [null,{...viewer,status:302},{...viewer,type:'application/json'},page('<title>Not found</title><script></script>'),page('<title>360 Tour</title><script></script><input type="password">')]){
  const ctx=setup(card(approved),response);
  assert.equal(await ctx.lookup(),null);assert.equal(ctx.checks[0].tourReady,false)
 }
});
