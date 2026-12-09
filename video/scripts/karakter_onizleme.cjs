// Karakter önizlemesinin ekran görüntüleri (yerel sunucu gerekmez; three.js 0.170 `npm pack` → THREE_DIR).
// Kullanım: node video/scripts/karakter_onizleme.cjs <çıktı klasörü> "k=kerem&cam=on" "k=kerem&cam=yuz&anim=yuru&t=1.3" ...
const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'../..'),T3=process.env.THREE_DIR||'/tmp/three170/package';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const [out,...qs]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=await b.newContext({viewport:{width:+(process.env.W||700),height:+(process.env.H||900)}});
  await ctx.route('**/*',async r=>{const u=new URL(r.request().url());let f=null;
    if(u.hostname==='game.local')f=path.join(ROOT,decodeURIComponent(u.pathname));
    else if(u.hostname==='cdn.jsdelivr.net'&&u.pathname.startsWith('/npm/three@0.170.0/'))f=path.join(T3,u.pathname.replace('/npm/three@0.170.0/',''));
    if(f&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':MIME[path.extname(f)]||'application/octet-stream'}});
    return r.abort();});
  for(const q of qs){const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
    await p.goto('http://game.local/rampa/models/karakter-onizleme.html?dur&'+q);
    try{await p.waitForFunction(()=>window.__ready,null,{timeout:40000});}catch(e){errs.push('zaman aşımı');}
    await p.waitForTimeout(400);const name=q.replace(/[^a-z0-9.]+/gi,'_')+'.png';await p.screenshot({path:path.join(out,name)});
    console.log(name,errs.length?'HATA: '+errs.slice(0,3).join(' | '):'ok');await p.close();}
  await b.close();})();
