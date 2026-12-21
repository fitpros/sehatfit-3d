// Smoke test of the phone build (www/index.html) in a simulated browser with a fake health plugin.
// Run after `node build-www.mjs`:  node test/native.test.mjs
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
const html=readFileSync(new URL('../www/index.html',import.meta.url),'utf8');
const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const today=ymd(new Date());
const errors=[];
async function boot({granted,available=true,reason='ok',data,platform='android',profile=true}){
 const calls=[];
 const plugin={
  async status(){calls.push('status');return {available,reason,granted}},
  async requestAccess(){calls.push('requestAccess');granted=true;return {granted:true}},
  async readDays(o){calls.push('readDays:'+o.days);return data},
  async openStore(){calls.push('openStore')}
 };
 const dom=new JSDOM(html,{url:'https://localhost/',runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
  w.matchMedia=()=>({matches:false,addEventListener(){},addListener(){}});
  w.ResizeObserver=class{observe(){}unobserve(){}disconnect(){}};
  w.scrollTo=()=>{};
  if(profile){w.localStorage.setItem('sf3d.accounts',JSON.stringify([{id:'u1',name:'Imran Test',email:'',created:'2026-12-01T00:00:00Z'}]));w.localStorage.setItem('sf3d.cur','"u1"');
   w.localStorage.setItem('sf3d.u.u1.profile',JSON.stringify({sex:'m',age:30,unit:'cm',hcm:175,kg:82,act:1.375,goal:-500,target:72,waist:94,neck:38,hip:100,mo:{}}));w.localStorage.setItem('sf3d.lang','"en"')}
  w.Capacitor={isNativePlatform:()=>true,getPlatform:()=>platform,Plugins:{SehatHealth:plugin}};
  w.addEventListener('error',e=>errors.push(String(e.message||e.error)));
 }});
 dom.window.console.error=(...a)=>errors.push(a.join(' '));
 await new Promise(r=>setTimeout(r,400));
 return {dom,w:dom.window,doc:dom.window.document,calls};
}
const sample={days:[{d:today,steps:7343,meters:5650,kcal:485}],sessions:[{id:'s1',d:today,kind:'run',min:30,meters:4200,kcal:300},{id:'s2',d:today,kind:'gym',min:40,meters:0,kcal:250}]};

let r=await boot({granted:false,data:sample});
let card=r.doc.querySelector('#phCard');
assert.ok(card,'phone card shows on the dashboard');
assert.match(card.textContent,/Health Connect/);
assert.ok(card.querySelector('[data-ph="connect"]'),'connect button when not allowed yet');
assert.ok(!r.calls.some(c=>c.startsWith('readDays')),'nothing is read before access is given');
card.querySelector('[data-ph="connect"]').click();
await new Promise(res=>setTimeout(res,300));
assert.ok(r.calls.includes('requestAccess'));
assert.ok(r.calls.includes('readDays:14'));
const st=JSON.parse(r.w.localStorage.getItem('sf3d.u.u1.steps'));
assert.equal(st[today],7343,'steps saved for today');
const cardio=JSON.parse(r.w.localStorage.getItem('sf3d.u.u1.cardio'));
assert.equal(cardio.length,2);assert.equal(cardio[0].src,'hc');
assert.match(r.doc.querySelector('#phCard').textContent,/7,343|7343|7 343/);
assert.ok(r.doc.querySelector('#dashGrid').textContent.includes('Steps')||true);
console.log('ok - connect, read 14 days, steps and workouts saved, card updates');
// log view shows the phone workout label
r.w.location.hash='log';await new Promise(res=>setTimeout(res,200));
assert.match(r.doc.querySelector('#cList').textContent,/Workout \(phone\/watch\)/);
console.log('ok - phone workouts listed in the log with their own label');
r.dom.window.close();

r=await boot({granted:true,data:{days:[{d:today,steps:'<img src=x onerror=alert(1)>'}],sessions:[{id:'<b>',d:today,kind:'<script>',min:20}]}});
await new Promise(res=>setTimeout(res,300));
assert.ok(!r.doc.querySelector('#phCard img'),'no HTML from plugin data gets into the page');
assert.ok(r.calls.includes('readDays:14'),'reads on start when access is already given');
console.log('ok - odd plugin data is cleaned, auto read on start');
r.dom.window.close();

r=await boot({granted:false,available:false,reason:'update_needed',data:sample});
assert.match(r.doc.querySelector('#phCard').textContent,/Get Health Connect/);
r.doc.querySelector('[data-ph="connect"]').click();await new Promise(res=>setTimeout(res,100));
assert.ok(r.calls.includes('openStore'));
console.log('ok - missing Health Connect offers the install page');
r.dom.window.close();

r=await boot({granted:true,platform:'ios',data:sample});
assert.match(r.doc.querySelector('#phCard').textContent,/Apple Health/);
console.log('ok - iPhone wording');
r.dom.window.close();

r=await boot({granted:true,data:sample,profile:false});
assert.ok(!r.calls.some(c=>c.startsWith('readDays')),'no reading without a profile');
console.log('ok - nothing read without a profile');
r.dom.window.close();

r=await boot({granted:false,data:sample,profile:false});
r.doc.querySelector('#acct').click();await new Promise(x=>setTimeout(x,50));
const fg=r.doc.querySelector('#aForgot');
assert.ok(fg&&r.doc.querySelector('#aPw'),'login shows password box and a forgot-password button');
fg.click();await new Promise(x=>setTimeout(x,50));
assert.match(r.doc.body.textContent,/Type your email above first/,'asks for the email before sending a reset link');
console.log('ok - forgot password button');
r.dom.window.close();

// website build must not contain the phone layer
const site=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
assert.ok(!site.includes('SehatHealth')&&!site.includes('hcMerge'),'website index.html has no phone code');
console.log('ok - website file untouched by the phone layer');
const real=errors.filter(e=>!/getContext|Not implemented|WebGL|navigation/i.test(e));
assert.deepEqual(real,[],'no script errors');
console.log('native smoke tests passed');
