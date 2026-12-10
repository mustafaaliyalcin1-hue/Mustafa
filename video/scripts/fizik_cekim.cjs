// Fizik motoru tanıtım çekimi (1920x1080, yerel sunucusuz; bkz. kacak_plaka_cekim.cjs). Kareler → video/public/fizik/<sahne>/0000.jpg
// Kullanım: node video/scripts/fizik_cekim.cjs [sahne,..] [çıktı klasörü]   (KARE=0.2 → hızlı deneme, W/H çözünürlük)
// Sahneler: kalkis (çekiş kontrolü kapalı patinaj), drift (el freni + kontra), trafik (yandan çarpma), yaya (bez bebek), direk, esya (koni/varil barikatı), viraj (süspansiyon yatışı)
// Çarpışma anlarında sanal zaman yavaşlar (YAVAS) — kurguda ağır çekim olarak görünür.
const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'../..'),T3=process.env.THREE_DIR||'/tmp/three170/package',OUT=(process.argv[3]||__dirname+'/../public/fizik')+'/';
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary','.svg':'image/svg+xml','.exr':'application/octet-stream','.hdr':'application/octet-stream','.wasm':'application/wasm','.ktx2':'application/octet-stream'};
const only=process.argv[2];const N=+process.env.KARE||1;const n=k=>Math.max(2,Math.round(k*N));
const W=+process.env.W||1920,H=+process.env.H||1080;
(async()=>{fs.mkdirSync(OUT,{recursive:true});
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=await b.newContext({viewport:{width:W,height:H}});
  await ctx.route('**/*',async r=>{const u=new URL(r.request().url());let f=null;
    if(u.hostname==='game.local')f=path.join(ROOT,decodeURIComponent(u.pathname));
    else if(u.hostname==='cdn.jsdelivr.net'&&u.pathname.startsWith('/npm/three@0.170.0/'))f=path.join(T3,u.pathname.replace('/npm/three@0.170.0/',''));
    if(f&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':MIME[path.extname(f)]||'application/octet-stream'}});
    return f?r.fulfill({status:404,body:''}):r.abort();});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,200));});
  await p.addInitScript(()=>{let T=0;const cbs=[];performance.now=()=>T;window.requestAnimationFrame=cb=>{cbs.push(cb);return cbs.length;};window.__noAO=true;window.__tick=ms=>{T+=ms;const l=cbs.splice(0);for(const cb of l)try{cb(T);}catch(e){console.error(e);}};try{localStorage.clear();}catch(_){}});
  await p.goto('http://game.local/rampa/index.html',{waitUntil:'domcontentloaded',timeout:240000});
  await p.waitForFunction(()=>window.__tepeReady&&window.FIZIK,null,{timeout:240000,polling:500});
  await p.addStyleTag({content:'body.noui *:not(canvas){visibility:hidden!important}'});
  await p.evaluate(()=>{const s=document.getElementById('loading');if(s)s.hidden=true;document.body.classList.add('noui');const T=__tt;T.SET.police=0;T.SET.safety=false;T.SET.ultra=true;T.SET.fixq=true;T.startMode('serbest');});
  const ff=async k=>{for(let i=0;i<k;i++)await p.evaluate('__tick(1000/30)');};
  await ff(60);await p.waitForTimeout(5000);await ff(30);
  // kamera: hedefi (araba ya da sabit nokta) yumuşak izler; mod: arka/yan/sabit/yörünge
  await p.evaluate(()=>{const c=__tt.car;window.__spawn={x:c.pos.x,z:c.pos.z,yaw:c.yaw};
    const V=__fz.THREE.Vector3,cp=new V(),lk=new V(),tp=new V();let ilk=true;
    window.KAM={mod:'arka',r:7,y:2.2,ofs:0,yum:4,hedef:null,sabit:null,bak:null,set(o){Object.assign(this,o);ilk=true;}};
    window.__camHook=(cam)=>{window.__kamObj=cam;const K=window.KAM,t=performance.now()/1000;const h=K.hedef?K.hedef():c.pos;let yaw=c.yaw;
      if(K.mod==='sabit'){tp.copy(K.sabit);}
      else if(K.mod==='yorunge'){const a=t*(K.hiz||.25)+K.ofs;tp.set(h.x+Math.cos(a)*K.r,K.y,h.z+Math.sin(a)*K.r);}
      else{if(K.mod==='iz'){const vv=c.vel;if(Math.hypot(vv.x,vv.z)>2){const hy=Math.atan2(vv.z,vv.x);let d=hy-(K.yv??hy);d=Math.atan2(Math.sin(d),Math.cos(d));K.yv=(K.yv??hy)+d*.12;}yaw=K.yv??yaw;}const a=yaw+Math.PI+K.ofs;tp.set(h.x+Math.cos(a)*K.r,h.y+K.y,h.z+Math.sin(a)*K.r);}
      const bk=K.bak?K.bak():h;const k=ilk?1:Math.min(1,(K.yum||4)/30);cp.lerp(tp,k);if(ilk)cp.copy(tp);lk.lerp(bk,ilk?1:Math.min(1,(K.yumB||6)/30));if(ilk)lk.copy(bk);ilk=false;
      cam.position.copy(cp);cam.up.set(0,1,0);cam.lookAt(lk.x,lk.y+.7,lk.z);};});
  const ev=(f,a)=>p.evaluate(f,a);
  const home=async()=>{await ev(()=>{const T=__tt,c=T.car,s=window.__spawn;FIZIK.enkazTemizle();FIZIK.esyaTemizle();for(const k in T.keys)T.keys[k]=0;c.pos.set(s.x,0,s.z);c.yaw=s.yaw;c.v=0;c.vel.set(0,0,0);c.dmg=0;
    Object.assign(FIZIK.ayar,{abs:true,cekis:true,esc:true,yardim:true});for(const b of T.TRAF.cars)if(Math.hypot(b.x-c.pos.x,b.z-c.pos.z)<160&&!b.fz)b.x+=900;});await ff(8);};
  // yavaş: [başlangıç,bitiş,çarpan] — o kare aralığında sanal zaman yavaşlar
  const rec=async(name,k,each,yavas)=>{fs.rmSync(OUT+name,{recursive:true,force:true});fs.mkdirSync(OUT+name,{recursive:true});
    for(let i=0;i<k;i++){const dt=yavas&&i>=n(yavas[0])&&i<n(yavas[1])?1000/30/yavas[2]:1000/30,alt=Math.max(1,Math.round(1/N)); // KARE<1 denemede aynı süreyi az kareyle geçer
      await p.evaluate(`(${each||'()=>{}'})(${i},${N});for(let k=0;k<${alt};k++)__tick(${dt})`);await p.screenshot({path:OUT+name+'/'+String(i).padStart(4,'0')+'.jpg',type:'jpeg',quality:92});}console.log(name,k);};
  const want=s=>!only||only.split(',').includes(s);
  const yakin=async t=>{if(!process.env.HATA)return;console.log(t,'kameraya yakın',JSON.stringify(await ev(()=>{const T3=__fz.THREE,cam=__fz.scene.children.find(o=>o.isCamera)||null;const cp=window.__kamObj.position.clone();
    const out=[];const bb=new T3.Box3();__fz.scene.traverse(o=>{if(!o.isMesh||!o.visible||o.isInstancedMesh)return;bb.setFromObject(o);bb.expandByScalar(1.2);if(bb.containsPoint(cp))out.push([o.name,o.geometry.type,o.material&&o.material.color&&o.material.color.getHexString(),o.parent&&o.parent.name,bb.min.toArray().map(v=>+v.toFixed(1)),bb.max.toArray().map(v=>+v.toFixed(1))]);});return {cp:cp.toArray(),out:out.slice(0,12)};})));};
  const info=async t=>{await yakin(t);console.log(t,JSON.stringify(await ev(()=>({d:FIZIK.durum()&&{hiz:+FIZIK.durum().hiz.toFixed(1),vit:FIZIK.durum().vites},pos:__tt.car.pos.toArray().map(v=>+v.toFixed(1)),govde:FIZIK.govdeler.length,bez:FIZIK.bez.length}))));};

  // 1) Kalkış: çekiş kontrolü kapalı, arka tekerler patinaj — duman + iz; kamera önce yanda alçak, sonra arkadan izler
  if(want('kalkis')){await home();await ev(()=>{FIZIK.ayar.cekis=false;const c=__tt.car;KAM.set({mod:'sabit',sabit:new __fz.THREE.Vector3(c.pos.x+4.5,.9,c.pos.z+5.2),yum:2.5,yumB:5});});
    await rec('kalkis',n(130),`(i,N)=>{const T=__tt;if(i===Math.round(15*N))T.keys.gas=1;if(i===Math.round(75*N))KAM.set({mod:'arka',r:8,y:2.4,yum:3});}`);await info('kalkis');}
  // 2) Drift: 75 km/s'ye kadar hızlan (çekim yok), el freni + direksiyon, sonra kontra
  if(want('drift')){await home();await ev(()=>{__tt.keys.gas=1;Object.assign(FIZIK.ayar,{cekis:false,esc:false});KAM.set({mod:'arka',r:8.5,y:2.6,ofs:.5,yum:2.2});});
    for(let i=0;i<200;i++){await ff(1);if(await ev(()=>FIZIK.durum().hiz>58))break;}
    await ev(()=>{KAM.set({mod:'iz',r:9,y:2.8,ofs:-.35,yum:8,yumB:10,yv:undefined});});
    await rec('drift',n(130),`(i,N)=>{const k=__tt.keys,j=i/N;k.lift=j>=6&&j<15?1:0;k.right=j>=6&&j<27?1:0;k.left=j>=29&&j<40?1:0;k.gas=j<6||j>=13&&j<78?1:0;if(j>=78){k.gas=0;k.brake=1;}}`);await info('drift');}
  // aracı (x,z)'ye +x yönünde, v m/s hızla koy (koşu yolu çekime girmez)
  const kos=(x,z,v)=>ev(([x,z,v])=>{const c=__tt.car;c.pos.set(x,0,z);c.yaw=0;c.v=v;c.vel.set(v,0,0);__tt.keys.gas=1;},[x,z,v]);
  // 3) Trafik: 54 km/s ile yoldan geçen araca tam yandan çarpma (araç gövdeye dönüşür, döner)
  if(want('trafik')){await home();await ev(()=>{const T=__tt,c=T.car,a=T.TRAF.cars.find(a=>!a.fz);a.x=c.pos.x+26;a.z=c.pos.z+.2;a.yaw=Math.PI/2;a.v=0;a.cruise=0;a.hitT=99;a.seg={t:'s',x0:a.x,z0:a.z,x1:a.x,z1:a.z+200,len:200};a.s=0;window.__vic=a;FIZIK.test.trafigiDinamikYap(a);
      KAM.set({mod:'sabit',sabit:new __fz.THREE.Vector3(c.pos.x+40,3,c.pos.z+5.5),yum:2.5,yumB:4});});
    const sp=await ev(()=>window.__spawn);await kos(sp.x,sp.z,15);
    await rec('trafik',n(130),`(i,N)=>{const T=__tt;if(i/N>72){T.keys.gas=0;T.keys.brake=1;}}`,[36,84,3]);await info('trafik');}
  // 4) Yaya: 47 km/s, bez bebek
  if(want('yaya')){await home();const sp=await ev(()=>window.__spawn);await ev(()=>{const T=__tt,c=T.car;const p=T.PEDS.find(p=>p.g.userData.rig&&p.st!=='ragdoll')||T.PEDS[0];p.st='wait';p.t=99;p.i=p.j=0;p.axis=0;p.g.visible=true;p.g.position.set(c.pos.x+24,0,c.pos.z+.5);p.g.rotation.set(0,Math.PI/2,0);window.__pose=p.g.userData.pose;p.g.userData.pose=null;window.__ped=p;
      KAM.set({mod:'sabit',sabit:new __fz.THREE.Vector3(c.pos.x+31,1.7,c.pos.z+7.5),yum:2.5,yumB:5});});
    await kos(sp.x,sp.z,13);await rec('yaya',n(130),`(i,N)=>{const T=__tt,P=window.__ped;if(P.st==='ragdoll'&&!P.g.userData.pose)P.g.userData.pose=window.__pose;if(i/N>54){T.keys.gas=0;T.keys.brake=1;}}`,[40,90,3]);await info('yaya');}
  // 5) Direk: sokak lambası kopup devrilir
  if(want('direk')){await home();const d=await ev(()=>{const T=__tt,c=T.car,L=T.CITY.lamps;let best=null,bd=1e9;const cx=c.pos.x,cz=c.pos.z;
      for(const l of L){const dx=l[0]-cx,dz=l[1]-cz;const s=Math.abs(dz)+Math.abs(dx-45)*.2;if(dx>30&&Math.abs(dz)<9&&s<bd){bd=s;best=l;}}if(!best)return null;
      const sg=best[1]>cz?1:-1;KAM.set({mod:'sabit',sabit:new __fz.THREE.Vector3(best[0]-9,1.8,best[1]-sg*9),yum:2.5,yumB:4});return [best[0],best[1],sg];});
    console.log('direk',d);await kos(d[0]-26,d[1]-d[2]*.9,16);await rec('direk',n(110),`(i,N)=>{const T=__tt;if(i/N>58){T.keys.gas=0;T.keys.brake=1;}}`,[36,84,2.5]);await info('direk');}
  // 6) Eşya: yola dizilmiş koni + varil + bariyer barikatı
  if(want('esya')){await home();const sp=await ev(()=>window.__spawn);await ev(()=>{const T=__tt,c=T.car,x=c.pos.x+30,z=c.pos.z;
      for(let k=-2;k<=2;k++)FIZIK.esyaKoy('bariyer',x,z+k*1.7,Math.PI/2);for(let k=-3;k<=3;k++)FIZIK.esyaKoy('koni',x-6,z+k*1.1);
      FIZIK.esyaKoy('varil',x+2.5,z-1);FIZIK.esyaKoy('varil',x+2.5,z+.2);FIZIK.esyaKoy('varil',x+2.5,z+1.4);FIZIK.esyaKoy('sandik',x+4.5,z-.5);FIZIK.esyaKoy('sandik',x+4.5,z+.5);FIZIK.esyaKoy('sandik',x+4.5,z,0,.66);FIZIK.esyaKoy('koli',x+6,z+1.2);FIZIK.esyaKoy('cop',x+6.5,z-1.5);
      KAM.set({mod:'sabit',sabit:new __fz.THREE.Vector3(x-5,1.6,z+9),yum:2.5,yumB:4});});
    await kos(sp.x,sp.z,16);await rec('esya',n(130),`(i,N)=>{const T=__tt;if(i/N>76){T.keys.gas=0;T.keys.brake=1;}}`,[32,84,2.5]);await info('esya');}
  // 7) Viraj: sert şerit değiştirme; önden-yandan izleyen alçak kamerayla gövde yatışı ve süspansiyon
  if(want('viraj')){await home();await ev(()=>{__tt.keys.gas=1;KAM.set({mod:'arka',r:9,y:1.3,ofs:2.35,yum:14,yumB:14});});
    for(let i=0;i<200;i++){await ff(1);if(await ev(()=>FIZIK.durum().hiz>80))break;}
    await rec('viraj',n(110),`(i,N)=>{const k=__tt.keys,j=i/N;k.gas=1;k.left=(j>=14&&j<23)||(j>=40&&j<46)?1:0;k.right=j>=27&&j<37?1:0;}`);await info('viraj');}
  console.log('hatalar',errs.slice(0,8));await b.close();})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
