// Bina modeli önizleme görüntüsü (sunucusuz): node video/scripts/bina_onizleme.cjs "f=ic-market&cam=0" /tmp/out.png [genişlik] [yükseklik]
// three.js 0.170: `npm pack three@0.170.0` → THREE_DIR (varsayılan /tmp/three170/package).
const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'../..'),T3=process.env.THREE_DIR||'/tmp/three170/package';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
(async()=>{const q=process.argv[2]||'f=ic-market',out=process.argv[3]||'/tmp/bina.png',W=+(process.argv[4]||1280),H=+(process.argv[5]||720);
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=await b.newContext({viewport:{width:W,height:H}});
  await ctx.route('**/*',async r=>{const u=new URL(r.request().url());let f=null;
    if(u.hostname==='game.local')f=path.join(ROOT,decodeURIComponent(u.pathname));
    else if(u.hostname==='cdn.jsdelivr.net'&&u.pathname.startsWith('/npm/three@0.170.0/'))f=path.join(T3,u.pathname.replace('/npm/three@0.170.0/',''));
    if(f&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':MIME[path.extname(f)]||'application/octet-stream'}});
    return f?r.fulfill({status:404,body:''}):r.abort();});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
  await p.goto('http://game.local/rampa/models/binalar/onizleme.html?'+q,{timeout:120000});
  await p.waitForFunction(()=>window.__ready||window.__err,null,{timeout:120000});await p.waitForTimeout(1500);
  await p.screenshot({path:out});console.log(JSON.stringify({stats:await p.evaluate(()=>window.__stats),calls:await p.evaluate(()=>window.__calls),err:await p.evaluate(()=>window.__err),errs:errs.slice(0,5)}));await b.close();})();
