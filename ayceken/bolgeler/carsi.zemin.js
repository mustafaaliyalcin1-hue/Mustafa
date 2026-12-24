// AYÇEKEN · Batık Çarşı zemini: düz taş sokak tabanı (y≈−3), kuzeyde giriş rampası, hamamda çukur, kıyıda denize iniş.
export function zemin(lx, lz, a, { gurultu, yumusak, karis }) {
  const d = Math.hypot(lx, lz), kutu = (x0, x1, z0, z1, p) => yumusak(x0 - p, x0, lx) * (1 - yumusak(x1, x1 + p, lx)) * yumusak(z0 - p, z0, lz) * (1 - yumusak(z1, z1 + p, lz));
  let h = -3 + (gurultu(lx * .31 + 40, lz * .31) - .5) * .06;
  h = karis(h, -3, 1 - yumusak(11, 14, Math.hypot(lx, lz + 2)));      // meydan dümdüz (mozaik döşeli)
  h = karis(h, -3.4, kutu(-38.5, -25.5, -8, 5, 1.2));                 // hamam çukuru
  const giris = kutu(-9, 5, -60, -40, 5); h = karis(h, -2.7, giris);
  return karis(h, a, yumusak(41, 45.5, d) * (1 - giris));
}
