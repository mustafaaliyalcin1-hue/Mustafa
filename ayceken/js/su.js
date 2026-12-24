// AYÇEKEN · deniz: gelgitle yükselip alçalan, resim kitabı gibi boyalı gece denizi.
// Derinlik zemin.js IZGARA'sından (RG16F: yükseklik, eğim), yapıların su çizgisi fizik kutularından pişen maskeden okunur; derinlik geçişi yoktur.
// ŞEFFAFLIK SIRASI: su renderOrder = -10 ve depthWrite kapalı → opak nesnelerden sonra, bütün öteki şeffaflardan (0 ve üstü) ÖNCE çizilir.
//   Suyun ALTINDA kalıp suyla boyanması gereken şeffaf nesne renderOrder < -10 almalı. Kabarcıklar 20, su altı perdesi opak.
// API: dalga(x,z) → yüzeyin gelgit.seviye'den farkı (m, |·|≤.28; köşe gölgelendiricisiyle birebir), yuzey(x,z) → mutlak yükseklik,
//   sicrat(x,z,guc=1) halka, sualti (bool), maskele() su çizgisi maskesini yeniden pişirir. Olay: yay('sualti', bool).
//   Fizik kutusunda kopuk:false → çevresinde köpük çizilmez (görünmez duvarlar için).
import * as THREE from '../vendor/three/three.module.min.js';
import * as ZEMIN from './zemin.js';
import { DUNYA } from './veri.js';
const Y = DUNYA.yari, SIRA = -10, HALKA = 16, LAMBA = 6, MN = 1024, MUZAK = 3, MIC = 1.5;
// Dalga bileşenleri: kx, kz (rad/m), hız (rad/sn), boy (m). Toplam .27 m
const DALGA = [[.21, .12, .72, .1], [-.17, .36, .95, .075], [.52, -.31, 1.28, .055], [-.66, -.62, 1.7, .04]];
const f = v => { const s = String(v); return /[.e]/.test(s) ? s : s + '.'; };

// ---- dokular ----
function yukDoku() {   // R = yükseklik, G = yumuşatılmış eğim (kıyıya yatay uzaklık = derinlik / eğim)
  const V = ZEMIN.V, H = ZEMIN.IZGARA, e = new Float32Array(V * V), d = new Uint16Array(V * V * 2), s = i => Math.min(V - 1, Math.max(0, i)), al = (i, j) => H[s(j) * V + s(i)], yar = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) e[j * V + i] = Math.hypot(al(i + 2, j) - al(i - 2, j), al(i, j + 2) - al(i, j - 2)) / (4 * DUNYA.hucre);
  for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) { let t = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) t += e[s(j + b) * V + s(i + a)]; const k = j * V + i; d[k * 2] = yar(H[k]); d[k * 2 + 1] = yar(t / 9); }
  const t = new THREE.DataTexture(d, V, V, THREE.RGFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
function desenDoku() { // 256² döşenir: RG = kırışık normali, B = ışık ağı (hücresel), A = lekeli gürültü
  const n = 256, h = new Float32Array(n * n), d = new Uint8Array(n * n * 4), T = Math.PI * 2 / n; let tohum = 7; const r = () => (tohum = tohum * 16807 % 2147483647) / 2147483647;
  for (let w = 0; w < 22; w++) { const a = r() * 6.283, m = 2 + r() * r() * 13, kx = Math.round(Math.cos(a) * m), kz = Math.round(Math.sin(a) * m), l = Math.hypot(kx, kz) || 1, g = 1 / l, p = r() * 6.283; if (!kx && !kz) continue;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const s = Math.sin((kx * i + kz * j) * T + p); h[j * n + i] += g * (s - .35 * s * s); } }
  const C = 7, px = [], pz = []; for (let i = 0; i < C * C; i++) { px.push(r() * .9 + .05); pz.push(r() * .9 + .05); }
  const G = {}; for (const q of [4, 8, 16, 32]) G[q] = Array.from({ length: q * q }, r);
  const gur = (x, z, q) => { const X = x / n * q, Z = z / n * q, i = X | 0, j = Z | 0; let u = X - i, v = Z - j; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); const A = (a, b) => G[q][(b % q) * q + a % q]; return (A(i, j) * (1 - u) + A(i + 1, j) * u) * (1 - v) + (A(i, j + 1) * (1 - u) + A(i + 1, j + 1) * u) * v; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, at = (a, b) => h[((b + n) % n) * n + (a + n) % n];
    const gx = at(i - 1, j) - at(i + 1, j), gz = at(i, j - 1) - at(i, j + 1);
    const wx = (i + gx * 14) / n * C, wz = (j + gz * 14) / n * C, ci = Math.floor(wx), cj = Math.floor(wz); let a = 9, b = 9;
    for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const c = ((cj + y + C) % C) * C + (ci + x + C) % C, q = Math.hypot(ci + x + px[c] - wx, cj + y + pz[c] - wz); if (q < a) { b = a; a = q; } else if (q < b) b = q; }
    const ag = Math.max(0, 1 - (b - a) / .3), l = gur(i, j, 4) * .4 + gur(i, j, 8) * .3 + gur(i, j, 16) * .2 + gur(i, j, 32) * .1;
    d[k * 4] = 128 + Math.max(-127, Math.min(127, gx * 420)); d[k * 4 + 1] = 128 + Math.max(-127, Math.min(127, gz * 420)); d[k * 4 + 2] = ag * ag * 255; d[k * 4 + 3] = Math.max(0, Math.min(1, (l - .5) * 1.7 + .5)) * 255; }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// ---- gölgelendirici ----
const ORTAK = `
uniform float t, su; uniform sampler2D uYuk; uniform vec3 uMerkez;
vec2 yuk(vec2 p){ return texture2D(uYuk,(clamp(p,-${f(Y)},${f(Y)})+${f(Y)})*${f(ZEMIN.N / (ZEMIN.V * 2 * Y))}+${f(.5 / ZEMIN.V)}).rg; }
`;
const KOSE = `${ORTAK}
varying vec3 vP; varying vec3 vD;
#include <fog_pars_vertex>
void main(){
  vec3 p=vec3(position.x+modelMatrix[3].x,0.,position.z+modelMatrix[3].z);
  float g=1.-smoothstep(uMerkez.z*.55,uMerkez.z,distance(p.xz,uMerkez.xy)), h=0.; vec2 e=vec2(0.);
  if(g>0.){ g*=mix(.22,1.,smoothstep(0.,2.5,su-yuk(p.xz).x)); float a;
  ${DALGA.map(([kx, kz, w, b]) => `a=p.x*${f(kx)}+p.z*${f(kz)}+t*${f(w)}; h+=sin(a)*${f(b)}; e+=vec2(${f(kx)},${f(kz)})*(cos(a)*${f(b)});`).join('\n  ')}
  h*=g; e*=g; }
  p.y=su+h; vP=p; vD=vec3(e,h);
  vec4 mvPosition=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
}`;
const PARCA = `${ORTAK}
uniform sampler2D uDoku, uMaske; uniform vec3 oyuncu, ay, uKademe, uGun, uGunRenk, uUfuk, uOrta, uTepe, uAltRenk; uniform float uHiz, uAlt, uOy, uGorus; uniform vec4 uGel;
uniform vec4 uHalka[${HALKA}]; uniform int uHalkaN; uniform vec4 uLamba[${LAMBA}]; uniform vec3 uLambaR[${LAMBA}]; uniform int uLambaN;
varying vec3 vP; varying vec3 vD;
#include <common>
#include <fog_pars_fragment>
const vec3 SIG=vec3(.10,.62,.56), ORTA=vec3(.018,.215,.30), DERIN=vec3(.012,.042,.135), KOPUK=vec3(.74,.93,.92), YAKAMOZ=vec3(.30,1.,.80);
void main(){
  vec2 p=vP.xz; vec3 V=cameraPosition-vP; float uz=length(V); V/=uz;
  // kırışıklar: birbirine ters akan iki katman; uzakta mip kendiliğinden düzleştirir
  vec4 d1=texture2D(uDoku,p*.055+vec2(.013,.009)*t);
  vec2 kir=d1.xy*2.-1.; float leke=d1.w;
  #if KALITE>0
  vec4 d2=texture2D(uDoku,mat2(.8,.6,-.6,.8)*p*.145+vec2(-.021,.016)*t); kir=kir*.8+(d2.xy*2.-1.)*.6; leke=leke*.6+d2.w*.4;
  #endif
  vec4 d0=texture2D(uDoku,mat2(.6,-.8,.8,.6)*p*.0123+vec2(-.0025,.003)*t); // geniş leke: uzakta tekrar ve düzlük görünmesin
  vec2 eg=vD.xy*1.5+kir*.13+(d0.xy*2.-1.)*.05;
  float isAg=d1.z*.6; // canlı ışık ağı (Dolun'un çevresi, gelgit halkası, alttan görünüş)
  #if KALITE==1
  isAg=d2.z*smoothstep(.38,.72,d1.w+kir.x*.2)*.8;
  #elif KALITE>1
  isAg=min(texture2D(uDoku,p*.205+kir*.05+vec2(.02,.013)*t).z,texture2D(uDoku,mat2(.7,.71,-.71,.7)*p*.17-vec2(.018,.011)*t+.3).z)*1.5+max(0.,kir.x)*.12;
  #endif
  // halkalar (Yosa'nın izi, sıçramalar)
  float hal=0.;
  for(int i=0;i<uHalkaN;i++){ vec4 H=uHalka[i]; vec2 q=p-H.xy; float d=length(q), r=.25+H.z*1.55, w=.13+H.z*.09, x=(d-r)/w; if(abs(x)<4.){ float s=exp(-x*x)*H.w; float s2=exp(-(x+2.4)*(x+2.4)*1.6)*H.w*.45; hal+=s+s2; eg+=q/max(d,.05)*(s*x*.55); } }
  // gelgit halkası: Dolun'dan yayılan ışıklı kabartı
  float gd=length(p-uGel.xy), gx=gd-uGel.z, gel=0.;
  if(uGel.w>0.){ float on=exp(-gx*gx*(gx>0.?.5:.10)), iz=smoothstep(-26.,-1.,gx)*step(gx,0.); gel=(on*(.6+.5*leke)+iz*iz*.42*smoothstep(.40,.8,leke*.7+isAg*.8))*uGel.w; eg-=(p-uGel.xy)/max(gd,1.)*gx*exp(-gx*gx*.12)*.16*uGel.w; }
  vec3 N=normalize(vec3(-eg.x,1.,-eg.y));
  float sisK=1.;
  #ifdef USE_FOG
  sisK=exp(-pow(fogDensity*vFogDepth*.62,2.));
  #endif
  vec3 col; float alfa; vec3 ek=vec3(0.); // ek: ışık olarak eklenen
  if(uAlt>.5){
    // alttan yüzey: tepede aydınlık pencere, yanlarda iç yansıma
    vec3 n=normalize(vec3(eg.x*1.5,-1.,eg.y*1.5)); float c=clamp(dot(V,n),0.,1.), pen=smoothstep(.52,.82,c+(leke-.5)*.12);
    col=mix(uAltRenk*.75+vec3(0.,.02,.03),uAltRenk*1.3+vec3(.10,.36,.40),pen); float ag=isAg;
    col+=vec3(.35,.8,.72)*ag*(.12+.35*pen)+YAKAMOZ*(hal*.5+gel*.8); vec3 A=ay-vP; col+=YAKAMOZ*exp(-dot(A,A)*.05)*.7;
    alfa=mix(.97,.86,pen);
  } else {
    vec2 z=yuk(p); float der=vP.y-z.x, derY=max(0.,der+(leke-.5)*min(1.4,der*.5));
    // boya: turkuaz → deniz yeşili → çivit
    float k1=1.-exp(-derY*.62), k2=smoothstep(2.6,10.5,derY+(d0.w-.5)*2.5);
    col=mix(mix(SIG,ORTA,smoothstep(.12,.92,k1)),DERIN,k2); col=mix(col,uOrta*.6,.14);
    col+=(ORTA*.55+vec3(0.,.02,.02))*smoothstep(.0,.24,vD.z)*(.35+.65*leke);          // dalga sırtından süzülen ışık
    col*=.86+.28*d0.w;
    float bak=max(V.y,.12); alfa=1.-exp(-max(der,0.)/max(bak,.3)*.40); alfa=min(alfa,.975);
    // gök yansıması
    vec3 R=reflect(-V,N); R.y=abs(R.y); float F=.025+.62*pow(1.-clamp(dot(N,V),0.,1.),4.6); vec3 gok=mix(mix(uUfuk,uOrta,smoothstep(.02,.34,R.y)),uTepe,smoothstep(.25,.85,R.y));
    float yansi=F*smoothstep(0.,.35,der); col=mix(col,gok,yansi); alfa=max(alfa,yansi*.9); 
    // kıyı köpüğü: su çizgisine yatay uzaklık; yapılarda maskeden
    float sd=max(der,0.)/max(z.y,.075); float hz=uHiz;
    vec3 mk=texture2D(uMaske,(p+${f(Y)})*${f(.5 / Y)}).rgb; vec3 mw=mk*step(.02,uKademe)*(1.-smoothstep(uGorus*.8,uGorus,distance(cameraPosition.xz,p))); float mm=max(mw.x,max(mw.y,mw.z)), us=${f(MUZAK)}-mm*${f(MUZAK + MIC)}, md=us<0.?-us*3.:us; // us<0: gövdenin içi (köpük yalnız kenarda ince bant)
    // geçişte yalnız bir kademede suya değen yapının köpüğü solar; o sırada batık kalan gövdenin üstüne köpük binmez
    float mg=dot(smoothstep(0.,.06,mk),uKademe)*smoothstep(-.45,-.1,us); float yapi=step(md,sd);
    sd=min(sd,md); float dk=(1.-smoothstep(1.2,3.4,der))*(1.-yapi)+yapi*mg; float gen=mix(4.6,1.7,yapi)*(1.+hz*1.1), kat=mix(1.,.8,yapi);
    float sw=sd+(leke-.5)*mix(1.1,.45,yapi)+(d1.z-.3)*.16, aa=clamp(uz*.0028,.03,.45), duz=mix(1.,smoothstep(.02,.16,z.y),1.-yapi); // düz sığlıkta dolu beyaz leke olmaz
    float kenar=1.-smoothstep(mix(.20,.06,yapi)-aa,mix(.34,.20,yapi)+aa,sw-(.12+.10*sin(t*.9+d0.w*18.))*kat-hz*.32);
    float faz=sw/mix(1.55,.85,yapi)+t*(.30+hz*.55)+d0.w*1.5, fr=abs(fract(faz)-.5)*2., sol=clamp(1.-sd/gen,0.,1.);
    float ince=mix(.93,.70,sol*sol)-hz*.16, cizgi=smoothstep(ince-aa*1.2,ince+aa*1.2+.02,fr)*smoothstep(.0,.35,sol)*smoothstep(.30,.52,leke+sol*.28+hz*.3)*clamp(1.6-aa*3.,0.,1.);
    float kop=max(kenar*mix(.12+.4*smoothstep(.5,.7,leke),1.,duz)*mix(1.,.55+.45*smoothstep(.3,.6,leke),step(.2,hz)),cizgi*.78)*dk*smoothstep(-.02,.05,der);
    // hızlı gelgitte sığda köpüren su
    float dantel=smoothstep(.06,.5,isAg+(leke-.5)*.35); kop=max(kop,hz*smoothstep(.42,.66,leke)*(1.-smoothstep(.1,1.6,der))*(.16+.6*dantel));
    // açıkta seyrek fırça çizgileri
    vec4 fc=texture2D(uDoku,vec2(p.x*.030+p.y*.012,p.y*.10-p.x*.034)+vec2(.006,.012)*t); float fk=.011+min(uz,40.)*.0006, firca=(1.-smoothstep(fk,fk*2.6,abs(fc.w-.5-(d1.x-.5)*.10)))*smoothstep(.50,.66,d1.w*.5+d0.w*.5+vD.z*.5)*exp(-uz*.034);
    col+=vec3(.05,.24,.27)*firca*smoothstep(1.,3.,der); alfa=max(alfa,firca*.3);
    #if KALITE>0
    // dipte oynaşan ışık ağı (kırılan bakış ışınının dibe değdiği yer)
    vec2 dip=p-V.xz/max(bak,.35)*min(der,4.)*.7; float ag=texture2D(uDoku,dip*.10+vec2(.017,-.011)*t).z;
    ag=min(ag,texture2D(uDoku,dip*.083-vec2(.012,.015)*t+.37).z);
    ek+=vec3(.30,.85,.70)*ag*exp(-der*.55)*smoothstep(.05,.5,der)*.55*exp(-uz*.02);
    #endif
    // yakamoz: ay yönünden kırık parlak iz
    float yay=mix(1.,.5,smoothstep(20.,160.,uz)); vec2 ince2=vec2(0.);
    #if KALITE>0
    ince2=(texture2D(uDoku,mat2(.94,-.34,.34,.94)*p*.41+vec2(.03,-.022)*t).xy*2.-1.)*.17*clamp(1.4-uz*.012,.35,1.);
    #endif
    vec3 Ni=normalize(vec3(-eg.x*yay-ince2.x,1.,-eg.y*yay-ince2.y)), Ri=reflect(-V,Ni); float g=max(dot(Ri,uGun),0.);
    float iz=pow(g,26.)*.10+pow(g,90.)*.22+smoothstep(.42,.72,pow(g,210.))*.85;
    #if KALITE==0
    iz*=.6;
    #endif
    ek+=uGunRenk*iz*smoothstep(.0,.6,der);
    // Dolun ve fenerler
    vec3 A=ay-vP; float ad=dot(A,A), as=pow(max(dot(Ri,normalize(A)),0.),90.); float hale=exp(-ad*.085); 
    ek+=YAKAMOZ*(hale*(.14+.62*smoothstep(.10,.75,isAg))+as*1.2/(1.+ad*.03));
    for(int i=0;i<uLambaN;i++){ vec3 L=uLamba[i].xyz-vP; float l=length(L); L/=l; float s=pow(max(dot(normalize(vec3(Ri.x,Ri.y*.75,Ri.z)),L),0.),52.); ek+=uLambaR[i]*(s*1.3+.05/(1.+l*l*.12))*clamp(1.-l*uLamba[i].w,0.,1.); }
    // Yosa: gövdenin çevresinde halka
    float od=distance(p,oyuncu.xz); hal+=uOy*.8*exp(-pow((od-.55-.06*sin(t*4.))/.12,2.));
    ek+=YAKAMOZ*(hal*.30+gel*.55)*smoothstep(-.02,.15,der);
    kop=max(kop,smoothstep(.42,1.05,hal*(.35+1.1*leke))*.6*smoothstep(0.,.1,der)); kop=max(kop,smoothstep(.5,1.,gel*(.45+leke*.7))*(.12+.55*dantel));
    col=mix(col,KOPUK*(.50+.5*dot(uGunRenk,vec3(.33))),clamp(kop,0.,1.)); alfa=max(alfa,kop*.93); 
    alfa*=smoothstep(0.,.10,der); ek*=sisK;
  }
  gl_FragColor=vec4(col,alfa);
  #include <fog_fragment>
  if(uAlt<.5) gl_FragColor.rgb=mix(gl_FragColor.rgb,uUfuk*.85,smoothstep(190.,780.,uz)*.55); // ufuk çizgisi göğe karışır
  // eklenen ışık saydam yerde de görünsün diye alfaya katılır
  float par=clamp(max(ek.r,max(ek.g,ek.b)),0.,1.), a2=gl_FragColor.a+(1.-gl_FragColor.a)*par; gl_FragColor=vec4((gl_FragColor.rgb*gl_FragColor.a+ek)/max(a2,.001),a2);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function kur(G) {
  const { sahne } = G, renk = h => new THREE.Color(h), U = {
    ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), t: G.uniform.t, su: G.uniform.su, oyuncu: G.uniform.oyuncu, ay: G.uniform.ay,
    uYuk: { value: yukDoku() }, uDoku: { value: desenDoku() }, uMaske: { value: null }, uGorus: { value: 170 }, uMerkez: { value: new THREE.Vector3(0, 0, 50) }, uKademe: { value: new THREE.Vector3(0, 1, 0) },
    uGun: { value: new THREE.Vector3(-.5, .25, .4).normalize() }, uGunRenk: { value: renk(0xffe2b8) }, uUfuk: { value: renk(0x4a5c8c) }, uOrta: { value: renk(0x3a3f78) }, uTepe: { value: renk(0x141d46) }, uAltRenk: { value: renk(0x0b5a66) },
    uHiz: { value: 0 }, uAlt: { value: 0 }, uOy: { value: 0 }, uGel: { value: new THREE.Vector4() },
    uHalka: { value: Array.from({ length: HALKA }, () => new THREE.Vector4()) }, uHalkaN: { value: 0 }, uLamba: { value: Array.from({ length: LAMBA }, () => new THREE.Vector4()) }, uLambaR: { value: Array.from({ length: LAMBA }, () => new THREE.Color()) }, uLambaN: { value: 0 },
  };
  // su çizgisi maskesi: R,G,B = çekik/orta/kabarık denizde en yakın yapıya uzaklık (0 = MUZAK ötesi, 170 = kenar, üstü = gövde içi)
  const md = new Uint8Array(MN * MN * 4), maske = U.uMaske.value = new THREE.DataTexture(md, MN, MN, THREE.RGBAFormat); maske.magFilter = maske.minFilter = THREE.LinearFilter; maske.needsUpdate = true;
  function maskele() {
    md.fill(0); const gor = new Set(), B = 2 * Y / MN, SU = [-4, 0, 4];
    for (const l of G.fizik._hash.values()) for (const c of l) { if (gor.has(c) || !c.aktif) continue; gor.add(c); if (c.gecirgen || c.kopuk === false || c.guncelle && c.bord === undefined) continue;
      const sil = c.tip === 'sil', S = sil ? 0 : Math.sin(c.ry), K = sil ? 1 : Math.cos(c.ry), hx = sil ? c.r : c.hx, hz = sil ? c.r : c.hz, R = Math.hypot(hx, hz) + MUZAK, ek = c.egim ? Math.abs(c.egim) * c.hz : 0;
      SU.forEach((s, k) => { let a = sil ? c.y0 : c.y - c.hy, b = sil ? c.y1 : c.y + c.hy; if (c.bord !== undefined) { const y = Math.min(c.ustMax, Math.max(c.altMin, s + c.bord - c.hy)); a = y - c.hy; b = y + c.hy; } if (a > s + .05 || b + ek < s + .1) return;
        const i1 = Math.min(MN - 1, Math.ceil((c.x + R + Y) / B)), j1 = Math.min(MN - 1, Math.ceil((c.z + R + Y) / B));
        for (let j = Math.max(0, Math.floor((c.z - R + Y) / B)); j <= j1; j++) for (let i = Math.max(0, Math.floor((c.x - R + Y) / B)); i <= i1; i++) {
          const dx = (i + .5) * B - Y - c.x, dz = (j + .5) * B - Y - c.z, lz = dx * S + dz * K; let u;
          if (sil) u = Math.hypot(dx, dz) - c.r; else { if (c.egim && b + Math.max(-c.hz, Math.min(c.hz, lz)) * c.egim < s + .1) continue; { const p = Math.abs(dx * K - dz * S) - hx, q = Math.abs(lz) - hz; u = p > 0 || q > 0 ? Math.hypot(Math.max(0, p), Math.max(0, q)) : Math.max(p, q); } }
          if (u >= MUZAK) continue; const v = 255 * (MUZAK - Math.max(-MIC, u)) / (MUZAK + MIC) | 0, q = (j * MN + i) * 4 + k; if (v > md[q]) md[q] = v; } }); }
    maske.needsUpdate = true;
  }
  const mal = new THREE.ShaderMaterial({ name: 'deniz', uniforms: U, vertexShader: KOSE, fragmentShader: PARCA, defines: { KALITE: 2 }, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true });
  // Ağ: ortada eşit kareler, dışarı doğru büyüyen aralıklar; hücre boyuna oturtularak kamerayı izler (dalga titremez)
  const AG = [[1.6, 40, 1.34], [1.25, 47.5, 1.26], [1, 54, 1.22]]; let hucre = 1;
  function ag(k) { const [h, ic, b] = AG[k], p = [0]; let a = 0, s = h; while (a < 860) { if (a >= ic) s *= b; a += s; p.push(a); } const e = [...p.slice(1).reverse().map(v => -v), ...p], n = e.length, v = new Float32Array(n * n * 3), ix = new Uint32Array((n - 1) * (n - 1) * 6); let o = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = (j * n + i) * 3; v[q] = e[i]; v[q + 2] = e[j]; }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const q = j * n + i; ix[o++] = q; ix[o++] = q + n; ix[o++] = q + 1; ix[o++] = q + 1; ix[o++] = q + n; ix[o++] = q + n + 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(v, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1)); hucre = h; U.uMerkez.value.z = ic - h * 2; return g; }
  const deniz = new THREE.Mesh(new THREE.BufferGeometry(), mal); deniz.name = 'deniz'; deniz.frustumCulled = false; deniz.renderOrder = SIRA; sahne.add(deniz);
  let kalite = -1; const kaliteYap = k => { k = Math.max(0, Math.min(2, k ?? 2)); if (k === kalite) return; kalite = k; deniz.geometry.dispose(); deniz.geometry = ag(k); mal.defines.KALITE = k; mal.needsUpdate = true; };
  kaliteYap(G.grafik?.kalite); G.on('kalite', kaliteYap);

  // ---- su altı: perde (uzağı kapatır), kabarcıklar, sis değişimi ----
  const perde = new THREE.Mesh(new THREE.SphereGeometry(58, 24, 14), new THREE.ShaderMaterial({ uniforms: { r: U.uAltRenk }, side: THREE.BackSide, vertexShader: 'varying float y; void main(){ y=normalize(position).y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec3 r; varying float y; void main(){ gl_FragColor=vec4(r,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  perde.frustumCulled = false; perde.visible = false; perde.renderOrder = 5; sahne.add(perde);
  const KN = 70, kp = new Float32Array(KN * 3), kg = new THREE.BufferGeometry(); for (let i = 0; i < KN * 3; i++) kp[i] = Math.random(); kg.setAttribute('position', new THREE.BufferAttribute(kp, 3));
  const kab = new THREE.Points(kg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: U.t, su: U.su, uB: { value: 500 } }, vertexShader: `uniform float t,su,uB; varying float vA; void main(){ float h=fract(position.x*37.+position.z*11.); vec3 p=position*vec3(14.,8.,14.)+vec3(sin(t*1.7+h*20.)*.12,t*(.5+h*.7),cos(t*1.3+h*30.)*.12); vec3 b=vec3(14.,8.,14.); p=cameraPosition+mod(p-cameraPosition+b*.5,b)-b*.5; vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(40.,uB*(.025+.07*h*h)/max(.4,-m.z)); vA=smoothstep(.5,1.4,-m.z)*(1. - smoothstep(4., 7.,-m.z))*step(p.y,su-.1); }`,
    fragmentShader: 'varying float vA; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=length(q); float a=((1. - smoothstep(.86, 1.,d))*(.18+.75*smoothstep(.55,.9,d))+.9*(1.-smoothstep(.1,.3,length(q-vec2(-.35,-.38)))))*vA; if(a<.01) discard; gl_FragColor=vec4(.55,.95,.92,min(a,.8));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  kab.frustumCulled = false; kab.visible = false; kab.renderOrder = 20; sahne.add(kab);
  // Sis yalnızca çizim sırasında değişir ve geri konur: gök modülünün geçişlerine karışmaz
  const eskiR = new THREE.Color(); let eskiY = 0, takas = false;
  sahne.onBeforeRender = () => { const s = sahne.fog; if (!api.sualti || !s || takas) return; takas = true; eskiR.copy(s.color); eskiY = s.density; s.color.copy(U.uAltRenk.value); s.density = .08; };
  sahne.onAfterRender = () => { if (!takas) return; takas = false; sahne.fog.color.copy(eskiR); sahne.fog.density = eskiY; };

  // ---- halkalar ----
  const H = Array.from({ length: HALKA }, () => ({ x: 0, z: 0, yas: 9, omur: 1, guc: 0, iz: true }));
  function halka(x, z, guc, omur, iz) { let en = null, ep = -1; for (let i = 0; i < (kalite ? HALKA : 9); i++) { const h = H[i], p = h.yas >= h.omur ? 9 : h.yas / h.omur + (h.iz ? 1 : 0); if (p > ep) { ep = p; en = h; } } en.x = x; en.z = z; en.yas = 0; en.omur = omur; en.guc = guc; en.iz = iz; }
  let sonSicrat = -9, adimSay = 0, bekleyen = 0, bx = 0, bz = 0, bg = 0;
  function sicrat(x, z, guc = 1) { guc = Math.min(2, guc); sonSicrat = G.t; halka(x, z, .55 + guc * .45, 1.3 + guc * .6, false); if (guc >= .6) { bekleyen = .22; bx = x; bz = z; bg = guc * .6; } }

  // ---- CPU dalgası (KOSE ile aynı hesap) ----
  function yukB(x, z) { const { IZGARA: I, V, N } = ZEMIN, a = Math.min(N - 1e-4, Math.max(0, (x + Y) / DUNYA.hucre)), b = Math.min(N - 1e-4, Math.max(0, (z + Y) / DUNYA.hucre)), i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * V + i; return (I[k] * (1 - u) + I[k + 1] * u) * (1 - v) + (I[k + V] * (1 - u) + I[k + V + 1] * u) * v; }
  const yum = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  function dalga(x, z) { const m = U.uMerkez.value; let g = 1 - yum(m.z * .55, m.z, Math.hypot(x - m.x, z - m.y)), h = 0; if (g <= 0) return 0; g *= .22 + .78 * yum(0, 2.5, U.su.value - yukB(x, z)); for (let i = 0; i < 4; i++) { const d = DALGA[i]; h += Math.sin(x * d[0] + z * d[1] + G.t * d[2]) * d[3]; } return h * g; }

  // ---- gelgit halkası ----
  let gelT = -1; const GELSURE = 5.5;
  G.on('gelgit', e => { if (e?.ani && !e.uzak) return; const a = U.ay.value, p = e?.uzak || (a.lengthSq() ? a : G.oyuncu?.pos || a); gelT = 0; U.uGel.value.set(p.x, p.z, 0, 0); });
  let maskeBekle = -1; G.on('hazir', maskele); G.on('basla', () => maskeBekle = .4); G.on('can', () => maskeBekle = 4);

  const lambalar = [], sira = []; let lambaT = 0; const yon = new THREE.Vector3(), yon2 = new THREE.Vector3(), CIVIT = renk(0x101a44), AYR = renk(0xfff0d0), tut = new THREE.Color();
  function lambaTopla() { lambalar.length = 0; sahne.traverse(o => o.isPointLight && lambalar.push(o)); }
  const api = {
    dalga, sicrat, maskele, sualti: false, nesne: deniz, yuzey: (x, z) => G.gelgit.seviye + dalga(x, z),
    hazir() { lambaTopla(); },
    guncelle(dt) {
      const k = G.kam.position, s = G.gelgit.seviye, o = G.oyuncu, u = U;
      deniz.position.set(Math.round(k.x / hucre) * hucre, 0, Math.round(k.z / hucre) * hucre); u.uMerkez.value.x = k.x; u.uMerkez.value.y = k.z;
      u.uKademe.value.set(yum(0, 1, -s / 4), 1 - yum(0, 1, Math.abs(s) / 4), yum(0, 1, s / 4)); u.uHiz.value += (Math.min(1, Math.abs(G.gelgit.hiz) / 2.2) - u.uHiz.value) * Math.min(1, dt * 3);
      U.uGorus.value = G.grafik.gorus || 170;   // uzakta çizilmeyen bölgenin köpüğü de görünmez
      if (maskeBekle > 0 && (maskeBekle -= dt) <= 0) { maskele(); lambaTopla(); }
      // ışık ve gök rengi
      const g = G.gok?.gunes; if (g) { g.getWorldPosition(yon); if (g.target) yon.sub(g.target.getWorldPosition(yon2)); const y = Math.hypot(yon.x, yon.z) || 1; yon.y = Math.min(Math.max(yon.y, y * .16), y * .30); u.uGun.value.copy(yon.normalize()); u.uGunRenk.value.copy(g.color).lerp(AYR, .35).multiplyScalar(Math.min(1.25, .55 + g.intensity * .25)); }
      const f = sahne.fog, gr = G.gok?.renkler; if (gr?.ayYon) { yon.copy(gr.ayYon); const y = Math.hypot(yon.x, yon.z) || 1; yon.y = Math.min(Math.max(yon.y, y * .16), y * .30); u.uGun.value.copy(yon.normalize()); u.uGunRenk.value.copy(gr.ayRenk).lerp(AYR, .4); }
      if (gr?.orta) { u.uUfuk.value.copy(gr.ufuk); u.uOrta.value.copy(gr.orta); u.uTepe.value.copy(gr.tepe); } else if (f && !takas) { u.uUfuk.value.copy(f.color); u.uOrta.value.copy(f.color).multiplyScalar(.7); u.uTepe.value.copy(f.color).multiplyScalar(.35).lerp(CIVIT, .6); }
      // Yosa'nın izi
      let oy = 0; if (o?.pos && G.karakter?.grup?.visible !== false && G.mod !== 'menu') { const p = o.pos, der = s - ZEMIN.yukseklik(p.x, p.z), dal = s - p.y, icinde = der > .04 && dal > .04 && dal < 1.7, v = o.vel ? Math.hypot(o.vel.x, o.vel.z) : 0; oy = icinde ? 1 : 0;
        if (icinde && G.mod !== 'duraklat') { adimSay += dt * (.55 + v); if (adimSay > (o.suda ? 1.05 : 1.5)) { adimSay = 0; if (v > .6) halka(p.x, p.z, o.suda ? .95 : .7, o.suda ? 2.2 : 1.5, true); else if (o.suda) halka(p.x, p.z, .3, 2, true); } }
        if (o.suda && !api._suda && G.t - sonSicrat > .3) sicrat(p.x, p.z, Math.min(1.5, .5 + Math.abs(o.vel?.y || 0) * .08)); api._suda = !!o.suda; }
      u.uOy.value += (oy - u.uOy.value) * Math.min(1, dt * 7);
      if (bekleyen > 0 && (bekleyen -= dt) <= 0) halka(bx, bz, bg, 1.8, false);
      let n = 0; for (const h of H) { if (h.yas >= h.omur) continue; h.yas += dt; const q = 1 - h.yas / h.omur; if (q > 0) u.uHalka.value[n++].set(h.x, h.z, h.yas, h.guc * q * Math.min(1, h.yas * 8)); } u.uHalkaN.value = n;
      if (gelT >= 0) { gelT += dt; const q = gelT / GELSURE; if (q >= 1) { gelT = -1; u.uGel.value.w = 0; } else { u.uGel.value.z = 1 + gelT * (16 + gelT * 4.5); u.uGel.value.w = Math.min(1, gelT * 4) * (1 - q) ** .8; } }
      // en yakın fenerlerin yansıması
      if ((lambaT -= dt) <= 0) { lambaT = .25; if (!lambalar.length) lambaTopla(); }
      n = 0; const enc = kalite ? LAMBA : 2; for (const l of lambalar) { if (n >= enc) break; if (!l.visible || l.intensity < .01) continue; l.getWorldPosition(yon2); const m = l.distance || 24; if (yon2.y < s || yon2.distanceTo(k) > 90) continue; u.uLamba.value[n].set(yon2.x, yon2.y, yon2.z, 1 / (m * 1.8)); const e = Math.max(l.color.r, l.color.g, l.color.b) || 1; u.uLambaR.value[n++].copy(l.color).multiplyScalar(Math.min(1.4, .25 + l.intensity * .06) / e); } u.uLambaN.value = n;
      // su altı
      const fark = k.y - (s + dalga(k.x, k.z)), alt = api.sualti ? fark < .05 : fark < -.05; if (alt !== api.sualti) { api.sualti = alt; u.uAlt.value = alt ? 1 : 0; perde.visible = kab.visible = alt; G.yay('sualti', alt); }
      if (alt) { perde.position.copy(k); tut.setHex(0x0b5a66); if (f && !takas) tut.lerp(f.color, .22); u.uAltRenk.value.copy(tut).multiplyScalar(Math.max(.45, 1 + fark * .05)); kab.material.uniforms.uB.value = G.vr?.acik ? G.vr.pxY : G.render.domElement.height; }
    },
  };
  return api;
}
