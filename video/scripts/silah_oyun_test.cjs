// Silah modellerini oyunda karakterin elinde çeker (yerel sunucusuz). Kullanım: node video/scripts/silah_oyun_test.cjs <çıktı klasörü> [silahlar]
const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'../..'),T3=process.env.THREE_DIR||'/tmp/three170/package',OUT=process.argv[2]||'/tmp/oyun';
const LIST=(process.argv[3]||'tabanca,taramali,pompali,sniper,rpg').split(',');
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.glb':'model/gltf-binary','.svg':'image/svg+xml','.webmanifest':'application/json','.hdr':'application/octet-stream','.jpg':'image/jpeg'};
(async()=>{fs.mkdirSync(OUT,{recursive:true});const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=await b.newContext({viewport:{width:1280,height:720}});
  await ctx.route('**/*',async r=>{const u=new URL(r.request().url());let f=null;
    if(u.hostname==='game.local')f=path.join(ROOT,decodeURIComponent(u.pathname));
    else if(u.hostname==='cdn.jsdelivr.net'&&u.pathname.startsWith('/npm/three@0.170.0/'))f=path.join(T3,u.pathname.replace('/npm/three@0.170.0/',''));
    if(f&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':MIME[path.extname(f)]||'application/octet-stream'}});
    return f?r.fulfill({status:404,body:''}):r.abort();});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(/silah|warn/i.test(m.text())&&m.type()!=='log')errs.push(m.text());});
  await p.addInitScript(()=>{let T=0;const cbs=[];performance.now=()=>T;window.requestAnimationFrame=cb=>{cbs.push(cb);return cbs.length;};window.__noAO=true;window.__tick=ms=>{T+=ms;const l=cbs.splice(0);for(const cb of l)try{cb(T);}catch(e){console.error(e);}};try{localStorage.clear();}catch(_){}});
  await p.goto('http://game.local/rampa/index.html',{waitUntil:'domcontentloaded',timeout:180000});await p.waitForFunction(()=>window.__tepeReady,null,{timeout:180000});
  await p.addStyleTag({content:'body.noui *:not(canvas){visibility:hidden!important}'});await p.evaluate(()=>document.body.classList.add('noui'));
  await p.evaluate(()=>{__tt.SET.police=0;__tt.SET.ultra=true;__tt.startMode('serbest');});for(let i=0;i<120;i++)await p.evaluate('__tick(33)');
  await p.waitForFunction(()=>__tt.SIL.W,null,{timeout:60000}).catch(()=>errs.push('SIL yüklenmedi'));
  await p.evaluate(()=>{__tt.footToggle();});for(let i=0;i<40;i++)await p.evaluate('__tick(33)');
  await p.waitForTimeout(+(process.env.WAIT||0));for(let i=0;i<4;i++)await p.evaluate('__tick(33)');for(const k of LIST){await p.evaluate(k=>{__tt.CB.own.add(k);__tt.cbEquip(k);},k);
    // camera: close, from the character's right-front
    await p.evaluate(()=>{window.__camHook=(cam)=>{const F=__tt.FOOT,g=F.g;g.updateMatrixWorld(true);const c=g.localToWorld(new (cam.position.constructor)(.25,1.45,0));const o=g.localToWorld(new (cam.position.constructor)(1.35,1.7,1.25));cam.position.copy(o);cam.up.set(0,1,0);cam.lookAt(c);};});
    for(let i=0;i<8;i++)await p.evaluate('__tick(33)');await p.screenshot({path:`${OUT}/${k}_yakin.jpg`,type:'jpeg',quality:88});
    await p.evaluate(()=>{window.__camHook=null;});for(let i=0;i<8;i++)await p.evaluate('__tick(33)');await p.screenshot({path:`${OUT}/${k}_oyun.jpg`,type:'jpeg',quality:88});
    console.log(k,await p.evaluate(()=>({mz:!!__tt.GUN.userData.mzL,n:__tt.GUN.children.length})));}
  console.log('hatalar',errs.slice(0,8));await b.close();})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
