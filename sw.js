/* SehatFit 3D service worker: keeps the app shell for offline use. Firebase calls always go to the network. */
const C='sf3d-v25';
const SHELL=['./','./index.html','./manifest.webmanifest','./icon.svg','https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)).catch(()=>{}));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||/googleapis\.com|firebaseio|firebaseapp|identitytoolkit|securetoken|gstatic\.com\/firebasejs/.test(u.href))return;
  if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put('./index.html',cp));return r}).catch(()=>caches.match('./index.html')));return}
  e.respondWith(caches.match(e.request).then(m=>m||fetch(e.request).then(r=>{if(r.ok&&(u.origin===location.origin||/cdnjs|fonts\.(googleapis|gstatic)/.test(u.host))){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r})));
});
