// Koddan üretilen modeller: güneş sistemi, Dünya'nın katmanları, gezegen dişli düzeneği. Hepsi kendi çizimimiz.
// her üretici: { ...Yigin.bitir(), canlandir(aci, mat) } — aci: "döndür" sırasında biriken açı (rad), mat: parça matrisleri
import * as THREE from 'three';
import { Yigin } from './yukle.js';
const M = (x = 0, y = 0, z = 0) => new THREE.Matrix4().makeTranslation(x, y, z), R = h => new THREE.Color(h).convertLinearToSRGB();
const DON = new THREE.Matrix4(), YER = new THREE.Matrix4();

// ---- Güneş sistemi. Büyüklük ve uzaklıklar okunabilsin diye ölçeksiz; sıra, renk, eğim ve dolanma hızlarının birbirine ORANI gerçek.
// [ad, yörünge yarıçapı, gezegen yarıçapı, renk, dolanma süresi (yıl), eksen eğikliği (derece)]
const GEZEGEN = [['Merkur', 0.95, 0.045, '#a89a8c', 0.241, 0], ['Venus', 1.25, 0.085, '#e2c27a', 0.615, 177], ['Dunya', 1.6, 0.09, '#4f9be0', 1, 23.4], ['Mars', 1.95, 0.06, '#d0623c', 1.881, 25.2], ['Jupiter', 2.55, 0.26, '#d8b08a', 11.86, 3.1], ['Saturn', 3.25, 0.21, '#e3cf9c', 29.46, 26.7], ['Uranus', 3.85, 0.14, '#9fe0e6', 84.0, 97.8], ['Neptun', 4.35, 0.135, '#4a6fe0', 164.8, 28.3]];
function gunes() {
  const y = new Yigin(); y.ekle('Gunes', new THREE.IcosahedronGeometry(0.55, 5), M(), R('#ffb454'), { isik: true, parlak: 0 }); const bas = [];
  GEZEGEN.forEach(([ad, r, b, renk, , egim], i) => {
    const a = i * 2.4, E = M(r, 0, 0).multiply(new THREE.Matrix4().makeRotationZ(egim * Math.PI / 180)); bas.push(a);
    y.ekle(ad, new THREE.SphereGeometry(b, 28, 18), E, R(renk), { parlak: 0.25 });
    if (ad === 'Saturn') y.ekle(ad, new THREE.RingGeometry(b * 1.35, b * 2.2, 56, 1).rotateX(-Math.PI / 2), E, R('#c9b88c'), { parlak: 0.1 });
    y.ekle('Yorunge', new THREE.TorusGeometry(r, 0.008, 4, 120).rotateX(-Math.PI / 2), M(), R('#8fe9ff'), { parlak: 0 });
  });
  const v = y.bitir(new THREE.Vector3()), no = new Map(v.parcalar.map((p, i) => [p.ad, i])), BUYUT = 1.4; let x = -4.1; // ayrılınca gezegenler sıraya dizilir, boyları karşılaştırılır
  const sira = GEZEGEN.map(([ad, , b]) => { const g = b * (ad === 'Saturn' ? 2.2 : 1) * (1 + BUYUT); x += g; const o = x; x += g + 0.17; return o; });
  v.canlandir = (aci, mat, k) => GEZEGEN.forEach(([ad, r, , , yil], i) => { const t = bas[i] + aci / yil * 0.35; mat[no.get(ad)].makeScale(1 + BUYUT * k, 1 + BUYUT * k, 1 + BUYUT * k).setPosition(Math.cos(t) * r * (1 - k) + sira[i] * k, 1.3 * k, Math.sin(-t) * r * (1 - k) + 0.6 * k).multiply(YER.makeTranslation(-r, 0, 0)); });
  v.ayrik = new THREE.Box3(new THREE.Vector3(-4.45, -0.55, -4.45), new THREE.Vector3(4.45, 1.95, 4.45)); v.durus = 0; v.egim = 0.3; return v;
}

// ---- Dünya: yarıçaplar gerçek oranda (6371, 5711, 3480, 1221 km). Ön çeyrek kesik; yüzeyde 30°'lik enlem/boylam çizgileri.
function dunya() {
  const y = new Yigin(), K = [['Kabuk', 6.371, 5.711, '#3f86c9', '#b5562e'], ['Manto', 5.68, 3.48, '#c8542b', '#d8702f'], ['DisCekirdek', 3.45, 1.221, '#f09a35', '#f3ae45'], ['IcCekirdek', 1.2, 0, '#ffe08a', '#ffe08a']], F0 = Math.PI * 0.5, F = Math.PI * 1.5;
  for (const [ad, r, ic, dis, kesit] of K) {
    if (!ic) { y.ekle(ad, new THREE.IcosahedronGeometry(r, 4), M(), R(dis), { isik: true, parlak: 0.4 }); continue; }
    y.ekle(ad, new THREE.SphereGeometry(r, 48, 32, F0, F), M(), R(dis), { parlak: 0.45 });
    const ters = new THREE.SphereGeometry(ic, 40, 26, F0, F); ters.index.array.reverse(); const nn = ters.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i)); y.ekle(ad, ters, M(), R(kesit), { parlak: 0.15 });
    for (const f of [F0, F0 + F]) { const g = new THREE.RingGeometry(ic, r, 40, 1, -Math.PI / 2, Math.PI), m = new THREE.Matrix4().makeRotationY(f + Math.PI); y.ekle(ad, g, m, R(kesit), { parlak: 0.15 }); }
  }
  const cz = 6.38, t = 0.03; for (const e of [-60, -30, 0, 30, 60]) { const a = e * Math.PI / 180; y.ekle('Kabuk', new THREE.TorusGeometry(cz * Math.cos(a), e ? t : t * 2, 4, 90, F).rotateX(Math.PI / 2).rotateY(Math.PI), M(0, cz * Math.sin(a), 0), R('#dff6ff'), { parlak: 0, isik: e === 0 }); }
  for (let b = 0; b <= 9; b++) y.ekle('Kabuk', new THREE.TorusGeometry(cz, t, 4, 60, Math.PI).rotateZ(-Math.PI / 2), new THREE.Matrix4().makeRotationY(F0 + Math.PI + b * Math.PI / 6), R('#dff6ff'), { parlak: 0 });
  const v = y.bitir(); const x = { Kabuk: -11, Manto: 1.6, DisCekirdek: 11.2, IcCekirdek: 16.4 }; for (const p of v.parcalar) p.ac.set(x[p.ad], 0, x[p.ad]).multiplyScalar(Math.SQRT1_2); v.durus = Math.PI / 4; v.ayirOlcek = 0.62; return v;
}

// ---- Gezegen dişli: güneş 18, gezegen 12 (3 adet), çember 42 diş. Çember sabitken taşıyıcı, güneşin 18/60'ı hızda döner.
function disliYol(n, ro, ri, faz, S = new THREE.Shape()) { const d = 2 * Math.PI / n; for (let i = 0; i < n; i++) { const a = faz + i * d; for (const [f, r] of [[-0.30, ri], [-0.14, ro], [0.14, ro], [0.30, ri]]) { const x = Math.cos(a + f * d) * r, y = Math.sin(a + f * d) * r; i || f !== -0.30 ? S.lineTo(x, y) : S.moveTo(x, y); } } S.closePath(); return S; }
const delik = (S, x, y, r) => { const h = new THREE.Path(); h.absarc(x, y, r, 0, Math.PI * 2, true); S.holes.push(h); return S; };
const cikar = (S, kal, seg = 20) => { const g = new THREE.ExtrudeGeometry(S, { depth: kal, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1, curveSegments: seg }); g.translate(0, 0, -kal / 2); return g; };
function disli() {
  const y = new Yigin(), m = 0.1, zs = 18, zp = 12, zr = 42, rs = zs * m / 2, rp = zp * m / 2, rr = zr * m / 2, D = rs + rp, di = m * 0.95, kal = 0.5, T = 2 * Math.PI / 3;
  y.ekle('Gunes', cikar(delik(disliYol(zs, rs + di, rs - di, 0), 0, 0, 0.3), kal), M(), R('#ffb454'), { parlak: 0.8 });
  for (let i = 0; i < 3; i++) { y.ekle('Gezegen' + i, cikar(delik(disliYol(zp, rp + di, rp - di, i * T + Math.PI + Math.PI / zp), 0, 0, 0.17), kal), M(), R('#8fb9cc'), { parlak: 0.8 }); }
  const dis = new THREE.Shape(); dis.absarc(0, 0, rr + 0.42, 0, Math.PI * 2, false); const ic = disliYol(zr, rr - di, rr + di, 0, new THREE.Path()); dis.holes.push(ic); y.ekle('Cember', cikar(dis, kal, 72), M(), R('#5d7480'), { parlak: 0.7 });
  const tas = new THREE.Shape(); tas.absarc(0, 0, D + 0.3, 0, Math.PI * 2, false); delik(tas, 0, 0, 0.5); for (let i = 0; i < 3; i++) { const a = i * T + T / 2; delik(tas, Math.cos(a) * D * 0.72, Math.sin(a) * D * 0.72, 0.33); } y.ekle('Tasiyici', cikar(tas, 0.14, 40), M(0, 0, -0.48), R('#37a0c8'), { parlak: 0.7 });
  const mil = (ad, x, yy, r, h, z) => y.ekle(ad, new THREE.CylinderGeometry(r, r, h, 20).rotateX(Math.PI / 2), M(x, yy, z), R('#dfe9ee'), { parlak: 1 });
  for (let i = 0; i < 3; i++) mil('Tasiyici', Math.cos(i * T) * D, Math.sin(i * T) * D, 0.14, 0.9, -0.06); mil('Gunes', 0, 0, 0.26, 1.5, 0.35);
  const v = y.bitir(), no = new Map(v.parcalar.map((p, i) => [p.ad, i])), ac = { Gunes: 2.1, Gezegen0: 1.1, Gezegen1: 1.1, Gezegen2: 1.1, Cember: 0, Tasiyici: -1.3 };
  // bitir() z'de ortaladı; dönme ekseni x=y=0'da kaldı. Gezegenler kendi merkezinde çizildi, yerine matris koyar.
  for (const p of v.parcalar) p.ac.set(0, 0, ac[p.ad]); v.durus = 0.75;
  v.canlandir = (a, mat) => { const wc = a * zs / (zs + zr); mat[no.get('Gunes')].multiply(DON.makeRotationZ(a)); mat[no.get('Tasiyici')].multiply(DON.makeRotationZ(wc));
    for (let i = 0; i < 3; i++) { const t = i * T + wc; mat[no.get('Gezegen' + i)].multiply(YER.makeTranslation(Math.cos(t) * D, Math.sin(t) * D, 0)).multiply(DON.makeRotationZ(wc - (a - wc) * zs / zp)); } };
  return v;
}
export const URET = { gunes, dunya, disli };
