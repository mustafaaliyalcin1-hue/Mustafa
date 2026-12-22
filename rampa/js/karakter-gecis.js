/* Kaçak Plaka · sol düğme sütunu + karakter değiştirme (mali: menüden değil, solda hafif üstte bir tuşla; GTA 5'teki gibi şık geçiş)
   window.SOLBTN(id,etiket,ikon,cb) → küçük haritanın altına dikey düğme koyar (iş, karakter...).
   KARGEC.gec(): kamera oyuncudan üç kesik adımda gökyüzüne çıkar, şehrin üstünden kayar, öteki karakterin bulunduğu yere üç adımda iner.
   Her karakter kendi yerinde kalır (localStorage kacakplaka.kpos). Tuş: Tab. Aranırken değişmez (GTA'daki gibi). */
(()=>{
const css=document.createElement('style');
css.textContent=`#solBtn{position:fixed;left:max(16px,env(safe-area-inset-left,0px));top:calc(env(safe-area-inset-top,0px) + 340px);display:flex;flex-direction:column;gap:10px;z-index:30;pointer-events:none}
body.touch #solBtn{top:calc(env(safe-area-inset-top,0px) + 8px);left:calc(max(10px,env(safe-area-inset-left,0px)) + 164px);flex-direction:row;gap:8px}
body.touch #solBtn button{height:40px;width:40px;padding:0;justify-content:center;border-radius:50%}
body.touch #solBtn button span{display:none}
body.touch #solBtn button i{width:auto;height:auto;background:none;font-size:18px}
#solBtn button{pointer-events:auto;display:flex;align-items:center;gap:8px;height:42px;padding:0 14px 0 6px;border-radius:21px;border:1px solid rgba(255,255,255,.16);background:rgba(10,11,14,.72);color:#f2f2f2;font:600 13px/1 Lexend,system-ui,sans-serif;letter-spacing:.04em;cursor:pointer}
#solBtn button i{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:16px;background:rgba(255,255,255,.08)}
#solBtn button.on{border-color:#ffc83d;color:#ffc83d}
#solBtn button.kapali{opacity:.45}
#solBtn kbd{font:500 10px/1 Lexend,system-ui,sans-serif;opacity:.55;margin-left:2px}
body.touch #solBtn kbd{display:none}
#kgVeil{position:fixed;inset:0;pointer-events:none;z-index:25;opacity:0;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 45%,rgba(0,0,0,.55) 100%)}
#kgFlash{position:fixed;inset:0;pointer-events:none;z-index:26;opacity:0;background:#fff}
#kgAd{position:fixed;left:50%;bottom:22%;transform:translateX(-50%);pointer-events:none;z-index:27;opacity:0;text-align:center;color:#fff;font:700 34px/1.1 Lexend,system-ui,sans-serif;letter-spacing:.06em;text-shadow:0 2px 18px rgba(0,0,0,.6)}
#kgAd small{display:block;font:500 15px/1.4 Lexend,system-ui,sans-serif;letter-spacing:.12em;opacity:.8;margin-top:6px}`;
document.head.appendChild(css);

let kol=null;
function kolon(){if(kol)return kol;kol=document.createElement('div');kol.id='solBtn';document.body.appendChild(kol);return kol;}
window.SOLBTN=(id,etiket,ikon,cb,tus)=>{const k=kolon();let b=k.querySelector('[data-id="'+id+'"]');if(b)return b;
  b=document.createElement('button');b.type='button';b.dataset.id=id;b.innerHTML='<i>'+ikon+'</i><span>'+etiket+'</span>'+(tus?'<kbd>'+tus+'</kbd>':'');
  b.addEventListener('click',e=>{e.stopPropagation();cb&&cb();});b.addEventListener('pointerdown',e=>e.stopPropagation());k.appendChild(b);return b;};
function kolGoster(){const T=window.TT;if(!kol||!T)return;const g=T.S.mode==='serbest'&&!T.S.menuDemo;kol.style.display=g&&!T.INT.on?'':'none';}

/* ---- karakter yerleri ---- */
const KEY='kacakplaka.kpos';
const yer=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{};}catch(_){return {};}};
const yerYaz=o=>{try{localStorage.setItem(KEY,JSON.stringify(o));}catch(_){}};
function binada(T,x,z){for(const b of T.CITY.boxes){if(b.w||b.h<.5)continue;if(x>b.x0-.8&&x<b.x1+.8&&z>b.z0-.8&&z<b.z1+.8)return true;}return false;}
function uzakNokta(T,o){const C=T.CITY;for(let k=0;k<80;k++){const a=Math.random()*Math.PI*2,d=320+Math.random()*320,x0=o.x+Math.cos(a)*d,z0=o.z+Math.sin(a)*d;
    const i=C.ci(x0),j=C.cj(z0),s=Math.random()<.5?-1:1,al=14+Math.random()*(C.B-28),dik=Math.random()<.5;
    const x=dik?C.nx(i)+s*(C.HW+1.7):C.nx(i)+al,z=dik?C.nz(j)+al:C.nz(j)+s*(C.HW+1.7);
    if(C.waterAt(x,z,-3))continue;if(C.isLand&&!C.isLand(x,z))continue;return {x,z,yaw:dik?(s>0?Math.PI:0):(s>0?-Math.PI/2:Math.PI/2)};}
  return {x:o.x+300,z:o.z,yaw:0};}

/* ---- ses ---- */
function vin(T,sure,f0,f1,v){const A=T.AU;if(!A||!A.ctx||!A.buf)return;const c=A.ctx,t=c.currentTime;
  const s=c.createBufferSource();s.buffer=A.buf;const b=c.createBiquadFilter();b.type='bandpass';b.Q.value=1.4;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(f1,t+sure);
  const g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+sure*.25);g.gain.exponentialRampToValueAtTime(.001,t+sure);
  s.connect(b);b.connect(g);g.connect(A.m||c.destination);s.start(t,Math.random());s.stop(t+sure+.05);}
function tok(T){const A=T.AU;if(!A||!A.ctx)return;const c=A.ctx,t=c.currentTime,o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(48,t+.25);
  g.gain.setValueAtTime(.5,t);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(g);g.connect(A.m||c.destination);o.start(t);o.stop(t+.32);}

/* ---- geçiş ---- */
const G={on:false,t:0,a:null,b:null,hedef:null,isinlandi:false,eski:null,kes:-1};
const ADIM=[ /* [başlangıç, bitiş, yükseklik başı, yükseklik sonu, konum: 0=eski 1=yeni k=kayma] */
  [0,.55,6,30,'a'],[.55,1.15,70,110,'a'],[1.15,1.8,190,235,'a'],
  [1.8,3.0,235,235,'k'],
  [3.0,3.55,110,80,'b'],[3.55,4.1,34,18,'b'],[4.1,4.6,7,4.2,'b']];
const SON=4.6;
let veil,flash,adEl;
function dom(){if(veil)return;veil=document.createElement('div');veil.id='kgVeil';flash=document.createElement('div');flash.id='kgFlash';adEl=document.createElement('div');adEl.id='kgAd';document.body.append(veil,flash,adEl);}
const ease=x=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2;
function kesme(T,i){const f=flash;f.style.transition='none';f.style.opacity=i===3?'.0':'.55';requestAnimationFrame(()=>{f.style.transition='opacity .28s';f.style.opacity='0';});
  if(i<3)vin(T,.6,500+i*600,3000+i*1500,.5);else if(i===3)vin(T,1.3,1800,400,.35);else vin(T,.55,4200-(i-4)*1200,300,.5);if(i>=4)tok(T);}
function gec(id){const T=window.TT;if(!T||G.on)return;const K=window.KARAKTER;if(!K||!K.liste.length){T.pop('Karakterler yükleniyor…');return;}
  if(T.S.mode!=='serbest'||T.S.menuDemo)return;
  if(T.POL.wanted>0){T.pop('Aranırken karakter değiştiremezsin · önce polisi atlat','red');return;}
  if(!T.FOOT.on){T.pop('Karakter değiştirmek için araçtan in','red');return;}
  if(T.busy()||T.olu()||(window.ADA&&ADA.tekne())){T.pop('Şu an karakter değiştiremezsin','red');return;}
  const L=K.liste,cur=K.aktif;if(!id){const i=L.findIndex(c=>c.id===cur);id=L[(i+1)%L.length].id;}if(id===cur)return;
  const F=T.FOOT,Y=yer();Y[cur]={x:+F.pos.x.toFixed(1),z:+F.pos.z.toFixed(1),yaw:+F.yaw.toFixed(2)};
  let h=Y[id];if(!h||Math.hypot(h.x-F.pos.x,h.z-F.pos.z)<60||T.CITY.waterAt(h.x,h.z,-3))h=uzakNokta(T,F.pos);Y[id]=h;yerYaz(Y);
  dom();G.on=true;G.t=0;G.kes=-1;G.isinlandi=false;G.id=id;G.a={x:F.pos.x,z:F.pos.z};G.b={x:h.x,z:h.z,yaw:h.yaw};
  G.eski=window.__camHook;window.__camHook=kamera;T.releaseAll&&T.releaseAll();
  const cv=document.getElementById('c');G.cv=cv;
  if(cv){cv.style.transition='filter .35s';cv.style.filter='saturate(.18) contrast(1.12) brightness(.92)';}
  veil.style.transition='opacity .35s';veil.style.opacity='1';document.body.classList.add('kgOn');
  const C=L.find(c=>c.id===id);adEl.innerHTML=(C?C.ad:id).toLocaleUpperCase('tr-TR')+'<small>'+(C&&C.meslek?C.meslek:'')+'</small>';
  const b=kol&&kol.querySelector('[data-id="kar"]');if(b)b.classList.add('on');}
function kamera(cam){const T=window.TT;if(!G.on){return;}
  let st=ADIM[ADIM.length-1],i=ADIM.length-1;for(let k=0;k<ADIM.length;k++)if(G.t<ADIM[k][1]){st=ADIM[k];i=k;break;}
  if(i!==G.kes){G.kes=i;kesme(T,i);}
  const u=Math.min(1,Math.max(0,(G.t-st[0])/(st[1]-st[0]))),h=st[2]+(st[3]-st[2])*(st[4]==='k'?u:1-Math.pow(1-u,2));
  let x,z;if(st[4]==='a'){x=G.a.x;z=G.a.z;}else if(st[4]==='b'){x=G.b.x;z=G.b.z;}else{const e=ease(u);x=G.a.x+(G.b.x-G.a.x)*e;z=G.a.z+(G.b.z-G.a.z)*e;}
  const egik=st[4]==='k'?.18:(h<40?.55:.06),ry=i<3?G.t*.12:(i>3?(SON-G.t)*.12:0);
  cam.position.set(x+Math.sin(ry)*h*egik,h,z+Math.cos(ry)*h*egik);cam.up.set(0,1,0);cam.lookAt(x,h<40?1.2:0,z);
  if(cam.fov!==55){cam.fov=55;cam.updateProjectionMatrix();}
  const fg=T.scene.fog;if(fg&&fg.isFog){if(!G.fog)G.fog={n:fg.near,f:fg.far};fg.near=G.fog.n+h*.9;fg.far=G.fog.f+h*1.3;}}
function bitir(T){G.on=false;const fg=T.scene.fog;if(G.fog&&fg&&fg.isFog){fg.near=G.fog.n;fg.far=G.fog.f;}G.fog=null;window.__camHook=G.eski||null;G.eski=null;if(G.cv){G.cv.style.filter='';}veil.style.opacity='0';document.body.classList.remove('kgOn');
  const b=kol&&kol.querySelector('[data-id="kar"]');if(b)b.classList.remove('on');T.snap&&T.snap();
  adEl.style.transition='opacity .4s';adEl.style.opacity='1';setTimeout(()=>{adEl.style.transition='opacity 1.2s';adEl.style.opacity='0';},1900);T.sfx&&T.sfx('chime');}
function tick(T,dt){if(!G.on)return;G.t+=Math.min(dt,.05);
  if(!G.isinlandi&&G.t>2.4){G.isinlandi=true;const F=T.FOOT;F.pos.set(G.b.x,0,G.b.z);F.yaw=G.b.yaw;F.vy=0;window.KARAKTER.sec(G.id);
    /* heroSec bir isim yazısı ve parlama da atar: geçişin üstüne binmesin */
    const bm=document.getElementById('big');if(bm)bm.style.opacity='0';const f=document.getElementById('fade');if(f){f.style.transition='none';f.style.opacity='0';}}
  if(G.t>=SON)bitir(T);}

window.KARGEC={gec,get aktif(){return G.on;},yerler:yer};
addEventListener('keydown',e=>{if(e.code!=='Tab'||e.ctrlKey||e.metaKey||e.altKey)return;const t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'))return;
  const T=window.TT;if(!T||T.S.mode!=='serbest')return;e.preventDefault();if(!e.repeat)gec();},true);

let btn=null,son=performance.now();
function frame(T,simDt,dt){if(!btn){btn=window.SOLBTN('kar','KARAKTER','👤',()=>gec(),'Tab');}
  tick(T,dt);kolGoster();}
(function bekle(){const T=window.TT,S=window.SUC;if(!T||!S||!S.mods){setTimeout(bekle,300);return;}S.mods.push({frame});})();
})();
