// MİNİ OYUNLAR: seçici (üç kart) ve üç oyun. Geri sayım, puan, rekor ve sonuç ekranı ortak.js'teki Kabuk'ta; her oyun kendi dosyasında.
import * as THREE from 'three';
import { sesKur, isiklarKur, renkler, Kabuk, Yer, Uclar, Dugme, cam, yaz, rekorOku } from './ortak.js';
import * as balon from './balon.js'; import * as kule from './kule.js'; import * as hafiza from './hafiza.js';
const OYUN = { balon, kule, hafiza }, KART = [['balon', 'Balon', 'Üstüne gel, patlat', 'puan'], ['kule', 'Blok kulesi', 'Bloğu bırak, diz', 'kat'], ['hafiza', 'Hafıza', 'Sırayı hatırla', 'tur']];
const IPUCU = { balon: ['Parmağınla balonun üstüne gel, patlar. Altın balon elli puan.', 'Balonlara tıkla. Altın balon elli puan.'], kule: ['Çimdik yapınca blok düşer. Üst üste getir.', 'Tıklayınca ya da boşluğa basınca blok düşer. Üst üste getir.'], hafiza: ['Yanan sırayı izle, sonra aynı sırayla çimdikle.', 'Yanan sırayı izle, sonra aynı sırayla tıkla.'] };

export default function kur(J, O) {
  let acikMi = false, S = null, E = null, R = null, yer = null, uclar = null, oyun = null, kabuk = null, ad = '', kartlar = [], cimdikSil = null; const soylendi = new Set();
  function ac() { if (acikMi) return; acikMi = true; S = sesKur(J); E = isiklarKur(J); R = renkler(J); yer = new Yer(J); uclar = new Uclar(J, O); cimdikSil = J.bus.on('el:cimdik', e => { if (e.basladi && !O.duraklat()) oyun?.cimdik(e.el); }); }
  const oyunSil = () => { oyun?.birak(); kabuk?.birak(); oyun = kabuk = null; ad = ''; }, kartSil = () => { for (const k of kartlar) k.birak(); kartlar = []; };
  function kapat() { if (!acikMi) return; acikMi = false; cimdikSil?.(); cimdikSil = null; oyunSil(); kartSil(); E.birak(); S.birak(); E = S = uclar = yer = null; }
  function oyna(a) {
    kartSil(); oyunSil(); ad = a; const M = OYUN[a]; kabuk = new Kabuk(J, O, S, yer, { ...M.ayar, basla: () => oyun.basla(), bitti: () => oyun.bitti(), ek: () => oyun?.ek(), tekrar: () => setTimeout(() => acikMi && ad && basla(), 0), kapat: () => setTimeout(() => { if (!acikMi) return; kapat(); O.efekt('kapa'); O.bitti('oyun'); }, 0) });
    oyun = M.default(J, O, S, E, R, yer, uclar, kabuk); basla();
  }
  function basla() { E.sil(); oyun.sifirla(); kabuk.basla(); }
  // ---- seçici: dokun, ışınla seç ya da adını söyle
  function simge(x, t, X, Y, s, c) { x.save(); x.translate(X, Y); x.strokeStyle = c; x.fillStyle = c; x.lineWidth = s * 0.05; x.lineJoin = 'round';
    if (t === 'balon') for (const [a, b, r, d] of [[-0.18, 0.05, 0.27, 0], [0.24, -0.14, 0.19, 0], [0.2, 0.3, 0.11, 1]]) { x.beginPath(); x.arc(a * s, b * s, r * s, 0, 6.3); d ? x.fill() : x.stroke(); if (!d) { x.beginPath(); x.arc(a * s, b * s, r * s * 0.68, 3.5, 4.4); x.stroke(); } }
    else if (t === 'kule') for (const [a, b, g] of [[-0.36, 0.26, 0.72], [-0.28, 0.06, 0.6], [-0.25, -0.14, 0.5], [0.05, -0.42, 0.5]]) { x.globalAlpha = b < -0.3 ? 1 : 0.85; x.strokeRect(a * s, b * s, g * s, 0.16 * s); }
    else for (const [a, b, d] of [[0, -0.3, 1], [-0.3, 0, 0], [0.3, 0, 0], [0, 0.3, 0]]) { x.beginPath(); x.arc(a * s, b * s, 0.15 * s, 0, 6.3); d ? x.fill() : x.stroke(); } x.restore(); }
  function sec() {
    oyunSil(); kartSil(); yer.kur(); KART.forEach(([a, baslik, alt, birim], i) => { const k = new Dugme(J, { gen: 0.2, yuk: 0.25, ppm: 1500, bas: () => setTimeout(() => acikMi && baslat(a), 0), ciz: (x, g, y, ust) => { const c = ust ? J.tema.amber : J.tema.buz; cam(J, x, g, y, { k: 0.1, koyu: 0.76, kenar: c }); simge(x, a, g / 2, y * 0.3, g * 0.46, c); yaz(J, x, baslik, y * 0.125, g / 2, y * 0.66, { f: 'baslik', en: g * 0.9 }); yaz(J, x, alt, y * 0.073, g / 2, y * 0.77, { en: g * 0.9 }); const r = rekorOku(J, a); yaz(J, x, r ? `Rekor ${r} ${birim}` : 'Henüz oynanmadı', y * 0.07, g / 2, y * 0.91, { renk: r ? J.tema.amber : J.tema.buz, en: g * 0.9 }); } }); k.i = i - 1; k.gec = i * 0.07; k.hedef = 0; kartlar.push(k); }); O.efekt('ac', yer.nokta(new THREE.Vector3(), 0, -0.1, 0.6), 0.6);
  }
  function baslat(a) { oyna(a); if (!soylendi.has(a)) { soylendi.add(a); O.de(O.tarif(...IPUCU[a])); } }
  function tick(dt) {
    if (!acikMi) return; yer.tick(dt); uclar.tick(); E.basla();
    for (const k of kartlar) { k.gec -= dt; if (k.gec <= 0) k.hedef = 1; yer.kutup(k.mesh.position, k.i * 0.4, 0.05 - (1 - k.alfa) * 0.03, 0.58); k.bak(); k.tick(dt); }
    if (oyun) { oyun.tick(dt, kabuk.durum === 'oyna' && !O.duraklat()); kabuk.tick(dt); } E.bitir();
  }
  function yap(is) {
    if (is.is === 'kapat') { kapat(); return { soz: '' }; } const ilk = !acikMi; ac(); if (ilk) yer.kur();
    if (is.is === 'puan') return { soz: kabuk ? `${kabuk.puan} ${kabuk.o.birim}${kabuk.rekor > kabuk.puan ? `, rekorun ${kabuk.rekor}` : ''}.` : 'Önce bir oyun seç.' };
    if (is.is === 'oyna') { const y = !soylendi.has(is.oyun); soylendi.add(is.oyun); oyna(is.oyun); return { soz: y ? O.tarif(...IPUCU[is.oyun]) : '' }; } if (is.is === 'yeniden' && oyun) { basla(); return { soz: '' }; }
    sec(); return { soz: is.ritim ? 'Ritim oyunum yok Mali. Hafıza oyunu sesli ve ışıklı, istersen onu oyna.' : 'Hangisini oynayalım?' };
  }
  // boşluk: kulede blok bırakır, hafızada 1-4 (üst, sol, sağ, alt) ya da ok tuşları
  function tus(e, basti) { if (!basti || !oyun || kabuk?.durum !== 'oyna' || O.duraklat()) return false; if (ad === 'kule' && e.code === 'Space') { oyun.cimdik('sag'); return true; } const q = ad === 'hafiza' ? { ArrowUp: 0, ArrowLeft: 1, ArrowRight: 2, ArrowDown: 3, Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 }[e.code] : undefined; if (q === undefined) return false; oyun._.basildi(q); return true; }
  return { yap, kapat, tick, tus, acik: () => acikMi, _: { get oyun() { return oyun; }, get kabuk() { return kabuk; }, get kartlar() { return kartlar; }, get ad() { return ad; } } };
}
