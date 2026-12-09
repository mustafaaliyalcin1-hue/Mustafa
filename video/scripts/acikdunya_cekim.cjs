// Açık dünya suç özellikleri (araba çalma, boyacı, mülk, sokak yarışı, soygun, barikat, radyo) tanıtım çekimi.
// Yerel sunucu gerekmez: sayfa ve three.js dosyaları Playwright'ın istek yakalamasıyla diskten verilir.
// three.js 0.170: `npm pack three@0.170.0` → THREE_DIR (varsayılan /tmp/three170/package).
// Kullanım: node video/scripts/acikdunya_cekim.cjs [sahne]  (calma|boyaci|mulk|yaris|soygun|barikat|radyo)
const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'../..'),T3=process.env.THREE_DIR||'/tmp/three170/package',OUT=__dirname+'/../public/acikdunya/';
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

const nearestTraffic=`(()=>{const F=TT.FOOT;let b=null,bd=1e9;for(const a of TT.TRAF.cars){if(a.voltra)continue;const d=Math.hypot(a.x-F.pos.x,a.z-F.pos.z);if(d<bd){bd=d;b=a;}}return b;})()`;
const tp=`(x,z,yaw,v)=>{const c=TT.car;c.pos.set(x,c.pos.y,z);c.yaw=yaw;TT.basisQuat(c.q,new TT.THREE.Vector3(Math.cos(yaw),0,Math.sin(yaw)),TT.AY);c.v=v||0;c.vel.set(Math.cos(yaw)*(v||0),0,Math.sin(yaw)*(v||0));TT.PREV.p.copy(c.pos);TT.PREV.q.copy(c.q);TT.cam.head=yaw;TT.snap();}`;
(async()=>{fs.mkdirSync(OUT,{recursive:true});const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p=await page(b,{viewport:{width:1280,height:720}});
  await p.addStyleTag({content:'#guide,#pops{display:none!important}'});
  await p.evaluate(()=>{__tt.SET.police=2;__tt.SET.ultra=true;__tt.startMode('serbest');TT.CAREER.money=60000;});await p.ff(120);
  await p.evaluate(`window.__tp=${tp}`);
  const sc=only||'calma';
  if(sc==='calma'){await p.evaluate(()=>{TT.footToggle();});await p.ff(10);
    await p.evaluate(`(()=>{const a=${nearestTraffic};window.__a=a;a.v=0;a.hitT=6;const F=TT.FOOT;F.pos.set(a.x-Math.sin(a.yaw)*2.4-Math.cos(a.yaw)*1.5,0,a.z+Math.cos(a.yaw)*2.4-Math.sin(a.yaw)*1.5);F.yaw=F.cam=a.yaw+0.5;})()`);await p.ff(6);
    await p.rec('calma',150,`i=>{if(i<40){__a.v=0;__a.hitT=6;}if(i===40)TT.footToggle();if(i===62){window.__kd=1;}if(window.__kd)__tt.keys.gas=true;}`);await p.evaluate(()=>{__tt.keys.gas=false;});}
  if(sc==='boyaci'){await p.ff(5);await p.evaluate(()=>{TT.POL.wanted=0;TT.polWant(2,'Hız sınırını aştın');const s=SUC.state.shops.find(s=>s.kind==='boya');__tp(s.x-34,s.z+3.2,0,12);window.__s=s;});await p.ff(2);
    await p.rec('boyaci',120,`i=>{if(i<60)TT.bigMsg('','',1);const c=TT.car;if(c.pos.x<__s.x+2)c.v=Math.max(c.v,11);else c.v*=.9;}`);}
  if(sc==='mulk'){await p.evaluate(()=>{TT.footToggle();});await p.ff(40);
    await p.evaluate(()=>{const F=TT.FOOT,L=[...SUC.mulk.M.signs.values()].filter(s=>!SUC.mulk.owned.has(s.id));const s=L.sort((a,b)=>b.ty.price-a.ty.price)[0];F.pos.set(s.x+1.2,0,s.z-2.6);F.yaw=F.cam=Math.PI/2;});await p.ff(20);
    await p.rec('mulk',100,`i=>{if(i===40)document.getElementById('mulkBtn').click();}`);}
  if(sc==='yaris'){await p.ff(5);await p.evaluate(()=>{const c=TT.car;const s=[...SUC.yaris.spots.values()].sort((a,b)=>Math.hypot(a.x-c.pos.x,a.z-c.pos.z)-Math.hypot(b.x-c.pos.x,b.z-c.pos.z))[0];__tp(s.x-3,s.z-3,0,0);});await p.ff(15);
    await p.rec('yaris',170,`i=>{if(i===10)document.getElementById('yarisBtn').click();if(i>98)__tt.keys.gas=true;}`);await p.evaluate(()=>{__tt.keys.gas=false;});}
  if(sc==='soygun'){await p.evaluate(()=>{TT.footToggle();});await p.ff(30);
    await p.evaluate(()=>{const F=TT.FOOT;const L=TT.REST.list.concat(TT.STORE.list).filter(r=>r.door);const r=L.sort((a,b)=>Math.hypot(a.door.x-F.pos.x,a.door.z-F.pos.z)-Math.hypot(b.door.x-F.pos.x,b.door.z-F.pos.z))[0];
      const w=[...__tt.CB.own][0]||'tabanca';__tt.CB.own.add(w);__tt.cbEquip(w);F.pos.set(r.door.x+r.nx*5.5,0,r.door.z+r.nz*5.5);F.yaw=F.cam=Math.atan2(-r.nz,-r.nx)+1.1;});await p.ff(15);
    await p.rec('soygun',140,`i=>{if(i===20)document.getElementById('soyBtn').click();const q=SUC.soygun.run;if(q&&i>30)q.t+=0.12;}`);}
  if(sc==='barikat'){await p.ff(5);await p.evaluate(()=>{const C=TT.CITY,c=TT.car;const j=C.cj(c.pos.z);const z=C.nz(j)+1.0;let i=C.ci(c.pos.x);for(let k=0;k<20;k++){if(!C.edgeClosed(i+k,j,0)&&!C.edgeClosed(i+k+1,j,0)&&!C.edgeClosed(i+k+2,j,0)&&!C.edgeClosed(i+k+3,j,0)){i=i+k;break;}}
      __tp(C.nx(i)+56,z,0,22);window.__z=z;TT.polWant(3,'Silahlı soygun');SUC.soygun.barT=0;});
    await p.rec('barikat',130,`i=>{TT.POL.wanted=3;if(i<70)TT.bigMsg('','',1);const c=TT.car,b=SUC.soygun.bars[0];c.pos.z+=(__z-c.pos.z)*.3;c.yaw=0;c.steer=0;TT.basisQuat(c.q,new TT.THREE.Vector3(1,0,0),TT.AY);if(!b||c.pos.x<b.x-2)c.v=Math.max(c.v,22);c.vel.set(c.v,0,0);}`);}
  if(sc==='radyo'){await p.mouse.click(5,700);await p.ff(5);await p.evaluate(()=>{__tt.keys.gas=true;});
    await p.rec('radyo',90,`i=>{if(i===15||i===55)document.getElementById('radyoBtn').click();}`);await p.evaluate(()=>{__tt.keys.gas=false;});}
  console.log(sc,p.errs.slice(0,3));await b.close();})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
