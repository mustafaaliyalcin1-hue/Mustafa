// Fizik motoru oyun içi testi ve çekimi (yerel sunucu gerekmez; three.js 0.170: npm pack → THREE_DIR, varsayılan /tmp/three170/package)
// Kullanım: node video/scripts/fizik_test.cjs <sahne> [kare-klasörü]
//   sahneler: duz (ilk bakış), surus, drift, duvar, trafik, yaya, esya, direk, perf
const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'../..'),T3=process.env.THREE_DIR||'/tmp/three170/package';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.svg':'image/svg+xml','.webmanifest':'application/json','.exr':'application/octet-stream','.hdr':'application/octet-stream','.ktx2':'application/octet-stream','.mp3':'audio/mpeg','.wasm':'application/wasm'};
const sahne=process.argv[2]||'duz',OUT=process.argv[3]||('/tmp/fz_'+sahne);
const W=+(process.env.W||1280),Hh=+(process.env.H||720),DSF=+(process.env.DSF||1);
(async()=>{
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=await b.newContext({viewport:{width:W,height:Hh},deviceScaleFactor:DSF});
  await ctx.route('**/*',async r=>{const u=new URL(r.request().url());let f=null;
    if(u.hostname==='game.local')f=path.join(ROOT,decodeURIComponent(u.pathname));
    else if(u.hostname==='cdn.jsdelivr.net'&&u.pathname.startsWith('/npm/three@0.170.0/'))f=path.join(T3,u.pathname.replace('/npm/three@0.170.0/',''));
    if(f&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':MIME[path.extname(f)]||'application/octet-stream'}});
    return f?r.fulfill({status:404,body:''}):r.abort();});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'){const t=m.text();if(!/Texture has been resized|GPU stall|WebGL/.test(t))errs.push('console: '+t.slice(0,200));}});
  if(sahne!=='perf')await p.addInitScript(()=>{let T=0;const cbs=[];performance.now=()=>T;window.requestAnimationFrame=cb=>{cbs.push(cb);return cbs.length;};window.__noAO=true;window.__tick=ms=>{T+=ms;const l=cbs.splice(0);for(const cb of l)try{cb(T);}catch(e){console.error(e);}};try{localStorage.clear();}catch(_){}});
  await p.goto('http://game.local/rampa/index.html',{waitUntil:'domcontentloaded',timeout:240000});
  await p.waitForFunction(()=>window.__tepeReady&&window.FIZIK,null,{timeout:240000,polling:500});
  const ff=async n=>{if(sahne==='perf')return p.waitForTimeout(n*33);for(let i=0;i<n;i++)await p.evaluate('__tick(1000/30)');};
  let kare=0;fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT,{recursive:true});
  const rec=async(n,each)=>{for(let i=0;i<n;i++){await p.evaluate(`(${each||'()=>{}'})(${i});__tick(1000/30)`);await p.screenshot({path:OUT+'/'+String(kare++).padStart(4,'0')+'.jpg',type:'jpeg',quality:92});}};
  const durum=async()=>console.log(JSON.stringify(await p.evaluate(()=>({d:FIZIK.durum(),pos:__tt.car.pos.toArray().map(v=>+v.toFixed(2)),st:__tt.car.state,v:+__tt.car.v.toFixed(2),govde:FIZIK.govdeler.length,bez:FIZIK.bez.length}))));
  await p.addStyleTag({content:'body.noui *:not(canvas){visibility:hidden!important}'});
  await p.evaluate(()=>{const s=document.getElementById('loading');if(s)s.hidden=true;__tt.SET.police=0;__tt.SET.safety=false;__tt.startMode('serbest');});
  await ff(90);
  if(process.env.NOUI)await p.evaluate(()=>document.body.classList.add('noui'));
  await durum();
  const tus=async(k,v)=>p.evaluate(([k,v])=>{__tt.keys[k]=v;},[k,v]);
  if(sahne==='duz'){await rec(1);}
  else if(sahne==='surus'){await tus('gas',1);await rec(+(process.env.N||120),'i=>{}');await durum();await tus('gas',0);await tus('brake',1);await rec(40);await durum();}
  else if(sahne==='drift'){await tus('gas',1);await ff(110);await durum();await tus('lift',1);await tus('right',1);await rec(25);await tus('lift',0);await rec(60,'i=>{__tt.keys.right=i<20?1:0;__tt.keys.left=i>25&&i<40?1:0;}');await durum();}
  else if(sahne==='trafik'){
    // önümüzde, şeridimizde duran bir trafik aracı (arkadan çarpma); TRAFIK=yan ile yoldan geçen araca yandan
    await p.evaluate((yan)=>{const c=__tt.car,a=__tt.TRAF.cars[0],T=__tt.TRAF.cars[1];for(const b of __tt.TRAF.cars)if(b!==a&&Math.hypot(b.x-c.pos.x,b.z-c.pos.z)<120){b.x+=900;}
      const put=(a,x,z,yaw)=>{a.x=x;a.z=z;a.yaw=yaw;a.v=0;a.cruise=0;a.hitT=99;a.seg={t:'s',x0:x,z0:z,x1:x+Math.cos(yaw)*200,z1:z+Math.sin(yaw)*200,len:200};a.s=0;};
      if(yan)put(a,c.pos.x+30,c.pos.z-3,Math.PI/2);else{put(a,c.pos.x+30,c.pos.z+0.3,0);put(T,c.pos.x+37,c.pos.z+0.1,0);}},process.env.TRAFIK==='yan');
    console.log('yerleşim',JSON.stringify(await p.evaluate(()=>{const c=__tt.car,a=__tt.TRAF.cars[0];return {c:c.pos.toArray(),yaw:c.yaw,a:[a.x,a.z,a.yaw,a.v,a.seg&&a.seg.t,a.tt,a.fz?1:0]};})));
    await ff(3);console.log('3 kare sonra',JSON.stringify(await p.evaluate(()=>{const a=__tt.TRAF.cars[0];return [a.x,a.z,a.yaw,a.v];})));
    await tus('gas',1);await rec(+(process.env.N||110),'i=>{if(i>85)__tt.keys.gas=0;}');await durum();
    console.log('son',JSON.stringify(await p.evaluate(()=>{const a=__tt.TRAF.cars[0];return [a.x,a.z,a.yaw,a.fz?1:0];})));}
  else if(sahne==='yaya'){
    await p.evaluate(()=>{const c=__tt.car;for(const b of __tt.TRAF.cars)if(Math.hypot(b.x-c.pos.x,b.z-c.pos.z)<120)b.x+=900;const p=__tt.PEDS.find(p=>p.g.userData.rig)||__tt.PEDS[0];p.st='wait';p.t=99;p.i=p.j=0;p.axis=0;p.g.visible=true;p.g.position.set(c.pos.x+24,0,c.pos.z+0.4);p.g.rotation.set(0,Math.PI/2,0);window.__ped=p;window.__pose=p.g.userData.pose;p.g.userData.pose=null;});
    await tus('gas',1);await rec(+(process.env.N||100),'i=>{if(i>80){__tt.keys.gas=0;__tt.keys.brake=1;}}');await durum();console.log(await p.evaluate(()=>window.__ped.st));}
  else if(sahne==='duvar'){await tus('gas',1);await rec(+(process.env.N||150),'i=>{__tt.keys.right=i>40&&i<52?1:0;}');await durum();}
  else if(sahne==='esya'){await p.evaluate(()=>{FIZIK.test.ESYA.t=0;});await ff(5);
    const e=await p.evaluate(()=>{const c=__tt.car;let best=null,bd=1e9;for(const D of FIZIK.govdeler){if(D.tur!=='esya')continue;const d=Math.hypot(D.x.x-c.pos.x,D.x.z-c.pos.z);if(d<bd){bd=d;best=D;}}if(!best)return null;
      // eşyaya doğru, 35 m geriden yaklaş
      const dx=best.x.x-c.pos.x,dz=best.x.z-c.pos.z,L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L;c.pos.set(best.x.x-ux*35,0,best.x.z-uz*35);c.yaw=Math.atan2(uz,ux);c.vel.set(0,0,0);return [best.esya,bd];});
    console.log('eşya',e);await tus('gas',1);await rec(+(process.env.N||90));await durum();}
  else if(sahne==='direk'){const e=await p.evaluate(()=>{const c=__tt.car,L=__tt.CITY.lamps;let best=null,bd=1e9;const cx=c.pos.x,cz=c.pos.z;for(const l of L){const dx=l[0]-cx,dz=l[1]-cz;const d=Math.abs(dz)+Math.abs(dx-40)*0.2;if(dx>25&&Math.abs(dz)<9&&d<bd){bd=d;best=l;}}
      if(!best)return null;c.pos.set(best[0]-35,0,cz+(best[1]-cz)*0.9);c.yaw=0;c.vel.set(0,0,0);return best;});console.log('direk',e);await tus('gas',1);await rec(+(process.env.N||90));await durum();}
  else if(sahne==='hata'){
    console.log(JSON.stringify(await p.evaluate(()=>{const c=__tt.car,P=__tt.PEDS,S=__tt.SET;const p=P.find(p=>p.g.userData.rig)||P[0];
      return {safety:S.safety,easy:S.easy,assist:S.assist,peds:P.length,rig:P.filter(p=>p.g.userData.rig).length,p:{st:p.st,vis:p.g.visible,par:p.g.parent&&p.g.parent.type,pos:p.g.position.toArray()},
        tcars:__tt.TCARS.ready,types:__tt.TCARS.types.length,a0:(()=>{const a=__tt.TRAF.cars[0];return {tt:a.tt,ti2:a.ti2,x:a.x,z:a.z};})()};})));
    await p.evaluate(()=>{const c=__tt.car,p=__tt.PEDS.find(p=>p.g.userData.rig);p.st='wait';p.t=99;p.g.visible=true;p.g.position.set(c.pos.x+12,0,c.pos.z+0.4);window.__ped=p;});
    await ff(2);console.log(JSON.stringify(await p.evaluate(()=>{const p=window.__ped;return {st:p.st,vis:p.g.visible,pos:p.g.position.toArray(),wpos:p.g.getWorldPosition(new __tt.scene.position.constructor()).toArray()};})));
    await rec(1);
  }
  else if(sahne==='hiz'){await tus('gas',1);
    for(let k=0;k<8;k++){await ff(10);console.log(JSON.stringify(await p.evaluate(()=>{const V=FIZIK.arac_,c=__tt.car;return {t:performance.now()|0,v:+(V.b.v.length()*3.6).toFixed(1),vit:V.vit,rpm:V.rpm|0,tc:+V.tc.toFixed(2),el:V.el,fren:V.fren,gaz:+V.gaz.toFixed(2),pos:c.pos.toArray().map(x=>+x.toFixed(2)),vel:c.vel.toArray().map(x=>+x.toFixed(2)),
      w:V.wh.map(w=>[+w.kx.toFixed(2),+w.ky.toFixed(2),+w.rho.toFixed(2),w.Fz|0,+w.om.toFixed(1),w.temas?1:0,+w.abs.toFixed(2)]),R:V.P.R,piv:V.wh.map(w=>[w.x.toFixed(2),w.z.toFixed(2),w.y0.toFixed(2)]),keys:JSON.stringify(__tt.keys),tk:JSON.stringify(__tt.touchK),lastInp:null};})));}}
  else if(sahne==='perf'){ // gerçek zamanlı: fizik adımının süresini ölç
    await tus('gas',1);await p.waitForTimeout(4000);
    const r=await p.evaluate(async()=>{const F=window.FIZIK,o=F.arac;let n=0,t=0;F.arac=function(...a){const t0=performance.now();const r=o.apply(this,a);t+=performance.now()-t0;n++;return r;};await new Promise(r=>setTimeout(r,5000));F.arac=o;return {adim:n,ms_adim:t/n,ms_saniye:t/5};});
    console.log('perf',JSON.stringify(r));}
  console.log('hatalar',JSON.stringify(errs.slice(0,8)));
  await b.close();})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
