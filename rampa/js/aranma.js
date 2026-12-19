/* Kaçak Plaka · aranma seviyesi (GTA tarzı 6 yıldız; mali istedi, polis kapatılamaz)
   - Sol üstte 6 yıldızlı aranma barı. Polis seni görmüyorsa yıldızlar yanıp söner (arıyorlar).
   - Yıldız arttıkça polis güçlenir:
       1★ polis arabaları seni yakalamaya çalışır
       2★ daha çok araba; elinde silah varsa polis ateş eder
       3★ polis her zaman ateş eder, helikopter ve barikat gelir
       4★ SWAT minibüsü: 4 ağır zırhlı özel harekâtçı iner, siper alıp taramalıyla ateş eder
       5★ iki SWAT minibüsü
       6★ ordu: asker kamyonları ve askerler, SWAT da sürer
   - Polis aracı patlatmak bir yıldız, iki SWAT/asker vurmak bir yıldız daha getirir.
   - Ölünce hastanede uyanırsın (index.html cbRespawn), yakalanınca hapis (polArrest). İfade yok.
   index.html'e window.TT köprüsüyle bağlanır; SUC.mods'a {frame,mini} ekler. cbTargets window.__swat'ı vurulabilir hedef sayar. */
(()=>{
const A={birim:[],arac:[],olu:0,t:0,spawnT:0,hud:null,lv:0,polAtes:0};
window.ARANMA=A;window.__swat=A.birim;
const SV=[null,{ates:0},{ates:.5},{ates:1},{ates:1,swat:1},{ates:1,swat:2},{ates:1,swat:1,ordu:2}];
const dist=(ax,az,bx,bz)=>Math.hypot(ax-bx,az-bz);
let MAT=null;

/* ---------- HUD: sol üstte 6 yıldız ---------- */
function hud(T){let h=A.hud;if(!h){const tl=document.querySelector('.tl'),hm=document.getElementById('hMain');if(!tl||!hm)return;
    h=A.hud=document.createElement('div');h.id='wBar';h.setAttribute('aria-label','Aranma seviyesi');
    for(let k=0;k<6;k++){const s=document.createElement('i');s.textContent='★';h.appendChild(s);}tl.insertBefore(h,hm);
    const st=document.createElement('style');st.textContent=
      '#wBar{display:flex;gap:1px;margin:2px 0 1px;font-size:25px;line-height:1;font-style:normal;letter-spacing:0;user-select:none}'+
      '#wBar i{font-style:normal;color:rgba(255,255,255,.16);text-shadow:0 0 0 #000,0 1px 2px rgba(0,0,0,.9),0 0 1px #000;-webkit-text-stroke:1px rgba(0,0,0,.65);transition:color .15s}'+
      '#wBar i.on{color:#fff}#wBar.ara i.on{animation:wBl .5s steps(1) infinite}#wBar.gor i.on{color:#fff}'+
      '@keyframes wBl{50%{color:rgba(255,255,255,.3)}}body.touch #wBar{font-size:20px}#wStars{display:none!important}';
    document.head.appendChild(st);}
  const live=T.S.mode==='serbest'&&!T.S.menuDemo;h.hidden=!live;if(!live)return;
  const P=T.POL,w=P.wanted;if(w!==A.lv){A.lv=w;[...h.children].forEach((s,k)=>s.classList.toggle('on',k<w));}
  h.classList.toggle('ara',w>0&&P.escT>.6);}

/* ---------- araçlar: SWAT minibüsü, askerî kamyon ---------- */
function mats(T){if(MAT)return MAT;const THREE=T.THREE;MAT={
  siyah:new THREE.MeshPhysicalMaterial({color:0x14161a,metalness:.55,roughness:.38,clearcoat:.6}),
  yesil:new THREE.MeshStandardMaterial({color:0x4a5233,metalness:.15,roughness:.82}),
  branda:new THREE.MeshStandardMaterial({color:0x56603c,roughness:.95}),
  cam:new THREE.MeshPhysicalMaterial({color:0x0b0e12,metalness:.8,roughness:.08}),
  teker:new THREE.MeshStandardMaterial({color:0x111111,roughness:.9}),jant:new THREE.MeshStandardMaterial({color:0x3a3d42,metalness:.7,roughness:.4}),
  krom:new THREE.MeshStandardMaterial({color:0x8c9096,metalness:.85,roughness:.3}),
  kask:new THREE.MeshStandardMaterial({color:0x101215,roughness:.55,metalness:.2}),kaskY:new THREE.MeshStandardMaterial({color:0x4a5233,roughness:.8}),
  yelek:new THREE.MeshStandardMaterial({color:0x17191d,roughness:.85}),yelekY:new THREE.MeshStandardMaterial({color:0x515a3a,roughness:.9}),
  kir:new THREE.MeshBasicMaterial({color:0xff2035}),mav:new THREE.MeshBasicMaterial({color:0x2f7bff}),kap:new THREE.MeshBasicMaterial({color:0x30343b}),
  far:new THREE.MeshBasicMaterial({color:0xfff4dc})};return MAT;}
function yazi(T,txt,bg,fg,w=512,h=96){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,w,h);x.fillStyle=fg;
  x.font='900 '+Math.round(h*.56)+'px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(txt,w/2,h/2+2);const t=new T.THREE.CanvasTexture(c);t.colorSpace=T.THREE.SRGBColorSpace;return t;}
function aracYap(T,tur){const THREE=T.THREE,M=mats(T),g=new THREE.Group(),ordu=tur==='ordu';
  const kutu=(w,h,d,m,x,y,z)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;};
  const L=ordu?7.2:6.2,W=ordu?2.5:2.3,body=ordu?M.yesil:M.siyah;
  // şasi + kabin
  kutu(L,.5,W*.92,M.teker,0,.62,0);
  if(ordu){kutu(2.2,1.9,W,body,L/2-1.15,1.75,0);kutu(.08,.8,W*.86,M.cam,L/2-.04,2.15,0);
    const br=kutu(L-2.5,2.3,W,M.branda,-1.2,2.05,0);br.scale.y=1;for(let k=-2;k<=2;k++)kutu(.07,2.36,W+.04,M.yesil,-1.2+k*1.1,2.06,0);
    kutu(L-2.4,.25,W+.1,M.yesil,-1.2,.95,0);}
  else{kutu(L,2.3,W,body,0,1.95,0);kutu(.08,.9,W*.86,M.cam,L/2+.01,2.35,0);for(const s of [-1,1])kutu(1.1,.7,.05,M.cam,L/2-.9,2.4,s*(W/2+.01));
    kutu(L*.86,.05,.05,M.krom,-.2,1.25,W/2+.02);kutu(L*.86,.05,.05,M.krom,-.2,1.25,-W/2-.02);
    const lab=new THREE.Mesh(new THREE.PlaneGeometry(3.6,.55),new THREE.MeshBasicMaterial({map:yazi(T,'ÖZEL HAREKÂT','#14161a','#f2f2f2',768,112),transparent:true}));
    lab.position.set(-.6,1.75,W/2+.03);g.add(lab);const l2=lab.clone();l2.position.z=-W/2-.03;l2.rotation.y=Math.PI;g.add(l2);
    const r=kutu(.3,.14,.6,M.kir,L/2-.8,3.18,.4),b=kutu(.3,.14,.6,M.mav,L/2-.8,3.18,-.4);g.userData.isik=[r,b];}
  for(const s of [-1,1])kutu(.06,.18,.32,M.far,L/2+.02,1.05,s*(W/2-.35));
  const tg=new THREE.CylinderGeometry(.5,.5,.38,16).rotateX(Math.PI/2),jg=new THREE.CylinderGeometry(.27,.27,.4,10).rotateX(Math.PI/2);
  for(const x of (ordu?[L/2-1.1,-L/2+1.3,-L/2+2.5]:[L/2-1.1,-L/2+1.2]))for(const s of [-1,1]){const t=new THREE.Mesh(tg,M.teker);t.position.set(x,.5,s*(W/2-.15));g.add(t);const j=new THREE.Mesh(jg,M.jant);j.position.copy(t.position);g.add(j);}
  g.visible=true;T.scene.add(g);return g;}

/* ---------- birimler: SWAT / asker ---------- */
function birimYap(T,tur,x,z,yaw,seed){const THREE=T.THREE,M=mats(T),ordu=tur==='asker';
  let g;const Y=T.YAYA;if(Y){const o=Y.rolePed(ordu?'gorevli':'polis',seed);o.fem=false;g=Y.createPerson(o);T.scene.add(g);}else g=T.buildPerson(0x15171b,0x15171b,0xc68642,{});
  // silah: taramalı (gerçek model yüklüyse), +X namlu
  let silah=null;try{const W=T.SIL&&T.SIL.W;if(W&&W.taramali){silah=W.taramali().object;silah.position.set(.36,1.36,.17);g.add(silah);}}catch(_){}
  if(!silah){silah=new THREE.Mesh(new THREE.BoxGeometry(.75,.08,.06),M.teker);silah.position.set(.5,1.36,.17);g.add(silah);}
  g.position.set(x,0,z);g.rotation.y=-yaw;
  const d={g,tur,x,z,y:1.25,r:.5,yaw,hp:ordu?160:130,down:0,ad:ordu?'Asker':'Özel harekât',st:'in',t:0,atesT:1+Math.random(),hedef:null,hedefT:0,aci:Math.random()*Math.PI*2,sp:0,boya:false,olduT:0};
  d.hit=(dmg,w,c)=>{if(d.down)return;d.hp-=dmg;try{T.sparks(c||{x:d.x,y:1.2,z:d.z},5,3);}catch(_){}
    if(d.hp<=0){d.down=1;d.olduT=0;T.pop(d.ad+' etkisiz','gold');A.olay(ordu?'asker':'swat');}};
  A.birim.push(d);return d;}
function boya(T,d){if(d.boya||!d.g.userData.hazir)return;d.boya=true;const c=d.tur==='asker'?new T.THREE.Color(0x8f9a6a):new T.THREE.Color(0x3a3c42);
  d.g.traverse(o=>{if(!o.isSkinnedMesh&&!o.isMesh)return;if(o.parent===d.g&&!o.isSkinnedMesh)return;const ms=Array.isArray(o.material)?o.material:[o.material];
    const nm=ms.map(m=>{if(!m||!m.color||/skin|face|head|eye|hair/i.test(m.name||''))return m;const q=m.clone();q.color.multiply(c);return q;});o.material=Array.isArray(o.material)?nm:nm[0];});}

function oyuncu(T){const F=T.FOOT;return F.on?{x:F.pos.x,z:F.pos.z,y:F.pos.y,yaya:true,run:!!F.run}:{x:T.car.pos.x,z:T.car.pos.z,y:T.car.pos.y,yaya:false,run:false};}
function gorus(T,ax,az,bx,bz,yuk){const B=T.CITY.boxes;for(let t=.06;t<=.94;t+=.04){const x=ax+(bx-ax)*t,z=az+(bz-az)*t;for(const b of B){if(b.w||b.h<yuk)continue;if(x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1)return false;}}return true;}
function binada(T,x,z,m=.4){for(const b of T.CITY.boxes){if(b.w||b.h<.6)continue;if(x>b.x0-m&&x<b.x1+m&&z>b.z0-m&&z<b.z1+m)return true;}return false;}
function ates(T,o,p,d,kim,sans,hasar,sil){const py=p.yaya?1.3:.95,gor=gorus(T,o.x,o.z,p.x,p.z,p.yaya?1.3:1);
  const hit=gor&&Math.random()<sans*(d<15?1.4:d>45?.5:1)*(p.run?.7:1);const miss=hit?0:1.4+Math.random()*2.6,an=Math.random()*Math.PI*2;
  try{const V=T.THREE.Vector3,a=new V(o.x,o.y,o.z),b=new V(p.x+Math.cos(an)*miss,py+(Math.random()-.3)*(hit?.3:1.1),p.z+Math.sin(an)*miss);if(!gor)b.lerpVectors(a,b,.5);
    T.fxTracer(a,b);T.fxMuzzle(a,false);T.gsfx(sil||'rifle',d);if(hit)T.cbDamage(hasar,kim,sil==='pistol'?'Tabanca':'Taramalı');else if(!gor)T.sparks(b,3,2);}catch(_){}}

/* ---------- araç doğurma: oyuncunun sokağında, 80-90 m geriden gelip 20 m önünde durur ---------- */
function aracDogur(T,tur){const C=T.CITY,p=oyuncu(T),i=Math.round((p.x-C.nx(0))/C.B),j=Math.round((p.z-C.nz(0))/C.B);
  const dv=Math.abs(p.x-C.nx(i)),dh=Math.abs(p.z-C.nz(j));const sec=[];
  for(const s of [-1,1]){if(dv<dh||dh>C.HW+30)sec.push({ax:'z',x:C.nx(i)+s*1.9,a:p.z-s*88,b:p.z-s*21,s});if(dh<=dv||dv>C.HW+30)sec.push({ax:'x',z:C.nz(j)-s*1.9,a:p.x-s*88,b:p.x-s*21,s});}
  for(const q of sec.sort(()=>Math.random()-.5)){const sx=q.ax==='z'?q.x:q.a,sz=q.ax==='z'?q.a:q.z;if(C.waterAt(sx,sz,-2)||binada(T,sx,sz,1))continue;
    const g=aracYap(T,tur==='asker'?'ordu':'swat'),yaw=q.ax==='z'?(q.s>0?Math.PI/2:-Math.PI/2):(q.s>0?0:Math.PI);
    const v={g,tur,ax:q.ax,x:sx,z:sz,yaw,hedef:q.b,v:19,dur:false,t:0,n:tur==='asker'?5:4,hp:tur==='asker'?600:420};g.position.set(sx,0,sz);g.rotation.y=-yaw;A.arac.push(v);
    T.bigMsg(tur==='asker'?'ORDU GELİYOR':'ÖZEL HAREKÂT',tur==='asker'?'Askerî birlikler sokağa indi':'SWAT minibüsü yolda',1600);T.sfx('beep');return v;}
  return null;}
function aracTick(T,dt){for(let k=A.arac.length-1;k>=0;k--){const v=A.arac[k];v.t+=dt;
    if(!v.dur){const cur=v.ax==='z'?v.z:v.x,kal=v.hedef-cur,yon=Math.sign(kal);let sp=Math.min(v.v,Math.abs(kal)*1.6+2);
      if(Math.abs(kal)<.6){v.dur=true;v.t=0;}else{const m=yon*sp*dt;if(v.ax==='z')v.z+=m;else v.x+=m;}
      v.g.position.set(v.x,0,v.z);}
    else if(v.n>0&&v.t>.4){// kapı açılır, birimler iner
      v.t=0;v.n--;const fx=Math.cos(v.yaw),fz=Math.sin(v.yaw),rx=-fz,rz=fx,sd=v.n%2?1:-1,bx=v.x-fx*(1.6+(v.n>>1)*.9)+rx*sd*1.8,bz=v.z-fz*(1.6+(v.n>>1)*.9)+rz*sd*1.8;
      birimYap(T,v.tur,bx,bz,v.yaw,(Math.random()*1e6)|0);}
    const L=v.g.userData.isik;if(L){const on=Math.floor(performance.now()/140)%2;L[0].material=on?MAT.kir:MAT.kap;L[1].material=on?MAT.kap:MAT.mav;}}}

/* ---------- birim yapay zekâsı: oyuncunun çevresinde siper/ateş noktası seç, koş, ateş et ---------- */
function birimTick(T,dt){const p=oyuncu(T),Y=T.YAYA,lv=T.POL.wanted;
  for(let k=A.birim.length-1;k>=0;k--){const d=A.birim[k];boya(T,d);if(d.elle)continue;
    if(d.down){d.olduT+=dt;const g=d.g;g.rotation.z=Math.min(Math.PI/2,(g.rotation.z||0)+dt*4);g.position.y=0;if(Y)try{Y.pose(g,'down',dt);}catch(_){}
      if(d.olduT>25){T.scene.remove(g);A.birim.splice(k,1);}continue;}
    const dd=dist(d.x,d.z,p.x,p.z);d.hedefT-=dt;
    if(!d.hedef||d.hedefT<=0||dist(d.hedef.x,d.hedef.z,p.x,p.z)>26){d.hedefT=2.5+Math.random()*2;
      let best=null;for(let n=0;n<10;n++){const a=d.aci+(Math.random()-.5)*1.6,r=11+Math.random()*9,x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r;
        if(binada(T,x,z,.6)||T.CITY.waterAt(x,z,-1))continue;if(!gorus(T,x,z,p.x,p.z,1.2))continue;best={x,z};d.aci=a;break;}
      d.hedef=best||{x:d.x,z:d.z};}
    const hx=d.hedef.x-d.x,hz=d.hedef.z-d.z,hl=Math.hypot(hx,hz);let st='aim';
    if(hl>1.2){const sp=Math.min(4.6,hl*2),ox=d.x,oz=d.z;d.x+=hx/hl*sp*dt;d.z+=hz/hl*sp*dt;if(binada(T,d.x,d.z,.35)){d.x=ox;d.z=oz;d.hedefT=0;}d.yaw=Math.atan2(hz,hx);d.sp=sp;st='run';}
    else{d.yaw=Math.atan2(p.z-d.z,p.x-d.x);d.sp=0;
      d.atesT-=dt;if(d.atesT<=0&&dd<70&&!T.olu()){d.atesT=.16+Math.random()*.16;if(Math.random()<.18)d.atesT+=.9+Math.random();// kısa seriler
        const fx=Math.cos(d.yaw),fz=Math.sin(d.yaw);ates(T,{x:d.x+fx*.9,y:1.4,z:d.z+fz*.9},p,dd,d.ad,(d.tur==='asker'?.13:.11)*(lv>=6?1.2:1),d.tur==='asker'?6:5,'rifle');}}
    const g=d.g;g.position.set(d.x,0,d.z);g.rotation.set(0,-d.yaw,0);
    if(Y&&g.userData.rig)try{if(st==='run')Y.pose(g,'run',dt,d.sp);else{Y.pose(g,'aim',dt);const R=g.userData.rig;
        R.ua[0].rotation.set(-.08,.05,1.42);R.fa[0].rotation.set(0,0,.12);R.ua[1].rotation.set(.38,-.1,1.25);R.fa[1].rotation.set(0,0,.55);R.head.rotation.set(0,0,0);
        if(g.userData.yaya&&g.userData.yaya.after)g.userData.yaya.after(0,'aim');}}catch(_){}
  }}

/* ---------- polis arabalarından ateş (2★: silahlıysan, 3★+: her zaman) ---------- */
function polisAtes(T,dt){const P=T.POL,lv=P.wanted,s=SV[lv];if(!s||!s.ates)return;if(s.ates<1&&!(T.CB.wpn&&T.FOOT.on))return;
  A.polAtes-=dt;if(A.polAtes>0)return;A.polAtes=.55+Math.random()*.7;const p=oyuncu(T);
  let best=null,bd=40;for(const c of P.cars){const d=dist(c.x,c.z,p.x,p.z);if(d<bd&&d>4){bd=d;best=c;}}if(!best)return;
  ates(T,{x:best.x,y:1.35,z:best.z},p,bd,'Polis',lv>=3?.17:.12,lv>=4?7:5,'pistol');}

/* ---------- dış arayüz ---------- */
A.gorur=()=>{const T=window.TT;if(!T)return false;const p=oyuncu(T);return A.birim.some(d=>!d.down&&dist(d.x,d.z,p.x,p.z)<65&&gorus(T,d.x,d.z,p.x,p.z,1.3));};
A.temizle=()=>{const T=window.TT;if(!T)return;for(const d of A.birim)T.scene.remove(d.g);A.birim.length=0;for(const v of A.arac)T.scene.remove(v.g);A.arac.length=0;A.olu=0;A.spawnT=0;};
A.olum=()=>{A.temizle();};
A.olay=k=>{const T=window.TT;if(!T)return;const P=T.POL;
  if(k==='polis'){T.polWant(P.wanted+1,'Polis aracını patlattın');return;}
  A.olu++;if(A.olu%2===0)T.polWant(P.wanted+1,k==='asker'?'Asker vurdun':'Özel harekâtçı vurdun');};
A.test={yap:(tur,x,z,yaw)=>birimYap(window.TT,tur,x,z,yaw,7)};
A.durum=()=>({lv:window.TT?window.TT.POL.wanted:0,birim:A.birim.filter(d=>!d.down).length,arac:A.arac.length});

function frame(T,simDt,dt,live){hud(T);if(!live||T.TUN.on){if(A.birim.length||A.arac.length)A.temizle();return;}
  const P=T.POL,lv=P.wanted,s=SV[lv];if(!lv){if(A.birim.length||A.arac.length)A.temizle();return;}
  if(T.busy&&T.busy())return;
  aracTick(T,simDt);birimTick(T,simDt);polisAtes(T,simDt);
  // isteneni getir: 4★ SWAT, 6★ ordu; bir seferde bir araç, aralarda 7 sn
  A.spawnT-=simDt;if(A.spawnT<=0){A.spawnT=7;const sw=A.arac.filter(v=>v.tur==='swat').length,or=A.arac.filter(v=>v.tur==='asker').length;
    if(s.ordu&&or<s.ordu)aracDogur(T,'asker');else if(s.swat&&sw<s.swat)aracDogur(T,'swat');}
  // çok uzakta kalan araçları ve birimleri topla (oyuncu kaçtıysa)
  const p=oyuncu(T);for(let k=A.arac.length-1;k>=0;k--){const v=A.arac[k];if(dist(v.x,v.z,p.x,p.z)>320){T.scene.remove(v.g);A.arac.splice(k,1);}}
  for(let k=A.birim.length-1;k>=0;k--){const d=A.birim[k];if(dist(d.x,d.z,p.x,p.z)>260){T.scene.remove(d.g);A.birim.splice(k,1);}}}
function mini(T,x,P){for(const d of A.birim){if(d.down)continue;const [u,v]=P(d.x,d.z);x.fillStyle=d.tur==='asker'?'#8fbf5a':'#ff3b4e';x.beginPath();x.arc(u,v,3,0,Math.PI*2);x.fill();}
  for(const a of A.arac){const [u,v]=P(a.x,a.z);x.fillStyle=a.tur==='asker'?'#6b8e23':'#111';x.strokeStyle='#ff3b4e';x.lineWidth=1.5;x.fillRect(u-4,v-4,8,8);x.strokeRect(u-4,v-4,8,8);}}
const reg=()=>{if(window.SUC){window.SUC.mods.push({frame,mini});return true;}return false;};
if(!reg()){const iv=setInterval(()=>{if(reg())clearInterval(iv);},200);}
})();
