// Dronun ve köpeğin ortak kalıbı: plaka üslubunda kabuklar (../../zirh/plaka.js), konuşan göz ekranı ve tek çağrılık ışık/gölge havuzu.
// Her yoldaş tek çizimdir: bütün parçalar tek örgüde, her parça kendi kemiğine bağlı. Üçgen çizmeyen görünmez "vekil" kutular yalnız ışınla seçmek içindir.
import * as THREE from 'three';
import { plakaMalzeme, levha, YOL, TON, birlestir, boya } from '../../zirh/plaka.js';
import { KARISIM } from '../oyun/ortak.js';
export { levha, YOL, TON, birlestir, boya };
export const GOZ = 5; // göz ekranının tonu
const ham = h => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace);
export const mat4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s));

// Göz ekranı: siyah cam, üstünde parlayan iki (ya da tek) göz. uGoz: x açıklık, y gülümseme, z şaşkınlık (büyür), w sol gözü kırp. uBak: bakış kayması
export function yoldasMalzeme(J, { kemik, goz = [0, 0, 0.02], tek = false }) {
  const m = plakaMalzeme(J, { kemik, ekUniform: { uGoz: { value: new THREE.Vector4(1, 0, 0, 1) }, uBak: { value: new THREE.Vector2() }, uGozM: { value: new THREE.Vector3(...goz) }, uSicak: { value: 0 }, uDus: { value: 0 }, uT: { value: 0 } } });
  const A = 'if (vTon > 2.5) {'; if (!m.fragmentShader.includes(A)) console.warn('[jarvis] yoldaş: plaka gölgelendiricisi değişmiş');
  m.fragmentShader = m.fragmentShader.replace('void main(){', `uniform vec4 uGoz; uniform vec2 uBak; uniform vec3 uGozM; uniform float uSicak, uDus, uT;
      float kut(vec2 q, vec2 b, float r){ vec2 d = abs(q) - b + r; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r; }
      void main(){`).replace(A, `if (vTon > 4.5) {
          vec2 p = (vY.xy - uGozM.xy) / uGozM.z - uBak; vec3 c = mix(mix(uAna, uBuz, 0.7), uAmber, uSicak); float ac = uGoz.x${tek ? '' : ' * (p.x > 0.0 ? uGoz.w : 1.0)'}; vec2 q = ${tek ? 'p' : 'vec2(abs(p.x) - 1.0, p.y)'}; float b = 1.0 + 0.28 * uGoz.z;
          ${tek ? 'float d = max(length(q) - 0.62 * b, abs(q.y) - 0.64 * b * max(ac, 0.07)); float ir = abs(length(q) - 0.30 * b) - 0.05; if (uDus > 0.5) { float a = atan(q.y, q.x) - uT * 5.0; d = max(abs(length(q) - 0.48) - 0.10, 0.25 - 0.5 * (1.0 + cos(a))); } else if (ac > 0.4) d = max(d, -ir);'
    : 'float d = kut(q, vec2(0.40, max(0.58 * ac, 0.07)) * b, min(0.34, max(0.56 * ac, 0.06)));'}
          vec2 g2 = q + vec2(0.0, 0.34); float gul = max(abs(length(g2) - 0.52) - 0.13, 0.12 - g2.y); d = mix(d, gul, step(0.5, uGoz.y));
          float aa = fwidth(d) * 1.2 + 0.002, k = smoothstep(aa, -aa, d); float cizgi = 0.90 + 0.10 * sin(vY.y * 5200.0); vec3 cam = vec3(0.012, 0.020, 0.028) + uAna * 0.06 * pow(1.0 - max(0.0, dot(n, g)), 3.0) + vec3(0.5, 0.6, 0.7) * smoothstep(0.55, 0.9, r.y) * 0.10;
          if (er > uGor) discard; gl_FragColor = vec4(mix(cam + c * 0.34 * exp(-max(d, 0.0) * 5.0), c * cizgi * 1.05 + 0.18, k) + uBuz * (uGor < 0.999 ? smoothstep(0.16, 0.0, uGor - er) : 0.0), 1.0); return; }
        ${A}`);
  return m;
}

// ---------------------------------------------------------------- kalıp
// halkalar: [{z, n:[[x,y]…]}] aynı sayıda köşe; aralarını düz yüzlerle örer, uçları kapar. ton: sayı ya da (kenar, kat) → ton
export function kabuk(halkalar, { ton = TON.govde, kemik = 0, mat = null, uc = [TON.koyu, TON.koyu] } = {}) {
  const P = [], N = [], T = [], a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3(), o = new THREE.Vector3(), orta = new THREE.Vector3(), say = halkalar.length; let top = 0;
  for (const h of halkalar) for (const [x, y] of h.n) { orta.x += x; orta.y += y; orta.z += h.z; top++; } orta.multiplyScalar(1 / top);
  const uc3 = (p, q, r, t) => { a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); b.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]); n.crossVectors(a, b); if (n.lengthSq() < 1e-16) return; n.normalize(); o.set((p[0] + q[0] + r[0]) / 3, (p[1] + q[1] + r[1]) / 3, (p[2] + q[2] + r[2]) / 3).sub(orta); const t2 = n.dot(o) < 0; if (t2) n.negate(); P.push(...p, ...(t2 ? r : q), ...(t2 ? q : r)); for (let i = 0; i < 3; i++) { N.push(n.x, n.y, n.z); T.push(t); } };
  for (let k = 0; k < say - 1; k++) { const A = halkalar[k], B = halkalar[k + 1], K = A.n.length; for (let i = 0; i < K; i++) { const j = (i + 1) % K, t = typeof ton === 'function' ? ton(i, k) : ton, p = [...A.n[i], A.z], q = [...A.n[j], A.z], r = [...B.n[j], B.z], s = [...B.n[i], B.z]; uc3(p, q, r, t); uc3(p, r, s, t); } }
  for (const [h, t] of [[halkalar[0], uc[0]], [halkalar[say - 1], uc[1]]]) { if (t === null) continue; for (let i = 1; i < h.n.length - 1; i++) uc3([...h.n[0], h.z], [...h.n[i], h.z], [...h.n[i + 1], h.z], t); }
  return paket(P, N, T, kemik, mat);
}
function paket(P, N, T, kemik, mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aTon', new THREE.Float32BufferAttribute(T, 1)); g.setAttribute('aKemik', new THREE.Float32BufferAttribute(new Float32Array(T.length).fill(kemik), 1)); if (mat) g.applyMatrix4(mat); return g; }
// pahlı dikdörtgen kesit (sekizgen): g genişlik, y yükseklik, p pah, (x0,y0) merkez, ust: üst kenarın genişlik çarpanı
export const kesit = (g, y, p = 0.25, x0 = 0, y0 = 0, ust = 1) => { const a = g / 2, b = y / 2, q = Math.min(g, y) * p; return [[a - q, -b], [a, -b + q], [a * ust, b - q], [a * ust - q, b], [-a * ust + q, b], [-a * ust, b - q], [-a, -b + q], [-a + q, -b]].map(([X, Y]) => [X + x0, Y + y0]); };
export const daire = (r, n = 12, x0 = 0, y0 = 0) => Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * 6.283185; return [x0 + Math.cos(a) * r, y0 + Math.sin(a) * r]; });
// kısa silindir (eksen z), yüzünde ışıklı halka olabilir
export const mil = (r, boy, o = {}) => kabuk([{ z: -boy / 2, n: daire(r, o.n || 12) }, { z: boy / 2, n: daire(r, o.n || 12) }], { ton: o.ton ?? TON.koyu, uc: o.uc || [TON.koyu, TON.koyu], kemik: o.kemik || 0, mat: o.mat });
// halka biçimli boru (dron kanadının çemberi): R yarıçap, kesit g×y; eksen y
export function cemberKabuk(R, g, y, { n = 20, ton = TON.govde, ustTon = TON.acik, kemik = 0, mat = null } = {}) {
  const P = [], N = [], T = [], K = [[R - g / 2, -y / 2], [R + g / 2, -y / 2 + y * 0.2], [R + g / 2, y / 2 - y * 0.2], [R - g / 2, y / 2]], a = new THREE.Vector3(), b = new THREE.Vector3(), m = new THREE.Vector3();
  const nk = (i, k) => { const t = i / n * 6.283185; return [Math.cos(t) * K[k][0], K[k][1], Math.sin(t) * K[k][0]]; };
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4, p = nk(i, k), q = nk(i, k2), r = nk(i + 1, k2), s = nk(i + 1, k); for (const [A, B, C] of [[p, q, r], [p, r, s]]) { a.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]); b.set(C[0] - A[0], C[1] - A[1], C[2] - A[2]); m.crossVectors(a, b).normalize(); P.push(...A, ...B, ...C); for (let z = 0; z < 3; z++) { N.push(m.x, m.y, m.z); T.push(k === 2 ? ustTon : k === 1 ? ton : TON.koyu); } } }
  return paket(P, N, T, kemik, mat);
}
// göz ekranı: bakış yönü +z olan düz pah köşeli levha
export const ekran = (g, y, { kemik = 0, p = 0.3, x0 = 0, y0 = 0, z = 0 } = {}) => { const L = kesit(g, y, p, x0, y0), P = [], N = [], T = []; for (let i = 1; i < 7; i++) { P.push(...L[0], z, ...L[i], z, ...L[i + 1], z); for (let k = 0; k < 3; k++) { N.push(0, 0, 1); T.push(GOZ); } } const G = paket(P, N, T, kemik, null); return G; }; // göz çizimi yerel x,y okur: döndürmek gerekiyorsa kemiği döndür

// ---------------------------------------------------------------- ışık/gölge havuzu: gölge, yerde halka, hale, dönen pervane, ışın. Hepsi TEK çizim.
const gizli = new THREE.MeshBasicMaterial({ visible: false });
export const vekil = (g, y, u) => { const m = new THREE.Mesh(new THREE.BoxGeometry(g, y, u), gizli); m.name = 'yoldas-vekil'; m.frustumCulled = false; return m; };
export function isikKur(J, n = 64) {
  const k = new THREE.BufferGeometry(); k.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); k.setIndex([0, 1, 2, 0, 2, 3]);
  const g = new THREE.InstancedBufferGeometry(); g.index = k.index; g.setAttribute('position', k.attributes.position); const D = new Float32Array(n * 16), b = new THREE.InstancedInterleavedBuffer(D, 16, 1); b.setUsage(THREE.DynamicDrawUsage); ['iP', 'iQ', 'iR', 'iE'].forEach((a, i) => g.setAttribute(a, new THREE.InterleavedBufferAttribute(b, 4, i * 4))); g.instanceCount = 0;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...KARISIM, depthTest: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 iP, iQ, iR, iE; varying vec2 vU; varying vec4 vR, vE; void main(){ vU = position.xy; vR = iR; vE = iE; vec4 p;
      if (iE.x < 0.5) p = viewMatrix * vec4(iP.xyz + vec3(position.x, 0.0, position.y) * iP.w, 1.0);                                  // yerde
      else if (iE.x < 1.5) { p = viewMatrix * vec4(iP.xyz, 1.0); p.xy += position.xy * iP.w; }                                        // göze dönük
      else if (iE.x < 2.5) { vec3 h = normalize(iQ.xyz), u = normalize(abs(h.y) > 0.9 ? cross(h, vec3(0.0, 0.0, 1.0)) : cross(h, vec3(0.0, 1.0, 0.0))), v = cross(h, u); p = viewMatrix * vec4(iP.xyz + (u * position.x + v * position.y) * iP.w, 1.0); } // verilen düzlemde
      else { vec3 A = (viewMatrix * vec4(iP.xyz, 1.0)).xyz, B = (viewMatrix * vec4(iQ.xyz, 1.0)).xyz; float t = position.y * 0.5 + 0.5; vec3 P = mix(A, B, t), y = cross(B - A, P); y *= 1.0 / max(length(y), 1e-7); p = vec4(P + y * position.x * mix(iP.w, iQ.w, t), 1.0); vU.y = t; } // iki nokta arası
      gl_Position = projectionMatrix * p; }`,
    fragmentShader: `varying vec2 vU; varying vec4 vR, vE; void main(){ vec3 c = vR.rgb; float a = vR.a, r = length(vU), al, k;
      if (vE.x < 0.5) { if (r > 1.0) discard; float w = fwidth(r), g = smoothstep(1.0, 0.05, r), h = vE.z * (1.0 - smoothstep(w * 0.5, w * 1.6, abs(r - vE.y) - 0.008)); gl_FragColor = vec4(c * h * a, max(g * g * 0.55 * a * (1.0 - step(0.99, vE.w)), h * 0.5 * a)); }
      else if (vE.x < 1.5) { if (r > 1.0) discard; k = 1.0 - r; k *= k; float s = vE.y > 0.0 ? 1.0 - smoothstep(0.06, 0.10, abs(r - 0.8)) : 0.0; gl_FragColor = vec4(c * (k + s) * a, (k * 0.35 + s * 0.4) * a); }
      else if (vE.x < 2.5) { if (r > 1.0) discard; float f = atan(vU.y, vU.x), y = pow(0.5 + 0.5 * cos(f * 3.0 - vE.y), mix(18.0, 1.0, vE.z)); k = smoothstep(0.12, 0.2, r) * smoothstep(1.0, 0.93, r) * y * mix(1.0, 0.42, vE.z); float u = (1.0 - smoothstep(0.0, 0.05, abs(r - 0.94))) * vE.z * 0.7; gl_FragColor = vec4(c * (k * 0.4 + u) * a, k * 0.5 * a + u * 0.25 * a); }
      else { k = 1.0 - abs(vU.x); k = k * k * mix(1.0, vE.y, vU.y); gl_FragColor = vec4(c * k * a, k * vE.z * a); }
      if (gl_FragColor.a + gl_FragColor.r + gl_FragColor.g + gl_FragColor.b < 0.006) discard; }` })); m.name = 'yoldas-isik'; m.frustumCulled = false; m.renderOrder = 45; m.visible = false; m.userData.isinYok = true; J.kok.dunya.add(m);
  let i = 0; const yaz = (x, y, z, w, qx, qy, qz, qw, c, al, tur, a = 0, b2 = 0, d = 0) => { if (i >= n || al < 0.004) return; const j = i++ * 16; D[j] = x; D[j + 1] = y; D[j + 2] = z; D[j + 3] = w; D[j + 4] = qx; D[j + 5] = qy; D[j + 6] = qz; D[j + 7] = qw; D[j + 8] = c[0]; D[j + 9] = c[1]; D[j + 10] = c[2]; D[j + 11] = al; D[j + 12] = tur; D[j + 13] = a; D[j + 14] = b2; D[j + 15] = d; };
  return { mesh: m, basla() { i = 0; }, bitir() { g.instanceCount = i; m.visible = i > 0; if (i) b.needsUpdate = true; },
    golge(x, y, z, r, al, c, halka = 0, halkaR = 0.8) { yaz(x, y + 0.004, z, r, 0, 1, 0, 0, c, al, 0, halkaR, halka); }, // yerdeki gölge + isteğe bağlı halka
    halka(x, y, z, r, c, al) { yaz(x, y + 0.005, z, r, 0, 1, 0, 0, c, al, 0, 0.9, 1, 1); },
    hale(x, y, z, r, c, al, cizgi = 0) { yaz(x, y, z, r, 0, 0, 0, 0, c, al, 1, cizgi); },
    pervane(p, nn, r, c, al, aci, hizli) { yaz(p.x, p.y, p.z, r, nn.x, nn.y, nn.z, 0, c, al, 2, aci, hizli); },
    isin(a, b3, w0, w1, c, al, uc = 0, koyu = 0.2) { yaz(a.x, a.y, a.z, w0, b3.x, b3.y, b3.z, w1, c, al, 3, uc, koyu); },
    birak() { m.removeFromParent(); g.dispose(); k.dispose(); m.material.dispose(); } };
}
