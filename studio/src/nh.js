// Only accept links from the hotel's own 360 directory. Never claim that a
// hotel-level panorama represents a specific room or grants photo export rights.
const NHProvider=(()=>{
 const source='https://www.nh-hotels.com/en/highlights/virtual-tour';
 const key=s=>String(s||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
 const supports=input=>/^(?:hotel\s+)?nh(?:ow)?[\s-]+[\p{L}\p{N}]/iu.test(String(input).trim());
 const decode=s=>s.replace(/<[^>]*>/g,' ').replace(/&(?:nbsp|#160|#xa0);/ig,' ').replace(/&amp;/gi,'&')
  .replace(/&([aeiou])(?:acute|grave|uml|circ);/gi,'$1').replace(/&ntilde;/gi,'n').replace(/&#(\d{1,5});/g,(_,n)=>String.fromCharCode(+n))
  .replace(/[\s\u200b]+/g,' ').trim();
 function directory(html){
  // Hotel headings may be split across lines, or repeated in featured cards.
  // Keep the association local to the heading immediately before each CTA.
  const visible=html.replace(/<!--[\s\S]*?-->|<(script|style|nav|footer|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ');
  const items=[];
  let previous=0;
  for(const m of visible.matchAll(/<a\b[^>]{0,2100}?\shref\s*=\s*["']([^"'<>]{1,512})["'][^>]{0,2100}>([\s\S]{0,720}?)<\/a\s*>/ig)){
   const caption=decode(visible.slice(Math.max(previous,m.index-1400),m.index)),label=decode(m[2]);
   previous=m.index+m[0].length;
   const url=m[1].trim();
   if(!/^(?:https:)?\/\/(?:www\.)?nhvirtualtour\.com\/en\/[a-z0-9][a-z0-9-]{1,95}\/?$/i.test(url))continue;
   const text=/^nh(?:ow)?\s/i.test(label)?label:caption;
   const start=Array.from(text.matchAll(/\bnh(?:ow)?\s+/ig)).at(-1);
   if(!start)continue;
   const name=text.slice(start.index).trim();
   if(name.length>98||name.length<5||/[<>]/.test(name))continue;
   const dest=new URL(url,source);if(!dest.pathname.endsWith('/'))dest.pathname+='/';
   items.push({name,tourURL:dest.href})
  }
  return items
 }
 async function discover(input,fetchAsset,checks=[]){
  if(!supports(input))return null;
  async function read(address){
   try{
    const r=await fetchAsset(address,false);
    return r?.bytes&&r.status===200&&['text/html','application/xhtml+xml'].includes(r.type)?new TextDecoder().decode(r.bytes):''
   }catch{return ''}
  }
  const html=await read(source),nameKey=key(String(input).trim().replace(/^hotel\s+/i,''));
  const items=directory(html),hits=new Map();
  for(const item of items)if(key(item.name)===nameKey)hits.set(item.tourURL.replace('://www.', '://'),item);
  const report={stage:'catalog',host:new URL(source).hostname,status:html?200:0,properties:items.length,matches:hits.size};
  checks.push(report);
  if(hits.size!==1)return hits.size?{ambiguous:true}:null;
  const {name,tourURL}=hits.values().next().value;
  // Fail closed on robots denials, redirects, HTML error pages and login walls.
  const viewer=await read(tourURL);
  report.tourReady=/<title\b[^>]*>\s*360(?:°|º)?\s*(?:Virtual\s*)?Tour\s*<\/title\s*>/i.test(viewer)&&
    /<script\b/i.test(viewer)&&!/<input\b[^>]*type\s*=\s*["']?password/i.test(viewer);
  if(!report.tourReady)return null;
  return {name,source,rows:[],tourURL}
 }
 return Object.freeze({supports,discover})
})();
