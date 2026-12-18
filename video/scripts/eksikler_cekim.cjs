// Kaçak Plaka: araba çalma (yeni biniş), Blender hareketleriyle yürüme/yayalar, Blender sokak lambası/trafik ışığı/bank çekimi. Kareler <klasör>/NNNN.jpg, sonra ffmpeg ile birleştirilir.
// Kullanım: node video/scripts/eksikler_cekim.cjs [klasör]   (W/H ortam değişkeniyle çözünürlük; varsayılan 1280x720)
const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'../..'),T3=process.env.THREE_DIR||'/tmp/three170/package',OUT=(process.argv[2]||'/tmp/eksik_kare')+'/';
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
  for(let i=0;i<60;i++){const ok=await p.evaluate(()=>!!(__tt.CAR.g.getObjectByName('Kapi_On_Sol')&&__tt.FOOT.g.userData.anaRig&&__tt.TCARS.ready&&__tt.TCARS.types.every(t=>t.ib.geometry.attributes.position.count>500)&&__tt.CITY.onLights));if(ok)break;await ff(10);await p.waitForTimeout(1500);}
  await p.evaluate(()=>document.body.classList.add('noui'));
  // kamera: arabanın soluna göre (yan, ileri, yükseklik), bakış noktası; zamanla kayar
  await p.evaluate(()=>{window.__K={sd:5,fw:-3,h:2.1,lsd:.6,lfw:0};window.__camHook=cam=>{const K=window.__K,c=__tt.car,y=c.yaw,fx=Math.cos(y),fz=Math.sin(y),lx=Math.sin(y),lz=-Math.cos(y);
    cam.position.set(c.pos.x+lx*K.sd+fx*K.fw,K.h,c.pos.z+lz*K.sd+fz*K.fw);cam.up.set(0,1,0);cam.lookAt(c.pos.x+lx*K.lsd+fx*K.lfw,.85,c.pos.z+lz*K.lsd+fz*K.lfw);};});
  const set=o=>p.evaluate(o=>Object.assign(window.__K,o),o);

  // 1) araba çalma: kapıya yürü, kapıyı aç, sürücüyü çek, bin
  await p.evaluate(()=>__tt.footToggle());await ff(80);
  await p.evaluate(()=>{const F=__tt.FOOT,c=__tt.car;let a=__tt.TRAF.cars.filter(a=>!a.voltra&&(a.y||0)<.5).sort((x,y)=>Math.hypot(x.x-F.pos.x,x.z-F.pos.z)-Math.hypot(y.x-F.pos.x,y.z-F.pos.z))[0];
    a.v=0;a.cruise=0;c.pos.x+=40;const y=a.yaw;F.pos.set(a.x+Math.sin(y)*2.6-Math.cos(y)*1.8,0,a.z-Math.cos(y)*2.6-Math.sin(y)*1.8);window.__A={x:a.x,z:a.z,y};
    window.__camHook=cam=>{const A=window.__A,K=window.__K,lx=Math.sin(A.y),lz=-Math.cos(A.y),fx=Math.cos(A.y),fz=Math.sin(A.y);cam.position.set(A.x+lx*K.sd+fx*K.fw,K.h,A.z+lz*K.sd+fz*K.fw);cam.up.set(0,1,0);cam.lookAt(A.x+lx*1.3,.9,A.z+lz*1.3);};});
  await set({sd:5.2,fw:-3.2,h:1.9});await ff(2);await p.evaluate(()=>__tt.footToggle());
  await rec(200,`i=>{const K=window.__K;K.fw=-3.2+i*.02;}`);
  // 2) kaldırımda yürü ve koş (lambalar, banklar, yayalar)
  await p.evaluate(()=>{__tt.keys.gas=0;window.__camHook=null;});await p.evaluate(()=>__tt.footToggle());await ff(90);
  await p.evaluate(()=>{const C=__tt.CITY,F=__tt.FOOT,i=C.ci(F.pos.x),j=C.cj(F.pos.z);F.pos.set(C.nx(i)+9.6,0,C.nz(j)+12);F.yaw=Math.PI/2;F.cam=F.yaw;
    window.__camHook=cam=>{const F=__tt.FOOT;cam.position.set(F.pos.x-2.6,1.7,F.pos.z+3.6);cam.up.set(0,1,0);cam.lookAt(F.pos.x,1.1,F.pos.z+.3);};});
  await ff(20);await rec(150,`i=>{__tt.keys.gas=i>10?1:0;__tt.keys.boost=i>80?1:0;}`);
  await p.evaluate(()=>{__tt.keys.gas=0;__tt.keys.boost=0;});
  // 3) kavşak: Blender trafik ışıkları ve lambalar, yayalar
  await p.evaluate(()=>{const C=__tt.CITY,F=__tt.FOOT,i=C.ci(F.pos.x),j=C.cj(F.pos.z);window.__N={x:C.nx(i),z:C.nz(j+1)};
    window.__camHook=cam=>{const N=window.__N,t=performance.now()/1000;cam.position.set(N.x+2.2+Math.sin(t*.15)*2,2.4,N.z-22);cam.up.set(0,1,0);cam.lookAt(N.x,2.3,N.z);};});
  await ff(10);await rec(90);
  console.log('kare',fi,'hatalar',errs.slice(0,6));await b.close();})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
