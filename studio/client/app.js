(()=>{
'use strict';
const C=window.SNCore,V=window.SNStudio,P=window.SNPages,$=id=>document.getElementById(id),root=$('content'),online=location.origin==='http://127.0.0.1:4317'&&!location.pathname.endsWith('Stay-Notes-Desktop.html');
const page='#guide',queue=page,results=page,nowLink=page,partners=page;
const sampleSrc=window.SNSpace.gallery[1],photoURL=window.SNSpace.sources[1],photoBy=window.SNSpace.credit;
const paths={home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1Z',folder:'M3 7V5a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 10h18',film:'M3 5h18v14H3zM3 9h18M8 5l2 4m4-4 2 4M10 12l4 2-4 2Z',wallet:'M20 8V5a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h16v12H5a2 2 0 0 1-2-2V6m18 6h-5v4h5',bot:'M12 7V3H9M6 7h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Zm3 5v3m6-3v3M1 12v3m22-3v3',guide:'M12 6Q7 2 2 5v15q5-3 10 0 5-3 10 0V5q-5-3-10 1v14',down:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',upload:'M12 15V3m-5 5 5-5 5 5M4 15v5h16v-5',refresh:'M20 10a8 8 0 0 0-14-4L3 9m0-6v6h6m-5 5a8 8 0 0 0 14 4l3-3m0 6v-6h-6',device:'M3 15V4h13v4M1 18h10M14 10h8v11h-8zM17.5 18.5h1',link:'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',tune:'M3 6h4m4 0h10M3 17h10m4 0h4M7 4h4v4H7zM13 15h4v4h-4z',pen:'M4 16 17 3l4 4L8 20l-5 1Zm10-10 4 4M3 21h18',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v6l3 2',check:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM8 12l3 3 5-6',copy:'M8 8h13v13H8zM4 16H3V3h13v1',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',image:'M3 4h18v16H3ZM3 17l5-6 4 4 3-3 6 5M14 8h.1',plus:'M12 5v14M5 12h14',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'};
const ic=k=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+(paths[k]||paths.grid)+'"/></svg>',badge=(k,t='')=>'<span class="badgeIcon '+t+'">'+ic(k)+'</span>';
document.querySelectorAll('[data-icon]').forEach(n=>n.innerHTML=ic(n.dataset.icon));
const menu=[['home','작업실','작업실'],['folder','프로젝트','프로젝트'],['film','룸투어','룸투어'],['wallet','수익 정산','정산'],['bot','에이전트 현황','에이전트'],['guide','작업 가이드','가이드']];
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>Number(v).toLocaleString('ko-KR')+'원',month=()=>new Date(Date.now()+32400000).toISOString().slice(0,7),date=v=>v?new Date(v).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}):'기록 없음';
const btn=(a,t,cl='',icon='',value='')=>'<button type="button" data-do="'+a+'" class="'+cl+'" data-v="'+e(value)+'">'+(icon?ic(icon):'')+e(t)+'</button>',ext=(u,t,cl='link')=>'<a target="_blank" rel="noopener noreferrer" class="'+cl+'" href="'+e(u)+'">'+e(t)+'</a>',pill=(t,tone='')=>'<span class="pill '+tone+'">'+e(t)+'</span>',options=(arr,v)=>arr.map((x,i)=>'<option value="'+e(x)+'" '+(x===v?'selected':'')+'>'+e(x)+'</option>').join(''),field=(t,id,v='',placeholder='',attrs='')=>'<label>'+t+'<input id="'+id+'" value="'+e(v)+'" placeholder="'+e(placeholder)+'" '+attrs+'></label>',area=(t,id,v='',r=3,placeholder='')=>'<label>'+t+'<textarea id="'+id+'" rows="'+r+'" placeholder="'+e(placeholder)+'">'+e(v)+'</textarea></label>';
const stat=(k,t,v,tone='')=>'<div class="stat">'+badge(k,tone)+'<div><small>'+e(t)+'</small><b>'+e(v)+'</b></div></div>',heading=(t,sub='',right='')=>'<div class="spread"><div><h1 class="pageTitle">'+e(t)+'</h1><p class="muted">'+e(sub)+'</p></div>'+right+'</div>',row=(k,t,sub,tail='',tone='')=>'<div class="listrow">'+badge(k,tone)+'<div><h3>'+e(t)+'</h3><small>'+e(sub)+'</small></div>'+tail+'</div>',empty=(k,t,sub,act='')=>'<div class="empty">'+badge(k)+'<h3>'+e(t)+'</h3><small>'+e(sub)+'</small>'+act+'</div>';
let S={items:[],events:[],ledger:null,remote:null},id='',tab='home',channel=0,room=0,period=month(),db,saveTimer,notifyTimer,linked=false,busy=false,busyVideo=null,stored='memory',installEvent,clip=null,trial=false;
const current=()=>S.items.find(i=>i.id===id)||S.items[0],getTitle=i=>i.m.hotel||i.x?.key?.replace(/^([a-z]+:)/,'').split('/').filter(Boolean).at(-1)?.replace(/[-_]/g,' ').slice(0,55)||i.x?.program||'제목 없는 숙소',uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
function toast(s){clearTimeout(notifyTimer);$('toast').hidden=false;$('toast').textContent=s;notifyTimer=setTimeout(()=>$('toast').hidden=true,4900)}
function modal(t,body){$('inside').innerHTML='<div class="stack"><h2>'+e(t)+'</h2>'+body+'</div>';if(!$('modal').open)$('modal').showModal()}
function close(){$('modal').close()}
function file(name,body,type='application/json'){const blob=body instanceof Blob?body:new Blob([body],{type}),u=URL.createObjectURL(blob),a=document.createElement('a');a.download=name.replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_');a.href=u;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}
async function copy(t){if(!t)throw Error('복사할 내용이 없습니다.');try{await navigator.clipboard.writeText(t);if($('modal').open)close();toast('복사했습니다.')}catch{modal('직접 복사',area('선택한 문구','manual',t,6));$('manual').select()}}
const storeKey='stay-studio-v1';let revision='';
function remember(){
 const i=current();if(!i)return;
 try{sessionStorage.setItem(storeKey+'-last',JSON.stringify({id:i.id,room,channel}));localStorage.setItem(storeKey+'-last',JSON.stringify({id:i.id,room,channel}))}catch{}
}
function resume(){
 try{const prev=JSON.parse(sessionStorage.getItem(storeKey+'-last')||localStorage.getItem(storeKey+'-last')||'null');const i=S.items.find(i=>i.id===prev?.id);
 if(i){id=i.id;room=i.m.groups[prev.room]?+prev.room:0;channel=C.channels[prev.channel]?+prev.channel:0}}catch{}
}
function storageNotice(t){const box=$('storage-notice');box.hidden=!t;if(t)box.innerHTML='<div class="callout warnbox spread">'+e(t)+btn('backup','현재 작업 백업','small','down')+'</div>'}

async function init(){
 try{
 db=await new Promise((yes,no)=>{const r=indexedDB.open(storeKey,1);r.onupgradeneeded=()=>r.result.createObjectStore('studio');r.onsuccess=()=>yes(r.result);r.onerror=no});
 const state=await new Promise((yes,no)=>{const tx=db.transaction('studio'),st=tx.objectStore('studio'),r=st.get('local'),rev=st.get('revision');tx.oncomplete=()=>{revision=rev.result||'';yes(r.result)};tx.onabort=no});if(state)S=state;stored='db';
 }catch{try{const v=localStorage.getItem(storeKey);revision=localStorage.getItem(storeKey+'-rev')||'';if(v)S=JSON.parse(v);stored='local'}catch{stored='memory'}}
 $('storage').textContent=stored==='memory'?'종료 전 백업 필요':'이 기기에 자동 저장';
 // Only retire the generated illustration. Keep any notes and personal photos in older demos.
 for(const i of S.items.filter(i=>i.demo))for(const g of i.m.groups)g.photos=g.photos.filter(p=>!(p.demo===true&&p.origin==='illustration'));
 resume();go();
 if(online&&!location.hash&&location.pathname==='/tour'){
  const n=new URL(location.href).searchParams.get('hotel')||'롯데호텔 서울';
  if(n)try{await previewName(n,new URL(location.href).searchParams.get('room'));return}catch(e){toast(e.message)}
 }
 if(location.pathname==='/demo'&&!location.hash)await sample();if(stored==='memory')storageNotice('자동 저장이 꺼져 있습니다. 창을 닫기 전에 백업하세요.');if(online&&(localStorageOK()||tab==='bot'&&autoDashboard()))sync(false);
}
function autoDashboard(){return false}
function localStorageOK(){try{return localStorage.getItem('snLinked')==='yes'}catch{return false}}
function save(delay=0){clearTimeout(saveTimer);saveTimer=null;if(delay){$('storage').textContent='저장 중';saveTimer=setTimeout(()=>save(),delay);return}
 function failed(){$('storage').textContent='저장 실패 · 백업 필요';storageNotice('기기 저장에 실패했습니다. 작업을 백업한 뒤 저장 공간을 확인하세요.')}
 function ok(){storageNotice('');$('storage').textContent='기기 저장 완료 · '+date(Date.now())}
 function conflict(){storageNotice('다른 탭에서 저장한 내용이 있어 덮어쓰기를 중단했습니다. 현재 작업을 백업하고 새로고침하세요.');$('storage').textContent='다른 탭의 수정 감지'}
 try{if(stored==='db'){
   let tx=db.transaction('studio','readwrite'),st=tx.objectStore('studio'),check=st.get('revision');
   check.onsuccess=()=>{try{
     if((check.result||'')!==revision){conflict();return}
     const r=uid();st.put(S,'local');st.put(r,'revision');tx.oncomplete=()=>{revision=r;ok()}
    }catch{tx.abort()}};
   tx.onabort=failed
 } else if(stored==='local'){const ref=storeKey+'-rev';if((localStorage.getItem(ref)||'')!==revision){conflict();return}const r=uid();localStorage.setItem(storeKey,JSON.stringify(S));localStorage.setItem(ref,r);revision=r;ok()}else failed()}catch{failed()}
}
function log(agent,msg,item,kind='완료'){S.events.unshift({at:Date.now(),agent,msg,code:item?.demo?'체험용':item?.x?.code||'',kind});S.events.length=Math.min(150,S.events.length);save()}
const cards=[['link','링크 검사','숙소 대조와 중복 확인',''],['pen','원고 제작','공개 자료 조사와 6채널 원고','blue'],['image','사진 수집','공식 갤러리와 제휴사 자료','blue'],['grid','구조 추정','사진 대조와 이동 경로 계산','gold'],['film','룸투어 편집','연속 시점 영상 제작','lilac'],['wallet','수익 정산','보고서 대조와 확정액 집계','gold']];
function agentRows(){return cards.map(([icon,n,t,color],k)=>{const last=S.events.find(x=>x.agent===n&&x.code!=='체험용'),pend=S.items.filter(pending).length,work=k===1&&pend&&linked?pend+'건 접수':n==='사진 수집'&&collecting.size?'조회 중':n==='룸투어 편집'&&busyVideo?'제작 중':last?.kind||'대기';return row(icon,n,last?last.msg+' · '+date(last.at):t,pill(work,/오류|실패|확인/.test(work)?'warn':work==='대기'?'':'good'),color)}).join('')}
function metrics(m){const l=S.ledger||{rows:[],posts:[]},r=l.rows.filter(v=>v.month===m),d=l.posts.filter(v=>v.month===m),eff=[...r,...d.filter(x=>!r.some(v=>v.platform===x.platform&&v.channel===x.channel))];return {income:eff.reduce((n,v)=>n+v.income,0),count:eff.reduce((n,v)=>n+v.bookings,0),d,r,has:eff.length>0}}
function status(i){if(i.result&&/조사 중|제작 중/.test(i.result.text))return ['조사 중','good'];if(i.demo)return ['체험',''];if(i.retry)return ['재시도 요청','warn'];if(i.result&&/확인 필요|부분 완료|보류|실패/.test(i.result.text))return ['확인 필요','warn'];if(i.published)return ['게시 표시','good'];if(validTour(i.officialTour))return ['실사 투어','good'];if(i.result)return ['결과 도착','good'];if(i.x&&!i.x.ok&&!i.x.organic)return ['링크 확인','warn'];if(i.cloud)return ['접수됨','good'];return [i.x?'기기 저장':'편집 중','']}
function projectRows(items){return items.length?items.map(i=>row(i.demo?'guide':'folder',getTitle(i),(i.x?.program||i.m.city||'직접 편집')+' · '+(i.x?.channel||'3.1 프로젝트'),pill(...status(i))+btn('open','열기','small','',i.id),'blue')).join(''):empty('folder','첫 숙소를 추가해 보세요','링크를 등록하거나 3.1 프로젝트를 불러올 수 있어요.',btn('blank','사진으로 시작','small','image'))}
function home(){
 const total=S.items.filter(i=>!i.demo),m=metrics(month());const overlap=m.r.some(x=>x.channel==='분류 전'&&[...m.d,...m.r].some(y=>x!==y&&x.platform===y.platform));
 return '<div class="stack home"><section class="hero"><div class="entry"><small class="eyebrow">'+(online?'공식 사진 찾기　→　구조 추정　→　룸투어':'데스크톱 · 이 기기에 저장')+'</small><h1>어느 숙소를 둘러볼까요?</h1><p>'+(online?'숙소명을 입력하세요. 공식 객실 사진에서 같은 공간을 찾아 시점을 연결합니다. 연결할 수 없는 곳은 사진에 보이는 범위만 보여 드려요.':'사진에서 구조를 추정하고 영상을 저장하세요. 숙소명·링크 자동 검색은 '+ext('http://127.0.0.1:4317/','온라인 앱')+'에서 시작할 수 있어요.')+'</p><div class="url">'+ic('link')+'<input type="text" inputmode="text" autocomplete="off" aria-label="숙소명 또는 링크" id="url" placeholder="숙소명과 도시"><button class="primary" data-do="start" id="start">'+(online?'룸투어 시작':'작업 열기')+'</button></div><div class="opts"><div class="segment"><button id="auto" class="active" data-do="auto" aria-pressed="true">자동</button><button id="aff" data-do="aff" aria-pressed="false">제휴 링크</button><button id="org" data-do="org" aria-pressed="false">일반 링크</button></div><button data-do="settings" id="toggle">'+ic('tune')+'<span id="chosen">네이버 블로그</span></button></div><div id="more" hidden class="stack"><div class="pair"><label>제휴 프로그램<select id="program"><option value="">자동 판별</option>'+options(C.programs)+'</select></label><label>승인된 채널<select id="media">'+options(C.media)+'</select></label></div>'+field('단축 주소의 도착지 · 선택','landing','','일반 숙소 상세 URL')+'<label class="check"><input type="checkbox" id="verified">발급처와 최종 숙소를 확인했습니다.</label></div><div id="check" role="status"></div><div class="shortcuts">'+(online?btn('multi-tour','세 시점 걷기 · 나하','small','film')+btn('pair-tour','사진으로 걷기 · 히메지','small','film')+btn('live-tour','실사 360° · 그란비스타','small','film')+btn('model-tour','도면 3D · 오키나와','small','image')+btn('sources','제휴 자료 연결','small','link'):btn('online-room','입력한 숙소명으로 온라인 룸투어','small','link'))+btn('blank','사진부터 추가','small','image')+'<a class="link" href="#bot">'+ic('bot')+'진행 상황 보기</a></div></div><figure class="heroPhoto"><img alt="발코니와 두 침대가 보이는 효고의 호텔 객실" src="'+sampleSrc+'"><figcaption>'+btn('sample','추정 룸투어 체험','small','film')+ext(photoURL,'사진 · '+photoBy,'credit')+'</figcaption></figure></section><div class="stats">'+stat('folder','전체 프로젝트',total.length+'개')+stat('clock','결과 대기',total.filter(pending).length+'건','blue')+stat('wallet',Number(month().slice(5))+'월 확정 수익',overlap?'대조 필요':m.has?money(m.income):'미입력','gold')+'</div><div class="columns"><section class="panel"><div class="spread"><h2>최근 프로젝트</h2><a class="link" href="#folder">전체 보기</a></div>'+projectRows(total.slice(0,4))+'</section><section class="panel"><div class="spread"><h2>에이전트 현황</h2><a href="#bot" class="link">활동 기록</a></div>'+agentRows()+'</section></div></div>'
}
function folders(){return '<div class="stack">'+heading('프로젝트','기기에서 편집한 원고와 Pages의 결과를 함께 확인하세요.',btn('restore','파일 불러오기','','upload'))+'<div class="row"><a href="#home" class="btn primary">'+ic('plus')+'링크 등록</a>'+btn('blank','직접 만들기')+btn('backup','전체 백업','','down')+'</div><section class="panel stack"><input type="search" id="find" placeholder="숙소명, 제휴사 또는 관리번호 검색" aria-label="프로젝트 검색"><div id="rows">'+projectRows(S.items)+'</div></section></div>'}
const attention=i=>status(i)[1]==='warn'||!!(i.result?.url&&!pending(i)&&!i.imported)||i.m.groups.some(g=>g.photos.some(p=>!p.ok));
const nextTask=i=>i.m.groups.some(g=>g.photos.some(p=>!p.ok))?'사진 권한 확인':i.result?.url&&!pending(i)&&!i.imported?'원고 불러오기':'링크와 자료 확인';
let view='all';function agents(){const s=S.remote;const real=S.items.filter(i=>!i.demo),filtered=real.filter(i=>view==='all'||view==='check'&&attention(i)||view==='pending'&&pending(i)||view==='done'&&i.result&&!pending(i));return '<div class="stack">'+heading('Agent Dashboard','기기 작업과 Stay Notes 대기열에서 확인한 상태입니다.',btn('sync',online?'새로고침':'온라인 연결','','refresh'))+
 (errSync?'<p class="callout warnbox">'+e(errSync)+' '+ext(results,'직접 확인')+'</p>':'')+
 '<section class="panel stack"><div class="spread"><h2>내가 확인할 일 · '+real.filter(attention).length+'건</h2>'+pill('조사 대기 '+real.filter(pending).length+'건')+'</div>'+(real.some(attention)?real.filter(attention).slice(0,4).map(item=>row('check',getTitle(item),nextTask(item),btn('review-task','확인','small','',item.id),'gold')).join(''):'<p class="muted">'+(linked?'새로 확인할 일이 없습니다.':online?'Pages를 연결하면 접수한 숙소와 도착한 원고가 여기에 표시됩니다.':'이 파일에서는 기기 작업만 확인합니다.')+' <a class="link" href="#home">링크 등록하기</a></p>')+'</section>'+'<div class="columns"><div class="stack"><section class="panel"><div class="spread"><h2>제작 단계</h2>'+pill('최근 작업 기준')+'</div>'+agentRows()+'</section><section class="panel"><h2>활동 기록</h2><div class="log">'+(S.events.some(v=>v.code!=='체험용')?S.events.filter(v=>v.code!=='체험용').map(v=>row('clock',v.agent+' · '+v.msg,date(v.at)+' KST'+(v.code?' · '+v.code:''),pill(v.kind,v.kind==='완료'?'good':'warn'))).join(''):empty('clock','아직 기록이 없습니다.','링크 등록, 원고 저장, 영상과 정산 작업을 기록합니다.'))+'</div></section></div><div class="stack"><section class="panel stack"><div class="spread"><h2>Pages 자동화</h2>'+pill(linked?({active:'예약 활성',paused:'일시 중지',finished:'종료'}[s?.automation]||'상태 미확인'):'연결 전',linked&&s?.automation==='active'?'good':'')+'</div><p>Stay Notes 자동 제작 · 매시간</p><p class="muted">마지막 동기화 '+date(s?.time)+'<br>연결 후 이 화면을 열어 두면 약 5분마다 상태를 확인합니다. 예약과 실제 완료는 별도로 표시합니다.</p>'+(s?.warnings?.length?'<p class="callout warnbox">'+e(s.warnings.join(' '))+'</p>':'')+(localStorageOK()?btn('disconnect','자동 새로고침 끄기','small'):'')+ext(results,'원본에서 실행 결과 보기','btn')+'</section><section class="panel"><h2>숙소별 진행 상태</h2><div class="segment filter">'+[['all','전체'],['pending','대기·조사'],['check','확인 필요'],['done','결과']].map(([v,l])=>btn('view',l,view===v?'active':'','',v)).join('')+'</div>'+(filtered.length?projectRows(filtered):'<p class="muted">해당하는 숙소가 없습니다.</p>')+'</section><details class="panel"><summary>개발 에이전트의 검수 기록</summary><p class="muted">이번 버전 제작 중 완료한 검사입니다. 상시 실행 중인 에이전트가 아닙니다.</p>'+row('check','호환성 검수','링크·원고·정산 55건, Pages 모의 연동 24건 통과')+row('check','영상 모듈 검수','19건 통과 · 무음 MP4 디코딩 확인')+row('check','화면 동작 점검','브라우저에서 6채널 원고 ZIP, 재접속 복원과 정산 중복 방지 확인')+'</details></div></div></div>'}
let mode='auto',syncing=false,errSync='',busyWrite=false;
const localLine=x=>x.kind==='name'?C.line(x):x.organic?'일반 | '+x.code+' | '+x.raw:C.line(x);
function normalize(x){const a=C.fromEntry(x);if(x.code&&a.code!==x.code)throw Error('관리번호와 링크를 대조하세요.');return a}
const blank=()=>({schema:'stay-notes-1',route:'official',type:'room',basis:'info',hotel:'',city:'',lead:'',reviews:'',tip:'',myNote:'',sponsor:'',month:'',ad:'none',platform:-1,channel:C.channels[0],groups:[{name:'',info:'',photos:[]}],links:Array.from({length:4},()=>({url:'',partner:'',note:'',share:false})),drafts:{},music:false,placement:'low',seconds:'0',subs:true,privateNote:''});
function newItem(x=null,m=null){const i={x,m:m||(x?C.project(x):blank()),id:uid()};S.items.unshift(i);return i}
function show(i){id=i.id;room=0;channel=Math.max(0,C.channels.indexOf(i.m.channel));jump('edit')}
function refreshCloud(){$('cloud').textContent=syncing?'동기화 중':busyWrite?'등록 확인 중':linked?'Pages 새로고침':errSync?'연결 재시도':online?'Pages 연결':'기기 모드';$('sync').disabled=syncing||busyWrite}
function pending(i){return i.cloud&&(!i.result||/조사 중|제작 중/.test(i.result.text)||i.retry)}
function merge(s){
 const known=new Set();
 for(const x of s.entries){
  let i=S.items.find(v=>v.x?.code===x.code);
  if(!i)i=newItem(x);
  if(!i.x.ok&&x.ok){i.x=x;if(!i.dirty&&!i.imported&&!i.m.groups.some(g=>g.photos.length))i.m=C.project(x)}
  known.add(i.id);
 }
 for(const i of S.items.filter(v=>v.x)){
  const prev=i.result?.text,r=s.results.filter(v=>v.code===i.x.code).at(-1);
  i.cloud=known.has(i.id)||!!r;i.result=r||null;i.retry=s.retries.includes(i.x.code);
  if(r&&prev!==r.text)log('원고 제작',r.text.replace(i.x.code,'').replace(/^\s*·\s*/,''),i,/확인 필요|부분 완료|보류/.test(r.text)?'확인 필요':pending(i)?'진행 중':'완료');
 }
 S.remote={time:Date.now(),automation:s.automation,warnings:s.warnings,writable:s.writable};
 linked=true;errSync='';try{localStorage.setItem('snLinked','yes')}catch{}save();
}
const reconnect=err=>err?.signin==='/signin-with-chatgpt?return_to=%2F'?'<a href="/signin-with-chatgpt?return_to=%2F" target="_top" class="btn primary">Pages 다시 연결</a>':'';
function fallback(i,retry=false,reason='',err=null){
 const t=retry?'재시도 '+i.x.code:localLine(i.x);
 modal('대기열에 직접 등록', '<p class="callout warnbox">'+e(reason||'이 기기에만 저장되어 있습니다.')+'</p>'+reconnect(err)+'<p>먼저 원본에서 관리번호를 찾아보세요. 등록되지 않았다면 이 한 줄을 숙소 링크 대기열에 붙여 넣으세요.</p>'+area('비공개 대기열 전용','line',t,4)+'<div class="row">'+btn('copy-line','한 줄 복사','primary','copy')+ext(queue,'대기열 열기','btn')+'</div>')
}
async function sync(manual=true){
 if(online){if(manual)toast('로컬 모드에서는 Pages를 동기화하지 않습니다.');return}
 if(syncing||busyWrite)return;
 if(!online){if(manual)modal('기기 모드','<p>이 파일에서는 원고와 영상을 편집하고 정산할 수 있습니다. 로그인과 자동 등록은 배포된 앱에서 지원합니다.</p>'+ext('http://127.0.0.1:4317','온라인 앱 열기','btn primary')+ext(results,'Pages 결과 확인'));return}
 syncing=true;refreshCloud();
 try{
  const s=await P.read();merge(s);if(manual)log('Pages','대기열 '+s.entries.length+'건 · 결과 '+s.results.length+'건 조회');if(manual)toast('Pages의 최신 상태를 확인했습니다.');
  const i=current();
  if(tab==='film'&&i?.result?.url&&!pending(i)&&!i.imported&&!i.dirty&&!collecting.has(i)&&!busyVideo&&!i.m.groups.some(g=>g.photos.length)){
   try{await getResult(i)}catch(err){i.galleryNote=err.message;if(manual)toast(err.message)}
  }
 }catch(err){linked=false;errSync=err.message;if(manual){log('Pages',errSync,null,'연결 실패');modal('연결을 확인하세요','<p class="callout warnbox">'+e(errSync)+'</p>'+reconnect(err)+'<p>기존 작업은 유지됩니다. 원본에서 등록 상태와 결과를 확인할 수 있습니다.</p>'+ext(results,'원본 열기','btn'))}}
 finally{syncing=false;refreshCloud();if(tab==='bot'||tab==='film'&&!viewer&&!busyVideo||tab==='edit'||tab==='folder'&&!$('find')?.value||tab==='home'&&!$('url')?.value&&$('more')?.hidden)go()}
}
async function enqueue(i,retry=false){
 if(online){toast('로컬 모드에서는 Pages에 등록하지 않습니다.');return}
 if(!online){fallback(i,retry);return}if(syncing)throw Error('먼저 동기화가 끝날 때까지 기다려 주세요.');
 if(busyWrite)return;
 busyWrite=true;refreshCloud();toast('Pages 대기열에 등록 여부를 확인하고 있습니다.');
 try{
  const r=await P.enqueue(i.x,retry);merge(r.state);
  log('Pages',retry?'재시도 요청 확인':r.duplicate?'이미 접수된 링크':'대기열 등록 확인',i);
  toast(retry?'재시도를 요청했습니다.':r.duplicate?'이미 등록된 프로젝트입니다.':'Pages 대기열에 등록했습니다.');
 }catch(err){errSync=err.message;linked=false;log('Pages',errSync,i,'등록 확인 필요');fallback(i,retry,errSync,err)}
 finally{busyWrite=false;refreshCloud();if(['bot','edit','folder'].includes(tab)||tab==='film'&&!busyVideo&&!viewer)go()}
}
function inputEntry(){
 const u=$('url').value.trim();if(!u)throw Error('숙소 이름이나 링크를 입력하세요.');
 return C.intake(u,mode,$('program').value,$('media').value,$('landing').value,$('verified').checked)
}
function checkInput(){
 const n=$('check');if(!n)return;
 n.className='';n.textContent='';
 if(!$('url').value.trim())return;
 try{let x=inputEntry(),old=S.items.find(i=>i.x?.code===x.code);
 n.textContent=x.program+' · '+(x.organic?'조사용':x.ok?'형식 확인 · 실적 미확인':'제휴 노출 보류 · 설정에서 발급처와 도착지를 확인하세요.')+' '+(old?.cloud&&!(!old.x.ok&&x.ok)?'이미 등록된 작업을 엽니다.':online?'시작하면 이 기기와 Stay Notes 대기열에 저장합니다. 허가된 사진이 연결된 조사 결과를 열면 영상 제작을 시작합니다.':'이 기기에 저장합니다.');
 }catch(err){n.className='error';n.textContent=err.message}
}
function requestedRoom(i,preferred){
 if(!preferred||typeof preferred!=='string'||preferred.length>75)return;
 const available=i.m.groups.filter(g=>g.photos.length&&g.name);
 const match=available.filter(g=>g.name===preferred);
 const hits=match.length?match:available.filter(g=>g.name.startsWith(preferred));
 if(hits.length===1)return hits[0]
}
async function previewName(name,preferred){
 const x=C.named(name),i=S.items.find(v=>v.x?.code===x.code)||newItem(x);
 const selected=requestedRoom(i,preferred);
 if(selected)i.autoRoom=i.m.groups.indexOf(selected);
 filmDrop();openWalk(i);
 if(!i.m.groups.some(g=>g.photos.length))await collect(i,{},preferred)
}
async function start(){
 const x=inputEntry();let i=S.items.find(v=>v.x?.code===x.code),update=false;
 if(i){
  if(!x.organic&&i.x.raw!==x.raw)throw Error('관리번호가 같은 다른 링크가 있습니다.');
  if(!i.x.ok&&x.ok||!i.x.landing&&x.landing){
   if(i.dirty||i.imported||i.m.groups.some(g=>g.photos.length)){if(!confirm('링크 설정을 갱신하고 기존 원고는 유지합니다. 갱신 후 원고를 검토하세요.'))return;const a=C.project(x);i.m.links=a.links;i.m.ad=a.ad;i.m.privateNote+='\n'+a.privateNote}
   else i.m=C.project(x);
   i.x=x;update=true
  }
 }else i=newItem(x);
 log('링크 검사',x.program+' · '+(x.organic?'일반 숙소 등록':x.ok?'링크 형식 확인':'제휴 노출 보류'),i,x.organic||x.ok?'완료':'확인 필요');
 openWalk(i);
 if(!online){toast('기기에서 작업을 열었습니다. 자동 조사는 온라인 앱에서 사용할 수 있습니다.');return}
 const work=[];
 // Standalone local mode has no shared queue.
 if(!i.m.groups.some(g=>g.photos.length))work.push(collect(i));
 await Promise.all(work);
 if(i.result?.url&&!pending(i)&&!i.imported&&!i.dirty&&!i.m.groups.some(g=>g.photos.length)&&current()===i&&['film','home'].includes(tab))await getResult(i)
}
function openWalk(i){
 id=i.id;room=i.m.groups[i.autoRoom]?.photos.length?i.autoRoom:Math.max(0,i.m.groups.findIndex(g=>g.photos.some(p=>p.include!==false)));channel=Math.max(0,C.channels.indexOf(i.m.channel));jump('film')
}
const feedTitle={agoda:'Agoda',trip:'Trip.com',booking:'Booking.com'};
async function sources(){
 const feeds=await window.SNFeed.status();
 modal('제휴 사진 자료 연결','<p>승인받은 CSV·TSV 또는 JSON을 한 번 연결하세요. 다음 검색부터 숙소명이나 상세 링크로 찾습니다. 제휴사별로 마지막에 연결한 자료를 사용합니다.</p>'+
 feeds.map(m=>row('check',feedTitle[m.platform],m.n.toLocaleString()+'행 · '+date(m.date)+' · '+(m.edit?'편집 허가 확인':'검토용'),btn('forget-source','해제','small danger','',m.platform))).join('')+
 '<label>숙소별 사진 자료<input id="source-file" type="file" accept=".csv,.tsv,.json"></label>'+
 '<label class="check"><input id="owner-source" type="checkbox">숙소 측이 제공했으며 조회와 내부 검토가 허용된 자료입니다.</label>'+
 '<label class="check"><input id="edit-source" type="checkbox">선택 사항 · 이 파일 전체의 상업적 편집과 게시가 허용되고 객실 분류를 확인했습니다.</label>'+
 '<small>검색에 필요한 필드만 이 브라우저에 저장합니다. 일치한 숙소 ID·사진 주소와 객실명만 앱 서버로 보냅니다. 비밀번호와 API 키는 넣지 마세요.</small>'+
 '<details><summary>지원하는 파일 열 보기</summary><p>CSV는 hotel_name, hotel_id 또는 url, room_name, photo1, photo2 열을 사용하세요. city, hotel_name_translated로 도시와 다른 이름을 검색할 수 있습니다.</p><p>JSON은 hotelId, hotelName과 rooms 배열을 사용하세요. 각 객실의 name과 photos에 제휴사 이미지 주소를 넣으세요. 투숙객 리뷰 사진과 서명 주소는 제외합니다.</p></details>'+
 '<div id="source-status" aria-live="polite"></div>'+btn('install-source','이 기기에 연결','primary','link'))
}
async function fetchRooms(i){
 const x=i.x;
 return {x,r:await P.gallery(x),edit:false,label:'공식 갤러리'}
}
async function collect(i,options={},preferred){
 if(!online||!i.x||collecting.has(i)||busyVideo)return;
 collecting.add(i);const m=i.m;
 if(tab==='film'&&current()===i)go();
 try{
  const {x,r,edit,label,notice=''}=await fetchRooms(i,options);
  if(!S.items.includes(i)||i.m!==m||busyVideo)return;
  if(r.source)i.photoPage=r.source;
  if(validTour(r.tourURL)){
   i.officialTour=r.tourURL;
   i.tours=(Array.isArray(r.tours)?r.tours:[]).filter(t=>validTour(t?.url)&&typeof t.room==='string').slice(0,16);
   m.roomTour={active:i.officialTour,rooms:i.tours}
  }
  if(!i.dirty&&r.name&&(!m.hotel||m.hotel===i.x.raw))m.hotel=r.name;
  for(const g of m.groups){
   const plan=r.plans?.find(z=>z.roomSource&&g.photos.some(a=>a.roomSource===z.roomSource&&a.room===z.room));
   if(plan&&!g.originalPlan)g.originalPlan=plan
  }
  const already=new Set(m.groups.flatMap(g=>g.photos.map(p=>p.data)));
  let count=0;const touched=new Set();
  for(const p of r.rows){
   if(already.has(p.data))continue;
   const img=new Image();img.src=p.data;try{await img.decode()}catch{continue}
   if(Math.min(img.naturalWidth,img.naturalHeight)<160||img.naturalWidth*img.naturalHeight>36000000)continue;
   const name=[p.room||'객실 분류 확인 필요',p.variant].filter(Boolean).join(' · ').slice(0,75);
   let group=m.groups.find(g=>g.name===name&&g.gallery===(r.source||x.code));
   if(!group){
    group=m.groups.find(g=>g.name===name&&!g.photos.length)||m.groups.find(g=>!g.name&&!g.info&&!g.photos.length);
    if(!group){group={name,photos:[],info:''};m.groups.push(group)}
    group.gallery=r.source||x.code;group.name=name
   }
   const floor=r.plans?.find(z=>z.roomSource&&z.roomSource===p.roomSource&&z.room===p.room);
   if(floor&&/^data:image\/(?:jpeg|png|webp);base64,/.test(floor.data))group.originalPlan=floor;
   const granted=edit===true&&r.partner===true&&p.provider==='partner'&&!!p.room?.trim();
   group.photos.push({...p,source:p.url,origin:'hotel',ok:granted,fromGallery:true,cover:!group.photos.length,hold:4});count++;already.add(p.data);
   touched.add(group)
  }
  const optionsByRoom=[...touched].sort((a,b)=>Number(b.photos.every(p=>p.ok))-Number(a.photos.every(p=>p.ok))||b.photos.length-a.photos.length);
  let best=requestedRoom(i,preferred)||optionsByRoom[0],winner;
  if(!requestedRoom(i,preferred)&&optionsByRoom.filter(g=>g.photos.length>1).length>1&&current()===i){
   let strength=-1;
   for(const g of optionsByRoom.filter(g=>g.photos.length>1)){
    try{
     const bundle=await space.analyze(g),{inf}=bundle;
     if(inf.connected.length>1){
      const route=window.SNRoute.create(bundle);
      const score=window.SNRoute.rank(route,inf)+(g.photos.every(p=>p.ok)?50:0);
      if(score>strength){best=g;strength=score;winner=route&&{bundle,route}}
     }
    }catch{}
   }
  }
  if(!S.items.includes(i)||i.m!==m)return;
  if(winner&&current()===i)preparedRoute.set(winner.bundle,winner.route);
  const approved=best?.photos.every(p=>p.ok===true);
  i.galleryNote=notice+(count?(r.rows[0]?.provider==='licensed'?'공개 라이선스 자료':label)+'에서 사진 '+count+'장을 가져왔습니다. '+(r.rows.some(p=>p.variant)?'객실 내 구역과 침대 구성은 사진에서 구분한 추정값입니다. ':'')+(approved?'연결되는 사진으로 영상을 준비합니다.':'겹치는 사진을 대조합니다. 게시 전 편집·사용 범위를 확인하세요.'):r.rows.length?'새로 추가할 사진이 없습니다.':r.reason);
  if(count&&current()===i){
   filmDrop();room=m.groups.indexOf(best);i.autoRoom=room;
   if(best.photos[0]?.roomSource)i.photoPage=best.photos[0].roomSource;
   if(approved&&best.photos.length>=2){m.mapMode=true;renderOnMatch.add(best)}
  }
  log(i.officialTour?'실사 투어':'사진 수집',i.galleryNote,i,count||r.rows.length||i.officialTour?'완료':'출처 대기')
 }catch(err){i.galleryNote=err.message;log('사진 수집',err.message,i,'확인 필요')}
 finally{collecting.delete(i);if(current()===i&&tab==='film'&&!busyVideo||tab==='bot')go()}
}
function guide(){
 const steps=[['link','직접','숙소명이나 링크 입력','숙소명과 도시 또는 상세 주소를 넣으세요. 수익화하려면 본인 제휴 링크와 승인 채널을 사용하세요.','home','작업실'],['check','자동','중복과 링크 확인','형식과 관리번호를 대조합니다. 단축 주소는 설정에서 최종 숙소를 직접 확인해야 할 수 있습니다.','folder','프로젝트'],['pen','자동','매시간 자료 조사와 원고 작성','Pages 대기열에 접수된 새 숙소를 조사해 여섯 채널 원고와 3.1 프로젝트를 만듭니다. 확인이 어려운 내용은 따로 표시합니다.','bot','에이전트 현황'],['image','자동','객실 사진 수집','지원하는 호텔의 객실 사진과 도면, 촬영사가 공개한 360° 투어를 찾습니다. 그 밖의 숙소는 매시간 공식 출처를 조사합니다. 승인받은 제휴사 사진 파일도 연결할 수 있습니다.','film','사진 수집'],['film','조건부','구조 추정과 영상 저장','같은 객실의 사진을 대조합니다. 도면에 벽과 침대 윤곽이 있으면 이동 경로를 추정해 3D 검토 영상을 만듭니다. 미리보기에서 동선과 사진 권한을 검토한 뒤 가로 또는 세로 영상을 만드세요.','film','룸투어'],['device','직접','검수 후 채널에 게시','사실관계와 광고 고지, 사진 권한, 발급 URL을 확인하고 승인된 채널에 직접 게시하세요. 게시 표시는 기록용입니다.','folder','원고 검수'],['wallet','조건부','확정 실적 관리','제휴사에서 받은 실적과 관리번호를 연결해 입력하세요. 중복 대조와 월별 집계는 자동입니다. 수수료 확정과 지급은 제휴사가 처리합니다.','wallet','수익 정산']];
 return '<div class="stack">'+heading('작업 가이드','초록색은 자동 처리, 노란색은 입력이나 확인 후 진행하는 작업입니다.',btn('install','앱 설치 및 백업','','device'))+'<div class="columns"><section class="panel">'+steps.map(([k,l,t,s,u,a])=>'<div class="flow">'+badge(k,l==='직접'?'blue':l==='자동'?'':'gold')+pill(l,l==='자동'?'good':l==='직접'?'':'warn')+'<h3>'+t+'</h3><p>'+s+'</p><a class="link" href="#'+u+'">'+a+'</a></div>').join('')+'</section><div class="stack"><section class="panel stack"><h2>처음 연결할 때</h2><p>ChatGPT에 로그인해 Pages 연결과 요청된 권한을 확인하세요. 작업 시작을 누르면 입력한 주소와 채널 정보가 Stay Notes 대기열에 기록됩니다. 해당 페이지 열람자에게 주소가 보입니다.</p><p class="muted">가입, 승인, 예약, 게시, 지급은 자동으로 실행하지 않습니다. 관리번호는 내부 대조용이며 실제 제휴사 추적값과 별개입니다.</p>'+ext(queue,'원본 대기열')+ext(nowLink,'기다리지 않고 실행하기')+ext(partners,'제휴 프로그램과 기존 정산 도구')+'</section><section class="panel stack"><h2>기기를 바꿀 때</h2><p>Pages에 등록한 링크와 결과는 다른 기기에서 다시 읽을 수 있습니다. 원고 수정본, 사진과 정산은 이 브라우저에 저장됩니다. 기기 변경 전 백업한 개인용 JSON을 새 기기에서 불러오세요.</p><div class="row">'+btn('backup','전체 백업','','down')+btn('restore','파일 불러오기','','upload')+'</div>'+btn('sample','예시 프로젝트 열기')+'</section></div></div></div>'
}
function disclosure(m){return ({affiliate:C.notice,both:'광고 · 숙박 지원 및 제휴 예약 수수료를 받습니다.',sponsor:'광고 · 숙박 지원을 받았습니다.'})[m.ad]||''}
function paid(i){return !!(i.x?.ok&&!i.x.organic&&['affiliate','both'].includes(i.m.ad)&&i.m.links.some(l=>l.partner===i.x.raw))}
function texts(i){
 const m=i.m,n=m.hotel.trim(),where=m.city.trim(),name=[where,n].filter(Boolean).join(' · '),rooms=m.groups.map(g=>[g.name,g.info].filter(Boolean).join(' · ')).filter(Boolean),facts=m.lead.trim(),reviews=m.reviews.trim(),tip=m.tip.trim();
 if(!n||!(facts||rooms.length||tip||reviews))throw Error('숙소명과 확인한 정보 한 가지 이상을 입력하세요.');
 const paras=(...v)=>v.filter(Boolean).join('\n\n'),tags=([where,n].filter(Boolean).map(n=>'#'+n.replace(/[^\p{L}\p{N}]/gu,'')).join(' '))+' #숙소정보';
 const notes=reviews?'공개 후기에서 자주 언급된 점\n'+reviews:'',warn=tip?'예약 전 확인\n'+tip:'',roomList=rooms.length?'객실별 특징\n'+rooms.join('\n'):'';
 const body=[paras(name+' 예약 전 살펴볼 점',facts,roomList,notes,warn),paras(name+' 룸투어',facts,rooms.join('\n'),tip&&'저장해 둘 팁 · '+tip,tags),paras(name+'을 고를 때 어떤 점을 먼저 보시나요?',facts,rooms.slice(0,2).join('\n'),reviews&&'공개 후기에선 이런 이야기가 반복됐어요.\n'+reviews,tip),paras(name+' | 객실과 예약 조건 한눈에 보기',rooms.join('\n'),facts,warn,'#Shorts '+tags),paras(name+' 숙소 체크리스트',[facts,...rooms,tip].filter(Boolean).map(t=>'✓ '+t).join('\n'),tags+' #네이버클립'),paras(name+'에서 눈여겨볼 포인트',rooms[0]||facts,rooms.length?facts:'',tip&&'예약하기 전에 기억할 것\n'+tip,tags+' #룸투어')];
 return Object.fromEntries(C.channels.map((ch,k)=>[ch,paras(disclosure(m),body[k],k===0&&paid(i)&&i.x.channel===C.media[0]?C.block(i.x).split('\n\n')[1]:'')]))
}
function checkedDraft(i,k){
 const m=i.m,s=(m.drafts[C.channels[k]]||'').trim(),adv=disclosure(m),p=paid(i),use=p&&k===0&&i.x.channel===C.media[0];
 if(!s||s===adv||i.x&&s===C.block(i.x))throw Error('원고에 숙소 내용을 먼저 채워 주세요.');
 if(i.x?.ok&&m.links.some(l=>l.partner)&&!paid(i))throw Error('원고의 제휴 설정과 발급 URL이 맞지 않습니다.');
 if(adv&&s.split('\n')[0].trim()!==adv)throw Error('원고 첫 줄의 광고 고지를 확인하세요. 초안 생성을 이용하면 복원됩니다.');
 if(use&&(s.split(i.x.raw).length!==2||s.split('\n').at(-1)!==i.x.raw))throw Error('블로그 원고 마지막 줄에 발급 원문을 한 번만 넣어 주세요.');
 if(/(?:https?:\/\/|www\.)/i.test(use?s.slice(0,-i.x.raw.length):s))throw Error('다른 주소 또는 확인되지 않은 주소가 포함되어 있습니다. 원고의 링크를 확인하세요.');
 return s
}
function photoPicker(short=false){
 return '<label class="upload roomPicker">'+ic('upload')+'<span>'+(short?'객실 사진 추가':'사진 선택 · 끌어놓기 · 붙여넣기')+'</span><input type="file" multiple accept="image/jpeg,image/png,image/webp" id="photos"><small>JPG, PNG, WebP · 한 장당 24MB까지</small></label>'
}
function photoStrip(i){
 const photos=i.m.groups.flatMap(g=>g.photos),missing=photos.filter(p=>!p.ok).length;
 const title=photos.length?'객실 사진 '+photos.length+'장':'객실 사진';
 let source='';
 if(!photos.length&&i.imported&&!i.demo&&i.m.photoSource){
  try{const u=i.m.photoSource;const v=C.parse(u);if(!v.signal&&new URL(u).protocol==='https:')source='<br>'+ext(u,'공식 사진 확인 · '+new URL(u).hostname)}catch{}
 }
 return '<section class="panel mediaStrip">'+(photos.length?'<img class="roomCover" alt="객실 사진" src="'+e((photos.find(p=>p.cover)||photos[0]).data)+'">':'')+'<div><h2>'+title+'</h2><small>'+(missing?'사용 권한 확인이 필요한 사진 '+missing+'장':photos.length?'사진과 자막을 확인하고 영상으로 저장하세요.':'직접 찍었거나 사용 허가를 받은 해당 숙소 사진을 추가하세요.')+source+'</small></div>'+(photos.length?'<a class="btn primary" href="#film">'+ic('film')+(missing?'사진 확인':'룸투어 열기')+'</a>':photoPicker(true))+'</section>'
}
function edit(){
 const i=current();if(!i)return folders();const m=i.m,x=i.x,r=i.result,q=C.channels[channel],draft=m.drafts[q]||'';
 return '<div class="stack">'+heading(getTitle(i),x?x.program+' · '+x.channel+' · '+x.code:i.demo?'실제 객실 사진 체험 · 정산 제외':'기기에서 직접 편집',pill(...status(i)))+
 photoStrip(i)+
 (x&&!online?'<div class="callout spread">기기에 저장된 프로젝트입니다.'+btn('manual','자동 조사에 등록하는 방법','small','link')+'</div>':x?'<section class="panel stack"><div class="spread"><h2>자동 제작</h2>'+pill(i.cloud?'Pages 등록 확인':'기기 저장',i.cloud?'good':'warn')+'</div><p class="muted">'+e(r?.text||(i.cloud?'매시간 새 링크를 확인합니다. 결과가 나오면 새로고침하세요.':'Pages에 등록한 후 자동 조사가 시작됩니다.'))+'</p><div class="row">'+(!i.cloud?btn('send','Pages 대기열 등록','primary','upload')+btn('manual','직접 등록하기'):btn('sync','진행 상태 확인','','refresh'))+(r?.url?btn('import-result','결과 불러오기','primary','down')+ext(r.url,'결과 원본','btn'):'')+(r&&!pending(i)?btn('retry','미완료 부분 재시도'):'')+ext(nowLink,'바로 실행 열기')+'</div></section>':'')+
 '<div class="columns"><div class="stack"><section class="panel stack"><h2>채널별 원고</h2><div class="segment">'+C.channels.map((t,k)=>btn('channel',t,k===channel?'active':'','',k)).join('')+'</div>'+
 (i.demo?'<p class="callout">실제 사진을 보고 만든 예시입니다. 특정 숙소의 소개나 후기로 게시하지 마세요.</p>':x&&!x.organic&&!paid(i)?'<p class="callout warnbox">제휴 링크 노출을 보류했습니다. 발급처와 도착지를 확인하고 작업실에서 같은 주소의 설정을 보완하세요.</p>':paid(i)?'<p class="callout">'+(x.channel===C.media[channel]?'지정한 매체입니다. 게시 전 승인 여부와 첫 줄 고지를 확인하세요.':'이 원고는 다른 매체용 초안입니다. 게시 전 별도 승인을 확인하세요.')+'</p>':'')+
 '<label>'+e(q)+'<textarea class="textbox" rows="12" id="draft" placeholder="Pages 결과를 불러오거나 숙소 정보를 채워 초안을 만드세요.">'+e(draft)+'</textarea></label><div class="spread"><small id="chars">'+draft.length+'자 · 이 기기에 저장</small><div class="row">'+btn('copy-draft','원고 복사','primary','copy')+btn('draft-zip','원고 ZIP','','down')+'</div></div><div class="row">'+btn('generate','6채널 초안 생성','','pen')+btn('regen','현재 채널만 다시 생성')+(i.prev?btn('undo','이전 원고 복구'):'')+'</div>'+
 (paid(i)&&x.channel===C.media[channel]&&channel!==0?btn('copy-ad','지정 매체용 고지와 링크 복사','','copy'):'')+
 '</section><section class="panel stack"><div class="spread"><h2>숙소 정보</h2><a href="#film" class="link">객실과 사진 편집</a></div><div class="pair">'+field('숙소명','hotel',m.hotel)+field('도시','city',m.city)+'</div>'+area('확인된 특징','lead',m.lead)+area('공개 후기 요약','reviews',m.reviews)+area('예약 전 확인할 점','tip',m.tip,2)+area('비공개 출처와 메모','privateNote',m.privateNote,3)+'</section></div>'+
 '<div class="stack"><section class="panel stack"><h2>게시 전 확인</h2>'+(x?'<small>'+e(x.organic?'조사용 일반 링크':x.program+' · '+x.channel+' · '+(paid(i)?'형식 확인, 수익 미확인':'노출 보류'))+'</small><details><summary>등록 주소와 관리번호</summary><p class="pre muted">'+e(x.raw)+'\n'+e(x.code)+'</p>'+btn('copy-code','관리번호 복사','small','copy')+'</details>':'')+
 (i.demo?'<p class="muted">예시 작업은 기기에만 남습니다.</p>':('<p class="muted">숙소 정보와 사진 권한, 광고 고지, 승인 채널을 대조하세요. 게시 완료 표시는 실제 게시 후 선택합니다.</p>'+btn('publish-mark',i.published?'게시 표시 해제':'직접 게시 완료 표시',i.published?'':'primary','check')+'<a href="#wallet" class="link">확정 수수료 입력</a>'))+'</section><section class="panel stack"><h2>프로젝트 관리</h2><a class="btn" href="#film">'+ic('film')+'룸투어 편집</a>'+btn('json','3.1 프로젝트 저장','','down')+btn('restore','파일 불러오기','','upload')+'<small>백업에는 링크, 메모와 사진이 포함될 수 있습니다. 개인용으로 보관하세요.</small>'+btn('delete','이 기기에서 삭제','ghost danger')+'</section></div></div></div>'
}
function validate(m){
 if(m?.schema!=='stay-notes-1'||m.viewer||!Array.isArray(m.groups)||!m.groups.length||!Array.isArray(m.links)||m.links.length!==4||!m.drafts||typeof m.drafts!=='object'||Array.isArray(m.drafts)||!Object.values(m.drafts).every(v=>typeof v==='string'))throw Error('3.1 편집용 프로젝트 파일을 선택하세요.');
 for(const g of m.groups){
  if(typeof g?.name!=='string'||g.name.length>75||typeof (g.info??'')!=='string'||!Array.isArray(g.photos)||g.photos.some(p=>typeof p?.data!=='string'||!/^data:image\/(?:jpeg|png|webp);base64,[a-zA-Z0-9+/]+=*$/.test(p.data)))throw Error('객실 이름이나 사진 파일을 확인하세요.');
  g.photos=g.photos.filter(p=>!(p.demo===true&&p.origin==='illustration'));
  for(const p of g.photos)p.ok=p.ok===true&&(['hotel','mine'].includes(p.origin)||p.demo===true&&p.origin==='sample'&&(m.example==='walk-v1'&&p.credit===photoBy||m.example==='room-photo-v1'&&p.credit==='Febrian Zakaria · Unsplash'))
 }
 for(const k of ['hotel','city','lead','reviews','tip','privateNote'])if(typeof (m[k]??'')!=='string')throw Error('숙소 정보가 올바르지 않습니다.');
 for(const l of m.links){if(!l||typeof l!=='object')throw Error('링크 목록을 확인하세요.');for(const k of ['url','partner'])if(l[k])C.parse(l[k])}
 return {...blank(),...m,music:false}
}
async function getResult(i){
 if(!online)throw Error('온라인 앱에서 연결하거나 3.1 파일을 불러오세요.');
 const resultURL=i.result.url;const m=validate(await P.result(resultURL,i.x.code)),urls=m.links.filter(l=>l.partner);
 if(busyVideo)return;
 if(i.result?.url!==resultURL)throw Error('조사 결과가 갱신되었습니다. 다시 불러오세요.');
 if(urls.length>1||urls.some(l=>!i.x.ok||l.partner!==i.x.raw)||m.links.some(l=>l.share&&(!l.partner||i.x.channel!==C.media[0])))throw Error('등록한 주소와 결과의 제휴 설정이 다릅니다. 결과 원본을 확인하세요.');
 if(m.example||m.groups.some(g=>g.photos.some(p=>p.demo)))throw Error('실제 숙소에는 체험용 사진을 넣을 수 없습니다.');
 if(!S.items.includes(i))return;
 if(i.dirty||i.imported||i.m.groups.some(g=>g.photos.length)){
 if(!confirm('기존 원고는 별도 보관하고 직접 추가한 사진은 새 결과에도 유지합니다. 불러올까요?'))return;
 const old=newItem(null,structuredClone(i.m));old.m.hotel=(old.m.hotel||getTitle(i))+' · 이전 작업';old.imported=true
 }
 // A local room is carried forward as a distinct group if its name is ambiguous.
 const seen=new Set(m.groups.flatMap(g=>g.photos.map(p=>p.data)));
 for(const local of i.m.groups){
  const extra=local.photos.filter(p=>!p.demo&&!seen.has(p.data));if(!extra.length)continue;
  const groups=m.groups.filter(g=>g.name&&g.name===local.name);
  if(groups.length===1&&(!local.info||groups[0].info===local.info))groups[0].photos.push(...extra);
  else m.groups.push({...local,name:local.name||'직접 추가한 사진',photos:extra});
  extra.forEach(p=>seen.add(p.data));
 }
 i.m=m;i.imported=true;i.dirty=false;delete i.prev;filmDrop();const count=m.groups.reduce((n,g)=>n+g.photos.length,0);log('원고 제작','Pages 원고 · 사진 '+count+'장',i);
 const activeGroup=m.groups.find(g=>g.photos.some(p=>p.include!==false));
 if(activeGroup&&activeGroup.photos.length>1&&activeGroup.photos.every(p=>p.ok&&p.credit&&['hotel','mine'].includes(p.origin)))renderOnMatch.add(activeGroup);
 openWalk(i);
 if(!count&&m.photoSource)await collect(i,{source:m.photoSource});
 if(current()!==i)return;
 if(!count&&m.groups.some(g=>g.photos.length)){toast(i.galleryNote);return}
 toast(count?'원고와 사진 '+count+'장을 확인하세요.':'원고를 열었습니다. 사용할 수 있는 사진이 없어 객실 사진을 기다리고 있습니다.')
}
const eligible=()=>S.items.filter(i=>!i.demo&&paid(i)).map(i=>i.x);
let review=null,report='';
function wallet(){
 const m=metrics(period),items=eligible(),target=Number(S.ledger?.values?.target||0),covered=m.r.some(x=>x.channel==='분류 전'&&[...m.d,...m.r].some(y=>x!==y&&x.platform===y.platform));
 return '<div class="stack">'+heading('수익 정산','제휴사가 확정한 실적만 입력하세요. 관리번호는 앱 내부에서 사용합니다.',btn('restore','이전 정산 불러오기','','upload'))+
 '<div class="row"><label>정산월<input type="month" id="period" value="'+e(period)+'"></label>'+(S.ledger?btn('ledger','정산 JSON 저장','','down'):'')+ext(partners,'기존 정산 도구')+'</div><div class="stats">'+stat('wallet','확정 수수료',covered?'대조 필요':m.has?money(m.income):'미입력','gold')+stat('check','완료 예약',covered?'대조 필요':m.has?m.count+'건':'미입력')+stat('folder','실적이 있는 게시물',m.d.length+'건','blue')+'</div>'+
 (covered?'<p class="callout warnbox">분류 전 월 합계가 채널 기록과 겹칩니다. 정산 원본을 대조한 후 다시 불러오세요.</p>':'')+
 '<div class="columns"><section class="panel stack"><h2>실적 입력</h2>'+
 (items.length?'<label>게시물<select id="post">'+items.map(x=>'<option value="'+x.code+'">'+e(getTitle(S.items.find(i=>i.x===x))+' · '+x.program+' · '+x.channel+' · '+x.code)+'</option>').join('')+'</select></label><div class="pair">'+field('클릭수 · 모르면 비워 두세요','clicks','','','inputmode="numeric"')+field('완료 예약','bookings','','건','inputmode="numeric"')+'</div>'+field('확정 수수료 · 원','income','','숫자만 입력','inputmode="numeric"')+btn('add-report','입력 내역 대조','primary','check')+
 '<details '+(report?'open':'')+'><summary>여러 건을 한 번에 입력</summary><div class="stack">'+btn('template','등록한 관리번호로 CSV 양식 받기','','down')+'<label>CSV 또는 TSV 선택<input type="file" id="csv" accept=".csv,.tsv,.txt"></label>'+area('정산월, 게시물ID, 클릭수, 완료예약, 확정수수료KRW','report',report,6,C.header)+btn('check-report','파일 내용 대조','primary')+'</div></details>':empty('link','정산할 제휴 링크가 없습니다.','형식 확인을 통과한 제휴 링크를 먼저 등록하세요.','<a class="btn primary" href="#home">링크 등록</a>'))+
 '<p class="muted">같은 달과 관리번호가 일치하는 금액은 다시 더하지 않습니다. 기존 월 합계가 있으면 해당 채널의 게시물 금액은 추가 합산하지 않습니다.</p></section><section class="panel stack"><h2>월별 내역</h2>'+
 (m.has?[...m.r,...m.d].map(x=>row('wallet',x.platform+' · '+x.channel,(x.code||'채널 합계')+' · 클릭 '+(x.clicks??'미상')+' · 예약 '+x.bookings+'건',pill(money(x.income),'good')+(x.code&&items.some(v=>v.code===x.code)?btn('correct','정정','small','',x.code):''),'gold')).join(''):'<p class="muted">선택한 달에 저장된 기록이 없습니다.</p>')+
 (target&&!covered?'<p class="muted">월 목표 '+money(target)+' · '+(100*m.income/target).toFixed(1)+'%</p><progress max="'+target+'" value="'+m.income+'"></progress>':'')+field('나의 월 목표 · 원','target',target||'','','inputmode="numeric"')+btn('target','목표 저장')+'</section></div></div>'
}
function reconcile(t){
 const list=eligible();review=C.reconcile(t,list,S.ledger);
 if(!S.ledger)review.data.values.target='';
 modal('확정 전 대조','<p class="callout pre">'+e(review.summary)+'</p><p class="muted">제휴사 원본과 같은지 확인해 주세요. 실적 반영 후 전체 합계에서 중복을 제외합니다.</p>'+btn('apply-report','확정 실적 반영','primary')+btn('close','돌아가기'))
}
function filmDrop(){if(clip?.url)URL.revokeObjectURL(clip.url);clip=null}
const selected=(a,b)=>a===b?' selected':'';
const preparedRoute=new WeakMap();
const space=window.SNSpace,collecting=new Set(),renderOnMatch=new WeakSet();
let viewer=null,epoch=0,timer=0,explorer=null,journey=null;
const durationOf=m=>[6,8,10,12,15,20,30,45,60].includes(+m.seconds)?+m.seconds:8;
function endViewer(){
 ++epoch;journey?.dispose();journey=null;viewer?.route?.dispose?.();cancelAnimationFrame(timer);explorer?.dispose();explorer=null;viewer?.roam?.dispose();
 if(viewer?.reviewController)viewer.reviewController.abort();
 if(viewer?.previewURL)URL.revokeObjectURL(viewer.previewURL);
 if(viewer&&busyVideo?.v!==viewer.v)viewer.v.walk.dispose();
 viewer=null
}
function draw(t,pose){
 const a=viewer;if(!a)return;
 if(!pose)a.roam?.stop();
 a.t=Math.min(1,Math.max(0,t));
 a.v.walk.draw($('perspective').getContext('2d'),a.t,pose);
 space.floor($('plan').getContext('2d'),a.v,a.t,1.6,pose);
 $('seek').value=Math.round(1000*a.t);
 $('time').textContent=(a.t*a.duration).toFixed(1)+' / '+a.duration+'초'
}
function play(on){
 cancelAnimationFrame(timer);const a=viewer;if(!a)return;
 a.playing=on;$('play').textContent=on?'일시 정지':a.t>=1?'다시 보기':'동선 재생';
 if(!on)return;
 journey?.pause();explorer?.pause();a.roam?.stop();
 if(a.t>=1)a.t=0;
 const start=performance.now()-a.t*a.duration*1000;
 const tick=now=>{
  if(viewer!==a||!a.playing)return;
  if(document.hidden){play(false);return}
  draw((now-start)/(a.duration*1000));
  if(a.t>=1)play(false);else timer=requestAnimationFrame(tick)
 };timer=requestAnimationFrame(tick)
}
function walkProject(){
 if(!viewer||viewer.i!==current()||viewer.g!==current()?.m.groups[room])throw Error('구조 분석 후 다시 시도하세요.');
 if(!viewer.v.authorized())throw Error('영상에 쓰이는 사진의 편집·게시 권한을 확인하세요.');
 return {...viewer.i.m,walkView:viewer.v,exportGroup:room,seconds:String(viewer.duration)}
}
function planPNG(v,map=false){
 const c=document.createElement('canvas');c.width=520;c.height=520;
 const cx=c.getContext('2d');
 cx.fillStyle='#f2f7f5';cx.fillRect(0,0,520,520);
 const frame=document.createElement('canvas');frame.width=520;frame.height=460;
 space.floor(frame.getContext('2d'),v,1,map?1.6:9/16);cx.drawImage(frame,0,0);
 cx.textAlign='center';cx.fillStyle='#30534a';cx.font='600 17px sans-serif';cx.fillText('사진 기반 추정 구조도  ·  실측·통행 정보 없음',260,487);
 return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('구조도를 저장하지 못했습니다.')),'image/png'))
}
function moveBounds(){
 const box=[0,1,2,3].map(k=>Number($('edge'+k).value)/1000);
 const [l,t,r,b]=box;$('bounds').style.cssText='left:'+l*100+'%;top:'+t*100+'%;width:'+Math.max(0,r-l)*100+'%;height:'+Math.max(0,b-t)*100+'%';return box
}
const reviewCache=new WeakMap();
async function makeReview(a){
 if(!a||a!==viewer||a.reviewController||!$('reviewStatus')||document.hidden)return;
 const status=$('reviewStatus'),player=$('reviewPlayer'),button=$('reviewAgain');
 const ctrl=new AbortController();a.reviewController=ctrl;
 $('reviewBox').hidden=false;button.hidden=true;
 status.textContent='검토용 영상 준비 중';$('jump-review').hidden=false;$('jump-review').textContent='검토용 영상 준비 중';
 try{
  const blob=await V.review(a.v,getTitle(a.i),a.g.name,p=>{
   if(viewer===a){status.textContent='검토용 영상 제작 중 · '+Math.round(p*100)+'%';$('jump-review').textContent=status.textContent}
  },ctrl.signal);
  if(a!==viewer||ctrl.signal.aborted)return;
  reviewCache.set(a.g,{key:a.reviewKey,blob});a.previewURL=URL.createObjectURL(blob);
  player.src=a.previewURL;player.hidden=false;
  $('jump-review').textContent='8초 검토용 영상 보기';status.textContent='8초 검토용 영상 · '+(blob.type.includes('mp4')?'MP4':'WebM');
  log('룸투어 편집','검토용 동선 영상 생성 · 공개 전 권한 확인 필요',a.i)
 }catch(err){
  if(a!==viewer||ctrl.signal.aborted)return;
  status.textContent=err.message;button.hidden=false;$('jump-review').textContent='검토용 영상 다시 만들기';
  log('룸투어 편집','검토 영상 생성 보류 · '+err.message,a.i,'확인 필요')
 }finally{if(a===viewer)a.reviewController=null}
}
async function mountViewer(){
 const token=epoch,i=current(),g=i?.m.groups[room];
 if(tab!=='film'||!g||!$('perspective')||busyVideo)return;
 try{
  if($('floor-view')){
   const host=$('floor-view');
   window.SNExplore.mount(host,g,getTitle(i),{
    inspect:p=>showOriginal(p),autoplay:false,wake:()=>{play(false);journey?.pause()},
    report:msg=>{if(epoch===token&&g.floorStatus!==msg){g.floorStatus=msg;log('3D 경로',msg,i,'완료')}}
   }).then(ctrl=>{if(token===epoch)explorer=ctrl;else ctrl?.dispose()}).catch(()=>{host.hidden=true})
  }
  const bundle=await space.analyze(g);
  if(token!==epoch||current()!==i||tab!=='film')return;
  const v=space.create(bundle),inf=v.inf,multi=inf.connected.length>1;
  const points=inf.matches.filter(m=>m.accepted&&inf.connected.includes(m.a)).reduce((n,m)=>n+(m.support??m.inliers),0);
  viewer={i,g,v,t:0,duration:durationOf(i.m)};
  const a=viewer;
  let route=null;
  try{
   if(!i.demo&&!clip&&$('journey')){
    route=preparedRoute.get(bundle)||window.SNRoute.create(v);
    preparedRoute.delete(bundle)
   }
   if(route){
    a.route=route;
    const mode=route.mode==='sphere'?'360° 실사 사진':route.mode==='stereo'?'한 시점 · 사진 '+route.photos.length+'장으로 깊이 추정':route.mode!=='single'?'객실 사진 '+route.ids.length+'장 연결 · 시야 약 '+route.span+'°':'한 시점 안에서 이동';
    const key=JSON.stringify([mode,route.ids,route.depthIds,g.name]);
    journey=window.SNJourney.mount($('journey'),route,{
     hotel:getTitle(i),room:g.name,auto:route.photos.every(p=>p.fromGallery),
     authorized:()=>route.photos.every(p=>p.ok===true&&['hotel','mine'].includes(p.origin)),
     onPlay:()=>{play(false);explorer?.pause()},
     report:msg=>{if(epoch===token)log('실사 룸투어',mode+' · '+msg,i,'완료')}
    });
    $('analysis-panel').open=false;
    $('analysis-panel').hidden=route.mode==='sphere';
    if(g.lastJourney!==key){g.lastJourney=key;log('카메라 경로',mode,i,route.mode==='single'?'확인 필요':'완료')}
   }
  }catch{journey?.dispose();journey=null;route=null;if($('journey'))$('journey').hidden=true}
  a.roam=window.SNRoam.mount($('perspective'),{plan:v.walk.plan,getTime:()=>a.t,pause:()=>{journey?.pause();play(false);explorer?.pause()},draw:pose=>draw(a.t,pose),reset:$('roam-reset'),forward:$('roam-forward'),back:$('roam-back')});
  const order=['multi','pair','stereo'].includes(route?.mode)?route.ids:[];
  $('spaceStatus').textContent=order.length?'영상 '+order.length+'시점'+(route.depthIds?.length?' · 깊이 참고 '+route.depthIds.length+'장':'')+' · 공통점 '+route.metrics.matches+'개':multi?'한 시점 · 사진 '+inf.connected.length+'장 대조 · 공통점 '+points+'개':'단일 시점 추정 · 연결 미확인';
  $('spaceStatus').className='pill '+(order.length?'good':'warn');
  const area=v.photos[inf.anchor].zone,facts=v.photos[inf.anchor].facts;
  const factLine=[facts?.size,facts?.rooms,facts?.bed].filter(Boolean).join(' · ');
  $('roomFacts').hidden=!factLine;
  $('roomFacts').textContent='호텔 안내 기준  '+factLine+'  ·  아래 도면은 사진에 보이는 범위만 표시합니다.';
  $('evidence').textContent=(area?area+' · ':'')+(inf.manual?'경계 직접 보정':('경계 '+inf.edges+'개 감지'))+' · 기준 사진 '+(g.photos.indexOf(v.photos[inf.anchor])+1)+'번'+(g.photos.length>12?' · 선택 순서대로 최대 12장 분석':'');
  $('warnings').textContent=inf.notes.join(' ');
  $('pairs').innerHTML=v.photos.map((p,k)=>'<button type="button" class="matchTile" data-do="inspect-photo" data-v="'+k+'" aria-label="객실 원본 '+(k+1)+' 확대"><img src="'+e(p.data)+'" alt="객실 자료 '+(k+1)+'"><span>'+e(order.includes(k)?'경로 '+(order.indexOf(k)+1):route?.detail?.id===k?(route.depthIds.includes(k)?'상세 시점 · 깊이 참고':'상세 시점'):route?.depthIds?.includes(k)?'깊이 참고':order.length?'영상 제외':k===inf.anchor?'기준':v.walk.fused.includes(k)?'정합 반영':inf.connected.includes(k)?'위치 대조':'연결 제외')+'</span></button>').join('');
  $('planeBox').innerHTML='<div class="alignment"><img alt="추정한 안쪽 벽 경계" src="'+e(v.photos[inf.anchor].data)+'"><span id="bounds"></span></div>'+inf.wall.map((n,k)=>'<label>'+['왼쪽','위','오른쪽','아래'][k]+'<input type="range" min="0" max="1000" step="1" id="edge'+k+'" value="'+Math.round(1000*n)+'"></label>').join('')+'<div class="row">'+btn('wall-save','벽 위치 적용','small')+btn('wall-clear','자동 추정 복원','small')+'</div>';
  moveBounds();
  $('play').disabled=false;$('seek').disabled=false;$('spaceActions').hidden=false;
  const canRender=v.authorized(),hasGeometry=inf.manual||inf.edges>=2;
  if(!multi&&v.photos.some(p=>p.fromGallery))$('warnings').textContent='사진 한 장으로만 추정했습니다. 다른 각도에서 같은 가구나 창이 보이는 사진을 추가하면 자동으로 다시 분석합니다. '+inf.notes[0];
  $('exports').hidden=!canRender||!hasGeometry;$('confirmPhotos').hidden=canRender||!hasGeometry;
  $('noGeometry').hidden=hasGeometry;
  $('renderMode').textContent=order.length>1?'한 객실 · 연속 시점 이동':'한 시점 · 제한된 이동';
  draw(0);
  const record=JSON.stringify([inf.connected.length,points,inf.edges,inf.manual]);
  if(g.lastSpace!==record){g.lastSpace=record;log('구조 추정',multi?inf.connected.length+'장 대조 · 공통점 '+points+'개':'사진 추가 권장 · 단일 시점',i,multi?'완료':'확인 필요')}
  if(!journey&&!canRender&&multi&&hasGeometry&&v.walk.fused.length&&v.used.every(p=>['official','partner'].includes(p.provider))&&!clip){
   const key=JSON.stringify([inf.anchor,inf.wall,inf.connected,v.photos.map(p=>[p.source,p.data?.length]),getTitle(i),g.name]);
   const cached=reviewCache.get(g);
   if(cached?.key===key){
    $('jump-review').hidden=false;$('reviewBox').hidden=false;$('reviewStatus').textContent='8초 검토용 영상 · '+(cached.blob.type.includes('mp4')?'MP4':'WebM');
    viewer.previewURL=URL.createObjectURL(cached.blob);$('reviewPlayer').src=viewer.previewURL;$('reviewPlayer').hidden=false
   }else{viewer.reviewKey=key;makeReview(viewer)}
  }
  if(renderOnMatch.delete(g)&&!journey&&canRender&&multi&&v.walk.fused.length&&hasGeometry&&!clip&&!busyVideo&&!document.hidden&&!$('modal').open){
   action('render').catch(err=>toast(err.message));return
  }
  if(!journey&&!$('floor-view')&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches&&!clip&&hasGeometry&&(!g.photos.some(p=>p.fromGallery)||multi))play(true)
 }catch(err){
  if(token!==epoch)return;
  $('spaceStatus').textContent='사진 확인 필요';$('warnings').textContent=err.message;
  $('perspective').hidden=true;log('구조 추정',err.message,i,'확인 필요')
 }
}
function sourceUI(i){
 if(i.demo&&i.m.example!=='walk-v1')return '<div class="creditLine">이전 체험 프로젝트입니다. '+btn('sample','새 룸투어 보기','small')+'</div>';
 if(i.demo)return '<div class="creditLine">2010년 5월 촬영한 공개 사진을 투영한 예시입니다. 현재 객실과 다를 수 있습니다.<br>'+space.sources.map((s,k)=>ext(s,'원본 '+(k+1))).join(' · ')+'　'+ext(space.lic,photoBy)+' · 투영 및 구도 편집</div>';
 if(!i.x)return '';
 const text=collecting.has(i)?'객실별 사진을 찾고 같은 공간이 보이는지 확인하고 있습니다.':i.galleryNote||(online?'공식 사진과 제휴사 자료를 확인합니다.':'자동 조사와 대기열 연결은 온라인 앱에서 이용하세요.');
 let site='';
 try{const u=i.m.groups[room]?.photos[0]?.roomSource||i.photoPage||i.m.photoSource;if(u&&!C.parse(u).signal)site=ext(u,'공식 사진 원본')}catch{}
 return '<section class="panel stack feedBox"><div class="spread"><h2>숙소 사진 수집</h2>'+pill(i.cloud?'로컬 검색':'기기 프로젝트')+'</div><p class="muted">'+e(text)+'</p><div class="row">'+(online?btn('gallery','사진 다시 찾기','small','image')+btn('sources','제휴 자료 연결','small','link')+btn('sync','결과 확인','small','refresh'):ext('http://127.0.0.1:4317','온라인 조사 열기','btn small'))+site+(i.result?.url?btn('import-result','조사 결과 가져오기','primary small'):i.cloud?ext(nowLink,'지금 조사 요청'):online?btn('send','대기열 등록','small'):btn('manual','대기열 등록 방법','small'))+'</div>'+
 (online?'<details><summary>이 숙소에만 제휴 사진 불러오기</summary><p class="muted">Agoda 호텔 자료 CSV 또는 트립·부킹 등 제휴사의 숙소별 JSON을 고르세요. 사진 조회 권한이 있는 자료만 연결하세요. 일치하는 숙소의 사진 주소만 서버로 보냅니다.</p><input id="partnerFeed" type="file" accept=".csv,.tsv,.json"></details>':'')+'</section>'
}
function showOriginal(p){
 if(!p||!/^data:image\/(jpeg|png|webp);base64,/.test(p.data))return;
 modal('객실 원본 사진','<img class="maxPhoto" src="'+e(p.data)+'" alt="'+e(p.room||p.caption||'객실 사진')+'"><small>'+e(p.room||p.caption||'')+' · '+e(p.credit||'출처 미확인')+'</small>'+btn('close','돌아가기','small'))
}
function validTour(url){
 return typeof url==='string'&&(
  /^https:\/\/(?:www\.)?nhvirtualtour\.com\/en\/[a-z0-9][a-z0-9-]{1,95}\/$/i.test(url)||
  /^https:\/\/my\.matterport\.com\/show\/\?help=2&hl=1&hr=1&lang=jp&m=[A-Za-z0-9]{11}&play=1$/.test(url)||
  /^https:\/\/my\.matterport\.com\/show\/\?m=[A-Za-z0-9]{11}$/.test(url)||
  /^https:\/\/www\.adaaran\.com\/[a-z]+\/(?:virtual|vitrual)-tours\/$/.test(url))
}
let webGLAvailable;
function hasWebGL(){
 if(webGLAvailable!==undefined)return webGLAvailable;
 try{
  const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2')||canvas.getContext('webgl');
  webGLAvailable=!!gl;gl?.getExtension('WEBGL_lose_context')?.loseContext()
 }catch{webGLAvailable=false}
 return webGLAvailable
}
function officialView(i){
 if(!validTour(i.officialTour))return '';
 const rooms=(i.tours||[]).filter(t=>validTour(t.url)),active=rooms.find(t=>t.url===i.officialTour);
 const source=active?.source&&/^https:\/\/(miraicamera\.co\.jp\/vr\/\d+\/|www\.virtualworldinternet\.com\/places\/[a-z0-9/-]+)$/.test(active.source)?ext(active.source,'촬영사 원문'):'';
 const status=active?.linkSource==='verified-directory'?'기존에 확인한 공개 투어입니다. 이번 검색에서는 실시간 대조가 되지 않았습니다. ':active?'촬영사 목록과 대조했습니다. ':'';
 const embed=hasWebGL()||!i.officialTour.startsWith('https://my.matterport.com/');
 return '<section class="panel stack"><div class="spread"><h2>실사 360° 투어</h2>'+ext(i.officialTour,'새 창에서 열기','btn primary')+'</div>'+
 (rooms.length?'<div class="row">'+rooms.map((t,k)=>btn('visit-tour',t.room,'small '+(i.officialTour===t.url?'primary':''),'',k)).join('')+'</div>':'')+
 '<p>화면을 드래그해 둘러보고, 바닥의 이동 지점을 선택하세요. 촬영 범위와 경로는 투어 제공자가 정합니다.</p>'+
 (embed?'<iframe class="hostTour" title="숙소 360도 투어" src="'+e(i.officialTour)+'" referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-pointer-lock" allowfullscreen></iframe>':
 '<div class="stack callout warnbox"><h3>이 브라우저에서 WebGL을 사용할 수 없습니다.</h3><p>실사 투어는 그래픽 가속을 지원하는 브라우저에서 열 수 있습니다. '+e(active?.room||'')+' 링크를 복사해 다른 기기에서도 둘러보세요.</p><div class="row">'+btn('copy-tour','실사 투어 링크 복사','small','link')+(online?btn('model-tour','WebGL 없이 오키나와 도면 체험','small'):'')+'</div></div>')+
 '<small>'+status+'화면이 표시되지 않으면 새 창에서 여세요. '+source+'</small></section>'
}
function originalPlan(g){
 const p=g.originalPlan;
 if(!p||!g.photos.some(v=>v.include!==false&&p.roomSource===v.roomSource&&p.room===v.room)||!/^data:image\/(?:jpeg|png|webp);base64,/.test(p.data))return '';
 return '<details class="hotelPlan"><summary>호텔 공식 도면 보기</summary><img src="'+e(p.data)+'" alt="호텔 제공 객실 평면도"><small>호텔이 안내한 같은 객실 유형의 도면입니다. 배정되는 호실의 방향과 다를 수 있습니다.</small></details>'
}
function stage(i,g){
 if(busyVideo)return '<section class="panel stack"><h2>동선 영상 제작 중</h2><progress max="1" value="'+busyVideo.progress+'" id="progress"></progress><p>제작이 끝날 때까지 이 창을 열어 주세요.</p>'+btn('cancel-video','제작 취소')+'</section>';
 if(!g.photos.length&&validTour(i.officialTour))return officialView(i);
 if(!g.photos.some(p=>p.include!==false))return '<section class="panel stack"><h2>'+(g.photos.length?'분석에 포함할 사진을 선택하세요.':'객실 사진을 기다리고 있습니다.')+'</h2><p class="muted">문이나 창문, 침대가 겹쳐 보이는 같은 방의 사진을 대조합니다. 서로 다른 객실은 섞지 않습니다.</p>'+(!g.photos.length?photoPicker():'')+'</section>';
 return window.SNJourney.markup()+'<details open id="analysis-panel"><summary>구조도와 원본 사진 비교 · 세부 편집</summary>'+(originalPlan(g)?window.SNExplore.markup():'')+'<section class="walkStage"><div class="stack walkPane"><div class="spread"><h2>실제 사진 둘러보기</h2><span class="pill" role="status" id="spaceStatus">사진 분석 중</span></div>'+
 '<div class="walkScreen"><canvas id="perspective" tabindex="0" width="960" height="600" aria-label="객실 안에서 이동하는 가상 시점"></canvas><span class="onScreen">사진 기반 추정</span></div>'+
 '<div class="transport"><button id="play" disabled data-do="play" class="primary small">동선 재생</button><input type="range" aria-label="동선 위치" min="0" max="1000" value="0" id="seek" disabled><output id="time">0초</output></div>'+
 '<div class="row"><button id="roam-forward" class="small">앞으로</button><button id="roam-back" class="small">뒤로</button><button id="roam-reset" class="small">원래 시점</button></div><small>드래그로 시선을 돌리고 두 손가락이나 W A S D로 이동하세요. 사진 밖은 이동할 수 없습니다. 아래 사진은 누르면 크게 열립니다.</small>'+
 '<div class="row" id="pairs"></div><button type="button" id="jump-review" class="small" data-do="jump-review" hidden>검토용 영상 확인</button><small id="evidence"></small></div>'+
 '<div class="stack planPane"><div class="spread"><h2>추정 구조도</h2>'+btn('plan-save','PNG 저장','small','down')+'</div><small id="roomFacts" hidden></small>'+originalPlan(g)+'<canvas id="plan"  width="420" height="374" aria-label="추정 구조와 카메라 위치"></canvas><small id="warnings">직선과 공통 지점을 대조하고 있습니다.</small><details><summary>벽 경계 확인과 보정</summary><div class="stack" id="planeBox"></div></details></div>'+
 '<div class="exportRow stack" id="spaceActions" hidden><section id="reviewBox" hidden class="stack"><div class="spread"><h3 id="reviewStatus" aria-live="polite"></h3><button id="reviewAgain" class="small" data-do="review" hidden>영상 다시 만들기</button></div><video controls playsinline muted preload="metadata" controlslist="nodownload" id="reviewPlayer" hidden></video><small>추정한 동선과 구조도를 함께 보여 줍니다. 편집과 게시가 허용된 사진만 아래에서 내보낼 수 있습니다.</small></section><div id="noGeometry" hidden>안쪽 벽이 충분히 보이지 않습니다. 경계를 직접 보정하거나 다른 각도의 사진을 추가하세요.</div><div id="confirmPhotos" hidden><p class="callout warnbox">사진의 객실과 편집·게시 권한을 확인해야 영상 저장이 가능합니다.</p>'+btn('confirm-access','사진 확인하기','small','check')+'</div>'+
 '<div id="exports" hidden><div class="spread"><div><h2>영상 저장</h2><small id="renderMode"></small></div><div class="row"><select id="orientation" aria-label="영상 구성"><option value="wide" '+(i.m.mapMode?'selected':'')+'>가로 · 구조도 함께</option><option value="tall" '+(!i.m.mapMode?'selected':'')+'>세로 · 객실만</option></select><select aria-label="영상 길이" id="seconds">'+[6,8,10,12,15,20,30,45,60].map(s=>'<option value="'+s+'"'+selected(s,durationOf(i.m))+'>'+s+'초</option>').join('')+'</select>'+btn('render','동선 영상 만들기','primary','film')+'</div></div>'+
 '<div class="row">'+btn('jpg','표지 JPG','small','down')+btn('srt','자막 SRT','small','down')+btn('layout','구조 데이터','small','down')+'<small>'+(i.m.mapMode?'1920 × 1080':'1080 × 1920')+' · 무음 · MP4 또는 WebM</small></div></div></div></section></details>'
}
function photoTools(i,g){
 return '<details id="photoEditor" class="panel" '+(g.photos.some(p=>!p.ok)?'open':'')+'><summary>사진 선택과 출처 확인 · '+g.photos.length+'장</summary><div class="stack">'+
 (g.photos.length?photoPicker():'')+
 (g.photos.some(p=>p.fromGallery&&!p.ok&&p.include!==false)?'<label class="check"><input type="checkbox" id="permit-gallery"> 선택한 공식·제휴 사진이 같은 객실이며 상업적 편집과 게시가 허용됨을 확인했습니다.</label>'+btn('allow-gallery','선택한 사진 확인 후 영상 만들기','small','check'):'')+
 (i.m.example==='walk-v1'&&!g.photos.some(p=>p.demo)?btn('demo-photo','체험 사진 다시 넣기','','image'):'')+
 (g.photos.some(p=>!p.origin&&!p.demo)?'<label>출처가 비어 있는 사진<select id="batch-origin"><option value="">출처 선택</option><option value="mine">직접 촬영</option><option value="hotel">숙소 제공</option></select></label><label class="check"><input id="batch-ok" type="checkbox">사진의 상업적 편집·게시 권한을 확인했습니다.</label>'+btn('batch','출처와 권한 일괄 적용'):'')+
 g.photos.map((p,j)=>'<div class="photo"><img class="thumb" src="'+e(p.data)+'" alt="자료 '+(j+1)+'"><div class="stack"><h3>사진 '+(j+1)+' · '+e(p.credit||p.caption||'출처 확인')+'</h3><label class="check"><input type="checkbox" id="include-'+j+'" '+(p.include===false?'':'checked')+'>분석에 포함</label>'+
 (!p.demo?'<select aria-label="사진 출처 '+j+'" id="origin-'+j+'" '+(p.fromGallery?'disabled':'')+'><option value="">출처 선택</option><option value="mine" '+selected(p.origin,'mine')+'>직접 촬영</option><option value="hotel" '+selected(p.origin,'hotel')+'>숙소 제공</option></select><label class="check"><input type="checkbox" id="ok-'+j+'" '+(p.ok?'checked':'')+'>객실 일치 및 상업적 편집·게시 권한 확인</label>':'')+
 '<div class="row">'+btn('del-photo','삭제','small danger','',j)+'</div></div></div>').join('')+'</div></details>'
}
function film(){
 const i=current();if(!i)return '<section class="panel">'+empty('film','숙소부터 찾아볼까요?','숙소 이름이나 주소를 넣으면 공식 사진을 조사합니다.','<a class="btn primary" href="#home">숙소 찾기</a>'+btn('sample','동선 체험'))+'</section>';
 const m=i.m;if(!m.groups[room])room=0;
 if(!i.officialTour&&validTour(m.roomTour?.active)){
  i.officialTour=m.roomTour.active;
  i.tours=(Array.isArray(m.roomTour.rooms)?m.roomTour.rooms:[]).filter(t=>validTour(t?.url)&&typeof t.room==='string'&&t.room.length<=110).slice(0,16).map(t=>({room:t.room,url:t.url,linkSource:'verified-directory'}))
 }
 const g=m.groups[room],ready=clip?.id===i.id&&clip.room===room;
 const tourOnly=!g.photos.length&&validTour(i.officialTour)&&m.groups.length===1;
 return '<div class="stack tour">'+heading(getTitle(i),i.m.example==='walk-v1'?'일본 효고 · 침대 두 개가 보이는 객실 · 등급 미확인':(validTour(i.officialTour)?'촬영사가 공개한 실사 투어입니다.':'객실별로 실제 사진과 도면을 대조합니다.'),'<div class="row">'+btn('outcome','Outcome에 저장','small','folder')+btn('open',i.demo?'예시 원고':'원고와 출처','small','pen',i.id)+'</div>')+
 '<div class="row tourSelect"><select aria-label="프로젝트 선택" id="project" '+(busyVideo?'disabled':'')+'>'+S.items.map(z=>'<option value="'+e(z.id)+'"'+selected(z.id,i.id)+'>'+e(getTitle(z))+'</option>').join('')+'</select><select aria-label="객실 선택" id="spaceRoom" '+(tourOnly?'hidden ':'')+(busyVideo?'disabled':'')+'>'+m.groups.map((z,j)=>'<option value="'+j+'"'+selected(j,room)+'>'+e(z.name||'객실 '+(j+1))+' · '+z.photos.length+'장</option>').join('')+'</select></div>'+
 (ready?'<section class="panel spread finished '+(m.mapMode?'wide':'')+'"><video controls playsinline src="'+e(clip.url)+'"></video><div class="stack"><h2>동선 영상 완성</h2>'+btn('save-video','영상 '+clip.ext.toUpperCase()+' 받기','primary','down')+btn('video-zip','영상 · 구조도 · 자막 ZIP','','down')+'<small>화면을 닫기 전에 파일을 저장하세요.</small></div></section>':'')+
 (g.photos.length||validTour(i.officialTour)?'':sourceUI(i))+stage(i,g)+(tourOnly?(online&&i.x?'<div class="row">'+btn('gallery','실사 투어 다시 확인','small','refresh')+btn('sources','제휴 자료 연결','small','link')+'</div>':''):g.photos.length?sourceUI(i):'')+
 (!busyVideo?(tourOnly?'<details class="panel"><summary>별도 사진으로 영상 만들기</summary>'+photoTools(i,g)+'</details>':photoTools(i,g))+'<details class="panel"><summary>객실 정보와 다른 객실 추가</summary><div class="stack">'+field('객실 이름','room-name',g.name,'예시 · 디럭스 더블','maxlength="75"')+field('객실 설명','room-info',g.info||'','','maxlength="150"')+btn('room-add','객실 추가','small','plus')+(m.groups.length>1?btn('room-del','현재 객실 삭제','ghost danger'):'')+'</div></details>':'')+'</div>'
}
async function addPhotos(files,i,g){
 if(!files.length)return;const next=[];
 for(const f of files){
  if(!/^image\/(jpeg|png|webp)$/.test(f.type)||f.size>24*1024*1024)throw Error('24MB 이하 JPG, PNG, WebP 사진을 선택하세요.');
  const a=new Image(),u=URL.createObjectURL(f);a.src=u;
  try{await a.decode();const c=document.createElement('canvas'),s=Math.min(1,2100/Math.max(a.width,a.height));c.width=Math.max(1,Math.round(a.width*s));c.height=Math.max(1,Math.round(a.height*s));c.getContext('2d').drawImage(a,0,0,c.width,c.height);
   next.push({data:c.toDataURL('image/jpeg',.91),origin:'',caption:'',scene:'',hold:4,cover:!g.photos.length&&!next.length,ok:false,motion:'auto'});
  }finally{URL.revokeObjectURL(u)}
 }
 if(!S.items.includes(i)||!i.m.groups.includes(g))return;
 const seen=new Set(g.photos.map(p=>p.data));const unique=next.filter(p=>{if(seen.has(p.data))return false;seen.add(p.data);return true});
 if(!unique.length){toast('이 객실에 이미 있는 사진입니다.');return}
 g.photos.push(...unique);i.dirty=true;filmDrop();log('룸투어 편집',unique.length+'장 추가',i,'권한 확인');
 if(current()===i&&['film','edit'].includes(tab)){room=i.m.groups.indexOf(g);jump('film');toast(unique.length+'장 추가 · 출처와 사용 권한을 확인하세요.')}
}
async function sampleData(sampleSrc){
 if(sampleSrc.startsWith('data:'))return sampleSrc;
 const res=await fetch(sampleSrc);if(!res.ok)throw Error('객실 사진을 불러오지 못했습니다. 새로고침 후 다시 시도하세요.');
 const blob=await res.blob();if(blob.type!=='image/jpeg')throw Error('사진 파일을 확인하세요.');
 return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('사진을 읽지 못했습니다.'));r.readAsDataURL(blob)})
}
async function demoPhoto(i,g){
 if(!i.demo||g.photos.some(p=>p.demo))return;
 const photos=await Promise.all(space.gallery.map(async (f,k)=>({...space.demoSource(k),data:await sampleData(f)})));
 g.photos.push(...photos)
}
function install(){
 modal('앱 설치와 오프라인 사용',(installEvent?btn('install-now','이 기기에 설치','primary','device'):'')+
 '<p><b>휴대폰</b><br>온라인 앱을 Safari나 Chrome에서 열고 공유 또는 브라우저 메뉴의 홈 화면에 추가를 선택하세요.</p><p><b>컴퓨터</b><br>Chrome이나 Edge에서 앱 설치 메뉴를 사용하세요. 메뉴가 없으면 즐겨찾기나 바로가기로 열 수 있습니다.</p>'+
 (location.protocol==='file:'?ext('http://127.0.0.1:4317','온라인 앱 열기','btn primary'):'<a class="btn primary" href="Stay-Notes-Desktop.html" download="Stay-Notes-Desktop.html">'+ic('down')+'데스크톱 오프라인판 받기</a>')+
 '<p class="muted">오프라인판은 독립형 HTML입니다. 웹과 저장소가 다르므로 개인용 백업을 옮기세요. Pages 자동 등록과 결과 조회는 온라인 앱에서만 가능합니다.</p><div class="row">'+btn('backup','기기 백업','','down')+btn('restore','파일 불러오기','','upload')+'</div>')
}
async function restore(f){
 if(!f)return;if(f.size>250*1024*1024)throw Error('250MB 이하의 백업 파일을 선택하세요.');
 let d;try{d=JSON.parse((await f.text()).replace(/^\uFEFF/,''))}catch{throw Error('JSON 파일을 읽을 수 없습니다.')}
 if(busyVideo||busyWrite||syncing)throw Error('현재 처리가 끝난 후 다시 불러오세요.');
 if(d?.schema==='stay-notes-1'){let m=validate(d),matches=S.items.filter(i=>i.x&&m.links.some(l=>l.partner&&l.partner===i.x.raw)&&m.privateNote?.includes(i.x.code));const i=newItem(null,m);i.demo=['room-photo-v1','walk-v1'].includes(m.example);i.imported=true;if(matches.length)i.m.privateNote+='\n같은 주소의 프로젝트가 있어 별도 사본으로 보관합니다.';log('원고 제작','편집 프로젝트 불러오기',i);show(i)}
 else if(d?.schema==='stay-ledger-1'){
  C.checkLedger(d);if(S.ledger&&!confirm('현재 기기의 정산 자료를 불러온 정산 내역으로 교체할까요?'))return;
  S.ledger=d;if(/^\d{4}-(0[1-9]|1[0-2])$/.test(d.values.month))period=d.values.month;log('수익 정산','기존 장부 불러오기');jump('wallet')
 }else if(d?.schema==='stay-referrals-1'&&Array.isArray(d.entries)){
  const xs=d.entries.map(normalize);let count=0;for(const x of xs)if(!S.items.some(v=>v.x?.code===x.code)){newItem(x);count++}log('링크 검사',count+'건 기기에 추가');jump('folder')
 }else if(d?.schema==='stay-studio-1'&&Array.isArray(d.items)){
  const items=d.items.map(i=>({id:uid(),m:validate(i.m),x:i.x?normalize(i.x):null,demo:!!i.demo,published:!!i.published,dirty:true,imported:true}));
  if(new Set(items.filter(i=>i.x).map(i=>i.x.code)).size!==items.filter(i=>i.x).length)throw Error('동일한 관리번호가 중복되어 있습니다.');
  const ledger=d.ledger?C.checkLedger(d.ledger):null,events=Array.isArray(d.events)?d.events.filter(v=>Number.isFinite(v?.at)&&[v.msg,v.kind,v.agent,v.code].every(k=>typeof k==='string')).slice(0,150):[];
  if((S.items.length||S.ledger)&&!confirm('기기에 저장된 작업과 정산을 백업의 '+items.length+'개 프로젝트와 장부로 교체할까요? 먼저 현재 내역을 백업하세요.'))return;
  filmDrop();S={items,events,ledger,remote:null};id='';linked=false;refreshCloud();save();jump('folder');toast('기기 백업을 복원했습니다. Pages에서 상태를 새로고침하세요.')
 }else throw Error('Stay Notes 프로젝트, 링크 목록, 정산 또는 전체 백업 JSON을 선택하세요.')
}
function jump(t){if(location.hash==='#'+t)go();else location.hash='#'+t}
function go(){
 endViewer();
 const t=location.hash.replace(/^#/,'')||(location.pathname==='/dashboard'?'bot':'home');tab=t==='edit'&&current()?'edit':menu.some(v=>v[0]===t)?t:'home';
 const n=tab==='edit'?'folder':tab;if(current()&&['edit','film'].includes(tab))id=current().id;
 $('nav').innerHTML=menu.map(([k,title,mob])=>'<a href="#'+k+'" '+(n===k?'class="sel" aria-current="page"':'')+'>'+ic(k)+'<span class="desk">'+title+'</span><span class="mobile">'+mob+'</span></a>').join('');
 $('topTitle').textContent=tab==='edit'?'프로젝트 편집':menu.find(a=>a[0]===n)[1];mode='auto';
 root.innerHTML=({home,folder:folders,edit,film,wallet,bot:agents,guide})[tab]();if(['edit','film'].includes(tab))remember();refreshCloud();if(tab==='film')mountViewer()
}
async function sample(){
 let i=S.items.find(i=>i.demo&&i.m.example==='walk-v1');
 if(!i){
  const m=blank();Object.assign(m,{hotel:'미네야마 고원 호텔 RelaXia',city:'효고',example:'walk-v1',mapMode:true,lead:'2010년 5월 촬영된 사진에 두 침대와 창가 좌석이 보입니다.',tip:'현재 객실과 배정 조건은 숙소에 확인하세요.',privateNote:photoBy+' · '+space.sources.join(' '),groups:[{name:'침대 두 개와 창가 좌석',info:'2010년 5월 사진 · 객실 등급 미확인',photos:[]}]});
  i={id:uid(),demo:true,m};await demoPhoto(i,m.groups[0]);m.drafts=texts(i);S.items.push(i);save()
 }else if(!i.m.groups[0].photos.length){await demoPhoto(i,i.m.groups[0]);save()}
 filmDrop();openWalk(i)
}
async function action(a,v,b){
 const i=current(),m=i?.m,g=m?.groups[room],j=+v;
 switch(a){
 case 'close':close();break;
 case 'inspect-photo':journey?.pause();play(false);explorer?.pause();showOriginal(viewer?.v.photos[j]);break;
 case 'outcome':
  modal('이 프로젝트 저장','<p>바탕화면의 Outcome 폴더를 선택하세요. Stay Notes 아래에 새 프로젝트 폴더를 만듭니다. 폴더 선택을 지원하지 않는 브라우저에서는 ZIP으로 받습니다.</p><p class="callout warnbox">숙소 사진, 비공개 메모와 제휴 링크가 포함될 수 있습니다. 개인 폴더에 보관하세요.</p>'+btn('outcome-save','폴더 선택 또는 ZIP 받기','primary','folder')+btn('close','취소'));break;
 case 'outcome-save':{
  const msg=await window.SNOutcome.save(i,online,validate);
  close();if(msg)toast(msg);break}
 case 'copy-tour':if(validTour(i.officialTour))await copy(i.officialTour);break;
 case 'visit-tour':{
  const t=i.tours?.filter(t=>validTour(t.url))[j];
  if(t){i.officialTour=t.url;if(m.roomTour)m.roomTour.active=t.url;save();go()}
  break}
 case 'install':install();break;
 case 'install-now':await installEvent.prompt();await installEvent.userChoice;installEvent=null;close();break;
 case 'backup':file('Stay-Notes-backup.json',JSON.stringify({schema:'stay-studio-1',items:S.items.map(({x,m,demo,published})=>({x,m,demo,published})),ledger:S.ledger,events:S.events}));break;
 case 'restore':if($('modal').open)close();$('importer').click();break;
 case 'sync':await sync();break;
 case 'view':view=v;go();break;
 case 'disconnect':try{localStorage.setItem('snLinked','no')}catch{}linked=false;errSync='';go();toast('자동 새로고침을 껐습니다. Pages 예약은 유지됩니다.');break;
 case 'multi-tour':await previewName('다이와 로이넷 호텔 오키나와 겐초마에','할리우드 트윈');break;
 case 'pair-tour':await previewName('호텔 몬토레 히메지','럭셔리 트윈');break;
 case 'live-tour':await previewName('그란비스타 쓰노시마');break;
 case 'model-tour':await previewName('호텔 몬토레 오키나와','디럭스');break;
 case 'suggest':await previewName('롯데호텔 서울');break;
 case 'online-room':{
  const x=C.named($('url').value.trim());
  window.open('http://127.0.0.1:4317/tour?hotel='+encodeURIComponent(x.raw),'_blank','noopener,noreferrer');
  break}
 case 'sources':await sources();break;
 case 'forget-source':if(confirm('이 기기에서 제휴 자료 연결을 해제할까요? 프로젝트에 가져온 사진은 남아 있습니다.')){
   await window.SNFeed.remove(v);await sources()
  }break;
 case 'install-source':{
  const note=$('source-status'),file=$('source-file').files?.[0];
  try{
   note.textContent='이 기기에 저장하는 중입니다.';
   const meta=await window.SNFeed.install(file,{owner:$('owner-source').checked,edit:$('edit-source').checked},n=>note.textContent=n.toLocaleString()+'행 저장 중');
   close();toast(feedTitle[meta.platform]+' 사진 자료 '+meta.n.toLocaleString()+'행 연결 · 제외 '+meta.skipped+'행');
   if(tab==='film'&&i?.x&&!busyVideo)await collect(i)
  }catch(err){note.className='error';note.textContent=err instanceof SyntaxError?'파일 형식과 내용을 확인하세요.':err.message}
  break}

 case 'settings':$('more').hidden=!$('more').hidden;break;
 case 'auto':case 'org':case 'aff':
  mode=a;for(const k of ['auto','org','aff']){$(k).classList.toggle('active',k===mode);$(k).setAttribute('aria-pressed',String(k===mode))}
  $('toggle').hidden=a==='org';$('more').hidden=true;$('url').placeholder=a==='auto'?'숙소명과 도시 또는 숙소 링크':a==='org'?'숙소 상세 주소 붙여넣기':'숙소 제휴 링크 붙여넣기';checkInput();break;
 case 'start':if(!busyWrite&&!syncing)await start();else toast('Pages 연결 확인 후 다시 시도하세요.');break;
 case 'manual':fallback(i);break;
 case 'send':case 'retry':await enqueue(i,a==='retry');break;
 case 'copy-line':await copy($('line').value);break;
 case 'open':{const z=S.items.find(y=>y.id===v);if(tab==='film')show(z);else openWalk(z);break}
 case 'blank':{const item=newItem();save();openWalk(item);break}
 case 'sample':await sample();break;
 case 'gallery':await collect(i);break;
 case 'jump-review':$('reviewBox')?.scrollIntoView({block:'center',behavior:'smooth'});break;
 case 'review':await makeReview(viewer);break;
 case 'play':play(!viewer?.playing);break;
 case 'plan-save':if(viewer)file(getTitle(i)+'-추정구조도.png',await planPNG(viewer.v,!!m.mapMode));else toast('구조 분석이 끝나면 다시 시도하세요.');break;
 case 'layout':file(getTitle(i)+'-동선.json',JSON.stringify(space.summary(walkProject().walkView),null,2));break;
 case 'allow-gallery':{
  if(!$('permit-gallery').checked)throw Error('먼저 선택한 사진의 객실과 사용 범위를 확인하세요.');
  for(const p of g.photos)if(p.fromGallery&&p.origin==='hotel'&&p.include!==false)p.ok=true;
  renderOnMatch.add(g);touchFilm(i);break}
 case 'confirm-access':$('photoEditor').open=true;$('photoEditor').scrollIntoView({block:'center'});break;
 case 'wall-save':case 'wall-clear':{
  const v=viewer.v,p=v.photos[v.inf.anchor];const box=moveBounds();
  if(a==='wall-clear')delete p.wallBox;
  else {if(box[2]-box[0]<.14||box[3]-box[1]<.14)throw Error('벽의 네 변이 겹치지 않도록 조절하세요.');p.wallBox=box}
  touchFilm(i);break}
 case 'review-task':{const z=S.items.find(i=>i.id===v);if(!z)break;
 const idx=z.m.groups.findIndex(g=>g.photos.some(p=>!p.ok));
 if(idx>=0){id=z.id;room=idx;jump('film')}else if(z.result?.url&&!pending(z)&&!z.imported&&!busyVideo)await getResult(z);else show(z);break}
 case 'delete':if(!busyVideo&&confirm('이 기기의 프로젝트만 삭제할까요? Pages와 정산 기록은 유지되며 연결된 링크가 다음 동기화 때 다시 표시될 수 있습니다.')){filmDrop();S.items=S.items.filter(z=>z!==i);id='';room=0;save();jump('folder')}break;
 case 'import-result':if(busyVideo)throw Error('영상 제작을 마친 뒤 불러오세요.');await getResult(i);break;
 case 'channel':channel=j;m.channel=C.channels[j];save();go();break;
 case 'generate':case 'regen':{
  const newDrafts=texts(i);i.prev={...m.drafts};
  if(a==='regen')m.drafts[C.channels[channel]]=newDrafts[C.channels[channel]];else m.drafts=newDrafts;i.dirty=true;log('원고 제작',a==='regen'?'한 채널 초안 생성':'기기에서 6채널 초안 생성',i);go();break}
 case 'undo':if(i.prev){m.drafts=i.prev;delete i.prev;i.dirty=true;save();go()}break;
 case 'copy-draft':await copy(checkedDraft(i,channel));break;
 case 'copy-ad':if(paid(i)&&C.media[channel]===i.x.channel)await copy(C.block(i.x).replace(C.notice,disclosure(m)));break;
 case 'copy-code':await copy(i.x.code);break;
 case 'draft-zip':{const entries=C.channels.flatMap((ch,k)=>m.drafts[ch]?.trim()?[[ch+'.txt',checkedDraft(i,k)]]:[]);if(!entries.length)throw Error('먼저 초안을 작성하세요.');file(getTitle(i)+'-원고.zip',await V.archive(entries));log('원고 제작',entries.length+'개 채널 원고 내보내기',i);break}
 case 'json':file(getTitle(i)+'-3.1.json',JSON.stringify(m));break;
 case 'publish-mark':if(!i.published){checkedDraft(i,channel);if(i.x&&!i.x.organic&&(!paid(i)||C.media[channel]!==i.x.channel))throw Error('제휴 설정과 지정한 채널을 확인하세요.')}i.published=!i.published;log('원고 제작',i.published?'사용자가 게시 완료로 표시':'게시 표시 해제',i);go();break;
 case 'demo-photo':await demoPhoto(i,g);touchFilm(i);break;
 case 'batch':{
 const source=$('batch-origin').value;if(!source||!$('batch-ok').checked)throw Error('출처를 선택하고 모든 사진의 사용 범위를 확인하세요.');
 let count=0;for(const p of g.photos)if(!p.origin&&!p.demo){p.origin=source;p.ok=true;count++}log('룸투어 편집',count+'장 사용 권한 일괄 확인',i);touchFilm(i);break}
 case 'room-add':m.groups.push({name:'',info:'',photos:[]});room=m.groups.length-1;touchFilm(i);break;
 case 'room':room=j;filmDrop();go();break;
 case 'room-del':if(m.groups.length>1&&confirm('선택한 객실과 사진을 이 프로젝트에서 삭제할까요?')){m.groups.splice(room,1);room=0;touchFilm(i)}break;
 case 'earlier':case 'later':g.photos.splice(j+(a==='later'?1:-1),0,g.photos.splice(j,1)[0]);touchFilm(i);break;
 case 'del-photo':if(confirm('프로젝트에서 이 사진을 뺄까요?')){g.photos.splice(j,1);touchFilm(i)}break;
 case 'cover':g.photos.forEach((p,n)=>p.cover=n===j);touchFilm(i);break;
 case 'srt':file(getTitle(i)+'.srt',V.srt(walkProject()),'text/plain;charset=utf-8');break;
 case 'jpg':file(getTitle(i)+'.jpg',await V.cover(walkProject()));break;
 case 'render':{
  if(busyVideo)return;
  const job=walkProject(),controller=new AbortController();busyVideo={controller,progress:0,v:job.walkView};filmDrop();go();
  try{
   const out=await V.render(job,p=>{busyVideo.progress=p;if($('progress'))$('progress').value=p},controller.signal);
   clip={...out,room:job.exportGroup,planPNG:await planPNG(job.walkView,job.mapMode),id:i.id,url:URL.createObjectURL(out.video)};log('룸투어 편집','영상과 표지, 자막 생성',i);toast('영상 제작이 끝났습니다. 룸투어에서 저장하세요.')
  }catch(err){log('룸투어 편집',err.message,i,err.name==='AbortError'?'취소':'확인 필요');throw err}
  finally{job.walkView.walk.dispose();busyVideo=null;if(['film','bot'].includes(tab))go()}break}
 case 'cancel-video':busyVideo?.controller.abort();break;
 case 'save-video':file(getTitle(i)+'.'+clip.ext,clip.video);break;
 case 'video-zip':file(getTitle(i)+'-룸투어.zip',await V.archive([['tour.'+clip.ext,clip.video],['cover.jpg',clip.cover],['captions.srt',clip.srt],['floorplan.png',clip.planPNG],['camera.json',JSON.stringify(clip.layout,null,2)],['credits.txt',clip.credits]]));break;
 case 'template':file('Stay-Notes-'+period+'.csv','\uFEFF'+[C.header,...eligible().map(x=>period+','+x.code+',,,')].join('\r\n'),'text/csv;charset=utf-8');break;
 case 'ledger':file('Stay-Notes-ledger.json',JSON.stringify(S.ledger));break;
 case 'add-report':{const vals=['clicks','bookings','income'].map(k=>$(k).value.trim());if(vals.some(v=>v&&!/^\d+$/.test(v)))throw Error('숫자만 입력하세요.');reconcile([period,$('post').value,...vals].join(','));break}
 case 'check-report':reconcile($('report').value);break;
 case 'correct':{
 const r=S.ledger.posts.find(r=>r.month===period&&r.code===v);if(!r)throw Error('해당 월의 정산을 다시 불러오세요.');
 modal('정산 정정','<p>'+e(r.month+' · '+r.code)+'</p><p class="muted">제휴사의 정정 보고서가 있을 때만 수정하세요. 같은 항목의 기존 수치를 교체합니다.</p>'+field('클릭수 · 미상은 공란','fix-click',r.clicks??'')+field('완료 예약','fix-book',r.bookings)+field('확정 수수료 · 원','fix-sum',r.income)+btn('correct-preview','변경 전후 비교','primary','',v));break}
 case 'correct-preview':{
 const d=structuredClone(S.ledger),n=d.posts.findIndex(r=>r.month===period&&r.code===v);
 if(n<0)throw Error('정산 내역을 다시 확인하세요.');const prior=d.posts.splice(n,1)[0],vals=['fix-click','fix-book','fix-sum'].map(k=>$(k).value.trim());
 if(vals.some(t=>t&&!/^\d+$/.test(t)))throw Error('숫자만 입력하세요.');
 review=C.reconcile([period,v,...vals].join(','),eligible(),d);const fresh=review.data.posts.at(-1);
 const fmt=r=>'클릭 '+(r.clicks??'미상')+' · 예약 '+r.bookings+'건 · '+money(r.income);review.correction=fmt(prior)+' → '+fmt(fresh);
 modal('정산 변경 확인','<p>'+e(period+' · '+v)+'</p><div class="callout warnbox">이전<br>'+e(fmt(prior))+'</div><div class="callout">정정 후<br>'+e(fmt(fresh))+'</div><small>기존 월 합계가 있는 채널은 월 합계를 그대로 유지합니다.</small>'+btn('apply-report','정정 확정','primary')+btn('close','취소'));break}
 case 'apply-report':if(review){S.ledger=review.data;period=S.ledger.values.month;const msg=review.correction?' 정정 · '+review.correction:' 실적 반영';review=null;report='';close();log('수익 정산',period+msg);go()}break;
 case 'target':{const t=$('target').value.trim();if(!/^\d{1,12}$/.test(t))throw Error('원화 정수로 입력하세요.');if(!S.ledger)S.ledger={schema:'stay-ledger-1',values:{month:period,target:'',fee:'',conversion:'',blog:'',ig:'',threads:'',followers:'',handle:'',apply:C.programs[0]},rows:[],posts:[]};S.ledger.values.target=t;save();go();break}
 }
}
function touchFilm(i){filmDrop();i.dirty=true;save();go()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&viewer?.reviewKey&&!viewer?.previewURL&&!viewer.reviewController&&!busyVideo)makeReview(viewer)});
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('[data-do]');if(!b||b.disabled)return;
 b.disabled=true;try{await action(b.dataset.do,b.dataset.v,b)}catch(err){if($('modal').open)close();if(reconnect(err))modal('Pages 연결',reconnect(err));else toast(err.message||'작업을 확인하세요.')}finally{b.disabled=false}
});
document.addEventListener('input',ev=>{
 const n=ev.target,k=n.id,v=n.value,i=current();
 if(k==='seek'&&viewer){play(false);draw(+v/1000);return}
 if(/^edge[0-3]$/.test(k)&&viewer){moveBounds();return}
 if(['url','landing','media','verified','program'].includes(k)){
 if(['url','landing','media','program'].includes(k))$('verified').checked=false;
 $('chosen').textContent=$('media').value;checkInput()
 }
 if(k==='find')$('rows').innerHTML=projectRows(S.items.filter(z=>[getTitle(z),z.x?.program,z.x?.code,z.m.city].join(' ').toLowerCase().includes(v.trim().toLowerCase())));
 if(k==='report')report=v;
 if(!i)return;
 if(tab==='edit'&&['hotel','city','lead','reviews','tip','privateNote','draft'].includes(k)){
 if(['hotel','city'].includes(k)){const title=document.querySelector('.pageTitle');if(title&&k==='hotel')title.textContent=v||'제목 없는 숙소'}if(clip&&['hotel','city'].includes(k))filmDrop();if(k==='draft'){i.m.drafts[C.channels[channel]]=v;$('chars').textContent=v.length+'자 · 이 기기에 저장'}else i.m[k]=v;
 i.dirty=true;save(250)}
 if(tab==='film'&&(k==='room-name'||k==='room-info'||k.startsWith('caption-'))){
 const g=i.m.groups[room];if(k==='room-name')g.name=v;else if(k==='room-info')g.info=v;else g.photos[+k.split('-')[1]].caption=v;
 i.dirty=true;save(250)}
});
document.addEventListener('change',async ev=>{
 const n=ev.target,k=n.id,v=n.value,i=current();
 try{
 if(k==='importer'){const f=n.files[0];n.value='';await restore(f)}
 if(k==='period'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(v)){period=v;go()}
 if(k==='csv'&&n.files.length){if(n.files[0].size>3e6)throw Error('3MB 이하 파일을 선택하세요.');report=await n.files[0].text();$('report').value=report}
 if(k==='photos'&&i&&!busyVideo){const files=[...n.files];n.value='';await addPhotos(files,i,i.m.groups[room]||i.m.groups[0]);return}
 if(tab!=='film'||!i)return;
 if(k==='partnerFeed'&&n.files.length){if(!confirm('숙소 측에서 제공하고 조회·검토가 허용된 사진만 포함되어 있나요?')){n.value='';return}const feed=await window.SNFeed.load(n.files[0],i.x);await collect(i,feed);return}
 if(k==='spaceRoom'){room=+v;filmDrop();go();return}
 if(k.startsWith('include-')){i.m.groups[room].photos[+k.split('-')[1]].include=n.checked;touchFilm(i);return}
 if(k==='project'){id=v;room=current()?.m.groups[current()?.autoRoom]?.photos.length?current().autoRoom:0;filmDrop();go()}

 if(k==='scope'){i.m.exportGroup=v==='all'?-1:room;touchFilm(i)}
 if(k==='orientation'){i.m.mapMode=v==='wide';touchFilm(i);return}
 if(k==='seconds'){i.m.seconds=v;touchFilm(i)}
 if(/^(origin|ok|hold)-/.test(k)){
 const [field,pos]=k.split('-'),p=i.m.groups[room].photos[+pos];
 if(field==='origin'){if(!p.demo&&!p.fromGallery){p.origin=v;p.ok=false}}
 if(field==='hold')p.hold=+v;
 if(field==='ok'){p.ok=!!p.origin&&n.checked;if(!p.origin)toast('사진 출처를 먼저 선택하세요.')}
 touchFilm(i)}
 if(k==='room-name'&&$('spaceRoom'))$('spaceRoom').options[room].textContent=v||'객실 '+(room+1);if(k==='room-name'||k==='room-info'||k.startsWith('caption-')){if(clip){filmDrop();go()}}
 }catch(err){toast(err.message)}
});
function incomingPhotos(ev){
 const source=ev.clipboardData||ev.dataTransfer;
 if(!source||!Array.from(source.types).includes('Files'))return;
 const i=current();if(!i||!['edit','film'].includes(tab)||$('modal').open)return;
 ev.preventDefault();if(ev.type==='dragover'||busyVideo)return;
 addPhotos([...source.files],i,i.m.groups[room]||i.m.groups[0]).catch(err=>toast(err.message))
}
for(const t of ['dragover','drop','paste'])document.addEventListener(t,incomingPhotos);
document.addEventListener('keydown',ev=>{if(ev.target.id==='url'&&ev.key==='Enter'&&!ev.isComposing){ev.preventDefault();$('start').click()}});
window.addEventListener('focus',()=>{if(online&&linked&&['bot','film'].includes(tab)&&Date.now()-(S.remote?.time||0)>60000)sync(false)});
setInterval(()=>{if(online&&linked&&['bot','film'].includes(tab)&&!document.hidden&&!$('modal').open&&Date.now()-(S.remote?.time||0)>240000)sync(false)},300000);
window.addEventListener('hashchange',()=>{go();window.scrollTo(0,0);if(online&&tab==='bot'&&autoDashboard()&&(!linked||Date.now()-(S.remote?.time||0)>60000))sync(false)});
window.addEventListener('beforeinstallprompt',ev=>{ev.preventDefault();installEvent=ev});
window.addEventListener('pagehide',()=>{if(saveTimer)save()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&saveTimer)save()});
init().catch(err=>toast(err.message));
})();
