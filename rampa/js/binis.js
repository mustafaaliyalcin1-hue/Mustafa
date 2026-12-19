/* Kaçak Plaka · arabaya / motosiklete biniş ve iniş animasyonu
   Biniş: kapıya yürür (araba öbür yandaysa önünden ya da arkasından dolaşır), kapıyı açar (Kapi_Ac), koltuğa oturur
   (Arabaya_Bin), kapı arkasından kapanır. İniş: kapı açılır, karakter koltuktan çıkar (Arabaya_Bin tersten), kapıyı iter
   (Kapi_Ac tersten). Motosiklette Motor_Bin (inişte tersten). Sürerken karakter koltukta görünür (Surus_Otur / Motor_Sur).
   Klipler mali'nin Blender paketindeki surucu.glb'den (Mixamo iskeleti) oyuncu karakterine (Rocketbox) her karede
   aktarılır: models/blender/surucu.js kaynak() + models/karakterler.js tick({klip}).
   Oyuna index.html sonundaki window.TT köprüsüyle bağlanır; oyun BINIS.bin() / BINIS.in() / BINIS.frame(dt) çağırır.
   Enter (İN / BİN) animasyon sürerken basılırsa animasyon atlanır. Karakter modeli yüklenmemişse eski anlık biniş kalır. */
(()=>{
const B={mesgul:false};window.BINIS=B;
let SRC=null;import('../models/blender/surucu.js?v=20261219a').then(m=>m.hazir.then(ok=>{if(ok)SRC=m.kaynak();})).catch(e=>console.warn('biniş klipleri',e));
const HIZ=1.25;// klipler biraz hızlı oynar (oyun temposu)
const sm=t=>t<=0?0:t>=1?1:t*t*(3-2*t),lerp=(a,b,t)=>a+(b-a)*t,cl=(v,a,b)=>Math.max(a,Math.min(b,v));
let A=null;// süren animasyon
let SEAT=null;// koltukta gösterim durumu
let KAPI=null;// sürüşe geçince kapanmakta olan kapı {v, k, t}
let FADE=null;// animasyon bittikten sonra klibin elle yürümeye karışması
let gunGizli=false;
const T=()=>window.TT;
const hazirMi=()=>{const t=T();return !!(SRC&&t&&t.FOOT.g.userData.anaRig);};

/* şimdiki aracın kökü, koltuğu ve kapısı (aracın yerel ekseninde: ön +X, sürücü yanı -Z) */
function arac(){const t=T(),C=t.CAR,su=window.SUC&&SUC.arac&&SUC.arac();
  if(su){const m=su.mesh,K=su.K,piv=m.userData.kapi;
    const seat=K&&K.seat?new t.THREE.Vector3(K.seat.x,K.seat.y||.08,K.seat.z):new t.THREE.Vector3(-.15,.08,-.38);
    const hx=K?K.hinge.x:.8,hz=K?K.hinge.z:-.9;
    return {root:m,moto:false,seat,hinge:{x:hx,z:Math.min(hz,-.8)},L:4.6,
      kapi:piv?{set:k=>{piv.rotation.y=-k*1.15;}}:null};}
  if(!C||!C.g.visible)return null;
  if(C.moto&&C.model==='moto'){const n=C.g.getObjectByName('Nokta_Koltuk');const seat=n?yerel(C.g,n):new t.THREE.Vector3(-.22,.45,0);
    return {root:C.g,moto:true,seat,L:2,kapi:null};}
  if(C.moto||C.model!=='kahraman')return null;
  const n=C.g.getObjectByName('Nokta_Koltuk_Sol'),d=C.g.getObjectByName('Kapi_On_Sol');
  const seat=n?yerel(C.g,n):new t.THREE.Vector3(-.08,.1,-.36),h=d?yerel(C.g,d):new t.THREE.Vector3(.72,0,-.94);
  if(d&&d.userData.r0===undefined)d.userData.r0=d.rotation.y;
  return {root:C.g,moto:false,seat,hinge:{x:h.x,z:h.z},L:4.6,kapi:d?{set:k=>{d.rotation.y=d.userData.r0-k*65*Math.PI/180;}}:null};}
function yerel(root,o){const t=T(),v=new t.THREE.Vector3();o.getWorldPosition(v);root.updateMatrixWorld(true);return root.worldToLocal(v);}
// aracın yerel noktası → dünya (yerde)
function dunya(v,x,y,z){const t=T(),p=new t.THREE.Vector3(x,y,z);v.root.updateMatrixWorld(true);return v.root.localToWorld(p);}
function aracYaw(v){const t=T(),f=new t.THREE.Vector3(1,0,0).applyQuaternion(v.root.getWorldQuaternion(new t.THREE.Quaternion()));return Math.atan2(f.z,f.x);}

/* ---------- biniş ---------- */
/* araba çalma sahnesi (js/suc.js) için: klipleri doğrudan oyuncuya uygula; L=[[klip, zaman, ağırlık]...], w genel karışım */
B.hazir=()=>hazirMi();
B.poz=(L,w)=>{if(!hazirMi())return;const kl=SRC.poz(L);kl.w=w==null?1:w;T().FOOT.klip=kl.w>0?kl:null;};
B.sure=ad=>SRC?SRC.sure(ad):1;
B.bin=(opt={})=>{const t=T();if(B.mesgul||!hazirMi())return false;const v=arac();if(!v)return false;const F=t.FOOT;
  const yaw=aracYaw(v),loc=F.pos.clone();v.root.updateMatrixWorld(true);v.root.worldToLocal(loc);
  // kapı önündeki noktalar (yerel): A kapıyı açtığı yer, Bn kapı boşluğu
  let path=[],Ap,Bp;
  if(v.moto){Bp={x:v.seat.x,z:-.78};Ap=Bp;}
  else{Ap={x:v.hinge.x-1.32,z:-1.2};Bp={x:v.seat.x+.02,z:-1.22};}
  if(loc.z>-.7){const cx=(loc.x>=(v.moto?v.seat.x:0)?1:-1)*(v.L/2+.75);path.push({x:cx,z:loc.z},{x:cx,z:Ap.z-.15});}
  path.push(Ap);
  path=path.map(p=>{const w=dunya(v,p.x,0,p.z);return {x:w.x,z:w.z};});
  A={tip:'bin',v,yaw,t:0,faz:0,ft:0,path,Ap,Bp,son:null,w:0};
  if(opt.acik){A.Ap={x:loc.x,z:loc.z};A.faz=2;A.w=F.klip?1:0;}/* kapı zaten açık (araba çalma): bulunduğu yerden boşluğa adım atıp oturur */B.mesgul=true;gunGizle(true);
  if(t.cbArmed&&t.cbArmed()&&t.FOOT.aim)t.FOOT.aim=null;
  return true;};
/* ---------- iniş (oyun FOOT.on=true yaptıktan hemen sonra çağırır) ---------- */
B.in=()=>{const t=T();if(B.mesgul||!hazirMi())return false;const v=SEAT&&SEAT.v||arac();if(!v)return false;
  const yaw=aracYaw(v);const Bp=v.moto?{x:v.seat.x,z:-.78}:{x:v.seat.x+.02,z:-1.22};
  A={tip:'in',v,yaw,t:0,faz:0,ft:0,Bp,son:null,w:1};B.mesgul=true;KAPI=null;SEAT=null;gunGizle(true);
  const F=t.FOOT;F.yaw=F.cam=yaw;koy(v.seat.x,v.seat.y,v.seat.z);return true;};
B.atla=()=>{if(!A)return;if(A.tip==='bin'){A.v.kapi&&A.v.kapi.set(0);bitir(true);}else{const v=A.v;v.kapi&&v.kapi.set(0);koy(A.Bp.x,0,A.Bp.z);bitir(false);}};
function koy(x,y,z){const t=T(),F=t.FOOT,w=dunya(A.v,x,y,z);F.pos.set(w.x,0,w.z);A.wy=w.y;}
function bitir(bindi){const t=T(),F=t.FOOT,v=A.v;const son=A.cur||A.son;A=null;B.mesgul=false;
  if(bindi){if(F.on)t.footBoard();if(v.kapi&&!v.moto)KAPI={v,t:0};}
  else{F.g.position.copy(F.pos);F.g.rotation.set(0,-F.yaw,0);FADE={son,t:0};gunGizle(false);}}
function vazgec(){const v=A.v;v.kapi&&v.kapi.set(0);A=null;B.mesgul=false;T().FOOT.klip=null;gunGizle(false);}
function gunGizle(h){const g=T().GUN;if(!g)return;if(h){if(g.visible){g.visible=false;gunGizli=true;}}else if(gunGizli){g.visible=true;gunGizli=false;}}

// iki klip arasında kısa geçiş
function poz(L){return SRC.poz(L);}
function gecis(A,ad,tm){const cur=[ad,tm,1];if(A.son&&A.ft<.2&&A.son[0]!==ad){const k=sm(A.ft/.2);return poz([[A.son[0],A.son[1],1-k],[ad,tm,k]]);}return poz([cur]);}

function tick(dt){const t=T(),F=t.FOOT,v=A.v,c=t.car;A.t+=dt;A.ft+=dt;
  // araç kıpırdadı, karakter öldü ya da oyun modu değişti: bırak
  if(Math.abs(c.v)>1.5||t.S.mode!=='serbest'||t.S.menuDemo||(A.tip==='bin'&&!F.on)){vazgec();return;}
  const sure=ad=>SRC.sure(ad)/HIZ;let kl=null;A.w=Math.min(1,A.w+dt/.2);
  const ileri=(faz)=>{A.son=A.cur;A.faz=faz;A.ft=0;};
  if(A.tip==='bin'){
    if(A.faz===0){// kapıya yürü
      const p=A.path[0],dx=p.x-F.pos.x,dz=p.z-F.pos.z,d=Math.hypot(dx,dz),sp=A.path.length>1||d>2.5?3.4:1.5;
      if(d<.05||A.t>6){A.path.shift();if(!A.path.length){ileri(1);return tick(0);}}
      else{const st=Math.min(d,sp*dt);F.pos.x+=dx/d*st;F.pos.z+=dz/d*st;const hy=Math.atan2(dz,dx);
        if(d>.25)F.yaw+=(((hy-F.yaw)%(2*Math.PI)+3*Math.PI)%(2*Math.PI)-Math.PI)*Math.min(1,dt*10);}
      A.yt=(A.yt||0)+dt*(sp>2?sp/4:sp/1.45);const ad=sp>2?'Kos':'Yuru';A.cur=[ad,(A.yt*SRC.sure(ad))%SRC.sure(ad)];
      kl=gecis(A,A.cur[0],A.cur[1]);}
    if(A.faz===1){// araca dön, kapıyı aç (motosiklette doğrudan bin)
      if(v.moto){ileri(3);return tick(0);}
      const D=sure('Kapi_Ac'),k=A.ft/D;F.yaw=lerpA(F.yaw,A.yaw,Math.min(1,A.ft/.25));
      A.cur=['Kapi_Ac',A.ft*HIZ];kl=gecis(A,'Kapi_Ac',A.ft*HIZ);v.kapi&&v.kapi.set(sm((k-.3)/.55));
      if(A.ft>=D*.92){ileri(2);}}
    if(A.faz===2){// kapı boşluğuna adım
      const D=.42,k=sm(A.ft/D);const p=dunya(v,lerp(A.Ap.x,A.Bp.x,k),0,lerp(A.Ap.z,A.Bp.z,k));F.pos.x=p.x;F.pos.z=p.z;F.yaw=A.yaw;
      A.yt=(A.yt||0)+dt/1.1;A.cur=['Yuru',(A.yt*SRC.sure('Yuru'))%SRC.sure('Yuru')];kl=gecis(A,'Yuru',A.cur[1]);
      if(A.ft>=D)ileri(3);}
    if(A.faz===3){// otur
      const ad=v.moto?'Motor_Bin':'Arabaya_Bin',D=sure(ad),k=A.ft/D,s=v.seat,b=A.Bp;F.yaw=lerpA(F.yaw,A.yaw,Math.min(1,A.ft/.2));
      const kz=sm((k-.12)/.7),kx=sm(k),ky=sm((k-.3)/.6);koy(lerp(b.x,s.x,kx),lerp(0,s.y,ky),lerp(b.z,s.z,kz));
      A.cur=[ad,A.ft*HIZ];kl=gecis(A,ad,A.ft*HIZ);
      if(A.ft>=D){A.cur=[v.moto?'Motor_Sur':'Surus_Otur',0];kl=poz([A.cur]);bitir(true);SEAT={v,t:0,w:1};return kl;}}
  }else{
    if(A.faz===0){// koltukta, kapı açılır
      const D=v.kapi?.4:.05;koy(v.seat.x,v.seat.y,v.seat.z);F.yaw=A.yaw;v.kapi&&v.kapi.set(sm(A.ft/D));
      A.cur=[v.moto?'Motor_Sur':'Surus_Otur',0];kl=poz([A.cur]);if(A.ft>=D)ileri(1);}
    if(A.faz===1){// koltuktan çık
      const ad=v.moto?'Motor_Bin':'Arabaya_Bin',D=sure(ad),k=1-A.ft/D,s=v.seat,b=A.Bp;F.yaw=A.yaw;
      const kz=sm((k-.12)/.7),kx=sm(k),ky=sm((k-.3)/.6);koy(lerp(b.x,s.x,kx),lerp(0,s.y,ky),lerp(b.z,s.z,kz));
      A.cur=[ad,Math.max(0,k)*SRC.sure(ad)];kl=gecis(A,ad,A.cur[1]);
      if(A.ft>=D){if(v.moto||!v.kapi){bitir(false);return null;}ileri(2);}}
    if(A.faz===2){// kapıyı it, kapat
      const D=sure('Kapi_Ac')*.8,k=A.ft/D;F.yaw=A.yaw;const tm=(1-k)*SRC.sure('Kapi_Ac')*.8+SRC.sure('Kapi_Ac')*.1;
      A.cur=['Kapi_Ac',tm];kl=gecis(A,'Kapi_Ac',tm);v.kapi&&v.kapi.set(1-sm((k-.35)/.6));
      if(A.ft>=D){v.kapi&&v.kapi.set(0);bitir(false);}}
  }
  return kl;}
function lerpA(a,b,k){const d=((b-a)%(2*Math.PI)+3*Math.PI)%(2*Math.PI)-Math.PI;return a+d*k;}

/* yürürken: Bekle / Yuru / Kos klipleri hıza göre karışır (silah elde, oturma, iç mekân, yaralanma gibi durumlarda oyunun kendi pozu) */
const LOC={w:{Bekle:1,Yuru:0,Kos:0},fy:0,fk:0,bt:0,on:0};
function yuru(dt,onceki,ok){const t=T(),F=t.FOOT;
  const uygun=F.on&&!F.inTaxi&&!F.sit&&F.g.visible&&F.g.userData.anaRig&&t.S.mode==='serbest'&&!t.S.menuDemo&&!(t.cbArmed&&t.cbArmed())&&!(t.olu&&t.olu())&&!(t.busy&&t.busy()&&!t.AP_on())&&(F.push||0)<.15&&!(window.SUC&&SUC.jackAktif&&SUC.jackAktif());
  LOC.on=Math.max(0,Math.min(1,LOC.on+(uygun?1:-1)*dt/.2));if(LOC.on<=0){if(!onceki&&F.klip&&!A&&!SEAT)F.klip=null;return false;}
  const sp=F.sp||0,a=Math.abs(sp),hedef=a<.15?'Bekle':a>3?'Kos':'Yuru';
  for(const k in LOC.w)LOC.w[k]+=((k===hedef?1:0)-LOC.w[k])*Math.min(1,dt*8);
  LOC.fy=(LOC.fy+Math.sign(sp||1)*dt*a/1.45+1)%1;LOC.fk=(LOC.fk+dt*a/3.2)%1;LOC.bt+=dt;
  const L=[['Bekle',LOC.bt%SRC.sure('Bekle'),LOC.w.Bekle],['Yuru',LOC.fy*SRC.sure('Yuru'),LOC.w.Yuru],['Kos',LOC.fk*SRC.sure('Kos'),LOC.w.Kos]].filter(x=>x[2]>.01);
  const tw=L.reduce((s,x)=>s+x[2],0);for(const x of L)x[2]/=tw;
  if(onceki){const k=ok||0;for(const x of L)x[2]*=k;L.push([onceki[0],onceki[1],1-k]);}
  const kl=poz(L);kl.w=LOC.on;F.klip=kl;return true;}
/* her kare (SUC.frame'den sonra, karakter tick'inden önce) */
B.frame=dt=>{const t=T();if(!t||!SRC)return;const F=t.FOOT;
  if(A){if(!F.g.userData.anaRig){vazgec();return;}const kl=tick(dt);
    if(A){if(kl){kl.w=A.w;F.klip=kl;}F.g.position.set(F.pos.x,A.wy!=null&&(A.faz>=3||A.tip==='in')?A.wy:F.pos.y,F.pos.z);F.g.rotation.set(0,-F.yaw,0);F.cam=F.yaw;return;}}
  // inişten sonra klip yürüme kliplerine geçer
  if(FADE){FADE.t+=dt;if(FADE.t>.3||!FADE.son)FADE=null;else{if(yuru(dt,FADE.son,FADE.t/.3))return;const kl=poz([FADE.son]);kl.w=1-FADE.t/.3;F.klip=kl;return;}}
  if(yuru(dt))return;
  // biniş bitti, kapı arkadan kapanır (sürmeye hemen başlanabilir)
  if(KAPI){KAPI.t+=dt;const k=1-sm(KAPI.t/.45);KAPI.v.kapi.set(k);if(k<=0)KAPI=null;}
  // sürerken koltukta otur
  const ok=!F.on&&!F.inTaxi&&!(t.PASS&&t.PASS.id)&&t.S.mode==='serbest'&&!t.S.menuDemo&&!(t.TUN&&t.TUN.on)&&!(t.inCab&&t.inCab())&&F.g.userData.anaRig&&!document.body.classList.contains('flying');
  const v=ok?arac():null;
  if(!v){if(SEAT){SEAT=null;if(!F.on){F.g.visible=false;F.klip=null;}}return;}
  if(!SEAT||SEAT.v.root!==v.root)SEAT={v,t:0};SEAT.v=v;SEAT.t+=dt;
  v.root.updateMatrixWorld(true);const p=v.root.localToWorld(v.seat.clone());if(!v.moto){const dy=tavan(v,F);p.y+=dy;}F.g.position.copy(p);v.root.getWorldQuaternion(F.g.quaternion);F.g.visible=true;gunGizle(true);
  const ad=v.moto?'Motor_Sur':'Surus_Otur',D=SRC.sure(ad);const kl=poz([[ad,SEAT.t%D,1]]);kl.w=1;F.klip=kl;};
/* koltukta baş tavandan çıkmasın (alçak spor arabalarda kafa tavanı deliyordu): tavan = Govde parçalarının üstü, baş kemiğinin
   üstü (+.2 m) tavanın .1 m altında kalacak kadar karakter aşağı iner (en çok .32 m) */
function tavan(v,F){const t=T(),r=v.root;let ty=r.userData.tavanY;
  if(ty===undefined){const b=new t.THREE.Box3(),bb=new t.THREE.Box3(),inv=r.matrixWorld.clone().invert();let ok=false;
    r.traverse(o=>{if(!o.isMesh||!/^(Govde|Cam)/.test(o.name))return;bb.setFromObject(o).applyMatrix4(inv);b.union(bb);ok=true;});ty=r.userData.tavanY=ok?b.max.y:null;}
  if(ty==null)return 0;let h=F.g.userData.basK;const icinde=o=>{for(let n=o;n;n=n.parent)if(n===F.g)return true;return false;};if(!h||!icinde(h)){h=null;F.g.traverse(o=>{if(!h&&/Head$/.test(o.name)&&o.isBone)h=o;});F.g.userData.basK=h;}if(!h)return 0;
  const hp=new t.THREE.Vector3().setFromMatrixPosition(h.matrixWorld);r.worldToLocal(hp);
  const ilk=SEAT.dy||0,need=ty-.1-(hp.y-ilk+.2);SEAT.dy=lerp(ilk,cl(Math.min(0,need),-.32,0),.25);return SEAT.dy;}
})();
