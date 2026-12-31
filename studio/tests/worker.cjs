const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const server=import('data:text/javascript;base64,'+fs.readFileSync('dist/server/index.js').toString('base64')).then(m=>m.default);
const base='https://studio.localhost';
test('서버가 오프라인 파일과 모든 정적 리소스를 변경 없이 반환',async()=>{for(const f of fs.readdirSync('client')){const r=await (await server).fetch(new Request(base+'/'+f),{},{});assert.equal(r.status,200);assert.deepEqual(Buffer.from(await r.arrayBuffer()),fs.readFileSync('client/'+f))}});
test('홈, 대시보드, 사진 체험 주소와 데스크톱 다운로드 응답',async()=>{
 for(const page of ['/','/dashboard','/demo','/tour']){
  const r=await (await server).fetch(new Request(base+page),{},{});assert.equal(r.status,200);
  assert.equal(await r.text(),fs.readFileSync('client/index.html','utf8'))
 }
 const jpg=await (await server).fetch(new Request(base+'/room.jpg'),{},{});assert.equal(jpg.headers.get('content-type'),'image/jpeg');
 const html=await (await server).fetch(new Request(base+'/Stay-Notes-Desktop.html'),{},{});
 assert.match(html.headers.get('content-disposition'),/attachment; filename="Stay-Notes-Desktop.html"/);
 const h=await html.text();assert.ok(h.includes(fs.readFileSync('client/room.jpg').toString('base64')));assert.equal(/hotel\.webp|체험용 일러스트|체험용 삽화/.test(h),false);
});
test('로컬 서버는 개인 문서 접근과 대기열 쓰기를 제공하지 않음',async()=>{
 for(const action of ['read','enqueue','result']){
  const r=await (await server).fetch(new Request(base+'/api/stay/'+action,{method:'POST'}),{},{});
  assert.equal(r.status,403)
 }
});
