const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const source=['gallery','names','catalog','travel'].map(f=>fs.readFileSync('src/'+f+'.js','utf8')).join('\n');
const provider=Function(source+'\nreturn TravelProvider')();
const root='https://www.daiwaroynet.jp',name='다이와 로이넷 호텔 해안';
const property=(label='해안',room='/ko/coast/')=>'<h3><span>[해변]</span> Daiwa Roynet Hotel '+label+'</h3><a href="https://reserve.daiwaroynet.jp/">숙박 플랜</a><a href="'+room+'"><span>호텔 사이트</span></a>';
const photo=(id,width=790)=>'/datas/cache/images/2023/02/13/'+width+'x658_abcdf_'+String(id).padStart(40,'0')+'.jpg';
const gallery=(name,files)=>'<h3>'+name+' <span>30.5㎡ / 2명</span></h3>'+files.map(i=>'<img data-src="'+photo(i)+'" alt="'+name+'">').join('')+'<h3>객실 정보</h3><img src="'+photo(101)+'">';
async function lookup(index,html,input=name){
 const calls=[],checks=[];
 const result=await provider.discover(input,async (url,media)=>{
  calls.push(url);assert.equal(media,false);
  return {type:'text/html',status:200,bytes:new TextEncoder().encode(calls.length===1?index:html)}
 },checks);
 return {result,calls,report:checks[0]}
}
test('공식 목록의 신규 지점, 중복 표시 및 비공식 URL 구분',async()=>{
 const index=property()+property()+property('해안 별관','/ko/annex/');
 const rooms=gallery('트윈',[1,2,3,1])+gallery('디럭스',[4,5,6,7,8,9,10]);
 const {result,calls,report}=await lookup(index,rooms);
 assert.ok(provider.supports('Daiwa Roynet Hotel Spring'));
 assert.equal(provider.supports('호텔 해안'),false);
 assert.deepEqual(calls,[root+'/ko/hotelist/',root+'/ko/coast/room/']);
 assert.equal(report.properties,2);assert.equal(report.details,2);
 assert.equal(result.rows.length,8);
 assert.deepEqual(result.rows.map(r=>r.room),[...Array(6).fill('디럭스'),'트윈','트윈']);
 for(const row of result.rows){assert.equal(row.facts.size,'30.5㎡');assert.equal(row.roomSource,calls[1]);assert.equal(row.credit,'www.daiwaroynet.jp')}
});
test('다른 객실의 공통 이미지·비공식 호스트·작은 썸네일·추적 매개변수 제외',async()=>{
 const rooms=gallery('더블',[1,2,3]).replace('<h3>객실 정보','<img src="https://outside.example'+photo(4)+'"><img src="'+photo(5,160)+'"><img src="'+photo(6)+'?ref=private"><img alt="후기 사진" src="'+photo(7)+'"><h3>객실 정보')+gallery('스위트',[3,8,9]);
 const {result}=await lookup(property(),rooms);
 assert.deepEqual(result.rows.map(r=>r.url),[1,2,8,9].map(i=>root+photo(i)))
});
test('불명확한 동명 지점과 비공식 링크에는 요청하지 않음',async()=>{
 for(const href of ['https://evil.example/ko/coast/','/ko/coast/?ignored_param=example','/en/coast/','/ko/coast/other/']){
  const {result,calls}=await lookup(property('해안',href),'');
  assert.equal(result,null);assert.equal(calls.length,1)
 }
 const {result,calls}=await lookup(property()+property('해안','/ko/test/'),'');
 assert.equal(result.ambiguous,true);assert.equal(calls.length,1)
});
test('공식 다국어 지점명, 면적 범위와 크기가 다른 동일 사진을 처리함',async()=>{
 for(const [input,lang,label,link] of [
  ['Daiwa Roynet Hotel Coast','en/','[Region] Daiwa Roynet Hotel COAST','Hotel site'],
  ['ダイワロイネットホテル海岸','','[東京] ダイワロイネットホテル 海岸','ホテルサイトはこちら']
 ]){
  const index='<h3>'+label+'</h3><a href="/'+lang+'coast/">'+link+'</a>';
  const html=gallery('Double',[1,2,3]).replace('30.5㎡','18.2～21.6m&sup2;')+gallery('Twin',[3,4]).replace(photo(3),photo(3,920));
  const {calls,result}=await lookup(index,html,input);
  assert.deepEqual(calls,[root+'/'+lang+'hotelist/',root+'/'+lang+'coast/room/']);
  assert.deepEqual(result.rows.map(r=>r.url),[1,2].map(i=>root+photo(i)));
  assert.equal(result.rows[0].facts.size,'18.2～21.6㎡')
 }
});
test('교토 에키마에 별칭은 정확한 일치가 없을 때만 공식 역앞 PREMIER에 연결',async()=>{
 const listing=property('교토역앞 PREMIER','/ko/ekimae/')+property('교토 하치조구치','/ko/hachijo/');
 const input='다이와 로이넷 호텔 교토 에키마에';
 const found=await lookup(listing,gallery('트윈',[204,205]),input);
 assert.equal(found.calls[1],root+'/ko/ekimae/room/');
 const exact=await lookup(listing+property('교토 에키마에','/ko/other/'),gallery('트윈',[207,208]),input);
 assert.equal(exact.calls[1],root+'/ko/other/room/');
 const unknown=await lookup(listing,'','다이와 로이넷 호텔 교토');assert.equal(unknown.calls.length,1)
});
