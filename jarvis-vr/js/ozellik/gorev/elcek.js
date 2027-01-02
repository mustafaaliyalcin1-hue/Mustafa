// Oyunların el okuması: yumruk/avuç noktası, hız, kıvrım. Hızlı yumrukta gözlük eli kısa süre kaybeder; son hızla en çok 0,12 sn ileri taşınır, vuruş boşa gitmez.
// Kumanda: kumandanın yeri + tetik. Fare: ışın (oyun, ışını kendi düzlemine indirir).
import * as THREE from 'three';
const V = () => new THREE.Vector3(), UZAT = 0.12, kis = (x, a, b) => x < a ? a : x > b ? b : x, t1 = V(), t2 = V();
export class Eller {
  constructor(J, O) { this.J = J; this.O = O; this.son = 0; this.L = ['sol', 'sag'].map(ad => ({ ad, yan: ad === 'sol' ? -1 : 1, var: false, tur: 'yok', p: V(), o: V(), ham: V(), hamT: -9, v: V(), hiz: 0, tepe: 0, normal: V(), ileri: V(), kiv: 0, enKiv: 0, kayip: 0, isin: { baslangic: V(), yon: V() }, tetik: false, tik: false, tetikO: false, acikT: -9, kapaliT: 0 })); this.sol = this.L[0]; this.sag = this.L[1]; }
  tick() {
    const { J, O } = this, s = performance.now() / 1000, dt = kis(s - this.son, 0.002, 0.1); this.son = s; const dur = O.duraklat();
    for (const e of this.L) {
      const tur = J.el?.var?.(e.ad) && !dur ? J.el.kaynak(e.ad) : 'yok', vardi = e.var; e.tetik = tur !== 'yok' && O.cimdikte(e.ad); e.tik = e.tetik && !e.tetikO; e.tetikO = e.tetik; let taze = false;
      if (tur === 'el') { const A = O.avuc(e.ad), k = J.el.eklem(e.ad, 'middle-finger-phalanx-proximal'); if (A && k) { t1.copy(A.nokta).lerp(k, 0.55); e.normal.copy(A.normal); e.ileri.copy(A.ileri); e.kiv = (A.kivrim[1] + A.kivrim[2] + A.kivrim[3] + A.kivrim[4]) / 4; e.enKiv = Math.max(A.kivrim[1], A.kivrim[2], A.kivrim[3], A.kivrim[4]); taze = true; } }
      else if (tur === 'kol' || tur === 'fare') { const I = J.el.isinHam(e.ad); if (I) { e.isin.baslangic.copy(I.baslangic); e.isin.yon.copy(I.yon); t1.copy(I.baslangic); if (tur === 'fare') t1.addScaledVector(I.yon, 0.45); e.normal.copy(I.yon); e.ileri.set(0, 1, 0); e.kiv = e.enKiv = e.tetik ? 0.95 : 0.1; taze = true; } }
      // donmuş örnek (takip köprüsü ya da yavaş takip): hızlıysa son hızla sür
      if (taze && e.tur === tur && vardi && tur === 'el' && e.hiz > 0.9 && t1.distanceToSquared(e.ham) < 1e-10) taze = false; else if (taze) { t2.copy(t1).sub(e.ham).divideScalar(kis(s - e.hamT, 0.004, 0.2)); e.ham.copy(t1); e.hamT = s; }
      if (taze) { if (!vardi || e.p.distanceToSquared(t1) > 0.16) { e.o.copy(t1); e.p.copy(t1); e.v.set(0, 0, 0); } else { e.o.copy(e.p); e.v.lerp(t2, 1 - Math.exp(-dt / 0.016)); e.p.copy(t1); } e.kayip = 0; e.var = true; }
      else if (vardi && !dur && e.hiz > 0.9 && e.kayip < UZAT && e.tur === 'el') { e.kayip += dt; e.o.copy(e.p); e.p.addScaledVector(e.v, dt); }
      else if (tur !== 'el') { e.var = false; e.v.set(0, 0, 0); } else { e.o.copy(e.p); e.v.multiplyScalar(0.6); }
      if (tur !== 'yok') e.tur = tur; e.hiz = e.v.length(); e.tepe = Math.max(e.hiz, e.tepe * Math.exp(-dt / 0.09)); if (e.var && e.kiv < 0.38) e.acikT = s; e.kapaliT = e.var && e.kiv > 0.62 ? e.kapaliT + dt : 0;
    }
  }
  // elin bu karede süpürdüğü yol, hareketli R küresine değdi mi (q0→q1 kürenin yolu)
  degdi(e, q0, q1, R) { t1.copy(e.o).sub(q0); t2.copy(e.p).sub(q1).sub(t1); const L = t2.lengthSq(), k = L > 1e-10 ? kis(-t1.dot(t2) / L, 0, 1) : 1; return t1.addScaledVector(t2, k).lengthSq() < R * R; }
  // ışın, merkez c ve R yarıçaplı küreye değiyor mu (fare/kumanda)
  isinda(e, c, R) { t1.copy(c).sub(e.isin.baslangic); const t = t1.dot(e.isin.yon); return t > 0 && t1.addScaledVector(e.isin.yon, -t).lengthSq() < R * R; }
}
