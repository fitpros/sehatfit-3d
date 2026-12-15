/* ---------- SehatFit phone app: merge phone/watch health data into the log ----------
   Pure function, no page access, so it can be tested on its own.
   st  = {steps:{date:n}, cardio:[...], plan:{log:{}}, prev:{date:n}}  (prev = what the phone gave last time)
   data = {days:[{d,steps,meters,kcal}], sessions:[{id,d,kind,min,meters,kcal}]} from the native plugin
   opt = {from:'YYYY-MM-DD', to:'YYYY-MM-DD', kg:number, met:{walk,run,bike,ell,gym}}
   Manual entries are never changed or removed; only entries marked src:'hc' are replaced. */
function hcMerge(st,data,opt){
 const DAY=/^\d{4}-\d{2}-\d{2}$/,KINDS=['walk','run','bike','ell','gym'];
 const n=(v,lo,hi)=>{v=Number(v);return Number.isFinite(v)&&v>=lo&&v<=hi?v:null};
 const okD=d=>typeof d==='string'&&DAY.test(d)&&d>=opt.from&&d<=opt.to;
 let changed=false;
 const days=Array.isArray(data&&data.days)?data.days.slice(0,62):[];
 for(const x of days){
  if(!x||!okD(x.d))continue;
  const s=n(x.steps,0,100000);if(s==null)continue;const v=Math.round(s);
  const cur=st.steps[x.d]||0,prev=st.prev[x.d];
  // take the phone's number when it is higher, or when the day still shows the phone's last number
  if(v>0&&(v>cur||(prev!=null&&cur===prev))&&cur!==v){st.steps[x.d]=v;changed=true}
  st.prev[x.d]=v;
 }
 const keep=st.cardio.filter(c=>!(c&&c.src==='hc'&&c.d>=opt.from&&c.d<=opt.to));
 const before=st.cardio.filter(c=>c&&c.src==='hc'&&c.d>=opt.from&&c.d<=opt.to).map(c=>c.hid+'|'+c.min+'|'+c.km+'|'+c.kcal).sort().join(',');
 const seen=new Set(),add=[];
 const ss=Array.isArray(data&&data.sessions)?data.sessions.slice(0,300):[];
 for(const x of ss){
  if(!x||!okD(x.d))continue;
  const id=String(x.id==null?'':x.id).slice(0,80);if(!id||seen.has(id))continue;
  const min=n(x.min,1,600);if(min==null)continue;
  const t=KINDS.includes(x.kind)?x.kind:'gym';
  const m=n(x.meters,0,300000),k=n(x.kcal,0,5000);
  const km=m?Math.round(m/10)/100:0;
  const kcal=k&&k>0?Math.round(k):Math.round(((opt.met&&opt.met[t])||5)*(opt.kg||70)*min/60);
  seen.add(id);add.push({d:x.d,t,km,min:Math.round(min),kcal,src:'hc',hid:id});
 }
 const after=add.map(c=>c.hid+'|'+c.min+'|'+c.km+'|'+c.kcal).sort().join(',');
 if(before!==after){st.cardio.length=0;st.cardio.push(...keep,...add);changed=true}
 for(const c of add){const l=st.plan.log[c.d]=st.plan.log[c.d]||{};if(!l.g){l.g=1;changed=true}}
 return changed;
}
