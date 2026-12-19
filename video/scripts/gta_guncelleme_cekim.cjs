// Kaçak Plaka "GTA güncellemesi" tanıtım çekimi (1920x1080, yerel sunucusuz).
// Kullanım: node video/scripts/gta_guncelleme_cekim.cjs [sahne,..] [çıktı klasörü]   (KARE=0.1 W=960 H=540 → hızlı deneme)
// Sahneler: bina, gunbatimi, yildiz, kargec, tekne, goktasi, soygun, benzin  → public/gtaguncelleme/<sahne>/0000.jpg
const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'../..'),T3=process.env.THREE_DIR||'/tmp/three170/package',OUT=(process.argv[3]||__dirname+'/../public/gtaguncelleme')+'/';
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary','.svg':'image/svg+xml','.exr':'application/octet-stream','.hdr':'application/octet-stream','.wasm':'application/wasm','.mp3':'audio/mpeg'};
const only=process.argv[2];const N=+process.env.KARE||1;const n=k=>Math.max(2,Math.round(k*N));
const W=+process.env.W||1920,H=+process.env.H||1080;
(async()=>{fs.mkdirSync(OUT,{recursive:true});
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=await b.newContext({viewport:{width:W,height:H}});
  await ctx.route('**/*',async r=>{const u=new URL(r.request().url());let f=null;
    if(u.hostname==='game.local')f=path.join(ROOT,decodeURIComponent(u.pathname));
    else if(u.hostname==='cdn.jsdelivr.net'&&u.pathname.startsWith('/npm/three@0.170.0/'))f=path.join(T3,u.pathname.replace('/npm/three@0.170.0/',''));
    if(f&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':MIME[path.extname(f)]||'application/octet-stream'}});
    return f?r.fulfill({status:404,body:''}):r.abort();});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
  await p.addInitScript(()=>{let T=0;const cbs=[];performance.now=()=>T;window.requestAnimationFrame=cb=>{cbs.push(cb);return cbs.length;};window.__noAO=true;window.__tick=ms=>{T+=ms;const l=cbs.splice(0);for(const cb of l)try{cb(T);}catch(e){console.error(e);}};try{localStorage.clear();}catch(_){}});
  await p.goto('http://game.local/rampa/index.html',{waitUntil:'domcontentloaded',timeout:180000});await p.waitForFunction(()=>window.__tepeReady,null,{timeout:300000,polling:500});
  await p.evaluate(()=>{const R=__tt.renderer,o=R.render.bind(R);window.__draw=0;R.render=(s,c)=>{if(window.__draw)o(s,c);};});
  await p.addStyleTag({content:'body.noui *:not(canvas){visibility:hidden!important}'});
  const ui=on=>p.evaluate(o=>document.body.classList.toggle('noui',!o),on);
  const ff=async k=>{for(let i=0;i<k;i+=10)await p.evaluate(n=>{for(let j=0;j<n;j++)__tick(1000/30);},Math.min(10,k-i));};
  const rec=async(name,k,each)=>{fs.rmSync(OUT+name,{recursive:true,force:true});fs.mkdirSync(OUT+name,{recursive:true});
    for(let i=0;i<k;i++){await p.evaluate(`(${each||'()=>{}'})(${i},${k});window.__draw=1;__tick(1000/30);window.__draw=0`);await p.screenshot({path:OUT+name+'/'+String(i).padStart(4,'0')+'.jpg',type:'jpeg',quality:92});}console.log(name,k);};
  const want=s=>!only||only.split(',').includes(s);
  await p.evaluate(()=>{__tt.SET.ultra=true;__tt.SET.fixq=true;__tt.startMode('serbest');GOKYUZU.ayarla(9.5);});
  await ff(90);await p.waitForTimeout(5000);await ff(30);await ui(false);
  const keep='()=>{__tt.POL.bustT=-99;__tt.CB.hp=100;}';
  // Ağaçlar (kalan gerçekçilik): çam kümesi etrafında, sonra sokak ağacının yanında
  const agacAt=k=>p.evaluate(k=>{const im=AGAC.TUR[k].im[0];const c=TT.car.pos;const M=new TT.THREE.Matrix4(),v=new TT.THREE.Vector3();let best=null;for(let i=0;i<im.count;i++){im.getMatrixAt(i,M);v.setFromMatrixPosition(M);const d=Math.hypot(v.x-c.x,v.z-c.z);if(!best||d<best.d)best={x:v.x,z:v.z,d};}return best;},k);
  if(want('cam')){const a=await agacAt(3);if(a){await p.evaluate(a=>{GOKYUZU.ayarla(10);window.__camHook=(cm)=>{const t=performance.now()/1000,an=.4+t*.09;cm.position.set(a.x+Math.cos(an)*15,2.2+t*.15,a.z+Math.sin(an)*15);cm.lookAt(a.x,4.5,a.z);};},a);await rec('cam',n(120));}}
  if(want('agac')){for(const k of [1,2,0]){const a=await agacAt(k);if(!a)continue;await p.evaluate(a=>{GOKYUZU.ayarla(9.5);window.__camHook=(cm)=>{const t=performance.now()/1000,an=2.2+t*.1;cm.position.set(a.x+Math.cos(an)*10,1.8,a.z+Math.sin(an)*10);cm.lookAt(a.x,3.4,a.z);};},a);await rec('agac'+k,n(70));}}
  if(want('surus')){await p.evaluate(()=>{window.__camHook=null;GOKYUZU.ayarla(16.6);});await ff(10);await p.keyboard.down('KeyW');await rec('surus',n(130),"i=>{if(i===70)window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyD'}));if(i===84)window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyD'}));}");await p.keyboard.up('KeyW');await p.evaluate(()=>{const c=TT.car;c.v=0;c.vel.set(0,0,0);GOKYUZU.ayarla(9.5);});await ff(20);}
  await p.evaluate(()=>{window.__camHook=null;});
  // 1) 3B cephe: yakın binanın etrafında yavaş kamera
  const bd=await p.evaluate(()=>{const c=TT.car.pos;return __c3b.son.map(b=>({x:b[0],z:b[1],w:b[2],d:b[3],h:b[4],dd:Math.hypot(b[0]-c.x,b[1]-c.z)})).filter(b=>b.h>18).sort((a,b)=>a.dd-b.dd)[0];});
  if(want('bina')){await p.evaluate(b=>{window.__camHook=(cm)=>{const t=performance.now()/1000,a=.55+t*.06,r=Math.max(b.w,b.d)*.5+20;cm.position.set(b.x+Math.cos(a)*r,2+t*.5,b.z+Math.sin(a)*r);cm.lookAt(b.x,b.h*.45,b.z);};window.__t0=performance.now();},bd);
    await rec('bina',n(120));}
  // 2) Gün batımı → gece (aynı bina, saat 16 → 22)
  if(want('gunbatimi')){await p.evaluate(b=>{window.__camHook=(cm)=>{const t=performance.now()/1000-window.__t1;cm.position.set(b.x+b.w*.5+16-t*.4,1.8+t*.08,b.z+b.d*.5+18);cm.lookAt(b.x,b.h*.4,b.z);};window.__t1=performance.now()/1000;},bd);
    await rec('gunbatimi',n(150),'(i,k)=>{GOKYUZU.ayarla(16+6.2*i/k);}');}
  await p.evaluate(()=>{window.__camHook=null;GOKYUZU.ayarla(11);});
  // 3) 6 yıldız: SWAT ve ordu (arayüz görünür)
  await p.evaluate(()=>{__tt.footToggle();});await ff(60);
  if(want('yildiz')){await p.evaluate(()=>{__tt.polWant(6,'Banka soygunu');});
    for(let k=0;k<10;k++){await ff(30);await p.evaluate(()=>{__tt.POL.bustT=-99;__tt.CB.hp=100;});}
    await p.evaluate(()=>{window.__camHook=(c)=>{const F=__tt.FOOT.pos,L=ARANMA.birim.filter(q=>!q.down).sort((a,b)=>Math.hypot(a.x-F.x,a.z-F.z)-Math.hypot(b.x-F.x,b.z-F.z));const d=L[0];if(!d)return;let dx=F.x-d.x,dz=F.z-d.z;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;c.position.set(d.x-dx*3.2-dz*1.4,2.1,d.z-dz*3.2+dx*1.4);c.lookAt(d.x+dx*6,1.2,d.z+dz*6);};});
    await ui(true);await rec('yildiz',n(120),keep);await ui(false);
    await p.evaluate(()=>{__tt.polClear&&__tt.polClear();__tt.POL.wanted=0;window.__camHook=null;});await ff(60);}
  // 4) Karakter değiştirme (Tab, gökyüzü geçişi)
  if(want('kargec')){await ui(true);await rec('kargec',n(150),"i=>{if(i===8)window.dispatchEvent(new KeyboardEvent('keydown',{code:'Tab',key:'Tab'}));if(i===10)window.dispatchEvent(new KeyboardEvent('keyup',{code:'Tab',key:'Tab'}));}");await ui(false);await ff(30);}
  // 7) Market soygunu (arayüz görünür)
  if(want('soygun')){await p.evaluate(()=>{__tt.CB.own.add('tabanca');__tt.CAREER.money=0;});await ff(20);
    await p.evaluate(()=>{const F=__tt.FOOT;const r={name:'Bereket Market',kind:'market',col:0x0f3d63,store:true,home:true,door:{x:F.pos.x,z:F.pos.z},nx:1,nz:0,i:0,j:0,no:1};__tt.bldEnter('market',r);});await ff(40);await p.waitForTimeout(3000);await ff(10);
    await p.evaluate(()=>{const B=__tt.BLD[__tt.INT.kind],a=B.acts.find(q=>q.etki&&q.etki.soygun&&q.etki.soygun!=='kasa'),w=__tt.INT.o;__tt.FOOT.pos.set(w.x+a.x,__tt.INT.Y||0,w.z+a.z);});await ff(20);
    await ui(true);await rec('soygun',n(130),"i=>{if(i===10)document.getElementById('bldAct').click();__tt.CB.hp=100;}");await ui(false);
    await p.evaluate(()=>{__tt.intExit&&__tt.intExit();__tt.polClear();});await ff(40);}
  // 5) Tekne
  if(want('tekne')||want('goktasi')){await p.evaluate(()=>{const b=ADA.boats[0],m=b.m,F=TT.FOOT;F.pos.set(m.x-m.nx*1.5+(-m.nz)*2.7,0,m.z-m.nz*1.5+m.nx*2.7);TT.snap();});await ff(30);
    await p.keyboard.press('Enter');await ff(20);await p.evaluate(()=>{TT.keys.gas=1;});await ff(30);
    if(want('tekne'))await rec('tekne',n(130),'i=>{TT.keys.right=(i>50&&i<80)?1:0;}');}
  // 6) Göktaşı: açığa çık
  if(want('goktasi')){await p.evaluate(()=>{const b=ADA.boats[0],C=TT.CITY,cx=C.nx(0)+35,cz=C.nz(3)+35;let dx=b.x-cx,dz=b.z-cz;const l=Math.hypot(dx,dz);dx/=l;dz/=l;let r=l;while(C.adaF(cx+dx*r,cz+dz*r)<1.9)r+=6;b.x=cx+dx*r;b.z=cz+dz*r;b.yaw=Math.atan2(dz,dx);TT.keys.right=0;TT.keys.gas=1;});
    await ui(true);await rec('goktasi',n(210));await ui(false);await p.evaluate(()=>{TT.keys.gas=0;});await ff(200);}
  await p.evaluate(()=>{if(ADA.tekne())ADA.test.in_();TT.keys.gas=0;TT.keys.right=0;document.getElementById('adaUy').hidden=true;});await ff(60);
  // 8) Benzinlik: tamir + yakıt
  if(want('benzin')){await p.evaluate(()=>{const F=TT.FOOT,c=TT.car;if(F.on){F.pos.set(c.pos.x+Math.cos(c.yaw+1.57)*2.2,0,c.pos.z+Math.sin(c.yaw+1.57)*2.2);TT.footToggle();}});await ff(90);
    const s=await p.evaluate(()=>{const C=__tt.CITY,c=__tt.car;let best=null;const I=C.ci(c.pos.x),J=C.cj(c.pos.z);for(let i=I-9;i<=I+9;i++)for(let j=J-9;j<=J+9;j++)if(BENZIN.istasyon(i,j)&&(C.skip(i,j)||{}).benzin){const x=C.nx(i)+C.B/2,z=C.nz(j)+C.B/2,d=Math.hypot(x-c.pos.x,z-c.pos.z);if(!best||d<best.d)best={i,j,x,z,d};}return best;});
    console.log('benzinlik',JSON.stringify(s));if(s){await p.evaluate(s=>{const c=__tt.car;c.pos.set(s.x-4,0,s.z-7);c.yaw=0;c.v=0;c.vel.set(0,0,0);c.dmg=60;__tt.CAREER.money=5000;BENZIN.L=8;window.__camHook=(cm)=>{const t=performance.now()/1000;cm.position.set(c.pos.x+14+Math.sin(t*.2)*3,6,c.pos.z-24);cm.lookAt(c.pos.x-2,2,c.pos.z+8);};},s);await ff(40);
      await ui(true);await rec('benzin',n(100),"i=>{if(i===45)for(const b of document.querySelectorAll('#bnPanel button'))b.click();}");await ui(false);await p.evaluate(()=>{window.__camHook=null;});}}
  console.log('hatalar',[...new Set(errs)].slice(0,8));await b.close();})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
