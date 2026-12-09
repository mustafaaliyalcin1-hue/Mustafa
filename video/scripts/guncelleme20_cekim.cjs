// Yeni araba modeli, sade arayüz ve telefon düzeni güncellemesinin çekimi.
// Yerel sunucu gerekmez: sayfa ve three.js dosyaları Playwright'ın istek yakalamasıyla diskten verilir.
// three.js 0.170: `npm pack three@0.170.0` → THREE_DIR (varsayılan /tmp/three170/package).
// Kullanım: node video/scripts/guncelleme20_cekim.cjs [sahne]
const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'../..'),T3=process.env.THREE_DIR||'/tmp/three170/package',OUT=__dirname+'/../public/guncelleme20/';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.glb':'model/gltf-binary','.svg':'image/svg+xml','.webmanifest':'application/json'};
const only=process.argv[2];
async function page(b,ctxOpt){const ctx=await b.newContext(ctxOpt);
  await ctx.route('**/*',async r=>{const u=new URL(r.request().url());let f=null;
    if(u.hostname==='game.local')f=path.join(ROOT,decodeURIComponent(u.pathname));
    else if(u.hostname==='cdn.jsdelivr.net'&&u.pathname.startsWith('/npm/three@0.170.0/'))f=path.join(T3,u.pathname.replace('/npm/three@0.170.0/',''));
    if(f&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':MIME[path.extname(f)]||'application/octet-stream'}});
    return f?r.fulfill({status:404,body:''}):r.abort();});
  const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.addInitScript(()=>{let T=0;const cbs=[];performance.now=()=>T;window.requestAnimationFrame=cb=>{cbs.push(cb);return cbs.length;};window.__noAO=true;window.__tick=ms=>{T+=ms;const l=cbs.splice(0);for(const cb of l)try{cb(T);}catch(e){console.error(e);}};try{localStorage.clear();}catch(_){}});
  await p.goto('http://game.local/rampa/index.html',{waitUntil:'domcontentloaded',timeout:180000});await p.waitForFunction(()=>window.__tepeReady,null,{timeout:180000});
  await p.evaluate(()=>{for(let i=0;i<10;i++)__tick(33);});
  p.rec=async(name,n,each)=>{fs.rmSync(OUT+name,{recursive:true,force:true});fs.mkdirSync(OUT+name,{recursive:true});for(let i=0;i<n;i++){await p.evaluate(`(${each||'()=>{}'})(${i});__tick(1000/30)`);await p.screenshot({path:OUT+name+'/'+String(i).padStart(4,'0')+'.jpg',type:'jpeg',quality:90});}console.log(name,n);};
  p.ff=async n=>{for(let i=0;i<n;i++)await p.evaluate('__tick(1000/30)');};
  return p;}
(async()=>{fs.mkdirSync(OUT,{recursive:true});const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const noui='body.noui *:not(canvas){visibility:hidden!important}';
  if(!only||only==='araba'||only==='surus'){const p=await page(b,{viewport:{width:1280,height:720}});await p.addStyleTag({content:noui});await p.evaluate(()=>document.body.classList.add('noui'));
    await p.evaluate(()=>{__tt.SET.police=0;__tt.SET.ultra=true;__tt.startMode('serbest');});await p.ff(150);
    if(!only||only==='araba'){
      // the new car, slowly orbited at street level
      await p.evaluate(()=>{const c=__tt.car;c.v=0;c.vel.set(0,0,0);window.__camHook=(cam,C)=>{const g=C.g,a=window.__ang||0,r=window.__r||7.5;const off=cam.position.clone().set(Math.cos(a)*r,window.__h||1.3,Math.sin(a)*r).applyQuaternion(g.quaternion);cam.position.copy(g.position).add(off);cam.up.set(0,1,0);cam.lookAt(g.position.x,g.position.y+.55,g.position.z);};});
      await p.rec('araba',165,`i=>{window.__ang=.35+i*.024;window.__r=7.6-Math.sin(i/165*Math.PI)*1.4;window.__h=1.1+i*.004;const c=__tt.car;c.v=0;c.vel.set(0,0,0);}`);
      await p.rec('detay',90,`i=>{window.__ang=-.55+i*.006;window.__r=4.4;window.__h=.75;const c=__tt.car;c.v=0;c.vel.set(0,0,0);}`);
      await p.evaluate(()=>{window.__camHook=null;});}
    if(!only||only==='surus'){await p.evaluate(()=>{__tt.keys.KeyW=true;__tt.keys.ArrowUp=true;});
      await p.keyboard.down('KeyW');await p.rec('surus',150);await p.keyboard.up('KeyW');}
    console.log(p.errs.slice(0,3));}
  if(!only||only==='rampa'){const p=await page(b,{viewport:{width:1280,height:720}});await p.addStyleTag({content:noui});await p.evaluate(()=>document.body.classList.add('noui'));
    await p.evaluate(()=>{__tt.startMode('gosteri',{demo:true});});await p.ff(60);await p.rec('rampa',210);console.log(p.errs.slice(0,3));}
  if(!only||only==='masa'){const p=await page(b,{viewport:{width:1280,height:720}});
    await p.evaluate(()=>{__tt.SET.police=0;__tt.startMode('serbest');});await p.ff(150);await p.evaluate(()=>{const g=document.getElementById('guide');if(g)g.style.display='none';});
    await p.keyboard.down('KeyW');await p.rec('masa',120,`i=>{if(i===55)document.getElementById('bMore').click();}`);await p.keyboard.up('KeyW');console.log(p.errs.slice(0,3));}
  if(!only||only==='telefon'){const p=await page(b,{viewport:{width:844,height:390},deviceScaleFactor:2,isMobile:true,hasTouch:true});
    await p.evaluate(()=>{__tt.SET.police=0;__tt.startMode('serbest');});await p.ff(150);await p.evaluate(()=>{const g=document.getElementById('guide');if(g)g.style.display='none';});
    await p.evaluate(()=>{__tt.touchK&&(__tt.touchK.gas=1);});await p.rec('telefon',120,`i=>{const t=__tt.touchK;if(t)t.gas=1;}`);console.log(p.errs.slice(0,3));}
  await b.close();})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
