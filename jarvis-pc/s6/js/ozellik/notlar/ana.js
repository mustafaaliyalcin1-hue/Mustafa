// Notlar: okuma, arama, silme, sabitleme. Veri panel.js'de (J.panel.notlar, localStorage 'notlar').
import { baglam } from './komut.js';
import { hamAl, buyukBas, uyum, dinleSonra } from './soz.js';
export default function kur(J, O) {
  const N = J.panel.notlar, ID = 'notlar', SIRA = ['Bir', 'İki', 'Üç', 'Dört', 'Beş'];
  let silinen = []; // {not, i}: "geri al"
  const ac = (ek = {}) => J.panel.ac({ id: ID, tur: 'notlar', veri: ek }), kisa = (m, n = 180) => { m = String(m).replace(/\s+/g, ' ').trim(); return m.length > n ? m.slice(0, n).replace(/\s\S*$/, '') + ', devamı ekranda' : m.replace(/[.\s]+$/, ''); };
  const soruKapat = () => { if (baglam.soru?.tur === 'hepsi' && J.panel.acikMi(ID)) J.panel.guncelle({ id: ID, veri: { soru: null } }); baglam.soru = null; };
  const bul = ara => N.liste().map(n => [uyum(ara, n.metin), n]).filter(([p]) => p >= 0.6).sort((a, b) => b[0] - a[0]);
  function sec({ sira, ara, ham }) { // → {n} ya da {soz}
    const L = N.liste(); if (!L.length) return { soz: 'Hiç notun yok.' }; if (sira) return L[sira - 1] ? { n: sira === 1 ? L[0] : L[sira - 1] } : { soz: `O kadar not yok, ${L.length} notun var.` };
    const E = bul(ara), en = E.filter(([p]) => p === E[0][0]).map(([, n]) => n); if (!en.length) return { soz: `“${hamAl(ham, ara)}” geçen bir not bulamadım.` }; return en.length === 1 ? { n: en[0] } : { cok: en };
  }
  const cokSoz = (L, is) => { ac({ idler: L.map(n => n.id) }); return { soz: `${L.length} not uyuyor, ekranda. ${is} dokun.` }; };
  function yaz(metin) { metin = buyukBas(metin); if (!metin) return { soz: 'Notun metnini duyamadım.' }; J.bus.emit('eylem', { ad: 'not_ekle', veri: { metin } }); return N.liste()[0]?.metin === metin.slice(0, 2000) ? { soz: '' } : { soz: 'Notu kaydedemedim.' }; }
  function sil(L) { const hep = N.liste(), id = new Set(L.map(n => n.id)); silinen = hep.map((n, i) => ({ n, i })).filter(x => id.has(x.n.id)); baglam.silinen = Date.now(); N.yaz(hep.filter(n => !id.has(n.id))); O.efekt('kapa', null, 0.7); }
  const isler = {
    vazgec: () => ({ soz: 'Tamam.' }), sorYaz() { baglam.soru = { tur: 'yaz', son: Date.now() + 25000 }; dinleSonra(J, () => !!baglam.soru); return { soz: 'Ne yazayım?' }; },
    yaz: ({ metin, ham, tam }) => yaz(tam ? String(ham).trim().replace(/[.…]+$/, '') : hamAl(ham, metin)),
    goster() { ac(); return { soz: N.liste().length ? '' : 'Henüz not yok.' }; }, kapat() { J.panel.kapa(ID); return { soz: '' }; },
    oku() { const L = N.liste(); ac(); if (!L.length) return { soz: 'Hiç notun yok.' }; const A = L.slice(0, 5); if (L.length === 1) return { soz: `Bir notun var: ${kisa(L[0].metin, 400)}.` }; return { soz: `${L.length} notun var. ` + A.map((n, i) => `${SIRA[i]}: ${kisa(n.metin)}.`).join(' ') + (L.length > 5 ? ' Kalanı ekranda.' : '') }; },
    okuBir(k) { const L = N.liste(), s = sec(k); if (!s.n) return s; ac({ idler: [s.n.id] }); return { soz: (k.sira === 1 && L.length > 1 ? 'Son notun: ' : '') + kisa(s.n.metin, 500) + '.' }; },
    bul({ ara, ham }) { const E = bul(ara); if (!N.liste().length) return { soz: 'Hiç notun yok.' }; if (!E.length) return { soz: `“${hamAl(ham, ara)}” geçen bir not bulamadım.` }; ac({ idler: E.map(([, n]) => n.id) }); return { soz: E.length === 1 ? `Buldum: ${kisa(E[0][1].metin, 400)}.` : `${E.length} not buldum. İlki: ${kisa(E[0][1].metin)}.` }; },
    sil(k) { const s = sec(k); if (s.cok) return cokSoz(s.cok, 'Silmek istediğine'); if (!s.n) return s; sil([s.n]); if (J.panel.acikMi(ID)) J.panel.guncelle({ id: ID, veri: { idler: null } }); return { soz: `Sildim: ${kisa(s.n.metin, 70).replace(', devamı ekranda', '…')}` }; },
    sabit(k) { const s = sec(k); if (s.cok) return cokSoz(s.cok, 'Sabitlemek istediğinin iğnesine'); if (!s.n) return s; N.degis(s.n.id, { sabit: k.kaldir ? undefined : 1 }); ac(); O.efekt('onay', null, 0.7); return { soz: k.kaldir ? 'Sabitlemeyi kaldırdım.' : 'Sabitledim, en üstte.' }; },
    geri() { if (!silinen.length) return { soz: 'Geri alacak bir not yok.' }; const L = N.liste(); for (const { n, i } of silinen) L.splice(Math.min(i < 0 ? 0 : i, L.length), 0, n); N.yaz(L); const c = silinen.length; silinen = []; baglam.silinen = 0; ac(); return { soz: c > 1 ? `${c} notu geri getirdim.` : 'Notu geri getirdim.' }; },
    hepsi() {
      const n = N.liste().length; if (!n) return { soz: 'Zaten hiç notun yok.' }; baglam.soru = { tur: 'hepsi', son: Date.now() + 25000 }; const ben = baglam.soru;
      ac({ soru: { metin: n === 1 ? 'Tek notun silinsin mi?' : `${n} notun hepsi silinsin mi?`, evet: () => { const c = isler.hepsiEvet(); O.de(c.soz); }, hayir: () => soruKapat() } }); setTimeout(() => { if (baglam.soru === ben) soruKapat(); }, 25000); dinleSonra(J, () => baglam.soru === ben); return { soz: n === 1 ? 'Tek notun var, sileyim mi?' : `${n} notun var. Hepsini sileyim mi?` };
    },
    hepsiEvet() { const L = N.liste(); sil(L); soruKapat(); return { soz: 'Bütün notları sildim. Yanlışsa “notu geri al” de.' }; }, hepsiHayir() { soruKapat(); return { soz: 'Tamam, duruyorlar.' }; },
  };
  J.bus.on('panel:kapandi', ({ id }) => { if (id === ID && baglam.soru?.tur === 'hepsi') baglam.soru = null; });
  return { acik: () => J.panel.acikMi(ID), yap(k) { if (!/^hepsi/.test(k.is)) soruKapat(); return isler[k.is]?.(k) || { soz: '' }; } };
}
