const {test}=require('node:test'),assert=require('node:assert/strict');
global.window=global;
for(const n of ['walk','space'])require('../client/'+n+'.js');
test('240 프레임에서 시작과 종료 완화, 회전 방향과 화각 유지, 프레임 이탈 없음',()=>{
 for(const [wall,vp] of [[[.25,.17,.77,.74],[.57,.44]],[[.05,.32,.56,.68],[.15,.51]],[[.43,.25,.96,.59],[.89,.5]]]){
  for(const target of [.23,.78])for(const ratio of [1.6,9/16,1]){
   const q=SNWalk.plan({wall,vp,target,confidence:.71,connected:[0,1]},1.59);
   const first=SNWalk.camera(q,0,ratio),end=SNWalk.camera(q,1,ratio);
   assert.ok(Math.abs(end.yaw)>.001);
   let prev=first,dy=0,dz=0;
   for(let i=1;i<240;i++){
    const p=SNWalk.camera(q,i/239,ratio),turn=p.yaw-prev.yaw,step=p.z-prev.z;
    assert.ok(step>=0&&turn*end.yaw>=-1e-12);
    assert.ok(Math.abs(turn-dy)<.00006&&Math.abs(step-dz)<.00006);
    assert.equal(first.spanX,p.spanX);assert.equal(first.spanY,p.spanY);
    if(i===1||i===239)assert.ok(step<q.travel/20000&&Math.abs(turn)<.00001);
    for(const u of [0,.5,1])for(const v of [0,.5,1]){
     const h=SNWalk.project(q,p,u,v);
     assert.ok(h.z>0&&h.u>=0&&h.u<=1&&h.v>=0&&h.v<=1)
    }
    prev=p;dy=turn;dz=step
   }
  }
 }
});
test('현재 기준 사진에 연결된 점만 구조도에 투영하고 직접 보정 시 자동 가구 추정을 해제',()=>{
 const frame={width:10,height:10,data:new Uint8ClampedArray(400)};
 const inf={anchor:1,connected:[1,0],wall:[.2,.2,.8,.7],vp:[.5,.45],notes:[],
  cues:[{type:'채광부',x0:.32,x1:.52,y0:.23,y1:.62}],
  matches:[{a:0,b:1,accepted:true,landmarks:[[.12,.2,.6,.36],[.12,.2,.6,.36],[.2,.2,.9,.4]]},
   {a:1,b:2,accepted:false,landmarks:[[.1,.2,.5,.4]]}]};
 const fixture={images:[frame,frame,frame],photos:[{},{},{}],inf};
 const v=SNSpace.create(fixture,{backend:'cpu'});
 assert.equal(v.features.length,2);assert.equal(v.features[0].z,1);assert.ok(v.features[0].x>0&&v.features[1].z<1);
 assert.equal(v.marks[0].estimated,true);
 fixture.photos[1].wallBox=[.22,.18,.81,.78];
 const b=SNSpace.create(fixture,{backend:'cpu'});assert.equal(b.marks.length,0);
 b.walk.dispose();v.walk.dispose()
})
