// Prototipi gerçek tıklamalarla dolduran araç (sınıf panosu deneme verisi ve arayüz sınaması için).
//   node arac/doldur.cjs bilgi                 → duygular ve öykü listesi
//   node arac/doldur.cjs bilgi <öykü-id>       → öykü metni, dokunulabilir sözcükler, sorular ve seçenekleri
//   node arac/doldur.cjs doldur <secim.json> <cikti.json> [ekran.png]
// secim.json: { rumuz, sinif:"5".."8", duygu, once:1..5, hikaye, dokun:[sözcük], deftere:[sözcük],
//   cevaplar:{neden,yerinde,destek: seçenek metni | {baska:"kendi yazısı"}}, gunluk:{serbest,kazanim,sonraki},
//   gunluguKaydet:bool, sonra:1..5, ozetiEkle:bool }   (boş bırakılan alan atlanır)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const SAYFA = 'file://' + path.join(__dirname, '..', 'index.html');
(async () => {
  const [, , komut, a, b, c] = process.argv, tar = await chromium.launch({ args: ['--disable-gpu', '--disable-3d-apis'] });
  const p = await tar.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' }), hata = [];
  p.on('pageerror', e => hata.push(e.message)); p.on('console', m => m.type() === 'error' && hata.push(m.text()));
  await p.goto(SAYFA); await p.waitForFunction(() => window.DO && DO.oturum);
  if (komut === 'bilgi') {
    console.log(JSON.stringify(await p.evaluate(id => {
      const duz = m => m.replace(/\[\[([^|\]]+)(?:\|([^\]]+))?\]\]/g, (_, x, y) => '«' + (y || x) + '»');
      if (!id) return { duygular: DO.duygular.map(d => ({ ad: d.ad, kume: DO.kumeler[d.kume], kisa: d.kisa })), oykuler: DO.hikayeler.map(h => ({ id: h.id, baslik: h.baslik, ozet: h.ozet, anaDuygu: h.ana, ikincil: h.ikincil, siniflar: h.siniflar, yogunluk: h.yogunluk })) };
      const h = DO.hikaye(id); if (!h) return { hata: 'öykü yok: ' + id };
      const soz = []; h.paragraflar.join(' ').replace(/\[\[([^|\]]+)/g, (_, x) => { if (DO.duygu(x.trim()) && !soz.includes(x.trim())) soz.push(x.trim()); });
      return { id: h.id, baslik: h.baslik, karakter: h.karakter, metin: h.paragraflar.map(duz), dokunulabilirSozcukler: soz,
        sorular: { neden: h.neden, yerinde: ['Benzer bir duygu', 'Farklı bir duygu', 'Henüz emin değilim'], destek: ['Birisiyle konuşmak', 'Biraz zaman ve alan bulmak', 'Küçük bir adım atmak'] } };
    }, a), null, 1));
  } else if (komut === 'doldur') {
    const s = JSON.parse(fs.readFileSync(a, 'utf8')), not = [], ileri = () => p.click('#pr-ileri'), adim = () => p.evaluate(() => DO.oturum.al().adim);
    await p.locator('#uygulamali-prototip').scrollIntoViewIfNeeded();
    // 1 Duygu
    const kume = await p.evaluate(ad => (DO.duygu(ad) || {}).kume, s.duygu); if (!kume) throw new Error('bilinmeyen duygu: ' + s.duygu);
    await p.click(`.p1-grup[data-kume="${kume}"] .p1-grup-bas`); await p.click(`#p1Gruplar .p1-grup[data-kume="${kume}"] [data-duygu="${s.duygu}"]`);
    if (s.once) await p.check(`[name=p1Once][value="${s.once}"]`); await ileri();
    // 2 Öykü
    if (s.sinif) await p.selectOption('#p2-sinif', String(s.sinif));
    const oyku = p.locator(`.oku-oyku[data-id="${s.hikaye}"]`).first();
    if (!(await oyku.isVisible())) { const oz = p.locator('#p2-havuz details:not([open]) summary'); if (await oz.count()) await oz.first().click(); }
    for (let i = 0; i < 20 && !(await oyku.isVisible()) && (await p.locator('#p2-havuz .oku-fazla:visible').count()); i++) await p.click('#p2-havuz .oku-fazla'); // liste sayfalı: “Daha fazla göster”
    await oyku.click(); await ileri();
    // 3 Oku: sözcüklere dokun, deftere ekle
    for (const w of s.dokun || []) {
      const soz = p.locator(`#p2-yazi .oku-sozcuk[data-duygu="${w}"]`).first();
      if (!(await soz.count())) { not.push('öyküde bu sözcük yok: ' + w); continue; }
      await soz.click(); await p.locator('#p2-kart').waitFor({ state: 'visible' });
      if ((s.deftere || []).includes(w)) await p.click('#p2-ekle');
      await p.keyboard.press('Escape');
    }
    await ileri();
    // 4 Özdeşim soruları
    for (const [k, v] of Object.entries(s.cevaplar || {})) {
      if (!v) continue;
      if (typeof v === 'object') { await p.locator(`[name="yansit-${k}"]`).last().check(); await p.locator(`#yansit-${k}-ad + textarea`).fill(String(v.baska || '')); }
      else { const r = p.locator(`[name="yansit-${k}"][value=${JSON.stringify(v)}]`); if (await r.count()) await r.check(); else not.push(`"${k}" sorusunda böyle seçenek yok: ${v}`); }
    }
    await ileri();
    // 5 Günlük
    for (const [k, v] of Object.entries(s.gunluk || {})) if (v) await p.fill('#yansit-' + k, String(v));
    if (s.gunluguKaydet && Object.values(s.gunluk || {}).some(Boolean)) await p.click('#yansitKaydet');
    const destek = await p.locator('.yansit-destek:not([hidden])').count(); if (destek) not.push('destek bilgisi kutusu göründü');
    await ileri();
    // 6 Sonrası + pano
    if ((await adim()) !== 5) throw new Error('son adıma ulaşılamadı, adım: ' + (await adim()) + ' · ' + (await p.textContent('#pr-neden')));
    if (s.sonra) await p.check(`[name=p6Sonra][value="${s.sonra}"]`);
    if (s.ozetiEkle) await p.click('#p6Ekle');
    await p.fill('#p6Rumuz', s.rumuz); await p.click('#p6Pano');
    const kayit = await p.evaluate(() => { const k = DO.pano.yerel().slice(-1)[0]; if (!k) return null; k.notlar = DO.defter.notlar().map(n => n.text).reverse(); return k; });
    if (!kayit || kayit.rumuz !== s.rumuz) not.push('kayıt panoya eklenmedi: ' + (await p.textContent('#p6PanoDurum')));
    // Pano artık ayrı uygulama (pano/index.html); ana sayfada bölümü varsa orada da bakılır
    if (await p.locator('#sinif-panosu').count()) { await p.locator('#sinif-panosu').scrollIntoViewIfNeeded(); const gorunen = await p.locator('#pn-liste .pn-ad b', { hasText: s.rumuz }).count();
      if (!gorunen) not.push('kayıt panoda görünmedi'); else await p.locator('#pn-liste details').first().locator('summary').click(); }
    if (c) await p.screenshot({ path: c });
    fs.writeFileSync(b, JSON.stringify({ kayit, notlar: not, konsolHatalari: hata }, null, 1)); console.log(JSON.stringify({ tamam: true, notlar: not, konsolHatalari: hata, kayit }, null, 1));
  } else console.log('kullanım: bilgi [öykü-id] | doldur secim.json cikti.json [ekran.png]');
  await tar.close();
})().catch(e => { console.error('HATA: ' + e.message.split('\n')[0]); process.exit(1); });
