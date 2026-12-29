
/* ---------- realistic human (MakeHuman CC0 mesh) driven by the procedural rig ----------
   models/<female|male>.bin: built by tools/build_mh.py from MakeHuman CC0 assets (mesh, targets, skeleton, weights).
   The old shape-based figure stays as the fallback if a model can't load. */
const HUM={cur:null,cache:{},want:null,old:null};
const MUSID=['','chest','back','abs','glute','delt','traps','uarm','farm','thigh','calf'];
function humFetch(g){
 if(!HUM.cache[g])HUM.cache[g]=fetch('models/'+g+'.bin').then(r=>{if(!r.ok)throw new Error('http');return r.arrayBuffer()}).then(b=>humBuild(b,g)).catch(()=>{delete HUM.cache[g];return null});
 return HUM.cache[g];
}
function humBuild(buf,g){
 const dv=new DataView(buf),hl=dv.getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl)));
 let o=4+hl;const n=H.v,nt=H.t;const take=(Ctor,len)=>{const a=new Ctor(buf.slice(o,o+len*Ctor.BYTES_PER_ELEMENT));o+=len*Ctor.BYTES_PER_ELEMENT;o+=(4-o%4)%4;return a};
 const qp=take(Int16Array,n*3),md=H.morphs.map(()=>take(Int16Array,n*3)),idx=take(Uint16Array,nt*3),si=take(Uint8Array,n*4),sw=take(Uint8Array,n*4),col=take(Uint8Array,n*3),mus=take(Uint8Array,n);
 const Jw=H.joints,jp=k=>Jw[k][0];
 // scale so the leg (hip to ankle) is as long as the rig's leg: floors, benches and pedals stay where they are
 const d3=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
 const sc=.85/(d3(jp('thigh.L'),jp('shin.L'))+d3(jp('shin.L'),jp('foot.L')));
 const pos=new Float32Array(n*3);for(let i=0;i<n*3;i++)pos[i]=qp[i]*H.qp*sc;
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(pos,3));
 geo.setIndex(new T.BufferAttribute(idx,1));
 geo.setAttribute('skinIndex',new T.Uint8BufferAttribute(si,4));
 geo.setAttribute('skinWeight',new T.Uint8BufferAttribute(sw,4,true));
 geo.setAttribute('color',new T.Uint8BufferAttribute(col,3,true));
 geo.setAttribute('muscle',new T.BufferAttribute(new Float32Array(mus),1));
 geo.computeVertexNormals();
 const nrm=geo.attributes.normal.array;
 const mp=[],mn=[];
 for(const m of md){const d=new Float32Array(n*3);for(let i=0;i<n*3;i++)d[i]=m[i]*H.qd*sc;
  const tg=new T.BufferGeometry();const p2=new Float32Array(n*3);for(let i=0;i<n*3;i++)p2[i]=pos[i]+d[i];tg.setAttribute('position',new T.BufferAttribute(p2,3));tg.setIndex(geo.index);tg.computeVertexNormals();
  const dn=tg.attributes.normal.array,nd=new Float32Array(n*3);for(let i=0;i<n*3;i++)nd[i]=dn[i]-nrm[i];tg.dispose();
  mp.push(new T.BufferAttribute(d,3));mn.push(new T.BufferAttribute(nd,3))}
 geo.morphAttributes.position=mp;geo.morphAttributes.normal=mn;geo.morphTargetsRelative=true;
 // material: vertex colours + yellow glow on the muscles that the exercise works
 const U={hlOn:{value:new Float32Array(12)},hlAmt:{value:.5}};
 const mat=new T.MeshStandardMaterial({vertexColors:true,skinning:true,morphTargets:true,morphNormals:true,roughness:.58,metalness:0});
 mat.onBeforeCompile=sh=>{sh.uniforms.hlOn=U.hlOn;sh.uniforms.hlAmt=U.hlAmt;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float muscle;uniform float hlOn[12];varying float vOn;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOn=hlOn[int(muscle+.5)];');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float hlAmt;varying float vOn;').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 {float on=smoothstep(.25,.75,vOn);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.77,.08),.55*on);totalEmissiveRadiance+=vec3(1.,.64,0.)*hlAmt*on;}`)};
 mat.customProgramCacheKey=()=>'sfHuman';
 // bones: rest = no rotation, placed at the MakeHuman joint heads
 const bones=H.bones.map(()=>new T.Bone()),wpos=H.bones.map(b=>new T.Vector3(...jp(b)).multiplyScalar(sc));
 H.bones.forEach((b,i)=>{const p=H.parent[i];if(p==null){bones[i].position.copy(wpos[i])}else{const pi=H.bones.indexOf(p);bones[pi].add(bones[i]);bones[i].position.copy(wpos[i]).sub(wpos[pi])}});
 const mesh=new T.SkinnedMesh(geo,mat);mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;
 mesh.add(bones[0]);mesh.bind(new T.Skeleton(bones));
 mesh.morphTargetInfluences=[0,0,0];
 const bi=k=>H.bones.indexOf(k);
 // eyes (white, iris, pupil), so the face looks alive
 const eyeW=new T.MeshStandardMaterial({color:0xf4f1ec,roughness:.25}),iris=new T.MeshStandardMaterial({color:g==='female'?0x5a3a22:0x3b2a1d,roughness:.3}),pup=new T.MeshBasicMaterial({color:0x080808});
 const headB=bones[bi('head')];
 for(const s of ['L','R']){const e=new T.Vector3(...H.eyes[s]).multiplyScalar(sc).sub(wpos[bi('head')]);const gq=new T.Group();gq.position.copy(e);headB.add(gq);
  const r=.0118*sc;const ball=new T.Mesh(new T.SphereGeometry(r,20,14),eyeW);gq.add(ball);
  const ir=new T.Mesh(new T.CircleGeometry(r*.5,20),iris);ir.position.z=r*.985;gq.add(ir);
  const pp=new T.Mesh(new T.CircleGeometry(r*.22,14),pup);pp.position.z=r*.99;gq.add(pp)}
 // hair: a thin shell over the scalp, plus a ponytail for the female character
 const hairMat=new T.MeshStandardMaterial({color:0x1c140e,roughness:.85,skinning:true,morphTargets:true,morphNormals:true});
 {const isH=i=>mus[i]===11;const off=g==='female'?.009:.004;
  const map=new Int32Array(n).fill(-1),hp=[],hs=[],hw=[],hm=[[],[],[]],hmn=[[],[],[]],ti=[];let k=0;
  for(let t=0;t<nt;t++){const a=idx[t*3],b=idx[t*3+1],c=idx[t*3+2];if(!(isH(a)&&isH(b)&&isH(c)))continue;
   for(const v of [a,b,c]){if(map[v]<0){map[v]=k++;for(let j=0;j<3;j++)hp.push(pos[v*3+j]+nrm[v*3+j]*off);for(let j=0;j<4;j++){hs.push(si[v*4+j]);hw.push(sw[v*4+j])}
     for(let m=0;m<3;m++)for(let j=0;j<3;j++){hm[m].push(mp[m].array[v*3+j]);hmn[m].push(mn[m].array[v*3+j])}}ti.push(map[v])}}
  if(k){const hg=new T.BufferGeometry();hg.setAttribute('position',new T.Float32BufferAttribute(hp,3));hg.setAttribute('skinIndex',new T.Uint8BufferAttribute(hs,4));hg.setAttribute('skinWeight',new T.Uint8BufferAttribute(hw,4,true));hg.setIndex(ti);hg.computeVertexNormals();
   hg.morphAttributes.position=hm.map(a=>new T.Float32BufferAttribute(a,3));hg.morphAttributes.normal=hmn.map(a=>new T.Float32BufferAttribute(a,3));hg.morphTargetsRelative=true;
   const hair=new T.SkinnedMesh(hg,hairMat);hair.castShadow=true;hair.frustumCulled=false;hair.morphTargetInfluences=[0,0,0];mesh.add(hair);hair.bind(mesh.skeleton);mesh.userData.hair=hair}}
 if(g==='female'){const hd=wpos[bi('head')],tl=new T.Vector3(...Jw.head[1]).multiplyScalar(sc);const top=tl.y-hd.y;
  const pt=new T.Group();pt.position.set(0,top*.55,-.085*sc);pt.rotation.x=.5;headB.add(pt);
  const tie=new T.Mesh(new T.CylinderGeometry(.016,.016,.02,12),new T.MeshStandardMaterial({color:0xe2405f,roughness:.5}));pt.add(tie);
  const tail=new T.Mesh(new T.CylinderGeometry(.03,.008,.2,14),hairMat.clone());tail.material.skinning=false;tail.material.morphTargets=false;tail.material.morphNormals=false;tail.position.y=-.1;tail.scale.z=.7;tail.castShadow=true;pt.add(tail);
  const bun=new T.Mesh(new T.SphereGeometry(.03,14,10),tail.material);bun.position.y=.006;bun.scale.set(1,.8,.85);pt.add(bun)}
 // map rig joints -> bones; A = rotation that turns the MakeHuman rest limb into the rig's rest limb
 const map=[];
 const link=(bk,j,childJ,mhChild,useParentA)=>map.push({i:bi(bk),j,childJ,mhChild,useParentA});
 link('hips',B.root);link('spine',B.spine);link('chest',B.chest);link('neck',B.neck);link('head',B.head);
 [['L',0],['R',1]].forEach(([s,i])=>{link('clav.'+s,B.chest);link('uarm.'+s,B.sh[i],B.el[i],'farm.'+s);link('farm.'+s,B.el[i],B.hd[i],'hand.'+s);link('hand.'+s,B.hd[i],null,null,true);
  link('thigh.'+s,B.hip[i],B.kn[i],'shin.'+s);link('shin.'+s,B.kn[i],B.an[i],'foot.'+s);link('foot.'+s,B.an[i],null,null,true)});
 const parentIdx=H.parent.map(p=>p==null?-1:H.bones.indexOf(p));
 const hum={g,H,sc,mesh,bones,wpos,map,parentIdx,U,jp:k=>new T.Vector3(...jp(k)).multiplyScalar(sc),jt:k=>new T.Vector3(...Jw[k][1]).multiplyScalar(sc)};
 return hum;
}
/* move the rig's joints to the model's proportions (the poses and IK then fit the model) */
const RIG={shy:.245,shx:.215,hipx:.095,hipy:-.04};
function rigDims(h){
 const P=h?h.jp:null;
 if(!h){UA=.29;FA=.26;TH=.43;SH=.42;STAND=.965;RIG.shy=.245;RIG.shx=.215;RIG.hipx=.095;RIG.hipy=-.04;
  B.spine.position.set(0,.05,0);B.chest.position.set(0,.22,0);B.neck.position.set(0,.29,0);B.head.position.set(0,.17,0);}
 else{
  const hip=P('thigh.L'),kn=P('shin.L'),an=P('foot.L'),sh=P('uarm.L'),el=P('farm.L'),wr=P('hand.L'),root=P('hips'),sp=P('spine'),ch=P('chest'),nk=P('neck'),hd=P('head');
  TH=hip.distanceTo(kn);SH=kn.distanceTo(an);UA=sh.distanceTo(el);FA=el.distanceTo(wr);
  STAND=hip.y+.04;RIG.hipy=-.04;RIG.hipx=hip.x;
  const rz=root.z;
  B.spine.position.set(0,sp.y-STAND,sp.z-rz);B.chest.position.set(0,ch.y-sp.y,ch.z-sp.z);B.neck.position.set(0,nk.y-ch.y,nk.z-ch.z);B.head.position.set(0,hd.y-nk.y,hd.z-nk.z);
  RIG.shy=sh.y-ch.y;RIG.shx=sh.x;RIG.shz=sh.z-ch.z;
 }
 for(const i of [0,1]){const s=S[i];B.sh[i].position.set(s*RIG.shx,RIG.shy,h?RIG.shz:0);B.el[i].position.set(0,-UA,0);B.hd[i].position.set(0,-FA,0);
  B.hip[i].position.set(s*RIG.hipx,RIG.hipy,0);B.kn[i].position.set(0,-TH,0);B.an[i].position.set(0,-SH,0)}
}
function humOldBody(show){
 if(!HUM.old){HUM.old=[];const skip=new Set();for(const d of DB)d.traverse(o=>skip.add(o));if(HEART)HEART.traverse(o=>skip.add(o));B.root.traverse(o=>{if(o.isMesh&&!skip.has(o))HUM.old.push(o)})}
 for(const o of HUM.old)o.visible=show;
}
function humUse(h){
 if(HUM.cur&&HUM.cur!==h)scene.remove(HUM.cur.mesh);
 HUM.cur=h;
 if(!h){humOldBody(true);rigDims(null);if(B.bun)B.bun.visible=BODY.sex==='f';return}
 scene.add(h.mesh);humOldBody(false);rigDims(h);resetPose();B.root.updateMatrixWorld(true);
 // rest frames of the rig and the A rotations
 const q=new T.Quaternion(),v1=new T.Vector3(),v2=new T.Vector3();
 for(const m of h.map){m.j.getWorldQuaternion(q);m.inv0=q.clone().invert();m.A=new T.Quaternion();
  if(m.childJ){const a=m.j.getWorldPosition(new T.Vector3()),b=m.childJ.getWorldPosition(new T.Vector3());v2.subVectors(b,a).normalize();
   v1.subVectors(h.jp(m.mhChild),h.wpos[m.i]).normalize();m.A.setFromUnitVectors(v1,v2)}}
 for(const m of h.map)if(m.useParentA){const p=h.map.find(x=>x.i===h.parentIdx[m.i]);if(p)m.A.copy(p.A)}
 h.hipOff=h.wpos[0].clone().applyMatrix4(new T.Matrix4().copy(B.root.matrixWorld).invert());
 // heart icon just in front of the chest
 if(HEART){const c=B.chest.getWorldPosition(new T.Vector3()),hy=c.y+(h.jp('uarm.L').y-c.y)*.6,pa=h.mesh.geometry.attributes.position.array;let fz=c.z+.1;
  for(let i=0;i<pa.length;i+=3)if(Math.abs(pa[i]-.06)<.05&&Math.abs(pa[i+1]-hy)<.06&&pa[i+2]>fz)fz=pa[i+2];
  HEART.position.set(.06,hy-c.y,fz-c.z+.02);HEART.scale.setScalar(.75)}
 setHL(HLNOW);humMorph();
}
const QW=[];let _q=null,_qi=null;
function humSync(){
 const h=HUM.cur;if(!h)return;if(!_q){_q=new T.Quaternion();_qi=new T.Quaternion()}B.root.updateMatrixWorld(true);
 for(const m of h.map){m.j.getWorldQuaternion(_q);_q.multiply(m.inv0).multiply(m.A);(QW[m.i]||(QW[m.i]=new T.Quaternion())).copy(_q)}
 for(const m of h.map){const b=h.bones[m.i],p=h.parentIdx[m.i];if(p<0){b.quaternion.copy(QW[m.i]);b.position.copy(h.hipOff).applyMatrix4(B.root.matrixWorld)}else{_qi.copy(QW[p]).invert();b.quaternion.copy(_qi.multiply(QW[m.i]))}}
}
function humMorph(){
 const h=HUM.cur;if(!h)return;const bmi=Math.max(15,Math.min(45,+BODY.bmi||23));
 const inf=[Math.max(0,Math.min(1,(23-bmi)/5.5)),Math.max(0,Math.min(1.7,(bmi-23)/10)),Math.max(0,Math.min(1.2,(bmi-25)/9))*(h.g==='male'?1:.75)];
 h.mesh.morphTargetInfluences=inf;if(h.mesh.userData.hair)h.mesh.userData.hair.morphTargetInfluences=inf;
 const age=+BODY.age||30,g2=Math.max(0,Math.min(1,(age-45)/30));const hm=h.mesh.userData.hair;if(hm)hm.material.color.setRGB(.11+.5*g2,.08+.5*g2,.055+.5*g2);
}
let HLNOW=[];
function humWant(sex){const g=sex==='f'?'female':'male';if(HUM.want===g)return;HUM.want=g;humFetch(g).then(h=>{if(HUM.want!==g)return;if(h)humUse(h);else humUse(null)})}
