import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
const helper = readFileSync(new URL('./Stay-Connect.mjs', import.meta.url), 'utf8');

test('Distribute a blank editor and share the URL matching rules', () => {
  assert.ok(html.includes('const snapshot=/*PROJECT*/null;'));
  assert.ok(html.includes('const bridge=/*LOCAL_BRIDGE*/"";'));
  const matcher = html.slice(html.indexOf('function pageKey('), html.indexOf('const bridge=/*LOCAL_BRIDGE*/')).trim();
  assert.ok(matcher.length > 500 && helper.includes(matcher));
});

// Exercise the real inline script with a minimal DOM and simulated media codecs.
const run = async(html,checks)=>{
let d={},docids=html.split('<script>')[0],num=0,draws=0,errs=[],ctx=new Proxy({measureText:x=>({width:x.length*35}),createLinearGradient:()=>({addColorStop(){}}),drawImage:(im,...a)=>{draws++;if(a.some(x=>!isFinite(x))||!im)throw Error('bad draw');if(a.length===8){let [x,y,w,h]=a;if(x<-.001||y<-.001||x+w>im.naturalWidth+.001||y+h>im.naturalHeight+.001)throw Error('bad coords')}}},{get:(o,k)=>o[k]||(()=>{})})
class Node{
constructor(){Object.assign(this,{value:'',children:[],style:{},classList:{toggle(){},remove(){}},options:[],dataset:{},clientWidth:620,clientHeight:530,checked:false,type:'text'})}
set id(i){d[i]=this} getContext(){return ctx} append(...s){this.children.push(...s)} get textContent(){return this.text||''}set textContent(v){this.text=v} replaceChildren(...k){this.children=k;this.options=k}addEventListener(){}removeAttribute(k){delete this[k]}setAttribute(k,v){this[k]=v}focus(){}load(){}pause(){}scrollIntoView(){}toDataURL(){return 'data:image/jpeg;base64,'+['YQ==','Yg==','Yw==','ZA==','ZQ==','Zg==','Zw==','aA=='][num++%8]}}
for(let m of docids.matchAll(/id="([^"]+)"/g))d[m[1]]=new Node();
for(let m of docids.matchAll(/<select id="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)){d[m[1]].options=Array.from(m[2].matchAll(/<option(?: value="([^"]*)")?>([^<]*)<\/option>/g),q=>({value:q[1]??q[2]}))}
for(let k of ['music','subs','guides','cleared','photoOk'])d[k].type='checkbox';
let doc={documentElement:{outerHTML:html},body:new Node(),getElementById:id=>{if(!d[id])throw Error('missing '+id);return d[id]},createElement:()=>new Node(),querySelector:()=>new Node(),querySelectorAll:k=>k==='[data-tab]'?[0,1,2,3].map(i=>{let n=new Node();n.dataset.tab=''+i;return n}):[]};
class Img{set src(url){this.naturalWidth=num%2?1280:2200;this.naturalHeight=num%2?2100:1300;this.onload()}}
let w={addEventListener(){},matchMedia:()=>({matches:true})};
let code=html.split('<script>')[1].split('</script>')[0].split('init().catch')[0];
let f=new Function('window','document','Image','URL','cancelAnimationFrame','confirm','assert','return (async()=>{'+code+'\nawait init();\n'+checks+'\n})()');
let r=await f(w,doc,Img,class extends URL{static createObjectURL(){return 'blob:test'}static revokeObjectURL(){}},()=>{},()=>true,(a,name='assert')=>{if(!a)throw Error(name)});return {r,draws}
};

test('Match a hotel, check CDN origin, and preserve room metadata', async () => {
  await run(html, String.raw`

const ag='https://www.agoda.com/ko-kr/signiel-busan/hotel/busan-kr.html?cid=how',bk='https://www.booking.com/hotel/kr/signiel-busan.ko.html?aid=demo',src1='http://pix8.agoda.net/hotelimages/11122/11122_800.jpg?s=900x900',src2='https://cf.bstatic.com/xdata/images/hotel/max1280/596913.jpg?k=ok';
let a='\ufeffhotel_id,hotel_name,url,photo1,photo2\r\n123,"Signiel, Busan",https://www.agoda.com/signiel-busan/hotel/busan-kr.html,'+src1+',https://other.example.com/t.jpg\r\n12,Other Hotel,https://www.agoda.com/signiel-seoul/hotel/seoul-kr.html,'+src1+',\r\n';
let b={data:[{id:11123,name:{fallback:'Signiel Busan'},url:{web:'https://www.booking.com/hotel/kr/signiel-busan.en-gb.html'},rooms:[{name:{'en-gb':'Deluxe Twin'},photos:[{url:{large:src2,standard:'no'}}]}],photos:[{url:{large:src2}}]}]};
assert(pageKey(ag)==='a:signiel-busan/busan-kr','ag-key '+pageKey(ag));assert(pageKey(bk)==='b:kr/signiel-busan','bk-key '+pageKey(bk));
let feed=locateRows(a,ag);assert(feed.hotel==='Signiel, Busan'&&feed.shots.length===1&&feed.shots[0].src.startsWith('https:'),'agoda csv');
let hotel=locateRows(JSON.stringify(b),bk);assert(hotel.shots.length===2&&hotel.shots[0].room==='Deluxe Twin'&&hotel.shots[0].src===src2,'booking');
assert(!locateRows(b,bk,'2123').shots.length&&!locateRows(b,bk.replace('busan','seoul'),'11123').shots.length,'mixed hotel');
assert(!sitePhoto('https://bstatic.com.example.org/test.jpg',2)&&!sitePhoto('https://pix6.agoda.net/test.jpg',2)&&!sitePhoto('http://127.0.0.1/test.jpg',1)&&!sitePhoto('https://www.bstatic.com:3000/test.jpg',2),'CDN mismatch');
assert(pageKey('https://www.airbnb.co.kr/rooms/2344592026553288351?xyz')==='r:2344592026553288351','air');
assert(pageKey('https://kr.trip.com/hotels/busan-hotel-detail-61927965/signiel-busan/')==='t:61927965','trip');
assert(locateRows({results:[{hotelId:123,imageURL:src1,landingURL:'https://www.agoda.com/partners/partnersearch.aspx?hid=123'}]},ag,'123').shots.length===1,'lite');
const noURL={data:[{id:789,photos:[{url:{large:src2}}]}]};assert(locateRows(noURL,bk,'789').shots.length===1&&!locateRows(noURL,bk,'7891').shots.length&&!locateRows(noURL,bk).shots.length,'rows without URL');
 assert(!locateRows(noURL,'https://www.booking.com/?hotel_id=123','789').shots.length,'id mismatch');
 $('routeOfficial').onclick();$('pageInput').value=bk;$('finder').value='catalog';filesBank=[{name:'data.json',text:async()=>JSON.stringify(b)},{name:'agoda.csv',text:async()=>a}];
readPhoto=async (s,i)=>{assert(i===2&&s===src2,'wrong request');return 'data:image/jpeg;base64,YQ=='};
await findNow();
assert(M.hotel==='Signiel Busan'&&galleryCandidates.length===1,'gallery '+$('matchStatus').textContent);$('filterRoom').value='0';$('filterRoom').onchange();$('markPage').onclick();assert(chosen.length===1,'roomFilter');
const File=class{constructor(parts,name,meta){this.name=name;this.type=meta.type;this.size=parts[0].length}},atob=t=>'jpeg';
await takePhotos();assert(seq.length===1&&auth()&&group().name==='Deluxe Twin'&&shot().origin==='Booking.com','room label');
$('movement').value='right';$('movement').onchange();assert(pose(0,0).x<pose(0,T).x,'pan');$('movement').value='fit';$('movement').onchange();setView('tall');draw();assert(normalize(M).groups[0].photos[0].motion==='fit','fit');
assert(!packageHTML(publicModel()).includes('SECRET_LOCAL')&&!packageHTML(null).includes('SECRET_LOCAL'),'key leak');
return [M.hotel,group().name,seq.length,$('matchStatus').textContent]
`);
});

test('Keep manual photo selections local to the current filter', async () => {
  await run(html, String.raw`

$('routeOfficial').onclick();const one='https://www.booking.com/hotel/kr/abc.ko.html',two=one.replace('abc','def');
$('pageInput').value=one;useLink();assert(M.platform===2,'provider');
let res={out:['data:image/jpeg;base64,YQ==','data:image/jpeg;base64,Yg==','data:image/jpeg;base64,Yw=='],rooms:['라운지','스위트','디럭스'],platform:2};
await showArchive(null,res);$('splitByRoom').checked=false; $('splitByRoom').onchange(); galleryCandidates[0].b.onclick();$('archiveOk').checked=true;
$('filterRoom').value='1';$('filterRoom').onchange();assert(!chosen.length&&!$('archiveOk').checked,'filter cleared');
$('markPage').onclick();assert(chosen.length===1&&chosen[0]===1,'only visible');
let importer=importPhotos;importPhotos=async()=>[];
const atob=()=>'',File=class{constructor(){}};
await takePhotos();importPhotos=importer;assert(galleryCandidates.length===3&&!group().name,'failed import preserved');
M.links[2].partner='https://partner.example/old';M.links[2].share=true;M.links[2].note='old';$('lookupId').value='222';$('authorized').checked=true;
$('n2url').value=two;$('n2url').onchange();assert(!M.links[2].partner&&!M.links[2].share&&!M.links[2].note&&$('pageInput').value===two&&!galleryCandidates.length&&!$('lookupId').value&&!$('authorized').checked,'switch context');
$('quickUrl').value=one;$('detect').onclick();assert($('pageInput').value===one,'bulk');
let fail=false;try{await showArchive({text:async()=>('Content-Type: multipart/related; boundary="abc"\n\n--abc\nContent-Type: image/jpeg\nContent-Transfer-Encoding: base64\n\nYQ==\n--abc--')})}catch{fail=true}
assert(fail,'missing source');
return [fail,chosen.length,M.links[2].url]
`);
});

test('Split approved photos and revert an import in a single step', async () => {
  await run(html, String.raw`
$('routeOfficial').onclick();$('pageInput').value='https://www.booking.com/hotel/kr/abc.ko.html';useLink();M.hotel='부산 테스트';
const File=class{constructor(parts,name,meta){this.name=name;this.type=meta.type}},atob=t=>'jpeg',image=v=>'data:image/jpeg;base64,'+v;
const data=['YQ==','Yg==','Yw==','ZA==','YQ==','Yg=='].map(image);
await showArchive(null,{out:data,rooms:['  Deluxe  Twin','Suite','Deluxe Twin','','Suite',''],platform:2});
assert(groupMode()&&galleryCandidates.length===5,'remove unclassified duplicates');
$('filterRoom').value='0';$('filterRoom').onchange();$('markPage').onclick();
$('filterRoom').value='1';$('filterRoom').onchange();$('markPage').onclick();
assert(chosen.length===4&&$('roomBreakdown').textContent.includes('2장 포함'),'across rooms');
$('filterRoom').value='2';$('filterRoom').onchange();$('markPage').onclick();$('archiveOk').checked=true;
const count=cursor;await takePhotos();
assert(cursor===count+1&&seq.length===5&&M.groups.length===3&&M.groups.map(g=>g.photos.length).join()==='2,2,1'&&!auth(),'one history '+seq.length+' '+$('assetMsg').textContent);
assert(!galleryCandidates.length&&group().name==='Deluxe Twin','successful cleanup');
assert(batchChoices().length===2,'unclassified must be excluded');
restoreStep(-1);assert(!seq.length,'undo');restoreStep(1);assert(seq.length===5,'redo');
const long='가'.repeat(75);let p=planRooms([long+'A',long+'B',long+'A','Suite']);
assert(p.targets[0]===p.targets[2]&&p.targets[0]!==p.targets[1]&&p.targets[3].group===M.groups[1]&&p.targets[0].label!==p.targets[1].label,'unique names');
const saved=saveData();cancelled=true;
try{await importPhotos([{name:'1.jpg',type:'image/jpeg'}],'',['New'])}catch{}cancelled=false;assert(saveData()===saved,'rollback');
return [M.groups.map(g=>g.name),seq.length,batchChoices().length]
`);
});

test('Keep each room separate in exports and restore selection on cancellation', async () => {
  await run(html, String.raw`
$('routeOfficial').onclick();$('pageInput').value='https://www.booking.com/hotel/kr/abc.ko.html';useLink();M.hotel='부산 테스트';
const File=class{constructor(parts,name,meta){this.name=name;this.type=meta.type}},atob=t=>'jpeg',image=v=>'data:image/jpeg;base64,'+v;
const data=['YQ==','Yg==','Yw==','ZA==','YQ==','Yg=='].map(image);
await showArchive(null,{out:data,rooms:['  Deluxe  Twin','Suite','Deluxe Twin','','Suite',''],platform:2});
assert(groupMode()&&galleryCandidates.length===5,'remove unclassified duplicates');
$('filterRoom').value='0';$('filterRoom').onchange();$('markPage').onclick();
$('filterRoom').value='1';$('filterRoom').onchange();$('markPage').onclick();
assert(chosen.length===4&&$('roomBreakdown').textContent.includes('2장 포함'),'across rooms');
$('filterRoom').value='2';$('filterRoom').onchange();$('markPage').onclick();$('archiveOk').checked=true;
const count=cursor;await takePhotos();
assert(cursor===count+1&&seq.length===5&&M.groups.length===3&&M.groups.map(g=>g.photos.length).join()==='2,2,1'&&!auth(),'one history '+seq.length+' '+$('assetMsg').textContent);
assert(!galleryCandidates.length&&group().name==='Deluxe Twin','successful cleanup');
assert(batchChoices().length===2,'unclassified must be excluded');
restoreStep(-1);assert(!seq.length,'undo');restoreStep(1);assert(seq.length===5,'redo');
const long='가'.repeat(75);let p=planRooms([long+'A',long+'B',long+'A','Suite']);
assert(p.targets[0]===p.targets[2]&&p.targets[0]!==p.targets[1]&&p.targets[3].group===M.groups[1]&&p.targets[0].label!==p.targets[1].label,'unique names');
const saved=saveData();cancelled=true;
try{await importPhotos([{name:'1.jpg',type:'image/jpeg'}],'',['New'])}catch{}cancelled=false;assert(saveData()===saved,'rollback');

tabTo(2);$('scope').value='1';$('scope').onchange();const previous=saveData();
let order=[],paths=[],probe=0,blob={type:'video/mp4',size:6};
renderVideo=async()=>{order.push(scope);assert(seq.every(s=>s.g===scope),'mix');return blob};
coverBlob=async()=>blob;checkMovie=async()=>++probe===1;
packMedia=async e=>{paths=e.map(t=>t[0]);assert(e[2][1].includes('Deluxe Twin')&&!e[2][1].includes('Suite')&&e[5][1].includes('Suite'),'SRT mixed');return {size:250}};
await $('batchRun').onclick();
assert(!locked&&!$('batchGet').hidden&&paths.length===6&&order.join()==='0,1'&&$('batchInfo').textContent.includes('Suite'),'batch '+$('batchInfo').textContent+' '+$('exportInfo').textContent);
assert(scope===1&&previous===saveData()&&seq.length===2&&seq[0].g===1,'restore scope');
renderVideo=async()=>{cancelled=true;return blob};await $('batchRun').onclick();assert(!locked&&$('batchGet').hidden&&scope===1&&saveData()===previous,'cancel');
M.groups[1].photos[0].ok=false;roomChecklist();$('batchAll').onclick();assert($('batchRun').disabled,'rights');
return [order,paths,scope]
`);
});

test('Keep scene timing, covers, and room selections on round trip', async () => {
  await run(html, String.raw`
$('routeOwn').onclick();M.hotel='테스트';const f={name:'a.jpg',type:'image/jpeg'};await importPhotos([f,f,f]);tabTo(2);
function set(id,value){$(id).value=value;$(id).onchange()}
set('scene','전망');set('hold','7');$('coverPick').onclick();
selectPic(0,1);set('scene','입구');set('hold','2');selectPic(0,2);set('scene','침실');set('hold','3');$('sortScenes').onclick();
assert(seq.map(s=>s.p.scene).join()==='입구,침실,전망'&&T===12&&idx(1.999)===0&&idx(2)===1&&idx(5)===2&&idx(T)===2,'cuts');
assert(coverTime()===8.5&&subtitles().includes('00:00:02,000 --> 00:00:05,000'),'cover and SRT');
M.seconds='30';refresh();assert(T===30&&seq[0].end===5&&seq[1].end===12.5,'scale');for(let j=0;j<=900;j++)render(j/30);
let p=decodeStayFile(packageHTML(M)).model;
assert(p.groups[0].photos[0].hold===2&&p.groups[0].photos[2].cover,'file');
const old=normalize({...M,groups:[{name:'옛 방',photos:[{data:seq[0].p.data}]}]});assert(old.groups[0].photos[0].hold===4,'old files');
const bx=batchList[0].box;bx.checked=false;bx.onchange();set('hold','4');restoreStep(-1);
assert(!batchChoices().length&&decodeStayFile(saveData()).model.groups[0].batch===false,'selection persisted');
return [T,seq.length]
`);
});

test('Filter mismatched links, preserve notes, and isolate channel drafts', async () => {
  await run(html, String.raw`
$('routeOfficial').onclick();M.hotel='테스트';M.ad='affiliate';
const hotel='https://www.booking.com/hotel/kr/busan.ko.html';
let l=M.links[2];l.url=hotel;l.share=true;l.note='한'.repeat(30001)+'🌙';l.partner='https://www.agoda.com/kr/hotel/other.html';
assert(!refs().length,'platform mismatch');
l.partner='https://www.booking.com/hotel/kr/seoul.ko.html';assert(!refs().length,'different property');
l.partner=hotel+'?aid=111&lang=ko#top';assert(refs()[0].url===l.partner,'tracking URL');
assert(decodeStayFile(saveData()).model.links[2].note===l.note&&decodeStayFile(packageHTML(M)).model.links[2].note===l.note,'long note');
M.privateNote='NEVER_EXPORT';let downloadCount=0,pack;
archiveFiles=e=>{pack=e;return e};download=()=>{downloadCount++};
postPack();assert(downloadCount===1&&pack.length===7&&pack[0][1].includes(l.partner)&&!pack.slice(1,6).some(x=>x[1].includes(l.partner))&&!JSON.stringify(pack).includes(M.privateNote),'post files');
M.drafts[M.channel]=story();l.share=false;$('packSource').value='edited';postPack();assert(downloadCount===1&&unknownDraftURL(M.drafts[M.channel]),'draft no longer public');
return [pack.length]
`);
});

test('Sort local room folders, keep direct edits and undo the proposal', async () => {
  await run(html, String.raw`
$('routeOwn').onclick();M.hotel='부산';
const file=name=>({name:name.split('/').pop(),webkitRelativePath:name,type:'image/jpeg'});
let input=['숙소/디럭스/10_전망.jpg','숙소/디럭스/2_입구.jpg','숙소/스위트/방/01_거실.jpg','숙소/.cache/a.jpg','숙소/common.jpg','숙소/디럭스/readme.txt'].map(file);
const sorted=folderGroups(input);assert(sorted.length===3&&sorted[0].photos[0].name==='2_입구.jpg'&&sorted[2].name==='','natural order');
previewFolder(input);assert(folderQueue.length===3&&!folderQueue[2].box.checked,'exclude loose files');
$('folderScenes').checked=true;const first=cursor;
await $('folderAdd').onclick();
assert(seq.length===3&&M.groups.length===2&&M.groups[0].name==='디럭스'&&seq[0].p.scene==='입구'&&seq[2].p.scene==='거실','room mapping');
assert(!saveData().includes('10_전망.jpg')&&!saveData().includes('common.jpg'),'filename privacy');
assert(folderQueue.length===1&&cursor===first+1,'one step');
restoreStep(-1);assert(!seq.length,'undo folder import');restoreStep(1);assert(seq.length===3,'redo');
tabTo(2);$('autoStudio').open=true;$('pace').value='quick';$('keepManual').checked=true;
seq[0].p.motion='left';seq[0].p.hold=7;seq[0].p.cover=true;seq[2].p.from={x:.4,y:.5,z:1.1};
const prior=cursor;applyPlan(false);
assert(seq[0].p.motion==='left'&&seq[0].p.hold===7&&seq[0].p.cover&&seq[2].p.from.x===.4,'manual values');
assert(seq[1].p.hold===3&&seq[2].p.cover&&cursor===prior+1,'pace and new cover');
assert(seq.map(s=>s.p.scene).join()==='입구,전망,거실','stable order');
$('pace').value='calm';applyPlan(false);assert(seq[1].p.hold===7,'change pace');
restoreStep(-1);assert(seq[1].p.hold===3,'undo proposal');
const restored=decodeStayFile(saveData()).model;assert(restored.groups[0].photos[1].suggestedHold===3,'reopen');
`);
});

test('Keep every photo on the frame grid and check a seekable WebM', async () => {
  await run(html, String.raw`
M.seconds='15';M.groups=[blankRoom()];
M.groups[0].photos=Array.from({length:41},(_,i)=>({hold:i===40?1:12,ok:true,credit:'',caption:'test'}));
scope=-1;syncScope();
const seen=new Set();for(let j=0;j<450;j++)seen.add(idx(j/30));
assert(seen.size===41&&idx(449/30)===40&&seq[40].end===15,'every photo reaches encoder');
assert(subtitles().includes('00:00:14,967 --> 00:00:15,000'),'frame SRT');
const vid=$('result');vid.readyState=3;vid.videoWidth=W;vid.videoHeight=H;vid.duration=Infinity;
vid.seekable={length:1,end:()=>15};
vid.load=()=>{vid.onloadedmetadata();vid.onseeked()};
assert(await checkMovie('blob:local-video')&&vid.currentTime===7.5,'WebM midpoint via seekable end');
vid.videoWidth=320;assert(!await checkMovie('blob:local-video'),'wrong dimensions');
`);
});
