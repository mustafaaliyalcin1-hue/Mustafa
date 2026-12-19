/* Kaçak Plaka · ADA ŞEHRİ (mali: 81 il yerine bir ada şehri, tekne de olsun, şehrin dışına çıkınca kafamıza göktaşı düşsün)
   - Şehir CITY içinde ada biçiminde (index.html CITY.adaF / land / waterAt). Bu modül: marinalar, sürülebilir tekneler,
     adanın çevresinde dolaşan tekneler, şehir dışı uyarısı ve göktaşı.
   - Tekneye bin: kıyıda teknenin yanında Enter / BİN (index.html footToggle → ADA.gecis()). Tekneden in: Enter, kıyıya yanaşınca.
   - Sürüş: W/S gaz-geri, A/D dümen (telefonda aynı tuşlar). Yürüme kodu tekne sürülürken durur (footTick → ADA.tekne()).
   - Şehrin dışı: adaF > 1.75 uyarı, > 2.0 göktaşı düşer, isabet ölümdür (TT.oldur → hastanede uyanırsın). */
(()=>{
const A={boats:[],npc:[],cur:null,cam:null,ses:null,met:null,uyari:0,hazir:false};window.ADA=A;
const T=()=>window.TT;
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;

/* ---------- tekne modeli: V tabanlı gövde (kesitlerden), güverte, konsol, ön cam, koltuk, dıştan takma motor ---------- */
function tekneYap(THREE,renk){const g=new THREE.Group(),L=7.2,W=1.25,D=.55,FB=.75,N=18;
  const hullM=new THREE.MeshStandardMaterial({color:0xf4f4f1,roughness:.32,metalness:.05}),botM=new THREE.MeshStandardMaterial({color:renk||0x123a63,roughness:.45}),
    deckM=new THREE.MeshStandardMaterial({color:0xb8895a,roughness:.7}),darkM=new THREE.MeshStandardMaterial({color:0x22262b,roughness:.4,metalness:.3}),
    chromeM=new THREE.MeshStandardMaterial({color:0xd9dde2,roughness:.15,metalness:.95}),seatM=new THREE.MeshStandardMaterial({color:0xece6da,roughness:.8}),
    glassM=new THREE.MeshPhysicalMaterial({color:0x9fb8c8,roughness:.05,metalness:0,transmission:.6,transparent:true,opacity:.45,side:THREE.DoubleSide});
  // gövde: kesitler kıçtan (x=-L/2) başa (x=+L/2); her kesit 5 nokta: güverte sol, kenar sol, omurga, kenar sağ, güverte sağ
  const P=[],ix=[],sec=[];for(let s=0;s<=N;s++){const t=s/N,x=-L/2+t*L,bw=t<.55?1:Math.pow(Math.cos((t-.55)/.45*Math.PI/2),.75),w=Math.max(.02,W*bw),
      sheer=FB+t*t*.25,keel=-D*(t<.7?1:1-(t-.7)/.3*.65),ch=keel*.25;
    sec.push([[x,sheer,-w],[x,ch,-w*.92],[x,keel,0],[x,ch,w*.92],[x,sheer,w]]);}
  const bot=[],top=[];const quad=(arr,a,b,c,d)=>arr.push(...a,...b,...c,...a,...c,...d);
  for(let s=0;s<N;s++){const A0=sec[s],A1=sec[s+1];
    quad(top,A0[0],A1[0],A1[1],A0[1]);quad(top,A0[3],A1[3],A1[4],A0[4]);     // yan bordalar (beyaz)
    quad(bot,A0[1],A1[1],A1[2],A0[2]);quad(bot,A0[2],A1[2],A1[3],A0[3]);}    // V taban (renkli)
  const mk=(arr,m)=>{const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));ge.computeVertexNormals();const o=new THREE.Mesh(ge,m);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;};
  const sideM=hullM.clone();sideM.side=THREE.DoubleSide;const botM2=botM.clone();botM2.side=THREE.DoubleSide;mk(top,sideM);mk(bot,botM2);
  // kıç aynası ve güverte
  const s0=sec[0],tr=[];quad(tr,s0[0],s0[1],s0[3],s0[4]);tr.push(...s0[1],...s0[2],...s0[3]);mk(tr,sideM);
  const dk=[];for(let s=0;s<N;s++){const a=sec[s],b=sec[s+1],y=.62;dk.push(a[0][0],y,a[0][2]*.93, b[0][0],y,b[0][2]*.93, b[4][0],y,b[4][2]*.93, a[0][0],y,a[0][2]*.93, b[4][0],y,b[4][2]*.93, a[4][0],y,a[4][2]*.93);}
  const deck=mk(dk,deckM.clone());deck.material.side=THREE.DoubleSide;
  // renkli şerit (borda üstü)
  const st=[];for(let s=0;s<N;s++){const a=sec[s],b=sec[s+1];for(const k of [0,4]){const ya=a[k][1]-.12,yb=b[k][1]-.12,za=a[k][2]*1.005,zb=b[k][2]*1.005;st.push(a[k][0],ya,za, b[k][0],yb,zb, b[k][0],yb-.1,zb, a[k][0],ya,za, b[k][0],yb-.1,zb, a[k][0],ya-.1,za);}}
  const strip=mk(st,botM.clone());strip.material.side=THREE.DoubleSide;
  const add=(geo,m,x,y,z,ry)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);if(ry)o.rotation.y=ry;o.castShadow=true;g.add(o);return o;};
  // konsol + direksiyon + ön cam
  add(new THREE.BoxGeometry(.9,.95,.9),hullM,.35,1.08,0);add(new THREE.BoxGeometry(.5,.08,.6),darkM,.55,1.58,0);
  const wh=add(new THREE.TorusGeometry(.17,.025,8,24),darkM,.12,1.5,.18);wh.rotation.y=Math.PI/2;wh.rotation.x=-.5;
  const sc=new THREE.Mesh(new THREE.CylinderGeometry(.9,.9,.5,24,1,true,-Math.PI*.35,Math.PI*.7),glassM);sc.position.set(.35,1.8,0);sc.rotation.z=-.25;sc.scale.set(.75,1,1.05);g.add(sc);
  // koltuklar (şoför + arka sedir)
  add(new THREE.BoxGeometry(.6,.45,.6),seatM,-.45,.85,.18);add(new THREE.BoxGeometry(.18,.6,.6),seatM,-.75,1.2,.18);
  add(new THREE.BoxGeometry(.8,.42,2.0),seatM,-2.55,.83,0);add(new THREE.BoxGeometry(.2,.55,2.0),seatM,-2.95,1.18,0);
  // ön küpeşte (krom boru)
  const rail=new THREE.CatmullRomCurve3([new THREE.Vector3(.8,1.15,-.95),new THREE.Vector3(2.4,1.2,-.75),new THREE.Vector3(3.4,1.25,0),new THREE.Vector3(2.4,1.2,.75),new THREE.Vector3(.8,1.15,.95)]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(rail,40,.022,6,false),chromeM));
  for(const [x,z] of [[1.4,-.88],[2.4,-.75],[3.1,-.3],[3.1,.3],[2.4,.75],[1.4,.88]]){add(new THREE.CylinderGeometry(.018,.018,.5,6),chromeM,x,.95,z);}
  // dıştan takma motor
  const mo=new THREE.Group();mo.position.set(-L/2-.18,.55,0);g.add(mo);
  const cap=new THREE.Mesh(new THREE.BoxGeometry(.55,.62,.42),darkM);cap.position.set(-.12,.45,0);cap.castShadow=true;mo.add(cap);
  const leg=new THREE.Mesh(new THREE.BoxGeometry(.18,1.0,.12),darkM);leg.position.set(-.1,-.25,0);mo.add(leg);
  const prop=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.08,10),chromeM);prop.rotation.z=Math.PI/2;prop.position.set(-.08,-.72,0);mo.add(prop);
  const logo=new THREE.Mesh(new THREE.BoxGeometry(.56,.08,.43),new THREE.MeshStandardMaterial({color:0xd0d4d8,metalness:.8,roughness:.25}));logo.position.set(-.12,.62,0);mo.add(logo);
  // seyir fenerleri (iskele kırmızı, sancak yeşil)
  add(new THREE.SphereGeometry(.05,8,6),new THREE.MeshBasicMaterial({color:0xff3030}),2.9,1.05,-.55);add(new THREE.SphereGeometry(.05,8,6),new THREE.MeshBasicMaterial({color:0x30ff60}),2.9,1.05,.55);
  g.userData.motor=mo;g.userData.helm=new THREE.Vector3(-.35,.62,.18);return g;}

/* ---------- iskele (rıhtımdan denize ahşap iskele) ---------- */
function iskeleYap(THREE,len){const g=new THREE.Group(),wood=new THREE.MeshStandardMaterial({color:0x8a6a4a,roughness:.85}),post=new THREE.MeshStandardMaterial({color:0x4a3a2c,roughness:.9});
  for(let k=0;k<len/.5;k++){const p=new THREE.Mesh(new THREE.BoxGeometry(.44,.08,2.6),wood);p.position.set(k*.5+.25,.55,0);p.castShadow=true;p.receiveShadow=true;g.add(p);}
  for(let x=1;x<len;x+=2.5)for(const z of [-1.2,1.2]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.11,.13,1.8,8),post);p.position.set(x,.1,z);p.castShadow=true;g.add(p);}
  for(const z of [-1.25,1.25]){const r=new THREE.Mesh(new THREE.BoxGeometry(len,.06,.06),post);r.position.set(len/2,.95,z);g.add(r);}
  return g;}

/* ---------- marinalar: kıyıdaki su blokları, başlangıca yakın olandan başlayarak birbirinden uzak 4 yer ---------- */
function marinalar(TT){const C=TT.CITY,out=[];
  for(let i=-14;i<=15;i++)for(let j=-10;j<=17;j++){if(C.land(i,j))continue;
    for(const [di,dj] of [[0,-1],[0,1],[-1,0],[1,0]]){if(!C.land(i+di,j+dj))continue;
      // kıyı çizgisi: kara bloğu ile su bloğu arasındaki yol; su HW'dan başlar. İskele suya doğru (nx,nz)
      const nx=-di,nz=-dj;let x,z;if(dj){x=C.nx(i)+C.B/2;z=dj<0?C.nz(j)+C.HW:C.nz(j+1)-C.HW;}else{z=C.nz(j)+C.B/2;x=di<0?C.nx(i)+C.HW:C.nx(i+1)-C.HW;}
      if(!C.waterAt(x+nx*10,z+nz*10,-2))continue;out.push({x,z,nx,nz,d:Math.hypot(x-C.start.x,z-C.start.z)});}}
  out.sort((a,b)=>a.d-b.d);const sec=[];for(const m of out){if(sec.every(s=>Math.hypot(s.x-m.x,s.z-m.z)>380))sec.push(m);if(sec.length>=4)break;}return sec;}

/* adanın çevresinde dolaşan teknelerin yolu: her açıda adaF=1.35 olan nokta */
function cevreYolu(TT){const C=TT.CITY,cx=C.nx(0)+C.ADA.cu*C.B,cz=C.nz(0)+C.ADA.cw*C.B,P=[];
  for(let k=0;k<96;k++){const a=k/96*Math.PI*2,dx=Math.cos(a),dz=Math.sin(a);let lo=50,hi=2200;for(let n=0;n<30;n++){const r=(lo+hi)/2;if(C.adaF(cx+dx*r,cz+dz*r)<1.38)lo=r;else hi=r;}P.push([cx+dx*lo,cz+dz*lo]);}
  return P;}

function kur(){const TT=T();if(!TT||!TT.CITY||!TT.CITY.adaF||!TT.CITY.land)return false;const THREE=TT.THREE;
  for(const m of marinalar(TT)){const isk=iskeleYap(THREE,16);isk.position.set(m.x,0,m.z);isk.rotation.y=-Math.atan2(m.nz,m.nx);TT.scene.add(isk);
    const g=tekneYap(THREE,[0x123a63,0x7a1d1d,0x1f4d2b,0x23272e][A.boats.length%4]);
    const sx=-m.nz,sz=m.nx,hx=m.x+m.nx*4+sx*2.7,hz=m.z+m.nz*4+sz*2.7,yaw=Math.atan2(m.nz,m.nx);
    const b={g,x:hx,z:hz,yaw,v:0,home:{x:hx,z:hz,yaw},isk,m,t:Math.random()*9};TT.scene.add(g);A.boats.push(b);}
  const yol=cevreYolu(TT);A.yol=yol;
  for(let k=0;k<3;k++){const g=tekneYap(THREE,[0x30343a,0x0d3b66,0x8c2f39][k]);g.scale.setScalar(k===1?1.6:1.15);TT.scene.add(g);A.npc.push({g,u:k/3*yol.length,sp:(k===1?7:10)/1,dir:k%2?1:-1});}
  denizYap(TT);A.hazir=true;return true;}
/* gerçekçi deniz (mali: tüm oyun gerçekçi olsun): kodla üretilmiş dalga normal haritası, düşük pürüz, gökyüzü yansıması; dalgalar kayar */
function denizYap(TT){const S=TT.CITY.sea;if(!S)return;const THREE=TT.THREE,N=256,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),im=g.createImageData(N,N),d=im.data;
  const W=[];for(let k=0;k<14;k++)W.push([1+Math.floor(Math.random()*6),Math.floor(Math.random()*7)-3,Math.random()*6.28,.6/(1+k*.35)]);
  const H=(x,y)=>{let s=0;for(const [a,b,p,m] of W)s+=Math.sin((a*x+b*y)/N*6.2832*2+p)*m;return s;};
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const dx=H(x-1,y)-H(x+1,y),dy=H(x,y-1)-H(x,y+1),l=Math.hypot(dx,dy,.35),i=(y*N+x)*4;d[i]=(dx/l*.5+.5)*255;d[i+1]=(dy/l*.5+.5)*255;d[i+2]=(.35/l*.5+.5)*255;d[i+3]=255;}
  g.putImageData(im,0,0);const n=new THREE.CanvasTexture(c);n.wrapS=n.wrapT=THREE.RepeatWrapping;n.repeat.set(2.5,2.5);
  const mk=()=>new THREE.MeshPhysicalMaterial({color:0x174a5c,roughness:.07,metalness:0,normalMap:n,normalScale:new THREE.Vector2(.45,.45),envMapIntensity:1.25,clearcoat:.5,clearcoatRoughness:.12,ior:1.33,specularIntensity:1});
  S.seaM.material=mk();const far=mk();const n2=n.clone();n2.needsUpdate=true;n2.repeat.set(950,950);far.normalMap=n2;S.seaFar.material=far;A.dn=[n,n2];}

/* ---------- arayüz: bin istemi, tekne göstergesi, şehir dışı uyarısı ---------- */
let btn,hud,uy;
function ui(){if(btn)return;const css=document.createElement('style');css.textContent=`#adaBtn{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 150px);z-index:31;min-height:32px;padding:0 14px;border-radius:16px;background:rgba(12,14,18,.6);border:1px solid rgba(255,255,255,.22);color:#f1f3f5;font:600 12px/1 Lexend,system-ui,sans-serif;letter-spacing:.02em;cursor:pointer}
#adaHud{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 96px);z-index:30;padding:8px 14px;border-radius:12px;background:rgba(10,11,14,.7);color:#e9edf1;font:600 13px/1.2 Lexend,system-ui,sans-serif;pointer-events:none}
#adaUy{position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:32;padding:12px 20px;border-radius:14px;background:rgba(120,12,12,.82);color:#fff;font:700 18px/1.3 Lexend,system-ui,sans-serif;letter-spacing:.05em;text-align:center;pointer-events:none}
#adaUy small{display:block;font:500 13px/1.4 Lexend,system-ui,sans-serif;letter-spacing:.02em;opacity:.9}`;document.head.appendChild(css);
  btn=document.createElement('button');btn.id='adaBtn';btn.type='button';btn.hidden=true;btn.addEventListener('click',e=>{e.stopPropagation();A.gecis();});document.body.appendChild(btn);
  hud=document.createElement('div');hud.id='adaHud';hud.hidden=true;document.body.appendChild(hud);
  uy=document.createElement('div');uy.id='adaUy';uy.hidden=true;document.body.appendChild(uy);}

function yakin(TT){const F=TT.FOOT;if(!F.on||A.cur)return null;let best=null,bd=7.5;for(const b of A.boats){const d=Math.hypot(b.x-F.pos.x,b.z-F.pos.z);if(d<bd){bd=d;best=b;}}return best;}

/* ---------- motor sesi ---------- */
function sesAc(TT){const AU=TT.AU;if(!AU||!AU.ctx||A.ses)return;const c=AU.ctx,o=c.createOscillator(),o2=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain();
  o.type='sawtooth';o2.type='square';o.frequency.value=48;o2.frequency.value=24;f.type='lowpass';f.frequency.value=380;g.gain.value=0;o.connect(f);o2.connect(f);f.connect(g);g.connect(AU.m||c.destination);o.start();o2.start();A.ses={o,o2,f,g,c};}
function sesKapa(){const s=A.ses;if(!s)return;try{s.g.gain.setTargetAtTime(0,s.c.currentTime,.1);setTimeout(()=>{try{s.o.stop();s.o2.stop();}catch(_){}},400);}catch(_){}A.ses=null;}

/* ---------- bin / in ---------- */
A.tekne=()=>!!A.cur;
A.gecis=()=>{const TT=T();if(!TT||!A.hazir)return false;const F=TT.FOOT;
  if(A.cur){return in_(TT);}
  const b=yakin(TT);if(!b)return false;
  if(TT.POL.wanted>0&&TT.POL.near<25){TT.pop('Polis tepende · tekneye binemezsin','red');return true;}
  A.cur=b;b.v=0;F.sp=0;TT.releaseAll&&TT.releaseAll();A.cam={x:b.x-Math.cos(b.yaw)*12,y:5,z:b.z-Math.sin(b.yaw)*12};A.camEski=window.__camHook;window.__camHook=kamera;
  sesAc(TT);TT.sfx&&TT.sfx('click');TT.pop('Tekne · W/S gaz, A/D dümen · kıyıya yanaşıp Enter ile in','gold');return true;};
function in_(TT,zorla){const b=A.cur,F=TT.FOOT;let yer=null;
  if(!zorla){for(let r=2.2;r<=7&&!yer;r+=.8)for(let k=0;k<16;k++){const a=k/16*Math.PI*2,x=b.x+Math.cos(a)*r,z=b.z+Math.sin(a)*r;if(TT.CITY.waterAt(x,z,-.6))continue;
      if(TT.CITY.boxes.some(q=>!q.w&&q.h>.4&&x>q.x0-.5&&x<q.x1+.5&&z>q.z0-.5&&z<q.z1+.5))continue;yer={x,z,a};break;}
    if(!yer){TT.pop('Kıyıya yanaş, sonra in','red');return true;}}
  A.cur=null;window.__camHook=A.camEski||null;A.camEski=null;sesKapa();b.v=0;if(zorla){b.x=b.home.x;b.z=b.home.z;b.yaw=b.home.yaw;}
  if(yer){F.pos.set(yer.x,0,yer.z);F.yaw=F.cam=yer.a;F.g.rotation.set(0,0,0);TT.snap&&TT.snap();}
  return true;}

/* ---------- kamera ---------- */
function kamera(cam){const b=A.cur;if(!b)return;const fx=Math.cos(b.yaw),fz=Math.sin(b.yaw),d=11+Math.abs(b.v)*.18,h=4.2+Math.abs(b.v)*.05;
  const tx=b.x-fx*d,tz=b.z-fz*d;const c=A.cam,k=.08;c.x=lerp(c.x,tx,k);c.z=lerp(c.z,tz,k);c.y=lerp(c.y,h,k);cam.position.set(c.x,c.y,c.z);cam.up.set(0,1,0);cam.lookAt(b.x+fx*4,1.2,b.z+fz*4);}

/* ---------- köpük izi ---------- */
const IZ=[];let izM=null;
function iz(TT,x,z,s){const THREE=TT.THREE;if(!izM)izM=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.6,depthWrite:false});
  let p=IZ.find(q=>q.t<=0);if(!p){if(IZ.length>70)return;p={m:new THREE.Mesh(new THREE.CircleGeometry(.6,12).rotateX(-Math.PI/2),izM.clone()),t:0};TT.scene.add(p.m);IZ.push(p);}
  p.t=1.4;p.s=s*.6;p.m.position.set(x,.09,z);p.m.visible=true;}
function izTick(dt){for(const p of IZ){if(p.t<=0)continue;p.t-=dt;const k=1-p.t/1.4;p.m.scale.set(.35+k*1.6*p.s,1,.25+k*2.6*p.s);p.m.material.opacity=Math.max(0,.32*(1-k));if(p.t<=0)p.m.visible=false;}}

/* ---------- sürüş ---------- */
function sur(TT,dt){const b=A.cur,K=n=>TT.keys[n]||TT.touchK[n];const gas=(K('gas')?1:0)-(K('brake')?1:0),st=(K('right')?1:0)-(K('left')?1:0);
  const acc=gas>0?8.5:gas<0?-6:0;b.v+=(acc-b.v*Math.abs(b.v)*.022-b.v*.18)*dt;b.v=cl(b.v,-5,24);if(Math.abs(b.v)<.02&&!gas)b.v=0;
  b.yaw+=st*.85*cl(Math.abs(b.v)/5,0,1)*Math.sign(b.v||1)*dt;
  const fx=Math.cos(b.yaw),fz=Math.sin(b.yaw),nx=b.x+fx*b.v*dt,nz=b.z+fz*b.v*dt,C=TT.CITY;
  const ok=[[3.6,0],[-3.4,0],[0,1.2],[0,-1.2]].every(([a,s])=>C.waterAt(nx+fx*a-fz*s,nz+fz*a+fx*s,-.4));
  if(ok){b.x=nx;b.z=nz;}else{if(Math.abs(b.v)>3){TT.sfx&&TT.sfx('crash');TT.S.shake=Math.max(TT.S.shake||0,.25);}b.v=-b.v*.25;}
  b.st=lerp(b.st||0,st,dt*4);b.gas=gas;
  if(A.ses){const s=A.ses,r=Math.abs(b.v)/24;s.o.frequency.setTargetAtTime(40+r*95+(gas?14:0),s.c.currentTime,.08);s.o2.frequency.setTargetAtTime(20+r*48,s.c.currentTime,.08);s.g.gain.setTargetAtTime(.05+r*.12+(gas?.04:0),s.c.currentTime,.1);s.f.frequency.setTargetAtTime(300+r*900,s.c.currentTime,.1);}
  if(Math.abs(b.v)>2&&Math.random()<dt*Math.abs(b.v)*1.2)iz(TT,b.x-fx*3.8+(Math.random()-.5)*.8,b.z-fz*3.8+(Math.random()-.5)*.8,Math.min(1.5,Math.abs(b.v)/12));
  // oyuncu dümende
  const F=TT.FOOT,h=b.g.userData.helm.clone().applyQuaternion(b.g.quaternion).add(b.g.position);F.pos.set(h.x,0,h.z);F.sp=0;F.yaw=F.cam=b.yaw;F.g.position.copy(h);F.g.rotation.set(0,-b.yaw,0);F.g.visible=true;
  if(hud){hud.hidden=false;hud.textContent='TEKNE · '+Math.round(Math.abs(b.v)*3.6)+' km/s · '+(Math.abs(b.v)<1.5?'Enter: in':'kıyıya yanaş');}}

function suUstu(b,dt){b.t+=dt;const sp=Math.abs(b.v),g=b.g;g.position.set(b.x,.02+Math.sin(b.t*1.6)*.05,b.z);g.rotation.order='YXZ';g.rotation.y=-b.yaw;
  g.rotation.z=Math.sin(b.t*1.1)*.012+cl(sp/24,0,1)*.07+(b.gas>0?.02:0);g.rotation.x=Math.sin(b.t*1.3)*.02-(b.st||0)*cl(sp/12,0,1)*.08;
  if(g.userData.motor)g.userData.motor.rotation.y=-(b.st||0)*.4;}

/* ---------- şehir dışı + göktaşı ---------- */
function oyuncuPos(TT){if(A.cur)return {x:A.cur.x,z:A.cur.z};const F=TT.FOOT;return F.on?F.pos:TT.car.pos;}
function metYap(TT){const THREE=TT.THREE,g=new THREE.Group();
  const kaya=new THREE.Mesh(new THREE.IcosahedronGeometry(4.5,1),new THREE.MeshStandardMaterial({color:0x2a201a,roughness:1,emissive:0xff5a10,emissiveIntensity:2.2,flatShading:true,fog:false}));g.add(kaya);
  const hale=new THREE.Mesh(new THREE.SphereGeometry(8,16,12),new THREE.MeshBasicMaterial({color:0xffa040,transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));g.add(hale);
  const isik=new THREE.PointLight(0xff7a30,0,260,1.4);g.add(isik);g.userData={kaya,hale,isik};TT.scene.add(g);
  const tr=[];for(let k=0;k<26;k++){const m=new THREE.Mesh(new THREE.SphereGeometry(1,8,6),new THREE.MeshBasicMaterial({color:k%3?0xffa040:0x5a4a40,transparent:true,opacity:.6,depthWrite:false,fog:false,blending:k%3?THREE.AdditiveBlending:THREE.NormalBlending}));m.visible=false;TT.scene.add(m);tr.push({m,t:0});}
  return {g,tr,ti:0};}
function metBasla(TT){if(A.met)return;A.met=A.met0||metYap(TT);A.met0=A.met;const M=A.met,p=oyuncuPos(TT);M.t=0;M.T=2.8;M.on=true;M.hx=p.x;M.hz=p.z;const yw=A.cur?A.cur.yaw:(TT.FOOT.on?TT.FOOT.yaw:TT.car.yaw);M.sx=p.x+Math.cos(yw)*420-Math.sin(yw)*40;M.sz=p.z+Math.sin(yw)*420+Math.cos(yw)*40;M.g.visible=true;
  const AU=TT.AU;if(AU&&AU.ctx&&AU.buf){const c=AU.ctx,t=c.currentTime,s=c.createBufferSource();s.buffer=AU.buf;s.loop=true;const f=c.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(200,t);f.frequency.exponentialRampToValueAtTime(2400,t+M.T);
    const g=c.createGain();g.gain.setValueAtTime(.02,t);g.gain.exponentialRampToValueAtTime(.9,t+M.T);s.connect(f);f.connect(g);g.connect(AU.m||c.destination);s.start();s.stop(t+M.T+.05);}}
function metTick(TT,dt){if(A.gizli){const g=TT.FOOT&&TT.FOOT.g;if(TT.olu()){if(g){if(!A.olc)A.olc=g.scale.x;g.visible=false;g.scale.setScalar(.0001);}}else{A.gizli=false;if(g){g.scale.setScalar(A.olc||1);A.olc=0;g.visible=true;}}}const M=A.met;if(!M||!M.on)return;M.t+=dt;const p=oyuncuPos(TT);if(M.t<M.T-.6){M.hx=p.x;M.hz=p.z;}
  const k=Math.min(1,M.t/M.T),e=k*k;const x=lerp(M.sx,M.hx,e),z=lerp(M.sz,M.hz,e),y=lerp(75,1.5,e);M.g.position.set(x,y,z);
  const u=M.g.userData;u.kaya.rotation.x+=dt*2;u.kaya.rotation.y+=dt*1.3;u.isik.intensity=40+k*900;u.hale.scale.setScalar(1+Math.sin(M.t*30)*.08);
  M.ti-=dt;if(M.ti<=0){M.ti=.04;const q=M.tr.find(o=>o.t<=0);if(q){q.t=1.1;q.m.position.copy(M.g.position);q.m.visible=true;q.m.scale.setScalar(4);}}
  for(const q of M.tr){if(q.t<=0)continue;q.t-=dt;q.m.scale.multiplyScalar(1+dt*1.6);q.m.material.opacity=Math.max(0,q.t/1.1*.5);if(q.t<=0)q.m.visible=false;}
  if(k>=1){M.on=false;M.g.visible=false;A.met=null;const ix=M.hx,iz=M.hz;
    try{TT.fxBoom(new TT.THREE.Vector3(ix,1,iz),9);}catch(_){}try{TT.sfx('crash');}catch(_){}TT.S.shake=1;
    if(Math.hypot(p.x-ix,p.z-iz)<16){if(A.cur)in_(TT,true);TT.oldur&&TT.oldur('GÖKTAŞI','Şehrin dışına çıkmak ölümcül');A.gizli=true;}/* göktaşı vurdu: karakter suyun üstünde ayakta kalmasın, hastanede yeniden görünür */}}

function sinir(TT,dt){if(TT.S.mode!=='serbest'||TT.S.menuDemo||TT.olu()){if(uy)uy.hidden=true;return;}
  const p=oyuncuPos(TT),f=TT.CITY.adaF(p.x,p.z);
  if(A.met&&A.met.on){uy.hidden=false;uy.innerHTML='GÖKTAŞI DÜŞÜYOR!<small>Şehrin dışına çıktın</small>';uy.style.opacity='1';}
  else if(f>1.75){uy.hidden=false;uy.innerHTML='ŞEHRİN DIŞINA ÇIKIYORSUN<small>Geri dön, yoksa gökten göktaşı düşer</small>';uy.style.opacity=String(.65+.35*Math.abs(Math.sin(performance.now()/260)));}
  else uy.hidden=true;
  if(f>2.0)metBasla(TT);}

function frame(TT,simDt,dt){if(!A.hazir){if(!kur())return;}ui();
  if(TT.CB.dead>0&&A.cur)in_(TT,true);
  const on=TT.S.mode==='serbest'&&!TT.S.menuDemo;
  for(const b of A.boats){b.g.visible=on;b.isk.visible=on;if(b!==A.cur){b.v*=Math.max(0,1-dt*1.5);if(Math.abs(b.v)>.05){b.x+=Math.cos(b.yaw)*b.v*dt;b.z+=Math.sin(b.yaw)*b.v*dt;}b.gas=0;b.st=lerp(b.st||0,0,dt*3);}suUstu(b,dt);}
  if(A.cur&&on)sur(TT,dt);else if(hud)hud.hidden=true;
  // ada çevresinde dolaşan tekneler
  const Y=A.yol;for(const n of A.npc){n.g.visible=on;if(!Y)continue;n.u=(n.u+n.dir*n.sp*dt/((Y.length&&Math.hypot(Y[1][0]-Y[0][0],Y[1][1]-Y[0][1]))||40)+Y.length)%Y.length;
    const i=Math.floor(n.u),f=n.u-i,a=Y[i],c=Y[(i+1)%Y.length],x=lerp(a[0],c[0],f),z=lerp(a[1],c[1],f),yaw=Math.atan2(c[1]-a[1],c[0]-a[0])+(n.dir<0?Math.PI:0);
    n.g.position.set(x,.02+Math.sin(performance.now()/700+n.u)*.05,z);n.g.rotation.order='YXZ';n.g.rotation.y=-yaw;n.g.rotation.z=.04;if(Math.random()<dt*6)iz(TT,x-Math.cos(yaw)*4*n.g.scale.x,z-Math.sin(yaw)*4*n.g.scale.x,1);}
  izTick(dt);if(A.dn){A.dn[0].offset.x+=dt*.012;A.dn[0].offset.y+=dt*.007;A.dn[1].offset.x+=dt*4.5;A.dn[1].offset.y+=dt*2.6;}
  const y=on&&!A.cur?yakin(TT):null;if(btn){btn.hidden=!y;if(y)btn.textContent='TEKNEYE BİN · Enter';}
  if(on)sinir(TT,dt);metTick(TT,dt);}
function mini(TT,x,P){for(const b of A.boats){const [u,v]=P(b.x,b.z);x.fillStyle='#7fd3ff';x.beginPath();x.arc(u,v,3.2,0,Math.PI*2);x.fill();}}
A.test={kur,metBasla,in_:()=>in_(T(),true)};
(function bekle(){const TT=window.TT,S=window.SUC;if(!TT||!S||!S.mods){setTimeout(bekle,300);return;}S.mods.push({frame,mini});})();
})();
