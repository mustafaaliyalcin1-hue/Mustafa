// "Ne yapabilirsin" paneli. Yeni özellikler J.ozellik.liste() üzerinden kendiliğinden gelir; burada yalnız çekirdek yetenekler yazılıdır.
import { HAREKET } from '../../panel/turler.js';
const ID = 'neler';
// Konular: [ad, kısa ad]. Her özellik bir konuda durur; `bilgi.alt` verenler satır satır, öbürleri tek satır.
export const KONU = [['Günlük', 'Günlük'], ['Odan', 'Ekranda'], ['Oyun', 'Oyun'], ['Okul', 'Okul'], ['Müzik', 'Müzik'], ['Kişisel', 'Kişisel'], ['el', 'Kumanda']];
const ESKI = { ceviri: 'Günlük', tema: 'Kişisel', odak: 'Okul', kure: 'Okul', uzay: 'Okul', hava: 'Odan', cizim: 'Odan', mezura: 'Günlük', calgi: 'Müzik', top: 'Oyun', isin: 'Oyun', oyun: 'Oyun', nefes: 'Günlük', odev: 'Okul', futbol: 'Günlük', notlar: 'Günlük', yapilacak: 'Günlük', zaman: 'Günlük', kronometre: 'Günlük' };
// [başlık, açıklama, örnekler]
const CEKIRDEK = {
  'Müzik': [['Müzik çal', 'Radyo bu sayfada, Spotify uygulamasında çalar.', ['Radyo aç', 'Sonraki istasyon', 'Müziği durdur', 'Spotify’dan Duman çal']], ['YouTube', 'Videoyu ayrı bir pencerede açar.', ['YouTube’dan uzay belgeseli aç']]],
  'Günlük': [['WhatsApp', 'Göndermeden önce mutlaka sana okur ve “gönder” demeni bekler.', ['WhatsApp’tan … kişisine … yaz']], ['Hava, maç, piyasa, haber', 'Sor, cevabı panelde de görürsün.', ['Bugün hava nasıl?', 'Fenerbahçe maçı kaç kaç?', 'Dolar ve altın ne kadar?', 'Son haberler neler?']], ['Aklına gelen soru', 'Hesap, çeviri, tarif, araştırma: doğrudan sor.', ['145 çarpı 12 kaç eder?', '“Nasılsın”ı İngilizceye çevir', 'Sütlaç tarifi ver']], ['Bilgisayarın', 'Bilgisayar bağlantın açık olmalı.', ['Bilgisayarın sesini kıs', 'Bilgisayarın sesini aç']]],
  'Odan': [['3B modeller', 'Tut, çevir, büyüt, parçalarını tek tek al.', ['Modelleri göster', 'Spor arabayı getir', 'Arabayı parçalarına ayır', 'Rengini göster']]],
};
const MISAFIR_CEKIRDEK = { 'Günlük': [['Saat, tarih, hava', 'Havayı şehir adıyla sor.', ['Saat kaç?', 'Bugün günlerden ne?', 'Ankara’da hava nasıl?']]], 'Müzik': [['Radyo', 'Bu sayfada çalar.', ['Radyo aç', 'Sonraki istasyon', 'Müziği durdur']]], 'Odan': CEKIRDEK['Odan'] };
// Dokununca denenmeyen örnekler: başkasına ulaşan, silen, kapatan ya da boşluk bırakılan sözler yalnız okunur.
export const denenir = m => !/…|\.\.\.|whatsapp|mesaj|mail|e-posta|gönder|(?:^|\s)ara(?:\s|$|[.!?])|\bsil|temizle|sıfırla|uygulama|satın|sipariş|kapat(?:$|[.!?])|\bçık/iu.test(m);
export default function kur(J, O) {
  const EK_HAREKET = () => [...(J.ozellik?.liste?.().some(b => b.ad === 'zaman') ? [['Sayaç halkası', 'Tut, istediğin yere koy.']] : [])];
  let sekme = 'Günlük', acikSatir = null, son = null, sonOneri = ''; const T = J.tema, acik = () => J.panel.acikMi(ID);
  const satirlar = konu => { const R = []; for (const b of J.ozellik?.liste?.() || []) { if (b.ad === ID) continue; if (b.alt?.length) { for (const a of b.alt) if ((a.grup || 'Günlük') === konu && a.ornekler?.length) R.push([a.baslik, a.aciklama || '', a.ornekler, true]); } else if (b.ornekler?.length && (b.grup || ESKI[b.ad] || 'Günlük') === konu) R.push([b.baslik, b.aciklama || '', b.ornekler]); } return [...R, ...((J.misafir ? MISAFIR_CEKIRDEK : CEKIRDEK)[konu] || [])]; };
  const sayi = () => KONU.reduce((n, [k]) => n + (k === 'el' ? 0 : satirlar(k).length), 0);
  function dene(m) { son = { m, t: Date.now() }; O.efekt('sec'); setTimeout(yenile, 1600); J.bus.emit('sor', { metin: m.replace(/[“”]/g, '') }); }
  const yenile = bas => { const p = J.panel._acik.get(ID); if (p) { if (bas === true) p.kay = 0; p.kirli = true; } };
  const sec = (k, satir = null) => { if (sekme === k && acikSatir === satir) return; sekme = k; acikSatir = satir; yenile(true); O.efekt('sec'); };
  // Denenmemiş bir şey öner: önce yeni aileler, peş peşe aynısı gelmez
  function oner() { const H = KONU.filter(([k]) => k !== 'el' && k !== 'Kişisel').flatMap(([k]) => satirlar(k).filter(r => denenir(r[2][0]) && r[0] !== sonOneri).map(r => [k, ...r])), Y = H.filter(r => r[4]), L = Y.length ? Y : H, r = L[Math.floor(Math.random() * L.length)]; if (!r) return null; sonOneri = r[1]; sekme = r[0]; acikSatir = r[1]; yenile(true); return r; }
  J.panel.turEkle(ID, { gen: 800, enCok: 700, baslik: () => `Ne yapabilirim · ${sayi()} özellik`,
    ciz(k) {
      const c = k.x, G = k.g; let y = 8;
      KONU.forEach(([id, ad], i) => { const w = (G - 24) / 4, x = k.sol + (i % 4) * (w + 8), Y = y + Math.floor(i / 4) * 62, s = sekme === id; k.kutu(x, Y, w, 54, { dolu: s ? 'rgba(255,180,84,0.24)' : 'rgba(55,200,255,0.08)', kenar: s ? T.amber : 'rgba(143,233,255,0.35)', k: 9 }); k.yaz(ad, x + w / 2, Y + 38, { px: 31, hiza: 'center', renk: s ? T.yazi : '#b4d3de', en: w - 12 }); k.alan(x, Y, w, 54, () => sec(id)); }); y += 136;
      if (sekme === 'el') { for (const [a, b] of [...HAREKET, ...EK_HAREKET()]) { k.yaz(a, k.sol, y + 40, { px: 32, renk: T.amber, en: 206 }); y = k.paragraf(b, k.sol + 222, y + 6, G - 222, { f: 'dar', px: 31, ara: 1.2 }) + 10; k.cizgi(k.sol, y, k.sag, y, 'rgba(55,200,255,0.12)'); } return y + 6; }
      const cip = (m, x, Y, en) => { const d = denenir(m), t = '“' + m.replace(/[“”]/g, '') + '”', g = Math.min(en, k.olc(t, 'dar', 29) + (d ? 34 : 4)), yeni = d && son?.m === m && Date.now() - son.t < 1500;
        if (d) { k.kutu(x, Y, g, 50, { dolu: yeni ? 'rgba(255,180,84,0.28)' : 'rgba(55,200,255,0.12)', kenar: yeni ? T.amber : T.buz, k: 9 }); k.alan(x, Y, g, 50, () => dene(m)); } k.yaz(t, x + (d ? 17 : 0), Y + 35, { px: 29, renk: d ? T.yazi : '#b4d3de', en: g - (d ? 28 : 0) }); return g; };
      for (const [b, ack, or] of satirlar(sekme)) { // kapalıyken: ad solda, ilk söz sağda; ada dokununca açıklama ve öbür sözler
        const ac = acikSatir === b, sol = G * 0.42; if (ac) { c.fillStyle = T.amber; c.fillRect(k.sol - 12, y + 8, 4, 42); } k.yaz(b, k.sol + 2, y + 41, { px: 32, renk: ac ? T.amber : T.yazi, en: sol - 14 }); k.alan(k.sol, y, sol, 58, () => { acikSatir = ac ? null : b; O.efekt('sec'); yenile(); });
        cip(or[0], k.sol + sol, y + 4, G - sol); y += 62;
        if (ac) { if (ack) y = k.paragraf(ack, k.sol + 2, y - 4, G - 4, { f: 'dar', px: 28, ara: 1.22, renk: '#b4d3de' }) + 8; let x = k.sol, n = 0; for (const m of or.slice(1)) { const t = '“' + m.replace(/[“”]/g, '') + '”', g = Math.min(G, k.olc(t, 'dar', 29) + (denenir(m) ? 34 : 4)); if (x > k.sol && x + g > k.sag) { x = k.sol; y += 58; } x += cip(m, x, y, G) + 12; n++; } if (n) y += 60; }
        k.cizgi(k.sol, y, k.sag, y, 'rgba(55,200,255,0.14)'); y += 4;
      } return k.paragraf('Söze bas, söylemişsin gibi deneyeyim. Ada bas, açıklaması gelsin.', k.sol, y + 6, G, { f: 'dar', px: 27, renk: '#b4d3de' }) + 4;
    } });
  return { acik, yap({ is, sekme: s, konu, sessiz }) {
    if (is === 'kapat') { J.panel.kapa(ID); return { soz: '' }; }
    if (is === 'oner') { const r = oner(); J.panel.ac({ id: ID, tur: ID }); return { soz: r ? `${r[1]} nasıl? “${r[3][0].replace(/[?.!“”]/g, '')}” de yeter.` : 'Hepsi panelde, birine bas.' }; }
    const bos = konu && !satirlar(konu).length; if (bos) konu = null; sekme = s === 'el' ? 'el' : konu || (sekme === 'el' ? 'Günlük' : sekme); acikSatir = null; J.panel.ac({ id: ID, tur: ID }); yenile(true);
    return { soz: sessiz ? '' : bos ? 'Bu konudakiler bilgisayar sürümünde henüz yok. Öbür konular burada.' : s === 'el' ? 'Fare, tuşlar ve el hareketleri burada.' : konu ? `${konu === 'Odan' ? 'Ekran' : konu} özellikleri burada. Birine bas, deneyeyim.` : `${sayi()} şey yapabiliyorum, konulara ayırdım. Birine bas, deneyeyim.` };
  } };
}
