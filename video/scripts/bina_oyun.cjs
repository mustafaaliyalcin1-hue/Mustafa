// Oyunun içinden bina görüntüleri (sunucusuz): node video/scripts/bina_oyun.cjs <çıktı-klasörü> [w] [h]
// Kameralar __camHook ile şehirde sabit noktalara konur. three.js: THREE_DIR (varsayılan /tmp/three170/package).
const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'../..'),T3=process.env.THREE_DIR||'/tmp/three170/package';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.svg':'image/svg+xml','.webmanifest':'application/json','.exr':'application/octet-stream','.hdr':'application/octet-stream'};
(async()=>{const OUT=process.argv[2]||'/tmp/bo',W=+(process.argv[3]||1280),H=+(process.argv[4]||720);fs.mkdirSync(OUT,{recursive:true});
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=await b.newContext({viewport:{width:W,height:H}});
  await ctx.route('**/*',async r=>{const u=new URL(r.request().url());let f=null;
    if(u.hostname==='game.local')f=path.join(ROOT,decodeURIComponent(u.pathname));
    else if(u.hostname==='cdn.jsdelivr.net'&&u.pathname.startsWith('/npm/three@0.170.0/'))f=path.join(T3,u.pathname.replace('/npm/three@0.170.0/',''));
    if(f&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':MIME[path.extname(f)]||'application/octet-stream'}});
    return f?r.fulfill({status:404,body:''}):r.abort();});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
  await p.addInitScript(()=>{let T=0;const cbs=[];performance.now=()=>T;window.requestAnimationFrame=cb=>{cbs.push(cb);return cbs.length;};window.__noAO=true;window.__tick=ms=>{T+=ms;const l=cbs.splice(0);for(const cb of l)try{cb(T);}catch(e){console.error(e);}};try{localStorage.clear();}catch(_){}});
  await p.goto('http://game.local/rampa/index.html',{waitUntil:'domcontentloaded',timeout:180000});await p.waitForFunction(()=>window.__tepeReady,null,{timeout:180000}).catch(e=>{console.log('HATA',errs.join(' | '));process.exit(1);});
  await p.addStyleTag({content:'body.noui *:not(canvas){visibility:hidden!important}'});await p.evaluate(()=>document.body.classList.add('noui'));
  await p.evaluate(()=>{__tt.SET.police=0;__tt.SET.ultra=true;__tt.startMode('serbest');});
  for(let i=0;i<60;i++)await p.evaluate('__tick(33)');await p.waitForTimeout(+(process.env.WAIT||2500));for(let i=0;i<10;i++)await p.evaluate('__tick(33)');
  const shots=JSON.parse(process.env.SHOTS||'[["sokak",[0,1.7,-20],[40,8,-10]],["kus",[-60,70,-120],[40,10,40]],["kose",[12,2,30],[60,14,60]]]');
  for(const [ad,pos,look] of shots){await p.evaluate(([pos,look])=>{const c=__tt.car.pos;window.__camHook=cam=>{cam.position.set(c.x+pos[0],pos[1],c.z+pos[2]);cam.up.set(0,1,0);cam.lookAt(c.x+look[0],look[1],c.z+look[2]);};},[pos,look]);
    for(let i=0;i<4;i++)await p.evaluate('__tick(33)');await p.screenshot({path:OUT+'/'+ad+'.png'});}
  console.log(JSON.stringify({errs:errs.slice(0,6),car:await p.evaluate(()=>[__tt.car.pos.x,__tt.car.pos.z])}));await b.close();})();
