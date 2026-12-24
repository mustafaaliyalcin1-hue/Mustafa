// AYÇEKEN · çevrim içi oyun: arkadaşlar aynı odada, aynı körfezde. Bağlantı oda.js, arkadaş görüntüsü dost.js, ekranlar arayuz-oda.js.
// Ortak olanlar: gelgit (son çeviren geçerli), aynalar, çanlar, ay kırıkları, Kör Fener'in sonu (yalnızca artar, birleşimi alınır), düşmanlar ve dövüş (cevrim-dusman.js, boss.js).
// Kişisel olanlar: can, inci, küp, yükseltme, fener taşı, görev konuşmaları. Tek kişilik kayda hiç dokunulmaz; odanın ayrı kaydı vardır ('oda:<KOD>').
// Ağdan gelen her alan denetlenir: bozuk ya da kötü niyetli paket oyunu bozamaz. Kişiler arasında serbest yazı yoktur, yalnızca hazır ad ve işaretler gider.
import { baglan, kodUret, kodDuzelt, kodTam, HARF } from './oda.js';
import { dostKur, HAL, AY_HAL } from './dost.js';
import { PELERIN } from './karakter-pelerin.js';
import { BASLANGIC, BOLGE, CANLI, SU } from './veri.js';
import { ac, depo, paketle, temizle } from './kayit.js';
import { dusmanAg } from './cevrim-dusman.js';

export const AD = ['Martı', 'Yunus', 'Kerevit', 'Denizatı', 'Vatoz', 'Kalamar', 'Palamut', 'Lüfer', 'Levrek', 'Kefal', 'Ahtapot', 'Fok', 'Karabatak', 'Yengeç', 'Pelikan', 'Istakoz'];
export const ISARET = [{ ad: 'Buraya gel', ikon: 'bayrak' }, { ad: 'Denizi kabart', ikon: 'kabar' }, { ad: 'Denizi çek', ikon: 'cek' }, { ad: 'Bekle', ikon: 'el' }, { ad: 'Yardım et', ikon: 'uyari' }, { ad: 'Harika', ikon: 'ay' }];
export const ENCOK = 6;                                                        // odadaki en çok oyuncu
const MOD = ['oyun', 'duraklat', 'diyalog', 'olum', 'final'], UZAK = 45, OLAY_SURE = 1300, TAZE = 2600, ODA_ENCOK = 6;
const sayi = (v, a, b) => typeof v === 'number' && v >= a && v <= b, tam = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, y2 = v => Math.round(v * 100) / 100, sar = a => Math.atan2(Math.sin(a), Math.cos(a));
const oku = (ad, y) => { try { return JSON.parse(depo.al(ad)) ?? y; } catch { return y; } };

export function kur(G) {
  const dostlar = new Map(), olaylar = [], sonP = []; let oda = null, durum = 'kapali', kod = '', olayNo = 0, gel = [0, '', 0], dunyaT = 0, hatVar = 0, kopuk = 0, denemeNo = 0, gelen = null, sonIsaret = -9, kopukSoy = 0;
  const kimlik = (() => { const k = oku('kimlik', {}); return { ad: tam(k?.ad, 0, AD.length - 1) ? k.ad : Math.random() * AD.length | 0, renk: tam(k?.renk, 0, PELERIN.length - 1) ? k.renk : Math.random() * PELERIN.length | 0 }; })();
  const bildir = (y, alt, tur = 'dost', sure) => G.arayuz?.bildir?.(y, { alt, tur, sure }), simdi = () => performance.now();
  const kimAd = id => id === C.ben ? AD[C.ad] : AD[dostlar.get(id)?.ad] || 'Arkadaşın', uzaklik = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  const C = {
    acik: false, get durum() { return durum; }, get kod() { return kod; }, get ben() { return oda?.ben || ''; }, get hat() { return hatVar; }, get kopuk() { return C.acik && !hatVar; }, get gecikme() { return oda?.gecikme ?? 0; },
    ad: kimlik.ad, renk: kimlik.renk, dostlar, AD, ISARET, PELERIN, ENCOK, kodUret, kodDuzelt, kodTam, HARF, oyuncular: [], isaretim: null, dusman: null,
    kimAd, get sayi() { return dostlar.size + 1; },
    // Ad ve pelerin seçimi: odada başkasının kullandığı seçilemez. → kabul edildi mi
    adSec(n) { if (!tam(n, 0, AD.length - 1) || [...dostlar.values()].some(d => d.ad === n)) return false; C.ad = kimlik.ad = n; kimlikYaz(); return true; },
    renkSec(n) { if (!tam(n, 0, PELERIN.length - 1) || [...dostlar.values()].some(d => d.renk === n)) return false; C.renk = kimlik.renk = n; kimlikYaz(); if (C.acik) G.karakter.pelerin?.boya(n); return true; },
    // Kayıtlı odalar, yeniden eskiye: [{ kod, t }]
    odalar: () => { const l = oku('odalar', []); return Array.isArray(l) ? l.filter(o => o && kodTam(o.kod) && depo.al('oda:' + o.kod)).slice(0, ODA_ENCOK) : []; },
    odaOzet(k) { const y = ac(depo.al('oda:' + k) || ''); return y && { can: Object.keys(y.durum.canlar).length, kirik: Object.keys(y.durum.kiriklar).length, sure: y.durum.sure, bitti: y.durum.bossBitti }; },
    odaSil(k) { depo.sil('oda:' + k); depo.koy('odalar', JSON.stringify(C.odalar().filter(o => o.kod !== k))); },

    // Odaya gir (yoksa kurulur). secim: 'yeni' | 'kayit' (yalnızca oda boşken geçerli) | 'katil' (oda boşsa ve burada kaydı yoksa birisi gelene kadar hatta bekler, 'odaBos' olayı) | 'geri' (kayıtlı odaya dönüş).
    // Hata mesajları kullanıcıya gösterilecek Türkçe metindir ('iptal' dışında).
    async gir(k, secim = 'yeni') {
      k = kodDuzelt(k); if (!kodTam(k)) throw new Error('Kod beş harf ya da rakam olmalı.'); if (durum !== 'kapali') C.cik(true); const no = ++denemeNo, vaz = () => no !== denemeNo;
      durum = 'baglaniyor'; kod = k; gelen = { dunya: [], kisi: new Map() }; gel = [0, '', 0]; olaylar.length = 0; sonP.length = 0; let o;
      try { o = await baglan(k, geri); } catch { if (!vaz()) sifirla(); throw new Error('Sunuculara ulaşılamadı. İnternetini denetleyip yeniden dene; okul ya da iş yeri ağları bu bağlantıyı engelleyebilir.'); }
      if (vaz()) { o.ayril(); throw new Error('iptal'); } oda = o; hatVar = o.hatlar; durum = 'bekliyor'; o.iste();
      // Odadakilerin dünyası gelene kadar bekle (kimse yoksa oda yeni demektir)
      const dunyaBekle = () => new Promise(bitti => { const bas = simdi(), s = setInterval(() => { const g = simdi() - bas, d = gelen?.dunya.length; if (vaz() || d && g > 500 || g > (gelen?.kisi.size ? 5000 : 2600)) { clearInterval(s); bitti(); } }, 60); }); await dunyaBekle();
      // Davetle gelen kimseyi bulamadı: çağıran belki bağlantıyı yollamak için başka uygulamada, oyunu uykuda. Dönene kadar bekle.
      if (secim === 'katil' && !vaz() && !gelen.kisi.size && !depo.al('oda:' + k)) { G.yay('odaBos', { kod: k }); while (!vaz() && !gelen.kisi.size) await new Promise(r => setTimeout(r, 200)); if (!vaz()) await dunyaBekle(); }
      if (vaz()) { o.ayril(); throw new Error('iptal'); }
      if (gelen.kisi.size >= ENCOK) { o.ayril(); sifirla(); throw new Error(`Bu oda dolu (${ENCOK} kişi). Yeni bir oda kurabilirsin.`); }
      basla(secim); return C;
    },
    vazgec() { if (durum === 'baglaniyor' || durum === 'bekliyor') { denemeNo++; oda?.ayril(); sifirla(); } },
    // Odadan ayrıl. sessiz: menüye dönmeden (yeni odaya geçerken)
    cik(sessiz) {
      if (durum === 'kapali') return; const acikti = C.acik; denemeNo++; if (acikti) G.kayit.yaz?.(true); oda?.ayril(); C.acik = false; for (const id of [...dostlar.keys()]) dostSil(id); C.dusman?.kapat(); G.boss?.agBirak?.(); G.kayit.yuva?.(null); G.karakter.pelerin?.boya(0); sifirla(); G.yay('odaKapandi'); if (!sessiz && acikti && G.mod !== 'menu') G.modAyarla('menu');
    },
    olay(tur, ...a) { if (!C.acik) return; olaylar.push({ t: simdi(), v: [++olayNo, tur, ...a] }); if (olaylar.length > 60) olaylar.shift(); oda.iste(); },
    iste() { oda?.iste(); },
    isaretVer(n) { if (!C.acik || !ISARET[n] || G.t - sonIsaret < .7) return false; sonIsaret = G.t; const p = G.oyuncu.pos; C.olay('s', n, y2(p.x), y2(p.y), y2(p.z)); C.isaretim = { n, t: G.t }; G.yay('dostIsaret', { id: C.ben, n, ben: true }); return true; },
    // Arkadaşın son sağlam yerine ışınlan
    yaninaGit(id) { const d = dostlar.get(id), y = d?.iyi; if (!y || G.mod === 'olum') return false; const k = G.nesne.duzYer?.({ x: y.x, y: y.y, z: y.z, yon: y.yon }, 1.4) || y; G.grafik?.flas?.(0x0a1a30, 1, .5); G.oyuncu.isinla(k.x, k.z, Math.atan2(y.x - k.x, y.z - k.z) || y.yon, k.y); if (G.oyuncu.dokunulmaz < 1.2) G.oyuncu.dokunulmaz = 1.2; oda.iste(); return true; },
    // Doğulacak fener taşı su altında kaldıysa kuru bir yer öner (gelgit herkesin; dirilen kişi için değişmez)
    kuruYer(yer) { if (!C.acik || G.gelgit.hedef - yer.y < .6) return yer; let en = null, ed = 1e9; const bak = y => { if (!y || y.y < Math.max(G.gelgit.hedef, G.gelgit.seviye) - .3) return; const d = uzaklik(y, yer); if (d < ed) { ed = d; en = y; } }; for (const d of dostlar.values()) bak(d.iyi); for (const id in G.durum.gorev.fener || {}) bak(G.nesne.kontrolYeri(id)); bak({ ...BASLANGIC, y: G.fizik.zemin(BASLANGIC.x, BASLANGIC.z, 9).y }); return en || yer; },
    // Yakındaki başka bir etkin oyuncu var mı (nokta çevresinde r metre)
    baskaVar(x, z, r, etkin = true) { for (const o of C.oyuncular) if (o.id !== C.ben && (!etkin || o.etkin) && Math.hypot(o.pos.x - x, o.pos.z - z) < r) return true; return false; },
    guncelle,
  };
  const kimlikYaz = () => { depo.koy('kimlik', JSON.stringify(kimlik)); sonP.length = 0; oda?.iste(); G.yay('odaDegisti'); };
  function sifirla() { oda = null; durum = 'kapali'; kod = ''; gelen = null; hatVar = 0; kopuk = 0; olaylar.length = 0; C.acik = false; C.oyuncular = []; C.isaretim = null; }

  /* ===== odaya giriş ===== */
  const yeniMi = (a, b) => a[0] > b[0] || a[0] === b[0] && a[1] > b[1];
  function basla(secim) {
    const D0 = gelen.dunya, k = gelen, eskiYuva = ac(depo.al('oda:' + kod) || '')?.durum; let d = eskiYuva || (!k.kisi.size && secim === 'kayit' ? G.kayit.yukle() : null) || G.yeniDurum();
    for (const w of D0) { for (const a of w.a) d.aynalar[a] = 1; for (const c of w.c) d.canlar[c] = 1; for (const q of w.k) d.kiriklar[q] = 1; if (w.s) { d.bossBitti = true; d.gorev = { ...d.gorev, final: 1 }; } }
    d = temizle(d); d.canMax = Math.max(d.canMax, 5 + Math.floor(Object.keys(d.kiriklar).length / 3) + d.yukseltme.can); d.can = d.canMax;
    // Ad ve renk çakışmasın: sonradan gelen boş olanı alır
    const dolu = al => new Set([...k.kisi.values()].filter(Boolean).map(p => p[al])), bos = (n, boy, s) => { for (let i = 0; i < boy; i++) if (!s.has((n + i) % boy)) return (n + i) % boy; return n; }; C.ad = bos(kimlik.ad, AD.length, dolu(0)); C.renk = bos(kimlik.renk, PELERIN.length, dolu(1));
    G.kayit.yuva?.('oda:' + kod); C.acik = true; durum = 'acik'; G.basla(d); G.karakter.pelerin?.boya(C.renk);
    if (gel[0]) { G.gelgit.ani(gel[2]); G.yay('gelgit', { kademe: gel[2], eski: 0, ani: true, sessiz: true }); } C.dusman = dusmanAg(G, C).ac(); for (const w of D0) C.dusman.oluler(w.o); G.boss?.agAc?.(C);
    const l = C.odalar().filter(o => o.kod !== kod); l.unshift({ kod, t: Date.now() }); for (const o of l.splice(ODA_ENCOK - 1)) depo.sil('oda:' + o.kod); depo.koy('odalar', JSON.stringify(l)); if (!depo.al('oda:' + kod)) depo.koy('oda:' + kod, paketle(d));
    oyuncuListe(); const kisiler = [...k.kisi]; gelen = null; for (const [id, p] of kisiler) if (p) kisi(id, p, true);
    // Bir arkadaşın yanında başla (başlangıç noktasına yakınsa gerek yok)
    let en = null, ed = 1e9; for (const f of dostlar.values()) if (f.iyi) { const u = uzaklik(f.iyi, G.oyuncu.pos); if (u < ed) { ed = u; en = f; } } if (en && ed > 14) C.yaninaGit(en.id); else if (gel[0]) { const p = G.oyuncu.pos, y = C.kuruYer({ x: p.x, y: p.y, z: p.z }); G.oyuncu.isinla(y.x, y.z, y.yon ?? G.oyuncu.yon, y.y); }
    sonP.length = 0; dunyaT = simdi() + OLAY_SURE; oda.iste(); G.yay('odaAcildi', { kod, kisi: dostlar.size });
    if (dostlar.size) setTimeout(() => { if (C.acik && dostlar.size) bildir('Odaya katıldın', [...dostlar.keys()].map(kimAd).join(', ') + ' burada. {isaret} ile işaret ver.', 'dost', 6); }, 1200);
  }

  /* ===== gönderme ===== */
  function kisiPaketi() {
    const o = G.oyuncu, a = o.anim, M = G.ay, D = G.durum, p = o.pos, m = MOD.indexOf(G.mod), q = M.pos || p, ay = AY_HAL.indexOf(M.durumAdi);
    const bit = (o.yerde ? 1 : 0) | (o.suda ? 2 : 0) | (o.kayiyor ? 4 : 0) | (o.tirmaniyor ? 8 : 0) | (o.hasarT > .05 && o.hasarT < 9 ? 16 : 0) | (M.kilitli ? 32 : 0) | (M.dolunayda ? 64 : 0);
    return [C.ad, C.renk, bit, y2(p.x), y2(p.y), y2(p.z), y2(sar(o.yon)), Math.max(0, HAL.indexOf(a.hal)), y2(Math.min(999, a.t)), y2(a.hiz || 0), y2(sar(a.yon || 0)), y2(o.vel.y), y2(D.can), D.canMax, m < 0 ? 1 : m, Math.max(0, ay), y2(q.x), y2(q.y), y2(q.z), Math.round(simdi())];
  }
  const dunya = () => { const D = G.durum; return { a: Object.keys(D.aynalar).filter(k => D.aynalar[k]), c: Object.keys(D.canlar).filter(k => D.canlar[k]), k: Object.keys(D.kiriklar), s: D.bossBitti ? 1 : 0, o: C.dusman?.oluListe() || [] }; };
  const geri = {
    paket(nabiz) {
      if (!C.acik) return durum === 'bekliyor' || durum === 'baglaniyor' ? { y: 1 } : null; const t = simdi(), o = { p: kisiPaketi(), g: gel }; sonP.splice(0, sonP.length, ...o.p);
      while (olaylar.length && t - olaylar[0].t > OLAY_SURE) olaylar.shift(); if (olaylar.length) o.e = olaylar.map(x => x.v); if (nabiz || t < dunyaT) o.w = dunya();
      if (dostlar.size && !document.hidden) { const d = C.dusman?.paket(nabiz); if (d) o.d = d; const b = G.boss?.agPaket?.(nabiz); if (b) o.b = b; } return o;
    },
    mesaj(id, m, ilk) {
      const p = kisiCoz(m.p), w = dunyaCoz(m.w), g = gelgitCoz(m.g); if (durum !== 'acik') { if (!gelen) return; if (p || !gelen.kisi.has(id)) gelen.kisi.set(id, p); if (w) gelen.dunya.push(w); if (g && yeniMi(g, gel)) gel = g; return; }
      if (m.y === 1) { dunyaT = simdi() + OLAY_SURE; return; } if (p) kisi(id, p, ilk); const d = dostlar.get(id); if (!d) return;
      if (g && yeniMi(g, gel)) gelgitAl(d, g);
      if (Array.isArray(m.e)) { const son = m.e.reduce((n, e) => Array.isArray(e) && tam(e[0], 1, 1e9) ? Math.max(n, e[0]) : n, d.olayNo); if (!d.ilkPaket) for (const e of m.e.slice(0, 60)) if (Array.isArray(e) && tam(e[0], d.olayNo + 1, 1e9)) olayAl(d, e); d.olayNo = son; } d.ilkPaket = false;
      if (w) birlestir(d, w); if (Array.isArray(m.d)) C.dusman?.al(d, m.d); if (Array.isArray(m.b)) G.boss?.agAl?.(d, m.b);
    },
    gitti(id, bilerek) { const d = dostlar.get(id); if (gelen) gelen.kisi.delete(id); if (!d) return; bildir(`${kimAd(id)} ${bilerek ? 'ayrıldı' : 'bağlantıyı yitirdi'}`, '', 'dost', 3.5); dostSil(id); },
    bag(n) { hatVar = n; if (durum !== 'acik') return; if (!n && !kopuk) kopuk = simdi(); else if (n && kopuk) { if (simdi() - kopuk > 4000) bildir('Bağlantı geri geldi', '', 'dost', 3); kopuk = 0; dunyaT = simdi() + OLAY_SURE; } G.yay('odaDegisti'); },
  };

  /* ===== alma: denetleme ===== */
  function kisiCoz(p) {
    if (!Array.isArray(p) || p.length < 20 || p.slice(0, 20).some(v => typeof v !== 'number' || !Number.isFinite(v))) return null;
    const S = 320; if (!tam(p[0], 0, AD.length - 1) || !tam(p[1], 0, PELERIN.length - 1) || !tam(p[2], 0, 255) || !sayi(p[3], -S, S) || !sayi(p[4], -80, 200) || !sayi(p[5], -S, S) || !tam(p[7], 0, HAL.length - 1) || !sayi(p[9], 0, 60) || !sayi(p[11], -80, 80) || !sayi(p[12], 0, 60) || !tam(p[13], 1, 60) || !tam(p[14], 0, MOD.length - 1) || !tam(p[15], 0, AY_HAL.length - 1) || !sayi(p[16], -S, S) || !sayi(p[17], -90, 220) || !sayi(p[18], -S, S)) return null; return p;
  }
  const kimlikler = v => Array.isArray(v) ? v.slice(0, 200).filter(s => typeof s === 'string' && s.length < 40) : [];
  function dunyaCoz(w) { if (!w || typeof w !== 'object') return null; const L = G.nesne.liste, A = new Set(L.aynalar.map(a => a.id)), K = new Set(G.esya._.kiriklar.map(k => k.id)); return { a: kimlikler(w.a).filter(i => A.has(i)), c: kimlikler(w.c).filter(i => CANLI.includes(i)), k: kimlikler(w.k).filter(i => K.has(i)), s: w.s === 1, o: Array.isArray(w.o) ? w.o.filter(n => tam(n, 0, 5000)).slice(0, 300) : [] }; }
  const gelgitCoz = g => Array.isArray(g) && tam(g[0], 0, 1e9) && typeof g[1] === 'string' && g[1].length <= 8 && tam(g[2], -1, 1) ? [g[0], g[1], g[2]] : null;

  /* ===== alma: kişiler ===== */
  function kisi(id, p, ilk) {
    let d = dostlar.get(id); const yeni = !d; if (yeni) { if (dostlar.size > 10) return; d = { id, ad: p[0], renk: p[1], olayNo: 0, ilkPaket: true, dost: null, isaret: null, iyi: null, kay: null, gec: .16, p, t: 0 }; dostlar.set(id, d); }
    if (d.ad !== p[0] || d.renk !== p[1]) { d.ad = p[0]; d.renk = p[1]; d.dost?.boya(p[1]); G.yay('odaDegisti'); }
    d.p = p; d.t = simdi(); d.can = p[12]; d.canMax = p[13]; d.mod = MOD[p[14]]; d.etkin = d.mod === 'oyun' && d.can > 0; d.yer = { x: p[3], y: p[4], z: p[5], yon: p[6] }; const hal = HAL[p[7]];
    // gönderenin saati: en hızlı gelen paket belirler, gecikme payı titremeye göre büyür (düşman ve boss akışı bunu kullanır)
    const f0 = simdi() - p[19]; if (d.kay === null || Math.abs(f0 - d.kay) > 4000) d.kay = f0; else { const f = f0 - d.kay; if (f < 0) d.kay = f0; else d.kay += f * .01; const h = Math.min(.34, Math.max(.13, f / 1000 + .11)); d.gec += (h - d.gec) * (h > d.gec ? .3 : .02); }
    if (p[2] & 1 && !(p[2] & 14) && hal !== 'ol' && p[4] > G.gelgit.hedef - .3) d.iyi = { ...d.yer };
    d.dost ||= dostYap(d); const T = p[19]; if (d.dost && !(d.sonT > T && d.sonT - T < 4000)) { d.sonT = T; d.dost.al({ T, x: p[3], y: p[4], z: p[5], yon: p[6], hal, at: p[8], hiz: p[9], ay: p[10], vy: p[11], yerde: !!(p[2] & 1), suda: !!(p[2] & 2), kayiyor: !!(p[2] & 4), tir: !!(p[2] & 8), hasar: !!(p[2] & 16), kilitli: !!(p[2] & 32), dolu: !!(p[2] & 64), can: p[12], ayHal: AY_HAL[p[15]], ax: p[16], ay_: p[17], az: p[18] }); }
    // Aynı ad ya da renk: kimliği büyük olan değişir
    if (C.ben > id && (d.ad === C.ad || d.renk === C.renk)) { const l = [...dostlar.values()]; const bos = (n, boy, al) => { for (let i = 1; i < boy; i++) if (!l.some(x => x[al] === (n + i) % boy)) return (n + i) % boy; return n; }; if (d.ad === C.ad) C.ad = bos(C.ad, AD.length, 'ad'); if (d.renk === C.renk) { C.renk = bos(C.renk, PELERIN.length, 'renk'); G.karakter.pelerin?.boya(C.renk); } sonP.length = 0; oda?.iste(); }
    if (yeni) { dunyaT = simdi() + OLAY_SURE; oyuncuListe(); if (durum === 'acik' && !gelen) { bildir(`${kimAd(id)} geldi`, BOLGE[G.bolgeBul(p[3], p[5])]?.ad ? `Şu an ${BOLGE[G.bolgeBul(p[3], p[5])].ad}` : '', 'dost', 4); G.ses?.cal?.('bildirim'); } G.yay('odaDegisti'); }
  }
  const dostYap = d => { try { return dostKur(G, d.renk); } catch (e) { console.error('[cevrim] dost', e); return null; } };
  function dostSil(id) { const d = dostlar.get(id); if (!d) return; dostlar.delete(id); try { d.dost?.sil(); } catch (e) { console.error('[cevrim] dost sil', e); } C.dusman?.ayrildi(id); G.boss?.agAyrildi?.(id); oyuncuListe(); G.yay('odaDegisti'); }
  function oyuncuListe() { const l = [{ id: C.ben, pos: G.oyuncu.pos, vel: G.oyuncu.vel, etkin: true, suda: false, ben: true }]; for (const d of dostlar.values()) l.push(d.oy ||= { id: d.id, pos: d.dost?.o.pos || d.yer, vel: d.dost?.o.vel || { x: 0, y: 0, z: 0 }, etkin: false, suda: false, ben: false }); C.oyuncular = l; }

  /* ===== ortak dünya ===== */
  G.on('gelgit', e => { if (!C.acik || e.ani || e.uzak) return; gel = [gel[0] + 1, C.ben, e.kademe]; dunyaT = Math.max(dunyaT, simdi() + 400); oda.iste(); });
  function gelgitAl(d, g) { gel = g; const L = G.gelgit, eski = L.kademe; if (eski === g[2]) return; L.kademe = g[2]; L.hedef = SU[g[2]]; G.yay('gelgit', { kademe: g[2], eski, ani: true, uzak: { kim: kimAd(g[1]), x: d.p[16], z: d.p[18] } }); bildir(`${kimAd(g[1])} denizi ${g[2] > eski ? 'kabarttı' : 'çekti'}`, '', 'dost', 2.6); }
  const uzakta = (x, z) => ({ uzakta: Math.hypot(G.oyuncu.pos.x - x, G.oyuncu.pos.z - z) > UZAK || G.mod !== 'oyun' });
  // İlerleme yalnızca eklenir. d: haberi getiren arkadaş (adı yalnızca kendi yaptığında yazılır)
  function ilerle(tur, id, kim) {
    const D = G.durum, L = G.nesne.liste; if (tur === 'a') { const a = L.aynalar.find(a => a.id === id); if (a && !a.yandi) G.nesne.uzakAyna(a, { kim, ...uzakta(a.x, a.z) }); }
    else if (tur === 'c') { const c = L.canlar[id]; if (c && !c.caldi) { for (const a of L.aynalar) if (a.bolge === id && !a.yandi) { D.aynalar[a.id] = true; G.nesne.uzakAyna(a, { kim: '', sessiz: true, uzakta: true }); } G.nesne.uzakCan(c, { kim, ...uzakta(c.x, c.z) }); } }
    else if (tur === 'k') { const k = G.esya._.kiriklar.find(k => k.id === id); if (k && !k.alindi) G.esya.uzakKirik(k, { kim, ...uzakta(k.x, k.z) }); }
  }
  function birlestir(d, w) {
    for (const c of w.c) if (!G.durum.canlar[c]) ilerle('c', c, ''); for (const a of w.a) if (!G.durum.aynalar[a]) ilerle('a', a, ''); for (const k of w.k) if (!G.durum.kiriklar[k]) ilerle('k', k, '');
    if (w.s && !G.durum.bossBitti && simdi() - (C._bossT ||= simdi()) > 14000) { C._bossT = 0; G.boss?.agBitti?.(); } if (!w.s || G.durum.bossBitti) C._bossT = 0;     // dövüşü kaçıran da sonunu görsün (boss akışı kendisi bitirmediyse)
  }
  for (const [olay, tur, al] of [['ayna', 'a', e => e.id], ['can', 'c', e => e.bolge], ['kirik', 'k', e => e.id]]) G.on(olay, e => { if (!C.acik || e.uzak) return; C.olay('i', tur, al(e)); dunyaT = simdi() + OLAY_SURE; });

  /* ===== olaylar ===== */
  function olayAl(d, e) {
    const [, tur, ...a] = e;
    if (tur === 'i') { if (typeof a[1] === 'string' && a[1].length < 40) ilerle(a[0], a[1], kimAd(d.id)); }
    else if (tur === 's') { if (ISARET[a[0]] && sayi(a[1], -320, 320) && sayi(a[2], -80, 200) && sayi(a[3], -320, 320)) { d.isaret = { n: a[0], t: G.t, x: a[1], y: a[2], z: a[3] }; G.yay('dostIsaret', { id: d.id, n: a[0] }); if (G.mod !== 'oyun') bildir(`${kimAd(d.id)}: ${ISARET[a[0]].ad}`, '', 'dost', 3.5); /* oyundayken balon arkadaşın başında görünür */ G.ses?.cal?.('bildirim', { perde: 1.15 }); } }
    else if (typeof tur === 'string' && tur[0] === 'd') C.dusman?.olay(d, tur, a); else if (typeof tur === 'string' && tur[0] === 'b') G.boss?.agOlay?.(d, tur, a);
  }

  /* ===== her kare ===== */
  let denT = 0;
  function guncelle(dt) {
    if (!C.acik) return; const t = simdi(), ben = C.oyuncular[0]; if (ben) { ben.etkin = G.mod === 'oyun' && G.durum.can > 0; ben.suda = G.oyuncu.suda; }
    for (const d of dostlar.values()) { d.dost?.guncelle(dt); const o = d.oy; if (o) { o.etkin = d.etkin && t - d.t < TAZE; o.suda = !!(d.p[2] & 2); if (d.dost && !d.dost.hazir) o.pos = d.yer; else if (d.dost) o.pos = d.dost.o.pos; } if (d.isaret && G.t - d.isaret.t > 9) d.isaret = null; }
    if (C.isaretim && G.t - C.isaretim.t > 4) C.isaretim = null; if (kopuk && t - kopuk > 3500 && kopuk !== kopukSoy) { kopukSoy = kopuk; bildir('Bağlantı koptu', 'Oyun sürüyor, yeniden bağlanıyorum.', 'uyari', 5); }
    if ((denT -= dt) > 0) return; denT = .03; if (olaylar.length && t - olaylar[0].t < OLAY_SURE || t < dunyaT) oda.iste();
    // Hareket varsa sık, durunca yalnız saniyelik nabız
    const p = kisiPaketi(), s = sonP; if (s.length !== p.length || Math.hypot(p[3] - s[3], p[4] - s[4], p[5] - s[5]) > .03 || Math.abs(sar(p[6] - s[6])) > .04 || p[7] !== s[7] || p[8] < s[8] - .05 || p[2] !== s[2] || p[12] !== s[12] || p[14] !== s[14] || p[15] !== s[15] || p[15] && Math.hypot(p[16] - s[16], p[17] - s[17], p[18] - s[18]) > .1) oda.iste(); else if (C.dusman?.akis() || G.boss?.agAkis?.()) oda.iste();
  }
  G.on('mod', ({ mod }) => { if (!C.acik) return; if (mod === 'menu') C.cik(true); else oda.iste(); });
  addEventListener('pageshow', e => { if (!e.persisted || !C.acik) return; const k = kod; C.cik(); C.gir(k).catch(() => { }); });   // geri tuşuyla dondurulmuş sayfaya dönüş: bağlantı ölmüştür, odaya yeniden gir
  return C;
}
