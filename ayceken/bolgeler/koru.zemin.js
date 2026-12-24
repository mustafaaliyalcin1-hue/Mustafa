// AYÇEKEN · Yosun Korusu zemini: çekikte kuruyan deniz dibi (~−3), kök tepecikleri ve adacıklar. Saf fonksiyon (yerel koordinat).
// [x, z, üst yükseklik, düzlük yarıçapı, etek yarıçapı]
export const TEPELER = [
  [-32, 3, 5.2, 5.5, 19],     // giriş tepesi (kontrol taşı; kabarıkta da kuru)
  [4, 0, 1.2, 9, 17.5],       // yaşlı ağacın kök yığını
  [32, -4, 5.1, 6, 18],       // doğu sırtı (paslının yeri)
  [-13, -17, 2.3, 2.6, 10.5], // kuzeybatı adacığı
  [15, 17, 1.5, 2.6, 9.5],    // yaylanan yaprakların altındaki dinlenme adacığı
  [-27, -29, 1.2, 2.4, 9],    // kuzeybatı kıyı tümseği
  [2, 39, 1.8, 2.4, 9.5],     // güney tümseği
];
export function zemin(lx, lz, a, { gurultu, fbm, yumusak, karis }) {
  let h = -3 + (fbm(lx * .07 + 11, lz * .07 - 4) - .5) * 1.1 + (gurultu(lx * .31, lz * .31) - .5) * .22;
  for (const [x, z, y, rp, rf] of TEPELER) {
    const d = Math.hypot(lx - x, lz - z) + (gurultu(lx * .22 + x, lz * .22) - .5) * .9, q = Math.min(1, Math.max(0, (d - rp) / (rf - rp))), k = 1 - (q * .5 + yumusak(0, 1, q) * .5);   // yarı doğrusal yamaç: hiçbir yerde kaymaz
    if (k > 0) h = Math.max(h, karis(-3.2, y, k) + (gurultu(lx * .4, lz * .4) - .5) * .16 * k);
  }
  // kök mağarasının tabanı ve dev kabuğun çukuru: ortada su altında kalsın diye biraz derin (çekik deniz −4, yine kuru)
  h = karis(h, -3.5, 1 - yumusak(6, 10, Math.hypot(lx + 14, lz - 28)));
  h = karis(h, -3.72, 1 - yumusak(2.6, 6, Math.hypot(lx - 36, lz - 21)));
  return h;
}
