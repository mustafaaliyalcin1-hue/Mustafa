// AYÇEKEN · Tuzla zemini: doğudan rampayla girilen tuz düzlüğü, batıya yükselen sırt, kuzey lagünü (sallar), güney çekik düzlüğü, mağara çukuru.
// Gerçek duvarlar/teraslar tuzla.js'te silindir ve kutu; burası yalnızca yumuşak taban.
export const MAGARA = { x: -16, z: 27, r: 6.2, tz: 26, tx0: 3, taban: -3.3 };   // oda merkezi, yarıçap; tünel ekseni z, ağzı x
export function zemin(x, z, a, { fbm, yumusak: Y, karis: K }) {
  const d = Math.hypot(x, z), g = (fbm(x * .16 + 7, z * .16 + 3) - .5) * .7;
  let h = 1.1 + 1.2 * (1 - Y(-10, 6, x)) + 1.9 * (1 - Y(-32, -12, x)) + g * .8;
  const cukur = -3.7 + g * .5, duz = -3.15 + g * .6;                              // kuzey lagünü dibi · güney düzlüğü
  h = K(cukur, h, Y(-25.5, -17, z));
  h = K(h, K(3, duz, Y(-2.5, 3.5, x)), Y(11.5, 20, z));
  h = K(h, duz - .3, Y(35.5, 42, z));
  h = K(h, -2.1, 1 - Y(3.2, 9, Math.hypot(x - 25, z - 8.5)));                      // öğretici çukur (güneyi denize açık)
  const cos = x / (d || 1); h = K(h, K(-4.3, -2.35, Y(.88, .965, cos)), Y(40.5, 46.8, d));
  const M = MAGARA, tun = x < M.tx0 + 4 && x > M.x ? Math.abs(z - M.tz) : 99, oda = Math.hypot(x - M.x, z - M.z);
  const oy = Math.max(1 - Y(2.9, 4.1, tun), 1 - Y(M.r + .5, M.r + 1.7, oda)); return K(h, Math.min(h, M.taban), oy);
}
