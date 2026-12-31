// Interactive controls for the photo projection. Movement never changes
// the automatic camera path, source images, or exported project.
(function(host){
 'use strict';
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 const keys=['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
 function mount(canvas,{plan:q,getTime,draw,pause,reset,forward,back}){
  const down=new Set(),points=new Map(),off=[];
  const ratio=()=>canvas.width/canvas.height;
  const base=()=>{
   const {x,z,yaw}=host.SNWalk.camera(q,getTime(),ratio());
   return {x,z,yaw,tilt:0,focus:0}
  };
  const near=(q.wall[3]-q.cy)/(1-q.cy);
  const far=Math.min(.34,Math.max(q.travel,.78*near));
  const give=(el,type,fn,opts)=>{
   if(!el?.addEventListener)return;
   el.addEventListener(type,fn,opts);
   off.push(()=>el.removeEventListener(type,fn,opts))
  };
  let frame=0,last=null,at=null,target=null,start=null,resetting=false,disposed=false;
  const wake=()=>{
   if(disposed||frame)return;
   frame=host.requestAnimationFrame(tick)
  };
  function stop(){
   if(frame)host.cancelAnimationFrame(frame);
   frame=0;last=null;down.clear();points.clear();
   target=at=start=null;resetting=false
  }
  function begin(){
   if(!at){pause();start=base();at={...start};target={...start}}
   if(resetting){resetting=false;target={...at}}
  }
  function move(dz,dx=0){
   target.z=clamp(target.z+dz,0,far);
   if(dx)target.z=Math.max(target.z,Math.min(.10,far));
   const z=target.z;
   target.x=clamp(target.x+dx,Math.max(q.bounds.left*.7,-z*q.cx/q.fx*.82),Math.min(q.bounds.right*.7,z*(1-q.cx)/q.fx*.82))
  }
  function look(yaw,tilt){
   target.yaw=clamp(target.yaw+yaw,-.45,.45);
   target.tilt=clamp(target.tilt+tilt,-.29,.29);
   target.focus=Math.min(1,Math.max(Math.abs(target.yaw-start.yaw)*6,Math.abs(target.tilt)*7));
   // Avoid accumulating an invisible overshoot during a long drag.
   const pose=host.SNWalk.camera(q,getTime(),ratio(),target);
   target.yaw=pose.yaw;
   target.tilt=(pose.ay-(q.cy-.5)/q.f)*q.f
  }
  const held=k=>down.has(k)?1:0;
  function tick(time){
   frame=0;
   if(disposed||!target)return;
   if(host.document?.hidden){stop();return}
   const dt=last===null?1/60:clamp((time-last)/1000,.001,.05);
   last=time;
   if(down.size){
    const yaw=held('ArrowRight')-held('ArrowLeft'),pitch=held('ArrowUp')-held('ArrowDown');
    if(yaw||pitch)look(yaw*dt*.35,pitch*dt*.28);
    move((held('KeyW')-held('KeyS'))*dt*.19,(held('KeyD')-held('KeyA'))*dt*.09)
   }
   const alpha=1-Math.exp(-(resetting?10:15)*dt);
   let delta=0;
   for(const key in target){
    at[key]+=(target[key]-at[key])*alpha;
    delta=Math.max(delta,Math.abs(target[key]-at[key]))
   }
   if(delta<.00014&&!down.size){
    last=null;
    if(resetting){stop();draw();return}
    at={...target}
   }else wake();
   draw({...at})
  }
  function restore(){
   if(!target)return;
   down.clear();points.clear();
   target=base();resetting=true;wake()
  }
  function press(e){
   if((e.button!=null&&e.button!==0)||points.size>=2)return;
   canvas.focus({preventScroll:true});
   points.set(e.pointerId,[e.clientX,e.clientY]);
   canvas.setPointerCapture?.(e.pointerId)
  }
  const span=()=>{const [a,b]=points.values();return Math.hypot(a[0]-b[0],a[1]-b[1])};
  function drag(e){
   const prev=points.get(e.pointerId);if(!prev)return;
   const size=points.size===2?span():0;
   points.set(e.pointerId,[e.clientX,e.clientY]);
   begin();
   if(points.size===2)move((span()-size)/Math.max(1,canvas.clientWidth)*.73);
   else look((prev[0]-e.clientX)/Math.max(1,canvas.clientWidth)*.95,(e.clientY-prev[1])/Math.max(1,canvas.clientHeight)*.61);
   wake()
  }
  give(canvas,'pointerdown',press);
  give(canvas,'pointermove',drag);
  for(const t of ['pointerup','pointercancel','lostpointercapture'])give(canvas,t,e=>points.delete(e.pointerId));
  give(canvas,'wheel',e=>{
   if(host.document.activeElement!==canvas||e.ctrlKey||e.metaKey)return;
   e.preventDefault();begin();move(clamp(-e.deltaY*(e.deltaMode ? .02 : .00045),-.078,.078));wake()
  },{passive:false});
  give(canvas,'keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey)return;
   if(e.code==='Escape'&&target){e.preventDefault();restore();return}
   if(!keys.includes(e.code))return;
   e.preventDefault();begin();down.add(e.code);wake()
  });
  give(canvas,'keyup',e=>down.delete(e.code));
  const release=()=>{points.clear();down.clear()};
  give(canvas,'blur',release);give(host,'blur',release);
  give(reset,'click',restore);
  for(const [button,sign] of [[forward,1],[back,-1]]){
   give(button,'click',()=>{begin();move(.065*sign);wake()})
  }
  return {stop,dispose(){disposed=true;stop();for(const fn of off)fn();off.length=0}}
 }
 host.SNRoam=Object.freeze({mount})
})(typeof window!=='undefined'?window:globalThis);
