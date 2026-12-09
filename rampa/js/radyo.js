/* Kaçak Plaka · araç radyosu
   Araçtayken nokta / virgül tuşu (ya da sol alttaki RADYO düğmesi) kanalı değiştirir. Müzikler hazır şarkı değil: her kanal kendi tarzında
   tarayıcıda anlık üretilir (Web Audio), bu yüzden telifsiz ve hep biraz farklı. "Haber 24" oyundaki son haberleri okur.
   js/suc.js'teki SUC.mods'a bağlanır; sesi oyunun ana ses düğümüne (AU.m) verir, oyunda ses kapalıysa susar. */
(()=>{
const SUC=window.SUC;if(!SUC)return;
const KEY='kacakplaka:radyo';
const ST=[
  {k:'off',name:'Kapalı'},
  {k:'asfalt',name:'Asfalt FM',sub:'gece sürüşü, karanlık synth',bpm:104},
  {k:'gece',name:'Gece Hattı',sub:'yavaş, sakin ritimler',bpm:78},
  {k:'bozkir',name:'Bozkır Radyo',sub:'bağlama tınısı, darbuka',bpm:96},
  {k:'haber',name:'Haber 24',sub:'şehirden son dakika'}];
const RD={i:+(localStorage.getItem(KEY)||1)%ST.length,g:null,next:0,step:0,bar:0,btn:null,toast:null,toastT:0,speak:0,said:new Set(),on:false,seed:1};
const rnd=()=>{RD.seed=(RD.seed*1103515245+12345)&0x7fffffff;return RD.seed/0x7fffffff;};
const mtof=m=>440*Math.pow(2,(m-69)/12);

function bus(T){const A=T.AU;if(!A.ctx||!A.m)return null;if(!RD.g){const c=A.ctx,g=c.createGain();g.gain.value=0;const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=9000;g.connect(lp);lp.connect(A.m);RD.g=g;RD.lp=lp;}return RD.g;}
function note(T,t,f,dur,type,vol,cut){const c=T.AU.ctx,o=c.createOscillator(),e=c.createGain(),fl=c.createBiquadFilter();o.type=type;o.frequency.value=f;fl.type='lowpass';fl.frequency.value=cut||3000;
  e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(vol,t+.008);e.gain.exponentialRampToValueAtTime(.0005,t+dur);o.connect(fl);fl.connect(e);e.connect(RD.g);o.start(t);o.stop(t+dur+.05);}
function pad(T,t,fs,dur,vol){for(const f of fs){const c=T.AU.ctx,o=c.createOscillator(),e=c.createGain();o.type='triangle';o.frequency.value=f;o.detune.value=(Math.random()-.5)*12;
  e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(vol,t+dur*.3);e.gain.linearRampToValueAtTime(0,t+dur);o.connect(e);e.connect(RD.g);o.start(t);o.stop(t+dur+.05);}}
function kick(T,t,v){const c=T.AU.ctx,o=c.createOscillator(),e=c.createGain();o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(42,t+.12);e.gain.setValueAtTime(v,t);e.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(e);e.connect(RD.g);o.start(t);o.stop(t+.32);}
function noise(T,t,dur,f,v,type){const c=T.AU.ctx,s=c.createBufferSource();s.buffer=T.AU.buf;const b=c.createBiquadFilter();b.type=type||'highpass';b.frequency.value=f;const e=c.createGain();
  e.gain.setValueAtTime(v,t);e.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(b);b.connect(e);e.connect(RD.g);s.start(t,Math.random()*1.5);s.stop(t+dur+.02);}
function tom(T,t,f,v){const c=T.AU.ctx,o=c.createOscillator(),e=c.createGain();o.type='sine';o.frequency.setValueAtTime(f*1.6,t);o.frequency.exponentialRampToValueAtTime(f,t+.05);e.gain.setValueAtTime(v,t);e.gain.exponentialRampToValueAtTime(.001,t+.22);o.connect(e);e.connect(RD.g);o.start(t);o.stop(t+.25);}

// her kanal 16'lık adımlarla çalar; akorlar her ölçüde değişir
const PROG={asfalt:[[45,48,52],[41,45,48],[43,47,50],[40,43,47]],gece:[[50,53,57,60],[48,52,55,59],[46,50,53,57],[45,48,52,55]],bozkir:[[50,57],[50,57],[48,55],[50,57]]};
const HIJAZ=[0,1,4,5,7,8,10,12,13,16];
function stepAsfalt(T,t,s,bar,sp){const ch=PROG.asfalt[bar%4];
  if(s%4===0)kick(T,t,.55);if(s%4===2)noise(T,t,.05,7000,.08);if(s%8===4)noise(T,t,.18,1800,.18,'bandpass');
  if(s%2===0)note(T,t,mtof(ch[0]-12),sp*1.8,'sawtooth',.16,500+300*Math.sin(bar*.7+s*.2));
  if(s%16===0)pad(T,t,ch.map(m=>mtof(m+12)),sp*16,.035);
  if(s%3===0&&rnd()<.55)note(T,t,mtof(ch[(s/3|0)%3]+24),sp*1.2,'square',.035,2200);}
function stepGece(T,t,s,bar,sp){const ch=PROG.gece[bar%4];
  if(s===0||s===10)kick(T,t,.4);if(s===4||s===12)noise(T,t,.12,2500,.07,'bandpass');if(s%2===1)noise(T,t,.03,8000,.025);
  if(s===0)pad(T,t,ch.map(mtof),sp*16,.05);
  if(s%4===0&&rnd()<.5)note(T,t,mtof(ch[rnd()*4|0]+12),sp*3,'sine',.07,1800);
  if(s%16===0)noise(T,t,sp*16,4000,.008);}
function stepBozkir(T,t,s,bar,sp){const root=PROG.bozkir[bar%4][0];
  // darbuka: düm-tek-tek düm tek
  if(s===0||s===6)tom(T,t,90,.5);if(s===4||s===10||s===12)tom(T,t,320,.22);if(s%2===1&&rnd()<.4)tom(T,t,520,.07);
  if(s%16===0)note(T,t,mtof(root-12),sp*16,'triangle',.06,600);
  if(s%2===0&&rnd()<.75){const k=Math.floor(4+Math.sin(bar*1.3+s*.4)*3+rnd()*2);const m=root+12+HIJAZ[Math.max(0,Math.min(HIJAZ.length-1,k))];
    note(T,t,mtof(m),sp*2.4,'sawtooth',.06,2600);note(T,t+.004,mtof(m)*2,sp*1.2,'triangle',.02,4000);}}

function speakNews(T){if(!('speechSynthesis' in window))return;const L=(T.NEWS.list||[]).slice(-6).reverse();let item=L.find(n=>!RD.said.has(n.t))||L[0];
  const txt=item?(item.title+'. '+(item.body||'')):'Şehirde sakin bir gece. Trafik akıcı, yollar açık.';if(item)RD.said.add(item.t);
  const u=new SpeechSynthesisUtterance('Haber yirmi dört. '+txt);u.lang='tr-TR';u.rate=1.02;u.volume=T.SET.mute?0:.8;try{speechSynthesis.cancel();speechSynthesis.speak(u);}catch(_){}}

function setStation(T,i){RD.i=(i+ST.length)%ST.length;try{localStorage.setItem(KEY,RD.i);}catch(_){}RD.step=0;RD.bar=0;RD.next=0;RD.seed=(Date.now()&0xffff)+1;
  try{speechSynthesis.cancel();}catch(_){}RD.speak=RD.i&&ST[RD.i].k==='haber'?.6:0;
  const s=ST[RD.i];toast(s.k==='off'?'RADYO KAPALI':s.name.toLocaleUpperCase('tr-TR'),s.sub||'');if(RD.btn)RD.btn.textContent='RADYO · '+s.name;
  // kanal değişince kısa parazit
  if(T.AU.ctx&&bus(T)){const t=T.AU.ctx.currentTime;noise(T,t,.25,1200,.05,'bandpass');}}
function toast(a,b){let d=RD.toast;if(!d){d=RD.toast=document.createElement('div');d.id='radyoToast';
    d.style.cssText='position:fixed;left:calc(env(safe-area-inset-left,0px) + 16px);bottom:calc(env(safe-area-inset-bottom,0px) + 150px);background:rgba(10,11,14,.85);color:#fff;border-left:4px solid #a3e635;padding:8px 14px;z-index:6;pointer-events:none;font:inherit';document.body.appendChild(d);}
  d.innerHTML='<b style="letter-spacing:.05em">'+a+'</b>'+(b?'<div style="font-size:.85em;opacity:.75">'+b+'</div>':'');d.hidden=false;RD.toastT=2.6;}
function button(show){let b=RD.btn;if(!b){if(!show)return;b=RD.btn=document.createElement('button');b.type='button';b.id='radyoBtn';
    b.style.cssText='position:fixed;left:calc(env(safe-area-inset-left,0px) + 16px);bottom:calc(env(safe-area-inset-bottom,0px) + 104px);min-height:38px;padding:0 14px;border:0;border-radius:6px;background:rgba(13,15,20,.78);color:#e5e7eb;font:inherit;font-weight:800;font-size:13px;letter-spacing:.04em;cursor:pointer;touch-action:manipulation;z-index:6;pointer-events:auto';
    b.textContent='RADYO · '+ST[RD.i].name;b.addEventListener('click',e=>{e.stopPropagation();const T=window.TT;if(T)setStation(T,RD.i+1);});document.body.appendChild(b);}
  b.hidden=!show;}
addEventListener('keydown',e=>{if((e.code!=='Period'&&e.code!=='Comma')||e.repeat)return;const T=window.TT;if(!T||!RD.on)return;const a=document.activeElement;if(a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA'))return;setStation(T,RD.i+(e.code==='Period'?1:-1));});

SUC.mods.push({frame(T,simDt,dt,live){
  if(RD.toast&&RD.toastT>0){RD.toastT-=dt;if(RD.toastT<=0)RD.toast.hidden=true;}
  const inCar=live&&!T.FOOT.on&&!T.busy()&&T.S.phase!=='replay';
  if(inCar!==RD.on){RD.on=inCar;if(inCar&&RD.i)toast(ST[RD.i].name.toLocaleUpperCase('tr-TR'),ST[RD.i].sub);if(!inCar)try{speechSynthesis.cancel();}catch(_){}}
  button(inCar);
  const g=bus(T);if(!g)return;const c=T.AU.ctx,s=ST[RD.i],want=inCar&&s.k!=='off'&&s.k!=='haber'&&!T.SET.mute?.55:0;
  g.gain.setTargetAtTime(want,c.currentTime,.25);
  // iç kamerada daha net, dışarıdan arabanın içinden geliyormuş gibi boğuk
  RD.lp.frequency.setTargetAtTime(T.S.camMode===3?12000:2400,c.currentTime,.3);
  if(!inCar||T.SET.mute)return;
  if(s.k==='haber'){RD.speak-=dt;if(RD.speak<=0&&!speechSynthesis.speaking){RD.speak=14;speakNews(T);}return;}
  if(s.k==='off'||c.state!=='running')return;
  const sp=60/s.bpm/4;if(RD.next<c.currentTime-.3)RD.next=c.currentTime+.05;
  while(RD.next<c.currentTime+.25){const st=RD.step%16;
    if(s.k==='asfalt')stepAsfalt(T,RD.next,st,RD.bar,sp);else if(s.k==='gece')stepGece(T,RD.next,st,RD.bar,sp);else stepBozkir(T,RD.next,st,RD.bar,sp);
    RD.step++;if(RD.step%16===0)RD.bar++;RD.next+=sp*(s.k==='gece'&&st%2===0?1.12:s.k==='gece'?.88:1);}}});
SUC.radyo=RD;
})();
