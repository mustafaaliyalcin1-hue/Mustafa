// Oyunun içinden iç mekân görüntüleri (her tür: oyun kamerası, omuz üstü, köşe kamerası) (sunucusuz): node video/scripts/bina_oyun.cjs <çıktı-klasörü> [w] [h]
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
  await p.goto('http://game.local/rampa/index.html',{waitUntil:'domcontentloaded',timeout:180000});await p.waitForFunction(()=>window.__tepeReady,null,{timeout:180000});
  await p.addStyleTag({content:'body.noui *:not(canvas){visibility:hidden!important}'});await p.evaluate(()=>document.body.classList.add('noui'));
  await p.evaluate(()=>{__tt.SET.police=0;__tt.SET.ultra=true;__tt.startMode('serbest');});
  for(let i=0;i<60;i++)await p.evaluate('__tick(33)');await p.waitForTimeout(2500);for(let i=0;i<10;i++)await p.evaluate('__tick(33)');
  const kinds=(process.env.KINDS||"market,kafe,spor,otel").split(",");
  await p.evaluate(()=>{__tt.car.v=0;});
  for(const k of kinds){const ok=await p.evaluate(k=>{const T=__tt;if(T.INT&&T.INT.on)T.intExit();const c=T.car.pos;const r={x:c.x,z:c.z,nx:0,nz:1,cx:c.x,cz:c.z,name:k,kind:k,col:0x335577,store:true,home:true,door:{x:c.x,z:c.z+8}};
      if(!T.FOOT.on){T.FOOT.on=true;T.FOOT.g.visible=true;T.FOOT.pos.set(c.x,0,c.z+6);}T.bldEnter(k,r);return T.INT.on;},k);
    for(let i=0;i<40;i++)await p.evaluate('__tick(50)');await p.waitForTimeout(3000);for(let i=0;i<6;i++)await p.evaluate('__tick(33)');
    await p.screenshot({path:OUT+'/'+k+'-0.png'});
    for(const n of [1,2]){await p.keyboard.press('KeyC');for(let i=0;i<20;i++)await p.evaluate('__tick(33)');await p.screenshot({path:OUT+'/'+k+'-'+n+'.png'});}
    await p.keyboard.down('KeyW');for(let i=0;i<25;i++)await p.evaluate('__tick(33)');await p.keyboard.up('KeyW');await p.screenshot({path:OUT+'/'+k+'-yuru.png'});
    await p.keyboard.press('KeyC');await p.keyboard.press('KeyC');await p.keyboard.press('KeyC');await p.keyboard.press('KeyC');}
  console.log(JSON.stringify({errs:errs.slice(0,6),car:await p.evaluate(()=>[__tt.car.pos.x,__tt.car.pos.z])}));await b.close();})();
