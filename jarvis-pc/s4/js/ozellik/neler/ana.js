// "Ne yapabilirsin" paneli. Yeni özellikler J.ozellik.liste() üzerinden kendiliğinden gelir; burada yalnız çekirdek yetenekler yazılıdır.
import { HAREKET } from '../../panel/turler.js';
const ID = 'neler';
// [başlık, açıklama, örnekler]
const CEKIRDEK = [
  ['Müzik ve video', [['Müzik', 'Radyo bu sayfada, Spotify uygulamasında çalar.', ['Radyo aç', 'Sonraki istasyon', 'Müziği durdur', 'Spotify’dan Duman çal']], ['YouTube', 'Videoyu ayrı bir pencerede açar.', ['YouTube’dan uzay belgeseli aç']]]],
  ['Mesaj', [['WhatsApp', 'Göndermeden önce mutlaka sana okur ve “gönder” demeni bekler.', ['WhatsApp’tan … kişisine … yaz']]]],
  ['Bilgi', [['Hava, maç, piyasa, haber', 'Sor, cevabı panelde de görürsün.', ['Bugün hava nasıl?', 'Fenerbahçe maçı kaç kaç?', 'Dolar ve altın ne kadar?', 'Son haberler neler?']], ['Hesap, çeviri, tarif, araştırma', 'Aklına geleni doğrudan sorabilirsin.', ['145 çarpı 12 kaç eder?', '“Nasılsın”ı İngilizceye çevir', 'Menemen tarifi ver']]]],
  ['Bilgisayarın', [['Ses', 'Bilgisayar bağlantın açık olmalı.', ['Bilgisayarın sesini kıs', 'Bilgisayarın sesini aç']]]],
  ['3B modeller', [['Hologramlar', 'Tut, çevir, büyüt, parçalarını tek tek al.', ['Modelleri göster', 'Spor arabayı getir', 'Arabayı parçalarına ayır', 'Rengini göster']]]],
];
const MISAFIR_CEKIRDEK = [['Bilgi', [['Saat, tarih, hava', 'Havayı şehir adıyla sor.', ['Saat kaç?', 'Bugün günlerden ne?', 'Ankara’da hava nasıl?']]]], ['Müzik', [['Radyo', 'Bu sayfada çalar.', ['Radyo aç', 'Sonraki istasyon', 'Müziği durdur']]]], CEKIRDEK.at(-1)];
// Dokununca denenmeyen örnekler: başkasına ulaşan, silen, kapatan ya da boşluk bırakılan sözler yalnız okunur.
export const denenir = m => !/…|\.\.\.|whatsapp|mesaj|mail|e-posta|gönder|(?:^|\s)ara(?:\s|$|[.!?])|\bsil|temizle|sıfırla|uygulama|satın|sipariş|kapat(?:$|[.!?])|\bçık/iu.test(m);
export default function kur(J, O) {
  const EK_HAREKET = () => [...(J.ozellik?.liste?.().some(b => b.ad === 'zaman') ? [['Sayaç halkası', 'Tut, istediğin yere koy.']] : [])];
  let sekme = 'soz', son = null; const T = J.tema, acik = () => J.panel.acikMi(ID);
  const ozellikler = () => (J.ozellik?.liste?.() || []).filter(b => b.ad !== ID && (b.ornekler || []).length);
  function gruplar() { const L = ozellikler(), el = L.filter(b => b.sahne), yan = L.filter(b => !b.sahne), c = b => [b.baslik, b.aciklama || '', b.ornekler]; return [...(el.length ? [['Ekranda oyna', el.map(c)]] : []), ...(yan.length ? [['Günlük yardımcılar', yan.map(c)]] : []), ...(J.misafir ? MISAFIR_CEKIRDEK : CEKIRDEK)]; }
  function dene(m) { son = { m, t: Date.now() }; O.efekt('sec'); setTimeout(yenile, 1600); J.bus.emit('sor', { metin: m.replace(/[“”]/g, '') }); }
  const yenile = () => { const p = J.panel._acik.get(ID); if (p) p.kirli = true; };
  J.panel.turEkle(ID, { gen: 800, enCok: 660, baslik: () => 'Ne yapabilirim',
    ciz(k) {
      const c = k.x; let y = 10; const w = k.g / 2; // sekmeler
      for (const [i, [id, ad]] of [['soz', 'Söyle'], ['el', 'Fare, tuş, el']].entries()) { const x = k.sol + i * w, s = sekme === id; k.yaz(ad, x + w / 2, y + 40, { px: 34, hiza: 'center', renk: s ? T.yazi : '#b4d3de' }); k.cizgi(x + 8, y + 58, x + w - 8, y + 58, s ? T.amber : 'rgba(143,233,255,0.28)', s ? 4 : 1.6); k.alan(x, y, w, 60, () => { if (sekme === id) return; sekme = id; const p = J.panel._acik.get(ID); if (p) { p.kay = 0; p.kirli = true; } O.efekt('sec'); }); } y += 76;
      if (sekme === 'el') { for (const [a, b] of [...HAREKET, ...EK_HAREKET()]) { k.yaz(a, k.sol, y + 40, { px: 32, renk: T.amber, en: 206 }); y = k.paragraf(b, k.sol + 222, y + 6, k.g - 222, { f: 'dar', px: 31, ara: 1.2 }) + 10; k.cizgi(k.sol, y, k.sag, y, 'rgba(55,200,255,0.12)'); } return y + 6; }
      y = k.paragraf('Çerçeveli söze bas, söylemişsin gibi deneyeyim.', k.sol, y - 4, k.g, { f: 'dar', px: 27, renk: '#b4d3de' }) + 8;
      for (const [ad, L] of gruplar()) {
        c.fillStyle = T.amber; c.fillRect(k.sol, y + 12, 5, 32); k.yaz(ad, k.sol + 18, y + 41, { f: 'baslik', px: 38, renk: T.amber, en: k.g - 20 }); y += 58;
        for (const [b, acik, or] of L) {
          k.yaz(b, k.sol, y + 32, { px: 34, renk: T.yazi, en: k.g }); y += 40; if (acik) y = k.paragraf(acik, k.sol, y, k.g, { f: 'dar', px: 27, ara: 1.22, renk: '#b4d3de' }) + 6;
          let x = k.sol; for (const m of or) { const d = denenir(m), t = '“' + m.replace(/[“”]/g, '') + '”', g = Math.min(k.g, k.olc(t, 'dar', 30) + (d ? 36 : 4)); if (x > k.sol && x + g > k.sag) { x = k.sol; y += 62; } const yeni = d && son?.m === m && Date.now() - son.t < 1500;
            if (d) { k.kutu(x, y + 2, g, 52, { dolu: yeni ? 'rgba(255,180,84,0.28)' : 'rgba(55,200,255,0.12)', kenar: yeni ? T.amber : T.buz, k: 9 }); k.alan(x, y + 2, g, 52, () => dene(m)); } k.yaz(t, x + (d ? 18 : 0), y + 38, { px: 30, renk: d ? T.yazi : '#b4d3de', en: g - (d ? 30 : 0) }); x += g + 14; } y += 70;
        } y += 8;
      } return y;
    } });
  return { acik, yap({ is, sekme: s, sessiz }) { if (is === 'kapat') { J.panel.kapa(ID); return { soz: '' }; } sekme = s || 'soz'; J.panel.ac({ id: ID, tur: ID }); return { soz: sessiz ? '' : sekme === 'el' ? 'Fare, tuşlar ve el hareketleri burada.' : 'Yapabildiklerim burada. Birine bas, deneyeyim.' }; } };
}
