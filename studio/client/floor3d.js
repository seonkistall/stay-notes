// First-person architectural study. All visible surfaces share metric-scale
// world coordinates and a depth buffer, including the moving camera and floor.
// Colours and heights are illustrative. The original photo is shown separately.
(function(root){
 'use strict';
 const {clamp}=root.SNLayout,PI=Math.PI;
 const shade=(rgb,v)=>rgb.map(n=>Math.min(255,n*v));
 function texture(w,h,pixel){
  const a=new Uint32Array(w*h);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const c=pixel((i+.5)/w,(j+.5)/h,i,j);
   a[j*w+i]=0xff000000|clamp(c[0],0,255)|clamp(c[1],0,255)<<8|clamp(c[2],0,255)<<16
  }
  return {a,w,h}
 }
 const plain=(c)=>texture(1,1,()=>c);
 // Derive the material colours from a room-matched photo. Trim bright window
 // pixels and very dark shadows; keep strong colour casts out of the model.
 function palette(im,create){
  if(!im)return {};
  const c=create(80,56),g=c.getContext('2d');
  g.drawImage(im,0,0,80,56);
  const a=g.getImageData(0,0,80,56).data;
  const bins={floor:[],wood:[],fabric:[],walls:[]},base={floor:[192,172,152],wood:[129,92,65],fabric:[151,119,101],walls:[238,230,214]};
  for(let j=0;j<a.length;j+=4){
   const r=a[j],b=a[j+2],v=a[j+1],s=(r+2*v+b)*.25,y=(j>>2)/4480;
   if(s<30||s>245||Math.abs(r-b)>95||v-r>18||b-v>18)continue;
   const p=[r,v,b];
   if(y>.76&&s<187&&Math.abs(r-b)<45)bins.floor.push(p);
   if(s<103&&r>v&&v>b)bins.wood.push(p);
   if(y>.52&&s>84&&s<181&&r-v>4&&v>=b)bins.fabric.push(p);
   if(y<.42&&s>148&&Math.abs(r-b)<42)bins.walls.push(p)
  }
  for(const k of Object.keys(bins)){
   const bin=bins[k];if(bin.length<16)continue;
   const factor=k==='walls'?.23:k==='wood'?.5:.67;
   base[k]=base[k].map((v,i)=>{
    const list=bin.map(q=>q[i]).sort((a,b)=>a-b),sample=list[Math.floor(list.length*.60)];
    return Math.round(v+factor*(sample-v))
   })
  }
  c.width=1;return base
 }
 function build(m,colors={}){
  const {w,h,unit:u,grid,y0,y1,bed,low,glass,entrance,split}=m,H=2.72*u;
  const faces=[];
  let seed=338;
  const noise=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)-.5;
  const quad=(a,b,c,d,t,light=1,s=1)=>faces.push({v:[[...a,0,1],[...b,s,1],[...c,s,0],[...d,0,0]],t,light});
  function vertical(x,y,X,Y,z,Z,t,l=1,rep=1){
   quad([x,y,z],[X,Y,z],[X,Y,Z],[x,y,Z],t,l,rep)
  }
  const wood=texture(128,64,(x,y)=>shade(colors.wood||[132,94,66],1+.025*Math.sin(x*78+.8*Math.sin(y*3))+.09*noise()));
  const dark=plain([61,51,45]),brass=plain([192,154,99]),milk=plain([242,235,221]);
  const wall=texture(128,256,(x,y)=>{
   const c=y<.018?[206,194,173]:y>.968?[108,85,67]:y>.96?[171,146,120]:colors.walls||[238,230,214];
   return shade(c,(.85+.15*Math.sin(PI*y)**.45+.012*noise())*(y>.937&&y<.96?.93:1))
  });
  const sash=texture(448,240,(x,y)=>{
   if(x<.081||x>.919)return shade([220,201,173],.92+.1*Math.cos(PI*66*x)+.025*noise());
   if(y<.04||y>.967||Math.abs(x-.5)<.007||Math.abs((x-.08)% .21)<.007||x>.905)return [70,66,60];
   const l=clamp(y*1.85,0,1);
   return [161+90*l,211+41*l,226+25*l]
  });
  const door=texture(120,192,(x,y)=>{
   if(Math.min(x,1-x)<.06||y<.16)return [89,70,53];
   if(x>.12&&x<.36&&y>.56&&y<.586)return [207,167,109];
   return shade([143,106,81],.95+.045*Math.sin(123*x+.5*Math.cos(y))+.06*noise())
  });
  const zenith=texture(96,96,(x,y)=>shade([247,240,227],.965+.02*Math.sin(PI*x)*Math.sin(PI*y)));
  const floor=texture(w*4,h*4,(x,y,i,j)=>{
   const xx=x*w,yy=y*h,c=m.clearance[Math.floor(yy)*w+Math.floor(xx)]/u;
   const slat=Math.floor(5*xx/u),edge=5*xx/u-slat;
   const joints=edge<.065||((yy/u+slat*.49)%1.72)<.018;
   const glow=glass?Math.max(0,1-(yy-y0)/(5.8*u)):0;
   let shadeNear=.68+.32*(1-Math.exp(-3.4*c));
   const cast=glass&&(xx-.35*(yy-y0)>glass.l&&xx-.35*(yy-y0)<glass.r);
   const soft=bed&&yy<split,base=soft?colors.floor||[195,179,162]:[190,168,141];
   const pattern=soft?.99+.033*Math.sin(xx*8)*Math.cos(yy*7)+noise()*.08:.91+.047*Math.sin(slat*54.35)+noise()*.038;
   if(low)shadeNear*=1-.14*Math.exp(-((xx-low.x)**2+(yy-low.y)**2)/(1.35*low.r**2));
   return shade(base,shadeNear*(pattern+(cast?.26:.12)*glow)*(joints&&!soft?.84:1))
  });
  quad([0,h,0],[w,h,0],[w,0,0],[0,0,0],floor);
  quad([0,h,H],[w,h,H],[w,0,H],[0,0,H],zenith);
  function box(x,y,X,Y,z,Z,mat,top=mat,l=1){
   if(x>=X||y>=Y||z>=Z)return;
   vertical(x,y,X,y,z,Z,mat,l*.93);vertical(x,Y,X,Y,z,Z,mat,l*.8);
   vertical(x,y,x,Y,z,Z,mat,l*.74);vertical(X,y,X,Y,z,Z,mat,l*.86);
   quad([x,Y,Z],[X,Y,Z],[X,y,Z],[x,y,Z],top,l);
   if(z>0)quad([x,Y,z],[X,Y,z],[X,y,z],[x,y,z],mat,.64*l)
  }
  for(const horiz of [true,false])for(const sign of [-1,1]){
   const W=horiz?w:h,B=horiz?h:w;
   const edge=(i,j)=>{const k=horiz?j*w+i:i*w+j;return i<W&&grid[k]===1&&grid[k+(horiz?w:1)*sign]!==1};
   for(let j=1;j<B-1;j++)for(let i=0;i<W;){
    if(!edge(i,j)){i++;continue}
    const start=i,pos=j+(sign===1?1:0);
    while(i<W&&edge(i,j))i++;
    const y=horiz?pos:(i+start)*.5;
    const lum=(horiz?sign===1?.94:.83:sign===1?.92:.865)+.063*(1-(y-y0)/(y1-y0));
    if(horiz)vertical(start,pos,i,pos,0,H,wall,lum);
    else vertical(pos,start,pos,i,0,H,wall,lum)
   }
  }
  if(glass){
   const {l,r,y}=glass;
   vertical(l,y+1.2,r,y+1.2,0,H,sash);
   box(l,y+1,r,y+1.6,H*.95,H,wood);
   box(l,y+1,r,y+1.52,0,H*.035,dark)
  }
  if(m.heavy&&entrance){
   const {x}=entrance;
   vertical(x-.52*u,y1-.18,x+.52*u,y1-.18,0,H*.93,door)
  }
  if(bed){
   const {left:a,right:b,center,top,back}=bed;
   const throwMat=texture(72,36,(x,y)=>shade(colors.fabric||[151,119,101],.94+.08*Math.sin(x*61)*Math.sin(PI*y)+.055*noise()));
   const linen=texture(112,112,(x,y)=>shade([248,242,232],.85+.14*Math.sin(PI*x)**.44+.021*Math.sin(48*x+3*y)+.02*noise()));
   box(a-.46*u,back,b+.46*u,back+1.7,0,1.17*u,wood);
   box(a-.4*u,back-.13,b+.4*u,back,.78*u,1.12*u,dark);
   box(a-.46*u,back-.08,b+.46*u,back+1.7,1.17*u,1.195*u,brass);
   for(const [l,r] of [[a,center-.25],[center+.25,b]]){
    box(l+.42,top+.52,r-.42,back,.02*u,.36*u,dark);
    box(l,top,r,back,.25*u,.55*u,linen,linen);
    box(l-.12,top-.1,r+.12,back-.47*u,.43*u,.607*u,linen);
    box(l-.16,top+.15*u,r+.16,top+.71*u,.35*u,.624*u,throwMat);
    // Smooth bolsters built from a succession of curved strips.
    for(let k=0;k<12;k++){
     const t=k/12,v=(k+1)/12;
     const vertex=(t,j)=>[l+(.1+.8*t)*(r-l),back+(-.53+j*.44)*u,u*(.57+.2*Math.sin(PI*t)**.4+.09*j)];
     quad(vertex(t,0),vertex(v,0),vertex(v,1),vertex(t,1),milk,1-.16*Math.abs(2*t-1));
     vertical(vertex(t,0)[0],back-.53*u,vertex(v,0)[0],back-.53*u,.54*u,vertex(t,0)[2],linen,.88)
    }
   }
   // Contact shadows and seam above the headboard.
   box(a-.45*u,back+.05,b+.45*u,back+1.45,1.195*u,1.235*u,dark);
   for(const x of [a-.32*u,b+.32*u]){
    box(x-.25*u,back-.6*u,x+.25*u,back,0,.51*u,wood);
    box(x-.03*u,back-.34*u,x+.03*u,back-.28*u,.51*u,.97*u,brass);
    box(x-.14*u,back-.45*u,x+.14*u,back-.17*u,.79*u,1.04*u,plain([255,222,171]))
   }
  }
  if(low){
   const {x,y,r}=low;
   box(x-.22*r,y-.22*r,x+.22*r,y+.22*r,.0,.48*u,dark);
   box(x-r,y-r,x+r,y+r,.45*u,.51*u,wood)
  }
  return faces
 }
 // Clip against the eye plane before division. Interpolate 1/z, u/z, v/z
 // per scanline; the z-buffer also handles views under the furniture.
 function renderer(m,colors){
  const faces=build(m,colors);
  let frame,depth;
  function draw(ctx,pose){
   const {width:W,height:H}=ctx.canvas;
   if(!frame||frame.width!==W||frame.height!==H){frame=ctx.createImageData(W,H);depth=new Float32Array(W*H)}
   const rgb=new Uint32Array(frame.data.buffer);rgb.fill(0xffe8ebec);depth.fill(0);
   const f=Math.max(W*.566,H*.83),eye=m.unit*(1.51+(pose.bob||0)),near=m.unit*.036;
   const C=Math.cos(pose.yaw),S=Math.sin(pose.yaw),c=Math.cos(pose.pitch),s=Math.sin(pose.pitch);
   function transform([x,y,z,u,v]){
    x-=pose.x;y-=pose.y;z-=eye;
    const d=S*x-C*y;
    return [C*x+S*y,c*z-s*d,c*d+s*z,u,v]
   }
   function triangle(a,b,d,mat,lum){
    if(b[1]<a[1])[a,b]=[b,a];if(d[1]<b[1])[d,b]=[b,d];if(b[1]<a[1])[a,b]=[b,a];
    const first=Math.max(0,Math.ceil(a[1]-.5)),last=Math.min(H,Math.ceil(d[1]-.5));
    if(first>=last||Math.max(a[0],b[0],d[0])<0||Math.min(a[0],b[0],d[0])>=W)return;
    const {a:tex,w,h}=mat;
    for(let j=first;j<last;j++){
     const y=j+.5,p=y<b[1]?a:b,q=y<b[1]?b:d;
     const t=(y-a[1])/(d[1]-a[1]),t2=(y-p[1])/(q[1]-p[1]);
     let l=a[0]+(d[0]-a[0])*t,r=p[0]+(q[0]-p[0])*t2;
     let z=a[2]+(d[2]-a[2])*t,U=a[3]+(d[3]-a[3])*t,V=a[4]+(d[4]-a[4])*t;
     const dz=(p[2]+(q[2]-p[2])*t2-z)/(r-l),du=(p[3]+(q[3]-p[3])*t2-U)/(r-l),dv=(p[4]+(q[4]-p[4])*t2-V)/(r-l);
     const x0=Math.max(0,Math.ceil(Math.min(l,r)-.5)),end=Math.min(W,Math.ceil(Math.max(l,r)-.5));
     const delta=x0+.5-l;z+=dz*delta;U+=du*delta;V+=dv*delta;
     for(let i=x0,k=j*W+x0;i<end;i++,k++,z+=dz,U+=du,V+=dv){
      if(z<=depth[k])continue;
      depth[k]=z;
      const inv=1/z,ix=Math.max(0,Math.min(w-1,(U*inv*w)|0)),iy=Math.max(0,Math.min(h-1,(V*inv*h)|0)),col=tex[iy*w+ix];
      rgb[k]=0xff000000|((col&255)*lum)|(((col>>>8&255)*lum)<<8)|(((col>>>16&255)*lum)<<16)
     }
    }
   }
   for(const face of faces){
    const v=face.v.map(transform),poly=[];
    for(let i=0;i<4;i++){
     const a=v[i],b=v[(i+1)%4];if(a[2]>=near)poly.push(a);
     if((a[2]>=near)!==(b[2]>=near)){
      const t=(near-a[2])/(b[2]-a[2]);
      poly.push(a.map((n,k)=>n+t*(b[k]-n)))
     }
    }
    for(const p of poly){
     const inv=1/p[2];p[0]=W*.5+f*p[0]*inv;p[1]=H*.5-f*p[1]*inv;p[2]=inv;p[3]*=inv;p[4]*=inv
    }
    for(let i=2;i<poly.length;i++)triangle(poly[0],poly[i-1],poly[i],face.t,face.light)
   }
   ctx.putImageData(frame,0,0)
  }
  return {draw,dispose(){frame=depth=null;faces.length=0}}
 }
 function map(ctx,m,im,p,path=m.path){
  const {width:w,height:h}=ctx.canvas;
  ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);ctx.drawImage(im,0,0,w,h);
  const k=w/m.w;
  ctx.save();ctx.scale(k,h/m.h);ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
  for(const v of path.points)ctx.lineTo(v.x,v.y);
  ctx.strokeStyle='#ffffffeb';ctx.lineWidth=3.8;ctx.stroke();ctx.strokeStyle='#00896d';ctx.lineWidth=1.65;ctx.stroke();
  ctx.translate(p.x,p.y);ctx.rotate(p.yaw);
  ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,17,-2.32,-.82);ctx.closePath();ctx.fillStyle='#018b6d4f';ctx.fill();
  ctx.beginPath();ctx.moveTo(0,-5);ctx.lineTo(3.3,3);ctx.lineTo(0,2);ctx.lineTo(-3.3,3);ctx.closePath();
  ctx.lineWidth=1.4;ctx.strokeStyle='white';ctx.stroke();ctx.fillStyle='#004c40';ctx.fill();ctx.restore()
 }
 root.SNFloor=Object.freeze({renderer,map,palette})
})(window);
