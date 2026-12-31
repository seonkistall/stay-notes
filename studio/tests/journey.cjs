const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const run=fs.readFileSync(require.resolve('../client/journey.js'),'utf8');
function fixture(){
 let now=0,seq=0,t=0;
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
 const ctrl=window.SNJourney.mount(host,{mode:'multi',photos,span:106,duration:12,
  draw(ctx,time){t=time}},{auto:true,room:'Suite',authorized:()=>false});
 function advance(count){
  for(let i=0;i<count;i++){
   now+=50;const batch=[...frames.values()];frames.clear();batch.forEach(f=>f(now))
  }
 }
 const click=id=>get(id).dispatchEvent(new Event('click'));
 const key=code=>get('live').dispatchEvent(Object.assign(new Event('keydown'),{code}));
 const idle=()=>{const batch=[...delays.values()];delays.clear();batch.forEach(f=>f())};
 return {get,click,key,advance,jobs,idle,ctrl,time:()=>t}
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
