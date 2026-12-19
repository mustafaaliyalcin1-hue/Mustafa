/* Gökyüzü ve gün saati (Kaçak Plaka) — kodla üretilir, dış dosya yok.
   kur({THREE, scene, camera, renderer, key, hemi, sunOff, isDay, fly, rayBoxes, SET, isTouch})
     sunOff: güneş ışığının arabaya göre konum vektörü (index.html her karede key.position = car.pos + sunOff yapar); burada güncellenir.
     isDay(): açık dünya gündüz mü; fly(): uçuş/başka gökyüzü açık mı.
   Ne yapar:
     - kameraya yapışık kubbe: zenit-ufuk renk geçişi, güneş diski ve halesi, yavaşça kayan bulutlar (fbm gürültü)
     - gün saati: SET.saat "oto" (07:12 → 19:00, gerçek 1 dk = oyunda 5 dk, sonra yeniden sabah; geçiş sisle yumuşar) ya da 'sabah' | 'ogle' | 'aksam'
       güneşin yönü (gölgeler döner), ışık rengi/şiddeti, ortam ışığı ve sis rengi saate göre
     - güneş parlaması: kamera güneşe bakarsa ve arada bina yoksa ekran hafifçe yıkanır, pozlama ~%20 düşer
   window.GOKYUZU = {saat(), ayarla(h)} */
export function kur(o){
  const {THREE,scene,camera,renderer,key,hemi,sunOff,isDay,fly,SET}=o;
  const V3=THREE.Vector3,C=THREE.Color;
  const U={uSun:{value:new V3(0,1,0)},uZen:{value:new C()},uHor:{value:new C()},uGnd:{value:new C()},uSunC:{value:new C()},uT:{value:0},uCov:{value:.52},uCloudC:{value:new C()},uShadeC:{value:new C()}};
  const mat=new THREE.ShaderMaterial({uniforms:U,defines:{OCT:o.isTouch?4:5},side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,
    vertexShader:`varying vec3 vD;void main(){vD=normalize((modelMatrix*vec4(position,0.)).xyz);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`,
    fragmentShader:`varying vec3 vD;uniform vec3 uSun,uZen,uHor,uGnd,uSunC,uCloudC,uShadeC;uniform float uT,uCov;
      float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<OCT;i++){s+=a*n2(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
      void main(){vec3 d=normalize(vD);float y=d.y;
        float hz=pow(clamp(y,0.,1.),.42);vec3 col=mix(uHor,uZen,hz);
        if(y<0.)col=mix(uHor,uGnd,clamp(-y*6.,0.,1.));
        float sd=max(dot(d,uSun),0.);
        col+=uSunC*(pow(sd,7.)*.18+pow(sd,90.)*.35);
        if(y>.015){vec2 p=d.xz/(y+.12)*1.15+vec2(uT*.012,uT*.004);
          float n=fbm(p),n2v=fbm(p*2.1+3.);float c=smoothstep(uCov,uCov+.28,n*.75+n2v*.35);
          float fade=smoothstep(.015,.2,y);c*=fade;
          float lit=clamp(.55+.45*dot(normalize(vec3(d.x,.35,d.z)),uSun)+(n-n2v)*.6,0.,1.);
          vec3 cc=mix(uShadeC,uCloudC,lit)+uSunC*pow(sd,10.)*.5;
          col=mix(col,cc,c*.92);sd*=1.-c;}
        col+=uSunC*smoothstep(.99965,.9999,sd)*18.;
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const dome=new THREE.Mesh(new THREE.SphereGeometry(800,40,20),mat);dome.renderOrder=-1e6;dome.frustumCulled=false;dome.visible=false;scene.add(dome);
  // gün saati
  const T={h:10.5,oto:true};const FIX={sabah:7.7,ogle:12.8,aksam:18.4,gece:23};
  const lerp=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
  const sun=new V3(),tmp=new C(),fogC=new C();
  const L=(c,r,g,b)=>c.setRGB(r,g,b,THREE.LinearSRGBColorSpace);
  /* tam gün (mali: güneş doğup batsın): 24 saat döner; gece ay ışığı, koyu gökyüzü, pencereler yanar. D = gündüzlük 0..1 */
  let D=1,geceD=false;const api0={};
  const apply=()=>{const h=T.h,k=(h-6.2)/(19.6-6.2);// 0 doğuş, 1 batış
    D=sm(5.7,7.0,h)*(1-sm(18.9,20.3,h));
    const el=Math.sin(Math.PI*Math.min(1,Math.max(0,k)))*1.05,az=lerp(-1.95,1.95,Math.min(1,Math.max(0,k)));// yükseklik (rad), yön
    const e=Math.max(.2,el);sun.set(Math.sin(az)*Math.cos(e),Math.sin(e),-Math.cos(az)*Math.cos(e)*.85-.35).normalize();
    if(D<1){const mz=(h<12?h+24:h)-20.3,ma=lerp(1.6,-1.6,Math.min(1,Math.max(0,mz/9.4))),me=.75;const moon=new V3(Math.sin(ma)*Math.cos(me),Math.sin(me),-Math.cos(ma)*Math.cos(me)*.8-.3).normalize();if(D<.5)sun.copy(moon);}
    U.uSun.value.copy(sun);sunOff.copy(sun).multiplyScalar(52);
    const g=sm(.15,.75,el);// 0 alçak güneş (sabah/akşam), 1 öğle
    L(U.uSunC.value,lerp(1.,1.,g),lerp(.52,.9,g),lerp(.26,.78,g));
    L(U.uZen.value,lerp(.07,.045,g),lerp(.14,.2,g),lerp(.36,.66,g));
    L(U.uHor.value,lerp(.85,.42,g),lerp(.55,.58,g),lerp(.42,.78,g));
    L(U.uGnd.value,.33,.33,.34);
    L(U.uCloudC.value,lerp(1.15,1.05,g),lerp(.78,1.05,g),lerp(.6,1.06,g));
    L(U.uShadeC.value,lerp(.42,.5,g),lerp(.36,.55,g),lerp(.4,.64,g));
    key.color.copy(tmp.copy(U.uSunC.value));key.intensity=lerp(2.1,3.6,g);
    hemi.color.copy(L(tmp,lerp(.6,.62,g),lerp(.6,.77,g),lerp(.7,1,g)));hemi.intensity=lerp(.55,.68,g);key.shadow.intensity=.68;/* mali: gölgeler çok koyu, yol görünmüyordu */
    if(D<1){const n=1-D;const mix=(c,r,g,b)=>c.lerp(tmp.setRGB(r,g,b,THREE.LinearSRGBColorSpace),n);
      mix(U.uZen.value,.004,.008,.024);mix(U.uHor.value,.025,.035,.065);mix(U.uSunC.value,.55,.62,.8);mix(U.uCloudC.value,.06,.07,.1);mix(U.uShadeC.value,.02,.025,.04);
      key.intensity=lerp(key.intensity,.45,n);key.color.lerp(tmp.setRGB(.55,.65,.9,THREE.LinearSRGBColorSpace),n);hemi.intensity=lerp(hemi.intensity,.14,n);hemi.color.lerp(tmp.setRGB(.35,.42,.6,THREE.LinearSRGBColorSpace),n);}
    if(api0.env===undefined)api0.env=scene.environmentIntensity;scene.environmentIntensity=api0.env*lerp(.22,1,D);
    fogC.copy(U.uHor.value);
    const gece=D<.45;if(gece!==geceD){geceD=gece;try{o.onNight&&o.onNight(gece);}catch(_){}}};
  const parse=()=>{const s=SET.saat||'oto';T.oto=s==='oto';if(!T.oto&&FIX[s])T.h=FIX[s];};
  parse();apply();
  // güneş parlaması: CSS katmanı (ucuz), arada bina var mı diye kutulara ışın
  const gl=document.createElement('div');gl.id='gunesParla';gl.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:3;opacity:0;mix-blend-mode:screen;transition:none';document.body.appendChild(gl);
  const cd=new V3(),sp=new V3();let gv=0,occ=1,occT=0,last=-1,tm=0,baseExp=null,lastSet='';
  const tick=(dt)=>{const on=isDay()&&!fly();
    if(dome.visible!==on){dome.visible=on;}
    if(!on){if(gv>0){gv=0;gl.style.opacity=0;}if(baseExp!==null){renderer.toneMappingExposure=baseExp;baseExp=null;}return;}
    if((SET.saat||'oto')!==lastSet){lastSet=SET.saat||'oto';parse();apply();}
    tm+=dt;U.uT.value=tm;
    if(T.oto){T.h+=dt*(D>.5?1/60:1/30);if(T.h>=24)T.h-=24;if(Math.abs(T.h-last)>.02){last=T.h;apply();}}/* gerçek 1 dk = oyunda 1 saat (gece iki kat hızlı) */
    dome.position.copy(camera.position);
    if(scene.fog)scene.fog.color.copy(fogC);if(scene.background&&scene.background.isColor)scene.background.copy(fogC);
    // parlama
    camera.getWorldDirection(cd);const a=cd.dot(sun);occT-=dt;
    if(a>.8&&occT<=0){occT=.2;occ=o.rayBoxes&&o.rayBoxes(camera.position,sun,400)<400?0:1;}
    const want=a>.8?Math.pow((a-.8)/.2,2)*occ:0;gv+=(want-gv)*Math.min(1,dt*6);
    if(gv>.01){sp.copy(camera.position).addScaledVector(sun,100).project(camera);const x=(sp.x*.5+.5)*100,y=(-sp.y*.5+.5)*100;
      gl.style.background=`radial-gradient(circle at ${x}% ${y}%,rgba(255,236,200,.85) 0,rgba(255,214,160,.35) 14%,rgba(255,200,150,.08) 40%,rgba(255,200,150,0) 70%)`;gl.style.opacity=(gv*.75).toFixed(3);
      if(baseExp===null)baseExp=renderer.toneMappingExposure;renderer.toneMappingExposure=baseExp*(1-.2*gv);}
    else if(gl.style.opacity!=='0'){gl.style.opacity=0;if(baseExp!==null){renderer.toneMappingExposure=baseExp;baseExp=null;}}};
  const api={tick,dome,saat:()=>T.h,ayarla:h=>{T.h=h;apply();},sun,get gece(){return geceD;},gunduz:()=>D};window.GOKYUZU=api;return api;}
