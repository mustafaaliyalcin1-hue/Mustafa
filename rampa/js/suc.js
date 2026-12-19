/* Kaçak Plaka · açık dünya eklentileri
   - Araba çalma: yürürken trafikteki bir arabanın yanına gel, ARABAYI ÇAL (Enter). Kapıyı elle açarsın, sürücüyü dışarı çekip yere atarsın,
     elinde silah varsa ona doğrultursun (o ellerini kaldırır), binip kapıyı kapatırsın; sürücü kalkıp seni bir süre kovalar.
     Kapı, trafik modelinin gövdesinden oyunda kesilir (kapiBol); hazır modeller yüklenmemişse eski hızlı çalma kullanılır.
     Kendi araban park ettiğin yerde kalır; yanına yürüyüp yine İN/BİN ile geri dönersin.
   - Boyacı: içinden geçince polis seni tanımaz (aranma silinir, çalıntı arabanın rengi değişir).
   - Hurdacı: çalıntı arabayı satıp para kazanırsın.
   Oyunun içine index.html sonundaki window.TT köprüsüyle erişir; oyun SUC.frame / SUC.foot / SUC.mini'yi çağırır. */
(()=>{
const SUC={busy:false,mods:[]};window.SUC=SUC;// başka modüller (js/mulk.js …) SUC.mods'a {frame,mini} ekler
const ST={jack:null,chase:[],cur:null,parked:[],own:null,flee:[],shops:[],shopT:0,restY:null,padIn:null,padCD:0,btn:null,btnTgt:null,scan:0};
const NAMES={sedan:['Sedan',1400],hatch:['Hatchback',1100],suv:['SUV',2200],van:['Panelvan',1600],hero:['Spor coupe',3200],taxi:['Taksi',900]};
const PAINT=[0xb3121f,0x1d4ed8,0x15803d,0xf59e0b,0x0f172a,0xe5e7eb,0x7c3aed,0x0e7490,0xbe185d,0x78350f];
const SHOUT=['“Arabam! Hırsız var!”','“İmdat, arabamı çaldılar!”','“Polis çağırıyorum!”','“Dur, o benim arabam!”'];
SUC.boya=()=>{if(!ST.cur||!ST.cur.mesh)return false;const pm=ST.cur.mesh.userData.paint;if(pm)pm.color.setHex(PAINT[Math.random()*PAINT.length|0]);ST.cur.hot=false;return true;};
SUC.arac=()=>ST.cur&&ST.cur.mesh?ST.cur:null;SUC.jackAktif=()=>!!(ST.jack&&!ST.jack.in);// biniş/iniş animasyonu (js/binis.js) çalıntı aracın modelini, kapısını ve koltuğunu buradan alır
const live=SUC.live=T=>T.S.mode==='serbest'&&!T.S.menuDemo;
const dist=(ax,az,bx,bz)=>Math.hypot(ax-bx,az-bz);

/* ---------- çalınan arabanın görünüşü: trafikteki modelin aynısı ---------- */
function trafMesh(T,a){const THREE=T.THREE,g=new THREE.Group();let name='Sedan',value=1000;
  if(T.TCARS.ready&&a.tt!==undefined){const Y=T.TCARS.types[a.tt];const nm=NAMES[Y.name]||['Araba',1000];name=nm[0];value=nm[1];
    const bm=Y.ib.material.clone(),c=new THREE.Color(a.col);if(Y.ib.instanceColor)Y.ib.getColorAt(a.ti2,c);bm.color.copy(c);
    const b=new THREE.Mesh(Y.ib.geometry,bm),r=new THREE.Mesh(Y.ir.geometry,Y.ir.material);b.castShadow=r.castShadow=true;g.add(b,r);g.userData.paint=bm;}
  else{const R=T.TR,bm=R.body.material.clone();bm.color.set(a.col);
    const add=(m,mat,L)=>{const o=new THREE.Mesh(m.geometry,mat);o.applyMatrix4(L);o.castShadow=true;g.add(o);};
    add(R.body,bm,R.L.body);add(R.cab,R.cab.material,R.L.cab);add(R.head,R.head.material,R.L.head);add(R.tail,R.tail.material,R.L.tail);for(const L of R.L.w)add(R.wh,R.wh.material,L);g.userData.paint=bm;}
  T.scene.add(g);return {mesh:g,name,value,hot:true};}

let SURUCU=null;import('../models/blender/surucu.js?v=20261218a').then(m=>m.hazir.then(ok=>{if(ok)SURUCU=m;})).catch(e=>console.warn('sürücü',e));
/* ---------- arabayı bir yere ışınla (oyunun kendi ışınlama düzeniyle aynı) ---------- */
function teleport(T,x,y,z,yaw,q){const c=T.car,V=T.THREE.Vector3;c.pos.set(x,y,z);c.yaw=yaw;c.vel.set(0,0,0);c.v=0;c.state='free';c.steer=0;
  if(q)c.q.copy(q);else T.basisQuat(c.q,new V(Math.cos(yaw),0,Math.sin(yaw)),T.AY);T.PREV.p.copy(c.pos);T.PREV.q.copy(c.q);T.cam.head=yaw;T.snap();}

/* şimdiki aracı olduğu yere park et (kendi araban ya da çalıntı) */
function parkCurrent(T){const c=T.car,e={pos:c.pos.clone(),q:c.q.clone(),yaw:c.yaw};
  if(!ST.cur){const g=T.CAR.g.clone(true);g.position.copy(T.CAR.g.position);g.quaternion.copy(T.CAR.g.quaternion);g.visible=true;T.scene.add(g);e.own=true;e.mesh=g;ST.own=e;}
  else{e.own=false;e.mesh=ST.cur.mesh;e.info=ST.cur;}
  ST.parked.push(e);}

function activate(T,tgt){const F=T.FOOT;
  if(tgt.kind==='traffic'){const a=tgt.a,info=trafMesh(T,a);
    if(ST.restY===null)ST.restY=T.car.pos.y;
    parkCurrent(T);ST.cur=info;teleport(T,a.x,ST.restY,a.z,a.yaw);
    // sürücü kapıdan fırlar ve kaçar
    const sx=-Math.sin(a.yaw),sz=Math.cos(a.yaw),side=(F.pos.x-a.x)*sx+(F.pos.z-a.z)*sz>0?-1:1;
    const shirts=[0xd62828,0x2a9d8f,0xe9c46a,0x264653,0x8338ec,0x3a86ff],skins=[0xf1c27d,0xe0ac69,0xc68642,0x8d5524];
    const g=T.buildPerson(shirts[Math.random()*shirts.length|0],0x22223b,skins[Math.random()*skins.length|0],{hair:0x2b1d14});T.scene.add(g);
    const p={g,x:a.x+sx*side*1.3,z:a.z+sz*side*1.3,yaw:Math.atan2(sz*side,sx*side)+(Math.random()-.5)*.6,t:0};g.position.set(p.x,0,p.z);ST.flee.push(p);
    T.pop(SHOUT[Math.random()*SHOUT.length|0]);T.bigMsg('ARABA ÇALINDI',info.name+' artık senin · hurdacıya götür ya da sür',1900);T.sfx('thud');
    // a.tt/a.ti2 (modeldeki yeri) aynı kalır, araç sadece uzakta yeniden doğar
    T.placeCar(a,a.x,a.z,260,420);
    const seen=T.POL.cars.some(p=>dist(p.x,p.z,a.x,a.z)<90)||Math.random()<.5;
    if(T.SET.police&&seen){T.polWant(Math.max(1,T.POL.wanted),'Araba çaldın');}
    T.newsAdd&&T.newsAdd('polis','Sokakta araba çalındı','Bir '+info.name.toLocaleLowerCase('tr-TR')+' sürücüsünün elinden alındı. Polis şüpheliyi arıyor.');
    return;}
  // park edilmiş bir araca (kendi araban ya da daha önce çaldığın) bin
  const e=tgt.e;ST.parked.splice(ST.parked.indexOf(e),1);parkCurrent(T);
  if(e.own){T.scene.remove(e.mesh);ST.own=null;ST.cur=null;T.CAR.g.visible=true;T.pop('Kendi arabana döndün 🔑','gold');}
  else{ST.cur=e.info;T.pop(e.info.name+' · tekrar bindin');}
  teleport(T,e.pos.x,e.pos.y,e.pos.z,e.yaw,e.q);}

/* yürürken yakındaki binilebilir araç: trafikteki araba ya da park edilmiş araç */
function target(T){const F=T.FOOT,c=T.car;if(!F.on||F.inTaxi||F.sit)return null;let best=null,bd=4.3;
  for(const a of T.TRAF.cars){if(a.voltra||(a.y||0)>.5||a.v>7)continue;const d=dist(F.pos.x,F.pos.z,a.x,a.z);if(d<bd){bd=d;best={kind:'traffic',a,d};}}
  for(const e of ST.parked){const d=dist(F.pos.x,F.pos.z,e.pos.x,e.pos.z);if(d<bd){bd=d;best={kind:'parked',e,d};}}
  if(best&&dist(F.pos.x,F.pos.z,c.pos.x,c.pos.z)<=Math.min(4.5,best.d))return null;// o anki aracın daha yakın: oyun kendisi bindirir
  return best;}

/* ---------- araba çalma sahnesi ---------- */
const KAPI=new Map();
// trafik modelinin boya ve geri kalan geometrisinden sürücü kapısını (sol ön, -Z yanı) ayır: aynı köşe verisi, iki ayrı üçgen listesi
function kapiBol(T,Y){if(KAPI.has(Y.name))return KAPI.get(Y.name);const THREE=T.THREE,gb=Y.ib.geometry;gb.computeBoundingBox();const bb=gb.boundingBox;
  const L=bb.max.x-bb.min.x,H=bb.max.y-bb.min.y,cx=(bb.max.x+bb.min.x)/2,x0=cx-L*.1,x1=cx+L*.17,y0=bb.min.y+H*.24,y1=bb.min.y+H*.86,zO=bb.min.z+.36,mx=L*.08,my=H*.1;
  const bol=g=>{const pos=g.attributes.position,idx=g.index?g.index.array:null,n=idx?idx.length:pos.count;const grs=g.groups.length?g.groups:[{start:0,count:n,materialIndex:0}];
    const A=[],B=[],ga=[],gbb=[];for(const gr of grs){const a0=A.length,b0=B.length;for(let i=gr.start;i<gr.start+gr.count;i+=3){let x=0,y=0,z=0,ok=true;for(let k=0;k<3;k++){const v=idx?idx[i+k]:i+k,vx=pos.getX(v),vy=pos.getY(v),vz=pos.getZ(v);x+=vx;y+=vy;z+=vz;if(vx<x0-mx||vx>x1+mx||vy<y0-my||vy>y1+my||vz>zO+.2)ok=false;}x/=3;y/=3;z/=3;
        const kapi=ok&&x>x0&&x<x1&&y>y0&&y<y1&&z<zO;/* ağırlık merkezi kapıda ve köşeleri kapıdan taşmıyor: kaba kutularda gerilmiş üçgen olmaz */const L2=kapi?B:A;for(let k=0;k<3;k++)L2.push(idx?idx[i+k]:i+k);}
      if(A.length>a0)ga.push([a0,A.length-a0,gr.materialIndex]);if(B.length>b0)gbb.push([b0,B.length-b0,gr.materialIndex]);}
    const mk=(I,G)=>{const o=new THREE.BufferGeometry();for(const k in g.attributes)o.setAttribute(k,g.attributes[k]);o.setIndex(I);for(const [a,c,m] of G)o.addGroup(a,c,m);o.boundingSphere=g.boundingSphere;return o;};
    return [mk(A,ga),mk(B,gbb)];};
  const [bA,bK]=bol(gb),[rA,rK]=bol(Y.ir.geometry);const r={bA,bK,rA,rK,hinge:new THREE.Vector3(x1,0,bb.min.z+.04),W:bb.max.z-bb.min.z,doorX:(x0+x1)/2};KAPI.set(Y.name,r);return r;}
function jackMesh(T,a){const THREE=T.THREE;if(!T.TCARS.ready||a.tt===undefined)return null;const Y=T.TCARS.types[a.tt];if(!Y||!Y.ib.geometry)return null;
  const K=Y.kapi||kapiBol(T,Y),nm=NAMES[Y.name]||['Araba',1000],g=new THREE.Group();const bm=Y.ib.material.clone(),c=new THREE.Color(a.col);if(Y.ib.instanceColor)Y.ib.getColorAt(a.ti2,c);bm.color.copy(c);
  const body=new THREE.Mesh(K.bA,bm),rest=new THREE.Mesh(K.rA,Y.ir.material);const piv=new THREE.Group();piv.position.copy(K.hinge);
  const dP=new THREE.Mesh(K.bK,bm),dR=new THREE.Mesh(K.rK,Y.ir.material);for(const m of [dP,dR])m.position.copy(K.hinge).negate();piv.add(dP,dR);
  for(const m of [body,rest,dP,dR])m.castShadow=true;g.add(body,rest,piv);g.userData.paint=bm;g.userData.kapi=piv;g.position.set(a.x,0,a.z);g.rotation.set(0,-a.yaw,0);T.scene.add(g);
  return {mesh:g,name:nm[0],value:nm[1],hot:true,K};}
/* oyuncunun araba çalma hareketleri (surucu.glb klipleri, js/binis.js üzerinden): kapıya yürü, kapıyı aç, sürücüyü dışarı çek, bekle;
   silah elindeyse tehdit kısmında klip bırakılır (nişan duruşu oyunun kendi IK'sıyla) */
function jackKlip(J,t){const BN=window.BINIS;if(!BN||!BN.hazir())return;const S=BN.sure,X=(a,b,k)=>[[a[0],a[1],1-k],[b[0],b[1],k]];
  const yuru=['Yuru',(t*1.25)%S('Yuru')],ac=['Kapi_Ac',Math.max(0,t-.7)/.6*S('Kapi_Ac')*.7],cek=['Disari_Cek',Math.min(1,Math.max(0,t-1.3))*S('Disari_Cek')*.98],dur=['Bekle',Math.max(0,t-2.3)%S('Bekle')];
  if(t<.7)BN.poz([yuru],Math.min(1,t/.2));
  else if(t<1.3)BN.poz(t<.85?X(yuru,ac,(t-.7)/.15):[ac]);
  else if(t<2.3)BN.poz(t<1.45?X(ac,cek,(t-1.3)/.15):[cek]);
  else if(J.armed)BN.poz([cek],1-Math.min(1,(t-2.3)/.3));
  else BN.poz(t<2.5?X(cek,dur,(t-2.3)/.2):[dur]);}
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
function jackStart(T,a){const info=jackMesh(T,a);if(!info)return false;const F=T.FOOT;
  const sx=-Math.sin(a.yaw),sz=Math.cos(a.yaw),fx=Math.cos(a.yaw),fz=Math.sin(a.yaw);// sağ ve ileri; sürücü kapısı sol (-sağ) yanda
  const side=-(info.K.W/2+.62),dX=info.K.doorX-.25;const spot={x:a.x+fx*dX+sx*side,z:a.z+fz*dX+sz*side};
  const SK=info.K.seat,seat=SK?{x:a.x+fx*SK.x+sx*SK.z,z:a.z+fz*SK.x+sz*SK.z,y:SK.y}:{x:a.x+fx*(dX-.25)+sx*-.38,z:a.z+fz*(dX-.25)+sz*-.38};const ground={x:a.x+fx*(dX-1.1)+sx*(side-1.4),z:a.z+fz*(dX-1.1)+sz*(side-1.4)};
  const shirts=[0xd62828,0x2a9d8f,0xe9c46a,0x264653,0x8338ec,0x3a86ff],skins=[0xf1c27d,0xe0ac69,0xc68642,0x8d5524];
  /* sürücü: gerçekçi yaya modeli (Rocketbox); hareketleri yayalar-hazir.js Blender kliplerinden (Surus_Otur, Disari_Atil, Eller_Yukari, Kos) */
  const d=T.buildPerson(shirts[Math.random()*shirts.length|0],0x22223b,skins[Math.random()*skins.length|0],{hair:0x2b1d14});T.scene.add(d);d.visible=true;
  const a0={x:a.x,z:a.z,yaw:a.yaw};T.placeCar(a,a.x,a.z,260,420);/* trafik örneği uzakta yeniden doğar; yerinde artık ayrı (kapısı açılan) model var */
  ST.jack={t:0,a:a0,info,from:{x:F.pos.x,z:F.pos.z},spot,seat,ground,d,face:Math.atan2(-sz,-sx),armed:!!(T.cbArmed&&T.cbArmed()),said:0};
  T.sfx('thud');return true;}
function jackTick(T,dt){const J=ST.jack,F=T.FOOT,a=J.a,d=J.d,po=d.userData.pose;J.t+=dt;const t=J.t,piv=J.info.mesh.userData.kapi;
  const yawTo=(x,z,tx,tz)=>Math.atan2(tz-z,tx-x);
  // 1) kapıya yürü (0-0.7 s)
  if(J.in){}else if(t<.7){const k=smooth(t/.7);F.pos.x=J.from.x+(J.spot.x-J.from.x)*k;F.pos.z=J.from.z+(J.spot.z-J.from.z)*k;F.yaw=yawTo(F.pos.x,F.pos.z,a.x,a.z);}
  else{F.pos.x=J.spot.x;F.pos.z=J.spot.z;}
  // 2) kapıyı elle aç (0.7-1.3 s), 4) binince kapat (4.6-5.0 s)
  const open=t<.7?0:t<1.3?smooth((t-.7)/.6):t<4.6?1:1-smooth((t-4.6)/.4);if(!J.in||!J.bn)piv.rotation.y=-open*1.15;/* yeni binişte kapıyı js/binis.js kapatır */
  if(t>=.7&&J.said<1){J.said=1;T.sfx('thud');}
  // 3) sürücüyü çek, yere at (1.3-2.3 s), tehdit (2.3-3.7 s)
  if(t<1.3){d.position.set(J.seat.x,J.seat.y??.05,J.seat.z);d.rotation.set(0,-a.yaw,0);if(po)po('sit',dt);}
  else if(t<2.3){const k=smooth((t-1.3)/1);d.position.set(J.seat.x+(J.ground.x-J.seat.x)*k,Math.sin(k*Math.PI)*.35,J.seat.z+(J.ground.z-J.seat.z)*k);
    d.rotation.set(0,-yawTo(J.ground.x,J.ground.z,F.pos.x,F.pos.z),0);if(po)po(d.userData.anim||(d.userData.yaya&&d.userData.yaya.hazir)?'thrown':k<.6?'run':'down',dt,3);
    if(J.said<2){J.said=2;T.pop(J.armed?'“İn arabadan! Hemen!”':'“Çık dışarı!”','red');T.sfx('thud');}}
  else if(t<3.7){d.position.set(J.ground.x,0,J.ground.z);d.rotation.set(0,-yawTo(J.ground.x,J.ground.z,F.pos.x,F.pos.z),0);if(po)po(J.armed?'hands':(d.userData.yaya&&d.userData.yaya.hazir?'thrown':'down'),dt);
    if(!J.in)F.yaw=yawTo(F.pos.x,F.pos.z,J.ground.x,J.ground.z);
    if(J.said<3){J.said=3;T.pop(J.armed?'“Kımıldama! Anahtar bende artık.”':'“Yat yere, karışma!”','red');T.pop(J.armed?'Sürücü: “Tamam, tamam! Al arabayı!”':'Sürücü: “Arabam!”');}}
  else{d.position.set(J.ground.x,0,J.ground.z);if(po)po('hands',dt);}
  if(!J.in){F.g.position.set(F.pos.x,F.pos.y,F.pos.z);F.g.rotation.set(0,-F.yaw,0);F.cam=F.yaw;jackKlip(J,t);}
  // 4) bin (3.9 s): oyuncunun arabası çalınan aracın yerine geçer, sahne modeli çalıntı aracın kendisi olur
  if(t>=3.9&&!J.in){J.in=true;const info=J.info;if(ST.restY===null)ST.restY=T.car.pos.y;parkCurrent(T);ST.cur=info;teleport(T,a.x,ST.restY,a.z,a.yaw);
    const BN=window.BINIS;J.bn=!!(BN&&BN.hazir()&&BN.bin({acik:true}));/* kapı açık: boşluğa adım, Arabaya_Bin ile otur, kapı kapanır */
    if(!J.bn){SUC.busy=true;try{T.footToggle();}finally{SUC.busy=false;}}
    T.bigMsg('ARABA ÇALINDI',info.name+' artık senin · sürücü peşinde!',1900);
    const seen=T.POL.cars.some(p=>dist(p.x,p.z,a.x,a.z)<90)||Math.random()<.5;if(T.SET.police&&seen)T.polWant(Math.max(1,T.POL.wanted),'Araba çaldın');
    T.newsAdd&&T.newsAdd('polis','Sokakta araba çalındı','Bir '+info.name.toLocaleLowerCase('tr-TR')+' sürücüsü arabasından zorla indirildi. Polis şüpheliyi arıyor.');}
  if(t>=5){ST.chase.push({g:d,x:J.ground.x,z:J.ground.z,t:0,up:0,shout:2});ST.jack=null;}}
// soyulan sürücü kalkar ve seni kovalar; yakalarsa (sen durmuşken) kapıya vurur, 25 s sonra ya da çok uzaklaşınca vazgeçer
function chaseTick(T,dt){const F=T.FOOT,c=T.car;for(let k=ST.chase.length-1;k>=0;k--){const p=ST.chase[k],g=p.g,po=g.userData.pose;p.t+=dt;
    const tx=F.on?F.pos.x:c.pos.x,tz=F.on?F.pos.z:c.pos.z,dx=tx-p.x,dz=tz-p.z,dd=Math.hypot(dx,dz);
    if(p.t<(g.userData.anim?1.45:.9)){if(po)po(g.userData.anim?'getup':'down',dt);continue;}// yerden kalkıyor
    if(p.t>25||dd>75){if(!p.gave){p.gave=1;T.pop('Sürücü: “Seni bulacağım!”');}p.x-=dx/dd*3*dt;p.z-=dz/dd*3*dt;g.position.set(p.x,0,p.z);if(po)po('walk',dt,1.3);if(p.t>32||dd>110){T.scene.remove(g);ST.chase.splice(k,1);}continue;}
    p.shout-=dt;if(p.shout<=0){p.shout=4+Math.random()*3;T.pop(['Sürücü: “Dur! Arabamı geri ver!”','Sürücü: “Hırsız! Tutun şunu!”','Sürücü: “Kaçamazsın!”'][Math.random()*3|0]);}
    const sp=F.on?5.2:6.8;if(dd>1.3){p.x+=dx/dd*sp*dt;p.z+=dz/dd*sp*dt;if(po)po('run',dt,sp);}
    else{if(po)po('cheer',dt);p.hit=(p.hit||0)-dt;if(p.hit<=0){p.hit=1.2;T.sfx('thud');T.pop(F.on?'Sürücü sana saldırıyor!':'Sürücü kapına vuruyor!','red');}}
    g.position.set(p.x,0,p.z);g.rotation.set(0,-Math.atan2(dz,dx),0);}}

SUC.foot=()=>{const T=window.TT;if(!T||!live(T)||T.busy())return false;if(ST.jack)return true;const tgt=target(T);if(!tgt)return false;
  if(tgt.kind==='traffic'&&jackStart(T,tgt.a))return true;// sahne oynar, bitince kendisi bindirir
  activate(T,tgt);return false;};// oyunun kendi İN/BİN'i bundan sonra seni bu araca bindirir

/* ---------- boyacı ve hurdacı: yolun üstünde kapı gibi bir geçit ---------- */
function signTex(T,title,sub,bg,fg){const cv=document.createElement('canvas');cv.width=512;cv.height=128;const x=cv.getContext('2d');
  x.fillStyle=bg;x.fillRect(0,0,512,128);x.fillStyle=fg;x.font='900 58px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(title,256,50);
  x.font='700 26px system-ui,sans-serif';x.globalAlpha=.85;x.fillText(sub,256,102);const t=new T.THREE.CanvasTexture(cv);t.colorSpace=T.THREE.SRGBColorSpace;t.anisotropy=4;return t;}
function buildGate(T,kind){const THREE=T.THREE,g=new THREE.Group(),boya=kind==='boya';
  const col=boya?0x2563eb:0xd97706,steel=new THREE.MeshStandardMaterial({color:0x2b2f36,roughness:.5,metalness:.6}),acc=new THREE.MeshStandardMaterial({color:col,roughness:.45,metalness:.2});
  for(const s of [-1,1]){const p=new THREE.Mesh(new THREE.BoxGeometry(.5,6.6,.5),steel);p.position.set(0,3.3,s*7.8);p.castShadow=true;g.add(p);
    const st=new THREE.Mesh(new THREE.BoxGeometry(.56,.5,.56),acc);st.position.set(0,6.2,s*7.8);g.add(st);}
  const beam=new THREE.Mesh(new THREE.BoxGeometry(.7,1.1,16.2),acc);beam.position.y=6.9;beam.castShadow=true;g.add(beam);
  const tx=signTex(T,boya?'BOYACI':'HURDACI',boya?'İçinden geç · aranma silinir':'Çalıntı araç alınır',boya?'#1d4ed8':'#b45309','#fff');
  const sm=new THREE.MeshBasicMaterial({map:tx});for(const s of [-1,1]){const p=new THREE.Mesh(new THREE.PlaneGeometry(8,2),sm);p.position.set(s*.37,8.1,0);p.rotation.y=s*Math.PI/2;g.add(p);}
  const bk=new THREE.Mesh(new THREE.BoxGeometry(.6,2.1,8.1),steel);bk.position.y=8.1;g.add(bk);
  // yerdeki işaretli alan
  const pad=new THREE.Mesh(new THREE.PlaneGeometry(10,13.4),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.28,depthWrite:false}));pad.rotation.x=-Math.PI/2;pad.position.y=.04;g.add(pad);
  if(boya){// püskürtme memeleri
    for(const s of [-1,1])for(const h of [1.6,3.2,4.8]){const n=new THREE.Mesh(new THREE.CylinderGeometry(.12,.18,.5,8),acc);n.rotation.x=Math.PI/2;n.position.set(0,h,s*7.45);g.add(n);}}
  else{const tire=new THREE.Mesh(new THREE.TorusGeometry(.5,.22,8,16),new THREE.MeshStandardMaterial({color:0x111111,roughness:.9}));for(const [z,y] of [[-8.6,.3],[-8.6,.75],[8.6,.3]]){const t=tire.clone();t.rotation.x=Math.PI/2;t.position.set(1.2,y,z);g.add(t);}}
  g.userData.pad=pad;return g;}
// sabit ızgara: her 6×6 blokta bir boyacı ve bir hurdacı (kapalı yolsa yanındaki sokak)
function shopSpot(T,kind,i0,j0){const C=T.CITY,oi=kind==='boya'?2:5,oj=kind==='boya'?1:4;
  const bi=Math.floor((i0-oi)/6)*6+oi,bj=Math.floor((j0-oj)/6)*6+oj;let best=null,bd=1e9;
  for(const di of [0,6,-6])for(const dj of [0,6,-6]){const i=bi+di,j=bj+dj;for(const k of [0,1,-1,2]){const jj=j+k;if(C.edgeClosed(i,jj,0))continue;
      const x=C.nx(i)+C.B/2,z=C.nz(jj),d=Math.hypot(C.nx(i0)-x,C.nz(j0)-z);if(d<bd){bd=d;best={i,j:jj,x,z};}break;}}
  return best;}
function shopsTick(T,dt){const C=T.CITY,F=T.FOOT,c=T.car,px=F.on?F.pos.x:c.pos.x,pz=F.on?F.pos.z:c.pos.z;
  ST.shopT-=dt;if(ST.shopT<=0){ST.shopT=1.5;const i0=C.ci(px),j0=C.cj(pz);
    for(const kind of ['hurda']){/* boyacı benzinliğe taşındı (js/benzin.js: benzin + tamir + boya tek yerde, mali) */const sp=shopSpot(T,kind,i0,j0);let s=ST.shops.find(q=>q.kind===kind);
      if(!s){s={kind,g:buildGate(T,kind)};T.scene.add(s.g);ST.shops.push(s);}
      if(sp&&(s.i!==sp.i||s.j!==sp.j)){Object.assign(s,sp);s.g.position.set(sp.x,0,sp.z);}
      s.g.visible=!!sp;}}
  for(const s of ST.shops)s.cd=(s.cd||0)-dt;if(F.on)return;
  let inPad=null;for(const s of ST.shops)if(s.g.visible&&Math.abs(c.pos.x-s.x)<5&&Math.abs(c.pos.z-s.z)<6.8&&c.pos.y<3)inPad=s;
  if(inPad&&ST.padIn!==inPad&&!(inPad.cd>0)&&Math.abs(c.v)<14){ST.padIn=inPad;inPad.cd=4;shopUse(T,inPad);}
  if(!inPad)ST.padIn=null;
  for(const s of ST.shops){const m=s.g.userData.pad.material;m.opacity=.22+.12*Math.sin(performance.now()/260);}}
function shopUse(T,s){const P=T.POL,CR=T.CAREER;
  if(s.kind==='boya'){
    if(SUC.soygun&&SUC.soygun.flat>0){SUC.fixTires();T.pop('Boyacı lastikleri değiştirdi','gold');}
    if(!P.wanted&&!(ST.cur&&ST.cur.hot)){T.pop('Boyacı: “Aranmıyorsun, boyaya gerek yok.”');return;}
    const cost=150+200*P.wanted;if(CR.money<cost){T.pop('Boyacı: “'+T.nf(cost)+' ₺ lazım, paran yetmiyor.”','red');return;}
    CR.money-=cost;T.saveCareer();if(P.wanted)T.polClear();
    if(ST.cur){const pm=ST.cur.mesh.userData.paint;if(pm)pm.color.setHex(PAINT[Math.random()*PAINT.length|0]);ST.cur.hot=false;}
    T.bigMsg('BOYANDI','Polis seni tanımıyor · −'+T.nf(cost)+' ₺',2000);T.sfx('chime');return;}
  // hurdacı
  if(!ST.cur){T.pop('Hurdacı: “Kendi arabanı almam. Bana çalıntı araç getir.”');return;}
  if(T.POL.wanted){T.pop('Hurdacı: “Polis peşindeyken olmaz! Önce izini kaybettir.”','red');return;}
  const info=ST.cur,pay=info.value;CR.money+=pay;T.saveCareer();
  const c=T.car;c.v=0;c.vel.set(0,0,0);SUC.busy=true;try{T.footToggle();}finally{SUC.busy=false;}
  if(!T.FOOT.on)return;
  T.scene.remove(info.mesh);ST.cur=null;T.CAR.g.visible=true;
  // araban park ettiğin yerde: oyunun "araba" nesnesi oraya geri döner, sen yaya kalırsın
  const e=ST.own;if(e){ST.parked.splice(ST.parked.indexOf(e),1);T.scene.remove(e.mesh);ST.own=null;teleport(T,e.pos.x,e.pos.y,e.pos.z,e.yaw,e.q);}
  T.bigMsg('SATILDI',info.name+' · +'+T.nf(pay)+' ₺',2200);T.sfx('chime');
  T.pop('Araban park ettiğin yerde · haritada 🚗 · yürü, taksi çağır ya da yeni bir araba çal','gold');}

/* ---------- her kare ---------- */
function resetAll(T){if(ST.cur){T.scene.remove(ST.cur.mesh);ST.cur=null;}for(const e of ST.parked)T.scene.remove(e.mesh);ST.parked.length=0;ST.own=null;
  for(const p of ST.flee)T.scene.remove(p.g);ST.flee.length=0;for(const p of ST.chase)T.scene.remove(p.g);ST.chase.length=0;T.CAR.g.visible=true;}
SUC.frame=(simDt,dt)=>{const T=window.TT;if(!T)return;
  for(const m of SUC.mods)try{m.frame&&m.frame(T,simDt,dt,live(T));}catch(e){console.error(e);}
  if(ST.jack&&(!live(T)||(!ST.jack.in&&!T.FOOT.on))){T.scene.remove(ST.jack.d);if(!ST.jack.in)T.scene.remove(ST.jack.info.mesh);ST.jack=null;}
  if(ST.jack){jackTick(T,simDt);if(ST.jack&&!ST.jack.in){showBtn(null);return;}}
  if(ST.chase.length)chaseTick(T,simDt);
  if(!live(T)){if(ST.cur||ST.parked.length)resetAll(T);for(const s of ST.shops)s.g.visible=false;showBtn(null);return;}
  if(ST.cur){T.CAR.g.visible=false;const m=ST.cur.mesh,G=T.CAR.g;m.position.copy(G.position);m.quaternion.copy(G.quaternion);m.translateY(-(ST.restY||0));m.visible=true;}
  // çok uzakta kalan çalıntı arabalar kaybolur (kendi araban hep yerinde)
  const F=T.FOOT,c=T.car,px=F.on?F.pos.x:c.pos.x,pz=F.on?F.pos.z:c.pos.z;
  for(let k=ST.parked.length-1;k>=0;k--){const e=ST.parked[k];if(!e.own&&dist(px,pz,e.pos.x,e.pos.z)>380){T.scene.remove(e.mesh);ST.parked.splice(k,1);}}
  // kaçan sürücüler
  const t=performance.now()/1000;for(let k=ST.flee.length-1;k>=0;k--){const p=ST.flee[k];p.t+=simDt;p.x+=Math.cos(p.yaw)*6.5*simDt;p.z+=Math.sin(p.yaw)*6.5*simDt;
    const g=p.g;g.position.set(p.x,Math.abs(Math.sin(t*26))*.06,p.z);g.rotation.set(0,-p.yaw,-.18);const sw=Math.sin(t*26)*.7,a=g.userData.arms;if(a){a[0].rotation.z=sw;a[1].rotation.z=-sw;}T.heroLegs(g,sw);
    if(p.t>7){T.scene.remove(g);ST.flee.splice(k,1);}}
  // yolda yürüyen birinin önünde trafik durur (böylece arabayı çalabilirsin)
  if(F.on&&!F.inTaxi)for(const a of T.TRAF.cars){const fx=Math.cos(a.yaw),fz=Math.sin(a.yaw),rx=F.pos.x-a.x,rz=F.pos.z-a.z,al=rx*fx+rz*fz;if(al>0&&al<10&&Math.abs(-rx*fz+rz*fx)<1.9)a.hitT=Math.max(a.hitT,.3);}
  shopsTick(T,dt);
  ST.scan-=dt;if(ST.scan<=0){ST.scan=.15;showBtn(T.busy()?null:target(T));}};

function showBtn(tgt){let b=ST.btn;if(!b){if(!tgt)return;b=ST.btn=document.createElement('button');b.type='button';b.id='sucBtn';
    b.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 236px);min-height:54px;padding:0 22px;border:0;border-radius:6px;color:#fff;font:inherit;font-weight:900;letter-spacing:.04em;cursor:pointer;touch-action:manipulation;z-index:6;pointer-events:auto';
    b.addEventListener('click',e=>{e.stopPropagation();const T=window.TT;if(T)T.footToggle();});document.body.appendChild(b);}
  const k=tgt?tgt.kind==='traffic'?'s':tgt.e.own?'o':'p':'';if(k===ST.btnTgt)return;ST.btnTgt=k;b.hidden=!tgt;if(!tgt)return;
  const touch=document.body.classList.contains('touch');
  b.style.background=k==='s'?'#c1121f':'#1d4ed8';
  b.textContent=(k==='s'?'Arabayı çal':k==='o'?'Kendi arabana bin':'Arabaya bin')+(touch?'':' · Enter');}

/* ---------- küçük harita ---------- */
SUC.mini=(x,P)=>{const T=window.TT;if(!T)return;for(const m of SUC.mods)try{m.mini&&m.mini(T,x,P);}catch(e){console.error(e);}x.save();x.textAlign='center';x.textBaseline='middle';
  for(const s of ST.shops){if(!s.g.visible)continue;const [u,v]=P(s.x,s.z),cu=Math.max(12,Math.min(288,u)),cv=Math.max(12,Math.min(288,v));
    x.fillStyle=s.kind==='boya'?'#1d4ed8':'#b45309';x.strokeStyle='#fff';x.lineWidth=2;x.beginPath();x.arc(cu,cv,9,0,Math.PI*2);x.fill();x.stroke();
    x.fillStyle='#fff';x.font='900 11px system-ui,sans-serif';x.fillText(s.kind==='boya'?'B':'H',cu,cv+1);}
  if(ST.own){const [u,v]=P(ST.own.pos.x,ST.own.pos.z);x.font='16px system-ui';x.fillText('🚗',Math.max(10,Math.min(290,u)),Math.max(10,Math.min(290,v)));}
  x.restore();};
SUC.state=ST;
})();
