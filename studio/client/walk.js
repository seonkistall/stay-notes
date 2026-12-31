/* Stay Notes · photo-calibrated room walkthrough. Distances are relative to
 * the visible rear plane. They are not measurements of a real property. */
(function (root) {
  'use strict';
  const clamp=(x,l=0,r=1)=>Math.max(l,Math.min(r,x));
  const valid=(x,fallback)=>Number.isFinite(x)?x:fallback;
  const lerp=(a,b,t)=>a+(b-a)*t;
  const limitAspect=a=>clamp(valid(a,1),.1,10);
  const smooth=t=>t*t*(3-2*t);

  // Anchor camera origin = (0, eye, 0), +Z into the room, +Y up.
  // Calibrate a pinhole frustum and intersect its four measured rear corners
  // with the plane z=1. Side walls, floor and ceiling are orthogonal to it.
  function plan(inference={},aspectRatio=1){
    const aspect=limitAspect(aspectRatio);
    const validWall=Array.isArray(inference.wall)&&inference.wall.length===4&&
      inference.wall.every(v=>Number.isFinite(v)&&v>=0&&v<=1)&&
      inference.wall[2]-inference.wall[0]>.08&&inference.wall[3]-inference.wall[1]>.08;
    const wall=validWall?inference.wall.slice():[.24,.24,.76,.76];
    const [l,t,r,b]=wall;
    const axis=(a,b,v)=>clamp(valid(v,(a+b)/2),a+.16*(b-a),b-.16*(b-a));
    const cx=axis(l,r,inference.vp?.[0]),cy=axis(t,b,inference.vp?.[1]);
    const f=.78*Math.max(1,aspect),fx=f/aspect;
    const left=(l-cx)/fx,right=(r-cx)/fx,eye=(b-cy)/f;
    const confidence=validWall?clamp(valid(inference.confidence,0)):0;
    const anchor=Number.isInteger(inference.anchor)&&inference.anchor>=0?inference.anchor:0;
    const multiple=Array.isArray(inference.connected)&&inference.connected.some(i=>i!==anchor);
    // Turn toward the verified overlap. Bound translation to limit distortion
    // of foreground furniture where the measured wall ends behind it.
    const target=valid(inference.target,.5);
    const sign=Math.abs(target-.5)>.065?Math.sign(target-.5):cx>.5?-1:1;
    const room=sign>0?right:-left,cone=(sign>0?1-cx:cx)/fx;
    // A foreshortened floor can put furniture close to the camera.
    // Shorten the advance before the nearest floor sample is overtaken.
    const nearestFloor=(b-cy)/(1-cy);
    const travel=Math.min(.092+.079*confidence+(multiple ? .018 : 0),
      .49*Math.max(.19,nearestFloor));
    // The optical centre remains in the calibrated viewing cone. The
    // optional foreground field is constrained to that same cone.
    const slide=sign*Math.min(.19*room,.21*travel*cone,.033);
    const sweep=sign*Math.min(.042+.034*confidence+Math.min(.045,Math.abs(target-.5)*.18),Math.atan(.39*cone));
    const q={anchor,aspect,wall,confidence,cx,cy,f,fx,eye,width:right-left,
      height:(b-t)/f,depth:1,bounds:{left,right,near:0,far:1},travel,slide,sweep};
    q.path=Array.from({length:17},(_,i)=>pose(q,i/16));
    return q;
  }

  function pose(q,t){
    const s=clamp(valid(t,0));
    // Integrate a smooth velocity ramp at each end. The middle of the walk
    // stays at a constant speed, with a gradual turn in one direction only.
    const ramp=.19,integral=u=>ramp*u*u*u*(1-.5*u);
    const d=(s<ramp?integral(s/ramp):s>1-ramp?1-ramp-integral((1-s)/ramp):s-ramp/2)/(1-ramp);
    return {x:q.slide*d*(1.18-.18*d),y:q.eye,z:q.travel*d,
      yaw:q.sweep*(.44*d+.56*smooth(d))};
  }

  // Find one feasible steering angle for the entire shot at a given aspect.
  // Constant framing and a convex visibility cone prevent a last-second snap.
  const lenses=new WeakMap();
  function camera(q,t,ratio,override){
    const p=pose(q,t),a=limitAspect(ratio);
    let cache=lenses.get(q);
    if(!cache){cache=new Map();lenses.set(q,cache)}
    // Keep the automatic lens cache independent of the interactive angle.
    if(override&&!cache.has(a))camera(q,t,a);
    const frame=.926-.232*clamp(valid(override?.focus,0));
    const spanY=frame*Math.min(1,q.aspect/a)/q.f,spanX=frame*Math.min(1,a/q.aspect)/q.fx;
    const ax=(.5-q.cx)/q.fx,ay=(q.cy-.5)/q.f;
    function limit(at){
      function safe(scale){
        const yaw=at.yaw*scale,c=Math.cos(yaw),s=Math.sin(yaw);
        for(const side of [-.5,.5]){
          const X=ax+side*spanX,d=c-s*X;
          if(d<=.03)return false;
          const k=(1-at.z)/d,u=q.cx+q.fx*(at.x+k*(X*c+s));
          if(u<.004||u>.996||q.cy-q.f*k*(ay+.5*spanY)<.004||
             q.cy-q.f*k*(ay-.5*spanY)>.996)return false;
        }
        return true
      }
      if(safe(1))return 1;
      let l=0,h=1;
      for(let k=0;k<17;k++){const m=(l+h)/2;if(safe(m))l=m;else h=m}
      return l*.98
    }
    if(!cache.has(a)){
      if(cache.size>=8)cache.clear();
      cache.set(a,Math.min(...Array.from({length:49},(_,i)=>limit(pose(q,i/48)))))
    }
    const z=clamp(valid(override?.z,p.z),0,.42);
    const x=clamp(valid(override?.x,p.x),
      Math.max(q.bounds.left*.82,-z*q.cx/q.fx*.92),
      Math.min(q.bounds.right*.82,z*(1-q.cx)/q.fx*.92));
    let yaw=clamp(valid(override?.yaw,p.yaw*cache.get(a)),-.62,.62);
    if(override)yaw*=limit({x,z,yaw});
    const c=Math.cos(yaw),s=Math.sin(yaw);
    let vertical=ay;
    if(override?.tilt){
      // Vertical lens shift keeps upright edges vertical. Test both ends
      // of the tilted frustum against the original photograph at this yaw.
      let lo=-Infinity,hi=Infinity;
      for(const side of [-.5,.5]){
        const inv=(c-s*(ax+side*spanX))/(q.f*(1-z));
        lo=Math.max(lo,(q.cy-.996)*inv+.5*spanY);
        hi=Math.min(hi,(q.cy-.004)*inv-.5*spanY)
      }
      if(lo<=hi)vertical=clamp(ay+valid(override.tilt,0)/q.f,lo,hi)
    }
    return {x,z,y:q.eye,yaw,c,s,ax,ay:vertical,spanX,spanY};
  }

  function reliefMap(map){
    if(!map||!Number.isInteger(map.width)||!Number.isInteger(map.height)||
      map.width<2||map.height<2||map.width>256||map.height>256||
      map.data?.length!==map.width*map.height)return null;
    const data=Float32Array.from(map.data,x=>clamp(valid(x,0)));
    if(!data.some(x=>x>0))return null;
    return {width:map.width,height:map.height,data};
  }
  function sampleRelief(m,u,v){
    const x=clamp(u)*(m.width-1),y=clamp(v)*(m.height-1);
    const l=Math.min(m.width-2,x|0),t=Math.min(m.height-2,y|0);
    const i=t*m.width+l,j=i+m.width,d=m.data;
    return lerp(lerp(d[i],d[i+1],x-l),lerp(d[j],d[j+1],x-l),y-t);
  }

  // Trace the moving camera's ray. Its first intersection is the actual
  // visible surface. Reproject that world point through the anchor camera.
  function hit(q,p,ax,ay,relief,out){
    const dx=p.c*ax+p.s,dz=p.c-p.s*ax;
    let k=(1-p.z)/dz,plane=0;
    if(p.x+k*dx<q.bounds.left){k=(q.bounds.left-p.x)/dx;plane=1}
    if(p.x+k*dx>q.bounds.right){k=(q.bounds.right-p.x)/dx;plane=2}
    if(k*ay>q.height-q.eye){k=(q.height-q.eye)/ay;plane=3}
    if(k*ay< -q.eye){k=-q.eye/ay;plane=4}
    // A hard fold at an inferred wall edge can cut across a bed or a
    // curtain. Limit the relief and ease the seam identically on CPU/GPU.
    const far=(1-p.z)/dz,d=far-k;
    k=far-.58*d*d/(d+.075);
    let z=p.z+k*dz;
    let u=q.cx+(p.x+k*dx)*q.fx/z,v=q.cy-k*ay*q.f/z;
    if(relief&&p.z>0){
      // Bounded inward displacement from registered near-field parallax.
      // Unsupported regions keep the plain shell.
      const shift=sampleRelief(relief,u,v);
      if(shift>0){
        k-=Math.min(.095*z/dz,.18*k)*shift;
        z=p.z+k*dz;u=q.cx+(p.x+k*dx)*q.fx/z;v=q.cy-k*ay*q.f/z;
      }
    }
    out.u=u;out.v=v;out.z=z;out.plane=plane;
    return out;
  }
  function project(q,p,u,v,relief=null){
    return hit(q,p,p.ax+(u-.5)*p.spanX,p.ay+(.5-v)*p.spanY,relief,{});
  }

  function inverse(h){
    const [a,b,c,d,e,f,g,i,j]=h;
    const v=[e*j-f*i,c*i-b*j,b*f-c*e,f*g-d*j,a*j-c*g,c*d-a*f,d*i-e*g,b*g-a*i,a*e-b*d];
    const det=a*v[0]+b*v[3]+c*v[6];
    return Math.abs(det)>1e-8?v.map(x=>x/det):null;
  }

  const widthOf=i=>i?.naturalWidth||i?.width;
  const heightOf=i=>i?.naturalHeight||i?.height;
  function pixels(image,options){
    const w=widthOf(image),h=heightOf(image);
    if(!(w>1&&h>1))throw Error('원본 객실 사진의 크기를 확인하세요.');
    if(image.data?.length===w*h*4)return {width:w,height:h,data:new Uint8ClampedArray(image.data)};
    const scale=Math.min(1,2560/Math.max(w,h));
    const W=Math.max(2,Math.round(w*scale)),H=Math.max(2,Math.round(h*scale));
    const c=options.createCanvas?.(W,H)||root.document?.createElement('canvas')||
      (typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(W,H):null);
    if(!c)throw Error('사진을 불러올 캔버스를 만들 수 없습니다.');
    c.width=W;c.height=H;
    try{
      const ctx=c.getContext('2d',{willReadFrequently:true});
      ctx.fillStyle='#151a1d';ctx.fillRect(0,0,W,H);
      ctx.drawImage(image,0,0,W,H);
      return {width:W,height:H,data:ctx.getImageData(0,0,W,H).data};
    }finally{c.width=c.height=1}
  }

  // Fuse registered, photometrically consistent samples once. Disagreeing
  // detail, reflections, duplicates and unrelated groups never fill holes.
  function fuse(base,other,h,confidence){
    const src=other.data,dst=base.data,bw=base.width,bh=base.height,w=other.width,v=other.height;
    let count=0;
    for(let y=0;y<bh;y++){
      const ny=(y+.5)/bh;
      const a=h[1]*ny+h[2],b=h[4]*ny+h[5],c=h[7]*ny+h[8];
      for(let x=0;x<bw;x++){
        const nx=(x+.5)/bw,den=h[6]*nx+c;
        if(Math.abs(den)<1e-6)continue;
        const u=(h[0]*nx+a)/den,t=(h[3]*nx+b)/den;
        if(!(u>=0&&u<1&&t>=0&&t<1))continue;
        const j=4*(((t*v)|0)*w+((u*w)|0)),i=4*(y*bw+x);
        if(src[j+3]!==255)continue;
        const delta=Math.max(Math.abs(src[j]-dst[i]),Math.abs(src[j+1]-dst[i+1]),Math.abs(src[j+2]-dst[i+2]));
        if(delta>32)continue;
        const mix=(.15+.2*confidence)*(1-delta/33);
        for(let k=0;k<3;k++)dst[i+k]+=mix*(src[j+k]-dst[i+k]);
        count++;
      }
    }
    return count;
  }
  function texture(images,q,inf,opts){
    const base=pixels(images[q.anchor],opts),fused=[];
    const adjacent=(Array.isArray(inf.matches)?inf.matches:[])
      .filter(m=>m&&m.accepted===true&&!m.duplicate&&(m.a===q.anchor||m.b===q.anchor))
      .sort((a,b)=>b.inliers-a.inliers);
    for(const m of adjacent){
      if(fused.length>=3)break;
      const secondary=m.a===q.anchor?m.b:m.a;
      if(!Number.isInteger(secondary)||!images[secondary]||secondary===q.anchor||
        !inf.connected?.includes(secondary)||fused.includes(secondary)||
        !Array.isArray(m.H)||m.H.length!==9||!m.H.every(Number.isFinite))continue;
      const inv=inverse(m.H);
      if(!inv)continue;
      const other=pixels(images[secondary],opts);
      if(fuse(base,other,m.a===q.anchor?m.H:inv,clamp(valid(m.confidence,0))))fused.push(secondary);
    }
    return {base,fused};
  }

  // Two colour channels per lane. Bilinear image sampling avoids nearest-
  // neighbour shimmer while keeping the CPU path usable on non-WebGL devices.
  function mix32(a,b,f){
    const k=256-f;
    return ((((a&0xff00ff)*k+(b&0xff00ff)*f)>>>8)&0xff00ff)|
      (((a>>>8&0xff00ff)*k+(b>>>8&0xff00ff)*f)&0xff00ff00);
  }
  function software(base,q,relief){
    const buffers=new Map();
    const src=new Uint32Array(base.data.buffer,base.data.byteOffset,base.width*base.height);
    const w=base.width,h=base.height;
    return function draw(ctx,p){
      const W=ctx.canvas.width,H=ctx.canvas.height;
      const id=W+'x'+H;
      if(!buffers.has(id)){
        if(buffers.size>=2)buffers.clear();
        const buffer=ctx.createImageData(W,H);
        buffers.set(id,{buffer,dst:new Uint32Array(buffer.data.buffer,buffer.data.byteOffset,W*H)})
      }
      const {buffer,dst}=buffers.get(id);
      const uv={u:0,v:0,z:0,plane:0},sx=p.spanX/W,sy=p.spanY/H;
      const bx=p.ax-.5*p.spanX+.5*sx,by=p.ay+.5*p.spanY-.5*sy;
      const step=W>=800?8:4;
      for(let y=0;y<H;y++){
        const ay=by-y*sy;
        let i=y*W;
        hit(q,p,bx,ay,relief,uv);
        let u=clamp(uv.u*w-.5,0,w-1),v=clamp(uv.v*h-.5,0,h-1);
        for(let x=0;x<W;){
          let end=x===W-1?W:Math.min(W-1,x+step);
          const plane=uv.plane;
          hit(q,p,bx+sx*end,ay,relief,uv);
          if(plane!==uv.plane&&end-x>1){
            // Re-evaluate at a boundary instead of blurring wall corners.
            end=x+1;hit(q,p,bx+sx*end,ay,relief,uv);
          }
          const nextU=clamp(uv.u*w-.5,0,w-1),nextV=clamp(uv.v*h-.5,0,h-1);
          const du=(nextU-u)/(end-x),dv=(nextV-v)/(end-x);
          for(;x<end;x++){
            const l=Math.min(w-2,u|0),t=Math.min(h-2,v|0);
            const j=t*w+l,b=j+w,fu=((u-l)*256+.5)|0,fv=((v-t)*256+.5)|0;
            dst[i++]=mix32(mix32(src[j],src[j+1],fu),mix32(src[b],src[b+1],fu),fv);
            u+=du;v+=dv;
          }
          u=nextU;v=nextV;
        }
      }
      ctx.putImageData(buffer,0,0);
    };
  }

  // The fragment shader traces the same world-space intersections as hit().
  // The CPU path stays available on devices without WebGL and after context loss.
  function gpu(base,q,relief){
    if(!root.document?.createElement)return null;
    const canvas=root.document.createElement('canvas');
    const gl=canvas.getContext('webgl',{alpha:false,depth:false,stencil:false,antialias:false});
    if(!gl)return null;
    const program=gl.createProgram(),textures=[],buffer=gl.createBuffer();
    function dispose(){
      if(!gl.isContextLost()){
        for(const tex of textures)gl.deleteTexture(tex);
        gl.deleteBuffer(buffer);gl.deleteProgram(program);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      }
      canvas.width=canvas.height=1;
    }
    function compile(type,code){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,code);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    const location=key=>gl.getUniformLocation(program,key);
    function upload(key,w,h,type,data){
      if(Math.max(w,h)>gl.getParameter(gl.MAX_TEXTURE_SIZE))throw Error('Texture limit');
      const tex=gl.createTexture(),ix=textures.length,T=gl.TEXTURE_2D;textures.push(tex);
      gl.activeTexture(gl.TEXTURE0+ix);gl.bindTexture(T,tex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
      gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(T,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(T,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(T,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texImage2D(T,0,type,w,h,0,type,gl.UNSIGNED_BYTE,data);
      gl.uniform1i(location(key),ix);
    }
    try{
      compile(gl.VERTEX_SHADER,`attribute vec2 vertex;
        varying highp vec2 screen;
        void main(){screen=.5*vertex;gl_Position=vec4(vertex,0.,1.);}`);
      compile(gl.FRAGMENT_SHADER,`precision highp float;
        varying highp vec2 screen;
        uniform sampler2D photo,relief;
        uniform vec2 dims;
        uniform vec4 lens,room,cam,viewport;
        vec2 projectPoint(vec3 ray, float t){
          return lens.xy+(vec2(cam.x,0.)+t*ray.xy)*lens.zw/(cam.y+t*ray.z);
        }
        void main(){
          vec2 a=viewport.xy+screen*viewport.zw;
          vec3 ray=vec3(cam.z*a.x+cam.w,a.y,cam.z-cam.w*a.x);
          float t=(1.-cam.y)/ray.z;
          if(cam.x+t*ray.x<room.x)t=(room.x-cam.x)/ray.x;
          if(cam.x+t*ray.x>room.y)t=(room.y-cam.x)/ray.x;
          if(t*ray.y>room.z)t=room.z/ray.y;
          if(t*ray.y<room.w)t=room.w/ray.y;
          float farT=(1.-cam.y)/ray.z,d=farT-t;
          t=farT-.58*d*d/(d+.075);
          vec2 uv=projectPoint(ray,t);
          float delta=texture2D(relief,(uv*(dims-1.)+.5)/dims).r;
          t-=min(.095*(cam.y+t*ray.z)/ray.z,.18*t)*delta;
          gl_FragColor=texture2D(photo,projectPoint(ray,t));
        }`);
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);gl.disable(gl.DITHER);
      const loc=gl.getAttribLocation(program,'vertex');
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
      gl.uniform4f(location('lens'),q.cx,q.cy,q.fx,-q.f);
      gl.uniform4f(location('room'),q.bounds.left,q.bounds.right,q.height-q.eye,-q.eye);
      gl.uniform2f(location('dims'),relief?.width||1,relief?.height||1);
      upload('photo',base.width,base.height,gl.RGBA,new Uint8Array(base.data.buffer,base.data.byteOffset,base.data.byteLength));
      upload('relief',relief?.width||1,relief?.height||1,gl.LUMINANCE,
        relief?Uint8Array.from(relief.data,x=>Math.round(255*x)):new Uint8Array(1));
      const view=location('viewport'),cam=location('cam');
      if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL setup');
      return {dispose,draw(ctx,p){
        const w=ctx.canvas.width,h=ctx.canvas.height;
        if(canvas.width<w||canvas.height<h||canvas.width*h!==canvas.height*w){
          canvas.width=w;canvas.height=h;
          if(gl.drawingBufferWidth!==w||gl.drawingBufferHeight!==h)throw Error('Framebuffer size');
          gl.viewport(0,0,w,h);
        }
        gl.uniform4f(view,p.ax,p.ay,p.spanX,p.spanY);
        gl.uniform4f(cam,p.x,p.z,p.c,p.s);
        gl.drawArrays(gl.TRIANGLES,0,3);
        if(gl.isContextLost())throw Error('WebGL context lost');
        ctx.drawImage(canvas,0,0,w,h);
      }};
    }catch{dispose();return null}
  }

  function create(images,inference={},options={}){
    if(!Array.isArray(images)||!images.length)throw Error('객실 사진을 선택하세요.');
    const anchor=images[inference.anchor??0];
    if(!anchor)throw Error('구조도와 기준 사진을 다시 확인하세요.');
    const q=plan(inference,widthOf(anchor)/heightOf(anchor));
    const {base,fused}=texture(images,q,inference,options);
    const relief=reliefMap(inference.relief);
    let drawFrame=software(base,q,relief),shader=null;
    if(!options.createCanvas&&options.backend!=='cpu'){
      try{shader=gpu(base,q,relief)}catch{}
    }
    return {
      plan:q,fused,get backend(){return shader?'webgl':'cpu'},
      draw(ctx,t,override){
        if(!drawFrame)throw Error('객실 미리보기를 다시 여세요.');
        if(!ctx?.canvas?.width||!ctx.canvas.height)throw Error('영상 화면의 크기를 확인하세요.');
        const p=camera(q,t,ctx.canvas.width/ctx.canvas.height,override);
        if(shader){
          try{shader.draw(ctx,p);return p}catch{shader.dispose();shader=null}
        }
        drawFrame(ctx,p);return p;
      },
      dispose(){drawFrame=null;shader?.dispose();shader=null}
    };
  }
  root.SNWalk=Object.freeze({plan,pose,camera,project,create});
})(typeof window!=='undefined'?window:globalThis);
