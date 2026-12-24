// AYÇEKEN · tam ekranlar: ana menü, duraklatma, ayarlar, nasıl oynanır, kayıt taşıma, onay, dükkân, diyalog, yetenek kartı, ölüm, final, harita.
// Her kurucu {oge, ilk?, geri?, kapaninca?, kapanmaz?, guncelle?} döndürür; açma/kapama/odak arayuz.js'te.
import { logo } from './ikon.js';
import { BOLGE, CANLI } from './veri.js';
import { haritaEkrani } from './arayuz-harita.js';
import { odaEkranlari } from './arayuz-oda.js';
import { vrEkranlari } from './arayuz-vr.js';

export const YETENEKLER = {
  kabar: { ad: 'Kabarma', ikon: 'kabar', tus: 'gelgitArti', ne: 'Dolun artık denizi bir kademe daha yukarı çekiyor. Çatılara yüzerek çık, salları yükselt.', nasil: '{gelgitArti} ile denizi kabart, {gelgitEksi} ile geri çek.', bak: 'Aşağı bak: Kabart denizi yükseltir, Çek geri alır.' },
  ciftZipla: { ad: 'Çift zıplama', ikon: 'ciftZipla', ne: 'Havadayken Dolun’a basıp bir kez daha yükselirsin. Geniş boşluklar ve yüksek kenarlar artık yolun üstünde.', nasil: 'Havadayken {zipla} tuşuna bir kez daha bas.', bak: 'Havadayken bir kez daha dokun.' },
  suzul: { ad: 'Süzülme', ikon: 'suzul', ne: 'Pelerinin rüzgârı tutuyor. Yüksekten yavaşça iner, uzaklara ulaşırsın.', nasil: 'Düşerken {zipla} tuşunu basılı tut.', bak: 'Düşerken basılı tut.' },
  dolunay: { ad: 'Dolunay atışı', ikon: 'dolunay', ne: 'Dolun bir an için dolunay olur. Zırhları sersetir, kalabalığı dağıtır.', nasil: '{at} tuşunu basılı tut, ay dolunca bırak.', bak: 'Aşağı bak, Dolunay düğmesine dokun. Ay dolunca hedefe bakıp bir daha dokun.' },
};
// Kabuk Nine: çaydanlıkta yaşayan keşiş yengeci (mürekkep çizim)
const NINE = '<svg class="nine" viewBox="0 0 200 170" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="dol" d="M62 62C44 78 42 112 62 134c22 10 58 10 80 0 20-22 18-56 0-72-22-9-58-9-80 0z"/><path d="M60 64c26 9 58 9 84 0M76 55c-1-14 50-14 49 0M94 44c-3-8 16-8 13 0M144 78c14-6 18-20 30-22l5 7c-10 6-10 28-31 36M60 80C34 70 26 100 54 116"/><path class="su" d="M52 104c10-8 18-8 26 0s18 8 26 0 18-8 26 0 14 7 20 2"/><path class="dol" d="M78 134c-4 12 6 24 24 24s30-10 26-23c-14 4-36 4-50-1z"/><path d="M92 140c-3-10-10-16-14-15M112 140c2-10 9-16 13-14"/><circle class="goz" cx="77" cy="123" r="4.5"/><circle class="goz" cx="126" cy="124" r="4.5"/><path d="M97 151c4 2 8 2 11 0M88 147l-3 1M118 147l3 1"/><path class="dol" d="M76 146c-14-2-26 2-32 12-10-4-14-14-8-22 2 5 5 7 9 7 0-5 3-9 8-10-4 8 8 6 23 13zM130 146c12-4 24-1 30 7 8-4 10-12 5-19-2 5-4 6-8 6 0-5-3-8-7-9 2 8-8 7-20 15z"/><path d="M68 156l-10 9M80 161l-6 7M126 161l6 7M138 156l10 9"/><path d="M69 118c3-5 12-6 16-1M118 118c4-6 13-5 16 0"/></svg>';

export function ekranlariKur(U) {
  const { G, el, ikon, kacis } = U, A = () => G.ayarlar.deger;
  const dg = (ik, yazi, is, sinif = '', alt = '') => el('button.dg' + (sinif && '.' + sinif), { onclick: is }, `${ikon(ik)}<span>${yazi}${alt ? `<small>${alt}</small>` : ''}</span>`);
  const kagit = (ad, baslik, ic, sinif = '') => el('section.kagit' + (sinif && '.' + sinif), { role: 'dialog', 'aria-modal': 'true', 'aria-label': ad }, [el('div.ic', null, sinif === 'genis' ? [el('div.bas', null, [el('h2', null, baslik), ic.pop()]), el('div.govde', null, ic)] : [baslik ? el('h2', null, baslik) : null, ...ic])]);   // geniş kâğıtta başlık ve Geri (son öğe) sabit, gövde kayar
  const geriDg = (yazi = 'Geri') => dg('geri', yazi, () => U.kapat(), 'ana');
  const sureYazi = s => G.kayit?.sureYazi?.(s) || (s >= 3600 ? `${Math.floor(s / 3600)} sa ` : '') + `${Math.floor(s / 60) % 60} dk`;
  const E = {}, C = G.cevrim?.gir ? G.cevrim : null;   // C: çevrim içi
  const vrDg = () => G.vr?.acik ? dg('gozluk', 'VR’dan çık', () => G.vr.bitir()) : G.vr?.basla ? dg('gozluk', 'VR ile oyna', () => U.ac('vr')) : null;

  /* ---- ana menü ---- */
  E.menu = () => {
    const o = G.kayit?.ozet?.() || null, var_ = !!G.kayit?.var?.(); const basla = d => { U.temizle(); G.basla(d); };
    const yeni = () => var_ ? U.ac('onay', { baslik: 'Yeni oyun başlasın mı?', yazi: 'Kayıtlı yolculuğun ilk fener taşında bu yenisinin üzerine yazılır. Saklamak istersen önce “Kaydı taşı” ile kodunu al.', evet: 'Yeni oyun', is: () => basla() }) : basla();
    const ozet = o ? [`${o.can ?? 0}/4 çan`, `${o.kirik ?? 0}/${o.kirikToplam ?? U.toplam().kirik} ay kırığı`, o.sureYazi || sureYazi(o.sure || 0)].join(' · ') : '';
    const ana = el('div.menu-ana', null, [var_ ? dg('devam', o?.bitti ? 'Keşfe devam et' : 'Devam et', () => basla(G.kayit.yukle()), 'birinci', ozet) : null, dg('yeni', 'Yeni oyun', yeni, var_ ? '' : 'birinci'), C ? dg('dost', 'Arkadaşlarla oyna', () => U.ac('oda')) : null, vrDg()]);
    const yan = el('div.menu-yan', null, [dg('soru', 'Nasıl oynanır', () => U.ac('nasil')), dg('ayar', 'Ayarlar', () => U.ac('ayarlar')), G.vr?.acik ? null : dg('tasi', 'Kaydı taşı', () => U.ac('tasi'))]);
    const oge = el('nav.menu', { 'aria-label': 'Ana menü' }, [el('h1', null, logo()), el('p.menu-alt', null, 'Ay denize döküldü, gelgit durdu.<br>Asandaki son parça hâlâ denizi çekebiliyor.'), ana, yan]);
    return { oge, ilk: ana.firstChild, kapanmaz: true };
  };

  /* ---- duraklatma ---- */
  E.duraklat = () => {
    const D = G.durum, tek = (i, d, a) => `<li>${ikon(i)}<b>${d}</b><span>${a}</span></li>`;
    const ilk = dg('devam', 'Oyuna dön', () => U.devam(), 'ana');
    const birlikte = !!C?.acik, odadan = () => U.ac('onay', { baslik: 'Odadan ayrılsın mı?', yazi: `Yolculuk bu cihazda ${C.kod} odasının kaydında durur; “Arkadaşlarla oyna” ekranından geri dönebilirsin.`, evet: 'Odadan ayrıl', is: () => G.modAyarla('menu') });
    const oge = kagit('Duraklatıldı', 'Demir attın', [
      G.gorev?.metin ? el('p.not', null, ikon('bayrak') + `<span>${U.zengin(G.gorev.metin)}</span>`) : null,
      el('ul.ozet', null, tek('can', CANLI.filter(b => D.canlar[b]).length + '/4', 'çan') + tek('kirik', Object.keys(D.kiriklar).length + '/' + U.toplam().kirik, 'ay kırığı') + tek('inci', D.inci, 'inci') + tek('sure', sureYazi(D.sure), 'yolda')),
      birlikte ? el('p.kucuk.durmaz', null, 'Arkadaşların oynamayı sürdürüyor. Buradayken yaratıklar sana ilişmez.') : null,
      el('div.liste', null, [ilk, birlikte ? dg('dost', `Arkadaşlar <small class="yan-kod">${C.kod} · ${C.sayi} kişi</small>`, () => U.ac('arkadaslar')) : null, dg('harita', 'Harita', () => U.ac('harita')), dg('soru', 'Nasıl oynanır', () => U.ac('nasil')), dg('ayar', 'Ayarlar', () => U.ac('ayarlar')), vrDg(), birlikte ? dg('cikis', 'Odadan ayrıl', odadan) : dg('ev', 'Ana menüye dön', () => U.ac('onay', { baslik: 'Ana menüye dönülsün mü?', yazi: 'Yolculuğun kaydedilir; devam edince son fener taşında uyanırsın.', evet: 'Menüye dön', is: () => { G.kayit?.yaz?.(); G.modAyarla('menu'); } }))])]);
    return { oge, ilk, geri: () => { U.sesCal('dugme', { perde: .8 }); U.devam(); } };
  };

  /* ---- ayarlar ---- */
  function surgu(ik, ad, anahtar, a, b, adim, yaz) {
    const s = el('div.surgu', { tabindex: '0', role: 'slider', 'aria-label': ad, 'aria-valuemin': a, 'aria-valuemax': b }, '<i></i><u></u>'), d = el('output'); let v = +(A()[anahtar] ?? 1);
    const ciz = () => { s.style.setProperty('--o', (v - a) / (b - a)); d.textContent = yaz(v); s.setAttribute('aria-valuenow', v); s.setAttribute('aria-valuetext', yaz(v)); };
    const koy = y => { y = Math.round(Math.min(b, Math.max(a, y)) / adim) * adim; y = +y.toFixed(2); if (y === v) return; v = y; ciz(); G.ayarlar.yaz(anahtar, v); };
    s._koy = o => koy(a + (b - a) * o); s._ayarla = yon => { koy(v + yon * adim); if (anahtar === 'efekt') U.sesCal('dugme'); };
    const nokta = e => { const r = s.getBoundingClientRect(); koy(a + (b - a) * (e.clientX - r.left - 12) / (r.width - 24)); };
    s.addEventListener('pointerdown', e => { s.setPointerCapture(e.pointerId); s.focus(); nokta(e); }); s.addEventListener('pointermove', e => { if (s.hasPointerCapture(e.pointerId)) nokta(e); }); s.addEventListener('pointerup', () => anahtar === 'efekt' && U.sesCal('dugme'));
    ciz(); return el('div.satir', null, [el('span.s-ad', null, ikon(ik) + ad), s, d]);
  }
  function anahtar(ik, ad, k) { const b = el('button.satir.anahtar', { role: 'switch' }, `<span class="s-ad">${ikon(ik)}${ad}</span><span class="acma"><i></i></span><output></output>`), ciz = () => { const v = !!A()[k]; b.setAttribute('aria-checked', v); b.lastChild.textContent = v ? 'Açık' : 'Kapalı'; }; const cevir = () => { G.ayarlar.yaz(k, !A()[k]); ciz(); if (k === 'titresim') G.giris?.titret?.(60, .6); }; b.addEventListener('click', cevir); b._ayarla = y => { if (!!A()[k] !== y > 0) cevir(); }; ciz(); return b; }
  function secim(ik, ad, k, secenek) { const g = el('div.secim', { role: 'group', 'aria-label': ad }), ciz = () => [...g.children].forEach((b, i) => b.setAttribute('aria-pressed', A()[k] === secenek[i][0])); for (const [v, y] of secenek) g.append(el('button', { onclick: () => { G.ayarlar.yaz(k, v); ciz(); } }, y)); ciz(); return el('div.satir.genis', null, [el('span.s-ad', null, ikon(ik) + ad), g]); }
  E.ayarlar = () => {
    const yuzde = v => '%' + Math.round(v * 100), tam = document.fullscreenEnabled ? el('button.satir.anahtar', { role: 'switch', 'aria-checked': !!document.fullscreenElement, onclick: async e => { const b = e.currentTarget; try { document.fullscreenElement ? await document.exitFullscreen() : await document.documentElement.requestFullscreen(); } catch { } const v = !!document.fullscreenElement; b.setAttribute('aria-checked', v); b.lastChild.textContent = v ? 'Açık' : 'Kapalı'; } }, `<span class="s-ad">${ikon('tam')}Tam ekran</span><span class="acma"><i></i></span><output>${document.fullscreenElement ? 'Açık' : 'Kapalı'}</output>`) : null;
    const oge = kagit('Ayarlar', 'Ayarlar', [el('div.ayar-iki', null, [
      el('div', null, [el('h3', null, 'Ses'), surgu('muzik', 'Müzik', 'muzik', 0, 1, .1, yuzde), surgu('ses', 'Efektler', 'efekt', 0, 1, .1, yuzde), el('h3', null, 'Görüntü'), secim('kalite', 'Kalite', 'kalite', [['oto', 'Otomatik'], ['dusuk', 'Düşük'], ['orta', 'Orta'], ['yuksek', 'Yüksek']]), anahtar('sarsinti', 'Sarsıntı', 'sarsinti'), tam]),
      el('div', null, [el('h3', null, 'Kontrol'), surgu('goz', 'Kamera hızı', 'hassasiyet', .2, 3, .1, v => v.toFixed(1).replace('.', ',') + '×'), anahtar('ters', 'Ters dikey', 'tersY'), anahtar('titresim', 'Titreşim', 'titresim'), anahtar('el', 'Sol el düzeni', 'solak'), el('p.kucuk', null, 'Sol el düzeni dokunmatik düğmeleri sola, yürüme çubuğunu sağa alır.')])]), el('div.alt', null, [geriDg()])], 'genis');
    return { oge, ilk: oge.querySelector('.surgu') };
  };

  /* ---- nasıl oynanır ---- */
  const GEL = (y, ad, alt) => `<figure><svg viewBox="0 0 120 84" aria-hidden="true"><path class="kum" d="M0 84V66q14-6 26-4l10-22q8-6 18 0l8 20 14 4 6-34h22l5 34 11 2v18z"/><path class="ev" d="M80 30l13-12 14 12M88 30v-0M90 44h7v8h-7z"/><path class="deniz" d="M0 ${y}q7-6 15 0t15 0 15 0 15 0 15 0 15 0 15 0 15 0V84H0z"/><circle class="ayk" cx="26" cy="15" r="7"/><path class="ip" d="M26 22V${y - 2}"/></svg><figcaption><b>${ad}</b>${alt}</figcaption></figure>`;
  E.nasil = () => {
    const govde = el('div.tuslar'); const c = () => G.giris?.cihaz || 'klavye';
    const doldur = () => { if (c() === 'bakis') { govde.innerHTML = '<h3>Telefon gözlüğü</h3>' + E.vrTablo('bakis'); return; } const dok = c() === 'dokunma', L = [['hareket', dok ? 'Yürü: ekranın bir yanında parmağını sürükle' : 'Yürü ve koş'], ['bakis', dok ? 'Etrafa bak: öbür yanda parmağını kaydır' : 'Etrafa bak'], ['zipla', 'Zıpla; suda kenara tırman'], ['vur', 'Asayla vur, üç vuruş art arda'], ['at', 'Dolun’u fırlat; aynaları yakar, geri döner'], ['kacin', 'Kaçın'], ['gelgitArti', 'Denizi kabart'], ['gelgitEksi', 'Denizi çek'], ['etkiles', 'Konuş, dinlen, al'], ['kilit', 'Hedefe kilitlen'], ['harita', 'Harita'], ['duraklat', 'Duraklat']]; if (C?.acik) L.push(['isaret', 'Arkadaşlarına işaret ver']);
      govde.innerHTML = `<h3>${{ dokunma: 'Dokunmatik', kumanda: 'Oyun kumandası', klavye: 'Klavye ve fare', vr: 'VR kumandaları' }[c()]}</h3><dl>` + L.map(([a, y]) => `<div><dt>${U.tusHtml(a)}</dt><dd>${y}</dd></div>`).join('') + '</dl>'; };
    doldur(); const oge = kagit('Nasıl oynanır', 'Nasıl oynanır', [
      el('div.gelgit-ders', null, GEL(74, 'Çekik', 'Batık yollar açılır.') + GEL(58, 'Orta', 'Denizin uyuduğu yer.') + GEL(36, 'Kabarık', 'Yüzerek çatılara çık. Tuzla çanı verir.')),
      el('p.kural', null, 'Her bölgede üç <b>ay aynası</b> var. Üçünü Dolun’la yakınca çanın kafesi açılır. Çana vur, bölge uyansın ve sana yeni bir yetenek versin.'), govde,
      el('p.kural', null, 'Tuz yaratıkları suda erir, mürekkepliler karada çaresizdir. Önce denizi, sonra asanı kullan. Soğuk suda nefesin azalır; halka boşalmadan sığa çık.'), el('div.alt', null, [geriDg()])], 'genis');
    return { oge, ilk: oge.querySelector('.alt button'), cihaz: doldur, guncelle() { const y = G.giris?.basti; if (!y) return; const ic = oge.querySelector('.govde'); if (y('asagi')) ic.scrollBy({ top: 130, behavior: 'smooth' }); if (y('yukari')) ic.scrollBy({ top: -130, behavior: 'smooth' }); } };
  };

  /* ---- kaydı taşı ---- */
  const panoya = U.panoya = async m => { try { await navigator.clipboard.writeText(m); return true; } catch { const t = el('textarea', { style: 'position:fixed;opacity:0' }); t.value = m; document.body.append(t); t.select(); let r = false; try { r = document.execCommand('copy'); } catch { } t.remove(); return r; } };
  E.tasi = () => {
    const kod = G.kayit?.kisaKod?.() || '', durumYazi = el('p.sonuc', { role: 'status' }), giris = el('textarea', { rows: 3, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-label': 'Kayıt kodunu yapıştır', placeholder: 'Kodu buraya yapıştır' });
    const de = (m, k) => { durumYazi.textContent = m; durumYazi.classList.toggle('kotu', !!k); };
    const yukle = () => { const m = giris.value.trim(); if (!m) return de('Önce kodu kutuya yapıştır.', 1); const r = G.kayit?.koddanYukle?.(m); if (!r?.tamam) return de(r?.hata || 'Kod okunamadı.', 1); U.kapat(); U.temizle(); U.ac('menu'); G.arayuz.bildir('Kayıt yüklendi', { alt: 'Devam et’e basınca kaldığın yerden sürer.', tur: 'kayit' }); };
    const al = dg('tasi', 'Kodu kopyala', async () => de(await panoya(kod) ? 'Kod kopyalandı. Öbür cihazda aşağıdaki kutuya yapıştır.' : 'Kopyalanamadı; kodu elle seçip kopyala.')); if (!kod) al.disabled = true;
    const oge = kagit('Kaydı taşı', 'Kaydı taşı', [el('p.kural', null, 'Kayıtlar bu cihazda durur. Başka bir cihazda sürdürmek için kodu oraya götür.'),
      el('div.ayar-iki', null, [el('div', null, [el('h3', null, 'Bu cihazdan al'), el('code.kod', null, kacis(kod || 'Henüz kayıtlı bir yolculuk yok.')), al]), el('div', null, [el('h3', null, 'Bu cihaza getir'), giris, dg('tik', 'Kodu yükle', yukle)])]), durumYazi, el('div.alt', null, [geriDg()])], 'genis');
    return { oge, ilk: kod ? al : giris };
  };

  /* ---- onay ---- */
  E.onay = v => { const hayir = dg('geri', 'Vazgeç', () => U.kapat(), 'ana'); return { oge: kagit(v.baslik, v.baslik, [el('p.kural', null, v.yazi), el('div.alt.yan', null, [hayir, dg('tik', v.evet, v.is)])], 'dar'), ilk: hayir }; };

  /* ---- diyalog ---- */
  E.diyalog = ({ satirlar, bitince }) => {
    const kim = el('b.kim'), yazi = el('p', { 'aria-live': 'polite' }), ok = el('span.d-ok', null, ''), oge = el('div.diyalog', { role: 'dialog', 'aria-label': 'Konuşma' }, [el('div.d-kutu', null, [kim, yazi, ok])]); let i = -1, n = 0, metin = '', bitti = false, t = 0;
    const son = () => { yazi.innerHTML = U.zengin(metin); bitti = true; ok.innerHTML = (U.dokunma() ? ikon('el') : U.tusHtml('onay')) + (i === satirlar.length - 1 ? 'Kapat' : 'Devam'); oge.classList.add('hazir'); };
    const satir = () => { const s = satirlar[++i]; if (!s) return bitince(); kim.textContent = s.kim || ''; kim.hidden = !s.kim; metin = String(s.yazi ?? ''); n = 0; t = 0; bitti = false; oge.classList.remove('hazir'); yazi.textContent = ''; if (matchMedia('(prefers-reduced-motion:reduce)').matches) son(); };
    const ilerle = () => { if (!bitti) { if (i >= 0) son(); } else { U.sesCal('dugme'); satir(); } }; oge.addEventListener('click', ilerle); satir();
    return { oge, ilerle, geri: ilerle, guncelle(dt) { if (bitti) return; t += dt * 46; const m = Math.min(metin.length, Math.floor(t)); if (m > n) { let k = metin.slice(0, m); const a = k.lastIndexOf('{'); if (a >= 0 && !k.includes('}', a)) { t = metin.indexOf('}', a) + 1 || metin.length; return; } if (/\p{L}/u.test(metin[m - 1]) && (m >> 2) !== (n >> 2)) U.sesCal('konusma', { guc: .4, perde: /Nine/.test(satirlar[i].kim) ? .8 : 1.1 }); n = m; yazi.innerHTML = U.zengin(k) + `<span class="gizli">${U.zengin(metin.slice(m))}</span>`; if (m >= metin.length) son(); } } };
  };

  /* ---- dükkân ---- */
  const UI = { can: 'kalp', asa: 'asa', ay: 'ay', nefes: 'nefes' }, UA = { can: 'Kabuk kat', asa: 'Asa kancası', ay: 'Dolun’un parıltısı', nefes: 'Derin nefes' };
  E.dukkan = ({ urunler, al }) => {
    const kese = el('p.kese', { role: 'status' }), liste = el('div.urunler'), not = el('p.d-not', { role: 'status' }, 'İncin varsa işim de var evladım.'); let L = typeof urunler === 'function' ? urunler() : urunler;
    const bilgi = u => ({ id: u.id, ad: u.ad || UA[u.id] || u.id, ne: u.aciklama || u.ne || u.yazi || u.alt || u.acik || '', kademe: u.kademe ?? u.duzey ?? G.durum.yukseltme[u.id] ?? 0, en: u.enCok ?? u.enFazla ?? u.max ?? u.toplam ?? 3, fiyat: u.fiyat ?? u.ucret ?? 0 });
    const ciz = () => { const od = document.activeElement?.dataset?.id; if (typeof urunler === 'function') L = urunler(); kese.innerHTML = ikon('inci') + `<b>${G.durum.inci}</b> inci`; liste.textContent = '';
      for (const h of L) { const u = bilgi(h), dolu = u.kademe >= u.en || h.bitti, f = Array.isArray(u.fiyat) ? u.fiyat[u.kademe] : u.fiyat, yok = !dolu && G.durum.inci < f;
        const b = el('button.urun', { 'data-id': u.id, 'aria-disabled': dolu || yok, onclick: () => { if (dolu) { not.textContent = 'Buna ekleyecek bir şeyim kalmadı.'; return; } if (yok) { not.textContent = `${f - G.durum.inci} inci daha getir, konuşalım.`; b.classList.remove('sars'); void b.offsetWidth; b.classList.add('sars'); U.sesCal('kilitli', { guc: .5 }); return; } const r = al(u.id); if (r === false) { not.textContent = 'Şimdi olmadı.'; return; } if (Array.isArray(r)) L = r; not.textContent = 'Güle güle kullan, tuzu bol olsun.'; ciz(); } },
          `<span class="u-ik">${ikon(UI[u.id] || 'inci')}</span><span class="u-ad"><b>${kacis(u.ad)}</b><small>${kacis(u.ne)}</small></span><span class="u-kad" role="img" aria-label="Kademe ${u.kademe} / ${u.en}">${Array.from({ length: u.en }, (_, i) => `<i class="${i < u.kademe ? 'd' : ''}"></i>`).join('')}</span><span class="u-f${yok ? ' yok' : ''}">${dolu ? 'Tamam' : ikon('inci') + f}</span>`);
        liste.append(b); if (od === u.id) U.odakla(b); } };
    ciz(); const oge = kagit('Kabuk Nine’nin tezgâhı', '', [el('div.nine-kol', null, [el('div', null, NINE), el('h2', null, 'Kabuk Nine'), not]), el('div.tezgah', null, [kese, liste, el('div.alt', null, [dg('geri', 'Tezgâhtan ayrıl', () => U.devam(), 'ana')])])], 'dukkan');
    return { oge, ilk: liste.firstChild, geri: () => { U.sesCal('dugme', { perde: .8 }); U.devam(); } };
  };

  /* ---- yetenek kartı ---- */
  E.yetenek = ({ yetenek, bolge, bitince }) => { const y = YETENEKLER[yetenek], bak = G.giris?.cihaz === 'bakis' && y.bak, b = dg('tik', 'Yola devam', bitince, 'ana');
    return { oge: kagit('Yeni yetenek: ' + y.ad, '', [el('div.y-ik', null, ikon(y.ikon)), el('p.y-ust', null, `${BOLGE[bolge]?.ad || ''} çanı uyandı`), el('h2', null, y.ad), el('p.kural', null, y.ne), el('p.y-nasil', null, U.zengin(bak ? bak : U.dokunma() ? y.nasil.replace(/ tuşu(na|nu)/g, (m, e) => e === 'na' ? ' düğmesine' : ' düğmesini') : y.nasil)), el('div.alt', null, [b])], 'yetenek'), ilk: b, geri: bitince }; };

  /* ---- ölüm: oyuncu.js birkaç saniye sonra kendisi diriltir; tuşa basan beklemez ---- */
  E.olum = () => { let s = 0; const diril = () => { if (s < .9) return; if (G.oyuncu?.dirilt) return G.oyuncu.dirilt(); const D = G.durum, k = D.kontrol && G.nesne?.kontrolYeri?.(D.kontrol); D.can = D.canMax; if (k) G.oyuncu.isinla?.(k.x, k.z, k.yon); G.modAyarla('oyun'); };
    const b = dg('dalga', 'Uyan', diril); return { oge: el('section.son', { role: 'dialog', 'aria-label': 'Yenildin' }, [el('h2', null, 'Deniz seni kıyıya bıraktı'), el('p', null, 'Dolun ışığını kısıp başında bekledi.'), b]), ilk: b, kapanmaz: true, guncelle(dt) { s += dt; } }; };

  /* ---- final ---- */
  E.final = () => {
    const D = G.durum, top = U.toplam(), kir = Object.keys(D.kiriklar).length, kirT = top.kirik, inc = Object.keys(D.inciler).length || D.inci, incT = top.inci, bitis = Number.isFinite(D.gorev.bitis) ? D.gorev.bitis : Math.round(D.sure), sure = sureYazi(bitis), r = C?.acik ? null : G.kayit?.rekor?.();
    const durum = el('p.sonuc', { role: 'status' }), adres = location.href.split(/[?#]/)[0], metin = `Ayçeken’i bitirdim: ${sure}, ${inc} inci, ${kir}/${kirT} ay kırığı. Ay yeniden doğdu.`;
    const paylas = dg('paylas', 'Sonucu paylaş', async () => { if (navigator.share) try { await navigator.share({ title: 'Ayçeken', text: metin, url: adres }); return; } catch (e) { if (e.name === 'AbortError') return; } durum.textContent = await panoya(metin + ' ' + adres) ? 'Sonuç kopyalandı, istediğin yere yapıştır.' : metin; });
    const ilk = dg('devam', 'Keşfe devam et', () => U.devam(), 'ana'), k = (i, b, a) => `<li>${ikon(i)}<b>${b}</b><span>${a}</span></li>`;
    const oge = kagit('Son', 'Ay yeniden doğdu', [el('p.kural', null, 'Kör Fener artık yürümüyor; ışığı yerinde, denize bakıyor. Suskun Körfez yeniden kabarıp çekiliyor. Yosa asasını omzuna aldı, Dolun gökyüzüne uzun uzun baktı ve kalmayı seçti.'),
      el('ul.ozet', null, k('sure', sure, r && r.sure < bitis ? `en iyi ${sureYazi(r.sure)}` : 'süre') + k('inci', inc + (incT ? '/' + incT : ''), 'inci') + k('kirik', `${kir}/${kirT}`, 'ay kırığı') + k('dalga', D.olum, 'kıyıya vurma')),
      el('p.tesekkur', null, kir < kirT ? `Oynadığın için teşekkürler. Körfezde hâlâ ${kirT - kir} ay kırığı seni bekliyor.` : 'Oynadığın için teşekkürler. Körfezin bütün kırıklarını buldun.'), durum,
      el('div.alt.yan', null, [ilk, paylas, dg('ev', C?.acik ? 'Odadan ayrıl' : 'Ana menü', () => { G.kayit?.yaz?.(); G.modAyarla('menu'); })])], 'final');
    return { oge, ilk, kapanmaz: true };
  };

  E.harita = () => haritaEkrani(U);
  if (C) odaEkranlari(U, E, { dg, kagit, geriDg, sureYazi }); vrEkranlari(U, E, { dg, kagit, geriDg, surgu, anahtar });
  return E;
}
