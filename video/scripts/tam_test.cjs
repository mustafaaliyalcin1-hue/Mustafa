// Kaçak Plaka uçtan uca duman testi. Kullanım: node video/scripts/tam_test.cjs <senaryo-dosyası.js> [masa|telefon|ipad] [çıktı klasörü]
// Senaryo dosyası: module.exports=async({p,ff,shot,log,errs})=>{...}
const {chromium,devices}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'../..'),T3=process.env.THREE_DIR||'/tmp/three170/package';
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary','.svg':'image/svg+xml','.exr':'application/octet-stream','.hdr':'application/octet-stream','.wasm':'application/wasm','.ktx2':'application/octet-stream','.webmanifest':'application/json','.mp3':'audio/mpeg'};
const SC=path.resolve(process.argv[2]),DEV=process.argv[3]||'masa',OUT=(process.argv[4]||'/tmp/tt/'+DEV)+'/';
(async()=>{fs.mkdirSync(OUT,{recursive:true});
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const DV={telefon:'iPhone 13',telefonY:'iPhone 13 landscape',ipad:'iPad (gen 7)',ipadY:'iPad (gen 7) landscape',android:'Pixel 7',androidY:'Pixel 7 landscape'};
  const opt=DV[DEV]?{...devices[DV[DEV]]}:{viewport:{width:+process.env.W||1280,height:+process.env.H||720}};
  if(opt.deviceScaleFactor)opt.deviceScaleFactor=1;
  const ctx=await b.newContext(opt);
  await ctx.route('**/*',async r=>{const u=new URL(r.request().url());let f=null;
    if(u.hostname==='game.local')f=path.join(ROOT,decodeURIComponent(u.pathname));
    else if(u.hostname==='cdn.jsdelivr.net'&&u.pathname.startsWith('/npm/three@0.170.0/'))f=path.join(T3,u.pathname.replace('/npm/three@0.170.0/',''));
    if(f&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':MIME[path.extname(f)]||'application/octet-stream'}});
    if(f)console.log('404',u.pathname);
    return f?r.fulfill({status:404,body:''}):r.abort();});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push('PAGE '+e.message+' '+(e.stack||'').split('\n').slice(1,3).join('|')));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.type()+' '+m.text().slice(0,300));});
  const virt=process.env.REAL?false:true;
  await p.addInitScript(v=>{if(v){let T=0;const cbs=[];performance.now=()=>T;window.requestAnimationFrame=cb=>{cbs.push(cb);return cbs.length;};window.__tick=ms=>{T+=ms;const l=cbs.splice(0);for(const cb of l)try{cb(T);}catch(e){console.error('RAF',e&&e.message,e&&e.stack&&e.stack.split('\n')[1]);}};}window.__noAO=true;try{localStorage.clear();}catch(_){}},virt);
  const t0=Date.now();
  await p.goto('http://game.local/rampa/index.html'+(process.env.Q||''),{waitUntil:'domcontentloaded',timeout:180000});
  await p.waitForFunction(()=>window.__tepeReady,null,{timeout:300000,polling:500});
  console.log('hazır',((Date.now()-t0)/1000).toFixed(0),'sn');
  // FAST: çizim yalnız ekran görüntüsünden önce (yazılımsal GPU'da bir kare ~2 sn sürüyor); benzetim her karede çalışır
  if(process.env.FAST!=='0')await p.evaluate(()=>{const R=__tt.renderer,o=R.render.bind(R);window.__draw=0;R.render=(s,c)=>{if(window.__draw)o(s,c);};});
  const ff=async k=>{for(let i=0;i<k;i+=10)await p.evaluate(n=>{for(let j=0;j<n;j++)__tick(1000/30);},Math.min(10,k-i));};
  let si=0;const shot=async n=>{await p.evaluate(()=>{window.__draw=1;__tick(1000/30);window.__draw=0;});await p.screenshot({path:OUT+String(++si).padStart(2,'0')+'-'+n+'.jpg',type:'jpeg',quality:80,timeout:240000});};
  const log=(...a)=>console.log(...a);
  try{await require(SC)({p,ff,shot,log,errs,DEV});}catch(e){console.log('SENARYO HATA',e.message);await shot('hata').catch(()=>{});}
  const u=[...new Set(errs)];console.log('HATALAR',u.length);for(const e of u.slice(0,40))console.log(' -',e);
  await b.close();})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
