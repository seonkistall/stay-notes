// Private, additive backup. Importing a full studio backup would replace the user's ledger.
(function(w){
 'use strict';
 const desktop='Stay-Notes-Desktop.html';
 function projectName(title){
  const label=Array.from(String(title||'프로젝트').normalize('NFC').replace(/[\p{C}<>:"/\\|?*]/gu,' ').replace(/\s+/g,' ').trim()).slice(0,38).join('').replace(/[. ]+$/,'');
  const date=new Date(),stamp=new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,19).replace(/[-:]/g,'').replace('T','-');
  const tag=Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>n.toString(16).padStart(2,'0')).join('');
  return [stamp,tag,label||'숙소'].join('-')
 }
 async function contents(i,online,validate){
  const json=JSON.stringify(i.m);
  if(i.m?.schema!=='stay-notes-1'||i.m.viewer||!i.m.groups?.length||i.m.links?.length!==4)throw Error('저장할 편집 프로젝트를 확인하세요.');
  if(new Blob([json]).size>250*1024*1024)throw Error('불러올 수 있는 크기는 최대 250MB입니다. 사진을 줄여 주세요.');
  // The import validator cleans up old metadata in place. Never change the open project.
  if(validate)validate(JSON.parse(json));
  const files=[['project.json',json]],notes=['Stay Notes 개인용 프로젝트','사진과 도면, 메모, 제휴 링크가 포함될 수 있습니다. 폴더를 공유하거나 공개하지 마세요.'];
  const x=i.x&&w.SNCore.fromEntry(i.x);
  if(x&&!x.organic){
   files.push(['referral.json',JSON.stringify({schema:'stay-referrals-1',entries:[x]})]);
   notes.push('referral.json에는 등록한 제휴 정보가 있습니다. 다른 기기에서 이 파일을 불러오면 링크를 별도 작업으로 추가합니다. 발급 상태는 제휴사에서 확인하세요.')
  }
  if(online){
   const url=new URL('/',w.location.origin);
   if(x?.kind==='name'){url.pathname='/tour';url.searchParams.set('hotel',x.raw)}
   files.push(['Stay Notes.url','[InternetShortcut]\r\nURL='+url.href+'\r\n']);
   notes.push('온라인 앱을 열려면 Stay Notes.url을 선택하세요. 바로 가기가 차단된 경우 아래 주소를 브라우저에서 여세요. 로그인이 필요할 수 있습니다.\r\n'+url.href);
   try{
    const res=await fetch('/'+desktop,{mode:'same-origin',credentials:'same-origin',redirect:'error',signal:AbortSignal.timeout(10000)});
    if(res.ok&&res.headers.get('content-type')?.startsWith('text/html')){
     const html=await res.text();
     if(html.includes('<title>Stay Notes Studio</title>')&&html.includes('global.SNStudio=Object.freeze(')&&!/<script\s+src=/i.test(html))files.push([desktop,html])
    }
   }catch{/* The project remains usable with an existing desktop copy. */}
  }
  notes.splice(1,0,files.some(([k])=>k===desktop)?'Stay-Notes-Desktop.html을 열어 오프라인에서 편집할 수 있습니다.':'기존 Stay Notes 앱이나 데스크톱 HTML을 여세요.',
   '프로젝트 → 파일 불러오기에서 project.json을 선택하세요. 기존 작업과 정산 내역을 유지하고 사본을 추가합니다.');
  files.push(['사용법.txt','\uFEFF'+notes.join('\r\n\r\n')]);
  return files
 }
 async function exists(parent,name){
  try{await parent.getDirectoryHandle(name);return true}
  catch(err){if(err.name==='NotFoundError')return false;if(err.name==='TypeMismatchError')return true;throw err}
 }
 async function write(root,folder,files){
  const parent=await root.getDirectoryHandle('Stay Notes',{create:true});
  if(await exists(parent,folder))throw Error('같은 이름의 폴더가 이미 있습니다.');
  const dir=await parent.getDirectoryHandle(folder,{create:true});
  for(const [name,data] of files){
   if(await exists(dir,name))throw Error('같은 이름의 파일이 이미 있습니다.');
   try{
    const file=await dir.getFileHandle(name,{create:true}),stream=await file.createWritable({mode:'exclusive'});
    try{await stream.write(data);await stream.close()}catch(err){await stream.abort().catch(()=>{});throw err}
   }catch(err){
    // Some browsers block Windows shortcuts. The readme also contains the URL.
    if(name!=='Stay Notes.url')throw err
   }
  }
 }
 async function save(i,online,validate){
  let root,reason='';
  if(online&&typeof w.showDirectoryPicker==='function'){
   try{root=await w.showDirectoryPicker({id:'stay-notes-outcome',startIn:'desktop',mode:'readwrite'})}
   catch(err){if(err.name==='AbortError'||err.name==='NotAllowedError')return '';reason='폴더를 열지 못해 '}
  }
  const folder=projectName(i.m.hotel),files=await contents(i,online,validate);
  if(root){
   try{
    await write(root,folder,files);
    return root.name+' / Stay Notes / '+folder+'에 저장했습니다.'
   }catch{reason='폴더 저장이 끝나지 않아 '}
  }
  const zip=await w.SNStudio.archive(files.map(([k,data])=>['Stay Notes/'+folder+'/'+k,data]));
  const a=document.createElement('a');a.href=URL.createObjectURL(zip);a.download='Stay-Notes-'+folder+'.zip';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  return reason+'ZIP 다운로드를 요청했습니다. 바탕화면의 Outcome 폴더에 압축을 푸세요.'
 }
 w.SNOutcome=Object.freeze({save})
})(window);
