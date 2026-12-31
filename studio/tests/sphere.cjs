const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const code=['gallery','names','sphere'].map(name=>fs.readFileSync('src/'+name+'.js','utf8')).join('\n');
const {provider,safe,hotel}=Function(code+'\nreturn {provider:SphereProvider,safe:safeGalleryURL,hotel:hotelOrigins}')();
const unexpected=()=>assert.fail('고정 사진을 확인할 때 소개 페이지를 수집하지 않습니다.');

test('실사 360° 사진은 검색한 지점과 촬영 지점별 출처·라이선스를 유지한다',async()=>{
 for(const [query,name,path,author,license] of [
  ['리드우드 로지','Lythwood Lodge','lythwood_room.jpg','Greg Zaal / Poly Haven','publicdomain/zero/1.0/'],
  ['세로 톨롤로 호텔','Cerro Tololo Hotel','Pano360_Tololo_Hotel_Room-CC','NOIRLab/NSF/AURA/P. Horálek','licenses/by/4.0/'],
  ['  Cerro   PACHON hotel ','Cerro Pachón Hotel','Pano360_Room_Pachon_Hotel1-CC','CTIO/NOIRLab/NSF/AURA/P. Horálek','licenses/by/4.0/']
 ]){
  assert.equal(provider.supports(query),true);
  const checks=[],result=await provider.discover(query,unexpected,checks);
  assert.equal(result.name,name);
  assert.deepEqual(result,await provider.discover(name,unexpected));
  assert.equal(checks[0].matches,1);
  assert.equal(result.rows.length,name==='Cerro Pachón Hotel'?2:1);
  assert.equal(checks[0].details,result.rows.length);
  const [row]=result.rows;
  assert.equal(row.projection,'equirectangular');
  assert.ok(row.room&&row.caption&&row.url.includes(path));
  assert.equal(row.roomSource,result.source);
  assert.equal(row.credit,author);
  assert.equal(row.license,'https://creativecommons.org/'+license);
  assert.equal(safe(row.url,undefined,true),row.url);
  assert.equal(hotel.has(new URL(row.url).hostname),false);
  assert.equal(provider.isAsset(row.url),true);
  assert.equal(provider.isAsset(row.roomSource),false);
  for(const invalid of [row.url+'?hotel=2',row.url+'#',row.url.replace('https:','http:'),row.url.replace('.jpg','-2.jpg'),row.url.replace(new URL(row.url).hostname,'evil.example')]){
   assert.equal(provider.isAsset(invalid),false)
  }
  row.url='https://outside.example/changed.jpg';
  assert.equal(provider.isAsset(row.url),false);
  assert.ok((await provider.discover(query,unexpected)).rows[0].url.includes(path));
 }
});

test('파촌 두 시점은 촬영 지점과 사진 크레딧을 구분하고 공개된 2:1 사진만 승인한다',async()=>{
 const {rows:[windowView,entry]}=await provider.discover('세로 파촌 호텔',unexpected);
 assert.match(windowView.room,/창가/);
 assert.match(entry.room,/입구/);
 assert.equal(windowView.url,'https://storage.noirlab.edu/media/archives/images/publicationjpg/Pano360_Room_Pachon_Hotel1-CC.jpg');
 assert.equal(entry.url,'https://storage.noirlab.edu/media/archives/images/screen/2022_04_06_Pano360_Room_Pachon_Hotel2-CC.jpg');
 assert.equal(entry.roomSource,'https://noirlab.edu/public/images/2022_04_06_Pano360_Room_Pachon_Hotel2-CC/');
 assert.equal(entry.credit,'NOIRLab/AURA/NSF/P. Horálek');
 assert.equal(entry.license,windowView.license);
 assert.equal(entry.projection,'equirectangular');
 assert.equal(provider.isAsset(entry.url),true);
 assert.equal(provider.isAsset(entry.url.replace('/screen/','/wallpaper2/')),false);
});

test('지점명 일부, 주소, 지역 불일치, 허가되지 않은 다른 객실에는 사진을 대입하지 않는다',async()=>{
 for(const query of [undefined,{},'Hotel','Cerro Pachón','Cerro Tololo Hotel Japan','Cerro Pachon Hotel 2','세로 톨롤로 호텔 트윈','Other Lythwood Lodge','Lythwood Lounge','Relax Inn','https://lythwood.com','Lythwood Lodge?']){
  assert.equal(provider.supports(query),false);
  assert.equal(await provider.discover(query,unexpected),null);
 }
});
