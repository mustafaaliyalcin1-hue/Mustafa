// Eldiven duruşu: 25 eklemin yerinden her parçanın hedef matrisi. Eklem yönü kullanılmaz (yalnız yer vardır): sırt yönü el düzleminden ve bükülme düzleminden çıkar.
import * as THREE from 'three';
import { BOY, EL, YUVA as Y, YUVA_SAYI } from './eldiven-kalip.js';
const V3 = THREE.Vector3, P = p => ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'].map(b => p + '-finger-' + b);
const EKLEM = ['wrist', 'thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip', ...P('index'), ...P('middle'), ...P('ring'), ...P('pinky')];
// Başparmağın menteşe ekseni, tarak kemiği yönünün el çerçevesindeki doğrusal işlevi (33 duruşta elin gerçek iskeletine uyduruldu, sapma ~9°)
const BP = [0.03, -0.197, -0.534, 0.024, -0.083, 0.365, 0, -0.537, -0.406, -0.169, -0.225, 0.052];
const ELDE = [Y.el, Y.sirtArka, Y.sirtOrta, Y.sirtOn, Y.avuc], KOLDA = [Y.kol, Y.kolOn, Y.kolAna, Y.kolAlt, Y.kapakA, Y.kapakB, Y.kilit], KAPAK = [[Y.kapakA, EL.kapakA, 0.5], [Y.kapakB, EL.kapakB, 0.62]];
const kis = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ara = (x, a, b) => { const k = kis((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const a = new V3(), b = new V3(), c = new V3(), d = new V3(), e = new V3(), om = new V3(), dir = new V3(), UST = new V3(0, 1, 0), m1 = new THREE.Matrix4();

export class ElPoz {
  constructor(ad) {
    this.ad = ad; this.yan = ad === 'sol' ? -1 : 1; this.j = EKLEM.map(() => new V3()); this.M = Array.from({ length: YUVA_SAYI }, () => new THREE.Matrix4());
    this.x = new V3(1, 0, 0); this.y = new V3(0, 1, 0); this.z = new V3(0, 0, -1); this.kol = new V3(0, 0, -1); this.kx = new V3(); this.ky = new V3(); this.px = Array.from({ length: 5 }, () => new V3()); this.bag = Array.from({ length: 15 }, () => new V3());
    this.olcek = 1; this.yeni = true; this.bukum = new Float32Array(5); this.flap = this.yaprak = this.kilit = 0; this.yay = new V3(); this.yayYon = new V3();
  }
  // matris: eksenler × ölçek, konum. Ölçüler metredir, kalıp da öyle
  _yaz(M, x, y, z, p, s, sz = s) { const t = M.elements; t[0] = x.x * s; t[1] = x.y * s; t[2] = x.z * s; t[4] = y.x * s; t[5] = y.y * s; t[6] = y.z * s; t[8] = z.x * sz; t[9] = z.y * sz; t[10] = z.z * sz; t[12] = p.x; t[13] = p.y; t[14] = p.z; }

  oku(J, dt) { // eklemler + süzgecin geride bıraktığı payı hızla geri al
    const X = J.zirhEl?.(this.ad) || J.el; for (let i = 0; i < 25; i++) { const p = X.eklem(this.ad, EKLEM[i]); if (!p) return false; this.j[i].copy(p); }
    this.olcek = X.olcek?.(this.ad) || 1; const h = X.hiz?.(this.ad); if (h) { const v = h.length(); if (v > 0.06 && v < 4) { a.copy(h).multiplyScalar(0.7 * ara(v, 0.06, 0.25) / (6.283 * (3 + 20 * v))); for (const p of this.j) p.add(a); } }
    return true;
  }

  coz(bas, govde, dt) {
    const { j, M, x, y, z, olcek: s, yeni } = this, O = j[0], yum = t => yeni ? 1 : 1 - Math.exp(-dt / t);
    a.subVectors(j[6], O); b.subVectors(j[21], O); y.crossVectors(b, a).multiplyScalar(this.yan).normalize(); z.subVectors(j[11], O); const boy = z.length(); z.addScaledVector(y, -z.dot(y)).normalize(); x.crossVectors(y, z);
    const en = s, uz = kis(boy / (EL.boy * 1e-3), 0.6, 1.5); // genişlik el ölçeğinden, boy gerçek ayadan
    for (const i of ELDE) this._yaz(M[i], x, y, z, O, en, uz);
    this._parmaklar(s, yum(0.012));

    // yayıcı panjuru: kanatlar kendi ekseninde döner, dönerken azıcık yükselir
    for (let i = 0; i < 3; i++) { const k = this.yaprak, W = EL.yayici, N = M[Y.yaprak + i]; this._yaz(N, x, y, z, O, en, uz); if (k < 0.001) continue; const ox = W[0] * 1e-3, oy = (W[1] - 1.6) * 1e-3, oz = (W[2] + EL.kanat[i]) * 1e-3; m1.makeRotationX(1.42 * k); b.set(-ox, -oy, -oz).applyMatrix4(m1); m1.setPosition(b.x + ox, b.y + oy - 0.0022 * k, b.z + oz); N.multiply(m1); }
    a.set(EL.yayici[0] * 1e-3, EL.yayici[1] * 1e-3 - 0.003, EL.yayici[2] * 1e-3).applyMatrix4(M[Y.avuc]); this.yay.copy(a); this.yayYon.copy(y).negate();

    this._onkol(bas, govde, yum(0.06)); const K = this.kol, { kx, ky } = this;
    for (const i of KOLDA) this._yaz(M[i], kx, ky, K, O, s);
    if (this.flap > 0.001) for (const [i, W, g] of KAPAK) { m1.makeRotationX(g * this.flap); b.set(0, -W[1] * 1e-3, -W[2] * 1e-3).applyMatrix4(m1); m1.setPosition(b.x, b.y + W[1] * 1e-3, b.z + W[2] * 1e-3); M[i].multiply(m1); }
    if (this.kilit > 0.001) M[Y.kilit].multiply(m1.makeTranslation(0, 0, 0.0075 * this.kilit));
    // bilek halkası ve körük: el ile ön kolun tam ortasında
    c.addVectors(z, K).normalize(); d.copy(y).addScaledVector(c, -y.dot(c)).normalize(); e.crossVectors(d, c); this._yaz(M[Y.koruk], e, d, c, O, s); this._yaz(M[Y.halka], e, d, c, O, s); if (this.kilit > 0.001) M[Y.halka].multiply(m1.makeRotationZ(0.2 * this.kilit * this.yan));
    this.yeni = false;
  }

  _parmaklar(s, k) {
    const { j, M, x, y, z, bag, yeni } = this;
    for (let f = 0; f < 5; f++) {
      const o = f ? f * 5 + 1 : 1, B = bag, n = f * 3; for (let i = 0; i < 3; i++) { B[n + i].subVectors(j[o + i + 1], j[o + i]); } const L = i => B[n + i].length() || 1e-4, l0 = L(0), l1 = L(1), l2 = L(2); B[n].divideScalar(l0); B[n + 1].divideScalar(l1); B[n + 2].divideScalar(l2);
      // menteşe ekseni: el genişliği yönü; parmak bükülünce bükülme düzleminin dikmesi ağır basar
      if (f) a.copy(x); else { const q = B[0], u = q.dot(x) * this.yan, v = q.dot(y), w = q.dot(z), X = BP[0] + BP[3] * u + BP[6] * v + BP[9] * w, Yy = BP[1] + BP[4] * u + BP[7] * v + BP[10] * w, Z = BP[2] + BP[5] * u + BP[8] * v + BP[11] * w; a.copy(x).multiplyScalar(X).addScaledVector(y, Yy * this.yan).addScaledVector(z, Z * this.yan); a.addScaledVector(q, -a.dot(q)).normalize(); }
      b.crossVectors(B[n + 1], B[n + 2]); if (f) b.add(c.crossVectors(B[n], B[n + 1])); const w = b.dot(a), E = this.px[f]; if (w > 0) { c.copy(a).multiplyScalar(0.4).addScaledVector(b, Math.min(1, w * 2) * (f ? 1 : 0.5)).normalize(); } else c.copy(a); yeni ? E.copy(c) : E.lerp(c, k).normalize();
      this.bukum[f] = kis((Math.acos(kis(B[n].dot(B[n + 1]), -1, 1)) + Math.acos(kis(B[n + 1].dot(B[n + 2]), -1, 1)) + (f ? Math.acos(kis(B[n].dot(z), -1, 1)) * 0.6 : 0) - 0.3) / 2.6);
      for (let i = 0; i < 3; i++) { const q = B[n + i], l = i ? i === 1 ? l1 : l2 : l0; a.copy(E).addScaledVector(q, -E.dot(q)).normalize(); b.crossVectors(q, a); const sz = kis(l / (BOY[f][i] * 1e-3), 0.5, 1.7); this._yaz(M[Y.astar + n + i], a, b, q, j[o + i], s, sz); M[Y.plaka + n + i].copy(M[Y.astar + n + i]); }
      if (!f) continue; // parmak kökü kapağı: el ile parmağın yarı yolunda
      c.addVectors(z, B[n]).normalize(); a.copy(x).addScaledVector(c, -x.dot(c)).normalize(); b.crossVectors(c, a); this._yaz(M[Y.bogum + f - 1], a, b, c, j[o], s);
    }
  }

  // Ön kol yönü: omuz tahmininden iki kemikli dirsek çözümü + elin kendi yönü; bilek en çok 55° kırılır
  _onkol(bas, govde, k) {
    const s = this.olcek, U = 0.285 * s, F = 0.255 * s, W = this.j[0], y = this.yan; om.set(0.18 * y, 0, 0.04).applyAxisAngle(UST, govde); om.y = -0.21; om.add(bas.konum);
    a.subVectors(W, om); const D = a.length() || 1e-3; a.divideScalar(D); const t = (U * U - F * F + D * D) / (2 * D), h = Math.sqrt(Math.max(0, U * U - t * t)); b.set(0.55 * y, -1, 0.25).applyAxisAngle(UST, govde); b.addScaledVector(a, -a.dot(b)).normalize();
    dir.copy(om).addScaledVector(a, Math.min(t, U)).addScaledVector(b, h); dir.subVectors(W, dir).normalize().multiplyScalar(0.62).addScaledVector(this.z, 0.38).normalize();
    const ac = dir.angleTo(this.z), en = 0.96; if (ac > en) { c.copy(dir).addScaledVector(this.z, -dir.dot(this.z)).normalize(); dir.copy(this.z).multiplyScalar(Math.cos(en)).addScaledVector(c, Math.sin(en)); }
    const K = this.kol; if (this.yeni) K.copy(dir); else K.lerp(dir, k).normalize();
    this.ky.copy(this.y).addScaledVector(K, -this.y.dot(K)).normalize(); this.kx.crossVectors(this.ky, K);
  }
}
