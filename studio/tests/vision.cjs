const {test}=require('node:test'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
global.window=global;require('../client/vision.js');
const {infer}=window.SNVision;
function picture(width,height,pixel){
 const data=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=4*(x+y*width),v=pixel(x,y);
  data[i]=data[i+1]=data[i+2]=v;data[i+3]=255;
 }
 return {data,width,height};
}
function room([l,t,r,b]){
 // Four receding surfaces meeting the known back wall in one-point perspective.
 return picture(320,240,(x,y)=>{
  const u=x/320,v=y/240,cx=(l+r)/2,cy=(t+b)/2;
  const dx=(u-cx)/(r-l),dy=(v-cy)/(b-t);
  if(Math.max(Math.abs(dx),Math.abs(dy))<.5)return 170;
  return Math.abs(dx)>Math.abs(dy)?(dx<0?74:114):(dy<0?234:25)
 })
}
function patterns(seed=13,offset=0,occlusion=false){
 let state=seed;
 const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
 const rects=Array.from({length:124},()=>[Math.floor(320*rand()),Math.floor(225*rand()),6+rand()*20,6+rand()*18,Math.floor(235*rand())]);
 return picture(300,220,(x,y)=>{
  if(occlusion&&x>230&&y<145)return 242;
  for(const [u,v,w,h,c] of rects)if(x+offset>=u&&x+offset<u+w&&y>=v&&y<v+h)return c*(occlusion?.8:1);
  return occlusion?105:130;
 })
}

test('원근선과 경계가 다른 두 방에서 각각의 뒷벽 위치와 소실점을 복구',()=>{
 for(const wall of [[.25,.23,.72,.70],[.12,.12,.68,.60]]){
  const o=infer([room(wall)]);
  assert.equal(o.edges,4);
  assert.ok(o.vpSupport>=3);
  wall.forEach((v,i)=>assert.ok(Math.abs(o.wall[i]-v)<.035));
  o.vp.forEach((v,i)=>assert.ok(Math.abs(v-(wall[i]+wall[i+2])/2)<.04));
  assert.ok(o.confidence<.3);assert.deepEqual(o.connected,[0]);
  assert.match(o.notes.join(' '),/한 시점/);
 }
});
test('중복과 무관한 사진을 제외하고 가림·노출 차이가 있는 영역의 상대 위치 추정',()=>{
 const original=patterns(),o=infer([original,patterns(13,30,true),patterns(500),original]);
 const m=o.matches[0],h=m.H;
 assert.ok(m.accepted&&m.inliers>25);
 assert.ok(Math.abs(m.dx+.1)<.01&&Math.abs(m.dy)<.01);
 const z=.5*h[6]+.5*h[7]+1;
 assert.ok(Math.abs((h[0]*.5+h[1]*.5+h[2])/z-.4)<.01);
 assert.ok(Math.abs((h[3]*.5+h[4]*.5+h[5])/z-.5)<.01);
 assert.deepEqual([...o.connected].sort(),[0,1]);
 assert.equal(o.matches.filter(m=>m.duplicate).length,1);
 assert.equal(o.matches.filter(m=>m.accepted).length,1);
 assert.deepEqual(JSON.parse(JSON.stringify(o)),o);
});
test('빈 영역에 임의 특징점, 깊이나 연결 경로를 생성하지 않음',()=>{
 const o=infer([picture(128,96,()=>40),picture(128,96,()=>220)]);
 assert.equal(o.edges,0);assert.equal(o.vpSupport,0);assert.equal(o.confidence,0);
 assert.equal(o.relief,undefined);assert.equal(o.connected.length,1);
 assert.equal(o.matches[0].accepted,false);assert.equal(o.matches[0].H,null);
});
test('입력 개수, 길이와 픽셀 배열을 분석 전에 제한',()=>{
 for(const f of [[],Array(13),[{width:640,height:430}],[{width:100,height:100,data:new Uint8ClampedArray(20)}]])
  assert.throws(()=>infer(f));
});

// Optional decoder only for this fixture. The production browser supplies RGBA.
test('실제 객실 사진에 공통점이 없는 끝 장면은 중간 시점을 통해서만 연결',t=>{
 const photos=[];
 for(const name of ['room','lounge','twin']){
  const r=spawnSync('ffmpeg',['-loglevel','error','-i','client/'+name+'.jpg','-vf','scale=480:320:flags=bicubic','-pix_fmt','rgba','-f','rawvideo','-']);
  if(r.error?.code==='ENOENT')return t.skip('FFmpeg 미설치');
  assert.equal(r.status,0,r.stderr?.toString());
  photos.push({width:480,height:320,data:r.stdout});
 }
 const o=infer(photos);
 assert.equal(o.anchor,1);assert.deepEqual([...o.connected].sort(),[0,1,2]);
 assert.equal(o.matches.find(m=>m.a===0&&m.b===2).accepted,false);
 assert.ok(o.matches.filter(m=>m.accepted).every(m=>m.inliers>=10&&m.H.length===9));
 assert.ok(o.wall[0]>.34&&o.wall[0]<.5&&o.wall[1]<.32&&o.wall[2]>.8&&o.wall[3]>.55&&o.wall[3]<.85);
});
test('유사한 무늬라도 침대 유형이 다르면 정합 후보에서 배제',()=>{
 const pictures=[patterns(),patterns(13,30,true)];
 for(const labels of [[{variant:'더블'},{variant:'트윈'}],[{caption:'twin beds'},{caption:'Double bed'}]]){
  const v=infer(pictures,labels);assert.equal(v.connected.length,1);assert.equal(v.matches.length,0)
 }
});
test('비슷한 구도의 다른 색상 객실은 기하학적으로 정렬되어도 혼합하지 않음',()=>{
 const a=patterns(),b=patterns(13,22);
 for(let i=0;i<a.data.length;i+=4){
  a.data[i]+=48;a.data[i+2]-=48;
  b.data[i]-=48;b.data[i+2]+=48
 }
 const m=infer([a,b]).matches[0];
 assert.ok(m.inliers>=11&&m.chroma>19);assert.equal(m.accepted,false)
})
test('수평선이나 천장에만 공통점이 있는 두 사진을 연속 시점으로 오인하지 않음',()=>{
 const a=patterns(45),b=patterns(45,24);
 for(let y=106;y<a.height;y++)for(let x=0;x<a.width;x++){
  const i=(y*a.width+x)*4;
  for(let j=i;j<i+3;j++){a.data[j]=42;b.data[j]=210}
 }
 const m=infer([a,b]).matches[0];
 assert.ok(m.inliers>=11&&m.support>=5);
 assert.equal(m.accepted,false)
})
