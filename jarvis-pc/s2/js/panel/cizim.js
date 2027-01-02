// Panel çizim kalemi. Bütün ölçüler MİLİMETRE (panel 1.2 m uzakta); tuval ölçeğini pencere.js ayarlar.
// Yazı boyu em cinsinden: 22 mm = izin verilen en küçük (x-yüksekliği ≈0.55°), 36 mm = ana metin (≈0.9°).
import { TEMA, yaziTipi } from '../cekirdek.js';
import { saydam } from '../palet.js';

export const KUCUK = 22, ORTA = 28, ANA = 36;
export const RENK = {}; export const renkTazele = () => Object.assign(RENK, TEMA, { cam: 'rgba(4,14,22,0.74)', cizgi: saydam(TEMA.buz, 0.28), kutu: saydam(TEMA.ana, 0.12) }); renkTazele(); // tema değişince panel.js yeniden çağırır
const TR = 'tr-TR';
export const buyuk = s => String(s ?? '').toLocaleUpperCase(TR);
export const sayi = (n, b = 0, enAz = 0) => Number.isFinite(+n) ? (+n).toLocaleString(TR, { maximumFractionDigits: b, minimumFractionDigits: enAz }) : '–';

// Yazı yönünü değiştiren / görünmeyen denetim harfleri ekranda yanıltıcı olabilir. Birleştirici (emoji) kalır.
const GIZLI = /[\u0000-\u0008\u000B-\u001F\u007F\u00AD\u061C\u200B\u200E\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g;
export const temiz = (s, yer = '') => String(s ?? '').replace(/\r\n?/g, '\n').replace(/\t/g, '  ').replace(GIZLI, yer);
// Yapay zekâ metnindeki işaretleme (kalın, başlık, bağlantı) okunur düz yazıya iner.
export const sade = s => temiz(s).replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1').replace(/^#{1,6}\s+/gm, '').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/__([^_]+)__/g, '$1').replace(/^\s*[-*]\s+/gm, '• ').replace(/`([^`]+)`/g, '$1').replace(/\n{3,}/g, '\n\n').trim();

export function onceki(t) { // "3 sa önce"
  const d = (Date.now() - new Date(t).getTime()) / 60000; if (!t || !Number.isFinite(d)) return '';
  if (d < 1) return 'şimdi'; if (d < 60) return Math.round(d) + ' dk önce'; if (d < 1440) return Math.round(d / 60) + ' sa önce';
  return Math.round(d / 1440) + ' gün önce';
}
export const tarihYaz = (t, o) => { const d = new Date(t); return Number.isNaN(d.getTime()) ? '' : d.toLocaleString(TR, o); };

// ---- resim önbelleği: yalnız CORS izinli resim çizilir (yoksa tuval kirlenir ve doku yüklenemez)
const resimler = new Map();
export function resimAl(url, gelince) {
  if (!url || !/^(https:|data:image\/|blob:)/.test(url)) return null;
  let r = resimler.get(url);
  if (!r) {
    const im = new Image(); im.crossOrigin = 'anonymous'; im.referrerPolicy = 'no-referrer';
    r = { im, durum: 'bekliyor', d: new Set() }; resimler.set(url, r);
    if (resimler.size > 40) resimler.delete(resimler.keys().next().value);
    const son = d => () => { r.durum = d; for (const f of r.d) f(); r.d.clear(); };
    im.onload = son('tamam'); im.onerror = son('hata'); im.src = url;
  }
  if (r.durum === 'bekliyor' && gelince) r.d.add(gelince);
  return r;
}

const parcala = (() => { try { const s = new Intl.Segmenter('tr', { granularity: 'grapheme' }); return t => Array.from(s.segment(t), x => x.segment); } catch { return t => Array.from(t); } })();

export class Kalem {
  constructor(x, gen) { this.x = x; this.gen = gen; this.sol = 32; this.g = gen - 64; this.sag = gen - 32; this.alanlar = []; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; x.lineCap = 'round'; }
  font(f, px) { this.x.font = yaziTipi(f, px); }
  olc(m, f, px) { this.font(f, px); return this.x.measureText(m).width; }
  // Tek satır; en verilirse önce %82'ye kadar küçülür, yetmezse … ile kısalır.
  yaz(m, x, y, { f = 'dar', px = ORTA, renk = RENK.yazi, hiza = 'left', en = 0, kucul = true } = {}) {
    const c = this.x; m = temiz(m).replace(/\n/g, ' '); this.font(f, px); c.textAlign = hiza; c.fillStyle = renk;
    let w = c.measureText(m).width;
    if (en && w > en) {
      if (kucul) { const k = Math.max(KUCUK, px * Math.max(0.82, en / w)); this.font(f, k); w = c.measureText(m).width; }
      if (w > en) { const h = parcala(m); while (h.length > 1 && c.measureText(h.join('') + '…').width > en) h.pop(); m = h.join('').trimEnd() + '…'; w = c.measureText(m).width; }
    }
    c.fillText(m, x, y); return w;
  }
  satirlar(m, en, f, px) { // kelimeye göre böl; sığmayan kelime harften bölünür, hiçbir harf atılmaz
    this.font(f, px); const c = this.x, cik = [];
    for (const p of String(m).split('\n')) {
      let s = '';
      for (const k of p.split(/( +)/)) {
        if (c.measureText(s + k).width <= en) { s += k; continue; }
        if (k.trim() === '') { continue; }
        if (s.trim()) { cik.push(s.trimEnd()); s = ''; }
        if (c.measureText(k).width <= en) { s = k; continue; }
        for (const h of parcala(k)) { if (c.measureText(s + h).width > en && s) { cik.push(s); s = ''; } s += h; }
      }
      cik.push(s.trimEnd());
    }
    return cik;
  }
  // Paragraf; y üst kenar, dönen değer alt kenar. "• " ile başlayan satırlar asılı girintili.
  paragraf(m, x, y, en, { f = 'ince', px = ANA, renk = RENK.yazi, ara = 1.34, enCok = 0, bosluk = 0.45, hiza = 'left', ham = false } = {}) {
    const c = this.x, h = px * ara; let n = 0;
    for (const p of String(m).split('\n')) {
      if (!p.trim()) { y += h * bosluk; continue; }
      const mad = !ham && /^(•|\d{1,2}[.)])\s+/.exec(p), gir = mad ? (mad[1] === '•' ? px * 0.8 : px * 1.25) : 0;
      let ss = this.satirlar(mad ? p.slice(mad[0].length) : p, en - gir, f, px);
      if (enCok && n + ss.length > enCok) { ss = ss.slice(0, Math.max(0, enCok - n)); if (ss.length) ss[ss.length - 1] += '…'; }
      this.font(f, px); c.fillStyle = renk; c.textAlign = hiza;
      if (mad && ss.length) { if (mad[1] === '•') { c.fillStyle = RENK.amber; c.fillRect(x, y + h * 0.5 - px * 0.06, px * 0.36, px * 0.14); } else { c.fillStyle = RENK.amber; c.fillText(mad[1], x, y + h * 0.5 + px * 0.34); } c.fillStyle = renk; }
      const tx = hiza === 'center' ? x + en / 2 : x + gir;
      for (const s of ss) { c.fillText(s, tx, y + h * 0.5 + px * 0.34); y += h; n++; }
      if (enCok && n >= enCok) break;
    }
    return y;
  }
  cizgi(x1, y1, x2, y2, renk = RENK.cizgi, k = 1.4) { const c = this.x; c.strokeStyle = renk; c.lineWidth = k; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
  yol(x, y, g, h, k = 10) { const c = this.x; c.beginPath(); c.moveTo(x + k, y); c.lineTo(x + g, y); c.lineTo(x + g, y + h - k); c.lineTo(x + g - k, y + h); c.lineTo(x, y + h); c.lineTo(x, y + k); c.closePath(); }
  kutu(x, y, g, h, { dolu, kenar, k = 10, kal = 1.6 } = {}) { const c = this.x; this.yol(x, y, g, h, k); if (dolu) { c.fillStyle = dolu; c.fill(); } if (kenar) { c.strokeStyle = kenar; c.lineWidth = kal; c.stroke(); } }
  etiket(m, x, y, renk = RENK.buz) { return this.yaz(buyuk(m), x, y, { f: 'dar', px: KUCUK + 1, renk }); }
  // İçerikte basılabilir alan (panel bunu uv'den bulur)
  alan(x, y, g, h, is) { this.alanlar.push({ x, y, g, h, is }); }
  dugme(m, x, y, g, h, is, { renk = RENK.buz } = {}) { this.kutu(x, y, g, h, { dolu: RENK.kutu, kenar: renk, k: 9 }); this.yaz(m, x + g / 2, y + h / 2 + 9, { px: 26, renk: RENK.yazi, hiza: 'center', en: g - 14 }); this.alan(x, y, g, h, is); }
  resim(r, x, y, g, h, doldur) { const im = r?.im; if (r?.durum !== 'tamam' || !im.naturalWidth) return false; const o = doldur ? Math.max(g / im.naturalWidth, h / im.naturalHeight) : Math.min(g / im.naturalWidth, h / im.naturalHeight), w = im.naturalWidth * o, v = im.naturalHeight * o; const c = this.x; c.save(); c.beginPath(); c.rect(x, y, g, h); c.clip(); c.drawImage(im, x + (g - w) / 2, y + (h - v) / 2, w, v); c.restore(); return true; }

  // ---- simgeler (çizgi, kendi dilimiz)
  havaSimge(tur, x, y, s) { // merkez x,y; s yarıçap
    const c = this.x; c.save(); c.translate(x, y); c.scale(s / 50, s / 50); c.lineWidth = 4.2; c.strokeStyle = RENK.buz; c.fillStyle = 'rgba(143,233,255,0.16)';
    const gunes = (gx, gy, r, isin) => { c.strokeStyle = RENK.amber; c.fillStyle = 'rgba(255,180,84,0.28)'; c.beginPath(); c.arc(gx, gy, r, 0, 7); c.fill(); c.stroke(); c.beginPath(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, u = i % 2 ? isin * 0.55 : isin; c.moveTo(gx + Math.cos(a) * (r + 7), gy + Math.sin(a) * (r + 7)); c.lineTo(gx + Math.cos(a) * (r + 7 + u), gy + Math.sin(a) * (r + 7 + u)); } c.stroke(); c.strokeStyle = RENK.buz; c.fillStyle = 'rgba(12,40,56,0.95)'; };
    const bulut = (bx, by, k) => { c.save(); c.translate(bx, by); c.scale(k, k); c.beginPath(); c.moveTo(-28, 16); c.arc(-26, 2, 14, Math.PI * 0.6, Math.PI * 1.55); c.arc(-4, -10, 19, Math.PI * 1.12, Math.PI * 1.86); c.arc(24, 2, 14, Math.PI * 1.42, Math.PI * 0.5); c.closePath(); c.fill(); c.stroke(); c.restore(); };
    if (tur === 'sunny') gunes(0, 0, 21, 15);
    else if (tur === 'night') { c.beginPath(); c.arc(0, 0, 30, Math.PI * 0.28, Math.PI * 1.55); c.arc(15, -9, 25, Math.PI * 1.35, Math.PI * 0.42, true); c.closePath(); c.fill(); c.stroke(); }
    else if (tur === 'wind') { for (const [yy, a, r] of [[-14, 18, 9], [3, 32, 11], [20, 10, 8]]) { c.beginPath(); c.moveTo(-40, yy); c.lineTo(a, yy); c.arc(a, yy - r, r, Math.PI / 2, -Math.PI * 0.8, true); c.stroke(); } }
    else if (tur === 'cloudy') { gunes(17, -15, 13, 9); bulut(-3, 9, 1.05); }
    else {
      c.fillStyle = 'rgba(143,233,255,0.16)'; bulut(0, -12, 1.05);
      if (tur === 'rain') { c.strokeStyle = RENK.ana; c.beginPath(); for (const [a, b] of [[-22, 18], [-2, 24], [18, 18]]) { c.moveTo(a + 4, b - 2); c.lineTo(a - 3, b + 16); } c.stroke(); }
      if (tur === 'snow') { c.lineWidth = 3.2; c.strokeStyle = '#fff'; c.beginPath(); for (const [a, b] of [[-22, 24], [0, 34], [22, 24]]) for (let i = 0; i < 3; i++) { const q = i * Math.PI / 3; c.moveTo(a - Math.cos(q) * 7, b - Math.sin(q) * 7); c.lineTo(a + Math.cos(q) * 7, b + Math.sin(q) * 7); } c.stroke(); }
      if (tur === 'storm') { c.strokeStyle = RENK.amber; c.fillStyle = RENK.amber; c.lineWidth = 2; c.beginPath(); c.moveTo(6, 6); c.lineTo(-10, 28); c.lineTo(0, 28); c.lineTo(-6, 46); c.lineTo(14, 20); c.lineTo(3, 20); c.closePath(); c.fill(); }
    }
    c.restore();
  }
  ok(x, y, yukari, renk, s = 9) { const c = this.x, d = yukari ? -1 : 1; c.fillStyle = renk; c.beginPath(); c.moveTo(x - s, y - d * s * 0.6); c.lineTo(x + s, y - d * s * 0.6); c.lineTo(x, y + d * s * 0.9); c.closePath(); c.fill(); }
  isaret(tur, x, y, s, renk) { // onay / çarpı / soru / oynat / duraklat / ses-eksi / ses-artı
    const c = this.x; c.save(); c.translate(x, y); c.strokeStyle = c.fillStyle = renk; c.lineWidth = s * 0.26; c.beginPath();
    if (tur === 'onay') { c.moveTo(-s, 0); c.lineTo(-s * 0.3, s * 0.7); c.lineTo(s, -s * 0.75); c.stroke(); }
    else if (tur === 'carpi') { c.moveTo(-s * 0.7, -s * 0.7); c.lineTo(s * 0.7, s * 0.7); c.moveTo(s * 0.7, -s * 0.7); c.lineTo(-s * 0.7, s * 0.7); c.stroke(); }
    else if (tur === 'oynat') { c.moveTo(-s * 0.6, -s * 0.85); c.lineTo(s * 0.95, 0); c.lineTo(-s * 0.6, s * 0.85); c.closePath(); c.fill(); }
    else if (tur === 'onceki') { c.moveTo(s * 0.8, -s * 0.8); c.lineTo(-s * 0.45, 0); c.lineTo(s * 0.8, s * 0.8); c.closePath(); c.fill(); c.fillRect(-s * 0.8, -s * 0.8, s * 0.3, s * 1.6); }
    else if (tur === 'sonraki') { c.moveTo(-s * 0.8, -s * 0.8); c.lineTo(s * 0.45, 0); c.lineTo(-s * 0.8, s * 0.8); c.closePath(); c.fill(); c.fillRect(s * 0.5, -s * 0.8, s * 0.3, s * 1.6); }
    else if (tur === 'duraklat') { c.fillRect(-s * 0.7, -s * 0.85, s * 0.48, s * 1.7); c.fillRect(s * 0.22, -s * 0.85, s * 0.48, s * 1.7); }
    else if (tur === 'eksi' || tur === 'arti') { c.moveTo(-s * 0.8, 0); c.lineTo(s * 0.8, 0); if (tur === 'arti') { c.moveTo(0, -s * 0.8); c.lineTo(0, s * 0.8); } c.stroke(); }
    else if (tur === 'esit') { c.moveTo(-s * 0.8, 0); c.lineTo(s * 0.8, 0); c.stroke(); }
    c.restore();
  }
}
