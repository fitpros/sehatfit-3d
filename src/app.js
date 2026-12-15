/* ---------- helpers ---------- */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const store={get(k,d){try{const v=localStorage.getItem('sf3d.'+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem('sf3d.'+k,JSON.stringify(v))}catch(e){}}};
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>ymd(new Date());
const parseD=s=>{const a=String(s).split('-').map(Number);return new Date(a[0],a[1]-1,a[2])};
const dayDiff=(a,b)=>Math.round((parseD(b)-parseD(a))/864e5);
const addDays=(s,n)=>{const d=parseD(s);d.setDate(d.getDate()+n);return ymd(d)};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{const s=String(v==null?'':v).replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776).replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).replace(',','.');const n=parseFloat(s);return isFinite(n)?n:0};
const fmt=(n,d=0)=>Number(n).toLocaleString('en-US',{maximumFractionDigits:d,minimumFractionDigits:d});
const r05=x=>Math.round(x*2)/2;
const dLabel=s=>parseD(s).toLocaleDateString('ur-PK-u-nu-latn',{day:'numeric',month:'short'});
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on'),2200)}

/* ---------- state ---------- */
const DEF={sex:'m',age:30,unit:'cm',hcm:170,ft:5,inch:7,kg:80,waist:94,neck:38,hip:100,act:1.375,goal:-500,target:70};
let P=Object.assign({},DEF,store.get('profile',{}));
let isSample=!store.get('profile',null);
let weights=store.get('weights',[]),cardio=store.get('cardio',[]),sessions=store.get('sessions',[]),water=store.get('water',{});
let plan=Object.assign({start:'2026-12-14',days:48,log:{}},store.get('plan',{}));
const save=()=>{store.set('weights',weights);store.set('cardio',cardio);store.set('sessions',sessions);store.set('water',water);store.set('plan',plan)};

/* ---------- calculations ---------- */
const CAT=[['کم وزن','Underweight','#3aa6e6'],['نارمل','Normal','#1fa968'],['زیادہ وزن','Overweight','#e8a317'],['موٹاپا درجہ 1','Obese I','#f07a20'],['موٹاپا درجہ 2','Obese II','#e2463c'],['موٹاپا درجہ 3','Obese III','#b3261e']];
const ASIAN=['کم وزن','صحت مند','خطرہ بڑھا ہوا','زیادہ خطرہ'];
function hCm(p){return p.unit==='cm'?num(p.hcm):(num(p.ft)*12+num(p.inch))*2.54}
function curKg(){const w=weights.slice().sort((a,b)=>a.d<b.d?-1:1);return w.length?w[w.length-1].kg:num(P.kg)}
function calc(p){
 const h=hCm(p),m=h/100,w=num(p.kg),a=num(p.age),male=p.sex==='m',ok=h>=100&&h<=250&&w>=25&&w<=350&&a>=10&&a<=100;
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
 const def=-num(p.goal);const weeks=def>0&&toLose>0?toLose/(def*7/7700):null;
 return {ok,h,w,a,male,bmi,cat,asian,lo,hi,hiA,bmr,tdee,goal,floored,prot,waterL,bf,devine,robinson,whtr,hrmax,tgt,toLose,weeks};
}
function bfCat(bf,male){const c=male?[[6,'بہت کم'],[14,'ایتھلیٹ'],[18,'فٹ'],[25,'اوسط'],[99,'زیادہ']]:[[14,'بہت کم'],[21,'ایتھلیٹ'],[25,'فٹ'],[32,'اوسط'],[99,'زیادہ']];return c.find(x=>bf<x[0])[1]}
function whtrCat(r){return r<.4?['کم','#3aa6e6']:r<.5?['صحت مند','#1fa968']:r<.6?['خطرہ بڑھا ہوا','#e8a317']:['زیادہ خطرہ','#e2463c']}

/* ---------- small svg widgets ---------- */
function arcP(cx,cy,r,a0,a1){const x0=cx+r*Math.cos(a0),y0=cy-r*Math.sin(a0),x1=cx+r*Math.cos(a1),y1=cy-r*Math.sin(a1);return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`}
function gauge(bmi){
 const A=b=>Math.PI*(1-(Math.min(40,Math.max(15,b))-15)/25);
 const seg=[[15,18.5,'#3aa6e6'],[18.5,25,'#1fa968'],[25,30,'#e8a317'],[30,35,'#f07a20'],[35,40,'#e2463c']];
 const a=A(bmi),nx=100+66*Math.cos(a),ny=100-66*Math.sin(a);
 return `<svg class="gauge" viewBox="0 0 200 112" role="img" aria-label="BMI ${fmt(bmi,1)}">${seg.map(s=>`<path d="${arcP(100,100,80,A(s[0])-.01,A(s[1])+.01)}" stroke="${s[2]}" stroke-width="16" fill="none"/>`).join('')}
 <line x1="100" y1="100" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="currentColor" stroke-width="4" stroke-linecap="round"><animateTransform attributeName="transform" type="rotate" from="${(a*180/Math.PI-180).toFixed(1)} 100 100" to="0 100 100" dur="1.1s" fill="freeze"/></line><circle cx="100" cy="100" r="7" fill="currentColor"/>
 <text x="22" y="110" font-size="10" fill="currentColor" opacity=".6" font-family="Outfit">15</text><text x="168" y="110" font-size="10" fill="currentColor" opacity=".6" font-family="Outfit">40</text></svg>`}
function ring(p,col,txt){const C=2*Math.PI*42;p=Math.max(0,Math.min(1,p));return `<svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="none" stroke="var(--line)" stroke-width="10"/><circle class="rg" style="--c:${C.toFixed(1)}" cx="50" cy="50" r="42" fill="none" stroke="${col}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C*(1-p)).toFixed(1)}" transform="rotate(-90 50 50)"/><text x="50" y="57" text-anchor="middle" class="rt">${txt}</text></svg>`}
function countUp(root){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;root.querySelectorAll('[data-cu]').forEach(el=>{const v=+el.dataset.cu,dec=+(el.dataset.dec||0),t0=performance.now();const st=n=>{const k=Math.min(1,(n-t0)/900),e=1-Math.pow(1-k,3);el.textContent=fmt(v*e,dec);if(k<1)requestAnimationFrame(st)};requestAnimationFrame(st)})}
const cu=(v,d=0)=>`<span data-cu="${v}" data-dec="${d}">${fmt(v,d)}</span>`;
function lineChart(el,pts,opt){
 opt=opt||{};const W=Math.max(240,el.clientWidth||320),H=opt.h||170,L=34,Rr=10,Tp=12,Bt=22;
 if(pts.length<2){el.innerHTML=`<p class="empty">${opt.empty||'چارٹ کے لیے کم از کم 2 اندراج ڈالیں۔'}</p>`;return}
 const xs=pts.map(p=>p.t),ys=pts.map(p=>p.y).concat(opt.target?[opt.target]:[]);
 const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.floor(Math.min(...ys)-1),y1=Math.ceil(Math.max(...ys)+1);
 const sx=t=>L+(W-L-Rr)*(x1===x0?.5:(t-x0)/(x1-x0)),sy=y=>Tp+(H-Tp-Bt)*(1-(y-y0)/(y1-y0||1));
 const d=pts.map((p,i)=>(i?'L':'M')+sx(p.t).toFixed(1)+' '+sy(p.y).toFixed(1)).join('');
 const area=d+`L${sx(pts[pts.length-1].t).toFixed(1)} ${H-Bt}L${sx(pts[0].t).toFixed(1)} ${H-Bt}Z`;
 const gl=[y0,(y0+y1)/2,y1].map(v=>`<line x1="${L}" x2="${W-Rr}" y1="${sy(v)}" y2="${sy(v)}" stroke="var(--line)"/><text x="${L-6}" y="${sy(v)+4}" text-anchor="end">${fmt(v,v%1?1:0)}</text>`).join('');
 const tg=opt.target?`<line x1="${L}" x2="${W-Rr}" y1="${sy(opt.target)}" y2="${sy(opt.target)}" stroke="var(--ok)" stroke-dasharray="5 4" stroke-width="2"/><text x="${W-Rr}" y="${sy(opt.target)-5}" text-anchor="end" style="fill:var(--ok)">${opt.tlabel||'ہدف'}</text>`:'';
 const lab=`<text x="${L}" y="${H-5}">${esc(pts[0].l)}</text><text x="${W-Rr}" y="${H-5}" text-anchor="end">${esc(pts[pts.length-1].l)}</text>`;
 el.innerHTML=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${gl}${tg}<path d="${area}" fill="var(--acc)" opacity=".12"/><path d="${d}" fill="none" stroke="var(--acc)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>${pts.map(p=>`<circle cx="${sx(p.t).toFixed(1)}" cy="${sy(p.y).toFixed(1)}" r="3.5" fill="var(--acc)"/>`).join('')}${lab}</svg>`;
}

/* ---------- plan helpers ---------- */
function planInfo(){const n=dayDiff(plan.start,today())+1,tot=Math.max(1,num(plan.days)||48);const day=Math.max(0,Math.min(tot,n));
 let done=0,streak=0;for(let k=0;k<tot;k++){const d=addDays(plan.start,k);const s=score(d);if(s>=3)done++}
 for(let k=Math.min(n,tot)-1;k>=0;k--){const d=addDays(plan.start,k);if(score(d)>=3)streak++;else if(d!==today())break}
 return {n,day,tot,done,streak,end:addDays(plan.start,tot-1),before:n<1,after:n>tot}}
function score(d){const l=plan.log[d]||{};return (l.g?1:0)+(l.d?1:0)+(l.w?1:0)+(l.s?1:0)}
const CHK=[['g','ورزش کی'],['d','کیلوری ہدف میں رہا'],['w','پانی پورا پیا'],['s','7+ گھنٹے نیند']];
function checksHtml(d){const l=plan.log[d]||{};return `<div class="checks">${CHK.map(([k,t])=>`<button type="button" class="tog" data-chk="${k}" data-d="${d}" aria-pressed="${!!l[k]}"><span class="bx"></span>${t}</button>`).join('')}</div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-chk]');if(!b)return;const d=b.dataset.d,k=b.dataset.chk;const l=plan.log[d]=plan.log[d]||{};l[k]=!l[k];save();b.setAttribute('aria-pressed',!!l[k]);
 if(!$('#v-plan').hidden)renderPlanTop(),renderCal();if(!$('#v-dashboard').hidden){const c=$('#planCard');if(c)c.outerHTML=planCard(calc(Object.assign({},P,{kg:curKg()})),true)}});

/* ---------- dashboard ---------- */
function weekMin(){const from=addDays(today(),-6);let m=0,k=0;for(const c of cardio)if(c.d>=from){m+=c.min;k+=c.kcal||0}for(const s of sessions)if(s.d>=from){m+=s.min||0;k+=s.kcal||0}return {m,k}}
function planCard(R,noAnim){const pi=planInfo();return `<div class="card" id="planCard" style="--i:6${noAnim?';animation:none':''}"><h2>آج کی چیک لسٹ <small>${pi.before?'پلان ابھی شروع نہیں ہوا':'دن '+pi.day+' / '+pi.tot}</small></h2>${checksHtml(today())}<p class="mut" style="margin-top:6px">کم از کم 3 کام پورے ہوں تو دن مکمل گنا جاتا ہے۔</p></div>`}
function renderDash(){
 const kg=curKg(),R=calc(Object.assign({},P,{kg}));const pi=planInfo();
 $('#dSample').hidden=!isSample;
 $('#dDate').textContent=new Date().toLocaleDateString('ur-PK-u-nu-latn',{weekday:'long',day:'numeric',month:'long'});
 $('#dPill').innerHTML=pi.before?`<b class="n">${-pi.n+1}</b><span>دن باقی، پلان شروع ہونے میں</span>`:`<b class="n">${pi.day}/${pi.tot}</b><span>48 دن کا پلان</span>`.replace('48',pi.tot);
 const wt=water[today()]||0,wg=R.waterL*1000;
 const sw=weights.slice().sort((a,b)=>a.d<b.d?-1:1);const ch=sw.length>1?sw[sw.length-1].kg-sw[0].kg:0;
 const wm=weekMin();
 const spark=sw.length>1?(()=>{const ys=sw.map(x=>x.kg),mn=Math.min(...ys),mx=Math.max(...ys);return `<svg viewBox="0 0 100 30" preserveAspectRatio="none" style="width:100%;height:40px;display:block"><polyline fill="none" stroke="var(--acc)" stroke-width="2.5" vector-effect="non-scaling-stroke" points="${ys.map((y,i)=>(i*100/(ys.length-1)).toFixed(1)+','+(28-(y-mn)/((mx-mn)||1)*26).toFixed(1)).join(' ')}"/></svg>`})():'<p class="mut">ریکارڈ میں وزن ڈالیں تو یہاں گراف بنے گا۔</p>';
 const ns=nextSplit();
 const c=CAT[R.cat];
 $('#dashGrid').innerHTML=!R.ok?`<div class="card"><p>قد، وزن یا عمر درست نہیں۔ <a href="#calc">کیلکولیٹر</a> میں ٹھیک کریں۔</p></div>`:`
 <div class="card" style="--i:0"><h2>BMI <small>Body mass index</small></h2>${gauge(R.bmi)}<div class="kv" style="justify-content:center"><span class="big">${cu(R.bmi,1)}</span><span class="chip" style="background:${c[2]}">${c[0]}</span></div><p class="mut" style="text-align:center">صحت مند وزن: <span class="n">${fmt(R.lo,0)}–${fmt(R.hi,0)}</span> کلو · ایشیائی معیار: ${ASIAN[R.asian]}</p></div>
 <div class="card" style="--i:1"><h2>روزانہ کیلوری ہدف</h2><div class="kv"><span class="big">${cu(R.goal)}</span><span class="unit">kcal</span></div><p class="mut">جسم روزانہ تقریباً <span class="n">${fmt(R.tdee)}</span> کیلوری خرچ کرتا ہے، آرام میں <span class="n">${fmt(R.bmr)}</span>۔</p><div class="bar" style="margin-top:6px"><i style="width:${Math.min(100,R.goal/R.tdee*100).toFixed(0)}%"></i></div></div>
 <div class="card" style="--i:2"><h2>پروٹین اور پانی</h2><div class="row" style="align-items:flex-start"><div><span class="mid">${R.prot[0]}–${R.prot[1]}</span> <span class="unit">g</span><p class="mut">پروٹین روزانہ</p></div><div><span class="mid">${fmt(R.waterL,1)}</span> <span class="unit">L</span><p class="mut">پانی روزانہ</p></div></div>
  <div class="row"><div class="bar" style="flex:1 1 100%"><i style="width:${Math.min(100,wt/wg*100).toFixed(0)}%;background:var(--sky)"></i></div></div>
  <div class="row" style="margin-top:6px"><span class="mut">آج: <span class="n">${fmt(wt/1000,2)}</span> لیٹر</span><button class="btn sm soft" type="button" data-water="-250" aria-label="ایک گلاس کم">−</button><button class="btn sm" type="button" data-water="250">+ ایک گلاس</button></div></div>
 <div class="card" style="--i:3"><h2>وزن <small>${sw.length?'آخری اندراج':'پروفائل'}</small></h2><div class="kv"><span class="big">${cu(kg,1)}</span><span class="unit">kg</span>${sw.length>1?`<span class="chip" style="background:${ch<=0?'var(--ok)':'var(--bad)'}">${ch<=0?'':'+'}${fmt(ch,1)} کلو</span>`:''}</div>${spark}<p class="mut">ہدف <span class="n">${fmt(R.tgt,1)}</span> کلو · باقی <span class="n">${fmt(R.toLose,1)}</span> کلو${R.weeks?` · تقریباً <span class="n">${Math.ceil(R.weeks)}</span> ہفتے`:''}</p></div>
 <div class="card" style="--i:4"><h2>48 دن کی پیش رفت</h2><div class="row" style="flex-wrap:nowrap">${ring(pi.tot?pi.done/pi.tot:0,'#ff6b1a',pi.done+'/'+pi.tot)}<div><p>مکمل دن: <b class="n">${pi.done}</b></p><p>لگاتار: <b class="n">${pi.streak}</b> دن</p><p class="mut">اختتام: ${dLabel(pi.end)}</p></div></div></div>
 <div class="card" style="--i:5"><h2>اس ہفتے کی ورزش</h2><div class="row" style="flex-wrap:nowrap">${ring(wm.m/150,'#3aa6e6',Math.round(wm.m))}<div><p>منٹ پچھلے 7 دن میں، ہدف <span class="n">150</span>+</p><p class="mut">تقریباً <span class="n">${fmt(wm.k)}</span> کیلوری جلیں</p><p>اگلی ورزش: <b>${SPLITS[ns].ur}</b></p></div></div><button class="btn sm" type="button" data-go="plan">آج کی ورزش شروع کریں</button></div>
 ${planCard(R)}
 <div class="card" style="--i:7"><h2>کمر اور قد کا تناسب <small>پیٹ کی چربی کا اشارہ</small></h2>${R.whtr?`<div class="kv"><span class="big">${cu(R.whtr,2)}</span><span class="chip" style="background:${whtrCat(R.whtr)[1]}">${whtrCat(R.whtr)[0]}</span></div><p class="mut">کمر قد کے آدھے سے کم رکھیں: آپ کے لیے <span class="n">${fmt(R.h/2,0)}</span> سینٹی میٹر سے کم۔</p>`:'<p class="mut">کیلکولیٹر میں کمر کا ناپ ڈالیں۔</p>'}</div>`;
 countUp($('#dashGrid'));
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-water]');if(!b)return;const t=today();water[t]=Math.max(0,(water[t]||0)+ +b.dataset.water);save();renderDash()});
function onDashNext(){const n=(cur+1)%EXD.length;setEx(n);dashLabel()}
function dashLabel(){$('#dEx').textContent=EXD[cur].ur+' · '+EXD[cur].en;$('#dExBtn').dataset.ex=cur}

/* ---------- calculators ---------- */
function bindProfile(){
 const f=$('#pf');
 for(const k of ['age','hcm','ft','inch','kg','waist','neck','hip','target']){const el=$('#p-'+k);el.value=P[k];el.addEventListener('input',()=>{P[k]=num(el.value);saveP()})}
 for(const k of ['act','goal']){const el=$('#p-'+k);el.value=String(P[k]);el.addEventListener('change',()=>{P[k]=num(el.value);saveP()})}
 f.querySelectorAll('.seg').forEach(sg=>{const k=sg.dataset.k;sg.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;P[k]=b.dataset.v;if(k==='unit'){syncHeight(b.dataset.v)}saveP()})});
 f.addEventListener('submit',e=>e.preventDefault());
}
function syncHeight(u){const h=hCm(Object.assign({},P,{unit:u==='cm'?'ft':'cm'}));if(u==='cm'){P.hcm=Math.round(h)}else{const inch=h/2.54;P.ft=Math.floor(inch/12);P.inch=Math.round(inch-P.ft*12);if(P.inch===12){P.ft++;P.inch=0}}$('#p-hcm').value=P.hcm;$('#p-ft').value=P.ft;$('#p-inch').value=P.inch}
function saveP(){isSample=false;store.set('profile',P);renderCalc()}
function segSync(){$$('#pf .seg').forEach(sg=>sg.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',P[sg.dataset.k]===b.dataset.v)));$$('.u-cm').forEach(e=>e.hidden=P.unit!=='cm');$$('.u-ft').forEach(e=>e.hidden=P.unit==='cm');$$('.fem').forEach(e=>e.hidden=P.sex==='m')}
function renderCalc(){
 segSync();const R=calc(P);const o=$('#calcOut');
 if(!R.ok){o.innerHTML=`<div class="card"><p>براہ کرم درست قد (100–250 سینٹی میٹر)، وزن (25–350 کلو) اور عمر ڈالیں۔</p></div>`;return}
 const c=CAT[R.cat];const zs=[[.5,.6,'آسان، ریکوری','#3aa6e6'],[.6,.7,'چربی جلانا (زون 2)','#1fa968'],[.7,.8,'ایروبک فٹنس','#e8a317'],[.8,.9,'تیز، مشکل','#f07a20'],[.9,1,'زیادہ سے زیادہ','#e2463c']];
 const m5=R.w*.95,m10=R.w*.9;
 o.innerHTML=`
 <div class="card res" style="--i:0"><h2>BMI <span class="chip" style="background:${c[2]}">${c[0]} · ${c[1]}</span></h2>${gauge(R.bmi)}<div class="kv" style="justify-content:center"><span class="big">${fmt(R.bmi,1)}</span><span class="unit">kg/m²</span></div>
  <p>صحت مند وزن (WHO): <b class="n">${fmt(R.lo,1)}–${fmt(R.hi,1)}</b> کلو</p><p>ایشیائی معیار: <b>${ASIAN[R.asian]}</b>۔ جنوبی ایشیائی لوگوں میں BMI 23 سے اوپر شوگر اور دل کا خطرہ بڑھنا شروع ہو جاتا ہے، اس لیے بہتر حد <span class="n">${fmt(R.lo,0)}–${fmt(R.hiA,0)}</span> کلو ہے۔</p><p class="how">وزن ÷ (قد میٹر میں)²</p></div>
 <div class="card res" style="--i:1"><h2>کیلوری <small>BMR · TDEE</small></h2>
  <div class="row"><div><span class="mid">${fmt(R.bmr)}</span><p class="mut">BMR: آرام میں روزانہ</p></div><div><span class="mid">${fmt(R.tdee)}</span><p class="mut">TDEE: سرگرمی سمیت</p></div></div>
  <p>آپ کے ہدف کے لیے روزانہ: <b class="big" style="font-size:30px">${fmt(R.goal)}</b> <span class="unit">kcal</span></p>${R.floored?`<p class="warnBox">کیلوری ${R.male?'1,500':'1,200'} سے کم نہ کریں، اس لیے ہدف یہاں روک دیا گیا ہے۔</p>`:''}<p class="how">Mifflin–St Jeor فارمولا × سرگرمی کا عدد۔ 500 کیلوری روزانہ کمی ≈ 0.45 کلو فی ہفتہ۔</p></div>
 <div class="card res" style="--i:2"><h2>پروٹین، کارب، چکنائی</h2><p>پروٹین: <b class="mid">${R.prot[0]}–${R.prot[1]}</b> <span class="unit">g/day</span></p>
  ${(()=>{const pg=(R.prot[0]+R.prot[1])/2,pk=pg*4,fk=R.goal*.28,ck=Math.max(0,R.goal-pk-fk);return `<p class="mut">مثال کی تقسیم: پروٹین <span class="n">${fmt(pg)}g</span> · چکنائی <span class="n">${fmt(fk/9)}g</span> · کاربوہائیڈریٹ <span class="n">${fmt(ck/4)}g</span></p><div class="bar" style="display:flex;height:14px"><i style="width:${(pk/R.goal*100).toFixed(0)}%;background:var(--acc);border-radius:0"></i><i style="width:${(fk/R.goal*100).toFixed(0)}%;background:var(--warn);border-radius:0"></i><i style="width:${(ck/R.goal*100).toFixed(0)}%;background:var(--sky);border-radius:0"></i></div>`})()}
  <p class="mut" style="margin-top:6px">ہر کھانے میں 25–40 گرام پروٹین: انڈے، چکن، مچھلی، دال، دہی، چنے۔</p><p class="how">1.2–1.6 گرام فی کلو${R.bmi>25?'، صحت مند وزن کے حساب سے':''}۔ چکنائی تقریباً 28٪ کیلوری۔</p></div>
 <div class="card res" style="--i:3"><h2>پانی</h2><div class="kv"><span class="big">${fmt(R.waterL,1)}</span><span class="unit">L</span></div><p>تقریباً <b class="n">${Math.round(R.waterL/.25)}</b> گلاس روزانہ، ورزش والے دن ہر گھنٹے پر 0.5 لیٹر مزید۔</p><p class="how">35 ملی لیٹر فی کلو وزن (عام اندازہ)</p></div>
 <div class="card res" style="--i:4"><h2>باڈی فیٹ <small>US Navy</small></h2>${R.bf!=null?`<div class="kv"><span class="big">${fmt(R.bf,1)}%</span><span class="chip" style="background:var(--hero)">${bfCat(R.bf,R.male)}</span></div><p>چربی: <b class="n">${fmt(R.w*R.bf/100,1)}</b> کلو · باقی جسم (مسل، ہڈیاں، پانی): <b class="n">${fmt(R.w*(1-R.bf/100),1)}</b> کلو</p>`:`<p class="mut">کمر اور گردن${R.male?'':'، کولہوں'} کا ناپ ڈالیں (کمر گردن سے بڑی ہونی چاہیے)۔</p>`}<p class="how">کمر، گردن${R.male?'':'، کولہے'} اور قد سے اندازہ، ±3–4٪ فرق ممکن۔</p></div>
 <div class="card res" style="--i:5"><h2>مثالی وزن</h2><div class="list"><div class="li"><span class="grow">Devine</span><b class="n">${fmt(R.devine,1)} kg</b></div><div class="li"><span class="grow">Robinson</span><b class="n">${fmt(R.robinson,1)} kg</b></div><div class="li"><span class="grow">صحت مند BMI حد</span><b class="n">${fmt(R.lo,0)}–${fmt(R.hi,0)} kg</b></div></div><p class="how">قد کے حساب سے فارمولے۔ مسل والے لوگوں کے لیے BMI زیادہ دکھا سکتا ہے۔</p></div>
 <div class="card res" style="--i:6"><h2>کمر اور قد کا تناسب</h2>${R.whtr?`<div class="kv"><span class="big">${fmt(R.whtr,2)}</span><span class="chip" style="background:${whtrCat(R.whtr)[1]}">${whtrCat(R.whtr)[0]}</span></div><p>ہدف: کمر <b class="n">${fmt(R.h/2,0)}</b> سینٹی میٹر سے کم۔ ${R.whtr>=.5?`آپ کو تقریباً <b class="n">${fmt(num(P.waist)-R.h/2,0)}</b> سینٹی میٹر کم کرنا ہے۔`:''}</p>`:'<p class="mut">کمر کا ناپ ڈالیں۔</p>'}<p class="how">پیٹ کی چربی کا BMI سے بہتر اشارہ: 0.5 سے کم صحت مند۔</p></div>
 <div class="card res" style="--i:7"><h2>وزن کا ہدف</h2><p>ہدف <b class="n">${fmt(R.tgt,1)}</b> کلو تک: <b class="n">${fmt(R.toLose,1)}</b> کلو${R.weeks?`، موجودہ رفتار سے تقریباً <b class="n">${Math.ceil(R.weeks)}</b> ہفتے`:''}۔</p>
  <div class="list"><div class="li"><span class="grow">پہلا قدم: 5٪ کمی</span><b class="n">${fmt(m5,1)} kg</b></div><div class="li"><span class="grow">دوسرا قدم: 10٪ کمی</span><b class="n">${fmt(m10,1)} kg</b></div></div>
  <p class="tip">جسم کا 5–10٪ وزن کم ہونے سے عام طور پر جگر کی چربی، شوگر اور بلڈ پریشر میں واضح بہتری آتی ہے۔ اپنے ڈاکٹر سے چیک اپ کرواتے رہیں۔</p></div>
 <div class="card res" style="--i:8"><h2>دل کی دھڑکن کے زون</h2><p>زیادہ سے زیادہ: <b class="n">${Math.round(R.hrmax)}</b> bpm</p><div class="zones">${zs.map(z=>`<div><span>${z[2]}</span><div class="bar"><i style="width:${z[1]*100}%;background:${z[3]}"></i></div><b class="n">${Math.round(R.hrmax*z[0])}–${Math.round(R.hrmax*z[1])}</b></div>`).join('')}</div><p class="how">Tanaka: 208 − 0.7 × عمر۔ چربی کے لیے زیادہ تر کارڈیو زون 2 میں کریں۔</p></div>
 <div class="card res" style="--i:9"><h2>1RM <small>ایک بار اٹھانے کی طاقت</small></h2><div class="f"><label>وزن (کلو)<input type="number" inputmode="decimal" id="rmW" value="${store.get('rmW',10)}"></label><label>ریپس<input type="number" inputmode="numeric" id="rmR" value="${store.get('rmR',8)}"></label></div><div id="rmOut"></div><p class="how">Epley: وزن × (1 + ریپس ÷ 30)</p></div>`;
 const rm=()=>{const w=num($('#rmW').value),r=num($('#rmR').value);store.set('rmW',w);store.set('rmR',r);const one=w*(1+r/30);$('#rmOut').innerHTML=w>0&&r>0?`<p>اندازہ 1RM: <b class="mid">${fmt(one,1)}</b> kg</p><div class="list">${[[.75,'10 ریپس کے لیے'],[.8,'8 ریپس کے لیے'],[.85,'6 ریپس کے لیے']].map(x=>`<div class="li"><span class="grow">${x[1]}</span><b class="n">${fmt(one*x[0],1)} kg</b></div>`).join('')}</div>`:''};
 $('#rmW').addEventListener('input',rm);$('#rmR').addEventListener('input',rm);rm();
}

/* ---------- exercise library ---------- */
let exCat='all',exSel=0;
function renderExList(){
 const q=$('#exQ').value.trim().toLowerCase();
 const list=EXD.map((d,i)=>[d,i]).filter(([d])=>(exCat==='all'||d.cat.includes(exCat))&&(!q||(d.ur+' '+d.en+' '+d.mus).toLowerCase().includes(q)));
 $('#exList').innerHTML=list.length?list.map(([d,i])=>`<button type="button" class="exCard" data-ex="${i}" aria-pressed="${i===exSel}"><b>${d.ur}</b><small>${d.en}</small></button>`).join(''):'<p class="empty">کوئی ورزش نہیں ملی۔</p>';
}
function renderExInfo(){
 const d=EXD[exSel];const R=calc(Object.assign({},P,{kg:curKg()}));
 $('#exTitle').textContent=d.ur;
 const hr=d.cardio&&R.ok?`<p class="tip">آپ کا چربی جلانے والا زون (زون 2): <b class="n">${Math.round(R.hrmax*.6)}–${Math.round(R.hrmax*.7)}</b> دھڑکن فی منٹ۔ اتنی رفتار رکھیں کہ بات کر سکیں مگر گانا نہ گا سکیں۔</p>`:'';
 $('#exInfo').innerHTML=`<h2>${d.ur} <small>${d.en}</small></h2><p class="mut">کام کرنے والے پٹھے: ${d.mus}</p><span class="pill">${d.sets}</span>
 <h3>${d.cardio?'طریقہ اور مشورے':'طریقہ'}</h3><ol>${d.steps.map(s=>`<li>${s}</li>`).join('')}</ol><h3>عام غلطیاں</h3><ul class="bad">${d.bad.map(s=>`<li>${s}</li>`).join('')}</ul>${d.tip?`<p class="tip">${d.tip}</p>`:''}${hr}`;
}
function selectEx(i,scroll){exSel=i;renderExList();renderExInfo();if(GL.ok&&mode==='ex'){setEx(i);autoRot=false;setRotBtn();setPlayBtn()}if(scroll)$('.exStage').scrollIntoView({behavior:'smooth',block:'start'})}
function setRotBtn(){const b=$('#cRot');if(b)b.setAttribute('aria-pressed',autoRot)}
function setPlayBtn(){$('#cPlay').textContent=playing?'⏸ روکیں':'▶ چلائیں'}
function bindEx(){
 $('#exCats').innerHTML=CATS.map(([k,t])=>`<button type="button" data-cat="${k}" aria-pressed="${k===exCat}">${t}</button>`).join('');
 $('#exCats').addEventListener('click',e=>{const b=e.target.closest('[data-cat]');if(!b)return;exCat=b.dataset.cat;$$('#exCats button').forEach(x=>x.setAttribute('aria-pressed',x===b));renderExList()});
 $('#exQ').addEventListener('input',renderExList);
 $('#exList').addEventListener('click',e=>{const b=e.target.closest('[data-ex]');if(b)selectEx(+b.dataset.ex,innerWidth<900)});
 $('#cPlay').addEventListener('click',()=>{playing=!playing;setPlayBtn()});
 $('#cSlow').addEventListener('click',e=>{speed=speed===1?.45:1;e.currentTarget.setAttribute('aria-pressed',speed<1)});
 $('#cRot').addEventListener('click',()=>{autoRot=!autoRot;setRotBtn()});
 $$('[data-view]').forEach(b=>b.addEventListener('click',()=>{autoRot=false;setRotBtn();if(b.dataset.view==='front'){yaw=0;pitch=.1}else{yaw=Math.PI/2;pitch=.12}}));
}

/* ---------- smart planner ---------- */
let split=null;
function nextSplit(){const s=sessions.slice().sort((a,b)=>a.d<b.d?-1:1);if(!s.length)return 'A';const l=s[s.length-1].split;return {A:'B',B:'C',C:'A'}[l]||'A'}
function history(id){const out=[];for(const s of sessions.slice().sort((a,b)=>a.d<b.d?1:-1))for(const it of s.items)if(it.id===id)out.push(it);return out}
function suggest(c){
 const h=history(c.id),last=h[0];const U={kg:'kg',bw:'ریپس',s:'سیکنڈ',min:'منٹ'};
 if(!last)return {sets:c.s,reps:c.lo,kg:c.k0||0,why:'پہلی بار: آرام دہ وزن سے شروع کریں، تکنیک پر دھیان دیں۔'};
 if(c.u==='kg'){
  if(last.reps>=c.hi)return {sets:c.s,reps:c.lo,kg:r05(last.kg+c.inc),why:`پچھلی بار ${c.hi} ریپس پورے ہوئے: وزن ${c.inc} کلو بڑھائیں۔`};
  if(last.reps<c.lo){if(h[1]&&h[1].reps<c.lo&&h[1].kg===last.kg)return {sets:c.s,reps:c.lo,kg:r05(last.kg*.9),why:'دو بار ہدف سے کم ریپس: وزن 10٪ کم کر کے فارم ٹھیک کریں۔'};return {sets:c.s,reps:c.lo,kg:last.kg,why:'پچھلی بار ہدف سے کم: اسی وزن پر دوبارہ کوشش کریں۔'}}
  return {sets:c.s,reps:Math.min(c.hi,last.reps+1),kg:last.kg,why:'اسی وزن پر ایک ریپ زیادہ کریں۔'}}
 if(last.reps>=c.hi){if((last.sets||c.s)<4&&c.u!=='min')return {sets:(last.sets||c.s)+1,reps:c.lo,kg:0,why:'ہدف پورا ہوا: ایک سیٹ بڑھائیں۔'};return {sets:last.sets||c.s,reps:c.hi,kg:0,why:'بہترین! اب مشکل طریقہ آزمائیں یا آہستہ کریں۔'}}
 return {sets:last.sets||c.s,reps:Math.min(c.hi,last.reps+c.inc),kg:0,why:`پچھلی بار ${last.reps} ${U[c.u]}: اس بار ${c.inc} زیادہ۔`};
}
function renderPlanner(){
 if(!split)split=nextSplit();
 $('#splitSeg').innerHTML=Object.entries(SPLITS).map(([k,v])=>`<button type="button" data-split="${k}" aria-pressed="${k===split}">${v.ur}${k===nextSplit()?' ★':''}</button>`).join('');
 const U={kg:'ریپس',bw:'ریپس',s:'سیکنڈ',min:'منٹ'};
 $('#planList').innerHTML=SPLITS[split].items.map((c,j)=>{const d=EXD[EXI[c.id]],g=suggest(c);
  return `<div class="plx" data-j="${j}"><div class="hd"><b>${d.ur}</b><button type="button" class="btn sm soft" data-open="${EXI[c.id]}">3D دیکھیں</button></div>
  <span class="sg">${c.u==='min'?g.reps+' min':g.sets+' × '+g.reps+(c.u==='s'?' s':'')+(c.u==='kg'?' @ '+fmt(g.kg,1)+' kg':'')}</span><span class="why">${g.why}</span>
  <div class="in3"><label>سیٹ<input type="number" inputmode="numeric" data-f="sets" value="${g.sets}"></label><label>${U[c.u]} ${c.u==='min'?'':'فی سیٹ'}<input type="number" inputmode="numeric" data-f="reps" value="${g.reps}"></label>${c.u==='kg'?`<label>وزن (کلو)<input type="number" inputmode="decimal" data-f="kg" value="${g.kg}"></label>`:'<span></span>'}</div></div>`}).join('');
}
function bindPlanner(){
 $('#splitSeg').addEventListener('click',e=>{const b=e.target.closest('[data-split]');if(!b)return;split=b.dataset.split;renderPlanner()});
 $('#planList').addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(b){exSel=+b.dataset.open;location.hash='exercises'}});
 $('#sessSave').addEventListener('click',()=>{
  const items=$$('#planList .plx').map(x=>{const c=SPLITS[split].items[+x.dataset.j];const g=f=>{const i=x.querySelector(`[data-f="${f}"]`);return i?num(i.value):0};return {id:c.id,u:c.u,sets:g('sets'),reps:g('reps'),kg:g('kg')}}).filter(i=>i.sets>0&&i.reps>0);
  if(!items.length){toast('کم از کم ایک ورزش کے ریپس ڈالیں');return}
  const min=num($('#sessMin').value)||45,kcal=Math.round(5*curKg()*min/60);
  sessions.push({d:today(),split,items,min,kcal});const l=plan.log[today()]=plan.log[today()]||{};l.g=1;save();split=null;renderPlanner();renderPlanTop();renderCal();toast('ورزش محفوظ ہو گئی، اگلی بار کا پلان تیار ہے');
 });
}

/* ---------- 48-day tracker ---------- */
let selDay=null;
function renderPlanTop(){const pi=planInfo();$('#planTop').innerHTML=[
 [pi.before?'شروع نہیں ہوا':pi.day+' / '+pi.tot,'آج کا دن'],[pi.done,'مکمل دن'],[pi.streak,'لگاتار دن'],[dLabel(pi.end),'اختتام']
].map((x,i)=>`<div class="card" style="--i:${i};background:var(--bg)"><div class="mid">${x[0]}</div><p class="mut">${x[1]}</p></div>`).join('')}
function renderCal(){
 const tot=Math.max(1,Math.min(365,num(plan.days)||48)),t=today();if(!selDay)selDay=t;
 let h='';const off=(parseD(plan.start).getDay()+6)%7;
 h+=['پیر','منگل','بدھ','جمعرات','جمعہ','ہفتہ','اتوار'].map(x=>`<span class="mut" style="text-align:center;font-size:11px">${x}</span>`).join('');
 for(let k=0;k<off;k++)h+='<span></span>';
 for(let k=0;k<tot;k++){const d=addDays(plan.start,k),s=score(d);h+=`<button type="button" data-day="${d}" class="${d===t?'today ':''}${d===selDay?'sel ':''}${d>t?'fut':''}" aria-label="دن ${k+1}، ${s} میں سے 4"><i style="height:${s*25}%"></i><span>${k+1}<br><small style="font-size:9px">${parseD(d).getDate()}/${parseD(d).getMonth()+1}</small></span></button>`}
 $('#cal').innerHTML=h;
 $('#dayBox').innerHTML=`<h3>${dLabel(selDay)}${selDay===t?' (آج)':''}</h3>${selDay>t?'<p class="mut">یہ دن ابھی نہیں آیا۔</p>':checksHtml(selDay)}`;
}
function bindPlan(){
 $('#ps').value=plan.start;$('#pd').value=plan.days;
 $('#ps').addEventListener('change',e=>{if(e.target.value){plan.start=e.target.value;save();renderPlanTop();renderCal()}});
 $('#pd').addEventListener('input',e=>{const v=Math.round(num(e.target.value));if(v>=7&&v<=365){plan.days=v;save();renderPlanTop();renderCal()}});
 $('#cal').addEventListener('click',e=>{const b=e.target.closest('[data-day]');if(!b)return;selDay=b.dataset.day;renderCal()});
}

/* ---------- logs ---------- */
function drawW(){const sw=weights.slice().sort((a,b)=>a.d<b.d?-1:1);lineChart($('#wChart'),sw.map(x=>({t:parseD(x.d).getTime(),y:x.kg,l:dLabel(x.d)})),{target:num(P.target)||null,tlabel:'ہدف'})}
function renderW(){drawW();const sw=weights.map((x,i)=>[x,i]).sort((a,b)=>a[0].d<b[0].d?1:-1);
 $('#wList').innerHTML=sw.length?sw.slice(0,12).map(([x,i])=>`<div class="li"><span class="grow">${dLabel(x.d)}</span><b class="n">${fmt(x.kg,1)} kg</b><button type="button" data-delw="${i}" aria-label="حذف کریں">×</button></div>`).join(''):'<p class="empty">ابھی کوئی وزن درج نہیں۔ ہفتے میں ایک بار، صبح خالی پیٹ وزن کریں۔</p>'}
function cKcal(c){let met=MET[c.t];const sp=c.km&&c.min?c.km/(c.min/60):0;if(c.t==='walk'&&sp)met=sp<4.8?3.3:sp<5.6?3.8:sp<6.4?4.3:5.0;if(c.t==='run'&&sp)met=Math.max(6,.98*sp+.5);return Math.round(met*curKg()*c.min/60)}
function pace(c){return c.km>0?c.min/c.km:null}
const fmtPace=p=>{const m=Math.floor(p),s=Math.round((p-m)*60);return m+':'+pad(s===60?59:s)};
function drawC(){const rw=cardio.filter(c=>(c.t==='run'||c.t==='walk')&&c.km>0).sort((a,b)=>a.d<b.d?-1:1);
 lineChart($('#cChart'),rw.map(c=>({t:parseD(c.d).getTime(),y:Math.round(pace(c)*10)/10,l:dLabel(c.d)})),{h:150,empty:'دوڑ یا واک کے 2 اندراج ہوں تو رفتار کا گراف بنے گا۔'})}
function renderC(){
 const wk=[];for(let k=5;k>=0;k--){const end=addDays(today(),-7*k),st=addDays(end,-6);let km=0,mn=0;for(const c of cardio)if(c.d>=st&&c.d<=end){km+=c.km||0;mn+=c.min}wk.push({l:dLabel(st),km,mn})}
 const mx=Math.max(1,...wk.map(w=>w.km));
 $('#cBars').innerHTML=wk.map(w=>`<div><span class="mut">${w.l}</span><div class="bar"><i style="width:${(w.km/mx*100).toFixed(0)}%"></i></div><b class="n">${fmt(w.km,1)}</b></div>`).join('');
 drawC();
 const cs=cardio.map((c,i)=>[c,i]).sort((a,b)=>a[0].d<b[0].d?1:-1);
 $('#cList').innerHTML=cs.length?cs.slice(0,12).map(([c,i])=>{const p=pace(c);return `<div class="li"><span class="grow">${dLabel(c.d)} · ${CT[c.t]}</span><span class="n">${c.km?fmt(c.km,2)+' km · ':''}${fmt(c.min)} min${p?' · '+fmtPace(p)+'/km':''} · ${c.kcal} kcal</span><button type="button" data-delc="${i}" aria-label="حذف کریں">×</button></div>`}).join(''):'<p class="empty">ابھی کوئی کارڈیو درج نہیں۔</p>';
}
function cPreview(){const c={t:$('#ct').value,km:num($('#ck').value),min:num($('#cm').value)};if(!c.min){$('#cPrev').textContent='';return}const p=pace(c);$('#cPrev').innerHTML=`${p?'رفتار <b class="n">'+fmtPace(p)+'</b> منٹ فی کلومیٹر · <b class="n">'+fmt(c.km/(c.min/60),1)+'</b> km/h · ':''}تقریباً <b class="n">${cKcal(c)}</b> کیلوری`}
function renderS(){
 const ss=sessions.map((s,i)=>[s,i]).sort((a,b)=>a[0].d<b[0].d?1:-1);
 const from=addDays(today(),-27),n=sessions.filter(s=>s.d>=from).length;
 const vol=s=>s.items.reduce((a,it)=>a+(it.u==='kg'?it.sets*it.reps*it.kg:0),0);
 $('#sStats').innerHTML=`<p>پچھلے 4 ہفتوں میں <b class="n">${n}</b> سیشن · ہدف ہفتے میں 3</p>`;
 $('#sList').innerHTML=ss.length?ss.slice(0,10).map(([s,i])=>`<div class="li"><span class="grow">${dLabel(s.d)} · ${SPLITS[s.split]?SPLITS[s.split].ur:''}</span><span class="n">${s.items.length} ex · ${fmt(vol(s))} kg vol · ${s.min} min</span><button type="button" data-dels="${i}" aria-label="حذف کریں">×</button></div>`).join(''):'<p class="empty">پلانر میں ورزش محفوظ کریں تو یہاں آئے گی۔</p>';
}
function bindLog(){
 $('#wd').value=today();$('#cd').value=today();
 $('#wf').addEventListener('submit',e=>{e.preventDefault();const kg=num($('#wk').value),d=$('#wd').value||today();if(kg<25||kg>350){toast('درست وزن ڈالیں');return}
  const ex=weights.findIndex(w=>w.d===d);if(ex>=0)weights[ex].kg=kg;else weights.push({d,kg});P.kg=kg;store.set('profile',P);isSample=false;save();$('#wk').value='';renderW();toast('وزن محفوظ ہو گیا')});
 $('#cf').addEventListener('submit',e=>{e.preventDefault();const c={d:$('#cd').value||today(),t:$('#ct').value,km:num($('#ck').value),min:num($('#cm').value)};if(c.min<=0||c.min>600){toast('درست وقت ڈالیں');return}
  c.kcal=cKcal(c);cardio.push(c);const l=plan.log[c.d]=plan.log[c.d]||{};l.g=1;save();$('#ck').value='';$('#cm').value='';cPreview();renderC();toast('کارڈیو محفوظ ہو گیا')});
 for(const id of ['#ct','#ck','#cm'])$(id).addEventListener('input',cPreview);
 document.addEventListener('click',e=>{const a=e.target.closest('[data-delw],[data-delc],[data-dels]');if(!a)return;
  if(a.dataset.delw!=null){weights.splice(+a.dataset.delw,1);save();renderW()}if(a.dataset.delc!=null){cardio.splice(+a.dataset.delc,1);save();renderC()}if(a.dataset.dels!=null){sessions.splice(+a.dataset.dels,1);save();renderS()}});
 const dump=()=>JSON.stringify({app:'SehatFit3D',v:1,profile:P,weights,cardio,sessions,water,plan});
 $('#bCopy').addEventListener('click',async()=>{const t=dump();$('#bTxt').value=t;try{await navigator.clipboard.writeText(t);toast('کاپی ہو گیا')}catch(err){$('#bTxt').select();toast('نیچے سے متن کاپی کریں')}});
 $('#bDown').addEventListener('click',()=>{const t=dump();$('#bTxt').value=t;if(window.self!==window.top){toast('اس پریویو میں ڈاؤن لوڈ نہیں ہوتا، نیچے کا متن کاپی کر لیں');return}try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'application/json'}));a.download='sehatfit-backup-'+today()+'.json';document.body.appendChild(a);a.click();a.remove();toast('فائل ڈاؤن لوڈ ہو رہی ہے')}catch(err){toast('ڈاؤن لوڈ نہیں ہو سکا، متن کاپی کریں')}});
 $('#bImp').addEventListener('click',()=>{try{const o=JSON.parse($('#bTxt').value);if(o.app!=='SehatFit3D')throw 0;P=Object.assign({},DEF,o.profile||{});weights=o.weights||[];cardio=o.cardio||[];sessions=o.sessions||[];water=o.water||{};plan=Object.assign({start:'2026-12-14',days:48,log:{}},o.plan||{});store.set('profile',P);save();isSample=false;
  ['age','hcm','ft','inch','kg','waist','neck','hip','target','act','goal'].forEach(k=>$('#p-'+k).value=P[k]);$('#ps').value=plan.start;$('#pd').value=plan.days;toast('ڈیٹا واپس آ گیا');go(cur0())}catch(err){toast('یہ درست بیک اپ نہیں')}});
}

/* ---------- routing ---------- */
const VIEWS=['dashboard','calc','exercises','plan','log'];
const cur0=()=>{const h=location.hash.slice(1);return VIEWS.includes(h)?h:'dashboard'};
function go(v){
 $$('.view').forEach(s=>s.hidden=s.id!=='v-'+v);
 $$('nav.tabs button').forEach(b=>b.setAttribute('aria-current',b.dataset.go===v?'page':'false'));
 if(v==='dashboard')renderDash();if(v==='calc')renderCalc();if(v==='exercises'){renderExList();renderExInfo()}if(v==='plan'){renderPlanner();renderPlanTop();renderCal()}if(v==='log'){renderW();renderC();renderS()}
 if(GL.ok){if(v==='dashboard'){$('#stageDash').appendChild(canvas);mode='dash';setEx(cur);autoRot=!matchMedia('(prefers-reduced-motion: reduce)').matches;dashLabel()}
  else if(v==='exercises'){$('#stageEx').appendChild(canvas);mode='ex';setEx(exSel);autoRot=false;setRotBtn();setPlayBtn()}fitGL()}
 window.scrollTo(0,0);
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(!b)return;if(b.id==='dExBtn')exSel=cur;const v=b.dataset.go;if(location.hash==='#'+v)go(v);else location.hash=v});
addEventListener('hashchange',()=>go(cur0()));

/* ---------- start ---------- */
const cntEl=$('#cCnt');
bindProfile();bindEx();bindPlanner();bindPlan();bindLog();
const glOk=initGL();
if(glOk){$$('.stage .ph').forEach(p=>p.remove());const ro=new ResizeObserver(fitGL);ro.observe($('#stageDash'));ro.observe($('#stageEx'));cur=(Math.max(0,planInfo().n-1))%EXD.length}
else $$('.stage .ph').forEach(p=>p.textContent='3D دیکھنے کے لیے انٹرنیٹ اور WebGL والا براؤزر چاہیے (جیسے Chrome)۔ باقی سب فیچر کام کر رہے ہیں۔');
const cro=new ResizeObserver(()=>{if(!$('#v-log').hidden){drawW();drawC()}});cro.observe($('#wChart'));
go(cur0());
