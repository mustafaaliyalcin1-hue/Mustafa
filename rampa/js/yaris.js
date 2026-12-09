/* Kaçak Plaka · sokak yarışları
   Bazı kavşaklarda damalı yarış noktası var. Araçla gelip dur, X ya da düğmeyle giriş parasını yatır.
   Rakip araç aynı rotada yarışır; sarı kontrol noktalarından sırayla geç, önce bitiren kazanır (kazanç: girişin 3 katı).
   js/suc.js'teki SUC.mods'a bağlanır. */
(()=>{
const SUC=window.SUC;if(!SUC)return;
const FEE=500,STEPS=8;
const R={spots:new Map(),scan:0,near:null,btn:null,btnK:'',hud:null,run:null,rivalMesh:null,cpMesh:[],cdMsg:0};
const md=(a,n)=>((a%n)+n)%n;
const DIR=[[1,0],[0,1],[-1,0],[0,-1]];

function checker(T){const cv=document.createElement('canvas');cv.width=cv.height=256;const x=cv.getContext('2d');
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){x.fillStyle=(i+j)%2?'#111':'#f2f2f2';x.fillRect(i*32,j*32,32,32);}
  const t=new T.THREE.CanvasTexture(cv);t.colorSpace=T.THREE.SRGBColorSpace;return t;}
function banner(T){const cv=document.createElement('canvas');cv.width=512;cv.height=128;const x=cv.getContext('2d');x.fillStyle='#0b0b0d';x.fillRect(0,0,512,128);
  x.fillStyle='#facc15';x.font='900 56px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('SOKAK YARIŞI',256,52);
  x.fillStyle='#ddd';x.font='700 26px system-ui,sans-serif';x.fillText('Giriş '+FEE+' ₺ · kazanan 3 katını alır',256,104);
  const t=new T.THREE.CanvasTexture(cv);t.colorSpace=T.THREE.SRGBColorSpace;return t;}
let TEX=null;
function buildSpot(T,s){const THREE=T.THREE,g=new THREE.Group();if(!TEX)TEX={c:checker(T),b:banner(T)};
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(12,4),new THREE.MeshBasicMaterial({map:TEX.c,transparent:true,opacity:.85,depthWrite:false}));fl.rotation.x=-Math.PI/2;fl.position.set(0,.05,0);g.add(fl);
  const steel=new THREE.MeshStandardMaterial({color:0x2b2f36,roughness:.5,metalness:.6});
  const p=new THREE.Mesh(new THREE.BoxGeometry(.18,5,.18),steel);p.position.set(8.2,2.5,8.2);p.castShadow=true;g.add(p);
  const bm=new THREE.MeshBasicMaterial({map:TEX.b});for(const sd of [0,Math.PI]){const b=new THREE.Mesh(new THREE.PlaneGeometry(4,1),bm);b.position.set(8.2,4.4,8.2);b.rotation.y=Math.PI/4+sd;b.translateZ(.12);g.add(b);}
  g.position.set(s.x,0,s.z);T.scene.add(g);return g;}
function spots(T,px,pz){const C=T.CITY,I=C.ci(px),J=C.cj(pz),out=[];
  for(let i=I-4;i<=I+4;i++)for(let j=J-4;j<=J+4;j++){if(md(i,7)!==1||md(j,5)!==3)continue;out.push({id:i+','+j,i,j,x:C.nx(i),z:C.nz(j)});}return out;}

// rota: kavşaktan kavşağa rastgele, geri dönmeden ve aynı kavşağa uğramadan
function route(T,i,j){const C=T.CITY;for(let tries=0;tries<30;tries++){const pts=[[i,j]],seen=new Set([i+','+j]);let d=-1,ci=i,cj=j,ok=true;
    for(let k=0;k<STEPS;k++){const opts=[];for(let nd=0;nd<4;nd++){if(d>=0&&nd===(d+2)%4)continue;if(C.edgeClosed(ci,cj,nd))continue;const ni=ci+DIR[nd][0],nj=cj+DIR[nd][1];if(seen.has(ni+','+nj))continue;opts.push([nd,ni,nj,nd===d?2.2:1]);}
      if(!opts.length){ok=false;break;}let w=Math.random()*opts.reduce((a,o)=>a+o[3],0),pick=opts[0];for(const o of opts){w-=o[3];if(w<=0){pick=o;break;}}
      d=pick[0];ci=pick[1];cj=pick[2];seen.add(ci+','+cj);pts.push([ci,cj]);}
    if(ok)return pts.map(([a,b])=>({x:C.nx(a),z:C.nz(b)}));}
  return null;}

function rivalMesh(T){const THREE=T.THREE,g=new THREE.Group(),Y=T.TCARS.types.find(t=>t.name==='hero')||T.TCARS.types[0];
  if(Y){const bm=Y.ib.material.clone();bm.color.setHex(0xf97316);const b=new THREE.Mesh(Y.ib.geometry,bm),r=new THREE.Mesh(Y.ir.geometry,Y.ir.material);b.castShadow=r.castShadow=true;g.add(b,r);}
  else{const b=new THREE.Mesh(new THREE.BoxGeometry(4.4,1.2,1.9),new THREE.MeshStandardMaterial({color:0xf97316}));b.position.y=.7;g.add(b);}
  T.scene.add(g);return g;}
function cpMeshes(T){const THREE=T.THREE;if(R.cpMesh.length)return;
  for(let k=0;k<2;k++){const m=new THREE.Mesh(new THREE.CylinderGeometry(6.5,6.5,6,32,1,true),new THREE.MeshBasicMaterial({color:k?0xfde68a:0xfacc15,transparent:true,opacity:k?.12:.3,side:THREE.DoubleSide,depthWrite:false}));m.position.y=3;m.visible=false;T.scene.add(m);R.cpMesh.push(m);}}

function hud(txt){let h=R.hud;if(!h){h=R.hud=document.createElement('div');h.id='yarisHud';
    h.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 74px);background:rgba(10,11,14,.82);color:#fff;border-left:4px solid #facc15;padding:8px 16px;font:inherit;font-weight:800;letter-spacing:.03em;z-index:6;pointer-events:none;white-space:nowrap';document.body.appendChild(h);}
  h.hidden=!txt;if(txt)h.innerHTML=txt;}
const fmt=t=>{const m=Math.floor(t/60),s=t-m*60;return m+':'+(s<10?'0':'')+s.toFixed(1);};

function start(T,s){const CR=T.CAREER;if(CR.money<FEE){T.pop('Giriş için '+FEE+' ₺ lazım','red');return;}
  const pts=route(T,s.i,s.j);if(!pts){T.pop('Bu kavşaktan rota çıkmadı, başka bir yarış noktası dene');return;}
  CR.money-=FEE;T.saveCareer();cpMeshes(T);if(!R.rivalMesh)R.rivalMesh=rivalMesh(T);
  const c=T.car,d0x=pts[1].x-pts[0].x,d0z=pts[1].z-pts[0].z,L0=Math.hypot(d0x,d0z),fx=d0x/L0,fz=d0z/L0,rx=-fz,rz=fx;
  // oyuncu sağ şeritte, rakip sol şeritte, ikisi de ilk sokağa bakar
  const yaw=Math.atan2(fz,fx);c.pos.set(pts[0].x+rx*3+fx*2,c.pos.y,pts[0].z+rz*3+fz*2);c.yaw=yaw;c.v=0;c.vel.set(0,0,0);c.state='free';c.steer=0;
  T.basisQuat(c.q,new T.THREE.Vector3(fx,0,fz),T.AY);T.PREV.p.copy(c.pos);T.PREV.q.copy(c.q);T.cam.head=yaw;T.snap();
  let len=0;const seg=[];for(let k=1;k<pts.length;k++){const l=Math.hypot(pts[k].x-pts[k-1].x,pts[k].z-pts[k-1].z);seg.push(l);len+=l;}
  R.run={pts,seg,len,cp:1,t:-3,rs:0,rv:0,rDone:-1,lane:-3,cd:3};R.rivalMesh.visible=true;T.sfx('beep');T.bigMsg('3','',800);}
function stop(T,msg){const r=R.run;R.run=null;hud('');for(const m of R.cpMesh)m.visible=false;if(R.rivalMesh)R.rivalMesh.visible=false;if(msg)T.pop(msg,'red');}

function rivalPos(r){let s=r.rs,k=0;while(k<r.seg.length&&s>r.seg[k]){s-=r.seg[k];k++;}if(k>=r.seg.length){k=r.seg.length-1;s=r.seg[k];}
  const a=r.pts[k],b=r.pts[k+1],u=s/r.seg[k],fx=(b.x-a.x)/r.seg[k],fz=(b.z-a.z)/r.seg[k];return {x:a.x+(b.x-a.x)*u-fz*r.lane,z:a.z+(b.z-a.z)*u+fx*r.lane,yaw:Math.atan2(fz,fx),k,rem:r.seg[k]-s,in:s};}
function playerProg(T,r){const c=T.car;let done=0;for(let k=0;k<r.cp-1;k++)done+=r.seg[k];const nx=r.pts[r.cp];return done+Math.max(0,r.seg[r.cp-1]-Math.hypot(c.pos.x-nx.x,c.pos.z-nx.z));}

function tick(T,dt){const r=R.run,c=T.car;
  if(T.FOOT.on||T.busy()){stop(T,'Yarış iptal: araçtan indin');return;}
  if(r.t<0){const n0=Math.ceil(-r.t);r.t+=dt;c.v=0;c.vel.set(0,0,0);const n=Math.ceil(-r.t);if(n!==n0){if(n>0){T.bigMsg(String(n),'',800);T.sfx('beep');}else{T.bigMsg('BAŞLA','',700);T.sfx('go');}}}
  else r.t+=dt;
  // rakip: düzlükte hızlı, kavşağa yaklaşırken yavaşlar
  if(r.t>0&&r.rDone<0){const p=rivalPos(r),turn=p.k<r.seg.length-1,next=p.k+1<r.seg.length?r.pts[p.k+2]:null;
    let sharp=false;if(turn&&next){const a=r.pts[p.k],b=r.pts[p.k+1];sharp=Math.abs((b.x-a.x)*(next.z-b.z)-(b.z-a.z)*(next.x-b.x))>1;}
    const vt=sharp&&(p.rem<22||p.in<8)?12:29;r.rv+=Math.max(-14*dt,Math.min(7*dt,vt-r.rv));r.rs+=r.rv*dt;if(r.rs>=r.len){r.rs=r.len;r.rDone=r.t;}}
  {const p=rivalPos(r);R.rivalMesh.position.set(p.x,0,p.z);R.rivalMesh.rotation.set(0,-p.yaw,0);}
  // kontrol noktaları
  const cp=r.pts[r.cp];if(Math.hypot(c.pos.x-cp.x,c.pos.z-cp.z)<9){r.cp++;T.sfx('chime');
    if(r.cp>=r.pts.length){const win=r.rDone<0,t=r.t;stop(T);
      if(win){const prize=FEE*3;T.CAREER.money+=prize;T.saveCareer();T.bigMsg('KAZANDIN',fmt(t)+' · +'+T.nf(prize)+' ₺',2600);T.sfx('go');}
      else{T.bigMsg('KAYBETTİN','Rakip '+fmt(r.rDone)+' · sen '+fmt(t),2600);}
      return;}}
  const nx=r.pts[r.cp];if(Math.hypot(c.pos.x-nx.x,c.pos.z-nx.z)>r.seg[r.cp-1]+140){stop(T,'Yarış iptal: rotadan çok uzaklaştın');return;}
  R.cpMesh[0].position.set(nx.x,3,nx.z);R.cpMesh[0].visible=true;const n2=r.pts[r.cp+1];R.cpMesh[1].visible=!!n2;if(n2)R.cpMesh[1].position.set(n2.x,3,n2.z);
  const ahead=r.rDone>=0?false:playerProg(T,r)>=r.rs;
  hud(r.t<0?'SOKAK YARIŞI · hazır ol':'<span style="color:#facc15">'+(ahead?'1.':'2.')+'</span> · Kontrol '+(r.cp-1)+'/'+(r.pts.length-1)+' · '+fmt(Math.max(0,r.t)));}

function showBtn(T,s){const k=s?'race:'+s.id:'';let b=R.btn;
  if(!b){if(!k)return;b=R.btn=document.createElement('button');b.type='button';b.id='yarisBtn';
    b.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 300px);min-height:54px;padding:0 22px;border:0;border-radius:6px;background:#a16207;color:#fff;font:inherit;font-weight:900;letter-spacing:.04em;cursor:pointer;touch-action:manipulation;z-index:6;pointer-events:auto';
    b.addEventListener('click',e=>{e.stopPropagation();const T2=window.TT;if(T2&&R.near)start(T2,R.near);});document.body.appendChild(b);}
  if(k===R.btnK)return;R.btnK=k;b.hidden=!k;if(k)b.textContent='YARIŞA GİR · '+FEE+' ₺'+(document.body.classList.contains('touch')?'':' (X)');}
addEventListener('keydown',e=>{if(e.code!=='KeyX'||e.repeat)return;const T=window.TT;if(!T||!R.near||R.run||!SUC.live(T))return;const a=document.activeElement;if(a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA'))return;start(T,R.near);});

SUC.mods.push({
  frame(T,simDt,dt,live){
    if(!live){if(R.run)stop(T);for(const s of R.spots.values())s.g.visible=false;R.near=null;showBtn(T,null);return;}
    const F=T.FOOT,c=T.car,px=F.on?F.pos.x:c.pos.x,pz=F.on?F.pos.z:c.pos.z;
    R.scan-=dt;if(R.scan<=0){R.scan=1.3;const want=spots(T,px,pz),ids=new Set(want.map(s=>s.id));
      for(const [id,s] of R.spots)if(!ids.has(id)){T.scene.remove(s.g);R.spots.delete(id);}
      for(const s of want)if(!R.spots.has(s.id)){s.g=buildSpot(T,s);R.spots.set(s.id,s);}}
    for(const s of R.spots.values())s.g.visible=true;
    if(R.run){if(simDt>0)tick(T,simDt);R.near=null;showBtn(T,null);return;}
    let near=null;if(!F.on&&!T.busy()&&!T.POL.wanted&&Math.abs(c.v)<4)for(const s of R.spots.values())if(Math.hypot(c.pos.x-s.x,c.pos.z-s.z)<9){near=s;break;}
    R.near=near;showBtn(T,near);},
  mini(T,x,P){x.save();x.textAlign='center';x.textBaseline='middle';
    for(const s of R.spots.values()){if(R.run)break;const [u,v]=P(s.x,s.z);if(u<0||u>300||v<0||v>300)continue;x.fillStyle='#111';x.strokeStyle='#facc15';x.lineWidth=2;x.fillRect(u-7,v-7,14,14);x.strokeRect(u-7,v-7,14,14);x.fillStyle='#facc15';x.font='900 10px system-ui,sans-serif';x.fillText('Y',u,v+1);}
    const r=R.run;if(r){x.strokeStyle='rgba(250,204,21,.85)';x.lineWidth=3;x.beginPath();const [a,b]=P(T.car.pos.x,T.car.pos.z);x.moveTo(a,b);for(let k=r.cp;k<r.pts.length;k++){const [u,v]=P(r.pts[k].x,r.pts[k].z);x.lineTo(u,v);}x.stroke();
      const p=rivalPos(r),[u,v]=P(p.x,p.z);x.fillStyle='#f97316';x.beginPath();x.arc(u,v,5,0,Math.PI*2);x.fill();}
    x.restore();}});
SUC.yaris=R;
})();
