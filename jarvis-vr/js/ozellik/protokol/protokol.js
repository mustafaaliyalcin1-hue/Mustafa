// Protokoller: kalıcı komut zincirleri. Kurma (tek cümleyle ya da konuşarak), düzenleme, silme (onaylı) ve panel.
import { duz, yalin } from '../metin.js';
import { baglam, bul, liste } from './komut.js';
import { ADIM, YANIT } from './soz.js';
import { adimlaraBol, yasak, YASAK_SOZ, adTemiz, karmaAyir, EN_COK_ADIM, emirYap } from './adim.js';
import { hamAl, uyum } from '../notlar/soz.js';
import { yerelCoz } from '../../beyin.js';
import { modelCoz } from '../../model/komut.js';
import kosucu from './kosu.js';
const ID = 'protokol', LA = 'protokol:liste', GA = 'protokol:gizli', EN_COK = 24, SAYI = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz', 'on'];

export default function kur(J, O, ort) {
  const kosu = kosucu(J, O, ort), dolu = { aktif: null, acik: () => false }; let taslak = null, silinecek = null, secili = null, son = null, yeniId = 0;
  const tam = p => p && { ...p, adim: p.adim || ADIM[p.id] || [] }, hepsi = () => liste().map(tam), al = id => tam(liste().find(p => p.id === id)), kayitli = () => { const L = J.ayar.get(LA, []); return Array.isArray(L) ? L : []; };
  const coz = (m, biz) => { const s = yalin(m), d = { ...dolu, ham: m }; return J.ozellik._L.some(o => { if (!biz && o.ad === ID) return false; try { return !!o.coz(s, d); } catch { return false; } }) || !!yerelCoz(m) || !!modelCoz(m); }, tanir = m => coz(m, true);
  function yaz(p) { const L = kayitli(), i = L.findIndex(x => x.id === p.id), k = { id: p.id, ad: p.ad, adim: p.adim.slice(0, EN_COK_ADIM), t: Date.now() }; if (i >= 0) L[i] = k; else L.unshift(k); J.ayar.set(LA, L.slice(0, EN_COK)); const g = J.ayar.get(GA, []); if (g?.includes?.(p.id)) J.ayar.set(GA, g.filter(x => x !== p.id)); ort.tazele(ID); return !!liste().find(x => x.id === p.id); }
  const goster = (ek = {}) => { ort.panel(ID, { ...ek }); ort.tazele(ID); }, yokSoz = ad => ({ soz: `“${adTemiz(ad)}” diye bir protokolün yok.` }), kimlik = () => 'p' + Date.now() + yeniId++;
  // söylenen adımlar: bölünür, yasaklar ayıklanır → {adim, neden}
  function ayikla(ham) { const { adim, kalan } = adimlaraBol(ham, tanir), iyi = [], neden = []; for (const a of adim) { const y = yasak(a); if (y) neden.push(y); else if (ozAd(a)) neden.push('protokol'); else iyi.push(a); } if (kalan) { const y = yasak(kalan); if (y) neden.push(y); else if (kalan.split(' ').length > 1) iyi.push(emirYap(kalan, tanir)); else if (!iyi.length) neden.push('bos'); } return { adim: iyi, neden: [...new Set(neden)] }; }
  const ozAd = a => { const s = yalin(a); return hepsi().some(p => duz(p.ad) === s); }, nedenSoz = L => L.length ? ' ' + YASAK_SOZ[L[0]] : '';

  // ---------------------------------------------------------------- kaydetme
  function kaydet(t, neden = [], ustune = false) {
    const ayni = hepsi().find(p => p.id !== t.id && duz(p.ad) === duz(t.ad)); if (ayni && !ustune) { taslak = t; goster(); ort.soru({ tur: 'evet', evet: () => kaydet({ ...t, id: ayni.id }, neden, true), hayir: () => { adSor(t); return { soz: 'O zaman başka bir ad söyle.' }; } }); return { soz: `“${ayni.ad}” zaten var. Üstüne yazayım mı?` }; }
    if (!t.id && kayitli().length >= EN_COK) return { soz: 'Yer kalmadı; önce birini sil.' }; const p = { id: t.id || kimlik(), ad: t.ad, adim: t.adim }; taslak = null; ort.soruBirak(); if (!yaz(p)) return { soz: 'Protokolü kaydedemedim.' }; secili = p.id; goster(); O.efekt('sistem-ac'); const baska = coz(p.ad, false);
    return { soz: `Kaydettim: ${p.ad}, ${SAYI[p.adim.length]} adım. ${baska ? `“${p.ad}” başka bir komut da olduğu için “${p.ad} protokolü” de.` : `“${p.ad}” demen yeter.`}${nedenSoz(neden)}` };
  }
  // ---------------------------------------------------------------- konuşarak kurma
  const ADSOR = { tur: 'serbest', sure: 120, suresi() { if (!taslak) return; taslak = null; ort.tazele(ID); O.bildir('Protokol yarım kaldı, kaydetmedim', 'uyari'); } };
  function adSor(t) { taslak = { ...t, ad: '' }; goster(); ort.soru({ ...ADSOR, bitti: () => ort.tazele(ID), cevap(s, ham) { if (YANIT.vazgec.test(s)) return vazgec(); const ad = adTemiz(ham); if (!adOlur(ad)) { adSor(taslak); return { soz: 'O söz başka işe yarıyor, başka bir ad söyle.' }; } taslak.ad = ad; if (taslak.adim.length) return kaydet(taslak); adimSor(); return { soz: `${ad}. İlk adım ne olsun?` }; } }); }
  const adOlur = ad => ad.length > 1 && /\p{L}/u.test(ad) && ad.split(' ').length <= 5 && !['onay', 'protokol', 'bos'].includes(yasak(ad)) && !YANIT.dur.test(yalin(ad));
  function adimSor() { goster(); ort.soru({ ...ADSOR, bitti: () => ort.tazele(ID), cevap(s, ham) {
    if (YANIT.vazgec.test(s)) return vazgec(); if (YANIT.geri.test(s)) { const a = taslak.adim.pop(); adimSor(); return { soz: a ? 'Çıkardım. Yerine ne koyayım?' : 'Henüz adım yok.' }; }
    if (YANIT.tamam.test(s)) { if (taslak.adim.length) return kaydet(taslak); adimSor(); return { soz: 'Daha adım yok. Ne yapayım?' }; }
    const bit = /(?:,| ve)? (?:bu kadar|hepsi bu|o kadar)[.!]?$/iu, { adim, neden } = ayikla(ham.replace(bit, '')); taslak.adim.push(...adim.slice(0, EN_COK_ADIM - taslak.adim.length)); if (adim.length) O.efekt('tut'); if (taslak.adim.length >= EN_COK_ADIM || (bit.test(ham) && taslak.adim.length)) return kaydet(taslak, neden);
    adimSor(); return { soz: !adim.length ? (neden.length ? YASAK_SOZ[neden[0]] : 'Onu anlamadım, bir daha söyler misin?') : taslak.adim.length === adim.length && !neden.length ? 'Tamam. Sıradakini söyle, bitince “bu kadar” de.' : `Ekledim.${nedenSoz(neden)} Sıradaki?` };
  } }); }
  function vazgec() { taslak = null; ort.soruBirak(); ort.tazele(ID); O.efekt('kapa', null, 0.6); return { soz: 'Tamam, kurmuyorum.' }; }

  // ---------------------------------------------------------------- silme: her zaman sorar, 20 saniye içinde geri alınır
  function silSor(metin, is, soz) { silinecek = { metin, evet: () => { silinecek = null; const e = [J.ayar.get(LA), J.ayar.get(GA)]; is(); baglam.silinen = Date.now(); ort.geri = () => { J.ayar.set(LA, e[0]); J.ayar.set(GA, e[1]); goster(); return { soz: 'Geri getirdim.' }; }; O.efekt('kapa', null, 0.7); ort.tazele(ID); return { soz: soz + ' Yanlışsa “geri al” de.' }; } }; const ben = silinecek; goster(); ort.soru({ tur: 'evet', evet: () => ben.evet(), bitti: () => { if (silinecek === ben) silinecek = null; ort.tazele(ID); } }); return { soz: metin }; }
  const sil = p => silSor(`${p.ad} protokolünü sileyim mi?`, () => { J.ayar.set(LA, kayitli().filter(x => x.id !== p.id)); if (p.id.startsWith('hazir-')) J.ayar.set(GA, [...new Set([...(J.ayar.get(GA, []) || []), p.id])]); }, `${p.ad} protokolünü sildim.`);

  // ---------------------------------------------------------------- panel
  function adimCiz(k, a, i, x, y, en, { durum, sil: s } = {}) { const T = J.tema, ss = k.satirlar(a, en - 62 - (s ? 60 : 0), 'dar', 33), h = Math.max(50, ss.length * 40 + 10), r = durum === 'ok' ? T.onay : durum === 'x' ? T.uyari : durum === 'simdi' ? T.amber : T.buz; k.kutu(x, y + 5, 40, 40, { dolu: durum === 'simdi' ? 'rgba(255,180,84,0.22)' : 'rgba(55,200,255,0.10)', kenar: r, k: 8, kal: 2 }); if (durum === 'ok') k.isaret('onay', x + 20, y + 25, 11, T.onay); else if (durum === 'x' || durum === 'atla') k.isaret('carpi', x + 20, y + 25, 10, durum === 'x' ? T.uyari : T.soluk); else k.yaz(String(i + 1), x + 20, y + 36, { f: 'baslik', px: 28, renk: r, hiza: 'center' }); let yy = y + 36; for (const m of ss) { k.yaz(m, x + 56, yy, { px: 33, renk: durum === 'simdi' ? T.amber : T.yazi }); yy += 40; } if (s) { k.isaret('carpi', x + en - 24, y + 25, 11, T.soluk); k.alan(x + en - 54, y, 54, h, s); } return y + h + 4; }
  J.panel.turEkle(ID, { gen: 760, enCok: 640, baslik: () => taslak ? (taslak.ad ? taslak.ad + ' protokolü' : 'Yeni protokol') : 'Protokoller',
    ciz(k) {
      const T = J.tema; let y = 10;
      if (taslak) {
        const t = taslak; if (!t.ad) { y = k.paragraf('Adı ne olsun?', k.sol, y, k.g, { f: 'dar', px: 42, renk: T.amber }); return k.paragraf('Kısa bir ad söyle. Sonra o adı söylediğinde adımlar sırayla yapılacak.', k.sol, y + 4, k.g, { px: 32, renk: T.soluk }) + 12; }
        t.adim.forEach((a, i) => { y = adimCiz(k, a, i, k.sol, y, k.g, { sil: () => { t.adim.splice(i, 1); O.efekt('kapa', null, 0.5); } }); });
        if (t.adim.length < EN_COK_ADIM) { k.kutu(k.sol, y + 5, 40, 40, { kenar: T.amber, k: 8, kal: 2 }); k.isaret('arti', k.sol + 20, y + 25, 9, T.amber); y = k.paragraf(t.adim.length ? 'Sıradaki adımı söyle. Bitince “bu kadar” de.' : 'İlk adımı söyle. Örneğin “radyoyu aç”.', k.sol + 56, y + 4, k.g - 56, { f: 'dar', px: 33, renk: T.amber }) + 10; } return y;
      }
      if (silinecek) { const s = silinecek; y = k.paragraf(s.metin, k.sol, 12, k.g, { f: 'dar', px: 40, renk: T.amber }) + 10; k.dugme('Sil', k.sol, y, k.g / 2 - 10, 68, () => { const e = s.evet; ort.soruBirak(); O.de(e().soz); }, { renk: T.uyari }); k.dugme('Vazgeç', k.sol + k.g / 2 + 10, y, k.g / 2 - 10, 68, () => ort.soruBirak()); y += 86; k.cizgi(k.sol, y, k.sag, y); y += 6; }
      const L = hepsi().sort((a, b) => (b.id === secili) - (a.id === secili)); if (!L.length) return k.paragraf('Hiç protokol yok.\n“Yeni protokol kur” de, adım adım kuralım.', k.sol, y, k.g, { px: 34, renk: T.soluk }) + 10;
      for (const p of L) {
        const c = kosu.calisiyor(p.id), ust = y; k.yaz(p.ad, k.sol, y + 46, { f: 'baslik', px: 42, renk: c || p.id === secili ? T.amber : T.yazi, en: k.g - 280 });
        k.kutu(k.sag - 250, y + 8, 180, 54, { dolu: c ? 'rgba(255,180,84,0.20)' : 'rgba(55,200,255,0.16)', kenar: c ? T.amber : T.buz, k: 10, kal: 2 }); if (c) k.isaret('duraklat', k.sag - 222, y + 35, 11, T.amber); else k.isaret('oynat', k.sag - 222, y + 35, 12, T.buz); k.yaz(c ? 'Durdur' : 'Başlat', k.sag - 200, y + 45, { px: 30 }); k.alan(k.sag - 250, y + 4, 180, 62, () => O.de((c ? kosu.durdur() : calistir(p.id)).soz)); k.isaret('carpi', k.sag - 26, y + 35, 12, T.soluk); k.alan(k.sag - 56, y + 4, 56, 62, () => O.de(sil(p).soz)); y += 72;
        if (c) p.adim.forEach((a, i) => { y = adimCiz(k, a, i, k.sol, y, k.g, { durum: c.durumlar[i] || (i === c.i ? 'simdi' : '') }); });
        else { let x = k.sol; p.adim.forEach((a, i) => { const g = Math.min(k.g - 26, k.olc(a, 'dar', 28) + 34); if (x > k.sol && x + g > k.sag) { x = k.sol; y += 52; } if (i && x === k.sol) { k.isaret('oynat', x + 8, y + 21, 6, T.amber); x += 20; } k.kutu(x, y, g, 42, { dolu: 'rgba(55,200,255,0.10)', k: 7 }); k.yaz(a, x + 17, y + 31, { px: 28, renk: T.soluk, en: g - 30 }); x += g; const s = p.adim[i + 1]; if (s) { if (x + 26 + k.olc(s, 'dar', 28) + 34 <= k.sag) k.isaret('oynat', x + 13, y + 21, 6, T.amber); x += 26; } }); y += 52; }
        y += 8; k.cizgi(k.sol, y, k.sag, y, 'rgba(55,200,255,0.18)'); y += 6; if (ust < 0) break;
      } return y + 2;
    },
    dugmeler: () => taslak ? [{ ad: 'vazgec', yazi: 'Vazgeç', is: () => O.de(vazgec().soz) }, ...(taslak.ad && taslak.adim.length ? [{ ad: 'kaydet', yazi: 'Kaydet', renk: J.tema.onay, is: () => O.de(kaydet(taslak).soz) }] : [])] : [{ ad: 'yeni', simge: 'arti', yazi: 'Yeni protokol', is: () => O.de(isler.kur({}).soz) }] });
  J.bus.on('panel:kapandi', ({ id }) => { if (id === ID && (taslak || silinecek)) { taslak = null; ort.soruBirak(); } });

  function calistir(id) { const p = al(id); if (!p) return { soz: 'O protokol artık yok.' }; if (!p.adim.length) return { soz: `${p.ad} protokolünde adım yok.` }; son = id; return kosu.basla(p); }
  const isler = {
    calistir: ({ id }) => calistir(id), son: () => son && al(son) ? calistir(son) : { soz: 'Daha bir protokol çalıştırmadın.' }, durdur: () => kosu.durdur(), kapat() { J.panel.kapa(ID); return { soz: '' }; },
    bulunmadi: ({ ad, ham }) => { goster(); return { soz: `“${adTemiz(hamAl(ham, ad))}” diye bir protokolün yok. Olanlar ekranda.` }; },
    liste({ soz }) { goster(); const n = hepsi().length; return { soz: soz || (n ? 'Protokollerin burada.' : 'Hiç protokol yok. “Yeni protokol kur” de.') }; },
    yardim() { goster(); return { soz: 'Örneğin “Ben oyun gecesi deyince temayı mor yap, sonra radyoyu aç” de. Ya da “Yeni protokol kur” de, adım adım soralım.' }; },
    icerik({ id }) { const p = al(id); secili = id; goster(); return { soz: `${p.ad}: ${p.adim.map((a, i) => (i ? a[0].toLocaleLowerCase('tr-TR') + a.slice(1) : a)).join(', ')}.` }; },
    kur({ ad, metin, karma, ham }) {
      if (karma) { const k = karmaAyir(hamAl(ham, karma), tanir); ad = k.ad; metin = k.metin; } else { ad = ad && hamAl(ham, ad); metin = metin && hamAl(ham, metin); }
      ad = ad ? adTemiz(ad) : ''; const a = metin ? ayikla(metin) : { adim: [], neden: [] }, t = { ad: '', adim: a.adim.slice(0, EN_COK_ADIM) }; if (ad && !adOlur(ad)) { adSor(t); return { soz: `“${ad}” başka işe yarıyor. Başka bir ad söyle.` }; }
      if (!ad) { adSor(t); return { soz: 'Adı ne olsun?' }; } t.ad = ad; if (t.adim.length) return kaydet(t, a.neden); taslak = t; adimSor(); return { soz: a.neden.length ? `${YASAK_SOZ[a.neden[0]]} Başka ne yapayım?` : `${ad}. İlk adım ne olsun?` };
    },
    devam({ ad, ham }) { const p = tam(bul(ad)); if (!p) return yokSoz(hamAl(ham, ad)); if (p.adim.length >= EN_COK_ADIM) return { soz: 'Bu protokol dolu, en çok on adım olur.' }; taslak = { id: p.id, ad: p.ad, adim: p.adim.slice() }; adimSor(); return { soz: 'Hangi adımı ekleyeyim?' }; },
    adimEkle({ ad, metin, ham }) { const p = tam(bul(ad)); if (!p) return yokSoz(hamAl(ham, ad)); const a = ayikla(hamAl(ham, metin)); if (!a.adim.length) return { soz: a.neden.length ? YASAK_SOZ[a.neden[0]] : 'O adımı anlamadım.' }; const y = [...p.adim, ...a.adim]; if (y.length > EN_COK_ADIM) return { soz: 'Bir protokol en çok on adım olur.' }; yaz({ ...p, adim: y }); secili = p.id; goster(); O.efekt('tut'); return { soz: `${p.ad} protokolüne ekledim, ${SAYI[y.length]} adım oldu.${nedenSoz(a.neden)}` }; },
    adimSil({ ad, metin, ham }) { const p = tam(bul(ad)); if (!p) return yokSoz(hamAl(ham, ad)); if (p.adim.length < 2) return sil(p); let i = p.adim.length - 1; if (metin) { const E = p.adim.map((a, j) => [uyum(metin, a), j]).filter(x => x[0] >= 0.5).sort((a, b) => b[0] - a[0]); if (!E.length) { secili = p.id; goster(); return { soz: 'O adımı bulamadım, adımlar ekranda.' }; } i = E[0][1]; } secili = p.id; return silSor(`“${p.adim[i]}” adımını çıkarayım mı?`, () => yaz({ ...p, adim: p.adim.filter((_, j) => j !== i) }), 'Çıkardım.'); },
    adDegis({ ad, yeni, ham }) { const p = tam(bul(ad)); if (!p) return yokSoz(hamAl(ham, ad)); const y = adTemiz(hamAl(ham, yeni)); if (!adOlur(y)) return { soz: 'O söz başka işe yarıyor, başka bir ad seç.' }; if (hepsi().some(x => x.id !== p.id && duz(x.ad) === duz(y))) return { soz: `“${y}” zaten var.` }; yaz({ ...p, ad: y }); secili = p.id; goster(); O.efekt('onay'); return { soz: `Artık adı ${y}.` }; },
    sil({ ad, ham }) { const p = tam(bul(ad)); return p ? (secili = p.id, sil(p)) : yokSoz(hamAl(ham, ad)); },
    hepsiSil() { const n = hepsi().length; return n ? silSor(`${n} protokolün hepsini sileyim mi?`, () => { const g = hepsi().filter(p => p.id.startsWith('hazir-')).map(p => p.id); J.ayar.set(LA, undefined); J.ayar.set(GA, [...new Set([...(J.ayar.get(GA, []) || []), ...g])]); }, 'Protokollerin hepsini sildim.') : { soz: 'Zaten hiç protokol yok.' }; },
  };
  return { yap(k) { if (silinecek) silinecek = null; if (taslak && !['kur', 'devam'].includes(k.is)) taslak = null; return isler[k.is]?.(k) || { soz: '' }; }, tick: kosu.tick, birak() { taslak = silinecek = null; }, kosu, _: { ayikla, tanir, hepsi, get taslak() { return taslak; } } };
}
