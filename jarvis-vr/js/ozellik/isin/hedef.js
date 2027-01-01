// Hedefler: yavaşça gezen, süresi dolunca sönen nişanlar. Tek çizim çağrısı (çekirdek + iki halka birlikte).
import * as THREE from 'three';
import { KARISIM } from '../oyun/ortak.js';
export const HEDEF_COK = 6;
const kis = (x, a, b) => x < a ? a : x > b ? b : x;

export function hedeflerKur(J, O, yer, R) {
  // geometri: sekizyüzlü çekirdek (0), iç halka (1), kesik dış halka (2) → tür x olarak niteliğe yazılır
  const P = [], N = [], K = [], I = []; const ekle = (g, t) => { const n = P.length / 3, p = g.attributes.position, q = g.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(q.getX(i), q.getY(i), q.getZ(i)); K.push(t); } if (g.index) for (const i of g.index.array) I.push(i + n); else for (let i = 0; i < p.count; i++) I.push(i + n); g.dispose(); };
  ekle(new THREE.OctahedronGeometry(0.42, 0), 0); ekle(new THREE.TorusGeometry(0.66, 0.035, 8, 40), 1); for (let i = 0; i < 4; i++) ekle(new THREE.TorusGeometry(0.95, 0.045, 8, 14, 1.05).rotateZ(i * Math.PI / 2 + 0.26), 2);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I);
  const A = new THREE.InstancedInterleavedBuffer(new Float32Array(HEDEF_COK * 12), 12, 1); A.setUsage(THREE.DynamicDrawUsage); ['iP', 'iE', 'iR'].forEach((a, i) => g.setAttribute(a, new THREE.InterleavedBufferAttribute(A, 4, i * 4))); g.instanceCount = 0;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...KARISIM, depthTest: true, depthWrite: true, side: THREE.DoubleSide,
    vertexShader: /* glsl */`attribute float aK; attribute vec4 iP, iE, iR; varying vec3 vN, vW, vR; varying vec3 vE; varying float vK; varying vec3 vO;
      vec3 rz(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z); } vec3 ry(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s); }
      void main(){ vec3 p = position, n = normal; if (aK < .5) { p = ry(p, iE.x * 1.3); n = ry(n, iE.x * 1.3); } else if (aK < 1.5) { float a = .5 * sin(iE.x * .9); p = ry(p, a); n = ry(n, a); } else { p = rz(p * (1. + iE.z * .25), iE.x * .6); n = rz(n, iE.x * .6); }
        vec3 v = normalize(cameraPosition - iP.xyz), s = normalize(vec3(v.z, 0., -v.x)), u = cross(v, s); mat3 B = mat3(s, u, v); vN = B * n; vW = iP.xyz + B * p * iP.w; vR = iR.rgb; vE = iE.yzw; vK = aK; vO = position; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }`,
    fragmentShader: /* glsl */`uniform vec3 uBuz; varying vec3 vN, vW, vR, vE, vO; varying float vK; void main(){ vec3 n = normalize(vN), v = normalize(cameraPosition - vW); if (dot(n, v) < 0.) n = -n; float f = pow(1. - max(dot(n, v), 0.), 2.), i = .30 + .55 * max(dot(n, normalize(vec3(.3, .8, .5))), 0.);
        float yon = vK > 1.5 ? 1. : 0.; vec3 c = vK < .5 ? vR * (i + .25 + vE.y * .8) + f * .4 : mix(vR, vec3(.56, .91, 1.), .75) * (i * 1.15 + .25) + f * .3;
        if (vK > .5 && vK < 1.5) { float a = atan(vO.y, vO.x) / 6.2831853 + .5; if (a > vE.x) c *= .22; } // iç halka kalan süreyi gösterir
        gl_FragColor = vec4(c, 1.) * vE.z; }` })); m.name = 'hedefler'; m.frustumCulled = false; m.renderOrder = 62; m.userData.isinYok = true; J.kok.dunya.add(m);
  const L = Array.from({ length: HEDEF_COK }, (_, i) => ({ i, var: false, r: 0.11, p: new THREE.Vector3(), az: 0, yuk: 0, uz: 2, faz: 0, tur: 0, omur: 5, yas: 0, k: 0, ga: 0, gy: 0, h: 1, parla: 0 })), ust = new THREE.Vector3();
  let sonAz = 0;
  return { L, mesh: m, say: () => L.reduce((n, h) => n + (h.var ? 1 : 0), 0),
    // zorluk 0..1. Yalnız önümüzdeki ±32° içinde, göz hizası −0,4…+0,3 m, 1,5–2,3 m uzakta; öbür hedeflerin üstüne gelmez
    dogur(zorluk = 0, omur = 5) { const h = L.find(x => !x.var); if (!h) return null; h.tur = Math.random() < 0.18 + zorluk * 0.2 ? 1 : 0; let en = -1; for (let i = 0; i < 9; i++) { const az = (Math.random() * 2 - 1) * 0.54, y = -0.38 + Math.random() * 0.62; let d = Math.abs(az - sonAz); for (const o of L) if (o.var) d = Math.min(d, Math.hypot(az - o.az, (y - o.yuk) * 0.5)); if (d > en) { en = d; h.az = az; h.yuk = y; } } sonAz = h.az; h.uz = 1.55 + Math.random() * 0.7; h.r = h.tur ? 0.075 : 0.115; h.omur = h.tur ? omur * 0.72 : omur; h.yas = 0; h.k = 0; h.parla = 0; h.faz = Math.random() * 6.28; h.ga = (0.05 + zorluk * 0.13) * (h.tur ? 1.5 : 1); h.gy = 0.03 + zorluk * 0.09; h.h = (0.8 + zorluk * 0.7) * (h.tur ? 1.3 : 1); h.var = true; return h; },
    sil() { for (const h of L) h.var = false; },
    tick(dt, suren, kacti) { let n = 0; const D = A.array; for (const h of L) { if (!h.var) continue; if (suren) h.yas += dt; h.k = Math.min(1, h.k + dt * 4); h.parla = Math.max(0, h.parla - dt * 3); if (h.omur < 90 && h.yas > h.omur) { h.var = false; kacti?.(h); continue; }
        yer.kutup(ust, h.az + Math.sin(J.zaman * h.h + h.faz) * h.ga, h.yuk + Math.sin(J.zaman * h.h * 1.37 + h.faz * 2) * h.gy, h.uz); h.p.copy(ust); const son = h.omur < 90 ? kis((h.omur - h.yas) / 0.35, 0, 1) : 1, j = n++ * 12, c = h.tur ? R.buz : R.amber, s = 1 - Math.pow(1 - h.k, 3); D[j] = ust.x; D[j + 1] = ust.y; D[j + 2] = ust.z; D[j + 3] = h.r * (0.25 + 0.75 * s) * (0.6 + 0.4 * son); D[j + 4] = J.zaman + h.faz; D[j + 5] = h.omur < 90 ? 1 - h.yas / h.omur : 1.1; D[j + 6] = h.parla; D[j + 7] = s * son; D[j + 8] = c[0]; D[j + 9] = c[1]; D[j + 10] = c[2]; }
      g.instanceCount = n; m.visible = n > 0; if (n) A.needsUpdate = true; },
    birak() { m.removeFromParent(); g.dispose(); m.material.dispose(); } };
}
