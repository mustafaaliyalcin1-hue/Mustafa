// Kaçak Plaka tanıtım videosu çekimi (1920x1080, yerel sunucusuz; bkz. guncelleme20_cekim.cjs).
// Kullanım: node video/scripts/kacak_plaka_cekim.cjs [sahne] [çıktı klasörü]   (KARE=0.1 → hızlı deneme)
const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'../..'),T3=process.env.THREE_DIR||'/tmp/three170/package',OUT=(process.argv[3]||__dirname+'/../public/kacakplaka')+'/';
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
  await p.waitForFunction(()=>__tt.car&&(__tt.CAR&&__tt.CAR.model||1),null,{timeout:30000,polling:500}).catch(()=>{});
  // her sahneden önce arabayı başlangıç noktasına al (uzun sürüşte binaya giriyordu, ekran kararıyordu)
  await p.evaluate(()=>{const c=__tt.car;window.__spawn={x:c.pos.x,z:c.pos.z,yaw:c.yaw};});
  const home=async(go)=>{await p.evaluate(()=>{const c=__tt.car,s=window.__spawn;c.pos.x=s.x;c.pos.z=s.z;c.yaw=s.yaw;c.v=0;c.vel.set(0,0,0);c.dmg=0;});await ff(5);if(go){await p.keyboard.down('KeyW');await ff(40);}};
  // 1) Kahraman araba: duran arabanın etrafında dönen kamera
  if(want('araba')){await p.evaluate(()=>{const c=__tt.car;c.v=0;c.vel.set(0,0,0);window.__camHook=(cam)=>{const t=performance.now()/1000,a=t*.3+.6,r=7.4;cam.position.set(c.pos.x+Math.cos(a)*r,1.7+Math.sin(t*.4)*.3,c.pos.z+Math.sin(a)*r);cam.up.set(0,1,0);cam.lookAt(c.pos.x,.65,c.pos.z);};});
    await rec('araba',n(150));await p.evaluate(()=>{window.__camHook=null;});}
  // 2) Şehirde sürüş: sinematik + yakın takip + kaput
  if(want('sine')){await home(1);await p.evaluate(()=>{__GTACAM.car=6;__GTACAM.sine.shot=-1;});await rec('sine',n(210));}
  if(want('yakin')){await p.keyboard.up('KeyW');await home(1);await p.evaluate(()=>{__GTACAM.car=1;});await rec('yakin',n(110),`i=>{if(i===40)window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyD'}));if(i===58)window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyD'}));}`);}
  if(want('kaput')){await p.keyboard.up('KeyW');await home(1);await p.evaluate(()=>{__GTACAM.car=3;});await rec('kaput',n(90));}
  await p.keyboard.up('KeyW');await p.evaluate(()=>{__GTACAM.car=0;});
  // 3) Kaza (oyunun kendi fiziğiyle, en yakın trafik aracına)
  if(want('kaza')){await home(0);await p.evaluate(()=>{const T=__tt,c=T.car;c.dmg=0;__GTACAM.car=1;T.keys.gas=0;c.v=0;c.vel.set(0,0,0);});await ff(15);
    await rec('kaza',n(150),`i=>{const T=__tt,c=T.car;if(i===0){const a=T.TRAF.cars.filter(a=>(a.y||0)<1&&a.v>1).sort((x,y)=>Math.hypot(x.x-c.pos.x,x.z-c.pos.z)-Math.hypot(y.x-c.pos.x,y.z-c.pos.z))[0];window.__vic=a;}
      const a=window.__vic;if(i<16&&a){const fx=Math.cos(a.yaw),fz=Math.sin(a.yaw),tx=a.x+fx*a.v*(16-i)/30,tz=a.z+fz*a.v*(16-i)/30;if(i===0){c.pos.x=tx-Math.cos(a.yaw+1.1)*14;c.pos.z=tz-Math.sin(a.yaw+1.1)*14;}
        c.yaw=Math.atan2(tz-c.pos.z,tx-c.pos.x);c.v=21;c.vel.set(Math.cos(c.yaw)*21,0,Math.sin(c.yaw)*21);}}`);
    await p.evaluate(()=>{const c=__tt.car;c.v=0;c.vel.set(0,0,0);c.dmg=0;__GTACAM.car=0;});await ff(30);}
  await home(0);
  // 4) Yaya: Kerem omuz üstü yürür
  await p.evaluate(()=>{const c=__tt.car;c.v=0;c.vel.set(0,0,0);__tt.keys.gas=0;__tt.footToggle();__GTACAM.foot=1;});await ff(20);await p.waitForTimeout(4000);await ff(10);
  if(want('yuru')){await p.keyboard.down('KeyW');await rec('yuru',n(120),`i=>{if(i===60)window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyA'}));if(i===78)window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyA'}));}`);await p.keyboard.up('KeyW');}
  // 5) Silahlar: tabanca ve keskin nişancı tüfeği, yakın kamera + ateş
  for(const k of ['tabanca','sniper']){if(!want('silah'))break;
    await p.evaluate(k=>{__tt.CB.own.add(k);__tt.cbEquip(k);window.__camHook=(cam)=>{const g=__tt.FOOT.g;g.updateMatrixWorld(true);const V=cam.position.constructor,t=performance.now()/1000;const c=g.localToWorld(new V(.2,1.4,0));const o=g.localToWorld(new V(1.5+Math.sin(t*.5)*.3,1.65,1.3));cam.position.copy(o);cam.up.set(0,1,0);cam.lookAt(c);};},k);
    await ff(10);await rec('silah_'+k,n(90),`i=>{__tt.CB.trig=(i>25&&i%${k==='sniper'?30:12}<2);}`);await p.evaluate(()=>{__tt.CB.trig=false;window.__camHook=null;});}
  await p.evaluate(()=>{if(__tt.CB.wpn)__tt.cbEquip(null);});
  // 6) Girilebilen bina: kafe iç mekânı
  if(want('ic')){await p.evaluate(()=>{const T=__tt,c=T.FOOT.pos;const r={x:c.x,z:c.z,nx:0,nz:1,cx:c.x,cz:c.z,name:'kafe',kind:'kafe',col:0x335577,store:true,home:true,door:{x:c.x,z:c.z+8}};T.bldEnter('kafe',r);});
    await ff(40);await p.waitForTimeout(6000);await ff(10);
    await p.keyboard.down('KeyW');await rec('ic',n(100),`i=>{if(i===50)window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyD'}));if(i===62)window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyD'}));}`);await p.keyboard.up('KeyW');}
  console.log('hatalar',errs.slice(0,8));await b.close();})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
