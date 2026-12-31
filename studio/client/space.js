;((host)=>{
'use strict';
const clamp=(a,min=0,max=1)=>Math.min(max,Math.max(min,a)),rgb=(t)=>String(t||'').trim().slice(0,82);
const art='663highland',lic='https://creativecommons.org/licenses/by-sa/3.0/';
const gallery=['room.jpg','lounge.jpg','twin.jpg'];
const sources=gallery.map((_,i)=>'https://commons.wikimedia.org/wiki/File:Relaxia_Mineyama_Kogen_Hotel_Kamikawa_Hyogo_pref'+(22+i)+'n4272.jpg');
const credit='663highland · CC BY-SA 3.0';
const markers=[
 [{type:'창',x0:.325,y0:.185,x1:.715,y1:.58},{type:'침대',x0:.014,y0:.47,x1:.52,y1:.706},{type:'의자',x0:.772,y0:.42,x1:.873,y1:.595}],
 [{type:'창',x0:.56,y0:.25,x1:.88,y1:.632},{type:'침대',x0:.192,y0:.456,x1:.618,y1:.812},{type:'테이블',x0:.612,y0:.572,x1:.74,y1:.699},{type:'의자',x0:.824,y0:.53,x1:.976,y1:.74}],
 [{type:'침대',x0:.014,y0:.438,x1:.41,y1:.93},{type:'침대',x0:.515,y0:.44,x1:.98,y1:.937}]
];
function demoSource(i){
 return {origin:'sample',credit,caption:['창가와 침대','침대 옆에서 본 발코니','침대 두 개'][i],source:sources[i],markers:markers[i],hold:4,cover:i===0,ok:true,motion:'auto',scene:'',demo:true}
}
const cache=new WeakMap();
function validPhoto(p){
 return p&&typeof p.data==='string'&&/^data:image\/(?:jpeg|png|webp);base64,/.test(p.data)
}
async function frameOf(p){
 if(!validPhoto(p))throw Error('사진 형식을 확인하세요.');
 const a=new Image();a.src=p.data;
 try{await a.decode()}catch{throw Error('불러오지 못한 사진이 있습니다. 삭제 후 다시 추가하세요.')}
 if(Math.min(a.naturalWidth,a.naturalHeight)<96)throw Error('너무 작은 사진입니다. 원본 사진을 선택하세요.');
 const k=Math.min(1,(p.projection==='equirectangular'?4608:2100)/Math.max(a.naturalWidth,a.naturalHeight));
 const c=document.createElement('canvas');c.width=Math.round(k*a.naturalWidth);c.height=Math.round(k*a.naturalHeight);
 const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(a,0,0,c.width,c.height);
 const rgba=host.SNVision.prepare(x.getImageData(0,0,c.width,c.height));
 if(k<1)return {img:c,rgba};
 c.width=c.height=1;
 return {img:a,rgba}
}
async function analyze(g){
 const chosen=g.photos.filter(p=>p.include!==false).slice(0,12);
 if(!chosen.length)throw Error('분석할 객실 사진을 선택하세요.');
 const old=cache.get(g);
 if(old&&chosen.length===old.chosen.length&&chosen.every((p,i)=>p===old.chosen[i]&&p.data===old.data[i]))return old.pending;
 const pending=(async()=>{
  const frames=[];
  for(const p of chosen)frames.push(await frameOf(p));
  const inf=host.SNVision.infer(frames.map(f=>f.rgba),chosen);
  return {images:frames.map(f=>f.img),inf,photos:chosen}
 })();
 cache.set(g,{chosen,data:chosen.map(p=>p.data),pending});
 try{return await pending}catch(e){cache.delete(g);throw e}
}
function calibrate(inf,photo){
 const box=photo?.wallBox;
 // An observed opening bounded by the rear wall cannot extend onto the floor.
 if(!box&&Array.isArray(inf.wall)&&Array.isArray(photo?.markers)){
  const [l,t,r,b]=inf.wall;
  let bottom=b;
  for(const m of photo.markers.slice(0,12)){
   if(!m||!['창','창문','문','출입문'].includes(m.type)||![m.x0,m.x1,m.y0,m.y1].every(Number.isFinite))continue;
   if(m.x0>=l&&m.x1<=r&&m.x1>m.x0&&m.y0>=t-.03&&m.y0<m.y1&&m.y1>b&&m.y1-b<.13&&m.y1<.9)bottom=Math.max(bottom,m.y1+.016);
  }
  const furnishings=photo.markers.filter(m=>m&&['침대','의자','테이블','TV','소파','책상','욕조','세면대'].includes(m.type)&&[m.x0,m.x1,m.y1].every(v=>Number.isFinite(v)&&v>=0&&v<=1)&&m.x1>m.x0&&m.y1>t+.16&&m.y1<.97);
  // A visible floor contact cannot be behind the rear wall. If several
  // measured contacts disagree, an interior divider was likely selected.
  // Broaden only the affected sides and keep the horizon inside the bounds.
  if(furnishings.length>=3&&furnishings.filter(m=>m.y1<b).length>=2){
   const floor=Math.min(...furnishings.map(m=>m.y1));
   const rear=clamp(floor-.05,t+.165,b);
   const u=clamp(Math.min(l,...furnishings.map(m=>m.x0)),.025,l);
   const v=clamp(Math.max(r,...furnishings.map(m=>m.x1)),r,.975);
   const horizon=inf.vp||[(u+v)/2,(t+rear)/2];
   const vp=[clamp(horizon[0],u+.31*(v-u),v-.31*(v-u)),clamp(horizon[1],t+.21*(rear-t),t+.66*(rear-t))];
   return {...inf,wall:[u,t,v,rear],vp,adjusted:true,notes:[...inf.notes,'사진에 표시된 가구의 바닥 접점을 기준으로 벽 추정 범위를 보정했습니다.']}
  }
  if(bottom!==b)return {...inf,wall:[l,t,r,bottom]};
 }
 if(!Array.isArray(box)||box.length!==4||!box.every(v=>Number.isFinite(v)&&v>=0&&v<=1)||box[2]-box[0]<.14||box[3]-box[1]<.14)return inf;
 return {...inf,wall:box.slice(),manual:true}
}
function landmarks(plan,photo){
 const accepted=['창','문','침대','소파','테이블','의자','책상','TV','욕조','세면대','주방','출입문','창문'];
 const out=[];
 for(const b of (Array.isArray(photo?.markers)?photo.markers:[]).slice(0,12)){
  if(!b||!accepted.includes(b.type)||![b.x0,b.y0,b.x1,b.y1].every(v=>Number.isFinite(v)&&v>=0&&v<=1)||b.x1<=b.x0||b.y1<=b.y0)continue;
  // Back-project the observed bottom edge onto the estimated floor. A window belongs to a wall.
  const u=(b.x0+b.x1)/2,w=(b.x1-b.x0),back=/창|문/.test(b.type);
  if(!back&&b.y1<=plan.cy+.008)continue;
  const wall=((u<plan.wall[0]||u>plan.wall[2])&&back);
  const z=wall?clamp(((u<plan.cx?plan.bounds.left:plan.bounds.right)*plan.fx)/(u-plan.cx),.05,1):back?1:clamp(plan.eye*plan.f/(b.y1-plan.cy),.08,1);
  const x=clamp(z*(u-plan.cx)/plan.fx,plan.bounds.left,plan.bounds.right);
  out.push({label:b.type,x,z,width:clamp(w*z/plan.fx,.04,plan.width),wall:back})
 }
 return out
}
function anchors(plan,inf){
 const out=[];
 for(const m of inf.matches||[]){
  if(!m.accepted||m.a!==inf.anchor&&m.b!==inf.anchor)continue;
  for(const point of m.landmarks||[]){
   const [u,v]=point.slice(m.a===inf.anchor?0:2);
   const dx=(u-plan.cx)/plan.fx,dy=(plan.cy-v)/plan.f;
   const z=Math.min(1,dx<0?plan.bounds.left/dx:dx>0?plan.bounds.right/dx:1,
    dy<0?-plan.eye/dy:dy>0?(plan.height-plan.eye)/dy:1);
   const x=dx*z;
   if(Number.isFinite(x)&&Number.isFinite(z)&&z>0&&!out.some(a=>Math.hypot(a.x-x,a.z-z)<.035))out.push({x,z});
  }
 }
 return out.slice(0,25)
}
function create(bundle,opts){
 const {images,photos}=bundle,inf=calibrate(bundle.inf,photos[bundle.inf.anchor]);
 const walk=host.SNWalk.create(images,inf,opts),plan=walk.plan,ids=new Set(inf.connected);
 const marks=landmarks(plan,photos[inf.anchor]);
 if(!marks.length&&!inf.manual)for(const cue of inf.cues||[]){
  const m=landmarks(plan,{markers:[{...cue,type:cue.type==='채광부'?'창':'침대'}]})[0];
  if(m)marks.push({...m,label:cue.type==='채광부'?'채광부 추정':'침대 추정',estimated:true})
 }
 const used=photos.filter((p,i)=>ids.has(i));
 const view={walk,inf,plan,marks,features:anchors(plan,inf),photos,used,images,authorized:()=>used.every(p=>p.ok===true&&['sample','hotel','mine'].includes(p.origin)&&(p.origin!=='sample'||p.demo===true))};
 return view;
}
function summary(v){
 const {plan:q,marks,inf}=v;
 return {schema:'stay-walk-1',units:'relative',notice:'사진에 보이는 범위의 추정치입니다. 실측 평면도가 아니며 시점 경로는 통행 가능 여부를 나타내지 않습니다.',
  method:inf.connected.length>1?'다시점 정합':'단일 시점',anchor:inf.anchor+1,matched:inf.connected.map(x=>x+1),fused:v.walk.fused.map(x=>x+1),
  matches:inf.matches.map(m=>({from:m.a+1,to:m.b+1,points:m.inliers,matchedPatches:m.support||0,accepted:m.accepted,duplicate:m.duplicate})),
  wall:inf.wall,adjustedForLandmarks:!!inf.adjusted,corrected:!!inf.manual,detectedEdges:inf.edges,vanishingPoint:inf.vp,notes:inf.notes,room:{bounds:q.bounds,height:q.height},landmarks:marks,projectedFeatures:v.features,roomFacts:v.photos[inf.anchor]?.facts,path:q.path.map((_,i)=>host.SNWalk.camera(q,i/(q.path.length-1),9/16)),
  photos:v.photos.map((p,k)=>({number:k+1,credit:p.credit||p.origin,source:typeof p.source==='string'&&/^https:\/\//.test(p.source)?p.source.split(/[?#]/)[0]:''}))}
}
function floor(x,v,t,aspect=1.6,override){
 const {plan:p,marks,inf}=v,W=x.canvas.width,H=x.canvas.height;
 x.save();x.fillStyle='#f2f7f5';x.fillRect(0,0,W,H);
 const k=Math.min((W-52)/Math.max(p.width,.02),H-104),w=p.width*k,l=(W-w)/2,top=(H-k)/2-5;
 const px=u=>l+(u-p.bounds.left)*k,py=z=>top+k*(1-z),cx=px(0),cy=py(0);
 const line=(a,b,c,d,color,width=1,dash=[])=>{
  x.strokeStyle=color;x.lineWidth=width;x.setLineDash(dash);x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke();x.setLineDash([])
 };
 const dot=(u,y,r,color)=>{x.beginPath();x.arc(u,y,r,0,Math.PI*2);x.fillStyle=color;x.fill()};
 const text=(s,y,color='#355851',font=16)=>{
  x.font='600 '+font+'px "Noto Sans CJK KR", "Malgun Gothic", sans-serif';x.textAlign='center';x.fillStyle=color;x.fillText(s,W/2,y,W-12)
 };
 text('안쪽 벽  ·  보이는 구역',top-21);
 x.fillStyle='#fff';x.fillRect(l,top,w,k);
 x.save();x.beginPath();x.rect(l,top,w,k);x.clip();
 for(let i=1;i<10;i++){
  line(l,top+k*i/10,l+w,top+k*i/10,'#eff4f2');
  line(l+w*i/10,top,l+w*i/10,cy,'#eff4f2')
 }
 // Shade the missing part of the floor, not any inferred adjoining rooms.
 const near=clamp((p.wall[3]-p.cy)/(1-p.cy),0,1);
 const bx=clamp(px(-near*p.cx/p.fx),l,l+w),ex=clamp(px(near*(1-p.cx)/p.fx),l,l+w);
 x.fillStyle='#e9efed';x.beginPath();x.moveTo(l,top);x.lineTo(bx,py(near));x.lineTo(ex,py(near));
 x.lineTo(l+w,top);x.lineTo(l+w,cy);x.lineTo(l,cy);x.closePath();x.fill();
 line(bx,py(near),ex,py(near),'#b3c6be',1,[4,4]);
 const a=host.SNWalk.camera(p,t,aspect,override),u=px(a.x),y=py(a.z);
 const left=a.yaw+Math.atan(a.ax-a.spanX/2),right=a.yaw+Math.atan(a.ax+a.spanX/2);
 const cone=x.createLinearGradient(0,y,0,top);cone.addColorStop(0,'#16ae8d50');cone.addColorStop(1,'#16ae8d0b');
 x.fillStyle=cone;x.beginPath();x.moveTo(u,y);
 for(const angle of [left,right])x.lineTo(u+(y-top)*Math.tan(angle),top);
 x.closePath();x.fill();
 for(const angle of [left,right])line(u,y,u+(y-top)*Math.tan(angle),top,'#5da696',1.3);
 line(u,y,u+(y-top)*Math.tan(a.yaw+Math.atan(a.ax)),top,'#489e89',1.1,[5,5]);x.restore();
 // A side wall outside the source frustum has no observed edge, even when
 // its rear corner is detected. Never close the unknown front boundary.
 function side(start,end,known){
  line(...start,...end,known?'#274e49':'#8aa19b',known?4:2,known?[]:[6,5])
 }
 const seenEdge=i=>inf.manual||!!inf.seen?.[i];
 side([l,top],[l+w,top],seenEdge(1)&&seenEdge(3));
 for(const [xx,sideIdx,cut] of [[l,0,p.bounds.left*p.fx/-p.cx],[l+w,2,p.bounds.right*p.fx/(1-p.cx)]]){
  const yy=py(clamp(cut));side([xx,top],[xx,yy],seenEdge(sideIdx));side([xx,yy],[xx,cy],false)
 }
 side([l,cy],[l+w,cy],false);
 for(const pt of v.features||[]){
  const xx=px(pt.x),yy=py(pt.z);
  dot(xx,yy,4.6,'#fff');dot(xx,yy,3.2,'#b27432')
 }
 const seen=[];
 for(const mark of marks){
  const mw=clamp(mark.width*k,18,p.width*k-3),u=clamp(px(mark.x),l+mw/2+1,l+p.width*k-mw/2-1),y=py(mark.z);
  if(mark.wall){x.fillStyle='#428690';x.fillRect(u-mw/2,y-3,mw,7)}
  else{
   const furniture=(label,w,h)=>{
    x.save();x.translate(u,y);x.lineWidth=1.7;x.strokeStyle='#68958b';x.fillStyle='#d8ebe5';
    const box=(l,t,w,h)=>{x.fillRect(l,t,w,h);x.strokeRect(l,t,w,h)};
    if(label==='테이블'){x.beginPath();x.ellipse(0,0,w/2,h/2,0,0,Math.PI*2);x.fill();x.stroke()}
    else if(label==='침대'){
     box(-w/2,-h/2,w,h);x.fillStyle='#fff';box(-w*.39,-h*.39,w*.34,h*.23);box(w*.05,-h*.39,w*.34,h*.23);
     x.strokeRect(-w/2,-h*.025,w,h*.525)
    }else if(label==='의자'||label==='소파'){
     box(-w/2,-h/2,w,h);x.fillStyle='#f1faf6';box(-w*.35,-h*.22,w*.7,h*.72)
    }else if(label==='TV'){x.fillStyle='#4d776f';box(-w/2,-3,w,6);box(-w*.19,3,w*.38,3)}
    else box(-w/2,-h/2,w,h);
    x.restore()
   };
   const size=clamp(mw,16,mark.estimated?Math.min(w-3,128):mark.label==='침대'?78:52),depth=clamp(size*.61,9,Math.min(48,2*Math.max(4,y-top-1),2*Math.max(4,cy-y-1)));
   if(mark.estimated){
    x.save();x.setLineDash([5,4]);x.strokeStyle='#637f89';x.lineWidth=1.4;x.fillStyle='#e0eaef';
    const pos=clamp(u-size/2,l+2,l+w-size-2);x.fillRect(pos,y-depth/2,size,depth);x.strokeRect(pos,y-depth/2,size,depth);x.restore()
   }else furniture(mark.label,size,depth)
  }
  const tx=clamp(u,55,W-55);
  const offsets=mark.estimated&&!mark.wall?[6,34,-20]:mark.wall?[26,-10,51,76,101,126]:mark.label==='침대'?[-30,44,-54,68,-78]:[-18,32,-42,56,-66,80,104,128];
  const choices=offsets.map(d=>y+d).filter(z=>z>=top+22&&z<cy-8);
  const ly=choices.find(z=>seen.every(([a,b])=>Math.abs(a-tx)>=75||Math.abs(b-z)>=23));
  if(ly===undefined)continue;
  seen.push([tx,ly]);x.font='600 18px "Noto Sans CJK KR", "Malgun Gothic", sans-serif';
  if(Math.abs(ly-y)>34){x.strokeStyle='#88a9a0';x.lineWidth=1;x.beginPath();x.moveTo(u,y);x.lineTo(tx,ly-5);x.stroke()}
  const tw=x.measureText(mark.label).width;
  x.fillStyle='#ffffffeb';x.fillRect(tx-tw/2-4,ly-17,tw+8,21);x.fillStyle='#264d46';x.fillText(mark.label,tx,ly);
 }
 x.lineJoin='round';x.lineCap='round';
 const route=p.path.map(a=>[px(a.x),py(a.z)]);
 for(let i=1;i<route.length;i++)line(...route[i-1],...route[i],i<=t*(route.length-1)?'#08765f':'#78a49c',4);
 dot(cx,cy,6,'#588f81');dot(cx,cy,3,'#fff');
 x.save();x.translate(u,y);x.rotate(a.yaw+Math.atan(a.ax));dot(0,0,14,'#fff');dot(0,0,11,'#076653');
 x.beginPath();x.moveTo(0,-7);x.lineTo(6,6);x.lineTo(0,3);x.lineTo(-6,6);x.closePath();x.fillStyle='#fff';x.fill();x.restore();
 text('실선  감지 경계     ·     점선  추정 범위',cy+33,'#48665f',15);
 if(v.features?.length)text('●  사진 간 공통점의 추정 위치',cy+53,'#92591c',14);
 x.restore()
}
function overlay(ctx,v,t,hotel,room,ad,subs=true){
 const w=ctx.canvas.width,h=ctx.canvas.height,A=h>w,margin=w*.059,font=A?w*.039:h*.039;
 const grad=ctx.createLinearGradient(0,0,0,h);
 grad.addColorStop(0,'rgba(3,15,17,.76)');grad.addColorStop(.27,'rgba(3,15,17,0)');grad.addColorStop(.64,'rgba(3,15,17,0)');grad.addColorStop(1,'rgba(3,15,17,.83)');
 ctx.save();ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
 function line(s,y,size,color='#fff'){ctx.fillStyle=color;ctx.font='600 '+size+'px "Noto Sans CJK KR",system-ui,sans-serif';ctx.fillText(s,margin,y,w-2*margin)}
 const title=v.inf.connected.length>1?'사진 기반 추정 동선':'단일 사진 시점 추정';
 line(title,h*.073,font*.86,'#d1fff2');line(rgb(hotel)||rgb(room)||'객실 둘러보기',h*.073+font*1.58,font*1.26);
 if(ad)line(ad,h*.073+font*3.08,font*.81);
 if(subs)line(rgb(room),h*.843,font);
 const rights=[...new Set(v.used.map(p=>rgb(p.credit)||(p.origin==='mine'?'직접 촬영':'숙소 제공')))].join(' · ');
 line(rights+(v.used.some(p=>p.demo)?' · 투영 편집':''),h*.903,font*.74);
 ctx.fillStyle='#ffffff66';ctx.fillRect(margin,h*.94,w-2*margin,5);ctx.fillStyle='#a8fbe5';ctx.fillRect(margin,h*.94,(w-2*margin)*t,5);
 ctx.restore()
}
function credits(v){
 const license=v.used.some(p=>p.demo&&p.credit===credit)?'\n원본과 변형한 영상·표지의 라이선스는 CC BY-SA 3.0입니다. '+lic+'\n촬영 663highland, 2010년 5월. 사진의 시점을 재투영하고 크기·구도·자막을 편집했습니다.\n':'';
 return '사진에서 확인 가능한 면의 상대적인 구조와 가상 카메라 경로입니다. 실측이나 실제 촬영 영상이 아닙니다.\n'+license+v.used.map(p=>[p.credit||p.origin,p.source].filter(Boolean).join(' · ')).join('\n')
}
host.SNSpace=Object.freeze({analyze,create,summary,floor,overlay,credits,demoSource,gallery,sources,credit,lic});
})(window);
