// AYÇEKEN · arayüz çekirdeği: ekran yığını, odak gezme (klavye/kumanda), bildirim, diyalog, kartlar. HUD arayuz-hud.js, ekranlar arayuz-ekranlar.js, harita arayuz-harita.js.
import { BOLGE, ODUL } from './veri.js';
import { depo } from './kayit.js';
import { ikon } from './ikon.js';
import { hudKur } from './arayuz-hud.js';
import { ekranlariKur, YETENEKLER } from './arayuz-ekranlar.js';
import { odaHud, adresYaz } from './arayuz-oda.js';

export const kacis = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Küçük öğe kurucu: el('div.sinif', {öznitelik}, 'html' | [çocuklar])
export function el(tanim, oz, ic) {
  const [ad, ...sinif] = tanim.split('.'), e = document.createElement(ad || 'div'); if (sinif.length) e.className = sinif.join(' ');
  if (ad === 'button') e.type = 'button';
  for (const k in oz || {}) { const v = oz[k]; if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); }
  if (Array.isArray(ic)) e.append(...ic.filter(Boolean)); else if (ic != null) e.innerHTML = ic; return e;
}
// Eylem adı {zipla} gibi yazılırsa o cihazın tuşuna çevrilir
const YEDEK = { zipla: 'Boşluk', vur: 'Sol tık', at: 'Sağ tık', kacin: 'Shift', etkiles: 'E', gelgitArti: 'R', gelgitEksi: 'F', kilit: 'Q', duraklat: 'Esc', harita: 'M', isaret: 'T', hareket: 'W A S D', bakis: 'Fare', onay: 'Enter', geri: 'Esc' };

export function kur(G) {
  const kok = document.getElementById('arayuz'); kok.textContent = '';
  const U = { G, kok, el, ikon, kacis };
  const tus = U.tus = ad => G.giris?.etiket?.(ad) ?? YEDEK[ad] ?? ad;
  const tusHtml = U.tusHtml = ad => `<kbd>${kacis(tus(ad))}</kbd>`;
  const zengin = U.zengin = s => kacis(s).replace(/\(\{\w+\}\)[,.:]?/g, m => `<span class="tek">${m}</span>`).replace(/\{(\w+)\}/g, (m, a) => YEDEK[a] ? tusHtml(a) : m);   // “(Q),” satır sonunda bölünmez
  U.toplam = () => ({ kirik: 15, inci: 150, ...G.esya?.toplam?.() });   // bölgelerin yerleştirdiği gerçek sayılar
  const sesCal = U.sesCal = (ad, o) => G.ses?.cal?.(ad, o);

  /* ---- cihaz ve ayar sınıfları ---- */
  const siniflar = () => { const c = G.giris?.cihaz || (G.telefon ? 'dokunma' : 'klavye'); kok.classList.toggle('dokunma', c === 'dokunma'); kok.classList.toggle('tuslu', c !== 'dokunma' && !G.vr?.acik);   /* VR'da odağı levha çizer */ kok.classList.toggle('solak', !!G.ayarlar?.deger?.solak); };
  U.dokunma = () => kok.classList.contains('dokunma');
  G.on('cihaz', () => { siniflar(); hud.tuslar(); const y = ust(); y?.cihaz?.(); }); G.on('ayar', siniflar);
  // VR açılıp kapanınca menü yeniden kurulur (düğmeleri farklıdır); ilk girişte kısa bir tanıtım çıkar
  G.on('vr', ({ acik, tur }) => { siniflar(); hud.tuslar(); const ilk = yigin[0]?.ad; if (ilk !== 'menu' && ilk !== 'duraklat') return; temizle(); ac(ilk); if (acik && !(depo.al('vrGordu') || '').includes(tur)) { depo.koy('vrGordu', (depo.al('vrGordu') || '') + tur + ' '); ac('vrHos', tur); } });

  /* ---- katmanlar ---- */
  const hud = U.hud = hudKur(U), C = G.cevrim?.gir ? G.cevrim : null, oda = C && odaHud(U);   // C: çevrim içi (cevrim.js yüklenmediyse yok sayılır)
  const bildirimler = el('div.bildirimler', { role: 'status', 'aria-live': 'polite' }), bolgeKart = el('div.bolge-kart', { 'aria-hidden': 'true' }), perde = el('div.perde'), sahne = el('div.ekranlar');
  kok.append(bildirimler, bolgeKart, perde, sahne);

  /* ---- ekran yığını ---- */
  // Ekran: {ad, oge, ilk?, geri?, kapaninca?, cihaz?(), guncelle?(dt)}; yalnızca en üstteki görünür
  const yigin = []; const ust = () => yigin[yigin.length - 1];
  const KUR = ekranlariKur(U);
  const odaklar = () => { const y = ust(); return y ? [...y.oge.querySelectorAll('button,[tabindex="0"],textarea,input')].filter(e => !e.disabled && e.getClientRects().length) : []; };
  const odakla = U.odakla = e => { if (!e) return; e.focus({ preventScroll: true }); e.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); };
  const goster = () => { const y = ust(); for (const k of yigin) k.oge.hidden = k !== y; perde.className = 'perde' + (y ? ' acik p-' + y.ad : ''); kok.dataset.ekran = y?.ad || ''; };
  const ac = U.ac = (ad, veri) => {
    if (ust()?.ad === ad && ad !== 'diyalog') return ust(); const y = KUR[ad]?.(veri); if (!y) return null; y.ad = ad; if (ust()) y.onceki = document.activeElement;
    y.oge.classList.add('ekran', 'e-' + ad); sahne.append(y.oge); yigin.push(y); goster(); odakla(y.ilk || odaklar()[0]); return y;
  };
  const kapat = U.kapat = () => { const y = yigin.pop(); if (!y) return; y.oge.remove(); y.kapaninca?.(); goster(); ust()?.tazele?.(); if (ust()) odakla(y.onceki?.isConnected ? y.onceki : odaklar()[0]); };
  const temizle = U.temizle = () => { while (yigin.length) { const y = yigin.pop(); y.oge.remove(); y.kapaninca?.(); } goster(); document.activeElement?.blur?.(); };
  const geri = () => { const y = ust(); if (!y || y.kapanmaz) return; if (y.geri) y.geri(); else { sesCal('dugme', { perde: .8 }); yigin.length > 1 ? kapat() : devam(); } };
  const devam = U.devam = () => { temizle(); G.modAyarla('oyun'); };

  // Yönlü gezme: o yöndeki en yakın odaklanabilir öğe; yoksa öbür uca sarar
  function gez(yon) {
    const l = odaklar(); if (!l.length) return; const a = document.activeElement; if (!l.includes(a)) return odakla(ust().ilk || l[0]);
    if ((yon === 'sol' || yon === 'sag') && a._ayarla) return a._ayarla(yon === 'sag' ? 1 : -1);
    const r = a.getBoundingClientRect(), ax = r.left + r.width / 2, ay = r.top + r.height / 2, dikey = yon === 'yukari' || yon === 'asagi', s = yon === 'asagi' || yon === 'sag' ? 1 : -1; let en = null, ed = 1e9;
    for (const e of l) if (e !== a) { const q = e.getBoundingClientRect(), ort = dikey ? Math.max(0, Math.max(q.left - r.right, r.left - q.right)) : Math.max(0, Math.max(q.top - r.bottom, r.top - q.bottom)), il = (dikey ? q.top + q.height / 2 - ay : q.left + q.width / 2 - ax) * s; if (il < 4 || !dikey && ort > 0) continue; const d = il + ort * 2.5 + Math.abs(dikey ? q.left + q.width / 2 - ax : q.top + q.height / 2 - ay) * .12; if (d < ed) { ed = d; en = e; } }
    if (!en && dikey) en = s > 0 ? l[0] : l[l.length - 1]; if (en) { odakla(en); sesCal('dugme', { guc: .25, perde: 1.3 }); }
  }
  // Giriş modülü menü eylemlerini basti() ile verir; tarayıcının kendi Enter/Boşluk tıklaması çift basmasın diye engellenir
  const yazida = e => e?.tagName === 'TEXTAREA' || e?.tagName === 'INPUT';
  addEventListener('keydown', e => { if (!ust() || yazida(e.target) && e.code !== 'Tab') return; if (['Enter', 'Space', 'NumpadEnter', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); if (e.code === 'Tab') { e.preventDefault(); const l = odaklar(), i = l.indexOf(document.activeElement); odakla(l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length]); } });
  addEventListener('keyup', e => { if (ust() && e.code === 'Space' && !yazida(e.target)) e.preventDefault(); });
  sahne.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse' || yazida(document.activeElement)) return;   /* kod yazılırken fare odağı çalmasın */ const b = e.target.closest?.('button,[tabindex="0"]'); if (b && !b.disabled && b !== document.activeElement && !b.closest('[hidden]')) b.focus({ preventScroll: true }); });
  sahne.addEventListener('click', e => { if (e.target.closest?.('button') && !e.target.closest('.e-diyalog')) sesCal('dugme'); });

  function menuGiris() {
    const b = G.giris?.basti, y = ust(); if (!b || !y) return; if (yazida(document.activeElement) && !G.vr?.acik && !b('geri')) return;
    if (b('geri') || b('duraklat') || b('harita') && y.ad === 'harita') return geri();
    if (y.ad === 'diyalog') { if (b('onay') || b('etkiles') || b('zipla') || b('vur')) y.ilerle(); return; }
    if (b('onay')) { const a = document.activeElement; if (odaklar().includes(a)) a.click(); else odakla(y.ilk || odaklar()[0]); return; }
    for (const yon of ['yukari', 'asagi', 'sol', 'sag']) if (b(yon)) gez(yon);
  }

  /* ---- bildirim ---- */
  const BIKON = { kazanc: 'inci', uyari: 'uyari', kirik: 'kirik', ayna: 'ayna', can: 'can', kayit: 'tas', kontrol: 'tas', ipucu: 'ay', ogret: 'soru', bilgi: 'bayrak', dost: 'dost' };
  function bildir(yazi, { alt, sure, tur = 'bilgi' } = {}) {
    const omur = sure || Math.max(3.2, (yazi.length + (alt?.length || 0)) * .06), anahtar = yazi + '|' + (alt || ''); for (const b of bildirimler.children) if (b._a === anahtar && b._s > 0) { b._s = omur; return; }
    const b = el('div.bildirim.b-' + (BIKON[tur] ? tur : 'bilgi'), null, `${ikon(BIKON[tur] || BIKON.bilgi)}<span><b>${zengin(yazi)}</b>${alt ? `<small>${zengin(alt)}</small>` : ''}</span>`); b._a = anahtar; b._s = omur;
    bildirimler.append(b); while (bildirimler.children.length > 3) bildirimler.firstChild.remove();
  }
  function bildirimSay(dt) { for (let i = bildirimler.children.length - 1; i >= 0; i--) { const b = bildirimler.children[i], e = b._s; b._s -= dt; if (e > 0 && b._s <= 0) b.classList.add('git'); else if (b._s < -.35) b.remove(); } }

  /* ---- diyalog ---- */
  const sira = [];
  function diyalog(satirlar, bitince) { sira.push({ satirlar: [].concat(satirlar).map(s => typeof s === 'string' ? { yazi: s } : s), bitince }); siradaki(); }
  // Sıradaki diyalog/kart, oyun oynanır haldeyken açılır
  function siradaki() {
    if (!sira.length || ust() || G.mod !== 'oyun' && G.mod !== 'diyalog') return; const s = sira.shift();
    if (s.kart) { G.modAyarla('diyalog'); ac('yetenek', { ...s.kart, bitince: () => { temizle(); G.modAyarla('oyun'); } }); return; }
    if (!s.satirlar.length) { s.bitince?.(); return; }
    G.modAyarla('diyalog'); ac('diyalog', { satirlar: s.satirlar, bitince: () => { temizle(); if (G.mod === 'diyalog') G.modAyarla('oyun'); try { s.bitince?.(); } finally { siradaki(); } } });
  }
  function dukkan(urunler, al) { if (ust()) temizle(); G.modAyarla('diyalog'); ac('dukkan', { urunler, al }); }

  /* ---- bölge kartı ---- */
  const ALT = { hub: 'Körfez’in son ışığı burada yanıyor', tuzla: 'Deniz çekildi, tuz kaldı', carsi: 'Tezgâhlar hâlâ müşteri bekliyor, su altında', koru: 'Yosunlar gökyüzüne uzanmayı öğrendi', gemi: 'Son gelgiti bekleyen tekneler', burun: 'Işığını yitiren fener burada yürüyor' };
  let sonBolge = null, bolgeZ = 0;
  function bolgeGoster(id) { const B = BOLGE[id]; if (!B) return; bolgeKart.innerHTML = `<i></i><b>${B.ad}</b><span>${G.durum.canlar[id] && ODUL[id] ? 'Çan yeniden çalıyor' : ALT[id]}</span>`; bolgeKart.classList.remove('gor'); void bolgeKart.offsetWidth; bolgeKart.classList.add('gor'); bolgeZ = 4.2; }

  /* ---- olaylar ---- */
  let acilacak = null, kartBekle = 0; const bekleyenKart = [];
  G.on('mod', ({ mod }) => {
    if (mod === 'oyun') { if (ust()) temizle(); } else if (mod === 'menu') { temizle(); sira.length = bekleyenKart.length = 0; bildirimler.textContent = ''; bolgeKart.classList.remove('gor'); ac('menu'); }
    else if (mod === 'duraklat') { temizle(); ac(acilacak || 'duraklat', davet); acilacak = davet = null; } else if (mod === 'olum') { temizle(); ac('olum'); } else if (mod === 'final') { temizle(); ac('final'); }
    if (mod !== 'oyun') for (const b of bildirimler.querySelectorAll('.b-ogret')) b.remove();   // yürüme/zıplama ipuçları menülerin üstünde durmasın
    hud.mod(mod);
  });
  // Oda açılınca adres çubuğu davet bağlantısı olur; kimse yoksa davet ekranı gelir
  let davet = null;
  if (C) { G.on('odaAcildi', ({ kod, kisi }) => { adresYaz(kod); if (!kisi) { acilacak = 'arkadaslar'; davet = 'yeni'; G.modAyarla('duraklat'); } }); G.on('odaKapandi', () => adresYaz('')); }
  G.on('basla', () => { sonBolge = null; sira.length = bekleyenKart.length = 0; hud.sifirla(); });
  G.on('can', e => { const y = ODUL[e?.bolge]; if (y && e.uzak?.uzakta) return bildir(`${e.uzak.kim || 'Arkadaşın'} ${BOLGE[e.bolge].ad} çanını çaldı`, { alt: `Hepinize yeni yetenek: ${YETENEKLER[y].ad}. ${YETENEKLER[y].nasil}`, tur: 'can', sure: 8 }); if (y) { bekleyenKart.push({ yetenek: y, bolge: e.bolge }); kartBekle = 5; } });
  G.on('gelgitKilitli', () => { hud.kilitSars(); bildir('Deniz bundan fazla kabarmıyor', { alt: 'Tuzla’nın Med Çanı çalınırsa Dolun suyu daha yükseğe çekebilir.', tur: 'uyari' }); });

  siniflar();
  return {
    bildir, diyalog, dukkan, ikon, ic: { kok, el, ikon, ust, odaklar, odakla },   // ic: js/vr-panel.js arayüzü levhalara bununla çizer
    ekran(ad) { if (!ad || ad === 'oyun') return devam(); if (ad === 'harita' && G.mod === 'oyun') { acilacak = 'harita'; G.modAyarla('duraklat'); } else ac(ad); },
    get acikEkran() { return ust()?.ad || null; }, bolgeGoster,
    get paletAcik() { return !!oda?.paletAcik; },
    hazir() { siniflar(); if (G.mod === 'menu' && !ust()) ac('menu'); const k = C && G.q?.get('oda'); if (k) setTimeout(() => { if (G.mod !== 'menu' || C.durum !== 'kapali') return; if (C.kodTam(k)) ac('davetli', C.kodDuzelt(k)); else { adresYaz(''); bildir('Davet bağlantısı eksik', { alt: 'Arkadaşından beş harfli oda kodunu iste.', tur: 'uyari', sure: 6 }); } }, 0); },
    guncelle(dt) {
      if (bolgeZ <= 0) bildirimSay(dt); if (bolgeZ > 0 && (bolgeZ -= dt) <= 0) bolgeKart.classList.remove('gor');
      if (G.mod === 'oyun') {
        if (G.giris?.basti?.('harita')) { acilacak = 'harita'; G.modAyarla('duraklat'); return; }
        if (G.giris?.basti?.('duraklat')) { G.modAyarla('duraklat'); return; }
        const p = G.oyuncu?.pos; if (p) { const b = G.bolgeBul(p.x, p.z); if (b && b !== sonBolge && G.durum.sure > .5) { sonBolge = b; bolgeGoster(b); } }
        if (bekleyenKart.length && (kartBekle -= dt) <= 0) sira.push({ kart: bekleyenKart.shift() });
        siradaki();
      } else { menuGiris(); ust()?.guncelle?.(dt); }
      hud.guncelle(dt); oda?.guncelle(dt);
    },
  };
}
