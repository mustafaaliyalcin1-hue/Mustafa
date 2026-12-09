// Silah modeli önizleme görüntüleri (yerel sunucu gerekmez; dosyalar diskten verilir).
// three.js 0.170: `npm pack three@0.170.0` → THREE_DIR (varsayılan /tmp/three170/package).
// Kullanım: node video/scripts/silah_onizleme.cjs <model> <çıktı klasörü> [görünümler: sag,sol,on,ust,yakin,ucdort,arka] [--isaret]
const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'../..'),T3=process.env.THREE_DIR||'/tmp/three170/package';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const [M,OUT,VS='sag,sol,ucdort,yakin,ust']=process.argv.slice(2).filter(a=>!a.startsWith('--'));const mark=process.argv.includes('--isaret');
(async()=>{fs.mkdirSync(OUT,{recursive:true});const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=await b.newContext({viewport:{width:1200,height:700}});
  await ctx.route('**/*',async r=>{const u=new URL(r.request().url());let f=null;
    if(u.hostname==='game.local')f=path.join(ROOT,decodeURIComponent(u.pathname));
    else if(u.hostname==='cdn.jsdelivr.net'&&u.pathname.startsWith('/npm/three@0.170.0/'))f=path.join(T3,u.pathname.replace('/npm/three@0.170.0/',''));
    if(f&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':MIME[path.extname(f)]||'application/octet-stream'}});
    return f?r.fulfill({status:404,body:''}):r.abort();});
  for(const v of VS.split(',')){const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{const t=m.text();if((m.type()==='error'||m.type()==='warning')&&!/Failed to load resource|silah modeli yüklenemedi|GL Driver|willReadFrequently/.test(t))errs.push(t);});
    await p.goto(`http://game.local/rampa/models/silahlar/onizleme.html?m=${M}&v=${v}${mark?'&isaret':''}`);
    try{await p.waitForFunction(()=>window.__ok,null,{timeout:120000});}catch(e){errs.push('zaman aşımı');}
    await p.waitForTimeout(600);const f=path.join(OUT,`${M}_${v}.png`);await p.screenshot({path:f});
    const info=await p.evaluate(()=>[window.__ok,window.__info]);console.log(v,f,JSON.stringify(info),errs.length?'HATALAR: '+errs.slice(0,5).join(' | '):'');await p.close();}
  await b.close();})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
