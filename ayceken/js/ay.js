// AYÇEKEN · Dolun: ipe bağlı küçük ay. Takip, atış (erken çağırma, sekme), dolunay şarjı, nişan yardımı/kilit ve gelgit çekme.
// Yüzü yoktur: ruh hâlini ışığının rengi, evresi (hilal → dolunay), toz halkasının hızı/eğimi ve jöle gibi ezilip uzaması anlatır.
// Ek API: G.ay.sarj 0..1, G.ay.ruh, G.ay.menzil, G.ay.birak() (kilidi bırak), G.ay.sevin(sn).
import * as THREE from '../vendor/three/three.module.min.js';
import { mergeVertices } from '../vendor/three/addons/utils/BufferGeometryUtils.js';
import { fbm, yumusak } from './zemin.js';
const V3 = THREE.Vector3, { PI, sin, cos, min, max, abs, exp, hypot, random } = Math, sinir = (x, a, b) => min(b, max(a, x)), YUM = (h, dt) => 1 - exp(-h * dt);
const R0 = .19, NIP = 20, TOZ = 120;
const CIK = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const RENK = { sakin: 0x9fe4ff, merak: 0xc9b8ff, tedirgin: 0xff8f86, mutlu: 0xffd58a, hayir: 0xff7f79 };

// Kraterli gövde: aK krater derinliği, aC çatlak (ay denize düşerken aldığı yara; ışık oradan sızar)
function govdeGeo() {
  let g = new THREE.IcosahedronGeometry(1, 13); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4);
  const p = g.attributes.position, n = p.count, aK = new Float32Array(n), aC = new Float32Array(n), v = new V3(), K = [];
  for (let i = 0; i < 17; i++) { const y = 1 - (i + .5) / 17 * 2, a = i * 2.39996 + sin(i * 7.1) * .4, r = Math.sqrt(1 - y * y); K.push({ d: new V3(cos(a) * r, y, sin(a) * r), r: .16 + .2 * abs(sin(i * 12.9 + 1)) ** 2 }); }
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).normalize(); let h = (fbm(v.x * 2.2 + 7, v.y * 2.2 + v.z * 1.7 + 3, 3) - .5) * .12, k = 0;
    for (const c of K) { const u = Math.acos(sinir(v.dot(c.d), -1, 1)) / c.r; if (u < 1.5) { h += -.36 * c.r * (1 - yumusak(.25, .95, u)) + .13 * c.r * exp(-((u - 1.02) ** 2) * 22); k = max(k, 1 - yumusak(.45, 1, u)); } }
    const y = v.x * .82 + v.y * .3 - .12 + sin(v.y * 5 + v.z * 2) * .13 + sin(v.y * 13 + v.z * 7) * .05, c = exp(-y * y * 900) * yumusak(-.35, .1, v.z + .3 * v.y); h -= c * .05;
    aK[i] = k; aC[i] = c; v.multiplyScalar(1 + h); p.setXYZ(i, v.x, v.y, v.z); }
  g.setAttribute('aK', new THREE.BufferAttribute(aK, 1)); g.setAttribute('aC', new THREE.BufferAttribute(aC, 1)); g.computeVertexNormals(); return g;
}

// Dolun'un görünen parçaları: gövde, toz halkası, hâle, ip. Arkadaşların ayı da (dost.js) bununla kurulur.
let geoAy = null;
export function gorselKur(sahne) {
  const U = { t: { value: 0 }, renk: { value: new THREE.Color(RENK.sakin) }, faz: { value: .65 }, guc: { value: 1 }, eksen: { value: new V3(0, 1, 0) }, esne: { value: 1 }, sarj: { value: 0 }, donus: { value: 0 }, boyPx: { value: 540 }, sikis: { value: 1 } };
  const SM = (vs, fs, u, o = {}) => new THREE.ShaderMaterial({ uniforms: { ...U, ...u }, vertexShader: vs, fragmentShader: fs, ...o });
  const EKLE = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const grup = new THREE.Group(); grup.name = 'dolun'; sahne.add(grup); geoAy ??= govdeGeo();
  const ESNE = 'uniform vec3 eksen; uniform float esne; vec3 esnet(vec3 w){ float a=dot(w,eksen); return (w-eksen*a)/sqrt(esne)+eksen*a*esne; }';

  // --- gövde
  const govde = new THREE.Mesh(geoAy, SM(`${ESNE} attribute float aK; attribute float aC; varying vec3 vN,vP,vO; varying float vK,vC;
    void main(){ vK=aK; vC=aC; vO=position; vec3 m=modelMatrix[3].xyz, w=esnet((modelMatrix*vec4(position,1.)).xyz-m); vN=normalize(mat3(viewMatrix)*(mat3(modelMatrix)*normal)); vec4 q=viewMatrix*vec4(m+w,1.); vP=q.xyz; gl_Position=projectionMatrix*q; }`,
  `uniform vec3 renk; uniform float faz,guc,t,sarj; varying vec3 vN,vP,vO; varying float vK,vC;
    void main(){ vec3 N=normalize(vN), E=normalize(-vP); float a=mix(2.2,.35,faz); vec3 L=normalize(vec3(sin(a)*.93,sin(a)*.36,cos(a)));
      float l=smoothstep(-.1,.42,dot(N,L)), f=pow(1.-max(0.,dot(N,E)),2.4), benek=.5+.5*sin(vO.x*9.+sin(vO.y*11.)*1.3+vO.z*7.);
      vec3 sut=mix(vec3(1.,.92,.76),vec3(.78,.84,1.),benek*.6); sut=mix(sut,vec3(.25,.31,.56),vK*.86); sut*=.86+.14*N.y; sut=mix(sut,renk*.35,min(1.,vC*.8));
      vec3 c=sut*l*(.42+.4*guc)*(.82+.18*dot(N,L)); c+=mix(vec3(.035,.05,.12),renk*.2,.45)*(1.-l)*(1.-.4*vK);
      c+=renk*f*(.28+.5*guc)*(.35+.65*l); c+=renk*vK*(.06+.14*guc)*(.7+.3*sin(t*2.+vO.y*6.)); c+=mix(renk,vec3(1.),.35)*vC*(1.+1.4*guc+2.*sarj)*(.75+.25*sin(t*3.1+vO.y*5.));
      gl_FragColor=vec4(c*(1.-sarj*.12),1.); ${CIK} }`)); grup.add(govde);

  // --- toz halkası: tek nokta bulutu, dönüşü köşe gölgelendiricisinde
  const tg = new THREE.BufferGeometry(), to = new Float32Array(TOZ * 4); for (let i = 0; i < TOZ; i++) { const ic = i % 4; to[i * 4] = (ic ? 1.62 + ic * .16 : 2.45) + (random() - .5) * .16; to[i * 4 + 1] = random() * PI * 2; to[i * 4 + 2] = (random() - .5) * .12; to[i * 4 + 3] = .05 + random() ** 3 * .13; }
  tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TOZ * 3), 3)); tg.setAttribute('aO', new THREE.BufferAttribute(to, 4));
  const halka = new THREE.Points(tg, SM(`attribute vec4 aO; uniform float donus,boyPx,t,sikis,guc; varying float vA; void main(){ float a=aO.y+donus/pow(aO.x,1.5), r=mix(1.35,aO.x,sikis); vec3 p=vec3(cos(a)*r,aO.z+sin(t*1.7+aO.y*3.)*.05,sin(a)*r); vec4 q=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q;
      float s=aO.w*length(modelMatrix[0].xyz)*projectionMatrix[1][1]*boyPx/-q.z; vA=min(1.,s*s*.3)*(.55+.45*sin(t*2.3+aO.y*17.)); gl_PointSize=max(1.6,s); }`,
  `uniform vec3 renk; uniform float guc; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=(1. - smoothstep(.1, 1.,d))*vA; gl_FragColor=vec4(mix(renk,vec3(1.,.95,.85),.45)*(.7+.7*guc),a); ${CIK} }`, {}, EKLE)); halka.frustumCulled = false; grup.add(halka);

  // --- hâle (kameraya dönük)
  const DON = 'vec4 q=viewMatrix*vec4(modelMatrix[3].xyz,1.); float o=length(modelMatrix[0].xyz); q.xy+=position.xy*o; q.z+=min(o*.55,-q.z*.3); gl_Position=projectionMatrix*q;', kare = new THREE.PlaneGeometry(2, 2);
  const hale = new THREE.Mesh(kare, SM(`varying vec2 vU; void main(){ vU=position.xy; ${DON} }`, `uniform vec3 renk; uniform float guc,sarj,t; varying vec2 vU; void main(){ float d=length(vU), a=atan(vU.y,vU.x), k=max(0.,1.-d);
      float i=pow(k,2.6)*.3*min(guc,1.3); float isin=pow(.5+.5*sin(a*9.+t*2.+sin(a*4.-t)*1.4),4.)*pow(k,1.5); i+=sarj*isin*.5+sarj*exp(-pow((d-(1.-fract(t*1.4)))*9.,2.))*k*.6; gl_FragColor=vec4(renk,i); ${CIK} }`, {}, EKLE)); hale.renderOrder = 3; grup.add(hale);

  // --- ip: verlet noktalar, kameraya dönük şerit
  const ipP = [], ipE = []; for (let i = 0; i < NIP; i++) { ipP.push(new V3()); ipE.push(new V3()); }
  const ig = new THREE.BufferGeometry(), iPoz = new Float32Array(NIP * 6), iTeg = new Float32Array(NIP * 6), iYan = new Float32Array(NIP * 4), iIn = []; for (let i = 0; i < NIP; i++) { iYan.set([-1, i / (NIP - 1), 1, i / (NIP - 1)], i * 4); if (i) { const a = i * 2; iIn.push(a - 2, a - 1, a, a - 1, a + 1, a); } }
  ig.setAttribute('position', new THREE.BufferAttribute(iPoz, 3).setUsage(THREE.DynamicDrawUsage)); ig.setAttribute('aT', new THREE.BufferAttribute(iTeg, 3).setUsage(THREE.DynamicDrawUsage)); ig.setAttribute('aY', new THREE.BufferAttribute(iYan, 2)); ig.setIndex(iIn);
  const ipU = { kay: { value: new V3() }, akis: { value: 0 }, parla: { value: 0 } };
  const ip = new THREE.Mesh(ig, SM(`attribute vec3 aT; attribute vec2 aY; uniform vec3 kay; uniform float boyPx; varying vec2 vY; void main(){ vY=aY; float g=1.-aY.y; vec4 q=viewMatrix*vec4(position+kay*g*g,1.); vec3 T=mat3(viewMatrix)*aT; vec2 n=normalize(vec2(-T.y,T.x)+1e-5); float w=max(.015,1.7*-q.z/(projectionMatrix[1][1]*boyPx)); q.xy+=n*aY.x*w; gl_Position=projectionMatrix*q; }`,
  `uniform vec3 renk; uniform float akis,parla,guc; varying vec2 vY; void main(){ float k=1.-abs(vY.x), f=fract(vY.y*2.-akis), n=exp(-pow((f-.5)*7.,2.)); vec3 c=mix(vec3(1.,.86,.62),renk,smoothstep(.0,.7,vY.y)); gl_FragColor=vec4(c*(.75+n*.9+parla*1.4),smoothstep(0.,.8,k)*(.5+.4*n+.3*parla)); ${CIK} }`, ipU, { ...EKLE, side: THREE.DoubleSide })); ip.frustumCulled = false; ip.name = 'dolun-ip'; sahne.add(ip);
  return { U, SM, EKLE, DON, kare, grup, govde, halka, hale, ip, ig, ipP, ipE, iPoz, iTeg, ipU };
}

export { R0, NIP, RENK };
export function kur(G) {
  const { U, SM, EKLE, DON, kare, grup, govde, halka, hale, ip, ig, ipP, ipE, iPoz, iTeg, ipU } = gorselKur(G.sahne);

  // --- hedef işareti: dönen hilaller
  const isU = { kil: { value: 0 }, alfa: { value: 0 }, ton: { value: new THREE.Color() } };
  const isaret = new THREE.Mesh(kare, SM(`varying vec2 vU; void main(){ vU=position.xy; ${DON} }`, `uniform float t,kil,alfa; uniform vec3 ton; varying vec2 vU; void main(){ float d=length(vU), a=atan(vU.y,vU.x), r=mix(.86,.7,kil)+.02*sin(t*4.);
      float c=smoothstep(.45,1.,abs(cos((a*mix(2.,3.,step(.5,kil))+t*mix(.7,1.6,kil))*.5)));
      float w=(.03+.085*c)*mix(.8,1.3,kil), dis=1.-smoothstep(w*.55,w,abs(d-r+w*.35)); dis*=smoothstep(.0,.25,c); float ucgen=kil*(1.-smoothstep(.04,.07,d));
      float golge=(1.-smoothstep(w,w+.12,abs(d-r)))*c*.35; float g=max(dis,ucgen); vec3 k=mix(vec3(.02,.03,.09),ton*1.25,g/(g+golge+1e-4)); gl_FragColor=vec4(k,max(g,golge)*alfa); ${CIK} }`, isU, { transparent: true, depthWrite: false, depthTest: false })); isaret.renderOrder = 20; isaret.visible = false; G.sahne.add(isaret);

  // --- denizdeki ışık sütunu
  const suU = { a: { value: 0 }, yon: { value: 1 } };
  const sutun = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.25, 1, 28, 1, true).translate(0, .5, 0), SM(`varying vec2 vU; varying vec3 vN,vP; void main(){ vU=uv; vN=normalMatrix*normal; vec4 q=modelViewMatrix*vec4(position,1.); vP=q.xyz; gl_Position=projectionMatrix*q; }`,
  `uniform vec3 renk; uniform float a,t,yon; varying vec2 vU; varying vec3 vN,vP; void main(){ float k=pow(abs(dot(normalize(vN),normalize(vP))),2.2), s=.6+.4*sin(vU.x*37.7+sin(vU.x*19.+t)*2.), b=.65+.35*sin(vU.y*26.-t*7.*yon); gl_FragColor=vec4(mix(renk,vec3(1.),.4)*1.15,min(.85,k*s*b*pow(1.-vU.y,1.3)*a*1.3)); ${CIK} }`, suU, { transparent: true, depthWrite: false })); sutun.visible = false; sutun.frustumCulled = false; G.sahne.add(sutun);

  // --- durum
  const pos = grup.position, hiz = new V3(), hedefNok = new V3(), bas = new V3(), uc = new V3(), ucEski = new V3(), yumUc = new V3(), A = new V3(), B = new V3(), C = new V3(), D = new V3(), E = new V3(), Q = new V3(), yonV = new V3(), kamYon = new V3(), eskiPos = new V3();
  const b0 = new V3(), b1 = new V3(), b2 = new V3(), ofs = new V3(), isPos = new V3();
  let ad = 'takip', t = 0, ilk = true, esneHiz = 0, esne = 1, boy = 1, parla = 0, faz = .65, titre = 0, sevinc = 0, tehlike = 0, donusHiz = .8, yan = 1;
  let oner = null, kilit = null, nisanT = 0, kayipT = 0, kilitBas = -1, isAlfa = 0, isHedef = null; const gezilen = new Set(), aday = [];
  let sarjT = -1, sarj = 0, sarjTik = 0, dolu = false, ucusU = 0, ucusBoy = 1, hed = null, donT = 0, tampon = 0, iz = null, kivrim = 1, menzilAt = 20, bekle = 0; const vurulan = new Set();
  let cekT = 0, cekYon = 1, cekKapi = 0, halkaSay = 0, sutunT = 9; const sutunYer = new V3(); let merakNok = null, merakT = 0;
  const renkH = new THREE.Color(), rk = {}; for (const k in RENK) rk[k] = new THREE.Color(RENK[k]);
  const menzil = () => 20 + 4 * (G.durum.yukseltme.ay || 0), dokun = () => G.giris.cihaz === 'dokunma' || G.telefon;
  const basNok = o => o.copy(G.oyuncu.pos || G.uniform.oyuncu.value).setY((G.oyuncu.pos?.y ?? 0) + 1.35);
  const ucNok = o => { const u = G.karakter?.asaUcu; return u ? u.getWorldPosition(o) : basNok(o).setY(o.y + .5); };
  const isik = G.gok.isik?.({ x: 0, y: 0, z: 0, renk: 0xbfe6ff, guc: 1.6, menzil: 11, takip: grup, oncelik: 1.6, oncelikli: true, hale: 1.1 }) || {}, isikTaban = 1.6;
  const patlat = (p, tur) => G.efekt?.patlat?.(p, tur), hal = (p, r, b) => G.efekt?.halka?.(p, r, b);
  const dur = a => { ad = a; t = 0; api.durumAdi = a; };
  const it = g => { esneHiz += g; };
  const izSil = () => { iz?.sil?.(); iz = null; };

  // ---------- nişan
  const canHazir = h => { const b = G.bolgeBul(h.pos.x, h.pos.z), a = b && G.nesne.aynalar?.(b); return !!a && a.toplam > 0 && a.yanan >= a.toplam && !G.durum.canlar[b]; };
  const uygun = h => h && h.aktif !== false && h.pos && (h.kilit || (h.tur === 'can' && canHazir(h)));
  // kafesi açılmış ama henüz çalmamış çan da nişan alınabilir
  const gorunur = h => { basNok(A); C.copy(h.pos).sub(A); const d = C.length(), m = d - (h.r || .5) - .55; if (m <= .5) return true; C.divideScalar(d); return G.fizik.isin(A, C, m, .05) >= m - .01; };
  function tara() {
    const kam = G.kam, M = menzil(), dk = dokun(); kam.getWorldDirection(kamYon); basNok(Q); aday.length = 0; const oy = G.oyuncu.yon || 0, fx = sin(oy), fz = cos(oy);
    for (const h of G.hedefler) { if (!uygun(h)) continue; const uz = h.pos.distanceTo(Q); if (uz > M + (h.r || 0)) continue; B.copy(h.pos).sub(kam.position); const n = B.length() || 1, on = B.dot(kamYon) / n; if (on < .35) continue;
      D.copy(h.pos).project(kam); if (abs(D.x) > .96 || abs(D.y) > .96) continue;
      const yat = (B.x * kamYon.x + B.z * kamYon.z) / ((hypot(B.x, B.z) || 1) * (hypot(kamYon.x, kamYon.z) || 1)), aci = Math.acos(sinir(yat, -1, 1)), onde = ((h.pos.x - Q.x) * fx + (h.pos.z - Q.z) * fz) / (uz || 1);
      let p = aci * 1.25 + abs(D.y) * .15 + uz / M * .55 - (dk ? .3 : .12) * onde; if (h.tur === 'ayna') p -= .4; if (h === oner) p -= .14; if (aci > (dk ? .85 : .62) && uz > 3.5) continue; h._ayPuan = p; aday.push(h); }
    aday.sort((a, b) => a._ayPuan - b._ayPuan);
  }
  const enIyi = haric => { let n = 0; for (const h of aday) { if (haric?.has(h)) continue; if (n++ > 6) break; if (gorunur(h)) return h; } return null; };
  function kilitle(h) { kilit = h; kayipT = 0; if (h) { gezilen.add(h); isHedef = null; it(2); G.giris.titret?.(12, .3); } else gezilen.clear(); G.yay('ayKilit', { hedef: h }); }
  function nisan(dt) {
    const g = G.giris;
    if (g.basti('kilit')) { kilitBas = 0; tara(); if (kilit) kilitle(enIyi(gezilen)); else { gezilen.clear(); const h = enIyi(); if (h) kilitle(h); } }
    if (kilitBas >= 0) { if (!g.basili('kilit')) kilitBas = -1; else if ((kilitBas += dt) > .45) { kilitBas = -1; if (kilit) kilitle(null); } }
    if (kilit) { const u = kilit.pos.distanceTo(basNok(Q)); if (!G.hedefler.includes(kilit) || kilit.aktif === false) { const son = kilit; tara(); const h = son.tur === 'ayna' || son.tur === 'can' ? null : enIyi(); kilitle(h && h.tur !== 'ayna' && h.tur !== 'can' ? h : null); } else if (u > menzil() * 1.35) kilitle(null); }
    if ((nisanT -= dt) <= 0) { nisanT = .12; tara(); oner = enIyi(); if (kilit) { kayipT = gorunur(kilit) ? 0 : kayipT + .12; if (kayipT > 3) kilitle(null); }
      tehlike = 0; merakNok = null; let my = 14; for (const h of G.hedefler) { if (h.aktif === false || !h.pos) continue; const u = h.pos.distanceTo(Q); if (h.tur === 'ayna') { if (u < my) { my = u; merakNok = h.pos; } } else if (h.kilit && h.tur !== 'can' && u < 11) tehlike = max(tehlike, 1 - u / 14); } }
    api.hedef = kilit || oner; api.kilitli = !!kilit;
  }

  // ---------- atış
  const cubuk = (u, o) => { const k = 1 - u; return o.set(b0.x * k * k + b1.x * 2 * u * k + b2.x * u * u, b0.y * k * k + b1.y * 2 * u * k + b2.y * u * u, b0.z * k * k + b1.z * 2 * u * k + b2.z * u * u); };
  const acik = (a, b) => { E.copy(b).sub(a); const n = E.length(); if (n < .3) return true; E.divideScalar(n); return G.fizik.isin(a, E, n - .2, .12) >= n - .21; };
  function firlat(guclu) {
    dolu = !!guclu; hed = kilit || oner; if (hed && (hed.aktif === false || !G.hedefler.includes(hed))) hed = null; menzilAt = menzil() * (dolu ? 1.15 : 1); if (hed && hed.pos.distanceTo(basNok(Q)) > menzilAt + 2) hed = null;
    vurulan.clear(); basNok(Q); if (pos.distanceTo(Q) > 3 || !acik(Q, pos)) pos.copy(Q).add(C.set(0, .5, 0)); b0.copy(pos);
    if (hed) b2.copy(hed.pos); else { G.kam.getWorldDirection(D); D.y = sinir(D.y + .3, -.35, .9); D.normalize(); const m = G.fizik.isin(Q, D, menzilAt, .1); b2.copy(Q).addScaledVector(D, max(1.2, m)); }
    C.copy(b2).sub(b0); const n = C.length(); kivrim = -kivrim; ofs.set(-C.z, 0, C.x).normalize().multiplyScalar(min(2.6, n * .2));
    let bul = false; for (const k of [kivrim, -kivrim, 0]) { b1.copy(b0).lerp(b2, .45).addScaledVector(ofs, k); b1.y += min(1.3, n * .09); C.copy(b2); if (hed) C.lerp(b1, min(.6, ((hed.r || .5) + .5) / max(1, n * .55))); if (acik(b0, b1) && acik(b1, C)) { bul = true; break; } } if (!bul) b1.copy(Q).lerp(b2, .25);
    ucusU = 0; ucusBoy = max(1, b0.distanceTo(b1) + b1.distanceTo(b2)); bekle = 0; sarjT = -1; izSil(); iz = G.efekt?.iz?.(grup, dolu ? 0xffe3ae : 0xa8e8ff) || null; dur('atildi'); it(dolu ? 9 : 6); parla = dolu ? 1.6 : 1; G.giris.titret?.(dolu ? 60 : 18, dolu ? .8 : .35);
    patlat(pos, 'ay'); G.oyuncu.atPoz?.(hed ? hed.pos : b2); G.yay('ayAt', { hedef: hed, dolunay: dolu, pos });
  }
  function vur(h, yon) { if (vurulan.has(h)) return false; vurulan.add(h); let e = false; try { e = h.hasarAl?.(dolu ? 4 + (G.durum.yukseltme.ay || 0) : 1 + .5 * (G.durum.yukseltme.ay || 0), yon.clone(), dolu ? 'dolunay' : 'ay'); } catch (x) { console.error('[ay] hasarAl', x); }
    G.yay('ayVur', { hedef: h, etkili: e !== false, dolunay: dolu, pos: pos.clone() }); return e !== false; }
  function patla(p) { // dolunay: geniş alan
    const r = 4.6 + .5 * (G.durum.yukseltme.ay || 0); for (const h of [...G.hedefler]) if (h.aktif !== false && h.pos && !vurulan.has(h) && h.pos.distanceTo(p) < r + (h.r || .5) && (h.tur !== 'ayna' && h.tur !== 'can' || h.pos.distanceTo(p) < 2.2)) { C.copy(h.pos).sub(p); C.lengthSq() < .01 ? C.set(0, 1, 0) : C.normalize(); vur(h, C); }
    A.copy(p); hal(A, 0xffe3ae, r); hal(A, 0x9fe4ff, r * .6); patlat(A, 'ay'); patlat(A, 'kivilcim'); const s = G.gelgit.seviye; if (abs(p.y - s) < 2.5 && G.fizik.yukseklik(p.x, p.z) < s) G.su?.sicrat?.(p.x, p.z, 2.5); G.kamera?.sarsi?.(.45, .5); G.grafik?.flas?.(0xfff0cf, .28, .25); G.giris.titret?.(140, 1); parla = 2.4; it(-10);
  }
  function geri(sek) { if (dolu && ad === 'atildi' && sek !== 'erken') patla(pos); dolu = false; izSil(); dur('donuyor'); donT = 0; if (sek === true) { hiz.copy(yonV).multiplyScalar(-9); hiz.y += 4.5; it(-7); } else if (sek === 'vur') { hiz.copy(yonV).multiplyScalar(-6); hiz.y += 5; it(-8); } else hiz.copy(yonV).multiplyScalar(6); }
  function ucus(dt) {
    eskiPos.copy(pos); if (hed) { if (hed.aktif === false) hed = null; else b2.copy(hed.pos); }
    const v = (dolu ? 24 : 31) * (hed ? 1 : 1 - .75 * ucusU ** 3); ucusU += v * dt / ucusBoy; cubuk(min(1, ucusU), pos); C.copy(pos).sub(eskiPos); const n = C.length(); if (n > 1e-5) yonV.copy(C).divideScalar(n); hiz.copy(yonV).multiplyScalar(v);
    // yol boyunca hedefler
    const pay = (dolu ? .95 : dokun() ? .5 : .38); for (const h of [...G.hedefler]) { if (h.aktif === false || !h.pos || vurulan.has(h)) continue; B.copy(h.pos).sub(eskiPos); const s = sinir(B.dot(yonV), 0, n); D.copy(eskiPos).addScaledVector(yonV, s); if (D.distanceTo(h.pos) > (h.r || .5) + pay) continue;
      if (h !== hed && (h.tur === 'ayna' || h.tur === 'can') && hed) continue; pos.copy(D); const e = vur(h, yonV); patlat(pos, e ? 'ay' : 'kivilcim'); hal(pos, e ? 0xcff2ff : 0xffc27a, dolu ? 2 : 1.1); G.kamera?.sarsi?.(e ? .14 : .07, .18); G.giris.titret?.(30, .5); parla = max(parla, 1.4);
      if (h === hed || !hed || !e || dolu) return geri(e ? 'vur' : true); }
    const sv = G.gelgit.seviye; if ((eskiPos.y - sv) * (pos.y - sv) < 0 && G.fizik.yukseklik(pos.x, pos.z) < sv) { G.su?.sicrat?.(pos.x, pos.z, 1); patlat(pos, 'su'); }
    const eng = n > 1e-4 && G.fizik.isin(eskiPos, yonV, n + .15, .1) < n + .14, yer = G.fizik.yukseklik(pos.x, pos.z) + .15;
    if (eng || pos.y < yer) { if (hed && pos.distanceTo(hed.pos) < (hed.r || .5) + 1) { const h = hed; vur(h, yonV); patlat(pos, 'ay'); return geri('vur'); } if (eng) pos.copy(eskiPos); else pos.y = yer; patlat(pos, 'kivilcim'); patlat(pos, 'toz'); hal(pos, 0xffe6bd, .8); G.kamera?.sarsi?.(.06, .12); return geri(true); }
    if (ucusU >= 1) { if (hed && !vurulan.has(hed)) { vur(hed, yonV); patlat(pos, 'ay'); return geri('vur'); } if ((bekle += dt) > .09) geri(); }
  }
  function donus(dt) { donT += dt; C.copy(hedefNok).sub(pos); const n = C.length(), h = 12 + donT * 55; C.multiplyScalar(min(h, n / dt * .5) / (n || 1)); hiz.lerp(C, YUM(3 + donT * 16, dt)); pos.addScaledVector(hiz, dt); const y = G.fizik.yukseklik(pos.x, pos.z) + .25; if (pos.y < y) pos.y = y;
    if (n < .7 || donT > 1.6) { if (donT > 1.6) pos.copy(hedefNok); hiz.multiplyScalar(.25); dur('takip'); it(-5); parla = max(parla, .5); G.yay('ayDondu'); if (tampon > 0) { tampon = 0; atisBas(); } } }
  function atisBas() { if (G.durum.yetenek.dolunay) { if (G.giris.basili('at')) { sarjT = 0; sarj = 0; sarjTik = 0; } else firlat(false); } else firlat(false); }
  function atisGirdi(dt) {
    const g = G.giris, o = G.oyuncu.anim?.hal, olu = o === 'ol'; tampon -= dt; if (olu) { sarjT = -1; sarj = 0; if (ad === 'sarj') dur('takip'); return; }
    if (g.basti('at')) { if (ad === 'takip' || ad === 'cekiyor') { if (ad === 'cekiyor') dur('takip'); atisBas(); } else if (ad === 'atildi' && t > .12) geri('erken'); else if (ad === 'donuyor') tampon = .4; }
    if (sarjT >= 0) { sarjT += dt; if (sarjT > .22 && ad === 'takip') { dur('sarj'); G.oyuncu.sarjPoz?.(true); G.yay('aySarj', { ac: true }); } sarj = sinir((sarjT - .22) / (1.05 - .1 * (G.durum.yukseltme.ay || 0)), 0, 1);
      if (sarj > 0 && (sarjTik -= dt) <= 0 && sarj < 1) { sarjTik = .16; G.giris.titret?.(14, .2 + sarj * .4); } if (sarj >= 1 && sarjTik > -5) { sarjTik = -9; parla = 2; it(5); hal(pos, 0xffe3ae, 1.6); G.giris.titret?.(50, .7); G.yay('aySarj', { tam: true }); }
      if (!g.basili('at') || sarjT > 6) { const tam = sarj > .55; if (ad === 'sarj') { G.oyuncu.sarjPoz?.(false); G.yay('aySarj', { ac: false }); } firlat(tam); } }
    else sarj = max(0, sarj - dt * 5);
  }

  // ---------- gelgit
  function denizBul(o) { const s = min(G.gelgit.hedef, G.gelgit.seviye) - .4, k = G.kamera?.aci ?? 0; let en = 1e9; const p = G.oyuncu.pos; o.set(p.x + sin(k) * 40, 0, p.z + cos(k) * 40);
    for (let r = 7; r < 75; r += 6) for (let i = -3; i <= 3; i++) { const a = k + i * .16, x = p.x + sin(a) * r, z = p.z + cos(a) * r; if (abs(x) > 195 || abs(z) > 195 || G.fizik.yukseklik(x, z) > s) continue; const c = abs(r - 20) + abs(i) * 4 + (r < 12 ? 10 : 0); if (c < en) { en = c; o.x = x; o.z = z; } } return o; }
  function gelgitGirdi(dt) { cekKapi -= dt; const g = G.giris, k = g.basti('gelgitArti') ? 1 : g.basti('gelgitEksi') ? -1 : 0; if (k && cekKapi <= 0) { cekKapi = .35; const oldu = G.gelgit.ayarla(G.gelgit.kademe + k); if (!oldu && titre < .5) titre = .55; } }
  G.on('gelgitKilitli', () => { titre = 1; it(-4); G.giris.titret?.(40, .4); });
  G.on('gelgit', e => { if (e.uzak) cekKapi = max(cekKapi, .9);   // arkadaş denizi yeni çevirdiyse aynı anda basılan tuş onu geri almasın
    if (!G.oynuyor || e.ani) return; cekYon = e.kademe > e.eski ? 1 : -1; halkaSay = 0; sutunT = 0; denizBul(sutunYer); suU.yon.value = -cekYon; if (ad === 'takip' || ad === 'sarj' || ad === 'cekiyor') { sarjT = -1; dur('cekiyor'); cekT = 0; it(cekYon * 7); } parla = 1.8; G.oyuncu.gelgitPoz?.(cekYon); G.kamera?.sarsi?.(.12, 1.1); G.giris.titret?.(90, .5); });
  G.on('hasar', () => { if (ad === 'sarj') { sarjT = -1; dur('takip'); G.oyuncu.sarjPoz?.(false); G.yay('aySarj', { ac: false }); } it(-6); titre = max(titre, .4); });
  for (const o of ['ayna', 'kafes', 'can', 'kirik']) G.on(o, e => { if (e?.uzak?.uzakta) return; sevinc = o === 'can' ? 5 : 2.4; it(5); });
  G.on('basla', () => { ilk = true; kilit = oner = null; gezilen.clear(); sarjT = -1; sarj = 0; dolu = false; izSil(); dur('takip'); sutunT = 9; api.hedef = null; api.kilitli = false; });

  // ---------- takip ve görünüş
  function takip(dt) {
    const o = G.oyuncu, y = o.yon || 0, s = G.t; yumUc.lerp(uc, YUM(7, dt)); // sağ omuz üstü ile asa ucunun ortası
    yan += (sinir((-(uc.x - o.pos.x) * cos(y) + (uc.z - o.pos.z) * sin(y)) * 4, -1, 1) - yan) * YUM(1.5, dt); // asayı hangi elde tutuyorsa o yanda
    hedefNok.set(o.pos.x - cos(y) * .62 * yan - sin(y) * .12, o.pos.y + 2.05, o.pos.z + sin(y) * .62 * yan - cos(y) * .12).lerp(C.copy(yumUc).setY(yumUc.y + .62), .55);
    hedefNok.x += sin(s * .9) * .1 + sin(s * 2.3) * .03; hedefNok.z += cos(s * .73) * .1; hedefNok.y += sin(s * 1.6) * .09;
    if (o.anim?.hal === 'ol') hedefNok.set(o.pos.x, o.pos.y + .75, o.pos.z);
    const ilgi = kilit?.pos || (tehlike > .2 ? null : merakNok); if (ilgi && ad === 'takip' && sevinc <= 0) { merakT = min(1, merakT + dt * .8); C.copy(ilgi).sub(hedefNok); const n = C.length() || 1; hedefNok.addScaledVector(C, min(.75, n * .2) / n * merakT * (.7 + .3 * sin(s * 1.3))); } else merakT = 0;
    if (tehlike > .3 && ad === 'takip') { hedefNok.x += (o.pos.x - hedefNok.x) * .35 * tehlike; hedefNok.z += (o.pos.z - hedefNok.z) * .35 * tehlike; }
    if (sevinc > 0) { const a = s * 6.5, k = min(1, sevinc); hedefNok.x = o.pos.x * k + hedefNok.x * (1 - k) + cos(a) * .95 * k; hedefNok.z = o.pos.z * k + hedefNok.z * (1 - k) + sin(a) * .95 * k; hedefNok.y += sin(a * .5) * .3 * k; }
  }
  function yayla(dt, sert, son) { C.copy(hedefNok).sub(pos).multiplyScalar(sert); hiz.addScaledVector(C, dt).multiplyScalar(exp(-son * dt)); if (hiz.lengthSq() > 900) hiz.setLength(30); pos.addScaledVector(hiz, dt);
    // oyuncuyla arasına duvar girmesin; yere ve suya batmasın
    basNok(Q); C.copy(pos).sub(Q); const n = C.length(); if (n > .3) { C.divideScalar(n); const m = G.fizik.isin(Q, C, n + .3, .1); if (m < n + .29) { pos.copy(Q).addScaledVector(C, max(.15, m - .28)); const k = hiz.dot(C); if (k > 0) hiz.addScaledVector(C, -k * 1.4); } }
    const alt = max(G.fizik.yukseklik(pos.x, pos.z) + .4, G.gelgit.seviye + .32); if (pos.y < alt) { pos.y += (alt - pos.y) * YUM(20, dt); if (hiz.y < 0) hiz.y *= -.3; } }

  function ipGuncelle(dt) {
    const alt = R0 * boy * .95; C.copy(ipP[NIP - 2]).sub(pos); C.lengthSq() > 1e-6 ? C.normalize() : C.set(0, -1, 0); D.copy(pos).addScaledVector(C, alt); const son = ipP[NIP - 1];
    if (ilk || uc.distanceTo(ucEski) > 6) { for (let i = 0; i < NIP; i++) { ipP[i].copy(uc).lerp(D, i / (NIP - 1)); ipE[i].copy(ipP[i]); } } else { A.copy(uc).sub(ucEski); B.copy(D).sub(son); for (let i = 0; i < NIP; i++) { const k = i / (NIP - 1); C.copy(A).multiplyScalar(1 - k).addScaledVector(B, k); ipP[i].add(C); ipE[i].add(C); } }
    ucEski.copy(uc); const d = uc.distanceTo(D), gergin = ad === 'atildi' || ad === 'donuyor' || ad === 'cekiyor', boyu = (gergin ? d * 1.02 + .06 : d * 1.05 + .3) / (NIP - 1), son2 = exp(-2.4 * dt), g = -7 * dt * dt;
    for (let i = 1; i < NIP - 1; i++) { const p = ipP[i], e = ipE[i]; C.copy(p).sub(e).multiplyScalar(son2); e.copy(p); p.add(C); p.y += g; p.x += sin(G.t * 2.1 + i * .7) * .35 * dt * dt * 4; }
    ipP[0].copy(uc); son.copy(D); for (let n = 0; n < 9; n++) for (let i = 1; i < NIP; i++) { const a = ipP[i - 1], b = ipP[i]; C.copy(b).sub(a); const m = C.length() || 1e-4, f = (m - boyu) / m; if (i === 1) { if (i < NIP - 1) b.addScaledVector(C, -f); } else if (i === NIP - 1) a.addScaledVector(C, f); else { a.addScaledVector(C, f * .5); b.addScaledVector(C, -f * .5); } }
    for (let i = 0; i < NIP; i++) { const p = ipP[i], a = ipP[max(0, i - 1)], b = ipP[min(NIP - 1, i + 1)], j = i * 6; iPoz[j] = iPoz[j + 3] = p.x; iPoz[j + 1] = iPoz[j + 4] = p.y; iPoz[j + 2] = iPoz[j + 5] = p.z; iTeg[j] = iTeg[j + 3] = b.x - a.x; iTeg[j + 1] = iTeg[j + 4] = b.y - a.y; iTeg[j + 2] = iTeg[j + 5] = b.z - a.z; }
    ig.attributes.position.needsUpdate = ig.attributes.aT.needsUpdate = true; const ak = ad === 'cekiyor' || ad === 'sarj' ? 2.6 : .45; ipU.akis.value = (ipU.akis.value + dt * ak * (ad === 'cekiyor' && cekYon < 0 ? -1 : 1)) % 1000; ipU.parla.value += ((gergin || ad === 'sarj' ? 1 : kilit ? .35 : 0) - ipU.parla.value) * YUM(8, dt);
  }
  function gorunus(dt) {
    const k = G.gelgit.seviye / 4, hk = sinir(k, -1, 1); faz += ((hk < 0 ? .62 + hk * .56 : .62 + hk * .38) - faz) * YUM(3, dt); U.faz.value = min(1, faz + sarj * .5 + (ad === 'atildi' ? .2 : 0));
    parla = max(0, parla - dt * 1.9); titre = max(0, titre - dt * 1.25); sevinc = max(0, sevinc - dt);
    const ruh = titre > .15 ? 'hayir' : sevinc > 0 ? 'mutlu' : tehlike > .25 ? 'tedirgin' : merakT > .3 && !kilit ? 'merak' : 'sakin'; api.ruh = ruh; renkH.copy(rk[ruh]); if (sarj > 0) renkH.lerp(rk.mutlu, sarj); U.renk.value.lerp(renkH, YUM(4, dt));
    const nefes = sin(G.t * (ruh === 'tedirgin' ? 7 : 2.1)) * .5 + .5, olu = G.oyuncu.anim?.hal === 'ol', yorgun = G.durum.can <= 1 ? .7 + .3 * sin(G.t * 5) : 1, gc = (olu ? .12 : (.72 + hk * .34 + nefes * .1) * yorgun) + parla * .55 + sarj * .8 + min(1, sevinc) * .35; U.guc.value += (gc - U.guc.value) * YUM(10, dt); isik.guc = isikTaban * (.45 + min(1.7, U.guc.value) * .7);
    const bh = (1 + hk * .24) * (1 + parla * .12) * (ad === 'cekiyor' ? 1 + .55 * sin(min(1, t / 1.5) * PI) * (cekYon > 0 ? 1 : -.35) : 1) * (1 + (ad === 'sarj' ? sarj * 1.5 : 0)) * (ad === 'atildi' && dolu ? 3.1 : ad === 'atildi' ? 1.2 : 1); boy += (bh - boy) * YUM(ad === 'sarj' ? 14 : 9, dt);
    const uz = G.kam.position.distanceTo(pos), kk = R0 * boy * sinir((uz - .5) / 1.1, .05, 1); govde.scale.setScalar(kk); halka.scale.setScalar(kk); hale.scale.setScalar(kk * (3.6 + parla * .8) * (1 - sarj * .38));
    // jöle: hız yönünde uzar, çarpınca basılır
    const v = hiz.length(), he = 1 + min(.55, v * .016) + (nefes - .5) * .05; esneHiz += ((he - esne) * 190 - esneHiz * 11) * dt; esne = sinir(esne + esneHiz * dt, .55, 1.8); U.esne.value = esne; if (v > 1.2) C.copy(hiz).divideScalar(v); else C.set(0, 1, 0); if (C.dot(U.eksen.value) < 0) C.negate(); U.eksen.value.lerp(C, YUM(14, dt)).normalize();
    // dönüş: ilgilendiği şeye bakar gibi yavaşça salınır; 'hayır'da iki yana
    donusHiz += (({ sakin: .8, merak: 1.4, tedirgin: 3.6, mutlu: 5, hayir: 1 })[ruh] + sarj * 9 + (ad === 'atildi' ? 9 : ad === 'cekiyor' ? 7 * cekYon : 0) - donusHiz) * YUM(4, dt); U.donus.value += donusHiz * dt; U.sikis.value += ((ruh === 'tedirgin' ? .45 : 1 + sarj * .5 + (ad === 'cekiyor' ? cekYon * .5 : 0)) - U.sikis.value) * YUM(4, dt);
    const sal = sin(G.t * 21) * titre; govde.rotation.set(sin(G.t * .7) * .25 + (merakT > .3 ? .25 : 0), govde.rotation.y + dt * (.25 + donusHiz * .16), sal * .5); halka.rotation.set(.42 + sin(G.t * .5) * .16 + merakT * .35, 0, .3 + sin(G.t * .37) * .2 + sal * .35);
    govde.position.x = halka.position.x = hale.position.x = sal * .14 * cos(G.kamera?.aci ?? 0); govde.position.z = halka.position.z = hale.position.z = -sal * .14 * sin(G.kamera?.aci ?? 0);
    U.t.value = G.t; U.boyPx.value = (G.vr?.acik ? G.vr.pxY : innerHeight * G.render.getPixelRatio()) * .5; grup.visible = true; G.uniform.ay.value.copy(pos);
  }
  function isaretle(dt) { const h = G.oynuyor ? kilit || (oner && (oner.tur === 'ayna' || dokun() || ad === 'sarj' || tehlike > 0) ? oner : null) : null; if (h && h !== isHedef) { isHedef = h; isAlfa = 0; isPos.copy(h.pos); } isAlfa = h ? min(1, isAlfa + dt * 6) : max(0, isAlfa - dt * 7); isaret.visible = isAlfa > .01 && !!isHedef; if (!isaret.visible) { isHedef = null; return; }
    isPos.lerp(isHedef.pos, YUM(25, dt)); isaret.position.copy(isPos); const u = G.kam.position.distanceTo(isPos); isaret.scale.setScalar(sinir((isHedef.r || .5) * 1.35, u * .034, u * .11) * (1.7 - .7 * isAlfa)); isU.kil.value += ((kilit ? 1 : 0) - isU.kil.value) * YUM(16, dt); isU.alfa.value = isAlfa * (kilit ? 1 : .75); isU.ton.value.set(isHedef.tur === 'ayna' || isHedef.tur === 'can' ? 0xaef0ff : kilit ? 0xff9a7d : 0xffd58a); }
  function sutunla(dt) { sutunT += dt; const S = 2.6; if (sutunT > S) { sutun.visible = false; return; } const u = sutunT / S, y = G.gelgit.seviye; sutun.visible = true; sutun.position.set(sutunYer.x, y - .3, sutunYer.z); const g = cekYon > 0 ? 1.8 + u * 1.8 : 3.6 - u * 2; sutun.scale.set(g, 26 * (cekYon > 0 ? min(1, u * 4) : 1 - u * .5), g); suU.a.value = yumusak(0, .1, u) * (1 - yumusak(.55, 1, u)) * .85;
    if (halkaSay < 4 && sutunT > halkaSay * .42) { A.set(sutunYer.x, y + .12, sutunYer.z); G.su?.sicrat?.(A.x, A.z, 2.4 - halkaSay * .4); if (!halkaSay) patlat(A, 'su'); const p = G.oyuncu.pos; if (halkaSay === 1 && G.fizik.yukseklik(p.x, p.z) < y) G.su?.sicrat?.(p.x, p.z, 1); halkaSay++; } }

  function adimla(dt, oyun) {
    if (!G.oyuncu.pos) return; ucNok(uc); t += dt; if (ilk) { yumUc.copy(uc); ucEski.copy(uc); }
    if (ilk || (ad === 'takip' && pos.distanceTo(G.oyuncu.pos) > 9)) { takip(0); pos.copy(hedefNok); hiz.set(0, 0, 0); ilk = true; }
    if (oyun) { nisan(dt); gelgitGirdi(dt); takip(dt); atisGirdi(dt); } else { takip(dt); if (ad === 'sarj') { sarjT = -1; dur('takip'); G.oyuncu.sarjPoz?.(false); } }
    if (ad === 'atildi') ucus(dt); else if (ad === 'donuyor') donus(dt);
    else if (ad === 'cekiyor') { const o = G.oyuncu.pos, u = t / 1.5, e = sin(min(1, u * 1.15) * PI * .5) * (1 - yumusak(.72, 1, u)); hedefNok.lerp(C.set(o.x, o.y + (cekYon > 0 ? 4.3 : .95), o.z).add(cekYon > 0 ? D.set(0, 0, 0) : D.set(-cos(G.kamera?.aci ?? 0) * 1.25, 0, sin(G.kamera?.aci ?? 0) * 1.25)), e); if (cekYon < 0 && u < .4) hedefNok.y += sin(u / .4 * PI) * 2.2; yayla(dt, 90, 13); if (u >= 1) dur('takip'); }
    else if (ad === 'sarj') { const y = G.oyuncu.yon || 0; hedefNok.set(G.oyuncu.pos.x + sin(y) * .35, G.oyuncu.pos.y + 2.45 + sarj * .1, G.oyuncu.pos.z + cos(y) * .35); if (sarj > .3) { hedefNok.x += (random() - .5) * .09 * sarj; hedefNok.y += (random() - .5) * .09 * sarj; } yayla(dt, 110, 14); }
    else yayla(dt, sevinc > 0 ? 70 : 34, sevinc > 0 ? 9 : 6.2);
    gorunus(dt); ipGuncelle(dt); isaretle(dt); sutunla(dt); api.sarj = sarj; api.menzil = menzil(); ilk = false;
  }
  // Menü/diyalog/final sırasında çekirdek bu modülü çağırmaz: çizimden önce kendimiz ilerletiriz. Ayrıca asa ucu bizden sonra güncellendiği için ipin başını tam yerine kaydırırız.
  let sonT = 0; ip.onBeforeRender = () => { const f = G.t - sonT; if (f > 0 && G.mod !== 'oyun' && G.mod !== 'duraklat') { sonT = G.t; adimla(min(f, .05), false); } const u = G.karakter?.asaUcu; if (u) ipU.kay.value.setFromMatrixPosition(u.matrixWorld).sub(ucEski); if (ipU.kay.value.lengthSq() > 4) ipU.kay.value.set(0, 0, 0); ip.material.uniformsNeedUpdate = true; };
  const api = { pos, grup, durumAdi: 'takip', hedef: null, kilitli: false, sarj: 0, ruh: 'sakin', menzil: 20, birak: () => kilit && kilitle(null), sevin(s = 2) { sevinc = s; it(5); }, guncelle(dt) { sonT = G.t; if (dt > 0) adimla(dt, true); } };
  return api;
}
