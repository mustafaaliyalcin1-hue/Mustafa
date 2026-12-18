// Kaçak Plaka: arabaya / motosiklete biniş-iniş animasyonu çekimi (js/binis.js). Kareler <klasör>/NNNN.jpg, sonra ffmpeg ile birleştirilir.
// Kullanım: node video/scripts/binis_cekim.cjs [klasör]   (W/H ortam değişkeniyle çözünürlük; varsayılan 1280x720)
const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'../..'),T3=process.env.THREE_DIR||'/tmp/three170/package',OUT=(process.argv[2]||'/tmp/binis_kare')+'/';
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
  for(let i=0;i<60;i++){const ok=await p.evaluate(()=>!!(__tt.CAR.g.getObjectByName('Kapi_On_Sol')&&__tt.FOOT.g.userData.anaRig&&__tt.TCARS.ready));if(ok)break;await ff(10);await p.waitForTimeout(1500);}
  await p.evaluate(()=>document.body.classList.add('noui'));
  // kamera: arabanın soluna göre (yan, ileri, yükseklik), bakış noktası; zamanla kayar
  await p.evaluate(()=>{window.__K={sd:5,fw:-3,h:2.1,lsd:.6,lfw:0};window.__camHook=cam=>{const K=window.__K,c=__tt.car,y=c.yaw,fx=Math.cos(y),fz=Math.sin(y),lx=Math.sin(y),lz=-Math.cos(y);
    cam.position.set(c.pos.x+lx*K.sd+fx*K.fw,K.h,c.pos.z+lz*K.sd+fz*K.fw);cam.up.set(0,1,0);cam.lookAt(c.pos.x+lx*K.lsd+fx*K.lfw,.85,c.pos.z+lz*K.lsd+fz*K.lfw);};});
  const set=o=>p.evaluate(o=>Object.assign(window.__K,o),o);
  // 1) iniş
  await set({sd:4.6,fw:-2.6,h:1.9,lsd:.7});await rec(20);
  await p.evaluate(()=>__tt.footToggle());
  await rec(75,`i=>{const K=window.__K;K.fw=-2.6+i*.035;K.sd=4.6-i*.006;}`);
  // 2) arabadan uzaklaş (sağ tarafa ışınla), dolaşıp bin
  await p.evaluate(()=>{const c=__tt.car,F=__tt.FOOT,y=c.yaw;F.pos.set(c.pos.x-Math.sin(y)*2.6+Math.cos(y)*1.2,0,c.pos.z+Math.cos(y)*2.6+Math.sin(y)*1.2);F.yaw=y+Math.PI;F.cam=F.yaw;});
  await set({sd:5.5,fw:5,h:2.4,lsd:0,lfw:.5});await ff(3);
  await p.evaluate(()=>__tt.footToggle());
  await rec(150,`i=>{const K=window.__K,k=Math.min(1,i/110),s=k*k*(3-2*k);K.sd=5.5-s*1.4;K.fw=5-s*6.2;K.h=2.4-s*.5;K.lsd=s*.7;K.lfw=.5-s*.5;}`);
  // 3) kapı kapanır, gaz
  await rec(60,`i=>{__tt.keys.gas=i>12?1:0;const K=window.__K;K.fw=-1.2-i*.02;K.sd=4.1+i*.03;}`);
  await p.evaluate(()=>{__tt.keys.gas=0;const c=__tt.car;c.v=0;c.vel.set(0,0,0);});await ff(20);
  // 4) motosiklet: in, bin
  await p.evaluate(()=>{__tt.CAREER.moto=true;__tt.SET.lo.veh='moto';__tt.applyLoadout();});
  for(let i=0;i<20;i++){const ok=await p.evaluate(()=>__tt.CAR.model==='moto');if(ok)break;await ff(5);await p.waitForTimeout(1000);}
  await set({sd:3.4,fw:-1.6,h:1.6,lsd:.3,lfw:0});await ff(10);
  await p.evaluate(()=>__tt.footToggle());await rec(45);
  await p.evaluate(()=>{const c=__tt.car,F=__tt.FOOT,y=c.yaw;F.pos.set(c.pos.x+Math.sin(y)*2.2-Math.cos(y)*1.6,0,c.pos.z-Math.cos(y)*2.2-Math.sin(y)*1.6);F.yaw=y+.5;F.cam=F.yaw;});await ff(2);
  await p.evaluate(()=>__tt.footToggle());
  await rec(75,`i=>{__tt.keys.gas=i>45?1:0;}`);
  await p.evaluate(()=>{__tt.keys.gas=0;});
  console.log('kare',fi,'hatalar',errs.slice(0,6));await b.close();})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
