// Link to the operator's public 3D viewer only. Never download a model, image,
// or texture from Matterport. No requests to restricted /explore listings.
const VirtualProvider=(()=>{
 const key=s=>String(s).normalize('NFKC').toLowerCase().replace(/[\s.,・'’&-]/gu,'');
 const clean=s=>s.replace(/<[^>]+>/g,' ').replace(/&(?:nbsp|#160);/gi,' ').replace(/&(?:amp|#0*38);/gi,'&').replace(/\s+/g,' ').trim();
 const mira='https://miraicamera.co.jp',indexURL=mira+'/term/hotel/';
 // Bilingual directory of the producer's independently published links.
 // Each model's own title was checked against its corresponding case study.
 const directory=[
  ['Granvista角島',['グランビスタ角島','Granvista Tsunoshima','그란비스타 쓰노시마','그란비스타 츠노시마','그란비스타 쓰노시마 호텔'],[
   [1558,'2층 양실','qG8He4C1e5G',/洋室/],[1559,'2층 다다미 객실','mfoYuKGaNh7',/和室/]]],
  ['ホテル TOKIWAN',['Hotel TOKIWAN','호텔 토키완','호텔 토키완 야마구치'],[[2226,'201호 · 空','sk2sAc8E5N1',/客室/]]],
  ['ホテル楊貴館',['Hotel Yokikan','Hotel Youkikan','호텔 요키칸','호텔 요우키칸'],[[1576,'노천탕이 딸린 화양실','UGF8LLxsr7T',/露天風呂付き和洋室/]]],
  ['アメリカ村貸別荘',['아메리카무라 대여 별장','Amerikamura Kashibesso'],[[1569,'독채 별장','U9rXGohs9ia',/貸別荘/]]]
 ];
 const match=name=>directory.find(([hotel,aliases])=>[hotel,...aliases].some(s=>key(s)===key(name)));
 const viewer=id=>'https://my.matterport.com/show/?help=2&hl=1&hr=1&lang=jp&m='+id+'&play=1';
 const roomName=s=>/\b(?:rooms?|suite|suites|villa|villas|bedroom|apartment|penthouse|over ?water|duplex)\b/i.test(s)&&
   !/\b(?:spa|treatment|meeting|ballroom|gym|lobby|dining|conference|restaurant|smoking|bar|boardroom|reception|banquet|wedding|shop|cafe|event|pathway|terrace deck|hall|recreation)\b/i.test(s);
 function locations(s){
  if(!/^[a-z0-9][a-z0-9 .&'’-]{2,99}$/i.test(s))return [];
  const region=/\bmaldives\b/i.test(s)?'maldives/maldives':/\b(?:dubai|jumeirah|the palm|the royal)\b/i.test(s)?'uae/dubai':'';
  if(!region)return [];
  const slug=s.toLowerCase().replace(/[.'’]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');
  const variants=[slug];if(region==='uae/dubai'&&slug.endsWith('-dubai'))variants.push(slug.slice(0,-6));
  return variants.filter(v=>v.length>=4).map(v=>'https://www.virtualworldinternet.com/places/'+region+'/'+v)
 }
 const supports=s=>!!match(s)||!!locations(String(s).trim()).length;
 async function read(fetchAsset,url){
  try{
   const r=await fetchAsset(url,false);
   if(!r?.bytes||r.status!==200||!['text/html','application/xhtml+xml'].includes(r.type))return {status:r?.status||0,html:''};
   return {status:200,html:new TextDecoder().decode(r.bytes).replace(/<!--[\s\S]*?-->|<(script|style|footer|template|nav)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ')}
  }catch{return {status:0,html:''}}
 }
 function present(name,tours,report){
  if(!tours.length)return null;
  report.details=tours.length;report.tourReady=true;report.matches=1;
  return {name,source:tours[0].source,linkSource:tours[0].linkSource,rows:[],tourURL:tours[0].url,tourRoom:tours[0].room,tours}
 }
 const title=html=>clean(html.match(/<h1\b[^>]*>([\s\S]{1,340}?)<\/h1>/i)?.[1]||'');
 async function japan([name,,rooms],fetchAsset,checks){
  const index=await read(fetchAsset,indexURL);
  const report={stage:'catalog',host:new URL(mira).hostname,status:index.status,tourReady:false,matches:0};
  checks.push(report);
  const unavailable=!index.status||[401,403,405,429].includes(index.status)||index.status>=500;
  const tours=await Promise.all(rooms.map(async([page,room,id,description])=>{
   const source=mira+'/vr/'+page+'/';
   // A denied fetch does not grant further network access. Offer just the
   // separately verified public bookmark. Never mask 404s or identity changes.
   if(unavailable)return {room,source,url:viewer(id),linkSource:'verified-directory'};
   if(!index.html||!new RegExp('href\\s*=\\s*["\'](?:https://miraicamera\\.co\\.jp)?/vr/'+page+'/?["\']','i').test(index.html))return;
   const r=await read(fetchAsset,source),headline=title(r.html);
   if(!r.status||[401,403,405,429].includes(r.status)||r.status>=500)return {room,source,url:viewer(id),linkSource:'verified-directory'};
   if(!key(headline).includes(key(name))||!description.test(headline))return;
   const ids=new Set();
   for(const a of r.html.matchAll(/<a\b[^>]{0,1200}?\shref\s*=\s*["'](https:\/\/my\.matterport\.com\/show\/\?[^"'<> ]{13,260})["'][^>]{0,500}>([\s\S]{1,400}?)<\/a\s*>/gi)){
    if(!/3Dを見る/i.test(clean(a[2])))continue;
    const u=new URL(a[1].replace(/&(?:amp|#0*38);/gi,'&')),ms=u.searchParams.getAll('m');
    if(ms.length===1&&/^[a-zA-Z0-9]{11}$/.test(ms[0]))ids.add(ms[0])
   }
   if(ids.size!==1)return;
   const current=[...ids][0];
   // A room-specific label may not follow a changed model ID.
   if(id!==current)return;
   return {room,source,url:viewer(current),linkSource:'live-catalog'}
  }));
  report.verified=tours.filter(t=>t?.linkSource==='live-catalog').length;
  return present(name,tours.filter(Boolean),report)
 }
 async function discover(input,fetchAsset,checks=[]){
  const name=String(input).trim(),j=match(name);
  if(j)return japan(j,fetchAsset,checks);
  for(const source of locations(name)){
   const {status,html}=await read(fetchAsset,source);
   const report={stage:'catalog',host:new URL(source).hostname,status,tourReady:false,matches:0};
   checks.push(report);
   if(status===404)continue;
   if(!html)return null;
   const hotel=title(html);
   if(!hotel||key(hotel)!==key(name)&&!(source.includes('/places/uae/dubai/')&&key(hotel+' Dubai')===key(name)))return null;
   const tours=[];
   for(const a of html.matchAll(/<a\b[^>]{0,1800}?\shref\s*=\s*["'](https:\/\/my\.matterport\.com\/show\/\?m=[A-Za-z0-9]{11})["'][^>]{0,800}>([\s\S]{1,900}?)<\/a\s*>/ig)){
    if(!/open virtual tour/i.test(clean(a[2])))continue;
    const section=html.slice(Math.max(0,a.index-1700),a.index);
    const h=Array.from(section.matchAll(/<h[2-4]\b[^>]{0,350}>([\s\S]{1,240}?)<\/h[2-4]>/ig)).at(-1);
    if(!h||/<\/a\s*>/i.test(section.slice(h.index+h[0].length)))continue;
    const room=clean(h[1]);
    if(!room||room.length>105||!roomName(room)||tours.some(t=>t.url===a[1]))continue;
    tours.push({room,url:a[1],source,linkSource:'live-catalog'});if(tours.length===16)break
   }
   return present(hotel,tours,report)
  }
  return null
 }
 return Object.freeze({supports,discover})
})();
