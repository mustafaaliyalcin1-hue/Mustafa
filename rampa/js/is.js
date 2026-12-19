/* Kaçak Plaka · legal iş (mali: para kazanmak için legal yol da olsun)
   Soldaki İŞ düğmesi (ya da ` tuşu) iş menüsünü açar:
   - Taksi şoförlüğü: arabadayken. Kaldırımda el sallayan yolcuya git, yanında dur, bindir; haritadaki sarı noktaya götür. Ücret mesafe + hız bahşişi.
   - Kurye: paketi lokantadan al, süre dolmadan adrese bırak. Geç kalırsan yarı ücret.
   - Ofiste mesai (binalardaki ofis kapıları) zaten var: içeride ÇALIŞ.
   Aranıyorken iş olmaz (yolcu kaçar). index.html'e window.TT ile bağlanır, SUC.mods'a {frame,mini} ekler. */
(()=>{
const J={tur:null,adim:0,p:null,t:0,yolcu:null,mk:null,btn:null,menu:null,hud:null,sayi:0,kaz:0};
window.IS=J;
const dist=(ax,az,bx,bz)=>Math.hypot(ax-bx,az-bz);
function oyuncu(T){const F=T.FOOT;return F.on?F.pos:T.car.pos;}
function binada(T,x,z){for(const b of T.CITY.boxes){if(b.w||b.h<.5)continue;if(x>b.x0-.6&&x<b.x1+.6&&z>b.z0-.6&&z<b.z1+.6)return true;}return false;}
// kaldırımda bir nokta: oyuncudan min..max metre, sokak kenarında
function nokta(T,min,max){const C=T.CITY,o=oyuncu(T);for(let k=0;k<60;k++){const a=Math.random()*Math.PI*2,d=min+Math.random()*(max-min),x0=o.x+Math.cos(a)*d,z0=o.z+Math.sin(a)*d;
    const i=Math.round((x0-C.nx(0))/C.B),j=Math.round((z0-C.nz(0))/C.B),dik=Math.random()<.5,s=Math.random()<.5?-1:1,al=12+Math.random()*(C.B-24);
    const x=dik?C.nx(i)+s*8.6:C.nx(i)+al,z=dik?C.nz(j)+al:C.nz(j)+s*8.6,rx=dik?C.nx(i)+s*3:x,rz=dik?z:C.nz(j)+s*3;
    if(C.waterAt(x,z,-2)||C.waterAt(rx,rz,-2)||binada(T,x,z))continue;if(C.isLand&&!C.isLand(x,z))continue;return {x,z,rx,rz};}
  return {x:o.x+40,z:o.z,rx:o.x+40,rz:o.z};}
function isaret(T){if(J.mk)return J.mk;const THREE=T.THREE,g=new THREE.Group();
  const s=new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.6,40,24,1,true),new THREE.MeshBasicMaterial({color:0xffc83d,transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide}));s.position.y=20;g.add(s);
  const h=new THREE.Mesh(new THREE.RingGeometry(1.9,2.4,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffc83d,transparent:true,opacity:.85,depthWrite:false}));h.position.y=.06;g.add(h);
  g.visible=false;T.scene.add(g);J.mk=g;return g;}
function hud(txt){let h=J.hud;if(!h){h=J.hud=document.createElement('div');h.id='isHud';h.style.cssText='position:fixed;right:16px;top:calc(env(safe-area-inset-top,0px) + 150px);background:rgba(10,11,14,.85);color:#fff;border-left:4px solid #ffc83d;padding:8px 12px;font-weight:700;font-size:13.5px;z-index:5;pointer-events:none;max-width:260px';document.body.appendChild(h);}
  h.hidden=!txt;if(txt)h.textContent=txt;}
function bitir(T,msg){J.tur=null;J.adim=0;J.p=null;if(J.mk)J.mk.visible=false;if(J.yolcu){T.scene.remove(J.yolcu);J.yolcu=null;}hud('');if(msg)T.pop(msg,'red');durum();}
function basla(T,tur){menu(false);if(T.POL.wanted){T.pop('Aranıyorken iş veremezler · önce polisi atlat','red');return;}
  if(tur==='taksi'&&T.FOOT.on){T.pop('Taksicilik için arabaya bin','red');return;}
  bitir(T);J.tur=tur;J.adim=0;J.t=0;
  if(tur==='taksi'){J.p=nokta(T,110,240);const g=T.buildPerson(null,null,null,{rand:(Math.random()*1e6)|0});g.position.set(J.p.x,0,J.p.z);J.yolcu=g;T.bigMsg('TAKSİ ŞOFÖRÜ','Sarı noktadaki yolcuyu al',1800);}
  else{const R=(T.REST.list||[]).filter(r=>r.door);const r=R.sort((a,b)=>dist(a.door.x,a.door.z,oyuncu(T).x,oyuncu(T).z)-dist(b.door.x,b.door.z,oyuncu(T).x,oyuncu(T).z))[0];
    J.p=r?{x:r.door.x,z:r.door.z,ad:r.name}:nokta(T,60,160);T.bigMsg('KURYE',(J.p.ad||'Lokanta')+' · paketi al',1800);}
  T.sfx('chime');durum();}
function menu(ac){const T=window.TT;let m=J.menu;if(!m){m=J.menu=document.createElement('div');m.id='isMenu';m.hidden=true;
    m.innerHTML='<b>İŞ BUL</b><button type="button" data-k="taksi">Taksi şoförü · yolcu taşı</button><button type="button" data-k="kurye">Kurye · paket teslim et</button><button type="button" data-k="ofis">Ofiste mesai · ofis kapısından gir, ÇALIŞ</button><button type="button" data-k="birak">İşi bırak</button><button type="button" data-k="kapat">Kapat</button>';
    document.body.appendChild(m);m.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k;
      if(k==='kapat')menu(false);else if(k==='birak'){bitir(window.TT,'İşi bıraktın');menu(false);}else if(k==='ofis'){menu(false);window.TT.pop('Şehirdeki ofis kapılarından gir, masada ÇALIŞ · 250 ₺','gold');}else basla(window.TT,k);});}
  m.hidden=!ac;if(ac&&T&&T.releaseAll)T.releaseAll();}
function durum(){if(J.btn)J.btn.classList.toggle('on',!!J.tur);}

function frame(T,simDt,dt,live){if(!J.btn){J.btn=window.SOLBTN?SOLBTN('is','İŞ','💼',()=>menu(J.menu?J.menu.hidden:true),'`'):null;}
  if(!live){if(J.tur)bitir(T);return;}if(!J.tur)return;
  if(T.POL.wanted){bitir(T,J.tur==='taksi'?'Yolcu korkup indi · iş bitti':'Polis peşindeyken teslimat iptal');return;}
  const o=oyuncu(T),c=T.car,mk=isaret(T),hedef=J.adim===1&&J.p2?J.p2:J.p;J.t+=simDt;
  mk.visible=true;mk.position.set(hedef.x,0,hedef.z);mk.children[0].material.opacity=.16+.08*Math.sin(performance.now()/300);
  const d=dist(o.x,o.z,hedef.x,hedef.z),yavas=T.FOOT.on||Math.abs(c.v)<2.5;
  if(J.tur==='taksi'){
    if(J.yolcu&&J.adim===0){const g=J.yolcu,Y=T.YAYA;g.rotation.y=-Math.atan2(o.z-g.position.z,o.x-g.position.x);if(Y&&g.userData.rig)try{Y.pose(g,d<60?'wave':'idle',simDt);}catch(_){}}
    if(T.FOOT.on){hud('TAKSİ · arabaya dön');return;}
    if(J.adim===0){hud('TAKSİ · yolcuya git · '+Math.round(d)+' m');if(d<9&&yavas){J.adim=1;T.scene.remove(J.yolcu);J.yolcu=null;J.p2=nokta(T,280,650);J.d0=dist(o.x,o.z,J.p2.x,J.p2.z);J.t=0;T.bigMsg('YOLCU BİNDİ','“'+['Merkeze lütfen.','Acelem var, hızlı olur mu?','Sahile gidelim.','Şu adrese, teşekkürler.'][Math.random()*4|0]+'”',1800);T.sfx('chime');}}
    else{const lim=J.d0/9+25;hud('TAKSİ · hedefe '+Math.round(d)+' m · '+Math.max(0,Math.ceil(lim-J.t))+' sn bahşiş');
      if(d<10&&yavas){const pay=Math.round((140+J.d0*.55+(J.t<lim?120:0))/10)*10;T.CAREER.money+=pay;T.saveCareer();J.sayi++;J.kaz+=pay;T.bigMsg('ÜCRET ALINDI','+'+T.nf(pay)+' ₺'+(J.t<lim?' · bahşiş dahil':''),2000);T.sfx('chime');
        J.adim=0;J.p=nokta(T,110,240);const g=T.buildPerson(null,null,null,{rand:(Math.random()*1e6)|0});g.position.set(J.p.x,0,J.p.z);J.yolcu=g;T.pop('Yeni yolcu haritada','gold');}}}
  else{// kurye
    if(J.adim===0){hud('KURYE · paketi al: '+(J.p.ad||'lokanta')+' · '+Math.round(d)+' m');if(d<8&&yavas){J.adim=1;J.p2=nokta(T,250,600);J.d0=dist(o.x,o.z,J.p2.x,J.p2.z);J.lim=J.d0/8+35;J.t=0;T.bigMsg('PAKET ALINDI','Süre: '+Math.round(J.lim)+' sn',1800);T.sfx('chime');}}
    else{const kal=J.lim-J.t;hud('KURYE · teslimat '+Math.round(d)+' m · '+(kal>0?Math.ceil(kal)+' sn':'GECİKTİN'));
      if(d<8&&yavas){const tam=kal>0,pay=Math.round((tam?220+J.d0*.5:(110+J.d0*.25))/10)*10;T.CAREER.money+=pay;T.saveCareer();J.sayi++;J.kaz+=pay;T.bigMsg(tam?'TESLİM EDİLDİ':'GEÇ TESLİM','+'+T.nf(pay)+' ₺',2000);T.sfx('chime');bitir(T);}}}}
function mini(T,x,P){if(!J.tur||!J.p)return;const h=J.adim===1&&J.p2?J.p2:J.p,[u,v]=P(h.x,h.z),cu=Math.max(10,Math.min(290,u)),cv=Math.max(10,Math.min(290,v));
  x.fillStyle='#ffc83d';x.strokeStyle='#111';x.lineWidth=2;x.beginPath();x.arc(cu,cv,8,0,Math.PI*2);x.fill();x.stroke();}
addEventListener('keydown',e=>{if(e.code!=='Backquote'||e.repeat||e.ctrlKey||e.metaKey)return;const t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'))return;const T=window.TT;if(!T||T.S.mode!=='serbest')return;menu(J.menu?J.menu.hidden:true);});
const reg=()=>{if(window.SUC){window.SUC.mods.push({frame,mini});return true;}return false;};
if(!reg()){const iv=setInterval(()=>{if(reg())clearInterval(iv);},200);}
})();
