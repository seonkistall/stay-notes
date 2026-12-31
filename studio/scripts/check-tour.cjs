// Reproduce geometry checks without copying photos, keys or deployment URLs
// into the repository. The live mode talks only to the local Studio server.
'use strict';
const {spawnSync}=require('node:child_process');
const assert=require('node:assert/strict');
global.window=global;
require('../client/vision.js');
require('../client/route.js');
const origin='http://127.0.0.1:4317';

async function lookup(name){
 let bytes;
 if(name==='--stdin')bytes=process.stdin;
 else{
  const response=await fetch(origin+'/api/stay/lookup',{
   method:'POST',headers:{origin,'content-type':'application/json','x-stay-action':'lookup'},
   body:JSON.stringify({name}),signal:AbortSignal.timeout(65000)
  });
  if(!response.ok)throw Error('숙소 조회 실패 ('+response.status+')');
  bytes=response.body
 }
 const chunks=[];let n=0;
 for await(const part of bytes){
  n+=part.length;if(n>24000000)throw Error('응답 크기 초과');
  chunks.push(part)
 }
 const rows=JSON.parse(Buffer.concat(chunks).toString('utf8')).value?.rows;
 if(!Array.isArray(rows)||!rows.length||rows.length>8)throw Error('조회 가능한 객실 사진이 없습니다.');
 return rows
}
function decode(row){
 const raw=row.data||'';
 if(!/^data:image\/(jpeg|png|webp);base64,/.test(raw))throw Error('지원하지 않는 사진 형식');
 const input=Buffer.from(raw.slice(raw.indexOf(',')+1),'base64');
 const {stdout:ppm,status,error}=spawnSync('ffmpeg',[
  '-v','error','-protocol_whitelist','pipe','-f','image2pipe','-i','pipe:0',
  '-frames:v','1','-vf',"scale=w='min(2048,iw)':h='min(2048,ih)':force_original_aspect_ratio=decrease",
  '-c:v','ppm','-f','image2pipe','pipe:1'
 ],{input,timeout:15000,maxBuffer:14000000,windowsHide:true});
 if(error||status!==0)throw Error('FFmpeg로 사진을 읽지 못했습니다.');
 const header=ppm.subarray(0,48).toString('latin1').match(/^P6\s+(\d+)\s+(\d+)\s+255\n/);
 assert.ok(header);
 const width=+header[1],height=+header[2],pos=header[0].length;
 assert.equal(ppm.length-pos,width*height*3);
 const data=new Uint8ClampedArray(width*height*4);
 for(let i=pos,k=0;i<ppm.length;i+=3,k+=4){
  data[k]=ppm[i];data[k+1]=ppm[i+1];data[k+2]=ppm[i+2];data[k+3]=255
 }
 return {width,height,data}
}
function testCamera(route){
 let frame;
 const ctx={canvas:{width:256,height:144},createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  putImageData(img){frame=Buffer.from(img.data)}};
 let previous;
 for(let k=0;k<=24;k++){
  const pose=route.draw(ctx,k/24);
  assert.ok([pose.yaw,pose.pitch,pose.x,pose.z,pose.tan].every(Number.isFinite)&&pose.tan>0);
  if(previous){
   assert.ok(Math.hypot(pose.x-previous.x,pose.z-previous.z)<.10,'카메라 위치 불연속');
   assert.ok(Math.abs(pose.yaw-previous.yaw)<.32,'시선 불연속')
  }
  previous=pose
 }
 const at=route.draw(ctx,.5),original=frame;
 const moved=route.draw(ctx,.5,{strafe:.12,advance:.10});
 assert.ok(Math.abs(moved.x-at.x-.12)<1e-6&&Math.abs(moved.z-at.z-.10)<1e-6);
 assert.ok(!frame.equals(original),'이동 시 화면 변화 없음');
 if(route.detail)route.detail.draw(ctx,.5,{strafe:-.12});
 route.draw(ctx,.5);
 assert.ok(frame.equals(original),'복귀 시 화면 불일치')
}
async function main(){
 const [name,min='0']=process.argv.slice(2).filter(s=>s!=='--canvas');
 const native=process.argv.includes('--canvas')?require('@napi-rs/canvas'):null;
 if(!name||!/^([0-6])$/.test(min))throw Error('node scripts/check-tour.cjs "숙소명" [최소 경로 시점 수]');
 const rows=await lookup(name),groups=new Map();
 for(const row of rows){
  if(row.projection==='equirectangular')continue;
  const id=JSON.stringify([row.roomSource,row.room,row.variant,row.zone]);
  if(!groups.has(id))groups.set(id,[]);
  groups.get(id).push(row)
 }
 let best=0;
 for(const photos of groups.values()){
  const images=native?await Promise.all(photos.map(async row=>{
   if(!/^data:image\/(jpeg|png|webp);base64,/.test(row.data))throw Error('사진 형식 오류');
   const img=await native.loadImage(Buffer.from(row.data.split(',')[1],'base64'));
   const k=Math.min(1,2048/Math.max(img.width,img.height));
   const w=Math.round(img.width*k),h=Math.round(img.height*k);
   const g=native.createCanvas(w,h).getContext('2d');
   g.imageSmoothingQuality='high';g.drawImage(img,0,0,w,h);
   return g.getImageData(0,0,w,h)
  })):photos.map(decode);
  const inf=SNVision.infer(images.map(i=>SNVision.prepare(i)),photos);
  const r=SNRoute.create({images,inf,photos});
  if(r)testCamera(r);
  const path=['multi','pair'].includes(r?.mode)?r.ids.map(i=>i+1):[];
  best=Math.max(best,path.length);
  console.log(JSON.stringify({decoder:native?'canvas':'ffmpeg',room:photos[0].room,photos:photos.length,path,span:r?.span||0,
   depthOnly:r?.depthIds.map(i=>i+1)||[],detail:r?.detail?r.detail.id+1:null,
   mode:r?.mode||'no-verified-path',checked:!!r}))
 }
 if(!groups.size||best<+min)throw Error('요청한 길이의 실사 경로를 확인할 수 없습니다.')
}
main().catch(e=>{console.error(e?.message?.slice(0,160));process.exitCode=1});
