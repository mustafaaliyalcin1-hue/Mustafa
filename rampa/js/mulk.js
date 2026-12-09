/* Kaçak Plaka · mülk satın alma
   Şehrin belli köşelerinde "SATILIK" tabelaları var. Yanına gel (yaya ya da durmuş araçla), X ya da düğmeyle satın al.
   Aldığın her işletme oynadığın her dakika cüzdanına para koyar. Güvenli ev gelir getirmez ama polis yakında değilken
   orada saklanınca aranma silinir. Kayıt: localStorage "kacakplaka:mulk". js/suc.js'teki SUC.mods'a bağlanır. */
(()=>{
const SUC=window.SUC;if(!SUC)return;
const TYPES=[
  {k:'bufe',name:'Büfe',price:6000,inc:120},
  {k:'kahve',name:'Kahvehane',price:9000,inc:190},
  {k:'yikama',name:'Oto yıkama',price:12000,inc:260},
  {k:'ev',name:'Güvenli ev',price:15000,inc:0,safe:true},
  {k:'otopark',name:'Otopark',price:18000,inc:420},
  {k:'kulup',name:'Gece kulübü',price:35000,inc:900},
  {k:'galeri',name:'Oto galeri',price:50000,inc:1300}];
const KEY='kacakplaka:mulk';
let owned=new Set();try{owned=new Set(JSON.parse(localStorage.getItem(KEY)||'[]'));}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify([...owned]));}catch(_){}};
const M={signs:new Map(),scan:0,payT:0,btn:null,near:null,btnK:''};
const md=(a,n)=>((a%n)+n)%n;
const typeOf=(i,j)=>{let h=Math.imul(i,73856093)^Math.imul(j,19349663);h=Math.imul(h^h>>>13,1274126177);return TYPES[((h>>>0)%TYPES.length)];};
const totalInc=()=>{let s=0;for(const id of owned){const [i,j]=id.split(',').map(Number);s+=typeOf(i,j).inc;}return s;};

function tex(T,ty,own){const cv=document.createElement('canvas');cv.width=512;cv.height=256;const x=cv.getContext('2d');
  x.fillStyle=own?'#14532d':'#f4f4f2';x.fillRect(0,0,512,256);x.fillStyle=own?'#22c55e':'#c1121f';x.fillRect(0,0,512,92);
  x.fillStyle='#fff';x.font='900 66px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(own?'SENİN':'SATILIK',256,50);
  x.fillStyle=own?'#fff':'#111';x.font='800 44px system-ui,sans-serif';x.fillText(ty.name,256,140);
  x.font='700 34px system-ui,sans-serif';x.fillStyle=own?'#bbf7d0':'#333';
  x.fillText(own?(ty.safe?'Saklanma yeri':'+'+ty.inc.toLocaleString('tr-TR')+' ₺ / dakika'):ty.price.toLocaleString('tr-TR')+' ₺',256,206);
  const t=new T.THREE.CanvasTexture(cv);t.colorSpace=T.THREE.SRGBColorSpace;t.anisotropy=4;return t;}
function buildSign(T,s){const THREE=T.THREE,g=new THREE.Group();
  const steel=new THREE.MeshStandardMaterial({color:0x30343b,roughness:.5,metalness:.6});
  for(const dx of [-1.25,1.25]){const p=new THREE.Mesh(new THREE.BoxGeometry(.14,3.4,.14),steel);p.position.set(dx,1.7,0);p.castShadow=true;g.add(p);}
  const back=new THREE.Mesh(new THREE.BoxGeometry(3.1,1.6,.08),steel);back.position.y=2.65;back.castShadow=true;g.add(back);
  const mat=new THREE.MeshBasicMaterial({map:tex(T,s.ty,owned.has(s.id))});s.mat=mat;
  for(const sd of [1,-1]){const b=new THREE.Mesh(new THREE.PlaneGeometry(3,1.5),mat);b.position.set(0,2.65,sd*.05);if(sd<0)b.rotation.y=Math.PI;g.add(b);}
  g.position.set(s.x,0,s.z);T.scene.add(g);return g;}
function refresh(T,s){if(s.mat.map)s.mat.map.dispose();s.mat.map=tex(T,s.ty,owned.has(s.id));s.mat.needsUpdate=true;}

function spots(T,px,pz){const C=T.CITY,I=C.ci(px),J=C.cj(pz),out=[];
  for(let i=I-4;i<=I+4;i++)for(let j=J-4;j<=J+4;j++){if(md(i,5)!==3||md(j,4)!==2)continue;if(C.edgeClosed(i,j,0))continue;
    out.push({id:i+','+j,i,j,ty:typeOf(i,j),x:C.nx(i)+C.B*.32,z:C.nz(j)+C.HW+2.4});}
  return out;}

function act(T){const s=M.near;if(!s)return;const P=T.POL,CR=T.CAREER;
  if(!owned.has(s.id)){if(CR.money<s.ty.price){T.pop(s.ty.name+' için '+T.nf(s.ty.price-CR.money)+' ₺ daha lazım','red');return;}
    CR.money-=s.ty.price;T.saveCareer();owned.add(s.id);save();refresh(T,s);M.btnK='x';
    T.bigMsg('MÜLK ALINDI',s.ty.name+(s.ty.safe?' · polisten burada saklanabilirsin':' · dakikada +'+T.nf(s.ty.inc)+' ₺'),2400);T.sfx('chime');
    T.newsAdd&&T.newsAdd('basin',s.ty.name+' el değiştirdi','Şehirdeki bir '+s.ty.name.toLocaleLowerCase('tr-TR')+' yeni sahibine '+T.nf(s.ty.price)+' liraya satıldı.');return;}
  if(s.ty.safe&&P.wanted){const c=T.FOOT.on?T.FOOT.pos:T.car.pos;if(P.cars.some(p=>Math.hypot(p.x-c.x,p.z-c.z)<70)){T.pop('Polis çok yakın, önce izini kaybettir','red');return;}
    T.polClear();T.bigMsg('SAKLANDIN','Polis izini kaybetti',2200);T.sfx('chime');}}

function showBtn(T,s){const own=s&&owned.has(s.id),P=T.POL;let k='';
  if(s&&!own)k='buy:'+s.id;else if(s&&own&&s.ty.safe&&P.wanted)k='hide:'+s.id;
  let b=M.btn;if(!b){if(!k)return;b=M.btn=document.createElement('button');b.type='button';b.id='mulkBtn';
    b.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 300px);min-height:54px;padding:0 22px;border:0;border-radius:6px;color:#fff;font:inherit;font-weight:900;letter-spacing:.04em;cursor:pointer;touch-action:manipulation;z-index:6;pointer-events:auto';
    b.addEventListener('click',e=>{e.stopPropagation();const T2=window.TT;if(T2)act(T2);});document.body.appendChild(b);}
  if(k===M.btnK)return;M.btnK=k;b.hidden=!k;if(!k)return;const touch=document.body.classList.contains('touch');
  b.style.background=k.startsWith('buy')?'#15803d':'#334155';
  b.textContent=(k.startsWith('buy')?'SATIN AL · '+s.ty.name+' · '+T.nf(s.ty.price)+' ₺':'SAKLAN · '+s.ty.name)+(touch?'':' (X)');}

addEventListener('keydown',e=>{if(e.code!=='KeyX'||e.repeat)return;const T=window.TT;if(!T||!M.near||!SUC.live(T))return;const a=document.activeElement;if(a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA'))return;act(T);});

SUC.mods.push({
  frame(T,simDt,dt,live){
    if(!live){for(const s of M.signs.values())s.g.visible=false;if(M.btn)M.btn.hidden=true;M.btnK='';M.near=null;return;}
    const F=T.FOOT,c=T.car,px=F.on?F.pos.x:c.pos.x,pz=F.on?F.pos.z:c.pos.z;
    M.scan-=dt;if(M.scan<=0){M.scan=1.2;const want=spots(T,px,pz),ids=new Set(want.map(s=>s.id));
      for(const [id,s] of M.signs)if(!ids.has(id)){T.scene.remove(s.g);s.mat.map&&s.mat.map.dispose();M.signs.delete(id);}
      for(const s of want)if(!M.signs.has(s.id)){s.g=buildSign(T,s);M.signs.set(s.id,s);}}
    for(const s of M.signs.values())s.g.visible=true;
    // yakındaki tabela (yaya ya da durmuş araç)
    let near=null;const busy=T.busy();if(!busy&&(F.on||Math.abs(c.v)<2))for(const s of M.signs.values()){if(Math.hypot(px-s.x,pz-(s.z-(F.on?0:4)))<(F.on?3.5:6)){near=s;break;}}
    M.near=near;showBtn(T,near);
    // gelir: oynadığın her dakika
    if(owned.size&&simDt>0){M.payT+=simDt;if(M.payT>=60){M.payT-=60;const inc=totalInc();if(inc>0){T.CAREER.money+=inc;T.saveCareer();T.pop('Mülk geliri +'+T.nf(inc)+' ₺','gold');}}}},
  mini(T,x,P){x.save();x.textAlign='center';x.textBaseline='middle';x.font='900 10px system-ui,sans-serif';
    for(const s of M.signs.values()){const [u,v]=P(s.x,s.z);if(u<0||u>300||v<0||v>300)continue;const own=owned.has(s.id);
      x.fillStyle=own?'#16a34a':'#6b7280';x.strokeStyle='#fff';x.lineWidth=1.5;x.beginPath();x.arc(u,v,7,0,Math.PI*2);x.fill();x.stroke();x.fillStyle='#fff';x.fillText(s.ty.safe?'E':'₺',u,v+1);}
    x.restore();}});
SUC.mulk={owned,TYPES,M,totalInc};
})();
