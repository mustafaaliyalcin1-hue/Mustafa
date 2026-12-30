// SON CEMBER · arazi: Karasu Adasi'nin yukseklik alani + arazi agi (sozlesme §5/6).
//
// API (hepsi dunya koordinati, metre; kur()'dan ONCE de calisir, izgara ilk cagrida hesaplanir):
//   yukseklik(x,z) → y            Cizilen ucgenlerle BIREBIR ayni yuzey (ayak ile zemin arasinda bosluk olmaz). Deniz dibi eksidir.
//   normal(x,z,hedef?) → hedef    Yumusatilmis birim yuzey normali ({x,y,z} ya da Vector3; verilmezse paylasilan nesne).
//   egim(x,z) → radyan            0 = duz, ~0.6 = 35°, ~0.87 = 50° (yumusatilmis).
//   malzeme(x,z) → 'cim'|'toprak'|'kum'|'kaya'|'asfalt'|'su'   (gorunen kaplamayla ayni kural)
// EK: isin(o, d, max=1000, hedef?) → mesafe | −1 (yalniz arazi; d birim vektor; hedef verilirse vurus noktasi yazilir)
//     suMu(x,z) (deniz mi), ag (THREE.Mesh), izgara {h:Float32Array, n, hucre, yari}, maske {veri:Uint8Array RGBA, boy, doku}
//     (maske kanallari arazi-izgara.js'te; harita-ui yol/tarla cizimi icin kullanabilir), yari 480, hucre 3.75.
// Izgara cozunurlugu kaliteden BAGIMSIZDIR (her cihazda ayni yukseklik: fizik + cevrim ici). Tek ag, tek cizim cagrisi, golge alir.
import { G, olay, THREE } from './cekirdek.js';
import harita from './harita.js';
import * as I from './arazi-izgara.js';
import { desenUret } from './arazi-doku.js';

let h = null, maskeVeri = null;
function iz() { return h || (h = I.izgaraKur(harita)); }
function mk() { return maskeVeri || (maskeVeri = I.maskeKur(harita)); }
const nSon = { x: 0, y: 1, z: 0 };
const nefes = () => new Promise((r) => setTimeout(r, 0));

// sRGB palet (golgelendiricide dogrusal): soluk, nemli Karadeniz tonlari
const PALET = [
  0x3f4a2c, 0x565d3a,       // 0-1 cim: koyu nemli / acik zeytin
  0x77714c, 0x887d56,       // 2-3 kuru ot / ekin anizi
  0x4b4236, 0x685e4f,       // 4-5 toprak: koyu / acik
  0x54524d, 0x827e76,       // 6-7 kaya: koyu / acik
  0xa39678, 0x6a6152,       // 8-9 kum: kuru / islak
  0x6c5f4d,                 // 10 toprak yol
  0x2c2e31, 0x47494b,       // 11-12 asfalt: koyu / asinmis
  0x35423c,                 // 13 deniz dibi
];

const PARS = /* glsl */`
uniform sampler2D uMaske; uniform sampler2D uDesen; uniform sampler2D uNrm;
uniform vec3 uRenk[14];
varying vec3 vDunya; varying vec3 vDunyaN;
float aPuruz = 0.9; float aKabart = 1.0; float aYakin = 0.0;
`;
const RENK = /* glsl */`
{
  vec2 xz = vDunya.xz; float yk = vDunya.y;
  vec3 gn = normalize(vDunyaN);
  float egim = 1.0 - gn.y;
  aYakin = 1.0 - smoothstep(16.0, 64.0, length(vViewPosition));
  vec4 mk = texture2D(uMaske, xz / 1024.0 + 0.5);
  float m1 = texture2D(uNrm, xz / 187.0).b;
  float m2 = texture2D(uNrm, xz.yx / 67.0 + 0.31).a;
  vec4 ds = texture2D(uDesen, xz.yx / 29.0 + 0.13);
  float asd = 0.5 + (ds.a - 0.5) * 0.18;                                            // asfalt ayrintisi: uzakta duz, yakinda catlakli
  #ifndef ARAZI_BASIT
    vec4 dy = texture2D(uDesen, xz / 3.3);
    ds = mix(ds, ds * 0.42 + dy * 0.58, aYakin);
    asd = mix(asd, dy.a, aYakin);
  #endif
  // cim (+ kuru ot, ekin)
  vec3 cim = mix(uRenk[0], uRenk[1], smoothstep(0.3, 0.7, m1 + (m2 - 0.5) * 0.6));
  float kuru = smoothstep(0.38, 0.62, mk.a + (m2 - 0.5) * 0.35 + (ds.r - 0.5) * 0.2);
  cim = mix(cim, mix(uRenk[2], uRenk[3], smoothstep(0.78, 0.95, mk.a)), kuru);
  cim *= 0.6 + 0.8 * ds.r;
  vec3 renk = cim;
  float puruz = 0.95, kabart = 1.0;
  // ciplak toprak (avlu, saha, surulmus tarla, ocak)
  float tp = smoothstep(0.44, 0.6, mk.b + (ds.g - 0.5) * 0.5 + (m2 - 0.5) * 0.34);
  renk = mix(renk, mix(uRenk[4], uRenk[5], m1) * (0.66 + 0.68 * ds.g), tp);
  puruz = mix(puruz, 0.9, tp);
  // kumsal ve deniz dibi (kota gore)
  float kumA = (1.0 - smoothstep(1.45, 2.5, yk + (m2 - 0.5) * 0.9 + (ds.g - 0.5) * 0.5)) * (1.0 - smoothstep(0.1, 0.22, egim) * step(-0.5, yk)) * (1.0 - 0.9 * smoothstep(0.3, 0.55, mk.b));
  float islak = 1.0 - smoothstep(0.05, 0.8, yk);
  vec3 km = mix(uRenk[8], uRenk[9], islak) * (0.8 + 0.4 * ds.g);
  km = mix(km, uRenk[13] * (0.7 + 0.6 * ds.b), 1.0 - smoothstep(-3.5, -0.5, yk));
  renk = mix(renk, km, kumA); puruz = mix(puruz, mix(0.92, 0.42, islak), kumA); kabart = mix(kabart, 0.55, kumA);
  // kaya (egime gore): yarlar, yol yarmalari, ocak basamaklari
  float ky = smoothstep(0.18, 0.31, egim + (ds.b - 0.5) * 0.12 + (m2 - 0.5) * 0.05 + (1.0 - smoothstep(0.4, 3.2, yk)) * 0.09);   // kiyida kaya daha kolay cikar
  ky *= smoothstep(-7.0, -1.5, yk);                                                // deniz dibinde kaya yok
  float kd = ds.b;
  float dik = smoothstep(0.2, 0.45, egim);
  #ifndef ARAZI_BASIT
  {                                                                                 // dik yuzde dusey izdusum: doku uzamaz, yatay katmanlar
    vec2 ag = abs(gn.xz) + 0.001; ag /= (ag.x + ag.y);
    float dk = texture2D(uDesen, vec2(xz.y, yk * 1.5) / 8.0).b * ag.x + texture2D(uDesen, vec2(xz.x, yk * 1.5) / 8.0 + 0.5).b * ag.y;
    kd = mix(kd, dk, dik);
  }
  #endif
  vec3 kr = mix(uRenk[6], uRenk[7], clamp(kd * 0.9 + (m1 - 0.5) * 0.4, 0.0, 1.0));
  kr = mix(kr, kr * vec3(0.78, 0.86, 0.66), smoothstep(0.52, 0.8, m2) * 0.7);         // yosun/liken
  renk = mix(renk, kr, ky); puruz = mix(puruz, 0.86, ky); kabart = mix(kabart, 1.7 - 1.3 * dik, ky);
  // toprak yol: teker izleri + ortada ot seridi
  float ty = smoothstep(0.43, 0.55, mk.g + (ds.g - 0.5) * 0.2);
  float izler = 1.0 - smoothstep(0.0, 0.05, abs(mk.g - 0.69));
  float orta = smoothstep(0.75, 0.8, mk.g + (ds.r - 0.5) * 0.1);
  vec3 yr = uRenk[10] * (0.68 + 0.64 * ds.g) * (1.0 - 0.24 * izler);
  yr = mix(yr, cim * 0.92, orta * 0.5);
  renk = mix(renk, yr, ty); puruz = mix(puruz, 0.93, ty); kabart = mix(kabart, 0.9, ty);
  // asfalt + cakilli banket
  float bk = smoothstep(0.34, 0.47, mk.r + (ds.g - 0.5) * 0.12);
  renk = mix(renk, uRenk[5] * (0.6 + 0.5 * ds.g), bk * 0.85);
  float asf = smoothstep(0.475, 0.525, mk.r + (asd - 0.5) * 0.035);
  vec3 ar = mix(uRenk[11], uRenk[12], clamp(asd * 0.95 + (m1 - 0.5) * 0.45 + (m2 - 0.5) * 0.3, 0.0, 1.0));
  renk = mix(renk, ar, asf);
  puruz = mix(puruz, clamp(0.66 + (m2 - 0.5) * 0.6 + (asd - 0.5) * 0.3, 0.5, 0.95), asf);          // yer yer islak
  kabart = mix(kabart, 0.06, asf);
  diffuseColor.rgb = renk; aPuruz = puruz; aKabart = kabart;
}
`;
const NORMAL = /* glsl */`
{
  vec2 xz = vDunya.xz;
  vec3 gn = normalize(vDunyaN);
  vec2 nd = (texture2D(uNrm, xz.yx / 23.0 + 0.4).gr - 0.5) * 0.9;
  #ifndef ARAZI_BASIT
    nd += (texture2D(uNrm, xz / 2.9).rg - 0.5) * 1.2 * aYakin;
  #endif
  nd *= aKabart;
  vec3 wn = normalize(vec3(gn.x + nd.x, gn.y, gn.z + nd.y));
  normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);
}
`;

function veriDoku(veri, boy, tekrar) {
  const t = new THREE.DataTexture(veri, boy, boy, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = tekrar ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.colorSpace = THREE.NoColorSpace;
  const R = G.renderer;
  t.anisotropy = R && R.capabilities ? Math.min(G.mobil ? 2 : 8, R.capabilities.getMaxAnisotropy()) : 1;
  t.needsUpdate = true;
  return t;
}

function geometriKur(hz) {
  const N = I.N, N1 = N + 1, c = I.HUCRE, Y = I.YARI;
  const cevre = N * 4, ic = N1 * N1, adet = ic + cevre;
  const pos = new Float32Array(adet * 3), nor = new Float32Array(adet * 3);
  for (let j = 0; j < N1; j++) for (let i = 0; i < N1; i++) {
    const q = j * N1 + i, k = q * 3;
    pos[k] = -Y + i * c; pos[k + 1] = hz[q]; pos[k + 2] = -Y + j * c;
    const i0 = i > 0 ? i - 1 : i, i1 = i < N ? i + 1 : i, j0 = j > 0 ? j - 1 : j, j1 = j < N ? j + 1 : j;
    const dx = (hz[j * N1 + i1] - hz[j * N1 + i0]) / ((i1 - i0) * c), dz = (hz[j1 * N1 + i] - hz[j0 * N1 + i]) / ((j1 - j0) * c);
    const l = 1 / Math.sqrt(dx * dx + dz * dz + 1);
    nor[k] = -dx * l; nor[k + 1] = l; nor[k + 2] = -dz * l;
  }
  const ind = new Uint32Array(N * N * 6 + cevre * 6);
  let p = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = j * N1 + i, b = a + 1, cc = a + N1, d = cc + 1;       // kosegen b–c (yukseklikAl ile ayni)
    ind[p++] = a; ind[p++] = cc; ind[p++] = b; ind[p++] = b; ind[p++] = cc; ind[p++] = d;
  }
  // etek: izgara kenarindan ufka uzanan deniz dibi (su saydamken altta bosluk gorunmesin)
  const kenar = [];
  for (let i = 0; i < N; i++) kenar.push(i);                         // kuzey kenari, doguya
  for (let j = 0; j < N; j++) kenar.push(j * N1 + N);                // dogu kenari, guneye
  for (let i = N; i > 0; i--) kenar.push(N * N1 + i);                // guney kenari, batiya
  for (let j = N; j > 0; j--) kenar.push(j * N1);                    // bati kenari, kuzeye
  for (let k = 0; k < cevre; k++) {
    const s = kenar[k] * 3, o = (ic + k) * 3;
    pos[o] = pos[s] * 6; pos[o + 1] = Math.min(pos[s + 1], -14) - 8; pos[o + 2] = pos[s + 2] * 6;
    nor[o + 1] = 1;
  }
  for (let k = 0; k < cevre; k++) {
    const a = kenar[k], b = kenar[(k + 1) % cevre], ao = ic + k, bo = ic + (k + 1) % cevre;
    ind[p++] = a; ind[p++] = b; ind[p++] = ao; ind[p++] = b; ind[p++] = bo; ind[p++] = ao;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setIndex(new THREE.BufferAttribute(ind, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 30, 0), Y * 6 * 1.5);
  g.boundingBox = new THREE.Box3(new THREE.Vector3(-Y * 6, -30, -Y * 6), new THREE.Vector3(Y * 6, 130, Y * 6));
  return g;
}

function malzemeKur(maskeDoku, desen) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  m.name = 'arazi';
  m.envMapIntensity = 0.55;
  const uni = {
    uMaske: { value: maskeDoku },
    uDesen: { value: veriDoku(desen.desen, desen.boy, true) },
    uNrm: { value: veriDoku(desen.nrm, desen.boy, true) },
    uRenk: { value: PALET.map((r) => new THREE.Color(r)) },
  };
  m.userData.uni = uni;
  m.defines = {};
  if (G.kalite <= 0) m.defines.ARAZI_BASIT = 1;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDunya; varying vec3 vDunyaN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDunya = (modelMatrix * vec4(transformed, 1.0)).xyz; vDunyaN = normal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + PARS)
      .replace('#include <map_fragment>', RENK)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = aPuruz;')
      .replace('#include <normal_fragment_maps>', NORMAL);
  };
  m.customProgramCacheKey = () => 'sc-arazi-' + (m.defines.ARAZI_BASIT ? 0 : 1);
  return m;
}

const A = {
  ad: 'arazi',
  yari: I.YARI, hucre: I.HUCRE,
  ag: null, izgara: null, maske: null,

  async kur() {
    G.yukleme && G.yukleme('Arazi şekilleniyor');
    const hz = iz();
    A.izgara = { h: hz, n: I.N, hucre: I.HUCRE, yari: I.YARI };
    await nefes();
    const mv = mk();
    A.maske = { veri: mv, boy: I.MASKE, doku: null };
    if (!G.sahne || typeof document === 'undefined') return;         // Node / basliksiz: yalniz hesap
    await nefes();
    G.yukleme && G.yukleme('Arazi kaplanıyor');
    const maskeDoku = veriDoku(mv, I.MASKE, false);
    maskeDoku.anisotropy = Math.min(4, maskeDoku.anisotropy);
    A.maske.doku = maskeDoku;
    const desen = desenUret(G.mobil || G.kalite <= 0 ? 256 : 512);
    await nefes();
    const mal = malzemeKur(maskeDoku, desen);
    const ag = new THREE.Mesh(geometriKur(hz), mal);
    ag.name = 'arazi';
    ag.receiveShadow = true; ag.castShadow = false;
    ag.frustumCulled = false;
    ag.matrixAutoUpdate = false; ag.updateMatrix();
    G.sahne.add(ag);
    A.ag = ag;
    olay.on('kalite', () => {
      const basit = G.kalite <= 0;
      if (!!mal.defines.ARAZI_BASIT === basit) return;
      if (basit) mal.defines.ARAZI_BASIT = 1; else delete mal.defines.ARAZI_BASIT;
      mal.needsUpdate = true;
    });
  },

  yukseklik(x, z) { return I.yukseklikAl(h || iz(), x, z); },

  normal(x, z, hedef) {
    const e = I.egimAl(h || iz(), x, z), l = 1 / Math.sqrt(e.x * e.x + e.z * e.z + 1);
    const n = hedef || nSon;
    n.x = -e.x * l; n.y = l; n.z = -e.z * l;
    return n;
  },

  egim(x, z) {
    const e = I.egimAl(h || iz(), x, z);
    return Math.atan(Math.sqrt(e.x * e.x + e.z * e.z));
  },

  suMu(x, z) { return I.yukseklikAl(h || iz(), x, z) < -0.12; },

  malzeme(x, z) {
    const hz = h || iz(), y = I.yukseklikAl(hz, x, z);
    if (y < -0.12) return 'su';
    const m = maskeVeri || mk();
    if (I.maskeAl(m, x, z, 0) >= 0.5) return 'asfalt';
    if (I.maskeAl(m, x, z, 1) >= 0.49) return 'toprak';
    const e = I.egimAl(hz, x, z);
    if (1 - 1 / Math.sqrt(e.x * e.x + e.z * e.z + 1) > 0.245) return 'kaya';
    if (y < 1.95) return 'kum';
    return I.maskeAl(m, x, z, 2) > 0.52 ? 'toprak' : 'cim';
  },

  isin(o, d, max, hedef) {
    const t = I.isinAl(h || iz(), o.x, o.y, o.z, d.x, d.y, d.z, max === undefined ? 1000 : max);
    if (t >= 0 && hedef) { hedef.x = o.x + d.x * t; hedef.y = o.y + d.y * t; hedef.z = o.z + d.z * t; }
    return t;
  },
};

export default A;
