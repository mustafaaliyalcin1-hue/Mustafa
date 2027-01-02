// EŞLEŞME (gözlük içinde): hesap bağlı değilse kodu odada büyük bir panelde gösterir, söyler ve onaylanınca kapanır.
// Kod ve gizli yalnız beyin.js'te; buraya yalnız ekranda görünecek 6 hane gelir.
export const UYGULAMA = 'jarvis-app-ebv9.onrender.com';
export default function kur(J) {
  const { bus, durum } = J, ID = 'eslesme'; let is = false, soylendi = false, kapatti = false, oncekiEs = !!durum.eslesti;
  const acikMi = () => !!J.panel?.acikMi?.(ID), goster = veri => { kapatti = false; J.panel?.ac?.({ id: ID, tur: 'esles', veri: { ...veri, adres: UYGULAMA, yenile: () => { kodGetir(); } } }); };
  async function kodGetir() {
    if (is || J.misafir || durum.eslesti) return; is = true; goster({ durum: 'istek' });
    try { const v = await J.beyin.eslesBaslat(); if (!durum.eslesti && !kapatti) goster({ durum: 'kod', kod: v.kod, bilgisayar: v.bilgisayar, eskiKopru: !!durum.pcBagli && !/^[2-9]/.test(durum.kopruSurum || '') }); }
    catch (e) { if (!durum.eslesti && !kapatti) goster({ durum: 'hata', metin: /deneme|eşleşme/i.test(e?.message || '') ? e.message : 'Sunucudan kod gelmedi. Bilgisayarın internetini kontrol et.' }); }
    finally { is = false; }
  }
  function uyar(yeniden) { if (J.misafir || durum.eslesti || !(durum.xr)) return; if (!soylendi || yeniden) { soylendi = true; bus.emit('konus:klip', { ad: 'eslesmedi' }); } if (!acikMi()) kodGetir(); }
  bus.on('hud:acildi', () => { if (!kapatti) setTimeout(uyar, 500); });
  bus.on('esles:gerekli', () => uyar(true));
  bus.on('panel:kapandi', ({ id }) => { if (id === ID && !durum.eslesti) kapatti = true; }); // kendisi kapattıysa, yeniden sorana kadar açma
  bus.on('xr:bitti', () => { soylendi = false; kapatti = false; J.panel?.kapa?.(ID); });
  bus.on('esles:bitti', v => { if (acikMi() && !durum.eslesti) goster({ durum: v?.durum === 'reddedildi' ? 'red' : 'bitti' }); });
  bus.on('baglanti', b => { const es = !!b.eslesti; if (es && !oncekiEs) { J.panel?.kapa?.(ID); if (durum.xr) { bus.emit('altyazi', { kim: 'jarvis', metin: 'Hesabın bağlandı Mali. Artık hazırım.', bitti: true }); bus.emit('konus:klip', { ad: 'baglandi' }); } } oncekiEs = es; });
  return { kodGetir };
}
