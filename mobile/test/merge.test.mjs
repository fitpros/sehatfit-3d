// Unit tests for hcMerge (phone/watch data merge). Run: node test/merge.test.mjs
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const src=readFileSync(new URL('../src/health-merge.js',import.meta.url),'utf8');
const hcMerge=new Function(src+'\nreturn hcMerge;')();
const MET={walk:4.3,run:8.3,bike:6.8,ell:5.0,gym:5.0};
const opt={from:'2026-12-02',to:'2026-12-15',kg:80,met:MET};
const fresh=()=>({steps:{},cardio:[],plan:{log:{}},prev:{}});
let n=0;const test=(name,fn)=>{fn();n++;console.log('ok -',name)};

test('steps fill empty days',()=>{const s=fresh();assert.equal(hcMerge(s,{days:[{d:'2026-12-15',steps:7343}]},opt),true);assert.equal(s.steps['2026-12-15'],7343)});
test('manual higher number is kept',()=>{const s=fresh();s.steps['2026-12-15']=9000;hcMerge(s,{days:[{d:'2026-12-15',steps:7000}]},opt);assert.equal(s.steps['2026-12-15'],9000)});
test('phone number updates when the day still shows the last phone number',()=>{const s=fresh();hcMerge(s,{days:[{d:'2026-12-15',steps:5000}]},opt);hcMerge(s,{days:[{d:'2026-12-15',steps:4800}]},opt);assert.equal(s.steps['2026-12-15'],4800)});
test('zero steps never wipe a manual entry',()=>{const s=fresh();s.steps['2026-12-14']=3000;hcMerge(s,{days:[{d:'2026-12-14',steps:0}]},opt);assert.equal(s.steps['2026-12-14'],3000)});
test('bad dates and numbers are ignored',()=>{const s=fresh();const c=hcMerge(s,{days:[{d:'2026-11-01',steps:100},{d:'bad',steps:5},{d:'2026-12-10',steps:'x'},{d:'2026-12-10',steps:1e9},{d:'2026-12-10',steps:-4},{d:'__proto__',steps:9}]},opt);assert.equal(c,false);assert.deepEqual(s.steps,{})});
test('sessions become cardio entries and tick the gym box',()=>{const s=fresh();hcMerge(s,{sessions:[{id:'a',d:'2026-12-15',kind:'run',min:30,meters:5000,kcal:310},{id:'b',d:'2026-12-15',kind:'gym',min:45,meters:0,kcal:0}]},opt);
 assert.equal(s.cardio.length,2);assert.deepEqual(s.cardio[0],{d:'2026-12-15',t:'run',km:5,min:30,kcal:310,src:'hc',hid:'a'});assert.equal(s.cardio[1].kcal,Math.round(5*80*45/60));assert.equal(s.plan.log['2026-12-15'].g,1)});
test('second sync does not duplicate',()=>{const s=fresh();const d={sessions:[{id:'a',d:'2026-12-15',kind:'walk',min:20,meters:1500,kcal:90}]};hcMerge(s,d,opt);assert.equal(hcMerge(s,d,opt),false);assert.equal(s.cardio.length,1)});
test('manual cardio is never removed',()=>{const s=fresh();s.cardio.push({d:'2026-12-15',t:'walk',km:2,min:25,kcal:100});hcMerge(s,{sessions:[{id:'a',d:'2026-12-15',kind:'run',min:30,meters:0,kcal:0}]},opt);hcMerge(s,{sessions:[]},opt);assert.equal(s.cardio.length,1);assert.equal(s.cardio[0].src,undefined)});
test('a session deleted on the phone goes away here too',()=>{const s=fresh();hcMerge(s,{sessions:[{id:'a',d:'2026-12-15',kind:'run',min:30}]},opt);assert.equal(hcMerge(s,{sessions:[]},opt),true);assert.equal(s.cardio.length,0)});
test('phone entries older than the read window stay',()=>{const s=fresh();s.cardio.push({d:'2026-11-20',t:'run',km:3,min:20,kcal:200,src:'hc',hid:'old'});hcMerge(s,{sessions:[]},opt);assert.equal(s.cardio.length,1)});
test('unknown workout kinds become gym, odd lengths are dropped',()=>{const s=fresh();hcMerge(s,{sessions:[{id:'x',d:'2026-12-15',kind:'<img>',min:10},{id:'y',d:'2026-12-15',kind:'run',min:0},{id:'z',d:'2026-12-15',kind:'run',min:9999},{d:'2026-12-15',kind:'run',min:5}]},opt);assert.equal(s.cardio.length,1);assert.equal(s.cardio[0].t,'gym')});
test('garbage input does not throw',()=>{const s=fresh();for(const g of [null,undefined,{},{days:'x'},{sessions:{}},{days:[null,1,'a']}])assert.equal(hcMerge(s,g,opt),false)});
test('cardio array is changed in place (same object the app uses)',()=>{const s=fresh();const ref=s.cardio;hcMerge(s,{sessions:[{id:'a',d:'2026-12-15',kind:'run',min:30}]},opt);assert.equal(s.cardio,ref)});
console.log(`merge tests: ${n} passed`);
