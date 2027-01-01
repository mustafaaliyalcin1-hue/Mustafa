// MAHALLE EFSANESİ · yazı isteyen küçük pencereler: nick, arkadaş ekleme, oda kodu, davet bağlantısı, ATM. Telefon klavyesi, pano ve paylaşma ancak gerçek
// sayfa öğeleriyle güvenilir çalıştığı için Unity'nin üstünde HTML olarak açılır. Cevap window.__odaKuyruk sırasına yazılır: y|tur|değer, vazgeçince y|yok|
let kodDuzelt, kodTam, ark;
/// oda: oda.js modülü · arkadas: arkadas.js'in kurduğu liste (sayfa hepsini sürüm numarasıyla yükler, burada yeniden yüklenmez)
export function kur(oda, arkadas) { ({ kodDuzelt, kodTam } = oda); ark = arkadas; }
const STIL = `
.mp { position: fixed; inset: 0; z-index: 4; display: flex; align-items: center; justify-content: center; padding: calc(14px + env(safe-area-inset-top)) calc(14px + env(safe-area-inset-right)) calc(14px + env(safe-area-inset-bottom)) calc(14px + env(safe-area-inset-left)); box-sizing: border-box; background: rgba(9, 24, 35, .62); overflow: auto; touch-action: auto; animation: mpAc .13s ease-out }
@keyframes mpAc { from { opacity: 0 } }
.mp form { width: min(440px, 100%); box-sizing: border-box; margin: auto; padding: 20px 22px 24px; background: #f7ecd2; color: #2b2118; border-radius: 16px; box-shadow: 2px 7px 0 #06161f; font: 600 16px/1.4 Yazi, system-ui, sans-serif }
.mp h2 { margin: 0 0 4px; font: 600 22px/1.25 Yazi, sans-serif; color: #143a52 }
.mp p { margin: 0 0 14px; color: #6b5c49 }
.mp label { display: block; margin: 0 0 6px; font-size: 15px }
.mp input { display: block; width: 100%; box-sizing: border-box; height: 50px; padding: 0 14px; font: 600 19px/1 Yazi, system-ui, sans-serif; color: #2b2118; background: #fffaf0; border: 2px solid #143a52; border-radius: 9px; outline: 0; -webkit-user-select: text; user-select: text; -webkit-appearance: none; appearance: none }
.mp input:focus { border-color: #d8501a }
.mp input::placeholder { color: #8a7a62; opacity: 1 }
.mp .kod { letter-spacing: .16em; text-transform: uppercase }
.mp .link { font-size: 16px; text-overflow: ellipsis }
.mp .uyari { min-height: 21px; margin: 6px 0 10px; font-size: 15px; color: #b02323 }
.mp .uyari.bilgi { color: #6b5c49 }
.mp button:disabled { opacity: .55; cursor: default }
.mp .bas { display: flex; gap: 10px; flex-wrap: wrap }
.mp button { flex: 1 1 120px; min-height: 48px; padding: 0 16px; font: 600 17px/1 Yazi, sans-serif; border: 0; border-radius: 9px; cursor: pointer; color: #2b2118; background: #ebdcb8; box-shadow: 0 4px 0 #c9b27c }
.mp button.ana { color: #fff3d6; background: #d8501a; box-shadow: 0 4px 0 #b83f10 }
.mp button:active { transform: translateY(3px); box-shadow: 0 1px 0 #b83f10 }
.mp button:focus-visible { outline: 3px solid #143a52; outline-offset: 3px }
.mp .buyuk { margin: 0 0 14px; padding: 9px 12px; text-align: center; font: 600 27px/1.2 Yazi, sans-serif; letter-spacing: .12em; color: #143a52; background: #ebdcb8; border-radius: 9px; -webkit-user-select: text; user-select: text }
@media (orientation: landscape) and (max-height: 500px) { .mp { align-items: flex-start } .mp form { width: min(560px, 100%); padding: 14px 18px 18px; margin: 0 auto } .mp p, .mp .buyuk { margin-bottom: 9px } }
@media (prefers-reduced-motion: reduce) { .mp { animation: none } }`;
let acik = null;
const koy = s => window.__odaKuyruk.push(s), yap = (ad, sinif, yazi) => { const e = document.createElement(ad); if (sinif) e.className = sinif; if (yazi != null) e.textContent = yazi; return e; };
const dugme = (yazi, ana, fn) => { const b = yap('button', ana ? 'ana' : '', yazi); b.type = fn ? 'button' : 'submit'; if (fn) b.addEventListener('click', fn); return b; };
export function kapat() { acik?.remove(); acik = null; document.getElementById('unity-canvas')?.focus({ preventScroll: true }); }
function cer(baslik, metin, bitti) {
  kapat(); if (!document.getElementById('mpStil')) { const s = yap('style', '', STIL); s.id = 'mpStil'; document.head.append(s); }
  const k = yap('div', 'mp'), f = yap('form'), h = yap('h2', '', baslik); h.id = 'mpBaslik'; f.append(h); if (metin) f.append(yap('p', '', metin)); f.noValidate = true; f.autocomplete = 'off';
  k.setAttribute('role', 'dialog'); k.setAttribute('aria-modal', 'true'); k.setAttribute('aria-labelledby', 'mpBaslik'); k.append(f);
  const vazgec = () => { kapat(); koy('y|yok|'); };
  // Oyun bu pencerenin tuşlarını ve dokunuşlarını görmesin; sayfanın "seçme/kaydırma yok" kuralı burada geçmesin
  for (const t of ['keydown', 'keyup', 'keypress', 'touchstart', 'touchmove', 'touchend', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'wheel', 'contextmenu', 'selectstart']) k.addEventListener(t, e => { if (t === 'keydown' && e.key === 'Escape') { e.preventDefault(); vazgec(); } e.stopPropagation(); });
  k.addEventListener('click', e => { if (e.target === k) vazgec(); }); f.addEventListener('submit', e => { e.preventDefault(); bitti?.(); });
  document.body.append(k); acik = k; return { f, vazgec };
}
function kutu(f, etiket, deger, ornek, boy, sinif) {
  const l = yap('label', '', etiket), i = yap('input', sinif); i.id = 'mpKutu'; l.htmlFor = i.id; i.type = 'text'; i.value = deger || ''; i.placeholder = ornek || ''; i.maxLength = boy; i.spellcheck = false; i.setAttribute('autocorrect', 'off'); i.setAttribute('autocomplete', 'off'); i.enterKeyHint = 'done'; f.append(l, i); return i;
}
/// tur: nick (herkeste tek; sunucuda bakılır), arkadas (nick'ten ekleme), kod (8 harf; bütün bağlantı da yapıştırılabilir) atm (oyundaki ATM'nin kodu; doğrusunu oyun bilir) ya da tutar (gönderilecek para; değer: cepteki para)
const TUR = {
  nick: { baslik: 'Nick\'ini seç', metin: 'Aynı nick\'ten bir tane olur. Arkadaşların seni bununla ekler, başının üstünde de bu yazar.', etiket: 'Nick (3-12 harf, rakam ya da _)', ornek: 'Mert34', boy: 12, sinif: '', dugme: 'Bu olsun' },
  arkadas: { baslik: 'Arkadaş ekle', metin: 'Arkadaşının nick\'ini yaz. Kabul edince listende görünür, tek tuşla odana çağırırsın.', etiket: 'Arkadaşının nick\'i', ornek: 'Ayse07', boy: 12, sinif: '', dugme: 'İstek yolla' },
  kod: { baslik: 'Kodla katıl', metin: 'Arkadaşının gönderdiği kodu ya da bağlantıyı yaz.', etiket: 'Oda kodu', ornek: 'ABCD2345', boy: 200, sinif: 'kod', dugme: 'Katıl', hata: 'Kod 8 harf ve rakam olmalı.' },
  atm: { baslik: 'Yastıkbank ATM', metin: 'Kodunu yaz, gerisini makine düşünsün.', etiket: 'ATM kodu', ornek: '', boy: 24, sinif: '', dugme: 'Para çek', hata: 'Boş koda para vermem.' },
  tutar: { baslik: 'Hesaba para gönder', metin: '', etiket: 'Tutar (TL)', ornek: '1000', boy: 13, sinif: '', dugme: 'Gönder', hata: 'Bir tutar yaz.' }
};
const HATA = {
  bicim: '3-12 harf olmalı. Harf, rakam ve _ olur; boşluk olmaz.', dolu: 'Bu nick alınmış. Başka bir tane dene.', baglanti: 'Bağlanamadı. İnternetini yoklayıp yeniden dene.', nicksiz: 'Önce kendi nick\'ini seç.', kendin: 'Bu senin nick\'in.',
  var: 'Zaten arkadaşsınız.', bekliyor: 'İsteğin gitti, daha cevap vermedi.', yok: 'Bu nick\'te kimse yok. Yazılışına bak.', cok: 'Listen doldu. Önce birini çıkar.'
};
/// Sunucuya sorulan pencereler (nick, arkadas): cevap gelene kadar açık kalır, olmazsa nedenini yazar.
function sorgu(tur, deger) {
  const t = TUR[tur]; let i, u, b, mesgul = false; const yazdir = (s, bilgi) => { u.textContent = s; u.classList.toggle('bilgi', !!bilgi); };
  const { f, vazgec } = cer(t.baslik, t.metin, async () => {
    if (mesgul) return; mesgul = true; b.disabled = true; yazdir('Bakılıyor…', true); const pen = acik; let r; try { r = await (tur === 'nick' ? ark.nickAl(i.value) : ark.ekle(i.value)); } catch { r = { hata: 'baglanti' }; } mesgul = false; if (acik !== pen) return;
    if (r.hata) { b.disabled = false; yazdir(HATA[r.hata] || HATA.baglanti); i.focus(); return; } kapat(); koy('y|' + tur + '|' + r.ad); if (tur === 'arkadas') koy(r.oldu ? 'e|dost|' + r.ad : 'e|ekle|tamam|' + r.ad);
  });
  i = kutu(f, t.etiket, deger, t.ornek, t.boy, t.sinif); i.setAttribute('autocapitalize', 'none'); u = yap('div', 'uyari'); u.setAttribute('role', 'status'); f.append(u); i.addEventListener('input', () => { if (!mesgul) yazdir(''); }); b = dugme(t.dugme, true); const s = yap('div', 'bas'); s.append(b, dugme('Vazgeç', false, vazgec)); f.append(s); i.focus(); i.select();
}
export function yazi(tur, deger) {
  if (tur === 'nick' || tur === 'arkadas') return sorgu(tur, deger); const t = TUR[tur], para = tur === 'tutar', cep = Number(deger) || 0; let i, u;
  const { f, vazgec } = cer(t.baslik, para ? 'Cebinde ' + cep.toLocaleString('tr-TR') + ' TL var. Üst sınır yok, gönlün kadar.' : t.metin, () => {
    if (para) { const n = Number(i.value.replace(/\D/g, '')); if (!n || n > cep) { u.textContent = n ? 'Cebinde o kadar yok.' : t.hata; i.focus(); return; } kapat(); koy('y|tutar|' + n); return; }
    const v = tur === 'kod' ? kodDuzelt(i.value) : i.value.replace(/[<>"\\|{}\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, t.boy);
    if (tur === 'kod' ? !kodTam(v) : !v) { u.textContent = t.hata; i.focus(); return; } kapat(); koy('y|' + tur + '|' + v);
  });
  i = kutu(f, t.etiket, para ? '' : deger, t.ornek, t.boy, t.sinif); if (para) i.inputMode = 'numeric'; i.setAttribute('autocapitalize', tur === 'kod' ? 'characters' : 'none'); u = yap('div', 'uyari'); u.setAttribute('role', 'alert'); f.append(u); i.addEventListener('input', () => { u.textContent = ''; });
  const b = yap('div', 'bas'); b.append(dugme(t.dugme, true), dugme('Vazgeç', false, vazgec)); f.append(b); i.focus(); i.select();
}
/// Davet: bağlantı, paylaş, kopyala
export function davet(kod) {
  const adres = location.origin + location.pathname + '?oda=' + kod, { f, vazgec } = cer('Arkadaşını çağır', 'Bağlantıyı açan doğruca senin mahallene gelir. En çok 6 kişi.', null); let i;
  const kopyala = async () => { let ol = false; try { await navigator.clipboard.writeText(adres); ol = true; } catch { i.focus(); i.select(); try { ol = document.execCommand('copy'); } catch { /* elle kopyalar */ } } kb.textContent = ol ? 'Kopyalandı' : 'Elle kopyala'; setTimeout(() => { kb.textContent = 'Kopyala'; }, 2200); };
  f.append(yap('div', 'buyuk', kod)); i = kutu(f, 'Davet bağlantısı', adres, '', 200, 'link'); i.readOnly = true; i.addEventListener('focus', () => i.select()); const b = yap('div', 'bas'), kb = dugme('Kopyala', !navigator.share, kopyala); b.style.marginTop = '14px';
  if (navigator.share) b.append(dugme('Gönder', true, () => { navigator.share({ title: 'Mahalle Efsanesi', text: 'Mahalleye gel, motorla dolaşalım.', url: adres }).catch(() => {}); })); b.append(kb, dugme('Kapat', false, vazgec)); f.append(b); b.firstChild.focus({ preventScroll: true });
}
