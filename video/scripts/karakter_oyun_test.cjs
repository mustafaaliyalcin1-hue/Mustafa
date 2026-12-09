// Ana karakterlerin oyunda testi: arabadan in, yürü, X ile değiştir, koş. Yerel sunucusuz (Playwright istek yakalama).
// Kullanım: node video/scripts/karakter_oyun_test.cjs <çıktı klasörü>
const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'../..'),T3=process.env.THREE_DIR||'/tmp/three170/package',OUT=process.argv[2]||'/tmp/karakter_oyun';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.hdr':'application/octet-stream','.svg':'image/svg+xml','.webmanifest':'application/json'};
(async()=>{fs.mkdirSync(OUT,{recursive:true});const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=await b.newContext({viewport:{width:1280,height:720}});
  await ctx.route('**/*',async r=>{const u=new URL(r.request().url());let f=null;
    if(u.hostname==='game.local')f=path.join(ROOT,decodeURIComponent(u.pathname));
    else if(u.hostname==='cdn.jsdelivr.net'&&u.pathname.startsWith('/npm/three@0.170.0/'))f=path.join(T3,u.pathname.replace('/npm/three@0.170.0/',''));
    if(f&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':MIME[path.extname(f)]||'application/octet-stream'}});
    return f?r.fulfill({status:404,body:''}):r.abort();});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'||/karakter/.test(m.text()))errs.push(m.text());});
  await p.addInitScript(()=>{let T=0;const cbs=[];performance.now=()=>T;window.requestAnimationFrame=cb=>{cbs.push(cb);return cbs.length;};window.__noAO=true;window.__tick=ms=>{T+=ms;const l=cbs.splice(0);for(const cb of l)try{cb(T);}catch(e){console.error(e);}};try{localStorage.clear();}catch(_){}});
  await p.goto('http://game.local/rampa/index.html',{waitUntil:'domcontentloaded',timeout:180000});await p.waitForFunction(()=>window.__tepeReady,null,{timeout:180000});
  const ff=async n=>{for(let i=0;i<n;i++)await p.evaluate('__tick(1000/30)');};
  const shot=async n=>{await p.screenshot({path:path.join(OUT,n+'.jpg'),type:'jpeg',quality:88});console.log(n);};
  await p.evaluate(()=>{__tt.SET&&(__tt.SET.police=0);__tt.startMode('serbest');});await ff(90);
  await p.waitForFunction(()=>window.KARAKTER&&window.KARAKTER.liste.length===2,null,{timeout:60000}).catch(()=>errs.push('karakterler yüklenmedi'));
  await p.addStyleTag({content:'#guide,.toast{display:none!important}'});
  await p.evaluate(()=>{__tt.car.v=0;__tt.footToggle();});await ff(20);
  console.log('karakter:',await p.evaluate(()=>__tt.FOOT.g.userData.karakter));await shot('1-kerem-dur');
  await p.keyboard.down('KeyW');await ff(25);await shot('2-kerem-yuru');await p.keyboard.up('KeyW');
  await p.keyboard.press('KeyX');await ff(15);console.log('karakter:',await p.evaluate(()=>__tt.FOOT.g.userData.karakter));await shot('3-zeynep-gecis');
  await p.keyboard.down('KeyW');await p.keyboard.down('ShiftLeft');await ff(25);await shot('4-zeynep-kos');await p.keyboard.up('ShiftLeft');await p.keyboard.up('KeyW');
  await ff(20);await shot('5-zeynep-dur');
  console.log(errs.slice(0,8).join('\n')||'hata yok');await b.close();})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
