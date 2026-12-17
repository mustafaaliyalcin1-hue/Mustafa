const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');const fs=require('fs'),path=require('path');
const OUT=process.argv[2]||'/tmp/bake/out';const ONLY=process.argv[3];
const V=JSON.parse(fs.readFileSync('/tmp/bake/variants.json','utf8'));
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const ctx=await b.newContext();
 await ctx.route('**/*',r=>{const u=new URL(r.request().url());let f=null;if(u.pathname.startsWith('/three/'))f='/tmp/three170/package/'+u.pathname.slice(7);else if(u.pathname.startsWith('/ph/'))f='/tmp/ph/'+u.pathname.slice(4);else f='/tmp/bake'+u.pathname;
  if(fs.existsSync(f))return r.fulfill({body:fs.readFileSync(f),headers:{'content-type':f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':'application/octet-stream'}});return r.fulfill({status:404,body:''});});
 const p=await ctx.newPage();p.on('pageerror',e=>console.log('PE',e.message));p.on('console',m=>{if(m.type()==='error')console.log('CE',m.text());});
 await p.goto('http://bake.local/index.html');await p.waitForFunction(()=>window.ready,null,{timeout:300000,polling:500});
 for(const v of V){if(ONLY&&v.ad!==ONLY)continue;const r=await p.evaluate(v=>window.bake(v),v);const d=path.join(OUT,v.ad);fs.mkdirSync(d,{recursive:true});
  for(const k of ['px','nx','pz','nz'])fs.writeFileSync(path.join(d,k+'.jpg'),Buffer.from(r[k].split(',')[1],'base64'));console.log(v.ad,r.W,r.D,r.H);}
 await b.close();})();
