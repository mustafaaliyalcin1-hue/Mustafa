// Yoldaşların bastığı yer: zemin, odadaki masa, duvar sınırı, kullanıcının parmağıyla gösterdiği nokta. Oda yüzeyleri ../oda.js'ten.
// Gözlük masayı tanımıyorsa kullanıcı elini masaya koyar; elin durduğu yükseklik masa sayılır.
import * as THREE from 'three';
import { odaKur } from '../oda.js';
const V = () => new THREE.Vector3(), IKI = ['sol', 'sag'];

export function yerKur(J, O) {
  const { bas } = J, oda = odaKur(), a = V(), b = V(); let elMasa = null, bekleT = 0, sakin = 0, sy = 0, sonG = -9, geldi = null; const isaret = { p: V(), t: -99, iz: '' }, eskiEl = V();
  oda.ortala(bas.konum.x, bas.konum.z); oda.tavanKoy(2.5);
  const Y = { oda, isaret,
    // kullanıcının önündeki en yakın masa: {x, y, z, aci, yu, yv}
    masa() {
      let en = 9, s = null; for (const y of oda.gercek) { if (y.iz !== 'masa' || y.n[1] < 0.8 || y.c[1] < 0.3 || y.c[1] > 1.25 || Math.min(y.yu, y.yv) < 0.16) continue; a.set(y.c[0] - bas.konum.x, 0, y.c[2] - bas.konum.z); const d = a.length(), on = d > 0.05 ? a.dot(b.set(bas.ileri.x, 0, bas.ileri.z).normalize()) / d : 1, p = d - on * 0.8; if (d < 3 && on > 0.2 && p < en) { en = p; s = y; } }
      if (s) return { x: s.c[0], y: s.c[1], z: s.c[2], u: s.u, v: s.v, yu: s.yu, yv: s.yv, kaynak: 'oda' }; return elMasa; },
    // masa üstünde kullanıcıya en yakın rahat yer
    masaNokta(m, h, pay = 0.1) { a.set(bas.konum.x - m.x, 0, bas.konum.z - m.z); const c = Math.max(0, m.yu - pay), d = Math.max(0, m.yv - pay), p = O.kis(a.x * m.u[0] + a.z * m.u[2], -c, c), q = O.kis(a.x * m.v[0] + a.z * m.v[2], -d, d); h.set(m.x + m.u[0] * p + m.v[0] * q, m.y, m.z + m.u[2] * p + m.v[2] * q); b.set(h.x - bas.konum.x, 0, h.z - bas.konum.z); const l = b.length() || 1; if (l < 0.42) h.addScaledVector(b.multiplyScalar(1 / l), 0.42 - l); return h; },
    masaKis(m, h, pay = 0.1) { a.set(h.x - m.x, 0, h.z - m.z); const p = O.kis(a.x * m.u[0] + a.z * m.u[2], pay - m.yu, m.yu - pay), q = O.kis(a.x * m.v[0] + a.z * m.v[2], pay - m.yv, m.yv - pay); h.x = m.x + m.u[0] * p + m.v[0] * q; h.z = m.z + m.u[2] * p + m.v[2] * q; h.y = m.y; return h; },
    masaBekle(fn) { geldi = fn; bekleT = J.zaman; sakin = 0; }, masaBekliyor: () => !!geldi, vazgec() { geldi = null; },
    // noktayı odanın duvarlarının içinde tut
    icerde(h, pay = 0.28) { for (let t = 0; t < 2; t++) for (const y of oda.yuzeyler) { if (y.iz !== 'duvar' && y.iz !== 'sinir') continue; const n = y.n, sinir = y.tip === 1; if (!sinir) { const dx = h.x - y.c[0], dz = h.z - y.c[2]; if (Math.abs(dx * y.u[0] + dz * y.u[2]) > y.yu + 0.2 && Math.abs(y.u[1]) < 0.5) continue; if (Math.abs(dx * y.v[0] + dz * y.v[2]) > y.yv + 0.2 && Math.abs(y.v[1]) < 0.5) continue; }
      let nx = n[0], nz = n[2], d = sinir ? nx * h.x + nz * h.z - y.d : nx * (h.x - y.c[0]) + nz * (h.z - y.c[2]); if (!sinir) { const k = nx * (bas.konum.x - y.c[0]) + nz * (bas.konum.z - y.c[2]); if (k < 0) { nx = -nx; nz = -nz; d = -d; } } if (d < pay) { h.x += nx * (pay - d); h.z += nz * (pay - d); } } return h; },
    // kullanıcının gösterdiği yer: parmak inmiş olabilir, son 6 saniyedeki gösterme sayılır
    gosterilen: () => J.zaman - isaret.t < 6 ? isaret.p : null,
    tick(t, kare) {
      const ref = kare && J.ayar.get('odaTani') ? J.isleyici.xr.getReferenceSpace?.() : null; oda.tick(t, bas.konum.x, bas.konum.z, ref ? kare : null, ref);
      if (J.zaman - sonG > 0.05) { sonG = J.zaman; for (const el of IKI) { if (!O.el(el)) continue; const A = O.avuc(el); let yon = null; if (A) { const u = O.uc(el); if (!u || A.kivrim[1] > 0.3 || (A.kivrim[2] + A.kivrim[3] + A.kivrim[4]) / 3 < 0.5 || u.distanceTo(bas.konum) < 0.28) continue; a.copy(bas.konum); yon = b.copy(u).sub(a).normalize(); } else { const I = J.el.isinHam?.(el); if (!I) continue; a.copy(I.baslangic); yon = b.copy(I.yon); } // elde: gözden parmak ucuna
        const v = oda.isin(a.x, a.y, a.z, yon.x, yon.y, yon.z, 5); if (v) { isaret.p.set(v.x, v.y, v.z); isaret.iz = v.iz; isaret.t = J.zaman; } else { isaret.p.copy(a).addScaledVector(yon, 1.6); isaret.iz = ''; isaret.t = J.zaman; } } }
      if (geldi) { // eli masaya koy: avuç aşağı, 0,8 sn kıpırdamadan
        let bulundu = null; for (const el of IKI) { const A = O.avuc(el); if (A && A.normal.y < -0.6 && A.nokta.y > 0.35 && A.nokta.y < 1.3 && A.nokta.y < bas.konum.y - 0.22) { bulundu = A; break; } }
        const gec = Math.max(0.001, J.zaman - sy); if (bulundu && eskiEl.distanceTo(bulundu.nokta) / gec < 0.1) sakin += Math.min(0.05, gec); else sakin = 0; sy = J.zaman; if (bulundu) eskiEl.copy(bulundu.nokta);
        if (sakin > 0.8) { const A = bulundu, f = geldi; geldi = null; a.set(bas.konum.x - A.nokta.x, 0, bas.konum.z - A.nokta.z).normalize(); elMasa = { x: A.nokta.x - a.x * 0.1, y: A.nokta.y - 0.022, z: A.nokta.z - a.z * 0.1, u: [-a.z, 0, a.x], v: [a.x, 0, a.z], yu: 0.34, yv: 0.2, kaynak: 'el' }; f(elMasa); } else if (J.zaman - bekleT > 20) { const f = geldi; geldi = null; f(null); } }
      else sy = J.zaman;
    } };
  return Y;
}
