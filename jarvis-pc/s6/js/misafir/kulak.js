// MİSAFİRİN KULAĞI: sözü tarayıcının kendi konuşma tanıma hizmeti yazıya çevirir (Chrome'da Google, Edge'de Microsoft). Mali'nin sunucusu ve kotası kullanılmaz.
// kulak.js ile aynı yüz: aynı olaylar, aynı işlevler. Yalnız "Konuş" düğmesi, boşluk tuşu ve el hareketiyle dinler; sürekli dinleme ("Hey Jarvis") yoktur.
const SR = () => globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
export const sesVar = () => typeof SR() === 'function';
const HATA = { 'not-allowed': 'Mikrofon izni kapalı. Adres çubuğundaki kilit simgesinden izin ver ya da yaz.', 'service-not-allowed': 'Bu tarayıcı sesi yazıya çevirmiyor. Enter’a bas, yaz.', 'audio-capture': 'Mikrofon bulunamadı. Enter’a bas, yaz.', network: 'Tarayıcının konuşma hizmetine ulaşılamadı. Yazarak devam et.', 'language-not-supported': 'Bu tarayıcı Türkçe dinleyemiyor. Enter’a bas, yaz.' };
export default function kur(J) {
  const { bus, durum } = J; let d = null, kapali = '';
  const bildir = (metin, tur = 'uyari') => bus.emit('bildirim', { metin, tur, sure: 6 });
  function kapat() { if (!d) return null; const ben = d; d = null; clearTimeout(ben.z); durum.seviye = 0; bus.emit('kulak:bitti'); return ben; }
  function basla({ kaynak = 'dugme' } = {}) {
    if (d || !durum.xr) return; if (!sesVar() || kapali) { if (kaynak === 'dugme') bildir(kapali || HATA['service-not-allowed']); return; }
    bus.emit('konus:sus', {}); const r = new (SR())(), ben = d = { r, metin: '', son: false, z: 0 }; r.lang = 'tr-TR'; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
    r.onresult = e => { if (d !== ben) return; ben.metin = [...e.results].map(s => s[0].transcript).join(' ').replace(/\s+/g, ' ').trim(); ben.son = e.results[e.results.length - 1].isFinal; if (ben.metin && !ben.son) bus.emit('altyazi', { kim: 'mali', metin: ben.metin, bitti: false }); };
    r.onerror = e => { if (d !== ben || e.error === 'no-speech' || e.error === 'aborted') return; if (/not-allowed|language/.test(e.error)) kapali = HATA[e.error]; kapat(); if (durum.jarvis === 'dinliyor') J.durumAyarla('bos'); bus.emit('kulak:hata', { neden: e.error }); bildir(HATA[e.error] || 'Seni duyamadım. Yazarak da söyleyebilirsin.'); };
    r.onend = () => { if (d !== ben) return; kapat(); if (durum.jarvis === 'dinliyor') J.durumAyarla('bos'); if (ben.metin) bus.emit('sor', { metin: ben.metin, kaynak: 'ses' }); else bildir('Seni duyamadım.', 'bilgi'); };
    J.durumAyarla('dinliyor'); ben.z = setTimeout(() => { try { r.stop(); } catch { /* bitmiş */ } }, 15000);
    try { r.start(); } catch { kapat(); J.durumAyarla('bos'); return; }
    bus.emit('kulak:basladi', { kaynak, onay: false }); bus.emit('efekt', { ad: 'dinle', guc: 1 });
  }
  function iptal() { const b = kapat(); try { b?.r.abort(); } catch { /* bitmiş */ } if (durum.jarvis === 'dinliyor') J.durumAyarla('bos'); }
  bus.on('dinle:basla', basla); bus.on('dinle:bitir', () => { try { d?.r.stop(); } catch { /* bitmiş */ } }); bus.on('dinle:iptal', iptal); bus.on('xr:bitti', iptal);
  return { sesVar, hazirla: async () => true, birak: iptal, dinliyor: () => !!d, uyandirmaHazir: () => false, bilgiIste() {}, son: null, sezici: 'tarayici', suzgec: null,
    tick() { if (d) durum.seviye = 0.22 + 0.16 * Math.abs(Math.sin(J.zaman * 5)) + (d.metin ? 0.12 : 0); } };
}
