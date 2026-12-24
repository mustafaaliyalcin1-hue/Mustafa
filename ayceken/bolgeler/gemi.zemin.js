// Gemi Mezarlığı zemini: çamur düzlüğü (≈−3), kıvrılan gelgit kanalları, giriş tepesi (4.9) ve doğu çıkış seti.
export const TEPE = { x: 20.3, z: 27.5, r: 3.4, y: 5 };
const parca = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
export function zemin(lx, lz, a, { gurultu, fbm, yumusak, karis }) {
  const d = Math.hypot(lx, lz);
  let h = -3 + (fbm(lx * .11 + 40, lz * .11 - 12, 3) - .5) * .7;
  // kanallar: çekikte bile su tutar
  const k1 = Math.abs(lx + 13 - Math.sin(lz * .13) * 3 - lz * .12), k2 = Math.abs(lz + 1 + Math.sin(lx * .16) * 2.4 + lx * .05);
  h -= 1.55 * (1 - yumusak(1.2, 4.2, k1)) * yumusak(-22, -15, lz) * (1 - yumusak(30, 38, lz));
  h -= 1.35 * (1 - yumusak(1, 3.6, k2)) * yumusak(-8, -2, lx) * (1 - yumusak(14, 21, lx));
  h = karis(h, a, yumusak(40, 47, d));
  // gövdelerin altında ve çevresinde yığılmış çamur
  const yig = (x, z, dx, dz, L, W, t) => { const px = lx - x, pz = lz - z, u = Math.abs(px * dx + pz * dz), v = Math.abs(px * dz - pz * dx); const k = (1 - yumusak(L, L + 3.5, u)) * (1 - yumusak(W, W + 3, v)); h = karis(h, t, k); };
  yig(-14, -29, 1, 0, 9, 4, -3); yig(9.5, -19.5, .853, .52, 8, 5.5, -3); yig(-26, 5.5, .12, .993, 15, 3.5, -2.8); yig(32, -22, .567, .824, 7.5, 3, -2.9);
  // yollar: giriş ve Kör Burun çıkışı çekikte kuru
  const y1 = parca(lx, lz, 19, -5.5, 50, -3.4), y2 = parca(lx, lz, 23, 30, 27, 46);
  h = karis(Math.max(h, -2.5), h, yumusak(2.5, 6, y1)); h = karis(Math.max(h, -2.4), h, yumusak(3, 7, y2));
  // giriş tepesi: her kademede kuru, eğimi yürünür
  const td = Math.hypot(lx - TEPE.x, lz - TEPE.z) + (gurultu(lx * .3, lz * .3) - .5) * .4, t = TEPE.y - Math.max(0, td - TEPE.r - .3) * .8 - yumusak(0, TEPE.r + 2, td) * .15;
  const f = t - h, y = 1.2; return f > y ? t : f < -y ? h : h + (f + y) * (f + y) / (4 * y);
}
