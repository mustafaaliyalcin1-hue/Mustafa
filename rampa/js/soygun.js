/* Kaçak Plaka · soygun ve ağır kovalamaca
   - Soygun: silahın elindeyken bir dükkânın ya da lokantanın önüne gel, SOY (X). Alarm çalar (2 yıldız), kasiyer kasayı
     boşaltırken yakında kalmalısın; bitince para senin ve aranma 3 yıldıza çıkar. Aynı yer bir süre tekrar soyulmaz.
   - Barikat: 3 yıldızda polis önündeki sokağı keser: iki yanda polis aracı, ortada çivili şerit. Araca çarparsan durursun,
     şeritten geçersen lastikler patlar (yavaşlarsın; boyacı lastikleri de değiştirir). Başka sokağa sap!
   js/suc.js'teki SUC.mods'a bağlanır. */
(()=>{
const SUC=window.SUC;if(!SUC)return;
const R={near:null,run:null,cd:new Map(),btn:null,btnK:'',hud:null,bars:[],barT:8,flat:0};
const dist=(ax,az,bx,bz)=>Math.hypot(ax-bx,az-bz);

function hud(txt,k){let h=R.hud;if(!h){h=R.hud=document.createElement('div');h.id='soygunHud';
    h.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 74px);background:rgba(10,11,14,.85);color:#fff;border-left:4px solid #ef4444;padding:8px 16px 10px;font:inherit;font-weight:800;letter-spacing:.03em;z-index:6;pointer-events:none;min-width:260px;text-align:center';
    h.innerHTML='<div class="t"></div><div style="height:6px;background:#333;margin-top:6px"><i style="display:block;height:100%;width:0;background:#ef4444"></i></div>';document.body.appendChild(h);}
  h.hidden=!txt;if(!txt)return;h.querySelector('.t').textContent=txt;h.querySelector('i').style.width=Math.round(k*100)+'%';}

/* ---------- soygun ---------- */
function shops(T){return (T.REST.list||[]).concat(T.STORE.list||[]);}
function robStart(T,r){R.run={r,t:0,dur:10,beep:0};T.polWant(Math.max(2,T.POL.wanted),'Silahlı soygun');
  T.bigMsg('SOYGUN',r.name+' · kasiyer kasayı boşaltıyor, yakında kal',2200);T.sfx('thud');}
function robTick(T,dt){const q=R.run,F=T.FOOT,d=dist(F.pos.x,F.pos.z,q.r.door.x,q.r.door.z);
  if(!F.on||d>10||T.busy()){R.run=null;hud('');T.pop('Soygun yarıda kaldı','red');return;}
  q.t+=dt;q.beep-=dt;if(q.beep<=0){q.beep=.5;T.sfx('beep');}
  hud('SOYGUN · '+q.r.name+' · '+Math.ceil(q.dur-q.t)+' sn',q.t/q.dur);
  if(q.t>=q.dur){R.run=null;hud('');const pay=Math.round((900+Math.random()*1800)/50)*50;T.CAREER.money+=pay;T.saveCareer();R.cd.set(q.r.name,300);
    T.polWant(3,'Silahlı soygun');T.bigMsg('KASA SENİN','+'+T.nf(pay)+' ₺ · şimdi kaç!',2400);T.sfx('chime');
    T.newsAdd&&T.newsAdd('catisma',q.r.name+' silahlı soyguna uğradı','Kasadan '+T.nf(pay)+' lira alan şüpheli kaçtı. Polis bölgede yol kontrolü kurdu.');}}
function robNear(T){const F=T.FOOT;if(R.run||!F.on||!T.cbArmed()||T.busy())return null;
  for(const r of shops(T)){if(!r.door||(R.cd.get(r.name)||0)>0)continue;if(dist(F.pos.x,F.pos.z,r.door.x,r.door.z)<7)return r;}return null;}

/* ---------- barikat ---------- */
function blink(T){const THREE=T.THREE;return {r:new THREE.MeshBasicMaterial({color:0xff2035}),b:new THREE.MeshBasicMaterial({color:0x2f7bff}),o:new THREE.MeshBasicMaterial({color:0x222})};}
let BL=null;
function policeBox(T){const THREE=T.THREE,g=new THREE.Group();
  const w=new THREE.MeshStandardMaterial({color:0xf2f4f7,roughness:.4,metalness:.3}),k=new THREE.MeshStandardMaterial({color:0x1d3fa8,roughness:.4,metalness:.3}),gl=new THREE.MeshStandardMaterial({color:0x0b0d10,roughness:.1,metalness:.8});
  const b=new THREE.Mesh(new THREE.BoxGeometry(4.5,.8,1.9),w);b.position.y=.75;const s=new THREE.Mesh(new THREE.BoxGeometry(4.52,.22,1.92),k);s.position.y=.7;
  const c=new THREE.Mesh(new THREE.BoxGeometry(2.3,.62,1.7),gl);c.position.set(-.2,1.45,0);
  const l1=new THREE.Mesh(new THREE.BoxGeometry(.3,.16,.6),BL.r),l2=new THREE.Mesh(new THREE.BoxGeometry(.3,.16,.6),BL.b);l1.position.set(-.2,1.84,.35);l2.position.set(-.2,1.84,-.35);
  for(const m of [b,s,c])m.castShadow=true;g.add(b,s,c,l1,l2);g.userData.l=[l1,l2];return g;}
function buildBar(T){const THREE=T.THREE,g=new THREE.Group();if(!BL)BL=blink(T);
  for(const sd of [-1,1]){const p=policeBox(T);p.position.set(0,0,sd*4.6);p.rotation.y=sd*.5;g.add(p);}
  const spike=new THREE.Mesh(new THREE.BoxGeometry(.6,.08,4.4),new THREE.MeshStandardMaterial({color:0x111,roughness:.8,metalness:.5}));spike.position.y=.05;g.add(spike);
  for(let k=-2;k<=2;k++){const t=new THREE.Mesh(new THREE.ConeGeometry(.05,.16,4),new THREE.MeshStandardMaterial({color:0xbbbbbb,metalness:.9,roughness:.3}));t.position.set(0,.15,k*.85);g.add(t);}
  // turuncu-beyaz bariyerler
  const st=new THREE.MeshStandardMaterial({color:0xf97316,roughness:.6});for(const sd of [-1,1]){const bb=new THREE.Mesh(new THREE.BoxGeometry(.15,.5,1.6),st);bb.position.set(-2.4,.6,sd*1.5);g.add(bb);}
  T.scene.add(g);return g;}
function placeBar(T){const C=T.CITY,c=T.car,sp=Math.hypot(c.vel.x,c.vel.z)>2?Math.atan2(c.vel.z,c.vel.x):c.yaw;
  const ax=Math.abs(Math.cos(sp))>Math.abs(Math.sin(sp)),dx=ax?Math.sign(Math.cos(sp)):0,dz=ax?0:Math.sign(Math.sin(sp));
  // şu an üstünde olduğun sokak çizgisi ve iki kavşak ilerisi
  const i0=Math.round((c.pos.x-C.nx(0))/C.B),j0=Math.round((c.pos.z-C.nz(0))/C.B);
  if(ax&&Math.abs(c.pos.z-C.nz(j0))>C.HW+1)return false;if(!ax&&Math.abs(c.pos.x-C.nx(i0))>C.HW+1)return false;
  let i,j;if(ax){i=C.ci(c.pos.x)+(dx>0?2:-1);j=j0;}else{i=i0;j=C.cj(c.pos.z)+(dz>0?2:-1);}
  const d=ax?(dx>0?2:0):(dz>0?3:1);// gelen yöne bakan kenar kapalıysa barikat koyma
  if(C.edgeClosed(i,j,d))return false;
  const bx=C.nx(i)-dx*(C.HW+14),bz=C.nz(j)-dz*(C.HW+14);
  const g=buildBar(T);g.position.set(bx,0,bz);g.rotation.y=-Math.atan2(dz,dx);
  R.bars.push({g,x:bx,z:bz,dx,dz,t:0,prev:null});T.pop('Önünde polis barikatı var! Başka sokağa sap','red');return true;}
function barTick(T,dt){const c=T.car,F=T.FOOT,on=T.POL.wanted>=3&&!F.on;
  R.barT-=dt;if(on&&R.barT<=0&&R.bars.length<2&&Math.hypot(c.vel.x,c.vel.z)>8){R.barT=placeBar(T)?22:3;}
  const bl=Math.floor(performance.now()/150)%2;
  for(let k=R.bars.length-1;k>=0;k--){const b=R.bars[k];b.t+=dt;
    for(const p of b.g.children)if(p.userData.l){p.userData.l[0].material=bl?BL.r:BL.o;p.userData.l[1].material=bl?BL.o:BL.b;}
    const rx=c.pos.x-b.x,rz=c.pos.z-b.z,al=rx*b.dx+rz*b.dz,lat=-rx*b.dz+rz*b.dx;
    if(b.prev!==null&&!F.on&&Math.sign(al)!==Math.sign(b.prev)&&Math.abs(al)<6&&c.pos.y<2){
      if(Math.abs(lat)>2.4&&Math.abs(lat)<7.5){c.v*=-.15;c.vel.multiplyScalar(-.15);T.S.shake=.8;T.sfx('thud');T.pop('Polis aracına çarptın!','red');T.polWant(3,'Barikatı zorladın');}
      else if(Math.abs(lat)<=2.4){R.flat=15;T.sfx('thud');T.bigMsg('LASTİKLER PATLADI','Çivili şerit · boyacı lastikleri değiştirir',2000);}}
    b.prev=al;
    const far=dist(c.pos.x,c.pos.z,b.x,b.z);if(b.t>70||(b.t>3&&far>220)||(!T.POL.wanted&&far>60)){T.scene.remove(b.g);R.bars.splice(k,1);}}
  if(R.flat>0){R.flat-=dt;const lim=12;if(Math.abs(c.v)>lim)c.v=Math.sign(c.v)*lim;const h=Math.hypot(c.vel.x,c.vel.z);if(h>lim&&c.state==='free')c.vel.multiplyScalar(lim/h);
    if(R.flat<=0)T.pop('Lastikler kendini toparladı');}}
SUC.fixTires=()=>{R.flat=0;};

/* ---------- düğme, tuş, her kare ---------- */
function showBtn(T,r){const k=r?'rob:'+r.name:'';let b=R.btn;
  if(!b){if(!k)return;b=R.btn=document.createElement('button');b.type='button';b.id='soyBtn';
    b.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 236px);min-height:54px;padding:0 22px;border:0;border-radius:6px;background:#991b1b;color:#fff;font:inherit;font-weight:900;letter-spacing:.04em;cursor:pointer;touch-action:manipulation;z-index:6;pointer-events:auto';
    b.addEventListener('click',e=>{e.stopPropagation();const T2=window.TT;if(T2&&R.near)robStart(T2,R.near);});document.body.appendChild(b);}
  if(k===R.btnK)return;R.btnK=k;b.hidden=!k;if(k)b.textContent='SOY · '+r.name+(document.body.classList.contains('touch')?'':' (X)');}
addEventListener('keydown',e=>{if(e.code!=='KeyX'||e.repeat)return;const T=window.TT;if(!T||!R.near||R.run||!SUC.live(T))return;const a=document.activeElement;if(a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA'))return;robStart(T,R.near);});

SUC.mods.push({
  frame(T,simDt,dt,live){
    for(const [k,v] of R.cd){if(v-dt<=0)R.cd.delete(k);else R.cd.set(k,v-dt);}
    if(!live){if(R.run){R.run=null;hud('');}for(const b of R.bars)T.scene.remove(b.g);R.bars.length=0;R.flat=0;R.near=null;showBtn(T,null);return;}
    if(R.run&&simDt>0)robTick(T,simDt);
    R.near=robNear(T);showBtn(T,R.near);
    if(simDt>0)barTick(T,simDt);},
  mini(T,x,P){x.save();for(const b of R.bars){const [u,v]=P(b.x,b.z);if(u<0||u>300||v<0||v>300)continue;x.fillStyle='#ef4444';x.strokeStyle='#fff';x.lineWidth=2;x.fillRect(u-8,v-3,16,6);x.strokeRect(u-8,v-3,16,6);}x.restore();}});
SUC.soygun=R;
})();
