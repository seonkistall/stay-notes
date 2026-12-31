const test=require('node:test'),assert=require('node:assert/strict');
require('../client/walk.js');
require('../client/roam.js');

test('수동 화각이 모서리를 벗어나거나 자동 영상 경로에 영향을 주지 않는다',()=>{
 for(const aspect of [.62,1.6,2.6])for(const ratio of [9/16,1,1.6]){
  const infer={wall:[.19,.23,.8,.69],vp:[.68,.53],confidence:.87,connected:[0,1]};
  const q=SNWalk.plan(infer,aspect),plain=SNWalk.plan(infer,aspect);
  // The first request can be interactive. An interactive lens may not be cached as the movie lens.
  for(const x of [-.16,.15])for(const z of [0,.19,.33])for(const yaw of [-.45,.45])
  for(const tilt of [-.28,.28])for(const focus of [1,.5,0]){
   const p=SNWalk.camera(q,.6,ratio,{x,z,yaw,tilt,focus});
   for(const u of [0,.3,1])for(const v of [0,.5,1]){
    const pixel=SNWalk.project(q,p,u,v);
    assert.ok(pixel.z>0&&pixel.u>=0&&pixel.u<=1&&pixel.v>=0&&pixel.v<=1)
   }
  }
  assert.deepEqual(SNWalk.camera(q,.6,ratio),SNWalk.camera(plain,.6,ratio))
 }
});

test('사진 드래그와 두 손가락 제스처, 키보드, 이동 버튼, 복귀와 정리',()=>{
 const canvas=Object.assign(new EventTarget(),{focus(){},width:960,height:600,clientWidth:480,clientHeight:300});
 const send=(kind,props)=>canvas.dispatchEvent(Object.assign(new Event(kind,{cancelable:true}),props));
 const events=[],q=SNWalk.plan({wall:[.17,.18,.83,.78],vp:[.51,.45]},1.5);
 const reset=new EventTarget(),forward=new EventTarget(),back=new EventTarget(),jobs=new Map();
 let k=0,time=0,n=0,t=.2;
 const original={raf:global.requestAnimationFrame,caf:global.cancelAnimationFrame};
 global.requestAnimationFrame=cb=>{jobs.set(++k,cb);return k};
 global.cancelAnimationFrame=id=>jobs.delete(id);
 function tick(count=100){
  for(let i=0;i<count&&jobs.size;i++){
   const list=Array.from(jobs.values());jobs.clear();time+=16;
   for(const cb of list)cb(time)
  }
 }
 const controller=SNRoam.mount(canvas,{plan:q,getTime:()=>t,draw:p=>events.push(p),pause:()=>n++,reset,forward,back});
 try{
  const point=(kind,id,x,y)=>send(kind,{pointerId:id,clientX:x,clientY:y,button:0});
  point('pointerdown',1,320,90);point('pointermove',1,210,125);tick(1);
  const first=events.at(-1);tick();
  const end=events.at(-1);
  assert.ok(first.yaw>0&&first.yaw<end.yaw&&end.tilt>0);
  assert.equal(n,1);
  point('pointerdown',2,280,125);point('pointermove',2,365,125);tick();
  assert.ok(events.at(-1).z>end.z);
  point('pointerup',1,210,125);point('pointerup',2,365,125);
  const start=events.at(-1).z;
  forward.dispatchEvent(new Event('click'));tick();
  assert.ok(events.at(-1).z>start);
  back.dispatchEvent(new Event('click'));tick();
  assert.ok(Math.abs(events.at(-1).z-start)<.0001);
  assert.equal(send('keydown',{code:'KeyD'}),false);
  tick(18);send('keyup',{code:'KeyD'});tick();
  assert.ok(events.at(-1).x>end.x);
  reset.dispatchEvent(new Event('click'));tick();
  assert.equal(events.at(-1),undefined);
  assert.equal(jobs.size,0);
  t=.7;
  send('keydown',{code:'KeyW'});tick(2);controller.stop();
  const len=events.length;tick();
  assert.equal(events.length,len);assert.equal(n,2);
  controller.dispose();send('keydown',{code:'ArrowUp'});forward.dispatchEvent(new Event('click'));tick();
  assert.equal(n,2);assert.equal(jobs.size,0)
 }finally{
  controller.dispose();
  if(original.raf)global.requestAnimationFrame=original.raf;else delete global.requestAnimationFrame;
  if(original.caf)global.cancelAnimationFrame=original.caf;else delete global.cancelAnimationFrame
 }
})
