// Kaçak Plaka: silah dükkânı + GTA tarzı kapılar (gövdeyle itilen, yaylanıp kapanan, çıkarken dışarı açılan kapı) çekimi. Kareler <klasör>/NNNN.jpg, sonra ffmpeg ile birleştirilir.
// Kullanım: node video/scripts/silah_dukkan_cekim.cjs [klasör]   (W/H ortam değişkeniyle çözünürlük; varsayılan 1280x720)
const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'../..'),T3=process.env.THREE_DIR||'/tmp/three170/package',OUT=(process.argv[2]||'/tmp/silah_kare')+'/';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary','.svg':'image/svg+xml','.exr':'application/octet-stream','.hdr':'application/octet-stream','.wasm':'application/wasm','.mp3':'audio/mpeg'};
const W=+process.env.W||1280,H=+process.env.H||720;
(async()=>{fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT,{recursive:true});
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=await b.newContext({viewport:{width:W,height:H}});
  await ctx.route('**/*',async r=>{const u=new URL(r.request().url());let f=null;
    if(u.hostname==='game.local')f=path.join(ROOT,decodeURIComponent(u.pathname));
    else if(u.hostname==='cdn.jsdelivr.net'&&u.pathname.startsWith('/npm/three@0.170.0/'))f=path.join(T3,u.pathname.replace('/npm/three@0.170.0/',''));
    if(f&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':MIME[path.extname(f)]||'application/octet-stream'}});
    return f?r.fulfill({status:404,body:''}):r.abort();});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(()=>{let T=0;const cbs=[];performance.now=()=>T;window.requestAnimationFrame=cb=>{cbs.push(cb);return cbs.length;};window.__noAO=true;window.__tick=ms=>{T+=ms;const l=cbs.splice(0);for(const cb of l)try{cb(T);}catch(e){console.error(e);}};try{localStorage.clear();}catch(_){}});
  await p.goto('http://game.local/rampa/index.html',{waitUntil:'domcontentloaded',timeout:180000});await p.waitForFunction(()=>window.__tepeReady,null,{timeout:300000,polling:500});
  await p.evaluate(()=>{const R=__tt.renderer,o=R.render.bind(R);window.__draw=0;R.render=(s,c)=>{if(window.__draw)o(s,c);};});
  await p.addStyleTag({content:'body.noui *:not(canvas){visibility:hidden!important}'});
  const ff=async k=>{for(let i=0;i<k;i+=10)await p.evaluate(n=>{for(let j=0;j<n;j++)__tick(1000/30);},Math.min(10,k-i));};
  let fi=0;const rec=async(k,each)=>{for(let i=0;i<k;i++){await p.evaluate(`window.__draw=1;(${each||'()=>{}'})(${i});__tick(1000/30);window.__draw=0;`);await p.screenshot({path:OUT+String(fi++).padStart(4,'0')+'.jpg',type:'jpeg',quality:92});}};
  await p.evaluate(()=>{__tt.SET.police=0;__tt.SET.ultra=true;__tt.SET.fixq=true;__tt.startMode('serbest');});
  await ff(60);await p.waitForTimeout(5000);
  for(let i=0;i<60;i++){const ok=await p.evaluate(()=>!!(__tt.CAR.g.getObjectByName('Kapi_On_Sol')&&__tt.FOOT.g.userData.anaRig&&__tt.TCARS.ready&&__tt.TCARS.types.every(t=>t.ib.geometry.attributes.position.count>500)&&__tt.CITY.onLights&&__tt.SIL.W));if(ok)break;await ff(10);await p.waitForTimeout(1500);}
  await p.evaluate(()=>{__tt.footToggle();});await ff(10);await p.evaluate(()=>{if(window.BINIS&&BINIS.mesgul)BINIS.atla();});await ff(20);
  // en yakın, görünür silah dükkânını bul
  let ok=false;for(let c=0;c<10&&!ok;c++){
    await p.evaluate(c=>{const T=__tt,F=T.FOOT,C=T.CITY;if(!window.__L){const X=-129.8,Z=377.7,I=C.ci(X),J=C.cj(Z);window.__L=T.storeIn(I-6,I+6,J-6,J+6).filter(r=>r.kind==='silah').sort((a,b)=>Math.hypot(a.door.x-X,a.door.z-Z)-Math.hypot(b.door.x-X,b.door.z-Z));}const r=__L[c];F.pos.set(r.door.x-r.nx*7,0,r.door.z-r.nz*7);window.__r=r;},c);
    await ff(40);await p.waitForTimeout(1200);await ff(20);
    ok=await p.evaluate(()=>{const q=__tt.STORE.pool.find(q=>q.r&&q.r.name===__r.name&&q.r.i===__r.i&&q.r.j===__r.j&&q.m.g.visible);if(q){window.__r=q.r;window.__q=q;}return !!q;});}
  if(!ok)throw new Error('silah dükkânı bulunamadı');
  await p.evaluate(()=>{const q=__q,w=q.m.dl.clone();q.m.g.localToWorld(w);window.__dw=w;const o=q.m.dl.clone().setX(q.m.dl.x+5);q.m.g.localToWorld(o);window.__out={x:(o.x-w.x)/5,z:(o.z-w.z)/5};
    const F=__tt.FOOT,n=__out;F.pos.set(w.x+n.x*7-n.z*1.5,0,w.z+n.z*7+n.x*1.5);F.yaw=F.cam=Math.atan2(-n.z,-n.x);
    window.__K={a:.45,d:8,h:2.4};window.__camHook=cam=>{const K=__K,w=__dw,n=__out,tx=-n.z,tz=n.x,ca=Math.cos(K.a),sa=Math.sin(K.a);cam.position.set(w.x+(n.x*ca+tx*sa)*K.d,K.h,w.z+(n.z*ca+tz*sa)*K.d);cam.up.set(0,1,0);cam.lookAt(w.x+n.x*.6,1.2,w.z+n.z*.6);};});
  await ff(30);await p.evaluate(()=>document.body.classList.add('noui'));
  // 1) dükkâna yürü: kapıyı gövdeyle iter, içeri girer
  await rec(30,`i=>{__tt.keys.gas=0;__K.a=.45-i*.001;}`);
  for(let k=0;k<150;k++){await rec(1,`(()=>{const f=i=>{const T=__tt,F=T.FOOT;if(!T.INT.on){const w=__dw,n=__out;F.yaw=F.cam=Math.atan2(w.z-n.z*1.5-F.pos.z,w.x-n.x*1.5-F.pos.x);}T.keys.gas=T.INT.on?0:1;__K.a=.42-i*.001;__K.d=8-i*.015;};f(window.__wi=(window.__wi||0)+1);})`);if(await p.evaluate(()=>__tt.INT.on))break;}
  await p.evaluate(()=>{__tt.keys.gas=0;});
  // 2) içeride: tezgâha yürü
  await p.evaluate(()=>{const g=__tt.BLD.silah.g;window.__camHook=cam=>{const F=__tt.FOOT,t=performance.now()/1000,a=g.localToWorld(F.pos.clone().set(3.2+Math.sin(t*.3)*.4,2.1,3.6)),b=F.pos.clone();a.z+=0;cam.position.lerp?cam.position.copy(a):0;cam.up.set(0,1,0);cam.lookAt(b.x,F.pos.y+1.1,b.z);};});
  await ff(60);
  await rec(120,`i=>{const T=__tt,B=T.BLD.silah,l=B.g.worldToLocal(T.FOOT.pos.clone());T.keys.gas=l.z>-2.9?1:0;}`);
  await p.evaluate(()=>{__tt.keys.gas=0;const g=__tt.BLD.silah.g;window.__camHook=cam=>{const F=__tt.FOOT,t=performance.now()/1000,a=g.localToWorld(F.pos.clone().set(1.2-t*.0,1.75,-1.2)),b=g.localToWorld(F.pos.clone().set(-1.6,1.3,-5.4));cam.position.copy(a);cam.up.set(0,1,0);cam.lookAt(b);};});
  await rec(60,`i=>{const g=__tt.BLD.silah.g;}`);
  // satın alma paneli (arayüz görünür)
  await p.evaluate(()=>{document.body.classList.remove('noui');__tt.CAREER.money=25000;__tt.shopOpen(true,'dukkan');});
  await rec(45);
  await p.evaluate(()=>{const b=[...document.querySelectorAll('#shopList button')][3];b.click();});await rec(40);
  await p.evaluate(()=>{__tt.shopOpen(false);document.body.classList.add('noui');});
  // 3) çıkış: kapı dışarı açılır, oyuncu silahla çıkar, kapı yaylanıp kapanır
  await p.evaluate(()=>{window.__K={a:1.05,d:6.2,h:2.1};const K=__K;window.__camHook=cam=>{const w=__dw,n=__out,tx=-n.z,tz=n.x,ca=Math.cos(K.a),sa=Math.sin(K.a);cam.position.set(w.x+(n.x*ca+tx*sa)*K.d,K.h,w.z+(n.z*ca+tz*sa)*K.d);cam.up.set(0,1,0);cam.lookAt(w.x+n.x*1.2,1.2,w.z+n.z*1.2);};__tt.intExit();});
  await rec(45);
  await rec(130,`i=>{__tt.keys.gas=i>8&&i<70?1:0;__K.a=1.05-i*.003;}`);
  await p.evaluate(()=>{__tt.keys.gas=0;});
  console.log('kare',fi,'silah',await p.evaluate(()=>__tt.CB.wpn),'hatalar',errs.slice(0,6));await b.close();})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
