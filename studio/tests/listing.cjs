const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=['client/core.js','src/gallery.js','src/names.js','src/catalog.js','src/japan.js','src/korea.js'].map(file=>fs.readFileSync(file,'utf8')).join('\n');
const {C,resolve}=vm.runInNewContext(source+'\n;({C:window.SNCore,resolve:catalogSearch})',{window:{},URL,URLSearchParams,TextEncoder});
test('예약 링크에서 숙소명만 읽는다. 추적번호, 제휴 주소, 사진 주소는 전송하지 않는다',()=>{
 const cases=[
  ['https://www.agoda.com/hotel-monterey-okinawa-spa-resort/hotel/okinawa-main-island-jp.html?cid=2222','hotel monterey okinawa spa resort'],
  ['https://www.booking.com/hotel/kr/lahan-hotel-jeonju.ko.html?aid=16666','lahan hotel jeonju'],
  ['https://www.trip.com/hotels/kobe-hotel-detail-506456/hotel-monterey-kobe/?Allianceid=234&sid=555','hotel monterey kobe'],
  ['https://www.google.com/maps/place/호텔+몬토레+고베/@0,0','호텔 몬토레 고베']
 ];
 for(const [url,name] of cases)assert.equal(resolve(C.intake(url),C),name)
});
test('국가나 도시 충돌, ID 전용, 무관한 사이트에서는 지점 추정 중단',()=>{
 for(const url of [
 'https://www.agoda.com/hotel-monterey-okinawa/hotel/honolulu-us.html',
 'https://www.booking.com/hotel/us/lahan-hotel-jeonju.html',
 'https://www.trip.com/hotels/kyoto-hotel-detail-123/hotel-monterey-kobe/',
 'https://www.trip.com/hotels/?hotelid=334433',
 'https://maps.otherhotel.net/maps/place/호텔+몬토레+고베/'])assert.equal(resolve(C.intake(url),C),'')
})
