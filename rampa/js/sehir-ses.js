/* Şehir sesleri (Kaçak Plaka) — hepsi Web Audio ile üretilir, ses dosyası yok.
   kur({AU, cars:()=>TRAF.cars, dinleyici:()=>camera, acik:()=>bool, gunduz:()=>bool})
     AU: oyunun ses nesnesi (AU.ctx, AU.m ana kazanç); ctx oyuncu ilk dokunduğunda açılır, bu modül onu bekler.
   Ne yapar:
     - şehir uğultusu (uzak trafik), yakından geçen araçların motor + lastik sesi (en yakın 4 araç, yön ve Doppler ile)
     - gündüz kuş cıvıltısı, arada uzaktan korna
   window.SEHIRSES.korna(x, z, uzun) : bir noktadan korna çalar (trafik tepkileri kullanır) */
export function kur(o){
  let S=null;const cars=o.cars;
  const init=()=>{const ctx=o.AU.ctx;if(!ctx||!o.AU.m)return false;
    const out=ctx.createGain();out.gain.value=0;out.connect(o.AU.m);
    // kahverengi gürültü (uğultu için yumuşak)
    const n=ctx.sampleRate*3,bb=ctx.createBuffer(1,n,ctx.sampleRate),d=bb.getChannelData(0);let l=0;for(let i=0;i<n;i++){l=(l+.02*(Math.random()*2-1))/1.02;d[i]=l*3.5;}
    const loop=(buf,type,f,q,g)=>{const s=ctx.createBufferSource();s.buffer=buf;s.loop=true;s.loopStart=Math.random();const b=ctx.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const gn=ctx.createGain();gn.gain.value=g;s.connect(b);b.connect(gn);gn.connect(out);s.start();return {b,gn};};
    const hum=loop(bb,'lowpass',170,.3,.5),far=loop(o.AU.buf,'bandpass',420,.45,.012);
    // geçen araç sesleri: 4 ses (motor testere dişi + lastik gürültüsü), yönlü
    const V=[];for(let k=0;k<4;k++){const g=ctx.createGain();g.gain.value=0;const pan=ctx.createStereoPanner?ctx.createStereoPanner():null;
      const os=ctx.createOscillator();os.type='sawtooth';os.frequency.value=55;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=260;const og=ctx.createGain();og.gain.value=.5;os.connect(lp);lp.connect(og);og.connect(g);os.start();
      const ns=ctx.createBufferSource();ns.buffer=o.AU.buf;ns.loop=true;const nb=ctx.createBiquadFilter();nb.type='bandpass';nb.frequency.value=700;nb.Q.value=.6;const ng=ctx.createGain();ng.gain.value=.9;ns.connect(nb);nb.connect(ng);ng.connect(g);ns.start(0,Math.random()*1.5);
      if(pan){g.connect(pan);pan.connect(out);}else g.connect(out);V.push({g,pan,os,nb,car:null});}
    S={ctx,out,hum,far,V,t:0,kus:3+Math.random()*5,kor:12+Math.random()*20};return true;};
  const _f={x:0,z:0};
  const yon=(cam,x,z)=>{// dinleyiciye göre sağ/sol (-1..1) ve uzaklık
    const dx=x-cam.position.x,dz=z-cam.position.z,dd=Math.hypot(dx,dz)||1;const e=cam.matrixWorld.elements;// kameranın sağ ekseni: e[0],e[2]
    const rx=e[0],rz=e[2],rl=Math.hypot(rx,rz)||1;return {p:Math.max(-1,Math.min(1,(dx*rx+dz*rz)/rl/dd)),d:dd};};
  const korna=(x,z,uzun)=>{if(!S||!o.acik())return;const cam=o.dinleyici(),{p,d}=yon(cam,x,z);if(d>260)return;const ctx=S.ctx,t=ctx.currentTime,len=uzun?.7:.22+Math.random()*.15;
    const g=ctx.createGain(),vol=Math.min(.22,3.2/(4+d));g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.02);g.gain.setValueAtTime(vol,t+len);g.gain.exponentialRampToValueAtTime(.0001,t+len+.08);
    const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=d>60?1100:2600;lp.connect(g);
    let last=g;if(ctx.createStereoPanner){const pn=ctx.createStereoPanner();pn.pan.value=p*.8;g.connect(pn);last=pn;}last.connect(S.out);
    const b=380+Math.random()*80;for(const f of [b,b*1.26]){const os=ctx.createOscillator();os.type='square';os.frequency.value=f;const og=ctx.createGain();og.gain.value=.35;os.connect(og);og.connect(lp);os.start(t);os.stop(t+len+.12);}
    if(!uzun&&Math.random()<.35){setTimeout(()=>korna(x,z,false),260);}};
  const kus=()=>{const ctx=S.ctx,t0=ctx.currentTime;let pn=null;const g=ctx.createGain();g.gain.value=.025+Math.random()*.02;
    if(ctx.createStereoPanner){pn=ctx.createStereoPanner();pn.pan.value=Math.random()*1.6-.8;g.connect(pn);pn.connect(S.out);}else g.connect(S.out);
    const base=2600+Math.random()*1800,nn=3+(Math.random()*5|0);let t=t0;
    for(let i=0;i<nn;i++){const os=ctx.createOscillator(),eg=ctx.createGain();os.type='sine';const f=base*(.9+Math.random()*.25);
      os.frequency.setValueAtTime(f,t);os.frequency.exponentialRampToValueAtTime(f*(1.2+Math.random()*.4),t+.05);os.frequency.exponentialRampToValueAtTime(f*.85,t+.09);
      eg.gain.setValueAtTime(.0001,t);eg.gain.exponentialRampToValueAtTime(1,t+.01);eg.gain.exponentialRampToValueAtTime(.0001,t+.1);os.connect(eg);eg.connect(g);os.start(t);os.stop(t+.12);t+=.11+Math.random()*.12;}};
  const tick=(dt)=>{if(!S&&!init())return;const ctx=S.ctx,t=ctx.currentTime,on=o.acik();
    S.out.gain.setTargetAtTime(on?1:0,t,.4);if(!on)return;
    S.t-=dt;if(S.t<=0){S.t=.12;const cam=o.dinleyici(),cx=cam.position.x,cz=cam.position.z;
      // en yakın 4 hareketli araç
      const L=[];for(const a of cars()){if(Math.abs(a.v)<1)continue;const d=Math.hypot(a.x-cx,a.z-cz);if(d<55)L.push([d,a]);}L.sort((p,q)=>p[0]-q[0]);
      let busy=0;for(let k=0;k<S.V.length;k++){const v=S.V[k],e=L[k];
        if(!e){v.g.gain.setTargetAtTime(0,t,.25);continue;}busy++;const a=e[1],{p,d}=yon(cam,a.x,a.z);
        // Doppler: dinleyiciye yaklaşma hızı
        const ux=(cx-a.x)/(d||1),uz=(cz-a.z)/(d||1),vx=Math.cos(a.yaw)*a.v,vz=Math.sin(a.yaw)*a.v,vr=vx*ux+vz*uz,dop=1+vr/120;
        const sp=Math.abs(a.v);v.g.gain.setTargetAtTime(Math.min(.2,(.05+sp*.008)*9/(9+d*d*.06)),t,.15);
        v.os.frequency.setTargetAtTime((38+sp*3.2)*dop,t,.15);v.nb.frequency.setTargetAtTime((380+sp*28)*dop,t,.2);if(v.pan)v.pan.pan.setTargetAtTime(p*.85,t,.12);}
      // uğultu yakında araba çoksa biraz artar
      S.far.gn.gain.setTargetAtTime(.01+busy*.004,t,1);}
    if(o.gunduz()){S.kus-=dt;if(S.kus<=0){S.kus=4+Math.random()*10;kus();}}
    S.kor-=dt;if(S.kor<=0){S.kor=14+Math.random()*30;const cam=o.dinleyici(),a=Math.random()*6.28,r=90+Math.random()*120;korna(cam.position.x+Math.cos(a)*r,cam.position.z+Math.sin(a)*r,Math.random()<.2);}};
  const api={tick,korna};window.SEHIRSES=api;return api;}
