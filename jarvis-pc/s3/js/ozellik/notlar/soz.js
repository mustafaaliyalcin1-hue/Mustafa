// notlar, yapılacak ve zaman özelliklerinin ana.js dosyaları için ortak söz işleri. Saf: tarayıcı gerekmez (dinleSonra dışında).
import { duz } from '../metin.js';
const UC_NOKTA = /^[\s:,;.“”"'‘’`\-–]+|[\s:,;“”"‘’`\-–]+$/g;
// Yalınlaşmış bir parçanın ("ekmek almayi") söylendiği hâli ("ekmek almayı"): Türkçe harfler, büyük harf ve virgüller geri gelir.
export function hamAl(ham, parca) {
  const ilk = parca; parca = duz(parca); if (!parca) return ''; const K = String(ham).split(/\s+/).filter(Boolean); let s = ''; const yer = [];
  for (const k of K) { const d = duz(k); if (!d) { yer.push(null); continue; } if (s) s += ' '; yer.push([s.length, s.length + d.length]); s += d; }
  let i = (' ' + s + ' ').lastIndexOf(' ' + parca + ' '); if (i < 0) return ilk; const j = i + parca.length;
  let a = -1, b = -1; yer.forEach((y, n) => { if (!y) return; if (a < 0 && y[1] > i) a = n; if (y[0] < j) b = n; }); while (b + 1 < K.length && !yer[b + 1]) b++; // sondaki emoji de söze aittir
  return K.slice(a, b + 1).join(' ').replace(UC_NOKTA, '').replace(/[.…]+$/, '');
}
export const buyukBas = s => s ? s[0].toLocaleUpperCase('tr-TR') + s.slice(1) : s;
// iki sözcük aynı kökten mi: "ekmeği"–"ekmek", "çayı"–"çay", "almayı"–"almak"
export const ayniKok = (a, b) => { if (a === b) return true; const en = Math.min(a.length, b.length); let n = 0; while (n < en && a[n] === b[n]) n++; return n >= 2 && n >= en - (en > 3 ? 1 : 0) && Math.max(a.length, b.length) - n <= 6; };
const BOS = new Set('bir bu su o ve ile de da diye icin not notu notunu notum hakkinda ilgili olan en'.split(' '));
export const kokler = s => duz(s).split(' ').filter(k => k && !BOS.has(k));
// Nesne hâlini yalına indirir: "çöpü atmamı" → "çöpü atmak", "annemi aramayı" → "annemi aramak", "çöpü" → "çöp", "ilacı" → "ilaç", "diziyi" → "dizi"
const ZATEN = /(?:^|\s)(toplantı|randevu|parti|taksi|dizi|kapı|arı|kutu|sürü|ütü|tatlı|çorbası|listesi|salı|kahvaltı|yazı|şarkı|suşi|köri|kuzu|soru|konu|okulu|yazılı|yoklaması|pili|sınavı|maçı var)$/iu;
export function yalinAd(s) {
  s = String(s || '').trim(); if (!s || ZATEN.test(s) || /[aeıioöuü]s[ıiuü]$|\S\s+suyu$/iu.test(s)) return s; // "Türk kahvesi" zaten yalın
  for (const [r, y] of [[/[’'](?:[yn]?[ıiuü])$/u, ''], [/m([ae])(?:m|n)?y?[ıi]$/u, 'm$1k'], [/((?:^|\s)(?!su)[^aeıioöuü\s]*[aeıioöuü]y|saray|olay|alay|tramvay|uzay)[ıiuü]$/iu, '$1'], [/([aeıioöuü])y[ıiuü]$/u, '$1'], [/([aeıioöuü])ğ[ıiuü]$/u, '$1k'], [/([aeıioöuü])c[ıiuü]$/u, '$1ç'], [/([aeıioöuü])b[ıiuü]$/u, '$1p']]) if (r.test(s)) return s.replace(r, y);
  return s.replace(/(\S{2,}[^aeıioöuü\s’'])[ıiuü]$/u, '$1');
}
// 0..1: sorulan sözcüklerin ne kadarı metinde geçiyor
export function uyum(soru, metin) { const a = kokler(soru), b = kokler(metin); return a.length ? a.filter(x => b.some(y => ayniKok(x, y))).length / a.length : 0; }
// Jarvis soruyu söyleyip bitirince kulağı aç (yalnız eşleşmiş gözlükte; yazıya çevirme orada çalışır)
export function dinleSonra(J, hala) {
  if (!J.durum.xr || !J.durum.eslesti) return; let z = 0; const birak = J.bus.on('konus:bitti', () => { clearTimeout(z); birak(); setTimeout(() => { if (hala() && !J.panel?.onay && J.durum.jarvis !== 'dinliyor' && !J.ses?.mesgul?.()) J.bus.emit('dinle:basla', { kaynak: 'soru' }); }, 350); });
  z = setTimeout(birak, 15000);
}
export { duz };
