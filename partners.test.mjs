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
    el.options=Array.from(m[2].matchAll(/<option>([^<]+)<\/option>/g),x=>({value:x[1]}));
    el.value=el.options[0].value;
  }
  const doc={getElementById,createElement:()=>({append(){}})};
  return new Function('document','window','confirm',code+'\n return {estimate,$,draft,validRow,records:()=>rows};')(doc,{addEventListener(){}},()=>true);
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
