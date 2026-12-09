// İl simgelerini oyunun içinden çeker (sunucusuz): IDS="pamukkale,kapadokya" node video/scripts/simge_oyun.cjs <klasör> [w] [h]
// Her simge için o ile geçilir, simge bloğunun çevresine kamera konur. three.js: THREE_DIR (varsayılan /tmp/three170/package).
const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'../..'),T3=process.env.THREE_DIR||'/tmp/three170/package';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.svg':'image/svg+xml','.hdr':'application/octet-stream'};
(async()=>{const OUT=process.argv[2]||'/tmp/so',W=+(process.argv[3]||1280),H=+(process.argv[4]||720);fs.mkdirSync(OUT,{recursive:true});
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=await b.newContext({viewport:{width:W,height:H}});
  await ctx.route('**/*',async r=>{const u=new URL(r.request().url());let f=null;
    if(u.hostname==='game.local')f=path.join(ROOT,decodeURIComponent(u.pathname));
    else if(u.hostname==='cdn.jsdelivr.net'&&u.pathname.startsWith('/npm/three@0.170.0/'))f=path.join(T3,u.pathname.replace('/npm/three@0.170.0/',''));
    if(f&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':MIME[path.extname(f)]||'application/octet-stream'}});
    return f?r.fulfill({status:404,body:''}):r.abort();});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'||m.text().startsWith('simge'))errs.push(m.text());});
  await p.addInitScript(()=>{let T=0;const cbs=[];performance.now=()=>T;window.requestAnimationFrame=cb=>{cbs.push(cb);return cbs.length;};window.__noAO=true;window.__tick=ms=>{T+=ms;const l=cbs.splice(0);for(const cb of l)try{cb(T);}catch(e){console.error(e.message)}};});
  await p.goto('http://game.local/rampa/index.html',{waitUntil:'domcontentloaded',timeout:180000});await p.waitForFunction(()=>window.__tepeReady,null,{timeout:180000});
  await p.addStyleTag({content:'body.noui *:not(canvas){visibility:hidden!important}'});await p.evaluate(()=>document.body.classList.add('noui'));
  const ids=(process.env.IDS||'pamukkale').split(','),VIEWS=JSON.parse(process.env.VIEWS||'[[38,26,38],[-30,10,34]]'),res=[];
  for(const id of ids){
    const pl=await p.evaluate(id=>{for(const k in __tt.LANDM.defs)for(const d of __tt.LANDM.defs[k])if(d.id===id)return +k;return 0;},id);if(!pl){res.push(id+': yok');continue;}
    const sp=await p.evaluate(pl=>{__tt.SET.police=0;__tt.SET.ultra=true;__tt.IL.cur=pl;__tt.startMode('serbest');return 1;},pl);
    for(let i=0;i<20;i++)await p.evaluate('__tick(33)');
    const s=await p.evaluate(id=>{const s=__tt.landSpots().find(q=>q.d.id===id);if(!s)return null;__tt.car.pos.x=s.cx+40;__tt.car.pos.z=s.cz+40;return [s.cx,s.cz];},id);
    if(!s){res.push(id+': yer yok');continue;}
    await p.waitForTimeout(1500);for(let i=0;i<10;i++)await p.evaluate('__tick(33)');await p.waitForTimeout(2500);
    if(process.env.ORBIT){const N=+process.env.ORBIT,dir=OUT+'/'+id;fs.mkdirSync(dir,{recursive:true});const [R0,Y0,R1,Y1]=JSON.parse(process.env.ORB||'[52,30,40,16]'),a0=Math.random()*0+0.8;
      for(let k=0;k<N;k++){const t=k/(N-1),a=a0+t*1.1,r=R0+(R1-R0)*t,y=Y0+(Y1-Y0)*t;await p.evaluate(([s,a,r,y])=>{window.__camHook=cam=>{cam.position.set(s[0]+Math.cos(a)*r,y,s[1]+Math.sin(a)*r);cam.up.set(0,1,0);cam.lookAt(s[0],6,s[1]);};},[s,a,r,y]);
        await p.evaluate('__tick(33)');await p.screenshot({path:dir+'/'+String(k).padStart(4,'0')+'.jpg',type:'jpeg',quality:88});}
      res.push(id+': orbit '+N);continue;}
    let vi=0;for(const v of VIEWS){await p.evaluate(([s,v])=>{window.__camHook=cam=>{cam.position.set(s[0]+v[0],v[1],s[1]+v[2]);cam.up.set(0,1,0);cam.lookAt(s[0],v[3]!=null?v[3]:5,s[1]);};},[s,v]);
      for(let i=0;i<4;i++)await p.evaluate('__tick(33)');await p.screenshot({path:OUT+'/'+id+'_'+(vi++)+'.jpg',type:'jpeg',quality:85});}
    res.push(id+': ok '+pl);}
  console.log(res.join('\n'));console.log(JSON.stringify({errs:errs.slice(0,8)}));await b.close();})();
