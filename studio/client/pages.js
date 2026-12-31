// Standalone build. Only a name may leave the browser for a catalogue query.
(()=>{
 'use strict';
 const unavailable=async()=>{throw Error('독립 실행본에는 개인 Pages 연동이 없습니다.')};
 async function gallery(x,params={}){
  if(x.kind!=='name'||Object.keys(params).length)throw Error('독립 실행본에서는 숙소명을 입력하세요.');
  const r=await fetch('/api/stay/lookup',{method:'POST',headers:{'X-Stay-Action':'lookup','Content-Type':'application/json'},body:JSON.stringify({name:x.raw}),signal:AbortSignal.timeout(54000)});
  const data=await r.json();
  if(!r.ok||data.status!=='success')throw Error(data.message||'숙소 조회에 실패했습니다.');
  return data.value
 }
 window.SNPages=Object.freeze({gallery,read:unavailable,enqueue:unavailable,result:unavailable});
})();
