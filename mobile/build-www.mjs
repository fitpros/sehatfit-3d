// Builds the phone app's web folder (www/) from the website source in ../src.
// The website itself (../index.html, built by ../build.sh) is not touched.
// Differences from the website: three.js, Firebase and the Capacitor bridge are bundled
// (no code loaded from other servers), no service worker, a strict CSP,
// and the phone layer (src/health-merge.js + src/native.js) is added after the app code.
import {readFileSync,writeFileSync,mkdirSync,rmSync,copyFileSync,existsSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const here=dirname(fileURLToPath(import.meta.url)),web=join(here,'..','src'),out=join(here,'www'),nm=join(here,'node_modules');
const read=p=>readFileSync(p,'utf8');
function swap(s,from,to,what){const n=s.split(from).length-1;if(n!==1)throw new Error(`build-www: expected exactly one "${what}" in the web source, found ${n}`);return s.replace(from,to)}
rmSync(out,{recursive:true,force:true});mkdirSync(join(out,'vendor'),{recursive:true});
const CSP=["default-src 'self'","script-src 'self' 'unsafe-inline'","style-src 'self' 'unsafe-inline' https://fonts.googleapis.com","font-src 'self' data: https://fonts.gstatic.com","img-src 'self' data: blob:","connect-src 'self' https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firebaseinstallations.googleapis.com","frame-src https://sehatfit-3day.firebaseapp.com","object-src 'none'","base-uri 'self'","form-action 'self'"].join('; ');
let head=read(join(web,'head.html')),body=read(join(web,'body.html'));
head=swap(head,'<meta charset="utf-8">',`<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${CSP}">`,'charset meta');
head=swap(head,'<link rel="manifest" href="manifest.webmanifest">','<script src="vendor/capacitor.js"></script>','manifest link');
body=swap(body,'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js','vendor/three.min.js','three.js script');
let app=read(join(web,'app.js'));
app=swap(app,"const v='https://www.gstatic.com/firebasejs/10.12.2/';","const v='vendor/';",'Firebase URL');
// Admin tools stay on the website only: the phone app ships with no admin email and no admin screen.
app=app.replace(/adminEmails:\[[^\]]*\]/,m=>{if(!/@/.test(m))throw new Error('build-www: adminEmails not found');return 'adminEmails:[]'});
if(/@[a-z0-9-]+\.[a-z]{2,}/i.test(app.replace(/@fitfitpros|@capacitor/g,'')))throw new Error('build-www: an email address is still in the app code');
app=swap(app,"if('serviceWorker' in navigator&&location.protocol==='https:'&&!inIframe())navigator.serviceWorker.register('sw.js').catch(()=>{});",'/* no service worker in the phone app */','service worker line');
const js=[read(join(web,'i18n.js')),read(join(web,'data.js')),read(join(web,'xl.js')),read(join(web,'gl.js')),app,read(join(here,'src','health-merge.js')),read(join(here,'src','native.js'))].join('\n');
writeFileSync(join(out,'index.html'),head+body+'<script>{\n'+js+'\n}</script>\n</body>\n</html>\n');
for(const [f,p] of [['capacitor.js','@capacitor/core/dist/capacitor.js'],['three.min.js','three/build/three.min.js'],['firebase-app-compat.js','firebase/firebase-app-compat.js'],['firebase-auth-compat.js','firebase/firebase-auth-compat.js'],['firebase-firestore-compat.js','firebase/firebase-firestore-compat.js']]){
 const src=join(nm,p);if(!existsSync(src))throw new Error('build-www: missing '+p+' (run npm ci)');copyFileSync(src,join(out,'vendor',f))}
copyFileSync(join(web,'..','icon.svg'),join(out,'icon.svg'));
copyFileSync(join(here,'src','privacy.html'),join(out,'privacy.html'));
console.log('www built:',Math.round(read(join(out,'index.html')).length/1024),'KB');
