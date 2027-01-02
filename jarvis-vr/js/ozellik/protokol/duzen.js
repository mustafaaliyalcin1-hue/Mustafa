// Ekran düzeni: açık panellerin yeri (bakışına göre), boyu ve kask göstergeleri. Canlı paneller geri kurulur; eskiyecek bilgi panelleri (haber, maç…) kaydedilmez.
import { duz } from '../metin.js';
import { baglam } from './komut.js';
import { adTemiz } from './adim.js';
import { hamAl, ayniKok } from '../notlar/soz.js';
const ID = 'protokol-duzen', AY = 'protokol:duzen', EN_COK = 12, BENIM = 'Düzenim';
// panel türü → yeniden açma yolu
const AC = { saat: J => J.panel.ac({ id: 'saat', tur: 'saat' }), notlar: J => J.panel.ac({ id: 'notlar', tur: 'notlar' }), 'medya-kart': J => J.bus.emit('eylem', { ad: 'panel_ac', veri: { tur: 'medya' } }), yapilacak: J => J.ozellik.calistir('yapilacak', { is: 'goster' }), neler: J => J.ozellik.calistir('neler', { is: 'goster', sessiz: true }), yardim: J => J.panel.ac({ id: 'yardim', tur: 'yardim' }), kronometre: J => J.ozellik.calistir('kronometre', { is: 'ac' }), futbol: J => J.ozellik.calistir('futbol', { is: 'goster', ne: 'hepsi' }) };
const AD = { saat: 'Saat', notlar: 'Notlar', 'medya-kart': 'Müzik', yapilacak: 'Yapılacaklar', neler: 'Yardım', yardim: 'Yardım', kronometre: 'Kronometre', futbol: 'Futbol' };

export default function kur(J, O, ort) {
  const T3 = J.THREE, v = new T3.Vector3(), YUK = new T3.Vector3(0, 1, 0), YON = new T3.Vector3(0, 0, -1); let secili = null, silinecek = null, no = 0;
  const oku = () => { const L = J.ayar.get(AY, []); return Array.isArray(L) ? L.filter(d => d && Array.isArray(d.P)) : []; }, yaz = L => { J.ayar.set(AY, L.length ? L.slice(0, EN_COK) : undefined); ort.tazele(ID); }, yaw = () => { const i = J.bas.ileri; if (Math.abs(i.y) < 0.95) YON.set(i.x, 0, i.z).normalize(); return Math.atan2(-YON.x, -YON.z); };
  const bul = ad => { const L = oku(); if (!ad) return L.find(d => d.ad === BENIM) || (L.length === 1 ? L[0] : null); const s = duz(ad); return L.find(d => duz(d.ad) === s) || L.find(d => duz(d.ad).split(' ').some(x => s.split(' ').some(y => y.length > 2 && ayniKok(x, y)))) || null; };
  const goster = () => { ort.panel(ID); ort.tazele(ID); }, kucuk = s => s[0].toLocaleLowerCase('tr-TR') + s.slice(1);
  function topla() { const y = -yaw(), P = [], d = []; for (const p of J.panel._acik.values()) { if (p.onay || p.tur === 'esles' || p.id.startsWith('protokol')) continue; if (!AC[p.tur]) { d.push(p); continue; } v.copy(p.konum).sub(J.bas.konum).applyAxisAngle(YUK, y); P.push({ id: p.id, tur: p.tur, k: v.toArray().map(n => +n.toFixed(3)), s: +p.olcek.toFixed(2), g: Math.round(p.gen), y: Math.round(p.yuk) }); } return { P, disarida: d.length }; }
  function kaydet({ ad, ham }) {
    const isim = ad ? adTemiz(hamAl(ham, ad)) : BENIM, { P, disarida } = topla(), L = oku(), e = L.find(d => duz(d.ad) === duz(isim)), G = (J.ayar.get('hud:gizli', []) || []).slice?.() || []; if (!e && L.length >= EN_COK) return { soz: 'On iki düzenin var; önce birini sil.' };
    const y = { ad: isim, t: Date.now(), P, gizli: G, ...(e ? { once: { P: e.P, gizli: e.gizli, t: e.t } } : {}) }; yaz([y, ...L.filter(d => d !== e)]); if (oku()[0]?.t !== y.t) return { soz: 'Düzeni kaydedemedim.' }; secili = isim; O.efekt('sistem-ac'); O.bildir(`Düzen kaydedildi: ${isim}`, 'iyi'); const dis = disarida ? ` Bilgisi eskiyecek ${disarida === 1 ? 'paneli' : disarida + ' paneli'} almadım.` : '', cagir = ad ? `“${isim} düzenini aç”` : '“düzenimi geri getir”';
    return { soz: (P.length ? `${P.length === 1 ? 'Bir panelin' : P.length + ' panelin'} yerini kaydettim; ${cagir} de, aynısını kurayım.` : 'Açık panel yoktu; yalnız göstergelerini kaydettim.') + dis };
  }
  const bekleAcil = (id, ms = 6000) => new Promise(c => { const t0 = performance.now(), z = setInterval(() => { const p = J.panel._acik.get(id); if (p?.yerlesti || performance.now() - t0 > ms) { clearInterval(z); c(p?.yerlesti ? p : null); } }, 30); });
  async function uygula(d) {
    const ben = ++no, y = yaw(), id = new Set(d.P.map(p => p.id)); J.bus.emit('odak:bitir'); for (const p of J.panel.liste()) if (!id.has(p.id) && p.tur !== 'onay' && p.tur !== 'esles') J.panel.kapa(p.id); J.ayar.set('hud:gizli', d.gizli?.length ? d.gizli : undefined); if (!J.durum.hud) J.bus.emit('hud:ac', { kaynak: ID }); let n = 0;
    for (const k of d.P) { if (!J.panel.acikMi(k.id)) { try { await AC[k.tur]?.(J); } catch (h) { J.hataYaz('düzen ' + k.tur, h); } } if (ben !== no) return -1; const p = await bekleAcil(k.id); if (ben !== no) return -1; if (!p) continue; p.konum.fromArray(k.k).applyAxisAngle(YUK, y).add(J.bas.konum); p.konum.y = Math.max(0.35, p.konum.y); p.olcek = k.s || 1; n++; }
    O.efekt('kask-kilit', null, 0.5); return n;
  }
  async function kurulsun(d) { const n = await uygula(d); if (n < 0) return { soz: '' }; secili = d.ad; ort.tazele(ID); O.de(n < d.P.length ? 'Düzeni kurdum ama açılmayan panel oldu.' : d.ad === BENIM ? 'Düzenin yerinde.' : `${d.ad} düzeni hazır.`); return { soz: '' }; } // panelleri açarken başka özellik çağrıldı: çekirdek bizim cevabımızı eski sayar, sözü kendimiz söyleriz
  function silSor(metin, is, soz) { silinecek = { metin, evet() { silinecek = null; const e = oku(); is(); baglam.silinen = Date.now(); ort.geri = () => { yaz(e); goster(); return { soz: 'Geri getirdim.' }; }; O.efekt('kapa', null, 0.7); ort.tazele(ID); return { soz }; } }; const ben = silinecek; goster(); ort.soru({ tur: 'evet', evet: () => ben.evet(), bitti() { if (silinecek === ben) silinecek = null; ort.tazele(ID); } }); return { soz: metin }; }
  const sil = d => silSor(`${d.ad === BENIM ? 'Kayıtlı düzenini' : d.ad + ' düzenini'} sileyim mi?`, () => yaz(oku().filter(x => x.ad !== d.ad)), 'Sildim. Yanlışsa “geri al” de.');

  // ---- panel: her düzenin küçük haritası (bakışın önündeki ±60° × ±32°)
  function harita(k, d, x, y, g, h) {
    const c = k.x, T = J.tema, X = a => x + g / 2 + a / 60 * g / 2, Y = e => y + h / 2 - e / 32 * h / 2; k.kutu(x, y, g, h, { dolu: 'rgba(55,200,255,0.07)', kenar: 'rgba(143,233,255,0.35)', k: 12 }); c.save(); k.yol(x, y, g, h, 12); c.clip(); k.cizgi(X(-3), Y(0), X(3), Y(0), T.amber, 2); k.cizgi(X(0), Y(-3.5), X(0), Y(3.5), T.amber, 2);
    for (const p of d.P) { const [a, b, z] = p.k, yat = Math.hypot(a, z), u = Math.hypot(yat, b), az = Math.atan2(a, -z) * 57.3, el = Math.atan2(b, yat) * 57.3, w = Math.atan((p.g || 700) * (p.s || 1) / 2000 / u) * 57.3, v_ = Math.atan((p.y || 400) * (p.s || 1) / 2000 / u) * 57.3, x1 = Math.max(x + 4, X(az - w)), x2 = Math.min(x + g - 4, X(az + w)); if (x2 - x1 < 6) { const s = az < 0 ? x + 12 : x + g - 12; k.ok(s, Y(el), true, T.buz, 7); continue; } c.fillStyle = 'rgba(55,200,255,0.20)'; c.strokeStyle = T.buz; c.lineWidth = 2; c.fillRect(x1, Y(el + v_), x2 - x1, Y(el - v_) - Y(el + v_)); c.strokeRect(x1, Y(el + v_), x2 - x1, Y(el - v_) - Y(el + v_)); k.yaz(AD[p.tur] || p.tur, (x1 + x2) / 2, Y(el) + 8, { px: 22, hiza: 'center', en: x2 - x1 - 8 }); } c.restore();
  }
  const ne = d => { const L = d.P.map(p => AD[p.tur] || p.tur); return (L.length ? ort.dizi(L.map((a, i) => i ? kucuk(a) : a)) : 'Yalnız göstergeler') + (d.gizli?.length ? ` · ${d.gizli.length} gösterge gizli` : ''); };
  J.panel.turEkle(ID, { gen: 760, enCok: 620, baslik: () => 'Ekran düzenleri',
    ciz(k) {
      const T = J.tema, L = oku(); let y = 10; if (silinecek) { const s = silinecek; y = k.paragraf(s.metin, k.sol, 12, k.g, { f: 'dar', px: 40, renk: T.amber }) + 10; k.dugme('Sil', k.sol, y, k.g / 2 - 10, 68, () => { ort.soruBirak(); O.de(s.evet().soz); }, { renk: T.uyari }); k.dugme('Vazgeç', k.sol + k.g / 2 + 10, y, k.g / 2 - 10, 68, () => ort.soruBirak()); y += 86; k.cizgi(k.sol, y, k.sag, y); y += 8; }
      if (!L.length) return k.paragraf('Kayıtlı düzen yok.\nPanelleri istediğin yere koy, sonra “ekran düzenini kaydet” de.', k.sol, y, k.g, { px: 34, renk: T.soluk }) + 10;
      for (const d of L) { const mx = k.sol + 300; harita(k, d, k.sol, y + 6, 276, 148); k.yaz(d.ad, mx, y + 44, { f: 'baslik', px: 38, renk: d.ad === secili ? T.amber : T.yazi, en: k.sag - mx - 60 }); const alt = k.paragraf(ne(d), mx, y + 52, k.sag - mx, { f: 'dar', px: 27, renk: T.soluk, ara: 1.2, enCok: 2 }); const dy = Math.max(alt + 8, y + 98); k.dugme('Kur', mx, dy, 170, 54, () => { kurulsun(d); }); k.isaret('carpi', k.sag - 24, y + 32, 12, T.soluk); k.alan(k.sag - 54, y + 4, 54, 56, () => O.de(sil(d).soz)); y = Math.max(y + 164, dy + 64); k.cizgi(k.sol, y, k.sag, y, 'rgba(55,200,255,0.18)'); y += 4; } return y + 2;
    }, dugmeler: () => [{ ad: 'kaydet', simge: 'arti', yazi: 'Şimdiki düzeni kaydet', is: () => { O.de(kaydet({}).soz); } }] });
  J.bus.on('panel:kapandi', ({ id }) => { if (id === ID && silinecek) ort.soruBirak(); });
  const yok = ({ ad, ham }) => ({ soz: ad ? `“${adTemiz(hamAl(ham, ad))}” diye bir düzen yok.` : 'Kayıtlı düzenin yok. Önce “ekran düzenini kaydet” de.' });
  const isler = { kaydet, kur(k) { const d = bul(k.ad); if (d) return kurulsun(d); if (!k.ad && oku().length) { goster(); return { soz: 'Hangisini kurayım?' }; } return yok(k); }, liste() { goster(); return { soz: oku().length ? 'Düzenlerin burada.' : '' }; }, kapat() { J.panel.kapa(ID); return { soz: '' }; },
    onceki() { const d = bul() || oku()[0]; if (!d?.once) return { soz: 'Bundan önce kayıtlı bir düzen yok.' }; const { once, ...simdi } = d, y = { ad: d.ad, ...once, t: Date.now(), once: { P: simdi.P, gizli: simdi.gizli, t: simdi.t } }; yaz([y, ...oku().filter(x => x.ad !== d.ad)]); return kurulsun(y); },
    sil(k) { const d = bul(k.ad); return d ? sil(d) : yok(k); }, hepsiSil() { const n = oku().length; return n ? silSor(`${n} düzenin hepsini sileyim mi?`, () => yaz([]), 'Düzenlerin hepsini sildim. Yanlışsa “geri al” de.') : { soz: 'Kayıtlı düzen yok.' }; } };
  return { yap: k => isler[k.is]?.(k) || { soz: '' } };
}
