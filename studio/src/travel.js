// Public Daiwa Roynet directory. Resolve the exact property first, then
// read only the gallery following each named room's floor-area heading.
const TravelProvider=(()=>{
 const base='https://www.daiwaroynet.jp',host=new URL(base).hostname;
 hotelOrigins.add(host);mediaOrigins.add(host);
 const brand=/다이와로이(?:넷트?|네트)|daiwaroynet|ダイワロイネット/i;
 const supports=s=>brand.test(propertyKey(s));
 const key=t=>propertyKey(t).replace(/다이와로이(?:넷트?|네트)|ダイワロイネット/g,'daiwaroynet').replace(/호텔|ホテル|hotel/g,'');
 // Localised station names on the official directory differ from Korean
 // transliterations. Resolve a known alias only if no exact property exists.
 const aliases=new Map(['교토에키마에','교토역앞','교토에키마에프리미어','교토역앞프리미어','교토에키마에premier']
  .map(label=>['daiwaroynet'+label,'daiwaroynet교토역앞premier']));
 const strip=s=>s.replace(/<!--[\s\S]*?-->|<(script|style|template|footer|nav)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ');
 const headings=html=>[...html.matchAll(/<h[23]\b[^>]{0,1200}>([\s\S]{1,1100}?)<\/h[23]\s*>/gi)];
 function branches(html,root,lang){
  const results=new Map(),head=headings(html),path=new RegExp('^/'+lang+'[a-z0-9_-]{2,65}/$','i');
  for(const [i,h] of head.entries()){
   const title=cleanText(h[1]).replace(/^\s*[\[【][^\]】]{1,50}[\]】]\s*/,'').trim();
   if(!supports(title)||title.length>106)continue;
   const block=html.slice(h.index,Math.min(head[i+1]?.index??html.length,h.index+25000));
   for(const m of block.matchAll(/<a\b[^>]{0,1200}?\shref\s*=\s*["']([^"'<>]{1,320})["'][^>]{0,1200}>([\s\S]{0,700}?)<\/a>/gi)){
    const u=catalogHref(m[1],root);
    if(!u||u.search||!path.test(u.pathname)||u.href===root)continue;
    if(!/호텔\s*사이트|hotel\s*site|ホテルサイト/i.test(cleanText(m[2])))continue;
    results.set(u.href,{title,u});break
   }
  }
  return [...results.values()]
 }
 function galleries(html,url,report){
  const groups=[],head=headings(html);
  report.headings=head.length;
  report.assets=(html.match(/\/datas\/cache\/images\//gi)||[]).length;
  for(const [i,h] of head.entries()){
   const label=cleanText(h[1]).replace(/&sup2;|&#178;/ig,'²').replace(/&#(?:13217|x33a1);/ig,'㎡');
   const match=label.match(/^(.*?)\s*(\d{1,3}(?:\.\d+)?(?:\s*[～~-]\s*\d{1,3}(?:\.\d+)?)?)\s*(?:㎡|m\s*[²2]|平米|sq\.?\s*m)/i);
   if(!match)continue;
   const room=match[1].trim(),size=match[2]+'㎡';
   if(!room||room.length>75||/restaurant|lobby|breakfast|amenit|조식|레스토랑|로비|회의실|후기|朝食|レストラン/i.test(room))continue;
   const region=html.slice(h.index+h[0].length,Math.min(head[i+1]?.index??html.length,h.index+36000));
   const photos=new Map();
   for(const m of region.matchAll(/<(?:img|a|source|div|li|figure)\b[^>]{0,2400}>/gi)){
    const tag=m[0],alt=cleanText(tag.match(/\salt\s*=\s*["']([^"']*)/i)?.[1]);
    if(/lobby|breakfast|restaurant|review|guest photo|amenit|floor ?plan|로비|후기|조식|평면도|어메니티|間取|朝食/i.test(alt))continue;
    for(const [,src] of tag.matchAll(/(?:\s(?:src|href|data-src|data-lazy|data-original|data-image)\s*=\s*["']|url\(\s*["']?)([^"'<> )]{1,440}\.(?:jpe?g|webp|png))(?=["')])/ig)){
     const u=catalogHref(src,url);
     if(!u||u.search)continue;
     const file=u.pathname.match(/^\/datas\/cache\/images\/\d{4}\/\d\d\/\d\d\/(\d+)x(\d+)_[a-z0-9_-]+_([a-f0-9]{32,64})\.(?:jpe?g|png|webp)$/i);
     if(!file||+file[1]<480||+file[2]<240||+file[1]>2400)continue;
     const old=photos.get(file[3]);
     if(!old||old.w<+file[1])photos.set(file[3],{w:+file[1],row:{url:u.href,room,caption:alt||room,credit:host,roomSource:url,facts:{size}}})
    }
   }
   if(photos.size)groups.push(photos)
  }
  // Same source image advertised under two different rooms is ambiguous.
  const used=new Map();
  for(const group of groups)for(const id of group.keys())used.set(id,(used.get(id)||0)+1);
  return groups.map(g=>[...g].filter(([id])=>used.get(id)===1).map(([,item])=>item.row)).filter(g=>g.length)
 }
 async function discover(input,fetchAsset,checks=[]){
  if(!supports(input))return null;
  const lang=/[가-힣]/.test(input)?'ko/':/[ァ-ンぁ-ん一-龯]/.test(input)?'':'en/';
  const catalog=base+'/'+lang+'hotelist/';
  async function read(url){
   try{
    const r=await fetchAsset(url,false);
    if(!r?.bytes||r.status!==undefined&&r.status!==200||!['text/html','application/xhtml+xml'].includes(r.type))return '';
    return strip(new TextDecoder().decode(r.bytes))
   }catch{return ''}
  }
  const index=await read(catalog),properties=branches(index,catalog,lang);
  const want=key(input);
  let hits=properties.filter(p=>key(p.title)===want);
  if(!hits.length&&aliases.has(want))hits=properties.filter(p=>key(p.title)===aliases.get(want));
  const report={stage:'catalog',host,status:index?200:0,properties:properties.length,matches:hits.length,details:0};
  checks.push(report);
  if(hits.length!==1)return hits.length?{ambiguous:true}:null;
  const {title:name,u}=hits[0],source=new URL('room/',u).href;
  const page=await read(source);
  const sets=galleries(page,source,report);
  report.details=sets.length;
  const score=g=>Math.min(6,g.length)*100+Math.min(80,parseFloat(g[0].facts.size));
  const ordered=sets.sort((a,b)=>score(b)-score(a));
  report.images=ordered.slice(0,8).map(g=>g.length);
  const rows=[];
  for(const group of ordered){
   if(group.length<2&&rows.length>=2)break;
   rows.push(...group.slice(0,Math.min(6,8-rows.length)));
   if(rows.length>=7)break
  }
  return {name,source,catalog,rows,groups:sets.length}
 }
 return Object.freeze({supports,discover})
})();
