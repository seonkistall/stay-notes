import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html=readFileSync(new URL('./partners.html',import.meta.url),'utf8');
const code=html.split('<script>')[1].split('</script>')[0];
function prepare(){
  const dom=new Map();
  for(const m of html.matchAll(/id="([^"]+)"/g)) dom.set(m[1],{value:'',replaceChildren(){},append(){}});
  const getElementById=id=>dom.get(id);
  for(const m of html.matchAll(/<select id="([^"]+)">([\s\S]*?)<\/select>/g)){
    const el=getElementById(m[1]);
    el.options=Array.from(m[2].matchAll(/<option(?: value="([^"]+)")?>([^<]+)<\/option>/g),x=>({value:x[1]??x[2]}));
    el.value=el.options[0].value;
  }
  const doc={getElementById,createElement:()=>({append(){}})};
  return new Function('document','window','confirm',code+'\n return {estimate,$,draft,validRow,readPosts,report,csvCell,postRows:()=>posts,records:()=>rows};')(doc,{addEventListener(){}},()=>true);
}
test('Use confirmed fees in place of example assumptions',()=>{
  const {estimate}=prepare();
  assert.equal(estimate([],3000000,15000,2).need,200);
  assert.equal(estimate([],3000000,15000,2).clicks,10000);
  const r=estimate([{bookings:4,income:80000}],3000000,15000,2);
  assert.equal(r.need,146);
  assert.equal(r.clicks,7300);
  assert.equal(estimate([{bookings:1,income:0}],1,100,2).need,null);
  assert.equal(estimate([{bookings:3,income:5000}],1000,0,0).need,0);
});
test('Replace the same monthly total and keep distinct channels separate',()=>{
  const {$,records,validRow}=prepare();
  const submit=(amount)=>{ $('bookings').value='1';$('income').value=String(amount);$('record').onsubmit({preventDefault(){}}) };
  submit(10000);submit(15000);
  assert.equal(records().length,1);
  assert.equal(records()[0].income,15000);
  $('channel').value='Instagram';submit(9000);
  assert.equal(records().length,2);
  assert.equal(validRow({...records()[0],bookings:0}),false);
  assert.equal(validRow({...records()[0],platform:'unknown'}),false);
});
test('Use the blog profile for a CJ application and generate short Agoda code candidates',()=>{
  const {$,draft}=prepare();
  $('ig').value='https://instagram.com/example';
  $('blog').value='https://blog.naver.com/example';
  $('apply').value='Booking.com';draft();
  assert.ok($('en').value.includes('blog.naver.com')&&!$('en').value.includes('instagram.com'));
  $('apply').value='Agoda Ambassador';$('handle').value='testaccount123';draft();
  assert.ok($('en').value.includes('TESTACCOSTAY'));
});

test('A channel total supersedes its post details even when explicitly zero',()=>{
  const {report,readPosts,csvCell}=prepare();
  const row={month:'2026-07',platform:'Trip.com',channel:'Instagram',income:15000,bookings:2,clicks:25};
  const a={...row,code:'A',title:'예약',bookings:1,income:6000,clicks:null};
  const b={...a,code:'B',income:9000,clicks:0};
  const set=[a,b];
  assert.equal(report(row.month,[row],set).list[0].income,15000);
  assert.equal(report(row.month,[],set).list[0].clicks,null);
  assert.equal(report(row.month,[],set).list[0].income,15000);
  assert.equal(report(row.month,[{...row,income:0,bookings:0}],set).list[0].income,0);
  assert.equal(report(row.month,[],[a,{...b,channel:'Threads'}]).list.length,2);
  assert.equal(readPosts({}).length,0);
  assert.equal(readPosts({posts:set})[1].clicks,0);
  let bad=false;try{readPosts({posts:[a,a]})}catch{bad=true}assert.ok(bad);
  assert.equal(csvCell('=SUM(1,2)'),'"\'=SUM(1,2)"');
  assert.equal(csvCell('제목 "방"'),'"제목 ""방"""');
});
test('Re-entering a post replaces the cumulative amount within one channel',()=>{
  const {$,postRows,records,report}=prepare();
  $('entryKind').value='post';
  function submit(n){$('code').value='방-01';$('income').value=String(n);$('bookings').value='1';$('record').onsubmit({preventDefault(){}})}
  submit(1000);submit(2000);assert.equal(postRows().length,1);
  assert.equal(postRows()[0].income,2000);assert.equal(records().length,0);
  $('channel').value='Instagram';submit(3000);
  assert.equal(report($('month').value).list.length,2);
});
