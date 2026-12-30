// SON CEMBER · parcacik + cikartma (decal) havuzu. Uc cizim cagrisi: ornekli parcacik agi (isikli + katkili gecis) + ornekli cikartma agi.
// Parcaciklar tumuyle tepe golgelendiricisinde benzetilir (kapali bicimli: hiz, yercekimi, suruklenme, ruzgar); CPU yalniz dogus kaydini yazar.
// Harman: on carpilmis alfa → isikli (duman/toz/kan) ve katkili (kivilcim/alev) parcaciklar AYNI cagrida.
// Cikartmalar carpim harmaniyla cizilir: alttaki yuzeyin isigini/golgesini kendiliginden alir (ic mekanda parlamaz).
import { G, olay, THREE } from './cekirdek.js';
import { parcacikAtlasi, cikartmaAtlasi } from './parcacik-atlas.js';

const P_TAVAN = 6000, C_TAVAN = 800;
const P_ADET = [1200, 2200, 4000, 6000], C_ADET = [200, 350, 600, 800], ADET_CARPAN = [0.5, 0.75, 1, 1.2];
const PS = 24, CS = 20;                       // ornek basina kayan sayi

/* Tur tablosu. kare: atlas kareleri · egri: 0 duman (yumusak gir-cik) 1 sabit (sonda sol) 2 kor (soguyarak son) 3 alev
   isik: 1 isikli, -1 katkili · yer: 0 yok, 1 yere degince biter, 2 yerde kalir · ces: hiz cesitliligi 0..1
   Cagiran vermedigi her alan icin buradaki deger kullanilir (sozlesmedeki genel varsayilanlar yerine ture uygun olan). */
const TUR = {
  duman:    { kare: [1, 2, 3], egri: 0, isik: 1, alfa: 0.5, adet: 8, hiz: 1.2, sacilma: 0.6, omur: 2.6, boyut: 0.8, renk: 0x8b8b88, yercekimi: -0.5, suruklenme: 1.5, buyume: 0.9, donme: 0.5, ces: 0.6, yer: 0 },
  toz:      { kare: [15, 15, 1, 0], egri: 0, isik: 1, alfa: 0.5, adet: 8, hiz: 2, sacilma: 0.6, omur: 1.1, boyut: 0.3, renk: 0xa59c88, yercekimi: 0.4, suruklenme: 3.5, buyume: 1.8, donme: 0.7, ces: 0.7, yer: 0 },
  kivilcim: { kare: [4], egri: 2, isik: -1, alfa: 1, adet: 10, hiz: 7, sacilma: 0.6, omur: 0.45, boyut: 0.035, renk: 0xff7a22, yercekimi: 9.8, suruklenme: 0.7, buyume: 0, donme: 0, ces: 0.75, yer: 1, gerilme: 0.035, parlak: 1.5 },
  kan:      { kare: [5, 5, 14], egri: 1, isik: 1, alfa: 0.96, adet: 12, hiz: 3.5, sacilma: 0.45, omur: 0.9, boyut: 0.045, renk: 0x5e0505, yercekimi: 9.8, suruklenme: 0.8, buyume: 0, donme: 0, ces: 0.85, yer: 1, gerilme: 0.032 },
  kanSis:   { kare: [6, 6, 15], egri: 0, isik: 1, alfa: 0.9, adet: 4, hiz: 2, sacilma: 0.6, omur: 0.38, boyut: 0.3, renk: 0x6a0606, yercekimi: 1.5, suruklenme: 6, buyume: 2.6, donme: 1, ces: 0.6, yer: 0 },
  alev:     { kare: [7, 8], egri: 3, isik: -1, alfa: 0.9, adet: 8, hiz: 1.6, sacilma: 0.45, omur: 0.55, boyut: 0.45, renk: 0xff7a26, yercekimi: -2.5, suruklenme: 1.2, buyume: 0.6, donme: 0.25, ces: 0.5, yer: 0, parlak: 1.0, dik: 1 },
  atesTopu: { kare: [1, 2, 3], egri: 3, isik: -1, alfa: 0.85, adet: 14, hiz: 5, sacilma: 1, omur: 0.45, boyut: 1.5, renk: 0xff7a26, yercekimi: -1.5, suruklenme: 4, buyume: 1.6, donme: 1.2, ces: 0.6, yer: 0, parlak: 1.25 },
  kiymik:   { kare: [9, 9, 13], egri: 1, isik: 1, alfa: 1, adet: 6, hiz: 4, sacilma: 0.6, omur: 1.6, boyut: 0.06, renk: 0x9a7a52, yercekimi: 9.8, suruklenme: 0.5, buyume: 0, donme: 14, ces: 0.7, yer: 2 },
  su:       { kare: [12], egri: 1, isik: 1, alfa: 0.5, adet: 10, hiz: 4, sacilma: 0.4, omur: 0.8, boyut: 0.045, renk: 0xd6e2e8, yercekimi: 9.8, suruklenme: 0.6, buyume: 0.6, donme: 0, ces: 0.7, yer: 1, gerilme: 0.03 },
  yaprak:   { kare: [10], egri: 1, isik: 1, alfa: 1, adet: 5, hiz: 1.5, sacilma: 0.8, omur: 3.2, boyut: 0.09, renk: 0x5d6a35, yercekimi: 2.2, suruklenme: 2.2, buyume: 0, donme: 4, ces: 0.6, yer: 2, salinim: 0.35 },
  kovan:    { kare: [11], egri: 1, isik: 1, alfa: 1, adet: 1, hiz: 2.6, sacilma: 0.25, omur: 2.5, boyut: 0.045, renk: 0xc59a45, yercekimi: 9.8, suruklenme: 0.2, buyume: 0, donme: 22, ces: 0.3, yer: 2 },
  isilti:   { kare: [0], egri: 2, isik: -1, alfa: 0.6, adet: 1, hiz: 0, sacilma: 0, omur: 0.08, boyut: 1.2, renk: 0xffd9a0, yercekimi: 0, suruklenme: 0, buyume: 0, donme: 0, ces: 0, yer: 0, parlak: 1.5 },
};
/* Cikartma turleri. kare: atlas kareleri · kuru: zamanla koyulasir (kan) · islak: gozetleme acisinda parlar */
const CTUR = {
  delik:  { kare: [0, 1], boyut: 0.15, omur: 40, renk: 0xffffff, alfa: 1 },
  kan:    { kare: [6, 7, 8], boyut: 0.5, omur: 40, renk: 0xb01a1a, alfa: 0.95, kuru: 1, islak: 0.5 },
  kanGol: { kare: [10, 11], boyut: 1.4, omur: 60, renk: 0xb01a1a, alfa: 0.97, kuru: 0.45, islak: 1, buyume: 7 },
  yanik:  { kare: [12, 13], boyut: 1.6, omur: 40, renk: 0xffffff, alfa: 0.95 },
  catlak: { kare: [14, 15], boyut: 0.7, omur: 40, renk: 0xffffff, alfa: 0.9 },
};
const DELIK_KARE = { metal: [2], ahsap: [3], cam: [4], toprak: [5], cim: [5], kum: [5], kumas: [5], et: [5], su: [5] };

/* ---------- durum ---------- */
let hazir = false, saat = 0;
let pVeri, pTampon, pAg, pAg2, pMal, pKap = 4000, pBas = 0, pYuksek = 0, pKirliA = 1e9, pKirliB = -1, pTam = false;
let cVeri, cTampon, cAg, cMal, cKap = 600, cBas = 0, cYuksek = 0, cKirliA = 1e9, cKirliB = -1, cTam = false;
const cBitis = new Float32Array(C_TAVAN);     // cikartmanin biteceği saat (istatistik / temizlik)
const IZ = 40, izT = new Float32Array(IZ), izV = new Float32Array(IZ * 4); let izN = 0;   // yere dusecek kan damlasi izleri
const renkG = new THREE.Color(), renkO = new THREE.Color(), renkS = new THREE.Color();
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), vN = new THREE.Vector3(), vT = new THREE.Vector3(), vB = new THREE.Vector3();
const izNokta = new THREE.Vector3(), YUKARI = new THREE.Vector3(0, 1, 0);
const izSecenek = { tur: 'kan', nokta: izNokta, normal: YUKARI, boyut: 0.1, kare: 8, omur: 30, kirp: false };
const isiltiSecenek = { tur: 'isilti', nokta: null, renk: 0xffffff, boyut: 1, omur: 0.08, adet: 1, alfa: 0.6 };
let isikSayac = 0, isikElle = false;

/* ---------- golgelendiriciler ---------- */
const P_TEPE = /* glsl */`
attribute vec4 a0; attribute vec4 a1; attribute vec4 a2; attribute vec4 a3; attribute vec4 a4; attribute vec4 a5;
uniform float uZaman; uniform float uGecis; uniform vec3 uRuzgar; uniform vec3 uGunesYon; uniform vec3 uSis;
varying vec2 vUv; varying vec2 vKose; varying vec4 vRenk; varying vec3 vBilgi; varying vec3 vIsikYon;
void main() {
  float yas = uZaman - a0.w, omur = a1.w, t = yas / max(omur, 1e-4);
  vUv = vec2(0.0); vKose = vec2(0.0); vRenk = vec4(0.0); vBilgi = vec3(0.0); vIsikYon = vec3(0.0, 1.0, 0.0);
  if (yas < 0.0 || t >= 1.0 || omur <= 0.0 || (a5.w < 0.0) != (uGecis > 0.5)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float tDur = a3.w, tt = min(yas, tDur), g = a3.x, k = a3.y;
  vec3 v0 = a1.xyz, p, v;
  if (k > 0.001) {                                   // suruklenmeli: son hiz = ruzgar + dusus
    float e = exp(-k * tt); vec3 vs = uRuzgar * min(1.0, k * 0.4) + vec3(0.0, -g / k, 0.0);
    p = a0.xyz + (v0 - vs) * (1.0 - e) / k + vs * tt; v = (v0 - vs) * e + vs;
  } else { p = a0.xyz + v0 * tt + vec3(0.0, -0.5 * g * tt * tt, 0.0); v = v0 + vec3(0.0, -g * tt, 0.0); }
  float sal = a5.z, tohum = a4.y;
  if (sal > 0.0) p += vec3(sin(tt * 5.0 + tohum), 0.0, cos(tt * 4.1 + tohum * 1.7)) * sal * min(tt, 1.0) * 0.6;
  float boy = a2.w * (1.0 + a3.z * yas);
  bool durdu = yas >= tDur;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  vec2 c = position.xy, kay;
  float ger = a4.z;
  if (ger > 0.0 && !durdu) {                         // hiz yonunde uzayan (hareket bulanikligi) dortgen
    vec3 vv = (viewMatrix * vec4(v, 0.0)).xyz; float sp = length(vv.xy);
    vec2 d = sp > 1e-4 ? vv.xy / sp : vec2(0.0, 1.0);
    kay = d * c.y * (boy + min(sp * ger, boy * 14.0)) + vec2(d.y, -d.x) * c.x * boy;
  } else if (ger < 0.0) {                            // dik duran (alev): yalniz hafif salinim
    float aci = sin(tohum + yas * 3.0) * 0.18; float cs = cos(aci), sn = sin(aci);
    kay = vec2(c.x * cs - c.y * sn, c.x * sn + c.y * cs) * boy; kay.x *= (tohum > 3.14 ? -1.0 : 1.0);
  } else {
    float aci = tohum + a5.y * tt; float cs = cos(aci), sn = sin(aci);
    kay = vec2(c.x * cs - c.y * sn, c.x * sn + c.y * cs) * boy;
  }
  mv.xy += kay;
  gl_Position = projectionMatrix * mv;
  float kare = a4.x;
  vUv = (vec2(mod(kare, 4.0), 3.0 - floor(kare / 4.0)) + uv) * 0.25;
  vKose = kay / max(boy, 1e-4);
  float egri = a4.w, alfa = a5.x; vec3 renk = a2.rgb;
  if (egri < 0.5) alfa *= smoothstep(0.0, min(0.12, omur * 0.2), yas) * (1.0 - smoothstep(0.3, 1.0, t));
  else if (egri < 1.5) alfa *= 1.0 - smoothstep(0.8, 1.0, t);
  else if (egri < 2.5) { alfa *= 1.0 - t * t; renk *= mix(vec3(1.5, 1.3, 1.0), vec3(1.0, 0.3, 0.08), t); }
  else { alfa *= smoothstep(0.0, 0.08, t) * (1.0 - smoothstep(0.35, 1.0, t)); renk *= mix(vec3(1.4, 1.2, 0.8), vec3(1.0, 0.25, 0.04), smoothstep(0.0, 0.8, t)); }
  float uzak = -mv.z;
  if (boy > 0.15) alfa *= smoothstep(0.12, 0.12 + boy * 1.2, uzak);   // kameranin icine giren buyuk parcacik ekrani kaplamasin
  float sis = 0.0;
  if (uSis.x > 1.5) sis = 1.0 - exp(-uSis.y * uSis.y * uzak * uzak); else if (uSis.x > 0.5) sis = smoothstep(uSis.y, uSis.z, uzak);
  vRenk = vec4(renk, alfa);
  vBilgi = vec3(a5.w, sis, 0.0);
  vIsikYon = normalize((viewMatrix * vec4(uGunesYon, 0.0)).xyz);
}`;
const P_PARCA = /* glsl */`
uniform sampler2D uAtlas; uniform vec3 uGunes; uniform vec3 uOrtam; uniform vec3 uSisRenk;
varying vec2 vUv; varying vec2 vKose; varying vec4 vRenk; varying vec3 vBilgi; varying vec3 vIsikYon;
void main() {
  vec4 tx = texture2D(uAtlas, vUv);
  float a = tx.a * vRenk.a;
  if (a < 0.004) discard;
  float katki = step(vBilgi.x, -0.5);
  vec3 c = vRenk.rgb * tx.rgb;
  vec3 n = normalize(vec3(vKose * 1.7, 0.62));       // kure benzeri sahte normal: hacim hissi
  float nl = dot(n, vIsikYon) * 0.5 + 0.5;
  vec3 isik = uOrtam + uGunes * (0.2 + 0.8 * nl * nl);
  c *= mix(vec3(1.0), isik, max(vBilgi.x, 0.0));
  c = mix(c, uSisRenk * (1.0 - katki), vBilgi.y);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - katki));
}`;
const C_TEPE = /* glsl */`
attribute vec4 d0; attribute vec4 d1; attribute vec4 d2; attribute vec4 d3; attribute vec4 d4;
uniform float uZaman; uniform vec3 uGunesYon; uniform vec3 uSis;
varying vec2 vUv; varying vec4 vRenk; varying float vParlak;
void main() {
  float yas = uZaman - d0.w, omur = d2.w;
  vUv = vec2(0.0); vRenk = vec4(0.0); vParlak = 0.0;
  if (yas < 0.0 || yas >= omur) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float bs = d4.x, olcek = 1.0;
  if (bs > 0.0) { float x = clamp(yas / bs, 0.0, 1.0); olcek = mix(0.22, 1.0, 1.0 - (1.0 - x) * (1.0 - x)); }
  vec3 n = d2.xyz, tg = d1.xyz, bt = cross(n, tg);
  float kat = fract(d3.w) * 0.012;                    // ust uste binenler titresmesin
  vec3 p = d0.xyz + (tg * position.x + bt * position.y) * d1.w * olcek + n * (0.004 + kat);
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float kare = floor(d3.w);
  vUv = (vec2(mod(kare, 4.0), 3.0 - floor(kare / 4.0)) + uv) * 0.25;
  float solma = min(4.0, omur * 0.25);
  float alfa = d4.y * (1.0 - smoothstep(omur - solma, omur, yas)) * smoothstep(0.0, 0.04, yas + 0.02);
  float uzak = -mv.z, sis = 0.0;
  if (uSis.x > 1.5) sis = 1.0 - exp(-uSis.y * uSis.y * uzak * uzak); else if (uSis.x > 0.5) sis = smoothstep(uSis.y, uSis.z, uzak);
  alfa *= 1.0 - sis;
  vec3 renk = d3.rgb;
  float kuru = d4.z; if (kuru > 0.0) renk *= mix(vec3(1.0), vec3(0.62, 0.5, 0.5), kuru * smoothstep(3.0, 30.0, yas));
  vRenk = vec4(renk, alfa);
  float islak = d4.w;
  if (islak > 0.0) {                                 // islak yuzey: egik bakista ve gunese karsi parlar, kurudukca soner
    vec3 V = normalize(cameraPosition - p), H = normalize(V + normalize(uGunesYon));
    float f = pow(1.0 - max(dot(n, V), 0.0), 4.0) * 0.3 + pow(max(dot(n, H), 0.0), 60.0) * 0.6;
    vParlak = f * islak * (1.0 - 0.75 * smoothstep(4.0, 35.0, yas));
  }
}`;
const C_PARCA = /* glsl */`
uniform sampler2D uAtlas; uniform float uUs;
varying vec2 vUv; varying vec4 vRenk; varying float vParlak;
void main() {
  vec4 tx = texture2D(uAtlas, vUv);
  float a = tx.a * vRenk.a;
  if (a < 0.004) discard;
  vec3 carpan = pow(tx.rgb * 2.0 * vRenk.rgb, vec3(uUs)) + vParlak;   // cikti = alt * (carpan*a + 1-a)
  gl_FragColor = vec4(carpan * a, a);
}`;

/* ---------- kurulum ---------- */
function ornekAgi(veri, adim, adlar, tavan) {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const tampon = new THREE.InstancedInterleavedBuffer(veri, adim, 1);
  tampon.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < adlar.length; i++) geo.setAttribute(adlar[i], new THREE.InterleavedBufferAttribute(tampon, 4, i * 4));
  geo.instanceCount = 0;
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  return { geo, tampon };
}

function kur() {
  const S = G.mobil || G.kalite === 0 ? 64 : 128, CSb = G.mobil || G.kalite === 0 ? 128 : 256;
  const aniso = Math.min(4, (G.renderer && G.renderer.capabilities.getMaxAnisotropy && G.renderer.capabilities.getMaxAnisotropy()) || 1);
  const pAtlas = parcacikAtlasi(S), cAtlas = cikartmaAtlasi(CSb, aniso);

  pVeri = new Float32Array(P_TAVAN * PS);
  let o = ornekAgi(pVeri, PS, ['a0', 'a1', 'a2', 'a3', 'a4', 'a5'], P_TAVAN); pTampon = o.tampon;
  pTampon.onUploadCallback = () => { pKirliA = 1e9; pKirliB = -1; pTam = false; };
  const pU = {
    uAtlas: { value: pAtlas }, uZaman: { value: 0 }, uGecis: { value: 0 }, uRuzgar: { value: new THREE.Vector3(0.7, 0, 0.3) },
    uGunesYon: { value: new THREE.Vector3(0.4, 0.8, 0.3).normalize() }, uGunes: { value: new THREE.Vector3(0.7, 0.67, 0.6) }, uOrtam: { value: new THREE.Vector3(0.45, 0.47, 0.5) },
    uSis: { value: new THREE.Vector3(0, 0, 0) }, uSisRenk: { value: new THREE.Vector3(0.5, 0.55, 0.6) },
  };
  const pMalKur = (u) => new THREE.ShaderMaterial({
    uniforms: u, vertexShader: P_TEPE, fragmentShader: P_PARCA, transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
  // iki gecis, ayni tampon: once isikli (duman/toz/kan), sonra katkili (alev/kivilcim) → ates dumanin icinden parlar
  pMal = pMalKur(pU);
  pAg = new THREE.Mesh(o.geo, pMal); pAg.name = 'parcaciklar'; pAg.frustumCulled = false; pAg.renderOrder = 30; pAg.castShadow = pAg.receiveShadow = false; pAg.matrixAutoUpdate = false;
  pAg2 = new THREE.Mesh(o.geo, pMalKur(Object.assign({}, pU, { uGecis: { value: 1 } }))); pAg2.name = 'parcaciklarKatki'; pAg2.frustumCulled = false; pAg2.renderOrder = 31; pAg2.castShadow = pAg2.receiveShadow = false; pAg2.matrixAutoUpdate = false;

  cVeri = new Float32Array(C_TAVAN * CS);
  o = ornekAgi(cVeri, CS, ['d0', 'd1', 'd2', 'd3', 'd4'], C_TAVAN); cTampon = o.tampon;
  cTampon.onUploadCallback = () => { cKirliA = 1e9; cKirliB = -1; cTam = false; };
  cMal = new THREE.ShaderMaterial({
    uniforms: { uAtlas: { value: cAtlas }, uUs: { value: 1 }, uZaman: pMal.uniforms.uZaman, uGunesYon: pMal.uniforms.uGunesYon, uSis: pMal.uniforms.uSis },
    vertexShader: C_TEPE, fragmentShader: C_PARCA, transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, toneMapped: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  cAg = new THREE.Mesh(o.geo, cMal); cAg.name = 'cikartmalar'; cAg.frustumCulled = false; cAg.renderOrder = 8; cAg.castShadow = cAg.receiveShadow = false; cAg.matrixAutoUpdate = false;

  // dogrudan ekrana cizimde hedef sRGB kodludur: carpani ona gore us al (son islemeli/dogrusal hedefte 1)
  cAg.onBeforeRender = (r) => { cMal.uniforms.uUs.value = r.getRenderTarget() ? 1 : 0.4545; };
  G.sahne.add(cAg, pAg, pAg2);
  kapasite();
  olay.on('kalite', kapasite);
  hazir = true;
}
function kapasite() {
  const k = Math.max(0, Math.min(3, G.kalite | 0));
  pKap = Math.min(P_TAVAN, G.mobil ? Math.min(P_ADET[k], 2600) : P_ADET[k]);
  cKap = Math.min(C_TAVAN, G.mobil ? Math.min(C_ADET[k], 400) : C_ADET[k]);
  if (pBas >= pKap) pBas = 0; if (cBas >= cKap) cBas = 0;
  if (pYuksek > pKap) { pYuksek = pKap; if (pAg) pAg.geometry.instanceCount = pKap; }
  if (cYuksek > cKap) { cYuksek = cKap; if (cAg) cAg.geometry.instanceCount = cKap; }
}

/* ---------- yardimcilar ---------- */
function zeminBul(x, y, z) {
  const f = G.m.fizik, a = G.m.arazi;
  try {
    if (f && f.zemin) { const r = f.zemin(x, z, y + 0.3); if (r && Number.isFinite(r.y)) return r.y; }
    if (a && a.yukseklik) { const h = a.yukseklik(x, z); if (Number.isFinite(h)) return h; }
  } catch (e) { /* yok say */ }
  return (f || a) ? -1e9 : 0;                 // hicbiri yoksa (deneme sahnesi) duz zemin y=0
}
// suruklenmeli atista y(t)
function yAt(py, vy, g, k, t) {
  if (k > 0.001) { const vs = -g / k; return py + (vy - vs) * (1 - Math.exp(-k * t)) / k + vs * t; }
  return py + vy * t - 0.5 * g * t * t;
}
// yere varis ani (yoksa 1e9)
function varis(py, vy, g, k, yer, omur) {
  if (py <= yer) return 0;
  const N = 10, adim = omur / N; let t0 = 0;
  for (let i = 1; i <= N; i++) {
    const t1 = i * adim;
    if (yAt(py, vy, g, k, t1) <= yer) {
      let a = t0, b = t1;
      for (let j = 0; j < 7; j++) { const m = (a + b) * 0.5; if (yAt(py, vy, g, k, m) <= yer) b = m; else a = m; }
      return b;
    }
    t0 = t1;
  }
  return 1e9;
}
function renkYaz(hedef, renk, varsayilan) {
  if (renk == null) hedef.setHex(varsayilan);
  else if (renk.isColor) hedef.copy(renk);
  else hedef.set(renk);
  return hedef;
}
function pKirli(i) { if (i < pKirliA) pKirliA = i; if (i > pKirliB) pKirliB = i; }
function cKirli(i) { if (i < cKirliA) cKirliA = i; if (i > cKirliB) cKirliB = i; }
function kanKapali() { return !!(G.ayar && G.ayar.kan === false); }

/* ---------- yay ---------- */
function yay(o) {
  if (!hazir || !o || !o.nokta) return 0;
  let ad = o.tur || 'toz', renkVer = o.renk;
  if ((ad === 'kan' || ad === 'kanSis') && kanKapali()) { ad = 'toz'; renkVer = null; }
  const T = TUR[ad] || TUR.toz;
  const px = +o.nokta.x || 0, py = +o.nokta.y || 0, pz = +o.nokta.z || 0;
  let yx = 0, yy = 1, yz = 0;
  if (o.yon) { const l = Math.hypot(o.yon.x, o.yon.y, o.yon.z); if (l > 1e-6) { yx = o.yon.x / l; yy = o.yon.y / l; yz = o.yon.z / l; } }
  const istenen = o.adet != null ? +o.adet : T.adet;
  let n = istenen <= 1 ? Math.round(istenen) : Math.max(1, Math.round(istenen * ADET_CARPAN[G.kalite | 0]));
  if (!(n > 0)) return 0;
  if (n > 400) n = 400;
  const hiz = o.hiz != null ? +o.hiz : T.hiz, sac = Math.max(0, Math.min(1, o.sacilma != null ? +o.sacilma : T.sacilma));
  const omur = o.omur != null ? +o.omur : T.omur, boyut = o.boyut != null ? +o.boyut : T.boyut;
  const g = o.yercekimi != null ? +o.yercekimi : T.yercekimi, k = Math.max(0, o.suruklenme != null ? +o.suruklenme : T.suruklenme);
  const buy = o.buyume != null ? +o.buyume : T.buyume, yaricap = +o.yaricap || 0;
  const katki = o.katki != null ? !!o.katki : T.isik < 0;
  const alfa = o.alfa != null ? +o.alfa : T.alfa, donme = o.donme != null ? +o.donme : T.donme;
  let ger = o.gerilme != null ? +o.gerilme : (T.gerilme || 0); if (T.dik && o.gerilme == null) ger = -1;
  const sal = o.salinim != null ? +o.salinim : (T.salinim || 0);
  const ex = o.hizEk ? +o.hizEk.x || 0 : 0, ey = o.hizEk ? +o.hizEk.y || 0 : 0, ez = o.hizEk ? +o.hizEk.z || 0 : 0;
  renkYaz(renkG, renkVer, T.renk);
  const parlak = katki ? (o.parlak != null ? +o.parlak : (T.parlak || 2)) : 1;
  const yerMod = o.yer != null ? +o.yer : T.yer;
  const yerY = yerMod && g > 0 ? zeminBul(px, py, pz) : -1e9;
  const sacK = sac * (0.4 + 3 * sac * sac), kanMi = ad === 'kan', sisVar = kanMi && o.sis !== false && n >= 4;
  const kareSabit = o.kare != null ? +o.kare : -1;
  let izHak = kanMi && o.iz !== false ? 2 : 0;

  for (let i = 0; i < n; i++) {
    // kan: her dort parcaciktan biri ince sis bulutu (puskurmenin hacmi)
    const S = sisVar && (i & 3) === 3 ? TUR.kanSis : T, sisMi = S !== T;
    // yon: yon + rastgele birim vektor * sacilma
    const rz = Math.random() * 2 - 1, ra = Math.random() * 6.2831853, rs = Math.sqrt(1 - rz * rz);
    let dx = yx + rs * Math.cos(ra) * sacK, dy = yy + rz * sacK, dz = yz + rs * Math.sin(ra) * sacK;
    const dl = Math.hypot(dx, dy, dz) || 1; dx /= dl; dy /= dl; dz /= dl;
    const r1 = Math.random(), r2 = Math.random(), r3 = Math.random();
    let h = hiz * (1 - S.ces * r1 * (sisMi ? 1 : 1)), om = omur * (0.7 + 0.6 * r2), by = boyut * (T.gerilme ? 0.35 + 1.3 * r3 * r3 : 0.6 + 0.8 * r3);
    let gg = g, kk = k, bb = buy, al = alfa, eg = S.egri, gr = ger, dn = donme, ym = yerMod;
    if (sisMi) { h *= 0.55; om = S.omur * (0.7 + 0.6 * r2); by = boyut * 6 * (0.6 + 0.8 * r3); gg = S.yercekimi; kk = S.suruklenme; bb = S.buyume; al = S.alfa * alfa; gr = 0; dn = S.donme; ym = 0; }
    let x = px, y = py, z = pz;
    if (yaricap > 0) { const q = Math.random() * 6.2831853, w = Math.random() * 2 - 1, e = Math.sqrt(1 - w * w), rr = yaricap * Math.cbrt(Math.random()); x += e * Math.cos(q) * rr; y += w * rr; z += e * Math.sin(q) * rr; }
    const vx = dx * h + ex, vy = dy * h + ey, vz = dz * h + ez;
    let tDur = 1e9;
    if (ym && gg > 0 && yerY > -1e8) {
      const tv = varis(y, vy, gg, kk, yerY + by * 0.3, om);
      if (tv < om) {
        if (ym === 2) tDur = tv;
        else {
          om = tv + 0.03;
          if (izHak > 0 && izN < IZ && Math.random() < 0.6) {               // damla yere degince kucuk leke
            const f = kk > 0.001 ? (1 - Math.exp(-kk * tv)) / kk : tv, j = izN * 4;
            izT[izN] = saat + tv; izV[j] = x + vx * f; izV[j + 1] = yerY; izV[j + 2] = z + vz * f; izV[j + 3] = 0.05 + by * 1.6 + Math.random() * 0.06; izN++; izHak--;
          }
        }
      }
    }
    const ix = pBas, b = ix * PS; pBas++; if (pBas >= pKap) { pBas = 0; pTam = true; }
    if (ix >= pYuksek) pYuksek = ix + 1;
    pKirli(ix);
    const d = pVeri, kr = S.kare, ci = 0.85 + 0.3 * Math.random();
    d[b] = x; d[b + 1] = y; d[b + 2] = z; d[b + 3] = saat;
    d[b + 4] = vx; d[b + 5] = vy; d[b + 6] = vz; d[b + 7] = om;
    d[b + 8] = renkG.r * ci * parlak; d[b + 9] = renkG.g * ci * parlak; d[b + 10] = renkG.b * ci * parlak; d[b + 11] = by;
    d[b + 12] = gg; d[b + 13] = kk; d[b + 14] = bb; d[b + 15] = tDur;
    d[b + 16] = kareSabit >= 0 && !sisMi ? kareSabit : kr[(Math.random() * kr.length) | 0]; d[b + 17] = Math.random() * 6.2831853; d[b + 18] = gr; d[b + 19] = eg;
    d[b + 20] = al; d[b + 21] = dn * (Math.random() * 2 - 1); d[b + 22] = sal; d[b + 23] = katki ? -1 : 1;
  }
  return n;
}

/* ---------- cikartma ---------- */
function cikartma(o) {
  if (!hazir || !o || !o.nokta) return -1;
  const ad = o.tur || 'delik', T = CTUR[ad] || CTUR.delik;
  if ((ad === 'kan' || ad === 'kanGol') && kanKapali()) return -1;
  vN.set(0, 1, 0);
  if (o.normal) { vN.set(+o.normal.x || 0, +o.normal.y || 0, +o.normal.z || 0); if (vN.lengthSq() < 1e-8) vN.set(0, 1, 0); else vN.normalize(); }
  const duvar = Math.abs(vN.y) < 0.6;
  // kare secimi
  let kareler = T.kare;
  if (ad === 'delik' && o.malzeme && DELIK_KARE[o.malzeme]) kareler = DELIK_KARE[o.malzeme];
  let kare = o.kare != null ? +o.kare : kareler[(Math.random() * kareler.length) | 0];
  let donus = o.donus;
  if (ad === 'kan' && o.kare == null && duvar && o.donus == null && !o.yon && Math.random() < 0.35) { kare = 9; donus = 0; }   // duvarda asagi suzulen akinti
  // yuzey eksenleri: v ekseni = (duvarda) dunya yukarisi / (yerde) −z; 'yon' verilirse yuzeye izdusumu
  if (o.yon && (v1.set(+o.yon.x || 0, +o.yon.y || 0, +o.yon.z || 0).addScaledVector(vN, -v1.dot(vN))).lengthSq() > 1e-6) { vB.copy(v1).normalize(); if (donus == null) donus = 0; }
  else { if (Math.abs(vN.y) > 0.92) vB.set(0, 0, -1); else vB.set(0, 1, 0); vB.addScaledVector(vN, -vB.dot(vN)).normalize(); }
  vT.crossVectors(vB, vN).normalize();
  if (donus == null) donus = Math.random() * 6.2831853;
  if (donus) { const c = Math.cos(donus), s = Math.sin(donus); v1.copy(vT).multiplyScalar(c).addScaledVector(vB, s); vT.copy(v1); }
  let boyut = o.boyut != null ? +o.boyut : T.boyut;
  const x = +o.nokta.x || 0, y = +o.nokta.y || 0, z = +o.nokta.z || 0;
  // kenardan tasmasin: buyuk cikartmanin dort ucu yuzeye degiyor mu (degmiyorsa kucult)
  const f = G.m.fizik;
  if (boyut >= 0.4 && o.kirp !== false && f && f.isin) {
    try {
      vB.crossVectors(vN, vT);
      for (let tur = 0; tur < 2; tur++) {
        let kacan = 0; const u = boyut * 0.33;
        for (let i = 0; i < 4; i++) {
          v2.set(x, y, z).addScaledVector(vN, 0.12).addScaledVector(i < 2 ? vT : vB, (i & 1) ? u : -u);
          v3.copy(vN).negate();
          if (!f.isin(v2, v3, 0.3)) kacan++;
        }
        if (!kacan) break;
        boyut *= kacan > 1 ? 0.55 : 0.72;
      }
    } catch (e) { /* fizik hazir degil */ }
  }
  const omur = o.omur != null ? +o.omur : T.omur;
  renkYaz(renkG, o.renk, T.renk);
  const ix = cBas, b = ix * CS; cBas++; if (cBas >= cKap) { cBas = 0; cTam = true; }
  if (ix >= cYuksek) cYuksek = ix + 1;
  cKirli(ix);
  const d = cVeri;
  d[b] = x; d[b + 1] = y; d[b + 2] = z; d[b + 3] = saat;
  d[b + 4] = vT.x; d[b + 5] = vT.y; d[b + 6] = vT.z; d[b + 7] = boyut;
  d[b + 8] = vN.x; d[b + 9] = vN.y; d[b + 10] = vN.z; d[b + 11] = omur;
  d[b + 12] = renkG.r; d[b + 13] = renkG.g; d[b + 14] = renkG.b; d[b + 15] = Math.floor(kare) + ((ix * 0.618034) % 1) * 0.98;
  d[b + 16] = o.buyume != null ? +o.buyume : (T.buyume || 0); d[b + 17] = o.alfa != null ? +o.alfa : T.alfa; d[b + 18] = T.kuru || 0; d[b + 19] = T.islak || 0;
  cBitis[ix] = saat + omur;
  return ix;
}
// cikartmayi erkenden sil (cikartma()'nin dondurdugu sira ile)
function cikartmaSil(ix) {
  if (!hazir || !(ix >= 0) || ix >= C_TAVAN) return;
  cVeri[ix * CS + 11] = 0; cBitis[ix] = 0; cKirli(ix);
}

/* ---------- isik cakmasi ---------- */
function isikCak(nokta, renk, guc, sure) {
  if (!nokta) return;
  guc = guc != null ? +guc : 1; sure = sure != null ? +sure : 0.08;
  const gk = G.m.gok;
  if (gk && typeof gk.isik === 'function') { try { gk.isik(nokta, renk != null ? renk : 0xffc880, guc, sure); } catch (e) { G.hata('parcacik', 'isikCak', e); } }
  isiltiSecenek.nokta = nokta; isiltiSecenek.renk = renk != null ? renk : 0xffc880;
  isiltiSecenek.boyut = Math.min(6, 0.7 + guc * 0.6); isiltiSecenek.omur = Math.max(0.04, sure); isiltiSecenek.alfa = Math.min(0.9, 0.35 + guc * 0.12);
  yay(isiltiSecenek);
}

/* ---------- kare basi ---------- */
function tamponGonder() {             // kirli aralik, GPU'ya gercekten yuklenene kadar birikir (cizimsiz kareler kaybolmasin)
  if (pKirliB >= 0) {
    pTampon.clearUpdateRanges();
    if (!pTam) pTampon.addUpdateRange(pKirliA * PS, (pKirliB - pKirliA + 1) * PS);
    pTampon.needsUpdate = true; pAg.geometry.instanceCount = pYuksek;
  }
  if (cKirliB >= 0) {
    cTampon.clearUpdateRanges();
    if (!cTam) cTampon.addUpdateRange(cKirliA * CS, (cKirliB - cKirliA + 1) * CS);
    cTampon.needsUpdate = true; cAg.geometry.instanceCount = cYuksek;
  }
}
// sahnedeki isiklardan parcacik aydinlatmasi (gunes + ortam); seyrek taranir
function isikTara() {
  if (isikElle) return;
  const u = pMal.uniforms; let gunes = G.m.gok && G.m.gok.gunes && G.m.gok.gunes.isDirectionalLight ? G.m.gok.gunes : null;
  renkO.setRGB(0, 0, 0);
  const bak = (n) => {
    if (!n.visible) return;
    if (n.isAmbientLight) { renkO.r += n.color.r * n.intensity; renkO.g += n.color.g * n.intensity; renkO.b += n.color.b * n.intensity; }
    else if (n.isHemisphereLight) { const s = n.intensity * 0.5; renkO.r += (n.color.r + n.groundColor.r) * s; renkO.g += (n.color.g + n.groundColor.g) * s; renkO.b += (n.color.b + n.groundColor.b) * s; }
    else if (n.isDirectionalLight && !gunes) gunes = n;
  };
  const kok = G.sahne.children;
  for (let i = 0; i < kok.length; i++) { const n = kok[i]; if (n.isLight) bak(n); else if (n.children.length && n.children.length < 40 && !n.isMesh) for (let j = 0; j < n.children.length; j++) if (n.children[j].isLight) bak(n.children[j]); }
  if (G.sahne.environment) {                 // ortam haritasi: ortalamasini sis rengiyle kestir
    const s = (G.sahne.environmentIntensity != null ? G.sahne.environmentIntensity : 1) * 2.4, c = G.sahne.fog ? G.sahne.fog.color : renkS.setRGB(0.5, 0.55, 0.6);
    renkO.r += c.r * s; renkO.g += c.g * s; renkO.b += c.b * s;
  }
  const P = 1 / Math.PI;
  if (renkO.r + renkO.g + renkO.b < 0.05) renkO.setRGB(0.9, 0.95, 1);
  u.uOrtam.value.set(renkO.r * P, renkO.g * P, renkO.b * P);
  if (gunes) {
    const s = gunes.visible ? gunes.intensity * P : 0;
    u.uGunes.value.set(gunes.color.r * s, gunes.color.g * s, gunes.color.b * s);
    v4.copy(gunes.position); if (gunes.target) v4.sub(gunes.target.position);
    if (v4.lengthSq() > 1e-6) u.uGunesYon.value.copy(v4.normalize());
  } else u.uGunes.value.set(0, 0, 0);
}
function sisOku() {
  const u = pMal.uniforms, s = G.sahne.fog;
  if (!s) { u.uSis.value.x = 0; return; }
  if (s.isFogExp2) u.uSis.value.set(2, s.density, 0); else u.uSis.value.set(1, s.near, s.far);
  u.uSisRenk.value.set(s.color.r, s.color.g, s.color.b);
}

function guncelle(dt) {
  if (!hazir) return;
  saat += dt;
  for (let i = 0; i < izN;) {                 // zamani gelen kan damlasi izleri
    if (izT[i] <= saat) {
      const j = i * 4; izNokta.set(izV[j], izV[j + 1], izV[j + 2]); izSecenek.boyut = izV[j + 3]; izSecenek.kare = Math.random() < 0.5 ? 8 : 6;
      cikartma(izSecenek);
      izN--; izT[i] = izT[izN]; const s = izN * 4; izV[j] = izV[s]; izV[j + 1] = izV[s + 1]; izV[j + 2] = izV[s + 2]; izV[j + 3] = izV[s + 3];
    } else i++;
  }
}
function gec() {
  if (!hazir) return;
  pMal.uniforms.uZaman.value = saat;
  if (isikSayac-- <= 0) { isikSayac = 45; isikTara(); }
  sisOku();
  const r = G.m.gok && G.m.gok.ruzgar;
  if (r && Number.isFinite(r.x) && Number.isFinite(r.z)) pMal.uniforms.uRuzgar.value.set(r.x, +r.y || 0, r.z);
  tamponGonder();
}

function temizle() {
  if (!hazir) return;
  pVeri.fill(0); cVeri.fill(0); cBitis.fill(0);
  pBas = pYuksek = cBas = cYuksek = 0; izN = 0; saat = 0;
  pTam = cTam = true; pKirliA = cKirliA = 0; pKirliB = cKirliB = 0;
  tamponGonder();
  pMal.uniforms.uZaman.value = 0;
}

export default {
  ad: 'parcacik',
  kur,
  macBasla() { temizle(); isikSayac = 0; },
  guncelle, gec,
  macBitir() {},
  yay, cikartma, isikCak,
  // --- ekler (sozlesmede yok; notlar/parcacik.md)
  cikartmaSil, temizle,
  turler: TUR, cikartmaTurleri: CTUR,
  // aydinlatmayi elle ver (gok modulu isterse): {gunes: Color*siddet, ortam: Color*siddet, yon: Vector3}; null → yeniden otomatik
  isikAyari(o) {
    if (!hazir) return;
    if (!o) { isikElle = false; isikSayac = 0; return; }
    isikElle = true; const u = pMal.uniforms, P = 1 / Math.PI;
    if (o.gunes) u.uGunes.value.set(o.gunes.r * P, o.gunes.g * P, o.gunes.b * P);
    if (o.ortam) u.uOrtam.value.set(o.ortam.r * P, o.ortam.g * P, o.ortam.b * P);
    if (o.yon) u.uGunesYon.value.copy(o.yon).normalize();
  },
  get sayim() {                               // teshis: canli sayilari (pahali degil ama her kare cagirma)
    let p = 0, c = 0;
    for (let i = 0; i < pYuksek; i++) { const b = i * PS, y = saat - pVeri[b + 3]; if (pVeri[b + 7] > 0 && y >= 0 && y < pVeri[b + 7]) p++; }
    for (let i = 0; i < cYuksek; i++) if (cBitis[i] > saat) c++;
    return { parcacik: p, cikartma: c, parcacikTavan: pKap, cikartmaTavan: cKap };
  },
  get ag() { return pAg; }, get cikartmaAgi() { return cAg; },
};
