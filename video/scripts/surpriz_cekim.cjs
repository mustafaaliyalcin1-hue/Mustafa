// Sürprizler ve gizli kodlar güncellemesinin çekimi (rampa/surpriz.js).
// Yerel sunucu gerekmez: sayfa ve three.js dosyaları Playwright'ın istek yakalamasıyla diskten verilir.
// three.js 0.170: `npm pack three@0.170.0` → THREE_DIR (varsayılan /tmp/three170/package).
// Kullanım: node video/scripts/surpriz_cekim.cjs [sahne]  → video/public/surpriz/<sahne>/0000.jpg ...
const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'../..'),T3=process.env.THREE_DIR||'/tmp/three170/package',OUT=__dirname+'/../public/surpriz/';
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
  await p.goto('http://game.local/rampa/index.html',{waitUntil:'domcontentloaded',timeout:180000});await p.waitForFunction(()=>window.__tepeReady&&window.__srp,null,{timeout:180000});
  await p.evaluate(()=>{for(let i=0;i<10;i++)__tick(33);});
  p.rec=async(name,n,each)=>{fs.rmSync(OUT+name,{recursive:true,force:true});fs.mkdirSync(OUT+name,{recursive:true});for(let i=0;i<n;i++){await p.evaluate(`(${each||'()=>{}'})(${i});__tick(1000/30)`);await p.screenshot({path:OUT+name+'/'+String(i).padStart(4,'0')+'.jpg',type:'jpeg',quality:88});}console.log(name,n);};
  p.ff=async n=>{for(let i=0;i<n;i++)await p.evaluate('__tick(1000/30)');};
  return p;}
// orbit camera around a landmark: a=angle, r=radius, h=height, ly=look height
const ORBIT=`window.__orb=(id,a,r,h,ly)=>{const l=__srp.L.find(q=>q.id===id);const P=l.pos;window.__camHook=cam=>{cam.up.set(0,1,0);cam.position.set(P.x+Math.cos(a)*r,h,P.z+Math.sin(a)*r);cam.lookAt(P.x,ly,P.z);};return P;};
window.__park=(id,d)=>{const l=__srp.L.find(q=>q.id===id);const c=__tt.car;c.pos.set(l.pos.x-d,0,l.pos.z+d*.3);c.v=0;c.vel.set(0,0,0);__tt.CITY.update(c.pos.x,c.pos.z);};`;
(async()=>{fs.mkdirSync(OUT,{recursive:true});const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const noui='body.noui *:not(canvas){visibility:hidden!important}body.noui #big,body.noui #big *,body.noui #srp,body.noui #srp *,body.noui #pops,body.noui #pops *{visibility:visible!important}';
  const p=await page(b,{viewport:{width:1280,height:720}});await p.addStyleTag({content:noui});await p.evaluate(()=>document.body.classList.add('noui'));
  await p.evaluate(()=>{__tt.SET.police=0;__tt.SET.ultra=true;__tt.startMode('serbest');});await p.ff(90);await p.evaluate(ORBIT);
  const want=s=>!only||only===s;
  const scene=async(id,parkD,setup)=>{await p.evaluate(([id,d])=>{__park(id,d);},[id,parkD]);await p.ff(25);};
  if(want('kulce')){await p.evaluate(()=>{const s=__srp.simits.find(s=>s.userData.on);const c=__tt.car;window.__S=s.position.clone();c.pos.set(__S.x-35,0,__S.z);c.v=0;c.vel.set(0,0,0);c.yaw=0;__tt.CITY.update(c.pos.x,c.pos.z);});
    await p.ff(20);
    await p.rec('kulce',120,`i=>{const S=window.__S,a=-.6+i*.012;window.__camHook=cam=>{cam.up.set(0,1,0);cam.position.set(S.x+Math.cos(a)*(5-i*.012),1.6+i*.004,S.z+Math.sin(a)*(5-i*.012));cam.lookAt(S.x,1.4,S.z);};if(i===80){const c=__tt.car;c.pos.set(S.x,0,S.z);}}`);}
  if(want('cay')){await scene('cay',30);await p.rec('cay',120,`i=>{__orb('cay',2.2+i*.01,15-i*.03,3+i*.03,4.2);if(i===70)__srp.L.find(q=>q.id==='cay').hit();}`);}
  if(want('nazar')){await scene('nazar',30);await p.rec('nazar',110,`i=>{__orb('nazar',1.8+i*.008,14-i*.02,5.5,6);if(i===55)__srp.L.find(q=>q.id==='nazar').hit();}`);}
  if(want('dondurma')){await scene('dondurma',8);await p.rec('dondurma',120,`i=>{__orb('dondurma',1.25+i*.004,6.5,2.2,1.8);if(i===60){window.__srp.SAVE.ice=0;__srp.L.find(q=>q.id==='dondurma').hit();}}`);}
  if(want('kedi')){await scene('kedi',12);await p.rec('kedi',80,`i=>{__orb('kedi',2.6+i*.006,2.6,1,0.3);if(i===40)__srp.L.find(q=>q.id==='kedi').hit();}`);}
  if(want('balon')){await scene('balon',20);await p.rec('balon',110,`i=>{__orb('balon',.5+i*.004,40,2,30+i*.15);if(i===60)__srp.L.find(q=>q.id==='balon').hit();}`);}
  if(want('hali')){await scene('hali',15);await p.rec('hali',100,`i=>{const l=__srp.L.find(q=>q.id==='hali'),P=l.pos;window.__camHook=cam=>{const g=l.g.userData.rug.getWorldPosition(new cam.position.constructor());const k=i/100;cam.up.set(0,1,0);cam.position.set(g.x+Math.cos(i*.02)*(9-k*3),g.y+3.5-k*2,g.z+Math.sin(i*.02)*(9-k*3));cam.lookAt(g.x,g.y,g.z);};if(i===50)l.hit();}`);}
  if(want('son')){await scene('son',40);await p.rec('son',100,`i=>{const l=__srp.L.find(q=>q.id==='son'),P=l.pos;window.__camHook=cam=>{cam.up.set(0,1,0);cam.position.set(P.x-60+i*.45,2.6,P.z+2.5);cam.lookAt(P.x+30,4,P.z);};if(i===70)l.hit();}`);}
  if(want('kodlar')){await p.evaluate(()=>{window.__camHook=null;const c=__tt.car;c.pos.set(__tt.CITY.start.x,0,__tt.CITY.start.z);c.yaw=0;c.v=0;c.vel.set(0,0,0);__tt.CITY.update(c.pos.x,c.pos.z);});await p.ff(30);
    await p.rec('kodlar',180,`i=>{const c=__tt.car;const g=__tt.CAR.g.position;window.__camHook=cam=>{const a=2.6+i*.012;cam.up.set(0,1,0);cam.position.set(g.x+Math.cos(a)*11,g.y+3.5,g.z+Math.sin(a)*11);cam.lookAt(g.x,g.y+1.5+(i>120?(i-120)*.08:0),g.z);};
      if(i===5)__srp.tryCode('KEDI');if(i===35)__srp.tryCode('GOKKUSAGI');if(i===65)__srp.tryCode('BALON');if(i===95)__srp.tryCode('KUTLAMA');if(i===125)__srp.tryCode('ZIPZIP');}`);}
  if(want('kar')){await p.evaluate(()=>{const c=__tt.car;c.pos.set(__tt.CITY.start.x,0,__tt.CITY.start.z);c.yaw=0;c.v=0;c.vel.set(0,0,0);__tt.CITY.update(c.pos.x,c.pos.z);window.__camHook=(cam,C)=>{const g=C.g.position;cam.up.set(0,1,0);cam.position.set(g.x-9,g.y+1.6,g.z+2.5);cam.lookAt(g.x+6,g.y+1.2,g.z-3);};__srp.tryCode('KAR');});await p.ff(40);await p.keyboard.down('KeyW');await p.rec('kar',90);await p.keyboard.up('KeyW');}
  if(want('panel')){await p.evaluate(()=>{window.__camHook=null;document.body.classList.remove('noui');for(const id of ['cay','nazar','kedi','balon'])if(!__srp.SAVE.e.includes(id)){__srp.SAVE.e.push(id);}__srp.open();});
    await p.rec('panel',75,`i=>{const inp=document.getElementById('srpIn');if(inp&&i>=20&&i<=30)inp.value='DEVARABA'.slice(0,Math.max(0,i-22));if(i===40)document.querySelector('#srp form button').click();}`);}
  console.log(p.errs.slice(0,3));await b.close();})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
