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
function chain(order){
 const photos=order.map(()=>({room:'Suite',roomSource:'suite',zone:'bed'}));
 const matches=order.slice(1).map((b,i)=>({...match(),a:order[i],b}));
 return {images:order.map(()=>pic()),photos,inf:{anchor:order[1],connected:order,matches,edges:3}}
}
test('three real sectors in camera order, independent of file order, with reversible playback',()=>{
 const v=chain([2,0,1]);
 // A match recorded in the opposite direction must keep the same bearing.
 const m=v.inf.matches[0];
 [m.a,m.b]=[m.b,m.a];m.landmarks=m.landmarks.map(([x,y,u,v])=>[u,v,x,y]);
 const r=create(v);assert.equal(r.mode,'multi');assert.deepEqual(r.ids,[2,0,1]);
 assert.deepEqual(r.photos,r.ids.map(i=>v.photos[i]));
 assert.equal(r.metrics.links,2);assert.equal(r.metrics.matches,56);
 assert.ok(r.span>139&&r.duration>=12);
 assert.ok(r.metrics.visible.every(v=>v>.08));
 assert.ok(Math.abs(r.metrics.visible.reduce((x,y)=>x+y)-1)<1e-6);
 const p=r.draw(ctx,.5),image=ctx.frame;
 const q=r.draw(ctx,.5,{yaw:.15,pitch:.01});
 assert.equal(q.x,p.x);assert.equal(q.z,p.z);assert.notDeepEqual(ctx.frame,image);
 r.draw(ctx,1);r.draw(ctx,.5);assert.deepEqual(ctx.frame,image)
});
test('long chains cross the longitude wrap continuously and stay within six cameras',()=>{
 const v=chain([2,3,1,4,5,0,6]),r=create(v);
 assert.equal(r.mode,'multi');assert.equal(r.ids.length,6);assert.equal(new Set(r.ids).size,6);
 assert.ok(r.span>230&&r.span<360);
 let prev;
 for(let i=0;i<=80;i++){
  const p=r.draw(ctx,i/80);
  assert.ok(Object.values(p).every(Number.isFinite));
  assert.ok(p.tan>0&&p.tan<1)
  if(prev){
   assert.ok(p.yaw>=prev.yaw&&p.yaw-prev.yaw<.085);
   assert.ok(Math.hypot(p.x-prev.x,p.z-prev.z)<.02)
  }
  for(let i=3;i<ctx.frame.length;i+=4)assert.equal(ctx.frame[i],255);
  prev=p
 }
});
test('missing labels in the middle cannot bridge incompatible endpoints',()=>{
 for(const key of ['roomSource','room','variant','zone']){
  const v=chain([0,1,2]);v.photos[0][key]='west';v.photos[2][key]='east';delete v.photos[1][key];
  assert.equal(create(v).mode,'pair')
 }
});
test('mismatched loops, duplicates, an unrelated exposure or disconnected third view fall back',()=>{
 for(const issue of ['loop','dupe','outside','exposure','crop']){
  const v=chain([0,1,2]);
  if(issue==='loop')v.inf.matches.push({...match(.39),a:0,b:2});
  if(issue==='dupe')v.inf.matches[1].duplicate=true;
  if(issue==='outside')v.inf.connected=[0,1];
  if(issue==='exposure')v.images[2]=pic(320,200,2);
  if(issue==='crop')v.inf.matches[1].landmarks=match(.01).landmarks;
  const r=create(v);assert.equal(r.mode,'pair',issue);assert.equal(r.ids.length,2)
 }
});
test('local disparity contributes relative relief only where multiple samples agree',()=>{
 const v=chain([0,1,2]);
 const flat=create(v);assert.equal(flat.metrics.depthSamples,0);
 for(const edge of v.inf.matches)for(const p of edge.landmarks)p[2]+=p[0]>.69?.006:-.006;
 const b=create(v);assert.equal(b.mode,'multi');assert.ok(b.metrics.depthSamples>=6);
 flat.draw(ctx,.82);const before=ctx.frame;
 b.draw(ctx,.82);assert.notDeepEqual(ctx.frame,before)
});
function disparity(d=.25){
 const a=[];
 for(let i=0;i<7;i++)for(let j=0;j<5;j++){
  const z=2+((i+j)%3)*1.1,x=.2+.1*i,y=.2+.15*j;
  a.push([x,y,x-.65*d/z,y])
 }
 return a
}
test('upright rays recover near, middle and far surfaces and reject corrupted holdouts',()=>{
 const estimate=tracks=>SNRoute.triangulate(tracks,{a:.625,f:.65},.625);
 const tracks=disparity(),model=estimate(tracks);
 assert.equal(model.points.length,35);assert.equal(model.holdout,9);assert.ok(model.residual<.001);
 const [near,mid,far]=model.points;
 assert.ok(near.z<.8&&Math.abs(mid.z-1)<.01&&far.z>1.2);
 assert.equal(estimate(tracks.map((p,i)=>i%4?p:[p[0],p[1],.11,.89])),null);
 assert.equal(estimate(disparity(0)),null);
 assert.equal(estimate(tracks.slice(0,12)),null);
 assert.equal(estimate(match().landmarks),null)
});
test('stereo aids do not count as new sectors and are included in photo permissions',()=>{
 const v=cfg();v.inf.matches[0].landmarks=disparity();
 v.photos[0].provider='licensed';v.photos[1].provider='official';
 const r=create(v);
 assert.equal(r.mode,'stereo');assert.deepEqual(r.ids,[0]);assert.deepEqual(r.depthIds,[1]);
 assert.equal(r.photos[1],v.photos[1]);assert.ok(r.metrics.stereo[0].points>=20);
 v.inf.anchor=1;assert.deepEqual(create(v).depthIds,[0]);
 for(const k of ['room','roomSource','zone','variant']){
  const photos=[{[k]:'one'},{[k]:'two'}];assert.equal(create({...v,photos}),null)
 }
 v.inf.matches[0].duplicate=true;assert.equal(create(v),null)
});
test('lateral and forward steps reproject the scene independently of the playback clock',()=>{
 const r=create(cfg()),t=.5;
 const start=r.draw(ctx,t),pixels=ctx.frame;
 const moved=r.draw(ctx,t,{strafe:.12,advance:.13});
 assert.ok(Math.abs(moved.x-start.x-.12)<1e-8&&Math.abs(moved.z-start.z-.13)<1e-8);
 assert.notDeepEqual(ctx.frame,pixels);
 const turn=r.draw(ctx,t,{strafe:.12,advance:.13,yaw:.18});
 assert.equal(turn.x,moved.x);assert.equal(turn.z,moved.z);assert.ok(turn.yaw>moved.yaw);
 const bound=r.draw(ctx,t,{strafe:-8,advance:5});
 assert.ok(Math.hypot(bound.x-start.x,bound.z-start.z)<.34&&bound.tan>0);
 assert.deepEqual(r.draw(ctx,t),start);assert.deepEqual(ctx.frame,pixels)
});
test('the room picker ranks only verified output above a stereo or isolated photo',()=>{
 const strong={confidence:1},weak={confidence:0};
 const rank=SNRoute.rank;
 const stereo={mode:'stereo',ids:[0],depthIds:[1,2,3],span:74};
 const pair={mode:'pair',ids:[3,4],span:89};
 assert.ok(rank(stereo,weak)>rank(null,strong));
 assert.ok(rank(pair,weak)>rank(stereo,strong));
 assert.ok(rank({mode:'multi',ids:[2,0,1],span:86},weak)>rank(pair,strong))
});
test('foreground parallax cannot pull a supported background off the correct lens',()=>{
 const v=cfg(),m=v.inf.matches[0];
 m.landmarks.push(...match(.16).landmarks.slice(0,14));
 const e=solve(m,v.images);
 assert.equal(e.layer,true);assert.equal(e.count,28);
 assert.ok(Math.abs(e.R.angle-e.L.angle-.59)<.02);
 assert.equal(solve({...m,align:.58},v.images),null);
 assert.equal(create(v).mode,'pair');
 v.images=[pic(320,200,1),pic(320,200,2)];
 assert.equal(create(v),null)
});
test('a stereo detail stays separate from the panorama and respects room boundaries',()=>{
 const v=cfg();v.photos.push({room:'Twin'});v.images.push(pic());
 v.photos.forEach(p=>p.roomSource='https://hotel.example/twin');
 v.inf.connected.push(2);v.inf.matches.push({...match(),a:0,b:2,landmarks:disparity()});
 const r=create(v);assert.deepEqual(r.ids,[0,1]);assert.equal(r.mode,'pair');
 assert.equal(r.detail.id,2);assert.equal(r.detail.photos[0],v.photos[2]);
 assert.ok(r.detail.metrics.matches>=14);
 const pose=r.draw(ctx,.62),pixels=ctx.frame,detail=r.detail.draw(ctx,.5);
 assert.ok(Math.hypot(detail.x,detail.z)<.0001);assert.notDeepEqual(ctx.frame,pixels);
 assert.deepEqual(r.draw(ctx,.62),pose);assert.deepEqual(ctx.frame,pixels);
 v.photos[2].room='Other';assert.equal(create(v).detail,null);
 v.photos[2].room='Twin';v.inf.connected.pop();assert.equal(create(v).detail,null)
});
