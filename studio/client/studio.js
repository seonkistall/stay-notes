/* Stay Notes | local media export, no external dependencies */
(function (global) {
  'use strict';
  const W = 1080, H = 1920, FPS = 30;
  const clamp = (v, lo=0, hi=1) => Math.max(lo, Math.min(v,hi));
  const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));
  const clean = value => typeof value==='string' ? value.replace(/[\s\x00-\x1f]+/g,' ').trim() : '';
  function check(signal) {
    if (signal?.aborted) throw new DOMException('영상 만들기를 취소했습니다.', 'AbortError');
  }
  function plan(p, pictures) {
    if (!Array.isArray(p?.groups)) throw Error('객실이나 공간을 먼저 추가하세요.');
    if(p.walkView){
      const room=p.groups[p.exportGroup||0],v=p.walkView;
      if(!room||!v.used.length||!v.authorized())throw Error('사용할 사진의 출처와 편집·게시 권한을 확인하세요.');
      const photo=v.photos[v.inf.anchor],duration=[6,8,10,12,15,20,30,45,60].includes(+p.seconds)?+p.seconds:8;
      const set=plan({...p,walkView:null,groups:[{...room,photos:[{...photo,hold:duration}]}],exportGroup:0,seconds:String(duration)},pictures);
      set.mapMode=p.mapMode===true;set.walkView=v;set.frames[0].caption=v.inf.connected.length>1?'사진 기반 추정 동선':'단일 사진 시점 추정';
      return set;
    }
    const selection = p.exportGroup ?? -1;
    if (!Number.isInteger(selection) || selection < -1 || selection>=p.groups.length) throw Error('내보낼 객실을 다시 선택하세요.');
    const frames = [];
    let units=0;
    p.groups.forEach((g,i)=>{
      if(selection!==-1 && selection!==i) return;
      if (!Array.isArray(g?.photos)) throw Error('객실의 사진 목록을 확인하세요.');
      for (const photo of g.photos) {
        if(!photo) throw Error('손상된 장면이 있습니다. 사진을 다시 넣으세요.');
        if (pictures && photo.ok !== true) throw Error('사용 권한이 확인되지 않은 사진이 있습니다. 허가된 사진만 선택하세요.');
        if (pictures && (typeof photo.data!=='string' || !/^data:image\/(?:jpe?g|png|webp);base64,[a-zA-Z\d+/]+=*$/i.test(photo.data))) throw Error('공개 주소 대신 직접 보유한 JPG·PNG·WebP 사진을 넣으세요.');
        const hold = Number(photo.hold);
        units += Number.isInteger(hold)&&hold>=1&&hold<=12 ? hold : 4;
        frames.push({units,photo:{...photo},room:clean(g.name),caption:clean(photo.caption)||clean(g.info)||clean(photo.scene)||clean(p.city)});
      }
    });
    if(!frames.length) throw Error('선택한 객실에 사진을 먼저 추가하세요.');
    const preferred=Number(p.seconds);
    const duration=Math.min(60, Number.isFinite(preferred)&&preferred>0 ? Math.max(1,Math.round(preferred)) : units);
    const total=duration*FPS;
    if(frames.length>total) throw Error('장면이 너무 많습니다. 객실별로 나눠 저장하세요.');
    let last=0;
    frames.forEach((s,i)=>{
      s.start=last;
      last=clamp(Math.round(s.units*total/units),last+1,total-frames.length+i+1);
      s.end=last;
    });
    const ad=({affiliate:'광고 · 제휴 링크로 예약하면 수수료를 받습니다.',sponsor:'광고 · 숙박 지원을 받았습니다.',both:'광고 · 숙박 지원 및 제휴 예약 수수료를 받습니다.'})[p.ad]||'';
    return {frames,total,duration,ad,hotel:clean(p.hotel),top:p.placement==='top',subs:p.subs!==false};
  }
  function stamp(n){
    const t=Math.round(n*1000/FPS);
    return '00:'+String(Math.floor(t/60000)).padStart(2,'0')+':'+String(Math.floor(t/1000)%60).padStart(2,'0')+','+String(t%1000).padStart(3,'0');
  }
  function textTrack(set) {
    return set.frames.map((s,i)=>{
      const lines=[set.ad,s.room,s.caption || (!s.room ? set.hotel || '숙소 투어':'')].filter(Boolean);
      return [i+1,stamp(s.start)+' --> '+stamp(s.end),...new Set(lines)].join('\r\n');
    }).join('\r\n\r\n')+'\r\n';
  }
  const srt=p=>textTrack(plan(p,false));
  function screen(set){
    if (!global.document) throw Error('브라우저에서 프로젝트를 열어 주세요.');
    const c=global.document.createElement('canvas');
    c.width=set?.mapMode?H:W;c.height=set?.mapMode?W:H;
    const x=c.getContext('2d',{alpha:false});
    if(!x)throw Error('화면 메모리가 부족합니다. 다른 탭을 닫고 다시 시도하세요.');
    return {c,x};
  }
  function decode(s,signal){
    check(signal);
    return new Promise((resolve,reject)=>{
      const im=new Image();
      const timer=setTimeout(()=>finish(Error('사진을 읽는 시간이 초과되었습니다. 해상도를 줄여 다시 넣으세요.')),20000);
      const cancel=()=>finish(new DOMException('영상 만들기를 취소했습니다.','AbortError'));
      function finish(err){
        clearTimeout(timer);signal?.removeEventListener('abort',cancel);im.onload=im.onerror=null;
        if(err){im.removeAttribute('src');reject(err)}else resolve(im);
      }
      signal?.addEventListener('abort',cancel,{once:true});
      im.onload=()=>finish(im.naturalWidth&&im.naturalHeight?null:Error('사진 크기를 확인할 수 없습니다.'));
      im.onerror=()=>finish(Error('사진을 열지 못했습니다. JPG 또는 PNG로 다시 추가하세요.'));
      im.src=s.photo.data;
    });
  }
  function paint(x,im,set,s,time){
    if(set.drawFloor)return set.drawFloor(x,time);
    if(set.walkView&&set.mapMode){
      const v=set.walkView;
      const surface=(w,h)=>{const c=global.document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d',{alpha:false})};
      const frame=set.scene||(set.scene=surface(1344,840)),map=set.map||(set.map=surface(438,488));
      v.walk.draw(frame,time);global.SNSpace.floor(map,v,time,1.6);
      x.fillStyle='#0b2726';x.fillRect(0,0,1920,1080);
      const title=(str,l,y,px,color,max)=>{x.font='600 '+px+'px "Noto Sans CJK KR",system-ui,sans-serif';x.fillStyle=color;x.fillText(String(str||''),l,y,max)};
      title(set.hotel||s.room||'객실 둘러보기',40,84,46,'white',840);
      title(set.ad||s.room,925,84,28,'#bdede3',915);
      if(set.review)title('STAY NOTES    /    비공개 검토용',40,37,20,'#8bedd1',735);
      x.drawImage(frame.canvas,40,124);
      if(set.review){
        x.fillStyle='rgba(4,29,26,.82)';x.fillRect(66,148,367,53);
        title('사진 '+set.count+'장 기반 추정  ·  검토용',86,183,23,'#f6ffff',328)
      }
      x.fillStyle='#f2f7f5';x.fillRect(1414,124,466,840);
      title('추정 구조도',1450,205,36,'#0e382f',385);
      title('●  가상 카메라 위치와 시야',1450,257,24,'#08745f',385);
      x.drawImage(map.canvas,1428,298);
      const facts=v.photos[v.inf.anchor]?.facts;
      const official=[facts?.size,facts?.rooms].filter(Boolean).join(' · ');
      if(official){
        title('호텔 안내  ·  객실 전체',1450,823,20,'#405f5a',388);
        title(official,1450,861,24,'#0e382f',388)
      }else title(v.inf.connected.length>1?'사진 기반 추정 동선':'단일 사진 시점 추정',1450,856,26,'#0e382f',388);
      title('실제 치수와 통행 여부는 알 수 없습니다.',1450,905,20,'#405f5a',395);
      x.fillStyle='#405f5a';x.fillRect(40,995,1344,6);x.fillStyle='#8bedd1';x.fillRect(40,995,1344*time,6);
      const by=[...new Set(v.used.map(p=>p.credit||(p.origin==='mine'?'직접 촬영':'숙소 제공')))].join(' · ');
      title(by+(set.review?'  ·  게시 및 상업적 이용 전 사진 사용 허가 필요':'')+(v.used.some(p=>p.demo&&p.credit===global.SNSpace.credit)?' · Wikimedia Commons · 2010년 5월 · 시점 재투영 및 편집':''),40,1044,24,'#b1c9c1',1344);
      title((time*set.duration).toFixed(1)+'  /  '+set.duration+'초',1584,1034,27,'#8bedd1',288);
      return
    }
    if(set.walkView){
      set.walkView.walk.draw(x,time);
      global.SNSpace.overlay(x,set.walkView,time,set.hotel,s.room,set.ad,set.subs);
      return;
    }
    const w=im.naturalWidth,h=im.naturalHeight, photo=s.photo;
    const motion=photo.motion||'auto', f=clamp(time), t=f*f*(3-2*f);
    const manual=photo.from||photo.to;
    x.fillStyle='#111c22';x.fillRect(0,0,W,H);
    if(!manual&&(motion==='fit'||(motion==='auto'&&w/h>1.08))){
      const factor=Math.min(W/w,H/h);
      const bg=Math.max(W/w,H/h)*1.1;
      x.drawImage(im,(W-w*bg)/2,(H-h*bg)/2,w*bg,h*bg);
      x.fillStyle='rgba(11,20,25,.72)';x.fillRect(0,0,W,H);
      x.drawImage(im,(W-w*factor)/2,(H-h*factor)/2,w*factor,h*factor);
    }else{
      let z=motion==='still'?1:motion==='out'?1.09-.09*t:1+.085*t;
      let u=motion==='left'?.69-.38*t:motion==='right'?.31+.38*t:.5,v=.5;
      if(manual){
        const a=photo.from||photo.to,b=photo.to||photo.from;
        const val=(p,k,d)=>Number.isFinite(p[k])?p[k]:d;
        const lerp=(k,d)=>val(a,k,d)*(1-t)+val(b,k,d)*t;
        u=clamp(lerp('x',.5));v=clamp(lerp('y',.5));z=clamp(lerp('z',1),1,3.8);
      }
      const k=Math.max(W/w,H/h)*z;
      x.drawImage(im,(W-w*k)*u,(H-h*k)*v,w*k,h*k);
    }
    const gradient=x.createLinearGradient(0,0,0,H);
    for(const [at,a] of [[0,.78],[.16,.52],[.31,set.top?.5:0],[.56,0],[.8,.70],[1,.87]]) gradient.addColorStop(at,'rgba(6,15,21,'+a+')');
    x.fillStyle=gradient;x.fillRect(0,0,W,H);
    const font=n=>'600 '+n+'px system-ui,"Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    const line=(str,y,size,cap=870)=>{
      if(!str)return;
      x.font=font(size);x.fillStyle='#fff';x.fillText(str,76,y,cap);
    };
    line(set.hotel,173,53);line(s.room,241,43);
    if(set.ad){x.fillStyle='rgba(5,13,17,.85)';x.fillRect(56,273,933,74);line(set.ad,323,37,892)}
    if(set.subs&&s.caption){
      let size=57,lines;
      do{
        x.font=font(size);lines=[''];
        for(const c of Array.from(s.caption.slice(0,180))){
          const i=lines.length-1;
          if(x.measureText(lines[i]+c).width>852)lines.push(c.trimStart());else lines[i]+=c;
        }
        if(lines.length<=3 || size<=37)break;
        size-=4;
      }while(true);
      if(lines.length>3)lines[2]=Array.from(lines[2]).slice(0,-1).join('')+'…';
      const base=set.top?476:1430-(Math.min(lines.length,3)-1)*(size+15);
      lines.slice(0,3).forEach((l,i)=>line(l,base+i*(size+15),size));
    }
    const credit=clean(photo.credit)||(photo.origin==='mine'?'직접 촬영':photo.origin==='hotel'?'숙소 제공':(['Trip.com','Agoda','Booking.com','Airbnb'].includes(photo.origin)?photo.origin:'제공 사진'));
    line('사진 기반 투어  ·  '+credit,1548,34);
  }
  const jpeg=c=>new Promise((resolve,reject)=>c.toBlob(b=>b?.size?resolve(b):reject(Error('표지를 만들 수 없습니다. 사진을 다시 선택하세요.')),'image/jpeg',.92));
  async function still(set,signal){
    const s=set.frames.find(v=>v.photo.cover===true)||set.frames[0];
    const {x,c}=screen(set),im=await decode(s,signal);
    try{paint(x,im,set,s,.5);return await jpeg(c)}finally{im.removeAttribute('src');c.width=c.height=1}
  }
  const cover=async p=>still(plan(p,true));
function mp4(video,config,T,W,H){
const arr=(...a)=>Uint8Array.from(a),zeros=n=>new Uint8Array(n),u16=n=>arr(n>>8,n),u32=n=>arr(n>>>24,n>>>16,n>>>8,n),str=s=>arr(...[...s].map(c=>c.charCodeAt(0))),len=parts=>parts.reduce((v,a)=>v+a.length,0);
function join(...p){let r=zeros(len(p)),n=0;for(let a of p){r.set(a,n);n+=a.length}return r}
const box=(type,...p)=>join(u32(len(p)+8),str(type),...p),full=(name,flags,...parts)=>box(name,u32(flags),...parts),mat=join(u32(65536),zeros(12),u32(65536),zeros(12),u32(1073741824)),ft=box('ftyp',str('isom'),u32(512),str('isomiso2avc1mp41'));
const head=full('mvhd',0,zeros(8),u32(1000),u32(T*1000),u32(65536),u16(256),zeros(10),mat,zeros(24),u32(3));
function track(samples,offset){
let rate=90000,step=3000,n=samples.length,tk=full('tkhd',7,zeros(8),u32(1),zeros(4),u32(T*1000),zeros(12),u16(0),zeros(2),mat,u32(W*65536),u32(H*65536));
let md=full('mdhd',0,zeros(8),u32(rate),u32(step*n),u16(0x55c4),zeros(2)),hd=full('hdlr',0,zeros(4),str('vide'),zeros(12),str('Video'),arr(0));
let data=box('dinf',full('dref',0,u32(1),full('url ',1))),entry;
entry=box('avc1',zeros(6),u16(1),zeros(16),u16(W),u16(H),u32(72*65536),u32(72*65536),zeros(4),u16(1),zeros(32),u16(24),u16(65535),box('avcC',config));
let keys=samples.flatMap((a,i)=>a.key?[u32(i+1)]:[]);
let st=box('stbl',full('stsd',0,u32(1),entry),full('stts',0,u32(1),u32(n),u32(step)),full('stsc',0,u32(1),u32(1),u32(n),u32(1)),full('stsz',0,u32(0),u32(n),...samples.map(a=>u32(a.bytes.length))),full('stco',0,u32(1),u32(offset)),full('stss',0,u32(keys.length),...keys));
return box('trak',tk,box('mdia',md,hd,box('minf',full('vmhd',1,zeros(8)),data,st)))}
const v=video.map(s=>s.bytes),nv=len(v),offset=ft.length+8;
const movie=box('moov',head,track(video,offset));
return new Blob([ft,u32(nv+8),str('mdat'),...v,movie],{type:'video/mp4'})}
  async function encode(canvas,set,progress,signal){
    const W=canvas.c.width,H=canvas.c.height;
    const cfg={codec:'avc1.420028',width:W,height:H,framerate:FPS,bitrate:7200000,latencyMode:'realtime',avc:{format:'avc'}};
    if(!global.VideoEncoder||!global.VideoFrame||!(await VideoEncoder.isConfigSupported(cfg)).supported)throw Error('MP4 인코딩을 지원하지 않습니다.');
    const samples=[];let config,error;
    const encoder=new VideoEncoder({output(chunk,meta){
      const bytes=new Uint8Array(chunk.byteLength);chunk.copyTo(bytes);
      if(meta?.decoderConfig?.description)config=new Uint8Array(meta.decoderConfig.description);
      samples.push({key:chunk.type==='key',bytes,t:chunk.timestamp});
    },error:e=>{error=e}});
    try{
      encoder.configure(cfg);
      for(const s of set.frames){
        const im=await decode(s,signal);
        try{
          for(let j=s.start;j<s.end;j++){
            check(signal);if(error)throw error;
            paint(canvas.x,im,set,s,(j-s.start)/Math.max(1,s.end-s.start-1));
            const timestamp=Math.round(j*1e6/FPS);
            const frame=new VideoFrame(canvas.c,{timestamp,duration:Math.round((j+1)*1e6/FPS)-timestamp});
            try{encoder.encode(frame,{keyFrame:j===s.start||j%(FPS*2)===0})}finally{frame.close()}
            if(j%(set.drawFloor?2:5)===0){progress(j/set.total);await wait(1)}
            for(let n=0;!error&&encoder.encodeQueueSize>5;n++){check(signal);if(n>600)throw Error('인코딩 응답이 늦습니다.');await wait(10)}
          }
        }finally{im.removeAttribute('src')}
      }
      await encoder.flush();check(signal);
      if(error||samples.length!==set.total||!config||samples.some((s,i)=>i&&s.t<=samples[i-1].t))throw Error('MP4 프레임 오류');
      return mp4(samples,config,set.duration,W,H);
    }finally{if(encoder.state!=='closed')encoder.close()}
  }
  async function record(canvas,set,progress,signal){
    const {c,x}=canvas;
    const type=['video/mp4','video/webm;codecs=vp8','video/webm'].find(t=>global.MediaRecorder?.isTypeSupported?.(t));
    if(!c.captureStream||!type)throw Error('이 브라우저는 세로 영상 저장을 지원하지 않습니다. 데스크톱 Chrome 또는 Edge에서 열거나 표지와 자막만 저장하세요.');
    if(document.hidden)throw Error('내보내는 동안 이 화면을 열어 두세요.');
    let im=await decode(set.frames[0],signal),next=null,stream,rec,timeout,stopping=false;
    const parts=[];
    function cancel(){if(rec&&rec.state!=='inactive')rec.stop()}
    try{
      check(signal);paint(x,im,set,set.frames[0],0);
      stream=c.captureStream(FPS);
      rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:7500000});
      rec.ondataavailable=e=>{if(e.data?.size)parts.push(e.data)};
      await new Promise((resolve,reject)=>{
        const fail=()=>reject(Error('영상 생성이 중단됐습니다. 화면을 켜 둔 상태에서 다시 시도하세요.'));
        const abort=()=>reject(new DOMException('영상 만들기를 취소했습니다.','AbortError'));
        const hidden=()=>{if(document.hidden)fail()};
        rec.onerror=fail;
        rec.onstop=()=>stopping&&parts.length?resolve():fail();
        rec.start();
        signal?.addEventListener('abort',abort,{once:true});
        document.addEventListener('visibilitychange',hidden);
        timeout=setTimeout(fail,(set.duration+10)*1000);
        const begin=performance.now();let i=0,previous=-1;
        (async()=>{
          try{
            while(rec.state==='recording'){
              check(signal);
              const frame=Math.floor((performance.now()-begin)*FPS/1000);
              if(frame>=set.total){
                if(i!==set.frames.length-1)throw Error('일부 장면을 건너뛰었습니다. 사진 수를 줄여주세요.');
                stopping=true;rec.stop();return;
              }
              if(frame>=set.frames[i].end){
                if(!next)throw Error('사진을 제시간에 읽지 못했습니다. 사진 크기를 줄여주세요.');
                im.removeAttribute('src');im=next;next=null;i++;
                if(frame>=set.frames[i].end)throw Error('사진 수를 줄이거나 재생 시간을 늘려주세요.');
              }
              const s=set.frames[i];
              if(previous<s.start&&i+1<set.frames.length)decode(set.frames[i+1],signal).then(v=>{if(rec.state==='recording')next=v;else v.removeAttribute('src')},reject);
              if(frame!==previous){paint(x,im,set,s,(frame-s.start)/(s.end-s.start));progress(frame/set.total);previous=frame}
              await wait(15);
            }
          }catch(e){reject(e)}
          finally{document.removeEventListener('visibilitychange',hidden);signal?.removeEventListener('abort',abort)}
        })();
      });
      return new Blob(parts,{type:type.split(';')[0]});
    }finally{
      clearTimeout(timeout);cancel();stream?.getTracks().forEach(t=>t.stop());im.removeAttribute('src');next?.removeAttribute('src');
    }
  }
  async function render(project,onProgress,signal){
    check(signal);
    const set=plan(project,true),progress=typeof onProgress==='function'?onProgress:()=>{};
    progress(0);const jpg=await still(set,signal);
    check(signal);const canvas=screen(set);let video;
    try{
      try{video=await encode(canvas,set,progress,signal)}
      catch(e){check(signal);video=await record(canvas,set,progress,signal)}
      check(signal);if(!video?.size)throw Error('영상 파일이 비어 있습니다. 다시 시도하세요.');
      progress(1);
      return {video,cover:jpg,srt:textTrack(set),ext:video.type==='video/mp4'?'mp4':'webm',...(set.walkView?{layout:global.SNSpace.summary(set.walkView),credits:global.SNSpace.credits(set.walkView)}:{})};
    }finally{canvas.c.width=canvas.c.height=1}
  }
  // Unlicensed source material stays in a watermarked, in-memory inspection
  // preview. The normal export path still requires explicit grants for every image.
  function inspectSet(view,hotel,room){
    if(view?.inf?.connected?.length<2||!view?.walk?.fused?.length||
       !view.used.length||!view.used.every(p=>['partner','official'].includes(p.provider))||
       (!view.inf.manual&&!(view.inf.edges>=2)))throw Error('겹치는 두 장 이상의 사진과 벽 경계 정보가 필요합니다.');
    const count=view.inf.connected.length;
    const duration=8,total=duration*FPS;
    const zone=clean(view.photos[view.inf.anchor]?.zone);
    return {hotel:clean(hotel)||'숙소 둘러보기',walkView:view,review:true,mapMode:true,duration,total,
      frames:[{start:0,end:total,room:[clean(room),zone].filter(Boolean).join('  ·  '),photo:view.photos[view.inf.anchor]}],count}
  }
  function reviewFrames(view,hotel,room){
    const set=inspectSet(view,hotel,room);
    return (ctx,time)=>paint(ctx,null,set,set.frames[0],clamp(time))
  }
  async function review(view,hotel,room,progress,signal){
    const set=inspectSet(view,hotel,room),canvas=screen(set);
    check(signal);
    try{
      let video;
      try{video=await encode(canvas,set,progress,signal)}
      catch(err){check(signal);video=await record(canvas,set,progress,signal)}
      check(signal);
      if(!video?.size)throw Error('검토용 영상을 만들 수 없습니다.');
      return video
    }finally{canvas.c.width=canvas.c.height=1}
  }
  // Encode the navigable path with the same timing and renderer as the
  // interactive viewport. This is always a labelled, private review copy.
  async function floorMovie(scene,photo,seconds,progress,signal){
    const duration=Math.round(clamp(seconds,5,30)),total=duration*FPS;
    const set={drawFloor:scene,mapMode:true,total,duration,frames:[{start:0,end:total,photo}]},canvas=screen(set);
    try{
      check(signal);
      try{return await encode(canvas,set,progress,signal)}
      catch(error){check(signal);return await record(canvas,set,progress,signal)}
    }finally{canvas.c.width=canvas.c.height=1}
  }
const crcTable=new Uint32Array(256);
 for(let n=0;n<256;n++){let c=n;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);crcTable[n]=c}
 function extendCRC(z,bytes){for(let x of bytes)z=(z>>>8)^crcTable[(z^x)&255];return z}
function archiveFiles(entries){
 const enc=new TextEncoder();
 if(entries.length>65535)throw Error('파일 수가 너무 많습니다. 객실을 나눠 저장하세요.');
 const word=n=>Uint8Array.of(n,n>>>8),num=n=>Uint8Array.of(n,n>>>8,n>>>16,n>>>24);
 const now=new Date(),time=((now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1)),date=(((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate());
 const segments=[],directory=[];let pos=0,dirSize=0;
 for(let [path,text,checksum] of entries){
 const name=enc.encode(path),data=typeof text==='string'?enc.encode(text):text,n=data.size??data.length;
 if(pos+n+dirSize+2*name.length+98>0xffffffff)throw Error('ZIP이 너무 큽니다. 객실별로 나누거나 프로젝트 JSON을 저장하세요.');
 const desc=[word(20),word(0x0800),word(0),word(time),word(date),num(checksum??((extendCRC(0xffffffff,data)^0xffffffff)>>>0)),num(n),num(n),word(name.length),word(0)];
 segments.push(num(0x04034b50),...desc,name,data);
 directory.push(num(0x02014b50),word(20),...desc,word(0),word(0),word(0),num(0),num(pos),name);
 pos+=30+name.length+n;dirSize+=46+name.length
 }
 return new Blob([...segments,...directory,num(0x06054b50),word(0),word(0),word(entries.length),word(entries.length),num(dirSize),num(pos),word(0)],{type:'application/zip'})
}
  async function archive(entries){
    if(!Array.isArray(entries)||!entries.length)throw Error('저장할 파일을 선택하세요.');
    const files=[],seen=new Set(),enc=new TextEncoder();
    for(const [name,value] of entries){
      if(typeof name!=='string'||enc.encode(name).length>65535||name.split('/').some(k=>!k||k==='.'||k==='..'||/[\\:*?"<>|\x00-\x1f]/.test(k)))throw Error('파일 이름에 사용할 수 없는 문자가 있습니다.');
      const token=name.normalize('NFC').toLowerCase();
      if(seen.has(token))throw Error('파일 이름이 겹칩니다. 객실 이름을 구분하세요.');seen.add(token);
      if(typeof value==='string')files.push([name,value]);
      else if(value instanceof Blob){
        let crc=0xffffffff;
        for(let n=0;n<value.size;n+=1048576)crc=extendCRC(crc,new Uint8Array(await value.slice(n,n+1048576).arrayBuffer()));
        files.push([name,value,(crc^0xffffffff)>>>0]);
      }else throw Error('ZIP에는 텍스트 또는 미디어 파일만 넣을 수 있습니다.');
    }
    return archiveFiles(files);
  }
  global.SNStudio=Object.freeze({render,cover,srt,archive,review,reviewFrames,floorMovie});
})(window);
