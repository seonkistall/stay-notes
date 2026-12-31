(function(root){
 'use strict';
 const {read,wrap,clamp}=root.SNLayout,{renderer,map}=root.SNFloor;
 const make=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 function movie(m,plan,photo,hotel,room,create=make){
  const engine=renderer(m,root.SNFloor.palette(photo,create)),a=create(1280,820),b=create(470,Math.round(470*m.h/m.w)),cx=a.getContext('2d'),bx=b.getContext('2d');
  const draw=(x,t)=>{
   const p=m.path.pose(t);engine.draw(cx,p);map(bx,m,plan,p);
   x.fillStyle='#102d29';x.fillRect(0,0,1920,1080);
   const label=(s,u,v,size,color='#fff',width=1300)=>{x.fillStyle=color;x.font='600 '+size+'px "Noto Sans CJK KR",system-ui,sans-serif';x.fillText(String(s),u,v,width)};
   label('STAY NOTES     /     WALKTHROUGH',48,61,24,'#9edbc4');
   label(hotel+'   ·   '+room,48,129,43);
   label('3D 구조 추정   ·   비공개 검토용',1392,81,30,'#c8ede2',470);
   x.drawImage(a,48,166);x.fillStyle='#fff';x.fillRect(1376,166,496,820);
   const scale=Math.min(460/photo.width,287/photo.height);
   x.drawImage(photo,1624-photo.width*scale/2,180+(287-photo.height*scale)/2,photo.width*scale,photo.height*scale);
   label('호텔 제공 사진',1400,504,23,'#28423b');
   const k=Math.min(440/b.width,386/b.height);
   x.drawImage(b,1624-b.width*k/2,533+(386-b.height*k)/2,b.width*k,b.height*k);
   label('공식 도면과 추정 경로',1400,961,23,'#28423b');
   x.fillStyle='#34554d';x.fillRect(48,982,1280,5);x.fillStyle='#54dbad';x.fillRect(48,982,1280*t,5);
   label('도면에서 추정한 공간입니다. 실제 배치와 재질, 가구, 통행 가능 구역은 다를 수 있습니다.',48,1045,26,'#b6d7cd',1770)
  };
  draw.dispose=()=>{engine.dispose();a.width=b.width=1};return draw
 }
 const markup=()=>`<section class="panel stack explore" id="floor-view" hidden>
 <div class="spread"><div><h2>객실 안을 걸어보세요</h2><small id="geometry-kind"></small></div><button type="button" id="floor-toggle" class="small">접기</button></div>
 <div class="floor-grid" id="floor-body"><div class="stack">
 <div class="walkScreen"><canvas width="832" height="512" tabindex="0" id="floor-live" aria-label="추정 3D 객실. 드래그로 시선을 돌리고 W A S D로 이동하세요."></canvas><span class="onScreen">도면 기반 3D 추정</span></div>
 <div class="transport"><button class="primary small" id="floor-play">자동 걷기</button><input type="range" min="0" max="1000" value="0" id="floor-seek" aria-label="자동 이동 위치"><output id="floor-time"></output></div>
 <div class="row floor-pad"><button class="small" id="floor-forward">앞으로</button><button class="small" id="floor-back">뒤로</button><button class="small" id="floor-reset">시작점</button><button class="small" id="floor-video">검토 영상 만들기</button></div>
 <small>드래그로 시선을 돌리세요. 이동은 W A S D 또는 방향키를 쓰거나 앞뒤 버튼을 누르세요.</small>
 <video playsinline controls muted hidden id="floor-film" controlslist="nodownload"></video></div>
 <div class="stack floor-rail"><div class="spread"><h3>호텔 제공 사진</h3><button id="floor-swap" class="small">다음 사진</button></div><button id="floor-compare" aria-label="호텔 원본 사진 확대"><img alt="같은 객실의 호텔 제공 사진" id="floor-shot"></button>
 <h3>도면에서 갈 곳을 누르세요</h3><canvas id="floor-map" aria-label="호텔 제공 도면과 이동 경로"></canvas>
 <small id="floor-notice" role="status">초록색 화살표가 현재 시선입니다.</small></div></div>
 <small>벽과 가구는 도면의 선을 바탕으로 추정했습니다. 실제 치수와 배치, 재질, 통행 가능한 범위는 다를 수 있습니다.</small></section>`;
 async function mount(host,g,title,{inspect,wake,report,autoplay=true}){
  const $=id=>host.querySelector('#'+id);
  const image=new Image();image.src=g.originalPlan.data;await image.decode();
  if(!host.isConnected)return;
  const photos=g.photos.filter(p=>p.include!==false&&p.roomSource===g.originalPlan.roomSource&&p.room===g.originalPlan.room);
  if(!photos.length)return;
  const m=read(image,photos[0].facts);if(!m||!host.isConnected)return;
  const stage=$('floor-live'),screen=stage.getContext('2d'),canvas=$('floor-map'),mapCtx=canvas.getContext('2d');
  canvas.width=480;canvas.height=Math.round(480*m.h/m.w);
  const sample=new Image();sample.src=photos[0].data;
  try{await sample.decode()}catch{}
  if(!host.isConnected)return;
  const colors=sample.naturalWidth?root.SNFloor.palette(sample,make):{};
  const engine=renderer(m,colors),keys=new Set(),body=$('floor-body'),seek=$('floor-seek'),play=$('floor-play'),notice=$('floor-notice');
  const ctrl=new AbortController(),on=(el,k,fn)=>el.addEventListener(k,fn,{signal:ctrl.signal});
  let route=m.path,p=route.pose(0),t=0,auto=false,raf=0,last=0,drag=null,custom=false,blob='',job,index=0,baseAngle=0,basePitch=0,v=0,side=0,turn=0;
  let aim=p.yaw,tilt=p.pitch,turnIn=0,createOnFinish=!!m.bed&&!navigator.connection?.saveData;
  const stop=()=>{auto=false;play.textContent=t>=1?'다시 걷기':'자동 걷기'};
  const halt=()=>{stop();keys.clear();drag=null;v=side=turn=0;aim=p.yaw;tilt=p.pitch};
  const draw=()=>{
   engine.draw(screen,p);map(mapCtx,m,image,p,route);
   seek.value=Math.round(t*1000);$('floor-time').textContent=Math.round(t*route.duration)+' / '+Math.round(route.duration)+'초'
  };
  const schedule=()=>{if(!raf&&!ctrl.signal.aborted&&!body.hidden){last=performance.now();raf=requestAnimationFrame(frame)}};
  function frame(now){
   raf=0;if(document.hidden||body.hidden||!host.isConnected){halt();return}
   const dt=clamp((now-last)/1000,0,auto ? .115 : .067);last=now;
   if(auto){
    if(turnIn>0){
     const target=route.pose(0),a=clamp(turnIn,0,1),s=a*a*(3-2*a);
     p.yaw=target.yaw+wrap(baseAngle-target.yaw)*s;p.pitch=target.pitch*(1-s)+basePitch*s;
     turnIn=Math.max(0,turnIn-dt/Math.max(.54,Math.abs(wrap(target.yaw-baseAngle))*1.13))
    }else{
     t=Math.min(1,t+dt/route.duration);
     p=route.pose(t)
    }
    aim=p.yaw;tilt=p.pitch;
    if(t===1){
     stop();if(custom)notice.textContent='선택한 위치에 도착했습니다.';
     if(!custom&&createOnFinish&&!job&&!blob&&!document.hidden)video.click()
    }
   }else{
    const held=(...all)=>+all.some(x=>keys.has(x)),blend=1-Math.exp(-dt*10);
    v+=((held('KeyW','ArrowUp')-held('KeyS','ArrowDown'))-v)*blend;
    side+=((held('KeyD')-held('KeyA'))-side)*blend;
    turn+=((held('ArrowRight')-held('ArrowLeft'))-turn)*blend;aim+=turn*dt*1.4;
    p.yaw+=wrap(aim-p.yaw)*blend;p.pitch+=(tilt-p.pitch)*blend;p.bob=0;
    const stride=dt*m.unit*.95/Math.max(1,Math.hypot(v,side)),s=Math.sin(p.yaw),c=Math.cos(p.yaw);
    const x=p.x+stride*(s*v+c*side),y=p.y+stride*(-c*v+s*side);
    if(m.clear(p,{x,y}))Object.assign(p,{x,y});else if(m.clear(p,{x,y:p.y}))p.x=x;else if(m.clear(p,{x:p.x,y}))p.y=y
   }
   draw();
   if(auto||keys.size||Math.abs(v)+Math.abs(side)+Math.abs(turn)+Math.abs(wrap(aim-p.yaw))+Math.abs(tilt-p.pitch)>.001)raf=requestAnimationFrame(frame)
  }
  const reset=()=>{halt();custom=false;t=0;turnIn=0;notice.textContent='초록색 화살표가 현재 시선입니다.';route=m.path;p=route.pose(0);aim=p.yaw;tilt=p.pitch;draw()};
  const start=()=>{if(auto){stop();return}wake();if(t>=1||Math.hypot(p.x-route.pose(t).x,p.y-route.pose(t).y)>.15)reset();
   keys.clear();auto=true;play.textContent='일시 정지';schedule()};
  function walk(target){
   const path=m.route(p,target);
   if(!path){notice.textContent='연결된 통로를 찾지 못했습니다. 벽에서 떨어진 빈 곳을 눌러보세요.';return}
   halt();custom=true;route=path;baseAngle=p.yaw;basePitch=p.pitch;t=0;turnIn=1;
   notice.textContent='선택한 위치로 이동합니다.';start()
  }
  function expand(show){body.hidden=!show;$('floor-toggle').textContent=show?'접기':'도면 탐색 열기';if(show){wake();draw()}else halt()}
  on($('floor-toggle'),'click',()=>expand(body.hidden));
  on(play,'click',start);on($('floor-reset'),'click',reset);
  on(seek,'input',()=>{halt();turnIn=0;t=Number(seek.value)/1000;p=route.pose(t);aim=p.yaw;tilt=p.pitch;draw()});
  on(canvas,'click',ev=>{const box=canvas.getBoundingClientRect();walk({x:m.w*(ev.clientX-box.left)/box.width,y:m.h*(ev.clientY-box.top)/box.height})});
  on(stage,'pointerdown',e=>{wake();halt();stage.focus({preventScroll:true});stage.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId,yaw:p.yaw,pitch:p.pitch}});
  on(stage,'pointermove',e=>{
   if(drag?.id!==e.pointerId)return;
   aim=drag.yaw-(e.clientX-drag.x)*3/stage.clientWidth;tilt=clamp(drag.pitch+(e.clientY-drag.y)*2/stage.clientHeight,-.82,.65);schedule()
  });
  on(stage,'lostpointercapture',()=>{drag=null});
  on(stage,'keydown',ev=>{if(!['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(ev.code))return;
   ev.preventDefault();wake();stop();keys.add(ev.code);schedule()});
  on(stage,'keyup',ev=>keys.delete(ev.code));on(stage,'blur',()=>keys.clear());
  for(const [id,code] of [['floor-forward','KeyW'],['floor-back','KeyS']]){
   const b=$(id);
   on(b,'pointerdown',ev=>{b.setPointerCapture(ev.pointerId);wake();stop();keys.add(code);v=code==='KeyW'?.86:-.86;schedule()});
   on(b,'lostpointercapture',()=>keys.delete(code));
   on(b,'click',ev=>{if(!ev.detail){stop();v=code==='KeyW'?1:-1;schedule()}})
  }
  on(document,'visibilitychange',()=>{if(document.hidden)halt()});on(window,'blur',()=>keys.clear());
  const shot=()=>{$('floor-shot').src=photos[index].data;$('floor-swap').textContent=(index+1)+' / '+photos.length+'  다음'};
  on($('floor-swap'),'click',()=>{index=(index+1)%photos.length;shot()});$('floor-swap').hidden=photos.length<2;shot();
  on($('floor-compare'),'click',()=>{halt();inspect(photos[index])});
  const video=$('floor-video'),player=$('floor-film');
  on(video,'click',async()=>{
   createOnFinish=false;
   if(job){job.abort();return}
   halt();wake();job=new AbortController();let scene;
   try{
    const photo=photos[index],im=new Image();im.src=photo.data;await im.decode();
    if(ctrl.signal.aborted)return;
    scene=movie(m,image,im,title,g.name);
    const file=await root.SNStudio.floorMovie(scene,photo,m.path.duration,tr=>{video.textContent='영상 제작 '+Math.round(tr*100)+'% · 취소'},job.signal);
    if(ctrl.signal.aborted||job.signal.aborted)return;
    if(!file.size)throw Error('브라우저에서 영상을 생성하지 못했습니다.');
    if(blob)URL.revokeObjectURL(blob);blob=URL.createObjectURL(file);player.src=blob;player.hidden=false;
    notice.textContent='검토 영상이 완성됐습니다.';report('도면 검토 영상 완성');player.play().catch(()=>{})
   }catch(err){if(err.name!=='AbortError')notice.textContent=err.message}
   finally{job=null;video.textContent='검토 영상 만들기';scene?.dispose()}
  });
  host.hidden=false;
  $('geometry-kind').textContent=m.bed?'공식 도면과 사진 색상 · 침대와 통로 추정':'공식 도면 · 벽 윤곽만 추정, 가구 미반영';
  expand(!!m.bed);
  if(autoplay&&m.bed&&!matchMedia('(prefers-reduced-motion: reduce)').matches)start();
  report(m.bed?'도면에서 침대와 통로 추정':'도면에서 벽 윤곽 추정');
  return {pause:halt,dispose(){ctrl.abort();cancelAnimationFrame(raf);engine.dispose();job?.abort();if(blob)URL.revokeObjectURL(blob)}}
 }
 root.SNExplore=Object.freeze({mount,markup,movie})
})(window);
