// Read only a room-matched floor drawing. Grid coordinates stay registered to
// the drawing. Never stretch a room to match a photograph.
(function(root){
 'use strict';
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
 const angle=(a,b)=>Math.atan2(b.x-a.x,a.y-b.y),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 function read(image,facts={},canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})){
  const s=160/Math.max(image.width,image.height),w=Math.round(image.width*s),h=Math.round(image.height*s);
  if(!Number.isFinite(w+h)||Math.min(w,h)<56||s>.7)return;
  const ctx=canvas(w*6,h*6).getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,w*6,h*6);ctx.imageSmoothingQuality='high';ctx.drawImage(image,0,0,w*6,h*6);
  const a=ctx.getImageData(0,0,w*6,h*6).data,ink=new Float32Array(w*h);
  let paper=0,chroma=0,solid=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let sum=0;
   for(let v=0;v<6;v++)for(let u=0;u<6;u++){
    const p=4*((6*y+v)*w*6+6*x+u);
    sum+=255-(a[p]+2*a[p+1]+a[p+2])*.25;
    if(Math.max(a[p],a[p+1],a[p+2])-Math.min(a[p],a[p+1],a[p+2])>24)chroma++
   }
   const d=ink[y*w+x]=sum/36;
   if(d<9)paper++;
   if(d>103)solid++
  }
  ctx.canvas.width=ctx.canvas.height=1;
  if(paper<.49*w*h||paper>.987*w*h||chroma>w*h*2||solid>.29*w*h)return;
  const area=parseFloat(facts?.size);
  return trace(ink,w,h,area)
 }
 function trace(ink,w,h,area){
  const dark=(x,y)=>x>=0&&x<w&&y>=0&&y<h?ink[y*w+x]:0;
  const ranked=[],rr=[];
  for(let y=0;y<h;y++){
   let left=w,right=-1,thick=0,line=0,total=0,peak=0;
   for(let x=0;x<w;x++){
    const d=dark(x,y);if(d>=98){left=Math.min(left,x);right=x;thick++;peak=Math.max(peak,++line)}else line=0;
    total+=Math.min(40,d)
   }
   rr.push({left,right,thick,peak,total,y});if(peak>w*.18)ranked.push(rr[y])
  }
  const strong=rr.filter(r=>r.thick>=3&&r.right-r.left>=w*.33);
  const heavy=strong.length>.38*h&&ranked.length>3;
  let y0,y1,split,entrance,glass,bed;
  const grid=new Uint8Array(w*h).fill(1),L=[],R=[];
  if(heavy){
   // Find a long interior cross-wall between the sleeping and service areas,
   // then the opposing facade stroke. Pillars can extend beyond that stroke.
   y1=strong.at(-1).y;
   const first=strong[0].y,span=y1-first;
   split=ranked.filter(r=>r.y-first>span*.44&&r.y-first<span*.7).sort((a,b)=>b.peak-a.peak||a.y-b.y)[0]?.y;
   if(!split||span<.45*h)return;
   y0=rr.slice(first,first+Math.ceil(.19*span)).sort((a,b)=>b.total-a.total)[0].y;
   for(let y=y0;y<=y1;y++){
    const row=rr[y];
    if(row.right-row.left<w*.28)return;
    L[y]=row.left;R[y]=row.right;
    for(let x=L[y]+1;x<R[y];x++)grid[y*w+x]=+(dark(x,y)>94&&
     [dark(x-1,y),dark(x+1,y),dark(x,y+1),dark(x,y-1)].filter(t=>t>63).length>=2)
   }
   const mid=Math.floor((y0+split)/2),width=R[mid]-L[mid];
   const gaps=[];
   for(let y=y1;y>y1-9;y--){
    for(let x=L[y];x<R[y];x++){
     if(dark(x,y)>55)continue;
     const a=x;while(x<R[y]&&dark(x,y)<=55)x++;
     if(x-a>=width*.09&&x-a<=width*.29)gaps.push({x:(x+a)/2,y,width:x-a})
    }
   }
   if(!gaps.length)return;
   entrance=gaps[0];
   const l=L[mid]+Math.round(width*.15),r=R[mid]-Math.round(width*.15);
   if(rr[y0].total>width*21)glass={l,r,y:y0};
  }else{
   // Thin technical drawings. Require a continuous outer envelope. Keep long
   // ink strokes; discard title marks, dimensions and isolated symbols.
   const supported=(x,y,dx,dy,n,t)=>{let a=0;for(let i=-n;i<=n;i++){
    const u=x+dx*i,v=y+dy*i;if(Math.max(dark(u,v),dark(u+dy,v+dx),dark(u-dy,v-dx))>=t)a++
   }return a>=1.7*n};
   const rows=[];
   for(let y=2;y<h-2;y++){
    let a=w,b=0;
    for(let x=2;x<w-2;x++)if(dark(x,y)>=8&&supported(x,y,0,1,4,7)){a=Math.min(a,x);b=x}
    if(b-a>w*.23)rows.push({y,a,b})
   }
   if(rows.length<h*.35)return;
   y0=rows[0].y;y1=rows.at(-1).y;
   if(y1-y0<.35*h||rows.length<.83*(y1-y0))return;
   const median=a=>a.sort((u,v)=>u-v)[Math.floor(a.length/2)];
   for(let y=y0;y<=y1;y++){
    const near=rows.filter(r=>Math.abs(r.y-y)<=3);
    if(!near.length)return;
    L[y]=median(near.map(e=>e.a));R[y]=median(near.map(e=>e.b));
    for(let x=L[y]+1;x<R[y];x++){
     const d=dark(x,y);
     grid[y*w+x]=+(d>14&&(supported(x,y,0,1,6,13)||supported(x,y,1,0,6,13))||
       d>41&&(supported(x,y,0,1,3,22)||supported(x,y,1,0,3,22)))
    }
   }
   // An entrance arrow is often the only solid mark just outside the plan.
   const markers=[];
   for(let y=2;y<h-2;y++)if(y<=y0+2||y>=y1-2)for(let x=3;x<w-3;x++){
    const top=y<y1-2,edge=top?y0:y1;
    if(x<L[edge]+3||x>R[edge]-3||Math.abs(edge-y)>h*.16)continue;
    let weight=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)weight+=Math.max(0,dark(x+i,y+j)-72);
    if(weight>150)markers.push({x,y:edge,weight})
   }
   entrance=markers.sort((a,b)=>b.weight-a.weight)[0]
  }
  for(let x=0;x<w;x++)grid[y0*w+x]=grid[y1*w+x]=1;
  const count=grid.reduce((s,i)=>s+(i===0),0),unit=Math.sqrt(count/(area>=18&&area<300?area:45));
  if(count<w*h*.105||unit<3.2||unit>34)return;
  if(heavy){
   // Require repeated parallel edges and a central seam at bed scale.
   const a=L[split],b=R[split],back=split-2;
   let score=0;
   for(let height=Math.round(unit*1.65);height<=unit*2.36;height++){
    const top=back-height;
    for(let half=Math.round(unit*1.08);half<=unit*1.62;half++){
     for(let center=a+half+4;center<b-half-4;center++){
      let head=0,foot=0,l=0,c=0,r=0;
      for(let x=center-half;x<center+half;x++){
       head+=+(Math.max(dark(x,back),dark(x,back-1),dark(x,back-2))>12);
       foot+=+(Math.max(dark(x,top),dark(x,top-1))>12)
      }
      if(foot<half*1.45||head<half*1.3)continue;
      const side=(x,y)=>+(Math.max(dark(x-1,y),dark(x,y),dark(x+1,y))>9);
      for(let y=top;y<=back;y++){l+=side(center-half,y);c+=side(center,y);r+=side(center+half,y)}
      if(Math.min(l,c,r)<height*.6)continue;
      const v=(l+c+r)/height+(head+foot)/(2*half)-.24*Math.abs(height/unit-2.04)-.22*Math.abs(half/unit-1.32);
      if(v>score){score=v;bed={left:center-half,right:center+half,top,back,center}}
     }
    }
   }
   if(bed)for(let y=bed.top;y<split;y++)for(let x=bed.left;x<=bed.right;x++)grid[y*w+x]=2
  }
  // Isolated dense outlines between the bed and facade are usually low
  // furnishings. Reserve their footprint without assigning a furniture type.
  let low;
  if(bed&&glass){
   const candidates=[];
   for(let y=y0+Math.ceil(.43*unit);y<bed.top-unit*.52;y++)for(let x=Math.floor(bed.center-unit);x<bed.center+unit;x++){
    let n=0;for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)n+=+(dark(x+i,y+j)>12);
    if(n>=9)candidates.push([x,y])
   }
   if(candidates.length>8){
    const xs=candidates.map(t=>t[0]).sort((a,b)=>a-b),ys=candidates.map(t=>t[1]).sort((a,b)=>a-b);
    const x=xs[xs.length>>1],y=ys[ys.length>>1],r=Math.round(unit*.48);
    low={x,y,r};
    for(let j=y-r;j<=y+r;j++)for(let i=x-r;i<=x+r;i++)if(!grid[j*w+i])grid[j*w+i]=3
   }
  }
  const m={w,h,grid,unit,y0,y1,split,glass,bed,low,entrance,heavy};
  return navigate(m)
 }
 function navigate(m){
  const {w,h,grid,unit,entrance,y0,y1}=m,n=w*h;
  const clearance=new Float32Array(n),at=i=>({x:i%w+.5,y:Math.floor(i/w)+.5});
  const id=({x,y})=>Math.floor(y)*w+Math.floor(x),radius=Math.max(1.25,unit*.19);
  for(let i=0;i<n;i++)clearance[i]=grid[i]?0:1e4;
  for(const d of [1,-1])for(let i=d===1?w+1:n-w-2;i>=w+1&&i<n-w-1;i+=d){
   clearance[i]=Math.min(clearance[i],clearance[i-d]+1,clearance[i-w*d]+1,clearance[i-(w+1)*d]+1.414,clearance[i-(w-1)*d]+1.414)
  }
  const free=p=>p.x>=1&&p.y>=1&&p.x<w-1&&p.y<h-1&&clearance[id(p)]>radius;
  const clear=(a,b)=>{
   if(!free(a)||!free(b))return false;
   // Traverse every touched cell, including both sides of an exact corner.
   let x=Math.floor(a.x),y=Math.floor(a.y);
   const tx=Math.floor(b.x),ty=Math.floor(b.y),dx=b.x-a.x,dy=b.y-a.y;
   const sx=Math.sign(dx),sy=Math.sign(dy),ax=Math.abs(1/dx),ay=Math.abs(1/dy);
   let u=sx?(sx>0?x+1-a.x:a.x-x)*ax:Infinity,v=sy?(sy>0?y+1-a.y:a.y-y)*ay:Infinity;
   while(x!==tx||y!==ty){
    if(x!==tx&&y!==ty&&Math.abs(u-v)<1e-8&&
     (clearance[y*w+x+sx]<=radius||clearance[(y+sy)*w+x]<=radius))return false;
    if(y===ty||x!==tx&&u<=v){x+=sx;u+=ax}else{y+=sy;v+=ay}
    if(clearance[y*w+x]<=radius)return false
   }
   return true
  };
  const seen=new Uint8Array(n),components=[];
  const moves=[1,-1,w,-w,w+1,w-1,1-w,-1-w];
  for(let i=0;i<n;i++)if(!seen[i]&&clearance[i]>radius){
   const list=[i];seen[i]=1;
   for(let k=0;k<list.length;k++)for(const d of moves){
    const next=list[k]+d;
    if(!seen[next]&&clearance[next]>radius&&clear(at(list[k]),at(next))){seen[next]=1;list.push(next)}
   }
   components.push(list)
  }
  const cells=components.sort((a,b)=>b.length-a.length)[0];
  if(!cells||cells.length<unit*unit*5)return;
  const best=fn=>{let idx,max=-Infinity;for(const i of cells){const s=fn(at(i),clearance[i]);if(s>max){idx=i;max=s}}return at(idx)};
  const origin=best((p,c)=>entrance?-dist(p,entrance)+Math.min(unit*.5,c)*1.5:1.5*c+Math.abs(p.y-y0));
  const goal=best((p,c)=>dist(origin,p)+Math.min(unit,c)*2.2-(m.glass?Math.abs((m.low?m.low.x+Math.sign(origin.x-m.low.x)*unit*1.16:(m.glass.l+m.glass.r)/2)-p.x)*.86:0));
  if(dist(goal,origin)<unit*2||m.heavy&&(!entrance||origin.y<m.split||goal.y>m.split))return;
  function route(from,to){
   if(!free(from)||!free(to))return;
   // Dijkstra with a comfort cost away from walls, then conservative
   // shortcuts and two rounds of corner cutting checked against the mask.
   const start=id(from),end=id(to),prev=new Int32Array(n).fill(-1),g=new Float32Array(n).fill(Infinity);
   const open=[start],closed=new Uint8Array(n);g[start]=0;
   while(open.length){
    let pos=0;for(let k=1;k<open.length;k++)if(g[open[k]]<g[open[pos]])pos=k;
    const i=open[pos];open[pos]=open.at(-1);open.pop();closed[i]=1;
    if(i===end)break;
    for(const d of moves){
     const j=i+d;
     if(closed[j]||clearance[j]<=radius||!clear(at(i),at(j)))continue;
     const cost=g[i]+(Math.abs(d)===w||Math.abs(d)===1?1:1.414)*(1+Math.pow(unit*.29/clearance[j],2));
     if(cost>=g[j])continue;
     if(!isFinite(g[j]))open.push(j);
     g[j]=cost;prev[j]=i
    }
   }
   if(!closed[end])return;
   const raw=[];for(let k=end;k!==start;k=prev[k])raw.push(at(k));
   raw.push(at(start));raw.reverse();
   let points=[from];
   for(let i=0;i<raw.length;){
    let j=Math.min(i+Math.max(3,Math.round(unit*1.45)),raw.length-1);
    while(j>i&&!clear(points.at(-1),raw[j]))j--;
    if(clear(points.at(-1),raw[j]))points.push(raw[j]);else return;
    i=j+1
   }
   if(clear(points.at(-1),to))points.push(to);else return;
   for(let r=0;r<3;r++){
    const out=[from];
    for(let i=1;i<points.length-1;i++){
     const a=mix(points[i-1],points[i],.72),b=mix(points[i],points[i+1],.28);
     if(clear(a,b))out.push(a,b);else out.push(points[i])
    }
    out.push(to);points=out
   }
   const arc=[0];for(let k=1;k<points.length;k++)arc[k]=arc[k-1]+dist(points[k],points[k-1]);
   const length=arc.at(-1);if(length<.2)return;
   const sample=d=>{
    d=clamp(d,0,length);
    let k=1;while(k<arc.length-1&&arc[k]<d)k++;
    return mix(points[k-1],points[k],(d-arc[k-1])/(arc[k]-arc[k-1]||1))
   };
   // Blend headings across a wide look-ahead, never rotate in discrete steps.
   function pose(t){
    t=clamp(t,0,1);
    const progress=m.bed&&to===goal?1-(1-t)**1.57:t;
    const d=length*(progress-Math.sin(progress*2*Math.PI)*.095),p=sample(d);
    let x=0,y=0;
    for(let k=-5;k<=5;k++){
     const b=d+unit*(k*.18+.26),a=sample(b-unit*.55),c=sample(b+unit*.55),weight=6-Math.abs(k);
     x+=(c.x-a.x)*weight;y+=(c.y-a.y)*weight
    }
    let yaw=Math.atan2(x,-y);
    if(m.bed&&to===goal){
     const look=clamp((t-.45)/.55,0,1),side=Math.sign(m.bed.center-origin.x);
     yaw+=wrap(side*2.59-yaw)*look*look*(3-2*look)
    }
    return {...p,yaw,pitch:-.125-(m.bed?.105:0)*Math.sin(t*Math.PI*.56),bob:.009*Math.sin(d/unit*9)*Math.sin(t*Math.PI)}
   }
   return {points,length,pose,duration:clamp(length/unit*2.15,5,29)}
  }
  const path=route(origin,goal);
  if(!path)return;
  return Object.assign(m,{path,origin,goal,clear,free,route,clearance})
 }
 root.SNLayout=Object.freeze({read,trace,navigate,angle,wrap,dist,mix,clamp})
})(window);
