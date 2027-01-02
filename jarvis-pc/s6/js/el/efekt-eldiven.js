// Eldiven ışığı (gerçek elin üstünde ince düğüm/kemik/halka), çimdik halkası ve ışın + imleç.
import { kis, ara, cik, TAU } from './efekt-havuz.js';

const P = p => [p + '-finger-metacarpal', p + '-finger-phalanx-proximal', p + '-finger-phalanx-intermediate', p + '-finger-phalanx-distal', p + '-finger-tip'];
export const EKLEM = ['wrist', 'thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip', ...P('index'), ...P('middle'), ...P('ring'), ...P('pinky')];
export const UC = [4, 9, 14, 19, 24];
const ZINCIR = [[0, 1, 2, 3, 4], [5, 6, 7, 8, 9], [10, 11, 12, 13, 14], [15, 16, 17, 18, 19], [20, 21, 22, 23, 24]];
const YUZUK = [0.0108, 0.0094, 0.0096, 0.0091, 0.0082];

export function eldivenKur(J, H, renk) {
  const V = J.THREE.Vector3, a = new V(), b = new V(), d = new V(), u = new V(), v = new V(), m = new V();
  const sag = new V(), yuk = new V();
  const isin = { sol: { k: 0, kil: 0, L: 0.5, nesne: null }, sag: { k: 0, kil: 0, L: 0.5, nesne: null } };
  function eksen(n, u, v) { u.set(0, 1, 0); if (Math.abs(n.y) > 0.85) u.set(1, 0, 0); u.cross(n).normalize(); v.crossVectors(n, u); }

  function el(e, dt) { // e: el-efekt.js'teki el kaydı
    const j = e.j, c = e.canli, t = J.zaman, g = e.var; if (g < 0.01 || J.zirh?.acik?.(e.ad)) return; // zırh eldiveni varken ince kemik çizgileri fazlalık
    const dus = J.durum.kalite === 0, R = renk.buz, W = H.karis(renk.buz, renk.amber, e.sicak, e.renk), nab = (t * 0.85 + (e.sag ? 0.4 : 0)) % 1.5 * 5 - 0.5;
    const kem = (0.5 + 0.4 * c) * g, dug = (0.7 + 0.3 * c) * g; // ekranda altında gerçek el yok: hologram el her zaman görünür
    for (let f = 0; f < 5; f++) {
      const z = ZINCIR[f];
      for (let i = 0; i < 4; i++) { // kemik: eklemlerin arasında kalan ince çizgi (uçlarda boşluk)
        if (dus && i === 0) continue; a.copy(j[z[i]]); b.copy(j[z[i + 1]]); if (!dus) H.cizgi(a, b, i === 0 ? 0.0085 : 0.0072 - i * 0.0006, 0.0066 - i * 0.0006, renk.ana, 0.15 * g, 1, 1, -9); d.subVectors(b, a); a.addScaledVector(d, 0.2); b.addScaledVector(d, i === 3 ? -0.5 : -0.2);
        const s = f === 0 || i > 0 ? 1 : 0.5;
        H.cizgi(a, b, 0.0009, 0.0007, W, kem * s, i === 0 ? 0.3 : 1, 1, c > 0.08 ? nab - i : -9);
      }
      if (!dus) for (let i = 1; i < 4; i++) { const p = j[z[i]]; H.nokta(p.x, p.y, p.z, i === 1 ? 0.0028 : 0.0021, W, dug * (i === 1 ? 1 : 0.8)); }
      // parmak ucunda yüzük: uç eklemle uç arasında, parmağa dik
      const ucu = j[z[4]], alt = j[z[3]]; d.subVectors(ucu, alt); const l = d.length(); if (l < 1e-4) continue; d.divideScalar(l); eksen(d, u, v); m.copy(alt).addScaledVector(d, l * 0.45);
      const ya = (0.5 + 0.45 * c) * g, don = f * 1.3 + t * (0.25 + c * 0.9);
      H.halka(m, u, v, YUZUK[f], 0.0005, W, ya, don, TAU * (0.62 + 0.36 * c));
      if (c > 0.25 && !dus) { m.copy(ucu).addScaledVector(d, 0.006 + 0.004 * c); H.halka(m, u, v, YUZUK[f] * 0.62, 0.0004, R, ya * ara(c, 0.25, 0.8) * 0.8, -don * 1.4, TAU * 0.3); }
    }
    // avuç kemerleri: parmak diplerini bağlayan ince yay
    for (let f = 1; f < 4; f++) { a.copy(j[ZINCIR[f][1]]); b.copy(j[ZINCIR[f + 1][1]]); d.subVectors(b, a); a.addScaledVector(d, 0.24); b.addScaledVector(d, -0.24); H.cizgi(a, b, 0.0005, 0.0005, W, kem * 0.8); }
  }

  function cimdik(e) { // parmaklar yaklaştıkça sıkışan iki yarım halka
    if (e.var < 0.3 || e.yuzeDonuk) return; const p = e.cimdikK; if (p < 0.02 && !e.tutuk) return;
    sag.copy(J.bas.sag); yuk.crossVectors(J.bas.sag, J.bas.ileri); m.addVectors(e.j[4], e.j[9]).multiplyScalar(0.5);
    const al = p * e.var * (e.tutuk ? 0.75 : 0.95), R = e.tutuk ? 0.0105 : 0.0125 + 0.021 * (1 - p), don = 0.6 + (1 - p) * 1.9 + (e.tutuk ? J.zaman * 0.9 : 0), r = e.tutuk ? renk.amber : H.karis(renk.buz, renk.amber, ara(p, 0.55, 1));
    for (let i = 0; i < 2; i++) H.halka(m, sag, yuk, R, 0.0007, r, al, don + i * Math.PI, 1.0 + 1.5 * p);
    if (!e.tutuk) for (let i = 0; i < 2; i++) H.halka(m, sag, yuk, R * 1.3, 0.0004, r, al * 0.5, -don * 1.3 + i * Math.PI, 0.45);
  }

  function isinCiz(ad, e, dt) {
    const s = isin[ad], r = J.el?.isin?.(ad); const var_ = !!(r && r.baslangic && r.bitis);
    if (var_) { a.copy(r.baslangic); b.copy(r.bitis); s.L = a.distanceTo(b); }
    const hedef = var_ ? ara(s.L, 0.1, 0.24) : 0; s.k += (hedef - s.k) * (1 - Math.exp(-dt * 16)); if (!var_ || s.k < 0.02) { s.nesne = null; s.kil *= 0.8; return; }
    const vur = r.vuruyor ? 1 : 0; if (r.nesne !== s.nesne) { s.nesne = r.nesne; s.an = J.zaman; }
    s.kil += (vur - s.kil) * (1 - Math.exp(-dt * 20)); const sik = Math.max(e.cimdikK, e.tutuk ? 1 : 0), K = s.kil; d.subVectors(b, a).divideScalar(s.L || 1);
    const bo = Math.min(0.05, s.L * 0.2), uz = s.L * K + Math.min(s.L, 0.34) * (1 - K); m.copy(a).addScaledVector(d, uz); a.addScaledVector(d, bo);
    const c = H.karis(renk.ana, renk.amber, sik * 0.9);
    H.cizgi(a, m, 0.0005, 0.0011, c, s.k * (0.2 + 0.5 * K + 0.2 * sik), 0.12, K);
    if (K < 0.03) return;
    // imleç: net nokta + hedefe yapışınca küçülüp oturan dört köşe yayı; çimdikte sıkışır
    const uzk = Math.max(0.25, J.bas.konum.distanceTo(b)), n = cik((J.zaman - (s.an || 0)) / 0.22), R = uzk * (0.0138 - 0.0055 * sik) * (1.9 - 0.9 * n), al = s.k * K;
    sag.copy(J.bas.sag); yuk.crossVectors(J.bas.sag, J.bas.ileri);
    H.nokta(b.x, b.y, b.z, uzk * (0.0026 + 0.001 * sik), c, al);
    for (let i = 0; i < 4; i++) H.halka(b, sag, yuk, R, uzk * 0.0013, c, al * 0.95 * n, Math.PI / 4 - 0.32 + i * Math.PI / 2 + (1 - n) * 0.9, 0.64);
  }
  return { el, cimdik, isinCiz };
}
