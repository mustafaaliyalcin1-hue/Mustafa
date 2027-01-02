// Futbol paneli: sıradaki maç + son sonuç + puan durumu tek panelde. Veri Jarvis sunucusundan (ESPN'in açık verisi). Arma yok: takım renk şeridi ve harf.
// Veri yoksa ya da eskiyse uydurmaz: ne zaman alındığını yazar ve Claude'a web araması yaptırır.
import { RENK, buyuk, sayi } from '../../panel/cizim.js';
const TZ = 'Europe/Istanbul', LIG = { 'tur.1': 'Süper Lig', 'tur.2': '1. Lig', 'uefa.champions': 'Şampiyonlar Ligi', 'uefa.europa': 'Avrupa Ligi', 'uefa.europa.conf': 'Konferans Ligi' };
const RENKLER = [['fenerbah', '#123a7a', '#ffd83d'], ['galatasaray', '#a3122b', '#fdb515'], ['besiktas', '#15181c', '#f2f5f7'], ['trabzon', '#7a1230', '#4aa3df'], ['basaksehir', '#14284f', '#f2762e'], ['samsun', '#c8102e', '#f2f5f7'], ['goztepe', '#e0a800', '#b3202c'], ['kasimpasa', '#1d2f6f', '#f2f5f7'], ['gaziantep', '#b3202c', '#16181c'], ['antalya', '#c8102e', '#f2f5f7'], ['konya', '#0f7a3d', '#f2f5f7'], ['alanya', '#f0781e', '#0f7a3d'], ['rize', '#0f7a4f', '#3a8fd0'], ['kayseri', '#c8102e', '#f2c230'], ['kocaeli', '#0f7a3d', '#16181c'], ['genclerbirligi', '#b3202c', '#16181c'], ['eyup', '#5b2d84', '#f0c020'], ['elazig', '#7a1230', '#f2f5f7']];
const kat = s => String(s || '').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
const renk = ad => { const r = RENKLER.find(([k]) => kat(ad).includes(k)); return r ? [r[1], r[2]] : ['#1c4a60', RENK.buz]; };
const tar = (t, o) => new Date(t).toLocaleString('tr-TR', { timeZone: TZ, ...o });
const gunNo = t => Math.floor(Date.parse(new Date(t).toLocaleDateString('en-CA', { timeZone: TZ }) + 'T00:00:00Z') / 864e5);
export function gunYaz(t, simdi = Date.now()) { const g = gunNo(t) - gunNo(simdi); return g === 0 ? 'bugün' : g === 1 ? 'yarın' : g === -1 ? 'dün' : tar(t, { day: 'numeric', month: 'long', weekday: 'long' }); }
const saatYaz = m => m.saatsiz ? 'saati belli değil' : tar(m.tarih, { hour: '2-digit', minute: '2-digit' });
const bizMi = (t, v) => kat(t.ad).includes(kat(v.anahtar).slice(0, 7)), rakip = (m, v) => bizMi(m.ev, v) ? m.dep : m.ev;
function kalan(t) { const s = (new Date(t) - Date.now()) / 1000; if (s <= 0) return ''; const g = Math.floor(s / 86400), sa = Math.floor(s % 86400 / 3600), dk = Math.floor(s % 3600 / 60); return g > 1 ? `${g} gün sonra` : g ? `${g} gün ${sa} saat sonra` : sa ? `${sa} saat ${dk} dk sonra` : `${Math.max(1, dk)} dakika sonra`; }

// ---- çizim
function forma(k, ad, kisa, x, y, g, h) { // kesik köşeli plaka: iki renk eğik şerit + harf
  const c = k.x, [a, b] = renk(ad); c.save(); k.yol(x, y, g, h, 16); c.clip(); c.fillStyle = a; c.fillRect(x, y, g, h); c.fillStyle = b; for (const s of [0.06, 0.8]) { c.beginPath(); c.moveTo(x + g * s + 16, y); c.lineTo(x + g * s + 30, y); c.lineTo(x + g * s + 14, y + h); c.lineTo(x + g * s, y + h); c.closePath(); c.fill(); } c.restore();
  k.kutu(x, y, g, h, { kenar: 'rgba(234,250,255,0.5)', k: 16, kal: 2 }); const m = buyuk((kisa || ad || '?').slice(0, 3)); c.save(); c.shadowColor = 'rgba(2,9,15,.9)'; c.shadowBlur = 8; k.yaz(m, x + g / 2, y + h / 2 + 17, { f: 'baslik', px: 48, hiza: 'center', en: g - 44, renk: '#fff' }); c.restore();
}
function macYaz(k, v, m, x0, w, y, ne) { // etiket + iki plaka + ortada skor ya da saat
  const ox = x0 + w / 2, canli = ne === 'canli', P = 112, H = 82, lx = x0 + 4, rx = x0 + w - 4 - P, orta = w - 2 * P - 36;
  k.yaz({ canli: 'Şu an oynanıyor', sirada: 'Sıradaki maç', son: 'Son maç' }[ne], x0, y + 30, { px: 31, renk: RENK.amber }); k.yaz(LIG[m.lig] || '', x0 + w, y + 30, { px: 25, renk: RENK.soluk, hiza: 'right', en: w - 210 }); y += 46;
  forma(k, m.ev.ad, m.ev.kisa, lx, y, P, H); forma(k, m.dep.ad, m.dep.kisa, rx, y, P, H);
  if (ne === 'sirada') { k.yaz(m.saatsiz ? 'Saat belli değil' : saatYaz(m), ox, y + (m.saatsiz ? 50 : 62), { f: m.saatsiz ? 'dar' : 'baslik', px: m.saatsiz ? 30 : 72, hiza: 'center', en: orta }); }
  else k.yaz(`${m.ev.gol ?? '–'} – ${m.dep.gol ?? '–'}`, ox, y + 64, { f: 'baslik', px: 78, hiza: 'center', en: orta });
  for (const [t, x, h] of [[m.ev, lx, 'left'], [m.dep, rx + P, 'right']]) k.yaz(t.ad, x, y + H + 34, { px: 31, hiza: h, en: w / 2 - 14, renk: bizMi(t, v) ? RENK.yazi : RENK.soluk });
  const gun = gunYaz(m.tarih), alt = canli ? `Dakika ${String(m.ayrinti || '').replace(/[^\d+]/g, '') || '–'}` : [buyuk(gun[0]) + gun.slice(1), ne === 'sirada' ? kalan(m.tarih) : sonucYaz(m, v)].filter(Boolean).join(' · ');
  k.yaz(alt, ox, y + H + 72, { px: 28, renk: canli ? RENK.amber : RENK.buz, hiza: 'center', en: w }); return y + H + 88;
}
const durum = (m, v) => { const b = bizMi(m.ev, v) ? [m.ev.gol, m.dep.gol] : [m.dep.gol, m.ev.gol]; return Math.sign(b[0] - b[1]); }, sonucYaz = (m, v) => ['Yenilgi', 'Berabere', 'Galibiyet'][durum(m, v) + 1];
const tanim = { gen: 1000, enCok: 640, baslik: v => v.takim || 'Futbol',
  ciz(k, v) {
    let y = 8; if (v.yukle) { k.yaz('Maç verisi alınıyor', k.gen / 2, 70, { px: 34, renk: RENK.soluk, hiza: 'center' }); return 110; }
    if (v.hata) return k.paragraf(v.hata, k.sol, 16, k.g, { px: 36 }) + 16;
    const [a, b] = renk(v.takim), c = k.x; c.fillStyle = a; c.fillRect(0, 0, k.gen, 7); c.fillStyle = b; c.fillRect(0, 7, k.gen, 5); y = 20; // takımın renk şeridi
    const L = [v.canli && ['canli', v.canli], v.sirada && ['sirada', v.sirada], v.son && ['son', v.son]].filter(Boolean).slice(0, 2), w = (k.g - 56) / 2; let alt = y;
    L.forEach(([ne, m], i) => { alt = Math.max(alt, macYaz(k, v, m, k.sol + i * (w + 56), w, y, ne)); }); if (L.length > 1) k.cizgi(k.gen / 2, y + 8, k.gen / 2, alt - 10);
    if (!v.canli && !v.sirada) { k.paragraf('Sıradaki maç kaynakta görünmüyor.', L.length ? k.sol + w + 56 : k.sol, y + 40, L.length ? w : k.g, { px: 31, renk: RENK.soluk }); alt = Math.max(alt, y + 130); } y = alt + 2;
    const p = v.puan || []; if (p.length) {
      const biz = p.findIndex(t => bizMi(t, v)), goster = v.tumu ? p : p.filter((_, i) => biz < 3 ? i < 4 : !i || Math.abs(i - biz) <= 1), S = [k.sag - 290, k.sag - 160, k.sag - 14];
      k.cizgi(k.sol, y, k.sag, y); k.yaz('Puan durumu', k.sol, y + 34, { px: 30, renk: RENK.amber }); ['O', 'Av', 'P'].forEach((m, i) => k.yaz(m, S[i], y + 34, { px: 25, renk: RENK.soluk, hiza: 'right' })); y += 44; let once = 0;
      for (const t of goster) { const o = bizMi(t, v); if (once && t.sira > once + 1) { k.cizgi(k.sol + 50, y + 3, k.sol + 110, y + 3, RENK.cizgi, 2); y += 8; } once = t.sira; if (o) k.kutu(k.sol - 10, y, k.g + 20, 44, { dolu: 'rgba(255,180,84,0.18)', k: 8 }); const [ra, rb] = renk(t.ad); c.fillStyle = ra; c.fillRect(k.sol + 46, y + 8, 7, 28); c.fillStyle = rb; c.fillRect(k.sol + 53, y + 8, 7, 28);
        k.yaz(String(t.sira), k.sol + 32, y + 32, { px: 28, renk: RENK.soluk, hiza: 'right' }); k.yaz(t.ad, k.sol + 74, y + 32, { px: 31, renk: o ? RENK.amber : RENK.yazi, en: 480 }); k.yaz(sayi(t.oynadi), S[0], y + 32, { px: 28, renk: RENK.soluk, hiza: 'right' }); k.yaz((t.av > 0 ? '+' : '') + sayi(t.av), S[1], y + 32, { px: 28, renk: RENK.soluk, hiza: 'right' }); k.yaz(sayi(t.puan), S[2], y + 32, { f: 'baslik', px: 32, renk: o ? RENK.amber : RENK.yazi, hiza: 'right' }); y += 46; }
    } else y = k.paragraf('Puan durumu kaynaktan gelmedi.', k.sol, y + 4, k.g, { px: 28, renk: RENK.soluk });
    k.yaz(`${v.kaynak || 'Kaynak'} verisi, ${gunYaz(v.alindi)} ${tar(v.alindi, { hour: '2-digit', minute: '2-digit' })}’de alındı · saatler Türkiye saati`, k.sol, y + 28, { px: 23, renk: RENK.soluk, en: k.g }); return y + 42;
  },
  dugmeler: v => v.yukle ? [] : [{ ad: 'yenile', yazi: 'Yenile', is: () => v.P_?.yenile() }, ...((v.puan || []).length > 4 ? [{ ad: 'tumu', yazi: v.tumu ? 'Kısa liste' : 'Bütün tablo', is: () => v.P_?.tumu() }] : [])] };

// ---- söz
export function sozYaz(v, ne) {
  const t = v.takim, c = v.canli, n = v.sirada, s = v.son, b = m => `${Math.max(m.ev.gol, m.dep.gol)}-${Math.min(m.ev.gol, m.dep.gol)}`;
  const canli = c && `${t} şu an sahada: ${c.ev.ad} ${c.ev.gol ?? 0}, ${c.dep.ad} ${c.dep.gol ?? 0}.`, sirada = n && `${t} ${gunYaz(n.tarih)}${n.saatsiz ? '' : ` saat ${saatYaz(n)}`} ${rakip(n, v).ad} ile ${bizMi(n.ev, v) ? 'evinde' : 'deplasmanda'} oynuyor.${n.saatsiz ? ' Saati henüz belli değil.' : ''}`;
  const son = s && `${t} son maçında, ${gunYaz(s.tarih)}, ${rakip(s, v).ad} ile ${bizMi(s.ev, v) ? 'evinde' : 'deplasmanda'} oynadı: ${['maalesef ' + b(s) + ' kaybetti', `${b(s)} berabere kaldı`, `${b(s)} kazandı`][durum(s, v) + 1]}.`;
  if (ne === 'puan') { const p = v.puan || [], i = p.findIndex(x => bizMi(x, v)); if (!p.length) return 'Puan durumu şu an kaynaktan gelmedi Mali.'; if (i < 0) return `Lider ${p[0].ad}, ${p[0].puan} puanla.`; if (!i) return `${t} ${p[0].puan} puanla lider.${p[1] ? ` ${p[1].ad} ${p[1].puan} puanda.` : ''}`; return `${t} ${p[i].puan} puanla ${p[i].sira}. sırada. Lider ${p[0].ad}, ${p[0].puan} puanda.`; }
  if (ne === 'canli') return canli || `Şu an oynanan ${t} maçı yok. ${sirada || son || ''}`.trim();
  if (canli) return canli; if (ne === 'sirada') return sirada || ''; if (ne === 'son') return son || ''; return sirada || son || '';
}

export default function kur(J, O) {
  J.panel.turEkle('futbol', tanim); const ID = 'futbol'; let v = null, no = 0, sonCek = 0, kirli = 0, soz = '';
  const acikMi = () => J.panel.acikMi(ID), ver = x => { v = { ...x, P_: { yenile: () => getir(soz, null), tumu: () => { ver({ ...v, tumu: !v.tumu }); J.panel.guncelle({ id: ID, veri: v }); } } }; return v; };
  const SORU = { sirada: 'sıradaki maçı ne zaman ve kiminle', son: 'son maçı kaç kaç bitti', puan: 'ligde kaçıncı, puan durumu nasıl', canli: 'maçı şu an kaç kaç', hepsi: 'son maçı ve sıradaki maçı' };
  function webde(takim, ne) { // var olan yol: Claude internette arar ("internetten araştır" sözü bu özelliğe geri gelmez)
    if (!J.durum.kopru) return 'Maç verisine ulaşamadım Mali. Bilgisayarın da kapalı görünüyor; açınca internetten bakarım.';
    O.bildir('Maç kaynağında yok, internetten bakıyorum', 'bilgi', 5); J.bus.emit('sor', { metin: `${takim} ${SORU[ne] || SORU.hepsi}? İnternetten araştır.` }); return ''; }
  async function getir(s, ne) {
    const ben = ++no; soz = s; if (!acikMi()) J.panel.ac({ id: ID, tur: 'futbol', baslik: 'Futbol', veri: { yukle: true } }); if (ne) J.durumAyarla('dusunuyor'); let r = null, kod = 0;
    try { const k = new AbortController(), z = setTimeout(() => k.abort(), 30000); const c = await J.beyin.istek('/api/vr/futbol', { method: 'POST', body: { soz: s }, signal: k.signal }); clearTimeout(z); kod = c.status; if (c.ok) r = await c.json(); } catch { /* ağ */ }
    if (ben !== no) return ''; sonCek = J.zaman; if (ne && J.durum.jarvis === 'dusunuyor') J.durumAyarla('bos');
    if (kod === 401) { J.panel.kapa(ID); return 'Önce bu sayfayı hesabına bağlaman gerekiyor Mali.'; }
    if (!r || r.bulunamadi) { if (!ne) { O.bildir('Maç verisi yenilenemedi', 'uyari'); return ''; } J.panel.kapa(ID); return webde(takimAdi(s), ne); }
    if (!acikMi() && !ne) return ''; J.panel.ac({ id: ID, tur: 'futbol', baslik: r.takim, sessiz: !ne, veri: ver({ ...r, tumu: ne === 'puan' ? false : v?.tumu }) }); if (!ne) return '';
    const m = sozYaz(v, ne); return r.eski || !m ? webde(r.takim, ne) || '' : m; // kaynakta güncel maç yok: panelde tarihiyle durur, cevabı internetten gelir
  }
  const takimAdi = s => { const m = String(s).match(/([\p{L}]+(?:spor|bahçe|saray|taş|gücü|şehir|tepe))/iu); return m && !/^(futbol|spor)$/i.test(m[1]) ? m[1] : 'Fenerbahçe'; };
  return { acik: acikMi,
    async yap(is) { if (is.is === 'kapat') { J.panel.kapa(ID); return { soz: '' }; } const m = await getir(is.soz || '', is.ne); return { soz: m }; },
    tick() { if (!v || J.zaman - kirli < 20) return; kirli = J.zaman; if (!acikMi()) return; if (v.canli && J.zaman - sonCek > 60) getir(soz, null); else J.panel.guncelle({ id: ID, veri: {} }); }, // geri sayım ve canlı skor taze kalsın
    _v: () => v };
}
