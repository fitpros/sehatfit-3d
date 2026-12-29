let camHold=null;/* weight journey: hold the camera at a side view so the belly change shows */
/* ---------- 3D engine (three.js r128) ---------- */
const GL={ok:false};
const S=[1,-1],TM=.135;let UA=.29,FA=.26,TH=.43,SH=.42,STAND=.965;
const RD=d=>d*Math.PI/180;
const sm=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
function wave(t,a,h,d){if(t<a)return sm(t/a);t-=a;if(t<h)return 1;t-=h;if(t<d)return 1-sm(t/d);return 0}
const B={sh:[],el:[],hd:[],hip:[],kn:[],an:[]},EQ={},HL={},DB=[];let HEART=null;
let T,scene,camera,renderer,canvas,MAT,CAM,V,tmpV,stripes=[],crank,pedB=[],pedE=[],handles=[],links=[],fly;
let cur=0,mode='dash',playing=true,speed=1,phase=0,reps=0,clk=0,exClock=0,yaw=.7,pitch=.12,autoRot=true,dragging=false,lastCnt='';

function initGL(){
 if(!window.THREE)return false;
 T=THREE;V=(x,y,z)=>new T.Vector3(x,y,z);tmpV=new T.Vector3();
 canvas=document.createElement('canvas');
 try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})}catch(e){return false}
 if(!renderer.getContext())return false;
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
 renderer.outputEncoding=T.sRGBEncoding;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 scene=new T.Scene();
 camera=new T.PerspectiveCamera(34,1,.05,40);
 scene.add(new T.HemisphereLight(0xe4eeff,0x26384d,.95));
 const dl=new T.DirectionalLight(0xffffff,1.1);dl.position.set(2.4,4.6,3.2);dl.castShadow=true;dl.shadow.mapSize.set(1024,1024);
 Object.assign(dl.shadow.camera,{left:-2.2,right:2.2,top:2.2,bottom:-2.2,near:.5,far:12});dl.shadow.bias=-.0006;scene.add(dl);
 const rim=new T.DirectionalLight(0x7fc3ff,.55);rim.position.set(-3,2.5,-3);scene.add(rim);
 const m=(c,o)=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:.6,metalness:0},o||{}));
 MAT={skin:m(0xb07150,{roughness:.55}),shirt:m(0x24489a,{roughness:.6}),shorts:m(0x18212e,{roughness:.75}),shoe:m(0xeef1f5,{roughness:.45}),sole:m(0x2b2f36),hair:m(0x17110d,{roughness:.85}),eye:m(0x111111),white:m(0xf2f2f2,{roughness:.3}),lip:m(0x7a3b2e),
  metal:m(0x9aa6b5,{metalness:.75,roughness:.3}),dark:m(0x26303d,{roughness:.55}),dark2:m(0x3a4656,{roughness:.5}),belt:m(0x15191f,{roughness:.9}),stripe:m(0x56606e),seat:m(0x111418,{roughness:.8}),
  pad:m(0x7a2d10,{roughness:.7}),mat:m(0x1d4f6e,{roughness:.9}),plate:m(0x20262e,{metalness:.3,roughness:.4}),acc:m(0xff6b1a,{roughness:.45}),
  floor:m(0x16283b,{roughness:.95}),hl:m(0xffc414,{emissive:0xffa200,emissiveIntensity:.5,roughness:.45}),heart:m(0xff3355,{emissive:0xff1133,emissiveIntensity:.9,roughness:.35})};
 const fl=new T.Mesh(new T.CircleGeometry(2.7,72),MAT.floor);fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;scene.add(fl);
 const ring=new T.Mesh(new T.RingGeometry(2.55,2.62,72),new T.MeshBasicMaterial({color:0xff6b1a}));ring.rotation.x=-Math.PI/2;ring.position.y=.002;scene.add(ring);
 const ring2=new T.Mesh(new T.RingGeometry(1.2,1.215,72),new T.MeshBasicMaterial({color:0x3a5f86}));ring2.rotation.x=-Math.PI/2;ring2.position.y=.002;scene.add(ring2);
 buildBody();buildEquip();
 canvas.addEventListener('pointerdown',e=>{dragging=true;canvas.setPointerCapture(e.pointerId);canvas._x=e.clientX;canvas._y=e.clientY;canvas.style.cursor='grabbing';if(mode==='ex'){autoRot=false;setRotBtn()}});
 canvas.addEventListener('pointermove',e=>{if(!dragging)return;const dx=e.clientX-canvas._x,dy=e.clientY-canvas._y;canvas._x=e.clientX;canvas._y=e.clientY;yaw-=dx*.012;pitch=Math.max(-.15,Math.min(1.1,pitch+dy*.006))});
 const up=()=>{dragging=false;canvas.style.cursor=''};
 canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
 GL.ok=true;requestAnimationFrame(loop);return true;
}
function J(p,x,y,z){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
function tag(t,o){(HL[t]=HL[t]||[]).push(o);o.userData.base=o.material}
function mesh(p,geo,mat,x,y,z){const o=new T.Mesh(geo,mat);o.position.set(x||0,y||0,z||0);o.castShadow=true;o.receiveShadow=true;p.add(o);return o}
function limb(p,len,r1,r2,mat,t){const c=mesh(p,new T.CylinderGeometry(r1,r2,len,20),mat,0,-len/2,0);const b=mesh(p,new T.SphereGeometry(r1,20,14),mat);if(t){tag(t,c);tag(t,b)}return c}
function box(p,w,h,d,mat,x,y,z){return mesh(p,new T.BoxGeometry(w,h,d),mat,x,y,z)}
const UPV=()=>V(0,1,0);
function rod(p,a,b,r,mat){const o=mesh(p,new T.CylinderGeometry(r,r,1,14),mat);setRod(o,a,b);return o}
function setRod(o,a,b){const d=V(b.x-a.x,b.y-a.y,b.z-a.z);const L=d.length();o.position.set((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);o.scale.set(1,L,1);o.quaternion.setFromUnitVectors(UPV(),d.normalize())}

function ell(p,mat,sx,sy,sz,x,y,z,t){const o=mesh(p,new T.SphereGeometry(1,22,16),mat,x,y,z);o.scale.set(sx,sy,sz);if(t)tag(t,o);return o}
function buildBody(){
 const root=J(scene,0,STAND,0);B.root=root;
 const pel=ell(root,MAT.shorts,.165,.115,.12,0,0,0,'glute');B.pel=pel;
 for(const s of S)ell(root,MAT.shorts,.085,.09,.075,s*.07,-.025,-.06,'glute');
 B.spine=J(root,0,.05,0);
 const ab=mesh(B.spine,new T.CylinderGeometry(.142,.155,.25,28),MAT.shirt,0,.1,0);ab.scale.z=.72;tag('abs',ab);B.ab=ab;B.belly=ell(B.spine,MAT.shirt,.145,.13,.07,0,.1,.045,'abs');B.belly.visible=false;
 B.chest=J(B.spine,0,.22,0);
 const ch=mesh(B.chest,new T.CylinderGeometry(.19,.145,.31,28),MAT.shirt,0,.13,0);ch.scale.z=.66;B.torso=ch;
 for(const s of S){ell(B.chest,MAT.shirt,.105,.058,.022,s*.072,.2,.099,'chest');ell(B.chest,MAT.shirt,.05,.12,.07,s*.15,.12,-.02,'back');ell(B.chest,MAT.shirt,.075,.14,.04,s*.095,.12,-.085,'back');ell(B.chest,MAT.shirt,.085,.05,.065,s*.075,.31,-.03,'traps')}
 HEART=new T.Group();HEART.position.set(.06,.2,.138);B.chest.add(HEART);for(const s of S)mesh(HEART,new T.SphereGeometry(.021,14,10),MAT.heart,s*.016,.008,0);{const c=mesh(HEART,new T.ConeGeometry(.03,.042,14),MAT.heart,0,-.014,0);c.rotation.z=Math.PI}HEART.visible=false;
 ell(B.chest,MAT.shirt,.11,.11,.06,0,.15,-.07,'back');
 const top=ell(B.chest,MAT.shirt,.2,.065,.13,0,.28,0);
 for(const s of S)ell(B.chest,MAT.shirt,.075,.04,.06,s*.09,.3,-.01,'delt');
 B.neck=J(B.chest,0,.29,0);
 mesh(B.neck,new T.CylinderGeometry(.047,.056,.11,16),MAT.skin,0,.045,0);
 B.head=J(B.neck,0,.17,0);
 ell(B.head,MAT.skin,.098,.115,.104,0,0,0);
 ell(B.head,MAT.skin,.08,.06,.085,0,-.055,.015);
 const hair=mesh(B.head,new T.SphereGeometry(.112,28,16,0,Math.PI*2,0,Math.PI*.5),MAT.hair,0,.016,-.012);hair.rotation.x=-.42;hair.scale.set(.95,1.06,1.02);B.bun=new T.Group();B.head.add(B.bun);ell(B.bun,MAT.hair,.06,.058,.06,0,.035,-.115);ell(B.bun,MAT.hair,.04,.09,.035,0,-.05,-.12);ell(B.bun,MAT.hair,.1,.085,.07,0,.01,-.05);B.bun.visible=false;
 for(const s of S){
  ell(B.head,MAT.white,.017,.011,.008,s*.036,.02,.093);
  ell(B.head,MAT.eye,.0085,.0085,.006,s*.036,.02,.099);
  box(B.head,.034,.007,.01,MAT.hair,s*.037,.045,.097).rotation.z=-s*.12;
  ell(B.head,MAT.skin,.014,.026,.012,s*.1,.003,0);
 }
 const nose=ell(B.head,MAT.skin,.013,.024,.016,0,-.006,.104);nose.rotation.x=-.25;
 box(B.head,.04,.007,.008,MAT.lip,0,-.05,.094);
 for(const i of [0,1]){
  const s=S[i];
  const sh=B.sh[i]=J(B.chest,s*.215,.245,0);
  ell(sh,MAT.shirt,.072,.068,.07,0,0,0,'delt');
  mesh(sh,new T.CylinderGeometry(.068,.06,.12,18),MAT.shirt,0,-.05,0);
  limb(sh,UA,.05,.04,MAT.skin,'uarm');
  ell(sh,MAT.skin,.04,.085,.04,0,-UA*.52,.018,'uarm');
  ell(sh,MAT.skin,.038,.09,.036,0,-UA*.45,-.02,'uarm');
  const el=B.el[i]=J(sh,0,-UA,0);limb(el,FA,.042,.03,MAT.skin,'farm');
  ell(el,MAT.skin,.046,.08,.04,0,-.07,.006,'farm');
  ell(el,MAT.skin,.024,.024,.022,0,0,-.032);
  const hd2=B.hd[i]=J(el,0,-FA,0);
  ell(hd2,MAT.skin,.03,.045,.016,0,-.035,0);
  for(let f=0;f<4;f++){const fg=mesh(hd2,new T.CylinderGeometry(.0075,.0068,.045,8),MAT.skin,s*(.02-f*.013),-.088,.004);fg.rotation.x=.35}
  const th=mesh(hd2,new T.CylinderGeometry(.008,.007,.04,8),MAT.skin,s*.032,-.05,.014);th.rotation.z=s*.6;th.rotation.x=.4;
  const db=dumbbell();db.position.set(0,-.07,.012);hd2.add(db);DB.push(db);
  const hp=B.hip[i]=J(root,s*.095,-.04,0);
  (B.shl=B.shl||[]).push(mesh(hp,new T.CylinderGeometry(.1,.092,.22,20),MAT.shorts,0,-.09,0));
  limb(hp,TH,.084,.058,MAT.skin,'thigh');
  ell(hp,MAT.skin,.07,.15,.06,0,-TH*.5,.022,'thigh');
  ell(hp,MAT.skin,.06,.14,.05,0,-TH*.48,-.025,'thigh');
  const kn=B.kn[i]=J(hp,0,-TH,0);limb(kn,SH,.058,.038,MAT.skin,'calf');
  ell(kn,MAT.skin,.05,.04,.03,0,-.01,.04);
  ell(kn,MAT.skin,.052,.12,.05,0,-SH*.3,-.025,'calf');
  const an=B.an[i]=J(kn,0,-SH,0);
  box(an,.09,.06,.2,MAT.shoe,0,-.04,.04);ell(an,MAT.shoe,.046,.03,.05,0,-.045,.14);ell(an,MAT.shoe,.046,.035,.045,0,-.035,-.06);
  box(an,.098,.016,.27,MAT.sole,0,-.072,.055);
 }
}
function dumbbell(){const g=new T.Group();const h=mesh(g,new T.CylinderGeometry(.016,.016,.2,14),MAT.metal);h.rotation.z=Math.PI/2;
 for(const x of [-.085,.085]){const p=mesh(g,new T.CylinderGeometry(.05,.05,.045,18),MAT.plate,x,0,0);p.rotation.z=Math.PI/2}return g}

function buildEquip(){
 // treadmill
 const tm=EQ.tm=new T.Group();scene.add(tm);
 box(tm,.8,.11,1.85,MAT.dark,0,.055,.05);box(tm,.62,.02,1.7,MAT.belt,0,.12,.05);
 for(let k=0;k<10;k++)stripes.push(box(tm,.6,.006,.04,MAT.stripe,0,.133,0));
 for(const s of S){rod(tm,V(s*.38,.1,.92),V(s*.38,1.16,.8),.026,MAT.dark2);rod(tm,V(s*.38,1.0,.84),V(s*.38,1.0,.28),.02,MAT.metal)}
 const con=box(tm,.84,.08,.26,MAT.dark,0,1.18,.8);con.rotation.x=-.5;box(tm,.3,.01,.12,MAT.acc,0,1.225,.79).rotation.x=-.5;
 // bike
 const bk=EQ.bike=new T.Group();scene.add(bk);
 rod(bk,V(0,.05,-.58),V(0,.05,.62),.035,MAT.dark);rod(bk,V(-.26,.035,-.58),V(.26,.035,-.58),.03,MAT.dark);rod(bk,V(-.26,.035,.62),V(.26,.035,.62),.03,MAT.dark);
 // frame tubes; the saddle and the handlebar sit on posts that slide up or down to fit the rider
 rod(bk,V(0,.05,-.5),V(0,.72,-.31),.034,MAT.dark2);rod(bk,V(0,.05,.55),V(0,.82,.38),.034,MAT.dark2);rod(bk,V(0,.38,.12),V(0,.6,-.36),.026,MAT.dark2);
 const sg=bk.userData.seat=new T.Group();sg.position.set(0,.91,-.3);bk.add(sg);rod(sg,V(0,-.34,-.005),V(0,-.03,0),.024,MAT.metal);
 {const sd=mesh(sg,new T.SphereGeometry(.1,24,12),MAT.seat);sd.scale.set(1.15,.28,1.05);sd.position.set(0,-.018,-.03);
  const sn=mesh(sg,new T.SphereGeometry(.05,18,10),MAT.seat);sn.scale.set(.9,.5,2.6);sn.position.set(0,-.016,.07);}
 const hg=bk.userData.bar=new T.Group();hg.position.set(0,1.07,.33);bk.add(hg);rod(hg,V(0,-.36,.06),V(0,-.02,.0),.024,MAT.metal);
 rod(hg,V(-.25,0,0),V(.25,0,0),.018,MAT.metal);for(const s of S){const gp=mesh(hg,new T.CylinderGeometry(.021,.021,.12,14),MAT.seat);gp.rotation.z=Math.PI/2;gp.position.set(s*.25,0,0)}
 rod(bk,V(0,.38,.12),V(0,.05,-.25),.028,MAT.dark2);
 fly=new T.Group();fly.position.set(0,.4,.42);bk.add(fly);const fw=mesh(fly,new T.CylinderGeometry(.22,.22,.05,40),MAT.dark2);fw.rotation.z=Math.PI/2;
 const fw2=mesh(fly,new T.BoxGeometry(.055,.04,.4),MAT.acc);
 crank=new T.Group();crank.position.set(0,.38,.12);bk.add(crank);
 box(crank,.02,.17,.03,MAT.metal,.07,.085,0);box(crank,.02,.17,.03,MAT.metal,-.07,-.085,0);
 for(const s of S)pedB.push(box(bk,.1,.025,.07,MAT.dark,0,0,0));
 // elliptical
 const el=EQ.ell=new T.Group();scene.add(el);
 box(el,.56,.06,1.5,MAT.dark,0,.03,.12);box(el,.42,.36,.32,MAT.dark2,0,.2,-.58);
 rod(el,V(0,.05,.78),V(0,1.25,.64),.042,MAT.dark2);box(el,.34,.18,.08,MAT.dark,0,1.3,.62).rotation.x=-.3;box(el,.2,.08,.01,MAT.acc,0,1.31,.665).rotation.x=-.3;
 for(const s of S){const h=new T.Group();h.position.set(s*.27,.72,.44);el.add(h);rod(h,V(0,0,0),V(0,.62,0),.022,MAT.metal);box(h,.05,.12,.05,MAT.seat,0,.6,0);handles.push(h);
  pedE.push(box(el,.13,.03,.34,MAT.dark2,0,0,0));links.push(rod(el,V(0,0,0),V(0,1,0),.02,MAT.metal))}
 // bench
 const bn=EQ.bench=new T.Group();scene.add(bn);
 box(bn,1.1,.07,.42,MAT.pad,0,.415,-.42);for(const x of [-.45,.45])for(const z of [-.25,-.6])rod(bn,V(x,0,z),V(x,.38,z),.025,MAT.metal);
 // flat bench (lengthwise)
 const fb=EQ.fbench=new T.Group();scene.add(fb);
 box(fb,.34,.07,1.15,MAT.pad,0,.415,-.3);for(const x of [-.13,.13])for(const z of [.2,-.8])rod(fb,V(x,0,z),V(x,.38,z),.025,MAT.metal);
 // mat
 const mt=EQ.mat=new T.Group();scene.add(mt);box(mt,.8,.012,1.95,MAT.mat,0,.006,-.15);
}


/* body shape from the user's data: o={bmi,sex,age} */
let BODY={bmi:23,sex:'m',age:30};
function setBody(o){
 if(!GL.ok)return;BODY=Object.assign({},BODY,o||{});
 humWant(BODY.sex);if(HUM.cur&&HUM.cur.g===(BODY.sex==='f'?'female':'male')){humMorph();return}
 const bmi=Math.max(15,Math.min(45,+BODY.bmi||23)),fz=Math.max(-.5,Math.min(1.4,(bmi-23)/10)),fem=BODY.sex==='f';B.bun.visible=fem;for(const i of [0,1])B.sh[i].position.x=S[i]*(fem?.198:.215);
 const sc=(o,kx,kz)=>{const b=o.userData.bs||(o.userData.bs=o.scale.clone());o.scale.set(b.x*kx,b.y,b.z*(kz==null?kx:kz))};
 sc(B.torso,(fem?.92:1)*(1+.1*fz),1+.2*fz);sc(B.ab,1+.2*fz+(fem?.03:0),1+.34*fz);sc(B.pel,1+.16*fz+(fem?.1:0),1+.2*fz);
 for(const o of B.shl)sc(o,1+.24*Math.max(0,fz)+(fem?.05:0));
 for(const o of HL.glute)if(o!==B.pel)sc(o,1+.18*fz+(fem?.08:0));
 const bg=Math.max(0,(bmi-24.5)/10);B.belly.visible=bg>0;if(bg>0){const b=B.belly.userData.bs||(B.belly.userData.bs=B.belly.scale.clone());B.belly.scale.set(b.x*(.9+.25*bg),b.y*(.9+.2*bg),b.z*(.9+.5*bg));B.belly.position.z=.05+.03*bg}
 for(const k of ['thigh','uarm','farm','calf'])for(const o of HL[k])if(o.geometry.type==='CylinderGeometry'||o.geometry.type==='SphereGeometry')sc(o,1+({thigh:.22,uarm:.18,farm:.1,calf:.12})[k]*fz);
 const age=+BODY.age||30,g=Math.max(0,Math.min(1,(age-45)/30));MAT.hair.color.setRGB(.09+.5*g,.067+.5*g,.05+.5*g);
}
/* calculator page: the character stands still (no equipment, no glow) so the body shape is easy to see */
function calcView(){for(const k in EQ)EQ[k].visible=false;for(const db of DB)db.visible=false;setHL([]);CAM={yaw:.5,pitch:.08,y:.95,d:3.05};yaw=CAM.yaw;pitch=CAM.pitch;phase=0}
function idlePose(s){const b=Math.sin(s*1.7);B.chest.rotation.x=-RD(1.4*b);B.neck.rotation.x=RD(.8*b);arms((i,sg)=>{B.sh[i].rotation.z=sg*RD(9+1.2*b)})}
function bodyPosture(){const age=+BODY.age||30;if(mode==='ex'||age<50)return;const k=Math.min(1,(age-50)/30);B.chest.rotation.x+=RD(5*k);B.neck.rotation.x+=RD(7*k)}
function setHL(list){HLNOW=list;if(HUM.cur){const hv=HUM.cur.U.hlOn.value;hv.fill(0);for(const k of list){const j=MUSID.indexOf(k);if(j>0)hv[j]=1}}for(const k in HL)for(const o of HL[k])o.material=list.includes(k)?MAT.hl:o.userData.base;if(HEART)HEART.visible=list.includes('heart')}
function resetPose(){
 B.root.position.set(0,STAND,0);B.root.rotation.set(0,0,0);
 for(const j of [B.spine,B.chest,B.neck,B.head,...B.sh,...B.el,...B.hd,...B.hip,...B.kn,...B.an])j.rotation.set(0,0,0);
 for(const i of [0,1]){B.sh[i].rotation.z=S[i]*RD(7);B.sh[i].position.y=RIG.shy}
}
function ik(up,lo,L1,L2,tw,bend){
 B.root.updateMatrixWorld(true);
 tmpV.copy(tw);up.parent.worldToLocal(tmpV);
 const dy=tmpV.y-up.position.y,dz=tmpV.z-up.position.z;const raw=Math.hypot(dy,dz)||1e-6;
 const d=Math.min(Math.max(raw,Math.abs(L1-L2)+1e-3),L1+L2-1e-3);
 const base=Math.atan2(-dz,-dy);const a=Math.acos(Math.max(-1,Math.min(1,(L1*L1+d*d-L2*L2)/(2*L1*d))));
 const pu=base+bend*a;up.rotation.x=pu;up.rotation.z=0;
 const k=d/raw,ty=dy*k,tz=dz*k,ey=-L1*Math.cos(pu),ez=-L1*Math.sin(pu);
 lo.rotation.x=Math.atan2(-(tz-ez),-(ty-ey))-pu;
}
function lie(){B.root.rotation.x=-Math.PI/2;B.root.position.set(0,.575,.05);for(const i of [0,1]){ik(B.hip[i],B.kn[i],TH,SH,V(S[i]*.12,.075,.58),-1);flat(i)}}
function flat(i){B.an[i].rotation.x=-(B.root.rotation.x+B.hip[i].rotation.x+B.kn[i].rotation.x)}
function arms(f){for(const i of [0,1])f(i,S[i])}

/* poses: t = 0..1 within one rep */
const POSE={
 curl:{dur:2.6,eq:['db'],hl:['uarm'],cam:{yaw:.75,pitch:.12,y:1,d:3},pose(t){const f=wave(t,.38,.1,.45);arms((i,s)=>{B.sh[i].rotation.x=-RD(4*f);B.el[i].rotation.x=-RD(8+128*f)})}},
 hammer:{dur:2.6,eq:['db'],dbRot:1,hl:['uarm','farm'],cam:{yaw:.8,pitch:.12,y:1,d:3},pose(t){const f=wave(t,.38,.1,.45);arms((i,s)=>{B.sh[i].rotation.x=-RD(4*f);B.el[i].rotation.x=-RD(8+125*f)})}},
 triceps:{dur:2.8,eq:['db'],hl:['uarm'],cam:{yaw:1.15,pitch:.1,y:1.1,d:3.2},pose(t){const f=wave(t,.42,.1,.42);arms((i,s)=>{B.sh[i].rotation.set(-RD(168),0,s*RD(-2));B.el[i].rotation.x=-RD(4+132*(1-f))})}},
 press:{dur:2.8,eq:['db'],hl:['delt','uarm'],cam:{yaw:.3,pitch:.1,y:1.1,d:3.3},pose(t){const f=wave(t,.4,.12,.45);arms((i,s)=>{B.sh[i].rotation.z=s*RD(82+83*f);B.el[i].rotation.z=s*RD(98-86*f)})}},
 lateral:{dur:2.6,eq:['db'],hl:['delt'],cam:{yaw:.25,pitch:.12,y:1,d:3.2},pose(t){const f=wave(t,.4,.1,.45);arms((i,s)=>{B.sh[i].rotation.z=s*RD(8+78*f);B.el[i].rotation.x=-RD(14)})}},
 front:{dur:2.6,eq:['db'],hl:['delt'],cam:{yaw:1.0,pitch:.12,y:1,d:3.1},pose(t){const f=wave(t,.4,.1,.45);arms((i,s)=>{B.sh[i].rotation.x=-RD(4+84*f);B.el[i].rotation.x=-RD(8)})}},
 dips:{dur:2.8,eq:['bench'],hl:['uarm','chest'],hand:{f:[0,0,1],n:[0,-1,0]},curl:[.95,.35,.2,.15,.1],cam:{yaw:1.25,pitch:.18,y:.6,d:3},pose(t){const f=wave(t,.45,.08,.4);B.root.position.set(0,.47-.19*f,-.07);B.spine.rotation.x=RD(4);B.neck.rotation.x=-RD(6);
  for(const i of [0,1]){ik(B.sh[i],B.el[i],UA,FA,V(S[i]*.2,.478,-.265),1);B.hd[i].rotation.x=RD(60);ik(B.hip[i],B.kn[i],TH,SH,V(S[i]*.095,.075,.62),-1);flat(i)}}},
 pushup:{dur:2.6,eq:['mat'],hl:['chest','uarm'],hand:{f:[0,0,1],n:[0,-1,0]},curl:[.05,.08,.05,.1,.1],cam:{yaw:1.35,pitch:.25,y:.35,z:-.15,d:3.1},pose(t){const f=wave(t,.45,.05,.4);const th=RD(72+12*f);B.root.rotation.x=th;B.root.position.set(0,.205+.89*Math.cos(th),-.85+.89*Math.sin(th));B.neck.rotation.x=-RD(18);
  for(const i of [0,1]){B.an[i].rotation.x=RD(65)-th;ik(B.sh[i],B.el[i],UA,FA,V(S[i]*.25,.098,.47),1);B.hd[i].rotation.x=RD(-20)}}},
 dbpress:{dur:2.8,eq:['db','fbench'],hl:['chest','delt'],cam:{yaw:.75,pitch:.42,y:.6,z:-.25,d:2.9},pose(t){const f=wave(t,.45,.1,.45);lie();const a=-15+100*f;
  arms((i,s)=>{B.sh[i].rotation.set(0,-s*RD(a),s*RD(90));B.el[i].rotation.x=RD(a-90);B.hd[i].rotation.y=Math.PI/2})}},
 fly:{dur:3,eq:['db','fbench'],hl:['chest'],cam:{yaw:.75,pitch:.42,y:.6,z:-.25,d:2.9},pose(t){const f=wave(t,.45,.1,.45);lie();const a=-8+92*f;
  arms((i,s)=>{B.sh[i].rotation.set(0,-s*RD(a),s*RD(90));B.el[i].rotation.x=-RD(22)})}},
 row:{dur:2.6,eq:['db'],hl:['back','uarm','delt'],cam:{yaw:1.9,pitch:.15,y:.8,d:3},pose(t){const f=wave(t,.4,.12,.45);const lean=RD(52);B.root.position.set(0,.89,-.08);B.spine.rotation.x=lean;B.neck.rotation.x=-RD(30);
  for(const i of [0,1]){ik(B.hip[i],B.kn[i],TH,SH,V(S[i]*.095,.075,.02),-1);flat(i);B.sh[i].rotation.set(-lean+RD(72*f),0,S[i]*RD(6));B.el[i].rotation.x=-RD(6+80*f)}}},
 rfly:{dur:2.8,eq:['db'],hl:['back','traps','delt'],cam:{yaw:2.35,pitch:.35,y:.85,d:3},pose(t){const f=wave(t,.4,.12,.45);const lean=RD(55);B.root.position.set(0,.89,-.08);B.spine.rotation.x=lean;B.neck.rotation.x=-RD(30);
  for(const i of [0,1]){ik(B.hip[i],B.kn[i],TH,SH,V(S[i]*.095,.075,.02),-1);flat(i);B.sh[i].rotation.set(-lean,0,S[i]*RD(6+70*f));B.el[i].rotation.x=-RD(14)}}},
 shrug:{dur:2.2,eq:['db'],hl:['traps'],cam:{yaw:2.55,pitch:.18,y:1.25,d:2.6},pose(t){const f=wave(t,.38,.18,.4);arms((i,s)=>{B.sh[i].position.y=RIG.shy+.065*f;B.sh[i].rotation.z=s*RD(4);B.el[i].rotation.x=-RD(4)});B.neck.position.y=.29+.012*f}},
 rdl:{dur:3,eq:['db'],hl:['thigh','glute','back'],cam:{yaw:1.3,pitch:.12,y:.8,d:3},pose(t){const f=wave(t,.45,.08,.42);const lean=RD(4+56*f);B.root.position.set(0,.955-.07*f,-.2*f);B.spine.rotation.x=lean;B.neck.rotation.x=-RD(10*f);
  for(const i of [0,1]){ik(B.hip[i],B.kn[i],TH,SH,V(S[i]*.095,.075,0),-1);flat(i);B.sh[i].rotation.set(-lean-RD(4),0,S[i]*RD(5));B.el[i].rotation.x=0}}},
 squat:{dur:2.8,eq:[],hl:['thigh','glute'],cam:{yaw:1.05,pitch:.12,y:.75,d:3.1},pose(t){const f=wave(t,.45,.1,.4);const lean=RD(6+34*f);B.root.position.set(0,STAND-.01-.42*f,-.17*f);B.spine.rotation.x=lean;B.neck.rotation.x=-lean*.6;
  for(const i of [0,1]){ik(B.hip[i],B.kn[i],TH,SH,V(S[i]*.095,.075,0),-1);flat(i);B.sh[i].rotation.set(-RD(20+65*f)-lean,0,S[i]*RD(4))}}},
 lunge:{dur:3,eq:[],hl:['thigh','glute'],cam:{yaw:1.35,pitch:.12,y:.7,d:3.1},pose(t){const f=wave(t,.45,.1,.4);B.root.position.set(0,.85-.31*f,-.03);
  ik(B.hip[0],B.kn[0],TH,SH,V(.095,.075,.4),-1);flat(0);ik(B.hip[1],B.kn[1],TH,SH,V(-.095,.15,-.44),-1);B.an[1].rotation.x=RD(28)-(B.hip[1].rotation.x+B.kn[1].rotation.x);
  arms((i,s)=>{B.sh[i].rotation.z=s*RD(9);B.el[i].rotation.x=-RD(10)})}},
 calf:{dur:2,eq:[],hl:['calf'],cam:{yaw:1.2,pitch:.08,y:.85,d:3},pose(t){const f=wave(t,.35,.15,.4);B.root.position.y=STAND+.105*f;for(const i of [0,1])B.an[i].rotation.x=RD(33*f)}},
 bridge:{dur:2.8,eq:['mat'],hl:['glute','thigh'],cam:{yaw:1.45,pitch:.3,y:.3,z:-.1,d:2.9},pose(t){const f=wave(t,.4,.15,.4);const al=RD(30*f);B.root.rotation.x=-Math.PI/2-al;B.root.position.set(0,.125+.51*Math.sin(al),-.5+.51*Math.cos(al));B.neck.rotation.x=RD(10)+al*.5;B.root.position.y+=.045*f;
  for(const i of [0,1]){ik(B.hip[i],B.kn[i],TH,SH,V(S[i]*.11,.075,.36),-1);flat(i);ik(B.sh[i],B.el[i],UA,FA,V(S[i]*.24,.05,.04),-1)}}},
 crunch:{dur:2.4,eq:['mat'],hl:['abs'],cam:{yaw:1.45,pitch:.3,y:.3,z:-.1,d:2.9},pose(t){const f=wave(t,.4,.12,.4);B.root.rotation.x=-Math.PI/2;B.root.position.set(0,.125,0);B.spine.rotation.x=RD(12*f);B.chest.rotation.x=RD(22*f);B.neck.rotation.x=RD(14)+RD(8*f);
  for(const i of [0,1]){ik(B.hip[i],B.kn[i],TH,SH,V(S[i]*.11,.075,.5),-1);flat(i);B.sh[i].rotation.set(-RD(28),0,S[i]*RD(8))}}},
 plank:{dur:4,count:'s',eq:['mat'],hl:['abs','delt'],hand:{f:[0,0,1],n:[0,-1,0]},curl:[.05,.08,.05,.1,.1],cam:{yaw:1.3,pitch:.25,y:.3,z:0,d:3.2},pose(t){const b=Math.sin(t*Math.PI*2)*.006,w=new T.Vector3();let th=RD(64);
  for(let d=64;d<=88;d+=.5){th=RD(d);B.root.rotation.x=th;B.root.position.set(0,.215+.89*Math.cos(th)+b,-.85+.89*Math.sin(th));B.root.updateMatrixWorld(true);B.sh[0].getWorldPosition(w);if(w.y<=.115+UA)break}
  B.neck.rotation.x=-RD(22);
  for(const i of [0,1]){B.sh[i].getWorldPosition(w);B.an[i].rotation.x=RD(65)-th;ik(B.sh[i],B.el[i],UA,FA,V(S[i]*.12,.1,w.z+FA*.92),1);B.hd[i].rotation.x=RD(-10)}}},
 climber:{dur:.9,count:'s',eq:['mat'],hl:['abs','thigh','heart'],hand:{f:[0,0,1],n:[0,-1,0]},curl:[.05,.08,.05,.1,.1],cam:{yaw:1.3,pitch:.22,y:.4,z:-.15,d:3},pose(t){const th=RD(72);B.root.rotation.x=th;B.root.position.set(0,0.205+.89*Math.cos(th),-.85+.89*Math.sin(th));B.neck.rotation.x=-RD(20);
  for(const i of [0,1]){const k=Math.max(0,Math.sin(t*Math.PI*2+i*Math.PI));B.an[i].rotation.x=RD(65)-th;
   if(k>.001){ik(B.hip[i],B.kn[i],TH,SH,V(S[i]*.095,.17+.1*k,-.85+.55*k),-1);B.hip[i].rotation.z=S[i]*RD(35*k);B.an[i].rotation.x=RD(65)-th-(B.hip[i].rotation.x+B.kn[i].rotation.x)+RD(25*k)}
   ik(B.sh[i],B.el[i],UA,FA,V(S[i]*.25,.112,.40),1);B.hd[i].rotation.x=RD(-20)}}},
 jacks:{dur:1,count:'s',eq:[],hl:['delt','thigh','calf','heart'],cam:{yaw:.25,pitch:.1,y:1,d:3.4},pose(t){const f=.5-.5*Math.cos(t*Math.PI*2);B.root.position.y=STAND+.09*Math.abs(Math.sin(t*Math.PI*2));
  for(const i of [0,1]){const s=S[i];B.hip[i].rotation.z=s*RD(13*f);B.an[i].rotation.z=-s*RD(13*f);B.sh[i].rotation.z=s*RD(10+150*f);B.el[i].rotation.z=s*RD(10*f)}}},
 treadmill:{dur:.74,count:'s',eq:['tm'],hl:['thigh','calf','heart'],cam:{yaw:1.25,pitch:.12,y:.95,d:3.5},pose(t){const p=t*Math.PI*2;B.root.position.set(0,TM+STAND-.05+.035*Math.abs(Math.cos(p)),0);B.spine.rotation.x=RD(8);B.neck.rotation.x=-RD(6);
  for(const i of [0,1]){const q=p+i*Math.PI;const hx=-RD(30*Math.sin(q));B.hip[i].rotation.x=hx;const k=RD(18+65*Math.pow(Math.max(0,Math.sin(q+1.15)),1.2));B.kn[i].rotation.x=k;B.an[i].rotation.x=-(hx+k)*.55;
   B.sh[i].rotation.set(RD(32*Math.sin(q)),0,S[i]*RD(8));B.el[i].rotation.x=-RD(88)}
  const off=(clk*1.6)%.17;stripes.forEach((o,k)=>{o.position.z=-.8+((k*.17+off)%1.7)})}},
 bike:{dur:1.1,count:'s',eq:['bike'],hl:['thigh','calf','heart'],cam:{yaw:1.3,pitch:.12,y:.75,d:3.2},pose(t){const p=-t*Math.PI*2;
  // bike fit: saddle height so the knee is just short of straight at the bottom of the stroke
  const L=TH+SH,dz=.33,hy=.282+Math.sqrt(Math.max(.01,Math.pow(.93*L,2)-dz*dz)),hz=-.24;B.root.position.set(0,hy,hz);B.spine.rotation.x=RD(16);B.neck.rotation.x=-RD(12);
  if(EQ.bike&&EQ.bike.userData.seat){EQ.bike.userData.seat.position.set(0,hy-.085,hz-.03);EQ.bike.userData.bar.position.set(0,hy+.17,.3)}
  crank.rotation.x=Math.PI/2-p;fly.rotation.x=-t*Math.PI*6;
  for(const i of [0,1]){const q=p+i*Math.PI;const pz=.12+.17*Math.cos(q),py=.38+.17*Math.sin(q);pedB[i].position.set(S[i]*.12,py,pz);
   ik(B.hip[i],B.kn[i],TH,SH,V(S[i]*.095,py+.072,pz-.03),-1);flat(i);B.an[i].rotation.x+=RD(8);ik(B.sh[i],B.el[i],UA,FA,V(S[i]*.235,hy+.175,.27),1);B.hd[i].rotation.x=RD(-20)}}},
 ell:{dur:1.3,count:'s',eq:['ell'],hl:['thigh','uarm','heart'],cam:{yaw:1.15,pitch:.12,y:.95,d:3.4},pose(t){const p=-t*Math.PI*2;const hy=.36+.95*(TH+SH),hx=Math.max(.2,RIG.shx+.06);B.root.position.set(0,hy+.015*Math.sin(2*p),.06);B.spine.rotation.x=RD(6);B.neck.rotation.x=-RD(4);B.root.updateMatrixWorld(true);B.sh[0].getWorldPosition(tmpV);const gy=tmpV.y-.1;
  for(const i of [0,1]){const q=p+i*Math.PI;const pz=.1+.2*Math.cos(q),py=.28+.06*Math.sin(q);pedE[i].position.set(S[i]*.12,py,pz);
   setRod(links[i],V(S[i]*.12,py+.02,pz-.16),V(S[i]*.17,.3,-.48));
   ik(B.hip[i],B.kn[i],TH,SH,V(S[i]*.095,py+.08,pz-.04),-1);flat(i);
   const a=-.2*Math.cos(q);handles[i].position.set(S[i]*hx,gy-.6,.44);handles[i].rotation.x=a;tmpV.set(S[i]*hx,gy-.6+.6*Math.cos(a),.44+.6*Math.sin(a)-.025);const g=tmpV.clone();
   ik(B.sh[i],B.el[i],UA,FA,g,1);B.hd[i].rotation.x=RD(-15)}}}
};

function setEx(i){
 cur=i;const d=POSE[EXD[i].id];
 for(const k in EQ)EQ[k].visible=d.eq.includes(k);
 for(const db of DB){db.visible=d.eq.includes('db');db.rotation.y=d.dbRot?Math.PI/2:0}
 setHL(d.hl);phase=0;reps=0;exClock=0;CAM=d.cam;yaw=CAM.yaw;pitch=CAM.pitch;lastCnt='';
}
function placeCam(){
 const p=canvas.parentElement;const asp=p?(p.clientWidth/(p.clientHeight||1)):1;
 const d=1.12*CAM.d*(asp<1?Math.min(1.75,.35+.75/asp):1);
 const cz=CAM.z||0;
 camera.position.set(Math.sin(yaw)*Math.cos(pitch)*d,CAM.y+Math.sin(pitch)*d,cz+Math.cos(yaw)*Math.cos(pitch)*d);
 camera.lookAt(0,CAM.y,cz);
}
function fitGL(){if(!GL.ok)return;const p=canvas.parentElement;if(!p)return;const w=p.clientWidth,h=p.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
let lastT=0;
function loop(now){
 requestAnimationFrame(loop);
 const dt=Math.min(.05,(now-(lastT||now))/1000);lastT=now;
 if(!canvas.isConnected||document.hidden||!canvas.offsetParent)return;
 const id=EXD[cur].id,d=POSE[id];
 if(playing){phase+=dt*speed/d.dur;clk+=dt*speed;exClock+=dt*speed;while(phase>=1){phase-=1;reps++}}
 if(camHold!=null&&!dragging){const T2=Math.PI*2,tg=camHold+T2*Math.round((yaw-camHold)/T2);yaw+=(tg-yaw)*Math.min(1,dt*3)}else if(autoRot&&!dragging)yaw+=dt*(mode==='ex'?.35:.22);
 resetPose();if(mode==='calc')idlePose(now/1000);else d.pose(phase);bodyPosture();humSync();
 MAT.hl.emissiveIntensity=.35+.3*Math.sin(now/240);if(HUM.cur)HUM.cur.U.hlAmt.value=.3+.22*Math.sin(now/240);
 placeCam();renderer.render(scene,camera);
 if(mode==='ex'){const hold=d.count==='s';const c=hold?t('n_sec',Math.floor(exClock)):t('n_rep',reps);if(c!==lastCnt){lastCnt=c;cntEl.textContent=c}cueTick(phase,exClock,hold)}
 else if(mode==='dash'&&exClock>9){onDashNext()}
}
