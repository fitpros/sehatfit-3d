
/* ---------- realistic human (MakeHuman CC0 mesh) driven by the procedural rig ----------
   models/<female|male>.bin is built by tools/build_mh.py from MakeHuman CC0 assets (mesh, targets, skeleton, weights).
   Clothes and hair are thin shells over the body; their edges (hems, neckline, hairline) are drawn in the shader
   from the body's rest shape, so they stay clean whatever the mesh triangles are. The old shape-based figure stays
   as the fallback if a model can't load. */
const HUM={cur:null,cache:{},want:null,old:null};
const MUSID=['','chest','back','abs','glute','delt','traps','uarm','farm','thigh','calf'];
function humFetch(g){
 if(!HUM.cache[g])HUM.cache[g]=fetch('models/'+g+'.bin?v=29').then(r=>{if(!r.ok)throw new Error('http');return r.arrayBuffer()}).then(b=>humBuild(b,g)).catch(()=>{delete HUM.cache[g];return null});
 return HUM.cache[g];
}
const lin=h=>new T.Color(h).convertSRGBToLinear();
/* shared GLSL: regions on the rest (bind-pose) body, in model space */
const HUM_GLSL=`
uniform vec3 uEyeL,uEyeR,uMouth,uHead,uNeck,uShL,uElL,uShR,uElR,uHip,uKnee,uAnk;uniform float uFem;
float hairLine(vec3 p){float ey=uEyeL.y;float a=abs(atan(p.x,p.z-uHead.z))/3.14159;
 float fr=ey+mix(.058,.05,uFem),sd=ey+mix(.01,-.004,uFem),bk=ey+mix(-.05,-.075,uFem);
 float y=mix(fr,sd,smoothstep(.12,.45,a));return mix(y,bk,smoothstep(.55,.85,a));}
float isHair(vec3 p){if(p.y<uNeck.y+.03)return 0.;float a=abs(atan(p.x,p.z-uHead.z))/3.14159;if(abs(p.x)>.062&&a>.5&&a<.74&&p.y<uEyeL.y+.016)return 0.;return step(hairLine(p),p.y);}
float armT(vec3 p,vec3 sh,vec3 el,out float r){vec3 A=normalize(el-sh);float t=dot(p-sh,A);r=length((p-sh)-A*t);return t;}
float isTop(vec3 p){
 float rl,rr;float tl=armT(p,uShL,uElL,rl),tr=armT(p,uShR,uElR,rr);
 bool armL=tl>.025&&rl<.075,armR=tr>.025&&rr<.075;
 float hem=uHip.y+mix(.03,-.012,uFem);if(p.y<hem)return 0.;
 float sL=mix(.125,.105,uFem);if(armL)return step(tl,sL);if(armR)return step(tr,sL);
 float front=clamp((p.z-uNeck.z)/.06,0.,1.)*(1.-smoothstep(.03,.075,abs(p.x)));
 float back=clamp((uNeck.z-p.z)/.06,0.,1.)*(1.-smoothstep(.03,.08,abs(p.x)));
 float nl=uNeck.y-.012-mix(.03,.042,uFem)*front-mix(.0,.012,uFem)*back;
 return step(p.y,nl);}
float isBottom(vec3 p){float top=uHip.y+.085;float bot=uFem<.5?uKnee.y+.075:uAnk.y+.16;return step(bot,p.y)*step(p.y,top);}
float isShoe(vec3 p){return step(p.y,uAnk.y+.028);}
`;
function humMat(kind,U,opts){
 const m=new T.MeshStandardMaterial(Object.assign({skinning:true,morphTargets:true,morphNormals:true,roughness:.6,metalness:0},opts||{}));
 m.onBeforeCompile=sh=>{for(const k in U)sh.uniforms[k]=U[k];
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float muscle;uniform float hlOn[12];varying float vOn;varying vec3 vRest;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvOn=hlOn[int(muscle+.5)];vRest=position;');
  const frag=`{float on=smoothstep(.25,.75,vOn);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.77,.08),.55*on);totalEmissiveRadiance+=vec3(1.,.64,0.)*hlAmt*on;}`;
  let pre='';
  if(kind==='body')pre=`{vec3 p=vRest;if(uFem>.5&&p.z>uNeck.z&&length(vec2((abs(p.x)-.085)/.065,(p.y-uShL.y+.11)/.065))<1.&&isTop(p)>.5)discard;
   for(int s=0;s<2;s++){vec3 e=s==0?uEyeL:uEyeR;float dx=(p.x-e.x)*sign(e.x),dy=p.y-e.y;
    float yc=.0205+.0045*(1.-pow((dx-.004)/.022,2.));float th=mix(.0036,.0026,uFem)*(1.-.55*smoothstep(-.005,.024,dx));
    float b=smoothstep(th,th*.45,abs(dy-yc))*smoothstep(-.019,-.013,dx)*smoothstep(.027,.02,dx)*step(e.z-.025,p.z);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.012,.009),b*.92);
    if(uFem>.5){float ly=.0058+.0022*(1.-pow((dx-.001)/.016,2.))+max(0.,dx-.012)*.35;float ln=smoothstep(.0016,.0006,abs(dy-ly))*smoothstep(-.015,-.011,dx)*smoothstep(.02,.016,dx)*step(e.z-.02,p.z);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02,.015,.012),ln*.85);
     float ch=smoothstep(.022,.0,length(vec2(dx-.022,dy+.03)))*step(e.z-.04,p.z);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.04,.9,.9),ch*.55);}}
   {vec3 m=uMouth;float dx=p.x-m.x,dy=p.y-m.y;float w=mix(.0235,.022,uFem);float hh=dy>0.?.0052:.0064;float d=(dx*dx)/(w*w)+(dy*dy)/(hh*hh);
    float l=smoothstep(1.,.72,d)*step(m.z-.016,p.z);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.36,.12,.1),vec3(.62,.16,.2),uFem),l*mix(.4,.7,uFem));}
   float hz=isHair(p)*smoothstep(.0,.012,p.y-hairLine(p));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.009,.008),hz*.85);}`;
  if(kind==='hair')pre=`{vec3 p=vRest;if(isHair(p)<.5)discard;float th=atan(p.y-uEyeL.y+.02,p.x);
   float st=.78+.12*sin(th*190.+sin(p.z*60.)*2.)+.1*sin(th*73.+p.z*25.);diffuseColor.rgb*=st;}`;
  if(kind==='top')pre=`{vec3 p=vRest;if(isTop(p)<.5)discard;
   float rl,rr;float tl=armT(p,uShL,uElL,rl),tr=armT(p,uShR,uElR,rr);
   float hemB=smoothstep(.018,.008,p.y-(uHip.y+mix(.03,-.012,uFem)));float sL=mix(.125,.105,uFem);float sl=max(smoothstep(sL-.025,sL-.012,tl)*step(rl,.075),smoothstep(sL-.025,sL-.012,tr)*step(rr,.075));
   diffuseColor.rgb=mix(diffuseColor.rgb,uAcc,max(hemB,sl));}`;
  if(kind==='bottom')pre=`{vec3 p=vRest;if(isBottom(p)<.5)discard;if(isTop(p)>.5&&p.y>uHip.y+mix(.03,-.012,uFem)+.02)discard;float side=smoothstep(.012,.004,abs(abs(p.x)-(abs(uHip.x)+.075)))*step(abs(p.z-uHip.z),.03);
   diffuseColor.rgb=mix(diffuseColor.rgb,uAcc,side*.9);}`;
  if(kind==='shoe')pre=`{vec3 p=vRest;if(isShoe(p)<.5)discard;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.035,.045),step(p.y,.016));
   diffuseColor.rgb=mix(diffuseColor.rgb,uAcc,smoothstep(.004,.0,abs(p.y-.03))*.9);}`;
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float hlAmt;uniform vec3 uAcc;varying float vOn;varying vec3 vRest;'+HUM_GLSL)
   .replace('#include <color_fragment>','#include <color_fragment>\n'+pre)
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+(kind==='hair'||kind==='shoe'?'':frag))};
 m.customProgramCacheKey=()=>'sfHuman-'+kind;m.userData.kind=kind;
 return m;
}
function humBuild(buf,g){
 const hl=new DataView(buf).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl)));
 let o=4+hl;const n=H.v,nt=H.t;const take=(Ctor,len)=>{const a=new Ctor(buf.slice(o,o+len*Ctor.BYTES_PER_ELEMENT));o+=len*Ctor.BYTES_PER_ELEMENT;o+=(4-o%4)%4;return a};
 const qp=take(Int16Array,n*3),md=H.morphs.map(()=>take(Int16Array,n*3)),idx=take(Uint16Array,nt*3),si=take(Uint8Array,n*4),sw=take(Uint8Array,n*4),col=take(Uint8Array,n*3),mus=take(Uint8Array,n);
 const Jw=H.joints,jp0=k=>Jw[k][0];
 const d3=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
 const sc=.85/(d3(jp0('thigh.L'),jp0('shin.L'))+d3(jp0('shin.L'),jp0('foot.L')));
 const V3=a=>new T.Vector3(a[0],a[1],a[2]).multiplyScalar(sc);
 const pos=new Float32Array(n*3);for(let i=0;i<n*3;i++)pos[i]=qp[i]*H.qp*sc;
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setIndex(new T.BufferAttribute(idx,1));
 geo.setAttribute('skinIndex',new T.Uint8BufferAttribute(si,4));geo.setAttribute('skinWeight',new T.Uint8BufferAttribute(sw,4,true));
 geo.setAttribute('color',new T.Uint8BufferAttribute(col,3,true));
 const musF=new Float32Array(n);for(let i=0;i<n;i++)musF[i]=mus[i]===11?0:mus[i];geo.setAttribute('muscle',new T.BufferAttribute(musF,1));
 geo.computeVertexNormals();const nrm=geo.attributes.normal.array;
 const mp=[],mn=[];
 for(const m of md){const d=new Float32Array(n*3);for(let i=0;i<n*3;i++)d[i]=m[i]*H.qd*sc;
  const tg=new T.BufferGeometry();const p2=new Float32Array(n*3);for(let i=0;i<n*3;i++)p2[i]=pos[i]+d[i];tg.setAttribute('position',new T.BufferAttribute(p2,3));tg.setIndex(geo.index);tg.computeVertexNormals();
  const dn=tg.attributes.normal.array,nd=new Float32Array(n*3);for(let i=0;i<n*3;i++)nd[i]=dn[i]-nrm[i];tg.dispose();
  mp.push(new T.BufferAttribute(d,3));mn.push(new T.BufferAttribute(nd,3))}
 geo.morphAttributes.position=mp;geo.morphAttributes.normal=mn;geo.morphTargetsRelative=true;
 // landmarks for the painted regions
 const fem=g==='female'?1:0,L={eyeL:V3(H.eyes.L),eyeR:V3(H.eyes.R),mouth:V3(jp0('mouth')),head:V3(jp0('head')),neck:V3(jp0('neck')),shL:V3(jp0('uarm.L')),elL:V3(jp0('farm.L')),shR:V3(jp0('uarm.R')),elR:V3(jp0('farm.R')),hip:V3(jp0('thigh.L')),knee:V3(jp0('shin.L')),ank:V3(jp0('foot.L'))};
 const U={hlOn:{value:new Float32Array(12)},hlAmt:{value:.5},uFem:{value:fem},uAcc:{value:lin(0xff6b1a)},
  uEyeL:{value:L.eyeL},uEyeR:{value:L.eyeR},uMouth:{value:L.mouth},uHead:{value:L.head},uNeck:{value:L.neck},uShL:{value:L.shL},uElL:{value:L.elL},uShR:{value:L.shR},uElR:{value:L.elR},uHip:{value:L.hip},uKnee:{value:L.knee},uAnk:{value:L.ank}};
 const mat=humMat('body',U,{vertexColors:true,roughness:.56});
 const bones=H.bones.map(()=>new T.Bone()),wpos=H.bones.map(b=>V3(jp0(b)));
 H.bones.forEach((b,i)=>{const p=H.parent[i];if(p==null){bones[i].position.copy(wpos[i])}else{const pi=H.bones.indexOf(p);bones[pi].add(bones[i]);bones[i].position.copy(wpos[i]).sub(wpos[pi])}});
 const mesh=new T.SkinnedMesh(geo,mat);mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;
 mesh.add(bones[0]);mesh.bind(new T.Skeleton(bones));mesh.morphTargetInfluences=[0,0,0];
 const bi=k=>H.bones.indexOf(k),dom=i=>H.bones[si[i*4]].split('.')[0];
 // JS twin of the GLSL hairline (shell thickness fades to zero at the hairline)
 const ss=(e0,e1,v)=>{const t=Math.max(0,Math.min(1,(v-e0)/(e1-e0)));return t*t*(3-2*t)};
 const hairLine=(x,y,z)=>{const ey=L.eyeL.y,a=Math.abs(Math.atan2(x,z-L.head.z))/Math.PI;
  const fr=ey+(fem?.05:.058),sd=ey+(fem?-.004:.01),bk=ey+(fem?-.075:-.05);const yy=fr+(sd-fr)*ss(.12,.45,a);return yy+(bk-yy)*ss(.55,.85,a)};
 const shells=[];
 const shell=(kind,sel,off,matOpts)=>{
  const map=new Int32Array(n).fill(-1),P=[],S=[],W=[],M=[],MP=[[],[],[]],MN=[[],[],[]],I=[];let k=0;
  for(let t=0;t<nt;t++){const a=idx[t*3],b=idx[t*3+1],c=idx[t*3+2];if(!(sel(a)&&sel(b)&&sel(c)))continue;
   for(const v of [a,b,c]){if(map[v]<0){map[v]=k++;const f=off(v);for(let j=0;j<3;j++)P.push(pos[v*3+j]+nrm[v*3+j]*f);for(let j=0;j<4;j++){S.push(si[v*4+j]);W.push(sw[v*4+j])}M.push(musF[v]);
     for(let q=0;q<3;q++)for(let j=0;j<3;j++){MP[q].push(mp[q].array[v*3+j]);MN[q].push(mn[q].array[v*3+j])}}I.push(map[v])}}
  if(!k)return null;
  const it=(matOpts&&matOpts.smooth)||0;if(it){const nb=Array.from({length:k},()=>new Set());for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2];nb[a].add(b).add(c);nb[b].add(a).add(c);nb[c].add(a).add(b)}
   const step=f=>{const Q=P.slice();for(let v=0;v<k;v++){const N=nb[v];if(!N.size)continue;let x=0,y=0,z=0;for(const u of N){x+=Q[u*3];y+=Q[u*3+1];z+=Q[u*3+2]}const c=1/N.size;P[v*3]+=f*(x*c-Q[v*3]);P[v*3+1]+=f*(y*c-Q[v*3+1]);P[v*3+2]+=f*(z*c-Q[v*3+2])}};
   for(let r=0;r<it;r++){step(.5);step(-.53)}
   if(matOpts.flat){const R=[];for(let v=0;v<k;v++){const w=matOpts.flat(P[v*3],P[v*3+1],P[v*3+2]);if(w>0)R.push([v,w])}
    for(let r=0;r<3;r++){const Q=P.slice();for(const [v,w] of R){let sx=0,sy=0,sz=0,sw=0;const x=Q[v*3],y=Q[v*3+1],z=Q[v*3+2];
     for(let u=0;u<k;u++){const dx=Q[u*3]-x,dy=Q[u*3+1]-y;if(dx*dx+dy*dy>.0009)continue;const dz=Q[u*3+2]-z;if(Math.abs(dz)>.05)continue;const g=Math.exp(-(dx*dx+dy*dy)/.00018);sx+=g*Q[u*3];sy+=g*Q[u*3+1];sz+=g*Q[u*3+2];sw+=g}
     if(sw>0){P[v*3+2]+=w*(sz/sw-z)}}}}}
  const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(P,3));sg.setAttribute('skinIndex',new T.Uint8BufferAttribute(S,4));sg.setAttribute('skinWeight',new T.Uint8BufferAttribute(W,4,true));sg.setAttribute('muscle',new T.Float32BufferAttribute(M,1));
  sg.setIndex(I);sg.computeVertexNormals();sg.morphAttributes.position=MP.map(a=>new T.Float32BufferAttribute(a,3));sg.morphTargetsRelative=true;
  const mo=Object.assign({},matOpts,{morphNormals:false});delete mo.smooth;delete mo.flat;const sm=new T.SkinnedMesh(sg,humMat(kind,U,mo));sm.castShadow=true;sm.receiveShadow=true;sm.frustumCulled=false;sm.morphTargetInfluences=[0,0,0];mesh.add(sm);sm.bind(mesh.skeleton);shells.push(sm);return sm};
 const px=i=>pos[i*3],py=i=>pos[i*3+1],pz=i=>pos[i*3+2];
 // hair: thicker on top, thin at the hairline
 shell('hair',i=>(dom(i)==='head'||dom(i)==='neck')&&py(i)>hairLine(px(i),py(i),pz(i))-.02&&py(i)>L.neck.y+.02,
  i=>{const h=py(i)-hairLine(px(i),py(i),pz(i));const ramp=Math.max(0,Math.min(1,h/(fem?.05:.03)));const top=Math.max(0,Math.min(1,(py(i)-L.eyeL.y-.05)/.05));return ramp*(fem?.009+.006*top:.0045+.011*top+(pz(i)>L.head.z+.04?.004*top:0))},
  {color:lin(fem?0x16110e:0x120e0c),roughness:.72});
 shell('top',i=>['chest','spine','clav','neck','uarm','hips','thigh'].includes(dom(i)),()=>fem?.0085:.0078,{color:lin(fem?0x137a8c:0x1f3a5f),roughness:.8,smooth:fem?12:12,flat:(x,y,z)=>{const yc=L.shL.y-.11,d=Math.hypot((Math.abs(x)-.085)/.06,(y-yc)/.06);if(fem&&z>L.neck.z&&d<1)return Math.pow(1-d,.5);return z>L.neck.z-.03&&Math.abs(x)<.11&&y>L.hip.y+.04&&y<yc-.03?(fem?.7:.45):0}});
 shell('bottom',i=>['hips','thigh','shin','spine'].includes(dom(i)),()=>fem?.003:.0055,{color:lin(fem?0x15161b:0x17191e),roughness:.82});
 shell('shoe',i=>['foot','shin'].includes(dom(i))&&py(i)<L.ank.y+.05,()=>.006,{color:lin(0xf1f2f4),roughness:.55});
 mesh.userData.shells=shells;
 // eyes (white, iris, pupil)
 const eyeW=new T.MeshStandardMaterial({color:lin(0xf2efe9),roughness:.2}),iris=new T.MeshStandardMaterial({color:lin(fem?0x4a2c17:0x3a2414),roughness:.25}),pup=new T.MeshBasicMaterial({color:0x050505});
 const headB=bones[bi('head')];
 for(const s of ['L','R']){const e=V3(H.eyes[s]).sub(wpos[bi('head')]);const gq=new T.Group();gq.position.copy(e);headB.add(gq);
  const r=.0118*sc;gq.add(new T.Mesh(new T.SphereGeometry(r,20,14),eyeW));
  const ir=new T.Mesh(new T.CircleGeometry(r*.56,24),iris);ir.position.z=r*.975;gq.add(ir);
  const pp=new T.Mesh(new T.CircleGeometry(r*.24,16),pup);pp.position.z=r*.982;gq.add(pp)}
 // female ponytail: a tapered tube that hangs from the back of the head
 if(fem){const hd=wpos[bi('head')],top=V3(Jw.head[1]).y-hd.y;
  const pts=[[0,top*.7,-.088],[0,top*.6,-.128],[0,top*.3,-.15],[0,-top*.05,-.145],[0,-top*.45,-.128],[0,-top*.9,-.112],[0,-top*1.25,-.1]].map(a=>new T.Vector3(a[0],a[1],a[2]*sc));
  const cv=new T.CatmullRomCurve3(pts),seg=28,rad=12,R0=.042,pg=[],ig=[];
  for(let i=0;i<=seg;i++){const u=i/seg,c=cv.getPoint(u),tg=cv.getTangent(u),nx=new T.Vector3(1,0,0),ny=new T.Vector3().crossVectors(tg,nx).normalize();
   const r=R0*(u<.12?.7+2.5*u:1-.8*Math.pow((u-.12)/.88,1.3));for(let j=0;j<=rad;j++){const a=j/rad*Math.PI*2;pg.push(c.x+nx.x*Math.cos(a)*r+ny.x*Math.sin(a)*r*.75,c.y+nx.y*Math.cos(a)*r+ny.y*Math.sin(a)*r*.75,c.z+nx.z*Math.cos(a)*r+ny.z*Math.sin(a)*r*.75)}}
  for(let i=0;i<seg;i++)for(let j=0;j<rad;j++){const a=i*(rad+1)+j,b=a+rad+1;ig.push(a,b,a+1,b,b+1,a+1)}
  const tgeo=new T.BufferGeometry();tgeo.setAttribute('position',new T.Float32BufferAttribute(pg,3));tgeo.setIndex(ig);tgeo.computeVertexNormals();
  const tail=new T.Mesh(tgeo,new T.MeshStandardMaterial({color:lin(0x16110e),roughness:.72}));tail.castShadow=true;headB.add(tail);mesh.userData.tail=tail;
  const tie=new T.Mesh(new T.TorusGeometry(.017,.0055,8,18),new T.MeshStandardMaterial({color:lin(0xe2405f),roughness:.5}));tie.position.copy(cv.getPoint(.16));tie.lookAt(cv.getPoint(.16).add(cv.getTangent(.16)));headB.add(tie)}
 const map=[];
 const link=(bk,j,childJ,mhChild,useParentA)=>map.push({i:bi(bk),j,childJ,mhChild,useParentA});
 link('hips',B.root);link('spine',B.spine);link('chest',B.chest);link('neck',B.neck);link('head',B.head);
 [['L',0],['R',1]].forEach(([s,i])=>{link('clav.'+s,B.chest);link('uarm.'+s,B.sh[i],B.el[i],'farm.'+s);link('farm.'+s,B.el[i],B.hd[i],'hand.'+s);link('hand.'+s,B.hd[i],null,null,true);
  link('thigh.'+s,B.hip[i],B.kn[i],'shin.'+s);link('shin.'+s,B.kn[i],B.an[i],'foot.'+s);link('foot.'+s,B.an[i],null,null,true)});
 const parentIdx=H.parent.map(p=>p==null?-1:H.bones.indexOf(p));
 // fingers: curl toward the palm; grip point and handle axis for dumbbells
 const fingers=[],grip=[];
 if(bi('f21.L')>=0)for(const s of ['L','R']){const hd=wpos[bi('hand.'+s)],k2=V3(jp0('k2.'+s)),k5=V3(jp0('k5.'+s)),tip=V3(jp0('tip3.'+s)),th=V3(jp0('thTip.'+s));
  const fp=new T.Vector3();for(let n=2;n<6;n++)fp.add(wpos[bi('f'+n+'1.'+s)]);fp.multiplyScalar(.25);
  const across=new T.Vector3().subVectors(k2,k5).normalize(),fdir=new T.Vector3().subVectors(tip,fp);fdir.addScaledVector(across,-fdir.dot(across)).normalize();
  let nP=new T.Vector3().crossVectors(fdir,across).normalize();if(nP.dot(new T.Vector3().subVectors(th,fp))<0)nP.negate();
  // handle: a bar across the palm; each finger closes joint by joint until it touches the bar, like a real hand
  const R=HGRIP.r*sc,C=fp.clone().addScaledVector(fdir,HGRIP.f*sc).addScaledVector(nP,HGRIP.n*sc),bones2=[];
  const segD=(a,b)=>{const ab=new T.Vector3().subVectors(b,a);let best=1e9;for(let t=0;t<=1.0001;t+=.1){const q=a.clone().addScaledVector(ab,t).sub(C);q.addScaledVector(across,-q.dot(across));best=Math.min(best,q.length())}return best};
  const close=(js,tail,ax,caps,rho,wrap)=>{const P=js.map(j=>wpos[j].clone());P.push(tail.clone());const ang=[0,0,0].slice(0,js.length);
   const pts=()=>{const out=[P[0].clone()],q=new T.Quaternion();let acc=0;for(let k=0;k<js.length;k++){acc+=ang[k];q.setFromAxisAngle(ax,acc);out.push(out[k].clone().add(new T.Vector3().subVectors(P[k+1],P[k]).applyQuaternion(q)))}return out};
   const hitAt=()=>{const o=pts();for(let m=0;m<js.length;m++)if(segD(o[m],o[m+1])<R+rho)return true;return false};
   if(wrap){let pen=false;while(ang[0]<caps[0]){ang[0]+=.02;const h=hitAt();if(h)pen=true;else if(pen){ang[0]+=.06;break}}if(!pen)ang[0]=0}
   for(let k=wrap?1:0;k<js.length;k++){if(hitAt())break;while(ang[k]<caps[k]){ang[k]+=.02;if(hitAt()){ang[k]-=.02;break}}}
   js.forEach((j,k)=>{fingers.push({i:j,p:k?js[k-1]:bi('hand.'+s),ax,a:ang[k],seg:wrap?3+k:k});bones2.push(j)})};
  for(let n=2;n<6;n++){const js=[1,2,3].map(g=>bi('f'+n+g+'.'+s)),d=new T.Vector3().subVectors(wpos[js[1]],wpos[js[0]]).normalize();
   close(js,V3(Jw['f'+n+'3.'+s][1]),new T.Vector3().crossVectors(d,nP).normalize(),[1.7,1.9,1.4],HGRIP.rho*sc*(n===5?.85:1))}
  {const js=[bi('f12.'+s),bi('f13.'+s)],td=new T.Vector3().subVectors(th,wpos[js[0]]).normalize();let tax=across.clone();{const lineD=v=>{const q=v.clone().sub(C);q.addScaledVector(across,-q.dot(across));return q.length()};const tp=th.clone().sub(wpos[js[0]]);const dp=lineD(wpos[js[0]].clone().add(tp.clone().applyAxisAngle(tax,.5))),dn=lineD(wpos[js[0]].clone().add(tp.clone().applyAxisAngle(tax,-.5)));if(dn<dp)tax.negate()}
   close(js,th,tax,[2.2,1.2],HGRIP.rho*sc*.9,1)}
  grip.push({fdir,nP,across,fp:fp.clone().sub(hd),bones:bones2,hand:bi('hand.'+s),pos:C.clone().sub(hd),q:new T.Quaternion().setFromUnitVectors(new T.Vector3(1,0,0),across)})}
 const clav=['L','R'].map(s=>({i:bi('clav.'+s),len:wpos[bi('uarm.'+s)].distanceTo(wpos[bi('clav.'+s)])}));
 return {clav,g,H,sc,mesh,bones,wpos,map,parentIdx,U,fingers,grip,jp:k=>V3(jp0(k)),jt:k=>V3(Jw[k][1])};
}
/* move the rig's joints to the model's proportions (the poses and IK then fit the model) */
const RIG={shy:.245,shx:.215,hipx:.095,hipy:-.04,shz:0};
function rigDims(h){
 if(!h){UA=.29;FA=.26;TH=.43;SH=.42;STAND=.965;RIG.shy=.245;RIG.shx=.215;RIG.hipx=.095;RIG.hipy=-.04;RIG.shz=0;
  B.spine.position.set(0,.05,0);B.chest.position.set(0,.22,0);B.neck.position.set(0,.29,0);B.head.position.set(0,.17,0);}
 else{const P=h.jp;
  const hip=P('thigh.L'),kn=P('shin.L'),an=P('foot.L'),sh=P('uarm.L'),el=P('farm.L'),wr=P('hand.L'),root=P('hips'),sp=P('spine'),ch=P('chest'),nk=P('neck'),hd=P('head');
  TH=hip.distanceTo(kn);SH=kn.distanceTo(an);UA=sh.distanceTo(el);FA=el.distanceTo(wr);
  STAND=hip.y+.04;RIG.hipy=-.04;RIG.hipx=hip.x;
  B.spine.position.set(0,sp.y-STAND,sp.z-root.z);B.chest.position.set(0,ch.y-sp.y,ch.z-sp.z);B.neck.position.set(0,nk.y-ch.y,nk.z-ch.z);B.head.position.set(0,hd.y-nk.y,hd.z-nk.z);
  RIG.shy=sh.y-ch.y;RIG.shx=sh.x;RIG.shz=sh.z-ch.z;}
 for(const i of [0,1]){const s=S[i];B.sh[i].position.set(s*RIG.shx,RIG.shy,RIG.shz);B.el[i].position.set(0,-UA,0);B.hd[i].position.set(0,-FA,0);
  B.hip[i].position.set(s*RIG.hipx,RIG.hipy,0);B.kn[i].position.set(0,-TH,0);B.an[i].position.set(0,-SH,0)}
}
function humOldBody(show){
 if(!HUM.old){HUM.old=[];const skip=new Set();for(const d of DB)d.traverse(o=>skip.add(o));if(HEART)HEART.traverse(o=>skip.add(o));B.root.traverse(o=>{if(o.isMesh&&!skip.has(o))HUM.old.push(o)})}
 for(const o of HUM.old)o.visible=show;
}
function humUse(h){
 if(HUM.cur&&HUM.cur!==h)scene.remove(HUM.cur.mesh);
 HUM.cur=h;
 if(!h){humOldBody(true);rigDims(null);if(B.bun)B.bun.visible=BODY.sex==='f';DB.forEach((db,k)=>{if(db.parent!==B.hd[k]){B.hd[k].add(db);db.position.set(0,-.07,.012);db.quaternion.identity();db.scale.setScalar(1)}});return}
 QW.length=0;scene.add(h.mesh);humOldBody(false);rigDims(h);resetPose();B.root.updateMatrixWorld(true);
 const q=new T.Quaternion(),v1=new T.Vector3(),v2=new T.Vector3();
 for(const m of h.map){m.j.getWorldQuaternion(q);m.inv0=q.clone().invert();m.A=new T.Quaternion();
  if(m.childJ){const a=m.j.getWorldPosition(new T.Vector3()),b=m.childJ.getWorldPosition(new T.Vector3());v2.subVectors(b,a).normalize();
   v1.subVectors(h.jp(m.mhChild),h.wpos[m.i]).normalize();m.A.setFromUnitVectors(v1,v2)}}
 for(const m of h.map)if(m.useParentA){const p=h.map.find(x=>x.i===h.parentIdx[m.i]);if(p)m.A.copy(p.A)}
 h.hipOff=h.wpos[0].clone().applyMatrix4(new T.Matrix4().copy(B.root.matrixWorld).invert());
 if(HEART){const c=B.chest.getWorldPosition(new T.Vector3()),hy=c.y+(h.jp('uarm.L').y-c.y)*.6,pa=h.mesh.geometry.attributes.position.array;let fz=c.z+.1;
  for(let i=0;i<pa.length;i+=3)if(Math.abs(pa[i]-.06)<.05&&Math.abs(pa[i+1]-hy)<.06&&pa[i+2]>fz)fz=pa[i+2];
  HEART.position.set(.06,hy-c.y,fz-c.z+.025);HEART.scale.setScalar(.75)}
 setHL(HLNOW);humMorph();
}
const HGRIP={r:.016,f:.004,n:.036,rho:.011};
const QW=[];let _q=null,_qi=null,_qf=null;
function humSync(){
 const h=HUM.cur;if(!h)return;if(HEART)HEART.visible=false;if(!_q){_q=new T.Quaternion();_qi=new T.Quaternion()}B.root.updateMatrixWorld(true);
 for(const m of h.map){m.j.getWorldQuaternion(_q);_q.multiply(m.inv0).multiply(m.A);(QW[m.i]||(QW[m.i]=new T.Quaternion())).copy(_q)}
 // shoulder lift (shrugs, breathing): the rig moves the shoulder joint up; turn that into a clavicle rotation
 if(h.clav)for(let k=0;k<2;k++){const c=h.clav[k],dy=B.sh[k].position.y-RIG.shy;if(Math.abs(dy)<1e-4||!QW[c.i])continue;if(!_qi)_qi=new T.Quaternion();
  B.chest.getWorldQuaternion(_qi);const ax=new T.Vector3(0,0,1).applyQuaternion(_qi);const rq=new T.Quaternion().setFromAxisAngle(ax,S[k]*Math.atan2(dy,c.len));QW[c.i].premultiply(rq)}
 const PZ=POSE[EXD[cur].id]||{};if(PZ.hand&&mode==='ex'&&h.grip.length)for(let k=0;k<2;k++){const G=h.grip[k],o=PZ.hand,f=new T.Vector3(...o.f).normalize(),n=new T.Vector3(...o.n);n.addScaledVector(f,-n.dot(f)).normalize();
  const mr=new T.Matrix4().makeBasis(G.fdir,G.nP,new T.Vector3().crossVectors(G.fdir,G.nP)),mt=new T.Matrix4().makeBasis(f,n,new T.Vector3().crossVectors(f,n));
  (QW[G.hand]||(QW[G.hand]=new T.Quaternion())).setFromRotationMatrix(mt.multiply(mr.transpose()))}
 const eq=(POSE[EXD[cur].id]||{}).eq||[],flat=['pushup','plank','climber','dips','bridge'].includes(EXD[cur].id)&&mode==='ex';
 const g=mode==='calc'||mode==='dash'&&!eq.length?.3:eq.some(e=>['db','tm','bike','ell'].includes(e))?1:flat?.02:.3;
 for(const f of h.fingers){if(!_qf)_qf=new T.Quaternion();_qf.setFromAxisAngle(f.ax,PZ.curl&&mode==='ex'?PZ.curl[f.seg]:f.a*g+.08*(1-g));(QW[f.i]||(QW[f.i]=new T.Quaternion())).copy(QW[f.p]).multiply(_qf)}
 for(let i=0;i<h.bones.length;i++){const b=h.bones[i],p=h.parentIdx[i];if(!QW[i])continue;if(p<0){b.quaternion.copy(QW[i]);b.position.copy(h.hipOff).applyMatrix4(B.root.matrixWorld)}else{_qi.copy(QW[p]).invert();b.quaternion.copy(_qi.multiply(QW[i]))}}
 if(h.grip.length)for(let k=0;k<2;k++){const db=DB[k];if(!db)continue;const gp=h.grip[k];if(db.parent!==h.bones[gp.hand])h.bones[gp.hand].add(db);db.position.copy(gp.pos);db.quaternion.copy(gp.q);db.scale.setScalar(1)}
}
function humMorph(){
 const h=HUM.cur;if(!h)return;const bmi=Math.max(15,Math.min(45,+BODY.bmi||23));
 const inf=[Math.max(0,Math.min(1,(23-bmi)/5.5)),Math.max(0,Math.min(1.9,(bmi-23)/8)),Math.max(0,Math.min(2.2,(bmi-24)/5))*(h.g==='male'?1:.8)];
 h.mesh.morphTargetInfluences=inf;for(const s of h.mesh.userData.shells)s.morphTargetInfluences=inf;
 const age=+BODY.age||30,g2=Math.max(0,Math.min(1,(age-45)/30)),hc=lin(h.g==='female'?0x16110e:0x120e0c).lerp(lin(0xb8b4ae),g2*.8);
 for(const s of h.mesh.userData.shells)if(s.material.userData.kind==='hair')s.material.color.copy(hc);if(h.mesh.userData.tail)h.mesh.userData.tail.material.color.copy(hc);
}
let HLNOW=[];
function humWant(sex){const g=sex==='f'?'female':'male';if(HUM.want===g)return;HUM.want=g;humFetch(g).then(h=>{if(HUM.want!==g)return;if(h)humUse(h);else humUse(null)})}
