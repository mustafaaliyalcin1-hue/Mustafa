// AYÇEKEN · gökyüzü ve ışık: alacakaranlık kubbesi, yıldızlar, Kırık Ay, gölgeli ay ışığı, fener ışığı havuzu, bölge sisi, ortam haritası.
//   G.gok.isik({x,y,z,renk,guc,menzil,titre,takip,oncelik,hale}) → tutamaç {guc,renk,x,y,z,menzil,sil()}. guc 1 = sıradan fener; menzil m (varsayılan 9);
//     titre 0..1 (true=1); takip: Object3D (x,y,z ona göre kayma olur); oncelik >1 öne alır; hale: parıltı yarıçapı m (0 = yok).
//   G.gok.gunes yönlü ışık · ruh('boss'|'final'|null) · ayDoldu() → Promise · renkler {ufuk,tepe,sis,ayYon,ayRenk} (canlı nesneler, kopyalamadan oku)
//   Olaylar: 'simsek'{yon,guc} (boss fırtınası), 'ayDoldu' (dolunay tamamlandı).
import * as THREE from '../vendor/three/three.module.min.js';

const AY_YON = new THREE.Vector3(.17, .245, -1).normalize(), AY_R = 98, AY_UZAK = 520;
const ISIK_YON = new THREE.Vector3(.62, .95, -.38).normalize();       // gölge veren ışık görünen aydan daha yüksek: okunaklı gölge
const yumusak = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const rasgele = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// Döşenebilir 256² gürültü: r = bulut fbm, g = ikinci fbm, b = sırtlı, a = ince
function gurultuDoku() {
  const N = 256, v = new Uint8Array(N * N * 4), R = rasgele(77);
  const fbm = (ilk, okt, sirt) => { const d = new Float32Array(N * N); let g = 1, top = 0, p = ilk;
    for (let o = 0; o < okt; o++, p *= 2, g *= .52) { const l = Float32Array.from({ length: p * p }, R); top += g;
      for (let y = 0; y < N; y++) { const fy = y / N * p, y0 = fy | 0, ty = yumusak(fy - y0), a0 = y0 * p, a1 = (y0 + 1) % p * p; for (let x = 0; x < N; x++) { const fx = x / N * p, x0 = fx | 0, x1 = (x0 + 1) % p, tx = yumusak(fx - x0); let n = (l[a0 + x0] * (1 - tx) + l[a0 + x1] * tx) * (1 - ty) + (l[a1 + x0] * (1 - tx) + l[a1 + x1] * tx) * ty; if (sirt) n = 1 - Math.abs(n * 2 - 1); d[y * N + x] += n * g; } } }
    let mi = 9, ma = -9; for (const x of d) { mi = Math.min(mi, x); ma = Math.max(ma, x); } return d.map(x => (x - mi) / (ma - mi)); };
  [fbm(4, 6), fbm(6, 5), fbm(4, 5, true), fbm(16, 4)].forEach((d, k) => { for (let i = 0; i < d.length; i++) v[i * 4 + k] = d[i] * 255; });
  const t = new THREE.DataTexture(v, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

const SON = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const KUBBE_V = 'varying vec3 vY; void main(){ vY=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }';
const KUBBE_F = `
varying vec3 vY; uniform sampler2D uG; uniform float uT,uKutup,uBulut,uFirtina,uDolu,uAyGuc,uYildiz; uniform vec3 uUfuk,uOrta,uTepe,uSis,uAyYon,uAyRenk; uniform vec4 uSimsek;
void main(){
  vec3 d=normalize(vY); float h=d.y, H=max(h,0.);
  vec2 y=normalize(d.xz+1e-4); float bati=.5+.5*dot(y,normalize(vec2(-.75,-.66)));       // batı-kuzeybatı daha sıcak
  vec3 c=mix(uOrta,uTepe,smoothstep(.12,.66,H));
  float kus=.17+.13*bati; c=mix(uUfuk*(.62+.5*bati),c,smoothstep(0.,1.,smoothstep(-.01,kus,H)));
  c+=uUfuk*vec3(1.,.62,.42)*exp(-H*13.)*(.10+.34*bati*bati);
  float g=dot(d,uAyYon), ay=1.-g;
  // samanyolu tozu
  float sm=dot(d,vec3(.557,.371,-.743)), sb=exp(-sm*sm*26.); vec2 su=vec2(dot(d,vec3(.8,-.5,.35)),sm);
  float toz=texture2D(uG,su*vec2(.9,1.6)).r*.7+texture2D(uG,su*3.1).a*.3; float yar=smoothstep(.35,.75,texture2D(uG,su*vec2(1.3,2.6)+.3).b);
  c+=(vec3(.20,.20,.46)*toz+vec3(.34,.20,.30)*toz*toz)*sb*smoothstep(.1,.45,H)*(1.-.7*yar*exp(-sm*sm*120.))*.62*uYildiz;
  // kutup ışığı perdesi (kuzey)
  if(uKutup>.01&&d.z<.25){ float a=d.x/(abs(d.z)+.35), n=texture2D(uG,vec2(a*.16+uT*.004,.13)).r, e=h-(.30+.24*(n-.5)+.05*sin(a*2.6+uT*.09));
    float isin=.45+.55*texture2D(uG,vec2(a*1.1+n*.5-uT*.006,.37+h*.05)).a, p=smoothstep(-.018,.03,e)*exp(-max(e,0.)*7.5)*isin*(1. - smoothstep(-.25, .25,d.z))*smoothstep(.2,.55,n+.12);
    c+=mix(vec3(.10,.78,.60),vec3(.46,.24,.80),smoothstep(0.,.26,e))*p*uKutup; }
  // ay hâlesi
  c+=uAyRenk*(exp(-ay*70.)*.34+exp(-ay*20.)*.17+exp(-ay*5.)*.05)*uAyGuc*(1.+.4*uDolu);
  // akan ince bulut şeritleri
  vec2 q=d.xz/(H+.16); q=vec2(q.x*.94+q.y*.34,q.y*.94-q.x*.34)*vec2(.075,.21)+vec2(uT*.0016,uT*.0004);
  float b=texture2D(uG,q).r*.62+texture2D(uG,q*vec2(2.6,2.1)+vec2(uT*.0011,.4)).g*.38, es=mix(.56,.34,uBulut), bu=smoothstep(es,es+.30,b)*smoothstep(.015,.11,h);
  vec3 bc=mix(uUfuk*1.02+vec3(.05,.02,.02),uOrta*1.55+vec3(.02,.02,.045),smoothstep(.03,.42,H))+uAyRenk*(exp(-ay*9.)*.22*uAyGuc);
  bc=mix(bc,uSis*.55+uUfuk*.10,uFirtina*.8);
  c=mix(c,bc,bu*mix(.62,.93,uBulut)*(1.-.55*smoothstep(.4,.95,H)*(1.-uFirtina)));
  // şimşek: bulut içi parlama + çatal
  if(uSimsek.w>.004){ vec2 sy=uSimsek.xy; float on=dot(y,sy), yn=y.x*sy.y-y.y*sy.x; float k=(texture2D(uG,vec2(uSimsek.z,h*.9)).a-.5)*.34+(texture2D(uG,vec2(uSimsek.z+.3,h*4.)).a-.5)*.07;
    float u=abs(yn-k), dal=abs(yn-k-(h-.2)*.55-(texture2D(uG,vec2(uSimsek.z+.6,h*3.)).a-.5)*.14);
    float ci=(.0016/(u+.0016)+.5*.0011/(dal+.0011)*step(h,.2))*smoothstep(-.01,.02,h)*(1.-smoothstep(.3,.55,h))*step(0.,on);
    c+=vec3(1.,.72,.78)*(ci*1.5+(.12+.5*bu)*exp(-(1.-on)*3.2)*(.4+.6*exp(-H*2.)))*uSimsek.w; }
  c=mix(c,uSis,(1. - smoothstep(-.03, .022,h))*.92);
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/190.;
  gl_FragColor=vec4(max(c,0.),1.);${SON}}`;

// Küre kabuğunu Voronoi hücrelerine böler, her hücreyi kalın bir kırık yapar; hepsi tek geometri (hareket köşe gölgelendiricide).
function ayGeometri(telefon) {
  const R = rasgele(2030), V = THREE.Vector3, P = [], Nr = [], C = [], O = [], E = [], I = [];
  const hucre = 44, tohum = [], kiz = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < hucre; i++) { const y = 1 - (i + .5) / hucre * 2, r = Math.sqrt(1 - y * y), a = i * kiz; tohum.push(new V(Math.cos(a) * r + (R() - .5) * .3 + .26, y + (R() - .5) * .3, Math.sin(a) * r + (R() - .5) * .3).normalize()); }
  const krater = Array.from({ length: 34 }, () => ({ d: new V(R() - .5, R() - .5, R() * 1.1 - .35).normalize(), r: .05 + R() * R() * .24 }));
  const dalga = (d, k, f) => Math.sin(d.x * k + f) * Math.sin(d.y * k * 1.13 + f * 2.1) * Math.sin(d.z * k * .91 + f * .7);
  const boy = d => { let h = 1 + .009 * dalga(d, 5, 1) + .005 * dalga(d, 11, 4); for (const k of krater) { const u = d.distanceTo(k.d) / k.r; if (u < 1.5) h += k.r * (u < 1 ? (u * u - .8) * .17 : .034 * (1.5 - u) * 2) * .42; } return h; };
  const t1 = new V(), t2 = new V(), p0 = new V(), p1 = new V(), p2 = new V();
  const normal = d => { t1.set(0, 1, 0); if (Math.abs(d.y) > .9) t1.set(1, 0, 0); t1.cross(d).normalize(); t2.crossVectors(d, t1); const e = .015; p0.copy(d).multiplyScalar(boy(d)); p1.copy(d).addScaledVector(t1, e).normalize(); p1.multiplyScalar(boy(p1)).sub(p0); p2.copy(d).addScaledVector(t2, e).normalize(); p2.multiplyScalar(boy(p2)).sub(p0); return p1.cross(p2).normalize().addScaledVector(d, -.55).normalize().clone(); };   // kabartı olduğundan belirgin gölgelensin
  // Hilal: disk eksi sağa kaymış disk. Hilaldeki hücreler az açılır, kalanlar sağa-aşağı savrulur.
  const bilgi = tohum.map((c, i) => { const hilal = Math.hypot(c.x - .40, c.y - .16) > .80 && c.x < .42, e = new V(R() - .5, R() - .5, R() - .5).normalize();
    if (hilal) return { c, o: c.clone().multiplyScalar(.045 + R() * .045), e, w: .05 + R() * .06, hilal };
    const a = Math.atan2(c.y, Math.max(c.x, .12)) * .8 - .12, m = .30 + R() * R() * 1.0 + (c.z < 0 ? .45 : 0); return { c, o: new V(Math.cos(a) * m + .18, Math.sin(a) * m + .12 - .30 * m * m, c.z * .25), e, w: .32 + R() * .36, hilal }; });
  const g = new THREE.IcosahedronGeometry(1, telefon ? 12 : 20).attributes.position, uc = [], kenar = new Map(), anahtar = v => Math.round(v.x * 4096) + ',' + Math.round(v.y * 4096) + ',' + Math.round(v.z * 4096), nk = new Map();
  const N = v => { const k = anahtar(v); let n = nk.get(k); if (!n) nk.set(k, n = { n: normal(v), b: boy(v) }); return n; };
  for (let i = 0; i < g.count; i += 3) { const u = [0, 1, 2].map(j => new V().fromBufferAttribute(g, i + j)), m = u[0].clone().add(u[1]).add(u[2]).normalize(); m.x += .07 * dalga(m, 9, 2) + .03 * dalga(m, 23, 5); m.y += .07 * dalga(m, 8, 6) + .03 * dalga(m, 21, 1); let h = 0, en = 9; tohum.forEach((c, k) => { const s = m.distanceToSquared(c); if (s < en) { en = s; h = k; } }); uc.push({ u, h }); for (let j = 0; j < 3; j++) kenar.set(anahtar(u[j]) + '|' + anahtar(u[(j + 1) % 3]), h); }
  const ekle = (p, n, h, ic) => { const b = bilgi[h]; P.push(p.x, p.y, p.z); Nr.push(n.x, n.y, n.z); C.push(b.c.x * .82, b.c.y * .82, b.c.z * .82); O.push(b.o.x, b.o.y, b.o.z); E.push(b.e.x, b.e.y, b.e.z, b.w); I.push(ic, h / hucre * 6.28); };
  const ic = v => v.clone().multiplyScalar(.56 + .07 * dalga(v, 7, 3) + .03 * dalga(v, 19, 8)), a = new V(), bb = new V(), duz = (A, B, D) => a.subVectors(B, A).cross(bb.subVectors(D, A)).normalize().clone();
  // kırık kenarları: sınır köşelerini komşu sınır köşelerine doğru yumuşat (testere dişi kalmasın)
  const sinir = new Set(); { const kv = new Map(), kom = new Map(); for (const { u, h } of uc) for (let j = 0; j < 3; j++) { const A = anahtar(u[j]), B = anahtar(u[(j + 1) % 3]); if (!kv.has(A)) kv.set(A, u[j].clone()); if (kenar.get(B + '|' + A) !== h) { if (!kom.has(A)) kom.set(A, new Set()); if (!kom.has(B)) kom.set(B, new Set()); kom.get(A).add(B); kom.get(B).add(A); } }
    for (let k = 0; k < 5; k++) { const y = new Map(); for (const [A, K] of kom) { const o = new V(); for (const B of K) o.add(kv.get(B)); y.set(A, o.divideScalar(K.size).lerp(kv.get(A), .42).normalize()); } for (const [A, v] of y) kv.set(A, v); }
    for (const A of kom.keys()) sinir.add(anahtar(kv.get(A))); kenar.clear(); for (const e of uc) { e.u = e.u.map(v => kv.get(anahtar(v))); for (let j = 0; j < 3; j++) kenar.set(anahtar(e.u[j]) + '|' + anahtar(e.u[(j + 1) % 3]), e.h); } }
  for (const { u, h } of uc) { const d = u.map(v => v.clone().multiplyScalar(N(v).b)), i = u.map(ic); for (let j = 0; j < 3; j++) ekle(d[j], N(u[j]).n, h, sinir.has(anahtar(u[j])) ? .055 : 0); const n = duz(i[0], i[2], i[1]); for (const j of [0, 2, 1]) ekle(i[j], n, h, 1);
    for (let j = 0; j < 3; j++) { const k = (j + 1) % 3; if (kenar.get(anahtar(u[k]) + '|' + anahtar(u[j])) === h) continue; const n = duz(d[j], i[j], i[k]); for (const [v, t] of [[d[j], .02], [i[j], 1], [i[k], 1], [d[j], .02], [i[k], 1], [d[k], .02]]) ekle(v, n, h, t); } }
  // Halkadaki moloz: c = (yarıçap, açı, yükseklik); I.x = 2 işareti
  const top = new THREE.IcosahedronGeometry(1, 0).attributes.position; for (let i = 0; i < (telefon ? 46 : 80); i++) { const s = .012 + R() * R() * .05, r = 1.34 + R() * .75, ac = R() * 6.283, y = (R() - .5) * .09, e = new V(R() - .5, R() - .5, R() - .5).normalize(), ol = new V(.6 + R(), .5 + R() * .8, .6 + R() * .9), f = R() * 6.28; const bz = new Map(), al = v => { const k = anahtar(v); if (!bz.has(k)) bz.set(k, v.clone().multiply(ol).multiplyScalar(s * (.75 + R() * .5))); return bz.get(k); };
    for (let j = 0; j < top.count; j += 3) { const v = [0, 1, 2].map(k => al(new V().fromBufferAttribute(top, j + k))), n = duz(...v); for (const p of v) { P.push(p.x, p.y, p.z); Nr.push(n.x, n.y, n.z); C.push(r, ac, y); O.push(0, 0, 0); E.push(e.x, e.y, e.z, .3 + R() * 0); I.push(2, f); } } }
  const G = new THREE.BufferGeometry(); for (const [ad, d, n] of [['position', P, 3], ['normal', Nr, 3], ['aC', C, 3], ['aO', O, 3], ['aE', E, 4], ['aI', I, 2]]) G.setAttribute(ad, new THREE.Float32BufferAttribute(d, n)); return G;
}
// Halka düzlemi (ay uzayında) ve ay uzayı → gökyüzü dönüşümü
const HALKA = 'vec3 halka(float r,float a,float y){ return vec3(.957,-.29,0.)*cos(a)*r+vec3(.075,.247,-.966)*sin(a)*r+vec3(.28,.925,.258)*y; }';
const AY_V = `
attribute vec3 aC,aO; attribute vec4 aE; attribute vec2 aI; uniform mat4 uM; uniform float uT,uDagi; varying vec3 vN,vP,vD; varying float vI,vF; ${HALKA}
vec3 don(vec3 v,vec3 k,float a){ float s=sin(a),c=cos(a); return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c); }
void main(){ vec3 p,n; float t=uT;
  if(aI.x>1.5){ float a=t*.35+aI.y; p=don(position,aE.xyz,a)+halka(aC.x,aC.y+t*.018/aC.x,aC.z); n=don(normal,aE.xyz,a); vI=0.; }
  else { float w=aE.w, a=uDagi*(w*sin(t*.07+aI.y)+w*.6*sin(t*.043+aI.y*2.7)); p=don(position-aC,aE.xyz,a)*(1.-.42*uDagi*step(.3,w))+aC+(aO+vec3(sin(t*.11+aI.y),cos(t*.13+aI.y*1.7),0.)*.02*w)*uDagi; n=don(normal,aE.xyz,a); vI=aI.x; }
  vN=n; vP=position; vF=aI.x>1.5?1.:0.; vec4 g=uM*vec4(p,1.); vD=g.xyz; gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*g.xyz,1.); }`;
const AY_F = `
uniform sampler2D uG; uniform float uDolu,uAyGuc,uParla,uKizil,uT; uniform vec3 uUfuk,uOrta,uAyRenk; varying vec3 vN,vP,vD; varying float vI,vF;
void main(){ vec3 n=normalize(vN); float l=max(dot(n,normalize(mix(vec3(-.62,.42,.66),vec3(-.12,.16,1.),uDolu))),0.);
  float lek=texture2D(uG,vP.xy*.31+vP.z*.13+.2).r, ince=texture2D(uG,vP.xy*.9+vP.zx*.35).a;
  vec3 kab=mix(vec3(1.,.86,.66),vec3(.60,.50,.56),smoothstep(.44,.70,lek)*.8)*(.80+.34*ince);
  vec3 c=kab*(l*mix(1.12,.98,uDolu)+.10)+vec3(.13,.09,.22)*(1.-l)*.6;
  c+=vec3(.55,.42,.6)*pow(1.-max(n.z,0.),3.)*.18*step(vI,.06)*(1.-uDolu*.6);
  vec3 kor=mix(vec3(1.,.42,.10),vec3(.95,.17,.06),vI)*(.42+.5*vI)*(.75+.5*ince)*(1.+.12*sin(uT*.8+vP.y*5.));   // kırık yüzeyi: içten gelen kehribar ışık
  c=mix(c,kor+kab*l*.35,smoothstep(.012,.10,vI)*mix(.85,1.25,uDolu)); c*=.84+.24*uDolu;
  c=mix(c,kab*(l*.7+.12),vF); c*=mix(vec3(1.),vec3(1.05,.42,.36),uKizil); c*=uAyGuc; c+=uAyRenk*uParla;
  float h=normalize(vD).y; vec3 pus=mix(uUfuk*.85,uOrta,smoothstep(.03,.4,h)); c=mix(c,pus,mix(.10,.92,(1. - smoothstep(-.005, .095,h)))*(1.-.4*uDolu));
  gl_FragColor=vec4(c,1.);${SON}}`;
const TOZ_V = `
attribute vec4 aH; uniform mat4 uM; uniform float uT,uDagi,uPx,uParla; varying float vA; varying float vS; ${HALKA}
void main(){ float t=uT; vec3 p; if(aH.w<1.){ p=halka(aH.x*mix(.93,1.,uDagi),aH.y+t*.03/aH.x,aH.z); vA=.55; }
  else { float s=fract(aH.y*.159+t*.006*(1.+aH.x)); vec3 b=vec3(.55+.35*aH.x,-.05,.1); p=b+vec3(s*1.15+.18*sin(s*5.+aH.x*6.),-1.75*s*s-.15*s+aH.z*3.,aH.z*2.)*1.; vA=sin(s*3.14159)*.6*uDagi; }   // denize dökülen toz
  vA*=.62; vS=aH.w; vec4 g=uM*vec4(p,1.); vA*=smoothstep(0.,.10,normalize(g.xyz).y)*(1.+uParla); gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*g.xyz,1.); gl_PointSize=uPx*(1.5+2.4*pow(fract(aH.w*7.31+aH.y),3.)); }`;
const TOZ_F = `uniform vec3 uAyRenk; varying float vA; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(uAyRenk*vA*pow(max(1.-r,0.),1.6),1.);${SON}}`;
const YIL_V = `
attribute vec4 aY; uniform float uT,uPx,uYildiz; varying vec3 vC; void main(){ float g=.62+.38*sin(uT*(1.+3.*fract(aY.x*9.7))+aY.x*40.)*step(.35,fract(aY.x*3.3)); vC=mix(vec3(.72,.82,1.),vec3(1.,.84,.66),aY.z)*aY.y*g*uYildiz*smoothstep(.05,.42,position.y);
  vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; gl_PointSize=uPx*aY.w; }`;
const YIL_F = `varying vec3 vC; void main(){ vec2 q=abs(gl_PointCoord-.5)*2.; float r=length(q); gl_FragColor=vec4(vC*(pow(max(1.-r,0.),2.)+.5*max(0.,1.-q.x*9.)*max(0.,1.-q.y)+.5*max(0.,1.-q.y*9.)*max(0.,1.-q.x)),1.);${SON}}`;
const HALE_V = `
attribute vec4 aK; attribute vec3 aR; varying vec2 vU; varying vec3 vC; uniform vec4 uS; void main(){ vU=position.xy; vec4 m=viewMatrix*vec4(aK.xyz,1.); float u=-m.z; float yak=smoothstep(.6,2.6,u); m.xyz*=1.-min(.45,aK.w*.55/max(u,.1)); m.xy+=position.xy*aK.w*(1.-min(.45,aK.w*.55/max(u,.1)));
  vC=aR*yak*exp(-uS.x*uS.x*u*u*.6); gl_Position=projectionMatrix*m; }`;
const HALE_F = `varying vec2 vU; varying vec3 vC; void main(){ float r=length(vU); if(r>1.)discard; float a=(1.-r)*(1.-r); gl_FragColor=vec4(vC*(a*a*.75+a*.25+exp(-r*r*70.)*.4),1.);${SON}}`;

export function kur(G) {
  const S = G.sahne, U = G.uniform, tel = G.telefon, doku = gurultuDoku(), renk = h => new THREE.Color(h);
  // ---- hava durumu: bölge verisinden hesaplanan hedef, her karede yumuşak yaklaşılır
  const RENKLER = ['ufuk', 'orta', 'tepe', 'sis', 'anahtar', 'gokIsik', 'yerIsik', 'dolgu', 'ay'], SAYILAR = ['yogun', 'gucA', 'gucG', 'gucD', 'kutup', 'bulut', 'firtina', 'yildiz', 'ayGuc', 'kizil', 'ortam'];
  const bos = () => { const o = {}; RENKLER.forEach(k => o[k] = new THREE.Color()); SAYILAR.forEach(k => o[k] = 0); return o; }, su = bos(), hedef = bos();
  const SEFTALI = renk(0xff9b76), MERCAN = renk(0xf0708a), CIVIT = renk(0x101a4c), MOR = renk(0x4a3f86), DENIZ = { renk: renk(0xffb08a), sis: renk(0x2a3f68) }, BR = {}; for (const id in G.VERI.BOLGE) BR[id] = { renk: renk(G.VERI.BOLGE[id].renk), sis: renk(G.VERI.BOLGE[id].sis) };
  const AY1 = renk(0xfff0cf), AY2 = renk(0xfff8ea), ACIK = renk(0xc9d2ff), KZ = [renk(0xe04a3c), renk(0x5a1c34), renk(0x170a1e), renk(0x3d1a2c), renk(0xff9a86)], DL = [renk(0xffc9a4), renk(0x6a6cb4), renk(0x1c2f78), renk(0x4c5f94)];
  let ruhAdi = null, bolgeId = null, dolu = 0, doluT = -1, cozum = null, dagi = 1, parla = 0, ilk = true;
  const canSayisi = () => G.VERI.CANLI.reduce((n, id) => n + (G.durum.canlar?.[id] ? 1 : 0), 0);
  function hedefle(p) {
    bolgeId = G.bolgeBul(p.x, p.z); const b = BR[bolgeId] || DENIZ, h = hedef, n = canSayisi(), ac = bolgeId && G.durum.canlar?.[bolgeId] ? 1 : 0;
    h.ufuk.copy(SEFTALI).lerp(b.renk, .23).lerp(MERCAN, .16); h.orta.copy(MOR).lerp(b.sis, .3).multiplyScalar(1.02); h.tepe.copy(CIVIT).lerp(b.sis, .16); h.sis.copy(b.sis).lerp(h.ufuk, .10 + .08 * ac).multiplyScalar(1.12 + .2 * ac);
    h.anahtar.copy(AY1).lerp(b.renk, .10); h.gokIsik.copy(ACIK).lerp(b.renk, .12); h.yerIsik.copy(b.sis).lerp(b.renk, .3); h.dolgu.set(0x7fa0ff).lerp(b.sis, .2); h.ay.copy(AY1);
    h.yogun = (bolgeId === 'koru' ? .0074 : bolgeId === 'burun' ? .0078 : bolgeId === 'tuzla' ? .0068 : .0062) * (ac ? .74 : 1); h.gucA = 2.55 + .12 * n + .25 * ac; h.gucG = 1.5 + .06 * n + .2 * ac; h.gucD = .7; h.kutup = .26 + .07 * n + .22 * ac; h.bulut = bolgeId === 'burun' ? .5 : .16; h.firtina = 0; h.yildiz = 1; h.ayGuc = .92 + .03 * n; h.kizil = 0; h.ortam = .42;
    if (dolu > 0) { const k = dolu; h.ufuk.lerp(DL[0], k); h.orta.lerp(DL[1], k); h.tepe.lerp(DL[2], k); h.sis.lerp(DL[3], k * .8); h.anahtar.lerp(AY2, k); h.ay.lerp(AY2, k); h.gucA += .85 * k; h.gucG += .45 * k; h.yogun *= 1 - .35 * k; h.kutup += .35 * k; h.yildiz -= .25 * k; h.ayGuc += .12 * k; h.ortam += .2 * k; }
    if (ruh() === 'boss') { h.ufuk.copy(KZ[0]); h.orta.copy(KZ[1]); h.tepe.copy(KZ[2]); h.sis.copy(KZ[3]); h.anahtar.lerp(KZ[4], .6); h.gokIsik.lerp(KZ[4], .45); h.yerIsik.copy(KZ[1]); h.yogun = .0082; h.gucA = 2.5; h.gucG = 1.6; h.kutup = 0; h.bulut = 1; h.firtina = 1; h.yildiz = .15; h.ayGuc = .85; h.kizil = 1; h.ortam = .3; }
  }
  const ruh = () => dolu > 0 || doluT >= 0 ? 'final' : ruhAdi || (G.boss?.aktif ? 'boss' : null);

  // ---- gök çizimleri
  const px = () => G.vr?.acik ? Math.max(.75, Math.min(2.2, G.vr.pxTan / 690)) : G.render.getPixelRatio() * Math.max(.75, Math.min(1.5, innerHeight / 700));
  const u = { uG: { value: doku }, uT: U.t, uKutup: { value: .4 }, uBulut: { value: .2 }, uFirtina: { value: 0 }, uDolu: { value: 0 }, uAyGuc: { value: 1 }, uYildiz: { value: 1 }, uUfuk: { value: su.ufuk }, uOrta: { value: su.orta }, uTepe: { value: su.tepe }, uSis: { value: su.sis }, uAyYon: { value: AY_YON }, uAyRenk: { value: su.ay }, uSimsek: { value: new THREE.Vector4(0, -1, 0, 0) }, uM: { value: new THREE.Matrix4() }, uDagi: { value: 1 }, uParla: { value: 0 }, uKizil: { value: 0 }, uPx: { value: 1 } };
  { const z = AY_YON.clone().negate(), x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x), p = AY_YON.clone().multiplyScalar(AY_UZAK); u.uM.value.makeBasis(x, y, z).scale(new THREE.Vector3(AY_R, AY_R, AY_R)).setPosition(p); }
  const mal = (v, f, o) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: v, fragmentShader: f, fog: false, ...o }), ek = { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false };
  const koy = (n, s, ad) => { n.frustumCulled = false; n.renderOrder = s; n.name = ad; n.matrixAutoUpdate = false; n.raycast = () => {}; S.add(n); return n; };
  koy(new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), mal(KUBBE_V, KUBBE_F, { side: THREE.BackSide, depthWrite: false, depthTest: false })), -1000, 'gok-kubbe');
  const kirikAy = koy(new THREE.Mesh(ayGeometri(tel), mal(AY_V, AY_F)), -900, 'kirik-ay');
  { const R = rasgele(5), n = tel ? 750 : 1500, p = [], y = []; for (let i = 0; i < n; i++) { const h = .04 + R() * .96, a = R() * 6.283, r = Math.sqrt(1 - h * h), b = R(); p.push(Math.cos(a) * r, h, Math.sin(a) * r); y.push(R(), .25 + b ** 7 * 1.7, R() ** 2, 2 + b ** 9 * 8); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aY', new THREE.Float32BufferAttribute(y, 4)); koy(new THREE.Points(g, mal(YIL_V, YIL_F, ek)), -950, 'yildizlar'); }
  { const R = rasgele(9), n = tel ? 620 : 1300, h = []; for (let i = 0; i < n; i++) if (R() < .72) h.push(1.28 + R() ** .8 * .95, R() * 6.283, (R() - .5) * .05, R() * .99); else h.push(R(), R() * 6.283, (R() - .5) * .09, 1 + R()); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(h, 4)); koy(new THREE.Points(g, mal(TOZ_V, TOZ_F, ek)), -890, 'ay-tozu'); }

  // ---- sahne ışıkları
  const yari = new THREE.HemisphereLight(0xffffff, 0x333344, 2), gunes = new THREE.DirectionalLight(0xffffff, 3), dolgu = new THREE.DirectionalLight(0x7fa0ff, .8); dolgu.position.set(-.45, .5, .9).multiplyScalar(50); S.add(yari, gunes, gunes.target, dolgu, dolgu.target);
  const YARI = 23; let golgeBoy = 0; gunes.castShadow = true; Object.assign(gunes.shadow.camera, { left: -YARI, right: YARI, top: YARI, bottom: -YARI, near: 5, far: 170 }); gunes.shadow.camera.updateProjectionMatrix(); gunes.shadow.bias = -.0006; gunes.shadow.normalBias = .045; gunes.shadow.radius = 2.2;
  const golgeAyar = k => { const n = tel || k === 0 ? 1024 : 2048; if (n === golgeBoy) return; golgeBoy = n; gunes.shadow.mapSize.set(n, n); gunes.shadow.map?.dispose(); gunes.shadow.map = null; }; golgeAyar(); G.on('kalite', golgeAyar);
  const gz = ISIK_YON, gx = new THREE.Vector3(0, 1, 0).cross(gz).normalize(), gy = gz.clone().cross(gx), odak = new THREE.Vector3(), ileri = new THREE.Vector3(), mer = new THREE.Vector3();
  function odakBul() { const k = G.kam.position, o = U.oyuncu.value; G.kam.getWorldDirection(ileri); if (o.distanceToSquared(k) < 30 * 30) odak.copy(o); else { odak.copy(k).addScaledVector(ileri, 16); odak.y = Math.max(G.gelgit.seviye, G.zemin.yukseklik(odak.x, odak.z)) + 1; } }
  function golgeKur() { const yl = Math.hypot(ileri.x, ileri.z) || 1, t = YARI * 2 / golgeBoy; mer.copy(odak); mer.x += ileri.x / yl * 9; mer.z += ileri.z / yl * 9; const a = Math.round(mer.dot(gx) / t) * t, b = Math.round(mer.dot(gy) / t) * t, c = Math.round(mer.dot(gz) / 2) * 2; gunes.target.position.set(0, 0, 0).addScaledVector(gx, a).addScaledVector(gy, b).addScaledVector(gz, c); gunes.position.copy(gunes.target.position).addScaledVector(gz, 85); }

  // ---- ortam haritası (metal/cam yansıması): bir kez üretilir
  try { const os = new THREE.Scene(), pm = new THREE.PMREMGenerator(G.render), m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { a: { value: AY_YON } }, vertexShader: 'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 v; uniform vec3 a; void main(){ vec3 d=normalize(v); float h=d.y; vec3 c=mix(vec3(1.05,.50,.36),mix(vec3(.24,.20,.50),vec3(.07,.10,.32),smoothstep(.2,.8,h)),smoothstep(.0,.32,h)); c=mix(c,vec3(.05,.10,.17),(1. - smoothstep(-.08, .03,h))); float g=dot(d,a); c+=vec3(1.,.9,.7)*(smoothstep(.955,.975,g)*7.+exp((g-1.)*9.)*.5); g=dot(d,normalize(vec3(-.5,.75,.5))); c+=vec3(.4,.55,1.)*smoothstep(.86,.95,g)*1.4; gl_FragColor=vec4(c*1.5,1.); }' });
    os.add(new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), m)); S.environment = pm.fromScene(os, .03).texture; pm.dispose(); m.dispose(); } catch (e) { console.warn('ortam haritası kurulamadı', e); }

  // ---- fener ışığı havuzu: sabit sayıda PointLight, istekler arasında yumuşak dağıtım + tek çizimde hâleler
  const SAYI = tel ? 4 : 8, istek = [], yuva = []; for (let i = 0; i < SAYI; i++) { const l = new THREE.PointLight(0xffffff, 0, 10, 2); l.position.y = -500; S.add(l); yuva.push({ l, sahip: null, k: 0 }); }
  let kap = 128, hK, hR; const hg = new THREE.InstancedBufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); hg.setIndex([0, 1, 2, 0, 2, 3]);
  const kapasite = n => { kap = n; hg.dispose(); hg.setAttribute('aK', hK = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage)); hg.setAttribute('aR', hR = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); }; kapasite(kap); hg.instanceCount = 0;
  const uS = { value: new THREE.Vector4() }; koy(new THREE.Mesh(hg, new THREE.ShaderMaterial({ uniforms: { uS }, vertexShader: HALE_V, fragmentShader: HALE_F, ...ek })), 20, 'haleler');
  const gv = new THREE.Vector3(), SIFIR = new THREE.Vector3();
  function isik(o = {}) {
    const t = { x: o.x ?? 0, y: o.y ?? 0, z: o.z ?? 0, renk: renk(o.renk ?? 0xffc27a), guc: o.guc ?? 1, menzil: o.menzil ?? 9, titre: +(o.titre ?? 0), takip: o.takip || null, oncelik: o.oncelik ?? 1, hale: o.hale, yer: new THREE.Vector3(), f: Math.random() * 100, puan: 0, sec: false, isik: 1, sil() { const i = istek.indexOf(t); if (i >= 0) istek.splice(i, 1); t.sec = false; } };
    istek.push(t); if (istek.length > kap) kapasite(kap * 2); return t;
  }
  let secT = 0; const sirali = [], puanSira = (a, b) => b.puan - a.puan;
  function isiklar(dt, t) {
    const kp = G.kam.position; let n = 0; secT -= dt; const sec = secT <= 0; if (sec) { secT = .16; sirali.length = 0; }
    for (const i of istek) {
      if (i.takip) { const e = i.takip.matrixWorld.elements; i.yer.set(e[12] + i.x, e[13] + i.y, e[14] + i.z); } else i.yer.set(i.x, i.y, i.z);
      i.isik = i.titre ? 1 - i.titre * (.16 + .12 * Math.sin(t * 7.3 + i.f) + .09 * Math.sin(t * 13.7 + i.f * 2.3) + .05 * Math.sin(t * 29 + i.f * 5)) : 1;
      const g = Math.max(0, i.guc), d2 = i.yer.distanceToSquared(kp);
      if (sec) { i.sec = false; const o2 = Math.min(i.yer.distanceToSquared(odak), d2 * 1.4); if (g > .02 && o2 < 70 * 70) { let p = (.4 + Math.min(g, 4)) * i.menzil * i.oncelik / (12 + o2); if (i.takip) { p *= 1.5; if (i.yer.distanceToSquared(U.ay.value) < 2.3 && U.ay.value.lengthSq() > 0) p *= 1000; } for (const y of yuva) if (y.sahip === i) p *= 1.35; i.puan = p; sirali.push(i); } }
      const hr = i.hale ?? Math.min(2.4, .55 + i.menzil * .11) * Math.min(1.5, .7 + .3 * g); if (hr > 0 && g > .01 && d2 < 190 * 190) { const s = Math.min(1.25, .34 + .3 * g) * i.isik; hK.setXYZW(n, i.yer.x, i.yer.y, i.yer.z, hr); hR.setXYZ(n, i.renk.r * s, i.renk.g * s, i.renk.b * s); n++; }
    }
    hg.instanceCount = n; if (n) { hK.needsUpdate = hR.needsUpdate = true; hK.clearUpdateRanges(); hK.addUpdateRange(0, n * 4); hR.clearUpdateRanges(); hR.addUpdateRange(0, n * 3); } uS.value.x = S.fog.density;
    if (sec) { sirali.sort(puanSira); for (let i = 0; i < sirali.length && i < SAYI; i++) sirali[i].sec = true; }
    for (const y of yuva) { const s = y.sahip, iyi = s && s.sec; y.k = Math.max(0, Math.min(1, y.k + (iyi ? dt : -dt) / .4)); if (s && !iyi && y.k <= 0) y.sahip = null;
      if (!y.sahip) for (let i = 0; i < sirali.length && i < SAYI; i++) { const a = sirali[i]; if (!a.sec) continue; let bos = true; for (const z of yuva) if (z.sahip === a) { bos = false; break; } if (bos) { y.sahip = a; y.k = 0; break; } }
      const a = y.sahip; if (a) { y.l.position.copy(a.yer); y.l.color.copy(a.renk); y.l.distance = a.menzil * 1.35; y.l.intensity = 15 * Math.pow(Math.max(0, a.guc), .7) * a.isik * yumusak(y.k); } else y.l.intensity = 0; }
  }

  // ---- şimşek
  let sT = 3, sA = 9; function simsek(dt) { sA += dt; if (su.firtina > .6 && G.mod !== 'duraklat') { sT -= dt; if (sT <= 0) { sT = 4.5 + Math.random() * 6; sA = 0; G.kam.getWorldDirection(gv); const a = Math.atan2(gv.x, gv.z) + (Math.random() - .5) * 1.7; u.uSimsek.value.set(Math.sin(a), Math.cos(a), Math.random(), 0); G.yay('simsek', { yon: a, guc: .6 + Math.random() * .4 }); } } const s = sA > .9 ? 0 : (Math.exp(-sA * 9) + .7 * Math.exp(-Math.abs(sA - .2) * 16)) * su.firtina; u.uSimsek.value.w = Math.min(1, s); return u.uSimsek.value.w; }

  // ---- ayın birleşmesi (6 sn)
  function ayDoldu() { if (dolu >= 1) return Promise.resolve(); if (doluT < 0) { doluT = 0; } return new Promise(r => { const e = cozum; cozum = () => { e?.(); r(); }; }); }
  G.on('basla', () => { ruhAdi = null; doluT = -1; cozum = null; dolu = G.durum.bossBitti ? 1 : 0; dagi = dolu ? 0 : dagiHedef(); ilk = true; });
  const dagiHedef = () => [1, .82, .65, .49, .34][canSayisi()];

  function guncelle(dt, t) {
    odakBul();
    if (doluT >= 0) { doluT += dt; const k = doluT / 6; dagi += (0 - dagi) * Math.min(1, dt * (.35 + 5 * yumusak(k * 1.6))); if (k > .55) dagi = Math.max(0, dagi - dt * .5); dolu = yumusak((k - .5) / .5); const c = (k - .58) / .16; parla = Math.exp(-c * c) * .85 + .2 * yumusak(k * 2) * (1 - dolu); if (k > .58 && k - dt / 6 <= .58) G.grafik?.flas?.(0xfff0cf, .45, 1.2); if (k >= 1) { doluT = -1; dolu = 1; dagi = parla = 0; const c = cozum; cozum = null; c?.(); G.yay('ayDoldu'); } }
    else if (!dolu) dagi += (dagiHedef() - dagi) * Math.min(1, dt * .55);
    hedefle(odak); const h = ilk ? 1 : 1 - Math.exp(-dt * (ruh() === 'final' ? 2.2 : 1.05)); ilk = false; for (const k of RENKLER) su[k].lerp(hedef[k], h); for (const k of SAYILAR) su[k] += (hedef[k] - su[k]) * h;
    const s = simsek(dt); S.fog.color.copy(su.sis); if (s > .01) S.fog.color.lerp(KZ[4], s * .22); S.fog.density = su.yogun;
    yari.color.copy(su.gokIsik); yari.groundColor.copy(su.yerIsik); yari.intensity = su.gucG + s * .9; gunes.color.copy(su.anahtar); gunes.intensity = su.gucA + s * 1.6 + parla * 1.2; dolgu.color.copy(su.dolgu); dolgu.intensity = su.gucD; S.environmentIntensity = su.ortam;
    u.uKutup.value = su.kutup; u.uBulut.value = su.bulut; u.uFirtina.value = su.firtina; u.uYildiz.value = su.yildiz; u.uAyGuc.value = su.ayGuc; u.uKizil.value = su.kizil; u.uDolu.value = dolu; u.uDagi.value = dagi; u.uParla.value = parla; u.uPx.value = px();
    golgeKur(); isiklar(dt, t);
  }
  hedefle(SIFIR); for (const k of RENKLER) su[k].copy(hedef[k]); for (const k of SAYILAR) su[k] = hedef[k]; S.background = null; S.fog.color.copy(su.sis); S.fog.density = su.yogun;
  return { guncelle, isik, gunes, ruh(ad) { ruhAdi = ad === 'boss' || ad === 'final' ? ad : null; }, ayDoldu, renkler: { ufuk: su.ufuk, tepe: su.tepe, orta: su.orta, sis: su.sis, ayYon: AY_YON, ayRenk: su.ay }, gurultu: doku, kirikAy, get dolu() { return dolu; } };
}
