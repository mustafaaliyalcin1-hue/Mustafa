/* Kaçak Plaka · benzinlik (mali: benzinlikte hem tamir hem benzin olsun, boyacıyla fark kalmasın; benzin sınırlı)
   - Her aracın deposu sınırlı (60 L). Sürdükçe azalır; biterse gaz vermez. Çalıntı araçların deposu yarı dolu gelir.
   - Benzinlik: şehirde her 6×6 blokta bir, bir bloğun tamamını kaplar (kanopi, 4 pompa adası, market, tamir bölmesi).
     Arabayla kanopinin altında dur: panelde DEPOYU DOLDUR, TAMİR ET (hasar + lastik), BOYA (polis seni tanımaz; boyacı buraya taşındı).
   - Benzinliğin marketine yürüyerek girilir (index.html HOME listesi: kind 'market'), soyulabilir.
   index.html: gatherInput sonunda BENZIN.giris(o) (depo boşsa gaz kesilir), CITY.skip bu modülce sarılır. */
(()=>{
const B={L:null,max:60,own:null,cur:'own',uyar:0,pool:[],panel:null,yakin:null,cd:0,hud:null,t:0,last:null};
window.BENZIN=B;
const FIYAT=42.9,TAMIR=12,BOYA=[0,250,450,700,1000,1400,1900];
const dist=(ax,az,bx,bz)=>Math.hypot(ax-bx,az-bz);
const kayit=()=>{try{localStorage.setItem('kacakplaka.benzin',JSON.stringify({own:B.own}));}catch(_){}};
try{const s=JSON.parse(localStorage.getItem('kacakplaka.benzin')||'null');if(s&&Number.isFinite(s.own))B.own=s.own;}catch(_){}
if(B.own==null)B.own=48;B.L=B.own;

/* ---------- benzinlik blokları: (i mod 6, j mod 6) = (3, 2), su ve simge bloklarına konmaz ---------- */
function istasyon(T,i,j){const C=T.CITY;if(((i%6)+6)%6!==3||((j%6)+6)%6!==2)return false;if(C.isPark&&C.isPark(i,j))return false;
  const cx=C.nx(i)+C.B/2,cz=C.nz(j)+C.B/2;if(C.waterAt(cx,cz,-30)||C.waterAt(cx-25,cz-25,0)||C.waterAt(cx+25,cz+25,0))return false;if(C.isLand&&!C.isLand(i,j))return false;return true;}
// blok yerel kutuları (merkezden): market binası, tamir bölmesi, kanopi direkleri, pompa adaları
const KUTU=[{x0:-24,x1:-4,z0:12,z1:24,h:4.6},{x0:4,x1:20,z0:13,z1:24,h:5.2},
  ...[-9,9].flatMap(x=>[-12,-2].map(z=>({x0:x-.25,x1:x+.25,z0:z-.25,z1:z+.25,h:5.6}))),
  ...[-9,9].flatMap(x=>[-12,-2].map(z=>({x0:x-.5,x1:x+.5,z0:z-1.6+2.5*(z<0?0:0),z1:z+1.6,h:.18})))];
function sarma(T){const C=T.CITY;if(C.__benzin)return;C.__benzin=true;const eski=C.skip;
  C.skip=(i,j)=>{const L=eski?eski(i,j):null;if(L)return L;if(!istasyon(T,i,j))return null;const cx=C.nx(i)+C.B/2,cz=C.nz(j)+C.B/2;
    return {boxes:KUTU.map(b=>({x0:cx+b.x0,x1:cx+b.x1,z0:cz+b.z0,z1:cz+b.z1,h:b.h})),benzin:true};};
  C.cI=null;}// şehir bir dahaki karede yeniden kurulsun

/* ---------- model ---------- */
function tx(T,draw,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.THREE.CanvasTexture(c);t.colorSpace=T.THREE.SRGBColorSpace;t.anisotropy=8;return t;}
let MT=null;
function mats(T){if(MT)return MT;const THREE=T.THREE;
  const beton=tx(T,(x,w,h)=>{x.fillStyle='#8d8f92';x.fillRect(0,0,w,h);for(let k=0;k<6000;k++){const v=120+Math.random()*40|0;x.fillStyle=`rgba(${v},${v},${v+2},.5)`;x.fillRect(Math.random()*w,Math.random()*h,2,2);}
    x.strokeStyle='rgba(40,40,42,.55)';x.lineWidth=3;for(let k=0;k<=8;k++){x.beginPath();x.moveTo(k*w/8,0);x.lineTo(k*w/8,h);x.stroke();x.beginPath();x.moveTo(0,k*h/8);x.lineTo(w,k*h/8);x.stroke();}
    for(let k=0;k<14;k++){x.fillStyle='rgba(30,30,30,.18)';x.beginPath();x.ellipse(Math.random()*w,Math.random()*h,10+Math.random()*30,6+Math.random()*16,Math.random()*3,0,7);x.fill();}},512,512);
  beton.wrapS=beton.wrapT=THREE.RepeatWrapping;beton.repeat.set(7,7);
  MT={beton:new THREE.MeshStandardMaterial({map:beton,roughness:.88}),
    kanopi:new THREE.MeshStandardMaterial({color:0xf3f4f6,roughness:.45,metalness:.25}),serit:new THREE.MeshStandardMaterial({color:0xd71e28,roughness:.5,metalness:.2}),
    alt:new THREE.MeshBasicMaterial({color:0xfff7e6}),celik:new THREE.MeshStandardMaterial({color:0x9aa0a6,metalness:.8,roughness:.32}),koyu:new THREE.MeshStandardMaterial({color:0x1f2328,roughness:.6,metalness:.3}),
    pompa:new THREE.MeshStandardMaterial({color:0xe9ecef,roughness:.4,metalness:.15}),ekran:new THREE.MeshBasicMaterial({color:0x7ee0a1}),hortum:new THREE.MeshStandardMaterial({color:0x111111,roughness:.7}),
    duvar:new THREE.MeshStandardMaterial({color:0xd8d4cc,roughness:.85}),cam:new THREE.MeshPhysicalMaterial({color:0xa9c3d3,roughness:.05,metalness:0,transparent:true,opacity:.35,depthWrite:false}),
    ic:new THREE.MeshBasicMaterial({color:0xfff1d8}),kepenk:new THREE.MeshStandardMaterial({color:0x8a8f96,metalness:.55,roughness:.45}),
    kirmizi:new THREE.MeshStandardMaterial({color:0xc81e28,roughness:.5}),bordur:new THREE.MeshStandardMaterial({color:0xb9b5ab,roughness:.8}),
    tabela:new THREE.MeshBasicMaterial({map:tx(T,(x,w,h)=>{x.fillStyle='#c81e28';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.font='900 120px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('PLAKA',w/2,h*.3);
      x.font='800 54px system-ui,sans-serif';x.fillText('AKARYAKIT',w/2,h*.55);x.fillStyle='#111';x.fillRect(30,h*.68,w-60,h*.28);x.fillStyle='#ffd23f';x.font='800 64px ui-monospace,monospace';x.fillText('BENZİN '+FIYAT.toFixed(2).replace('.',','),w/2,h*.82);},512,640)}),
    yazi:new THREE.MeshBasicMaterial({map:tx(T,(x,w,h)=>{x.fillStyle='#c81e28';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.font='900 70px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('PLAKA AKARYAKIT · TAMİR · BOYA',w/2,h/2+4);},1536,128)}),
    servis:new THREE.MeshBasicMaterial({map:tx(T,(x,w,h)=>{x.fillStyle='#1f2328';x.fillRect(0,0,w,h);x.fillStyle='#ffd23f';x.font='900 64px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('TAMİR · BOYA',w/2,h/2+3);},768,128)}),
    market:new THREE.MeshBasicMaterial({map:tx(T,(x,w,h)=>{x.fillStyle='#14532d';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.font='900 62px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('PLAKA MARKET 24',w/2,h/2+3);},768,128)})};
  return MT;}
function istasyonYap(T){const THREE=T.THREE,M=mats(T),g=new THREE.Group();
  const kutu=(w,h,d,m,x,y,z,gol=true)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=gol;o.receiveShadow=true;g.add(o);return o;};
  const zem=new THREE.Mesh(new THREE.PlaneGeometry(56,56),M.beton);zem.rotation.x=-Math.PI/2;zem.position.y=.03;zem.receiveShadow=true;g.add(zem);
  // kanopi: ince çatı, kırmızı şerit, altında aydınlatma panelleri, 4 direk
  kutu(26,.7,15,M.kanopi,0,5.9,-7);for(const s of [-1,1]){kutu(26.1,.5,.06,M.serit,0,5.85,-7+s*7.53,false);}kutu(.06,.5,15.1,M.serit,13.03,5.85,-7,false);kutu(.06,.5,15.1,M.serit,-13.03,5.85,-7,false);
  const yz=new THREE.Mesh(new THREE.PlaneGeometry(22,.42),M.yazi);yz.position.set(0,5.88,.53);g.add(yz);const yz2=yz.clone();yz2.position.z=-14.53;yz2.rotation.y=Math.PI;g.add(yz2);
  for(const x of [-6,0,6])for(const z of [-11,-3]){const p=new THREE.Mesh(new THREE.PlaneGeometry(3.2,1.1),M.alt);p.rotation.x=Math.PI/2;p.position.set(x,5.54,z);g.add(p);}
  for(const x of [-9,9])for(const z of [-12,-2]){kutu(.42,5.6,.42,M.celik,x,2.8,z);
    // pompa adası: bordür + pompa + hortum + ekran
    kutu(1.1,.18,3.4,M.bordur,x,.09,z);kutu(.7,1.75,1.05,M.pompa,x,1.05,z-.95);kutu(.72,.36,1.07,M.kirmizi,x,1.95,z-.95,false);
    for(const s of [-1,1]){const e=new THREE.Mesh(new THREE.PlaneGeometry(.5,.28),M.ekran);e.position.set(x+s*.36,1.45,z-.95);e.rotation.y=s*Math.PI/2;g.add(e);
      const h=new THREE.Mesh(new THREE.TorusGeometry(.32,.025,6,14,Math.PI*1.2),M.hortum);h.position.set(x+s*.38,.9,z-.7);h.rotation.set(0,s*Math.PI/2,-.4);g.add(h);}}
  // market: cam cephe, içi aydınlık, tabela
  kutu(20,4.6,12,M.duvar,-14,2.3,18);kutu(20.3,.45,12.3,M.koyu,-14,4.75,18);
  const vit=new THREE.Mesh(new THREE.PlaneGeometry(14,2.8),M.ic);vit.position.set(-14,1.6,11.98);g.add(vit);const cm=new THREE.Mesh(new THREE.PlaneGeometry(14.2,3),M.cam);cm.position.set(-14,1.6,11.94);g.add(cm);
  for(let k=0;k<=7;k++)kutu(.08,3,.08,M.koyu,-21+k*2,1.6,11.92,false);
  const mt=new THREE.Mesh(new THREE.PlaneGeometry(9,1.5),M.market);mt.position.set(-14,3.85,11.93);g.add(mt);
  // tamir/boya bölmesi: iki kepenk, biri açık; tabela
  kutu(16,5.2,11,M.duvar,12,2.6,18.5);kutu(16.3,.4,11.3,M.koyu,12,5.35,18.5);
  for(const [x,ac] of [[8,true],[16,false]]){if(ac){const ic=new THREE.Mesh(new THREE.PlaneGeometry(6,4),new THREE.MeshStandardMaterial({color:0x2b2e33,roughness:.9}));ic.position.set(x,2,13.0);g.add(ic);kutu(6,.6,.2,M.kepenk,x,4.1,12.95,false);}
    else{const k=kutu(6,4,.12,M.kepenk,x,2,12.95,false);}}
  const st=new THREE.Mesh(new THREE.PlaneGeometry(7,1.2),M.servis);st.position.set(12,4.75,12.93);g.add(st);
  // direk tabela (fiyat)
  kutu(.35,7,.35,M.celik,-24,3.5,-24);const tb=new THREE.Mesh(new THREE.BoxGeometry(3.2,4,.3),M.koyu);tb.position.set(-24,8.6,-24);g.add(tb);
  for(const s of [-1,1]){const p=new THREE.Mesh(new THREE.PlaneGeometry(3,3.75),M.tabela);p.position.set(-24,8.6,-24+s*.16);if(s<0)p.rotation.y=Math.PI;g.add(p);}
  // yerde şerit işaretleri
  const ys=new THREE.MeshBasicMaterial({color:0xf2f2f2,transparent:true,opacity:.8,depthWrite:false});for(const x of [-13,-5,5,13]){const l=new THREE.Mesh(new THREE.PlaneGeometry(.15,13),ys);l.rotation.x=-Math.PI/2;l.position.set(x,.045,-7);g.add(l);}
  g.visible=false;T.scene.add(g);return g;}

/* ---------- panel ---------- */
function panel(){if(B.panel)return B.panel;const d=document.createElement('div');d.id='bnPanel';d.hidden=true;
  d.innerHTML='<b>PLAKA AKARYAKIT</b><small id="bnInfo"></small><div class="bnB"><button type="button" data-k="yakit"></button><button type="button" data-k="tamir"></button><button type="button" data-k="boya"></button></div>';
  const st=document.createElement('style');st.textContent='#bnPanel{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 150px);background:rgba(12,14,18,.9);border-left:4px solid #c81e28;color:#fff;padding:10px 14px 12px;z-index:7;display:flex;flex-direction:column;gap:6px;min-width:300px;font:inherit}'+
    '#bnPanel b{letter-spacing:.06em;font-size:14px}#bnPanel small{opacity:.8;font-size:12.5px}#bnPanel .bnB{display:flex;gap:6px;flex-wrap:wrap}#bnPanel button{font:inherit;font-size:13.5px;font-weight:700;padding:9px 12px;min-height:40px;border:1px solid rgba(255,255,255,.18);background:#23272e;color:#fff;border-radius:3px;cursor:pointer}'+
    '#bnPanel button:disabled{opacity:.4;cursor:default}#bnPanel button:not(:disabled):hover{background:#c81e28}'+
    '#life .lb.bnL b{background:linear-gradient(90deg,#d97706,#fbbf24)}#life .lb.bnL b.low{background:#ef4444}';
  document.head.appendChild(st);document.body.appendChild(d);
  d.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;islem(window.TT,b.dataset.k);});B.panel=d;return d;}
function panelGuncelle(T){const d=panel(),c=T.car,P=T.POL,CR=T.CAREER,eksik=Math.max(0,B.max-B.L),yk=Math.ceil(eksik*FIYAT/5)*5,dmg=c.dmg||0,flat=window.SUC&&SUC.soygun&&SUC.soygun.flat>0,tm=Math.ceil((dmg*TAMIR+(flat?300:0))/5)*5,by=BOYA[P.wanted]||0;
  const [b1,b2,b3]=d.querySelectorAll('button');
  b1.textContent=eksik<.5?'Depo dolu':'Depoyu doldur · '+T.nf(yk)+' ₺';b1.disabled=eksik<.5;
  b2.textContent=tm?'Tamir et · '+T.nf(tm)+' ₺':'Araç sağlam';b2.disabled=!tm;
  const gor=P.near<45;b3.textContent=P.wanted?(gor?'Boya · polis görüyor!':'Boya · '+T.nf(by)+' ₺ · aranma silinir'):'Boya · yeni renk 150 ₺';b3.disabled=P.wanted?gor:false;
  document.getElementById('bnInfo').textContent='Depo '+Math.round(B.L)+' / '+B.max+' L · hasar %'+Math.round(dmg)+' · cüzdan '+T.nf(CR.money)+' ₺';}
function islem(T,k){if(!T)return;const c=T.car,P=T.POL,CR=T.CAREER,pay=n=>{if(CR.money<n){T.pop('Yeterli paran yok · '+T.nf(n)+' ₺','red');return false;}CR.money-=n;T.saveCareer();return true;};
  if(k==='yakit'){const eksik=B.max-B.L,yk=Math.ceil(eksik*FIYAT/5)*5;if(eksik<.5)return;let al=eksik;if(CR.money<yk){al=Math.floor(CR.money/FIYAT);if(al<1){T.pop('Benzin alacak paran yok','red');return;}CR.money-=Math.ceil(al*FIYAT);T.saveCareer();}else pay(yk);
    B.L=Math.min(B.max,B.L+al);B.uyar=0;T.bigMsg('DEPO DOLDU','+'+Math.round(al)+' L',1600);T.sfx('chime');}
  else if(k==='tamir'){const dmg=c.dmg||0,flat=window.SUC&&SUC.soygun&&SUC.soygun.flat>0,tm=Math.ceil((dmg*TAMIR+(flat?300:0))/5)*5;if(!tm||!pay(tm))return;c.dmg=0;if(flat&&SUC.fixTires)SUC.fixTires();T.bigMsg('TAMİR EDİLDİ','Araç yeni gibi · −'+T.nf(tm)+' ₺',1800);T.sfx('chime');}
  else if(k==='boya'){if(P.wanted&&P.near<45)return;const by=P.wanted?BOYA[P.wanted]:150;if(!pay(by))return;if(P.wanted)T.polClear();
    if(!(window.SUC&&SUC.boya&&SUC.boya())){try{const m=T.CAR&&T.CAR.paint;if(m&&m.color)m.color.setHSL(Math.random(),.6,.42);}catch(_){}}
    T.bigMsg('BOYANDI',P.wanted?'Polis seni tanımıyor':'Yeni renk',1800);T.sfx('chime');}
  panelGuncelle(T);}

/* ---------- depo göstergesi (sol üst, canın altında) ---------- */
function hud(T,live){let h=B.hud;if(!h){const life=document.getElementById('life');if(!life)return;h=B.hud=document.createElement('div');h.className='lb bnL';h.innerHTML='<span aria-hidden="true">⛽</span><i><b></b></i><em></em>';life.insertBefore(h,life.children[1]||null);}
  const ar=!T.FOOT.on;h.hidden=!ar;if(!ar)return;const k=B.L/B.max;h.querySelector('b').style.width=(k*100)+'%';h.querySelector('b').className=k<.15?'low':'';h.querySelector('em').textContent=Math.round(B.L);}

/* ---------- oyun döngüsü ---------- */
B.giris=o=>{if(B.L<=0){o.gas=0;if(B.uyar<3){B.uyar=3;const T=window.TT;T&&T.bigMsg('BENZİN BİTTİ','En yakın benzinliğe it ya da yeni araba bul',2600);}}};
B.doldur=()=>{B.L=B.max;};
function aracDegisti(T){const a=window.SUC&&SUC.arac&&SUC.arac(),id=a||'own';if(id===B.cur)return;if(B.cur==='own')B.own=B.L;B.cur=id;B.L=id==='own'?B.own:18+Math.random()*30;B.uyar=0;}
function frame(T,simDt,dt,live){sarma(T);panel();hud(T,live);
  const C=T.CITY;if(!live||T.TUN.on){for(const p of B.pool)p.g.visible=false;B.panel.hidden=true;return;}
  aracDegisti(T);
  // görünür istasyonlar: oyuncunun çevresindeki 7×7 blokta
  B.t-=dt;if(B.t<=0){B.t=.6;const pos=T.viewPos(),I=C.ci(pos.x),J=C.cj(pos.z),L=[];for(let i=I-3;i<=I+3;i++)for(let j=J-3;j<=J+3;j++)if(istasyon(T,i,j)&&(C.skip(i,j)||{}).benzin)L.push({i,j,x:C.nx(i)+C.B/2,z:C.nz(j)+C.B/2});
    while(B.pool.length<Math.min(L.length,3))B.pool.push({g:istasyonYap(T)});B.pool.forEach((p,k)=>{const s=L[k];p.s=s;p.g.visible=!!s;if(s)p.g.position.set(s.x,0,s.z);});B.list=L;}
  const c=T.car,F=T.FOOT;
  if(!F.on&&c.state==='free'&&!T.S.menuDemo){// tüketim: ~6 km'de bir depo
    const sp=Math.abs(c.v);if(sp>.3){B.L=Math.max(0,B.L-sp*simDt*(B.max/6000)*(T.keys.gas||T.touchK.gas?1.25:.6));}
    if(B.L<B.max*.12&&B.uyar<1){B.uyar=1;T.pop('⛽ Benzin azaldı · haritada en yakın benzinlik','gold');}
    if(B.L<B.max*.04&&B.uyar<2){B.uyar=2;T.bigMsg('BENZİN BİTMEK ÜZERE','Benzinliğe git',2000);}}
  if(B.cur==='own'){B.own=B.L;B.kT=(B.kT||0)-dt;if(B.kT<=0){B.kT=5;kayit();}}
  // kanopinin altında durunca panel
  let yak=null;if(!F.on&&B.list)for(const s of B.list){const lx=c.pos.x-s.x,lz=c.pos.z-s.z;if(Math.abs(lx)<13&&lz>-14.5&&lz<.5){yak=s;break;}}
  const dur=yak&&Math.abs(c.v)<1.5&&!(T.busy&&T.busy());
  if(dur&&B.panel.hidden){B.panel.hidden=false;T.sfx&&T.sfx('click');}if(!dur)B.panel.hidden=true;if(dur)panelGuncelle(T);}
function mini(T,x,P){if(!B.list)return;for(const s of B.list){const [u,v]=P(s.x,s.z),cu=Math.max(12,Math.min(288,u)),cv=Math.max(12,Math.min(288,v));
  x.fillStyle='#c81e28';x.strokeStyle='#fff';x.lineWidth=2;x.beginPath();x.arc(cu,cv,9,0,Math.PI*2);x.fill();x.stroke();x.fillStyle='#fff';x.font='900 11px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('⛽',cu,cv+1);}}
B.istasyon=(i,j)=>window.TT&&istasyon(window.TT,i,j);
const reg=()=>{if(window.SUC){window.SUC.mods.push({frame,mini});return true;}return false;};
if(!reg()){const iv=setInterval(()=>{if(reg())clearInterval(iv);},200);}
})();
