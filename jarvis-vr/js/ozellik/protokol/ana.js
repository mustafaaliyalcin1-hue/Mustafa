// Kişisel aile yönlendiricisi: sözü ilgili dosyaya verir, Jarvis'in sorusuna gelen cevabı yakalar. Gövdeler ilk kullanımda iner.
import { yalin } from '../metin.js';
import { baglam } from './komut.js';
import { dinleSonra } from '../notlar/soz.js';
import { YANIT, ayrinti } from './soz.js';
const YUKLE = { protokol: () => import('./protokol.js'), duzen: () => import('./duzen.js'), gosterge: () => import('./gosterge.js'), hitap: () => import('./hitap.js'), ozet: () => import('./ozet.js') };
export const PANELLER = ['protokol', 'protokol-duzen', 'protokol-gosterge', 'protokol-hitap', 'protokol-ozet'];

export default function kur(J, O) {
  const P = {}, yuk = {}, { bus } = J; let S = null; // S: bekleyen soru {tur:'evet'|'serbest', son, evet, hayir, cevap, bitti}
  const al = ad => P[ad] ? Promise.resolve(P[ad]) : yuk[ad] ||= YUKLE[ad]().then(m => P[ad] = m.default(J, O, ort)).finally(() => { delete yuk[ad]; });
  const ort = {
    bizden: false, kosu: null, geri: null, P, al,
    soru(s) { ort.soruBirak(); S = { son: Date.now() + (s.sure || 30) * 1000, ...s }; const ben = S; clearTimeout(ort._z); ort._z = setTimeout(() => { if (S === ben) { ort.soruBirak(); s.suresi?.(); } }, (s.sure || 30) * 1000); dinleSonra(J, () => S === ben); return ben; },
    soruBirak() { const s = S; S = null; clearTimeout(ort._z); s?.bitti?.(); }, soruVar: () => !!S,
    tazele(id) { const p = J.panel._acik.get(id); if (p) p.kirli = true; }, panel(id, veri = {}) { if (!J.panel.acikMi(id)) J.panel.ac({ id, tur: id, veri }); else { J.panel.guncelle({ id, veri }); if (!J.durum.hud) bus.emit('hud:ac', { kaynak: id }); } },
    dizi: A => A.length > 1 ? A.slice(0, -1).join(', ') + ' ve ' + A.at(-1) : A[0] || '',
  };
  const soyle = async c => { const r = await c; if (r?.soz) O.de(r.soz); };
  // ---- soru ve çalışan protokol öbür özelliklerden önce bakar ("radyoyu aç" kurulan protokolün adımı olabilir, "evet" yalnız bizim sorumuza gider)
  const asil = J.ozellik.komut; J.ozellik.komut = ham => yakala(ham) || asil(ham);
  function yakala(ham) {
    if (ort.bizden || J.panel?.onay != null) return null; const s = yalin(ham); if (!s) return null;
    if (ort.kosu && YANIT.dur.test(s)) { soyle(ort.kosu.durdur()); return { soz: '' }; }
    if (!S || Date.now() > S.son) return null; const b = S;
    if (b.tur === 'evet') { const e = YANIT.evet.test(s), h = YANIT.hayir.test(s); ort.soruBirak(); if (e) soyle(b.evet()); else if (h) soyle(b.hayir ? b.hayir() : { soz: 'Tamam, duruyor.' }); return e || h ? { soz: '' } : null; }
    const c = b.cevap(s, String(ham).trim()); if (!c) return null; soyle(c); return { soz: '' };
  }
  const kapat = () => { ort.kosu?.sessizce(); ort.soruBirak(); for (const id of PANELLER) J.panel.kapa(id); P.protokol?.birak?.(); };
  bus.on('xr:bitti', kapat); bus.on('onizleme:bitti', kapat);
  const api = {
    acik: () => PANELLER.some(id => J.panel.acikMi(id)), kapat, _P: P, _ort: ort,
    async yap(k) {
      if (k.is === 'izle') { await al('hitap'); return { soz: '' }; } if (k.oz === 'panel') { for (const id of PANELLER) J.panel.kapa(id); O.efekt('kapa'); return { soz: '' }; }
      if (S) ort.soruBirak(); if (k.is === 'soz') { k = { ...k, ...(ayrinti(k.s, k.h) || { is: 'yardim' }) }; } if (k.is === 'geriAl') { const g = ort.geri; ort.geri = null; baglam.silinen = 0; return g ? g() : { soz: 'Geri getirecek bir şey yok.' }; }
      const m = await al(k.oz); return m.yap(k);
    },
    tick(dt) { P.protokol?.tick(dt); },
  };
  return api;
}
