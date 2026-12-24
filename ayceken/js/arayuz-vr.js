// AYÇEKEN · VR ekranları: giriş (cihaza göre telefon gözlüğü, VR gözlüğü ya da nasıl bağlanacağı), ilk tanıtım, VR içindeki ayarlar. VR'ın kendisi js/vr.js'te.
export function vrEkranlari(U, E, { dg, kagit, geriDg, surgu, anahtar }) {
  const { G, el, ikon } = U, vr = () => G.vr, kbd = m => `<kbd>${m}</kbd>`, satir = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`;
  const aralik = () => surgu('mercek', 'Mercek aralığı', 'vrAralik', 54, 74, 1, v => Math.round(v) + ' mm'), bukum = () => anahtar('goz', 'Mercek düzeltmesi', 'vrMercek'), konfor = () => anahtar('dalga', 'Konfor çerçevesi', 'vrKonfor');
  const TABLO = {
    bakis: () => satir(kbd('Dokun'), 'Vur, Dolun’u at, konuş ya da zıpla: neye bakıyorsan ona göre') + satir(kbd('Basılı tut'), 'Baktığın yöne koş; alçak engelleri kendin aşarsın') + satir(kbd('Aşağı bak'), 'Çek, Kabart, Zıpla, Yürü, Harita ve Duraklat düğmeleri') + satir(kbd('Bekle'), 'Gözlüğünde düğme yoksa: bir düğmeye kısa süre bakman yeter'),
    gozluk: () => satir(U.tusHtml('hareket'), 'Yürü. Sağ çubuk seni adım adım döndürür') + satir(U.tusHtml('zipla') + ' ' + U.tusHtml('vur'), 'Zıpla, asanı savur (sağ elini savurman da olur)') + satir(U.tusHtml('at'), 'Dolun’u baktığın yere fırlat') + satir(U.tusHtml('gelgitArti') + ' ' + U.tusHtml('gelgitEksi'), 'Denizi kabart, çek. Kabzayı sıkıp elini kaldırman, indirmen de olur') + satir(U.tusHtml('etkiles') + ' ' + U.tusHtml('duraklat'), 'Konuş ya da al, duraklat'),
  };
  E.vrTablo = tur => `<dl>${TABLO[tur]()}</dl>`;

  E.vr = () => {
    const durum = el('p.sonuc', { role: 'status' }), ic = el('div.vr-ic'), de = (m, k) => { durum.textContent = m; durum.classList.toggle('kotu', !!k); }; let ilk = null;
    const basla = async (tur, b) => { b.disabled = true; de(tur === 'telefon' ? '' : 'Gözlüğe bağlanıyor'); try { await vr().basla(tur); } catch (e) { de(e.message, 1); } finally { b.disabled = false; } };
    const baslaDg = (tur, yazi) => { const b = dg('gozluk', yazi, () => basla(tur, b), 'ana'); b.disabled = true; vr().hazirla().then(() => { b.disabled = false; if (oge.isConnected && document.activeElement?.tagName !== 'BUTTON') U.odakla(b); }, () => de('VR dosyaları yüklenemedi. Bağlantını denetleyip sayfayı yenile.', 1)); return b; };
    const kopya = () => dg('kopya', 'Bağlantıyı kopyala', async () => { const u = location.href.split(/[?#]/)[0]; de(await U.panoya(u) ? 'Bağlantı kopyalandı.' : u); });
    const adim = l => el('ol.vr-adim', null, l.map(m => `<li>${m}</li>`).join(''));
    const doldur = () => {
      const d = vr().destek, t = vr().telefon; let L;
      if (t) { ilk = baslaDg('telefon', 'Başlat'); L = [el('div.ayar-iki', null, [el('div', null, [el('p.kural', null, 'Telefonunu takabildiğin karton ya da plastik bir VR gözlüğü yeter.'), adim(['<b>Başlat</b>’a dokun, telefonu yan çevir.', 'Ekranın ortasını burnunun hizasına getirip gözlüğe yerleştir.', 'Başını çevir, çevrene bak.']), ilk]), el('div', null, [el('div.tuslar.dar-tus', null, E.vrTablo('bakis')), el('p.kucuk', null, 'Bluetooth oyun kumandası bağlarsan onunla da oynanır.'), el('h3', null, 'Gözlük ayarı'), aralik(), bukum(), el('p.kucuk', null, 'Görüntü çift ya da bulanıksa mercek aralığını değiştir.'), konfor()])])]; }
      else if (d) { ilk = baslaDg('gozluk', 'VR’a gir'); L = [el('p.kural', null, 'Yosa’nın yanı başında, minyatür bir körfezin içindesin. Nereye bakarsan Dolun oraya gider.'), el('div.tuslar.dar-tus', null, E.vrTablo('gozluk')), konfor(), ilk]; }
      else { ilk = kopya(); L = [el('p.kural', null, d === null ? 'Bağlı bir VR gözlüğü aranıyor.' : 'Bu cihaza bağlı bir VR gözlüğü bulamadım. Şu üç yoldan biriyle oynayabilirsin:'), el('dl.vr-yol', null, `<div><dt>${ikon('gozluk')}Meta Quest, Pico</dt><dd>Gözlüğün içindeki tarayıcıda bu adresi aç, “VR ile oyna”ya bas.</dd></div><div><dt>${ikon('tam')}Bilgisayara bağlı gözlük</dt><dd>Gözlüğü bağla, yazılımını aç, sonra bu sayfayı Chrome ya da Edge’de yenile.</dd></div><div><dt>${ikon('titresim')}Telefon</dt><dd>Bu adresi telefonunda aç, “VR ile oyna”ya bas ve telefonu karton gözlüğe tak.</dd></div>`), ilk]; }
      ic.replaceChildren(...L); };
    const oge = kagit('VR ile oyna', 'VR ile oyna', [ic, durum, el('div.alt', null, [geriDg()])], 'genis'); oge.classList.add('vr-giris'); doldur(); const birak = G.on('vrDestek', () => { doldur(); if (oge.isConnected) U.odakla(ilk); });
    return { oge, ilk, kapaninca: () => birak() };
  };

  // VR'a ilk girişte, VR'ın içinde görünen kısa tanıtım
  E.vrHos = tur => { const b = dg('tik', 'Anladım', () => U.kapat(), 'ana'), t = tur === 'telefon'; return { oge: kagit('VR kontrolleri', t ? 'Telefonunu gözlüğe tak' : 'Körfeze hoş geldin', [el('div.tuslar.dar-tus', null, E.vrTablo(t ? 'bakis' : 'gozluk')), el('div.alt', null, [b])], 'vr-hos'), ilk: b }; };

  const eskiAyar = E.ayarlar; E.ayarlar = () => {
    if (!vr()?.acik) return eskiAyar(); const yuzde = v => '%' + Math.round(v * 100), t = vr().tur === 'telefon';
    const oge = kagit('Ayarlar', 'Ayarlar', [el('div.ayar-iki', null, [el('div', null, [el('h3', null, 'Ses'), surgu('muzik', 'Müzik', 'muzik', 0, 1, .1, yuzde), surgu('ses', 'Efektler', 'efekt', 0, 1, .1, yuzde)]), el('div', null, [el('h3', null, 'Gözlük'), t ? aralik() : null, t ? bukum() : null, konfor(), anahtar('titresim', 'Titreşim', 'titresim'), el('p.kucuk', null, 'Konfor çerçevesi hareket ederken görüşün kenarını karartır; mide bulantısını azaltır.')])]), el('div.alt', null, [geriDg()])], 'genis');
    return { oge, ilk: oge.querySelector('.surgu') };
  };
}
