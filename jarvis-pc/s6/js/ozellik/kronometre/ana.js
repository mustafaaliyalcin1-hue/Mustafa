// Kronometre: panel (turlar, düğmeler) + panele takılı akan rakamlar. Süre performance.now ile ölçülür, kare hızından etkilenmez.
import { baglam } from './komut.js';
import { rakamYap } from './rakam.js';
const ID = 'kronometre', UST = 68, EN_COK_TUR = 99;
export const yazSure = ms => { const cs = Math.floor(ms / 10), i = n => String(n).padStart(2, '0'), sn = Math.floor(cs / 100), h = Math.floor(sn / 3600); return (h ? h + ':' : '') + i(Math.floor(sn / 60) % 60) + ':' + i(sn % 60) + ',' + i(cs % 100); };
export const soyle = ms => { const sn = ms / 1000, h = Math.floor(sn / 3600), d = Math.floor(sn % 3600 / 60), s = Math.floor(sn % 60), y = []; if (h) y.push(h + ' saat'); if (d) y.push(d + ' dakika'); if (h || d) { if (s) y.push(s + ' saniye'); } else y.push(sn < 59.9 ? sn.toFixed(1).replace('.', ',').replace(',0', '') + ' saniye' : s + ' saniye'); return y.join(' '); };

export default function kur(J, O) {
  const S = { bas: 0, biriken: 0, calisiyor: false, turlar: [] }; let R = null, pencere = null;
  const gecen = () => S.biriken + (S.calisiyor ? performance.now() - S.bas : 0), yenile = () => { const p = J.panel._acik.get(ID); if (p) p.kirli = true; baglam.calisiyor = S.calisiyor; }, acik = () => J.panel.acikMi(ID);
  J.panel.turEkle(ID, { gen: 600, enCok: 640, baslik: () => 'Kronometre',
    ciz(k) { // üstteki 150 mm akan rakamlara ayrılır
      let y = 168; const L = S.turlar, n = L.length, enIyi = n > 2 ? Math.min(...L.map(t => t.tur)) : -1;
      if (!n) return y; k.cizgi(k.sol, y, k.sag, y); y += 6;
      for (let i = n - 1; i >= Math.max(0, n - 5); i--) { const t = L[i], iyi = t.tur === enIyi; k.yaz('Tur ' + (i + 1), k.sol, y + 36, { px: 30, renk: iyi ? '#ffb454' : '#b4d3de' }); k.yaz(yazSure(t.tur), k.sol + 290, y + 37, { f: 'baslik', px: 36, hiza: 'right', renk: iyi ? '#ffb454' : '#eafaff' }); k.yaz(iyi ? 'en hızlı' : '', k.sol + 306, y + 36, { px: 24, renk: '#ffb454' }); k.yaz(yazSure(t.toplam), k.sag, y + 36, { px: 28, renk: '#b4d3de', hiza: 'right' }); y += 48; }
      return y + 4;
    },
    dugmeler: () => [{ ad: 'calistir', simge: S.calisiyor ? 'duraklat' : 'oynat', yazi: S.calisiyor ? 'Durdur' : gecen() ? 'Devam' : 'Başlat', renk: S.calisiyor ? '#8fe9ff' : '#ffb454', oran: 1.25, is: () => { S.calisiyor ? durdur() : baslat(); } }, { ad: 'tur', yazi: 'Tur', oran: 0.9, is: tur }, { ad: 'sifirla', yazi: 'Sıfırla', is: sifirla }] });
  function goster() { if (!acik()) J.panel.ac({ id: ID, tur: ID }); }
  function baslat() { if (!S.calisiyor) { S.calisiyor = true; S.bas = performance.now(); if (R) R.u.uVur.value = 1; } O.efekt('tut'); yenile(); }
  function durdur() { if (!S.calisiyor) return; S.biriken = gecen(); S.calisiyor = false; O.efekt('birak'); yenile(); }
  function sifirla() { S.biriken = 0; S.bas = performance.now(); S.calisiyor = false; S.turlar.length = 0; O.efekt('kapa', null, 0.5); yenile(); }
  function tur() { if (!S.calisiyor) return false; const t = gecen(), o = S.turlar.at(-1)?.toplam || 0; if (t - o < 250) return false; if (S.turlar.length >= EN_COK_TUR) S.turlar.shift(); S.turlar.push({ tur: t - o, toplam: t }); if (R) R.u.uVur.value = 1; O.efekt('sec', null, 1); yenile(); return true; }
  const yok = { soz: 'Kronometre çalışmıyor.' };
  const isler = {
    ac() { goster(); return { soz: '' }; },
    baslat() { const ilk = !acik(); goster(); if (S.calisiyor) return { soz: 'Kronometre zaten çalışıyor.' }; if (ilk && S.biriken && !S.calisiyor) { S.biriken = 0; S.turlar.length = 0; } baslat(); return { soz: '' }; },
    devam() { goster(); if (!S.calisiyor) baslat(); return { soz: '' }; },
    durdur() { if (!S.calisiyor) return gecen() ? { soz: `Zaten duruyor: ${soyle(gecen())}.` } : yok; durdur(); return { soz: buyuk(soyle(gecen())) + '.' }; },
    tur() { if (!S.calisiyor) return yok; goster(); tur(); return { soz: '' }; },
    sifirla({ baslat: b }) { goster(); sifirla(); if (b) baslat(); return { soz: '' }; },
    kac() { const g = gecen(); return g ? { soz: `${buyuk(soyle(g))} ${S.calisiyor ? 'oldu' : 'tuttu'}.` } : yok; },
    turlar() { const L = S.turlar; if (!L.length) return { soz: 'Henüz tur yok. “Tur” dersen yazarım.' }; goster(); const e = L.reduce((a, b) => b.tur < a.tur ? b : a), i = L.indexOf(e); return { soz: L.length === 1 ? `Bir tur var, ${soyle(e.tur)}.` : `${L.length} tur var. En hızlısı ${i + 1}. tur, ${soyle(e.tur)}. Sonuncusu ${soyle(L.at(-1).tur)}.` }; },
    kapat() { durdur(); S.biriken = 0; S.turlar.length = 0; yenile(); J.panel.kapa(ID); return { soz: '' }; },
  };
  const buyuk = s => s[0].toLocaleUpperCase('tr-TR') + s.slice(1);
  return { acik, yap: is => isler[is.is]?.(is) || { soz: '' }, _S: S,
    tick(dt) {
      const p = J.panel._acik.get(ID); if (p && p !== pencere && p.yuk) { R?.birak(); R = rakamYap(J); pencere = p; p.grup.add(R.mesh); } if (!pencere) return;
      if (pencere.durum === 'bitti' || !pencere.grup.parent) { R.birak(); R = null; pencere = null; return; }
      const u = R.u, q = pencere; R.mesh.position.y = (q.yuk / 2 - UST - 84) / 1000; R.mesh.renderOrder = q.govde.renderOrder + 1; u.uAlfa.value = q.u.uAlfa.value * (q.u.uDag.value ? 0 : 1) * (q.durum === 'sade' ? q.u.uAc.value.y : 1); u.uTara.value = Math.min(1.19, q.u.uTara.value); u.uVur.value *= Math.pow(0.5, dt / 0.14); u.uCalis.value = S.calisiyor ? 1 : 0; R.mesh.visible = u.uAlfa.value > 0.01; if (R.mesh.visible) R.yaz(gecen());
    } };
}
