/* Tepetaklak Rampa · Sürprizler (easter egg) ve gizli kodlar.
   Ayrı modül: oyunun içine yalnızca window.__tt üzerinden bağlanır, index.html'de tek satır <script> var.
   - Şehre dağılmış 12 kayıp altın külçe (toplanabilir, sayaç kayıtlı)
   - Gizli yerler: dev çay bardağı, nazar boncuğu, dondurmacı, mahallenin kedisi, Kapadokya balonları, uçan halı, "dünyanın sonu" tabelası
   - Gizli kodlar: klavyeden oyun sırasında yaz ya da "Diğer → Sürprizler" panelindeki kutuya gir
   Kayıt: localStorage "tepetaklak2.surpriz". Konumlar şehir ızgarasına göre hesaplanır, şehir değişince yeniden yerleşir. */
import * as THREE from 'three';

const KEY='tepetaklak2.surpriz';
const SAVE=(()=>{try{return Object.assign({s:[],e:[],c:['KAR']},JSON.parse(localStorage.getItem(KEY)||'{}'));}catch(_){return {s:[],e:[],c:['KAR']};}})();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(SAVE));}catch(_){}};
const TAU=Math.PI*2,V3=THREE.Vector3,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const norm=s=>s.toLocaleUpperCase('tr-TR').replace(/İ/g,'I').replace(/Ş/g,'S').replace(/Ğ/g,'G').replace(/Ü/g,'U').replace(/Ö/g,'O').replace(/Ç/g,'C').replace(/[^A-Z]/g,'');

function boot(){
  const T=window.__tt;if(!T||!T.bigMsg){setTimeout(boot,300);return;}
  const {scene,CITY,S}=T;
  const root=new THREE.Group();root.name='surpriz';scene.add(root);
  const msg=(t,s,ms=2600)=>{T.bigMsg(t,s,ms);try{T.sfx('chime');}catch(_){}};

  // ---------- materials & helpers ----------
  const std=(color,o={})=>new THREE.MeshStandardMaterial(Object.assign({color,roughness:.6,metalness:0},o));
  const phys=(color,o={})=>new THREE.MeshPhysicalMaterial(Object.assign({color,roughness:.1,metalness:0,clearcoat:1,clearcoatRoughness:.05},o));
  const mesh=(g,m,p,cast=true)=>{const x=new THREE.Mesh(g,m);if(p)x.position.set(p[0],p[1],p[2]);x.castShadow=cast;x.receiveShadow=true;return x;};
  const canvasTex=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;};
  const glowTex=canvasTex(128,128,(g,w)=>{const r=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,255,255,.55)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,w,w);});
  const glow=(color,size,op=.8)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color,transparent:true,opacity:op,depthWrite:false,blending:THREE.AdditiveBlending}));s.scale.set(size,size,1);return s;};
  const MAT={gold:std(0xf2b33d,{metalness:1,roughness:.22,emissive:0x5a3500,emissiveIntensity:.35}),sesame:std(0xf3e3b3,{roughness:.8}),
    white:std(0xf4f1ea,{roughness:.35}),steel:std(0xb7bcc4,{metalness:.9,roughness:.3}),dark:std(0x202328,{roughness:.8}),wood:std(0x7a4b2a,{roughness:.85})};

  // ---------- city placement ----------
  const B=CITY.B,HW=CITY.HW;
  const hwyNear=(i,j)=>CITY.isHwy(i,j)||CITY.isHwy(i,j-1)||CITY.isHwy(i-1,j);
  const roadOK=(i,j,v)=>{if(CITY.closedE(i,j,v)||hwyNear(i,j))return false;const x=v?CITY.nx(i):CITY.nx(i)+B/2,z=v?CITY.nz(j)+B/2:CITY.nz(j);return !CITY.waterAt(x,z,-3);};
  const skipped=(i,j)=>{try{return CITY.skip&&CITY.skip(i,j);}catch(_){return false;}};
  const parkOK=(i,j)=>!USED.has(i+','+j)&&!skipped(i,j)&&CITY.isPark(i,j)&&!hwyNear(i,j)&&!CITY.isRamp(i,j)&&!CITY.waterAt(CITY.nx(i)+B/2,CITY.nz(j)+B/2,-20);
  // nearest valid cell in a growing square around the wanted cell
  function findCell(i0,j0,ok,maxR=6){for(let r=0;r<=maxR;r++)for(let di=-r;di<=r;di++)for(let dj=-r;dj<=r;dj++){if(Math.max(Math.abs(di),Math.abs(dj))!==r)continue;if(ok(i0+di,j0+dj))return [i0+di,j0+dj];}return null;}

  // ---------- 1) kayıp altın külçeler (kuyumcu soygunundan şehre saçılmış) ----------
  const SIMIT_AT=[[1,3,0],[-2,2,1],[3,1,0],[2,5,1],[-4,4,0],[5,3,1],[-1,-1,0],[6,0,1],[-5,1,1],[4,7,0],[-3,8,1],[8,4,0]];
  // külçe: üstü dar kesik piramit, üstünde damga
  const ingot=new THREE.BoxGeometry(1.3,.42,.62,1,1,1);{const a=ingot.attributes.position;for(let k=0;k<a.count;k++)if(a.getY(k)>0){a.setX(k,a.getX(k)*.8);a.setZ(k,a.getZ(k)*.72);}ingot.computeVertexNormals();}
  const stamp=canvasTex(256,128,(c,w,h)=>{c.fillStyle='#e9ad3a';c.fillRect(0,0,w,h);c.strokeStyle='#9c6a12';c.lineWidth=6;c.strokeRect(10,10,w-20,h-20);c.fillStyle='#8a5a0c';c.textAlign='center';c.font='bold 40px Arial,sans-serif';c.fillText('FINE GOLD',w/2,58);c.font='bold 34px Arial,sans-serif';c.fillText('999.9  1 kg',w/2,100);});
  const stampM=new THREE.MeshStandardMaterial({map:stamp,metalness:1,roughness:.28,emissive:0x5a3500,emissiveIntensity:.25});
  const simits=SIMIT_AT.map((a,k)=>{const g=new THREE.Group();const ring=new THREE.Group();g.add(ring);
    for(const [x,y,z,r] of [[-.36,0,0,0],[.36,0,0,0],[0,.42,0,.08]]){const b=mesh(ingot,MAT.gold,[x,y,z]);b.rotation.y=r;ring.add(b);const st=mesh(new THREE.PlaneGeometry(.9,.36),stampM,[x,y+.215,z],false);st.rotation.x=-Math.PI/2;st.rotation.z=r;ring.add(st);}
    ring.rotation.z=.25;const gl=glow(0xffc65a,3.2,.55);g.add(gl);
    const shadow=new THREE.Mesh(new THREE.CircleGeometry(1.2,24),new THREE.MeshBasicMaterial({map:glowTex,color:0xffb000,transparent:true,opacity:.35,depthWrite:false,blending:THREE.AdditiveBlending}));shadow.rotation.x=-Math.PI/2;shadow.position.y=-1.35;g.add(shadow);
    g.userData={id:'s'+k,ring,want:a,on:!SAVE.s.includes('s'+k)};g.visible=false;root.add(g);return g;});

  // ---------- 2) dev çay bardağı ----------
  function buildTea(){const g=new THREE.Group();
    const prof=[[0,.35],[1.25,.35],[1.48,.7],[1.6,1.6],[1.42,2.7],[1.15,3.5],[1.2,4.4],[1.45,5.6],[1.7,6.9],[1.74,7.0]].map(p=>new THREE.Vector2(p[0],p[1]));
    const glass=new THREE.Mesh(new THREE.LatheGeometry(prof,64),phys(0xffffff,{transparent:true,opacity:.16,roughness:.02,side:THREE.DoubleSide,depthWrite:false,envMapIntensity:1.6}));glass.renderOrder=3;g.add(glass);
    const tp=prof.slice(0,8).map(p=>new THREE.Vector2(Math.max(0,p.x*.93),p.y+.05));tp.push(new THREE.Vector2(0,tp[tp.length-1].y));
    const tea=new THREE.Mesh(new THREE.LatheGeometry(tp,64),std(0x5e1203,{roughness:.25,metalness:0,envMapIntensity:.4}));tea.renderOrder=2;g.add(tea);
    const top=new THREE.Mesh(new THREE.CircleGeometry(1.08,48),phys(0x6e1607,{roughness:.02}));top.rotation.x=-Math.PI/2;top.position.y=4.45;g.add(top);
    const sauc=[[0,0],[2.6,0],[3.3,.22],[3.45,.38],[3.3,.4],[2.4,.24],[0,.24]].map(p=>new THREE.Vector2(p[0],p[1]));g.add(mesh(new THREE.LatheGeometry(sauc,64),phys(0xf5f2ec,{roughness:.15})));
    const rim=new THREE.Mesh(new THREE.TorusGeometry(3.38,.05,8,80),std(0xb3121c,{roughness:.4}));rim.rotation.x=Math.PI/2;rim.position.y=.38;g.add(rim);
    const spoon=new THREE.Group();spoon.add(mesh(new THREE.CylinderGeometry(.06,.06,7.4,10),MAT.steel,[0,3.7,0]));const bowl=mesh(new THREE.SphereGeometry(.38,16,10),MAT.steel,[0,7.5,0]);bowl.scale.set(1,.3,1.5);spoon.add(bowl);
    spoon.position.set(.8,.4,.4);spoon.rotation.set(.05,0,-.17);g.add(spoon);
    for(const [x,z] of [[2.6,1],[2.3,-1.5]]){const c=mesh(new THREE.BoxGeometry(.55,.55,.55),std(0xffffff,{roughness:.95}),[x,.68,z]);c.rotation.y=x;g.add(c);}
    const steam=[];for(let n=0;n<7;n++){const s=glow(0xffffff,2,.0);s.material.blending=THREE.NormalBlending;g.add(s);steam.push(s);}
    g.userData.tick=(t)=>{steam.forEach((s,n)=>{const k=(t*.25+n/7)%1;s.position.set(Math.sin(t*.7+n)*.5*k,7.3+k*5,Math.cos(t*.5+n*2)*.4*k);s.scale.setScalar(1.5+k*3.5);s.material.opacity=.35*Math.sin(k*Math.PI);});};
    return g;}

  // ---------- 3) nazar boncuğu ----------
  function buildNazar(){const g=new THREE.Group(),bead=new THREE.Group();
    const layers=[[4,.7,0x0b3d91],[2.75,.76,0xf6f6f2],[2.05,.82,0x3da5e0],[1.05,.88,0x0a0a0c]];
    layers.forEach(([r,d,c],n)=>{if(!n){const m=mesh(new THREE.CylinderGeometry(r,r,d,64),phys(c,{roughness:.06,clearcoat:1,envMapIntensity:1.3}));m.rotation.x=Math.PI/2;bead.add(m);return;}
      for(const sd of [1,-1]){const m=new THREE.Mesh(new THREE.CircleGeometry(r,64),phys(c,{roughness:.06,clearcoat:1,envMapIntensity:1.3,polygonOffset:true,polygonOffsetFactor:-n,polygonOffsetUnits:-n*4}));m.position.z=sd*(.36+n*.02);if(sd<0)m.rotation.y=Math.PI;bead.add(m);}});
    const edge=new THREE.Mesh(new THREE.TorusGeometry(4,.35,16,80),phys(0x0b3d91,{roughness:.06}));bead.add(edge);
    const hole=mesh(new THREE.TorusGeometry(.45,.16,10,24),MAT.steel,[0,4.35,0]);hole.rotation.y=Math.PI/2;bead.add(hole);
    bead.position.y=6.2;g.add(bead);
    g.add(mesh(new THREE.CylinderGeometry(1.6,2,1.1,8),std(0xd8d2c4,{roughness:.9}),[0,.55,0]));
    g.add(mesh(new THREE.CylinderGeometry(.18,.18,1.2,10),MAT.steel,[0,1.6,0]));
    const halo=glow(0x5fb8ff,12,.0);halo.position.y=6.2;g.add(halo);
    g.userData.tick=(t,near)=>{bead.rotation.y=t*.35;bead.position.y=6.2+Math.sin(t*1.3)*.25;halo.material.opacity=clamp(halo.material.opacity+((near?.5:.12)-halo.material.opacity)*.05,0,1);};
    return g;}

  // ---------- 4) dondurmacı ----------
  function buildIce(){const g=new THREE.Group();
    const aw=canvasTex(256,64,(c,w,h)=>{for(let x=0;x<w;x+=32){c.fillStyle=(x/32)%2?'#f5efe4':'#c8102e';c.fillRect(x,0,32,h);}c.fillStyle='rgba(0,0,0,.15)';c.fillRect(0,h-8,w,8);});
    const cart=new THREE.Group();cart.add(mesh(new THREE.BoxGeometry(3,1.1,1.6),std(0xe9e1d2,{roughness:.5}),[0,1.05,0]));
    cart.add(mesh(new THREE.BoxGeometry(3.05,.12,1.65),MAT.steel,[0,1.66,0]));
    for(const x of [-.9,0,.9]){const lid=mesh(new THREE.CylinderGeometry(.34,.34,.14,24),MAT.steel,[x,1.78,0]);cart.add(lid);}
    for(const [x,z] of [[-1.1,.85],[1.1,.85],[-1.1,-.85],[1.1,-.85]]){const w=mesh(new THREE.CylinderGeometry(.32,.32,.12,20),MAT.dark,[x,.32,z]);w.rotation.x=Math.PI/2;cart.add(w);}
    for(const x of [-1.4,1.4])cart.add(mesh(new THREE.CylinderGeometry(.04,.04,2.1,8),MAT.steel,[x,2.7,-.7]));
    const roof=mesh(new THREE.BoxGeometry(3.4,.08,2.2),new THREE.MeshStandardMaterial({map:aw,roughness:.7}),[0,3.75,-.2]);roof.rotation.x=-.1;cart.add(roof);
    const sign=mesh(new THREE.PlaneGeometry(2.6,.55),new THREE.MeshBasicMaterial({map:canvasTex(512,110,(c,w,h)=>{c.fillStyle='#7a0f1e';c.fillRect(0,0,w,h);c.fillStyle='#f6d36b';c.font='bold 64px Georgia,serif';c.textAlign='center';c.textBaseline='middle';c.fillText('DOVME DONDURMA',w/2,h/2+3);})}),[0,1.05,.81],false);cart.add(sign);
    g.add(cart);
    // satıcı: yelek, fes, uzun kepçe
    const man=new THREE.Group();const skin=std(0xd9a476,{roughness:.7});
    for(const s of [-.14,.14])man.add(mesh(new THREE.CylinderGeometry(.11,.1,.9,10),std(0x23252b),[s,.45,0]));
    man.add(mesh(new THREE.CylinderGeometry(.27,.24,.8,14),std(0xf3f0ea),[0,1.3,0]));
    const vest=mesh(new THREE.CylinderGeometry(.29,.26,.62,14,1,true),std(0x8b1020,{roughness:.55}),[0,1.38,0]);man.add(vest);
    man.add(mesh(new THREE.SphereGeometry(.2,20,14),skin,[0,1.92,0]));
    man.add(mesh(new THREE.BoxGeometry(.22,.05,.03),std(0x2a1a12),[0,1.86,.18]));
    const fez=mesh(new THREE.CylinderGeometry(.13,.17,.26,18),std(0xa3121e,{roughness:.6}),[0,2.17,0]);man.add(fez);man.add(mesh(new THREE.SphereGeometry(.035,8,6),std(0x111111),[.1,2.1,.08]));
    const arm=new THREE.Group();arm.position.set(.3,1.6,0);man.add(arm);arm.add(mesh(new THREE.CylinderGeometry(.07,.06,.55,8),std(0xf3f0ea),[0,-.2,0]));
    const rod=new THREE.Group();rod.position.set(0,-.45,0);arm.add(rod);rod.add(mesh(new THREE.CylinderGeometry(.025,.025,2.4,8),MAT.steel,[0,1.1,0]));
    const cone=new THREE.Group();cone.position.y=2.35;rod.add(cone);
    const coneTex=canvasTex(64,64,(c,w)=>{c.fillStyle='#c98b3f';c.fillRect(0,0,w,w);c.strokeStyle='#9a6326';c.lineWidth=3;for(let k=-w;k<w*2;k+=10){c.beginPath();c.moveTo(k,0);c.lineTo(k+w,w);c.stroke();c.beginPath();c.moveTo(k,w);c.lineTo(k+w,0);c.stroke();}});
    const cn=mesh(new THREE.ConeGeometry(.16,.5,16),new THREE.MeshStandardMaterial({map:coneTex,roughness:.8}),[0,-.05,0]);cn.rotation.x=Math.PI;cone.add(cn);
    cone.add(mesh(new THREE.SphereGeometry(.19,16,12),std(0xfbf6ea,{roughness:.9}),[0,.28,0]));cone.add(mesh(new THREE.SphereGeometry(.15,16,12),std(0xe8a3b8,{roughness:.9}),[0,.5,0]));
    man.position.set(.4,0,1.5);man.rotation.y=Math.PI;g.add(man);
    let swing=0,target=0,flip=0;
    g.userData.tick=(t,near,dt,pp)=>{const lp=man.worldToLocal(pp.clone());const ang=Math.atan2(lp.x,lp.z);
      man.rotation.y+=(((near<16?Math.PI+ang*.4:Math.PI)-man.rotation.y)*.05);
      if(near<12){flip-=dt;if(flip<=0){target=target>0?-.9:1.1;flip=.6+Math.random()*.7;}}else target=.5;
      swing+=(target-swing)*Math.min(1,dt*7);arm.rotation.x=-swing;arm.rotation.z=Math.sin(t*9)*.08*(near<12);cone.rotation.z=Math.sin(t*6)*.3*(near<12);};
    g.userData.cart=cart;return g;}

  // ---------- 5) mahallenin kedisi ----------
  function buildCat(){const g=new THREE.Group();
    const fur=canvasTex(128,64,(c,w,h)=>{c.fillStyle='#d98a3d';c.fillRect(0,0,w,h);c.fillStyle='#a85a1f';for(let x=4;x<w;x+=14){c.beginPath();c.moveTo(x,0);c.quadraticCurveTo(x+6,h/2,x-2,h);c.lineTo(x+5,h);c.quadraticCurveTo(x+12,h/2,x+6,0);c.fill();}});
    const fm=new THREE.MeshStandardMaterial({map:fur,roughness:.95}),cream=std(0xf1dcc0,{roughness:.95});
    const body=mesh(new THREE.SphereGeometry(.32,24,16),fm,[0,.26,0]);body.scale.set(1.45,.72,.95);g.add(body);
    const head=new THREE.Group();head.position.set(.42,.34,.08);g.add(head);
    head.add(mesh(new THREE.SphereGeometry(.17,20,14),fm));const muz=mesh(new THREE.SphereGeometry(.08,12,8),cream,[.13,-.05,0]);muz.scale.set(.8,.7,1.2);head.add(muz);
    for(const z of [-.09,.09]){const e=mesh(new THREE.ConeGeometry(.06,.13,4),fm,[0,.16,z]);e.rotation.x=z>0?.3:-.3;head.add(e);const ey=mesh(new THREE.SphereGeometry(.025,8,6),std(0x1d6b2a,{roughness:.2}),[.14,.04,z*.6]);ey.scale.y=.4;head.add(ey);}
    head.add(mesh(new THREE.SphereGeometry(.02,6,4),std(0xd46a7e),[.2,-.03,0]));
    const tail=mesh(new THREE.TorusGeometry(.3,.045,8,20,Math.PI*1.2),fm,[-.12,.06,.05]);tail.rotation.x=Math.PI/2;tail.rotation.z=1.4;g.add(tail);
    for(const z of [-.12,.12])g.add(mesh(new THREE.SphereGeometry(.07,10,8),cream,[.3,.05,z]));
    g.userData.tick=(t,near)=>{body.scale.y=.72+Math.sin(t*2.2)*.025;const up=near<10;head.rotation.z+=((up?.25:-.35)-head.rotation.z)*.05;head.rotation.y=up?Math.sin(t*1.5)*.4:0;tail.rotation.z=1.4+Math.sin(t*(up?5:1))*.25;};
    return g;}

  // ---------- 6) Kapadokya balonları ----------
  function buildBalloon(cols,seed){const g=new THREE.Group();
    const tex=canvasTex(512,256,(c,w,h)=>{const n=16;for(let k=0;k<n;k++){c.fillStyle=cols[k%cols.length];c.fillRect(k*w/n,0,w/n+1,h);}c.fillStyle='rgba(255,255,255,.18)';c.fillRect(0,h*.42,w,10);c.fillStyle='rgba(0,0,0,.12)';c.fillRect(0,h*.47,w,4);});
    const pts=[];for(let k=0;k<=24;k++){const a=k/24;const y=a<.55?a/.55*7:7+(a-.55)/.45*7.5;const r=a<.55?1.1+Math.sin(a/.55*Math.PI/2)*4.9:6*Math.cos((a-.55)/.45*Math.PI/2)+.01;pts.push(new THREE.Vector2(Math.max(.01,r),y));}
    const env=mesh(new THREE.LatheGeometry(pts,48),new THREE.MeshStandardMaterial({map:tex,roughness:.75,side:THREE.DoubleSide}),[0,3.2,0]);g.add(env);
    g.add(mesh(new THREE.BoxGeometry(1.4,1.05,1.4),std(0x8a6236,{roughness:1}),[0,.52,0]));
    const lines=[];for(let k=0;k<8;k++){const a=k/8*TAU;lines.push(Math.cos(a)*.65,1.05,Math.sin(a)*.65,Math.cos(a)*1.1,3.25,Math.sin(a)*1.1);}
    const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lines,3));g.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0x2a2018})));
    const fl=glow(0xffa040,1.6,.0);fl.position.y=2.2;g.add(fl);
    g.userData.tick=t=>{g.position.y=g.userData.y0+Math.sin(t*.2+seed)*4;g.rotation.y=t*.05+seed;fl.material.opacity=Math.max(0,Math.sin(t*1.3+seed*3))>.7?.9:0;};
    return g;}
  function buildBalloons(){const g=new THREE.Group();const sets=[['#d7263d','#f46036','#fbd23b'],['#1b998b','#f4e9cd','#2e294e'],['#ff7a00','#5a2a82','#ffffff'],['#2a9d8f','#e9c46a','#e76f51']];
    sets.forEach((c,k)=>{const b=buildBalloon(c,k*1.7);b.position.set(Math.cos(k*1.9)*28,0,Math.sin(k*1.9)*28);b.userData.y0=38+k*9;g.add(b);});
    g.userData.tick=(t)=>{for(const b of g.children)b.userData.tick(t);};return g;}

  // ---------- 7) uçan halı ----------
  function buildCarpet(){const g0=new THREE.Group(),g=new THREE.Group();g0.add(g);g0.userData=g.userData;
    const tex=canvasTex(256,384,(c,w,h)=>{c.fillStyle='#8e1b1b';c.fillRect(0,0,w,h);c.strokeStyle='#e8c46a';c.lineWidth=10;c.strokeRect(10,10,w-20,h-20);c.strokeStyle='#1f3b6e';c.lineWidth=6;c.strokeRect(26,26,w-52,h-52);
      c.fillStyle='#e8c46a';for(let y=0;y<3;y++){const cy=h*(.25+y*.25);c.beginPath();c.moveTo(w/2,cy-48);c.lineTo(w/2+48,cy);c.lineTo(w/2,cy+48);c.lineTo(w/2-48,cy);c.closePath();c.fill();c.fillStyle=y%2?'#e8c46a':'#1f3b6e';c.beginPath();c.moveTo(w/2,cy-22);c.lineTo(w/2+22,cy);c.lineTo(w/2,cy+22);c.lineTo(w/2-22,cy);c.fill();c.fillStyle='#e8c46a';}
      c.fillStyle='#f2efe6';for(let x=40;x<w-30;x+=26)for(const y of [40,h-48]){c.beginPath();c.moveTo(x,y);c.lineTo(x+8,y+8);c.lineTo(x,y+16);c.lineTo(x-8,y+8);c.fill();}});
    const geo=new THREE.PlaneGeometry(3.2,4.8,12,18);geo.rotateX(-Math.PI/2);const base=geo.attributes.position.array.slice();
    const rug=mesh(geo,new THREE.MeshStandardMaterial({map:tex,roughness:.9,side:THREE.DoubleSide}));g.add(rug);
    g.userData.tick=(t)=>{const p=geo.attributes.position.array;for(let k=0;k<p.length;k+=3){const x=base[k],z=base[k+2];p[k+1]=Math.sin(z*1.4-t*4)*.18+Math.sin(x*1.1+t*2)*.06;}geo.attributes.position.needsUpdate=true;geo.computeVertexNormals();
      const a=t*.18;g.position.set(Math.cos(a)*34,30+Math.sin(t*.5)*3,Math.sin(a)*34);g.rotation.set(Math.sin(t*.7)*.08,-a,Math.sin(t*.5)*.12);};
    g0.userData.rug=g;return g0;}

  // ---------- 8) "dünyanın sonu" tabelası ----------
  function buildEnd(){const g=new THREE.Group();
    const board=canvasTex(1024,256,(c,w,h)=>{c.fillStyle='#0f5a37';c.fillRect(0,0,w,h);c.strokeStyle='#fff';c.lineWidth=8;c.strokeRect(12,12,w-24,h-24);c.fillStyle='#fff';c.textAlign='center';
      c.font='bold 92px "Segoe UI",Arial,sans-serif';c.fillText('DÜNYANIN SONU  0 km',w/2,118);c.font='54px "Segoe UI",Arial,sans-serif';c.fillText('Kaçış yok. Yol devam ediyor.',w/2,200);});
    for(const z of [-(HW+.6),HW+.6])g.add(mesh(new THREE.CylinderGeometry(.22,.26,7.2,12),MAT.steel,[0,3.6,z]));
    g.add(mesh(new THREE.BoxGeometry(.3,.4,2*HW+1.6),MAT.steel,[0,7,0]));
    const b=mesh(new THREE.PlaneGeometry(10,2.5),new THREE.MeshStandardMaterial({map:board,roughness:.5,side:THREE.DoubleSide}),[-.2,5.8,0]);b.rotation.y=-Math.PI/2;g.add(b);
    return g;}

  // ---------- landmark list ----------
  const L=[
    {id:'cay',name:'Dev çay bardağı',hint:'Gece vardiyasının uğrak yeri: bir parkta kocaman bir çay bardağı.',where:[3,2],park:true,build:buildTea,r:3.6,box:3.3,code:'ZIPZIP',
      hit(){T.car.tank=100;T.car.battery=100;msg('ÇAY MOLASI','Çaycı ocağında demli bir çay. Depo ve pil doldu, yola devam.',3200);}},
    {id:'nazar',name:'Nazar boncuğu',hint:'Aranıyorsan bir parkta seni koruyan dev, mavi bir göz var.',where:[-3,5],park:true,build:buildNazar,r:4.5,box:2.4,code:'NAZAR',
      hit(){const w=T.POL.wanted;T.polClear();aura(18);msg('NAZAR DEĞMESİN',w?'Aranma kaydın silindi. Polis izini kaybetti.':'Kötü şans uzak dursun.',3200);}},
    {id:'dondurma',name:'Dondurmacı',hint:'Dondurmayı uzatıyor ama vermiyor... Üç kere uğra.',where:[5,5],park:true,build:buildIce,r:5,box:2.2,code:'DEVARABA',
      hit(){const n=(SAVE.ice=(SAVE.ice||0)+1);save();if(n===1){msg('KANDIRILDIN','Dondurmacı külahı son anda geri çekti!',2800);return false;}if(n===2){msg('YİNE Mİ?','Külah havada döndü, elin boş kaldı. Bir daha dene!',2800);return false;}
        msg('SONUNDA','Dondurmacı pes etti. Bu şehirde ilk kez biri sana bir şey verdi.',3200);return true;}},
    {id:'kedi',name:'Mahallenin kedisi',hint:'Başladığın sokakta biri her şeyi görüyor ama kimseye söylemiyor.',road:[0,3,0,26,HW+2.2],build:buildCat,r:3,code:'KEDI',
      hit(){msg('MİYAV','Mahallenin kedisi seni tanıdı. Sokağın kodunu fısıldadı.',3000);}},
    {id:'balon',name:'Kapadokya balonları',hint:'Gökyüzüne bak. Renkli balonlar bir parkın üstünde süzülüyor.',where:[7,-1],park:true,build:buildBalloons,r:55,flat:true,code:'BALON',
      hit(){msg('BALONLAR','Peri bacalarından kaçıp gelmişler. Yukarıdan şehir sakin görünüyor.',3000);}},
    {id:'hali',name:'Uçan halı',hint:'Şehrin batısında gökyüzünde bir halı dönüp duruyor.',where:[-6,1],park:true,build:buildCarpet,r:45,flat:true,code:'GOKKUSAGI',
      hit(){msg('UÇAN HALI','Kimse inanmayacak ama gördün. Halı şehrin üstünde dönüyor.',3000);}},
    {id:'son',name:'Dünyanın sonu',hint:'Başlangıç caddesinden doğuya, hep dümdüz git.',road:[12,3,0,0,0],build:buildEnd,r:9,code:'KUTLAMA',
      hit(){msg('DÜNYANIN SONU','Kaçacak yer arıyorsan, burası değil. Yol hiç bitmiyor.',3400);}},
  ];
  for(const l of L){l.g=l.build();l.g.visible=false;root.add(l.g);l.pos=new V3();l.near=1e9;l.in=false;}

  // ---------- layout: recompute when the city seed changes ----------
  const USED=new Set();
  function layout(){USED.clear();
    for(const s of simits){const [i0,j0,v0]=s.userData.want;let c=null;
      for(let r=0;r<=4&&!c;r++)for(let di=-r;di<=r&&!c;di++)for(let dj=-r;dj<=r&&!c;dj++)for(const v of [v0,1-v0])if(!c&&Math.max(Math.abs(di),Math.abs(dj))===r&&roadOK(i0+di,j0+dj,v))c=[i0+di,j0+dj,v];
      if(!c)c=[i0,j0,v0];const [i,j,v]=c,lane=((i*7+j*3)&1?1:-1)*3.4;
      s.position.set(v?CITY.nx(i)+lane:CITY.nx(i)+B/2+(i%3)*6,1.45,v?CITY.nz(j)+B/2+(j%3)*6:CITY.nz(j)+lane);}
    for(const l of L){if(l.road){const [i,j,v,o,side]=l.road;l.pos.set(v?CITY.nx(i)+side:CITY.nx(i)+(o||B/2),0,v?CITY.nz(j)+(o||B/2):CITY.nz(j)+side);}
      else{const c=findCell(l.where[0],l.where[1],parkOK,7)||l.where;USED.add(c[0]+','+c[1]);l.pos.set(CITY.nx(c[0])+B/2,0,CITY.nz(c[1])+B/2);}
      l.g.position.copy(l.pos);}
    if(L[3])L[3].g.rotation.y=-.6;}
  // keep solid landmarks solid: add boxes after every city rebuild
  let lastBoxes=null;
  function pushBoxes(){if(CITY.boxes===lastBoxes)return;lastBoxes=CITY.boxes;layout();for(const l of L)if(l.box){const b=l.box,p=l.pos;CITY.boxes.push({x0:p.x-b,x1:p.x+b,z0:p.z-b,z1:p.z+b,h:9,srp:1});}clearTrees();}
  // park ağaçları anıtların üstüne binmesin: yakınındaki ağaçları gizle, çarpışma kutularını kaldır
  let TIM=null;const _m=new THREE.Matrix4(),_v=new V3(),ZERO=new THREE.Matrix4().makeScale(0,0,0);
  function clearTrees(){if(!TIM){TIM=[];scene.traverse(o=>{if(!o.isInstancedMesh)return;const pr=o.geometry.parameters||{};if((o.geometry.type==='CylinderGeometry'&&pr.radiusTop===.22&&pr.height===3)||(o.geometry.type==='IcosahedronGeometry'&&pr.radius===2.2))TIM.push(o);});}
    const spots=L.filter(l=>l.box).map(l=>[l.pos.x,l.pos.z,(l.box+10)**2]);
    const near=(x,z)=>spots.some(([sx,sz,r2])=>(x-sx)**2+(z-sz)**2<r2);
    for(const im of TIM){let ch=false;for(let n=0;n<im.count;n++){im.getMatrixAt(n,_m);_v.setFromMatrixPosition(_m);if(near(_v.x,_v.z)){im.setMatrixAt(n,ZERO);ch=true;}}if(ch)im.instanceMatrix.needsUpdate=true;}
    const B2=CITY.boxes;for(let k=B2.length-1;k>=0;k--){const b=B2[k];if(b.h===3&&Math.abs(b.x1-b.x0-1)<.01&&near((b.x0+b.x1)/2,(b.z0+b.z1)/2))B2.splice(k,1);}}

  // ---------- effects for codes ----------
  const FX={rainbow:false,big:0,cat:null,snow:null,arrowT:0,auraT:0,paint:null};
  function aura(sec){FX.auraT=sec;}
  const auraS=glow(0x4aa8ff,7,0);root.add(auraS);
  // fireworks / balloons share one particle pool
  const PN=2400,pGeo=new THREE.BufferGeometry(),pPos=new Float32Array(PN*3),pCol=new Float32Array(PN*3),pVel=new Float32Array(PN*3),pLife=new Float32Array(PN);
  pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));pGeo.setAttribute('color',new THREE.BufferAttribute(pCol,3));
  const pts=new THREE.Points(pGeo,new THREE.PointsMaterial({size:.55,map:glowTex,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));pts.frustumCulled=false;root.add(pts);
  for(let k=0;k<PN;k++)pPos[k*3+1]=-999;
  let pI=0;const emit=(x,y,z,vx,vy,vz,c,life)=>{const k=pI++%PN;pPos[k*3]=x;pPos[k*3+1]=y;pPos[k*3+2]=z;pVel[k*3]=vx;pVel[k*3+1]=vy;pVel[k*3+2]=vz;pCol[k*3]=c.r;pCol[k*3+1]=c.g;pCol[k*3+2]=c.b;pLife[k]=life;};
  const rockets=[];const col=new THREE.Color();
  function fireworks(p){for(let n=0;n<7;n++)rockets.push({x:p.x+(Math.random()-.5)*30,y:p.y+1,z:p.z+(Math.random()-.5)*30,vy:26+Math.random()*8,t:-n*.45,h:Math.random()});}
  const toys=[];
  function toyBalloons(p){const cs=[0xe63946,0xf4a261,0x2a9d8f,0x457b9d,0xffd166,0x9b5de5,0xffffff];
    for(let n=0;n<14;n++){const g=new THREE.Group(),c=cs[n%cs.length];const b=mesh(new THREE.SphereGeometry(.45,20,14),phys(c,{roughness:.25}),null,false);b.scale.y=1.2;g.add(b);
      const lg=new THREE.BufferGeometry().setFromPoints([new V3(0,-.55,0),new V3(0,-2.2,0)]);g.add(new THREE.Line(lg,new THREE.LineBasicMaterial({color:0xdddddd})));
      g.position.set(p.x+(Math.random()-.5)*4,p.y+1.5+Math.random(),p.z+(Math.random()-.5)*4);g.userData={vy:1.8+Math.random()*1.5,ph:Math.random()*TAU,t:0};root.add(g);toys.push(g);}}
  function snowOn(on){if(!on){if(FX.snow){root.remove(FX.snow);FX.snow.geometry.dispose();FX.snow=null;}return;}
    const n=3000,a=new Float32Array(n*3);for(let k=0;k<n;k++){a[k*3]=(Math.random()-.5)*70;a[k*3+1]=Math.random()*40;a[k*3+2]=(Math.random()-.5)*70;}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));
    FX.snow=new THREE.Points(g,new THREE.PointsMaterial({size:.5,map:glowTex,color:0xffffff,transparent:true,opacity:1,depthWrite:false}));FX.snow.frustumCulled=false;root.add(FX.snow);}
  function setCat(on){if(FX.cat){FX.cat.parent&&FX.cat.parent.remove(FX.cat);FX.cat=null;}if(!on)return;
    const C=T.CAR,c=buildCat();const q=C.g.quaternion.clone(),p=C.g.position.clone(),s=C.g.scale.clone();C.g.quaternion.identity();C.g.position.set(0,0,0);C.g.scale.set(1,1,1);C.g.updateMatrixWorld(true);
    const bb=new THREE.Box3(),tb=new THREE.Box3();C.g.traverseVisible(o=>{if(o.isMesh&&!o.isSprite&&o!==c&&o.geometry){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();tb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);if(tb.max.y-tb.min.y<3)bb.union(tb);}});C.g.quaternion.copy(q);C.g.position.copy(p);C.g.scale.copy(s);
    c.position.set(-.2,bb.max.y-.04,0);c.rotation.y=Math.PI;c.scale.setScalar(1.15);C.g.add(c);FX.cat={g:c,car:C};}
  function scaleCar(k){FX.big=k;}

  // ---------- codes ----------
  const CODES={
    KAR:{d:'Kar yağdırır (aç/kapa).',run(){const on=!FX.snow;snowOn(on);return on?'Kar yağıyor':'Kar durdu';}},
    ZIPZIP:{d:'Arabayı havaya zıplatır.',car:true,run(){const c=T.car;if(c.state!=='free')return 'Önce yere in';c.state='freeAir';c.airT=0;c.vel.y=17;c.pos.y+=.05;c.w.set(0,0,0);c.rot.set(0,0,0);return 'Hoop!';}},
    NAZAR:{d:'Aranma seviyesini sıfırlar.',run(){T.polClear();aura(10);return 'Nazar değmesin, polis seni unuttu';}},
    KEDI:{d:'Kedi arabanın tavanına biner (aç/kapa).',car:true,run(){const on=!FX.cat;setCat(on);return on?'Kedi tavana kuruldu':'Kedi indi';}},
    DEVARABA:{d:'Araba dev olur (yalnızca görünüş).',run(){scaleCar(FX.big===1.7?0:1.7);return FX.big?'Dev araba!':'Normal boy';}},
    MINIK:{d:'Araba minicik olur (yalnızca görünüş).',run(){scaleCar(FX.big===.55?0:.55);return FX.big?'Minik araba!':'Normal boy';}},
    GOKKUSAGI:{d:'Boya gökkuşağı gibi renk değiştirir (aç/kapa).',run(){FX.rainbow=!FX.rainbow;if(!FX.rainbow&&FX.paint!=null){T.CAR.paint.color.setHex(FX.paint);FX.paint=null;}return FX.rainbow?'Gökkuşağı boya':'Boya eski haline döndü';}},
    BALON:{d:'Arabadan renkli balonlar uçar.',run(){toyBalloons(pp());return 'Balonlar uçtu';}},
    KUTLAMA:{d:'Havai fişek gösterisi.',run(){fireworks(pp());return 'Kutlama başladı';}},
    DEDEKTOR:{d:'60 saniye boyunca en yakın altın külçeyi gösterir.',run(){FX.arrowT=60;return 'Altın dedektörü açık';}},
    ALTIN:{d:'Araba altın kaplama olur.',run(){if(FX.paint==null)FX.paint=T.CAR.paint.color.getHex();FX.rainbow=false;T.CAR.paint.color.setHex(0xd4a017);return 'Altın kaplama';}},
  };
  function tryCode(raw,fromPanel){const k=norm(raw);const c=CODES[k];if(!c)return null;
    if(!inPlay())return 'Kodlar serbest sürüşte çalışır';if(c.car&&T.FOOT.on)return 'Önce arabaya bin';
    const r=c.run();if(!SAVE.c.includes(k)){SAVE.c.push(k);save();}T.pop('KOD: '+k+' · '+r,'gold');try{T.sfx('chime');}catch(_){}if(fromPanel)panelDraw();return r;}
  let buf='';
  addEventListener('keydown',e=>{const t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.isContentEditable))return;if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(!/^[a-zA-ZçğıöşüÇĞİÖŞÜ]$/.test(e.key))return;buf=(buf+norm(e.key==='i'?'I':e.key)).slice(-12);
    for(const k in CODES)if(buf.endsWith(k)){buf='';tryCode(k);break;}},true);

  // ---------- panel (Diğer → Sürprizler) ----------
  const css=document.createElement('style');css.textContent=`
#srp{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:16;width:min(520px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;padding:18px;background:rgba(13,15,20,.95);border:1px solid var(--line);border-radius:6px;font-family:var(--font-u)}
#srp h2{margin:0 0 4px;font-family:var(--font-d);font-size:26px;letter-spacing:.04em;text-transform:uppercase}
#srp h3{margin:16px 0 8px;font-size:13px;letter-spacing:.1em;text-transform:uppercase;color:var(--dim)}
#srp .bar{height:8px;border-radius:4px;background:rgba(255,255,255,.08);overflow:hidden}#srp .bar i{display:block;height:100%;background:var(--amber)}
#srp ul{list-style:none;margin:0;padding:0;display:grid;gap:6px}#srp li{padding:9px 12px;border:1px solid var(--line);border-radius:4px;font-size:14px;line-height:1.35}
#srp li b{display:block}#srp li.no{color:var(--dim)}#srp li small{color:var(--dim)}
#srp .codes li{display:flex;justify-content:space-between;gap:10px}#srp .codes code{font-weight:700;color:var(--amber);letter-spacing:.06em}
#srp form{display:flex;gap:8px;margin-top:8px}#srp input{flex:1;min-width:0;padding:10px 12px;border-radius:4px;border:1px solid var(--line);background:rgba(255,255,255,.06);color:var(--ink);font:inherit;font-size:16px;text-transform:uppercase;-webkit-user-select:text;user-select:text}
#srp button{min-height:44px;padding:0 16px;border:1px solid var(--line);border-radius:4px;background:rgba(255,255,255,.08);font-weight:700;letter-spacing:.06em;text-transform:uppercase;cursor:pointer}
#srp button.go{background:var(--red);border-color:var(--red)}#srp .msg{min-height:20px;margin-top:6px;font-size:13px;color:var(--amber)}#srp .x{width:100%;margin-top:14px;background:transparent}
#srpArrow{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 64px);transform:translateX(-50%);z-index:9;display:flex;align-items:center;gap:8px;padding:6px 12px;border-radius:4px;background:rgba(13,15,20,.8);border:1px solid var(--line);font-size:14px;font-weight:700;pointer-events:none}
#srpArrow svg{width:22px;height:22px;stroke:var(--amber);fill:none;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}`;
  document.head.appendChild(css);
  const P=document.createElement('div');P.id='srp';P.hidden=true;P.setAttribute('role','dialog');P.setAttribute('aria-label','Sürprizler');document.body.appendChild(P);
  const arrow=document.createElement('div');arrow.id='srpArrow';arrow.hidden=true;arrow.innerHTML='<svg viewBox="0 0 24 24"><path d="M12 20V4M5 11l7-7 7 7"/></svg><span></span>';document.body.appendChild(arrow);
  function panelDraw(){const ns=SAVE.s.length,ne=SAVE.e.length;
    P.innerHTML=`<h2>Sürprizler</h2><div class="bar"><i style="width:${Math.round((ns+ne)/(simits.length+L.length)*100)}%"></i></div>
<h3>Kayıp altın ${ns} / ${simits.length}</h3><ul><li class="${ns>=simits.length?'':'no'}">${ns>=simits.length?'<b>Hepsini buldun!</b>ALTIN kodu açıldı.':'Kuyumcular çarşısı soygununda kaçanların düşürdüğü 12 külçe şehrin yollarında. 6 tanesinde bir kod, 12 tanesinde altın kaplama ve ödül.'}</li></ul>
<h3>Gizli yerler ${ne} / ${L.length}</h3><ul>${L.map(l=>SAVE.e.includes(l.id)?`<li><b>${l.name}</b><small>Bulundu · kod: ${l.code}</small></li>`:`<li class="no"><b>???</b>${l.hint}</li>`).join('')}</ul>
<h3>Gizli kodlar</h3><ul class="codes">${SAVE.c.map(k=>CODES[k]?`<li><span>${CODES[k].d}</span><code>${k}</code></li>`:'').join('')}</ul>
<form><input id="srpIn" placeholder="Kodu yaz" autocomplete="off" spellcheck="false" autocapitalize="characters" aria-label="Gizli kod"><button class="go" type="submit">Gir</button></form><div class="msg" id="srpMsg">Oyunda klavyeden de yazabilirsin.</div>
<button type="button" class="x">Kapat</button>`;
    P.querySelector('form').addEventListener('submit',e=>{e.preventDefault();const v=P.querySelector('#srpIn').value;const r=tryCode(v,true);const m=P.querySelector('#srpMsg');if(m)m.textContent=r?'Kod çalıştı: '+r:'Böyle bir kod yok. Sürprizleri buldukça yenileri açılır.';});
    P.querySelector('.x').addEventListener('click',()=>{P.hidden=true;});}
  function panelOpen(){panelDraw();P.hidden=false;const tm=document.getElementById('tmenu');if(tm)tm.hidden=true;}
  {const tm=document.getElementById('tmenu');if(tm){const b=document.createElement('button');b.type='button';b.id='bSrp';b.textContent='Sürprizler';b.addEventListener('click',panelOpen);tm.insertBefore(b,tm.querySelector('.x'));}}
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!P.hidden){P.hidden=true;e.stopPropagation();}},true);

  // ---------- per-frame ----------
  const inPlay=()=>S.mode==='serbest'&&!S.menuDemo&&S.ui==='play'&&S.phase!=='replay'&&!document.body.classList.contains('inside');
  const _p=new V3();const pp=()=>T.FOOT.on?_p.copy(T.FOOT.pos):_p.copy(T.car.pos);
  let last=performance.now(),tt=0,wasPlay=false;
  function found(l){if(SAVE.e.includes(l.id))return;SAVE.e.push(l.id);if(!SAVE.c.includes(l.code))SAVE.c.push(l.code);save();
    setTimeout(()=>T.pop('Yeni kod: '+l.code+' · Diğer → Sürprizler','gold'),1500);}
  function grab(s){s.userData.on=false;SAVE.s.push(s.userData.id);save();const n=SAVE.s.length;
    for(let k=0;k<40;k++){col.setHSL(.11,1,.5+Math.random()*.3);emit(s.position.x,s.position.y,s.position.z,(Math.random()-.5)*8,Math.random()*7,(Math.random()-.5)*8,col,1+Math.random());}
    if(n===6&&!SAVE.c.includes('DEDEKTOR')){SAVE.c.push('DEDEKTOR');save();msg('ALTIN 6/12','Ganimetin yarısı sende. Yeni kod: DEDEKTOR',3400);}
    else if(n>=simits.length){if(!SAVE.c.includes('ALTIN')){SAVE.c.push('ALTIN');save();}if(!SAVE.paid){SAVE.paid=1;save();if(S.cargo){T.CAREER.money+=5000;T.saveCareer();}else S.score+=5000;}
      msg('12 KÜLÇE','Soygunun bütün altını sende! '+(S.cargo?'+5.000 ₺':'+5.000 puan')+' ve ALTIN kodu',4200);fireworks(pp());}
    else msg('ALTIN KÜLÇE '+n+'/'+simits.length,'Kuyumcu soygunundan kalan bir külçe daha.',2000);}
  function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;tt+=dt;
    const play=inPlay();root.visible=play;if(!play){if(wasPlay){arrow.hidden=true;}wasPlay=false;if(FX.cat)FX.cat.g.visible=false;return;}wasPlay=true;
    pushBoxes();
    const p=pp(),C=T.CAR;
    // simits
    let best=null,bd=1e9;
    for(const s of simits){if(!s.userData.on){s.visible=false;continue;}const d=Math.hypot(s.position.x-p.x,s.position.z-p.z);s.visible=d<260;
      if(s.visible){s.userData.ring.rotation.y=tt*1.6;s.position.y=1.45+Math.sin(tt*2+s.position.x)*.15;}
      if(d<bd){bd=d;best=s;}if(d<3.2&&Math.abs(p.y-s.position.y)<4)grab(s);}
    // landmarks
    for(const l of L){const d=l.flat?Math.hypot(l.pos.x-p.x,l.pos.z-p.z):Math.hypot(l.pos.x-p.x,l.pos.z-p.z)-(l.box||0);l.near=d;l.g.visible=d<(l.flat?420:300);
      if(l.g.visible&&l.g.userData.tick)l.g.userData.tick(tt,d,dt,p);
      if(d<l.r){if(!l.in){l.in=true;const sp=T.FOOT.on?0:Math.hypot(T.car.vel.x,T.car.vel.z);if(l.id==='dondurma'&&sp>6){T.pop('Yavaşla, dondurmacı seni görsün');}else{const r=l.hit();if(r!==false)found(l);}}}
      else if(d>l.r+8)l.in=false;}
    // effects
    if(FX.auraT>0){FX.auraT-=dt;auraS.position.copy(C.g.position).y+=.8;auraS.material.opacity=Math.min(.6,FX.auraT*.3)*(.8+.2*Math.sin(tt*6));}else auraS.material.opacity=0;
    if(FX.rainbow){if(FX.paint==null)FX.paint=C.paint.color.getHex();C.paint.color.setHSL((tt*.15)%1,.75,.5);}
    const sc=FX.big||1;C.g.scale.x+=(sc-C.g.scale.x)*.1;C.g.scale.y=C.g.scale.z=C.g.scale.x;
    if(FX.cat){if(FX.cat.car!==C)setCat(true);FX.cat.g.visible=!T.FOOT.on&&C.g.visible;FX.cat.g.userData.tick(tt,5);}
    if(FX.snow){const a=FX.snow.geometry.attributes.position.array,c=T.camera.position;for(let k=0;k<a.length;k+=3){a[k+1]-=dt*(2.2+(k%7)*.2);a[k]+=Math.sin(tt+k)*dt*.4;if(a[k+1]<0)a[k+1]+=40;}FX.snow.geometry.attributes.position.needsUpdate=true;FX.snow.position.set(c.x,Math.max(0,c.y-20),c.z);}
    for(let k=toys.length-1;k>=0;k--){const g=toys[k],u=g.userData;u.t+=dt;g.position.y+=u.vy*dt;g.position.x+=Math.sin(u.t*.9+u.ph)*dt*.8;g.rotation.z=Math.sin(u.t*1.3+u.ph)*.15;if(u.t>16){root.remove(g);toys.splice(k,1);}}
    for(let k=rockets.length-1;k>=0;k--){const r=rockets[k];r.t+=dt;if(r.t<0)continue;r.y+=r.vy*dt;r.vy-=12*dt;col.setHSL(.08,1,.7);emit(r.x,r.y,r.z,0,-2,0,col,.4);
      if(r.vy<4){col.setHSL(r.h,1,.6);for(let n=0;n<140;n++){const u=Math.random()*TAU,v=Math.acos(2*Math.random()-1),s=10+Math.random()*3;emit(r.x,r.y,r.z,Math.sin(v)*Math.cos(u)*s,Math.cos(v)*s,Math.sin(v)*Math.sin(u)*s,col,1.6+Math.random()*.6);}try{T.sfx('crash');}catch(_){}rockets.splice(k,1);}}
    for(let k=0;k<PN;k++){if(pLife[k]<=0){if(pPos[k*3+1]>-900)pPos[k*3+1]=-999;continue;}pLife[k]-=dt;const i=k*3;pVel[i+1]-=6*dt;pVel[i]*=.985;pVel[i+2]*=.985;pPos[i]+=pVel[i]*dt;pPos[i+1]+=pVel[i+1]*dt;pPos[i+2]+=pVel[i+2]*dt;if(pLife[k]<.5){pCol[i]*=.92;pCol[i+1]*=.92;pCol[i+2]*=.92;}}
    pGeo.attributes.position.needsUpdate=true;pGeo.attributes.color.needsUpdate=true;
    // altın dedektörü
    if(FX.arrowT>0&&best){FX.arrowT-=dt;arrow.hidden=false;const cam=T.camera,fw=new V3();cam.getWorldDirection(fw);const a=Math.atan2(best.position.z-p.z,best.position.x-p.x)-Math.atan2(fw.z,fw.x);
      arrow.querySelector('svg').style.transform=`rotate(${a}rad)`;arrow.querySelector('span').textContent='Altın külçe · '+Math.round(bd)+' m';}else arrow.hidden=true;
  }
  requestAnimationFrame(frame);
  window.__srp={SAVE,CODES,tryCode,simits,L,layout,open:panelOpen};
}
boot();
