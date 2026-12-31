// Licensed photographs, not hotel feeds. Match the property exactly and never
// substitute another room or infer that two independent panoramas are adjacent.
const SphereProvider=(()=>{
 const by='https://creativecommons.org/licenses/by/4.0/';
 const cc0='https://creativecommons.org/publicdomain/zero/1.0/';
 const noir=(id,version,room,caption,credit)=>({
  roomSource:`https://noirlab.edu/public/images/${id}/`,
  url:`https://storage.noirlab.edu/media/archives/images/${version}/${id}.jpg`,
  room,caption,credit,license:by
 });
 const hotels=[
  {
   name:'Lythwood Lodge',
   aliases:['Lythwood','Lythwood Room','Lythwood Lodge South Africa','리드우드 로지','리스우드 로지','리드우드 롯지','리스우드 롯지'],
   views:[{
    roomSource:'https://polyhaven.com/a/lythwood_room',
    url:'https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/lythwood_room.jpg',
    room:'Lythwood Room',caption:'트윈 침대와 창가 소파, 벽난로가 보이는 객실',
    credit:'Greg Zaal / Poly Haven',license:cc0
   }]
  },
  {
   name:'Cerro Tololo Hotel',
   aliases:['Hotel Cerro Tololo','Cerro Tololo Hotel Chile','세로 톨롤로 호텔','세로 톨로로 호텔','세로 톨롤로 천문대 호텔'],
   views:[
    noir('2022_04_08_Pano360_Tololo_Hotel_Room-CC','publicationjpg','세로 톨롤로 천문대 객실',
     '입구와 책상, 녹색 의자, 침대가 보이는 객실','NOIRLab/NSF/AURA/P. Horálek')
   ]
  },
  {
   name:'Cerro Pachón Hotel',
   aliases:['Hotel Cerro Pachón','Cerro Pachón Hotel Chile','세로 파촌 호텔','세로 파촌 천문대 호텔'],
   views:[
    noir('Pano360_Room_Pachon_Hotel1-CC','publicationjpg','세로 파촌 천문대 객실 · 창가 시점',
     '창가에서 바라본 침대와 책상, 출입문','CTIO/NOIRLab/NSF/AURA/P. Horálek'),
    noir('2022_04_06_Pano360_Room_Pachon_Hotel2-CC','screen','세로 파촌 천문대 객실 · 입구 시점',
     '입구에서 바라본 침대와 책상, 창밖 풍경','NOIRLab/AURA/NSF/P. Horálek')
   ]
  }
 ];
 // Accept the unaccented spelling Pachon and Korean word spacing, but never
 // strip an unmatched city, a room suffix or URL syntax from a search.
 const key=input=>typeof input==='string'?input.normalize('NFKC').toLowerCase().replaceAll('ó','o').replace(/ +/g,''):'';
 const names=new Map(),assets=new Set();
 for(const hotel of hotels){
  for(const name of [hotel.name,...hotel.aliases])names.set(key(name),hotel);
  for(const {url} of hotel.views){
   assets.add(url);
   mediaOrigins.add(new URL(url).hostname)
  }
 }
 const supports=input=>names.has(key(input));
 const isAsset=url=>assets.has(url);
 async function discover(input,fetchAsset,checks=[]){
  const hit=names.get(key(input));
  if(!hit)return null;
  const {name,views}=hit,source=views[0].roomSource;
  // The shared gallery loader performs the robots, byte, MIME and dimension
  // checks. Never request the source page or download the same JPEG twice.
  checks.push({stage:'catalog',host:new URL(source).hostname,properties:hotels.length,matches:1,details:views.length});
  return {name,source,rows:views.map(view=>({...view,projection:'equirectangular'}))}
 }
 return Object.freeze({supports,isAsset,discover})
})();
