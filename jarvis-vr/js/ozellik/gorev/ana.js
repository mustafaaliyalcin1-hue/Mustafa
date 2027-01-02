// GÖREVLER: savunma, refleks, boks, kaleci, meteor. Her oyunun gövdesi kendi dosyasında, ilk kullanımda iner. Kabuk (zorluk, geri sayım, puan, en iyi, sonuç) kabuk.js'te.
import { sesKur, isiklarKur, renkler, Yer } from '../oyun/ortak.js';
import { Kabuk, rekorOku } from './kabuk.js';
import { Eller } from './elcek.js';
const YUKLE = { savunma: () => import('./savunma.js'), refleks: () => import('./refleks.js'), boks: () => import('./boks.js'), kaleci: () => import('./kaleci.js'), meteor: () => import('./meteor.js') };

export default function kur(J, O) {
  let acikMi = false, S = null, E = null, yer = null, eller = null, oyun = null, kabuk = null, ad = '', no = 0, temaSil = null; const R = {}, M = {}, soylendi = new Set();
  function ac() { if (acikMi) return; acikMi = true; S = sesKur(J); E = isiklarKur(J); Object.assign(R, renkler(J)); yer = new Yer(J); eller = new Eller(J, O); temaSil = J.bus.on('tema:degisti', () => { Object.assign(R, renkler(J)); kabuk?.tema(); oyun?.tema?.(J.tema); }); }
  const oyunSil = () => { oyun?.birak(); kabuk?.birak(); oyun = kabuk = null; ad = ''; };
  function kapat() { no++; if (!acikMi) return; acikMi = false; temaSil?.(); oyunSil(); E.birak(); S.birak(); E = S = yer = eller = temaSil = null; }
  const kendinKapat = () => { if (!acikMi) return; kapat(); O.efekt('kapa'); O.bitti('gorev'); };
  async function oyna(is) {
    const n = ++no, a = is.oz; ac(); const m = M[a] ||= await YUKLE[a](); if (n !== no || !acikMi) return { soz: '' }; // beklerken kapandı ya da başka oyun istendi
    const ayni = ad === a; if (!ayni) { oyunSil(); E.sil(); ad = a; kabuk = new Kabuk(J, O, S, yer, m.ayar, kendinKapat); oyun = m.default({ J, O, S, E, R, yer, eller, kabuk }); kabuk.oyun = oyun; }
    if (is.zorluk) kabuk.basla(is.zorluk); else if (is.basla) kabuk.basla(); else kabuk.hazir(); const ilk = !soylendi.has(a); soylendi.add(a); return { soz: ilk ? m.ayar.soz : m.ayar.her || '' };
  }
  function tick(dt) { if (!acikMi) return; yer.tick(dt); eller.tick(); E.basla(); if (oyun) { oyun.tick(dt, kabuk.durum === 'oyna' && !O.duraklat()); if (acikMi && kabuk) kabuk.tick(dt); } E?.bitir(); }
  function puanSoz() { const o = kabuk.o, r = rekorOku(J, o.ad, kabuk.zorluk), B = o.az ? 'milisaniye' : o.birim, p = kabuk.durum === 'son' ? kabuk.ozet.puan : kabuk.durum === 'oyna' ? kabuk.puan : 0;
    if (kabuk.durum === 'hazir' || kabuk.durum === 'say' || (o.az && !p)) return r ? `${{ kolay: 'Kolayda', orta: 'Ortada', zor: 'Zorda' }[kabuk.zorluk]} en iyin ${r} ${B}.` : 'Bu seviyede henüz kaydın yok.'; return `${p} ${B}${r && (o.az ? r < p : r > p) ? `, en iyin ${r}` : ''}.`; }
  function yap(is) {
    if (is.is === 'kapat') { kapat(); return { soz: '' }; } if (is.is === 'oyna') return oyna(is); if (!kabuk) return { soz: '' };
    if (is.is === 'yeniden') { kabuk.basla(); return { soz: '' }; } if (is.is === 'puan') return { soz: puanSoz() }; if (is.is === 'zorlukSec') { kabuk.hazir(); return { soz: '' }; }
    if (is.is === 'zorluk') { const Z = ['kolay', 'orta', 'zor'], i = Z.indexOf(kabuk.zorluk), z = is.adim ? Z[O.kis(i + is.adim, 0, 2)] : is.zorluk; if (is.adim && z === kabuk.zorluk) return { soz: is.adim > 0 ? 'Zaten en zoru bu Mali.' : 'Zaten en kolayı bu.' }; kabuk.basla(z); return { soz: '' }; }
    return { soz: '' };
  }
  return { yap, kapat, tick, acik: () => acikMi, _: { get oyun() { return oyun; }, get kabuk() { return kabuk; }, get ad() { return ad; }, get yer() { return yer; }, get eller() { return eller; } } };
}
