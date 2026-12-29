// node arac/pano-birlestir.cjs <klasör>  → doldur.cjs çıktılarından (N.json) src/temel/deneme.js üretir
const fs = require('fs'), path = require('path'), d = process.argv[2];
const k = fs.readdirSync(d).filter(f => /^\d+\.json$/.test(f)).sort((a, b) => parseInt(a) - parseInt(b)).map(f => { const k = JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')).kayit, sf = path.join(d, f.replace('.json', '-secim.json'));
    // eski sürüm kendi yazılan yanıtı 120 karakterde kesiyordu: tam metin seçim dosyasından alınır
    if (fs.existsSync(sf)) { const c = JSON.parse(fs.readFileSync(sf, 'utf8')).cevaplar || {}; for (const s in c) if (c[s] && c[s].baska && k.cevaplar[s] && c[s].baska.startsWith(k.cevaplar[s])) k.cevaplar[s] = c[s].baska; }
    return k; })
  .map(({ zaman, ...x }) => ({ ...x, yapay: true }));
fs.writeFileSync(path.join(__dirname, '..', 'src', 'temel', 'deneme.js'),
  '// Sınıf panosu deneme verisi: yapay zekâ ajanlarının öğrenci rolüyle prototipi doldurmasıyla üretildi (arac/doldur.cjs + arac/pano-birlestir.cjs).\n// Gerçek öğrenci verisi DEĞİLDİR; araştırma bulgusu olarak kullanılmaz.\nDO.panoDeneme=' + JSON.stringify(k).replace(/\},\{"rumuz"/g, '},\n{"rumuz"') + ';\n');
console.log(k.length + ' kayıt');
