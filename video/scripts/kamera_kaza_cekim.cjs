// Kamera açıları + gerçekçi kaza güncellemesinin çekimi (yerel sunucusuz; bkz. guncelleme20_cekim.cjs).
// Kullanım: node video/scripts/kamera_kaza_cekim.cjs [sahne] [çıktı klasörü]
const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'../..'),T3=process.env.THREE_DIR||'/tmp/three170/package',OUT=(process.argv[3]||__dirname+'/../public/kamerakaza')+'/';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.glb':'model/gltf-binary','.svg':'image/svg+xml','.webmanifest':'application/json'};
const only=process.argv[2];
async function page(b,ctxOpt){const ctx=await b.newContext(ctxOpt);
  await ctx.route('**/*',async r=>{const u=new URL(r.request().url());let f=null;
    if(u.hostname==='game.local')f=path.join(ROOT,decodeURIComponent(u.pathname));
    else if(u.hostname==='cdn.jsdelivr.net'&&u.pathname.startsWith('/npm/three@0.170.0/'))f=path.join(T3,u.pathname.replace('/npm/three@0.170.0/',''));
    if(f&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':MIME[path.extname(f)]||'application/octet-stream'}});
    return f?r.fulfill({status:404,body:''}):r.abort();});
  const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.on('console',m=>{if(m.type()==='warning'||m.type()==='error')p.errs.push(m.text());});
  await p.addInitScript(()=>{let T=0;const cbs=[];performance.now=()=>T;window.requestAnimationFrame=cb=>{cbs.push(cb);return cbs.length;};window.__noAO=true;window.__tick=ms=>{T+=ms;const l=cbs.splice(0);for(const cb of l)try{cb(T);}catch(e){console.error(e);}};try{localStorage.clear();}catch(_){}});
  await p.goto('http://game.local/rampa/index.html',{waitUntil:'domcontentloaded',timeout:180000});await p.waitForFunction(()=>window.__tepeReady&&window.__GTACAM,null,{timeout:480000});
  await p.evaluate(()=>{for(let i=0;i<10;i++)__tick(33);});
  p.rec=async(name,n,each)=>{fs.rmSync(OUT+name,{recursive:true,force:true});fs.mkdirSync(OUT+name,{recursive:true});for(let i=0;i<n;i++){await p.evaluate(`(${each||'()=>{}'})(${i});__tick(1000/30)`);await p.screenshot({path:OUT+name+'/'+String(i).padStart(4,'0')+'.jpg',type:'jpeg',quality:88});}console.log(name,n);};
  p.ff=async n=>{for(let i=0;i<n;i++)await p.evaluate('__tick(1000/30)');};
  return p;}
const N=+process.env.KARE||1;  // KARE=0.1 → hızlı test (az kare)
const n=k=>Math.max(2,Math.round(k*N));
(async()=>{fs.mkdirSync(OUT,{recursive:true});const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const noui='body.noui *:not(canvas){visibility:hidden!important}';
  const p=await page(b,{viewport:{width:1280,height:720}});await p.addStyleTag({content:noui});await p.evaluate(()=>document.body.classList.add('noui'));
  await p.evaluate(()=>{__tt.SET.police=0;__tt.SET.ultra=true;__tt.startMode('serbest');});await p.ff(120);
  await p.keyboard.down('KeyW');await p.ff(40);
  const views=['yakin','uzak','kaput','tampon','sine'],IDS=['std','yakin','uzak','kaput','tampon','ic','sine'];
  for(const v of views){if(only&&only!==v&&only!=='kamera')continue;
    await p.evaluate(k=>{__GTACAM.car=k;__GTACAM.sine.shot=-1;},IDS.indexOf(v));await p.rec('v_'+v,n(v==='sine'?300:120));}
  await p.keyboard.up('KeyW');
  if(!only||only==='omuz'){await p.evaluate(()=>{__tt.keys.gas=0;const c=__tt.car;c.v=0;c.vel.set(0,0,0);document.getElementById('bFoot').click();__GTACAM.foot=1;});await p.ff(30);
    await p.keyboard.down('KeyW');await p.rec('omuz',n(120),`i=>{if(i===70)window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyD'}));if(i===85)window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyD'}));}`);await p.keyboard.up('KeyW');
    await p.evaluate(()=>{document.getElementById('bFoot').click();__GTACAM.foot=0;});await p.ff(30);}
  if(!only||only==='kaza'){
    // en yakın trafik aracına 14 m geriden 75 km/s ile hedefle; çarpışma oyunun kendi fiziğiyle olur
    for(const [k,view] of [[0,1],[1,2],[2,3]]){if(process.env.KAZA&&!process.env.KAZA.includes(String(k)))continue;
      await p.evaluate(v=>{const T=__tt,c=T.car;c.dmg=0;__GTACAM.car=v;T.keys.gas=0;c.v=0;c.vel.set(0,0,0);window.__ang=[0.5,1.3,0.9][v%3];},view);await p.ff(20);
      await p.rec('kaza'+k,n(160),`i=>{const T=__tt,c=T.car;if(i===0){const a=T.TRAF.cars.filter(a=>(a.y||0)<1&&a.v>1).sort((x,y)=>Math.hypot(x.x-c.pos.x,x.z-c.pos.z)-Math.hypot(y.x-c.pos.x,y.z-c.pos.z))[0];window.__vic=a;}
        const a=window.__vic;if(i<16&&a){const fx=Math.cos(a.yaw),fz=Math.sin(a.yaw),tx=a.x+fx*a.v*(16-i)/30,tz=a.z+fz*a.v*(16-i)/30;if(i===0){c.pos.x=tx-Math.cos(a.yaw+window.__ang)*14;c.pos.z=tz-Math.sin(a.yaw+window.__ang)*14;}
          c.yaw=Math.atan2(tz-c.pos.z,tx-c.pos.x);c.v=21;c.vel.set(Math.cos(c.yaw)*21,0,Math.sin(c.yaw)*21);}}`);
      console.log('dmg',await p.evaluate(()=>{let bad=[];__tt.scene.traverse(o=>{if(o.isMesh&&o.geometry&&o.geometry.attributes.position){const a=o.geometry.attributes.position.array;for(let i=0;i<a.length;i+=5)if(!isFinite(a[i])){bad.push(o.name||o.type);break;}}if(!isFinite(o.position.x)||!isFinite(o.scale.x))bad.push('pos:'+(o.name||o.type));});const c=__tt.camera;return [__tt.car.dmg,bad.slice(0,6).join(','),c.position.toArray().map(v=>v.toFixed(1)).join(' '),c.fov,c.near,__tt.car.pos.toArray().map(v=>v.toFixed(1)).join(' '),__tt.car.state,JSON.stringify(__tt.cam.look)].join(' | ');}));}
  }
  console.log(p.errs.slice(0,8));await b.close();})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
