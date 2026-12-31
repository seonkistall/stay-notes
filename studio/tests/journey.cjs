const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const run=fs.readFileSync(require.resolve('../client/journey.js'),'utf8');
function fixture(detail){
 let now=0,seq=0,t=0,pose;
 const frames=new Map(),delays=new Map(),jobs=[];
 const el=()=>Object.assign(new EventTarget(),{
  hidden:false,classList:{toggle(){}},setAttribute(){},getContext(){return{}},pause(){},load(){},removeAttribute(){},
  append(){},isConnected:true,querySelector(){return el()}
 });
 const document=el(),host=el(),nodes={};
 host.querySelector=q=>nodes[q.slice(9)]??=el();
 const get=id=>host.querySelector('#journey-'+id);
 get('review').hidden=get('save').hidden=true;
 const window={matchMedia:()=>Object.assign(el(),{matches:false}),SNStudio:{
  floorMovie(draw,img,duration,progress,signal){
   jobs.push(signal);
   return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('cancelled'))))
  }
 }};
 vm.runInNewContext(run,{document,window,AbortController,URL,performance:{now:()=>now},
  requestAnimationFrame:f=>{frames.set(++seq,f);return seq},cancelAnimationFrame:i=>frames.delete(i),
  setTimeout:f=>{delays.set(++seq,f);return seq},clearTimeout:i=>delays.delete(i)});
 const photos=[0,1,2].map(()=>({provider:'official'}));
 const ctrl=window.SNJourney.mount(host,{mode:'multi',photos,detail,span:106,duration:12,
  draw(ctx,time,look){t=time;pose=look;return {yaw:look.yaw}}},{auto:true,room:'Suite',authorized:()=>false});
 function advance(count){
  for(let i=0;i<count;i++){
   now+=50;const batch=[...frames.values()];frames.clear();batch.forEach(f=>f(now))
  }
 }
 const click=id=>get(id).dispatchEvent(new Event('click'));
 const key=code=>get('live').dispatchEvent(Object.assign(new Event('keydown'),{code}));
 const idle=()=>{const batch=[...delays.values()];delays.clear();batch.forEach(f=>f())};
 return {get,click,key,advance,jobs,idle,ctrl,pose:()=>pose,time:()=>t}
}
test('manual steps finish before resuming automatic video rendering, including after cancellation',async()=>{
 const f=fixture();
 assert.equal(f.get('mode').textContent,'사진 3장 연결');
 assert.equal(f.get('steps').hidden,false);
 f.advance(250);assert.equal(f.jobs.length,1);assert.equal(f.time(),1);
 f.click('back');await new Promise(setImmediate);
 assert.equal(f.jobs[0].aborted,true);assert.equal(f.jobs.length,1);
 f.advance(2);assert.ok(f.time()<1&&f.time()>.9);
 f.idle();f.advance(18);assert.equal(f.time(),.9);
 f.key('KeyS');f.key('KeyS');f.advance(20);assert.ok(Math.abs(f.time()-.7)<1e-5);
 f.key('KeyW');f.advance(20);assert.ok(Math.abs(f.time()-.8)<1e-5);
 f.click('forward');f.advance(20);assert.ok(Math.abs(f.time()-.9)<1e-5);
 f.idle();assert.equal(f.jobs.length,2);f.ctrl.dispose();
 assert.equal(f.jobs[1].aborted,true);
 assert.equal(f.get('save').hidden,true)
});
test('walk controls pause the path, follow gaze, limit range and restore the same pose',()=>{
 const f=fixture();f.advance(35);const t=f.time();
 f.click('direct');f.key('KeyW');f.click('left');f.advance(20);
 assert.equal(f.time(),t);assert.equal(f.get('direct').textContent,'경로 복귀');
 const p=f.pose();assert.ok(p.strafe<0&&p.advance>0);
 f.key('ArrowRight');f.advance(20);assert.equal(f.pose().strafe,p.strafe);
 f.key('KeyW');f.advance(20);assert.ok(f.pose().strafe>p.strafe);
 for(let i=0;i<18;i++)f.key('KeyD');f.advance(25);
 assert.ok(Math.hypot(f.pose().advance,f.pose().strafe)<=.216);
 f.key('Home');f.advance(20);assert.equal(f.pose().advance,0);assert.equal(f.pose().strafe,0);
 assert.equal(f.time(),t);assert.equal(f.get('direct').textContent,'직접 걷기');
 f.key('KeyA');f.advance(20);assert.ok(f.pose().strafe<0);assert.equal(f.time(),t);
 f.click('direct');f.advance(20);assert.equal(f.pose().strafe,0);f.ctrl.dispose()
});
test('opening a separate station and returning leaves the playback cursor intact',()=>{
 let detail;
 const f=fixture({id:2,span:74,photos:[],draw(ctx,x,p){detail=p;return {yaw:0}}});
 f.advance(42);const t=f.time();
 assert.equal(f.get('detail').hidden,false);
 f.click('detail');f.key('KeyD');f.advance(30);
 assert.equal(f.get('mode').textContent,'상세 시점 · 사진 3번');
 assert.ok(detail.strafe>0);assert.equal(f.time(),t);
 f.click('detail');f.advance(16);assert.equal(f.time(),t);
 assert.equal(f.get('mode').textContent,'사진 3장 연결');
 assert.equal(f.pose().strafe,0);
 f.key('KeyA');f.advance(25);const before=f.pose().strafe;
 f.click('detail');f.key('KeyW');f.advance(25);f.click('detail');
 assert.equal(f.pose().strafe,before);assert.equal(f.time(),t);
 f.click('detail');f.click('play');f.advance(9);
 assert.ok(f.time()>t);assert.equal(f.get('mode').textContent,'사진 3장 연결');
 f.ctrl.dispose();
 const plain=fixture();assert.equal(plain.get('detail').hidden,true);plain.ctrl.dispose()
});
