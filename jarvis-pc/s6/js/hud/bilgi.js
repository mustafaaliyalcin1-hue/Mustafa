// Gerçek bilgiler: saat/tarih, hava, bağlantılar, gözlük pili, medya, zamanlayıcılar, bildirimler.
// Tuval yalnız içerik değişince çizilir.
import { yama, cam, yaz, kisalt, sar, yumusa } from './ortak.js';

const DILIM = 'Europe/Istanbul';
const fSaat = new Intl.DateTimeFormat('tr-TR', { timeZone: DILIM, hour: '2-digit', minute: '2-digit', hour12: false });
const fTarih = new Intl.DateTimeFormat('tr-TR', { timeZone: DILIM, day: 'numeric', month: 'long' }), fGun = new Intl.DateTimeFormat('tr-TR', { timeZone: DILIM, weekday: 'long' });

// WMO hava kodu → [simge, ad]
function havaAdi(k) {
  if (k === 0) return ['acik', 'Açık']; if (k === 1) return ['acik', 'Az bulutlu']; if (k === 2) return ['parcali', 'Parçalı bulutlu']; if (k === 3) return ['bulut', 'Kapalı'];
  if (k === 45 || k === 48) return ['sis', 'Sisli']; if (k >= 51 && k <= 57) return ['yagmur', 'Çiseliyor']; if (k >= 61 && k <= 67) return ['yagmur', k === 61 ? 'Hafif yağmurlu' : 'Yağmurlu'];
  if ((k >= 71 && k <= 77) || k === 85 || k === 86) return ['kar', k === 71 ? 'Hafif karlı' : 'Karlı']; if (k >= 80 && k <= 82) return ['yagmur', 'Sağanak']; if (k >= 95) return ['firtina', 'Fırtınalı']; return null;
}
function havaSimge(x, ad, gece, cx, cy, b, T) { // ince çizgi simge, b: yarı boy
  x.save(); x.translate(cx, cy); x.lineWidth = b * 0.17; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = T.buz; x.shadowColor = 'rgba(2,9,15,.9)'; x.shadowBlur = b * 0.3;
  const gunes = (ox, oy, r) => { x.strokeStyle = T.amber; x.beginPath(); if (gece) { x.arc(ox, oy, r, 0.9, 5.0); x.quadraticCurveTo(ox - r * 0.25, oy + r * 0.25, ox + r * Math.cos(0.9), oy + r * Math.sin(0.9)); x.stroke(); } else { x.arc(ox, oy, r * 0.72, 0, 7); x.stroke(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; x.beginPath(); x.moveTo(ox + Math.cos(a) * r * 1.15, oy + Math.sin(a) * r * 1.15); x.lineTo(ox + Math.cos(a) * r * 1.5, oy + Math.sin(a) * r * 1.5); x.stroke(); } } x.strokeStyle = T.buz; };
  const bulut = (oy) => { x.beginPath(); x.moveTo(-b * 0.62, oy + b * 0.42); x.arc(-b * 0.55, oy + b * 0.08, b * 0.34, Math.PI * 0.6, Math.PI * 1.45); x.arc(-b * 0.02, oy - b * 0.22, b * 0.45, Math.PI * 1.15, Math.PI * 1.85); x.arc(b * 0.55, oy + b * 0.1, b * 0.32, Math.PI * 1.5, Math.PI * 0.45); x.closePath(); x.stroke(); };
  if (ad === 'acik') gunes(0, 0, b * 0.62); else if (ad === 'parcali') { gunes(b * 0.38, -b * 0.42, b * 0.42); x.save(); x.globalCompositeOperation = 'destination-out'; x.shadowBlur = 0; x.beginPath(); x.ellipse(0, b * 0.22, b * 0.8, b * 0.42, 0, 0, 7); x.fill(); x.restore(); bulut(b * 0.22); }
  else if (ad === 'sis') for (const [o, g] of [[-0.45, 0.6], [0, 0.85], [0.45, 0.5]]) { x.beginPath(); x.moveTo(-g * b, o * b); x.lineTo(g * b, o * b); x.stroke(); }
  else { bulut(-b * 0.2); for (const i of [-1, 0, 1]) { const px = i * b * 0.42, py = b * (i ? 0.58 : 0.72); x.beginPath(); if (ad === 'yagmur') { x.moveTo(px + b * 0.08, py - b * 0.13); x.lineTo(px - b * 0.08, py + b * 0.17); x.stroke(); } else if (ad === 'kar') { x.fillStyle = T.yazi; x.arc(px, py, b * 0.1, 0, 7); x.fill(); } }
    if (ad === 'firtina') { x.strokeStyle = T.amber; x.beginPath(); x.moveTo(b * 0.12, b * 0.3); x.lineTo(-b * 0.14, b * 0.66); x.lineTo(b * 0.14, b * 0.66); x.lineTo(-b * 0.08, b); x.stroke(); } }
  x.restore();
}
const nokta = (x, cx, cy, b, dolu, renk) => { x.shadowColor = 'rgba(2,9,15,.9)'; x.shadowBlur = b; x.lineWidth = b * 0.5; x.fillStyle = x.strokeStyle = renk; x.beginPath(); x.arc(cx, cy, dolu ? b : b * 0.8, 0, 7); dolu ? x.fill() : x.stroke(); x.shadowBlur = 0; };

export function bilgi(J, U, r, cizgi) {
  const T = J.tema, V = cizgi.u.uV.value, G = cizgi.u.uG.value;
  // ---- sol üst: saat, tarih, hava
  const sol = yama(U, { az: -31, el: 8.4, gen: 17.4, yuk: 11.6, r, taban: 0.45 }); let dakika = '', hava = null, havaZaman = 0; const gizli = new Set(); // kullanıcının kapattığı parçalar
  function solCiz() { const s = new Date(); dakika = fSaat.format(s);
    sol.ciz((x, g, y, P) => { x.translate(0.9 * P, 0.6 * P); const sa = !gizli.has('saat'), ha = hava && !gizli.has('hava'); if (sa) cam(x, 0.2 * P, 0.9 * P, 12 * P, 5.5 * P, 1 * P, 0.5); if (ha) cam(x, 0.2 * P, 7.3 * P, 12.4 * P, 2.1 * P, 1.1 * P, 0.5);
      if (sa) { yaz(x, dakika, 0.9 * P, 4.3 * P, 'baslik', 4.7 * P, T.yazi);
      const gun = fGun.format(s), gg = (yaz(x, fTarih.format(s), 0.95 * P, 6.35 * P, 'dar', 1.55 * P, T.yazi), x.measureText(fTarih.format(s)).width); yaz(x, gun, 0.95 * P + gg + 0.5 * P, 6.35 * P, 'dar', 1.55 * P, T.amber); }
      if (ha) { havaSimge(x, hava.simge, hava.gece, 1.85 * P, 8.5 * P, 0.95 * P, T); const d = `${hava.derece}°`; yaz(x, d, 3.4 * P, 9.05 * P, 'baslik', 1.75 * P, T.yazi); const w = x.measureText(d).width; x.font = ''; yaz(x, hava.ad, 3.4 * P + w + 0.45 * P, 9.02 * P, 'dar', 1.42 * P, T.soluk); } }); }
  const yer = () => J.misafir ? J.ayar.get('sehir', null) : { en: 38.67, boy: 39.22 }; J.bus.on('sehir', () => havaCek()); // misafir kendi şehrini sorana kadar hava gösterilmez
  async function havaCek() { havaZaman = Date.now(); const Y = yer(); if (!Y) return;
    try { const c = await fetch('https://api.open-meteo.com/v1/forecast?latitude=' + Y.en + '&longitude=' + Y.boy + '&current=temperature_2m,weather_code,is_day&timezone=Europe%2FIstanbul', { signal: AbortSignal.timeout?.(9000) }); if (!c.ok) throw 0;
      const v = (await c.json()).current, a = havaAdi(v?.weather_code); if (typeof v?.temperature_2m !== 'number' || !a) throw 0;
      hava = J.hava = { derece: String(Math.round(v.temperature_2m) || 0).replace('-', '−'), simge: a[0], ad: a[1], gece: v.is_day === 0, zaman: Date.now() }; solCiz(); }
    catch { havaZaman = Date.now() - 13 * 60e3; if (hava && Date.now() - hava.zaman > 2 * 3600e3) { hava = null; solCiz(); } } } // hata: 2 dk sonra yeniden; eskiyen veri gizlenir

  // ---- sağ alt: bağlantılar + pil
  const sag = yama(U, { az: 31.5, el: -7.2, gen: 15.6, yuk: 8.2, r, taban: 0.6 }); let pil = null, bag = null, sagIz = '';
  function sagCiz() { const d = J.durum, su = bag ? !!bag.sunucu : d.sunucu, ko = bag ? !!bag.kopru : d.kopru, es = bag && 'eslesti' in bag ? !!bag.eslesti : d.eslesti;
    const L = J.misafir ? [['Mod', 'misafir', true]] : [['Sunucu', su ? 'bağlı' : !es && !d.sunucuBakildi ? 'aranıyor' : 'bağlı değil', su], !es ? ['Hesap', 'eşleşmedi', false] : ['Bilgisayar', ko ? 'bağlı' : 'bağlı değil', ko]];
    if (pil) L.push(['Pil', `%${Math.round(pil.level * 100)}${pil.charging ? ' şarjda' : ''}`, pil.charging || pil.level > 0.15]);
    V[3] = pil && !gizli.has('baglanti') ? 1 : 0; G[3] = pil ? pil.level : 0; const iz = JSON.stringify(L); if (iz === sagIz) return; sagIz = iz;
    sag.ciz((x, g, y, P) => { g -= 1.0 * P; x.translate(0, 0.6 * P); cam(x, 1.2 * P, 0.5 * P, 13 * P, (L.length * 2 + 0.4) * P, 1 * P, 0.5);
      L.forEach(([a, b, iyi], i) => { const sy = (1.95 + i * 2) * P, sx = g - 1.9 * P; if (i < 2) nokta(x, g - 1.0 * P, sy - 0.48 * P, 0.34 * P, iyi, iyi ? T.onay : T.amber);
        yaz(x, b, i < 2 ? sx : g - 0.7 * P, sy, 'dar', 1.42 * P, iyi ? T.yazi : T.amber, 'right'); const w = x.measureText(b).width; yaz(x, a, (i < 2 ? sx : g - 0.7 * P) - w - 0.5 * P, sy, 'dar', 1.42 * P, T.soluk, 'right'); }); }); }
  navigator.getBattery?.().then(b => { if (b.charging && b.level === 1 && b.chargingTime === 0 && b.dischargingTime === Infinity) return; /* masaüstü: pil yok, uydurma gösterme */ pil = b; b.addEventListener('levelchange', sagCiz); b.addEventListener('chargingchange', sagCiz); sagCiz(); }).catch(() => {});

  // ---- sol alt: medya şeridi
  const med = yama(U, { az: -31, el: -9.1, gen: 17.4, yuk: 4.8, r, taban: 0.7 }); let medya = null, medIz = ''; med.u.uOrt.value = 0;
  function medCiz() { const m = medya, iz = m ? [m.tur, m.caliyor, m.baslik].join('|') : ''; G[4] = typeof m?.ses === 'number' ? Math.min(1, Math.max(0, m.ses)) : 0; if (!m?.tur || iz === medIz) return; medIz = iz;
    med.ciz((x, g, y, P) => { x.translate(0.9 * P, 0.6 * P); cam(x, 0.2 * P, 0.35 * P, 14.6 * P, 2.9 * P, 1 * P, 0.5); const cy = 1.85 * P, b = 0.78 * P; x.fillStyle = m.caliyor ? T.ana : T.amber; x.shadowColor = 'rgba(2,9,15,.9)'; x.shadowBlur = 10;
      if (m.caliyor) { x.beginPath(); x.moveTo(1.0 * P, cy - b); x.lineTo(1.0 * P + b * 1.55, cy); x.lineTo(1.0 * P, cy + b); x.fill(); } else { x.fillRect(1.0 * P, cy - b, b * 0.5, b * 2); x.fillRect(1.0 * P + b, cy - b, b * 0.5, b * 2); } x.shadowBlur = 0;
      const ad = { radyo: 'Radyo', youtube: 'YouTube', ekran: 'Bilgisayar ekranı', pc: 'Bilgisayarda' }[m.tur] || m.tur; yaz(x, ad + (m.caliyor ? '' : ' · duraklatıldı'), 2.9 * P, 1.45 * P, 'dar', 1.2 * P, T.soluk);
      x.font = J.yaziTipi('dar', 1.5 * P); if (m.baslik) yaz(x, kisalt(x, String(m.baslik), 12 * P), 2.9 * P, 3.0 * P, 'dar', 1.5 * P, T.yazi); }); }

  // ---- sol orta: zamanlayıcılar (en çok 3 satır)
  const zam = yama(U, { az: -31, el: -2.6, gen: 17.4, yuk: 7.4, r, taban: 0.5 }); const sayac = []; let zamIz = '', doldu = 0, disarida = false; zam.u.uOrt.value = 0;
  const sure = s => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, n = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${n}` : `${m}:${n}`; };
  function zamTik() { const s = Date.now();
    for (let i = sayac.length - 1; i >= 0; i--) if (sayac[i].bitis <= s) { const z = sayac.splice(i, 1)[0]; if (disarida) continue; setTimeout(() => { if (Date.now() - doldu < 1500) return; // panel modülü zaten duyurdu
      J.bus.emit('bildirim', { metin: z.ad ? `${z.ad}: süre doldu` : 'Zamanlayıcı: süre doldu', tur: 'iyi', sure: 10 }); J.bus.emit('konus', { metin: z.ad ? `${z.ad} için süre doldu, Mali.` : 'Süre doldu, Mali.', sira: true }); }, 600); }
    const L = sayac.slice(0, 3).map(z => [sure(Math.ceil((z.bitis - s) / 1000)), z.ad]), iz = JSON.stringify(L); if (!L.length || iz === zamIz) return; zamIz = iz;
    zam.ciz((x, g, y, P) => { x.translate(0.9 * P, 0.6 * P); cam(x, 0.2 * P, 0.35 * P, 13.4 * P, (L.length * 2 - 0.3) * P, 1 * P, 0.5); L.forEach(([a, b], i) => { const sy = (1.62 + i * 1.98) * P; yaz(x, a, 0.95 * P, sy, 'baslik', 1.85 * P, T.amber); const w = x.measureText(a).width; x.font = J.yaziTipi('dar', 1.42 * P); if (b) yaz(x, kisalt(x, b, 13 * P - w), 0.95 * P + w + 0.55 * P, sy, 'dar', 1.42 * P, T.yazi); }); }); }
  J.bus.on('zamanlar', ({ liste } = {}) => { disarida = true; sayac.length = 0; for (const z of liste || []) sayac.push({ bitis: z.bitis, ad: String(z.ad || '').slice(0, 40) }); zamTik(); });
  J.bus.on('eylem', ({ ad, veri } = {}) => { if (ad !== 'zamanlayici' || disarida) return; const s = Math.round(Number(veri?.saniye)), isim = String(veri?.ad || '').trim().slice(0, 40);
    if (s === 0) { for (let i = sayac.length - 1; i >= 0; i--) if (!isim || sayac[i].ad === isim) sayac.splice(i, 1); return; } // 0: iptal
    if (!(s > 0 && s <= 86400)) return; sayac.push({ bitis: Date.now() + s * 1000, ad: isim }); sayac.sort((a, b) => a.bitis - b.bitis); zamTik(); });

  // ---- sağ üst: bildirimler
  const YUK = 6.4, UST = 12.6, ALT = -4.2, yuva = [0, 1, 2].map(i => { const y = yama(U, { az: 30.8, el: 8, gen: 17.4, yuk: YUK + 0.8, r, taban: 0.6, sira: 130 + i }); y.mesh.visible = false; return y; }), bek = [], acikB = [];
  const RENK = { bilgi: T.buz, iyi: T.onay, uyari: T.amber, hata: T.uyari };
  J.bus.on('bildirim', ({ metin, tur, sure: sn } = {}) => { if (/süre doldu/i.test(metin)) doldu = Date.now(); metin = String(metin || '').trim().slice(0, 160); if (!metin) return; if (J.odak && tur !== 'hata' && !/süre doldu|alarm|odak/i.test(metin)) return; /* odak modunda yalnız önemli olan */ if (acikB.some(b => b.metin === metin && !b.cik)) return; tur = RENK[tur] ? tur : 'bilgi'; sn = Number(sn) || (tur === 'hata' ? 9 : 6); if (sn > 60) sn /= 1000; if (bek.length > 8) bek.shift(); bek.push({ metin, tur, sure: Math.max(2.5, sn), geldi: Date.now() }); });
  function bilCiz(b) { const y = b.y; y.ciz((x, g, h, P) => { x.translate(0, 0.6 * P); x.font = J.yaziTipi('dar', 1.55 * P); let L = sar(x, b.metin, 12.6 * P); if (L.length > 3) { L = [L[0], L[1], kisalt(x, L.slice(2).join(' '), 12.6 * P)]; if (!L[2].endsWith('…')) L[2] += '…'; }
      b.h = L.length * 1.85 + 1.15; const H = b.h * P, c = RENK[b.tur]; cam(x, 0.9 * P, 0.25 * P, 14.9 * P, H - 0.5 * P, 1.0 * P, 0.72);
      // sol kenarda dışa kavisli vurgu çizgisi + tür simgesi
      x.strokeStyle = x.fillStyle = c; x.lineWidth = 0.17 * P; x.lineCap = x.lineJoin = 'round'; x.shadowColor = 'rgba(2,9,15,.9)'; x.shadowBlur = 8; x.beginPath(); x.moveTo(1.15 * P, 0.55 * P); x.quadraticCurveTo(0.45 * P, H / 2, 1.15 * P, H - 0.55 * P); x.stroke();
      const cx = 2.05 * P, cy = 1.42 * P, k = 0.5 * P; x.beginPath(); if (b.tur === 'iyi') { x.moveTo(cx - k * 0.8, cy); x.lineTo(cx - k * 0.15, cy + k * 0.65); x.lineTo(cx + k * 0.9, cy - k * 0.7); x.stroke(); } else if (b.tur === 'hata') { x.moveTo(cx - k * 0.7, cy - k * 0.7); x.lineTo(cx + k * 0.7, cy + k * 0.7); x.moveTo(cx + k * 0.7, cy - k * 0.7); x.lineTo(cx - k * 0.7, cy + k * 0.7); x.stroke(); } else if (b.tur === 'uyari') { x.moveTo(cx, cy - k * 1.1); x.lineTo(cx, cy + k * 0.25); x.stroke(); x.beginPath(); x.arc(cx, cy + k * 0.95, 0.12 * P, 0, 7); x.fill(); } else { x.arc(cx, cy, k * 0.45, 0, 7); x.stroke(); }
      x.shadowBlur = 0; L.forEach((s, i) => yaz(x, s, 2.95 * P, (1.95 + i * 1.85) * P, 'dar', 1.55 * P, T.yazi)); }); }
  function bilTik(dt) {
    const onayda = !!J.panel?.onay; if (onayda) { for (const b of acikB) b.cik = true; for (const b of bek) b.geldi += dt * 1000; } // onay paneli açıkken üstüne bildirim gelmesin
    while (bek.length && Date.now() - bek[0].geldi > 45e3) bek.shift(); // HUD kapalıyken eskiyenler düşer
    if (!onayda && bek.length && acikB.length < 3) { const y = yuva.find(v => !v.mesh.visible), b = bek[0]; if (y) { b.y = y; bilCiz(b); const dolu = acikB.reduce((t, a) => t + a.h, 0); if (!acikB.length || UST - dolu - b.h > ALT) { bek.shift(); b.kal = b.sure; b.o = 0; b.el = UST - dolu; b.kay = 5; y.mesh.visible = true; acikB.push(b); J.bus.emit('efekt', { ad: b.tur === 'hata' ? 'hata' : 'bildirim', guc: 0.7 }); } } }
    let ust = UST; for (let i = 0; i < acikB.length; i++) { const b = acikB[i]; b.kal -= dt; if (b.kal <= 0) b.cik = true; b.o = yumusa(b.o, b.cik ? 0 : 1, dt, 0.06); b.kay = yumusa(b.kay, b.cik ? 3 : 0, dt, 0.07); b.el = yumusa(b.el, ust, dt, 0.08); if (!b.cik) ust -= b.h;
      b.y.u.uYer.value.set(30.8 + b.kay, b.el + 0.6 - (YUK + 0.8) / 2); b.y.u.uOrt.value = b.o; if (b.cik && b.o < 0.02) { b.y.mesh.visible = false; acikB.splice(i--, 1); } } }

  J.bus.on('baglanti', b => { bag = b; sagCiz(); }); J.bus.on('medya:durum', m => { medya = m?.tur ? m : null; medCiz(); });
  solCiz(); sagCiz(); let say = 1, hedef = 0;
  return { parca(L) { gizli.clear(); for (const a of L) gizli.add(a); V[2] = gizli.has('saat') ? 0 : 1; solCiz(); sagIz = ''; sagCiz(); }, gizli: i => i === 0 ? gizli.has('saat') && (gizli.has('hava') || !hava) : gizli.has('baglanti'), // ilk iki yama
    boya() { Object.assign(RENK, { bilgi: T.buz, uyari: T.amber }); solCiz(); sagIz = ''; sagCiz(); medIz = ''; medCiz(); zamIz = ''; zamTik(); }, orguler: [sol.mesh, sag.mesh, med.mesh, zam.mesh, ...yuva.map(y => y.mesh)], sifirla() { for (const b of acikB) b.y.mesh.visible = false; acikB.length = bek.length = 0; },
    // her kare; acik: HUD görünür mü
    tick(dt, acik) { const s = Date.now(); G[2] = (s / 1000 % 60) / 60; say += dt;
      if (say > 0.25) { say = 0; zamTik(); if (acik) { if (fSaat.format(s) !== dakika) solCiz(); if (s - havaZaman > 15 * 60e3) havaCek(); sagCiz(); } }
      if (!acik) return; bilTik(dt);
      hedef = medya && !gizli.has('medya') ? 1 : 0; med.u.uOrt.value = yumusa(med.u.uOrt.value, hedef, dt, 0.1); med.mesh.visible = med.u.uOrt.value > 0.01; V[4] = typeof medya?.ses === 'number' ? med.u.uOrt.value : 0;
      hedef = sayac.length ? 1 : 0; zam.u.uOrt.value = yumusa(zam.u.uOrt.value, hedef, dt, 0.1); zam.mesh.visible = zam.u.uOrt.value > 0.01; } };
}
