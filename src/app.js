/* ---------- helpers ---------- */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const GS={get(k,d){try{const v=localStorage.getItem('sf3d.'+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem('sf3d.'+k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem('sf3d.'+k)}catch(e){}}};
let UID=GS.get('cur',null);
const pk=k=>(UID?'u.'+UID+'.':'')+k;
const store={get(k,d){return GS.get(pk(k),d)},set(k,v){GS.set(pk(k),v);queueSync()}};
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>ymd(new Date());
const parseD=s=>{const a=String(s).split('-').map(Number);return new Date(a[0],a[1]-1,a[2])};
const dayDiff=(a,b)=>Math.round((parseD(b)-parseD(a))/864e5);
const addDays=(s,n)=>{const d=parseD(s);d.setDate(d.getDate()+n);return ymd(d)};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{const s=String(v==null?'':v).replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776).replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).replace(',','.');const n=parseFloat(s);return isFinite(n)?n:0};
const fmt=(n,d=0)=>Number(n).toLocaleString('en-US',{maximumFractionDigits:d,minimumFractionDigits:d});
const r05=x=>Math.round(x*2)/2;
const DLOC={ur:'ur-PK-u-nu-latn',en:'en-GB',ar:'ar-u-nu-latn',fr:'fr-FR',tr:'tr-TR',ru:'ru-RU'};
const dLabel=s=>parseD(s).toLocaleDateString(DLOC[LANG],{day:'numeric',month:'short'});
const nb=(v,d=0)=>`<b class="n">${fmt(v,d)}</b>`;
const inIframe=()=>{try{return window.self!==window.top}catch(e){return true}};
function toast(m){const e=$('#toast');e.textContent=m;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on'),2400)}

/* ---------- state (per profile) ---------- */
const DEF={sex:'m',age:30,unit:'cm',hcm:170,ft:5,inch:7,kg:80,waist:94,neck:38,hip:100,act:1.375,goal:-500,target:70,mo:{}};
const DATAK=['profile','weights','cardio','sessions','water','plan','rmW','rmR','food','steps','waistLog','tests'];
let P,isSample,weights,cardio,sessions,water,plan,food,steps,waistLog,tests;
function loadState(){
 P=Object.assign({},DEF,store.get('profile',{}));isSample=!store.get('profile',null);
 weights=store.get('weights',[]);cardio=store.get('cardio',[]);sessions=store.get('sessions',[]);water=store.get('water',{});
 food=store.get('food',[]);steps=store.get('steps',{});waistLog=store.get('waistLog',[]);tests=store.get('tests',[]);
 plan=Object.assign({start:today(),days:48,log:{}},store.get('plan',{}));
}
const save=()=>{for(const [k,v] of [['weights',weights],['cardio',cardio],['sessions',sessions],['water',water],['plan',plan],['food',food],['steps',steps],['waistLog',waistLog],['tests',tests]])GS.set(pk(k),v);queueSync()};
const saveProfile=()=>{isSample=false;store.set('profile',P)};

/* ---------- accounts + backend adapter ----------
   SF_CONFIG.firebase = the web app config object from the Firebase console (Project settings > Your apps).
   While it is null, every profile is kept only in this browser (local mode). */
const SF_CONFIG={firebase:{apiKey:'AIzaSyBGFWVqCM4CGd5MkyReB_V-9PVh0nxa_A0',authDomain:'sehatfit-3day.firebaseapp.com',projectId:'sehatfit-3day',storageBucket:'sehatfit-3day.firebasestorage.app',messagingSenderId:'772611703344',appId:'1:772611703344:web:7a8d45df9817c45df5e3f5'},adminEmails:['fitfitpros@gmail.com']};
let accounts=GS.get('accounts',[]);
const me=()=>accounts.find(a=>a.id===UID)||null;
const FB={ready:false,off:false,auth:null,db:null};
const online=()=>!!SF_CONFIG.firebase&&!FB.off;
const FB_LOCAL=['auth/operation-not-allowed','auth/configuration-not-found','auth/unauthorized-domain','auth/network-request-failed','auth/internal-error'];
function goLocal(){FB.off=true;toast(t('online_off'))}
function loadScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;setTimeout(()=>no(new Error('timeout')),9000);document.head.appendChild(s)})}
const authMsg=e=>{const c=e&&e.code||'';return t(c==='auth/email-already-in-use'?'email_used':c==='auth/weak-password'?'pw_short':/wrong-password|invalid-credential|user-not-found|invalid-login/.test(c)?'wrong_pw':c==='auth/too-many-requests'?'too_many':'login_fail')}
function isAdmin(){const u=online()&&FB.ready&&FB.auth&&FB.auth.currentUser;return !!(u&&u.email&&SF_CONFIG.adminEmails.includes(String(u.email).toLowerCase()))}
async function fbInit(){
 if(!online()||FB.ready)return FB.ready;if(FB.p)return FB.p;FB.p=(async()=>{
 const v='https://www.gstatic.com/firebasejs/10.14.1/';
 try{await loadScript(v+'firebase-app-compat.js');await loadScript(v+'firebase-auth-compat.js');await loadScript(v+'firebase-firestore-compat.js');
  firebase.initializeApp(SF_CONFIG.firebase);FB.auth=firebase.auth();FB.db=firebase.firestore();FB.ready=true;if(FB.auth.onAuthStateChanged)FB.auth.onAuthStateChanged(u=>{if(u)showAnn();else hideAnn();adminOnly()})}catch(e){FB.ready=false;FB.off=true}
 return FB.ready})();return FB.p;
}
function dump(){const o={app:'SehatFit3D',v:2};for(const k of DATAK)o[k]=store.get(k,null);return o}
function summary(){const R=RNOW();const a=me()||{};const last=[...weights.map(x=>x.d),...cardio.map(x=>x.d),...sessions.map(x=>x.d),...food.map(x=>x.d)].sort().pop()||'';
 const vt=tests.filter(x=>x.vo2).slice(-1)[0];
 return {name:a.name||'',email:a.email||'',created:a.created||'',lastActive:a.last||a.created||'',sex:P.sex,age:num(P.age),heightCm:Math.round(R.h),weightKg:Math.round(curKg()*10)/10,bmi:R.ok?Math.round(R.bmi*10)/10:null,goalKcal:Math.round(R.goal),goal:num(P.goal),targetKg:num(P.target),waistCm:num(P.waist),workouts:sessions.length+cardio.length,lastLog:last,vo2max:vt?Math.round(vt.vo2*10)/10:null,lang:LANG,emailOk:P.emailOk!==false,...trendSum(R,a)}}
/* small history for the admin summary: active days (last 14) and BMI at the end of each of the last 8 weeks */
function trendSum(R,a){const m=R.h/100,days=new Set([...weights.map(x=>x.d),...cardio.map(x=>x.d),...sessions.map(x=>x.d),...food.map(x=>x.d),...Object.keys(water||{}).filter(d=>water[d]>0)]);if(a.last)days.add(String(a.last).slice(0,10));
 const act=lastDays(14).map(d=>days.has(d)?'1':'0').join('');const ws=weights.slice().sort((x,y)=>x.d<y.d?-1:1);
 const bAt=d=>{let k=null;for(const w of ws)if(w.d<=d)k=w.kg;else break;return k&&m?Math.round(k/(m*m)*10)/10:null};
 const bmiW=[];for(let i=7;i>=0;i--)bmiW.push(bAt(addDays(today(),-7*i)));
 const pl=USE.plat,D=lastDays(14);
 return {act14:act,act14d:today(),bmiW,bmiStart:ws.length&&m?Math.round(ws[0].kg/(m*m)*10)/10:null,['use_'+pl]:D.map(d=>Math.round((USE.get(d).s||0)/60)),['ses_'+pl]:D.map(d=>USE.get(d).n||0),['use_'+pl+'_d']:today()}}
/* time in the app: seconds while the page is open and visible, per day, on this device (web or phone app). Only the admin panel shows it. */
const USE={plat:(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform())?'app':'web',last:0,pushed:0,hid:0,
 get(d){return GS.get('use.'+d,null)||{s:0,n:0}},
 tick(){const now=Date.now(),vis=document.visibilityState==='visible';if(vis&&this.last){const dt=Math.min(30,(now-this.last)/1000);const d=today(),o=this.get(d);o.s=Math.round((o.s||0)+dt);GS.set('use.'+d,o)}this.last=vis?now:0;
  if(vis&&now-this.pushed>300000){this.pushed=now;pushRemote()}},
 start(){const d=today(),o=this.get(d);o.n=(o.n||0)+1;GS.set('use.'+d,o);this.last=document.visibilityState==='visible'?Date.now():0;this.pushed=Date.now();setInterval(()=>this.tick(),15000);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){this.tick();this.last=0;this.hid=Date.now();pushRemote()}else{if(Date.now()-this.hid>1800000){const d=today(),o=this.get(d);o.n=(o.n||0)+1;GS.set('use.'+d,o)}this.last=Date.now()}})}};
let syncT=null;
function queueSync(){if(!UID)return;const a=me();if(a){a.last=new Date().toISOString();GS.set('accounts',accounts)}
 if(!online())return;clearTimeout(syncT);syncT=setTimeout(pushRemote,2500)}
async function flushSync(){if(syncT){clearTimeout(syncT);syncT=0;await pushRemote()}}
addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushSync()});
async function pushRemote(){try{if(!await fbInit()||!FB.auth.currentUser)return;await FB.db.collection('users').doc(FB.auth.currentUser.uid).set({summary:summary(),data:JSON.stringify(dump()),updated:firebase.firestore.FieldValue.serverTimestamp()},{merge:true})}catch(e){}}
const API={
 async signUp(name,email,pw){
  if(online()&&await fbInit()){try{const c=await FB.auth.createUserWithEmailAndPassword(email,pw);await c.user.updateProfile({displayName:name});try{await c.user.sendEmailVerification()}catch(e){}return {id:'fb_'+c.user.uid,name,email,created:new Date().toISOString()}}catch(e){if(!FB_LOCAL.includes(e.code))throw e;goLocal()}}
  return {id:'u'+Date.now().toString(36),name,email,created:new Date().toISOString()}},
 async signIn(email,pw){
  if(online()&&await fbInit()){let c;try{c=await FB.auth.signInWithEmailAndPassword(email,pw)}catch(e){if(!FB_LOCAL.includes(e.code))throw e;goLocal();return accounts.find(x=>x.email.toLowerCase()===email.toLowerCase())||null}const id='fb_'+c.user.uid;
   let a=accounts.find(x=>x.id===id);if(!a){a={id,name:c.user.displayName||email,email,created:new Date().toISOString()};accounts.push(a)}
   const doc=await FB.db.collection('users').doc(c.user.uid).get();if(doc.exists&&doc.data().data){const o=JSON.parse(doc.data().data);for(const k of DATAK)if(o[k]!=null)GS.set('u.'+id+'.'+k,o[k])}return a}
  return accounts.find(x=>x.email.toLowerCase()===email.toLowerCase())||null},
 async signOut(){if(online()&&FB.ready)try{await FB.auth.signOut()}catch(e){}},
 async listUsers(){
  if(online()){if(!await fbInit())throw new Error('net');const q=await FB.db.collection('users').get();return q.docs.map(d=>d.data().summary||{})}
  const keep=UID;const out=[];for(const a of accounts){UID=a.id;loadState();out.push(summary())}UID=keep;loadState();return out}
};
function adoptLegacy(id){if(accounts.length)return;for(const k of DATAK){const v=GS.get(k,null);if(v!=null&&GS.get('u.'+id+'.'+k,null)==null)GS.set('u.'+id+'.'+k,v)}}
function useAccount(a){if(!accounts.find(x=>x.id===a.id))accounts.push(a);GS.set('accounts',accounts);UID=a.id;GS.set('cur',UID);loadState();split=null;selDay=null;updateAcctBtn();fillProfile();$('#ps').value=plan.start;$('#pd').value=plan.days;showAnn()}

/* ---------- calculations ---------- */
const CATC=['#3aa6e6','#1fa968','#e8a317','#f07a20','#e2463c','#b3261e'];
const catName=i=>t('bmi_c'+i),asianName=i=>t('asia'+i);
function hCm(p){return p.unit==='cm'?num(p.hcm):(num(p.ft)*12+num(p.inch))*2.54}
function curKg(){const w=weights.slice().sort((a,b)=>a.d<b.d?-1:1);return w.length?w[w.length-1].kg:num(P.kg)}
function calc(p){
 const h=hCm(p),m=h/100,w=num(p.kg),a=num(p.age),male=p.sex==='m',ok=h>=100&&h<=250&&w>=25&&w<=350&&a>=12&&a<=100;
 const bmi=ok?w/(m*m):0;
 const cat=bmi<18.5?0:bmi<25?1:bmi<30?2:bmi<35?3:bmi<40?4:5;
 const asian=bmi<18.5?0:bmi<23?1:bmi<27.5?2:3;
 const lo=18.5*m*m,hi=24.9*m*m,hiA=22.9*m*m;
 const bmr=10*w+6.25*h-5*a+(male?5:-161),tdee=bmr*num(p.act);
 let goal=tdee+num(p.goal);const floor=male?1500:1200;const floored=num(p.goal)<0&&goal<floor;if(floored)goal=floor;
 const pb=bmi>25?hi:w,prot=[Math.round(1.2*pb),Math.round(1.6*pb)];
 const waterL=w*.035;
 let bf=null;const wa=num(p.waist),ne=num(p.neck),hp=num(p.hip);
 if(male){const x=wa-ne;if(x>0&&wa>0)bf=495/(1.0324-.19077*Math.log10(x)+.15456*Math.log10(h))-450}
 else{const x=wa+hp-ne;if(x>0&&wa>0&&hp>0)bf=495/(1.29579-.35004*Math.log10(x)+.221*Math.log10(h))-450}
 if(bf!=null&&(bf<2||bf>70))bf=null;
 const over=Math.max(0,h/2.54-60);
 const devine=(male?50:45.5)+2.3*over,robinson=male?52+1.9*over:49+1.7*over;
 const whtr=wa>0?wa/h:null;
 const hrmax=208-.7*a;
 const tgt=num(p.target)||hi,toLose=Math.max(0,w-tgt);
 const def=tdee-goal;const weeks=def>0&&toLose>0?toLose/(def*7/7700):null;
 return {ok,h,w,a,male,bmi,cat,asian,lo,hi,hiA,bmr,tdee,goal,floored,prot,waterL,bf,devine,robinson,whtr,hrmax,tgt,toLose,weeks};
}
const RNOW=()=>calc(Object.assign({},P,{kg:curKg()}));
function bfCat(bf,male){const c=male?[6,14,18,25,999]:[14,21,25,32,999];return t('bf'+c.findIndex(x=>bf<x))}
function whtrCat(r){return r<.4?[t('wh0'),'#3aa6e6']:r<.5?[t('wh1'),'#1fa968']:r<.6?[t('wh2'),'#e8a317']:[t('wh3'),'#e2463c']}
function vo2Cat(v,sex,age){const row=VO2T[sex==='f'?'f':'m'].find(r=>age<=r[0])[1];const i=row.findIndex(x=>v<x);return i<0?4:i}
const VCOL=['#e2463c','#e8a317','#1fa968','#3aa6e6','#7b5cff'];

/* ---------- small svg widgets ---------- */
function arcP(cx,cy,r,a0,a1){const x0=cx+r*Math.cos(a0),y0=cy-r*Math.sin(a0),x1=cx+r*Math.cos(a1),y1=cy-r*Math.sin(a1);return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`}
/* BMI standard: WHO or Asian cut-offs (default Asian for Urdu, WHO otherwise, until the user picks) */
function cutStd(){return P.cut==='who'||P.cut==='asia'?P.cut:(LANG==='ur'?'asia':'who')}
const BANDS={who:[[15,18.5,0],[18.5,25,1],[25,30,2],[30,35,3],[35,40,4],[40,60,5]],asia:[[15,18.5,0],[18.5,23,1],[23,27.5,2],[27.5,60,6]]};
const bandCol=k=>k===6?'#e2463c':CATC[k],bandName=k=>k===6?t('bmi_ob'):catName(k);
function bmiBand(bmi,sd){sd=sd||cutStd();const L=BANDS[sd];let j=0;L.forEach((b,i)=>{if(bmi>=b[0])j=i});const k=L[j][2];return {sd,j,k,name:bandName(k),col:bandCol(k),top:sd==='asia'?22.9:24.9}}
function gauge(bmi,sd){
 sd=sd||cutStd();const L=BANDS[sd],bd=bmiBand(bmi,sd);
 const A=b=>Math.PI*(1-(Math.min(40,Math.max(15,b))-15)/25),P2=(r,q)=>[(100+r*Math.cos(q)).toFixed(1),(100-r*Math.sin(q)).toFixed(1)];
 const a=A(bmi),[nx,ny]=P2(62,a),[mx,my]=P2(80,a);
 const tk=L.slice(1).map(b=>b[0]).filter(v=>v<40).map(v=>{const[x,y]=P2(97,A(v));return `<text x="${x}" y="${(+y+3).toFixed(1)}" text-anchor="middle" font-size="9" fill="currentColor" opacity=".75" font-family="Outfit">${v}</text>`}).join('');
 return `<svg class="gauge" viewBox="-6 -8 212 124" role="img" aria-label="BMI ${fmt(bmi,1)}: ${bd.name}">${L.filter(s=>s[0]<40).map((s,i)=>`<path d="${arcP(100,100,80,A(s[0])-.01,A(Math.min(40,s[1]))+.01)}" stroke="${bandCol(s[2])}" stroke-width="16" fill="none" opacity="${i===bd.j?1:.42}"/>`).join('')}${tk}
 <g><animateTransform attributeName="transform" type="rotate" from="${(a*180/Math.PI-180).toFixed(1)} 100 100" to="0 100 100" dur="1.1s" fill="freeze"/><line x1="100" y1="100" x2="${nx}" y2="${ny}" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><circle cx="${mx}" cy="${my}" r="9" fill="${bd.col}" stroke="#fff" stroke-width="3"/></g><circle cx="100" cy="100" r="7" fill="currentColor"/>
 <text x="20" y="114" font-size="10" fill="currentColor" opacity=".6" font-family="Outfit">15</text><text x="170" y="114" font-size="10" fill="currentColor" opacity=".6" font-family="Outfit">40</text></svg>`}
function bandLegend(bmi,sd){const L=BANDS[sd],bd=bmiBand(bmi,sd);return `<ul class="bands">${L.map((b,i)=>`<li${i===bd.j?' class="on"':''}><i style="background:${bandCol(b[2])}"></i><span>${bandName(b[2])}</span><b class="n" dir="ltr">${i===0?'< '+b[1]:i===L.length-1?b[0]+'+':b[0]+'–'+b[1]}</b>${i===bd.j?`<em>${t('you_here')}</em>`:''}</li>`).join('')}</ul>`}
function cutSeg(sd){return `<div class="cutRow"><span class="mut">${t('cut_lab')}</span><div class="seg sm" role="group" aria-label="${t('cut_lab')}">${['who','asia'].map(x=>`<button type="button" data-cut="${x}" aria-pressed="${sd===x}">${t('cut_'+x)}</button>`).join('')}</div></div><p class="mut cutNote">${t('cut_note_'+sd)}</p>`}
function goalBox(R,sd){
 const m=R.h/100,top=(sd==='asia'?22.9:24.9)*m*m,lo=R.lo,def=R.tdee-R.goal,rate=def>0?def*7/7700:0;
 let h=`<div class="goalBox"><p>${t('hw_for_h')}: <b class="n">${fmt(lo,1)}–${fmt(top,1)}</b> kg</p>`;
 h+=R.w>top?`<p>${t('to_healthy',`<b class="n">${fmt(R.w-top,1)}</b>`,fmt(top,1))}</p>`:R.w<lo?`<p>${t('to_gain',`<b class="n">${fmt(lo-R.w,1)}</b>`,fmt(lo,1))}</p>`:`<p>${t('in_range')}</p>`;
 if(R.toLose>0){h+=`<p>${t('your_goal',fmt(R.tgt,1),`<b class="n">${fmt(R.toLose,1)}</b>`)}</p>`;h+=rate>0?`<p class="tip">${t('wk_rate',fmt(rate,2),`<b class="n">${nb(Math.ceil(R.toLose/rate))}</b>`)}</p>`:`<p class="mut">${t('pick_deficit')}</p>`}
 return h+'</div>'}
const WB=[[.35,.4],[.4,.5],[.5,.6],[.6,.75]],WC=['#3aa6e6','#1fa968','#e8a317','#e2463c'];
const whtrIdx=r=>r<.4?0:r<.5?1:r<.6?2:3;
function whtrBar(r){const p=v=>(Math.min(.75,Math.max(.35,v))-.35)/.4*100;const j=whtrIdx(r);
 return `<div class="wbar" dir="ltr" role="img" aria-label="${t('whtr')} ${fmt(r,2)}">${WB.map((b,i)=>`<i style="left:${p(b[0]).toFixed(1)}%;width:${(p(b[1])-p(b[0])).toFixed(1)}%;background:${WC[i]};opacity:${i===j?1:.45}"></i>`).join('')}<b style="left:${p(r).toFixed(1)}%"></b></div>
 <ul class="bands">${WB.map((b,i)=>`<li${i===j?' class="on"':''}><i style="background:${WC[i]}"></i><span>${t('wh'+i)}</span><b class="n" dir="ltr">${i===0?'< 0.4':i===3?'0.6+':b[0].toFixed(1)+'–'+b[1].toFixed(1)}</b>${i===j?`<em>${t('you_here')}</em>`:''}</li>`).join('')}</ul>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-cut]');if(!b)return;P.cut=b.dataset.cut;saveProfile();if(!$('#v-calc').hidden)renderCalc();if(!$('#v-dashboard').hidden)renderDash()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-focus]');if(!b)return;const el=$('#'+b.dataset.focus);if(!el)return;el.scrollIntoView({block:'center',behavior:'smooth'});el.focus({preventScroll:true})});
function ring(p,col,txt){const C=2*Math.PI*42;p=Math.max(0,Math.min(1,p||0));return `<svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="none" stroke="var(--line)" stroke-width="10"/><circle class="rg" style="--c:${C.toFixed(1)}" cx="50" cy="50" r="42" fill="none" stroke="${col}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C*(1-p)).toFixed(1)}" transform="rotate(-90 50 50)"/><text x="50" y="57" text-anchor="middle" class="rt">${txt}</text></svg>`}
function countUp(root){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;root.querySelectorAll('[data-cu]').forEach(el=>{const v=+el.dataset.cu,dec=+(el.dataset.dec||0),t0=performance.now();const st=n=>{const k=Math.max(0,Math.min(1,(n-t0)/900)),e=1-Math.pow(1-k,3);el.textContent=fmt(v*e,dec);if(k<1)requestAnimationFrame(st)};requestAnimationFrame(st)})}
const cu=(v,d=0)=>`<span data-cu="${v}" data-dec="${d}">${fmt(v,d)}</span>`;
function lineChart(el,pts,opt){
 opt=opt||{};const W=Math.max(240,el.clientWidth||320),H=opt.h||170,L=34,Rr=10,Tp=12,Bt=22;
 if(pts.length<2){el.innerHTML=`<p class="empty">${opt.empty||t('chart_need2')}</p>`;return}
 const xs=pts.map(p=>p.t),ys=pts.map(p=>p.y).concat(opt.target?[opt.target]:[]);
 const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.floor(Math.min(...ys)-1),y1=Math.ceil(Math.max(...ys)+1);
 const sx=t=>L+(W-L-Rr)*(x1===x0?.5:(t-x0)/(x1-x0)),sy=y=>Tp+(H-Tp-Bt)*(1-(y-y0)/(y1-y0||1));
 const d=pts.map((p,i)=>(i?'L':'M')+sx(p.t).toFixed(1)+' '+sy(p.y).toFixed(1)).join('');
 const area=d+`L${sx(pts[pts.length-1].t).toFixed(1)} ${H-Bt}L${sx(pts[0].t).toFixed(1)} ${H-Bt}Z`;
 const gl=[y0,(y0+y1)/2,y1].map(v=>`<line x1="${L}" x2="${W-Rr}" y1="${sy(v)}" y2="${sy(v)}" stroke="var(--line)"/><text x="${L-6}" y="${sy(v)+4}" text-anchor="end">${fmt(v,v%1?1:0)}</text>`).join('');
 const tg=opt.target?`<line x1="${L}" x2="${W-Rr}" y1="${sy(opt.target)}" y2="${sy(opt.target)}" stroke="var(--ok)" stroke-dasharray="5 4" stroke-width="2"/><text x="${W-Rr}" y="${sy(opt.target)-5}" text-anchor="end" style="fill:var(--ok)">${esc(opt.tlabel||t('target'))}</text>`:'';
 const lab=`<text x="${L}" y="${H-5}">${esc(pts[0].l)}</text><text x="${W-Rr}" y="${H-5}" text-anchor="end">${esc(pts[pts.length-1].l)}</text>`;
 el.innerHTML=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${gl}${tg}<path d="${area}" fill="var(--acc)" opacity=".12"/><path d="${d}" fill="none" stroke="var(--acc)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>${pts.map(p=>`<circle cx="${sx(p.t).toFixed(1)}" cy="${sy(p.y).toFixed(1)}" r="3.5" fill="var(--acc)"/>`).join('')}${lab}</svg>`;
}
function bars(el,vals,goal,unit,warnOver){const mx=Math.max(goal||0,...vals.map(v=>v.v),1);
 el.innerHTML=`<div class="vbars">${vals.map(v=>`<div title="${esc(v.l)}: ${fmt(v.v)} ${esc(unit)}"><span class="n">${v.v?fmt(v.v/(v.v>=10000?1000:1),v.v>=10000?1:0)+(v.v>=10000?'k':''):''}</span><em><i style="height:${(v.v/mx*100).toFixed(0)}%;${warnOver&&v.v>goal*1.05?'background:var(--warn)':''}"></i></em><small>${esc(v.s)}</small></div>`).join('')}${goal?`<b class="gl" style="bottom:${(18+90*goal/mx).toFixed(0)}px"></b>`:''}</div>`}

/* ---------- plan helpers ---------- */
function planInfo(){const n=dayDiff(plan.start,today())+1,tot=Math.max(1,num(plan.days)||48);const day=Math.max(0,Math.min(tot,n));
 let done=0,streak=0;for(let k=0;k<tot;k++){if(score(addDays(plan.start,k))>=3)done++}
 for(let k=Math.min(n,tot)-1;k>=0;k--){const d=addDays(plan.start,k);if(score(d)>=3)streak++;else if(d!==today())break}
 return {n,day,tot,done,streak,end:addDays(plan.start,tot-1),before:n<1,after:n>tot}}
function score(d){const l=plan.log[d]||{};return (l.g?1:0)+(l.d?1:0)+(l.w?1:0)+(l.s?1:0)}
const CHK=['g','d','w','s'];
function checksHtml(d){const l=plan.log[d]||{};return `<div class="checks">${CHK.map(k=>`<button type="button" class="tog" data-chk="${k}" data-d="${d}" aria-pressed="${!!l[k]}"><span class="bx"></span>${t('chk_'+k)}</button>`).join('')}</div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-chk]');if(!b)return;const d=b.dataset.d,k=b.dataset.chk;const l=plan.log[d]=plan.log[d]||{};l[k]=!l[k];save();b.setAttribute('aria-pressed',!!l[k]);
 if(!$('#v-plan').hidden){renderPlanTop();renderCal()}if(!$('#v-dashboard').hidden){const c=$('#planCard');if(c)c.outerHTML=planCard(true)}});

/* ---------- daily totals ---------- */
const dayFood=d=>food.filter(x=>x.d===d);
const kcalOn=d=>dayFood(d).reduce((a,x)=>a+x.kcal,0),protOn=d=>dayFood(d).reduce((a,x)=>a+x.p,0);
const carbOn=d=>dayFood(d).reduce((a,x)=>a+(x.c||0),0),fatOn=d=>dayFood(d).reduce((a,x)=>a+(x.fa||0),0);
const fdName=f=>{const ur=f.a.find(x=>/[\u0600-\u06ff]/.test(x));const en=f.a[0];return LANG==='ur'&&ur?ur:en.charAt(0).toUpperCase()+en.slice(1)};
const workMin=d=>cardio.filter(c=>c.d===d).reduce((a,c)=>a+c.min,0)+sessions.filter(s=>s.d===d).reduce((a,s)=>a+(s.min||0),0);
const weightOn=d=>{const w=weights.find(x=>x.d===d);return w?w.kg:null};
function lastDays(n){const out=[];for(let k=n-1;k>=0;k--)out.push(addDays(today(),-k));return out}
const wdShort=d=>parseD(d).toLocaleDateString(DLOC[LANG],{weekday:'short'});
function markDiet(d){const R=RNOW(),k=kcalOn(d);(plan.log[d]=plan.log[d]||{}).d=k>0&&k<=R.goal*1.05?1:0}

/* ---------- dashboard ---------- */
function weekMin(){const from=addDays(today(),-6);let m=0,k=0;for(const c of cardio)if(c.d>=from){m+=c.min;k+=c.kcal||0}for(const s of sessions)if(s.d>=from){m+=s.min||0;k+=s.kcal||0}return {m,k}}
function planCard(noAnim){const pi=planInfo();return `<div class="card" id="planCard" style="--i:6${noAnim?';animation:none':''}"><h2>${t('today_check')} <small>${pi.before?t('plan_not_started'):t('day_x_of',pi.day,pi.tot)}</small></h2>${checksHtml(today())}<p class="mut" style="margin-top:6px">${t('day_done_rule')}</p></div>`}
function renderDash(){
 const kg=curKg(),R=RNOW();const pi=planInfo();renderBodyBar(R);
 $('#dSample').hidden=!isSample;$('#welcome').hidden=!me()||!!GS.get('welcomed',null);
 const a=me();$('#dHello').textContent=a?t('hello',a.name.trim().split(/\s+/)[0]):t('dash_title');
 $('#dDate').textContent=new Date().toLocaleDateString(DLOC[LANG],{weekday:'long',day:'numeric',month:'long'});
 $('#dPill').innerHTML=pi.before?`<b class="n">${-pi.n+1}</b><span>${t('days_to_start')}</span>`:`<b class="n">${pi.day}/${pi.tot}</b><span>${t('n_day_plan',pi.tot)}</span>`;
 const td=today(),wt=water[td]||0,wg=R.waterL*1000,eat=kcalOn(td),pe=protOn(td),st=steps[td]||0;
 const sw=weights.slice().sort((a,b)=>a.d<b.d?-1:1);const ch=sw.length>1?sw[sw.length-1].kg-sw[0].kg:0;
 const wm=weekMin(),ns=nextSplit(),c=CATC[R.cat],bdD=bmiBand(R.bmi);
 const spark=sw.length>1?(()=>{const L=sw.slice(-60),ys=L.map(x=>x.kg).concat(R.tgt?[R.tgt]:[]),mn=Math.floor(Math.min(...ys)-1),mx=Math.ceil(Math.max(...ys)+1),X=i=>(30+i*250/(L.length-1)).toFixed(1),Y=v=>(8+(mx-v)/((mx-mn)||1)*84).toFixed(1);
  return `<svg class="wJour" viewBox="0 0 290 112" role="img" aria-label="${t('w_journey')}"><text x="2" y="12" font-size="9" fill="currentColor" opacity=".6">${mx}</text><text x="2" y="92" font-size="9" fill="currentColor" opacity=".6">${mn}</text>${R.tgt?`<line x1="30" x2="280" y1="${Y(R.tgt)}" y2="${Y(R.tgt)}" stroke="var(--ok)" stroke-dasharray="4 3" stroke-width="1.5"/><text x="280" y="${Y(R.tgt)-3}" text-anchor="end" font-size="9" fill="var(--ok)">${t('target')} ${fmt(R.tgt,1)}</text>`:''}<polyline fill="none" stroke="var(--acc)" stroke-width="2.5" points="${L.map((x,i)=>X(i)+','+Y(x.kg)).join(' ')}"/>${L.map((x,i)=>`<circle cx="${X(i)}" cy="${Y(x.kg)}" r="${L.length>30?3:4.5}" fill="var(--acc)" data-wpt="${x.kg}" style="cursor:pointer"><title>${dLabel(x.d)}: ${fmt(x.kg,1)} kg</title></circle>`).join('')}<text x="30" y="108" font-size="9" fill="currentColor" opacity=".6">${dLabel(L[0].d)}</text><text x="280" y="108" text-anchor="end" font-size="9" fill="currentColor" opacity=".6">${dLabel(L[L.length-1].d)}</text></svg>${GL.ok?`<div class="row"><button class="btn sm" type="button" data-wplay>${t('w_play')}</button><span class="mut" style="font-size:12px">${t('w_tap')}</span></div>`:''}`})():`<p class="mut">${t('spark_empty')}</p>`;
 const vt=tests.filter(x=>x.vo2).slice(-1)[0];
 $('#dashGrid').innerHTML=!R.ok?`<div class="card"><p>${t('bad_profile')} <a href="#calc">${t('nav_calc')}</a></p></div>`:`
 <div class="card" style="--i:0"><h2>BMI <small class="sub">Body mass index</small></h2>${gauge(R.bmi)}<div class="kv" style="justify-content:center"><span class="big">${cu(R.bmi,1)}</span><span class="chip" style="background:${bdD.col}">${bdD.name}</span></div><p class="mut" style="text-align:center">${t('healthy_w')}: <span class="n">${fmt(R.lo,0)}–${fmt(bdD.top*R.h*R.h/1e4,0)}</span> kg · ${t('cut_'+bdD.sd)}</p></div>
 <div class="card" style="--i:1"><h2>${t('today_food')}</h2><div class="row" style="flex-wrap:nowrap">${ring(eat/R.goal,eat>R.goal*1.05?'#e8a317':'#1fa968',fmt(eat))}<div><p>${t('of_goal_kcal',nb(R.goal))}</p><p class="mut">${t('protein')}: ${nb(pe)} / ${R.prot[0]}–${R.prot[1]} g</p><p class="mut">${t('steps')}: ${nb(st)}</p></div></div><button class="btn sm" type="button" data-go="diet">${t('open_diet')}</button></div>
 <div class="card" style="--i:2"><h2>${t('water')}</h2><div class="kv"><span class="mid">${fmt(wt/1000,2)}</span><span class="unit">/ ${fmt(R.waterL,1)} L</span></div>
  <div class="bar" style="margin-top:6px"><i style="width:${Math.min(100,wt/wg*100).toFixed(0)}%;background:var(--sky)"></i></div>
  <div class="row" style="margin-top:8px"><button class="btn sm soft" type="button" data-water="-250" aria-label="${t('glass_less')}">−</button><button class="btn sm" type="button" data-water="250">${t('glass_add')}</button></div></div>
 <div class="card" style="--i:3"><h2>${t('weight')} <small>${sw.length?t('last_entry'):t('profile')}</small></h2><div class="kv"><span class="big">${cu(kg,1)}</span><span class="unit">kg</span>${sw.length>1?`<span class="chip" style="background:${ch<=0?'var(--ok)':'var(--bad)'}">${ch<=0?'':'+'}${fmt(ch,1)} kg</span>`:''}</div>${spark}<p class="mut">${t('target')} ${nb(R.tgt,1)} kg · ${t('left')} ${nb(R.toLose,1)} kg${R.weeks?' · '+t('about_weeks',nb(Math.ceil(R.weeks))):''}</p></div>
 <div class="card" style="--i:4"><h2>${t('n_day_progress',pi.tot)}</h2><div class="row" style="flex-wrap:nowrap">${ring(pi.tot?pi.done/pi.tot:0,'#ff6b1a',pi.done+'/'+pi.tot)}<div><p>${t('days_done')}: ${nb(pi.done)}</p><p>${t('streak')}: ${nb(pi.streak)}</p><p class="mut">${t('ends')}: ${dLabel(pi.end)}</p></div></div></div>
 <div class="card" style="--i:5"><h2>${t('week_workout')}</h2><div class="row" style="flex-wrap:nowrap">${ring(wm.m/150,'#3aa6e6',Math.round(wm.m))}<div><p>${t('min_7d')}</p><p class="mut">${t('about_kcal_burn',nb(wm.k))}</p><p>${t('next_workout')}: <b>${t('split_'+ns)}</b></p></div></div><button class="btn sm" type="button" data-go="plan">${t('start_workout')}</button></div>
 ${planCard()}
 <div class="card" style="--i:7"><h2>${t('cardio_fit')} <small class="sub">VO₂max</small></h2>${vt?`<div class="kv"><span class="big">${cu(vt.vo2,1)}</span><span class="unit">ml/kg/min</span><span class="chip" style="background:${VCOL[vt.cat]}">${t('vc'+vt.cat)}</span></div><p class="mut">${t('test_on',dLabel(vt.d))}</p>`:`<p class="mut">${t('no_test')}</p>`}<button class="btn sm soft" type="button" data-go="calc" data-anchor="fitTest">${t('take_test')}</button></div>
 <div class="card" style="--i:8"><h2>${t('whtr')} <small>${t('belly_fat_sign')}</small></h2>${R.whtr?`<div class="kv"><span class="big">${cu(R.whtr,2)}</span><span class="chip" style="background:${whtrCat(R.whtr)[1]}">${whtrCat(R.whtr)[0]}</span></div><p class="mut">${t('whtr_keep',nb(R.h/2))}</p>`:`<p class="mut">${t('enter_waist')}</p>`}</div>`;
 $('#dashGrid').insertAdjacentHTML('beforeend',remCard());
 countUp($('#dashGrid'));
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-water]');if(!b)return;const d=today();water[d]=Math.max(0,(water[d]||0)+ +b.dataset.water);const R=RNOW();(plan.log[d]=plan.log[d]||{}).w=water[d]>=R.waterL*1000?1:0;save();if(!$('#v-dashboard').hidden)renderDash();if(!$('#v-diet').hidden)renderDiet()});
/* 3D body shape: current weight, goal weight, or a weight picked on the slider (dashboard hero and calculator page) */
const BM={dash:{m:'now',kg:null},calc:{m:'now',kg:null}};
function bodyFor(kg,R,st){const m=R.h/100;let bmi=kg/(m*m);if(R.whtr&&(!st||st.m==='now'))bmi+=Math.max(-2,Math.min(4,(R.whtr-.5)*20));return {bmi,sex:P.sex,age:R.a}}
function renderBodyBar(R,w){w=w||'dash';const C=w==='calc',st=BM[w],el=$(C?'#calcBar':'#bodyBar');if(!el)return;R=R||(C?calc(P):RNOW());if(!R.ok||!GL.ok){el.hidden=true;return}el.hidden=false;
 const now=C?R.w:curKg(),goal=R.tgt||R.hi,lo=Math.max(25,Math.floor(Math.min(now,goal)-5)),hi=Math.ceil(Math.max(now,goal)+10);
 const kg=st.m==='goal'?goal:st.m==='pick'&&st.kg!=null?st.kg:now;const m=R.h/100;
 el.innerHTML=`<span class="lab">${t('body_shape')}</span><div class="seg sm"><button type="button" data-bm="now" aria-pressed="${st.m==='now'}">${t('body_now')} ${fmt(now,1)}</button><button type="button" data-bm="goal" aria-pressed="${st.m==='goal'}">${t('body_goal')} ${fmt(goal,1)}</button></div><input type="range" class="bodyKg" min="${lo}" max="${hi}" step=".5" value="${kg}" aria-label="${t('body_shape')} kg"><span class="n bodyOut">${fmt(kg,1)} kg · BMI ${fmt(kg/(m*m),1)}</span>`;
 if(!$(C?'#v-calc':'#v-dashboard').hidden)setBody(bodyFor(kg,R,st))}
const barOf=el=>el.closest('#calcBar')?'calc':'dash';
document.addEventListener('click',e=>{const b=e.target.closest('[data-bm]');if(!b)return;const w=barOf(b);BM[w].m=b.dataset.bm;BM[w].kg=null;renderBodyBar(null,w)});
document.addEventListener('input',e=>{if(!e.target.classList||!e.target.classList.contains('bodyKg'))return;const w=barOf(e.target),st=BM[w],R=w==='calc'?calc(P):RNOW();st.m='pick';st.kg=+e.target.value;const m=R.h/100,bar=e.target.closest('.bodyBar');bar.querySelector('.bodyOut').textContent=`${fmt(st.kg,1)} kg · BMI ${fmt(st.kg/(m*m),1)}`;bar.querySelectorAll('[data-bm]').forEach(x=>x.setAttribute('aria-pressed','false'));setBody(bodyFor(st.kg,R,st))});
/* weight journey: tap a point, or play from the first weight to now, and the 3D body changes with it */
let wPlayT=null;
let camT;const camSide=ms=>{if(typeof camHold==='undefined')return;camHold=1.05;clearTimeout(camT);if(ms)camT=setTimeout(()=>{camHold=null},ms)};
const wShow=kg=>{BM.dash.m='pick';BM.dash.kg=Math.round(kg*2)/2;renderBodyBar(null,'dash')};
document.addEventListener('click',e=>{const pt=e.target.closest('[data-wpt]');if(pt){wShow(+pt.dataset.wpt);camSide(5000);$('#stageDash')&&$('#stageDash').scrollIntoView({behavior:'smooth',block:'center'});return}
 if(!e.target.closest('[data-wplay]'))return;const sw=weights.slice().sort((a,b)=>a.d<b.d?-1:1);if(sw.length<2)return;clearInterval(wPlayT);
 $('#stageDash')&&$('#stageDash').scrollIntoView({behavior:'smooth',block:'center'});const a=sw[0].kg,b=sw[sw.length-1].kg,t0=performance.now(),dur=3500;camSide(0);
 wPlayT=setInterval(()=>{const k=Math.min(1,(performance.now()-t0)/dur);wShow(a+(b-a)*(k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2));if(k>=1){clearInterval(wPlayT);BM.dash.m='now';BM.dash.kg=null;camSide(2500);setTimeout(()=>renderBodyBar(null,'dash'),1200)}},60)});
/* daily reminders: water, workout, weight. In the Android app they are scheduled with the phone's own
   notifications (they come even when the app is closed). On the website they can only show while a tab is open. */
const REM_DEF={water:{on:false,every:2,from:'09:00',to:'21:00'},work:{on:false,at:'17:00'},weight:{on:false,at:'08:00',weekly:true}};
const remGet=()=>{const r=GS.get('rem',null)||{};return {water:Object.assign({},REM_DEF.water,r.water),work:Object.assign({},REM_DEF.work,r.work),weight:Object.assign({},REM_DEF.weight,r.weight)}};
const NATIVE=()=>window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform()&&Capacitor.Plugins&&Capacitor.Plugins.LocalNotifications;
const hm=s=>{const [h,m]=String(s||'0:0').split(':').map(Number);return [h||0,m||0]};
function remTimes(r){const out=[];if(r.water.on){const [h0,m0]=hm(r.water.from),[h1,m1]=hm(r.water.to);for(let t=h0*60+m0;t<=h1*60+m1;t+=Math.max(1,r.water.every)*60)out.push({k:'water',h:Math.floor(t/60),m:t%60})}
 if(r.work.on){const [h,m]=hm(r.work.at);out.push({k:'work',h,m})}if(r.weight.on){const [h,m]=hm(r.weight.at);out.push({k:'weight',h,m,wd:r.weight.weekly?2:0})}return out}
async function remApply(){const r=remGet(),T=remTimes(r);const LN=NATIVE();
 if(LN){try{const pend=await LN.getPending();const old=(pend.notifications||[]).filter(n=>n.id>=700&&n.id<800).map(n=>({id:n.id}));if(old.length)await LN.cancel({notifications:old});
   if(T.length){const p=await LN.requestPermissions();if(p.display!=='granted')return toast(t('rem_denied'));
    await LN.schedule({notifications:T.map((x,i)=>({id:700+i,title:'SehatFit',body:t('rem_msg_'+x.k),isExactNotification:false,schedule:{on:Object.assign({hour:x.h,minute:x.m},x.wd?{weekday:x.wd}:{}),allowWhileIdle:true}}))})}}catch(e){toast(t('rem_fail'))}return}
 if(T.length&&'Notification' in window&&Notification.permission==='default'){try{await Notification.requestPermission()}catch(e){}}}
/* website: check every minute while open */
setInterval(()=>{const r=remGet(),T=remTimes(r);if(!T.length||NATIVE())return;const n=new Date(),key=today(),done=GS.get('remDone',{});if(done.d!==key){done.d=key;done.s=[]}
 for(const x of T){if(x.wd&&n.getDay()!==1)continue;const id=x.k+x.h+':'+x.m;if(done.s.includes(id))continue;if(n.getHours()*60+n.getMinutes()<x.h*60+x.m)continue;
  if(n.getHours()*60+n.getMinutes()-(x.h*60+x.m)>30){done.s.push(id);continue}done.s.push(id);const msg=t('rem_msg_'+x.k);
  if('Notification' in window&&Notification.permission==='granted'&&navigator.serviceWorker&&navigator.serviceWorker.ready)navigator.serviceWorker.ready.then(g=>g.showNotification('SehatFit',{body:msg,icon:'icon.svg'})).catch(()=>toast(msg));else toast(msg)}
 GS.set('remDone',done)},60000);
function remCard(){const r=remGet(),nat=!!NATIVE();
 const tog=(k,lab)=>`<label class="remRow"><input type="checkbox" data-rem="${k}.on" ${r[k].on?'checked':''}> <span>${lab}</span></label>`;
 return `<div class="card rem" style="--i:9"><h2>${t('rem_h')}</h2>
  ${tog('water',t('rem_water'))}<div class="row remSub"><label>${t('rem_every')} <select data-rem="water.every">${[1,2,3].map(h=>`<option value="${h}" ${r.water.every==h?'selected':''}>${h} h</option>`).join('')}</select></label><label>${t('rem_from')} <input type="time" data-rem="water.from" value="${r.water.from}"></label><label>${t('rem_to')} <input type="time" data-rem="water.to" value="${r.water.to}"></label></div>
  ${tog('work',t('rem_work'))}<div class="row remSub"><label>${t('rem_at')} <input type="time" data-rem="work.at" value="${r.work.at}"></label></div>
  ${tog('weight',t('rem_weight'))}<div class="row remSub"><label>${t('rem_at')} <input type="time" data-rem="weight.at" value="${r.weight.at}"></label><label class="remRow"><input type="checkbox" data-rem="weight.weekly" ${r.weight.weekly?'checked':''}> ${t('rem_weekly')}</label></div>
  <p class="mut" style="font-size:12px">${t(nat?'rem_note_app':'rem_note_web')}</p></div>`}
document.addEventListener('change',e=>{const el=e.target.closest('[data-rem]');if(!el)return;const [k,f]=el.dataset.rem.split('.');const r=remGet();
 r[k][f]=el.type==='checkbox'?el.checked:f==='every'?+el.value:el.value;GS.set('rem',r);remApply();toast(t('saved'))});
setTimeout(()=>{try{remApply()}catch(e){}},1500);
/* watch guide: every watch reaches the app through Android Health Connect; this lists the steps per brand */
const WATCH_STEPS={samsung:['w_s1','w_s2','w_s3','w_app'],wearos:['w_w1','w_w2','w_app'],fitbit:['w_f1','w_f2','w_app'],huawei:['w_h1','w_h2','w_h3','w_app'],xiaomi:['w_x1','w_x2','w_app'],garmin:['w_g1','w_g2','w_app']};
function renderWatch(){const sel=$('#watchSel');if(!sel)return;const k=sel.value||'samsung';$('#watchSteps').innerHTML=WATCH_STEPS[k].map(x=>`<li>${esc(t(x))}</li>`).join('');$('#watchNote').textContent=t(NATIVE()?'w_note_app':'w_note_web')}
document.addEventListener('change',e=>{if(e.target.id==='watchSel'){GS.set('watch',e.target.value);renderWatch()}});
setTimeout(()=>{const s=$('#watchSel');if(s){s.value=GS.get('watch','samsung');renderWatch()}},300);
function onDashNext(){const n=(cur+1)%EXD.length;setEx(n);dashLabel()}
function dashLabel(){const x=exT(EXD[cur]);$('#dEx').innerHTML=esc(x.n)+(LANG==='en'?'':`<small class="exEn"> · ${esc(EXD[cur].en)}</small>`);$('#dEx').title=x.n;$('#dExBtn').dataset.ex=cur}

/* ---------- calculators ---------- */
function bindProfile(){
 const f=$('#pf');
 for(const k of ['age','hcm','ft','inch','kg','waist','neck','hip','target']){const el=$('#p-'+k);el.addEventListener('input',()=>{P[k]=num(el.value);saveP()})}
 for(const k of ['act','goal']){const el=$('#p-'+k);el.addEventListener('change',()=>{P[k]=num(el.value);saveP()})}
 f.querySelectorAll('.seg').forEach(sg=>{const k=sg.dataset.k;sg.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(k==='unit'&&P.unit!==b.dataset.v)syncHeight(b.dataset.v);P[k]=b.dataset.v;saveP()})});
 f.addEventListener('submit',e=>e.preventDefault());
 $('#reSetup').addEventListener('click',()=>wizard(2));
}
function fillProfile(){for(const k of ['age','hcm','ft','inch','kg','waist','neck','hip','target'])$('#p-'+k).value=P[k];$('#p-act').value=String(P.act);$('#p-goal').value=String(P.goal)}
function syncHeight(u){const h=hCm(P);if(u==='cm'){P.hcm=Math.round(h)}else{const inch=h/2.54;P.ft=Math.floor(inch/12);P.inch=Math.round(inch-P.ft*12);if(P.inch===12){P.ft++;P.inch=0}}$('#p-hcm').value=P.hcm;$('#p-ft').value=P.ft;$('#p-inch').value=P.inch}
function saveP(){saveProfile();renderCalc()}
function segSync(){$$('#pf .seg[data-k]').forEach(sg=>sg.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(P[sg.dataset.k])===b.dataset.v)));$$('.u-cm').forEach(e=>e.hidden=P.unit!=='cm');$$('.u-ft').forEach(e=>e.hidden=P.unit==='cm');$$('.fem').forEach(e=>e.hidden=P.sex==='m')}
function renderCalc(){
 segSync();const R=calc(P);const o=$('#calcOut');renderFit();renderBodyBar(R,'calc');
 if(!R.ok){o.innerHTML=`<div class="card"><p>${t('bad_range')}</p></div>`;return}
 const zs=[[.5,.6,'z1','#3aa6e6'],[.6,.7,'z2','#1fa968'],[.7,.8,'z3','#e8a317'],[.8,.9,'z4','#f07a20'],[.9,1,'z5','#e2463c']];
 const sd=cutStd(),bd=bmiBand(R.bmi,sd);const pg=(R.prot[0]+R.prot[1])/2,pkc=pg*4,fk=R.goal*.28,ck=Math.max(0,R.goal-pkc-fk);
 o.innerHTML=`
 <div class="card res bmiCard" id="bmiCard" style="--i:0"><h2>BMI <span class="chip" style="background:${bd.col}">${bd.name}</span></h2>${cutSeg(sd)}${gauge(R.bmi,sd)}<div class="kv" style="justify-content:center"><span class="big">${fmt(R.bmi,1)}</span><span class="unit">kg/m²</span></div>${bandLegend(R.bmi,sd)}${goalBox(R,sd)}<p class="how">${t('bmi_how')} ${t('bmi_kind')}</p></div>
 <div class="card res" style="--i:1"><h2>${t('calories')} <small>BMR · TDEE</small></h2>
  <div class="row"><div><span class="mid">${fmt(R.bmr)}</span><p class="mut">${t('bmr_l')}</p></div><div><span class="mid">${fmt(R.tdee)}</span><p class="mut">${t('tdee_l')}</p></div></div>
  <p>${t('goal_daily')}: <b class="big" style="font-size:30px">${fmt(R.goal)}</b> <span class="unit">kcal</span></p>${R.floored?`<p class="warnBox">${t('floor_note',R.male?'1,500':'1,200')}</p>`:''}<p class="how">${t('kcal_how')}</p></div>
 <div class="card res" style="--i:2"><h2>${t('macros')}</h2><p>${t('protein')}: <b class="mid">${R.prot[0]}–${R.prot[1]}</b> <span class="unit">g/day</span></p>
  <p class="mut">${t('macro_split')}: ${t('protein')} <span class="n">${fmt(pg)} g</span> · ${t('fat')} <span class="n">${fmt(fk/9)} g</span> · ${t('carbs')} <span class="n">${fmt(ck/4)} g</span></p><div class="bar" style="display:flex;height:14px"><i style="width:${(pkc/R.goal*100).toFixed(0)}%;background:var(--acc);border-radius:0"></i><i style="width:${(fk/R.goal*100).toFixed(0)}%;background:var(--warn);border-radius:0"></i><i style="width:${(ck/R.goal*100).toFixed(0)}%;background:var(--sky);border-radius:0"></i></div>
  <p class="mut" style="margin-top:6px">${t('prot_tip')}</p><p class="how">${t('prot_how')}</p></div>
 <div class="card res" style="--i:3"><h2>${t('water')}</h2><div class="kv"><span class="big">${fmt(R.waterL,1)}</span><span class="unit">L</span></div><p>${t('glasses_day',nb(Math.round(R.waterL/.25)))}</p><p class="how">${t('water_how')}</p></div>
 <div class="card res" style="--i:4"><h2>${t('bodyfat')} <small>US Navy</small></h2>${R.bf!=null?`<div class="kv"><span class="big">${fmt(R.bf,1)}%</span><span class="chip" style="background:var(--hero)">${bfCat(R.bf,R.male)}</span></div><p>${t('fat_mass')}: ${nb(R.w*R.bf/100,1)} kg · ${t('lean_mass')}: ${nb(R.w*(1-R.bf/100),1)} kg</p>`:`<p class="mut">${t(R.male?'bf_need_m':'bf_need_f')}</p>`}<p class="how">${t('bf_how')}</p></div>
 <div class="card res" style="--i:5"><h2>${t('ideal_w')}</h2><div class="list"><div class="li"><span class="grow">Devine</span><b class="n">${fmt(R.devine,1)} kg</b></div><div class="li"><span class="grow">Robinson</span><b class="n">${fmt(R.robinson,1)} kg</b></div><div class="li"><span class="grow">${t('healthy_bmi_range')}</span><b class="n">${fmt(R.lo,0)}–${fmt(R.hi,0)} kg</b></div></div><p class="how">${t('ideal_how')}</p></div>
 <div class="card res" id="whtrCard" style="--i:6"><h2>${t('whtr')} <small>${t('whtr_belly')}</small></h2>${R.whtr?`<div class="kv"><span class="big">${fmt(R.whtr,2)}</span><span class="chip" style="background:${whtrCat(R.whtr)[1]}">${whtrCat(R.whtr)[0]}</span></div>${whtrBar(R.whtr)}<p>${t('whtr_keep',nb(R.h/2))} ${R.whtr>=.5?t('whtr_lose',nb(num(P.waist)-R.h/2)):''}</p>`:`<p class="mut">${t('enter_waist')}</p><button class="btn sm soft" type="button" data-focus="p-waist">${t('add_waist')}</button>`}<p class="how">${t('whtr_how')}</p></div>
 <div class="card res" style="--i:7"><h2>${t('w_goal')}</h2><p>${t('to_target',nb(R.tgt,1),nb(R.toLose,1))}${R.weeks?' '+t('about_weeks',nb(Math.ceil(R.weeks))):''}</p>
  <div class="list"><div class="li"><span class="grow">${t('step5')}</span><b class="n">${fmt(R.w*.95,1)} kg</b></div><div class="li"><span class="grow">${t('step10')}</span><b class="n">${fmt(R.w*.9,1)} kg</b></div></div>
  <p class="tip">${t('liver_tip')}</p></div>
 <div class="card res" style="--i:8"><h2>${t('hr_zones')}</h2><p>${t('hr_max')}: ${nb(Math.round(R.hrmax))} bpm</p><div class="zones">${zs.map(z=>`<div><span>${t(z[2])}</span><div class="bar"><i style="width:${z[1]*100}%;background:${z[3]}"></i></div><b class="n">${Math.round(R.hrmax*z[0])}–${Math.round(R.hrmax*z[1])}</b></div>`).join('')}</div><p class="how">${t('hr_how')}</p></div>
 <div class="card res" style="--i:9"><h2>1RM <small>${t('one_rm')}</small></h2><div class="f"><label>${t('weight_kg')}<input type="number" inputmode="decimal" step="any" id="rmW" value="${store.get('rmW',10)}"></label><label>${t('reps')}<input type="number" inputmode="numeric" id="rmR" value="${store.get('rmR',8)}"></label></div><div id="rmOut"></div><p class="how">${t('rm_how')}</p></div>`;
 const rm=()=>{const w=num($('#rmW').value),r=num($('#rmR').value);GS.set(pk('rmW'),w);GS.set(pk('rmR'),r);const one=w*(1+r/30);$('#rmOut').innerHTML=w>0&&r>0?`<p>1RM: <b class="mid">${fmt(one,1)}</b> kg</p><div class="list">${[[.75,10],[.8,8],[.85,6]].map(x=>`<div class="li"><span class="grow">${t('for_n_reps',x[1])}</span><b class="n">${fmt(one*x[0],1)} kg</b></div>`).join('')}</div>`:''};
 $('#rmW').addEventListener('input',rm);$('#rmR').addEventListener('input',rm);rm();
}

/* ---------- cardio fitness test ---------- */
let fitType='cooper';
function vo2Of(x){if(x.type==='cooper')return (x.m-504.9)/44.73;const lb=curKg()*2.20462;return 132.853-.0769*lb-.3877*num(P.age)+6.315*(P.sex==='m'?1:0)-3.2649*x.min-.1565*x.hr}
function rhrCat(h){return h<60?0:h<70?1:h<80?2:3}
function renderFit(){
 const el=$('#fitTest');
 el.innerHTML=`<h2>${t('fit_title')} <small class="sub">Cardio fitness test</small></h2><p class="mut">${t('fit_intro')}</p>
 <div class="seg" style="margin:8px 0">${['cooper','rockport','rhr'].map(k=>`<button type="button" data-ft="${k}" aria-pressed="${k===fitType}">${t('ft_'+k)}</button>`).join('')}</div>
 <p class="tip">${t('ft_'+fitType+'_how')}</p>
 <form id="fitF" class="f" style="margin-top:8px">${fitType==='cooper'?`<label>${t('dist_m12')}<input type="number" inputmode="numeric" id="fM" min="500" max="5000"></label>`:fitType==='rockport'?`<label>${t('walk_min')}<input type="number" inputmode="numeric" id="fMin" min="8" max="40"></label><label>${t('walk_sec')}<input type="number" inputmode="numeric" id="fSec" min="0" max="59" value="0"></label><label>${t('end_hr')}<input type="number" inputmode="numeric" id="fHr" min="60" max="220"></label>`:`<label>${t('rest_hr')}<input type="number" inputmode="numeric" id="fRhr" min="30" max="130"></label>`}
 <button class="btn" type="submit" style="align-self:end">${t('save_result')}</button></form>
 <p class="warnBox">${t('fit_safety')}</p>
 <div class="list">${tests.slice().reverse().slice(0,6).map(x=>`<div class="li"><span class="grow">${dLabel(x.d)} · ${t('ft_'+x.type)}</span>${x.vo2!=null?`<b class="n">${fmt(x.vo2,1)}</b><span class="chip" style="background:${VCOL[x.cat]}">${t('vc'+x.cat)}</span>`:`<b class="n">${x.hr} bpm</b><span class="chip" style="background:${VCOL[[4,2,1,0][x.cat]]}">${t('rh'+x.cat)}</span>`}</div>`).join('')}</div>`;
}
function bindFit(){
 const el=$('#fitTest');
 el.addEventListener('click',e=>{const b=e.target.closest('[data-ft]');if(!b)return;fitType=b.dataset.ft;renderFit()});
 el.addEventListener('submit',e=>{e.preventDefault();const x={d:today(),type:fitType};
  if(fitType==='cooper'){x.m=num($('#fM').value);if(x.m<500||x.m>5000)return toast(t('bad_value'))}
  else if(fitType==='rockport'){x.min=num($('#fMin').value)+num($('#fSec').value)/60;x.hr=num($('#fHr').value);if(x.min<8||x.min>40||x.hr<60||x.hr>220)return toast(t('bad_value'))}
  else{x.hr=num($('#fRhr').value);if(x.hr<30||x.hr>130)return toast(t('bad_value'));x.cat=rhrCat(x.hr);tests.push(x);save();renderFit();return toast(t('saved'))}
  x.vo2=Math.round(Math.max(5,vo2Of(x))*10)/10;x.cat=vo2Cat(x.vo2,P.sex,num(P.age));tests.push(x);save();renderFit();toast(t('vo2_res',fmt(x.vo2,1),t('vc'+x.cat)))});
}

/* ---------- exercise library ---------- */
function exT(d){if(LANG==='ur')return {n:d.ur,mus:d.mus,sets:d.sets,steps:d.steps,bad:d.bad,tip:d.tip};const src=(XL[LANG]||XL.en)[d.id]||XL.en[d.id];const a=src.split('|');return {n:a[0],mus:a[1],sets:a[2],steps:a[3].split('~'),bad:a[4].split('~'),tip:a[5]||''}}
let exCat='all',exSel=0,cueK=-1;
function renderExList(){
 const q=$('#exQ').value.trim().toLowerCase();
 const list=EXD.map((d,i)=>[d,i]).filter(([d])=>{const x=exT(d);return (exCat==='all'||d.cat.includes(exCat))&&(!q||(d.ur+' '+d.en+' '+x.n+' '+x.mus).toLowerCase().includes(q))});
 $('#exList').innerHTML=list.length?list.map(([d,i])=>{const x=exT(d);return `<button type="button" class="exCard" data-ex="${i}" aria-pressed="${i===exSel}"><b>${esc(x.n)}</b><small>${esc(LANG==='en'?x.sets:d.en)}</small></button>`}).join(''):`<p class="empty">${t('no_ex')}</p>`;
}
function renderExInfo(){
 const d=EXD[exSel],x=exT(d);const R=RNOW();
 $('#exTitle').textContent=x.n;cueK=-1;
 const hr=d.cardio&&R.ok?`<p class="tip">${t('zone2_tip',`<b class="n">${Math.round(R.hrmax*.6)}–${Math.round(R.hrmax*.7)}</b>`)}</p>`:'';
 $('#exInfo').innerHTML=`<h2>${esc(x.n)} ${LANG==='en'?'':`<small>${esc(d.en)}</small>`}</h2><p class="mut">${t('muscles')}: ${esc(x.mus)}</p><span class="pill">${esc(x.sets)}</span>
 <h3>${t(d.cardio?'how_tips':'how')}</h3><ol class="steps">${x.steps.map((s,k)=>`<li data-k="${k}">${esc(s)}</li>`).join('')}</ol><h3>${t('mistakes')}</h3><ul class="bad">${x.bad.map(s=>`<li>${esc(s)}</li>`).join('')}</ul>${x.tip?`<p class="tip">${esc(x.tip)}</p>`:''}${hr}`;
}
function cueTick(ph,clock,hold){
 if(mode!=='ex')return;const st=exT(EXD[cur]).steps,n=st.length;const k=hold?Math.floor(clock/4)%n:Math.min(n-1,Math.floor(ph*n));
 if(k===cueK)return;cueK=k;const c=$('#cue');if(c)c.innerHTML=`<b class="n">${k+1}/${n}</b> ${esc(st[k])}`;$$('#exInfo .steps li').forEach(li=>li.classList.toggle('on',+li.dataset.k===k));
}
function selectEx(i,scroll){exSel=i;renderExList();renderExInfo();if(GL.ok&&mode==='ex'){setEx(i);autoRot=false;setRotBtn();setPlayBtn()}if(scroll)$('.exStage').scrollIntoView({behavior:'smooth',block:'start'})}
function setRotBtn(){const b=$('#cRot');if(b)b.setAttribute('aria-pressed',autoRot)}
function setPlayBtn(){$('#cPlay').textContent=(playing?'⏸ ':'▶ ')+t(playing?'pause':'play')}
function renderCats(){$('#exCats').innerHTML=CATS.map(k=>`<button type="button" data-cat="${k}" aria-pressed="${k===exCat}">${t('cat_'+k)}</button>`).join('')}
function bindEx(){
 $('#exCats').addEventListener('click',e=>{const b=e.target.closest('[data-cat]');if(!b)return;exCat=b.dataset.cat;$$('#exCats button').forEach(x=>x.setAttribute('aria-pressed',x===b));if(exCat!=='all'&&!EXD[exSel].cat.includes(exCat)){const f=EXD.findIndex(d=>d.cat.includes(exCat));if(f>=0){selectEx(f,false);return}}renderExList()});
 $('#exQ').addEventListener('input',renderExList);
 $('#exList').addEventListener('click',e=>{const b=e.target.closest('[data-ex]');if(b)selectEx(+b.dataset.ex,innerWidth<900)});
 $('#cPlay').addEventListener('click',()=>{playing=!playing;setPlayBtn()});
 $('#cSlow').addEventListener('click',e=>{speed=speed===1?.45:1;e.currentTarget.setAttribute('aria-pressed',speed<1)});
 $('#cRot').addEventListener('click',()=>{autoRot=!autoRot;setRotBtn()});
 $$('[data-view]').forEach(b=>b.addEventListener('click',()=>{autoRot=false;setRotBtn();if(b.dataset.view==='front'){yaw=0;pitch=.1}else{yaw=Math.PI/2;pitch=.12}}));
}

/* ---------- interval timer ---------- */
const TM2={on:false,ph:'ready',left:0,round:1,iv:null,end:0,sound:true,ac:null,pause:0,lastB:0};
function beep(f,ms){if(TM2.sound){try{TM2.ac=TM2.ac||new (window.AudioContext||window.webkitAudioContext)();const o=TM2.ac.createOscillator(),g=TM2.ac.createGain();o.frequency.value=f;o.connect(g);g.connect(TM2.ac.destination);g.gain.setValueAtTime(.2,TM2.ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,TM2.ac.currentTime+ms/1000);o.start();o.stop(TM2.ac.currentTime+ms/1000)}catch(e){}}try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}}
const tCfg=()=>({w:Math.max(5,num($('#tWork').value)),r:Math.max(0,num($('#tRest').value)),n:Math.max(1,Math.round(num($('#tRounds').value)))});
function tDraw(){const c=tCfg();const tot=TM2.ph==='rest'?c.r:c.w;const left=TM2.ph==='ready'?c.w:TM2.ph==='done'?0:TM2.left;const L=Math.ceil(left);
 $('#tTime').textContent=pad(Math.floor(L/60))+':'+pad(L%60);$('#tPh').textContent=t('tm_'+TM2.ph);$('#tPh').dataset.ph=TM2.ph;
 $('#tRd').textContent=Math.min(TM2.round,c.n)+' / '+c.n;$('#tBar').style.width=(TM2.ph==='ready'?0:TM2.ph==='done'?100:(1-left/(tot||1))*100).toFixed(1)+'%';
 $('#tGo').textContent=t(TM2.on?'pause':TM2.ph==='ready'||TM2.ph==='done'?'start':'resume');$('#tSound').textContent=t(TM2.sound?'sound_on':'sound_off')}
function tTick(){const c=tCfg();TM2.left=Math.max(0,(TM2.end-Date.now())/1000);
 if(TM2.left<=3.05&&TM2.left>0&&Math.ceil(TM2.left)!==TM2.lastB){TM2.lastB=Math.ceil(TM2.left);beep(660,90)}
 if(TM2.left<=0){if(TM2.ph==='work'){if(TM2.round>=c.n){TM2.ph='done';tStop();beep(990,600);toast(t('tm_done'));tDraw();return}if(c.r>0){TM2.ph='rest';TM2.end=Date.now()+c.r*1000;beep(440,300)}else{TM2.round++;TM2.end=Date.now()+c.w*1000;beep(880,300)}}
  else if(TM2.ph==='rest'){TM2.round++;TM2.ph='work';TM2.end=Date.now()+c.w*1000;beep(880,300)}TM2.left=Math.max(0,(TM2.end-Date.now())/1000)}
 tDraw()}
function tStop(){TM2.on=false;clearInterval(TM2.iv)}
function bindTimer(){
 $('#tGo').addEventListener('click',()=>{const c=tCfg();if(TM2.on){tStop();TM2.pause=TM2.end-Date.now();tDraw();return}
  if(TM2.ph==='ready'||TM2.ph==='done'){TM2.ph='work';TM2.round=1;TM2.end=Date.now()+c.w*1000;beep(880,300)}else TM2.end=Date.now()+TM2.pause;
  TM2.on=true;TM2.iv=setInterval(tTick,200);tTick()});
 $('#tReset').addEventListener('click',()=>{tStop();TM2.ph='ready';TM2.round=1;tDraw()});
 $('#tSound').addEventListener('click',()=>{TM2.sound=!TM2.sound;$('#tSound').setAttribute('aria-pressed',TM2.sound);tDraw()});
 for(const id of ['#tWork','#tRest','#tRounds'])$(id).addEventListener('input',()=>{if(!TM2.on&&(TM2.ph==='ready'||TM2.ph==='done'))tDraw()});
 tDraw();
}

/* ---------- smart planner ---------- */
let split=null;
function nextSplit(){const s=sessions.slice().sort((a,b)=>a.d<b.d?-1:1);if(!s.length)return 'A';const l=s[s.length-1].split;return {A:'B',B:'C',C:'A'}[l]||'A'}
function history(id){const out=[];for(const s of sessions.slice().sort((a,b)=>a.d<b.d?1:-1))for(const it of s.items)if(it.id===id)out.push(it);return out}
const UL=u=>t(u==='s'?'u_sec':u==='min'?'u_min':'reps');
function suggest(c){
 const h=history(c.id),last=h[0];
 if(!last)return {sets:c.s,reps:c.lo,kg:c.k0||0,why:t('sg_first')};
 if(c.u==='kg'){
  if(last.reps>=c.hi)return {sets:c.s,reps:c.lo,kg:r05(last.kg+c.inc),why:t('sg_up_w',c.hi,c.inc)};
  if(last.reps<c.lo){if(h[1]&&h[1].reps<c.lo&&h[1].kg===last.kg)return {sets:c.s,reps:c.lo,kg:r05(last.kg*.9),why:t('sg_down')};return {sets:c.s,reps:c.lo,kg:last.kg,why:t('sg_retry')}}
  return {sets:c.s,reps:Math.min(c.hi,last.reps+1),kg:last.kg,why:t('sg_plus1')}}
 if(last.reps>=c.hi){if((last.sets||c.s)<4&&c.u!=='min')return {sets:(last.sets||c.s)+1,reps:c.lo,kg:0,why:t('sg_add_set')};return {sets:last.sets||c.s,reps:c.hi,kg:0,why:t('sg_harder')}}
 return {sets:last.sets||c.s,reps:Math.min(c.hi,last.reps+c.inc),kg:0,why:t('sg_more',last.reps,UL(c.u),c.inc)};
}
function renderPlanner(){
 if(!split)split=nextSplit();
 $('#splitSeg').innerHTML=Object.keys(SPLITS).map(k=>`<button type="button" data-split="${k}" aria-pressed="${k===split}">${t('split_'+k)}${k===nextSplit()?' ★':''}</button>`).join('');
 $('#planList').innerHTML=SPLITS[split].items.map((c,j)=>{const d=EXD[EXI[c.id]],g=suggest(c);
  return `<div class="plx" data-j="${j}"><div class="hd"><b>${esc(exT(d).n)}</b><button type="button" class="btn sm soft" data-open="${EXI[c.id]}">${t('view3d')}</button></div>
  <span class="sg">${c.u==='min'?g.reps+' min':g.sets+' × '+g.reps+(c.u==='s'?' s':'')+(c.u==='kg'?' @ '+fmt(g.kg,1)+' kg':'')}</span><span class="why">${g.why}</span>
  <div class="in3"><label>${t('sets')}<input type="number" inputmode="numeric" data-f="sets" value="${g.sets}"></label><label>${c.u==='min'?t('u_min'):t('per_set',UL(c.u))}<input type="number" inputmode="numeric" data-f="reps" value="${g.reps}"></label>${c.u==='kg'?`<label>${t('weight_kg')}<input type="number" inputmode="decimal" step="any" data-f="kg" value="${g.kg}"></label>`:'<span></span>'}</div></div>`}).join('');
}
function bindPlanner(){
 $('#splitSeg').addEventListener('click',e=>{const b=e.target.closest('[data-split]');if(!b)return;split=b.dataset.split;renderPlanner()});
 $('#planList').addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(b){exSel=+b.dataset.open;location.hash='exercises'}});
 $('#sessSave').addEventListener('click',()=>{
  const items=$$('#planList .plx').map(x=>{const c=SPLITS[split].items[+x.dataset.j];const g=f=>{const i=x.querySelector(`[data-f="${f}"]`);return i?num(i.value):0};return {id:c.id,u:c.u,sets:g('sets'),reps:g('reps'),kg:g('kg')}}).filter(i=>i.sets>0&&i.reps>0);
  if(!items.length){toast(t('need_one'));return}
  const min=num($('#sessMin').value)||45,kcal=Math.round(5*curKg()*min/60);
  sessions.push({d:today(),split,items,min,kcal});(plan.log[today()]=plan.log[today()]||{}).g=1;save();split=null;renderPlanner();renderPlanTop();renderCal();toast(t('sess_saved'));
 });
}

/* ---------- day tracker ---------- */
let selDay=null;
function renderPlanTop(){const pi=planInfo();$('#planTop').innerHTML=[
 [pi.before?t('not_started'):pi.day+' / '+pi.tot,t('today_day')],[pi.done,t('days_done')],[pi.streak,t('streak')],[dLabel(pi.end),t('ends')]
].map((x,i)=>`<div class="card" style="--i:${i};background:var(--bg)"><div class="mid">${x[0]}</div><p class="mut">${x[1]}</p></div>`).join('')}
function renderCal(){
 const tot=Math.max(1,Math.min(365,num(plan.days)||48)),td=today();if(!selDay)selDay=td;
 let h='';const off=(parseD(plan.start).getDay()+6)%7;
 for(let k=0;k<7;k++){const d=new Date(2024,0,1+k);h+=`<span class="mut" style="text-align:center;font-size:11px">${d.toLocaleDateString(DLOC[LANG],{weekday:'short'})}</span>`}
 for(let k=0;k<off;k++)h+='<span></span>';
 for(let k=0;k<tot;k++){const d=addDays(plan.start,k),s=score(d);h+=`<button type="button" data-day="${d}" class="${d===td?'today ':''}${d===selDay?'sel ':''}${d>td?'fut':''}" aria-label="${t('day_n_score',k+1,s)}"><i style="height:${s*25}%"></i><span>${k+1}<br><small style="font-size:9px">${parseD(d).getDate()}/${parseD(d).getMonth()+1}</small></span></button>`}
 $('#cal').innerHTML=h;
 $('#dayBox').innerHTML=`<h3>${dLabel(selDay)}${selDay===td?' ('+t('today')+')':''}</h3>${selDay>td?`<p class="mut">${t('future_day')}</p>`:checksHtml(selDay)}`;
}
function bindPlan(){
 $('#ps').addEventListener('change',e=>{if(e.target.value){plan.start=e.target.value;save();renderPlanTop();renderCal()}});
 $('#pd').addEventListener('input',e=>{const v=Math.round(num(e.target.value));if(v>=7&&v<=365){plan.days=v;save();renderPlanTop();renderCal()}});
 $('#cal').addEventListener('click',e=>{const b=e.target.closest('[data-day]');if(!b)return;selDay=b.dataset.day;renderCal()});
}

/* ---------- diet ---------- */
const MEALK=['b','l','s','n'];
const fName=f=>t('f_'+f);
const MEALI={b:'🌅',l:'🍛',s:'🍎',n:'🌙'};const fIco=f=>FOODI[f]||'🍽️';
function mealPlan(goal){return MEALK.map(m=>{const M=MEALS[m];const tk=goal*M.sh;const oi=(P.mo||{})[m]||0;const opt=M.opt[oi];const base=opt.reduce((a,[f,q])=>a+FOOD[f][0]*q,0);const k=Math.max(.5,Math.min(2.5,tk/base));
 const items=opt.map(([f,q])=>{const qq=Math.max(.5,r05(q*k));return {f,q:qq,kcal:Math.round(FOOD[f][0]*qq),p:Math.round(FOOD[f][1]*qq*10)/10}});
 return {m,oi,tk,items,kcal:items.reduce((a,x)=>a+x.kcal,0),p:items.reduce((a,x)=>a+x.p,0)}})}
function renderDiet(){
 const R=RNOW(),d=today();if(!R.ok){$('#dietPlan').innerHTML=`<p>${t('bad_profile')}</p>`;return}
 const mp=mealPlan(R.goal);const tot=mp.reduce((a,x)=>a+x.kcal,0),tp=mp.reduce((a,x)=>a+x.p,0);
 $('#dietHead').innerHTML=`<div class="kv"><span class="big">${fmt(R.goal)}</span><span class="unit">kcal</span><span class="chip" style="background:var(--hero)">${t('protein')} ${R.prot[0]}–${R.prot[1]} g</span></div><p class="mut">${t('diet_sum',nb(tot),nb(tp))}</p>`;
 $('#dietPlan').innerHTML=mp.map(x=>{const eaten=dayFood(d).filter(f=>f.m===x.m).reduce((a,f)=>a+f.kcal,0);const pp=Math.min(100,Math.round(x.p*4/(x.kcal||1)*100)),ep=Math.min(100,Math.round(eaten/(x.kcal||1)*100));return `<div class="meal"><div class="hd"><b><span class="mi" aria-hidden="true">${MEALI[x.m]}</span> ${t('meal_'+x.m)}</b><span class="n mut">${fmt(x.kcal)} kcal · ${fmt(x.p)} g ${t('protein')}</span></div>
  <div class="mbar" title="${t('protein')} ${pp}%"><i style="width:${pp}%"></i></div>
  <div class="seg sm" data-meal="${x.m}">${[0,1].map(i=>`<button type="button" data-mo="${i}" aria-pressed="${i===x.oi}">${t('option')} ${i+1}</button>`).join('')}</div>
  <ul class="ftiles">${x.items.map(it=>`<li><span class="fi" aria-hidden="true">${fIco(it.f)}</span><span class="fn">${fName(it.f)}</span><span class="n fq">× ${fmt(it.q,1)}</span><span class="n mut fk">${it.kcal} kcal · ${fmt(it.p,1)} g</span></li>`).join('')}</ul>
  <div class="bar" style="height:6px"><i style="width:${ep}%;background:${ep>105?'var(--warn)':'var(--ok)'}"></i></div>
  <div class="row"><span class="mut">${t('eaten')}: ${nb(eaten)} kcal</span><button type="button" class="btn sm" data-ate="${x.m}">${t('ate_this')}</button></div></div>`}).join('');
 const eat=kcalOn(d),pe=protOn(d);
 $('#dietToday').innerHTML=`<div class="row" style="flex-wrap:nowrap">${ring(eat/R.goal,eat>R.goal*1.05?'#e8a317':'#1fa968',fmt(eat))}<div><p>${t('of_goal_kcal',nb(R.goal))}</p><p class="mut">${t('left_kcal',nb(Math.max(0,R.goal-eat)))}</p><p class="mut">${t('protein')}: ${nb(pe)} / ${R.prot[0]} g</p><p class="mut">${t('water')}: ${nb((water[d]||0)/1000,2)} / ${fmt(R.waterL,1)} L</p></div></div>
  <p class="mut">${t('macros_line',nb(carbOn(d)),nb(fatOn(d)))}</p>${eat&&R.tdee?`<p class="${R.tdee-eat>=0?'okTxt':'warnTxt'}">${t(R.tdee-eat>=0?'deficit_line':'over_line',nb(R.tdee),nb(Math.abs(Math.round(R.tdee-eat))))}</p>`:''}<p class="mut" style="font-size:12px">${t('est_note')}</p>`;
 $('#stepsIn').value=steps[d]||'';
 const fl=dayFood(d);$('#foodList').innerHTML=fl.length?fl.map(x=>`<div class="li"><span class="grow">${x.f?fIco(x.f)+' ':''}${t('meal_'+x.m)} · ${esc(x.f?fName(x.f):x.n)}${x.f?' × '+fmt(x.q,1):''}</span><span class="n">${x.kcal} kcal · ${fmt(x.p,1)} g P${x.c!=null?' · '+fmt(x.c)+' g C · '+fmt(x.fa||0)+' g F':''}</span><button type="button" data-delf="${food.indexOf(x)}" aria-label="${t('delete')}">×</button></div>`).join(''):`<p class="empty">${t('no_food')}</p>`;
 renderRecord();
}
function renderRecord(){
 const R=RNOW(),days=lastDays(7);
 bars($('#kBars'),days.map(d=>({v:kcalOn(d),l:dLabel(d),s:wdShort(d)})),Math.round(R.goal),'kcal',true);
 bars($('#sBars'),days.map(d=>({v:steps[d]||0,l:dLabel(d),s:wdShort(d)})),8000,t('steps'));
 const rows=lastDays(14).reverse();
 $('#recTable').innerHTML=`<table><thead><tr><th>${t('date')}</th><th>kcal</th><th>${t('protein')}</th><th>${t('water')}</th><th>${t('steps')}</th><th>${t('workout')}</th><th>${t('weight')}</th></tr></thead><tbody>${rows.map(d=>{const k=kcalOn(d),w=weightOn(d),wm=workMin(d);return `<tr><td>${dLabel(d)}</td><td class="n" style="color:${k>R.goal*1.05?'var(--warn)':k?'var(--ok)':'inherit'}">${k?fmt(k):'–'}</td><td class="n">${k?fmt(protOn(d))+' g':'–'}</td><td class="n">${water[d]?fmt(water[d]/1000,1)+' L':'–'}</td><td class="n">${steps[d]?fmt(steps[d]):'–'}</td><td class="n">${wm?wm+' min':'–'}</td><td class="n">${w?fmt(w,1):'–'}</td></tr>`}).join('')}</tbody></table>`;
}
function bindDiet(){
 $('#fFood').innerHTML=Object.keys(FOOD).map(f=>`<option value="${f}"></option>`).join('')+'<option value=""></option>';
 const sync=()=>{const f=$('#fFood').value;$$('.fCustom').forEach(x=>x.hidden=!!f);$('#fQtyL').hidden=!f;if(f){const q=num($('#fQty').value)||1;$('#fKcal').value=Math.round(FOOD[f][0]*q);$('#fProt').value=Math.round(FOOD[f][1]*q*10)/10}};
 $('#fFood').addEventListener('change',sync);$('#fQty').addEventListener('input',sync);sync();
 let FT=null;
 const ftShow=()=>{const o=$('#fTxtOut');if(!FT){o.innerHTML='';return}
  o.innerHTML=(FT.items.length?`<div class="tbl"><table><thead><tr><th>${t('food')}</th><th>kcal</th><th>P</th><th>C</th><th>F</th></tr></thead><tbody>${FT.items.map(it=>`<tr><td>${esc(fdName(it.food))} × ${fmt(it.qty,1)}</td><td class="n">${fmt(it.v[0])}</td><td class="n">${fmt(it.v[1])}</td><td class="n">${fmt(it.v[2])}</td><td class="n">${fmt(it.v[3])}</td></tr>`).join('')}<tr><th>${t('total')}</th><th class="n">${fmt(FT.tot[0])}</th><th class="n">${fmt(FT.tot[1])}</th><th class="n">${fmt(FT.tot[2])}</th><th class="n">${fmt(FT.tot[3])}</th></tr></tbody></table></div>`:'')
   +(FT.unknown.length?`<p class="warnTxt">${t('food_unknown',esc(FT.unknown.join(', ')))}</p>`:'')
   +(FT.items.length?`<div class="row" style="margin-top:6px"><button class="btn" type="button" id="fTxtAdd">${t('add_all')}</button></div>`:'')};
 $('#fTxtGo').addEventListener('click',()=>{FT=foodParse($('#fTxt').value);if(!FT.items.length&&!FT.unknown.length){FT=null;toast(t('food_text_ph'))}ftShow()});
 $('#fTxtOut').addEventListener('click',e=>{if(!e.target.closest('#fTxtAdd')||!FT)return;const d=today(),m=$('#fTxtMeal').value;
  for(const it of FT.items){if(it.food.water){water[d]=(water[d]||0)+Math.round(it.water);continue}food.push({d,m,f:'',n:fdName(it.food)+' × '+fmt(it.qty,1),q:0,kcal:Math.round(it.v[0]),p:Math.round(it.v[1]*10)/10,c:Math.round(it.v[2]),fa:Math.round(it.v[3])})}
  markDiet(d);save();FT=null;$('#fTxt').value='';ftShow();renderDiet();toast(t('saved'))});
 $('#ff').addEventListener('submit',e=>{e.preventDefault();const f=$('#fFood').value,kc=num($('#fKcal').value);if(kc<=0||kc>5000)return toast(t('bad_value'));const d=today();
  food.push({d,m:$('#fMeal').value,f,n:f?'':($('#fName').value.trim().slice(0,60)||t('food')),q:f?num($('#fQty').value)||1:0,kcal:Math.round(kc),p:Math.round(num($('#fProt').value)*10)/10});markDiet(d);save();$('#fName').value='';renderDiet();toast(t('saved'))});
 $('#dietPlan').addEventListener('click',e=>{const mo=e.target.closest('[data-mo]');if(mo){const m=mo.parentElement.dataset.meal;P.mo=Object.assign({},P.mo,{[m]:+mo.dataset.mo});saveProfile();renderDiet();return}
  const a=e.target.closest('[data-ate]');if(a){const d=today();const x=mealPlan(RNOW().goal).find(z=>z.m===a.dataset.ate);for(const it of x.items)food.push({d,m:x.m,f:it.f,n:'',q:it.q,kcal:it.kcal,p:it.p});markDiet(d);save();renderDiet();toast(t('meal_logged'))}});
 $('#stepsIn').addEventListener('change',e=>{const v=Math.round(num(e.target.value));if(v<0||v>100000)return toast(t('bad_value'));steps[today()]=v;save();renderRecord();toast(t('saved'))});
 document.addEventListener('click',e=>{const a=e.target.closest('[data-delf]');if(!a)return;const x=food[+a.dataset.delf];food.splice(+a.dataset.delf,1);if(x)markDiet(x.d);save();renderDiet()});
}

/* ---------- logs ---------- */
function drawW(){const sw=weights.slice().sort((a,b)=>a.d<b.d?-1:1);lineChart($('#wChart'),sw.map(x=>({t:parseD(x.d).getTime(),y:x.kg,l:dLabel(x.d)})),{target:num(P.target)||null})}
function renderW(){drawW();const sw=weights.map((x,i)=>[x,i]).sort((a,b)=>a[0].d<b[0].d?1:-1);
 $('#wList').innerHTML=sw.length?sw.slice(0,12).map(([x,i])=>`<div class="li"><span class="grow">${dLabel(x.d)}</span><b class="n">${fmt(x.kg,1)} kg</b><button type="button" data-delw="${i}" aria-label="${t('delete')}">×</button></div>`).join(''):`<p class="empty">${t('no_weight')}</p>`}
function drawM(){const sm=waistLog.slice().sort((a,b)=>a.d<b.d?-1:1);const R=RNOW();lineChart($('#mChart'),sm.map(x=>({t:parseD(x.d).getTime(),y:x.cm,l:dLabel(x.d)})),{h:150,target:R.ok?Math.round(R.h/2):null,tlabel:t('target')})}
function renderM(){drawM();const sm=waistLog.map((x,i)=>[x,i]).sort((a,b)=>a[0].d<b[0].d?1:-1);
 $('#mList').innerHTML=sm.length?sm.slice(0,8).map(([x,i])=>`<div class="li"><span class="grow">${dLabel(x.d)}</span><b class="n">${fmt(x.cm,1)} cm</b><button type="button" data-delm="${i}" aria-label="${t('delete')}">×</button></div>`).join(''):`<p class="empty">${t('no_waist')}</p>`}
function cKcal(c){let met=MET[c.t];const sp=c.km&&c.min?c.km/(c.min/60):0;if(c.t==='walk'&&sp)met=sp<4.8?3.3:sp<5.6?3.8:sp<6.4?4.3:5.0;if(c.t==='run'&&sp)met=Math.max(6,.98*sp+.5);return Math.round(met*curKg()*c.min/60)}
function pace(c){return c.km>0?c.min/c.km:null}
const fmtPace=p=>{let m=Math.floor(p),s=Math.round((p-m)*60);if(s===60){m++;s=0}return m+':'+pad(s)};
function drawC(){const rw=cardio.filter(c=>(c.t==='run'||c.t==='walk')&&c.km>0).sort((a,b)=>a.d<b.d?-1:1);
 lineChart($('#cChart'),rw.map(c=>({t:parseD(c.d).getTime(),y:Math.round(pace(c)*10)/10,l:dLabel(c.d)})),{h:150,empty:t('pace_need2')})}
function renderC(){
 const wk=[];for(let k=5;k>=0;k--){const end=addDays(today(),-7*k),st=addDays(end,-6);let km=0;for(const c of cardio)if(c.d>=st&&c.d<=end)km+=c.km||0;wk.push({l:dLabel(st),km})}
 const mx=Math.max(1,...wk.map(w=>w.km));
 $('#cBars').innerHTML=wk.map(w=>`<div><span class="mut">${w.l}</span><div class="bar"><i style="width:${(w.km/mx*100).toFixed(0)}%"></i></div><b class="n">${fmt(w.km,1)}</b></div>`).join('');
 drawC();
 const cs=cardio.map((c,i)=>[c,i]).sort((a,b)=>a[0].d<b[0].d?1:-1);
 $('#cList').innerHTML=cs.length?cs.slice(0,12).map(([c,i])=>{const p=pace(c);return `<div class="li"><span class="grow">${dLabel(c.d)} · ${t('ct_'+c.t)}</span><span class="n">${c.km?fmt(c.km,2)+' km · ':''}${fmt(c.min)} min${p?' · '+fmtPace(p)+'/km':''} · ${c.kcal} kcal</span><button type="button" data-delc="${i}" aria-label="${t('delete')}">×</button></div>`}).join(''):`<p class="empty">${t('no_cardio')}</p>`;
}
function cPreview(){const c={t:$('#ct').value,km:num($('#ck').value),min:num($('#cm').value)};if(!c.min){$('#cPrev').textContent='';return}const p=pace(c);$('#cPrev').innerHTML=(p?`${t('pace')} <b class="n">${fmtPace(p)}</b> min/km · <b class="n">${fmt(c.km/(c.min/60),1)}</b> km/h · `:'')+t('about_kcal',nb(cKcal(c)))}
function renderS(){
 const ss=sessions.map((s,i)=>[s,i]).sort((a,b)=>a[0].d<b[0].d?1:-1);
 const from=addDays(today(),-27),n=sessions.filter(s=>s.d>=from).length;
 const vol=s=>s.items.reduce((a,it)=>a+(it.u==='kg'?it.sets*it.reps*it.kg:0),0);
 $('#sStats').innerHTML=`<p>${t('sess_4w',nb(n))}</p>`;
 $('#sList').innerHTML=ss.length?ss.slice(0,10).map(([s,i])=>`<div class="li"><span class="grow">${dLabel(s.d)} · ${SPLITS[s.split]?t('split_'+s.split):''}</span><span class="n">${s.items.length} ex · ${fmt(vol(s))} kg vol · ${s.min} min</span><button type="button" data-dels="${i}" aria-label="${t('delete')}">×</button></div>`).join(''):`<p class="empty">${t('no_sess')}</p>`;
}
function csvRows(){const R=RNOW();const all=new Set([...food.map(x=>x.d),...Object.keys(steps),...Object.keys(water),...weights.map(x=>x.d),...cardio.map(x=>x.d),...sessions.map(x=>x.d),...waistLog.map(x=>x.d)]);
 const rows=[['date','kcal_eaten','kcal_goal','protein_g','water_l','steps','workout_min','weight_kg','waist_cm','checks_done']];
 for(const d of [...all].sort()){const w=weightOn(d),m=waistLog.find(x=>x.d===d);rows.push([d,kcalOn(d),Math.round(R.goal),Math.round(protOn(d)*10)/10,water[d]?water[d]/1000:'',steps[d]||'',workMin(d)||'',w||'',m?m.cm:'',score(d)])}return rows}
const toCSV=rows=>rows.map(r=>r.map(v=>{v=String(v==null?'':v);return /[",\n\t]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(',')).join('\n');
let DLNS=null;try{if(inIframe()&&window.claude&&typeof window.claude.use==='function')window.claude.use('downloads').then(n=>{DLNS=n}).catch(()=>{})}catch(e){}
function download(name,text,type){$('#bTxt').value=text;if(inIframe()){if(DLNS){DLNS.save({filename:name,data:text}).then(()=>toast(t('dl_start'))).catch(e=>{if(!e||e.code!=='declined')toast(t('no_dl_preview'))})}else toast(t('no_dl_preview'));return}try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.appendChild(a);a.click();a.remove();toast(t('dl_start'))}catch(err){toast(t('dl_fail'))}}
function bindLog(){
 $('#wf').addEventListener('submit',e=>{e.preventDefault();const kg=num($('#wk').value),d=$('#wd').value||today();if(kg<25||kg>350){toast(t('bad_value'));return}
  const ex=weights.findIndex(w=>w.d===d);if(ex>=0)weights[ex].kg=kg;else weights.push({d,kg});P.kg=kg;saveProfile();save();$('#wk').value='';renderW();BM.dash.m='now';renderBodyBar();toast(t('saved'))});
 $('#mf').addEventListener('submit',e=>{e.preventDefault();const cm=num($('#mw').value),d=$('#md').value||today();if(cm<40||cm>200){toast(t('bad_value'));return}
  const ex=waistLog.findIndex(w=>w.d===d);if(ex>=0)waistLog[ex].cm=cm;else waistLog.push({d,cm});P.waist=cm;saveProfile();save();$('#mw').value='';renderM();toast(t('saved'))});
 $('#cf').addEventListener('submit',e=>{e.preventDefault();const c={d:$('#cd').value||today(),t:$('#ct').value,km:num($('#ck').value),min:num($('#cm').value)};if(c.min<=0||c.min>600){toast(t('bad_value'));return}
  c.kcal=cKcal(c);cardio.push(c);(plan.log[c.d]=plan.log[c.d]||{}).g=1;save();$('#ck').value='';$('#cm').value='';cPreview();renderC();toast(t('saved'))});
 for(const id of ['#ct','#ck','#cm'])$(id).addEventListener('input',cPreview);
 document.addEventListener('click',e=>{const a=e.target.closest('[data-delw],[data-delc],[data-dels],[data-delm]');if(!a)return;
  if(a.dataset.delw!=null){weights.splice(+a.dataset.delw,1);save();renderW()}if(a.dataset.delc!=null){cardio.splice(+a.dataset.delc,1);save();renderC()}if(a.dataset.dels!=null){sessions.splice(+a.dataset.dels,1);save();renderS()}if(a.dataset.delm!=null){waistLog.splice(+a.dataset.delm,1);save();renderM()}});
 $('#bCopy').addEventListener('click',async()=>{const x=JSON.stringify(dump());$('#bTxt').value=x;try{await navigator.clipboard.writeText(x);toast(t('copied'))}catch(err){$('#bTxt').select();toast(t('copy_below'))}});
 $('#bDown').addEventListener('click',()=>download('sehatfit-backup-'+today()+'.json',JSON.stringify(dump()),'application/json'));
 $('#bCsv').addEventListener('click',()=>download('sehatfit-record-'+today()+'.csv',toCSV(csvRows()),'text/csv'));
 $('#bImp').addEventListener('click',()=>{try{const o=JSON.parse($('#bTxt').value);if(o.app!=='SehatFit3D')throw 0;if(o.v>=2){for(const k of DATAK)if(o[k]!=null)GS.set(pk(k),o[k])}else{GS.set(pk('profile'),o.profile);for(const k of ['weights','cardio','sessions','water','plan'])if(o[k]!=null)GS.set(pk(k),o[k])}
  loadState();fillProfile();$('#ps').value=plan.start;$('#pd').value=plan.days;queueSync();toast(t('restored'));go(cur0())}catch(err){toast(t('bad_backup'))}});
}

/* ---------- overlay: account, login, wizard ---------- */
function openOv(html,cls){const o=$('#ov');o.innerHTML=`<div class="ovIn ${cls||''}" role="dialog" aria-modal="true">${html}</div>`;o.hidden=false;document.body.classList.add('lock');const f=o.querySelector('input,select');if(f)try{f.focus({preventScroll:true})}catch(e){}}
function closeOv(){$('#ov').hidden=true;$('#ov').innerHTML='';document.body.classList.remove('lock')}
function updateAcctBtn(){const a=me();const b=$('#acct');b.textContent=a?(a.name||'?').trim().split(/\s+/).map(w=>w[0]||'').slice(0,2).join('').toUpperCase():'';b.classList.toggle('anon',!a);b.setAttribute('aria-label',a?t('account')+': '+a.name:t('login'))}
const pwField=()=>online()?`<label>${t('password')}<input type="password" id="aPw" autocomplete="current-password" minlength="6" required></label>`:'';
function acctPanel(){
 const a=me();if(!a)return loginPanel();
 const others=accounts.filter(x=>x.id!==a.id);
 openOv(`<button type="button" class="x" data-close aria-label="${t('close')}">×</button><h2>${t('account')}</h2>
 <form id="aEdit" class="f1"><label>${t('name')}<input id="aName" value="${esc(a.name)}" autocomplete="name" maxlength="60" required></label><label>${t('email')}<input type="email" id="aEmail" value="${esc(a.email)}" autocomplete="email" maxlength="120" required ${online()?'readonly':''}></label><label class="chk"><input type="checkbox" id="aMail" ${P.emailOk!==false?'checked':''}><span>${t('email_ok_lab')}</span></label><button class="btn" type="submit">${t('save')}</button></form>
 <p class="mut">${t(online()?'store_online':'store_local')}</p>
 ${others.length&&!online()?`<h3>${t('other_profiles')}</h3><div class="list">${others.map(x=>`<button type="button" class="li pick" data-use="${x.id}"><span class="grow">${esc(x.name)}</span><span class="mut">${esc(x.email)}</span></button>`).join('')}</div>`:''}
 <div class="row" style="margin-top:10px"><button class="btn soft" type="button" data-newacct>${t('add_profile')}</button><button class="btn soft" type="button" data-logout>${t('logout')}</button></div>
 <div class="row" style="margin-top:8px">${isAdmin()?`<button class="btn soft sm" type="button" data-go="admin" data-close>${t('admin')}</button>`:''}<button class="btn sm danger" type="button" data-delacct>${t('delete_profile')}</button></div>`);
}
function loginPanel(msg){
 openOv(`<h2>${t('login')}</h2>${msg?`<p class="warnBox">${esc(msg)}</p>`:''}
 <form id="aLogin" class="f1"><label>${t('email')}<input type="email" id="aEmail" autocomplete="email" required></label>${pwField()}<button class="btn" type="submit">${t('login')}</button></form>
 ${online()?`<button class="btn soft sm" type="button" id="aForgot" style="margin-top:6px">${t('forgot_pw')}</button>`:''}
 ${!online()&&accounts.length?`<h3>${t('profiles_here')}</h3><div class="list">${accounts.map(x=>`<button type="button" class="li pick" data-use="${x.id}"><span class="grow">${esc(x.name)}</span><span class="mut">${esc(x.email)}</span></button>`).join('')}</div>`:''}
 <button class="btn soft wide" type="button" data-newacct>${t('create_profile')}</button>`);
}
document.addEventListener('click',async e=>{
 if(e.target.closest('[data-close]')){closeOv();if(!e.target.closest('[data-go]'))return}
 if(e.target.id==='ov'){if(me())closeOv();return}
 const u=e.target.closest('[data-use]');if(u){const a=accounts.find(x=>x.id===u.dataset.use);if(a){useAccount(a);closeOv();go(cur0());toast(t('hello',a.name))}return}
 if(e.target.closest('[data-newacct]')){wizard(1,true);return}
 if(e.target.id==='aForgot'){const em=($('#aEmail').value||'').trim();if(!/^\S+@\S+\.\S+$/.test(em)){loginPanel(t('reset_need_email'));return}
  try{if(!await fbInit())throw new Error('net');await FB.auth.sendPasswordResetEmail(em);loginPanel(t('reset_sent',em));$('#aEmail').value=em}catch(err){if(err&&err.code==='auth/user-not-found'){loginPanel(t('reset_sent',em));$('#aEmail').value=em}else loginPanel(authMsg(err))}return}
 if(e.target.closest('[data-logout]')){await flushSync();await API.signOut();hideAnn();UID=null;GS.set('cur',null);loadState();updateAcctBtn();loginPanel();return}
 if(e.target.closest('[data-delacct]')){const a=me();if(!a||!confirm(t('confirm_del',a.name)))return;if(online()&&FB.ready&&FB.auth.currentUser){try{await FB.db.collection('users').doc(FB.auth.currentUser.uid).delete()}catch(e){}await API.signOut()}for(const k of DATAK)GS.del('u.'+a.id+'.'+k);accounts=accounts.filter(x=>x.id!==a.id);GS.set('accounts',accounts);UID=null;GS.set('cur',null);loadState();updateAcctBtn();if(accounts.length)loginPanel();else wizard(0);return}
});
document.addEventListener('submit',async e=>{
 if(e.target.id==='aEdit'){e.preventDefault();const a=me();a.name=$('#aName').value.trim()||a.name;if($('#aMail')){P.emailOk=$('#aMail').checked;saveProfile()}if(!online())a.email=$('#aEmail').value.trim()||a.email;GS.set('accounts',accounts);queueSync();updateAcctBtn();closeOv();toast(t('saved'));if(!$('#v-dashboard').hidden)renderDash()}
 if(e.target.id==='aLogin'){e.preventDefault();const em=$('#aEmail').value.trim();try{const a=await API.signIn(em,online()?$('#aPw').value:'');if(!a)return loginPanel(t('no_such_email'));useAccount(a);closeOv();go(cur0());toast(t('hello',a.name))}catch(err){loginPanel(authMsg(err))}}
});

/* ---------- first-run setup wizard ---------- */
const WZ={step:0,draft:null,isNew:false};
function wizard(step,isNew){WZ.step=step||0;WZ.isNew=!!isNew;WZ.draft=Object.assign({},isNew?DEF:P);drawWiz()}
function drawWiz(){
 const D=WZ.draft,s=WZ.step;let h='';
 if(s===0)h=`<h2>SehatFit 3D</h2><p class="mut">${t('pick_lang')}</p><div class="wLangs">${LANGS.map(([c,n])=>`<button type="button" data-wl="${c}" aria-pressed="${c===LANG}" lang="${c}">${n}</button>`).join('')}</div><button class="btn wide" type="button" data-wn>${t('create_profile')}</button><button class="btn soft wide" type="button" data-wlogin>${t("have_profile")}</button>`;
 if(s===1)h=`<h2>${t('wz_acct')}</h2><form id="wF" class="f1"><label>${t('name')}<input id="wName" autocomplete="name" required maxlength="60"></label><label>${t('email')}<input type="email" id="wEmail" autocomplete="email" required maxlength="120"></label>${online()?`<label>${t('password')}<input type="password" id="wPw" autocomplete="new-password" minlength="6" required></label>`:''}<label class="chk"><input type="checkbox" id="wMail" checked><span>${t('email_ok_lab')}</span></label><p class="mut sm">${t('email_ok_note')}</p>
  <p class="privacy">${t(online()?'privacy_online':'privacy_local')} <button type="button" class="lnk" data-sec>${t('sec_btn')}</button></p><button class="btn wide" type="submit">${t('next')}</button></form><button class="btn soft wide" type="button" data-wlogin>${t("have_profile")}</button>`;
 if(s===2)h=`<h2>${t('wz_body')}</h2><form id="wF" class="f1"><div class="field">${t('sex')}<div class="seg" data-wk="sex"><button type="button" data-v="m" aria-pressed="${D.sex==='m'}">${t('male')}</button><button type="button" data-v="f" aria-pressed="${D.sex==='f'}">${t('female')}</button></div></div>
  <label>${t('age')}<input type="number" inputmode="numeric" id="wAge" min="12" max="100" value="${D.age}" required></label>
  <label>${t('height_cm')}<input type="number" inputmode="decimal" step="any" id="wH" min="100" max="250" value="${Math.round(hCm(D))}" required></label>
  <label>${t('weight_kg')}<input type="number" inputmode="decimal" id="wKg" min="25" max="350" step="0.1" value="${D.kg}" required></label>
  <label>${t('waist_opt')}<input type="number" inputmode="decimal" step="any" id="wWa" min="40" max="200" value="${D.waist||''}"></label>
  <button class="btn wide" type="submit">${t('next')}</button></form>${me()&&!WZ.isNew?`<button class="btn soft wide" type="button" data-close>${t('close')}</button>`:''}`;
 if(s===3)h=`<h2>${t('wz_goal')}</h2><form id="wF" class="f1"><label>${t('activity')}<select id="wAct">${[1.2,1.375,1.55,1.725,1.9].map(v=>`<option value="${v}" ${v==D.act?'selected':''}>${t('act_'+String(v).replace('.','_'))}</option>`).join('')}</select></label>
  <label>${t('goal')}<select id="wGoal">${[-750,-500,-250,0,300].map(v=>`<option value="${v}" ${v==D.goal?'selected':''}>${t('goal_'+String(v).replace('-','m'))}</option>`).join('')}</select></label>
  <label>${t('target_kg')}<input type="number" inputmode="decimal" id="wT" min="30" max="300" step="0.5" value="${D.target}" required></label>
  <button class="btn wide" type="submit">${t('see_result')}</button></form><button class="btn soft wide" type="button" data-wb>${t('back')}</button>`;
 if(s===4){const R=calc(D);const mp=mealPlan(R.goal);h=`<h2>${t('wz_done')}</h2>${R.ok?`<div class="kv" style="justify-content:center"><span class="big">${fmt(R.bmi,1)}</span><span class="chip" style="background:${bmiBand(R.bmi).col}">${bmiBand(R.bmi).name}</span></div>
  <div class="list"><div class="li"><span class="grow">${t('goal_daily')}</span><b class="n">${fmt(R.goal)} kcal</b></div><div class="li"><span class="grow">${t('protein')}</span><b class="n">${R.prot[0]}–${R.prot[1]} g</b></div><div class="li"><span class="grow">${t('water')}</span><b class="n">${fmt(R.waterL,1)} L</b></div><div class="li"><span class="grow">${t('healthy_w')}</span><b class="n">${fmt(R.lo,0)}–${fmt(R.hi,0)} kg</b></div>${R.weeks?`<div class="li"><span class="grow">${t('time_to_target')}</span><b class="n">≈ ${Math.ceil(R.weeks)} ${t('weeks')}</b></div>`:''}</div>
  <p class="mut" style="margin-top:6px">${t('wz_meals')}: ${mp.map(x=>t('meal_'+x.m)+' '+fmt(x.kcal)).join(' · ')} kcal</p>`:`<p>${t('bad_range')}</p>`}
  <button class="btn wide" type="button" data-wgo="diet">${t('see_diet')}</button><button class="btn soft wide" type="button" data-wgo="calc">${t('take_test')}</button><button class="btn soft wide" type="button" data-wgo="dashboard">${t('open_dash')}</button>`}
 openOv(`<div class="dots">${[0,1,2,3,4].map(i=>`<i class="${i<=s?'on':''}"></i>`).join('')}</div>${h}`,'wiz');
}
document.addEventListener('click',e=>{
 if(!e.target.closest('#ov .wiz'))return;const D=WZ.draft;
 const l=e.target.closest('[data-wl]');if(l){setLang(l.dataset.wl);drawWiz();return}
 if(e.target.closest('[data-wn]')){WZ.step=me()&&!WZ.isNew?2:1;drawWiz();return}
 if(e.target.closest('[data-wb]')){WZ.step=Math.max(2,WZ.step-1);drawWiz();return}
 if(e.target.closest('[data-wlogin]')){loginPanel();return}
 const sg=e.target.closest('[data-wk] button');if(sg){D[sg.parentElement.dataset.wk]=sg.dataset.v;sg.parentElement.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b===sg));return}
 const g=e.target.closest('[data-wgo]');if(g){closeOv();const v=g.dataset.wgo;if(location.hash==='#'+v)go(v);else location.hash=v;if(v==='calc')setTimeout(()=>{$('#fitTest').scrollIntoView({block:'start'})},80)}
});
document.addEventListener('submit',async e=>{
 if(e.target.id!=='wF')return;e.preventDefault();const D=WZ.draft,s=WZ.step;
 if(s===1){const name=$('#wName').value.trim(),email=$('#wEmail').value.trim();if(!name||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return toast(t('bad_value'));
  if(!online()&&accounts.some(a=>a.email.toLowerCase()===email.toLowerCase()))return toast(t('email_used'));
  try{const a=await API.signUp(name,email,online()?$('#wPw').value:'');adoptLegacy(a.id);const mok=$('#wMail')?$('#wMail').checked:true;useAccount(a);P.emailOk=mok;saveProfile();WZ.draft=Object.assign({},P)}catch(err){return toast(authMsg(err))}
  WZ.step=2;drawWiz();return}
 if(s===2){const age=num($('#wAge').value),h=num($('#wH').value),kg=num($('#wKg').value);if(age<12||age>100||h<100||h>250||kg<25||kg>350)return toast(t('bad_value'));
  Object.assign(D,{age,unit:'cm',hcm:h,kg});const wa=num($('#wWa').value);if(wa>=40&&wa<=200)D.waist=wa;WZ.step=3;drawWiz();return}
 if(s===3){D.act=num($('#wAct').value);D.goal=num($('#wGoal').value);D.target=num($('#wT').value)||D.target;
  P=Object.assign({},D);saveProfile();const td=today();const wi=weights.findIndex(w=>w.d===td);if(wi>=0)weights[wi].kg=D.kg;else weights.push({d:td,kg:D.kg});if(num(D.waist)&&!waistLog.some(w=>w.d===td))waistLog.push({d:td,cm:num(D.waist)});save();fillProfile();WZ.step=4;drawWiz();go(cur0(),true)}
});

/* ---------- admin ---------- */
let adminRows=[];const adminSel=new Set();
const INACT=3;
const dOf=v=>v?String(v).slice(0,10):'';
const lastDay=r=>[dOf(r.lastActive),dOf(r.lastLog),dOf(r.created)].filter(Boolean).sort().pop()||'';
const daysAgo=d=>d?Math.max(0,Math.round((parseD(today())-parseD(d))/864e5)):null;
const isInact=r=>{const n=daysAgo(lastDay(r));return n==null||n>=INACT};
const mailable=r=>!!(r.email&&r.emailOk!==false);
function adminShown(){const q=($('#adminQ').value||'').toLowerCase(),f=$('#adminF').value,wk=addDays(today(),-6);
 return adminRows.filter(r=>(!q||((r.name||'')+' '+(r.email||'')).toLowerCase().includes(q))&&(f==='all'||(f==='inactive'&&isInact(r))||(f==='active'&&!isInact(r))||(f==='new7'&&dOf(r.created)>=wk)))}
async function renderAdmin(){
 const el=$('#adminOut');el.innerHTML=`<p class="mut">${t('loading')}</p>`;
 $('#adminMode').textContent=t('admin_online');
 if(!isAdmin()){el.innerHTML=`<p class="warnBox">${t('admin_denied')}</p>`;return}
 try{await flushSync();adminRows=await API.listUsers()}catch(err){el.innerHTML=`<p class="warnBox">${t('admin_denied')}</p>`;return}
 if(!$('#amSub').value)$('#amSub').value=t('am_sub_def');
 if(!$('#amBody').value)$('#amBody').value=t('am_body_def',location.origin+location.pathname);
 try{const an=await annGet();if(!$('#anTxt').dataset.touched)$('#anTxt').value=an&&an.text||''}catch(e){}
 drawAdmin();
}
function drawAdmin(){
 const el=$('#adminOut'),td=today(),wk=addDays(td,-6);
 const cols=[['name',t('name')],['email',t('email')],['created',t('signed_up')],['last',t('last_active')],['status',t('adm_status')],['emailOk',t('adm_mail_col')],['sex',t('sex')],['age',t('age')],['heightCm','cm'],['weightKg','kg'],['bmi','BMI'],['goalKcal','kcal'],['vo2max','VO₂max'],['workouts',t('workout')]];
 const rows=adminShown();
 const f=v=>v==null||v===''?'–':/^\d{4}-\d\d-\d\d/.test(v)?dLabel(String(v).slice(0,10)):esc(v);
 const cell=(r,k)=>k==='sex'?(r.sex?t(r.sex==='f'?'female':'male'):'–'):k==='last'?f(lastDay(r)):k==='status'?(isInact(r)?`<span class="pill off">${t('adm_inactive_d',daysAgo(lastDay(r))==null?'–':daysAgo(lastDay(r)))}</span>`:`<span class="pill on">${t('adm_active')}</span>`):k==='emailOk'?(r.emailOk===false?t('adm_mail_no'):'✓'):f(r[k]);
 const nNew=adminRows.filter(r=>dOf(r.created)===td).length,nWk=adminRows.filter(r=>dOf(r.created)>=wk).length,nIn=adminRows.filter(isInact).length,bm=adminRows.filter(r=>r.bmi);
 const card=(v,k)=>`<div class="card"><div class="mid n">${v}</div><p class="mut">${k}</p></div>`;
 const elig=rows.filter(mailable);const allOn=elig.length&&elig.every(r=>adminSel.has(r.email));
 el.innerHTML=admSummary()+`<div class="grid admCards">${card(adminRows.length,t('users'))}${card(nNew,t('adm_new_today'))}${card(nWk,t('adm_new_week'))}${card(adminRows.length-nIn,t('adm_active_3'))}${card(nIn,t('adm_inactive_3'))}${card(bm.length?fmt(bm.reduce((a,r)=>a+r.bmi,0)/bm.length,1):'–',t('avg_bmi'))}</div>
 <div class="tbl"><table><thead><tr><th><input type="checkbox" id="amAll" ${allOn?'checked':''} aria-label="${t('adm_sel_all')}"></th>${cols.map(c=>`<th>${c[1]}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.map(r=>`<tr><td>${mailable(r)?`<input type="checkbox" data-sel="${esc(r.email)}" ${adminSel.has(r.email)?'checked':''} aria-label="${esc(r.email)}">`:'–'}</td>${cols.map(c=>`<td class="${['name','email','status'].includes(c[0])?'':'n'}">${cell(r,c[0])}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${cols.length+1}" class="empty">${t('no_users')}</td></tr>`}</tbody></table></div>`;
 amInfo();
}
function useCard(R,D,bars){const at=(r,pl,d)=>{const a=r['use_'+pl],d0=r['use_'+pl+'_d'];if(!Array.isArray(a)||!d0)return 0;const k=13-Math.round((new Date(d0)-new Date(d))/864e5);return k>=0&&k<14?+a[k]||0:0};
 const tot=D.map(d=>R.reduce((x,r)=>x+at(r,'web',d)+at(r,'app',d),0)),td=D[13],web=R.reduce((x,r)=>x+at(r,'web',td),0),app=R.reduce((x,r)=>x+at(r,'app',td),0),
  users=R.filter(r=>at(r,'web',td)+at(r,'app',td)>0).length,avg=users?Math.round((web+app)/users):0;
 return `<div class="card"><h3>${t('adm_use_today')}: <span class="n">${web+app}</span> ${t('adm_min')}</h3><p class="mut">${t('adm_use_avg',avg)} · ${t('adm_use_split',web,app)}</p><p class="mut">${t('adm_use14')}</p>${bars(tot,'#2ecc71')}</div>`}
function admSummary(){
 const R=adminRows,td=today(),D=lastDays(14);
 const actOn=(r,d)=>{if(r.act14&&r.act14d){const k=14-1-Math.round((new Date(r.act14d)-new Date(d))/864e5);return k>=0&&k<14&&r.act14[k]==='1'}return lastDay(r)===d};
 const sign=D.map(d=>R.filter(r=>dOf(r.created)===d).length),act=D.map(d=>R.filter(r=>actOn(r,d)).length);
 const wk=[];for(let i=0;i<8;i++){const v=R.map(r=>Array.isArray(r.bmiW)?r.bmiW[i]:null).filter(x=>x>0);wk.push(v.length?v.reduce((a,b)=>a+b,0)/v.length:null)}
 const both=R.filter(r=>r.bmiStart>0&&r.bmi>0),chg=both.length?both.reduce((a,r)=>a+r.bmi-r.bmiStart,0)/both.length:null;
 const bars=(arr,col)=>{const mx=Math.max(1,...arr);return `<svg class="admChart" viewBox="0 0 280 90" role="img"><g>${arr.map((v,i)=>{const h=v/mx*64;return `<rect x="${i*20+3}" y="${72-h}" width="14" height="${Math.max(h,1)}" rx="3" fill="${col}" opacity="${i===arr.length-1?1:.7}"/>${v?`<text x="${i*20+10}" y="${68-h}" text-anchor="middle" font-size="9" fill="currentColor">${v}</text>`:''}`}).join('')}</g><text x="2" y="86" font-size="9" fill="currentColor" opacity=".6">${dLabel(D[0])}</text><text x="278" y="86" text-anchor="end" font-size="9" fill="currentColor" opacity=".6">${dLabel(D[13])}</text></svg>`};
 const vals=wk.filter(x=>x!=null),lo=vals.length?Math.min(...vals)-.5:20,hi=vals.length?Math.max(...vals)+.5:30;
 const pts=wk.map((v,i)=>v==null?null:[10+i*37,70-(v-lo)/(hi-lo||1)*60]);
 const line=vals.length?`<svg class="admChart" viewBox="0 0 280 90" role="img"><polyline fill="none" stroke="var(--acc)" stroke-width="2.5" points="${pts.filter(Boolean).map(p=>p.map(x=>x.toFixed(1)).join(',')).join(' ')}"/>${pts.map((p,i)=>p?`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.5" fill="var(--acc)"/><text x="${p[0].toFixed(1)}" y="${(p[1]-7).toFixed(1)}" text-anchor="middle" font-size="9" fill="currentColor">${fmt(wk[i],1)}</text>`:'').join('')}<text x="2" y="86" font-size="9" fill="currentColor" opacity=".6">${t('adm_8w_ago')}</text><text x="278" y="86" text-anchor="end" font-size="9" fill="currentColor" opacity=".6">${t('adm_this_week')}</text></svg>`:`<p class="mut">${t('adm_no_bmi')}</p>`;
 return `<div class="grid admSum"><div class="card"><h3>${t('adm_today')}: <span class="n">${act[13]}</span></h3><p class="mut">${t('adm_daily14')}</p>${bars(act,'var(--sky)')}</div>
 <div class="card"><h3>${t('adm_signups14')}: <span class="n">${sign.reduce((a,b)=>a+b,0)}</span></h3>${bars(sign,'var(--acc)')}</div>
 ${useCard(R,D,bars)}
 <div class="card"><h3>${t('adm_bmi8')}</h3>${line}${chg!=null?`<p class="mut">${t('adm_bmi_change',(chg>0?'+':'')+fmt(chg,1))}</p>`:''}</div></div>`}
function amList(){const ok=new Set(adminRows.filter(mailable).map(r=>r.email));return [...adminSel].filter(e=>ok.has(e))}
function amInfo(){const n=amList().length,off=adminRows.filter(r=>r.email&&r.emailOk===false).length;$('#amInfo').textContent=t('adm_sel_n',n)+(off?' · '+t('adm_optout_n',off):'')}
function amOpen(kind){const L=amList();if(!L.length)return toast(t('adm_pick_first'));const sub=$('#amSub').value.trim(),body=$('#amBody').value,E=encodeURIComponent;
 if(kind==='gmail'){window.open('https://mail.google.com/mail/?view=cm&fs=1&bcc='+E(L.join(','))+'&su='+E(sub)+'&body='+E(body),'_blank','noopener');return}
 const u='mailto:?bcc='+L.map(E).join(',')+'&subject='+E(sub)+'&body='+E(body);if(u.length>1900)return toast(t('adm_too_long'));location.href=u}
/* announcement banner: owner writes, signed-in users read */
async function annGet(){if(online()){if(!await fbInit()||!FB.auth.currentUser)return null;const d=await FB.db.collection('meta').doc('announce').get();return d.exists?d.data():null}return null}
function hideAnn(){const el=$('#annBar');if(el){el.hidden=true;el.innerHTML=''}}
async function showAnn(){const el=$('#annBar');if(!el)return;let a=null;try{a=await annGet()}catch(e){}
 if(!a||!a.text||!UID||GS.get('annSeen.'+UID,null)===a.at){hideAnn();return}
 el.innerHTML=`<span class="ai" aria-hidden="true">📣</span><span class="grow">${esc(a.text)}</span><button type="button" class="x" id="annX" aria-label="${t('close')}">×</button>`;el.dataset.at=a.at||'';el.hidden=false}
const ADMK=['name','email','created','lastActive','sex','age','heightCm','weightKg','bmi','bmiStart','goalKcal','goal','targetKg','waistCm','vo2max','workouts','lastLog','lang','emailOk'];
const adminCSV=()=>toCSV([ADMK,...adminRows.map(r=>ADMK.map(x=>r[x]))]);
function bindAdmin(){
 $('#adminQ').addEventListener('input',drawAdmin);$('#adminF').addEventListener('change',drawAdmin);
 $('#adminBackup').addEventListener('click',async()=>{if(!isAdmin())return;try{if(!await fbInit())throw new Error('net');const q=await FB.db.collection('users').get();
  const out={app:'SehatFit3D',backup:new Date().toISOString(),users:q.docs.map(d=>{const x=d.data();return {uid:d.id,summary:x.summary||{},data:x.data||null,updated:x.updated&&x.updated.toDate?x.updated.toDate().toISOString():null}})};
  download('sehatfit-backup-'+today()+'.json',JSON.stringify(out),'application/json');toast(t('backup_done',out.users.length))}catch(err){toast(t('load_fail'))}});
 $('#adminCsv').addEventListener('click',()=>download('sehatfit-users-'+today()+'.csv',adminCSV(),'text/csv'));
 $('#adminCopy').addEventListener('click',async()=>{const x=[ADMK,...adminRows.map(r=>ADMK.map(k=>r[k]==null?'':String(r[k]).replace(/\t|\n/g,' ')))].map(r=>r.join('\t')).join('\n');try{await navigator.clipboard.writeText(x);toast(t('copied_sheet'))}catch(err){toast(t('copy_fail'))}});
 $('#adminOut').addEventListener('change',e=>{const c=e.target;if(c.id==='amAll'){for(const r of adminShown().filter(mailable))c.checked?adminSel.add(r.email):adminSel.delete(r.email);drawAdmin();return}if(c.dataset.sel){c.checked?adminSel.add(c.dataset.sel):adminSel.delete(c.dataset.sel);amInfo()}});
 $('#amInact').addEventListener('click',()=>{$('#adminF').value='inactive';$('#adminQ').value='';adminSel.clear();for(const r of adminShown().filter(mailable))adminSel.add(r.email);drawAdmin()});
 $('#amGmail').addEventListener('click',()=>amOpen('gmail'));$('#amApp').addEventListener('click',()=>amOpen('app'));
 $('#amCopy').addEventListener('click',async()=>{const L=amList();if(!L.length)return toast(t('adm_pick_first'));try{await navigator.clipboard.writeText(L.join(', '));toast(t('copied'))}catch(err){toast(t('copy_fail'))}});
 $('#anTxt').addEventListener('input',()=>{$('#anTxt').dataset.touched='1'});
 const annSave=async txt=>{if(!isAdmin())return;try{if(!await fbInit())throw new Error('net');await FB.db.collection('meta').doc('announce').set({text:txt,at:new Date().toISOString()});$('#anInfo').textContent=t(txt?'ann_live':'ann_off');showAnn()}catch(err){$('#anInfo').textContent=t(err&&err.code==='permission-denied'?'ann_rules':'load_fail')}};
 $('#anSave').addEventListener('click',()=>{const v=$('#anTxt').value.trim();if(!v)return toast(t('bad_value'));annSave(v)});
 $('#anClear').addEventListener('click',()=>{$('#anTxt').value='';annSave('')});
 document.addEventListener('click',e=>{if(e.target.id==='annX'){const el=$('#annBar');if(UID)GS.set('annSeen.'+UID,el.dataset.at||'');hideAnn()}});
}

/* ---------- language + theme ---------- */
function setLang(l){if(!(l in LI))l='ur';LANG=l;GS.set('lang',l);$('#lang').value=l;applyLang();renderCats();fillDietSelects();updateAcctBtn();setPlayBtn();tDraw();lastCnt='';cueK=-1;if(GL.ok)dashLabel();const v=cur0();if(!$('#v-'+v).hidden)go(v,true)}
function fillDietSelects(){$$('#fFood option').forEach(o=>o.textContent=o.value?fName(o.value)+' · '+FOOD[o.value][0]+' kcal':t('custom_food'))}
function bindLang(){const s=$('#lang');s.innerHTML=LANGS.map(([c,n])=>`<option value="${c}" lang="${c}">${n}</option>`).join('');s.value=LANG;s.addEventListener('change',()=>setLang(s.value))}
function darkNow(){const th=document.documentElement.dataset.theme;return th?th==='dark':matchMedia('(prefers-color-scheme: dark)').matches}
function bindTheme(){const th=GS.get('theme',null);if(th)document.documentElement.dataset.theme=th;$('#theme').addEventListener('click',()=>{const n=darkNow()?'light':'dark';document.documentElement.dataset.theme=n;GS.set('theme',n)})}

/* ---------- routing ---------- */
const VIEWS=['dashboard','calc','exercises','plan','diet','log','admin','about'];
const cur0=()=>{const h=location.hash.slice(1);return VIEWS.includes(h)?h:'dashboard'};
function adminOnly(){const a=!isAdmin();const m=$('#methodsBox');if(m)m.hidden=a;$$('.adm-only').forEach(e=>e.hidden=a);$$('.nadm').forEach(e=>e.hidden=!a)}
function go(v,keepScroll){
 if((v==='admin'||v==='about')&&!isAdmin())v='dashboard';adminOnly();
 $$('.view').forEach(s=>s.hidden=s.id!=='v-'+v);
 $$('nav.tabs button').forEach(b=>b.setAttribute('aria-current',b.dataset.go===v?'page':'false'));
 if(v==='dashboard')renderDash();if(v==='calc')renderCalc();if(v==='exercises'){renderExList();renderExInfo()}if(v==='plan'){renderPlanner();renderPlanTop();renderCal()}if(v==='diet')renderDiet();if(v==='log'){renderW();renderM();renderC();renderS()}if(v==='admin')renderAdmin();
 if(GL.ok){if(v==='dashboard'){$('#stageDash').appendChild(canvas);mode='dash';setEx(cur);autoRot=!matchMedia('(prefers-reduced-motion: reduce)').matches;dashLabel()}
  else if(v==='exercises'){$('#stageEx').appendChild(canvas);mode='ex';setEx(exSel);autoRot=false;setRotBtn();setPlayBtn()}
  else if(v==='calc'){$('#stageCalc').appendChild(canvas);mode='calc';calcView();autoRot=!matchMedia('(prefers-reduced-motion: reduce)').matches;renderBodyBar(null,'calc')}fitGL()}
 if(!keepScroll)window.scrollTo(0,0);
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(!b)return;if(b.id==='dExBtn')exSel=cur;const v=b.dataset.go;if(location.hash==='#'+v)go(v);else location.hash=v;
 if(b.dataset.anchor)setTimeout(()=>{const a=$('#'+b.dataset.anchor);if(a)a.scrollIntoView({block:'start'})},80)});
addEventListener('hashchange',()=>go(cur0()));

/* ---------- start ---------- */
const cntEl=$('#cCnt');
if(inIframe())FB.off=true;
{const nl=(navigator.language||'').slice(0,2);LANG=GS.get('lang',null)||(nl in LI&&nl!=='en'?nl:'ur')}
loadState();
bindLang();bindTheme();applyLang();renderCats();
fillProfile();$('#wd').value=$('#md').value=$('#cd').value=today();$('#ps').value=plan.start;$('#pd').value=plan.days;
bindProfile();bindFit();bindEx();bindTimer();bindPlanner();bindPlan();bindDiet();fillDietSelects();bindLog();bindAdmin();updateAcctBtn();
$('#acct').addEventListener('click',acctPanel);
$('#welOk').addEventListener('click',()=>{GS.set('welcomed',1);$('#welcome').hidden=true});
$('#welAgain').addEventListener('click',()=>{GS.del('welcomed');location.hash='dashboard';go('dashboard')});
try{USE.start()}catch(e){}
document.addEventListener('click',e=>{if(!e.target.closest('[data-sec]'))return;const d=$('#secDlg');if(!d)return;$('#secT').textContent=t('sec_title');$('#secL').innerHTML=t('sec_items').split('|').map(x=>'<li>'+esc(x)+'</li>').join('');$('#secC').textContent=t('close');if(d.showModal)d.showModal();else d.setAttribute('open','')});
const glOk=initGL();if(glOk){humOldBody(false);humWant(P.sex)}
if(glOk){$$('.stage .ph').forEach(p=>p.remove());const ro=new ResizeObserver(fitGL);ro.observe($('#stageDash'));ro.observe($('#stageEx'));ro.observe($('#stageCalc'));cur=(Math.max(0,planInfo().n-1))%EXD.length}
else $$('.stage .ph').forEach(p=>{p.removeAttribute('data-i');p.textContent=t('no_webgl')});
const cro=new ResizeObserver(()=>{if(!$('#v-log').hidden){drawW();drawM();drawC()}});cro.observe($('#wChart'));
go(cur0());
if(!me()&&!/[?&]look=1/.test(location.search)){if(accounts.length)loginPanel();else wizard(0)}
if(online())fbInit();
if('serviceWorker' in navigator&&location.protocol==='https:'&&!inIframe())navigator.serviceWorker.register('sw.js').catch(()=>{});
