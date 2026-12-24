// AYÇEKEN · Kör Burun zemini: kenarları yükselen düz arena, iki yay hendek (çekikte kuru siper), batı ve güneydoğu girişleri.
// Açılar atan2(lz, lx). boss.js ve burun.js aynı ölçüleri kullanır.
export const YER = { taban: 2, dibi: -1.7, hendekR: 14.6, hendekYari: 1.5, hendekler: [{ a: -.8, w: .62 }, { a: 2.12, w: .5 }], girisler: [{ a: 3.07 }, { a: 1.2 }],
  siperR: 12.6, siperler: [.12, .74, 1.58, 3.55, 4.25] };
const aciFark = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export function hendekte(lx, lz) { const r = Math.hypot(lx, lz), a = Math.atan2(lz, lx); if (Math.abs(r - YER.hendekR) > 3) return false; return YER.hendekler.some(h => Math.abs(aciFark(a, h.a)) < h.w); }
export function zemin(lx, lz, a, { fbm, yumusak, karis }) {
  const r = Math.hypot(lx, lz), ac = Math.atan2(lz, lx), n = fbm(lx * .13 + 40, lz * .13 - 7), T = YER.taban;
  let y = T + (n - .5) * .12;
  // çevre sırtı: 19 m'den başlayıp yürünebilir eğimle 5 m üstüne çıkar, dışta kayalık olur
  y += yumusak(18.4, 25, r) * (3.3 + n * 1.2) + yumusak(25, 28.5, r) * (n * 5 - 1.4) - yumusak(28.5, 32, r) * 5;
  for (const g of YER.girisler) { const c = Math.cos(g.a), s = Math.sin(g.a), ileri = lx * c + lz * s, yan = Math.abs(lz * c - lx * s); if (ileri > 10) { const yol = karis(T, -1.9, yumusak(19, 31, ileri)); y = karis(yol, y, yumusak(3.6, 8.5, yan)); } }
  for (const h of YER.hendekler) { const boy = (h.w - Math.abs(aciFark(ac, h.a))) * YER.hendekR, k = (1 - yumusak(YER.hendekYari, YER.hendekYari + 1.3, Math.abs(r - YER.hendekR))) * Math.min(1, Math.max(0, boy / 4.6)); y = karis(y, YER.dibi, k); }
  return y;
}
