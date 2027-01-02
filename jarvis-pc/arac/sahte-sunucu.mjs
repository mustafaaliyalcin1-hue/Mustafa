// Gerçek sunucunun (jarvis/server/src/vr) yerine geçen küçük taklit: yalnız yerel deneme. Hiçbir yere bağlanmaz.
import http from 'node:http';
export function sahteSunucu({ bagla = true } = {}) {
  const kayit = [], K = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization,content-type,x-esles', 'access-control-allow-methods': 'GET,POST,OPTIONS' }; let onayli = false, calan = true;
  const s = http.createServer((q, r) => {
    const P = []; q.on('data', d => P.push(d)); q.on('end', () => {
      if (q.method === 'OPTIONS') { r.writeHead(204, K); return r.end(); } const g = Buffer.concat(P), yol = q.url, j = (v, k = 200) => { r.writeHead(k, { ...K, 'content-type': 'application/json' }); r.end(JSON.stringify(v)); }, b = (() => { try { return JSON.parse(g); } catch { return {}; } })();
      kayit.push({ yol, b: /json/.test(q.headers['content-type'] || '') ? b : g.length });
      if (yol === '/health') return j({ ok: true, kopru: { bagli: bagla, surum: '2.1.0' } });
      if (yol === '/vr/esles/baslat') { setTimeout(() => { onayli = true; }, 2500); return j({ kod: '482913', gizli: 'x', sure: 300, bilgisayar: true }); }
      if (yol === '/vr/esles/durum') return j(onayli ? { durum: 'onaylandi', jeton: 'deneme' } : { durum: 'bekliyor' });
      if (q.headers.authorization !== 'Bearer deneme') return j({ error: 'Yetkisiz' }, 401);
      if (yol === '/api/vr/durum') return j({ sunucu: true, kopru: { bagli: bagla, surum: '2.1.0', yetenek: { akis: true, chrome: true } }, yazi: 'gemini', ses: null });
      if (yol === '/api/vr/konus') { r.writeHead(204, K); return r.end(); }
      if (yol === '/api/vr/yazi') return j({ metin: 'Hey Jarvis, bugün hava nasıl?', motor: 'gemini' });
      if (yol === '/api/vr/onay') return j({ tamam: b.evet, metin: b.evet ? 'Gönderdim efendim.' : 'Vazgeçtim efendim.' });
      if (yol === '/api/vr/bilgisayar') { if (b.ad === 'medya') calan = b.veri.komut === 'oynat'; return j({ tamam: true, veri: b.ad === 'calan' ? { baslik: 'Kuzu Kuzu', sanatci: 'Tarkan', uygulama: 'Spotify', caliyor: calan } : undefined }); }
      if (yol === '/api/vr/cevir') return j({ ceviri: b.hedef === 'de' ? 'Guten Morgen, wie geht es dir?' : 'Good morning, how are you?' });
      if (yol === '/api/vr/ders') return j(b.is === 'sina' ? { tur: 'sina', baslik: 'Kesirler', sorular: [{ soru: '1/2 + 1/4 kaçtır?', siklar: ['3/4', '2/6', '1/8', '1'], dogru: 0, aciklama: 'Payda 4’te eşitlenir.', ipucu: 'Paydaları eşitle.' }, { soru: '2/3 mü büyük, 1/2 mi?', siklar: ['2/3', '1/2', 'Eşit', 'Bilinmez'], dogru: 0, aciklama: '4/6, 3/6’dan büyüktür.' }] } : { tur: 'ders', baslik: 'Kesirler', adimlar: [{ baslik: 'Payda', metin: 'Payda bütünün kaç parçaya bölündüğünü söyler.' }, { baslik: 'Pay', metin: 'Pay kaç parça aldığını söyler.' }], sonuc: '' });
      if (yol === '/api/vr/futbol') { const g = n => new Date(Date.now() + n * 864e5).toISOString(), t = (ad, gol) => ({ ad, gol }); return j({ takim: 'Fenerbahçe', anahtar: 'fenerbahce', kaynak: 'Deneme', alindi: g(0), son: { tarih: g(-4), ev: t('Fenerbahçe', 2), dep: t('Konyaspor', 1), lig: 'Süper Lig' }, sirada: { tarih: g(3), ev: t('Trabzonspor'), dep: t('Fenerbahçe'), lig: 'Süper Lig' }, puan: ['Galatasaray', 'Fenerbahçe', 'Beşiktaş', 'Trabzonspor', 'Samsunspor'].map((ad, i) => ({ sira: i + 1, ad, oynadi: 17, av: 20 - i * 4, puan: 42 - i * 3 })) }); }
      if (yol === '/api/vr/sor') {
        r.writeHead(200, { ...K, 'content-type': 'text/event-stream' }); const y = e => r.write(`data: ${JSON.stringify(e)}\n\n`), m = b.metin.toLocaleLowerCase('tr'); y({ tip: 'yol', yol: 'deneme' });
        if (/hava/.test(m)) { y({ tip: 'sahne', sahne: 'weather', veri: { city: 'Elazığ', temp: 3, desc: 'Parçalı bulutlu', condition: 'cloudy', humidity: 71, wind: 9, days: [{ date: '2027-01-02', min: -4, max: 5, condition: 'snow', desc: 'Kar' }, { date: '2027-01-03', min: -6, max: 2, condition: 'clear', desc: 'Açık' }] } }); y({ tip: 'parca', metin: 'Elazığ üç derece, parçalı bulutlu.' }); }
        else if (/mesaj/.test(m)) y({ tip: 'onay', id: 'o' + kayit.length, tur: 'whatsapp', baslik: 'WhatsApp mesajı', kime: 'Deneme Kişisi', metin: 'Akşam sekizde maç var, geliyor musun?' });
        else if (/video/.test(m)) { y({ tip: 'parca', metin: 'Açıyorum.' }); y({ tip: 'eylem', ad: 'youtube_ac', veri: { videoId: 'aqz-KE-bpKQ', baslik: 'Big Buck Bunny' } }); }
        else if (/spotify|çalan/.test(m)) { y({ tip: 'parca', metin: 'Tarkan çalıyor.' }); y({ tip: 'eylem', ad: 'panel_ac', veri: { tur: 'medya' } }); }
        else y({ tip: 'parca', metin: 'Buradayım efendim.' }); y({ tip: 'son' }); return r.end();
      }
      j({ error: 'yok' }, 404);
    });
  }); return new Promise(c => s.listen(0, '127.0.0.1', () => c({ adres: `http://127.0.0.1:${s.address().port}`, kayit, kapat: () => s.close() })));
}
