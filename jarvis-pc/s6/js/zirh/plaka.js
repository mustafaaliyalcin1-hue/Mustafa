// Zırh plakaları: eldiven, gövde ve kask aynı malzemeyi ve aynı plaka kalıbını kullanır. Kendi tasarımımız: koyu grafit gövde, buz mavisi ışık damarı, az amber.
// Işık uydurulur (gerçek ışık kaynağı yok): üstte geniş yumuşak pencere, yanda ince şerit, kenarda tema renginde kenar ışığı. Opaktır, gerçek eli/bedeni örter.
import * as THREE from 'three';
import { mergeGeometries } from './birlestir.js';
const srgb = h => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace);
export const TON = { govde: 0, acik: 1, koyu: 2, isik: 3, amber: 4 }; // plakanın yüz tonu; isik ve amber kendiliğinden parlar

// kemik > 0: köşeler aKemik sırasındaki matrise bağlıdır (uniform mat4 uKemik[n]); 0: sıradan nesne matrisi. Bütün el tek çizimdir.
// uniforms: uIsi 0..1 damar parlaklığı, uGor 0..1 (1'in altında plaka kenardan içe ışıkla erir), uTon plaka boyası (vec3 çarpan)
export function plakaMalzeme(J, { kemik = 0, ekTepe = '', ekUniform = {}, ...o } = {}) {
  const u = { uIsi: { value: 0.6 }, uGor: { value: 1 }, uTon: { value: new THREE.Vector3(1, 1, 1) }, uBuz: { value: srgb(J.tema.buz) }, uAna: { value: srgb(J.tema.ana) }, uAmber: { value: srgb(J.tema.amber) }, uZ: { value: 0 }, ...(kemik ? { uKemik: { value: Array.from({ length: kemik }, () => new THREE.Matrix4()) } } : {}), ...ekUniform };
  const m = new THREE.ShaderMaterial({ uniforms: u, toneMapped: false, ...o,
    vertexShader: `attribute float aTon; ${kemik ? `attribute float aKemik; uniform mat4 uKemik[${kemik}];` : ''} varying vec3 vN, vG, vY; varying float vTon; ${o.tepeBas || ''}
      void main(){ vec3 yer = position, dik = normal; vTon = aTon; vY = position; ${ekTepe}
        ${kemik ? 'mat4 M = viewMatrix * uKemik[int(aKemik + 0.5)];' : 'mat4 M = modelViewMatrix;'}
        vec4 p = M * vec4(yer, 1.0); vG = -p.xyz; vN = mat3(M) * dik; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform float uIsi, uGor, uZ; uniform vec3 uBuz, uAna, uAmber, uTon; varying vec3 vN, vG, vY; varying float vTon;
      float h31(vec3 p){ p = fract(p * vec3(127.1, 311.7, 74.7)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
      void main(){
        vec3 n = normalize(vN), g = normalize(vG); if (!gl_FrontFacing) n = -n; vec3 r = reflect(-g, n);
        float er = uGor < 0.999 ? h31(floor(vY * 420.0)) : 0.0; if (er > uGor) discard;
        if (vTon > 2.5) { vec3 c = vTon > 3.5 ? uAmber : mix(uAna, uBuz, 0.6); float y = 0.55 + 0.45 * dot(n, g); gl_FragColor = vec4(mix(c * 0.16, c * (0.75 + 0.35 * y) + 0.25 * uIsi, uIsi), 1.0); return; }
        vec3 taban = (vTon > 1.5 ? vec3(0.030, 0.036, 0.044) : vTon > 0.5 ? vec3(0.34, 0.39, 0.43) : vec3(0.105, 0.125, 0.145)) * uTon;
        float ust = smoothstep(0.1, 0.95, r.y) * (1.0 - smoothstep(0.55, 0.9, abs(r.x))), serit = smoothstep(0.045, 0.0, abs(r.x - 0.62)) * smoothstep(-0.5, 0.5, r.y);
        float dif = 0.30 + 0.55 * max(0.0, dot(n, normalize(vec3(-0.25, 0.9, 0.45)))) + 0.15 * max(0.0, n.z), f = pow(1.0 - max(0.0, dot(n, g)), 4.0);
        vec3 c = taban * dif * 1.9 + (vec3(0.55, 0.62, 0.68) * ust * 0.34 + vec3(0.8, 0.9, 1.0) * serit * 0.5) * (vTon > 1.5 ? 0.35 : 1.0) + uAna * f * (0.35 + 0.4 * uIsi);
        float kn = uGor < 0.999 ? smoothstep(0.16, 0.0, uGor - er) : 0.0; gl_FragColor = vec4(c + uBuz * kn, 1.0); }` });
  return m;
}
export const boya = (m, tema) => { m.uniforms.uBuz.value.copy(srgb(tema.buz)); m.uniforms.uAna.value.copy(srgb(tema.ana)); m.uniforms.uAmber.value.copy(srgb(tema.amber)); };

// Pahlı plaka. yol: dışbükey çokgen [[x, z]…] (metre, saat yönünün tersi), kal kalınlık, pah üst kenar payı, buk > 0: x ekseni boyunca bu yarıçapla bükülür (parmağı, kolu sarar).
// +y dış yüz. ton: gövde tonu, kenarTon: pahın tonu. damar: [[x0,z0],[x1,z1],genişlik] dizisi — yüzde parlayan ışık damarları.
export function levha({ yol, kal = 0.002, pah = 0.0015, buk = 0, ton = TON.govde, kenarTon = TON.acik, damar = [], damarTon = TON.isik, kemik = 0, mat = null }) {
  const P = [], N = [], T = [], a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
  const mx = yol.reduce((t, p) => t + p[0], 0) / yol.length, mz = yol.reduce((t, p) => t + p[1], 0) / yol.length;
  const ic = yol.map(([x, z]) => { const l = Math.hypot(x - mx, z - mz) || 1, k = Math.max(0, 1 - pah * 1.3 / l); return [mx + (x - mx) * k, mz + (z - mz) * k]; });
  const don = (x, y, z) => { if (!buk) return [x, y, z]; const t = x / buk, R = buk + y; return [Math.sin(t) * R, Math.cos(t) * R - buk, z]; };
  function ucgen(p, q, r, ton) { const A = don(...p), B = don(...q), C = don(...r); a.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]); b.set(C[0] - A[0], C[1] - A[1], C[2] - A[2]); n.crossVectors(a, b); if (n.lengthSq() < 1e-18) return; n.normalize(); P.push(...A, ...B, ...C); for (let i = 0; i < 3; i++) { N.push(n.x, n.y, n.z); T.push(ton); } }
  // bükülen yüz x boyunca dilimlenir: çokgeni kırp, yelpaze ör
  function yuz(L, y, ton, ters) { const x0 = Math.min(...L.map(p => p[0])), x1 = Math.max(...L.map(p => p[0])), D = buk ? Math.max(1, Math.ceil((x1 - x0) / (buk * 0.32))) : 1;
    for (let i = 0; i < D; i++) { let S = L; if (D > 1) { S = kirp(S, x0 + (x1 - x0) * i / D, 1); S = kirp(S, x0 + (x1 - x0) * (i + 1) / D, -1); } for (let k = 1; k < S.length - 1; k++) { const p = [S[0][0], y, S[0][1]], q = [S[k][0], y, S[k][1]], r = [S[k + 1][0], y, S[k + 1][1]]; ters ? ucgen(p, q, r, ton) : ucgen(p, r, q, ton); } } }
  const yan = (A, B, y0, y1, ton) => { for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length, D = buk ? Math.max(1, Math.ceil(Math.abs(A[j][0] - A[i][0]) / (buk * 0.32))) : 1; for (let d = 0; d < D; d++) { const L = (K, t) => [K[i][0] + (K[j][0] - K[i][0]) * t, K[i][1] + (K[j][1] - K[i][1]) * t], p = L(A, d / D), q = L(A, (d + 1) / D), r = L(B, (d + 1) / D), s = L(B, d / D); ucgen([p[0], y0, p[1]], [r[0], y1, r[1]], [q[0], y0, q[1]], ton); ucgen([p[0], y0, p[1]], [s[0], y1, s[1]], [r[0], y1, r[1]], ton); } } };
  const alan = yol.reduce((t, p, i) => { const q = yol[(i + 1) % yol.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0); if (alan < 0) { yol = [...yol].reverse(); ic.reverse(); }
  yuz(ic, kal, ton, false); yan(yol, yol, 0, Math.max(0, kal - pah), TON.koyu); yan(yol, ic, Math.max(0, kal - pah), kal, kenarTon); yuz(yol, 0, TON.koyu, true);
  for (const [[x0, z0], [x1, z1], g = 0.001] of damar) { const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1, ox = -dz / l * g / 2, oz = dx / l * g / 2; yuz([[x0 + ox, z0 + oz], [x0 - ox, z0 - oz], [x1 - ox, z1 - oz], [x1 + ox, z1 + oz]].sort((p, q) => Math.atan2(p[1] - (z0 + z1) / 2, p[0] - (x0 + x1) / 2) - Math.atan2(q[1] - (z0 + z1) / 2, q[0] - (x0 + x1) / 2)), kal + 0.0003, damarTon, false); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('aTon', new THREE.Float32BufferAttribute(T, 1)); geo.setAttribute('aKemik', new THREE.Float32BufferAttribute(new Float32Array(T.length).fill(kemik), 1)); if (mat) geo.applyMatrix4(mat); return geo;
}
function kirp(L, x, yon) { const C = []; for (let i = 0; i < L.length; i++) { const p = L[i], q = L[(i + 1) % L.length], a = (p[0] - x) * yon >= -1e-9, b = (q[0] - x) * yon >= -1e-9; if (a) C.push(p); if (a !== b) { const t = (x - p[0]) / (q[0] - p[0]); C.push([x, p[1] + (q[1] - p[1]) * t]); } } return C; }
// dikdörtgen/altıgen gibi sık kullanılan yollar
export const YOL = { dik: (g, u, k = 0) => k ? [[-g / 2 + k, -u / 2], [g / 2 - k, -u / 2], [g / 2, -u / 2 + k], [g / 2, u / 2 - k], [g / 2 - k, u / 2], [-g / 2 + k, u / 2], [-g / 2, u / 2 - k], [-g / 2, -u / 2 + k]] : [[-g / 2, -u / 2], [g / 2, -u / 2], [g / 2, u / 2], [-g / 2, u / 2]], yamuk: (g0, g1, u) => [[-g0 / 2, -u / 2], [g0 / 2, -u / 2], [g1 / 2, u / 2], [-g1 / 2, u / 2]] };
export const birlestir = L => mergeGeometries(L);
