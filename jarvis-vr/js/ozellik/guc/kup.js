// Talim küpleri: bütün güçlerin ortak nesnesi. Havada süzülür; çekilir, itilir, ikiye kesilir, füzeyle dağılır, şok dalgasıyla savrulur. Küpler ve kesik parçaları TEK çizim.
import * as THREE from 'three';
import { plakaMalzeme, levha, YOL, TON, birlestir, boya } from '../../zirh/plaka.js';
import { uzaklik } from '../fizik.js';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), kis = (x, a, b) => x < a ? a : x > b ? b : x;
export const KUP_COK = 6, KENAR = 0.17, R_KUP = 0.105; const PARCA = 12, TOP = KUP_COK + PARCA;

function kalip() { // altı pahlı plaka + koyu çekirdek; damarlar yüzde
  const h = KENAR / 2, g = KENAR * 0.9, L = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), y = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
  for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { n.set(...d); q.setFromUnitVectors(y, n); m.compose(new THREE.Vector3().copy(n).multiplyScalar(h - 0.012), q, s); const k = g * 0.3; L.push(levha({ yol: YOL.dik(g, g, 0.026), kal: 0.012, pah: 0.0045, ton: TON.govde, kenarTon: TON.acik, mat: m, damar: [[[-k, -k], [-k, k * 0.25], 0.0042], [[-k, k * 0.25], [-k * 0.3, k], 0.0042], [[k, k], [k, -k * 0.25], 0.0042], [[k, -k * 0.25], [k * 0.3, -k], 0.0042]] })); L.push(levha({ yol: YOL.dik(0.03, 0.03, 0.009), kal: 0.0135, pah: 0.002, ton: TON.koyu, kenarTon: TON.isik, mat: m })); }
  const c = new THREE.BoxGeometry(h * 1.84, h * 1.84, h * 1.84).toNonIndexed(), N = c.attributes.position.count, b = new THREE.BufferGeometry(); b.setAttribute('position', c.attributes.position); b.setAttribute('normal', c.attributes.normal); b.setAttribute('aTon', new THREE.Float32BufferAttribute(new Float32Array(N).fill(TON.koyu), 1)); b.setAttribute('aKemik', new THREE.Float32BufferAttribute(new Float32Array(N), 1)); L.push(b); return birlestir(L);
}
export function kuplerKur(J, O, yer, oda) {
  const K = kalip(), geo = new THREE.InstancedBufferGeometry(); for (const ad of ['position', 'normal', 'aTon']) geo.setAttribute(ad, K.attributes[ad]);
  const A = new THREE.InstancedInterleavedBuffer(new Float32Array(TOP * 16), 16, 1); A.setUsage(THREE.DynamicDrawUsage); ['iP', 'iQ', 'iD', 'iE'].forEach((ad, i) => geo.setAttribute(ad, new THREE.InterleavedBufferAttribute(A, 4, i * 4))); geo.instanceCount = 0;
  const M = plakaMalzeme(J, { side: THREE.DoubleSide, transparent: true, blending: THREE.NoBlending, ekTepe: 'yer = don(yer * iP.w) + iP.xyz; dik = don(dik); vD = iD; vE = iE;' }), deg = (s, a, b) => { if (!s.includes(a)) console.warn('[jarvis] küp: plaka gölgelendiricisi değişmiş:', a.slice(0, 40)); return s.replace(a, b); };
  M.vertexShader = deg(M.vertexShader, 'attribute float aTon;', 'attribute float aTon; attribute vec4 iP, iQ, iD, iE; varying vec4 vD, vE; vec3 don(vec3 v){ return v + 2.0 * cross(iQ.xyz, cross(iQ.xyz, v) + iQ.w * v); }');
  let f = deg(M.fragmentShader, 'uniform float uIsi, uGor, uZ;', 'varying vec4 vD, vE;\n#define uIsi vE.x\n#define uGor vE.y\n');
  // vD: kesme düzlemi; iç yüz kızgın kesit olarak düz boyanır (dolu cisim gibi durur). vE.z: kesiğin sıcaklığı, vE.w: seçili parlaması
  f = deg(f, 'void main(){', 'void main(){ float kes = vD.w - dot(vY, vD.xyz); if (kes < 0.0) discard;'); f = deg(f, 'if (er > uGor) discard;', 'if (er > uGor) discard; if (!gl_FrontFacing) { vec3 k = mix(uAmber * 0.5, uAmber * 1.05 + vec3(0.16), vE.z); gl_FragColor = vec4(mix(vec3(0.03, 0.05, 0.065), k, 0.25 + 0.75 * vE.z), 1.0); return; }');
  f = deg(f, 'gl_FragColor = vec4(c + uBuz * kn, 1.0); }', 'c += uBuz * vE.w * (0.10 + 0.9 * f) + uAmber * vE.z * smoothstep(0.02, 0.0, kes) * 1.1; gl_FragColor = vec4(c + uBuz * kn, 1.0); }'); M.fragmentShader = f;
  const mesh = new THREE.Mesh(geo, M); mesh.name = 'talim-kupleri'; mesh.frustumCulled = false; mesh.renderOrder = 62; mesh.userData.isinYok = true; mesh.visible = false; J.kok.dunya.add(mesh); const cikar = J.bus.on('tema:degisti', () => boya(M, J.tema));
  const yap = (i, parca) => ({ i, parca, var: false, p: V(), v: V(), q: Q(), w: V(), ev: V(), evVar: false, kes: [0, 0, 0, 1], gor: 0, sicak: 0, sec: 0, secH: 0, tut: false, bos: 0, yas: 0, faz: i * 1.7, gel: null, serbest: false, olcek: 1, r: R_KUP, az: 0, yuk: 0, uz: 1 });
  const L = Array.from({ length: KUP_COK }, (_, i) => yap(i, false)), P = Array.from({ length: PARCA }, (_, i) => yap(KUP_COK + i, true)); let sira = 0, duzen = null, istenen = 0, sonra = 0, uyanik = true;
  const a = V(), b = V(), q = Q(), n = V(), ters = Q();

  // yer seçimi: her gücün kendi uzaklığı. Önümüzdeki ±az yelpazede, birbirinin önüne gelmeden
  const DUZEN = { yakin: { uz: [0.64, 0.8], az: 0.66, yuk: [-0.36, -0.04] }, orta: { uz: [1.5, 2.3], az: 0.5, yuk: [-0.35, 0.12] }, uzak: { uz: [2.2, 3.1], az: 0.62, yuk: [-0.3, 0.3] }, alcak: { uz: [1.1, 2.2], az: 0.62, yuk: [-1.0, -0.55] }, karma: { uz: [0.95, 2.3], az: 0.62, yuk: [-0.45, 0.1] } };
  function yerSec(o) { const D = DUZEN[duzen] || DUZEN.orta; let en = -1; for (let i = 0; i < 40; i++) { const az = (Math.random() * 2 - 1) * D.az, y = D.yuk[0] + Math.random() * (D.yuk[1] - D.yuk[0]), u = D.uz[0] + Math.random() * (D.uz[1] - D.uz[0]); let d = 1; for (const x of L) if (x !== o && x.var) d = Math.min(d, Math.hypot((az - x.az) * 1.6, (y - x.yuk) / u)); if (d > en) { en = d; o.az = az; o.yuk = y; o.uz = u; } } yer.kutup(o.ev, o.az, o.yuk, o.uz); o.ev.y = Math.max(0.3, o.ev.y); }
  function dogur() { const o = L.find(x => !x.var); if (!o) return null; o.var = true; o.tut = false; o.evVar = true; yerSec(o); o.p.copy(o.ev); o.v.set(0, 0, 0); o.q.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5, 1).normalize(); o.w.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.7); o.gor = 0; o.sicak = o.sec = o.secH = 0; o.bos = 0; o.yas = 0; o.gel = null; o.serbest = false; o.olcek = 1; o.kes[0] = o.kes[1] = o.kes[2] = 0; o.kes[3] = 1; return o; }
  // düzlem: dünya yönü N, küpün merkezinden uz kadar ötede. İki yarı ayrılır
  function kes(o, N, uz, hiz, guc = 0.8) {
    ters.copy(o.q).invert(); n.copy(N).applyQuaternion(ters).normalize(); uz = kis(uz, -0.05, 0.05); for (const yon of [1, -1]) { const x = P[sira++ % PARCA]; x.var = true; x.yas = 0; x.gor = 1; x.sicak = 1; x.sec = x.secH = 0; x.olcek = o.olcek; x.p.copy(o.p); x.q.copy(o.q); x.kes[0] = n.x * yon; x.kes[1] = n.y * yon; x.kes[2] = n.z * yon; x.kes[3] = uz * yon; x.v.copy(o.v).multiplyScalar(0.3).addScaledVector(N, -yon * guc); if (hiz) x.v.addScaledVector(hiz, 0.16); x.w.copy(o.w).addScaledVector(a.crossVectors(N, hiz && hiz.lengthSq() > 0.01 ? hiz : J.bas.ileri).normalize(), yon * 3.2); }
    o.var = false; sonra = Math.max(sonra, 0.8);
  }
  const _n = V();
  function dagit(o, yon) { _n.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); const pq = b.copy(o.p); for (let i = 0; i < 2; i++) { kes(o, _n, (Math.random() - 0.5) * 0.07, null, 1.3 + Math.random() * 0.6); o.p.copy(pq); _n.set(_n.y, -_n.z, _n.x); } for (let i = 1; i <= 4; i++) { const x = P[(sira - i + PARCA * 2) % PARCA]; if (yon) x.v.addScaledVector(yon, 0.8); x.v.y += 0.35; } }

  return { L, P, mesh, say: () => { let k = 0; for (const o of L) if (o.var) k++; return k; }, dogur, kes, dagit,
    diz(d, adet) { const yeni = d !== duzen; duzen = d; istenen = Math.min(KUP_COK, adet); if (yeni) for (const o of L) if (o.var && !o.tut) { yerSec(o); } while (this.say() < istenen) { const o = dogur(); if (!o) break; o.gor = -0.12 * this.say(); } },
    get istenen() { return istenen; }, sil() { istenen = 0; for (const o of L) { if (o.var) { o.var = false; const x = P[sira++ % PARCA]; x.var = true; x.yas = 1.0; x.gor = Math.max(0, o.gor); x.sicak = 0; x.p.copy(o.p); x.q.copy(o.q); x.v.set(0, 0, 0); x.w.copy(o.w); x.kes[0] = x.kes[1] = x.kes[2] = 0; x.kes[3] = 1; x.olcek = o.olcek; x.sec = 0; } } }, hepsiYok() { istenen = 0; for (const o of L) o.var = false; for (const o of P) o.var = false; },
    yeniden(d = 0.8) { sonra = d; },
    // eve dönmesin: çekilip bırakılan küp bırakıldığı yerde kalır
    yerles(o) { o.ev.copy(o.p); o.evVar = false; o.bos = 0; },
    tick(dt) {
      if (this.say() < istenen) { sonra -= dt; if (sonra <= 0) { dogur(); sonra = 0.35; } } const D = A.array; let j = 0;
      for (const o of L) { if (!o.var) continue; o.gor = Math.min(1, o.gor + dt * 2.2); o.sec += (o.secH - o.sec) * O.yari(dt, 0.05); o.secH = 0; o.yas += dt;
        if (!o.tut) {
          const ser = o.v.lengthSq() > 0.02; if (o.serbest && !o.gel && !ser) { o.serbest = false; o.ev.copy(o.p); o.evVar = true; } if (!o.evVar && !ser) { o.evVar = true; o.ev.copy(o.p); } if (o.evVar && !o.serbest) { a.copy(o.ev); a.y += Math.sin(J.zaman * 1.1 + o.faz) * 0.012; o.v.addScaledVector(a.sub(o.p), dt * 7); }
          o.p.addScaledVector(o.v, dt); o.v.multiplyScalar(Math.pow(0.5, dt / (o.serbest ? 0.9 : 0.24))); const s = o.w.length(); if (s > 0.7) o.w.multiplyScalar(Math.pow(0.5, dt / 0.6));
          if (!o.gel) { a.copy(o.p).sub(J.bas.konum); o.bos = a.angleTo(J.bas.ileri) > 1.25 ? o.bos + dt : 0; if (o.bos > 9) { o.var = false; sonra = Math.max(sonra, 0.3); continue; } } // arkada kalan küp önümüzde yeniden doğar
          if (o.p.y < R_KUP) { o.p.y = R_KUP; if (o.v.y < 0) o.v.y *= -0.45; } for (const y of oda.yuzeyler) { const u = uzaklik(y, o.p.x, o.p.y, o.p.z); if (u.d < R_KUP && u.d > -0.3) { const h = o.v.x * u.x + o.v.y * u.y + o.v.z * u.z, g = R_KUP - u.d; o.p.x += u.x * g; o.p.y += u.y * g; o.p.z += u.z * g; if (h < 0) { o.v.x -= 1.5 * h * u.x; o.v.y -= 1.5 * h * u.y; o.v.z -= 1.5 * h * u.z; } } }
        }
        don(o, dt); yaz(D, j++, o); }
      for (const o of P) { if (!o.var) continue; o.yas += dt; if (o.yas > 1.55) { o.var = false; continue; } o.sicak = Math.max(0, o.sicak - dt * 0.9); o.v.y -= dt * 1.5; o.p.addScaledVector(o.v, dt); o.v.multiplyScalar(Math.pow(0.5, dt / 0.9)); if (o.p.y < 0.04) { o.p.y = 0.04; o.v.y *= -0.3; o.v.x *= 0.9; o.v.z *= 0.9; } o.gor = Math.min(o.gor, kis((1.5 - o.yas) / 0.5, 0, 1)); don(o, dt); yaz(D, j++, o); }
      geo.instanceCount = j; mesh.visible = j > 0; if (j) A.needsUpdate = true;
    },
    birak() { cikar(); mesh.removeFromParent(); geo.dispose(); K.dispose(); M.dispose(); } };
  function don(o, dt) { const s = o.w.length(); if (s > 1e-4) { q.setFromAxisAngle(a.copy(o.w).divideScalar(s), s * dt); o.q.premultiply(q).normalize(); } }
  function yaz(D, j, o) { const g = Math.max(0, o.gor), s = o.parca ? 1 : 1 - Math.pow(1 - g, 3); j *= 16; D[j] = o.p.x; D[j + 1] = o.p.y; D[j + 2] = o.p.z; D[j + 3] = o.olcek * (0.55 + 0.45 * s); D[j + 4] = o.q.x; D[j + 5] = o.q.y; D[j + 6] = o.q.z; D[j + 7] = o.q.w; D[j + 8] = o.kes[0]; D[j + 9] = o.kes[1]; D[j + 10] = o.kes[2]; D[j + 11] = o.kes[3]; D[j + 12] = 0.55 + 0.45 * o.sec; D[j + 13] = g >= 1 ? 1.01 : g; D[j + 14] = o.sicak; D[j + 15] = o.sec * 0.8; }
}
