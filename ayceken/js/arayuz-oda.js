// AYÇEKEN · çevrim içi ekranlar ve göstergeler: oda kur/katıl, davet, arkadaş listesi, ad ve pelerin seçimi, isim etiketleri, işaret paleti. Stil css/oda.css.
// Oda mantığı cevrim.js'te (C); burası yalnızca gösterir ve çağırır. odaEkranlari(U, E): ekranları ekler. odaHud(U): oyun içi katman {guncelle, tuslar, paletAcik}.
import { BOLGE } from './veri.js';
import { kenarIt, elips } from './arayuz-hud.js';
import { Vector3 } from '../vendor/three/three.module.min.js';

const DURUM = { duraklat: 'molada', diyalog: 'konuşuyor', olum: 'yenildi, uyanıyor', final: 'sonu izliyor' };
export const davetAdresi = kod => `${location.href.split(/[?#]/)[0]}?oda=${kod}`;
// Adres çubuğu odayı göstersin: sayfa yenilenince aynı odaya dönülür, adres kopyalanınca davet olur
export const adresYaz = kod => { try { const u = new URL(location.href); kod ? u.searchParams.set('oda', kod) : u.searchParams.delete('oda'); history.replaceState(history.state, '', u.pathname + u.search.replace(/=(?=&|$)/g, '') + u.hash); } catch { /* gömülü sayfa */ } };

export function odaEkranlari(U, E, { dg, kagit, geriDg, sureYazi }) {
  const { G, el, ikon, kacis } = U, C = G.cevrim, P = C.PELERIN;
  // Pelerin simgesi: yakası, gövdesi ve dalgalı eteğiyle üç tonlu bez
  const pelerin = n => `<svg class="pelerin" viewBox="0 0 36 36" aria-hidden="true"><path fill="${P[n].bez[1]}" d="M13 6c3.300 1.900 6.700 1.900 10 0 5.700 5 9.200 12.600 10.500 22.800-2.600 2.300-5 2.300-7.100.200-2.500 2.200-5.100 2.200-7.600.200h-1.600c-2.500 2-5.100 2-7.600-.200-2.100 2.100-4.500 2.100-7.100-.200C3.800 18.600 7.300 11 13 6z"/><path fill="${P[n].bez[2]}" d="M4 23.500c3.500 2.400 7.500 2.300 11.500.500 1.700-.8 3.300-.8 5 0 4 1.800 8 1.900 11.500-.500l1.500 5.300c-2.600 2.300-5 2.300-7.100.200-2.500 2.200-5.100 2.200-7.600.200h-1.600c-2.500 2-5.100 2-7.600-.200-2.100 2.100-4.500 2.100-7.100-.200z"/><path fill="${P[n].bez[0]}" d="M13 6c3.300 1.900 6.700 1.900 10 0l4.500 5.500c-6.200 3.600-12.800 3.600-19 0z"/><path class="cz" d="M13 6c3.300 1.900 6.700 1.900 10 0 5.700 5 9.200 12.600 10.500 22.800-2.600 2.300-5 2.300-7.100.200-2.500 2.200-5.100 2.200-7.600.200h-1.600c-2.500 2-5.100 2-7.600-.200-2.100 2.100-4.500 2.100-7.100-.200C3.800 18.600 7.300 11 13 6z"/></svg>`;
  const ozetYazi = o => o ? [`${o.can}/4 çan`, `${o.kirik} ay kırığı`, sureYazi(o.sure)].join(' · ') : '';
  const kodGoster = kod => el('output.oda-kodu', { 'aria-label': 'Oda kodu ' + [...kod].join(' ') }, [...kod].map(c => `<i>${c}</i>`).join(''));
  const bagla = (kod, secim) => U.ac('baglan', { kod, secim });

  // "Sen" satırı: ad ve pelerin; basınca seçim ekranı
  function kimlikDg() { const b = el('button.kimlik', { onclick: () => U.ac('kimlik') }), ciz = () => { b.innerHTML = `${pelerin(C.renk)}<span><b>${kacis(C.AD[C.ad])}</b><small>${P[C.renk].ad} pelerin</small></span><em>Değiştir</em>`; b.setAttribute('aria-label', `Adın ${C.AD[C.ad]}, pelerinin ${P[C.renk].ad}. Değiştir`); }; ciz(); b._ciz = ciz; return b; }

  /* ---- oda kur / katıl ---- */
  E.oda = () => {
    const kayit = !!G.kayit?.var?.(), son = C.odalar().map(o => [o, C.odaOzet(o.kod)]).filter(x => x[1]), kim = kimlikDg();
    const kur = dg('yeni', 'Yeni yolculukla kur', () => bagla(C.kodUret(), 'yeni'), 'ana'), katil = dg('tik', 'Katıl', () => { if (C.kodTam(giris.value)) bagla(C.kodDuzelt(giris.value), 'katil'); else { giris.focus(); de('Kod beş harf ya da rakam.', 1); } });
    const durum = el('p.sonuc', { role: 'status' }), de = (m, k) => { durum.textContent = m; durum.classList.toggle('kotu', !!k); };
    const giris = el('input.oda-kod', { type: 'text', maxlength: 200, autocomplete: 'off', autocapitalize: 'characters', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'go', 'aria-label': 'Beş harfli oda kodu', placeholder: '•••••' });
    giris.addEventListener('input', () => { const k = C.kodDuzelt(giris.value); if (giris.value !== k) giris.value = k; de(''); }); giris.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); katil.click(); } });
    let yaziZ = 0; giris.addEventListener('focus', () => { clearTimeout(yaziZ); U.kok.classList.toggle('yaziyor', U.dokunma()); });
    giris.addEventListener('blur', () => { clearTimeout(yaziZ); yaziZ = setTimeout(() => { U.kok.classList.remove('yaziyor'); scrollTo(0, 0); }, 350); });   // hemen kalksa kâğıt parmağın altından kayar, “Katıl” dokunuşu boşa giderdi
    // VR'da klavye yoktur: kod ışınla ya da bakışla harf harf girilir
    const harfEkle = h => { giris.value = h ? C.kodDuzelt(giris.value + h) : giris.value.slice(0, -1); de(''); if (C.kodTam(giris.value)) U.odakla(katil); }, takim = G.vr?.acik ? el('div.tus-takimi', { role: 'group', 'aria-label': 'Kod harfleri' }, [...[...C.HARF].map(h => el('button', { onclick: () => harfEkle(h) }, h)), el('button.sil', { onclick: () => harfEkle('') }, 'Sil')]) : null;
    const oge = kagit('Arkadaşlarla oyna', 'Arkadaşlarla oyna', [el('div.ayar-iki', null, [
      el('div', null, [el('h3', null, 'Oda kur'), el('p.kural.durmaz', null, `Körfezi birlikte uyandırın. Deniz, aynalar ve çanlar ortaktır; Kör Fener’e birlikte çıkarsınız. En çok ${C.ENCOK} kişi.`), kur,
        kayit ? dg('devam', 'Kayıtlı yolculuğumla kur', () => bagla(C.kodUret(), 'kayit'), '', 'Tek kişilik kaydın değişmez.') : null, el('h3', null, 'Sen'), kim]),
      el('div', null, [el('h3', null, 'Odaya katıl'), giris, takim, katil, durum, son.length ? el('h3', null, 'Son odaların') : null, son.length ? el('div.odalar', null, son.slice(0, 4).map(([o, z]) => el('button.oda-son', { onclick: () => bagla(o.kod, 'geri'), 'aria-label': `${o.kod} odasına dön` }, `<b>${o.kod}</b><small>${ozetYazi(z)}</small>${ikon('git')}`))) : null])]),
      el('div.alt', null, [geriDg()])], 'genis');
    oge.classList.add('oda'); return { oge, ilk: kur, tazele: () => kim._ciz(), kapaninca: () => U.kok.classList.remove('yaziyor') };
  };

  /* ---- davet bağlantısıyla gelen ---- */
  E.davetli = kod => {
    const z = C.odaOzet(kod), kim = kimlikDg(), katil = dg('dost', z ? 'Odaya dön' : 'Odaya katıl', () => bagla(kod, z ? 'geri' : 'katil'), 'ana');
    const oge = kagit('Davet', z ? 'Odan seni bekliyor' : 'Arkadaşın çağırıyor', [kodGoster(kod), el('p.kural', null, z ? `Bu odada kaldığın yerden sürersin: ${ozetYazi(z)}.` : 'Suskun Körfez’i birlikte uyandıracaksınız. Tek kişilik kaydın varsa ona dokunulmaz.'), kim, el('div.alt.yan', null, [katil, dg('geri', 'Şimdi değil', () => { adresYaz(''); U.kapat(); })])], 'dar');
    oge.classList.add('oda'); return { oge, ilk: katil, tazele: () => kim._ciz(), geri: () => { adresYaz(''); U.kapat(); } };
  };

  /* ---- bağlanıyor / olmadı ---- */
  E.baglan = ({ kod, secim }) => {
    const baslik = el('h2'), yazi = el('p.kural', { role: 'status' }), dalga = el('div.bekle', { 'aria-hidden': 'true' }, '<i></i><i></i><i></i>'), alt = el('div.alt.yan'); let bitti = false;
    const cik = () => { bitti = true; C.vazgec(); U.kapat(); }, dugmeler = l => { alt.replaceChildren(...l); if (oge.isConnected) U.odakla(l[0]); };
    // Odada kimse yok: hatta beklenir, arkadaş gelince oda kendiliğinden açılır
    const bosta = G.on('odaBos', e => { if (e.kod !== kod || bitti || !oge.isConnected) return; baslik.textContent = 'Arkadaşını bekliyorum'; yazi.textContent = `${kod} odasında şu an kimse yok. Arkadaşın oyuna dönünce kendiliğinden girersin. Kod yanlışsa geri dönüp düzelt.`; dugmeler([dg('dost', 'Beklemeden başla', () => dene('yeni'), 'ana'), dg('geri', 'Geri', cik)]); });
    async function dene(s) {
      dalga.hidden = false; baslik.textContent = s === 'yeni' || s === 'kayit' ? 'Oda kuruluyor' : 'Odaya giriliyor'; yazi.textContent = `Kod: ${kod}`; dugmeler([dg('kapat', 'Vazgeç', cik)]);
      try { await C.gir(kod, s); bitti = true; } catch (e) {
        if (bitti || e.message === 'iptal') return; dalga.hidden = true; baslik.textContent = 'Odaya girilemedi'; yazi.textContent = e.message; U.sesCal('kilitli', { guc: .4 }); dugmeler([dg('sure', 'Yeniden dene', () => dene(s), 'ana'), dg('geri', 'Geri', cik)]); }
    }
    const oge = kagit('Oda bağlantısı', '', [baslik, dalga, yazi, alt], 'dar'); dene(secim);
    return { oge, ilk: alt.firstChild, geri: cik, kapaninca() { bosta(); if (!bitti) { bitti = true; C.vazgec(); } } };
  };

  /* ---- arkadaşlar ve davet ---- */
  E.arkadaslar = v => {
    const ilkKez = v === 'yeni', kod = C.kod, durum = el('p.sonuc', { role: 'status' }), liste = el('div.kisiler'), baslik = el('h3'), hat = el('p.kucuk'), adres = davetAdresi(kod); let eski = '', t = 0;
    const kopya = dg('kopya', 'Bağlantıyı kopyala', async () => { durum.textContent = await U.panoya(adres) ? 'Bağlantı kopyalandı, arkadaşına gönder.' : `Kopyalanamadı. Arkadaşına kodu söyle: ${kod}`; }, U.dokunma() && navigator.share ? '' : 'ana');
    const paylas = navigator.share && !G.vr?.acik ? dg('paylas', 'Davet gönder', async () => { try { await navigator.share({ title: 'Ayçeken', text: `Ayçeken’de odama gel. Kod: ${kod}`, url: adres }); } catch (e) { if (e.name !== 'AbortError') durum.textContent = `Paylaşılamadı. Arkadaşına kodu söyle: ${kod}`; } }, U.dokunma() ? 'ana' : '') : null;
    const satir = (id, ad, renk, alt, dugme) => `<div class="kisi">${pelerin(renk)}<span><b>${kacis(ad)}</b><small>${kacis(alt)}</small></span>${dugme ? `<button class="dg" type="button" data-id="${id}" aria-label="${kacis(ad)} oyuncusunun yanına git">${ikon('git')}Yanına git</button>` : ''}</div>`;
    const ciz = () => {
      const l = [...C.dostlar.values()], yer = d => BOLGE[G.bolgeBul(d.yer.x, d.yer.z)]?.ad || 'Açık deniz'; let h = satir('', C.AD[C.ad], C.renk, 'sen', false); for (const d of l) h += satir(d.id, C.AD[d.ad], d.renk, [yer(d), DURUM[d.mod] || `${Math.ceil(d.can)}/${d.canMax} can`].join(' · '), !!d.iyi); if (!l.length) h += '<p class="kural yalniz">Henüz gelen yok. Bağlantıyı açan doğrudan bu odaya girer; buradan çıkıp oynamaya başlayabilirsin.</p>';
      hat.textContent = C.kopuk ? 'Bağlantı koptu, yeniden bağlanıyorum.' : `Kodu bilen herkes girebilir. Bağlantı ${C.gecikme < 160 ? 'iyi' : C.gecikme < 350 ? 'idare eder' : 'yavaş'}.`; const bas = `Odadakiler (${C.sayi}/${C.ENCOK})`; if (h + bas === eski) return; eski = h + bas;
      const od = document.activeElement?.dataset?.id; baslik.textContent = bas; liste.innerHTML = h; if (od) U.odakla([...liste.querySelectorAll('button')].find(b => b.dataset.id === od) || kopya);
    };
    liste.addEventListener('click', e => { const id = e.target.closest?.('button')?.dataset.id; if (!id) return; if (C.yaninaGit(id)) U.devam(); else durum.textContent = 'Şu an yanına gidilemiyor; sağlam bir yere basmasını bekle.'; });
    ciz(); const don = ilkKez ? dg('devam', 'Oyuna başla', () => U.devam(), 'ana') : geriDg();
    const oge = kagit('Arkadaşlar', ilkKez ? 'Odan hazır' : 'Arkadaşlar', [el('div.ayar-iki', null, [el('div', null, [el('h3', null, 'Davet et'), kodGoster(kod), paylas, kopya, durum, hat]), el('div', null, [baslik, liste])]), el('div.alt', null, [don])], 'genis');
    oge.classList.add('oda'); return { oge, ilk: paylas && U.dokunma() ? paylas : kopya, guncelle(dt) { if ((t += dt) > .4) { t = 0; if (C.acik) ciz(); } } };
  };

  /* ---- ad ve pelerin ---- */
  E.kimlik = () => {
    const alinan = al => new Set([...C.dostlar.values()].map(d => d[al])), adlar = el('div.adlar', { role: 'group', 'aria-label': 'Ad' }), renk = el('div.renkler', { role: 'group', 'aria-label': 'Pelerin rengi' });
    const ciz = () => { const a = alinan('ad'), r = alinan('renk'); [...adlar.children].forEach((b, i) => { b.disabled = a.has(i); b.setAttribute('aria-pressed', C.ad === i); }); [...renk.children].forEach((b, i) => { b.disabled = r.has(i); b.setAttribute('aria-pressed', C.renk === i); }); };
    C.AD.forEach((ad, i) => adlar.append(el('button', { onclick: () => { C.adSec(i); ciz(); } }, ad))); P.forEach((p, i) => renk.append(el('button', { 'aria-label': p.ad, onclick: () => { C.renkSec(i); ciz(); } }, pelerin(i) + p.ad))); ciz();
    const oge = kagit('Ad ve pelerin', 'Körfezdeki adın', [el('div.ayar-iki', null, [el('div', null, [el('h3', null, 'Ad'), adlar]), el('div', null, [el('h3', null, 'Pelerin'), renk, el('p.kucuk', null, 'Gerçek adın istenmez ve hiçbir yere gönderilmez; arkadaşların yalnızca bu adı görür.')])]), el('div.alt', null, [geriDg('Tamam')])], 'genis');
    oge.classList.add('oda'); return { oge, ilk: adlar.children[C.ad] };
  };
}

/* ===== oyun içi: arkadaş şeridi, isim etiketleri, işaret paleti ===== */
export function odaHud(U) {
  const { G, kok, el, ikon, kacis } = U, C = G.cevrim, hud = kok.querySelector('.hud'), sag = hud.querySelector('.hud-sag'), v = new Vector3();
  const serit = el('div.dostlar', { hidden: true, 'aria-label': 'Arkadaşların' }), kopuk = el('span.kopuk', { hidden: true }, ikon('uyari') + 'Yeniden bağlanıyorum'), etiketler = el('div.dadlar', { 'aria-hidden': 'true' }); serit.append(kopuk); hud.querySelector('.hud-bilgi').append(serit); hud.prepend(etiketler);
  const kart = new Map(); let acik = false, sureP = 0, secili = 0, suz = 0;
  // Değer değişmedikçe DOM'a dokunma
  const yaz = (k, ad, d, f) => { if (k[ad] !== d) { k[ad] = d; f(d); } };
  const etiketYap = (ben) => { const o = el('div.dad' + (ben ? '.ben' : ''), null, `<svg class="dad-ok" viewBox="-24 -24 48 48"><path d="M0-22 7-12.500Q0-16-7-12.500z"/></svg><span class="balon" hidden></span><b></b><small></small>`); etiketler.append(o); return { o, ok: o.firstChild, balon: o.children[1], ad: o.children[2], uz: o.children[3] }; };
  const benim = { e: etiketYap(true) };

  function esitle() {
    for (const [id, k] of kart) if (!C.dostlar.has(id)) { k.cip.remove(); k.e.o.remove(); kart.delete(id); }
    for (const [id, d] of C.dostlar) { let k = kart.get(id); if (!k) { k = { cip: el('span.cip', null, '<i><u></u></i><b></b>'), e: etiketYap() }; serit.insertBefore(k.cip, kopuk); kart.set(id, k); }
      const ad = C.AD[d.ad], r = C.PELERIN[d.renk].isaret; k.cip.style.setProperty('--r', r); k.e.o.style.setProperty('--r', r); k.cip.lastChild.textContent = k.e.ad.textContent = ad; k.harf = ad.slice(0, 2); k.durum = null; }
    benim.e.o.style.setProperty('--r', C.PELERIN[C.renk].isaret); kok.classList.toggle('birlikte', C.acik); serit.hidden = !C.acik || !kart.size && !C.kopuk; isaretDg.hidden = !C.acik || !kart.size; if (isaretDg.hidden) palet(false);
  }

  /* işaret paleti: T / 1–6, kumandada yön tuşu sağ-sol + Y, dokunmatikte haritanın yanındaki düğme */
  const isaretDg = el('button.hud-dg', { hidden: true, tabindex: '-1', 'aria-label': 'İşaret ver', 'aria-expanded': 'false', onclick: () => palet(!acik) }, ikon('isaret')); sag.prepend(isaretDg);
  const pal = el('div.isaretler', { hidden: true, role: 'group', 'aria-label': 'İşaretler' }, C.ISARET.map((s, i) => el('button', { tabindex: '-1', onclick: () => ver(i) }, `<kbd>${i + 1}</kbd>${ikon(s.ikon)}<span>${s.ad}</span>`))); hud.append(pal);
  const isaretle = () => [...pal.children].forEach((b, i) => b.classList.toggle('secili', i === secili && /kumanda|vr/.test(kok.dataset.cihaz)));
  function palet(d) { d = !!d && !isaretDg.hidden; sureP = 6; if (d === acik) return; acik = d; pal.hidden = !d; isaretDg.setAttribute('aria-expanded', d); if (d) { kok.dataset.cihaz = G.giris?.cihaz || ''; isaretle(); } }
  function ver(n) { palet(false); if (C.isaretVer(n)) U.sesCal('bildirim', { perde: 1.15, guc: .7 }); }
  addEventListener('pointerdown', e => { if (acik && !pal.contains(e.target) && !isaretDg.contains(e.target)) palet(false); }, true);
  function giris(dt) {
    const b = G.giris?.basti; if (!b || isaretDg.hidden) return; for (let i = 0; i < C.ISARET.length; i++) if (b('isaret' + (i + 1))) return ver(i);
    if (b('isaret')) palet(!acik); const y = b('isaretSonraki') - b('isaretOnceki'); if (y) { if (acik) secili = (secili + y + C.ISARET.length) % C.ISARET.length; palet(true); sureP = 6; isaretle(); } if (acik && b('isaretTamam')) return ver(secili); if (acik && (sureP -= dt) <= 0) palet(false);
  }

  // Ekrandaki yer; dışarıdaysa kenar elipsine çekilir (hedef okuyla aynı kural)
  const kenar = [];
  function yerles(e, x3, y3, z3, w, h) {
    v.set(x3, y3, z3).applyMatrix4(G.kam.matrixWorldInverse); const arka = v.z > -.1; v.applyMatrix4(G.kam.projectionMatrix); let x = v.x, y = v.y; if (arka) { x = -x; y = -Math.abs(y) - .2; const n = Math.hypot(x, y) || 1; x = x / n * 2; y = y / n * 2; }
    const rx = 1 - 96 / w, [ry, orta] = elips(w, h, 150), m = Math.hypot(x / rx, (y - orta) / ry), dis = arka || Math.abs(x) > 1 - 40 / w || Math.abs(y) > 1 - 30 / h; if (dis) { x /= m || 1; y = orta + (y - orta) / (m || 1); }
    // Kenardakiler: yazı içeriye doğru yaslanır, aynı yandakiler üst üste binmez
    let Y = (1 - y) * h / 2, X = (x + 1) * w / 2, yan = ''; if (dis) { X = kenarIt(kok, X, Y, w, h); yan = X < w * .375 ? 'sol' : X > w * .625 ? 'sag' : 'orta'; const adim = Y > h * .5 ? -44 : 44; for (let i = 0; i < 6 && kenar.some(k => k[0] === yan && Math.abs(k[1] - Y) < 44); i++) Y += adim; kenar.push([yan, Y]); }
    e.o.style.transform = `translate(${Math.round(X)}px,${Math.round(Y)}px)`; yaz(e, 'dis', yan, d => { e.o.classList.toggle('dis', !!d); e.o.dataset.yan = d; }); if (dis) yaz(e, 'aci', Math.round(Math.atan2(x * w, (y - orta) * h) * 57.3 / 3) * 3, d => { e.ok.style.transform = `rotate(${d}deg)`; });
  }
  const balonYaz = (e, s) => yaz(e, 'bal', s ? s.n : -1, n => { e.balon.hidden = n < 0; e.o.classList.toggle('sesli', n >= 0); if (n >= 0) e.balon.innerHTML = ikon(C.ISARET[n].ikon) + kacis(C.ISARET[n].ad); });
  function guncelle(dt) {
    if (!C.acik) { if (!serit.hidden || kart.size) esitle(); yaz(benim.e, 'var', false, d => benim.e.o.classList.toggle('var', d)); return; } if (G.mod !== 'oyun') { palet(false); return; }
    const vr = !!G.vr?.acik;   // VR'da ad etiketleri üç boyutludur (vr-panel.js)
    giris(dt); kenar.length = 0; if (U.hud.okYer) kenar.push(U.hud.okYer); const w = innerWidth, h = innerHeight, p = G.oyuncu.pos; yaz(serit, '_k', C.kopuk, d => { kopuk.hidden = !d; esitle(); });
    for (const [id, k] of kart) {
      const d = C.dostlar.get(id), D = d?.dost; if (!d) continue; const e = k.e, hazir = !!D?.hazir && !vr; yaz(e, 'var', hazir, x => e.o.classList.toggle('var', x)); if (hazir) { D.bas(v); yerles(e, v.x, v.y + .32, v.z, w, h); const u = Math.hypot(v.x - p.x, v.z - p.z); yaz(e, 'mes', u < 9 ? '' : Math.round(u / (u > 40 ? 5 : 1)) * (u > 40 ? 5 : 1) + ' m', m => { e.uz.textContent = m; }); balonYaz(e, d.isaret && G.t - d.isaret.t < 6 ? d.isaret : null); }
      yaz(k, 'can', Math.round(d.can / d.canMax * 40) / 40, o => k.cip.style.setProperty('--o', o)); yaz(k, 'durum', d.mod, m => { k.cip.dataset.mod = m; k.cip.firstChild.firstChild.innerHTML = m === 'oyun' ? k.harf : ikon({ duraklat: 'duraklat', olum: 'dalga', diyalog: 'isaret' }[m] || 'ay'); });
    }
    const s = vr ? null : C.isaretim; yaz(benim.e, 'var', !!s, d => benim.e.o.classList.toggle('var', d)); balonYaz(benim.e, s); if (s) yerles(benim.e, p.x, p.y + 2.3, p.z, w, h);
  }
  G.on('odaDegisti', esitle); G.on('odaAcildi', esitle); G.on('odaKapandi', () => { palet(false); esitle(); });
  return { guncelle, esitle, get paletAcik() { return acik; } };
}
