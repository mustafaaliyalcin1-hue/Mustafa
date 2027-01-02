// Kaskın derinliği: 0.62–0.8 m'de zırh çerçevesi (çevrede), 0.9 / 1.5 / 2.4 / 4 m'de ince geometrik katmanlar. Baş dönünce yakın katman hemen gelir,
// uzak katman geride kalır ve hafif taşarak oturur; yürürken de geride kalır. Hepsi iki çizimdir (çerçeve + çizgiler); katman hareketi matris dizisiyle verilir.
import * as THREE from 'three';
import { ham, malzeme, orgu, yumusa } from './ortak.js';
import { aciklik } from './cam.js';
const RAY = false, DER = Math.PI / 180, V = () => new THREE.Vector3();
// r: uzaklık (m) · w: yay (rad/sn) · z: sönüm (<1 taşar) · sur: 1 rad/sn dönüşte kaç rad geride · en: en çok kaç derece · kay: yürürken en çok kaç metre geride · ac: canlanınca açılma payı
const KAT = [
  { r: 0.62, w: 40, z: 0.85, sur: 0.006, en: 0.7, kay: 0.004, ac: 0 },
  { r: 0.9, w: 26, z: 0.7, sur: 0.018, en: 1.8, kay: 0.012, ac: 0.018 },
  { r: 1.5, w: 17, z: 0.58, sur: 0.04, en: 3.4, kay: 0.04, ac: 0.03 },
  { r: 2.4, w: 12, z: 0.5, sur: 0.07, en: 5.5, kay: 0.1, ac: 0.045 },
  { r: 4, w: 9, z: 0.45, sur: 0.11, en: 8, kay: 0.24, ac: 0.07 },
], SES = 12;
// Açılış çizelgesi (sn): dıştan içe sırayla kilitlenir. Kapanışta aynı çizelge geriye, hızlı okunur.
const BAS = [0, 0.34, 0.52, 0.72, 0.92], SUR = 0.46; export const KIL_SON = BAS[4] + SUR + 0.35;

const ORTAK = /* glsl */`
uniform mat4 uKat[5]; uniform vec2 uOl; uniform float uVur, uT, uSes[${SES}], uSesK, uSesYon, uDus, uZ;
float kil(float b){ return clamp((uT - b) / ${SUR.toFixed(2)}, 0.0, 1.0); }
float otur(float k){ float q = k - 1.0; return 1.0 + 1.7 * q * q * q + 0.7 * q * q; } // uçuşta küçük taşma
float vurgu(float b){ float t = uT - b - ${SUR.toFixed(2)}; return uVur * smoothstep(-0.09, 0.0, t) * (1.0 - smoothstep(0.0, 0.33, t)); } // kilitlenme ışığı
// gerçek ses düzeyi kenarda yol alır: konuşurken imzadan dışarı, dinlerken dışarıdan imzaya; düşünürken tek yavaş ışık dolaşır
float sesi(float s){ float i = clamp(mix(s, 1.0 - s, uSesYon), 0.0, 0.999) * ${(SES - 2).toFixed(1)} + 1.0 - uSesK; int a = int(i); float v = mix(uSes[a], uSes[min(a + 1, ${SES - 1})], fract(i));
  float d = s - (fract(uZ * 0.3) * 1.5 - 0.25); return v * (1.0 - 0.35 * s) + uDus * exp(-d * d * 55.0) * 0.8; }
`;

// ---- geometri yardımcıları (açı uzayı → metre)
const kureJ = (az, el, r, h) => { const a = az * DER, b = el * DER, c = Math.cos(b); return h.set(Math.sin(a) * c, Math.sin(b), -Math.cos(a) * c).multiplyScalar(r); };
function egri(N, n) { const P = new THREE.SplineCurve(N.map(p => new THREE.Vector2(...p))); return P.getSpacedPoints(n); }
// imzadan (alt orta) başlayıp kenar boyunca 0..1 yol: sesin yürüdüğü eksen
const yolPay = (az, el) => { const a = Math.atan2(Math.abs(az) / 44, -el / 30); return Math.min(1, a / Math.PI); };

// Kesiti (profil: [kayma°, yükseklik m, bu yüzün tonu]) yol boyunca süpürür: pahlı, iki ucu eğik kesilmiş zırh parçası. ton: 0 gövde 1 açık 2 koyu 3 ışık 4 amber
function parca(B, { yol, r, profil, n = 20, sira = 0, egik = 0.5, uc = 0.5 }) {
  for (const yan of [1, -1]) {
    const C = egri(yol, n), uz = C.reduce((t, p, i) => i ? t + p.distanceTo(C[i - 1]) : 0, 0), al = (u, t) => { const x = Math.min(n, Math.max(0, u * n)), i = Math.min(n - 1, Math.floor(x)), f = x - i; t.copy(C[i]).lerp(C[i + 1], f); if (u < 0 || u > 1) { const a = u < 0 ? C[0] : C[n], b = u < 0 ? C[1] : C[n - 1]; t.copy(a).addScaledVector(_t.copy(a).sub(b).normalize(), (u < 0 ? -u : u - 1) * uz); } return t; }, _t = new THREE.Vector2(), _a = new THREE.Vector2(), _b = new THREE.Vector2(), _c = new THREE.Vector2();
    const us = [0, uc / uz]; for (let i = 1; i < n; i++) { const u = i / n; if (u > us[1] * 1.5 && u < 1 - us[1] * 1.5) us.push(u); } us.push(1 - uc / uz, 1);
    const nokta = (i, o, h) => { let u = us[i]; u += egik * o / uz * (1 - 2 * u); al(u, _c); al(u - 0.01, _a); al(u + 0.01, _b); _b.sub(_a).normalize(); const nx = -_b.y, ny = _b.x; const H = i === 0 || i === us.length - 1 ? Math.min(h, 0.0008) : h; return kureJ((_c.x + nx * o) * yan, _c.y + ny * o, r - H, V()); };
    for (let j = 0; j < profil.length - 1; j++) { const [o0, h0, ton] = profil[j], [o1, h1] = profil[j + 1]; const A = us.map((_, i) => nokta(i, o0, h0)), D = us.map((_, i) => nokta(i, o1, h1));
      const nor = (i, k) => { const n = V().subVectors(A[k], A[i]).cross(V().subVectors(D[i], A[i])); if (n.lengthSq() < 1e-14) n.subVectors(D[k], D[i]).cross(V().subVectors(D[i], A[i])); n.normalize(); return n.dot(A[i]) > 0 ? n.negate() : n; };
      for (let i = 0; i < us.length - 1; i++) { const son = i === 0 || i === us.length - 2, n0 = nor(i, i + 1), na = son ? n0 : i > 1 ? V().add(n0).add(nor(i - 1, i)).normalize() : n0, nb = son ? n0 : i < us.length - 3 ? V().add(n0).add(nor(i + 1, i + 2)).normalize() : n0, t = son && ton < 3 ? 1 : ton;
        for (const [p, q] of [[A[i], na], [A[i + 1], nb], [D[i], na], [D[i], na], [A[i + 1], nb], [D[i + 1], nb]]) { B.p.push(p.x, p.y, p.z); B.n.push(q.x, q.y, q.z); const az = Math.atan2(p.x, -p.z) / DER, el = Math.asin(p.y / p.length()) / DER; B.b.push(t, sira, yolPay(az, el)); } } }
  }
}
// kaskın iç ağzı: yumuşak dikdörtgen; u 0 tepe → 1 alt orta, yay boyuna göre eşit
const AGIZ = (() => { const H = Array.from({ length: 721 }, (_, i) => { const t = (90 - i / 4) * DER, c = Math.cos(t), s = Math.sin(t), us = 2 / 3.1; return [Math.pow(Math.max(0, c), us) * 51.2, Math.sign(s) * Math.pow(Math.abs(s), us) * (s > 0 ? 41.5 : 43)]; }), U = [0]; for (let i = 1; i <= 720; i++) U.push(U[i - 1] + Math.hypot(H[i][0] - H[i - 1][0], H[i][1] - H[i - 1][1]));
  return u => { const k = Math.min(1, Math.max(0, u)) * U[720]; let a = 0, b = 720; while (b - a > 1) { const o = (a + b) >> 1; U[o] > k ? b = o : a = o; } const f = (k - U[a]) / (U[b] - U[a] || 1); return [H[a][0] + (H[b][0] - H[a][0]) * f, H[a][1] + (H[b][1] - H[a][1]) * f]; }; })();
function cerceveGeo() {
  const B = { p: [], n: [], b: [] }, al = (u0, u1, n = 9) => Array.from({ length: n }, (_, i) => AGIZ(u0 + (u1 - u0) * i / (n - 1)));
  parca(B, { yol: al(0, 1, 30), r: 0.66, profil: [[-1.7, 0, 2], [3, 0, 5], [17, 0, 5]], n: 44, sira: 0, egik: 0, uc: 0.3 }); // önce çizilir; ton 5: dışarıdaki yarı saydam gölge, kaskın içi
  // camı tutan ince ray: cam kenarının hemen dışı, yalnız yanlar ve köşeler (üst ve alt orta açık)
  const cam = (t0, t1, n = 13) => Array.from({ length: n }, (_, i) => { const t = (t0 + (t1 - t0) * i / (n - 1)) * DER, [x, y] = aciklik(t), [x1, y1] = aciklik(t + 0.02), l = Math.hypot(x1 - x, y1 - y) || 1; return [x + (y1 - y) / l * 2.5, y - (x1 - x) / l * 2.5]; });
  if (!RAY) { /* ekranda ray ve kollar saatin ve bağlantı yazılarının üstüne geliyor */ } else {
  const ray = [[-0.5, 0, 1], [-0.28, 0.005, 0], [0.3, 0.005, 2], [0.55, 0, 2]]; for (const [a, b] of [[58, 3.5], [-3.5, -58]]) parca(B, { yol: cam(a, b), r: 0.82, profil: ray, n: 22, sira: 0.14, egik: 0, uc: 1.2 });
  // rayı ağza bağlayan kollar
  const kol = [[-0.75, 0, 1], [-0.45, 0.007, 0], [0.45, 0.007, 2], [0.75, 0, 2]]; for (const [a, b] of [[[46.2, 3.4], [50, 4.2]], [[46.2, -3.4], [50, -4.2]], [[43.8, 17], [47.6, 20.5]], [[43.8, -19], [47.6, -23]]]) parca(B, { yol: [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b], r: 0.74, profil: kol, n: 3, sira: 0.1, egik: 0, uc: 0.2 });
  }
  // ağız plakaları: pahlı iç kenar, ışık damarı, derz, dış levha. Aralarındaki derzi arkadaki koyu kuşak kapatır
  const plaka = (i, d) => [[-i, 0, 1], [-i + 0.5, 0.013, 0], [-i + 1.0, 0.013, 2], [-i + 1.1, 0.0115, 3], [-i + 1.3, 0.0115, 2], [-i + 1.4, 0.013, 0], [0.3, 0.014, 2], [0.5, 0.008, 2], [0.9, 0.008, 1], [1.25, 0.014, 0], [d - 0.6, 0.012, 1], [d, 0, 2]];
  for (const [u0, u1, ic, dis, n, sira] of [[0.006, 0.148, 2.2, 3.4, 12, 0], [0.156, 0.318, 2.7, 4, 16, 0.03], [0.326, 0.668, 3.2, 5, 22, 0.06], [0.676, 0.838, 2.7, 4, 16, 0.03], [0.846, 0.994, 2.2, 3.4, 12, 0]]) parca(B, { yol: al(u0, u1, 11), r: 0.62, profil: plaka(ic, dis), n, sira, egik: 0.35, uc: 0.35 });
  const g = new THREE.BufferGeometry(); for (const [ad, L, s] of [['position', B.p, 3], ['normal', B.n, 3], ['aBil', B.b, 3]]) g.setAttribute(ad, new THREE.Float32BufferAttribute(L, s)); return g;
}

// ---- ince çizgi katmanları. k: KAT sırası, par: parlaklık, w: kalınlık (derece)
const HALE = 0.34;
function cizgiGeo() {
  const yer = [], dik = [], bil = [], ren = [], idx = [], bolum = []; let n = 0;
  const cz = (k, yol, { w = 0.08, par = 0.5, amber = 0, yum = 0, uc = 0, ayna = true } = {}) => { for (const yan of ayna ? [1, -1] : [1]) {
    let P = yum ? egri(yol, yum) : yol.map(p => new THREE.Vector2(...p)); if (!yum && P.length === 2) { const m = Math.max(1, Math.round(P[0].distanceTo(P[1]) / 2)); P = Array.from({ length: m + 1 }, (_, i) => P[0].clone().lerp(P[1], i / m)); }
    P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = (b.x - a.x) * yan, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, s = i / (P.length - 1);
      for (const y of [-1, 1]) { yer.push(p.x * yan, p.y, 0); dik.push(-dy / l, dx / l, y * (w / 2 + HALE)); bil.push(k, w / 2, yolPay(p.x, p.y)); ren.push(par * (uc ? Math.min(1, s / uc, (1 - s) / uc) : 1), amber); }
      if (i) idx.push(n - 2, n - 1, n, n - 1, n + 1, n); n += 2; }); } };
  const son = () => bolum.push(idx.length);
  // 0.9 m: vizörün dış köşeleri, çift çizgi + kalın tutamak
  cz(1, [[24, 22.6], [33, 20.6], [39.4, 15.6], [42.4, 9]], { yum: 22, par: 0.5, uc: 0.25 }); cz(1, [[36.6, 19.9], [40, 16.6]], { w: 0.34, par: 0.55 });
  cz(1, [[42.6, -8], [40.6, -16], [34, -22.6], [24, -26.6]], { yum: 22, par: 0.5, uc: 0.25 }); cz(1, [[41.1, -17.4], [37.7, -21.2]], { w: 0.34, par: 0.55 });
  cz(1, [[43, 3.2], [43, 1.1]], { w: 0.2, par: 0.5 }); cz(1, [[43, -1.1], [43, -3.2]], { w: 0.2, par: 0.5 }); son();
  // 1.5 m: bilgi bloklarının dış köşebentleri
  cz(2, [[18.6, 12.4], [18.6, 9.4]], { par: 0.34 }); cz(2, [[18.6, 12.4], [16.2, 12.4]], { par: 0.34 }); cz(2, [[18.6, -9.6], [18.6, -6.6]], { par: 0.34 }); cz(2, [[18.6, -9.6], [16.2, -9.6]], { par: 0.34 }); son(); // ekranda saat ve bağlantı yazıları daha dışarıda durur, köşebentler ortadaki boşluğu çevreler
  // 2.4 m: içteki kemer, üstte ve altta
  cz(3, [[4, 20.6], [14, 20.4], [22, 19.2]], { yum: 14, par: 0.42, uc: 0.2 }); cz(3, [[22.8, 19.0], [25.6, 18.2]], { w: 0.26, par: 0.5 }); cz(3, [[26.4, 17.9], [30.2, 16.2]], { par: 0.42 });
  cz(3, [[11, -26.6], [19, -25.4], [26, -22.4]], { yum: 14, par: 0.42, uc: 0.2 }); cz(3, [[26.7, -22], [28.8, -20.6]], { w: 0.26, par: 0.5 }); son();
  // 4 m: ortadaki boşluğun köşeleri ve tepe çentiği
  cz(4, [[11.2, 5.6], [11.2, 7.3], [10.2, 8.3], [8.2, 8.3]], { w: 0.075, par: 0.5 }); cz(4, [[11.2, -5.6], [11.2, -7.3], [10.2, -8.3], [8.2, -8.3]], { w: 0.075, par: 0.5 });
  cz(4, [[0, 9.6], [0, 10.7]], { w: 0.12, par: 0.55, amber: 1, ayna: false }); son();
  const g = new THREE.BufferGeometry(); for (const [ad, L, s] of [['position', yer, 3], ['aDik', dik, 3], ['aBil', bil, 3], ['aRen', ren, 2]]) g.setAttribute(ad, new THREE.Float32BufferAttribute(L, s)); g.setIndex(idx); return { g, bolum };
}

export function derinlik(J) {
  const T = J.tema, ortak = { uKat: { value: KAT.map(() => new THREE.Matrix4()) }, uT: { value: 0 }, uVur: { value: 1 }, uSes: { value: new Float32Array(SES) }, uSesK: { value: 0 }, uSesYon: { value: 0 }, uDus: { value: 0 }, uOl: { value: new THREE.Vector2(1, 1) }, uZ: { value: 0 }, uRenk: { value: ham(T.buz) }, uBuz: { value: ham(T.buz) }, uAmber: { value: ham(T.amber) }, uBeyaz: { value: ham(T.yazi) } };
  // ---- zırh çerçevesi: koyu grafit, yansıması ODAYA göre sabit (baş dönünce ışık plakanın üstünde kayar). Derinliği sınar: yakındaki zırhlı el önde kalır.
  const uc = { ...ortak, uO: { value: 1 }, uYan: { value: 1 } };
  const cerceve = orgu(cerceveGeo(), malzeme({ uniforms: uc, depthTest: true,
    vertexShader: ORTAK + `attribute vec3 aBil; varying vec3 vN, vP; varying float vTon, vK, vV, vS;
      void main(){ float b = aBil.y, k = kil(b), e = otur(k); vK = k; vV = vurgu(b); vTon = aBil.x; vS = sesi(aBil.z);
        vec3 p = position; p.xy *= 1.0 + 0.5 * (1.0 - e); p *= 1.0 + 0.35 * (1.0 - e); p.xy *= uOl; vec4 w = uKat[0] * vec4(p, 1.0); vP = w.xyz; vN = mat3(uKat[0]) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uRenk, uBuz, uAmber, uBeyaz; uniform float uO, uYan; varying vec3 vN, vP; varying float vTon, vK, vV, vS;
      void main(){ vec3 n = normalize(vN), g = normalize(cameraPosition - vP); float o = smoothstep(0.0, 0.55, vK) * uO; if (vTon > 4.5) { gl_FragColor = vec4(0.006, 0.010, 0.013, 0.36) * o; return; }
        if (vTon > 2.5) { vec3 c = mix(vTon > 3.5 ? uAmber : uRenk, uBeyaz, clamp(vS * 0.35 + vV * 0.5, 0.0, 0.7)); float q = 0.5 + vS * 1.0 + vV; gl_FragColor = vec4(c * min(q, 1.25), 0.95) * o; return; }
        vec3 taban = vTon > 1.5 ? vec3(0.040, 0.050, 0.060) : vTon > 0.5 ? vec3(0.23, 0.27, 0.30) : vec3(0.120, 0.143, 0.165);
        vec3 r = reflect(-g, n); float yz = length(r.xz), az = atan(r.x, -r.z), ust = smoothstep(0.15, 0.95, r.y);
        // odada sabit duran üç ışık şeridi: yansıma bununla kayar
        float s1 = pow(max(0.0, cos(az * 1.5 + 0.6)), 26.0), s2 = pow(max(0.0, cos(az * 2.5 - 1.1)), 90.0);
        float yan = (s1 * 0.5 + s2 * 0.75) * yz * uYan; float f = pow(1.0 - max(0.0, dot(n, g)), 3.0);
        vec3 c = taban * (0.7 + 0.9 * ust) + uBeyaz * (yan * (vTon > 1.5 ? 0.07 : vTon > 0.5 ? 0.7 : 0.3) + ust * 0.06) + uRenk * (f * 0.10 + (vTon > 0.5 && vTon < 1.5 ? 0.06 + vS * 0.3 + vV * 0.5 : vS * 0.03));
        gl_FragColor = vec4(c, 0.96) * o; }` }), 101.5); // ekranda zırh kenarı öndedir: çizgiler ve cam ışığı arkasında kalır
  // ---- çizgi katmanları
  const uk = { ...ortak, uParl: { value: new Float32Array([0, 1, 1, 1, 1]) }, uAcil: { value: new Float32Array(5) }, uR: { value: new Float32Array(KAT.map(k => k.r)) }, uCan: { value: 0 } }, { g: cg, bolum } = cizgiGeo();
  const cizgi = orgu(cg, malzeme({ uniforms: uk,
    vertexShader: ORTAK + `uniform float uParl[5], uAcil[5], uR[5]; attribute vec3 aDik, aBil; attribute vec2 aRen; varying vec2 vD; varying float vG, vV, vS, vA;
      const float BAS[5] = float[5](${BAS.map(b => b.toFixed(2)).join(', ')});
      void main(){ int i = int(aBil.x + 0.5); float k = kil(BAS[i]), e = otur(k); vec2 a = position.xy; a *= 1.0 + 0.42 * (1.0 - e) + uAcil[i];
        vec2 q = a + vec2(aDik.x / cos(a.y * 0.01745), aDik.y) * aDik.z; q.y *= 1.0 - 0.0002 * q.x * q.x; q *= 0.01745329; float c = cos(q.y);
        vec3 p = uR[i] * (1.0 + 0.45 * (1.0 - e)) * vec3(sin(q.x) * c, sin(q.y), -cos(q.x) * c);
        vD = vec2(aDik.z, aBil.y); vV = vurgu(BAS[i]); vS = sesi(aBil.z); vA = aRen.y; vG = aRen.x * uParl[i] * smoothstep(0.0, 0.6, k); gl_Position = projectionMatrix * viewMatrix * uKat[i] * vec4(p, 1.0); }`,
    fragmentShader: `uniform vec3 uRenk, uAmber, uBeyaz; uniform float uCan; varying vec2 vD; varying float vG, vV, vS, vA;
      void main(){ float d = abs(vD.x), aa = max(fwidth(vD.x), 1e-4) * 0.8, y = max(vD.y, aa * 0.75), ic = (1.0 - smoothstep(y - aa * 0.5, y + aa, d)) * min(1.0, vD.y / y + 0.25);
        float g = vG * (1.0 + uCan * 0.35 + vS * 0.9 + vV * 1.2); vec3 r = mix(uRenk, uAmber, vA), c = mix(r, uBeyaz, 0.12 + min(0.6, vS * 0.3 + vV * 0.5)) * ic + r * exp(-d * d * 60.0) * (0.10 + vS * 0.25 + vV * 0.4);
        gl_FragColor = vec4(c * g, clamp(ic * 0.75 * g + exp(-d * d * 40.0) * 0.26 * min(1.0, g * 1.5), 0.0, 1.0)); if (gl_FragColor.a < 0.003) discard; }` }), 99);
  cerceve.visible = cizgi.visible = false; cerceve.name = 'hud-cerceve'; cizgi.name = 'hud-katman'; J.kok.dunya.add(cerceve, cizgi);

  // ---- hareket: her katman için geride kalma vektörü (baş çerçevesinde dönme, dünyada kayma) yayla sürülür
  const S = KAT.map(() => ({ e: V(), h: V(), p: V(), ph: V() })), q0 = new THREE.Quaternion(), k0 = V(), dq = new THREE.Quaternion(), om = V(), omH = V(), hz = V(), hH = V(), a = V(), b = V(), bir = new THREE.Vector3(1, 1, 1); let ilk = true, fx = null, fy = 0; const fq = new THREE.Quaternion();
  const kis = (v, en) => v.multiplyScalar(1 / (1 + v.length() / en));
  function yay(x, h, hedef, w, z, dt) { for (let n = Math.max(1, Math.ceil(dt * w / 0.25)), t = dt / n; n-- > 0;) { a.copy(hedef).sub(x).multiplyScalar(w * w).addScaledVector(h, -2 * z * w); h.addScaledVector(a, t); x.addScaledVector(h, t); } }
  function hareket(dt) {
    const B = J.bas; if (ilk || k0.distanceTo(B.konum) > 0.6) { ilk = false; q0.copy(B.yon); k0.copy(B.konum); for (const s of S) { s.e.set(0, 0, 0); s.h.set(0, 0, 0); s.p.set(0, 0, 0); s.ph.set(0, 0, 0); } omH.set(0, 0, 0); hH.set(0, 0, 0); }
    dq.copy(q0).invert().multiply(B.yon); if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w); const s2 = Math.hypot(dq.x, dq.y, dq.z), ac = 2 * Math.atan2(s2, dq.w); om.set(dq.x, dq.y, dq.z).multiplyScalar(s2 > 1e-7 ? ac / s2 / dt : 0); if (om.length() > 14) om.setLength(14);
    // ekranda baş çoğu zaman durur: katmanlar fareyi de izler
    const I = J.durum.girdi === 'fare' ? J.el?.isin?.('sag') : null, D = I?.yon || I?.d; if (D) { fq.copy(B.yon).invert(); a.copy(D).applyQuaternion(fq); const x = Math.atan2(-a.x, -a.z), y = Math.asin(Math.max(-1, Math.min(1, a.y))); if (fx !== null) { b.set((y - fy) / dt, (x - fx) / dt, 0).multiplyScalar(0.55); if (b.length() > 5) b.setLength(5); om.add(b); } fx = x; fy = y; } else fx = null;
    hz.copy(B.konum).sub(k0).divideScalar(dt); q0.copy(B.yon); k0.copy(B.konum); const y = 1 - Math.pow(0.5, dt / 0.022); omH.lerp(om, y); hH.lerp(hz, 1 - Math.pow(0.5, dt / 0.06));
    for (let i = 0; i < 5; i++) { const K = KAT[i], s = S[i]; yay(s.e, s.h, kis(b.copy(omH).multiplyScalar(-K.sur), K.en * DER), K.w, K.z, dt); yay(s.p, s.ph, kis(b.copy(hH).multiplyScalar(-K.sur * 1.6), K.kay), K.w, Math.max(0.6, K.z), dt);
      const u = s.e.length(); dq.identity(); if (u > 1e-7) dq.setFromAxisAngle(a.copy(s.e).divideScalar(u), u); dq.premultiply(B.yon); ortak.uKat.value[i].compose(a.copy(B.konum).add(s.p), dq, bir); }
  }

  // kaskın ağzı pencerenin kenarına oturur: gözlükteki açıklığın teğeti (yan 1.244, üst-alt 0.885) ekranın teğetine ölçeklenir
  const sigdir = () => { const y = Math.tan(J.kamera.fov * DER / 2); ortak.uOl.value.set(y * J.kamera.aspect / 1.244 * 1.05, y / 0.885 * 1.05); }; J.bus.on('boyut', sigdir); sigdir();

  let yon = 0, hizK = 1, sayac = 0, can = 0, sev = 0, agir = false; const P = uk.uParl.value, A = uk.uAcil.value;
  const api = { cerceve, cizgi, KAT, S, can: () => can, seviye: () => sev, hareketli: () => omH, acik: () => ortak.uT.value > 0,
    ac(ilk_) { yon = 1; agir = !!ilk_; hizK = agir ? 0.7 : 1; ortak.uVur.value = 1; }, kapa() { yon = -1; ortak.uVur.value = 0.35; }, sifirla() { yon = 0; ortak.uT.value = 0; ilk = true; cerceve.visible = cizgi.visible = false; },
    // 0..1: n. katman ne kadar yerine oturdu (başka göstergeler buna uyar)
    kilit: n => Math.min(1, Math.max(0, (ortak.uT.value - BAS[n]) / SUR)),
    boya() { cizgi.material.uniforms.uBeyaz.value.copy(ham(T.yazi)); },
    // ken: çerçeve payı, sol: göstergelerin geri çekilme payı
    tick(dt, { sol = 1, orta = 1, ken = 1, kask = true, renk } = {}) {
      const u = ortak, once = u.uT.value; if (yon) { u.uT.value = Math.min(KIL_SON, Math.max(0, once + dt * (yon > 0 ? hizK : -2.9))); if (u.uT.value >= KIL_SON || u.uT.value <= 0) yon = 0;
        if (u.uT.value > once) for (let i = 0; i < 5; i++) { const an = BAS[i] + SUR; if (once < an && u.uT.value >= an && (agir || !i)) J.bus.emit('efekt', { ad: i ? 'sistem-ac' : 'zirh-kilit', guc: i ? 0.25 + i * 0.08 : 0.35 }); } } // ilk girişte her katmanın kilidi duyulur
      const gor = u.uT.value > 0; hareket(dt); if (!gor) { cerceve.visible = cizgi.visible = false; return; }
      const d = J.durum.jarvis, sesli = d === 'dinliyor' || d === 'konusuyor'; can = yumusa(can, d === 'bos' ? 0 : d === 'hata' ? 0.35 : 1, dt, 0.16);
      const h = sesli ? Math.min(1, J.durum.seviye || 0) : 0; sev = yumusa(sev, h, dt, h > sev ? 0.07 : 0.17); // yumuşak: çevrede titreme olmasın
      u.uZ.value += dt; u.uSesYon.value = yumusa(u.uSesYon.value, d === 'dinliyor' ? 1 : 0, dt, 0.2); u.uDus.value = yumusa(u.uDus.value, d === 'dusunuyor' ? 1 : 0, dt, 0.25);
      sayac += dt * 16; const L = u.uSes.value; while (sayac >= 1) { sayac -= 1; for (let i = SES - 1; i > 0; i--) L[i] = L[i - 1]; } L[0] = sev; u.uSesK.value = sayac;
      if (renk) u.uRenk.value.lerp(renk, 1 - Math.pow(0.5, dt / 0.14));
      const kal = J.durum.kalite; uc.uO.value = ken; uc.uYan.value = kal ? 1 : 0.5; uk.uCan.value = can;
      P[1] = Math.min(ken, 0.35 + 0.65 * sol); P[3] = sol; P[2] = P[4] = sol * orta; /* ortada panel ya da model varken köşebentler çekilir */ for (let i = 1; i < 5; i++) A[i] = KAT[i].ac * (can * 0.45 + sev * 0.9);
      cg.setDrawRange(0, kal ? sol > 0.01 ? bolum[3] : bolum[0] : bolum[0]); cerceve.visible = kask && ken > 0.01; cizgi.visible = ken > 0.01;
    } };
  return api;
}
