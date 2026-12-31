const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../client/route.js');
const {solve,candidates,create}=global.SNRoute;
function pic(w=320,h=200,mode=0){
 const data=new Uint8ClampedArray(4*w*h);
 for(let i=0;i<data.length;i+=4){
  const x=i/4%w,y=(i/4/w)|0;
  data[i]=mode===2?255:mode===1?0:80+Math.floor(10*Math.sin(x/38));
  data[i+1]=mode===2?255:mode===1?0:120+(y/10|0);
  data[i+2]=mode===2?255:mode===1?0:70;
  data[i+3]=255
 }
 return {width:w,height:h,data}
}
function match(yaw=.59){
 const landmarks=[];
 for(let i=0;i<7;i++)for(let j=0;j<4;j++){
  const a=.05+i*.073,b=a-yaw,v=(j-1.5)*.101;
  landmarks.push([.5+.56*Math.tan(a),.5+v/Math.cos(a),.5+.56*Math.tan(b),.5+v/Math.cos(b)])
 }
 return {accepted:true,a:0,b:1,align:.9,landmarks}
}
const ctx={canvas:{width:180,height:100},createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(buf){this.frame=buf.data.slice()}};
const cfg=()=>({images:[pic(),pic()],inf:{anchor:0,connected:[0,1],matches:[match()],edges:3},photos:[{room:'Twin'},{room:'Twin'}]});
test('pinholes recover overlap and use fixed camera path with near-zero endpoint velocity',()=>{
 const v=cfg(),p=solve(match(),v.images);
 assert.ok(Math.abs(p.R.angle-p.L.angle-.59)<.02);
 const r=create(v);assert.equal(r.mode,'pair');assert.deepEqual(r.ids,[0,1]);assert.ok(r.span>100);
 const poses=[0,.001,.25,.5,.75,.999,1].map(t=>r.draw(ctx,t));
 assert.ok(poses[1].yaw-poses[0].yaw<.0001);
 assert.ok(poses[6].yaw-poses[5].yaw<.0001);
 assert.ok(poses[6].z-poses[0].z>.15);
 assert.ok(poses.every((p,j)=>!j||p.yaw>poses[j-1].yaw));
 for(let i=3;i<ctx.frame.length;i+=4)assert.equal(ctx.frame[i],255)
});
test('reject weak or degenerate matches, conflicts and cross-room correspondences',()=>{
 const v=cfg(),m=match();
 for(const patch of [{duplicate:true},{accepted:false},{align:.2},{landmarks:m.landmarks.slice(0,7)},{landmarks:match(.02).landmarks}])
  assert.equal(solve({...m,...patch},v.images),null);
 for(const k of ['roomSource','room','variant','zone']){
  const v=cfg();v.photos[0][k]='A';v.photos[1][k]='B';
  assert.equal(candidates(v).length,0)
 }
 v.inf.connected=[0];assert.equal(candidates(v).length,0)
});
test('unrelated exposure fields cannot form a pair despite supplied matches',()=>{
 const v=cfg();v.images=[pic(320,200,1),pic(320,200,2)];assert.equal(create(v),null);
 v.walk={draw(){},fused:[]};const r=create(v);assert.equal(r.mode,'single');assert.deepEqual(r.ids,[0]);
 v.inf.edges=0;assert.equal(create(v),null)
});
test('360 requires explicit projection and a licensed source. The loop is closed',()=>{
 const v=cfg();v.photos=[{provider:'official',projection:'equirectangular'}];
 v.images=[pic(512,256)];v.inf.matches=[];v.inf.connected=[0];
 assert.equal(create(v),null);
 v.photos[0].provider='licensed';
 const r=create(v);assert.equal(r.mode,'sphere');assert.equal(r.span,360);
 const first=r.draw(ctx,0),a=ctx.frame,last=r.draw(ctx,1);
 assert.ok(Math.abs(last.yaw-first.yaw-2*Math.PI)<1e-7);
 assert.deepEqual(a,ctx.frame);
 r.draw(ctx,.5,{yaw:.6,pitch:.36});assert.notDeepEqual(a,ctx.frame);
 v.photos[0].projection='';assert.equal(create(v),null)
});
