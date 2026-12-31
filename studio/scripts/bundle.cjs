const fs=require('node:fs'),read=f=>fs.readFileSync(f,'utf8');
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',webmanifest:'application/manifest+json',png:'image/png',jpg:'image/jpeg'};
const assets={};
for(const f of fs.readdirSync('client')){
 const type=types[f.split('.').pop()];if(!type)throw Error('Unknown asset '+f);
 assets['/'+f]=[type,fs.readFileSync('client/'+f).toString('base64')];
}
const source='function adapter(){const window={};\n'+read('client/core.js')+'\nreturn window;}\n'+read('src/gallery.js')+'\n'+read('src/names.js')+'\n'+read('src/catalog.js')+'\n'+read('src/japan.js')+'\n'+read('src/korea.js')+'\n'+read('src/nh.js')+'\n'+read('src/virtual.js')+'\n'+read('src/travel.js')+'\n'+read('src/domestic.js')+'\n'+read('src/sphere.js')+'\n'+read('src/server.mjs')+'\nconst assets='+JSON.stringify(assets)+';\n';
fs.mkdirSync('worker',{recursive:true});
fs.writeFileSync('worker/index.js',source);
