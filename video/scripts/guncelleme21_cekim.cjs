// Binalar güncellemesi tanıtım çekimi → video/public/guncelleme21/<sahne>/NNNN.jpg  (ONLY=sokak,kus,... ile seçilir) (sunucusuz): node video/scripts/bina_oyun.cjs <çıktı-klasörü> [w] [h]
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
  const OUT2=path.resolve(__dirname,'../public/guncelleme21/');
  const rec=async(name,n,each)=>{const D=OUT2+'/'+name;fs.rmSync(D,{recursive:true,force:true});fs.mkdirSync(D,{recursive:true});for(let i=0;i<n;i++){await p.evaluate(`(${each})(${i},${n});__tick(1000/30)`);await p.screenshot({path:D+'/'+String(i).padStart(4,'0')+'.jpg',type:'jpeg',quality:88});}console.log(name,'ok');};
  const only=process.env.ONLY?process.env.ONLY.split(','):null,want=k=>!only||only.includes(k);
  await p.evaluate(()=>{__tt.car.v=0;window.__C0=[__tt.car.pos.x,__tt.car.pos.z];});
  if(want('sokak'))await rec('sokak',90,`(i,n)=>{const [cx,cz]=__C0,u=i/n;window.__camHook=cam=>{cam.position.set(cx-14+u*40,1.9+u*2,cz+3.5);cam.up.set(0,1,0);cam.lookAt(cx+60+u*40,9+u*6,cz-6);};}`);
  if(want('kus'))await rec('kus',90,`(i,n)=>{const [cx,cz]=__C0,a=-.9+i/n*.8;window.__camHook=cam=>{cam.position.set(cx+35+Math.cos(a)*110,62-i*.12,cz-10+Math.sin(a)*110);cam.up.set(0,1,0);cam.lookAt(cx+35,8,cz-10);};}`);
  if(want('cephe'))await rec('cephe',75,`(i,n)=>{const [cx,cz]=__C0,u=i/n;window.__camHook=cam=>{cam.position.set(cx+20+u*14,1.7,cz-4.6);cam.up.set(0,1,0);cam.lookAt(cx+40+u*14,12-u*6,cz-30);};}`);
  const IN={otel:[[-6,1.7,6],[2,1.6,-2],[6,1,-4]],kafe:[[4,1.7,4.5],[-1,1.6,-.5],[-4,1,-4]],market:[[-1,1.7,6.5],[1,1.7,-1],[2,1.2,-6]],spor:[[6,1.7,5.5],[-1,1.7,0],[-6,1,-5]]};
  for(const k of Object.keys(IN)){if(!want(k))continue;await p.evaluate(k=>{window.__camHook=null;const T=__tt;if(T.INT.on)T.intExit();const c=T.car.pos;const r={x:c.x,z:c.z,nx:0,nz:1,cx:c.x,cz:c.z,name:k,kind:k,col:0x335577,store:true,home:true,door:{x:c.x,z:c.z+8}};
      if(!T.FOOT.on){T.FOOT.on=true;T.FOOT.g.visible=true;}T.bldEnter(k,r);},k);
    for(let i=0;i<40;i++)await p.evaluate('__tick(50)');await p.waitForTimeout(4000);for(let i=0;i<6;i++)await p.evaluate('__tick(33)');
    await rec(k,75,`(i,n)=>{const [a,b,l]=${JSON.stringify(IN[k])},u=i/(n-1),e=u*u*(3-2*u),T=__tt,o=T.INT.o,Y=300;window.__camHook=cam=>{cam.position.set(o.x+a[0]+(b[0]-a[0])*e,Y+a[1]+(b[1]-a[1])*e,o.z+a[2]+(b[2]-a[2])*e);cam.up.set(0,1,0);cam.lookAt(o.x+l[0],Y+l[1],o.z+l[2]);};}`);}
  console.log(JSON.stringify({errs:errs.slice(0,6),car:await p.evaluate(()=>[__tt.car.pos.x,__tt.car.pos.z])}));await b.close();})();
