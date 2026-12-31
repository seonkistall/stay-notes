const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const worker=import('data:text/javascript;base64,'+fs.readFileSync('dist/server/index.js').toString('base64')).then(v=>v.default);
const jpg=fs.readFileSync('client/room.jpg');
async function lookup(name){
 const origin='https://studio.localhost';
 const res=await (await worker).fetch(new Request(origin+'/api/stay/lookup',{method:'POST',headers:{origin,'X-Stay-Action':'lookup','Content-Type':'application/json'},body:JSON.stringify({name})}),{},{});
 return (await res.json()).value
}
test('unregistered Korean branch and gallery ids come from live catalogue, skipping other rooms and invalid links',async t=>{
 const calls=[];t.mock.method(global,'fetch',async url=>{
  const {hostname,pathname}=new URL(url);calls.push(url);
  assert.equal(hostname,'www.glad-hotels.com');
  if(pathname==='/robots.txt')return new Response(null,{status:404});
  if(pathname.includes('fileImage'))return new Response(jpg,{headers:{'content-type':'image/jpeg'}});
  const html=pathname==='/hub/index.do'?'<a href="/newbranch/index.do">GLAD SPRING</a><a href="https://other.example/evil/index.do">GLAD SPRING</a>':
   pathname==='/newbranch/index.do'?'<title>글래드 봄 공식 사이트 | GLAD SPRING Official Website</title><a href="/newbranch/rooms/loft.do">LOFT</a><a href="/another/rooms/loft.do">OTHER</a>':
   '<img src="/revolution/content/fileImage.do?cntntsSn=99&amp;fileId=88" alt="LOFT IMAGE 01"><img src="/revolution/content/fileImage.do?cntntsSn=99&fileId=89" alt="LOFT IMAGE 02"><img src="/revolution/content/fileImage.do?cntntsSn=99&fileId=91" alt="OTHER IMAGE 01"><img src="/revolution/content/fileImage.do?cntntsSn=99&fileId=92&ignored_param=example" alt="LOFT IMAGE 03">';
  return new Response(html,{headers:{'content-type':'text/html'}})
 });
 const r=await lookup('글래드 봄');assert.equal(r.rows.length,2);
 assert.ok(r.rows.every(p=>p.room==='LOFT'&&p.provider==='official'&&!p.ok));
 assert.ok(!calls.some(u=>/another|other\.example|token|fileId=91/.test(u)))
});
test('목록에 없는 지점도 객실별 안내와 원본 링크를 유지하고 다른 갤러리는 제외',async t=>{
 t.mock.method(global,'fetch',async url=>{
  const {hostname,pathname}=new URL(url);
  assert.equal(hostname,'www.kensington.co.kr');
  if(pathname==='/robots.txt')return new Response(null,{status:404});
  if(pathname.includes('/files/'))return new Response(jpg,{headers:{'content-type':'image/jpeg'}});
  const html=pathname==='/'?'<a href="/rzz">켄싱턴리조트 봄날</a>':
   pathname==='/rzz'?'<a href="/rzz/room_info/detail?idx=759">프리미어</a>':
   '<h2>프리미어</h2><img src="/files/img/basic/lens.jpg"><h3>객실 개요</h3><dl><dt>침대 타입</dt><dd>싱글 2</dd><dt>객실 구성</dt><dd>방 1개 / 주방 1개</dd><dt>전망</dt><dd>산</dd><dt>객실 크기</dt><dd>45.87㎡ (14평형)</dd><dt>인원</dt><dd>3</dd></dl><img src="/files/img/basic/outside.jpg">';
  return new Response(html,{headers:{'content-type':'text/html'}})
 });
 const d=await lookup('켄싱턴리조트 봄날');
 assert.equal(d.rows.length,1);
 assert.equal(d.rows[0].roomSource,'https://www.kensington.co.kr/rzz/room_info/detail?idx=759');
 assert.deepEqual(d.rows[0].facts,{bed:'싱글 2',rooms:'방 1개 / 주방 1개',size:'45.87㎡'})
})
