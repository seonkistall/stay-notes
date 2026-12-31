const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
require('../client/layout.js');
require('../client/floor3d.js');
const gridRoom=()=>{
 const w=81,h=65,grid=new Uint8Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(x<3||y<3||x>w-4||y>h-4||x===35&&y<46||x>48&&x<62&&y>16&&y<44)grid[y*w+x]=1;
 return SNLayout.navigate({w,h,unit:8,entrance:{x:16,y:6},grid,y0:2,y1:h-3})
};
test('벽과 가구 통과 금지, 멀리 우회한 연속 이동과 임의 목적지',()=>{
 const model=gridRoom(),goal={x:71.5,y:11.5},start={x:14.5,y:22.5};
 assert.equal(model.clear(start,goal),false);
 assert.equal(model.route(start,{x:35,y:23}),undefined);
 assert.equal(model.route(start,{x:0,y:0}),undefined);
 const path=model.route(start,goal);
 assert.ok(path&&path.length>80);
 let prev;
 for(let k=0;k<=1800;k++){
  const p=path.pose(k/1800);assert.ok(model.free(p));
  if(prev){assert.ok(model.clear(prev,p));assert.ok(Math.abs(SNLayout.wrap(p.yaw-prev.yaw))<.03)}
  prev=p
 }
 assert.ok(SNLayout.dist(prev,goal)<.01)
});
test('선이 비어 있거나 방을 확정할 수 없는 경우 3D 모델을 생성하지 않는다',()=>{
 const w=145,h=90;
 for(const value of [0,200])assert.equal(SNLayout.trace(new Float32Array(w*h).fill(value),w,h,50),undefined);
 assert.equal(SNLayout.read({width:120,height:80}),undefined)
});
test('공식 도면과 같은 좌표계에서 벽, 출입구, 창의 방향을 감지',()=>{
 const w=180,h=156,ink=new Float32Array(w*h);
 function line(x,y,X,Y,v=165){for(let i=x;i<=X;i++)for(let j=y;j<=Y;j++)ink[j*w+i]=Math.max(ink[j*w+i],v)}
 line(33,20,36,143);line(142,20,145,143);
 line(33,20,145,21,52);line(33,100,110,103);
 line(33,141,106,143);line(131,141,145,143);
 const m=SNLayout.trace(ink,w,h,54);
 assert.ok(m&&m.heavy);assert.ok(m.origin.y>m.split&&m.goal.y<m.split);assert.ok(m.glass);
 assert.ok(m.entrance.x>=106&&m.entrance.x<=131)
});
test('깊이 버퍼 렌더러는 서로 다른 시점과 회전을 실제 형상에 투영한다',()=>{
 const m=gridRoom(),engine=SNFloor.renderer(m),out=[];
 const ctx={canvas:{width:144,height:90},createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData:f=>out.push(f.data.slice())};
 for(const t of [0,.5,1,0])engine.draw(ctx,m.path.pose(t));
 assert.deepEqual(out[0],out[3]);assert.notDeepEqual(out[0],out[1]);
 assert.notDeepEqual(out[1],out[2]);assert.ok(out.every(a=>a.every((x,i)=>i%4!==3||x===255)));engine.dispose()
});
test('여러 프레임을 그려도 사진 투영 캔버스와 도면 동영상 함수가 섞이지 않는다',()=>{
 require('../client/studio.js');
 const ctx={fillRect(){},drawImage(){},fillText(){}},photo={provider:'official',credit:'hotel'};
 let draws=0;
 global.document={createElement:()=>({getContext:()=>ctx})};
 global.SNSpace={floor(){}};
 try{
  const paint=SNStudio.reviewFrames({inf:{anchor:0,edges:2,connected:[0,1]},used:[photo],photos:[photo],walk:{fused:[1],draw(){draws++}}},'실사 테스트','객실');
  for(let i=0;i<240;i++)paint(ctx,i/239);
  assert.equal(draws,240)
 }finally{delete global.document;delete global.SNSpace}
})
test('같은 도면에서도 객실 사진의 실제 색상으로 벽과 침구의 기본색을 다르게 계산',()=>{
 function color(r,g,b){
  const a=new Uint8ClampedArray(80*56*4);for(let i=0;i<a.length;i+=4)a.set([r,g,b,255],i);
  return SNFloor.palette({},()=>({getContext:()=>({drawImage(){},getImageData:()=>({data:a})})}))
 }
 const warm=color(178,158,150),cool=color(142,139,135);
 assert.ok(warm.floor[0]>cool.floor[0]);assert.notDeepEqual(warm.fabric,cool.fabric)
});
