// Kask göstergeleri: J.hud.parca(ad, açık). Panelde kaskın küçük bir şeması; dokunduğun gösterge açılır ya da kapanır.
const ID = 'protokol-gosterge';
// ad → [görünen ad, açıklama, şemadaki yeri (derece): az, el, en, boy]
const P = { pusula: ['Pusula', 'başının yönü', 0, 12.6, 24, 3.8], saat: ['Saat', 'saat ve tarih', -21.5, 8.6, 13.5, 6], hava: ['Hava', 'dışarının sıcaklığı', -21.5, 2.6, 13.5, 4], medya: ['Müzik', 'çalan şarkı', -21.5, -9.3, 13.5, 4.4], baglanti: ['Bağlantı ve pil', 'bilgisayarın, gözlük pili', 21.5, -7.6, 14, 6.6], ucus: ['Hız ve yükseklik', 'hareket edince belirir', 0, 0, 0, 0], hedef: ['Hedef çerçevesi', 'baktığın şeyin adı', 0, 0.5, 13, 7], kask: ['Kask çerçevesi', 'çevredeki zırh parçaları', 0, 0, 0, 0] };
export default function kur(J, O, ort) {
  const acikMi = ad => J.hud.parca(ad), hepsi = () => Object.keys(P), kirli = () => ort.tazele(ID);
  function ayarla(ad, ac) { if (acikMi(ad) !== ac) J.hud.parca(ad, ac); kirli(); return acikMi(ad) === ac; }
  function dokun(ad) { const y = !acikMi(ad); ayarla(ad, y); O.efekt(y ? 'sistem-ac' : 'kapa', J.panel._acik.get(ID)?.grup.position, 0.6); }
  function sema(k, y) { // vizörün küçüğü: 1° = 7,5 mm
    const c = k.x, T = J.tema, O_ = 7.5, cx = k.gen / 2, cy = y + 128, X = a => cx + a * O_, Y = e => cy - (e + 1) * O_, ka = acikMi('kask');
    const vizor = (b, renk, kal, dolu) => { c.beginPath(); for (let i = 0; i <= 72; i++) { const t = i / 72 * Math.PI * 2, co = Math.cos(t), si = Math.sin(t), px = Math.sign(co) * Math.pow(Math.abs(co), 0.62) * (36 + b), py = Math.sign(si) * Math.pow(Math.abs(si), 0.62) * (16.2 + b) - (si < 0 ? Math.exp(-px * px / 60) * -2.6 : 0); i ? c.lineTo(X(px), Y(py)) : c.moveTo(X(px), Y(py)); } c.closePath(); if (dolu) { c.fillStyle = dolu; c.fill(); } c.strokeStyle = renk; c.lineWidth = kal; c.stroke(); };
    vizor(1.1, ka ? '#3a5566' : 'rgba(143,233,255,0.16)', ka ? 11 : 2, 'rgba(55,200,255,0.05)'); if (ka) vizor(0.1, T.buz, 2.4);
    const kap = ad => acikMi(ad) ? T.yazi : 'rgba(180,211,222,0.38)';
    for (const ad of hepsi()) { const [g, , az, el, en, boy] = P[ad]; if (!en) continue; const ac = acikMi(ad), x = X(az - en / 2), yy = Y(el + boy / 2), w = en * O_, h = boy * O_; k.kutu(x, yy, w, h, { dolu: ac ? 'rgba(55,200,255,0.16)' : null, kenar: ac ? T.buz : 'rgba(143,233,255,0.25)', k: 7, kal: ac ? 2 : 1.4 });
      if (ad === 'saat') k.yaz(new Date().toLocaleTimeString('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' }), x + w / 2, yy + h / 2 + 12, { f: 'baslik', px: 36, renk: kap(ad), hiza: 'center', en: w - 8 }); else if (ad === 'hava' && J.hava) k.yaz(`${J.hava.derece}°`, x + w / 2, yy + h / 2 + 9, { px: 27, renk: kap(ad), hiza: 'center', en: w - 8 }); else k.yaz(ad === 'baglanti' ? 'Bağlantı, pil' : ad === 'hedef' ? 'Hedef' : g, x + w / 2, yy + h / 2 + 8, { px: 24, renk: kap(ad), hiza: 'center', en: w - 8 }); k.alan(x, yy, w, h, () => dokun(ad)); }
    for (const s of [-1, 1]) { c.strokeStyle = acikMi('ucus') ? T.buz : 'rgba(143,233,255,0.22)'; c.lineWidth = acikMi('ucus') ? 2.2 : 1.4; c.beginPath(); for (let e = -5; e <= 7; e += 2) { c.moveTo(X(s * 32.6), Y(e)); c.lineTo(X(s * (e % 4 === 3 ? 30.4 : 31.4)), Y(e)); } c.moveTo(X(s * 32.6), Y(-5)); c.lineTo(X(s * 32.6), Y(7)); c.stroke(); } k.alan(X(-34.6), Y(8), 5 * O_, 14 * O_, () => dokun('ucus')); k.alan(X(29.6), Y(8), 5 * O_, 14 * O_, () => dokun('ucus'));
    return y + 268;
  }
  J.panel.turEkle(ID, { gen: 760, enCok: 700, baslik: () => 'Kask göstergeleri',
    ciz(k) { const T = J.tema; let y = sema(k, 6) + 4; const w = (k.g - 20) / 2, L = hepsi(); L.forEach((ad, i) => { const x = k.sol + (i % 2) * (w + 20), yy = y + (i >> 1) * 66, ac = acikMi(ad); // anahtar
        k.kutu(x, yy + 12, 62, 32, { dolu: ac ? 'rgba(93,255,176,0.22)' : 'rgba(143,233,255,0.06)', kenar: ac ? T.onay : 'rgba(143,233,255,0.4)', k: 8, kal: 2 }); k.kutu(x + (ac ? 34 : 5), yy + 17, 23, 22, { dolu: ac ? T.onay : T.soluk, k: 5 }); k.yaz(P[ad][0], x + 78, yy + 29, { px: 31, renk: ac ? T.yazi : T.soluk, en: w - 80 }); k.yaz(P[ad][1], x + 78, yy + 55, { px: 23, renk: T.soluk, en: w - 80 }); k.alan(x, yy + 1, w, 62, () => dokun(ad)); }); return y + Math.ceil(L.length / 2) * 66; },
    dugmeler: () => [{ ad: 'sade', yazi: 'Sade', is: () => { sade(); O.efekt('sec'); } }, { ad: 'hepsi', yazi: 'Hepsi', is: () => { hepsiAyar(true); O.efekt('sistem-ac'); } }] });
  const hepsiAyar = ac => { J.ayar.set('hud:gizli', ac ? undefined : hepsi()); kirli(); }, sade = () => { J.ayar.set('hud:gizli', ['pusula', 'ucus', 'hedef', 'kask']); kirli(); };
  const goster = () => { J.bus.emit('odak:bitir'); if (!J.durum.hud) J.bus.emit('hud:ac', { kaynak: ID }); };
  const isler = {
    ac() { const ilk = !J.ayar.get('protokol:gostergeTanit'); ort.panel(ID); if (ilk) J.ayar.set('protokol:gostergeTanit', 1); return { soz: ilk ? 'Görmek istediğine parmağınla dokun, açılsın ya da kapansın.' : '' }; },
    parca({ ad, ac }) { const once = acikMi(ad), g = P[ad][0]; if (ac) goster(); if (once === ac) return { soz: ac ? `${g} zaten açık.` : `${g} zaten gizli.` }; if (!ayarla(ad, ac)) return { soz: 'Bunu değiştiremedim.' }; O.efekt(ac ? 'sistem-ac' : 'kapa', null, 0.6); return { soz: !ac ? `${g} gizlendi.` : ad === 'hava' && !J.hava ? 'Hava açık; bilgi gelince görünür.' : ad === 'medya' ? 'Müzik bilgisi açık, bir şey çalınca görünür.' : ad === 'ucus' ? 'Açtım. Hareket edince belirir.' : ad === 'hedef' ? 'Açtım. Bir şeye bakınca adı çıkar.' : `${g} açık.` }; },
    hepsi({ ac }) { hepsiAyar(ac); if (ac) goster(); O.efekt(ac ? 'sistem-ac' : 'kapa'); return { soz: ac ? 'Bütün göstergeler açık.' : 'Göstergeleri kapattım. “Göstergeleri aç” dersen geri gelir.' }; },
    sade() { sade(); goster(); O.efekt('kapa'); return { soz: 'Sade görünüm: saat, hava, müzik ve pil kaldı.' }; },
  };
  return { yap: k => isler[k.is]?.(k) || { soz: '' } };
}
