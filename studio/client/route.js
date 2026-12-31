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
function solve(m,images){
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
 return {L,R,lo,hi,rise,mid:dy*.5,score,err:best.err,count:pts.length}
}
function candidates(v){
 return v.inf.matches.filter(m=>{
  const a=v.photos[m.a],b=v.photos[m.b];
  return a&&b&&v.inf.connected.includes(m.a)&&v.inf.connected.includes(m.b)&&
    ['room','variant','roomSource','zone'].every(k=>!(a[k]&&b[k]&&a[k]!==b[k]))
 }).map(m=>solve(m,v.images)).filter(Boolean).sort((a,b)=>b.score-a.score)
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
// Independent dense check, then a minimum-cost cut through the overlap.
// A single cut is fixed for the whole shot, so moving the camera cannot
// introduce a dissolve, double furniture or a time-varying exposure seam.
function cut(pair){
 const {L,R,rise,mid}=pair,w=126,h=152,span=L.hi-R.lo;
 const cost=new Float32Array(w*h),back=new Int8Array(w*h),errors=[];
 for(let i=0;i<w;i++){
  const angle=R.lo+(i+.5)*span/w,l=column(L,angle),r=column(R,angle);
  let pa,pb;
  for(let j=0;j<h;j++){
   const y=mid+((j+.5)*2/h-1)*rise;
   const a=at(L,l,y),b=at(R,r,y),error=diff(a,b);
   errors.push(error);
   cost[j*w+i]=Math.min(112,error)+(j?(diff(a,pa)+diff(b,pb))*.32:0)+
    1.7*Math.abs(2*i/w-1)+Math.max(0,9-Math.min(i,w-i))*5;
   pa=a;pb=b
  }
 }
 const typical=median(errors);
 if(typical>47||errors[Math.floor(errors.length*.30)]>22)return null;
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
 const path=[];
 for(let j=h-1;j>=0;j--){
  path[j]=R.lo+(col+.5)*span/w;col+=back[j*w+col]
 }
 return {error,typical,path}
}
function stitch(pair,images,opt){
 const {L,R,lo,hi,rise,mid}=pair;
 L.img=picture(images[L.id],opt,2112);R.img=picture(images[R.id],opt,2112);
 const seam=cut(pair);
 if(!seam)return null;
 const w=Math.min(3640,Math.ceil((hi-lo)*Math.max(L.f*L.img.w,R.f*R.img.w)*1.46));
 const h=Math.ceil(w*2*rise/(hi-lo)),p=new Uint32Array(w*h);
 const path=seam.path,edge=new Float32Array(h);
 for(let j=0;j<h;j++){
  const index=j/(h-1)*(path.length-1),k=Math.min(path.length-2,index|0);
  edge[j]=path[k]+(path[k+1]-path[k])*(index-k)
 }
 for(let i=0;i<w;i++){
  const angle=lo+i/(w-1)*(hi-lo),l=column(L,angle),r=column(R,angle);
  for(let j=0;j<h;j++){
   const t=clamp((angle-edge[j])/.018+.5,0,1),y=mid+(j/(h-1)*2-1)*rise;
   p[j*w+i]=t===0?at(L,l,y):t===1?at(R,r,y):mix(at(L,l,y),at(R,r,y),t*t*(3-2*t))
  }
 }
 return {w,h,p,lo,hi,rise,mid,ids:[L.id,R.id],metrics:{matches:pair.count,cut:seam.error,delta:seam.typical,rayError:pair.err}}
}
// Intersect rays with a room shell. A broad, smoothed estimate of the
// wall/floor contact determines the radius of each sector. Distances are
// expressed in camera heights and are never presented as measurements.
function shell(s){
 const count=96,rad=new Float32Array(count),full=!!s.full;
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
 const tan=full?Math.min(.83,ratio*.76):Math.min(.752,s.rise*ratio*.84,Math.tan(span*.367));
 const margin=Math.atan(tan)+.029,center=(s.hi+s.lo)*.5;
 const angle=full?s.lo+u*tau:s.lo+margin+(span-2*margin)*u;
 const yaw=full?angle+(look.yaw||0):clamp(angle+(look.yaw||0),s.lo+margin,s.hi-margin);
 const stride=u*pi*(full?14:4),fade=Math.sin(pi*u);
 const pitch=full?clamp(.06+.045*Math.sin(u*4*pi)+(look.pitch||0),-1.09,1.09):
  clamp(.008*Math.sin(pi*u*2)+(look.pitch||0),-s.rise*.064,s.rise*.064);
 // Start and finish at rest. The 360 loop returns to the exact same pose.
 const travel=full?.135*Math.sin(tau*u):.30*u;
 const side=full?.105*(1-Math.cos(tau*u)):.088*(2*u-1);
 const sway=.006*fade*Math.sin(stride),lift=.0032*fade*Math.sin(stride*2);
 const heading=full?s.lo:center;
 return {yaw,pitch,tan,x:Math.cos(heading)*(side+sway)+Math.sin(heading)*travel,
   y:lift,z:Math.cos(heading)*travel-Math.sin(heading)*(side+sway)}
}
// Project a ray from a translated eye into the *capture* coordinate frame.
// A world-space surface point is transformed into texture coordinates only
// after intersection. Near floor and ceiling move relative to distant walls.
function ray(s,c,u,v,out,idx){
 const dy=v*c.cp+c.sp,dz=c.cp-v*c.sp;
 const dx=dz*c.sy+u*c.cy,z=dz*c.cy-u*c.sy;
 const a=dx*dx+z*z,b=c.x*dx+c.z*z;
 let theta=Math.atan2(dx,z);
 const f=(theta-s.lo)/(s.hi-s.lo);
 const pos=clamp((s.full?f-Math.floor(f):f)*s.depth.length-.5,-.5,s.depth.length-.5);
 const l=Math.floor(pos),n=s.depth.length;
 const r=s.depth[l<0?s.full?n-1:0:l]*(1-pos+l)+s.depth[l+1>=n?s.full?0:n-1:l+1]*(pos-l);
 const wall=(Math.sqrt(Math.max(0,b*b+a*(r*r-c.x*c.x-c.z*c.z)))-b)/a;
 const floor=dy>0?(1-c.y)/dy:(-.95-c.y)/dy;
 const t=Math.min(wall,floor),px=c.x+t*dx,pz=c.z+t*z,py=c.y+t*dy;
 theta=Math.atan2(px,pz);
 const h=py/Math.sqrt(px*px+pz*pz);
 // Keep continuous (unwrapped) longitudes over the +/-pi meridian.
 theta+=tau*Math.round((c.yaw-theta)/tau);
 out[idx]=(s.full?theta/tau+.5:(theta-s.lo)/(s.hi-s.lo))*(s.full?s.w:s.w-1);
 out[idx+1]=s.full?(.5+Math.atan(h)/pi)*s.h:(.5+h/(2*s.rise))*(s.h-1)
}
function renderer(s){
 s.depth=shell(s);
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
function create(v,opt={}){
 const photo=v.photos[v.inf.anchor];
 if(!photo)return null;
 let s,mode;
 if(photo.projection==='equirectangular'&&photo.provider==='licensed'&&Math.abs(aspect(v.images[v.inf.anchor])-.5)<.001){
  s={...picture(v.images[v.inf.anchor],opt,4608),ids:[v.inf.anchor],full:true,lo:-pi,hi:pi};
  mode='sphere'
 }else{
  for(const pair of candidates(v).slice(0,3)){
   s=stitch(pair,v.images,opt);
   if(s){mode='pair';break}
  }
 }
 if(!s&&(!v.walk||v.inf.edges<2&&!v.inf.manual))return null;
 const ids=s?s.ids:[v.inf.anchor,...v.walk.fused],photos=ids.map(i=>v.photos[i]);
 const span=s?deg(s.hi-s.lo):0,duration=s?.full?24:s?Math.max(8,Math.round(span/13)):8;
 const draw=s?renderer(s):(ctx,t)=>v.walk.draw(ctx,t);
 mode=mode||'single';
 function stamp(ctx,hotel,room,review=true){
  const {width:w,height:h}=ctx.canvas,lic=mode==='sphere';
  ctx.save();
  const unit=w/1280,pad=30*unit,y=h-27*unit;
  ctx.fillStyle='#08171de3';
  const label=(lic?'360° 사진 · 시점 변환':mode==='pair'?'실제 사진 2장 · 추정 경로':'기준 사진 안에서 시점 추정')+(review?'  /  비공개 검토용':'');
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
 return {mode,draw,stamp,span,ids,photos,duration,metrics:s?.metrics}
}
host.SNRoute=Object.freeze({create,candidates,solve,camera});
})(typeof window!=='undefined'?window:globalThis);
