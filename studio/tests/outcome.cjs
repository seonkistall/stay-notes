const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{crc32}=require('node:zlib');
const read=path=>fs.readFileSync(path,'utf8'),desktop='Stay-Notes-Desktop.html';
const html=read('client/'+desktop),code=['core','studio','outcome'].map(s=>read('client/'+s+'.js')).join('\n');
function fixture(picker){
 const calls=[],downloads=[],window={location:{origin:'https://stay.test'},showDirectoryPicker:picker};
 class URLMock extends URL{static createObjectURL(b){downloads.push(b);return 'blob:test'}}
 const run=vm.createContext({window,Blob,TextEncoder,URL:URLMock,URLSearchParams,AbortSignal,
  document:{body:{append(){}},createElement:()=>({click(){},remove(){}})},setTimeout(){},
  Date:class extends Date{constructor(){super('2026-01-01T00:00:00Z')}},
  crypto:{getRandomValues:bytes=>bytes.fill(3)},
  async fetch(path,opts){calls.push([path,opts.mode,opts.redirect]);return new Response(html,{headers:{'content-type':'text/html; charset=utf-8'}})}
 });
 vm.runInContext(code,run);
 const C=window.SNCore,x=C.named('제주 하늘 호텔'),m=C.project(x);
 m.groups[0].photos=[{data:'data:image/jpeg;base64,AQID',ok:false}];m.groups[0].originalPlan={data:'data:image/png;base64,AA=='};
 return {calls,downloads,save:window.SNOutcome.save,item:{x,m},C}
}
// Uncompressed ZIP. Check both central index and actual content bytes.
async function unzip(blob){
 const b=Buffer.from(await blob.arrayBuffer()),out={};
 assert.equal(b.readUInt32LE(b.length-22),0x06054b50);
 let j=b.readUInt32LE(b.length-6);
 for(let n=b.readUInt16LE(b.length-12);n;n--){
  assert.equal(b.readUInt32LE(j),0x02014b50);
  const start=b.readUInt32LE(j+42),size=b.readUInt32LE(j+24),length=b.readUInt16LE(j+28);
  assert.equal(b.readUInt32LE(start),0x04034b50);
  const path=b.subarray(j+46,j+46+length).toString(),data=b.subarray(start+30+length,start+30+length+size);
  assert.equal(b.subarray(start+30,start+30+length).toString(),path);
  assert.match(path,/^Stay Notes\/[^\\/:*?"<>|]+\/[^/]+$/);assert.equal(crc32(data),b.readUInt32LE(j+16));
  out[path.split('/').pop()]=data.toString();j+=46+length
 }
 assert.equal(j,b.length-22);return out
}
test('Outcome 온라인 ZIP은 현재 프로젝트와 앱만 넣고 이름 검색 바로 가기를 생성',async()=>{
 const {save,item,downloads,calls}=fixture();item.m.hotel='../호텔:?\\';item.events=['PRIVATE'];item.ledger='PRIVATE';
 const msg=await save(item,true,m=>{m.groups.length=0});
 assert.match(msg,/ZIP/);assert.deepEqual(calls,[['/'+desktop,'same-origin','error']]);
 const files=await unzip(downloads[0]);assert.equal(files[desktop],html);
 assert.equal(files['project.json'],JSON.stringify(item.m));assert.equal(item.m.groups.length,1);
 assert(!files['project.json'].includes('PRIVATE'));assert.match(files['사용법.txt'],/project.json/);
 assert.equal(new URL(files['Stay Notes.url'].split('URL=')[1].trim()).searchParams.get('hotel'),item.x.raw)
});
test('오프라인 ZIP은 원본 제휴 링크를 보존하며 네트워크와 폴더 선택을 건너뜀',async()=>{
 const {save,downloads,calls,C}=fixture(()=>assert.fail('offline picker'));
 const x=C.item('https://www.agoda.com/signiel-seoul/hotel/seoul-kr.html?cid=1'),m=C.project(x);
 await save({m,x},false);
 const files=await unzip(downloads[0]);assert.equal(calls.length,0);assert(!files[desktop]);assert(!files['Stay Notes.url']);
 assert.equal(JSON.parse(files['referral.json']).entries[0].raw,x.raw);assert.equal(files['project.json'],JSON.stringify(m))
});
test('선택 취소 및 검증 실패 시 파일을 작성하지 않음',async()=>{
 const {save,downloads,calls,item}=fixture(()=>{throw new DOMException('cancel','AbortError')});
 assert.equal(await save(item,true),'');await assert.rejects(save(item,false,()=>{throw Error('bad project')}),/bad project/);
 assert.equal(calls.length+downloads.length,0)
});
function directory(name){
 const files=new Map(),dirs=new Map();
 return {files,dirs,name,async getDirectoryHandle(key,{create}={}){
  if(files.has(key))throw new DOMException('file','TypeMismatchError');
  if(!dirs.has(key)){if(!create)throw new DOMException('missing','NotFoundError');dirs.set(key,directory(key))}
  return dirs.get(key)
 },async getFileHandle(key){
  if(key.endsWith('.url'))throw new DOMException('shortcut','SecurityError');
  return {async createWritable(){return {async write(data){files.set(key,data)},async close(){}}}}
 }}
}
test('바탕화면 폴더에 직접 저장하고 동일한 경로 충돌 시 기존 파일 보호',async()=>{
 const root=directory('Outcome');let options;
 const {save,item,downloads}=fixture(opts=>{options=opts;return root});
 assert.match(await save(item,true),/Outcome \/ Stay Notes/);
 assert.equal(options.startIn,'desktop');assert.equal(options.mode,'readwrite');assert.equal(options.id,'stay-notes-outcome');
 const sub=root.dirs.get('Stay Notes'),dir=[...sub.dirs.values()][0];
 assert.equal(dir.files.get('project.json'),JSON.stringify(item.m));assert.equal(dir.files.get(desktop),html);
 assert.match(dir.files.get('사용법.txt'),/https:\/\/stay.test\/tour/);assert.equal(downloads.length,0);
 dir.files.set('project.json','do not replace');assert.match(await save(item,true),/ZIP/);
 assert.equal(dir.files.get('project.json'),'do not replace');assert.equal(sub.dirs.size,1);assert.equal(downloads.length,1)
});
