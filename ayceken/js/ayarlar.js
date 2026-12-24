// AYÇEKEN · ayarlar: doğrulanmış tercihler, 'ayceken:ayar' anahtarında. deger salt okunur gibi kullanılır; değişiklik hep yaz(ad,v) ile.
import { depo } from './kayit.js';
const ORAN = (a, b) => v => { v = typeof v === 'string' && v.trim() ? +v : v; return typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(b, Math.max(a, v)) * 100) / 100 : undefined; };
const EVET = v => typeof v === 'boolean' ? v : undefined;
export const KURAL = { muzik: ORAN(0, 1), efekt: ORAN(0, 1), hassasiyet: ORAN(.2, 3), tersY: EVET, kalite: v => ['oto', 'dusuk', 'orta', 'yuksek'].includes(v) ? v : undefined, titresim: EVET, sarsinti: EVET, solak: EVET, vrKonfor: EVET, vrMercek: EVET, vrAralik: ORAN(54, 74) };
export const varsayilan = telefon => ({ muzik: telefon ? .6 : .7, efekt: .9, hassasiyet: telefon ? 1.15 : 1, tersY: false, kalite: 'oto', titresim: true, sarsinti: true, solak: false, vrKonfor: true, vrMercek: true, vrAralik: 62 });   // vr*: js/vr.js, js/vr-telefon.js
// Bozuk ya da eksik alan varsayılana döner, tanınmayan atılır
export function ayarTemizle(ham, telefon) { const d = varsayilan(telefon); if (ham && typeof ham === 'object') for (const k in KURAL) { const v = KURAL[k](ham[k]); if (v !== undefined) d[k] = v; } return d; }
export function kur(G) {
  let ham = null; try { ham = JSON.parse(depo.al('ayar')); } catch { }
  const deger = ayarTemizle(ham, G.telefon);
  try { if (!ham && matchMedia('(prefers-reduced-motion: reduce)').matches) deger.sarsinti = false; } catch { }
  const A = {
    deger,
    yaz(ad, v) { v = Object.hasOwn(KURAL, ad) ? KURAL[ad](v) : undefined; if (v === undefined) return false; if (deger[ad] === v) return true; deger[ad] = v; depo.koy('ayar', JSON.stringify(deger)); G.yay('ayar', { ad, v }); return true; },
    sifirla() { const d = varsayilan(G.telefon); for (const k in d) A.yaz(k, d[k]); },
  };
  return A;
}
