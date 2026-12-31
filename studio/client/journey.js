(function(root){
 'use strict';
 const icon=path=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
 const playIcon=icon('M7 4l12 8-12 8Z'),pauseIcon=icon('M8 5v14m8-14v14');
 const markup=()=>`<section id="journey" aria-labelledby="journey-mode" hidden>
  <div id="journey-player">
   <div class="jr-stage">
    <canvas id="journey-live" width="1280" height="720" tabindex="0" aria-describedby="journey-help"></canvas>
    <video id="journey-review" aria-label="완성 영상" preload="metadata" muted playsinline controls controlslist="nodownload noremoteplayback" disablepictureinpicture hidden></video>
    <h2 id="journey-mode"></h2>
    <div id="journey-steps" hidden>
     <button type="button" id="journey-direct" aria-pressed="false">직접 걷기</button>
     <button type="button" id="journey-left" aria-label="왼쪽으로 한 걸음" title="왼쪽 (A)">←</button>
     <button type="button" id="journey-forward" aria-label="앞으로 한 걸음" title="앞으로 (W)">↑</button>
     <button type="button" id="journey-back" aria-label="뒤로 한 걸음" title="뒤로 (S)">↓</button>
     <button type="button" id="journey-right" aria-label="오른쪽으로 한 걸음" title="오른쪽 (D)">→</button>
    </div>
    <div class="jr-tools">
     <button type="button" id="journey-center" title="원래 시점" aria-label="원래 시점">${icon('M3 10a9 9 0 1 1 2 8M3 4v6h6M9 12h6m-3-3v6')}</button>
     <button type="button" id="journey-full" title="전체 화면" aria-label="전체 화면">${icon('M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5')}</button>
    </div>
   </div>
   <div id="journey-nav">
    <button type="button" id="journey-play"></button>
    <input type="range" aria-label="룸투어 재생 위치" min="0" max="1000" step="1" value="0" id="journey-seek">
    <span id="journey-time"></span>
   </div>
  </div>
  <div class="jr-body">
   <div class="jr-summary">
    <div class="jr-copy"><strong id="journey-status" role="status"></strong>
     <progress id="journey-progress" max="1" value="0" aria-label="영상 제작 진행률" hidden></progress>
    </div>
    <div class="jr-actions">
     <button type="button" id="journey-detail" hidden></button>
     <button type="button" id="journey-make"></button>
     <button type="button" id="journey-watch" hidden>완성 영상 보기</button>
     <button type="button" id="journey-save" class="primary" hidden>${icon('M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4')}<span>영상 저장</span></button>
    </div>
   </div>
   <small id="journey-help"></small>
   <small id="journey-credit"></small>
  </div>
 </section>`;
 const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
 function secure(raw){
  try{
   const u=new URL(raw);
   return u.protocol==='https:'&&!u.port&&!u.username&&!u.password&&!u.hash&&!/token|password|session|auth|callback|redirect/i.test(u.search)?u.href:''
  }catch{return ''}
 }
 function credits(box,photos){
  const seen=new Set();
  for(const p of photos){
   const src=secure(p.roomSource),license=secure(p.license);
   const author=String(p.credit||'').trim().slice(0,140)||(src?new URL(src).hostname:'');
   const id=JSON.stringify([src,license,author]);
   if(!author&&!license||seen.has(id))continue;
   box.append(seen.size?'  ·  ':'사진  ');seen.add(id);
   const link=(href,text)=>{
    if(!href){box.append(text);return}
    const a=document.createElement('a');a.href=href;a.textContent=text;a.target='_blank';a.rel='noopener noreferrer';box.append(a)
   };
   link(src,author);
   if(license){
    box.append('  /  ');
    link(license,license==='https://creativecommons.org/licenses/by/4.0/'?'CC BY 4.0':license==='https://creativecommons.org/publicdomain/zero/1.0/'?'CC0':'이용 조건')
   }
  }
  box.hidden=!seen.size
 }
 const time=s=>'0:'+String(Math.floor(s)).padStart(2,'0');
 function mount(host,route,{hotel,room,auto,authorized,onPlay,report}){
  const $=id=>host.querySelector('#journey-'+id);
  const canvas=$('live'),cx=canvas.getContext('2d',{alpha:false}),play=$('play'),seek=$('seek'),player=$('player');
  const status=$('status'),make=$('make'),watch=$('watch'),save=$('save'),video=$('review'),progress=$('progress');
  const ctrl=new AbortController(),on=(target,type,fn)=>target.addEventListener(type,fn,{signal:ctrl.signal});
  const reduce=root.matchMedia('(prefers-reduced-motion: reduce)');
  const {photos,mode,duration}=route,sphere=mode==='sphere',multi=mode==='multi',stereo=mode==='stereo';
  const navigable=multi||mode==='pair'||stereo,look=sphere||navigable;
  const depthCount=route.depthIds?.length||0;
  const allowed=()=>photos.length>0&&(photos.every(p=>p.provider==='licensed')||authorized?.()===true);
  const preview=()=>photos.length>0&&photos.every(p=>['official','partner','licensed'].includes(p.provider));
  const modeText=sphere?'360° 파노라마':stereo?'한 시점 · 깊이 보정':look?'사진 '+(route.ids?.length||photos.length)+'장 연결':'기준 사진 안에서 보기';
  const hint=sphere?'한 지점에서 촬영한 360° 사진으로 이동을 추정했습니다.':look?'사진의 공통점으로 약 '+Math.round(route.span)+'° 범위의 움직임을 추정했습니다.':'기준 사진에 보이는 영역만 보여 드립니다. 다른 각도에서 찍은 사진이 있으면 추가해 보세요.';
  $('mode').textContent=modeText;
  $('help').textContent=hint+(look?' 드래그하거나 방향키로 시선을 돌리세요.':'')+
    (depthCount?' 사진 '+depthCount+'장은 깊이 추정에만 사용했습니다.':'')+
    (navigable?' ↑↓로 경로를 따라가세요. 직접 걷기를 누르면 화살표 버튼이나 WASD 키로 보이는 범위 안에서 움직입니다.':'');
  $('steps').hidden=!navigable;
  canvas.setAttribute('aria-label',[room,modeText,'스페이스바로 재생하거나 멈추기'].filter(Boolean).join(' · '));
  canvas.classList.toggle('jr-look',look);$('center').hidden=!look;
  const detail=route.detail,detailButton=$('detail'),mainHelp=$('help').textContent;
  let inspecting=false,storedGaze;
  const detailLabel=detail?'사진 '+(detail.id+1)+'번 시점 보기':'';
  detailButton.hidden=!detail;detailButton.textContent=detailLabel;
  credits($('credit'),detail?photos.concat(detail.photos):photos);
  let t=0,playing=false,raf=0,last=0,drag=null,job=null,queued=!!auto,url='',file=null,review=true,interacted=false;
  let direct=false,strafe=0,advance=0,sideGoal=0,travelGoal=0,bearing=0;
  let goal=null,yaw=0,pitch=0,targetX=0,targetY=0;
  let movingWidth=multi?736:960,avg=0,count=0,rest=0;
  const alive=()=>!ctrl.signal.aborted&&host.isConnected;
  const schedule=()=>{if(!raf&&!document.hidden&&alive())raf=requestAnimationFrame(frame)};
  // Estimate the interactive resolution from this device's draw time. The
  // still frame and the movie always render on their own full-size targets.
  const draw=(moving=false)=>{
   const width=moving?movingWidth:1280;
   if(canvas.width!==width){canvas.width=width;canvas.height=width*9/16}
   const start=performance.now();
   bearing=(inspecting?detail:route).draw(cx,inspecting ? .5 : t,{yaw,pitch,strafe,advance})?.yaw||0;
   if(moving){
    avg+=performance.now()-start;
    if(++count===(multi?3:6)){
     const ms=avg/count;
     if(ms>32||ms<14) movingWidth=clamp(Math.round(movingWidth*Math.sqrt(23/Math.max(2,ms))/32)*32,512,1280);
     avg=0;count=0
    }
   }
   const label=time(t*duration)+' / '+time(duration);
   seek.value=Math.round(t*1000);seek.setAttribute('aria-valuetext',label);$('time').textContent=label
  };
  function button(){
   play.innerHTML=(playing?pauseIcon:playIcon)+'<span>'+(playing?'일시 정지':t===1?'다시 보기':'재생')+'</span>'
  }
  function stop(){
   goal=null;playing=false;drag=null;cancelAnimationFrame(raf);raf=0;last=0;button()
  }
  function pause(){
   interacted=true;stop();video.pause();
   if(canvas.width!==1280&&video.hidden&&alive())draw()
  }
  function yieldToMotion(){
   clearTimeout(rest);
   if(job){queued=true;job.abort()}
  }
  function settle(){
   clearTimeout(rest);
   rest=setTimeout(()=>{
    if(!alive()||playing||drag||goal!==null||document.hidden||!video.hidden)return;
    if(canvas.width!==1280)draw();
    if(queued&&!job)encode()
   },multi?1450:300)
  }
  function frame(now){
   raf=0;
   if(!alive()||document.hidden||!video.hidden){stop();return}
   const dt=last?clamp((now-last)/1000,0,.1):1/60;last=now;
   const mix=reduce.matches?1:1-Math.exp(-dt*19);
   yaw+=(targetX-yaw)*mix;pitch+=(targetY-pitch)*mix;
   const walkMix=reduce.matches?1:1-Math.exp(-dt*10);
   strafe+=(sideGoal-strafe)*walkMix;advance+=(travelGoal-advance)*walkMix;
   if(Math.abs(sideGoal-strafe)+Math.abs(travelGoal-advance)<.0003){strafe=sideGoal;advance=travelGoal}
   if(playing)t=Math.min(1,t+dt/duration);
   if(goal!==null){
    t+=(goal-t)*(reduce.matches?1:1-Math.exp(-dt*10));
    if(Math.abs(t-goal)<.0006){t=goal;goal=null}
   }
   const moving=strafe!==sideGoal||advance!==travelGoal||goal!==null||playing&&t<1||Math.abs(targetX-yaw)+Math.abs(targetY-pitch)>.0004;
   draw(moving);
   if(playing&&t>=1){stop();if(queued)encode();return}
   if(moving)schedule();else{last=0;if(queued&&!job)settle()}
  }
  function start(){
   if(!alive()||document.hidden)return;
   if(job){queued=true;job.abort()}
   onPlay?.();video.pause();if(t>=1)t=0;
   setDirect(false);goal=null;playing=true;last=0;button();schedule()
  }
  function toggle(){
   interacted=true;
   if(playing){pause();if(queued)encode()}else start()
  }
  function aim(x,y){
   yieldToMotion();
   const limit=clamp(((inspecting?detail:route).span||30)*Math.PI/360,.05,.75);
   targetX=sphere?x:clamp(x,-limit,limit);
   targetY=clamp(y,sphere?-1.1:-.21,sphere?1.1:.21);
   schedule()
  }
  function inspect(value){
   if(!detail||value===inspecting)return;
   inspecting=value;
   if(value){
    storedGaze={yaw,pitch,strafe,advance,direct};yaw=pitch=0
   }else{yaw=storedGaze.yaw;pitch=storedGaze.pitch}
   targetX=yaw;targetY=pitch;
   strafe=advance=sideGoal=travelGoal=0;
   detailButton.textContent=value?'이전 시점으로':detailLabel;
   $('mode').textContent=value?'상세 시점 · 사진 '+(detail.id+1)+'번':modeText;
   $('help').textContent=value?'같은 객실을 다른 위치에서 촬영한 사진입니다. 직접 움직여 볼 수 있습니다. 저장 영상에는 기본 경로만 담깁니다.':mainHelp;
   canvas.setAttribute('aria-label',[room,$('mode').textContent,'스페이스바로 재생하거나 멈추기'].filter(Boolean).join(' · '))
  }
  if(detail)on(detailButton,'click',()=>{
   interacted=true;stop();onPlay?.();yieldToMotion();
   const returning=inspecting;
   inspect(!inspecting);setDirect(!returning||storedGaze.direct);
   if(returning&&storedGaze.direct){
    strafe=sideGoal=storedGaze.strafe;advance=travelGoal=storedGaze.advance
   }
   canvas.focus?.({preventScroll:true});draw();if(queued)settle()
  });
  function setDirect(value){
   if(!navigable)return;
   if(!value)inspect(false);
   direct=value;
   if(!direct)sideGoal=travelGoal=0;
   $('direct').setAttribute('aria-pressed',String(direct));
   $('direct').textContent=direct?'경로 복귀':'직접 걷기'
  }
  function stepBy(forward,right=0){
   if(!navigable||!video.hidden)return;
   const next=clamp((goal??t)+forward*1.2/duration,0,1);
   interacted=true;stop();onPlay?.();yieldToMotion();
   if(right||direct){
    setDirect(true);
    // Project viewer-relative steps once. A later change of gaze must
    // never rotate the viewer's position around the path.
    const c=Math.cos(bearing),s=Math.sin(bearing);
    sideGoal+=.066*(right*c+forward*s);travelGoal+=.066*(forward*c-right*s);
    const scale=Math.max(1,Math.hypot(sideGoal,travelGoal)/.215);
    sideGoal/=scale;travelGoal=Math.max(-.18,travelGoal/scale)
   }else goal=next;
   schedule()
  }
  if(navigable){
   on($('direct'),'click',()=>{
    interacted=true;stop();onPlay?.();yieldToMotion();setDirect(!direct);canvas.focus?.({preventScroll:true});schedule()
   });
   on($('left'),'click',()=>stepBy(0,-1));
   on($('right'),'click',()=>stepBy(0,1));
   on($('back'),'click',()=>stepBy(-1));
   on($('forward'),'click',()=>stepBy(1))
  }
  on(play,'click',toggle);
  on(seek,'input',()=>{
   interacted=true;stop();yieldToMotion();setDirect(false);strafe=advance=0;t=+seek.value/1000;draw(true);button();settle()
  });
  on(canvas,'keydown',e=>{
   if(navigable&&['KeyW','KeyS','KeyA','KeyD'].includes(e.code)&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
    e.preventDefault();stepBy((e.code==='KeyW')-(e.code==='KeyS'),(e.code==='KeyD')-(e.code==='KeyA'));return
   }
   if(e.code==='Space'||e.code==='Enter'){e.preventDefault();if(!e.repeat)toggle();return}
   if(!look||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.code))return;
   e.preventDefault();interacted=true;
   if(e.code==='Home'){setDirect(false);aim(0,0);return}
   const step=sphere ? .13 : .035;
   aim(targetX+step*((e.code==='ArrowRight')-(e.code==='ArrowLeft')),targetY+step*((e.code==='ArrowDown')-(e.code==='ArrowUp')))
  });
  if(look){
   on($('center'),'click',()=>{interacted=true;setDirect(false);aim(0,0)});
   on(canvas,'pointerdown',e=>{
    if(drag||e.button!==0)return;
    interacted=true;canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch}
   });
   on(canvas,'pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    const scale=(sphere?2:.68)/Math.max(1,canvas.clientWidth);
    aim(drag.yaw-(e.clientX-drag.x)*scale,drag.pitch-(e.clientY-drag.y)*scale)
   });
   on(canvas,'lostpointercapture',()=>{drag=null;if(queued&&!playing)settle()})
  }
  const full=$('full');
  full.hidden=!document.fullscreenEnabled||!player.requestFullscreen;
  on(full,'click',async()=>{
   try{if(document.fullscreenElement===player)await document.exitFullscreen();else await player.requestFullscreen()}
   catch{status.textContent='이 환경에서는 전체 화면을 열 수 없습니다.'}
  });
  on(document,'fullscreenchange',()=>{
   full.title=document.fullscreenElement===player?'전체 화면 닫기':'전체 화면';full.setAttribute('aria-label',full.title)
  });
  function clearFile(){
   video.pause();video.removeAttribute('src');video.load();
   if(url)URL.revokeObjectURL(url);
   url='';file=null;save.hidden=watch.hidden=true
  }
  function showMovie(show){
   pause();if(inspecting)setDirect(false);detailButton.hidden=show||!detail;video.hidden=!show;canvas.hidden=show;$('nav').hidden=show;$('center').hidden=show||!look;
   full.hidden=show||!document.fullscreenEnabled||!player.requestFullscreen;
   $('mode').textContent=show?(review?'비공개 검토용':'완성 영상'):modeText;
   watch.textContent=show?'직접 둘러보기':review?'검토 영상 보기':'완성 영상 보기';
   if(show){video.currentTime=0;video.play().catch(()=>{})}else draw()
  }
  on(watch,'click',()=>showMovie(video.hidden));
  on(video,'play',()=>{stop();onPlay?.()});
  on(video,'contextmenu',e=>{if(review||!allowed())e.preventDefault()});
  on(save,'click',()=>{
   if(!file||!url||review||!allowed()){
    save.hidden=true;status.textContent='사진의 편집·게시 권한을 먼저 확인하세요.';return
   }
   const a=document.createElement('a');
   const name=[hotel,room,'룸투어'].filter(Boolean).join('-').replace(/[\x00-\x1f\\/:*?"<>|]/g,'_').slice(0,110);
   a.href=url;a.download=name+(file.type.includes('mp4')?'.mp4':'.webm');a.click()
  });
  function ready(){
   make.textContent=allowed()?'영상 만들기':'검토 영상 만들기';
   make.hidden=!!file||!allowed()&&!preview();
   if(queued&&!playing&&!file){status.textContent='이동을 멈추면 영상 제작을 시작합니다.';return}
   if(queued&&playing){status.textContent='둘러보기가 끝나면 자동으로 영상을 만듭니다.';return}
   if(!file)status.textContent=make.hidden?'사진의 출처와 편집·게시 권한을 확인하세요.':allowed()?'영상으로 저장할 수 있습니다.':'검토 영상은 이 화면에서만 볼 수 있습니다.'
  }
  async function encode(){
   if(!alive()||document.hidden||job||file)return;
   queued=false;
   const privateCopy=!allowed();
   if(privateCopy&&!preview()){ready();return}
   stop();onPlay?.();
   const task=new AbortController();job=task;
   const kind=privateCopy?'검토 영상':'룸투어 영상';
   status.textContent=kind+' 제작 중';progress.value=0;progress.hidden=false;
   make.hidden=false;make.textContent='제작 취소';
   try{
    const blob=await root.SNStudio.floorMovie((ctx,x)=>{
     route.draw(ctx,x);route.stamp(ctx,hotel,room,privateCopy)
    },photos[0],duration,p=>{
     if(!task.signal.aborted&&alive())progress.value=p
    },task.signal);
    if(!alive()||task.signal.aborted)return;
    if(!blob?.size)throw Error('영상이 비어 있습니다.');
    if(!privateCopy&&!allowed()){ready();return}
    review=privateCopy;file=blob;url=URL.createObjectURL(blob);
    video.src=url;make.hidden=true;save.hidden=review;
    watch.hidden=false;watch.textContent=review?'검토 영상 보기':'완성 영상 보기';
    const format=blob.type.includes('mp4')?'MP4':'WebM';
    save.querySelector('span').textContent=format+' 저장';
    status.textContent=review?'비공개 검토 영상 완성 · 저장하려면 편집·게시 권한을 확인하세요.':duration+'초 영상 완성 · '+format;
    report?.(kind+' 완성 · '+format)
   }catch(err){
    if(!alive()||task.signal.aborted)return;
    ready();status.textContent='영상 제작에 실패했습니다. 다시 시도하거나 직접 둘러보세요.'
   }finally{
    if(job===task){
     job=null;progress.hidden=true;
     if(task.signal.aborted)ready();
     if(alive()&&!document.hidden){
      if(queued&&!playing)settle();
      else if(!interacted&&!reduce.matches&&t<1&&file)start()
     }
    }
   }
  }
  on(make,'click',()=>{interacted=true;queued=false;if(job)job.abort();else encode()});
  on(document,'visibilitychange',()=>{
   if(document.hidden){
    pause();if(job){queued=true;job.abort()}
   }else if(queued&&!job)encode()
  });
  on(reduce,'change',()=>{if(reduce.matches){pause();if(queued&&!job)encode()}});
  host.hidden=false;
  button();draw();ready();
  if(!document.hidden){
   if(auto&&!reduce.matches){
    queued=!make.hidden;start();ready()
   }else if(auto&&!make.hidden)encode()
  }
  return {pause,dispose(){
   ctrl.abort();clearTimeout(rest);queued=false;pause();job?.abort();clearFile();host.hidden=true
  }}
 }
 root.SNJourney=Object.freeze({markup,mount})
})(window);
