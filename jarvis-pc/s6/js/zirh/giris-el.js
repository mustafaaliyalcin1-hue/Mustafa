// Yalnız bilgisayar: girişte başın ve ellerin yerine geçen kısa gösteri. Gözlükte Mali kendi eline ve bedenine bakar; burada bakışı ve iki eli bu çizelge yürütür.
// Saat: girişten itibaren sn (acilis.js'teki zt). Kamerada gerçek el görünüyorsa o el kullanılır, buradaki çekilir.
import * as THREE from 'three';
import { BOY } from './eldiven-kalip.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), yum = x => x * x * x * (x * (x * 6 - 15) + 10);
const P = p => ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'].map(b => p + '-finger-' + b);
const NO = Object.fromEntries(['wrist', 'thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip', ...P('index'), ...P('middle'), ...P('ring'), ...P('pinky')].map((a, i) => [a, i]));
// el çerçevesi (mm): [başparmak yönü, sırt, parmak yönü]; tarak kökü ve parmak kökü
const KOK = [[[15, 1, 30], [25, 3, 92]], [[4, 2, 30], [4, 4, 95]], [[-7, 1, 30], [-15, 2, 89]], [[-17, -1, 28], [-32, -2, 79]]];
// bakış: [an, eğim (rad), görüş açısına eklenen derece]. Ekranın görüşü gözlükten dar: kendi bedenine ve kapanan kaska bakarken genişler, kask kilitlenince daralır
const BAKIS = [[0, -0.8, 0], [0.85, -0.8, 0], [1.6, -0.46, 0], [2.9, -0.46, 0], [3.8, -1.2, 34], [5.5, -1.2, 36], [6.25, -0.34, 30], [6.7, -0.1, 34], [7.3, 0, 36], [8.1, 0, 36], [8.68, 0, 0], [99, 0, 0]];
// eller: [an, yana, yukarı, ileri (m, göze göre), parmak yönü [yana, yukarı, ileri], sırt yönü, kıvrım]
const ELLER = [
  [0.3, 0.22, -0.72, 0.40, [0.0, 0.3, 1], [0.1, 1, -0.3], 0.25], [1.5, 0.155, -0.30, 0.46, [-0.06, 0.62, 0.8], [0.14, 0.8, -0.6], 0.12], [3.0, 0.155, -0.29, 0.46, [-0.06, 0.66, 0.78], [0.16, 0.78, -0.62], 0.08],
  [3.9, 0.36, -0.52, 0.36, [0.25, 0.1, 1], [0.35, 1, -0.1], 0.15], [5.0, 0.37, -0.50, 0.37, [0.25, 0.1, 1], [0.35, 1, -0.1], 0.2], [5.9, 0.17, -0.25, 0.44, [-0.1, 0.72, 0.7], [0.2, 0.7, -0.7], 0.3], [6.25, 0.165, -0.235, 0.43, [-0.1, 0.76, 0.66], [0.2, 0.66, -0.74], 1], [7.1, 0.17, -0.25, 0.43, [-0.1, 0.72, 0.7], [0.2, 0.7, -0.7], 1], [8.2, 0.25, -0.75, 0.36, [0, 0.2, 1], [0.1, 1, -0.2], 0.4]];
const SON = ELLER.at(-1)[0];
const bul = (L, t) => { let i = 0; while (i < L.length - 1 && t >= L[i + 1][0]) i++; const a = L[i], b = L[Math.min(i + 1, L.length - 1)]; return [a, b, a === b ? 0 : yum(Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))))]; };

export function girisEl(J) {
  const eller = {}; for (const ad of ['sol', 'sag']) eller[ad] = { ad, yan: ad === 'sol' ? -1 : 1, j: Array.from({ length: 25 }, () => V()), h: V(), once: V(), nokta: V(), var: false, gercek: null };
  const f = V(), y = V(), s = V(), w = V(), d = V(), kar = (a, b, k) => a + (b - a) * k; let T = -1, sars = 0, sarsH = 0;
  const X = Object.fromEntries(['sol', 'sag'].map(ad => [ad, { kaynak: () => 'el', var: () => true, eklem: (_, isim) => eller[ad].j[NO[isim]] || null, avuc: () => eller[ad], hiz: () => eller[ad].h, olcek: () => 1 }]));
  function poz(E, t, dt) {
    const [A, B, k] = bul(ELLER, t), sal = Math.sin(t * 1.7 + E.yan) * 0.004; E.once.copy(E.j[0]);
    f.set(kar(A[4][0], B[4][0], k) * E.yan, kar(A[4][1], B[4][1], k), -kar(A[4][2], B[4][2], k)).normalize(); y.set(kar(A[5][0], B[5][0], k) * E.yan, kar(A[5][1], B[5][1], k), -kar(A[5][2], B[5][2], k)); y.addScaledVector(f, -y.dot(f)).normalize();
    s.crossVectors(f, y).multiplyScalar(-E.yan); // başparmak yönü: sağ elde sola, sol elde sağa
    w.set(kar(A[1], B[1], k) * E.yan, kar(A[2], B[2], k) + sal, -kar(A[3], B[3], k)).add(J.bas.konum); E.j[0].copy(w);
    const koy = (o, [a, b, c]) => o.copy(w).addScaledVector(s, a / 1000).addScaledVector(y, b / 1000).addScaledVector(f, c / 1000), kv = kar(A[6], B[6], k);
    for (let p = 0; p < 4; p++) { const n = 5 + p * 5, [m, kk] = KOK[p]; koy(E.j[n], m); koy(E.j[n + 1], kk);
      const dal = t > 3.9 && t < 5.2 ? 0.35 * Math.max(0, Math.sin((t - 3.9) * 5 - p * 0.55)) : 0, c = Math.min(1, kv + dal + 0.03 * p); let a = 0.1 + 1.42 * c; // parmaklar sırayla kıpırdar
      for (let i = 0; i < 3; i++) { if (i) a += i === 1 ? 0.15 + 1.6 * c : 0.1 + 0.95 * c; const yay = (1.5 - p) * 0.07 * (1 - c); d.copy(f).multiplyScalar(Math.cos(a)).addScaledVector(y, -Math.sin(a)).addScaledVector(s, yay).normalize(); E.j[n + 2 + i].copy(E.j[n + 1 + i]).addScaledVector(d, BOY[p + 1][i] / 1000); } }
    koy(E.j[1], [24, -9, 26]); for (let i = 0; i < 3; i++) { const c = kv * (0.35 + 0.5 * i); d.copy(s).multiplyScalar(0.62 - 1.05 * c).addScaledVector(y, -0.16 - 0.55 * c).addScaledVector(f, 0.77).normalize(); E.j[2 + i].copy(E.j[1 + i]).addScaledVector(d, BOY[0][i] / 1000); }
    E.nokta.copy(w).addScaledVector(f, 0.06); if (E.var && dt > 0) E.h.copy(E.j[0]).sub(E.once).divideScalar(dt); else E.h.set(0, 0, 0); E.var = true;
  }
  J.zirhEl = ad => T >= 0 && eller[ad].var && !eller[ad].gercek ? X[ad] : null; J.girisBak = { p: 0, r: 0, f: 0 };
  J.bus.on('efekt', ({ ad, guc = 1 }) => { if (T >= 0 && /^(?:govde-kapan|kask-kilit|kask-in)$/.test(ad)) sarsH += ad === 'kask-kilit' ? 0.5 : 0.2 * guc; });
  return {
    // t: giriş saati; pay: 1 → tam, 0 → bakış düz (geçilince yumuşakça düzelir)
    ayarla(t, pay, dt) { if (T < 0) for (const k in eller) { eller[k].var = false; eller[k].gercek = null; } T = Math.max(0, t);
      for (const k in eller) { const E = eller[k]; if (E.gercek === null && t > 0.8) E.gercek = J.el?.kaynak?.(k) === 'el' && !!J.el.var(k); if (t > 0.3 && t < SON && pay > 0.5 && !E.gercek) poz(E, t, dt); else E.var = false; }
      const [A, B, k] = bul(BAKIS, t); for (let n = Math.max(1, Math.ceil(dt / 0.008)), u = dt / n; n-- > 0;) { sarsH += (-900 * sars - 34 * sarsH) * u; sars += sarsH * u; }
      J.girisBak.p = (kar(A[1], B[1], k) + Math.sin(t * 1.1) * 0.006) * pay - sars * pay; J.girisBak.r = sars * 0.4 * pay; J.girisBak.f = kar(A[2], B[2], k) * pay; },
    bitir() { if (T < 0) return; T = -1; sars = sarsH = 0; J.girisBak.p = J.girisBak.r = J.girisBak.f = 0; for (const k in eller) eller[k].var = false; },
  };
}
