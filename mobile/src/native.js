/* ---------- SehatFit phone app layer (Android + iPhone build only, never on the website) ----------
   Reads steps, distance, active calories and workouts that the phone and watch already record
   (Health Connect on Android, Apple Health on iPhone) and adds them to this profile's log.
   Read-only: the app never writes to Health Connect or Apple Health. */
Object.assign(TX,{
 ph_title:["فون اور گھڑی","Phone and watch","الهاتف والساعة","Téléphone et montre","Telefon ve saat","Телефон и часы"],
 ph_src_a:["Health Connect","Health Connect","Health Connect","Health Connect","Health Connect","Health Connect"],
 ph_src_i:["Apple Health","Apple Health","Apple Health","Apple Health","Apple Health","Apple Health"],
 ph_intro:["{0} سے آپ کے قدم، فاصلہ، کیلوریز اور ورزش خود بخود یہاں آ جائیں گے۔ ایپ صرف پڑھتی ہے، کچھ لکھتی یا بدلتی نہیں۔","Your steps, distance, calories and workouts come in from {0} by themselves. The app only reads; it never writes or changes anything there.","ستصل خطواتك ومسافتك وسعراتك وتمارينك من {0} تلقائيًا. التطبيق يقرأ فقط ولا يكتب أو يغيّر شيئًا.","Vos pas, distance, calories et séances arrivent tout seuls depuis {0}. L'app lit seulement, elle n'écrit ni ne modifie rien.","Adımlarınız, mesafeniz, kalorileriniz ve antrenmanlarınız {0} üzerinden kendiliğinden gelir. Uygulama yalnızca okur, hiçbir şey yazmaz veya değiştirmez.","Шаги, расстояние, калории и тренировки приходят из {0} сами. Приложение только читает и ничего там не меняет."],
 ph_connect:["جوڑیں","Connect","ربط","Connecter","Bağla","Подключить"],
 ph_sync:["ابھی تازہ کریں","Sync now","مزامنة الآن","Synchroniser","Şimdi eşitle","Обновить"],
 ph_last:["آخری بار: {0}","Last sync: {0}","آخر مزامنة: {0}","Dernière synchro : {0}","Son eşitleme: {0}","Обновлено: {0}"],
 ph_today:["آج: {0} قدم","Today: {0} steps","اليوم: {0} خطوة","Aujourd'hui : {0} pas","Bugün: {0} adım","Сегодня: {0} шагов"],
 ph_none:["ابھی جڑا نہیں","Not connected yet","غير مرتبط بعد","Pas encore connecté","Henüz bağlı değil","Ещё не подключено"],
 ph_denied:["اجازت نہیں ملی۔ دوبارہ \"جوڑیں\" دبائیں یا {0} کی سیٹنگ میں SehatFit کو اجازت دیں۔","Access was not given. Press Connect again, or allow SehatFit in {0} settings.","لم يُمنح الإذن. اضغط ربط مرة أخرى أو اسمح لـ SehatFit في إعدادات {0}.","Accès refusé. Appuyez à nouveau sur Connecter ou autorisez SehatFit dans les réglages de {0}.","İzin verilmedi. Tekrar Bağla'ya basın veya {0} ayarlarında SehatFit'e izin verin.","Доступ не дан. Нажмите «Подключить» ещё раз или разрешите SehatFit в настройках {0}."],
 ph_install:["اس فون پر Health Connect نہیں ملا یا اپڈیٹ چاہیے۔","Health Connect is missing or needs an update on this phone.","تطبيق Health Connect غير موجود أو يحتاج إلى تحديث.","Health Connect est absent ou doit être mis à jour.","Health Connect bu telefonda yok veya güncellenmeli.","Health Connect не установлен или требует обновления."],
 ph_get:["Health Connect لیں","Get Health Connect","تثبيت Health Connect","Installer Health Connect","Health Connect'i yükle","Установить Health Connect"],
 ph_unsup:["یہ فون صحت کا ڈیٹا شیئر نہیں کرتا۔ قدم آپ خود لکھ سکتے ہیں۔","This phone can't share health data. You can still type your steps.","هذا الهاتف لا يشارك بيانات الصحة. يمكنك كتابة خطواتك يدويًا.","Ce téléphone ne partage pas de données santé. Vous pouvez saisir vos pas.","Bu telefon sağlık verisi paylaşamıyor. Adımlarınızı elle yazabilirsiniz.","Этот телефон не передаёт данные о здоровье. Шаги можно ввести вручную."],
 ph_tip:["قدم گننے کے لیے فون یا گھڑی کی صحت ایپ (مثلاً Google Fit، Samsung Health، Fitbit) کو بھی {0} سے جوڑیں۔","To count steps, your phone or watch health app (for example Google Fit, Samsung Health or Fitbit) must also be linked to {0}.","لحساب الخطوات يجب ربط تطبيق الصحة في الهاتف أو الساعة أيضًا بـ {0}.","Pour compter les pas, l'app santé du téléphone ou de la montre doit aussi être reliée à {0}.","Adım saymak için telefon veya saat sağlık uygulamanız da {0}'e bağlı olmalı.","Чтобы считать шаги, приложение здоровья телефона или часов тоже должно быть связано с {0}."],
 ph_tip_i:["iPhone اور Apple Watch قدم اور ورزش خود Apple Health میں رکھتے ہیں۔","iPhone and Apple Watch already keep steps and workouts in Apple Health.","يحفظ iPhone وApple Watch الخطوات والتمارين في Apple Health تلقائيًا.","L'iPhone et l'Apple Watch enregistrent déjà pas et séances dans Apple Health.","iPhone ve Apple Watch adımları ve antrenmanları zaten Apple Health'e kaydeder.","iPhone и Apple Watch уже сохраняют шаги и тренировки в Apple Health."],
 ph_need_acct:["پہلے پروفائل بنائیں یا لاگ اِن کریں۔","Create a profile or log in first.","أنشئ ملفًا أو سجّل الدخول أولًا.","Créez un profil ou connectez-vous d'abord.","Önce profil oluşturun veya giriş yapın.","Сначала создайте профиль или войдите."],
 ph_added:["فون/گھڑی کا ڈیٹا شامل ہو گیا","Phone and watch data added","تمت إضافة بيانات الهاتف والساعة","Données ajoutées","Telefon ve saat verisi eklendi","Данные добавлены"],
 ph_fail:["ابھی ڈیٹا نہیں پڑھ سکے، تھوڑی دیر بعد کوشش کریں۔","Couldn't read the data just now. Try again in a little while.","تعذّرت القراءة الآن. حاول لاحقًا.","Lecture impossible pour l'instant. Réessayez plus tard.","Veri şu an okunamadı. Biraz sonra tekrar deneyin.","Не удалось прочитать данные. Попробуйте позже."],
 pw_forgot:["پاس ورڈ بھول گئے؟","Forgot password?","نسيت كلمة المرور؟","Mot de passe oublié ?","Şifreni mi unuttun?","Забыли пароль?"],
 pw_need_email:["پہلے اوپر اپنی ای میل لکھیں، پھر یہ بٹن دبائیں۔","Type your email above first, then tap this again.","اكتب بريدك أعلاه أولًا ثم اضغط هنا مرة أخرى.","Saisissez d'abord votre e-mail ci-dessus, puis réessayez.","Önce yukarıya e-postanızı yazın, sonra tekrar dokunun.","Сначала введите e-mail выше, затем нажмите снова."],
 pw_sent:["اگر اس ای میل کا اکاؤنٹ ہے تو نیا پاس ورڈ بنانے کا لنک بھیج دیا ہے۔ ای میل (اور Spam) دیکھیں، نیا پاس ورڈ بنائیں، پھر یہاں لاگ اِن کریں۔","If an account uses this email, a link to set a new password is on its way. Check your email (and Spam), set a new password, then log in here.","إذا كان هناك حساب بهذا البريد فقد أُرسل رابط لتعيين كلمة مرور جديدة. افحص بريدك (والبريد المزعج) ثم سجّل الدخول.","Si un compte utilise cet e-mail, un lien pour choisir un nouveau mot de passe a été envoyé. Vérifiez vos e-mails (et les spams), puis connectez-vous.","Bu e-postayla bir hesap varsa yeni şifre bağlantısı gönderildi. E-postanızı (ve Spam'i) kontrol edin, sonra giriş yapın.","Если есть аккаунт с этим e-mail, мы отправили ссылку для нового пароля. Проверьте почту (и спам), затем войдите."],
 pw_fail:["ابھی لنک نہیں بھیج سکے۔ انٹرنیٹ دیکھ کر دوبارہ کوشش کریں۔","Couldn't send the link just now. Check the internet and try again.","تعذّر إرسال الرابط الآن. تحقق من الإنترنت وحاول مجددًا.","Impossible d'envoyer le lien pour l'instant. Vérifiez Internet et réessayez.","Bağlantı şu an gönderilemedi. İnterneti kontrol edip tekrar deneyin.","Не удалось отправить ссылку. Проверьте интернет и попробуйте снова."],
 ph_priv:["رازداری","Privacy","الخصوصية","Confidentialité","Gizlilik","Конфиденциальность"],
 ct_gym:["ورزش (فون/گھڑی)","Workout (phone/watch)","تمرين (الهاتف/الساعة)","Séance (téléphone/montre)","Antrenman (telefon/saat)","Тренировка (телефон/часы)"]
});
if(typeof MET==='object'&&MET&&MET.gym==null)MET.gym=5.0;
const PH=(()=>{
 const C=window.Capacitor;
 if(!C||typeof C.isNativePlatform!=='function'||!C.isNativePlatform())return null;
 const plug=(C.Plugins&&C.Plugins.SehatHealth)||(typeof C.registerPlugin==='function'?C.registerPlugin('SehatHealth'):null);
 if(!plug)return null;
 const plat=C.getPlatform();
 return {plug,plat,src:()=>t(plat==='ios'?'ph_src_i':'ph_src_a'),st:{available:false,reason:'',granted:false},busy:false,lastTry:0,err:''};
})();
const phKey=k=>UID?'u.'+UID+'.ph.'+k:null;
const phGet=(k,d)=>{const key=phKey(k);return key?GS.get(key,d):d};
const phSet=(k,v)=>{const key=phKey(k);if(key)GS.set(key,v)};
async function phStatus(){if(!PH)return null;try{const r=await PH.plug.status();PH.st={available:!!r.available,reason:String(r.reason||''),granted:!!r.granted}}catch(e){PH.st={available:false,reason:'error',granted:false}}return PH.st}
async function phSync(manual){
 if(!PH||PH.busy)return;
 if(!me()){if(manual)toast(t('ph_need_acct'));return}
 const now=Date.now();if(!manual&&now-PH.lastTry<60000)return;PH.lastTry=now;
 PH.busy=true;PH.err='';phCard();
 try{
  await phStatus();if(!PH.st.available||!PH.st.granted)return;
  const N=14,to=today(),from=addDays(to,-(N-1));
  const data=await PH.plug.readDays({days:N});
  const st={steps,cardio,plan,prev:phGet('prev',{})};
  const changed=hcMerge(st,data,{from,to,kg:curKg(),met:MET});
  for(const d of Object.keys(st.prev))if(d<addDays(to,-60))delete st.prev[d];
  phSet('prev',st.prev);phSet('last',new Date().toISOString());
  if(changed){save();if(manual)toast(t('ph_added'));const v=cur0();if(v!=='dashboard')go(v,true)}
 }catch(e){PH.err='fail';if(manual)toast(t('ph_fail'))}
 finally{PH.busy=false;if(!$('#v-dashboard').hidden)renderDash();else phCard()}
}
async function phConnect(){
 if(!PH)return;if(!me()){toast(t('ph_need_acct'));return}
 try{
  await phStatus();
  if(!PH.st.available){if(PH.st.reason==='update_needed'||PH.st.reason==='not_installed')await PH.plug.openStore();phCard();return}
  const r=await PH.plug.requestAccess();PH.st.granted=!!(r&&r.granted);
  if(PH.st.granted)await phSync(true);else{PH.err='denied';phCard()}
 }catch(e){PH.err='fail';phCard()}
}
function phCardHtml(){
 const last=phGet('last',null),src=PH.src(),s=PH.st;
 let body;
 if(!s.available&&(s.reason==='not_installed'||s.reason==='update_needed'))body=`<p class="mut">${t('ph_install')}</p><button class="btn sm" type="button" data-ph="connect">${t('ph_get')}</button>`;
 else if(!s.available&&s.reason)body=`<p class="mut">${t('ph_unsup')}</p>`;
 else if(!s.granted)body=`<p class="mut">${t('ph_intro',src)}</p>${PH.err==='denied'?`<p class="mut" style="color:var(--warn)">${t('ph_denied',src)}</p>`:''}<button class="btn sm" type="button" data-ph="connect">${t('ph_connect')}</button>`;
 else body=`<p>${t('ph_today',nb(steps[today()]||0))}</p><p class="mut">${last?t('ph_last',new Date(last).toLocaleString(DLOC[LANG],{hour:'2-digit',minute:'2-digit',day:'numeric',month:'short'})):t('ph_none')}</p>${PH.err==='fail'?`<p class="mut" style="color:var(--warn)">${t('ph_fail')}</p>`:''}<button class="btn sm" type="button" data-ph="sync"${PH.busy?' disabled':''}>${t('ph_sync')}</button>`;
 const tip=PH.plat==='ios'?t('ph_tip_i'):t('ph_tip',src);
 return `<h2>${t('ph_title')} <small class="sub">${esc(src)}</small></h2>${body}<p class="mut" style="font-size:.85em;margin-top:6px">${tip} <a href="privacy.html">${t('ph_priv')}</a></p>`;
}
function phCard(){
 if(!PH)return;const g=$('#dashGrid');if(!g||$('#v-dashboard').hidden)return;
 let c=$('#phCard');if(!c){c=document.createElement('div');c.className='card';c.id='phCard';c.style.setProperty('--i','2');c.style.animation='none';g.insertBefore(c,g.children[1]||null)}
 c.innerHTML=phCardHtml();
}
if(PH){
 const rd=renderDash;renderDash=function(){rd.apply(this,arguments);phCard()};
 document.addEventListener('click',e=>{const b=e.target.closest('[data-ph]');if(!b)return;if(b.dataset.ph==='connect')phConnect();else phSync(true)});
 addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')phSync(false)});
 setInterval(()=>{if(document.visibilityState==='visible')phSync(false)},15*60*1000);
 phStatus().then(()=>{phCard();phSync(false)});
}

/* Forgot password (phone app): Firebase sends its own reset email; the app never sees the password. */
{
 const lp=loginPanel;
 loginPanel=function(msg){lp.apply(this,arguments);if(!online())return;const f=$('#aLogin');if(!f||$('#aForgot'))return;
  const b=document.createElement('button');b.type='button';b.id='aForgot';b.className='btn soft wide';b.textContent=t('pw_forgot');f.after(b)};
 document.addEventListener('click',async e=>{if(!e.target.closest('#aForgot'))return;
  const em=(($('#aEmail')||{}).value||'').trim();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)){loginPanel(t('pw_need_email'));return}
  try{if(!await fbInit())throw new Error('net');await FB.auth.sendPasswordResetEmail(em);loginPanel(t('pw_sent'))}
  catch(err){loginPanel(err&&err.code==='auth/too-many-requests'?t('too_many'):t('pw_fail'))}
  const i=$('#aEmail');if(i)i.value=em});
}
