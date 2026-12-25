// VİZÖR · ekranlar: menü, cephanelik, oda, sonuç.
import { SILAHLAR, URUNLER, TAKIMLAR, kayit, kaydet, sahip, satinAl, macYaz, GALIBIYET_PUANI } from './veri.js?2';
import { kodUret, kodDuzelt, kodTam } from './oda.js?2';
import { Mac, azamiTakim } from './mac.js?2';
import { S, yonAc, yerAc, yerKapat, ara, az } from './sensor.js?2';
import { K, gorKur, kameraAc, kameraKapat, algiKur, ortaYon } from './kamera.js?2';
import * as oyun from './oyun.js?2';
import * as ses from './ses.js?2';
import { ikon } from './ikon.js?2';
if (!('showModal' in document.createElement('dialog'))) for (const d of document.querySelectorAll('dialog')) { d.showModal = () => { d.setAttribute('open', ''); d.open = true; }; d.close = () => { d.removeAttribute('open'); d.open = false; d.dispatchEvent(new Event('close')); }; }   // iOS 15.3 ve öncesi
const $ = s => document.querySelector(s), { O } = oyun, mac = new Mac(olay);
const el = (t, c, y) => { const e = document.createElement(t); if (c) e.className = c; if (y != null) e.textContent = y; return e; };
document.querySelectorAll('[data-i]').forEach(e => { e.insertAdjacentHTML('afterbegin', ikon(e.dataset.i, +e.dataset.b || 22)); });
K.v = $('#video'); gorKur($('#gor')); oyun.kur();

/* ---------- ekran değiştirme ---------- */
let ekran = 'menu';
function git(e) { ekran = e; for (const s of document.querySelectorAll('.ekran')) s.hidden = s.id !== e; if (e !== 'menu') $('#' + e).scrollTop = 0; if (e === 'menu') menuYaz(); if (e === 'depo') depoYaz(); if (e === 'lobi') lobiYaz(); document.body.classList.toggle('oyunda', e === 'oyun'); }
let balonZ = 0; function balon(t) { const b = $('#balon'); b.textContent = t; b.hidden = false; clearTimeout(balonZ); balonZ = setTimeout(() => { b.hidden = true; }, 3200); }
const puan = n => n.toLocaleString('tr-TR');
function menuYaz() { $('#mPuan').textContent = puan(kayit.puan); $('#mGal').textContent = kayit.galibiyet; $('#mMac').textContent = kayit.mac; if (document.activeElement !== $('#ad')) $('#ad').value = kayit.ad; $('#yonetici').hidden = !kayit.admin; $('#sesAc').innerHTML = ikon(kayit.ses ? 'ses' : 'sessiz') + `<span>${kayit.ses ? 'Ses açık' : 'Ses kapalı'}</span>`; }

/* ---------- cephanelik ---------- */
function urun(u, s) {
  const k = el('article', 'urun' + (sahip(u.id) ? ' var' : '')), y = el('div', 'uy'); y.append(el('h3', '', u.ad), el('p', '', u.not)); k.append(y);
  if (s) { const d = el('dl', 'olcu'); for (const [a, v, t] of [['Hasar', u.hasar * (u.sacma || 1) / 90, u.sacma ? `${u.sacma}×${u.hasar}` : u.hasar], ['Hız', u.atis / 800, `${u.atis}/dk`], ['Menzil', Math.sqrt(u.menzil / 250), `${u.menzil} m`], ['Şarjör', Math.sqrt(u.sarjor / 100), u.sarjor], ['Dürbün', Math.sqrt(u.tavan / 20), `${u.zoom}x, en çok ${u.tavan}x`]]) { const i = el('div'); i.style.setProperty('--o', Math.min(1, v)); i.append(el('dt', '', a), el('dd', '', t)); d.append(i); } k.append(d); }
  const b = el('button', 'al'); b.type = 'button'; if (sahip(u.id)) { b.disabled = true; b.innerHTML = ikon('tik', 18) + '<span>Sende</span>'; } else { const az = u.fiyat - kayit.puan; b.innerHTML = `<span>${puan(u.fiyat)} puan</span>`; if (az > 0) { b.disabled = true; b.innerHTML = ikon('kilit', 16) + b.innerHTML; k.append(el('small', '', `${Math.ceil(az / GALIBIYET_PUANI)} galibiyet daha`)); } b.onclick = () => { if (satinAl(u.id)) { ses.sesAc(); ses.bip(990); balon(`${u.ad} artık senin`); depoYaz(); } }; } k.append(b); return k;
}
function depoYaz() { $('#dPuan').textContent = kayit.admin ? 'Hepsi açık' : puan(kayit.puan) + ' puan'; const l = $('#depoListe'), y = $('#depo').scrollTop; l.textContent = ''; l.append(el('h2', '', 'Silahlar'), ...SILAHLAR.map(s => urun(s, true))); for (const g of ['Dürbün', 'Donanım', 'Görüş']) l.append(el('h2', '', g), ...URUNLER.filter(u => u.grup === g).map(u => urun(u))); $('#depo').scrollTop = y; }

/* ---------- izinler ---------- */
// İzinler tek tek istenir (iPhone üst üste gelen soruları yutabiliyor); hangi adımda olduğu ekranda yazar. Konum beklenmez: bulununca kendiliğinden devreye girer.
async function izinler(konum) {
  const adim = t => { O.izin = t; if (ekran === 'lobi') $('#lDurum').textContent = t || ''; };
  ses.sesAc(); adim('Yön izni isteniyor'); const yn = await Promise.race([yonAc(), new Promise(r => setTimeout(r, 15000, false))]); adim('Kamera açılıyor, izin sorarsa onayla'); const k = await kameraAc(); if (konum) yerAc(); adim(''); if (k) algiKur(); uyanik(); return { k, yn: yn || S.yon || !matchMedia('(pointer: coarse)').matches };
}
let kilit = null; async function uyanik() { try { kilit = await navigator.wakeLock?.request('screen'); } catch { /* desteklenmiyor */ } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') return; if (ekran === 'oyun' || ekran === 'lobi') { uyanik(); if (K.v.srcObject) K.v.play().catch(() => { }); if (ekran === 'oyun' && !K.acik) kameraAc(); } });
function kameraYok() { const i = K.hata === 'yok'; $('#kNeden').textContent = i ? 'Bu sayfa başka bir uygulamanın içinde açılmış ve orada kamera yok. Bağlantıyı kopyalayıp Safari ya da Chrome\'a yapıştır.' : K.hata === 'NotAllowedError' ? 'Kamera izni verilmemiş. iPhone\'da adres çubuğundaki sayfa menüsünden Web Sitesi Ayarları\'na gir, Kamera\'yı İzin Ver yap ve sayfayı yenile.' : `Kamera başlatılamadı (${K.hata}). Kamerayı kullanan başka uygulama varsa kapatıp yeniden dene.`; const d = $('#kameraYok'); if (!d.open) d.showModal(); }
$('#kKopya').onclick = async () => { const u = mac.kod ? adres() : location.href; try { await navigator.clipboard.writeText(u); balon('Bağlantı kopyalandı'); } catch { balon(u); } }; $('#kYenile').onclick = () => location.reload(); $('#kKapat').onclick = () => $('#kameraYok').close();
const hataYaz = r => { if (!r.k) kameraYok(); else if (!r.yn) balon('Hareket ve yön izni yok. Sayfayı kapatıp yeniden aç, sorulunca izin ver.'); else if (S.yerHata === 'izin') balon('Konum izni yok. Rakipleri ayırt etmek zorlaşır; ayarlardan aç.'); };

/* ---------- oda ---------- */
const adres = () => { const u = new URL(location.href); u.hash = 'oda=' + mac.kod; return u.href; };
function adVar() { const a = $('#ad').value.trim().slice(0, 14); if (a) { kayit.ad = a; kaydet(); return true; } $('#ad').focus(); $('#ad').scrollIntoView({ block: 'center' }); balon('Önce adını yaz. Arkadaşların seni ekranda bununla görecek.'); return false; }
let baglaniyor = false, bekleZ = 0;
async function odaya(is, dugme) {
  if (baglaniyor) return; baglaniyor = true; ses.sesAc(); dugme?.classList.add('bekle');
  try { await is(); history.replaceState(null, '', '#oda=' + mac.kod); git('lobi'); clearTimeout(bekleZ); if (!mac.kuran) bekleZ = setTimeout(() => { if (mac.hat && !mac.oda.rev) balon('Bu kodla açık oda bulunamadı. Kuran kişinin oyunu açık mı?'); }, 9000); }
  catch { mac.cik(); balon('Sunucuya bağlanılamadı. İnternetini kontrol edip yeniden dene.'); }
  baglaniyor = false; dugme?.classList.remove('bekle');
}
$('#kur').onclick = e => { if (adVar()) odaya(() => mac.kur(kodUret()), e.currentTarget); };
const katil = d => { if (!adVar()) return; const k = kodDuzelt($('#kod').value); if (!kodTam(k)) { balon('Oda kodu 8 harf ve rakamdan oluşur.'); $('#kod').focus(); return; } odaya(() => mac.katil(k), d); };
$('#katilF').onsubmit = e => { e.preventDefault(); katil($('#katil')); };
$('#kod').oninput = e => { const k = kodDuzelt(e.target.value); if (e.target.value !== k) e.target.value = k; };
const hashten = () => { const k = kodDuzelt(location.hash.includes('oda=') ? location.hash : ''); if (kodTam(k) && k !== mac.kod) { $('#kod').value = k; $('#davet').hidden = false; $('#davetKod').textContent = k; if (ekran === 'menu') $('#menu').scrollTop = 0; } }; addEventListener('hashchange', hashten);
$('#davetGir').onclick = e => katil(e.currentTarget);
function ayril() { mac.cik(); history.replaceState(null, '', location.pathname + location.search); $('#davet').hidden = true; $('#kod').value = ''; kameraKapat(); yerKapat(); kilit?.release?.().catch(() => { }); git('menu'); }

function qrYaz() { const h = $('#qr'); if (h.dataset.k === mac.kod) return; h.dataset.k = mac.kod; const q = window.qrcode(0, 'M'); q.addData(adres()); q.make(); h.innerHTML = q.createSvgTag({ cellSize: 4, margin: 12, scalable: true }); h.querySelector('svg').setAttribute('aria-label', 'Odaya katılma QR kodu'); }
const secim = (ad, l, v, f) => { const d = el('div', 'secim'), g = el('div', 'gr'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', ad); d.append(el('span', '', ad), g); for (const [k, y] of l) { const b = el('button', k === v ? 'acik' : '', y); b.type = 'button'; b.setAttribute('aria-pressed', k === v); b.disabled = !mac.host; b.onclick = () => f(k); g.append(b); } return d; };
function lobiYaz() {
  if (!mac.hat) return; const o = mac.oda, h = mac.herkes; $('#lKod').textContent = mac.kod; qrYaz(); $('#lSayi').textContent = `${h.length} / 20 oyuncu`;
  const t = $('#takimlar'); t.textContent = ''; t.className = o.mod === 'tek' ? 'tek' : 'ts' + o.ts;
  const kisi = k => { const d = el('li', k.ben ? 'ben' : ''); d.append(el('span', '', k.ad)); if (k.id === o.host) d.insertAdjacentHTML('beforeend', ikon('tac', 16)); if (k.hazir) d.insertAdjacentHTML('beforeend', ikon('tik', 18)); else d.append(el('small', '', 'bekleniyor')); return d; };
  if (!o.rev) t.append(el('p', 'bos', 'Oda aranıyor'));
  else if (o.mod === 'tek') { const l = el('ul'); l.append(...h.map(kisi)); t.append(l); }
  else for (let i = 0; i < o.ts; i++) { const c = el('section'), b = el('button', 'tk' + (mac.t === i ? ' acik' : '')), l = el('ul'), n = mac.sayim(i); c.style.setProperty('--r', TAKIMLAR[i].renk); b.type = 'button'; b.append(el('b', '', TAKIMLAR[i].ad), el('span', '', mac.t === i ? `Senin takımın, ${n}/${azamiTakim(o.ts)}` : n >= azamiTakim(o.ts) ? 'Dolu' : `Geç, ${n}/${azamiTakim(o.ts)}`)); b.onclick = () => { mac.takimSec(i); lobiYaz(); }; l.append(...h.filter(k => k.t === i).map(kisi)); c.append(b, l); t.append(c); }
  const a = $('#ayarlar'); a.textContent = '';
  a.append(secim('Oyun', [['2', '2 takım'], ['3', '3 takım'], ['4', '4 takım'], ['tek', 'Herkes tek']], o.mod === 'tek' ? 'tek' : String(o.ts), k => mac.ayar(k === 'tek' ? { mod: 'tek' } : { mod: 'takim', ts: +k })), secim('Kazanma', [[true, 'Skor'], [false, 'Son kalan']], o.can, v => mac.ayar({ can: v })));
  if (o.can) a.append(secim('Hedef skor', [10, 20, 30, 50].map(n => [n, String(n)]), o.skor, v => mac.ayar({ skor: v }))); a.append(secim('Süre', [5, 10, 15, 20].map(n => [n, n + ' dk']), o.sure, v => mac.ayar({ sure: v })), secim('Vuruş', [['kamera', 'Kamerada görünce'], ['konum', 'Yalnız konum']], o.vurus, v => mac.ayar({ vurus: v })));
  $('#vurusNot').textContent = o.vurus === 'kamera' ? 'Rakip kamerada görünmeli; duvar korur. Gündüz ve aydınlıkta en iyisi.' : 'Kamera kişiyi aramaz, telefonların konumuna bakılır. Karanlıkta işe yarar ama daha az isabetli; duvar korumaz.';
  $('#ayarNot').hidden = mac.host || !o.rev; const e = mac.engel(), b = $('#baslat'), hz = $('#hazir'); hz.hidden = mac.hazir; b.hidden = !mac.hazir || !mac.host; b.disabled = !!e; const bek = h.filter(k => !k.hazir).length; $('#lDurum').textContent = !mac.hazir ? 'Kamera, konum ve pusula izni istenecek.' : mac.host ? e || (bek ? `${bek} kişi henüz hazır değil` : 'Herkes hazır') : 'Hazırsın. Maçı kuran kişi başlatacak.';
  const y = S.yer; $('#lYer').hidden = !mac.hazir; $('#lYer').textContent = !y ? 'Konum bulunamadı: açık havaya çık' : y.d > 25 ? `Konum kaba (±${Math.round(y.d)} m): açık alanda düzelir` : `Konum iyi (±${Math.round(y.d)} m)`;
}
$('#hazir').onclick = async e => { const b = e.currentTarget; b.classList.add('bekle'); const r = await izinler(true); b.classList.remove('bekle'); hataYaz(r); if (mac.hat && r.k) mac.hazirYap(true); lobiYaz(); };
$('#baslat').onclick = () => { ses.sesAc(); mac.baslat(); };
$('#paylas').onclick = async () => { const u = adres(); try { if (navigator.share) return await navigator.share({ title: 'Vizör', text: 'Vizör maçına katıl', url: u }); } catch (h) { if (h.name === 'AbortError') return; } try { await navigator.clipboard.writeText(u); balon('Bağlantı kopyalandı'); } catch { balon(u); } };
$('#lobiGeri').onclick = () => ayril();
setInterval(() => { if (ekran === 'lobi') { mac.tik(.5); lobiCiz(); } }, 1000); let sonL = ''; function lobiCiz() { const i = JSON.stringify([mac.oda, mac.herkes.map(k => [k.id, k.ad, k.t, k.hazir]), S.yer && Math.round(S.yer.d)]); if (i !== sonL) { sonL = i; lobiYaz(); } }

/* ---------- QR okuma ---------- */
let tarama = null;
$('#okut').onclick = async () => {
  if (!adVar()) return; const d = $('#okuyucu'), v = $('#okuV'); try { const a = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false }); v.srcObject = a; tarama = a; await v.play(); } catch { return balon('Kamera açılmadı. Kodu elle yazabilirsin.'); }
  d.showModal(); if (!window.jsQR) await new Promise(r => { const s = el('script'); s.src = 'vendor/jsQR.js'; s.onload = s.onerror = r; document.head.append(s); }); const c = el('canvas'), x = c.getContext('2d', { willReadFrequently: true });
  const bak = () => { if (tarama !== v.srcObject || !tarama) return; if (v.videoWidth && window.jsQR) { const k = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight)); c.width = v.videoWidth * k; c.height = v.videoHeight * k; x.drawImage(v, 0, 0, c.width, c.height); const q = window.jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' }), kod = q && /oda=/.test(q.data) ? kodDuzelt(q.data) : ''; if (kodTam(kod)) { d.close(); $('#kod').value = kod; ses.titre(40); return katil($('#katil')); } } setTimeout(bak, 160); }; bak();
};
$('#okuyucu').addEventListener('close', () => { tarama?.getTracks().forEach(t => t.stop()); tarama = null; $('#okuV').srcObject = null; });

/* ---------- maç olayları ---------- */
function olay(tur, v) {
  const oy = ekran === 'oyun' && O.mac === mac;
  if (tur === 'geldi') { ses.bip(880); if (!oy) balon(`${v.ad} geldi`); } else if (tur === 'gitti') { if (oy) oyun.akisYaz([[`${v.ad} ayrıldı`]]); else balon(`${v.ad} ayrıldı`); }
  if (tur === 'dolu' && mac.hat) { ayril(); balon('Bu oda dolu: en çok 20 kişi.'); return; }
  if (tur === 'host') balon('Odayı artık sen yönetiyorsun');
  if (ekran === 'lobi' && ['oda', 'geldi', 'gitti', 'host'].includes(tur)) lobiCiz();
  if (tur === 'basladi') { $('#sonuc').hidden = true; if (mac.hazir) macaGir(); else { git('lobi'); $('#dokun').showModal(); } }
  if (tur === 'bitti') bitti(v);
  if (!oy) return; const ad = i => mac.herkes.find(k => k.id === i) || mac.gidenler.get(i), r = k => k ? mac.takimRenk(k) : '#fff';
  if (tur === 'oldu') { const e = ad(v.eden); oyun.akisYaz([[e?.ad || '?', r(e)], [`  ${SILAHLAR[v.w]?.ad || ''}  `], [v.kim.ad, r(v.kim)]]); if (v.ben) { ses.oldurdu(); oyun.mesaj(`${v.kim.ad} indi`, 1.8, 'iyi'); } }
  if (tur === 'oldum') { ses.olum(); ses.titre([200, 80, 200]); O.basili = false; oyun.akisYaz([[v.kim.ad, r(v.kim)], [`  ${SILAHLAR[v.w].ad}  `], [kayit.ad, r(mac.kendi)]]); oyun.mesaj(`${v.kim.ad} seni vurdu`, 3, 'kotu'); }
  if (tur === 'vuruldum') oyun.yaralandi(v); if (tur === 'dirildi') { oyun.muhimmat(); ses.bip(1100, .3); oyun.mesaj('Oyuna döndün', 1.5, 'iyi'); }
  if (tur === 'uzakAtes' && S.yer && v.kim.p) { const m = ara(S.yer, v.kim.p).m; if (m < 90) ses.ates(v.w, Math.max(4, m)); }
}
function macaGir() { if ($('#dokun').open) $('#dokun').close(); git('oyun'); oyun.basla({ mac }); try { screen.orientation?.lock?.('portrait')?.catch?.(() => { }); } catch { /* desteklenmiyor */ } }
$('#dokunB').onclick = async () => { const r = await izinler(true); hataYaz(r); if ($('#dokun').open) $('#dokun').close(); mac.hazir = true; if (mac.oynaniyor) macaGir(); else lobiYaz(); };
function bitti(b) {
  if (O.mac === mac) oyun.dur(); if ($('#dokun').open) $('#dokun').close(); if ($('#duraklat').open) $('#duraklat').close(); document.body.classList.remove('olu'); const kaz = mac.kazandim(b), od = kaz && mac.odulVar(); macYaz(mac.oda.mac.id, od); ses.bitis(kaz);
  $('#sBas').textContent = b.k === '' ? 'Berabere' : kaz ? 'Kazandın' : `${mac.takimAd(b.k)} kazandı`; $('#sPuan').textContent = od ? `+${GALIBIYET_PUANI} puan` : kaz ? 'Puan için maç en az 30 saniye sürmeli' : 'Puan yalnızca kazanınca gelir'; $('#sPuan').classList.toggle('od', od);
  const l = $('#sListe'); l.textContent = ''; for (const [k, n] of Object.entries(b.s).sort((p, q) => q[1] - p[1])) { const d = el('li'); d.style.setProperty('--r', mac.oda.mod === 'tek' ? '#9fb0aa' : TAKIMLAR[k]?.renk); d.append(el('span', '', mac.takimAd(k)), el('b', '', n)); l.append(d); }
  $('#sKendi').textContent = `Sen ${mac.oldurme} kişi indirdin, ${Object.values(mac.olumler).reduce((a, c) => a + c, 0)} kez vuruldun.`; $('#sDon').textContent = 'Odaya dön'; $('#sDon').onclick = () => git('lobi'); $('#sTekrar').hidden = true; git('sonuc');
}
async function idman() { if (O.acik) return; git('oyun'); oyun.basla({ idman: true }); const i = O.idman; i.bas = Date.now() + 9e5; const r = await izinler(false); if (O.idman !== i || !O.acik) { if (ekran === 'menu') kameraKapat(); return; } hataYaz(r); oyun.yenidenDiz(); }
$('#idman').onclick = idman; $('#sTekrar').onclick = idman;
O.bitir = i => { oyun.dur(); ses.bitis(true); $('#sBas').textContent = `${i.skor} hedef`; $('#sPuan').textContent = 'Antrenman puan vermez'; $('#sPuan').classList.remove('od'); $('#sListe').textContent = ''; $('#sKendi').textContent = i.atis ? `İsabet %${Math.round(i.isabet / i.atis * 100)} (${i.atis} atış)` : 'Hiç ateş etmedin.'; $('#sTekrar').hidden = false; $('#sDon').textContent = 'Menüye dön'; $('#sDon').onclick = () => { kameraKapat(); git('menu'); }; git('sonuc'); };

/* ---------- maç içi menü ---------- */
$('#mola').onclick = () => { const h = $('#hizala'); h.textContent = ''; const l = O.mac ? [...mac.kisiler.values()].filter(k => S.yer && k.p && ara(S.yer, k.p).m > 8) : []; $('#hizalaK').hidden = !O.mac; $('#hizalaN').textContent = l.length ? 'İşaretler kayıyorsa artıyı gerçek bir oyuncuya tut ve adına dokun.' : 'Pusulayı düzeltmek için en az 8 metre uzakta bir oyuncu gerekir.'; for (const k of l) { const b = el('button', 'ince', k.ad); b.type = 'button'; b.onclick = () => { const f = (ara(S.yer, k.p).b - az(ortaYon()) + 540) % 360 - 180; S.oto = (S.oto + f) % 360; $('#duraklat').close(); oyun.mesaj('Pusula hizalandı'); }; h.append(b); } $('#duraklat').showModal(); };
$('#devam').onclick = () => $('#duraklat').close(); $('#macCik').onclick = () => { $('#duraklat').close(); document.body.classList.remove('olu'); oyun.dur(); if (O.idman) { kameraKapat(); git('menu'); } else ayril(); };

/* ---------- menü ---------- */
$('#ad').onchange = () => { kayit.ad = $('#ad').value.trim().slice(0, 14); kaydet(); }; $('#ad').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
$('#depoAc').onclick = () => git('depo'); $('#depoGeri').onclick = () => git(mac.hat ? 'lobi' : 'menu'); $('#lDepo').onclick = () => git('depo'); $('#sesAc').onclick = () => { kayit.ses = !kayit.ses; kaydet(); ses.sesAc(); menuYaz(); };
{ // en altta 10 sn, sonra en üstte 10 sn
  const m = $('#menu'); let asama = 0, bas = 0; const SURE = 10000;
  setInterval(() => { if (ekran !== 'menu' || document.hidden) { asama = 0; bas = 0; return; } const t = Date.now(), ust = m.scrollTop <= 4, alt = m.scrollTop + m.clientHeight >= m.scrollHeight - 4 && m.scrollHeight > m.clientHeight + 40, yer = asama ? ust : alt; if (!yer) { bas = 0; return; } if (!bas) bas = t; else if (t - bas >= SURE) { bas = 0; if (!asama) asama = 1; else { asama = 0; kayit.admin = !kayit.admin; kaydet(); ses.titre([60, 60, 60]); ses.bip(kayit.admin ? 1320 : 440, .4); balon(kayit.admin ? 'Yönetici modu açıldı: her şey sende' : 'Yönetici modu kapandı'); menuYaz(); } } }, 200);
}
menuYaz(); hashten(); if (!navigator.mediaDevices?.getUserMedia) { K.hata = 'yok'; kameraYok(); } window.__V = { mac, O, S, K, oyun, kayit, git, olay };
