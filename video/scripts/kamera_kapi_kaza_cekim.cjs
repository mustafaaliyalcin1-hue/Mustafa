// Kaçak Plaka güncellemesi: döndürülebilir kamera, otomatik açılan kapılar, kazada ezilen/kopan parçalar (1920x1080).
// Kullanım: node video/scripts/kamera_kapi_kaza_cekim.cjs [sahne,..] [çıktı klasörü]   sahneler: kamera, kapi, kaza  (KARE=0.1 → hızlı deneme)
const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'../..'),T3=process.env.THREE_DIR||'/tmp/three170/package',OUT=(process.argv[3]||__dirname+'/../public/kkk')+'/';
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary','.svg':'image/svg+xml','.exr':'application/octet-stream','.hdr':'application/octet-stream','.wasm':'application/wasm'};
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
  await p.goto('http://game.local/rampa/index.html',{waitUntil:'domcontentloaded',timeout:180000});await p.waitForFunction(()=>window.__tepeReady&&window.__GTACAM,null,{timeout:180000,polling:500});
  await p.addStyleTag({content:'body.noui *:not(canvas){visibility:hidden!important}'});await p.evaluate(()=>document.body.classList.add('noui'));
  const ff=async k=>{for(let i=0;i<k;i++)await p.evaluate('__tick(1000/30)');};
  const rec=async(name,k,each)=>{fs.rmSync(OUT+name,{recursive:true,force:true});fs.mkdirSync(OUT+name,{recursive:true});
    for(let i=0;i<k;i++){await p.evaluate(`(${each||'()=>{}'})(${i});__tick(1000/30)`);await p.screenshot({path:OUT+name+'/'+String(i).padStart(4,'0')+'.jpg',type:'jpeg',quality:90});}console.log(name,k);};
  const want=s=>!only||only.split(',').includes(s);
  await p.evaluate(()=>{__tt.SET.police=0;__tt.SET.ultra=true;__tt.SET.fixq=true;__tt.startMode('serbest');});
  await ff(60);await p.waitForTimeout(6000);await ff(30);await p.waitForTimeout(3000);
  await p.evaluate(()=>{const c=__tt.car;window.__spawn={x:c.pos.x,z:c.pos.z,yaw:c.yaw};});
  const home=()=>p.evaluate(()=>{const T=__tt,c=T.car,s=window.__spawn;for(const k in T.keys)T.keys[k]=0;c.pos.x=s.x;c.pos.z=s.z;c.yaw=s.yaw;c.v=0;c.vel.set(0,0,0);c.dmg=0;T.cam.orbY=T.cam.orbP=0;});
  // 1) Kamera: duran arabanın etrafında oyuncunun kaydırmasıyla dönen kamera (oyunun kendi yörünge kamerası)
  if(want('kamera')){await home();await ff(20);
    await rec('kamera',n(180),`i=>{const C=__tt.cam,k=i/${n(180)};C.orbY=Math.sin(Math.min(1,k*1.15)*Math.PI/2)*Math.PI*1.75;C.orbP=Math.sin(k*Math.PI)*.35;C.orbT=performance.now();}`);
    await p.evaluate(()=>{__tt.cam.orbY=__tt.cam.orbP=0;});}
  // 2) Kapı: yürüyerek apartman kapısına git, kapı açılır, içeri girersin (tuş yok)
  if(want('kapi')){await home();await ff(10);await p.evaluate(()=>{__tt.footToggle();__GTACAM.foot=1;});await ff(30);await p.waitForTimeout(3000);await ff(20);
    const r=await p.evaluate(()=>{const T=__tt,F=T.FOOT,L=T.HOME.list.filter(r=>r.fd>9.5).sort((a,b)=>a.d-b.d),r=L[0]||T.HOME.list[0];
      F.pos.x=r.door.x-r.nx*8.5+r.nz*.4;F.pos.z=r.door.z-r.nz*8.5-r.nx*.4;F.yaw=Math.atan2(r.nz,r.nx);F.cam=F.yaw;T.cam.orbY=.35;T.cam.orbP=.05;T.cam.orbT=1e12;return r.name;});
    console.log('kapı',r,await p.evaluate(()=>JSON.stringify({on:__tt.FOOT.on,vis:__tt.FOOT.g.visible,p:__tt.FOOT.pos.toArray().map(Math.round),c:__tt.camera.position.toArray().map(Math.round)})));await ff(40);await p.waitForTimeout(2000);await ff(10);
    await rec('kapi',n(190),`i=>{const T=__tt;T.keys.gas=i>=15&&!T.INT.on?1:0;}`);await p.evaluate(()=>{__tt.keys.gas=0;__tt.cam.orbT=0;});
    await p.evaluate(()=>{__tt.intExit&&__tt.intExit();});await ff(20);await p.evaluate(()=>{if(__tt.FOOT.on)__tt.footToggle();__GTACAM.foot=0;});await ff(30);}
  // 3) Kaza: duvara 80 km/s ile çarpma, kaporta ezilir, far/kaput kopar
  if(want('kaza')){await home();await ff(10);
    const t=await p.evaluate(()=>{const T=__tt,c=T.car,L=T.HOME.list.filter(r=>r.fd>9.5).sort((a,b)=>a.d-b.d),r=L[1]||L[0];if(!r)return null;
      const fx=r.cx+r.nx*(r.fd+.3),fz=r.cz+r.nz*(r.fd+.3),K={fx,fz,nx:-r.nx,nz:-r.nz,sx:r.cx-r.nx*5.5,sz:r.cz-r.nz*5.5,name:r.name};
      c.pos.x=K.sx;c.pos.z=K.sz;c.yaw=Math.atan2(r.nz,r.nx);c.v=0;c.vel.set(0,0,0);window.__K=K;window.__hitT=null;
      window.__camHook=cam=>{const K=window.__K,tx=-K.nz,tz=K.nx,t=performance.now()/1000,hit=window.__hitT,c=__tt.car;
        if(hit==null){cam.position.set(K.fx+K.nx*3.2+tx*8.5,1.5,K.fz+K.nz*3.2+tz*8.5);cam.lookAt(c.pos.x,.8,c.pos.z);}
        else{const a=Math.atan2(tz+K.nz*.6,tx+K.nx*.6)+(t-hit)*.25,r=6;cam.position.set(c.pos.x+Math.cos(a)*r,1.7,c.pos.z+Math.sin(a)*r);cam.lookAt(c.pos.x,.6,c.pos.z);}cam.up.set(0,1,0);};
      const G=window.__GTACAM,h=G.hit;G.hit=(k,x,z)=>{if(window.__hitT==null)window.__hitT=performance.now()/1000;window.__kmh=Math.round(k);return h(k,x,z);};return K;});
    console.log('duvar',JSON.stringify(t));await ff(10);
    await rec('kaza',n(200),`i=>{const T=__tt,c=T.car,K=window.__K;T.keys.gas=window.__hitT==null?1:0;if(window.__hitT==null){const d=(c.pos.x-K.fx)*K.nx+(c.pos.z-K.fz)*K.nz;if(d>4){const v=Math.min(22,14+i*.8);c.v=v;c.vel.x=-K.nx*v;c.vel.z=-K.nz*v;}}}`);
    console.log('çarpma km/s',await p.evaluate(()=>window.__kmh));await p.evaluate(()=>{window.__camHook=null;});}
  console.log('hatalar',errs.slice(0,8));await b.close();})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
