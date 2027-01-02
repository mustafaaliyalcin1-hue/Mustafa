// Panel türleri: { gen, enCok (mm), baslik(v), ciz(k, v, P) → alt kenar y, dugmeler?(v, P) }.
// Eksik alan asla hata vermez; olmayan bilgi uydurulmaz, o satır çizilmez.
import { RENK, KUCUK, ORTA, ANA, buyuk, sayi, sade, temiz, onceki, tarihYaz, resimAl } from './cizim.js';

const dizi = a => Array.isArray(a) ? a.filter(x => x !== null && x !== undefined) : [];
const var_ = n => n !== undefined && n !== null && n !== '' && Number.isFinite(+n);
const sure = s => { s = Math.max(0, Math.ceil(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60, i = n => String(n).padStart(2, '0'); return h ? `${h}:${i(m)}:${i(x)}` : `${i(m)}:${i(x)}`; };
const bos = (k, m, y = 20) => { k.yaz(m, k.gen / 2, y + 46, { px: 32, renk: RENK.soluk, hiza: 'center', en: k.g }); return y + 76; };
const baslikYaz = (k, m, y, o = {}) => k.paragraf(m, k.sol, y, k.g, { f: 'dar', px: 42, ara: 1.14, ...o });
const kaynakAdi = s => { if (typeof s === 'string') s = { url: s }; let a = s?.name || s?.ad || ''; if (!a) try { a = new URL(s.url).hostname.replace(/^www\./, ''); } catch { a = s?.url || ''; } return a; };

// ---------------------------------------------------------------- metin, liste
const metin = { gen: 760, enCok: 560, baslik: () => 'Jarvis',
  ciz(k, v) { const t = typeof v === 'string' ? v : v.metin ?? v.text ?? dizi(v.paragraflar).join('\n\n'); let y = 16; if (v.ustYazi) y = k.paragraf(temiz(v.ustYazi), k.sol, y, k.g, { f: 'dar', px: 30, renk: RENK.amber }) + 4; return t ? k.paragraf(sade(t), k.sol, y, k.g) + 14 : bos(k, 'Gösterilecek metin yok'); } };

const liste = { gen: 720, enCok: 580, baslik: () => 'Liste',
  ciz(k, v) {
    const o = dizi(Array.isArray(v) ? v : v.ogeler ?? v.items); if (!o.length) return bos(k, v.bosYazi || 'Liste boş'); let y = 10;
    o.forEach((e, i) => {
      if (typeof e !== 'object') e = { baslik: String(e) };
      const sag = e.sag ?? '', w = sag ? Math.min(230, k.olc(temiz(sag), 'dar', 30)) : 0, a = y + 12, b = k.sol + 46;
      if (e.tamam !== undefined) { k.kutu(k.sol, a + 6, 28, 28, { kenar: RENK.buz, k: 6, kal: 2 }); if (e.tamam) k.isaret('onay', k.sol + 14, a + 20, 9, RENK.onay); } else k.yaz(String(i + 1), k.sol, a + 32, { px: 30, renk: RENK.amber });
      let z = k.paragraf(temiz(e.baslik ?? e.metin ?? ''), b, a, k.sag - b - (w ? w + 18 : 0), { f: 'dar', px: 35, ara: 1.18 });
      if (sag) k.yaz(sag, k.sag, a + 33, { px: 30, renk: e.renk || RENK.buz, hiza: 'right', en: 230 });
      if (e.alt) z = k.paragraf(temiz(e.alt), b, z + 2, k.sag - b, { f: 'dar', px: 25, renk: RENK.soluk, ara: 1.25 });
      y = z + 12; if (i < o.length - 1) k.cizgi(k.sol, y, k.sag, y, RENK.kutu);
    }); return y + 6;
  } };

// ---------------------------------------------------------------- hava {city,temp,desc,condition,feels?,humidity?,wind?,hourly[],days[]}
const DURUM = { sunny: 'Güneşli', rain: 'Yağmurlu', storm: 'Fırtına', snow: 'Karlı', cloudy: 'Bulutlu', wind: 'Rüzgârlı', night: 'Açık gece' };
const hava = { gen: 760, enCok: 640, baslik: v => v.city || 'Hava durumu',
  ciz(k, v) {
    if (!var_(v.temp) && !dizi(v.days).length) return bos(k, 'Hava verisi bekleniyor');
    const c = k.x; let y = 8;
    k.havaSimge(v.condition, k.sol + 62, y + 76, 58);
    if (var_(v.temp)) k.yaz(sayi(v.temp) + '°', k.sol + 142, y + 118, { f: 'baslik', px: 128 });
    const sx = k.sol + 336, sg = k.sag - sx; let z = k.paragraf(temiz(v.desc || DURUM[v.condition] || ''), sx, y + 10, sg, { f: 'dar', px: 36, ara: 1.12, enCok: 2 });
    const ek = [var_(v.feels) && ['Hissedilen', sayi(v.feels) + '°'], var_(v.humidity) && ['Nem', '%' + sayi(v.humidity)], var_(v.wind) && ['Rüzgâr', sayi(v.wind) + ' km/sa']].filter(Boolean);
    let ex = sx; for (const [a, b] of ek) { const w = Math.max(k.yaz(a, ex, z + 30, { px: KUCUK, renk: RENK.soluk }), k.yaz(b, ex, z + 62, { px: 32, renk: RENK.buz })); ex += w + 26; }
    y = Math.max(y + 150, z + (ek.length ? 76 : 10));
    const s = dizi(v.hourly).filter(h => var_(h.temp)).slice(0, 12);
    if (s.length > 2) {
      k.cizgi(k.sol, y, k.sag, y); y += 8;
      const ust = y + 38, alt = y + 92, en = Math.min(...s.map(h => h.temp)), cok = Math.max(...s.map(h => h.temp)), ad = (k.g - 50) / (s.length - 1);
      const X = i => k.sol + 25 + i * ad, Y = t => alt - (t - en) / Math.max(1, cok - en) * (alt - ust);
      c.beginPath(); s.forEach((h, i) => i ? c.lineTo(X(i), Y(h.temp)) : c.moveTo(X(i), Y(h.temp))); c.strokeStyle = RENK.amber; c.lineWidth = 3.2; c.stroke();
      s.forEach((h, i) => {
        if (i % 2) return; c.fillStyle = RENK.amber; c.beginPath(); c.arc(X(i), Y(h.temp), 4.5, 0, 7); c.fill();
        k.yaz(sayi(h.temp) + '°', X(i), Y(h.temp) - 12, { px: 25, hiza: 'center' });
        k.yaz(h.time || '', X(i), alt + 30, { px: KUCUK, renk: RENK.soluk, hiza: 'center' });
        if (h.rain >= 20) k.yaz('%' + sayi(h.rain), X(i), alt + 56, { px: KUCUK, renk: RENK.ana, hiza: 'center' });
      });
      if (s.some((h, i) => !(i % 2) && h.rain >= 20)) { y = alt + 70; } else y = alt + 44;
    }
    const d = dizi(v.days).slice(0, 7);
    if (d.length) {
      k.cizgi(k.sol, y, k.sag, y); y += 6; const w = k.g / Math.max(5, d.length);
      d.forEach((g, i) => {
        const x = k.sol + w * (i + 0.5); k.yaz(buyuk(g.day || ''), x, y + 28, { px: 24, renk: i ? RENK.buz : RENK.amber, hiza: 'center', en: w - 6 });
        k.havaSimge(g.condition, x, y + 66, 25);
        if (var_(g.max)) k.yaz(sayi(g.max) + '°', x, y + 126, { px: 30, hiza: 'center' });
        if (var_(g.min)) k.yaz(sayi(g.min) + '°', x, y + 154, { px: 25, renk: RENK.soluk, hiza: 'center' });
        if (g.rain >= 20) k.yaz('%' + sayi(g.rain), x, y + 181, { px: KUCUK, renk: RENK.ana, hiza: 'center' });
      }); y += d.some(g => g.rain >= 20) ? 190 : 164;
    }
    if (v.source) { k.yaz('Kaynak: ' + v.source + (d.some(g => g.rain >= 20) ? ' · mavi: yağış ihtimali' : ''), k.sol, y + 24, { px: KUCUK, renk: RENK.soluk, en: k.g }); y += 32; }
    return y + 4;
  } };

// ---------------------------------------------------------------- maç {focusTeam, matches[], standings[]}
const LIG = { 'tur.1': 'Süper Lig', 'tur.2': '1. Lig', 'eng.1': 'Premier Lig', 'esp.1': 'La Liga', 'ita.1': 'Serie A', 'ger.1': 'Bundesliga', 'uefa.champions': 'Şampiyonlar Ligi', 'uefa.europa': 'Avrupa Ligi', 'uefa.europa.conf': 'Konferans Ligi', 'fra.1': 'Ligue 1', 'ned.1': 'Hollanda Ligi', 'por.1': 'Portekiz Ligi' };
const kat = s => String(s || '').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
const arma = (k, P, t, x, y, s) => { const r = resimAl(t?.logo, P.yenile); if (k.resim(r, x - s / 2, y - s / 2, s, s)) return; k.kutu(x - s / 2, y - s / 2, s, s, { dolu: RENK.kutu, kenar: RENK.buz, k: s * 0.2 }); k.yaz(buyuk(t?.short || (t?.name || '?').slice(0, 3)), x, y + s * 0.13, { f: 'baslik', px: Math.max(KUCUK, s * 0.36), hiza: 'center', en: s - 8 }); };
const macDurum = m => m.status === 'in' ? 'CANLI' + (/\d/.test(m.detail || '') ? ' ' + String(m.detail).replace(/[^\d+:’']/g, '').replace(/['’]*$/, "'") : '') : m.status === 'post' ? 'Bitti' : m.status === 'pre' ? 'Oynanacak' : '';
const skor = (m, kisa) => var_(m.home?.score) && var_(m.away?.score) && m.status !== 'pre' ? `${m.home.score} – ${m.away.score}` : kisa ? tarihYaz(m.date, { hour: '2-digit', minute: '2-digit' }) : '–';
function buyukMac(k, P, m, y, odak) {
  const ox = k.gen / 2, canli = m.status === 'in', yan = 210, lx = k.sol + yan / 2, rx = k.sag - yan / 2;
  const ust = [LIG[m.league] || m.league, tarihYaz(m.date, { day: 'numeric', month: 'long', weekday: 'long' })].filter(Boolean).join(' · ');
  k.yaz(ust, ox, y + 26, { px: 26, renk: RENK.soluk, hiza: 'center', en: k.g }); y += 44;
  arma(k, P, m.home, lx, y + 56, 100); arma(k, P, m.away, rx, y + 56, 100);
  const s = skor(m); if (s !== '–') k.yaz(s, ox, y + 88, { f: 'baslik', px: 108, hiza: 'center', en: 260 }); else k.yaz(tarihYaz(m.date, { hour: '2-digit', minute: '2-digit' }) || '–', ox, y + 78, { f: 'baslik', px: 78, hiza: 'center' });
  const d = macDurum(m); k.yaz(d, ox, y + 130, { px: 30, renk: canli ? RENK.amber : RENK.buz, hiza: 'center' });
  const ad = (t, x) => k.paragraf(temiz(t?.name || '?'), x - yan / 2 - 10, y + 116, yan + 20, { f: 'dar', px: 34, ara: 1.1, enCok: 2, hiza: 'center', renk: odak && kat(t?.name).includes(odak) ? RENK.amber : RENK.yazi });
  return Math.max(ad(m.home, lx), ad(m.away, rx), y + 142) + 12;
}
const mac = { gen: 760, enCok: 620, baslik: v => dizi(v.standings).length && !dizi(v.matches).length ? 'Puan durumu' : v.focusTeam || 'Maçlar',
  ciz(k, v, P) {
    const ms = dizi(v.matches).filter(m => m.home && m.away), st = dizi(v.standings), odak = kat(v.focusTeam).replace(/\s*(sk|fk|as|cf|fc)$/, ''); let y = 8;
    if (!ms.length && !st.length) return bos(k, 'Maç verisi bekleniyor');
    if (ms.length) {
      const ana = ms.find(m => m.status === 'in') || [...ms].reverse().find(m => m.status === 'post') || ms[0];
      y = buyukMac(k, P, ana, y, odak);
      for (const m of ms) {
        if (m === ana) continue; k.cizgi(k.sol, y, k.sag, y, RENK.kutu); const b = y + 42, ox = k.gen / 2 + 50;
        k.yaz(m.status === 'in' ? macDurum(m) : tarihYaz(m.date, { day: 'numeric', month: 'short' }), k.sol, b, { px: 25, renk: m.status === 'in' ? RENK.amber : RENK.soluk, en: 104 });
        k.yaz(m.home.name, ox - 58, b, { px: 31, hiza: 'right', en: 220 }); k.yaz(skor(m, true), ox, b, { px: 32, renk: m.status === 'pre' ? RENK.soluk : RENK.buz, hiza: 'center', en: 104 }); k.yaz(m.away.name, ox + 58, b, { px: 31, en: k.sag - ox - 58 });
        y += 62;
      }
    }
    if (st.length) {
      const S = [k.sag - 250, k.sag - 150, k.sag - 20]; k.cizgi(k.sol, y, k.sag, y); k.yaz('Takım', k.sol + 52, y + 32, { px: 24, renk: RENK.soluk }); ['O', 'Av', 'P'].forEach((a, i) => k.yaz(a, S[i], y + 32, { px: 24, renk: RENK.soluk, hiza: 'right' })); y += 42;
      for (const t of st) {
        const o = odak && kat(t.team).includes(odak); if (o) k.kutu(k.sol - 10, y, k.g + 20, 44, { dolu: 'rgba(255,180,84,0.16)', k: 8 });
        const r = o ? RENK.amber : RENK.yazi, b = y + 32; k.yaz(String(t.rank ?? ''), k.sol + 34, b, { px: 28, renk: RENK.soluk, hiza: 'right' }); k.yaz(t.team || '?', k.sol + 52, b, { px: 31, renk: r, en: 360 });
        k.yaz(sayi(t.played), S[0], b, { px: 28, renk: RENK.soluk, hiza: 'right' }); k.yaz((t.goalDiff > 0 ? '+' : '') + sayi(t.goalDiff), S[1], b, { px: 28, renk: RENK.soluk, hiza: 'right' }); k.yaz(sayi(t.points), S[2], b, { f: 'baslik', px: 32, renk: r, hiza: 'right' }); y += 46;
      }
    }
    return y + 8;
  } };

// ---------------------------------------------------------------- finans {items[{symbol,name,price,change,unit}], chart{label,points[]}}
const fiyat = (n, u) => var_(n) ? sayi(n, n >= 10000 ? 0 : n >= 1 ? 2 : 4, n >= 10000 ? 0 : 2) + (u ? ' ' + u : '') : '–';
const finans = { gen: 740, enCok: 620, baslik: () => 'Piyasa',
  ciz(k, v) {
    const it = dizi(v.items); if (!it.length) return bos(k, 'Piyasa verisi bekleniyor'); let y = 8; const c = k.x;
    it.forEach((e, i) => {
      const b = y + 46, yon = var_(e.change) ? (Math.abs(e.change) < 0.005 ? 0 : Math.sign(e.change)) : null, r = yon > 0 ? RENK.onay : yon < 0 ? '#ff8f8f' : RENK.soluk;
      k.yaz(e.name || e.symbol || '', k.sol, b, { px: 36, en: 250 }); k.yaz(fiyat(e.price, e.unit ?? '₺'), k.sag - 160, b, { f: 'baslik', px: 40, hiza: 'right', en: 290 });
      if (yon !== null) { if (yon) k.ok(k.sag - 132, b - 11, yon > 0, r); else k.isaret('esit', k.sag - 132, b - 10, 8, r); k.yaz('%' + sayi(Math.abs(e.change), 2, 2), k.sag, b, { px: 32, renk: r, hiza: 'right' }); }
      y += 66; if (i < it.length - 1) k.cizgi(k.sol, y, k.sag, y, RENK.kutu);
    });
    const p = dizi(v.chart?.points).filter(var_).map(Number);
    if (p.length > 2) {
      k.cizgi(k.sol, y, k.sag, y); k.yaz(v.chart.label || '', k.sol, y + 34, { px: 26, renk: RENK.soluk, en: k.g });
      const ust = y + 66, alt = y + 176, en = Math.min(...p), cok = Math.max(...p), sg = k.sag - 150, X = i => k.sol + 4 + i / (p.length - 1) * (sg - k.sol - 4), Y = n => alt - (n - en) / (cok - en || 1) * (alt - ust);
      for (const [n, yy] of [[cok, ust], [en, alt]]) { k.cizgi(k.sol, yy, sg, yy, 'rgba(143,233,255,0.16)'); }
      c.beginPath(); p.forEach((n, i) => i ? c.lineTo(X(i), Y(n)) : c.moveTo(X(i), Y(n))); c.strokeStyle = RENK.ana; c.lineWidth = 3.4; c.stroke(); c.lineTo(X(p.length - 1), alt); c.lineTo(X(0), alt); c.closePath(); c.fillStyle = 'rgba(55,200,255,0.14)'; c.fill();
      c.fillStyle = RENK.amber; c.beginPath(); c.arc(X(p.length - 1), Y(p.at(-1)), 6, 0, 7); c.fill();
      if (cok > en) { k.yaz('en çok', sg + 14, ust - 6, { px: KUCUK, renk: RENK.soluk }); k.yaz(fiyat(cok), sg + 14, ust + 20, { px: 25, en: 136 }); k.yaz('en az', sg + 14, alt - 24, { px: KUCUK, renk: RENK.soluk }); k.yaz(fiyat(en), sg + 14, alt + 2, { px: 25, en: 136 }); }
      y = alt + 16;
    }
    return y + 8;
  } };

// ---------------------------------------------------------------- haber {category, items[{title,source,time,url}]}
const haber = { gen: 760, enCok: 600, baslik: v => v.category && v.category !== 'HABERLER' ? 'Haberler · ' + v.category : 'Haberler',
  ciz(k, v) { const it = dizi(v.items ?? v.news).filter(e => e.title); if (!it.length) return bos(k, 'Manşetler bekleniyor'); let y = 6; it.forEach((e, i) => { k.yaz(String(i + 1), k.sol, y + 44, { f: 'baslik', px: 38, renk: RENK.amber }); y = k.paragraf(sade(e.title), k.sol + 46, y + 8, k.g - 46, { f: 'dar', px: 35, ara: 1.18 }); const a = [e.source, onceki(e.time)].filter(Boolean).join(' · '); if (a) { k.yaz(a, k.sol + 46, y + 24, { px: 24, renk: RENK.soluk, en: k.g - 46 }); y += 32; } y += 10; if (i < it.length - 1) k.cizgi(k.sol, y, k.sag, y, RENK.kutu); }); return y + 4; } };

// ---------------------------------------------------------------- araştırma {topic, summary, sources[{name,url}]}
function kaynaklar(k, s, y, isaretli) {
  if (!s.length) return y; k.cizgi(k.sol, y + 6, k.sag, y + 6); k.yaz('Kaynaklar', k.sol, y + 40, { px: 26, renk: RENK.buz }); y += 52;
  const D = { match: ['onay', RENK.onay, 'destekliyor'], conflict: ['carpi', '#ff8f8f', 'çürütüyor'], neutral: ['esit', RENK.soluk, 'tarafsız'] };
  for (const e of s) { const d = isaretli && (D[e.stance] || D.neutral), x = k.sol + (d ? 40 : 0); if (d) { k.isaret(d[0], k.sol + 13, y + 20, 11, d[1]); k.yaz(d[2], k.sag, y + 29, { px: 24, renk: d[1], hiza: 'right' }); } k.yaz(kaynakAdi(e), x, y + 30, { px: 29, en: k.sag - x - (d ? 140 : 0) }); y += 42; }
  return y + 4;
}
const arastirma = { gen: 760, enCok: 600, baslik: () => 'Araştırma',
  ciz(k, v) { let y = 12; const s = dizi(v.sources); if (v.topic) y = baslikYaz(k, temiz(v.topic), y, { renk: RENK.buz }) + 6; if (!v.summary && !s.length) return bos(k, 'Araştırılıyor', y - 12); if (v.summary) y = k.paragraf(sade(v.summary), k.sol, y, k.g) + 10; return kaynaklar(k, s, y) + 6; } };

// ---------------------------------------------------------------- doğrulama {headline, body, outlet?, verdict, reason, strike[]?, sources[{stance}]}
const DAMGA = { DOGRU: ['DOĞRU', RENK.onay], YALAN: ['YALAN', RENK.uyari], YANILTICI: ['YANILTICI', RENK.amber], DOGRULANAMADI: ['DOĞRULANAMADI', RENK.buz] };
const damgaAl = d => DAMGA[buyuk(d).replace(/Ğ/g, 'G').replace(/İ/g, 'I')] || DAMGA.DOGRULANAMADI;
function cizikli(k, m, parca, x, y, en, px, renk) { // yanlış ifadelerin üstünü çizerek akıt
  const c = k.x, h = px * 1.34, ss = k.satirlar(m, en, 'ince', px), isr = new Uint8Array(m.length); for (const p of parca) { let i = p ? m.indexOf(p) : -1; while (i >= 0) { isr.fill(1, i, i + p.length); i = m.indexOf(p, i + p.length); } }
  let bas = 0; k.font('ince', px); c.textAlign = 'left';
  for (const s of ss) { let i = m.indexOf(s, bas); if (i < 0) i = bas; c.fillStyle = renk; const b = y + h * 0.5 + px * 0.34; c.fillText(s, x, b); for (let a = 0; a < s.length;) { if (!isr[i + a]) { a++; continue; } let e = a; while (e < s.length && isr[i + e]) e++; const x1 = x + c.measureText(s.slice(0, a)).width, x2 = x + c.measureText(s.slice(0, e)).width; k.cizgi(x1, b - px * 0.26, x2, b - px * 0.26, RENK.uyari, 3.2); a = e; } bas = i + s.length; y += h; }
  return y;
}
const dogrulama = { gen: 760, enCok: 620, baslik: () => 'Doğrulama',
  ciz(k, v) {
    const c = k.x; let y = 12; const [ad, renk] = damgaAl(v.verdict); y = baslikYaz(k, temiz(v.headline || v.body || ''), y) + 4; if (v.outlet) { k.yaz('Yayıldığı yer: ' + v.outlet, k.sol, y + 24, { px: 25, renk: RENK.soluk, en: k.g }); y += 34; }
    if (v.body && v.headline) y = cizikli(k, temiz(v.body), dizi(v.strike), k.sol, y + 4, k.g, 31, RENK.soluk) + 4;
    // damga: eğik, çift çerçeve, baskı boşlukları
    const w = k.olc(ad, 'baslik', 78) + 56; c.save(); c.translate(k.gen / 2, y + 74); c.rotate(-0.055); c.strokeStyle = renk; c.lineWidth = 6; c.strokeRect(-w / 2, -48, w, 96); c.lineWidth = 2; c.strokeRect(-w / 2 - 9, -57, w + 18, 114); c.fillStyle = renk; c.globalAlpha = 0.14; c.fillRect(-w / 2, -48, w, 96); c.globalAlpha = 1; k.yaz(ad, 0, 28, { f: 'baslik', px: 78, renk, hiza: 'center' }); c.restore(); y += 156;
    if (v.reason) y = k.paragraf(sade(v.reason), k.sol, y, k.g) + 8; return kaynaklar(k, dizi(v.sources), y, true) + 6;
  } };

// ---------------------------------------------------------------- tarif {name, emoji?, time?, servings?, ingredients[{item,amount,emoji}], steps[]}
const tarif = { gen: 760, enCok: 620, baslik: () => 'Tarif',
  ciz(k, v, P) {
    let y = 12; y = baslikYaz(k, temiz([v.emoji, v.name].filter(Boolean).join(' ')), y); const a = [v.time, v.servings && (/\d\s*$/.test(v.servings) ? v.servings + ' kişilik' : v.servings)].filter(Boolean).join(' · '); if (a) { k.yaz(a, k.sol, y + 30, { px: 28, renk: RENK.amber, en: k.g }); y += 42; }
    const m = dizi(v.ingredients); if (m.length) {
      k.cizgi(k.sol, y + 4, k.sag, y + 4); y += 12; const w = (k.g - 28) / 2;
      for (let i = 0; i < m.length; i += 2) { let z = y; for (let j = 0; j < 2 && m[i + j]; j++) { const e = typeof m[i + j] === 'string' ? { item: m[i + j] } : m[i + j], x = k.sol + j * (w + 28), aw = e.amount ? Math.min(150, k.olc(temiz(e.amount), 'dar', 28)) : 0; if (aw) k.yaz(e.amount, x + w, y + 32, { px: 28, renk: RENK.buz, hiza: 'right', en: 150 }); z = Math.max(z, k.paragraf(temiz(e.item || ''), x, y + 2, w - aw - 12, { f: 'dar', px: 31, ara: 1.2 })); } y = z + 8; }
    }
    const s = dizi(v.steps); if (s.length) { k.cizgi(k.sol, y + 4, k.sag, y + 4); y += 14; k.dugme('Pişirmeye başla, adım adım göster', k.sol, y, k.g, 62, () => P?.sor?.('Pişirmeye başla'), { renk: RENK.amber }); y += 76; s.forEach((t, i) => { k.yaz(String(i + 1), k.sol, y + 37, { f: 'baslik', px: 38, renk: RENK.amber }); y = k.paragraf(sade(t), k.sol + 52, y, k.g - 52, { px: 34 }) + 10; }); }
    return y + 4;
  } };

// ---------------------------------------------------------------- medya-kart: öneriler {kind,title,items[]} ya da çalan {baslik, alt?, caliyor, ses 0..1, tur, kapak?}
const KIND = { film: 'Film önerileri', dizi: 'Dizi önerileri', muzik: 'Müzik önerileri', kitap: 'Kitap önerileri' };
const medyaKart = { gen: 720, enCok: 600, baslik: v => dizi(v.items).length ? KIND[v.kind] || 'Öneriler' : v.caliyor ? 'Çalıyor' : v.tur ? 'Duraklatıldı' : 'Medya',
  ciz(k, v, P) {
    const it = dizi(v.items); let y = 12;
    if (it.length) {
      if (v.title) y = baslikYaz(k, temiz(v.title), y, { px: 36, renk: RENK.buz }) + 8;
      it.forEach((e, i) => { if (typeof e === 'string') e = { title: e }; k.cizgi(k.sol, y, k.sag, y, RENK.kutu); k.yaz(String(i + 1), k.sol, y + 48, { f: 'baslik', px: 38, renk: RENK.amber }); let z = k.paragraf(temiz(e.title || ''), k.sol + 52, y + 10, k.g - 52, { f: 'dar', px: 38, ara: 1.15 }); const a = [e.by, e.year].filter(Boolean).join(' · '); if (a) { k.yaz(a, k.sol + 52, z + 24, { px: 27, renk: RENK.buz, en: k.g - 52 }); z += 34; } if (e.note) z = k.paragraf(sade(e.note), k.sol + 52, z, k.g - 52, { px: 29, renk: RENK.soluk }); y = z + 12; });
      return y;
    }
    const r = resimAl(v.kapak || v.image, P.yenile), im = k.resim(r, k.sol, y + 4, 150, 150, true), x = k.sol + (im ? 176 : 0); const t = temiz(v.baslik || v.title || 'Bir şey çalmıyor');
    let z = k.paragraf(t, x, y, k.sag - x, { f: 'dar', px: 42, ara: 1.14, enCok: 4 }); const a = v.alt || v.by || { radyo: 'Radyo', youtube: 'YouTube', ekran: 'Bilgisayar ekranı' }[v.tur]; if (a) { k.yaz(a, x, z + 28, { px: 28, renk: RENK.soluk, en: k.sag - x }); z += 40; }
    if (var_(v.ses)) { const w = k.sag - x - 84; k.kutu(x, z + 18, w, 12, { dolu: 'rgba(143,233,255,0.2)', k: 3 }); k.kutu(x, z + 18, Math.max(8, w * Math.min(1, v.ses)), 12, { dolu: RENK.ana, k: 3 }); k.yaz('%' + sayi(v.ses * 100), k.sag, z + 35, { px: 28, renk: RENK.buz, hiza: 'right' }); z += 48; }
    return Math.max(z, im ? y + 166 : 0) + 8;
  },
  dugmeler(v) { return dizi(v.items).length ? [] : medyaDugme(v); } };
const medyaDugme = v => v.tur === 'youtube' || (!v.tur && !v.baslik && !v.videolu) ? [] : [
  { ad: 'oynat', simge: v.caliyor ? 'duraklat' : 'oynat', yazi: v.caliyor ? 'Duraklat' : 'Oynat', eylem: 'medya', veri: { komut: v.caliyor ? 'duraklat' : 'oynat' } },
  ...(v.tur === 'pc' ? [{ ad: 'onceki', simge: 'onceki', yazi: '', eylem: 'medya', veri: { komut: 'onceki' } }] : []),
  ...(v.tur === 'radyo' || v.tur === 'pc' ? [{ ad: 'sonraki', simge: 'sonraki', yazi: '', eylem: 'medya', veri: { komut: 'sonraki' } }] : []),
  ...(v.tur === 'pc' ? [{ ad: 'ses-eksi', simge: 'eksi', yazi: 'Ses', eylem: 'muzik_ses', veri: { degisim: -0.1 } }, { ad: 'ses-arti', simge: 'arti', yazi: 'Ses', eylem: 'muzik_ses', veri: { degisim: 0.1 } }] : []),
  ...(var_(v.ses) ? [{ ad: 'ses-eksi', simge: 'eksi', yazi: 'Ses', eylem: 'muzik_ses', veri: { degisim: -0.1, seviye: Math.max(0, Math.round(v.ses * 10 - 1) / 10) } }, { ad: 'ses-arti', simge: 'arti', yazi: 'Ses', eylem: 'muzik_ses', veri: { degisim: 0.1, seviye: Math.min(1, Math.round(v.ses * 10 + 1) / 10) } }] : [])];

// ---------------------------------------------------------------- saat (canlı) + zamanlayıcılar
const gun0 = t => Math.floor((t + 108e5) / 864e5), gunYaz = t => { const f = gun0(t) - gun0(Date.now()); return f <= 0 ? 'bugün' : f === 1 ? 'yarın' : tarihYaz(t, { timeZone: 'Europe/Istanbul', weekday: 'long' }); }; // Türkiye saati: UTC+3
const sure2 = s => { const m = Math.max(1, Math.round(s / 60)), h = Math.floor(m / 60), g = Math.floor(h / 24); return g ? `${g} gün ${h % 24} saat` : h ? `${h} sa ${m % 60} dk` : `${m} dk`; };
const saat = { gen: 620, enCok: 560, baslik: () => 'Saat',
  ciz(k, v, P) {
    const n = new Date(), ox = k.gen / 2; k.yaz(n.toLocaleTimeString('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' }), ox, 142, { f: 'baslik', px: 168, hiza: 'center' }); k.yaz(n.toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' }), ox, 192, { px: 36, renk: RENK.buz, hiza: 'center', en: k.g }); let y = 212;
    for (const t of P.zamanlar()) { const dur = t.kalan > 0, kal = dur ? t.kalan / 1000 : (t.bitis - Date.now()) / 1000, b = kal <= 0; k.cizgi(k.sol, y, k.sag, y, RENK.cizgi); if (t.tur === 'alarm') { // alarmda sayan süre değil, çalacağı saat okunur
        k.yaz(t.ad || 'Alarm', k.sol, y + 40, { px: 34, en: k.g - 300 }); k.yaz((b ? '' : gunYaz(t.bitis) + ' · ') + (b ? 'çaldı' : sure2(kal) + ' sonra'), k.sol, y + 72, { px: 24, renk: RENK.soluk, en: k.g - 300 }); k.yaz(tarihYaz(t.bitis, { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' }), k.sag - 120, y + 54, { f: 'baslik', px: 46, renk: RENK.amber, hiza: 'right' }); k.dugme(b ? 'Kapat' : 'Sil', k.sag - 100, y + 16, 100, 48, () => P.zamanSil(t.id)); y += 88; continue; }
      k.yaz((t.ad || 'Zamanlayıcı') + (dur ? ' · durdu' : ''), k.sol, y + 46, { px: 34, en: k.g - 300 }); k.yaz(b ? 'Doldu' : sure(kal), k.sag - 120, y + 50, { f: 'baslik', px: 46, renk: b || kal <= 10 ? RENK.amber : RENK.yazi, hiza: 'right' }); k.dugme(b ? 'Kapat' : 'İptal', k.sag - 100, y + 14, 100, 48, () => P.zamanSil(t.id)); const w = k.g; k.kutu(k.sol, y + 72, w, 8, { dolu: 'rgba(143,233,255,0.2)', k: 2 }); if (!b) k.kutu(k.sol, y + 72, Math.max(4, w * Math.min(1, kal / (t.toplam || 1))), 8, { dolu: RENK.amber, k: 2 }); y += 96; }
    return y + 4;
  } };

// ---------------------------------------------------------------- notlar (gözlükte saklanır)
// veri: {idler?: yalnız bunlar, baslik?, soru?: {metin, evet(), hayir()}}. Sabitlenen not üstte durur; "Sil" ikinci dokunuşta siler.
let silSor = null;
function igne(c, x, y, r, renk, dolu) { c.save(); c.translate(x, y); c.rotate(0.6); c.strokeStyle = c.fillStyle = renk; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-r * 0.5, -r); c.lineTo(r * 0.5, -r); c.lineTo(r * 0.36, -r * 0.1); c.lineTo(r * 0.72, r * 0.24); c.lineTo(-r * 0.72, r * 0.24); c.lineTo(-r * 0.36, -r * 0.1); c.closePath(); if (dolu) c.fill(); c.stroke(); c.beginPath(); c.moveTo(0, r * 0.24); c.lineTo(0, r * 1.15); c.stroke(); c.restore(); }
const notlar = { gen: 720, enCok: 580, baslik: v => dizi(v.idler).length ? 'Bulunan notlar' : 'Notlar',
  ciz(k, v, P) {
    let it = P.notlar(), y = 6; if (dizi(v.idler).length) it = it.filter(n => v.idler.includes(n.id)); it = [...it.filter(n => n.sabit), ...it.filter(n => !n.sabit)];
    if (v.soru) { y = k.paragraf(temiz(v.soru.metin), k.sol, 14, k.g, { f: 'dar', px: 40, renk: RENK.amber }) + 10; k.dugme('Hepsini sil', k.sol, y, k.g / 2 - 10, 68, v.soru.evet, { renk: RENK.uyari }); k.dugme('Vazgeç', k.sol + k.g / 2 + 10, y, k.g / 2 - 10, 68, v.soru.hayir); y += 88; k.cizgi(k.sol, y, k.sag, y); }
    if (!it.length) return k.paragraf('Henüz not yok.\n“Not al: …” dersen buraya yazarım.', k.sol, y + 10, k.g, { renk: RENK.soluk, px: 34 }) + 10;
    it.forEach((n, i) => {
      const z = k.paragraf(temiz(n.metin), k.sol, y + 8, k.g - 196, { px: 34 }), emin = silSor?.id === n.id && Date.now() - silSor.t < 3500; k.yaz((n.sabit ? 'Sabit · ' : '') + tarihYaz(n.t, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }), k.sol, z + 22, { px: 23, renk: n.sabit ? RENK.amber : RENK.soluk });
      k.kutu(k.sag - 174, y + 12, 58, 48, { dolu: RENK.kutu, kenar: n.sabit ? RENK.amber : RENK.buz, k: 9 }); igne(k.x, k.sag - 145, y + 34, 13, n.sabit ? RENK.amber : RENK.buz, n.sabit); k.alan(k.sag - 174, y + 12, 58, 48, () => P.notDegis(n.id, { sabit: n.sabit ? undefined : 1 }));
      k.dugme(emin ? 'Emin?' : 'Sil', k.sag - 100, y + 12, 100, 48, () => { if (emin) { silSor = null; P.notSil(n.id); } else { silSor = { id: n.id, t: Date.now() }; setTimeout(P.yenile, 3600); } }, emin ? { renk: RENK.uyari } : {});
      y = Math.max(z + 40, y + 74); if (i < it.length - 1) k.cizgi(k.sol, y, k.sag, y, RENK.kutu);
    }); return y + 4; } };

// ---------------------------------------------------------------- resim {src|url|image, aciklama?, nesneler?}, video {video, baslik}
const resim = { gen: 760, enCok: 640, baslik: () => 'Görüntü',
  ciz(k, v, P) {
    const u = v.src || v.url || v.image, r = resimAl(u, P.yenile); let y = 6;
    if (r?.durum === 'tamam' && r.im.naturalWidth) { const o = r.im.naturalWidth / r.im.naturalHeight, h = Math.min(v.aciklama || v.description ? 430 : 540, k.g / o), w = h * o, x = (k.gen - w) / 2; k.resim(r, x, y, w, h);
      for (const n of dizi(v.nesneler ?? v.objects)) if (Array.isArray(n.box)) { const [a, b, c, d] = n.box.map(q => q / 1000); k.kutu(x + b * w, y + a * h, (d - b) * w, (c - a) * h, { kenar: RENK.amber, k: 8, kal: 2.6 }); k.yaz(n.label || '', x + b * w + 8, y + a * h + 30, { px: 26, renk: RENK.amber }); } y += h + 8; }
    else y = bos(k, !u ? 'Görüntü yok' : !r || r.durum === 'hata' ? 'Görüntü açılamadı' : 'Görüntü yükleniyor', y);
    const a = v.aciklama || v.description; if (a) y = k.paragraf(sade(a), k.sol, y, k.g, { px: 34 }) + 6; return y;
  } };
const video = { gen: 900, enCok: 620, videolu: true, baslik: v => v.baslik || 'Video', ciz: (k, v) => { const e = v.video, o = e?.videoWidth ? e.videoWidth / e.videoHeight : 16 / 9; return Math.min(600, k.gen / o); },
  dugmeler(v) { const e = v.video; if (!e || v.dugmesiz) return []; return medyaDugme({ videolu: true, caliyor: !e.paused, ses: v.sessizKaynak ? undefined : e.muted ? 0 : e.volume }); } };

// ---------------------------------------------------------------- yardım
const HAREKET = [['Konuş', '“Hey Jarvis” de ya da boşluk tuşuna bas. Elinle: avucun kameraya bakarken baş ve işaret parmağınla yuvarlak yap, öbür üçünü dik tut.'], ['Seç, taşı', 'Fareyle tıkla, üst şeridinden sürükle. Elinle: baş ve işaret parmağını birleştir.'], ['Modeli çevir', 'Sağ tuşla sürükle, tekerlekle büyüt. Elinle: çimdikle ve bileğini çevir.'], ['Modeli ayır', 'Shift’i basılı tutup tekerleği çevir. Elinle: iki elinde işaret ve orta parmağını bitiştir, ellerini uzaklaştır.'], ['Tarifte ilerle', 'Sağ ve sol ok adımı değiştirir, M malzemeleri gösterir, T sayacı kurar. Ya da “sonraki adım” de.'], ['Piyano, davul', 'A’dan L’ye harfler beyaz tuşlar, üstleri siyah tuşlar; Z ve X oktav. Davulda A S D J K L.'], ['Etrafa bak', 'Boş yeri sürükle. Oyun, çizim gibi bir şey açıkken sağ tuşla sürükle.'], ['Paneli at', 'Elini panelin üstünden hızla yana savur ya da köşesindeki çarpıya bas.'], ['Hepsini topla', 'İki avucunu birbirine yaklaştırıp kapat ya da Esc’ye bas.'], ['Ekranı aç, kapat', 'H tuşu. Elinle: yumruğunu birden aç, açık elini yavaşça yumruk yap.']];
const ORNEK = ['Hava nasıl?', 'Fenerbahçe maçı kaç kaç?', 'Dolar ve altın ne kadar?', 'Radyo aç', 'YouTube’dan … aç', 'Spotify’dan … çal', '10 dakika sayaç kur', 'Not al: …', 'WhatsApp’tan …’a mesaj yaz', 'Modelleri göster'];
const yardim = { gen: 760, enCok: 620, baslik: () => 'Yardım',
  ciz(k) { let y = 8; for (const [a, b] of HAREKET) { k.yaz(a, k.sol, y + 40, { px: 32, renk: RENK.amber, en: 200 }); y = k.paragraf(b, k.sol + 216, y + 6, k.g - 216, { f: 'dar', px: 31, ara: 1.2 }) + 10; k.cizgi(k.sol, y, k.sag, y, RENK.kutu); } k.yaz('Şöyle diyebilirsin', k.sol, y + 46, { px: 32, renk: RENK.buz }); y += 62; for (const o of ORNEK) { k.yaz('“' + o + '”', k.sol, y + 32, { px: 33, en: k.g }); y += 46; } return y + 4; } };

// ---------------------------------------------------------------- eski sahnelerin kalanları: hesap, rota, çeviri, günlük özet
const hesap = { gen: 640, enCok: 420, baslik: v => v.label || 'Hesap', ciz(k, v) { const y = k.paragraf(temiz(v.expr || ''), k.sol, 14, k.g, { f: 'dar', px: 44, renk: RENK.soluk, hiza: 'center' }); k.yaz(var_(v.result) ? '= ' + sayi(v.result, 4) : 'Tanımsız', k.gen / 2, y + 96, { f: 'baslik', px: 110, renk: RENK.amber, hiza: 'center', en: k.g }); return y + 128; } };
const rota = { gen: 740, enCok: 620, baslik: v => v.from?.name && v.to?.name ? `${v.from.name} → ${v.to.name}` : 'Rota',
  ciz(k, v) {
    if (v.loading || (!var_(v.km) && !dizi(v.path).length)) return bos(k, 'Rota hesaplanıyor'); let y = 8; const dk = +v.minutes, t = var_(dk) ? (dk >= 60 ? `${Math.floor(dk / 60)} sa${dk % 60 ? ` ${dk % 60} dk` : ''}` : `${dk} dk`) : '';
    if (t) { k.yaz(v.mode === 'walk' ? 'Yürüyerek' : 'Arabayla', k.sol, y + 30, { px: 27, renk: RENK.soluk }); k.yaz(t, k.sol, y + 98, { f: 'baslik', px: 74, renk: RENK.amber }); } if (var_(v.km)) { k.yaz('Mesafe', k.sag, y + 30, { px: 27, renk: RENK.soluk, hiza: 'right' }); k.yaz(sayi(v.km, 1) + ' km', k.sag, y + 98, { f: 'baslik', px: 74, hiza: 'right' }); } y += 118;
    const p = dizi(v.path).filter(q => Array.isArray(q) && var_(q[0]) && var_(q[1])); if (p.length > 1) { const c = k.x, h = 270, kx = Math.cos(p[0][0] * Math.PI / 180), xs = p.map(q => q[1] * kx), ys = p.map(q => q[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), o = Math.min((k.g - 220) / (x1 - x0 || 1e-6), (h - 70) / (y1 - y0 || 1e-6)), X = i => k.gen / 2 + (xs[i] - (x0 + x1) / 2) * o, Y = i => y + h / 2 - (ys[i] - (y0 + y1) / 2) * o; k.kutu(k.sol, y, k.g, h, { dolu: 'rgba(55,200,255,0.06)', kenar: RENK.cizgi }); c.beginPath(); p.forEach((_, i) => i ? c.lineTo(X(i), Y(i)) : c.moveTo(X(i), Y(i))); c.strokeStyle = RENK.ana; c.lineWidth = 6; c.stroke(); const uc = (i, m, r) => { c.fillStyle = r; c.beginPath(); c.arc(X(i), Y(i), 9, 0, 7); c.fill(); const sagda = X(i) < k.gen / 2; k.yaz(m || '', X(i) + (sagda ? -16 : 16), Y(i) + 9, { px: 27, hiza: sagda ? 'right' : 'left', en: sagda ? X(i) - 16 - k.sol - 8 : k.sag - X(i) - 24 }); }; uc(0, v.from?.name, RENK.buz); uc(p.length - 1, v.to?.name, RENK.amber); y += h + 6; }
    k.yaz('Trafiksiz tahmin · © OpenStreetMap, OSRM', k.sol, y + 26, { px: KUCUK, renk: RENK.soluk, en: k.g }); return y + 38;
  } };
const ceviri = { gen: 740, enCok: 580, baslik: v => v.from?.name && v.to?.name ? `${v.from.name} → ${v.to.name}` : 'Çeviri', ciz(k, v) { let y = k.paragraf(temiz(v.text || ''), k.sol, 14, k.g, { px: 32, renk: RENK.soluk }) + 10; k.cizgi(k.sol, y, k.sag, y); return k.paragraf(temiz(v.out || ''), k.sol, y + 12, k.g, { f: 'dar', px: 48, ara: 1.2 }) + 14; } };
const ozet = { gen: 760, enCok: 640, baslik: v => v.greeting || 'Günün özeti',
  ciz(k, v, P) {
    let y = 8; if (v.date) { k.yaz(v.date, k.sol, y + 34, { px: 34, renk: RENK.buz, en: k.g }); y += 50; } const w = v.weather;
    if (w && var_(w.temp)) { k.cizgi(k.sol, y, k.sag, y); k.havaSimge(w.condition, k.sol + 44, y + 56, 40); k.yaz(sayi(w.temp) + '°', k.sol + 106, y + 84, { f: 'baslik', px: 82 }); k.yaz([w.city, w.desc].filter(Boolean).join(' · '), k.sol + 250, y + 46, { px: 33, en: k.g - 250 }); k.yaz([var_(w.min) && var_(w.max) && `${w.min}° / ${w.max}°`, w.rain >= 10 && `yağış ihtimali %${w.rain}`].filter(Boolean).join(' · '), k.sol + 250, y + 84, { px: 28, renk: RENK.soluk, en: k.g - 250 }); y += 112; }
    const f = v.football; for (const m of [f?.live, f?.last, f?.next]) if (m?.home && m.away) { k.cizgi(k.sol, y, k.sag, y, RENK.cizgi); const b = y + 42, ox = k.gen / 2 + 50; k.yaz(m.status === 'in' ? macDurum(m) : tarihYaz(m.date, { day: 'numeric', month: 'short' }), k.sol, b, { px: 25, renk: m.status === 'in' ? RENK.amber : RENK.soluk, en: 104 }); k.yaz(m.home.name, ox - 58, b, { px: 31, hiza: 'right', en: 220 }); k.yaz(skor(m, true), ox, b, { px: 32, renk: RENK.buz, hiza: 'center', en: 104 }); k.yaz(m.away.name, ox + 58, b, { px: 31, en: k.sag - ox - 58 }); y += 60; }
    for (const n of dizi(v.news)) { if (!n.title) continue; k.cizgi(k.sol, y, k.sag, y, RENK.kutu); y = k.paragraf(sade(n.title), k.sol, y + 10, k.g, { f: 'dar', px: 33, ara: 1.18 }); if (n.source) { k.yaz(n.source, k.sol, y + 22, { px: 23, renk: RENK.soluk }); y += 30; } y += 8; }
    return y + 4;
  } };

// ---------------------------------------------------------------- onay: kime + mesajın TAMAMI (işaretleme ayıklanmaz; gizli harfler � görünür)
const ONAY_AD = { whatsapp: 'WhatsApp mesajı', bilgisayar: 'Bilgisayarda yapılacak' };
const onay = { gen: 800, enCok: 700, baslik: v => v.baslik || ONAY_AD[v.tur] || 'Onayın gerekiyor',
  ciz(k, v) { let y = 12; if (v.kime) { k.yaz(v.tur === 'bilgisayar' ? 'Nerede' : 'Kime', k.sol, y + 26, { px: 27, renk: RENK.soluk }); y = k.paragraf(temiz(v.kime, '\uFFFD'), k.sol, y + 32, k.g, { f: 'baslik', px: 50, ara: 1.12, renk: RENK.amber }) + 6; } if (v.metin) { k.cizgi(k.sol, y, k.sag, y); y = k.paragraf(temiz(v.metin, '\uFFFD'), k.sol, y + 10, k.g, { px: 37, ham: true }) + 8; } return y + 4; },
  dugmeler: v => [{ ad: 'hayir', yazi: typeof v.hayir === 'string' ? v.hayir : 'Vazgeç', simge: 'carpi', renk: RENK.buz, oran: 0.85 }, { ad: 'evet', yazi: typeof v.evet === 'string' ? v.evet : v.tur === 'whatsapp' || !v.tur ? 'Gönder' : 'Onayla', alt: 'basılı tut', renk: RENK.onay, halka: true, oran: 1.15 }] };

// ---------------------------------------------------------------- eşleşme {durum:'istek'|'kod'|'hata'|'bitti'|'red', kod, adres, bilgisayar, yenile}
const esles = { gen: 820, enCok: 640, baslik: () => 'Bu sayfa eşleşmedi',
  ciz(k, v) {
    let y = k.paragraf('Jarvis’in sana cevap vermesi için bu sayfayı hesabına bağla. Bir kez yeter.', k.sol, 12, k.g, { px: 34 }) + 8; k.cizgi(k.sol, y, k.sag, y, RENK.cizgi);
    if (v.durum === 'kod') {
      k.yaz(`${v.kod.slice(0, 3)} ${v.kod.slice(3)}`, k.gen / 2, y + 138, { f: 'baslik', px: 150, renk: RENK.buz, hiza: 'center', en: k.g }); y += 170;
      const A = v.bilgisayar ? ['Ekranında açılan küçük Jarvis penceresine bak.', 'Kod buradakiyle aynıysa “Evet”e bas. Pencere “gözlük” yazsa da bu sayfa içindir.'] : ['Telefonunda ' + v.adres + ' sayfasını aç.', 'Dişliye bas, “VR gözlüğünü eşleştir”e bu kodu yaz.', v.eskiKopru ? 'O tuş yoksa bilgisayarındaki Jarvis köprüsünü güncelle, komutu Claude sohbetinde. Sonra yeni kod al.' : 'O tuş yoksa Çık’a bas, sayfada öbür yollar yazıyor.']; A.forEach((m, i) => { k.yaz(String(i + 1), k.sol, y + 40, { f: 'baslik', px: 40, renk: RENK.amber }); y = k.paragraf(m, k.sol + 44, y + 6, k.g - 44, { f: 'dar', px: 34, ara: 1.18 }) + 6; });
      return k.paragraf('Kod 5 dakika geçerli.', k.sol, y + 4, k.g, { px: 27, renk: RENK.soluk }) + 10;
    }
    if (v.durum === 'istek' || !v.durum) return bos(k, 'Kod isteniyor, sunucu uyuyorsa bir dakika sürer', y);
    y = k.paragraf(v.durum === 'red' ? 'Eşleşme reddedildi.' : v.durum === 'bitti' ? 'Kodun süresi doldu.' : temiz(v.metin || 'Kod alınamadı.'), k.sol, y + 14, k.g, { px: 38, renk: RENK.amber }) + 12;
    k.dugme('Yeni kod al', k.sol, y, 260, 72, () => v.yenile?.()); return y + 88;
  } };

export const TURLER = { esles, metin, liste, hava, mac, finans, haber, arastirma, tarif, 'medya-kart': medyaKart, dogrulama, saat, notlar, resim, video, yardim, onay, hesap, rota, ceviri, ozet };
export { sure, HAREKET };
