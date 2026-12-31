/* Stay Notes | bounded, local analysis of same-room views. Coordinates are fractions
   of image width/height, measured from top left. This estimates visible surfaces,
   not floor dimensions, inaccessible faces, doorways, or a route between rooms. */
;((global)=>{
'use strict';
const limit=12, clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const round=n=>Math.round(n*1e5)/1e5;
const norm=v=>{let n=0;for(const x of v)n+=x*x;n=Math.sqrt(n)||1;for(let i=0;i<v.length;i++)v[i]/=n;return v};

// Filter in image coordinates, independent of browser or GPU resampling defaults.
function thumbnail({width:w,height:h,data},side=480){
 const scale=side/Math.max(w,h),W=Math.round(w*scale),H=Math.round(h*scale);
 if(!data||data.length!==4*w*h||Math.min(W,H)<32||side>480)throw Error('일반 객실 사진을 선택하세요.');
 const out=new Uint8ClampedArray(4*W*H),dx=w/W,dy=h/H;
 for(let y=0,k=0;y<H;y++){
  const t=y*dy,b=Math.min(h,(y+1)*dy);
  for(let x=0;x<W;x++,k+=4){
   const l=x*dx,r=Math.min(w,(x+1)*dx);let a=0,c=0,d=0,f=0;
   for(let j=Math.floor(t);j<b;j++){
    const h0=Math.min(j+1,b)-Math.max(j,t);
    for(let i=Math.floor(l);i<r;i++){
     const weight=(Math.min(i+1,r)-Math.max(i,l))*h0,idx=(j*w+i)*4;
     a+=weight*data[idx];c+=weight*data[idx+1];d+=weight*data[idx+2];f+=weight*data[idx+3];
    }
   }
   const z=1/(dx*dy);out[k]=a*z;out[k+1]=c*z;out[k+2]=d*z;out[k+3]=f*z
  }
 }
 return {width:W,height:H,data:out}
}
function luminance(frame){
 const {width:w,height:h,data}=frame||{};
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<32||h<32||w>480||h>480||data?.length!==w*h*4)
  throw Error('분석용 사진의 긴 변은 480픽셀 이하, 짧은 변은 32픽셀 이상이어야 합니다.');
 const g=new Float32Array(w*h);
 for(let i=0,j=0;i<g.length;i++,j+=4)
  g[i]=(data[j]*.299+data[j+1]*.587+data[j+2]*.114)*data[j+3]/255;
 return {g,w,h};
}
function gradient({g,w,h}){
 const tmp=new Float32Array(g.length),blur=new Float32Array(g.length);
 const gx=new Float32Array(g.length),gy=new Float32Array(g.length),mag=new Float32Array(g.length);
 for(let i=1;i<g.length-1;i++)tmp[i]=(g[i-1]+2*g[i]+g[i+1])*.25;
 for(let i=w;i<g.length-w;i++)blur[i]=(tmp[i-w]+2*tmp[i]+tmp[i+w])*.25;
 let strength=0;
 for(let y=2;y<h-2;y++)for(let i=y*w+2;i<(y+1)*w-2;i++){
  const x0=gx[i]=blur[i+1]-blur[i-1],y0=gy[i]=blur[i+w]-blur[i-w];
  const a=mag[i]=Math.sqrt(x0*x0+y0*y0);strength+=a;
 }
 return {w,h,g:blur,gx,gy,mag,threshold:clamp(strength/(w*h)*.5,3,18)};
}
function scale({g,w,h},ratio){
 const W=Math.round(w*ratio),H=Math.round(h*ratio),a=new Float32Array(W*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const u=(x+.5)*w/W-.5,v=(y+.5)*h/H-.5,i=Math.floor(u),j=Math.floor(v),s=u-i,t=v-j,k=j*w+i;
  a[y*W+x]=(g[k]*(1-s)+g[k+1]*s)*(1-t)+(g[k+w]*(1-s)+g[k+w+1]*s)*t;
 }
 return {g:a,w:W,h:H};
}

// Vote for long edges only in the local gradient direction. Recheck every
// detected line against contiguous image support to reject unrelated fragments.
const bins=90, cos=[],sin=[];
for(let k=0;k<bins;k++){cos[k]=Math.cos(k*Math.PI/bins);sin[k]=Math.sin(k*Math.PI/bins)}
function segments({gx,gy,mag,w,h,threshold}){
 const span=Math.ceil(Math.hypot(w,h)),stride=2*span+1,acc=new Float32Array(stride*bins);
 const cutoff=Math.min(w,h)*.085;
 for(let y=3;y<h-3;y++)for(let x=3;x<w-3;x++){
  const i=y*w+x,m=mag[i];if(m<threshold)continue;
  const along=Math.abs(gx[i])>Math.abs(gy[i])?1:w;
  if(m<mag[i-along]||m<=mag[i+along])continue;
  const a=Math.round(Math.atan2(gy[i],gx[i])*bins/Math.PI)+bins;
  for(let k=-4;k<=4;k++){
   const t=(a+k+bins)%bins,r=x*cos[t]+y*sin[t]+span,index=t*stride+Math.floor(r),part=r%1;
   const weight=(.6+.4*clamp(m/45))*(1-.09*Math.abs(k));
   acc[index]+=weight*(1-part);acc[index+1]+=weight*part;
  }
 }
 const peaks=[];
 for(let t=0;t<bins;t++)for(let j=t*stride+1;j<(t+1)*stride-1;j++)
  if(acc[j]>cutoff*.34&&acc[j]>=acc[j-1]&&acc[j]>acc[j+1])peaks.push(j);
 peaks.sort((a,b)=>acc[b]-acc[a]);
 const lines=[];
 const quota=new Uint16Array(90);for(const j of peaks){if(quota[Math.floor(j/stride)]++>=6)continue;
  const t=Math.floor(j/stride),a=cos[t],b=sin[t],r=j%stride-span,vert=Math.abs(a)>Math.abs(b);
  const n=vert?h:w,m=vert?w:h,p=vert?-b/a:-a/b,q=r/(vert?a:b);
  let first=0,last=-9,count=0,best=0,ends,sign=0;
  for(let u=3;u<n-3;u++){
   const v=Math.round(p*u+q);if(v<3||v>=m-3)continue;
   let found=0;
   for(let off=-2;off<=2;off++){
    const i=vert?u*w+v+off:(v+off)*w+u;
    const amp=a*gx[i]+b*gy[i];if(mag[i]>=threshold*.75&&Math.abs(amp)>mag[i]*.94&&Math.abs(amp)>Math.abs(found))found=amp;
   }
   if(!found)continue;
   if(u-last>Math.max(4,n*.018)){first=u;count=0;sign=0}
   count++;last=u;sign+=Math.sign(found);
   const len=last-first+1,score=(.18*count+.82*Math.abs(sign))/Math.sqrt(len*n);
   if(len>=cutoff&&count>len*.55&&score>best){best=score;ends=[first,last]}
  }
  if(!ends)continue;
  const [P,Q]=ends.map(u=>vert?[(p*u+q)/w,u/h]:[u/w,(p*u+q)/h]);
  const len=distance(P,Q);if(len<.088||best<.21||acc[j]/n<.035)continue;
  const nx=(P[1]-Q[1])/len,ny=(Q[0]-P[0])/len,d=nx*P[0]+ny*P[1];
  if(lines.some(L=>Math.abs(L.nx*P[0]+L.ny*P[1]-L.d)<.018&&Math.abs(L.nx*Q[0]+L.ny*Q[1]-L.d)<.018))continue;
  lines.push({P,Q,nx,ny,d,len,weight:best*Math.sqrt(len)*(.65+.35*clamp(acc[j]/(n*.14)))});
 }
 return lines.sort((a,b)=>b.weight-a.weight);
}
function vanishing(lines){
 const diagonals=lines.filter(l=>Math.abs(l.nx)>.17&&Math.abs(l.ny)>.17);
 let vp=[.5,.48],score=0,support=[];
 for(const a of diagonals)for(const b of diagonals){
  const det=a.nx*b.ny-b.nx*a.ny;if(det<.36)continue;
  const x=(a.d*b.ny-a.ny*b.d)/det,y=(a.nx*b.d-a.d*b.nx)/det;
  if(x<.09||x>.91||y<.21||y>.76)continue;
  const good=diagonals.filter(l=>Math.abs(l.nx*x+l.ny*y-l.d)<.03&&
    (l.P[0]-x)*(l.Q[0]-x)+(l.P[1]-y)*(l.Q[1]-y)>-.002);
  if(good.length<3||!good.some(l=>Math.min(l.Q[1],l.P[1])<.26&&l.len>.17)||!good.some(l=>Math.max(l.Q[1],l.P[1])>.5))continue;
  const weight=good.reduce((v,l)=>v+l.weight*(1-14*Math.abs(l.nx*x+l.ny*y-l.d)),0);
  const s=weight*(1-.36*Math.abs(x-.5)-.7*Math.abs(y-.48))*(.65+.35*det);
  if(s>score){score=s;vp=[x,y];support=good}
 }
 return {vp,support};
}
function envelope(field){
 const lines=segments(field),{vp,support}=vanishing(lines);
 const wall=[],seen=[];
 // Each wall edge needs a vertical/horizontal segment, a perspective
 // junction, or both. Unobserved bounds stay conservative and flagged.
 for(const side of [0,1,2,3]){
  const axis=side%2,other=1-axis,left=side<2;
  const prior=left?[.15,.14][axis]:[.85,.72][axis];
  const inRange=x=>left?x>=.025&&x<Math.min(.48,vp[axis]-.025):x<=(axis?.90:.965)&&x>Math.max(axis?.57:.52,vp[axis]+.035);
  const parallel=lines.filter(l=>Math.abs(axis===0?l.ny:l.nx)<.12&&l.len>.13);
  const pos=l=>(l.P[axis]+l.Q[axis])*.5;
  const structural=parallel.filter(l=>inRange(pos(l)));
  const joints=support.map(l=>({near:distance(l.P,vp)<distance(l.Q,vp)?l.P:l.Q,l}))
    .filter(o=>inRange(o.near[axis])&&Math.abs(o.near[other]-vp[other])>.06);
  const caps=axis===0?lines.filter(l=>Math.abs(l.nx)<.15&&l.len>.38&&Math.max(l.P[1],l.Q[1])<.33).map(l=>({x:clamp(left?l.P[0]:l.Q[0],.04,.96),weight:l.weight})).filter(c=>inRange(c.x)):[];const candidates=[...structural.map(pos),...joints.map(o=>o.near[axis]),...caps.map(c=>c.x)];
  let best=0,location=prior;
  for(const x of candidates){
   let edge=0,incident=0,junction=0;
   for(const l of structural){
    const lo=Math.min(l.P[other],l.Q[other]),hi=Math.max(l.P[other],l.Q[other]);
    const across=lo<vp[other]&&hi>vp[other]?1:.48;
    edge=Math.max(edge,l.weight*across*clamp(1-Math.abs(x-pos(l))/.045));
    if(Math.abs(pos(l)-x)<.03)for(const p of [l.P,l.Q]){
     if(lines.some(r=>Math.abs(axis===0?r.nx:r.ny)<.12&&r.len>.14&&
        (distance(r.P,p)<.052||distance(r.Q,p)<.052)))junction=.09;
    }
   }
   for(const o of joints)incident+=o.l.weight*clamp(1-Math.abs(o.near[axis]-x)/.055);
   const cap=Math.max(0,...caps.map(c=>c.weight*.82*clamp(1-Math.abs(x-c.x)/.045)));const score=(edge+cap+Math.min(.52,.9*incident)+junction)*(1-.95*Math.abs(x-prior));
   if(score>best){best=score;location=x}
  }
  seen.push(best>.105);wall.push(best>.105?location:prior);
 }
 for(let k=0;k<2;k++)if(wall[k+2]-wall[k]<.29){
  seen[k]=seen[k+2]=false;wall[k]=.16;wall[k+2]=.84;
 }
 for(let k=0;k<2;k++)vp[k]=support.length?clamp(vp[k],wall[k]+.035,wall[k+2]-.035):(wall[k]+wall[k+2])/2;return {wall:wall.map(round),vp:vp.map(round),edges:seen.filter(Boolean).length,seen,vpSupport:support.length};
}

// Local minimum-eigenvalue corners at several resolutions. Limit per-cell
// density so a patterned carpet cannot consume the whole feature budget.
function points(img,max){
 const {w,h,gx,gy}=img,corner=new Float32Array(w*h),pool=[];
 for(let y=9;y<h-9;y++)for(let x=9;x<w-9;x++){
  const i=y*w+x;
  let xx=0,yy=0,xy=0;
  for(let j=i-2*w;j<=i+2*w;j+=w)for(let k=j-2;k<=j+2;k++){
   xx+=gx[k]*gx[k];yy+=gy[k]*gy[k];xy+=gx[k]*gy[k];
  }
  corner[i]=.5*(xx+yy-Math.sqrt((xx-yy)**2+4*xy*xy));
 }
 for(let y=10;y<h-10;y++)for(let x=10;x<w-10;x++){
  const i=y*w+x,score=corner[i];
  if(score<290)continue;
  let peak=true;
  for(let j=i-w;j<=i+w;j+=w)if(corner[j-1]>score||corner[j]>score||corner[j+1]>score){peak=false;break}
  if(peak)pool.push({x,y,score});
 }
 pool.sort((a,b)=>b.score-a.score);
 const pts=[],occupied=new Uint8Array(w*h),bucket=new Uint8Array(48);
 const radius=Math.max(4,Math.round(Math.min(w,h)/53));
 for(const {x,y} of pool){
  const cell=Math.floor(8*x/w)+8*Math.floor(6*y/h);
  if(occupied[y*w+x]||bucket[cell]>=Math.ceil(max/15))continue;
  bucket[cell]++;
  for(let j=y-radius;j<=y+radius;j++)occupied.fill(1,j*w+x-radius,j*w+x+radius+1);
  pts.push({x:(x+.5)/w,y:(y+.5)/h,patch:describe(img,x,y)});
  if(pts.length===max)break;
 }
 return pts;
}
// Spatially interpolated signed-gradient histogram. Upright photos share the
// gravity axis. Normalize contrast so window exposure changes are less severe.
const samples=[];
for(let y=-10;y<10;y++)for(let x=-10;x<10;x++){
 const u=(x+.5)/5+1.5,v=(y+.5)/5+1.5;
 const bins=[];
 for(let j=Math.floor(v);j<=Math.floor(v)+1;j++)for(let i=Math.floor(u);i<=Math.floor(u)+1;i++)
  if(i>=0&&j>=0&&i<4&&j<4)bins.push({k:(4*j+i)*8,w:(1-Math.abs(i-u))*(1-Math.abs(j-v))*Math.exp(-(x*x+y*y)/115)});
 samples.push({x,y,bins});
}
function describe({gx,gy,mag,w},x,y){
 const f=new Float32Array(128);
 for(const s of samples){
  const i=(y+s.y)*w+x+s.x,m=mag[i];
  if(m<1)continue;
  const a=Math.atan2(gy[i],gx[i])*4/Math.PI+8,k=Math.floor(a),t=a-k;
  for(const b of s.bins){
   f[b.k+(k&7)]+=b.w*m*(1-t);
   f[b.k+((k+1)&7)]+=b.w*m*t;
  }
 }
 norm(f);for(let i=0;i<128;i++)f[i]=Math.min(.225,f[i]);
 return norm(f);
}
function features(field){
 const pts=[];
 for(const s of [1,.72,.52,.37]){
  if(Math.min(field.w,field.h)*s<46)break;
  const img=s===1?field:gradient(scale(field,s));
  const set=points(img,Math.ceil(136*Math.sqrt(s)));
  for(const p of set)pts.push(p);
 }
 return pts;
}
function proposals(a,b){
 const U=a.points,V=b.points;
 const idx=new Int32Array(V.length),value=new Float32Array(V.length);
 idx.fill(-1);
 const matches=[];
 for(let i=0;i<U.length;i++){
  const A=U[i],p=A.patch;let best=0,second=0,at=-1;
  for(let j=0;j<V.length;j++){
   const q=V[j].patch;
   let dot=0;
   for(let k=0;k<128;k+=4)dot+=p[k]*q[k]+p[k+1]*q[k+1]+p[k+2]*q[k+2]+p[k+3]*q[k+3];
   if(dot>value[j]){idx[j]=i;value[j]=dot}
   if(dot<=second)continue;
   const far=at<0||Math.abs(V[j].x-V[at].x)>.021||Math.abs(V[j].y-V[at].y)>.021;
   if(dot>best){if(far)second=best;best=dot;at=j}
   else if(far)second=dot;
  }
  if(at<0||best<.715)continue;
  const ratio=(1-best)/Math.max(.0001,1-second);
  if(ratio>.91)continue;
  const B=V[at];
  matches.push({i,j:at,x:A.x,y:A.y,u:B.x,v:B.y,quality:best-.32*ratio,ratio});
 }
 const unique=[];
 for(const r of matches.filter(o=>idx[o.j]===o.i).sort((a,b)=>b.quality-a.quality)){
  if(unique.some(m=>Math.hypot(m.x-r.x,m.y-r.y)<.015||Math.hypot(m.u-r.u,m.v-r.v)<.015))continue;
  unique.push(r);
  if(unique.length>=100)break;
 }
 return unique;
}

// Fit a planar, projective registration to the common part of two views.
// The camera has unknown intrinsics, so no metric baseline can be claimed.
function fit(pts,affine=false){
 const n=affine?6:8,mat=Array.from({length:n},()=>new Float64Array(n+1));
 const row=r=>{for(let i=0;i<n;i++)if(r[i])for(let j=0;j<=n;j++)mat[i][j]+=r[i]*r[j]};
 for(const {x,y,u,v} of pts){
  row(affine?[x,y,1,0,0,0,u]:[x,y,1,0,0,0,-x*u,-y*u,u]);
  row(affine?[0,0,0,x,y,1,v]:[0,0,0,x,y,1,-x*v,-y*v,v]);
 }
 for(let i=0;i<n;i++){
  let pivot=i;
  for(let j=i+1;j<n;j++)if(Math.abs(mat[j][i])>Math.abs(mat[pivot][i]))pivot=j;
  [mat[i],mat[pivot]]=[mat[pivot],mat[i]];
  const scale=mat[i][i];if(Math.abs(scale)<1e-8)return null;
  for(let k=i;k<=n;k++)mat[i][k]/=scale;
  for(let j=0;j<n;j++)if(i!==j){
   const u=mat[j][i];
   for(let k=i;k<=n;k++)mat[j][k]-=u*mat[i][k];
  }
 }
 const H=mat.map(r=>r[n]);if(affine)H.push(0,0);H.push(1);
 // Reject poles, folds, flips and extreme extrapolation.
 if(Math.min(1+H[6],1+H[7],1+H[6]+H[7])<.35||Math.abs(H[6])>1.45||Math.abs(H[7])>1.45)return null;
 const [L,T]=project(H,.1,.1),[R,TR]=project(H,.9,.1),[B,BY]=project(H,.1,.9),[D,DY]=project(H,.9,.9);
 if(Math.min(R-L,D-B,BY-T,DY-TR)<.23||Math.max(R-L,D-B,BY-T,DY-TR)>2.5||
   Math.abs(TR-T)+Math.abs(B-L)>.85||Math.abs(DY-BY)+Math.abs(D-R)>.85)return null;
 return H;
}
function project(H,x,y){
 const d=H[6]*x+H[7]*y+1;
 return [(H[0]*x+H[1]*y+H[2])/d,(H[3]*x+H[4]*y+H[5])/d];
}
function error(H,p){
 const [u,v]=project(H,p.x,p.y);
 return (p.u-u)**2+(p.v-v)**2;
}
function consensus(pairs,tol){
 const margin=tol*tol;let best=0,H=null,kept=[],state=973;
 const random=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(n*state/4294967296)};
 function evaluate(M){
  if(!M)return;
  let sum=0;const inliers=[];
  for(const p of pairs){
   const e=error(M,p);if(e>=margin)continue;
   inliers.push(p);sum+=(1-.66*e/margin)*(.62+.38*p.quality);
  }
  if(sum>best){best=sum;H=M;kept=inliers}
 }
 if(pairs.length>=6){
  for(let i=0;i<350;i++){
   const size=i%3===0?4:3,r=[];
   const n=Math.min(pairs.length,8+Math.floor(i/4));
   while(r.length<size){const j=random(n);if(!r.includes(j))r.push(j)}
   evaluate(fit(r.map(j=>pairs[j]),size===3));
   if(i%20===19&&kept.length>=6){evaluate(fit(kept,true));evaluate(fit(kept))}
   if(i>=39&&kept.length>.85*pairs.length)break;
  }
  if(kept.length>=6)for(let i=0;i<3;i++){evaluate(fit(kept,true));evaluate(fit(kept))}
 }
 return {H,kept};
}
function coverage(pts,a,b){
 let x=0,y=0,xx=0,xy=0,yy=0;
 for(const p of pts){x+=p[a];y+=p[b]}
 x/=pts.length;y/=pts.length;
 for(const p of pts){const dx=p[a]-x,dy=p[b]-y;xx+=dx*dx;xy+=dx*dy;yy+=dy*dy}
 return Math.sqrt(Math.max(0,xx*yy-xy*xy))/pts.length;
}

function duplicate(A,B){
 let x=0,y=0,xx=0,yy=0,xy=0,diff=0;
 for(let row=0;row<28;row++)for(let col=0;col<28;col++){
  const a=A.g[Math.floor((row+.5)*A.h/28)*A.w+Math.floor((col+.5)*A.w/28)];
  const b=B.g[Math.floor((row+.5)*B.h/28)*B.w+Math.floor((col+.5)*B.w/28)];
  x+=a;y+=b;xx+=a*a;yy+=b*b;xy+=a*b;diff+=(a-b)**2;
 }
 const n=28**2;
 return diff/n<.8||(n*xy-x*y)/Math.max(1,Math.sqrt((n*xx-x*x)*(n*yy-y*y)))>.995;
}
function refine(A,B,H,kept){
 const options=[];
 for(const p of A.points){
  const [x,y]=project(H,p.x,p.y);
  if(x<0||x>1||y<0||y>1)continue;
  let chosen;
  for(const q of B.points){
   const dist=(x-q.x)**2+(y-q.y)**2;
   if(dist>.035**2)continue;
   let dot=0;for(let k=0;k<128;k++)dot+=p.patch[k]*q.patch[k];
   const quality=dot-100*dist;
   if(quality>.78&&(!chosen||quality>chosen.quality))chosen={x:p.x,y:p.y,u:q.x,v:q.y,quality,ratio:1};
  }
  if(chosen)options.push(chosen);
 }
 const all=[...kept];
 for(const r of options.sort((a,b)=>b.quality-a.quality)){
  if(all.some(m=>Math.hypot(m.x-r.x,m.y-r.y)<.021||Math.hypot(m.u-r.u,m.v-r.v)<.021))continue;
  all.push(r)
 }
 return all;
}
// Test the colour and intensity structure around distinct inliers. A projective
// fit to a few blinds, frame corners or identical lamps alone is not enough.
function appearance(A,B,pts,H){
 const good=[],chromas=[],corrs=[];
 for(const p of pts){
  let cnt=0,sa=0,sb=0,ta=0,tb=0,ab=0,red=0,blue=0;
  const [cu,cv]=project(H,p.x,p.y);
  for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++){
   const x=p.x+i*2/A.w,y=p.y+j*2/A.h,[u,v]=project(H,x,y);
   const r=Math.round(x*A.w),s=Math.round(y*A.h),m=Math.round((p.u+u-cu)*B.w),n=Math.round((p.v+v-cv)*B.h);
   if(r<2||s<2||m<2||n<2||r>=A.w-2||s>=A.h-2||m>=B.w-2||n>=B.h-2)continue;
   const a=r+s*A.w,b=m+n*B.w,l=A.g[a],k=B.g[b];
   if(A.rgb&&B.rgb){
    red+=Math.abs((A.rgb[4*a]-A.rgb[4*a+1])-(B.rgb[4*b]-B.rgb[4*b+1]));
    blue+=Math.abs((A.rgb[4*a+2]-A.rgb[4*a+1])-(B.rgb[4*b+2]-B.rgb[4*b+1]));
   }
   cnt++;sa+=l;sb+=k;ta+=l*l;tb+=k*k;ab+=l*k;
  }
  if(cnt<60)continue;
  const corr=(cnt*ab-sa*sb)/Math.max(1,Math.sqrt(Math.max(0,(cnt*ta-sa*sa)*(cnt*tb-sb*sb))));
  const chroma=(red+blue)/(2*cnt);
  chromas.push(chroma);corrs.push(corr);
  if(corr>.52&&chroma<24)good.push(p)
 }
 const median=a=>a.length?a.sort((a,b)=>a-b)[a.length>>1]:0;
 return {good,align:round(median(corrs)),chroma:round(median(chromas)),support:good.length}
}
// Search a small foreground neighbourhood on the original raster. Require
// textured patches and a reversible track, so a repeated pattern on a wall
// cannot override a failed foreground check.
function tracks(A,B,H,good){
 function follow(a,b,x,y,u,v){
  const at=Math.round(x*a.w),bt=Math.round(y*a.h);
  if(at<9||bt<9||at>=a.w-9||bt>=a.h-9)return;
  const base=at+bt*a.w;
  let n=0,sum=0,sq=0,best;
  for(let j=-8;j<=8;j+=2)for(let i=-8;i<=8;i+=2){
   const g=a.g[base+i+j*a.w];
   n++;sum+=g;sq+=g*g
  }
  const norm=n*sq-sum*sum;
  if(norm<n*n*81)return;
  const cx=Math.round(u*b.w),cy=Math.round(v*b.h);
  for(let sy=cy-10;sy<=cy+10;sy++)for(let sx=cx-10;sx<=cx+10;sx++){
   if(sx<9||sy<9||sx>=b.w-9||sy>=b.h-9)continue;
   let ab=0,total=0,m2=0;
   for(let j=-8;j<=8;j+=2)for(let i=-8;i<=8;i+=2){
    const g=b.g[(sy+j)*b.w+sx+i];
    ab+=a.g[base+j*a.w+i]*g;total+=g;m2+=g*g
   }
   const score=(n*ab-sum*total)/Math.sqrt(Math.max(1,norm*(n*m2-total*total)));
   if(score>.84&&(!best||score>best.score))best={x:sx/b.w,y:sy/b.h,score}
  }
  return best
 }
 const list=[];
 for(const {x,y} of A.points){
  if(y<.46||list.length>=12||list.some(p=>Math.hypot(p.x-x,p.y-y)<.036))continue;
  const [u,v]=project(H,x,y);
  if(!(u>.02&&u<.98&&v>.4&&v<.98&&Math.max(y,v)>.51))continue;
  if(good.some(p=>Math.hypot(p.x-x,p.y-y)<.02))continue;
  const dest=follow(A,B,x,y,u,v);
  if(!dest)continue;
  const back=follow(B,A,dest.x,dest.y,x,y);
  if(!back||Math.hypot((back.x-x)*A.w,(back.y-y)*A.h)>1.8)continue;
  list.push({x,y,u:dest.x,v:dest.y,ratio:1})
 }
 return appearance(A,B,list,H).good
}
function match(images,a,b,bounded=false){
 const A=images[a],B=images[b];
 const out={a,b,inliers:0,dx:0,dy:0,confidence:0,duplicate:duplicate(A,B),accepted:false,H:null};
 if(out.duplicate)return out;
 const pairs=proposals(A,B);
 const candidates=bounded?pairs.filter(p=>Math.abs(p.u-p.x)<.76&&Math.abs(p.v-p.y)<.2):pairs;
 let {H,kept}=consensus(candidates,.025);
 out.inliers=kept.length;
 if(!H||kept.length<6)return out;
 const seed=kept.length;
 for(let i=0;i<3;i++){
  kept=refine(A,B,H,kept);H=fit(kept)||H;kept=kept.filter(p=>error(H,p)<.025**2);
 }
 out.inliers=kept.length;
 let area=Math.min(coverage(kept,'x','y'),coverage(kept,'u','v'));
 const strong=kept.filter(p=>p.ratio<.70).length;
 // A single lamp, logo or repeated row of windows is not a second viewpoint.
 if(area<.0058||strong<5||kept.length<11||seed/candidates.length<.11)return out;
 let {good,align,chroma,support}=appearance(A,B,kept,H);
 out.support=support;out.align=align;out.chroma=chroma;
 // Require independent, locally consistent patches. Decor of a different
 // colour and chance alignments do not establish a path between spaces.
 if(chroma>19||support<5||support<kept.length*.25||align<.30)return out;
 // A sea horizon plus a repeated curtain header can fit a convincing
 // homography across different rooms. Require detail in the foreground
 // of at least one view, outside the ceiling and horizon band.
 if(images.length>=3&&good.length>=10&&align>=.55&&chroma<=16&&
   (bounded||good.filter(p=>Math.max(p.y,p.v)>.5).length<2)&&
   good.some(p=>Math.max(p.y,p.v)>.47)){
  // The wall homography can miss a nearby bed. A second hypothesis models
  // horizontal tracking. Only retain it after refitting the original model.
  const dx=good.map(p=>p.u-p.x).sort((a,b)=>a-b)[good.length>>1];
  const extra=tracks(A,B,H,good);
  const flat=tracks(A,B,[1,0,dx,0,1,0,0,0],good.concat(extra));
  const dy=good.map(p=>p.v-p.y).sort((a,b)=>a-b)[good.length>>1];
  if(Math.abs(dy)>.01)flat.push(...tracks(A,B,[1,0,dx,0,1,dy,0,0],good.concat(extra,flat)));
  const pool=good.concat(extra,flat.filter(p=>error(H,p)<.058**2));
  if(pool.length>good.length){
   const update=fit(pool)||fit(pool,true);
   if(update){
    const inliers=refine(A,B,update,kept.concat(pool.slice(good.length))).filter(p=>error(update,p)<.025**2);
    const check=appearance(A,B,pool.filter(p=>error(update,p)<.025**2),update);
    if(check.good.length>=good.length&&check.align>=.57&&check.chroma<=16){
     good=check.good;H=update;kept=inliers;out.inliers=kept.length;out.align=check.align;out.chroma=check.chroma
    }
   }
  }
 }
 area=Math.min(coverage(kept,'x','y'),coverage(kept,'u','v'));
 if(area<.0058||kept.length<11)return out;
 const foot=good.find(p=>Math.max(p.y,p.v)>.56);
 if(!foot)return out;
 const other=good.filter(p=>Math.hypot(p.x-foot.x,p.y-foot.y)>.04||Math.hypot(p.u-foot.u,p.v-foot.v)>.04);
 if(!other.some(p=>Math.max(p.y,p.v)>.50)){
  // JPEG decoders can place a centred keypoint on opposite sides of a
  // pixel boundary. A borderline pair needs BOTH tracks at a second scale.
  const near=other.find(p=>Math.max((p.y-.5)*A.h,(p.v-.5)*B.h)>=-2);
  if(!near||bounded||images.length<3||good.length<10||align<.5)return out;
  out.pending=[foot,near].map(p=>[p.x,p.y,p.u,p.v])
 }
 out.support=good.length;
 out.landmarks=good.slice(0,48).map(p=>[p.x,p.y,p.u,p.v].map(round));
 const positions=kept.map(p=>[p.u-p.x,p.v-p.y]);
 out.dx=round(positions.reduce((a,p)=>a+p[0],0)/kept.length);
 out.dy=round(positions.reduce((a,p)=>a+p[1],0)/kept.length);
 out.error=round(Math.sqrt(kept.reduce((t,p)=>t+error(H,p),0)/kept.length));
 out.confidence=round(clamp(.26+.27*clamp(kept.length/28)+.15*clamp(strong/18)+.14*clamp(area/.034)+.14*clamp(1-out.error/.025)));
 out.H=H.map(round);out.accepted=!out.pending;
 out.extent=[round(coverage(kept,'x','y')),round(coverage(kept,'u','v'))];
 out.center=['x','u'].map(k=>round(kept.reduce((v,p)=>v+p[k],0)/kept.length));
 out.residuals=candidates.map(p=>{
  const [u,v]=project(H,p.x,p.y);
  return {...p,ex:p.u-u,ey:p.v-v,length:Math.hypot(p.u-u,p.v-v)};
 }).filter(p=>p.ratio<.8&&p.length>.012&&p.length<.095);
 return out;
}
// Coherent local residuals suggest a surface offset from the fitted plane.
// This is relative relief, not a metric depth map. Do not fill unknown regions.
function surface(anchor,matches){
 const width=24,height=18,data=Array(width*height).fill(0);
 let evidence=0;
 for(const m of matches){
  if(!m.accepted||m.a!==anchor&&m.b!==anchor)continue;
  for(const p of m.residuals){
   const nearby=m.residuals.filter(q=>{
    const d=Math.hypot(p.x-q.x,p.y-q.y);
    return d>.02&&d<.23&&Math.abs(p.length-q.length)<.027&&p.ex*q.ex+p.ey*q.ey>.83*p.length*q.length;
   });
   if(nearby.length<2)continue;
   evidence++;
   const x=anchor===m.a?p.x:p.u,y=anchor===m.a?p.y:p.v;
   for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const d2=(i/(width-1)-x)**2+(j/(height-1)-y)**2;
    if(d2<.04)data[j*width+i]=Math.max(data[j*width+i],round(clamp(p.length/.075)*(1-d2/.04)**2));
   }
  }
 }
 return evidence>=3?{width,height,data}:null;
}
// Only label a daylight opening if a bright, cool area has two distinct
// vertical limits. Keep a possible bed footprint separate from source marks.
function observations(im,layout,photo){
 const {w,h,rgb,g}=im,[l,t,r,b]=layout.wall,out=[];
 if(!rgb||layout.edges<3||layout.vpSupport<3)return out;
 const longest=(a,end,ok)=>{
  let first=a,range=[a,a];
  for(let i=a;i<end;i++){
   if(!ok(i)){first=i+1;continue}
   if(i+1-first>range[1]-range[0])range=[first,i+1]
  }
  return range
 };
 const y0=Math.floor((t+.03)*h),y1=Math.floor((t+.68*(b-t))*h);
 function blue(i){return g[i]>166&&rgb[4*i+2]-rgb[4*i]>10&&rgb[4*i+1]-rgb[4*i]>3}
 const [a,c]=longest(Math.ceil(l*w),Math.floor(r*w),x=>{
  let n=0;for(let y=y0;y<y1;y++)n+=Number(blue(y*w+x));
  return n>.27*(y1-y0)
 });
 const edge=x=>{
  let n=0;for(let y=y0;y<y1;y++){
   const i=y*w+x;if(Math.abs(g[i-5]-g[i+5])>32)n++;
  }
  return n>.28*(y1-y0)
 };
 if(c-a>w*.115&&c-a<(r-l)*w*.93&&a>5&&c<w-6&&edge(a)&&edge(c)){
  out.push({type:'채광부',x0:a/w,x1:c/w,y0:t,y1:b,estimated:true})
 }
 if(!photo?.facts?.bed||!/더블|싱글|퀸|킹|트윈/.test(photo.facts.bed))return out;
 const rows=[];
 for(let y=Math.ceil(h*.73);y<h-4;y+=3){
  const pair=longest(3,w-3,x=>{
   const i=y*w+x;
   return g[i]>185&&Math.abs(rgb[i*4]-rgb[i*4+2])<33&&Math.abs(rgb[i*4+1]-g[i])<12
  });
  if(pair[1]-pair[0]>.31*w)rows.push(pair)
 }
 if(rows.length<h*.047)return out;
 const median=k=>rows.map(p=>p[k]).sort((a,b)=>a-b)[rows.length>>1]/w;
 const x0=median(0),x1=median(1);
 if(x1-x0<.86&&x1-x0>.32&&rows.filter(p=>Math.abs(p[1]/w-x1)<.065&&Math.abs(p[0]/w-x0)<.12).length>=rows.length*.5){
  out.push({type:'침대 후보',x0,x1,y0:.73,y1:.98,estimated:true})
 }
 return out
}
function viewGroup(p){
 if(p?.variant)return p.variant;
 const caption=String(p?.caption||'');
 const bed=/twin|트윈|ツイン|两床|雙床|双床/i.test(caption)?'트윈':/double|king bed|queen bed|더블|퀸베드|킹베드|ダブル|大床/i.test(caption)?'더블':'';
 return bed||(/bathroom|욕실|シャワー|浴室/i.test(caption)?'욕실':'')
}
function infer(frames,photos=[]){
 if(!Array.isArray(frames)||!frames.length||frames.length>limit)throw Error('한 객실의 사진을 1~12장씩 분석하세요.');
 const images=frames.map(f=>{
  const field=gradient(luminance(f));
  return {w:field.w,h:field.h,g:field.g,rgb:f.data,layout:envelope(field),points:frames.length>1?features(field):[]};
 });
 // Retry a plausible partial match at a second size. Keep all geometric checks unchanged.
 const second=new Array(images.length);
 function secondary(i){
  if(!second[i]){
   const field=gradient(luminance(frames[i].alternate));
   second[i]={w:field.w,h:field.h,g:field.g,rgb:frames[i].alternate.data,points:features(field)}
  }
 }
 const matches=[],removed=new Set(),scores=images.map(i=>.025*i.layout.edges+.015*Math.min(i.layout.vpSupport,6));
 for(let a=0;a<images.length;a++)for(let b=a+1;b<images.length;b++){
  const aClass=viewGroup(photos[a]),bClass=viewGroup(photos[b]);
  if(aClass&&bClass&&aClass!==bClass)continue;
  let m=match(images,a,b);
  if(!m.accepted&&!m.duplicate&&m.inliers>=6&&frames[a].alternate&&frames[b].alternate){
   secondary(a);secondary(b);
   const retry=match(second,a,b);
   if(retry.accepted)m=retry;
   else if(m.pending&&retry.pending&&Math.max(m.align,retry.align)>=.60&&
     m.pending.every((p,i)=>p.every((x,j)=>Math.abs(x-retry.pending[i][j])<.008))){
    if(retry.align>m.align)m=retry;
    m.accepted=true
   }
  }
  // If a large cluster on repeated decoration dominates the fit, retry
  // upright horizontal motion with an independent patch check.
  if(!m.accepted&&!m.duplicate&&m.inliers>=12&&images.length>=3){
   const upright=match(images,a,b,true);
   if(upright.accepted&&upright.support>=10&&upright.align>=.57)m=upright
  }
  if(m.pending&&!m.accepted){m.H=null;delete m.landmarks}
  delete m.pending;
  matches.push(m);
  if(m.duplicate)removed.add(b);
 }
 for(const m of matches){
  if(removed.has(m.a)||removed.has(m.b))m.accepted=false;
  if(m.accepted){scores[m.a]+=m.confidence;scores[m.b]+=m.confidence}
 }
 for(const i of removed)scores[i]=-1;
 // Among well-linked shots start at the wider view. A smaller projected
 // footprint of the same feature constellation indicates more coverage.
 if(photos.length)for(const m of matches.filter(m=>m.accepted)){
  const [a,b]=m.extent;
  if(a>b*1.6)scores[m.b]+=.22;
  if(b>a*1.6)scores[m.a]+=.22;
  for(const i of [m.a,m.b])scores[i]+=.035*Math.min(6,photos[i]?.markers?.length||0)
 }
 const anchor=scores.indexOf(Math.max(...scores)),connected=[anchor];
 let group=viewGroup(photos[anchor]);
 for(const i of connected)for(const m of matches)if(m.accepted&&(m.a===i||m.b===i)){
  const j=m.a===i?m.b:m.a,tag=viewGroup(photos[j]);
  if(group&&tag&&tag!==group){m.accepted=false;continue}
  if(tag)group=tag;
  if(!connected.includes(j))connected.push(j);
 }
 const layout=images[anchor].layout,relief=surface(anchor,matches);
 const links=matches.filter(m=>m.accepted&&connected.includes(m.a));
 for(const m of matches)delete m.residuals;
 const wallScore=.04*layout.edges+.02*Math.min(5,layout.vpSupport);
 const confidence=round(clamp(wallScore+(links.length?.58*links.reduce((v,m)=>v+m.confidence,0)/links.length:0),0,.86));
 const notes=['사진에 보이는 면을 기준으로 추정한 상대 배치입니다. 실제 치수와 가려진 통로는 알 수 없습니다.'];
 if(!links.length)notes.push('서로 다른 각도의 사진에서 충분한 공통 특징을 찾지 못했습니다. 한 시점에서만 추정합니다.');
 if(layout.edges<4||layout.vpSupport<2)notes.push('일부 경계나 소실점은 추정값입니다. 구조도에서 위치를 확인하세요.');
 if(removed.size)notes.push('비슷한 구도의 중복 사진 '+removed.size+'장을 제외했습니다.');
 const missing=images.length-connected.length-removed.size;
 if(missing>0)notes.push('겹치는 장면이 확인되지 않은 사진 '+missing+'장을 동선에서 제외했습니다.');
 const direct=links.filter(m=>m.a===anchor||m.b===anchor).sort((a,b)=>b.inliers-a.inliers)[0];
 const target=direct?.center[direct.a===anchor?0:1];
 const cues=observations(images[anchor],layout,photos[anchor]);
 return {anchor,connected,...layout,cues,matches,confidence,notes,target,...(relief?{relief}:{})};
}
function prepare(source){
 const main=thumbnail(source);
 if(Math.min(main.width,main.height)>=40)main.alternate=thumbnail(source,384);
 return main
}
global.SNVision=Object.freeze({infer,limit,thumbnail,prepare});
})(window);
