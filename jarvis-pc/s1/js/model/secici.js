// "Modelleri göster" paneli: dokunulan adı açar, açıksa kaldırır.
import { RENK, KUCUK } from '../panel/cizim.js';
import { KATALOG, ESER } from './katalog.js';
const ORNEK = ['“Sedanı göster”', '“Ayır”, “birleştir”', '“Büyüt”, “küçült”', '“Döndür”, “dur”', '“Rengini göster”', '“Kaldır”'];
export const seciciTuru = ({ acikMi, sec }) => ({ gen: 760, enCok: 700, baslik: () => 'Modeller',
  ciz(k) {
    const L = Object.entries(KATALOG), ara = 14, g = (k.g - ara) / 2, h = 70; let y = 12;
    L.forEach(([id, t], i) => { const x = k.sol + (i % 2) * (g + ara), a = acikMi(id); k.kutu(x, y, g, h, { dolu: a ? 'rgba(255,180,84,0.16)' : RENK.kutu, kenar: a ? RENK.amber : RENK.buz, k: 12, kal: 2 }); k.yaz(t.ad, x + 22, y + 46, { px: 33, renk: a ? RENK.amber : RENK.yazi, en: g - (a ? 130 : 44) }); if (a) k.yaz('açık', x + g - 20, y + 45, { px: 25, renk: RENK.amber, hiza: 'right' }); k.alan(x, y, g, h, () => sec(id)); if (i % 2 || i === L.length - 1) y += h + 12; });
    k.cizgi(k.sol, y + 4, k.sag, y + 4); y += 14; ORNEK.forEach((o, i) => { k.yaz(o, k.sol + (i % 2) * (g + ara), y + 30, { px: 28, renk: RENK.buz, en: g }); if (i % 2) y += 40; });
    k.yaz('Tek elle çimdikle: taşı, çevir. İki elle: büyüt. Hızla fırlat: kaldır.', k.sol, y + 30, { px: 26, en: k.g }); y += 42;
    return k.paragraf(ESER, k.sol, y, k.g, { f: 'dar', px: KUCUK, renk: RENK.soluk, ara: 1.25 }) + 6;
  } });
