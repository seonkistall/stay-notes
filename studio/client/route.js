// Multi-camera image-based rendering. All geometry is relative. We never fill
// missing sectors with a synthetic room, or use a second, unregistered photo.
(function(host){
'use strict';
const pi=Math.PI,tau=pi*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const median=v=>v.sort((x,y)=>x-y)[v.length>>1];
const shape=x=>[x.naturalWidth||x.width,x.naturalHeight||x.height];
const aspect=x=>{const [w,h]=shape(x);return h/w};
const deg=a=>Math.round(a*180/pi);
const ease=t=>t<.15?t*t/.255:t>.85?1-(1-t)*(1-t)/.255:(t-.075)/.85;

// Determine two pinholes by minimizing angular and elevation residuals of
// corresponding 3D viewing rays. Bound the lens estimate, require useful new
// coverage on BOTH sides and do not allow a tiny crop to masquerade as a turn.
function solve(m,images,refit=true){
 if(!m.accepted||m.duplicate||m.landmarks?.length<10||!(m.align>=.57))return null;
 const a=aspect(images[m.a]),b=aspect(images[m.b]),pts=m.landmarks;
 if(!pts||!pts.every(p=>p.length===4&&p.every(x=>Number.isFinite(x)&&x>=0&&x<=1)))return null;
 let best;
 for(let i=0;i<=25;i++)for(let j=-5;j<=6;j++){
  const f=.38+i*.02,g=f*(1+j*.035);
  if(g<.36||g>.94)continue;
  const rays=pts.map(([x,y,u,v])=>[Math.atan((x-.5)/f)-Math.atan((u-.5)/g),
    (y-.5)*a/Math.hypot(f,x-.5)-(v-.5)*b/Math.hypot(g,u-.5)]);
  const yaw=median(rays.map(r=>r[0])),dy=median(rays.map(r=>r[1]));
  const res=rays.map(([x,y])=>Math.hypot(x-yaw,y-dy)).sort((x,y)=>x-y);
  const err=res.reduce((s,d)=>s+Math.min(d,.083),0)/rays.length+
    Math.abs(j)*.00044+Math.abs(f-.565)*.014;
  if(!best||err<best.err)best={f,g,yaw,dy,err,p80:res[Math.floor(res.length*.8)]};
 }
 // The bed can move considerably more than the wall. Different JPEG
 // decoders pick up different numbers of foreground features. If a single
 // lens fit fails, seek a dominant layer using the median angular shift.
 // Refit from scratch and apply the same ray, coverage and seam limits.
 if(refit&&best&&(best.err>.027||best.p80>.036)&&m.align>=.69&&pts.length>=22){
  const shifts=pts.map(([x,y,u,v])=>[Math.atan((x-.5)/.56)-Math.atan((u-.5)/.56),
   (y-.5)*a/Math.hypot(.56,x-.5)-(v-.5)*b/Math.hypot(.56,u-.5)]);
  const dx=median(shifts.map(r=>r[0])),dy=median(shifts.map(r=>r[1]));
  const core=pts.filter((_,i)=>Math.hypot(shifts[i][0]-dx,shifts[i][1]-dy)<.056);
  const range=k=>Math.max(...core.map(p=>p[k]))-Math.min(...core.map(p=>p[k]));
  if(core.length>=Math.max(16,.55*pts.length)&&core.length<pts.length&&
     Math.min(range(0),range(2))>.14&&Math.min(range(1),range(3))>.18&&
     core.some(p=>Math.max(p[1],p[3])>.56)&&core.filter(p=>Math.max(p[1],p[3])>.50).length>=2){
   const edge=solve({...m,landmarks:core},images,false);
   if(edge)return {...edge,layer:true}
  }
 }
 if(!best||best.err>.027||best.p80>.036||Math.abs(best.dy)>.11)return null;
 const {f,g,yaw,dy}=best;
 let L={id:m.a,f,a,angle:0,y:0},R={id:m.b,f:g,a:b,angle:yaw,y:dy};
 if(yaw<0)[L,R]=[R,L];
 for(const c of [L,R]){
  const half=Math.atan(.49/c.f);
  c.lo=c.angle-half;c.hi=c.angle+half;
  c.rise=c.a*.487/Math.hypot(.49,c.f)
 }
 const overlap=L.hi-R.lo,lo=L.lo,hi=R.hi;
 const rise=Math.min(L.rise,R.rise)-Math.abs(dy)*.5;
 if(Math.min(R.lo-L.lo,R.hi-L.hi)<.14||rise<.21||overlap<.23||hi-lo>2.74)return null;
 const score=Math.min(60,pts.length)*.005+Math.abs(yaw)*.62+overlap*.08-best.err*7;
 return {L,R,points:L.id===m.a?pts:pts.map(([x,y,u,v])=>[u,v,x,y]),lo,hi,rise,mid:dy*.5,score,err:best.err,count:pts.length}
}
function candidates(v){
 return v.inf.matches.filter(m=>{
  const a=v.photos[m.a],b=v.photos[m.b];
  return a&&b&&v.inf.connected.includes(m.a)&&v.inf.connected.includes(m.b)&&
    ['room','variant','roomSource','zone'].every(k=>!(a[k]&&b[k]&&a[k]!==b[k]))
 }).map(m=>solve(m,v.images)).filter(Boolean).sort((a,b)=>b.score-a.score)
}

// Share one lens per camera, even when adjacent pair estimates differ. Work in
// continuous longitudes. An accepted direct edge across a path is an independent
// loop-closure check, never another vote to append a repeated photo.
function constraint(edge,f,g){
 const {L,R,points}=edge;
 const rays=points.map(([x,y,u,v])=>[
  Math.atan((x-.5)/f)-Math.atan((u-.5)/g),
  (y-.5)*L.a/Math.hypot(f,x-.5)-(v-.5)*R.a/Math.hypot(g,u-.5)]);
 const yaw=median(rays.map(r=>r[0])),dy=median(rays.map(r=>r[1]));
 const err=rays.map(([x,y])=>Math.hypot(x-yaw,y-dy)).sort((a,b)=>a-b);
 return {yaw,dy,p80:err[Math.floor(.8*err.length)],loss:err.reduce((s,e)=>s+Math.min(.083,e),0)/err.length}
}
function coherent(v,ids){
 return ['room','variant','roomSource','zone'].every(k=>new Set(ids.map(id=>v.photos[id][k]).filter(Boolean)).size<=1)
}
function bundle(edges,all,v){
 const n=edges.length,base=[edges[0].L,...edges.map(e=>e.R)];
 // A chain of shared lenses is a small dynamic program. Fitting the centre
 // lens by local averaging can invalidate both ends of an otherwise good path.
 const levels=base.map((c,i)=>{
  const prior=i>0&&i<n?(c.f+edges[i].L.f)/2:c.f;
  return [...new Set([prior,c.f,edges[i]?.L.f,...Array.from({length:15},(_,k)=>.38+.04*k)].filter(Boolean))].sort((a,b)=>a-b)
 });
 let states=levels[0].map(f=>({loss:0,lenses:[f]}));
 for(let i=0;i<n;i++){
  const e=edges[i],next=[];
  for(const g of levels[i+1]){
   let best;
   for(const state of states){
    const f=state.lenses.at(-1);
    if(Math.abs(f-g)>.2)continue;
    const r=constraint(e,f,g),l=Math.atan(.49/f),h=Math.atan(.49/g);
    if(r.p80>.036||r.loss>.026||Math.abs(r.dy)>.11||
       r.yaw-Math.abs(l-h)<.13||l+h-r.yaw<.23)continue;
    const loss=state.loss+r.loss+.18*r.p80+.01*(Math.abs(f-e.L.f)+Math.abs(g-e.R.f))+.04*Math.abs(g-f);
    if(!best||loss<best.loss)best={loss,lenses:[...state.lenses,g]}
   }
   if(best)next.push(best)
  }
  if(!next.length)return null;
  states=next
 }
 const f=states.sort((a,b)=>a.loss-b.loss)[0].lenses;
 let angle=0,y=0,err=0,matches=0;
 const cams=[];
 for(let i=0;i<=n;i++){
  if(i){
   const e=edges[i-1],r=constraint(e,f[i-1],f[i]);
   if(r.p80>.036||r.loss>.026||Math.abs(r.dy)>.11)return null;
   angle+=r.yaw;y+=r.dy;err=Math.max(err,r.loss);matches+=e.count
  }
  const c=base[i],half=Math.atan(.49/f[i]),lo=angle-half,hi=angle+half;
  if(i&&Math.min(lo-cams[i-1].lo,hi-cams[i-1].hi,cams[i-1].hi-lo-.10)<.13)return null;
  cams.push({id:c.id,a:c.a,angle,y,lo,hi,f:f[i],rise:c.a*.487/Math.hypot(.49,f[i])})
 }
 const lo=cams[0].lo,hi=cams[n].hi,ids=cams.map(c=>c.id);
 if(hi-lo>tau-.05||!coherent(v,ids))return null;
 for(const e of all){
  const i=ids.indexOf(e.L.id),j=ids.indexOf(e.R.id);
  if(i<0||j<0||j===i+1)continue;
  const d=constraint(e,f[i],f[j]);
  if(Math.abs(cams[j].angle-cams[i].angle-d.yaw)>.075||Math.abs(cams[j].y-cams[i].y-d.dy)>.055)return null
 }
 const top=Math.max(...cams.map(c=>c.y-c.rise)),bottom=Math.min(...cams.map(c=>c.y+c.rise));
 if(bottom-top<.42)return null;
 return {cams,edges,hi,lo,mid:(bottom+top)/2,rise:(bottom-top)/2,err,count:matches,
  score:hi-lo+.12*n+.002*Math.min(100,matches)-err*6}
}
function chains(v,all=candidates(v)){
 const ranked=[],limit=6;
 let beam=all.slice(0,24).map(e=>[e]);
 for(let n=2;n<limit&&beam.length;n++){
  const next=[];
  for(const path of beam)for(const edge of all){
   if(edge.L.id!==path.at(-1).R.id||path.some(e=>e.L.id===edge.R.id))continue;
   const edges=path.concat(edge);
   next.push({edges,score:edges.reduce((s,e)=>s+e.score,0)})
  }
  beam=[];
  for(const item of next.sort((a,b)=>b.score-a.score).slice(0,16)){
   const plan=bundle(item.edges,all,v);
   if(plan){ranked.push(plan);beam.push(plan.edges)}
  }
 }
 return ranked.sort((a,b)=>b.score-a.score)
}

function picture(img,opt,n){
 const [x,y]=shape(img),scale=Math.min(1,n/x),w=Math.floor(x*scale),h=Math.floor(y*scale);
 if(img.data&&w===x&&h===y)return {w,h,p:new Uint32Array(img.data.buffer,img.data.byteOffset,w*h)};
 const c=opt.createCanvas?.(w,h)||host.document.createElement('canvas');
 c.width=w;c.height=h;
 try{
  const ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,w,h);
  return {w,h,p:new Uint32Array(ctx.getImageData(0,0,w,h).data.buffer)}
 }finally{c.width=c.height=1}
}
function mix(a,b,r){
 const f=r*256|0,g=256-f;
 return ((((a&0xff00ff)*g+(b&0xff00ff)*f)>>>8)&0xff00ff)|
  (((a>>>8&0xff00ff)*g+(b>>>8&0xff00ff)*f)&0xff00ff00)
}
function sample(s,x,y){
 const i=x|0,j=y|0,k=i+j*s.w,p=s.p;
 return mix(mix(p[k],p[k+1],x-i),mix(p[k+s.w],p[k+s.w+1],x-i),y-j)
}
function column(c,angle){
 const d=angle-c.angle;
 return {x:clamp((.5+Math.tan(d)*c.f)*c.img.w-.5,0,c.img.w-1.001),scale:c.f*c.img.w/Math.cos(d)}
}
function at(c,col,y){
 return sample(c.img,col.x,clamp(c.img.h*.5-.5+(y-c.y)*col.scale,0,c.img.h-1.001))
}
function diff(a,b){
 return Math.abs((a&255)-(b&255))*.26+Math.abs((a>>8&255)-(b>>8&255))*.56+Math.abs((a>>16&255)-(b>>16&255))*.18
}
// Estimate low-frequency lighting differences in neighbourhoods, not at
// individual pixels. Limit the correction per channel. Furniture edges still
// incur the full gradient cost, and raw overlap must pass an absolute check.
function lighting(left,right,w,h){
 const n=w*h,out=new Float32Array(n*3),integral=new Float64Array((w+1)*(h+1));
 for(let k=0;k<3;k++){
  for(let y=0;y<h;y++){
   let row=0;
   for(let x=0;x<w;x++){
    const i=x+y*w,p=x+1+y*(w+1);
    row+=clamp((right[i]>>8*k&255)-(left[i]>>8*k&255),-45,45);
    integral[p+w+1]=integral[p]+row
   }
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const a=Math.max(0,x-4),b=Math.min(w,x+5),c=Math.max(0,y-5),d=Math.min(h,y+6);
   const sum=integral[d*(w+1)+b]-integral[d*(w+1)+a]-integral[c*(w+1)+b]+integral[c*(w+1)+a];
   out[(x+w*y)*3+k]=clamp(sum/((b-a)*(d-c)),-27,27)
  }
 }
 return out
}
function correct(pixel,field,i,t){
 let out=pixel&0xff000000;
 for(let k=0;k<3;k++)out|=clamp(Math.round((pixel>>8*k&255)+field[i+k]*t),0,255)<<8*k;
 return out
}
// Independent dense check, then a minimum-cost cut through the overlap.
// A single cut is fixed for the whole shot, so moving the camera cannot
// introduce a dissolve, double furniture or a time-varying exposure seam.
function cut(pair){
 const {L,R,rise,mid}=pair,w=126,h=152,span=L.hi-R.lo;
 const left=new Uint32Array(w*h),right=new Uint32Array(w*h);
 const cost=new Float32Array(w*h),back=new Int8Array(w*h),errors=[];
 for(let i=0;i<w;i++){
  const angle=R.lo+(i+.5)*span/w,l=column(L,angle),r=column(R,angle);
  let pa,pb;
  for(let j=0;j<h;j++){
   const y=mid+((j+.5)*2/h-1)*rise;
   const a=at(L,l,y),b=at(R,r,y),error=diff(a,b);
   left[j*w+i]=a;right[j*w+i]=b;errors.push(error);
   cost[j*w+i]=Math.min(112,error)+(j?(diff(a,pa)+diff(b,pb))*.32:0)+
    1.7*Math.abs(2*i/w-1)+Math.max(0,9-Math.min(i,w-i))*5;
   pa=a;pb=b
  }
 }
 const typical=median(errors);
 if(typical>47||errors[Math.floor(errors.length*.30)]>30)return null;
 const field=lighting(left,right,w,h),adjusted=[];
 for(let i=0;i<left.length;i++){
  const error=diff(correct(left[i],field,3*i,.5),correct(right[i],field,3*i,-.5));
  cost[i]+=Math.min(112,error)-Math.min(112,diff(left[i],right[i]));
  adjusted.push(error)
 }
 if(median(adjusted)>42||adjusted[Math.floor(adjusted.length*.30)]>22)return null;
 for(let j=1;j<h;j++){
  for(let i=0;i<w;i++){
   const k=j*w+i;
   let step=0,low=cost[k-w];
   for(let d=-2;d<=2;d++)if(i+d>=0&&i+d<w){
    const v=cost[k-w+d]+Math.abs(d)*3;
    if(v<low){step=d;low=v}
   }
   cost[k]+=low;back[k]=step
  }
 }
 let col=0,end=(h-1)*w;
 for(let i=1;i<w;i++)if(cost[end+i]<cost[end+col])col=i;
 const error=cost[end+col]/h;
 if(error>24)return null;
 const path=[],balance=new Float32Array(h*3);
 for(let j=h-1;j>=0;j--){
  for(let k=0;k<3;k++)balance[j*3+k]=field[(j*w+col)*3+k];
  path[j]=R.lo+(col+.5)*span/w;col+=back[j*w+col]
 }
 return {error,typical,path,balance}
}
// Residual bearing disparity from corresponding landmarks constrains depth
// relative to a local wall. Model a small rightward baseline in camera-height
// units. Reject vertical drift, isolated points and unsupported extrapolation.
function relief(plan){
 const samples=[];
 for(const [i,e] of plan.edges.entries()){
  const l=plan.cams[i],r=plan.cams[i+1],pts=[];
  for(const [x,y,u,v] of e.points){
   const a=l.angle+Math.atan((x-.5)/l.f),b=r.angle+Math.atan((u-.5)/r.f);
   const h=l.y+(y-.5)*l.a/Math.hypot(l.f,x-.5),k=r.y+(v-.5)*r.a/Math.hypot(r.f,u-.5);
   if(Math.abs(a-b)<.039&&Math.abs(h-k)<.021)pts.push({a:(a+b)/2,y:(h+k)/2,d:a-b})
  }
  for(const p of pts){
   const near=pts.filter(q=>Math.abs(p.a-q.a)<.14&&Math.abs(p.y-q.y)<.12&&Math.abs(p.d-q.d)<.012);
   if(near.length<3)continue;
   const d=median(near.map(q=>q.d));
   if(Math.abs(d)>.0025)samples.push({...p,d:clamp(1/(.43+d/.21)-1/.43,-.48,.48)})
  }
 }
 return samples
}
// Triangulate matched rays from two upright cameras. No EXIF or measured
// baseline is assumed. The translation scale is arbitrary, so retain only
// relative depth and check reprojection with pairs excluded from the fit.
const dot=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2];
const cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
const unit=a=>{const d=Math.sqrt(dot(a,a));return d>1e-9?a.map(x=>x/d):null};
function triangulate(points,lens,aspectB){
 if(!Array.isArray(points)||points.length<16||!points.every(p=>p.length===4&&p.every(x=>Number.isFinite(x)&&x>=0&&x<=1)))return null;
 const {a,f}=lens;
 const first=points.map(([x,y])=>unit([x-.5,(y-.5)*a,f]));
 const second=points.map(([,,u,v])=>unit([u-.5,(v-.5)*aspectB,f]));
 const train=[],test=[];
 for(let i=0;i<first.length;i++)(i%4?train:test).push(i);
 const yaw0=median(train.map(i=>Math.atan2(first[i][0],first[i][2])-Math.atan2(second[i][0],second[i][2])));
 const pitch0=median(train.map(i=>Math.asin(first[i][1])-Math.asin(second[i][1])));
 function rays(yaw,pitch){
  const c=Math.cos(yaw),s=Math.sin(yaw),u=Math.cos(pitch),v=Math.sin(pitch);
  return first.map((p,i)=>{
   const [x,y,z]=second[i],t=z*u-y*v;
   const q=[x*c+t*s,y*u+z*v,t*c-x*s],n=cross(p,q);
   return {p,q,n,d:dot(n,n),cos:dot(p,q)}
  })
 }
 // A pure pan or a level crop provides no trustworthy baseline.
 const init=rays(yaw0,pitch0);
 if(median(train.map(i=>init[i].d))<.009**2)return null;
 function intersect(r,T){
  if(r.d<.014**2||r.d>.40**2)return null;
  const x=dot(r.p,T),y=dot(r.q,T);
  const t=(x-r.cos*y)/r.d,k=(r.cos*x-y)/r.d;
  if(t<1.4||k<1.4||t>45||k>45)return null;
  const err=Math.abs(dot(r.n,T))/(Math.sqrt(r.d)*Math.min(t,k));
  return {err,t}
 }
 let best;
 function fit(yaw,pitch){
  const r=rays(yaw,pitch);
  // A translation lies in every epipolar plane. Use well separated
  // observations to obtain candidate intersections of those planes.
  for(let k=0;k<train.length;k++){
   const i=train[k],j=train[(k+1+Math.floor(train.length*.42))%train.length];
   const dir=unit(cross(r[i].n,r[j].n));
   if(!dir)continue;
   const T=dot(dir,r[i].p)-r[i].cos*dot(dir,r[i].q)<0?dir.map(x=>-x):dir;
   let loss=0,valid=0;
   for(const id of train){
    const point=intersect(r[id],T),e=point?.err??1;
    if(e<.016)valid++;
    loss+=Math.min(.030,e);
   }
   if(valid/train.length<.70)continue;
   loss=loss/train.length+.014*Math.hypot(yaw-yaw0,pitch-pitch0);
   if(!best||loss<best.loss)best={T,r,loss,yaw,pitch}
  }
 }
 for(let k=-3;k<=3;k++)for(let j=-2;j<=2;j++)fit(yaw0+k*.06,pitch0+j*.05);
 if(!best)return null;
 for(const step of [.025,.012,.006]){
  const {yaw,pitch}=best;
  for(const a of [-step,0,step])for(const b of [-step,0,step])fit(yaw+a,pitch+b)
 }
 const {T,r}=best,depths=r.map(v=>intersect(v,T));
 const valid=i=>depths[i]?.err<.016;
 if(test.filter(valid).length<.65*test.length||best.loss>.015)return null;
 const selected=depths.flatMap((p,i)=>valid(i)?[{x:points[i][0],y:points[i][1],z:p.t*r[i].p[2],err:p.err}]:[]);
 if(selected.length<13)return null;
 const xs=selected.map(p=>p.x),ys=selected.map(p=>p.y);
 if(Math.max(...xs)-Math.min(...xs)<.22||Math.max(...ys)-Math.min(...ys)<.17)return null;
 const sorted=selected.map(p=>p.z).sort((a,b)=>a-b),mid=sorted[sorted.length>>1];
 const spread=sorted[Math.floor(sorted.length*.8)]/sorted[Math.floor(sorted.length*.2)];
 if(spread<1.065||spread>2.5)return null;
 return {points:selected.map(p=>({...p,z:clamp(p.z/mid,.66,1.34)})),
   residual:median(selected.map(p=>p.err)),holdout:test.filter(valid).length}
}
// These cameras do not extend the panorama. They can constrain the relief of
// existing sectors, and must be covered by the same credit and export checks.
// When a seam selects another photograph, do not re-use a hidden patch's
// depth blindly. Find the same textured detail on the visible surface.
function locate(cam,atlas,a,y){
 const {w,h,lo,hi,rise,mid}=atlas;
 const sx=(w-1)/(hi-lo),sy=(h-1)/(2*rise);
 const cx=(a-lo)*sx,cy=(.5+(y-mid)/(2*rise))*(h-1);
 const pixels=[],values=[];
 const luma=c=>(c&255)*.28+(c>>8&255)*.56+(c>>16&255)*.16;
 let sa=0,aa=0;
 for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
  const v=at(cam,column(cam,a+i*.005),y+j*.005),b=luma(v);
  pixels.push(v);values.push(b);sa+=b;aa+=b*b
 }
 const n=values.length,norm=n*aa-sa*sa;
 if(norm<n*n*81)return null;
 let best,runner=-1;
 for(let j=-9;j<=9;j++)for(let i=-9;i<=9;i++){
  const x=cx+i*.004*sx,z=cy+j*.004*sy;
  if(x<.016*sx||z<.016*sy||x>=w-2-.016*sx||z>=h-2-.016*sy)continue;
  let sb=0,bb=0,ab=0,delta=0,k=0;
  for(let v=-3;v<=3;v++)for(let u=-3;u<=3;u++,k++){
   const p=sample(atlas,x+u*.005*sx,z+v*.005*sy),l=luma(p);
   sb+=l;bb+=l*l;ab+=values[k]*l;delta+=diff(pixels[k],p)
  }
  const corr=(n*ab-sa*sb)/Math.sqrt(Math.max(1,norm*(n*bb-sb*sb)));
  if(corr<.69||delta/n>38||n*bb-sb*sb<n*n*64)continue;
  const score=corr-.003*delta/n-.0007*(i*i+j*j);
  if(!best||score>best.score){
   if(best&&Math.hypot(i-best.i,j-best.j)>=5)runner=Math.max(runner,best.score);
   best={a:a+i*.004,y:y+j*.004,score,i,j}
  }else if(Math.hypot(i-best.i,j-best.j)>=5)runner=Math.max(runner,score)
 }
 return best&&best.score>.62&&best.score-runner>.018?best:null
}
function stereo(plan,v,seams,atlas){
 const ids=plan.cams.map(c=>c.id),extra=[],points=[],observations=[];
 const options=v.inf.matches.filter(m=>m.accepted&&!m.duplicate&&m.align>=.69&&
  m.landmarks?.length>=16&&v.inf.connected.includes(m.a)&&v.inf.connected.includes(m.b)&&
  (ids.includes(m.a)||ids.includes(m.b))).sort((a,b)=>b.landmarks.length-a.landmarks.length);
 for(const m of options.slice(0,12)){
  const reverse=!ids.includes(m.a),i=ids.indexOf(reverse?m.b:m.a),cam=plan.cams[i],id=reverse?m.a:m.b;
  const aux=!ids.includes(id);
  if(!v.images[id]||extra.includes(id)||!coherent(v,[...ids,...extra,id])||aux&&extra.length>=3)continue;
  const tracks=reverse?m.landmarks.map(([x,y,u,v])=>[u,v,x,y]):m.landmarks;
  const model=triangulate(tracks,cam,aspect(v.images[id]));
  if(!model)continue;
  const local=[];
  for(const p of model.points){
   const a=cam.angle+Math.atan((p.x-.5)/cam.f);
   const y=cam.y+(p.y-.5)*cam.a/Math.hypot(cam.f,p.x-.5);
   if(Math.abs(y-plan.mid)>=plan.rise||a<plan.lo||a>plan.hi)continue;
   const j=Math.round((.5+(y-plan.mid)/(2*plan.rise))*((seams[0]?.path.length||1)-1));
   // Restrict depth to this camera's sector or the mutually visible strip.
   const left=seams[i-1]?.path[j]??plan.lo,right=seams[i]?.path[j]??plan.hi;
   const distance=Math.max(0,left-a,a-right);
   const hit=distance>0?locate(cam,atlas,a,y):{a,y};
   if(!hit)continue;
   local.push({a:hit.a,y:hit.y,d:clamp((p.z-1)*1.7,-.44,.44),
    confidence:(1-p.err/.022)*(distance>0?.68:1)})
  }
  if(local.length<5||local.filter(p=>Math.abs(p.d)>.025).length<3)continue;
  points.push(...local);
  if(aux)extra.push(id);
  observations.push({from:cam.id,to:id,points:local.length,holdout:model.holdout,error:model.residual})
 }
 return {extra,points,observations}
}
function stitch(plan,v,opt,cache){
 const images=v.images;
 const {lo,hi,rise,mid}=plan;
 const cams=plan.cams.map(c=>{
  if(!cache.has(c.id))cache.set(c.id,picture(images[c.id],opt,2048));
  return {...c,img:cache.get(c.id)}
 });
 const seams=[];
 for(let i=1;i<cams.length;i++){
  const seam=cut({L:cams[i-1],R:cams[i],rise,mid});
  if(!seam)return null;
  seams.push(seam)
 }
 // Never count a camera hidden behind another seam. Require a contiguous
 // sector from every source through the full height of the projection.
 const visible=cams.map(()=>cams.length===1?1:0);
 for(let j=0;seams.length&&j<seams[0].path.length;j++){
  let prev=lo;
  for(let i=0;i<cams.length;i++){
   const x=seams[i]?.path[j]??hi;
   if(x-prev<.085)return null;
   visible[i]+=(x-prev)/(hi-lo)/seams[0].path.length;prev=x
  }
 }
 if(visible.some(v=>v<.045))return null;
 const w=Math.min(4640,Math.ceil((hi-lo)*Math.max(...cams.map(c=>c.f*c.img.w))*1.46));
 const h=Math.min(2000,Math.ceil(w*2*rise/(hi-lo))),p=new Uint32Array(w*h);
 const boundaries=seams.map(({path,balance})=>{
  const edge=new Float32Array(h),color=new Float32Array(h*3);
  for(let j=0;j<h;j++){
   const index=j/(h-1)*(path.length-1),k=Math.min(path.length-2,index|0);
   for(let t=0;t<3;t++)color[3*j+t]=balance[3*k+t]*(1-index+k)+balance[3*k+3+t]*(index-k);
   edge[j]=path[k]+(path[k+1]-path[k])*(index-k)
  }
  return {edge,color}
 });
 for(let i=0;i<w;i++){
  const angle=lo+i/(w-1)*(hi-lo),cols=cams.map(c=>column(c,angle));
  for(let j=0;j<h;j++){
   let k=0;
   while(k<seams.length&&angle>boundaries[k].edge[j]+.009)k++;
   const y=mid+(j/(h-1)*2-1)*rise;
   let a=at(cams[k],cols[k],y);
   if(k){
    const d=angle-boundaries[k-1].edge[j];
    if(d<.105)a=correct(a,boundaries[k-1].color,j*3,-.5*(1-d/.105)**2)
   }
   if(k===seams.length){p[j*w+i]=a;continue}
   const {edge,color}=boundaries[k],d=angle-edge[j];
   if(d>-.105)a=correct(a,color,j*3,.5*(1+Math.min(0,d)/.105)**2);
   if(d<=-.009){p[j*w+i]=a;continue}
   const t=clamp(d/.018+.5,0,1);
   const b=correct(at(cams[k+1],cols[k+1],y),color,j*3,-.5*(1-Math.max(0,d)/.105)**2);
   p[j*w+i]=mix(a,b,t*t*(3-2*t))
  }
 }
 const more=stereo({cams,lo,hi,rise,mid},v,seams,{p,w,h,lo,hi,rise,mid});
 const samples=relief(plan).concat(more.points);
 return {w,h,p,lo,hi,rise,mid,ids:cams.map(c=>c.id),samples,depthIds:more.extra,
  metrics:{stereo:more.observations,matches:plan.count,links:seams.length,visible,depthSamples:samples.length,
   cut:Math.max(0,...seams.map(s=>s.error)),delta:Math.max(0,...seams.map(s=>s.typical)),rayError:plan.err}}
}
function surface(s){
 const w=s.depth.length,h=40,grid=new Float32Array(w*h),weight=new Float32Array(w*h);
 for(const p of s.samples||[]){
  const x=(p.a-s.lo)*(w-1)/(s.hi-s.lo),y=((p.y-s.mid)/(2*s.rise)+.5)*(h-1);
  const rx=.19*(w-1)/(s.hi-s.lo),ry=.16*(h-1)/(2*s.rise);
  for(let j=Math.max(0,Math.ceil(y-ry));j<=Math.min(h-1,y+ry);j++)
   for(let i=Math.max(0,Math.ceil(x-rx));i<=Math.min(w-1,x+rx);i++){
    const r=Math.max(0,1-((i-x)/rx)**2-((j-y)/ry)**2)**2*(p.confidence??1);
    grid[j*w+i]+=r*p.d;weight[j*w+i]+=r
   }
 }
 for(let i=0;i<grid.length;i++)grid[i]/=weight[i]+1.5;
 return (u,v)=>{
  const x=clamp(u*(w-1),0,w-1.001),y=clamp((.5+v/(2*s.rise))*(h-1),0,h-1.001);
  const i=x|0,j=y|0,k=i+j*w;
  return (grid[k]*(1-x+i)+grid[k+1]*(x-i))*(1-y+j)+(grid[k+w]*(1-x+i)+grid[k+w+1]*(x-i))*(y-j)
 }
}
// Intersect rays with a room shell. A broad, smoothed estimate of the
// wall/floor contact determines the radius of each sector. Distances are
// expressed in camera heights and are never presented as measurements.
function shell(s){
 const count=s.ids.length>2?160:96,rad=new Float32Array(count),full=!!s.full;
 for(let i=0;i<count;i++){
  let weight=0,total=0;
  for(let k=0;k<7;k++){
   const x=Math.floor((i+(k+.5)/7)/count*(s.w-1));
   let best=0,hit=.43;
   for(let j=0;j<32;j++){
    const slope=.22+.014*j;
    const y=Math.round((full?.5+Math.atan(slope)/pi:.5+slope/(2*s.rise))*s.h);
    if(y>=s.h-4)break;
    const edge=diff(s.p[(y+3)*s.w+x],s.p[(y-3)*s.w+x])*(1-Math.abs(.43-slope));
    if(edge>best){best=edge;hit=slope}
   }
   if(best>17){const w=Math.min(best,60);total+=hit*w;weight+=w}
  }
  rad[i]=1/((total+.43*150)/(weight+150))
 }
 for(let n=0;n<5;n++){
  const a=rad.slice();
  for(let i=0;i<count;i++){
   const left=i?i-1:full?count-1:0,right=i<count-1?i+1:full?0:i;
   rad[i]=(a[left]+a[i]*2+a[right])*.25
  }
 }
 return rad
}
function camera(s,t,ratio,look={}){
 const full=!!s.full,u=ease(clamp(t,0,1)),span=s.hi-s.lo;
 const tan=full?Math.min(.83,ratio*.76):Math.min(.752,s.rise*ratio*.84,Math.tan(Math.min(1,span*.367)));
 // Reserve room at the start for the first lateral step. Clipping the
 // initial yaw against a moving boundary can briefly reverse the pan.
 const margin=Math.min(span*.47,Math.atan(tan)+.025+Math.atan(.10/(s.safeRadius||1.25))),center=(s.hi+s.lo)*.5;
 const angle=full?s.lo+u*tau:s.lo+margin+(span-2*margin)*u;
 let yaw=full?angle+(look.yaw||0):clamp(angle+(look.yaw||0),s.lo+margin,s.hi-margin);
 const multi=!full&&s.ids?.length>2;
 const stride=u*pi*(full?14:multi?Math.min(12,2*s.ids.length):4),fade=Math.sin(pi*u);
 const pitch=full?clamp(.06+.045*Math.sin(u*4*pi)+(look.pitch||0),-1.09,1.09):
  clamp(.008*Math.sin(pi*u*2)+(look.pitch||0),-s.rise*.064,s.rise*.064);
 // Start and finish at rest. The 360 loop returns to the exact same pose.
 let travel=full?.135*Math.sin(tau*u):.30*u;
 let side=full?.105*(1-Math.cos(tau*u)):.088*(2*u-1);
 // Integrate the changing heading along an arc, independent of the gaze
 // offset. Manual inspection must never teleport the viewer to another pose.
 if(multi){
  const turn=clamp(span-2*margin,.08,2.5),phase=(u-.5)*turn;
  const length=Math.min(.5,.28+.035*s.ids.length);
  travel=length*(Math.sin(phase)+Math.sin(turn/2))/turn;
  side=.095*(2*u-1)+length*(Math.cos(turn/2)-Math.cos(phase))/turn
 }
 if(s.still)side=travel=0;
 const sway=.006*fade*Math.sin(stride),lift=.0032*fade*Math.sin(stride*2);
 const heading=full?s.lo:center;
 // Offsets are expressed in the capture's horizontal frame. They are
 // independent of playback time, and looking around never moves the eye.
 const dx=full?0:clamp(Number(look.strafe)||0,-.235,.235);
 const dz=full?0:clamp(Number(look.advance)||0,-.18,.235);
 const x=Math.cos(heading)*(side+sway)+Math.sin(heading)*travel+dx;
 const z=Math.cos(heading)*travel-Math.sin(heading)*(side+sway)+dz;
 let fov=tan;
 if(!full){
  // Constrain view rays to the captured envelope even from a side step.
  const near=s.safeRadius||1.25;
  const bearing=theta=>theta+Math.atan2(z*Math.sin(theta)-x*Math.cos(theta),near-x*Math.sin(theta)-z*Math.cos(theta));
  const lo=Math.max(s.lo,bearing(s.lo)),hi=Math.min(s.hi,bearing(s.hi));
  const backward=Math.max(0,-Math.cos(yaw)*z-Math.sin(yaw)*x)+Math.abs(x*Math.cos(yaw)-z*Math.sin(yaw))*.55;
  const height=Math.atan(s.rise*Math.max(.5,1-backward/near))-Math.abs(pitch)-.01;
  fov=Math.min(tan,Math.tan(Math.min(.9,(hi-lo)*.46)),Math.tan(height)*ratio);
  const safe=Math.atan(fov)+.012;
  yaw=clamp(yaw,lo+safe,hi-safe)
 }
 return {yaw,pitch,tan:fov,x,y:lift,z}
}
// Project a ray from a translated eye into the *capture* coordinate frame.
// A world-space surface point is transformed into texture coordinates only
// after intersection. Near floor and ceiling move relative to distant walls.
// Solve the radius at the world-space hit, not just along the eye ray.
// A translated eye otherwise makes depth details slide across the wall.
function radius(s,angle,height){
 const f=(angle-s.lo)/(s.hi-s.lo),n=s.depth.length;
 const pos=clamp((s.full?f-Math.floor(f):f)*n-.5,-.5,n-.5);
 const l=Math.floor(pos);
 let r=s.depth[l<0?s.full?n-1:0:l]*(1-pos+l)+s.depth[l+1>=n?s.full?0:n-1:l+1]*(pos-l);
 if(s.offset)r+=s.offset(f,height);
 return Math.max(1.15,r)
}
function ray(s,c,u,v,out,idx){
 const dy=v*c.cp+c.sp,dz=c.cp-v*c.sp;
 const dx=dz*c.sy+u*c.cy,z=dz*c.cy-u*c.sy;
 const a=dx*dx+z*z,b=c.x*dx+c.z*z,station=c.x*c.x+c.z*c.z;
 const floor=dy>0?(1-c.y)/dy:dy<0?(-.95-c.y)/dy:Infinity;
 let theta=Math.atan2(dx,z),h=dy/Math.sqrt(a);
 theta+=tau*Math.round((c.yaw-theta)/tau);
 let r=radius(s,theta,h);
 const steps=s.full||station<.000001?1:3;
 for(let step=0;step<steps;step++){
  const wall=(Math.sqrt(Math.max(0,b*b+a*(r*r-station)))-b)/a;
  const t=Math.min(wall,floor),px=c.x+t*dx,pz=c.z+t*z,py=c.y+t*dy;
  theta=Math.atan2(px,pz);
  theta+=tau*Math.round((c.yaw-theta)/tau);
  h=py/Math.sqrt(px*px+pz*pz);
  if(step+1===steps)break;
  const next=radius(s,theta,h);
  if(Math.abs(next-r)<.002)break;
  r+=.76*(next-r)
 }
 out[idx]=(s.full?theta/tau+.5:(theta-s.lo)/(s.hi-s.lo))*(s.full?s.w:s.w-1);
 out[idx+1]=s.full?(.5+Math.atan(h)/pi)*s.h:(.5+h/(2*s.rise))*(s.h-1)
}
function renderer(s){
 s.depth=shell(s);
 s.safeRadius=Math.max(1.15,Math.min(...s.depth)-.48);
 if(s.samples?.length)s.offset=surface(s);
 const buffers=new WeakMap();
 return (ctx,t,look)=>{
  const {width:w,height:h}=ctx.canvas;
  const c=camera(s,t,w/h,look);
  c.sy=Math.sin(c.yaw);c.cy=Math.cos(c.yaw);c.sp=Math.sin(c.pitch);c.cp=Math.cos(c.pitch);
  // Perspective is evaluated on a fine angular grid. The unwrapped source
  // coordinates between neighbouring intersections have sub-pixel curvature.
  const step=Math.max(3,Math.min(12,Math.floor(w/134))),cols=Math.ceil(w/step)+1;
  let b=buffers.get(ctx);
  if(!b||b.w!==w||b.h!==h){
   const frame=ctx.createImageData(w,h);
   b={frame,w,h,dst:new Uint32Array(frame.data.buffer),top:new Float64Array(cols*2),bottom:new Float64Array(cols*2)};
   buffers.set(ctx,b)
  }
  let {top,bottom,dst}=b;
  const scale=2*c.tan/w,sw=s.w,maxX=sw-1.001,maxY=s.h-1.001;
  const node=(line,y)=>{
   for(let i=0;i<cols;i++)ray(s,c,(i*step+.5-w*.5)*scale,(y+.5-h*.5)*scale,line,i*2)
  };
  node(top,0);
  for(let j=0;j<h;j+=step){
   node(bottom,j+step);
   for(let y=j;y<Math.min(j+step,h);y++){
    const f=(y-j)/step,q=1-f;
    let rx=top[0]*q+bottom[0]*f,ry=top[1]*q+bottom[1]*f;
    for(let i=0,k=2;i<w;i+=step,k+=2){
     let x0=rx,y0=ry;
     rx=top[k]*q+bottom[k]*f;ry=top[k+1]*q+bottom[k+1]*f;
     const sx=(rx-x0)/step,sy=(ry-y0)/step;
     for(let x=i;x<Math.min(i+step,w);x++,x0+=sx,y0+=sy){
      const px=s.full?x0-Math.floor(x0/sw)*sw:x0;
      dst[y*w+x]=sample(s,Math.max(0,Math.min(maxX,px)),Math.max(0,Math.min(maxY,y0)))
     }
    }
   }
   [top,bottom]=[bottom,top]
  }
  ctx.putImageData(b.frame,0,0);
  return c
 }
}
// With good stereo but no new azimuth, keep a single colour camera. The
// supporting image affects depth only and never appears as an extra sector.
function stationary(v,opt,cache){
 const id=v.inf.anchor,i=v.images[id];
 if(!i||!v.inf.matches.some(m=>m.accepted&&!m.duplicate&&(m.a===id||m.b===id)&&m.landmarks?.length>=16&&m.align>=.69))return null;
 const f=.65,a=aspect(i),half=Math.atan(.49/f),rise=a*.487/Math.hypot(.49,f);
 if(rise<.20||rise>1.1)return null;
 const c={id,f,a,angle:0,y:0,lo:-half,hi:half,rise};
 const plan={cams:[c],edges:[],lo:-half,hi:half,rise,mid:0,count:0,err:0};
 const s=stitch(plan,v,opt,cache);
 if(!s?.depthIds.length)return null;
 s.metrics.matches=s.metrics.stereo.reduce((v,m)=>v+m.points,0);
 return s
}
// A close-up may have reliable depth despite lying behind a seam. Open
// it at its own optical centre. A jump between stations is never treated
// as a continuous path and does not contribute frames to the movie.
function detailView(v,s,opt,cache){
 const links=v.inf.matches.filter(m=>m.accepted&&!m.duplicate&&m.align>=.75&&
  m.landmarks?.length>=22&&s.ids.includes(m.a)!==s.ids.includes(m.b))
  .sort((a,b)=>b.landmarks.length-a.landmarks.length);
 for(const m of links.slice(0,3)){
  const id=s.ids.includes(m.a)?m.b:m.a,photo=v.photos[id],ref=v.photos[s.ids[0]];
  if(!photo?.room||!ref.roomSource||photo.roomSource!==ref.roomSource||photo.room!==ref.room||
     !v.inf.connected.includes(id)||!coherent(v,[...s.ids,id]))continue;
  const isolated={...v,inf:{...v.inf,anchor:id,matches:[m]}};
  const local=stationary(isolated,opt,cache);
  if(!local||local.metrics.matches<14)continue;
  local.still=true;
  return {id,span:deg(local.hi-local.lo),photos:[photo,...local.depthIds.map(i=>v.photos[i])],
   metrics:local.metrics,draw:renderer(local)}
 }
 return null
}
function create(v,opt={}){
 const photo=v.photos[v.inf.anchor];
 if(!photo)return null;
 let s,mode,detail=null;
 if(photo.projection==='equirectangular'&&photo.provider==='licensed'&&Math.abs(aspect(v.images[v.inf.anchor])-.5)<.001){
  s={...picture(v.images[v.inf.anchor],opt,4608),ids:[v.inf.anchor],full:true,lo:-pi,hi:pi};
  mode='sphere'
 }else{
  const pairs=candidates(v),cache=new Map();
  const plans=chains(v,pairs).slice(0,5).concat(pairs.slice(0,3).map(e=>({...e,cams:[e.L,e.R],edges:[e]})));
  for(const plan of plans){
   s=stitch(plan,v,opt,cache);
   if(s){mode=s.ids.length>2?'multi':'pair';break}
  }
  if(!s){s=stationary(v,opt,cache);if(s)mode='stereo'}
  if(s&&s.ids.length>=2)detail=detailView(v,s,opt,cache);
  cache.clear()
 }
 if(!s&&(!v.walk||v.inf.edges<2&&!v.inf.manual))return null;
 const ids=s?s.ids:[v.inf.anchor,...v.walk.fused],depthIds=s?.depthIds||[];
 const photos=ids.concat(depthIds).map(i=>v.photos[i]);
 const span=s?deg(s.hi-s.lo):0,duration=s?.full?24:s?Math.max(8,Math.round(span/13),mode==='multi'?4*ids.length:0):8;
 const draw=s?renderer(s):(ctx,t)=>v.walk.draw(ctx,t);
 mode=mode||'single';
 function stamp(ctx,hotel,room,review=true){
  const {width:w,height:h}=ctx.canvas,lic=mode==='sphere';
  ctx.save();
  const unit=w/1280,pad=30*unit,y=h-27*unit;
  ctx.fillStyle='#08171de3';
  const label=(lic?'360° 사진 · 시점 변환':mode==='stereo'?'한 시점 · 사진 '+photos.length+'장으로 깊이 추정':s?'실제 사진 '+ids.length+'장 · 추정 경로':'기준 사진 안에서 시점 추정')+(review?'  /  비공개 검토용':'');
  ctx.font='500 '+18*unit+'px "Noto Sans CJK KR", sans-serif';
  const width=Math.min(w-pad*2,ctx.measureText(label).width+28*unit);
  ctx.fillRect(pad,y-30*unit,width,39*unit);
  ctx.fillStyle='#ffffff';ctx.fillText(label,pad+14*unit,y-4*unit,width-26*unit);
  if(lic){
   ctx.fillStyle='#051217e6';ctx.fillRect(0,0,w,54*unit);
   ctx.font='500 '+15*unit+'px "Noto Sans CJK KR", sans-serif';ctx.fillStyle='#fff';
   ctx.fillText((photo.credit||'')+'   ·   '+(photo.license||''),pad,21*unit,w-pad*2);
   ctx.fillText((photo.roomSource||'')+'  ·  시점 변환',pad,43*unit,w-pad*2)
  }
  ctx.restore()
 }
 return {mode,draw,stamp,span,ids,depthIds,detail,photos,duration,metrics:s?.metrics}
}
// Rank the route that actually survived seam checks. A promising chain
// of pairwise matches may still collapse to a single colour image.
function rank(route,inf){
 const tier={sphere:4,multi:3,pair:2,stereo:1}[route?.mode]||0;
 if(!tier)return Math.min(1,inf.confidence||0);
 return tier*10+Math.min(6,route?.ids?.length||0)*.4+Math.min(360,route?.span||0)/360+
  Math.min(1,inf.confidence||0)+Math.min(3,route?.depthIds?.length||0)*.1
}
host.SNRoute=Object.freeze({create,candidates,chains,solve,camera,triangulate,rank});
})(typeof window!=='undefined'?window:globalThis);
