// AYÇEKEN · Fener Köyü zemini: 6 m'lik plato, güneyde başlangıç burnu, dört yöne inen patikalar, iskele altı mağarası (kuzeydoğu).
// Patikalar: [x, z, yükseklik] köşeleri. hub.js taş döşemeyi aynı listeden dizer.
export const PATIKA = {
  bati: [[-11, 1, 6], [-22, 3.5, 2.4], [-35.5, 3, -2.3]],
  guney: [[7.5, 13.5, 6], [17.5, 19.5, 3.1], [15.5, 28.5, .1], [6.5, 35, -2.3]],
  dogu: [[11.5, -1, 6], [23, 1.5, 2.1], [35.5, 0, -2.3]],
  gemi: [[-6.5, -12, 6], [-11.5, -22.5, 2.2], [-17.5, -31.5, -2.3]],
};
export function patikaUzak(P, x, z) { // → [en yakın uzaklık, o noktadaki yükseklik]
  let en = 1e9, h = 0; for (let i = 0; i < P.length - 1; i++) { const [ax, az, ah] = P[i], [bx, bz, bh] = P[i + 1], dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < en) { en = d; h = ah + (bh - ah) * t; } } return [en, h];
}
const K = Math.SQRT1_2;
export function zemin(x, z, a, { gurultu, fbm, yumusak, karis }) {
  const pur = (fbm(x * .16 + 7, z * .16) - .5), r = Math.hypot(x, z), dip = -2.7 + pur * .8;
  // plato + başlangıç burnu (0,19)
  const kir = (gurultu(x * .22 + 3, z * .22) - .5) * 3.4 + (gurultu(x * .7, z * .7 + 9) - .5) * .9;
  const p1 = 1 - yumusak(22.6, 29.6, r + kir), p2 = 1 - yumusak(8.6, 14.5, Math.hypot(x * .95, z - 19.5) + kir * .55);
  let h = karis(dip, 6 + pur * .5 * yumusak(6, 14, r), Math.max(p1, p2));
  // deniz bahçesi terası (güneybatı), fener tepeciği (kuzey)
  h = karis(h, 4.75, 1 - yumusak(5, 9, Math.hypot(x + 20, z - 15)));
  h += .95 * (1 - yumusak(4.2, 8.5, Math.hypot(x - 4, z + 15)));
  h = karis(h, 6, 1 - yumusak(4.5, 7.5, Math.hypot(x, z - 21)));                       // ilk kare: düz ve açık
  for (const k in PATIKA) { const [d, ph] = patikaUzak(PATIKA[k], x, z); if (d < 5.6) h = karis(h, ph + pur * .16, 1 - yumusak(1.9, 5.6, d)); }
  // iskele altı mağarası: u = kıyıdan denize, v = enine
  const u = (x - z) * K, v = (x + z) * K; if (u > 13 && Math.abs(v) < 6) h = karis(h, Math.min(h, -3 + pur * .3), yumusak(15.4, 17.2, u) * (1 - yumusak(2.1, 3.7, Math.abs(v))));
  return h;
}
