// Yapılacaklar: kalıcı liste (localStorage 'yapilacak') ve dokununca tiklenen panel.
import { baglam, enIyi } from './komut.js';
import { hamAl, buyukBas, yalinAd, dinleSonra } from '../notlar/soz.js';
const ID = 'yapilacak', ANAHTAR = 'yapilacak', EN_COK = 200, INIS = 900; // ms: tiklenen satır bu kadar yerinde kalır, sonra alta iner
const AD = /(?:^|\s)(?:ekmek|yemek|çakmak|kaymak|basamak)$/iu, FIIL = { test: s => /m[ae]y[ıi]$|m[ae]k$|m[ae]m[ıi]$/iu.test(s) && !AD.test(s) }, SAYI = ['', 'Bir', 'İki', 'Üç', 'Dört', 'Beş', 'Altı', 'Yedi', 'Sekiz', 'Dokuz', 'On'];
// "süt, yumurta ve peynir" → 3 öğe; "ekmek ve süt almayı" → 1 öğe; "ekmek almayı ve çöpü atmayı" → 2 öğe
export function bol(metin) {
  const P = String(metin).split(/\s*[,;]\s*(?:ve\s+|bir de\s+)?|\s+(?:ve|bir de|ayrıca)\s+/iu).map(x => x.trim().replace(/\s+(?:da|de)$/iu, '')).filter(Boolean); if (P.length < 2) return [duzelt(metin)].filter(Boolean);
  const f = P.map(p => FIIL.test(p)); if (f.at(-1) && !f.slice(0, -1).every(Boolean)) return [duzelt(metin)]; return P.map(duzelt).filter(Boolean);
}
const duzelt = s => { s = String(s).trim().replace(/^(?:şunu|bunu|şunları|bir de)\s+/iu, '').replace(/[.…:]+$/, ''); return buyukBas(FIIL.test(s) ? yalinAd(s) : s).slice(0, 160); };

export default function kur(J, O) {
  const oku = () => baglam.liste().filter(o => o && o.metin), yaz = L => { J.ayar.set(ANAHTAR, L.slice(0, EN_COK)); const p = J.panel._acik.get(ID); if (p) p.kirli = true; }, acik = () => J.panel.acikMi(ID), goster = () => { if (!acik()) J.panel.ac({ id: ID, tur: ID, veri: {} }); else if (!J.durum.hud) J.bus.emit('hud:ac', { kaynak: ID }); };
  let sayac = 0; const kalan = L => L.filter(o => !o.bitti), dizi = A => A.length > 1 ? A.slice(0, -1).join(', ') + ' ve ' + A.at(-1) : A[0] || '', kucuk = s => /^\p{Lu}\p{Lu}|^\S+[’']/u.test(s) ? s : s[0].toLocaleLowerCase('tr-TR') + s.slice(1);
  const yenile = () => { const p = J.panel._acik.get(ID); if (p) p.kirli = true; };
  function isaretle(id, bitti) { yaz(oku().map(o => o.id === id ? { ...o, bitti: bitti ? Date.now() : undefined } : o)); O.efekt(bitti ? 'onay' : 'birak', J.panel._acik.get(ID)?.grup.position, 0.9); if (bitti) setTimeout(yenile, INIS + 30); }
  const sirala = L => { const n = Date.now(), alt = o => o.bitti && n - o.bitti > INIS; return [...L.filter(o => !alt(o)), ...L.filter(alt).sort((a, b) => b.bitti - a.bitti)]; };
  function soruKapat() { baglam.soru = null; if (acik()) J.panel.guncelle({ id: ID, veri: { soru: null } }); }
  J.panel.turEkle(ID, { gen: 680, enCok: 520, baslik: () => { const L = oku(), n = kalan(L).length; return !L.length ? 'Yapılacaklar' : n ? `Yapılacaklar · ${n} iş` : 'Yapılacaklar · hepsi bitti'; },
    ciz(k, v) {
      const L = oku(), c = k.x; let y = 6; if (v.soru) { y = k.paragraf('Bütün liste silinsin mi?', k.sol, 14, k.g, { f: 'dar', px: 40, renk: J.tema.amber }) + 10; k.dugme('Hepsini sil', k.sol, y, k.g / 2 - 10, 68, () => O.de(isler.hepsiEvet().soz), { renk: J.tema.uyari }); k.dugme('Vazgeç', k.sol + k.g / 2 + 10, y, k.g / 2 - 10, 68, () => soruKapat()); y += 84; k.cizgi(k.sol, y, k.sag, y); }
      if (!L.length) return k.paragraf('Liste boş.\n“Listeye süt ve yumurta ekle” diyebilirsin.', k.sol, y + 10, k.g, { renk: '#b4d3de', px: 34 }) + 10;
      for (const o of sirala(L)) {
        const b = !!o.bitti, ss = k.satirlar(o.metin, k.g - 74 - (b ? 62 : 0), 'ince', 36), h = Math.max(68, ss.length * 46 + 20), x = k.sol + 66; k.kutu(k.sol + 2, y + (h - 42) / 2, 42, 42, { dolu: b ? 'rgba(93,255,176,0.14)' : 'rgba(55,200,255,0.10)', kenar: b ? J.tema.onay : J.tema.buz, k: 8, kal: 2.6 }); if (b) k.isaret('onay', k.sol + 23, y + h / 2, 13, J.tema.onay);
        let yy = y + (h - ss.length * 46) / 2 + 34; for (const s of ss) { const w = k.yaz(s, x, yy, { f: 'ince', px: 36, renk: b ? '#8fb0bc' : J.tema.yazi }); if (b) k.cizgi(x - 4, yy - 11, x + w + 4, yy - 11, '#8fb0bc', 2.4); yy += 46; }
        if (b) { k.isaret('carpi', k.sag - 22, y + h / 2, 11, '#b4d3de'); k.alan(k.sag - 50, y + 4, 50, h - 8, () => { sil([o]); }); } k.alan(k.sol, y + 2, k.g - (b ? 72 : 0), h - 4, () => isaretle(o.id, !b)); y += h; k.cizgi(k.sol, y, k.sag, y, 'rgba(55,200,255,0.12)');
      } return y + 6;
    },
    dugmeler: () => oku().some(o => o.bitti) ? [{ ad: 'temizle', yazi: 'Bitenleri temizle', is: () => bitenler() }] : [] });
  function sil(S) { const id = new Set(S.map(o => o.id)), L = oku(); yaz(L.filter(o => !id.has(o.id))); O.efekt('kapa', null, 0.6); }
  function bitenler() { const B = oku().filter(o => o.bitti); if (B.length) sil(B); return B.length; }
  const yokSoz = (ham, kim) => ({ soz: `Listede “${hamAl(ham, kim)}” diye bir iş bulamadım.` });
  const isler = {
    vazgec: () => ({ soz: 'Tamam.' }), sorEkle() { baglam.soru = { tur: 'ekle', son: Date.now() + 25000 }; dinleSonra(J, () => !!baglam.soru); return { soz: 'Ne ekleyeyim?' }; },
    ekle({ kim, ham, tam }) {
      const M = bol(tam ? String(ham).replace(/\s+ekle[.!]?$/iu, '') : hamAl(ham, kim)), L = oku(); if (!M.length) return { soz: 'Neyi ekleyeceğimi duyamadım.' }; const yeni = M.filter(m => !kalan(L).some(o => o.metin.toLocaleLowerCase('tr-TR') === m.toLocaleLowerCase('tr-TR')));
      if (L.length + yeni.length > EN_COK) return { soz: 'Liste dolu. Önce bitenleri temizle.' }; yaz([...L, ...yeni.map(metin => ({ id: 'y' + Date.now() + sayac++, metin, t: Date.now() }))]); goster(); O.efekt('tut'); if (!yeni.length) return { soz: 'Zaten listede.' }; if (!yeni.every(m => oku().some(o => o.metin === m))) return { soz: 'Listeye kaydedemedim.' };
      return { soz: yeni.length > 4 ? `${yeni.length} iş ekledim.` : `Ekledim: ${dizi(yeni.map(kucuk))}.` };
    },
    bitti({ kim, ham }) { const A = kalan(oku()), E = enIyi(kim, A); if (!E.length) return enIyi(kim, oku()).length ? { soz: 'O zaten tikli.' } : yokSoz(ham, kim); goster(); if (E.length > 1) return { soz: `${SAYI[E.length] || E.length} iş uyuyor: ${dizi(E.slice(0, 3).map(o => kucuk(o.metin)))}. Ekrandan dokun.` }; isaretle(E[0].id, true); const n = kalan(oku()).length; return { soz: n ? `Tikledim. ${n === 1 ? 'Bir iş kaldı' : n + ' iş kaldı'}.` : 'Tikledim. Liste bitti, eline sağlık Mali.' }; },
    hepsiBitti() { const t = Date.now(), L = oku(); if (!kalan(L).length) return { soz: 'Bekleyen iş yok.' }; yaz(L.map(o => o.bitti ? o : { ...o, bitti: t })); setTimeout(yenile, INIS + 30); goster(); O.efekt('onay'); return { soz: 'Hepsini tikledim. Eline sağlık Mali.' }; },
    geri({ kim, ham }) { const E = enIyi(kim, oku().filter(o => o.bitti)); if (!E.length) return yokSoz(ham, kim); isaretle(E[0].id, false); goster(); return { soz: 'Tikini kaldırdım.' }; },
    sil({ kim, ham }) { const E = enIyi(kim, oku()); if (!E.length) return yokSoz(ham, kim); goster(); if (E.length > 1) return { soz: `${SAYI[E.length] || E.length} iş uyuyor: ${dizi(E.slice(0, 3).map(o => kucuk(o.metin)))}. Hangisi olduğunu tam söyle.` }; sil(E); return { soz: `Listeden sildim: ${kucuk(E[0].metin)}.` }; },
    goster() { goster(); return { soz: '' }; }, kapat() { J.panel.kapa(ID); return { soz: '' }; },
    oku() { const L = oku(), A = kalan(L); goster(); if (!L.length) return { soz: 'Listen boş.' }; if (!A.length) return { soz: 'Bekleyen iş yok, hepsi bitmiş.' }; return { soz: `${A.length === 1 ? 'Bir iş var' : A.length + ' iş var'}: ${dizi(A.slice(0, 5).map(o => kucuk(o.metin)))}${A.length > 5 ? `, ${A.length - 5} tane de ekranda` : ''}.` }; },
    bitenler() { const n = bitenler(); return { soz: n ? `${n === 1 ? 'Biten işi' : n + ' biten işi'} temizledim.` : 'Temizlenecek biten iş yok.' }; },
    hepsi() { const n = oku().length; if (!n) return { soz: 'Liste zaten boş.' }; const ben = baglam.soru = { tur: 'hepsi', son: Date.now() + 25000 }; J.panel.ac({ id: ID, tur: ID, veri: { soru: true } }); setTimeout(() => { if (baglam.soru === ben) soruKapat(); }, 25000); dinleSonra(J, () => baglam.soru === ben); return { soz: `Listede ${n} iş var. Hepsini sileyim mi?` }; },
    hepsiEvet() { soruKapat(); sil(oku()); return { soz: 'Listeyi temizledim.' }; }, hepsiHayir() { soruKapat(); return { soz: 'Tamam, duruyor.' }; },
  };
  J.bus.on('panel:kapandi', ({ id }) => { if (id === ID && baglam.soru?.tur === 'hepsi') baglam.soru = null; });
  return { acik, yap(k) { if (!/^hepsi(?:Evet|Hayir)?$/.test(k.is)) { if (baglam.soru?.tur === 'hepsi') soruKapat(); baglam.soru = null; } return isler[k.is]?.(k) || { soz: '' }; } };
}
