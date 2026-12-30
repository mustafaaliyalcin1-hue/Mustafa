// SON CEMBER · ayar: ayar deposu (localStorage 'soncember:ayar') + dinamik kalite.
// G.ayar === ayar.deger. Degistirmek icin HER ZAMAN ayar.yaz(ad, v) (dogrular, kaydeder, olay 'ayar' {ad, deger} yayar).
import { G, olay } from './cekirdek.js';
import { EYLEMLER, VARSAYILAN_TUSLAR, kumandaKodu } from './girdi-tuslar.js';

const ANAHTAR = 'soncember:ayar';
const simdi = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

function mobilMi() {
  if (G.url && G.url.mobil != null) return G.url.mobil;
  if (G.mobil) return true;
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

function tusKopya(k) { const y = {}; for (const a of EYLEMLER) y[a] = (k && Array.isArray(k[a]) ? k[a] : VARSAYILAN_TUSLAR[a]).slice(); return y; }

function varsayilanlar() {
  const m = mobilMi();
  return {
    hassasiyet: 1,            // bakis hizi carpani (fare, dokunma)
    nisanHassasiyet: 1,       // nisan alirken ek carpan (gorus acisi orani ayrica uygulanir)
    tersY: false,
    fov: m ? 78 : 90,         // temel gorus acisi (derece); kamera modulu uygular
    ses: 0.8, muzik: 0.5,
    kalite: 'oto',            // 'oto' | 0..3
    kan: true,
    titresim: true,
    otoAtes: m,               // mobil: nisangah dusmandayken kendiliginden ates
    tuslar: tusKopya(null),   // eylem → [kod, ...] (girdi-tuslar.js)
    ad: 'Oyuncu',
    // --- sozlesmeye ekler ---
    kumandaHassasiyet: 1,     // sag cubuk bakis hizi carpani
    kumandaOlu: 0.12,         // cubuk olu bolgesi
    nisanYardimi: true,       // kumandada dusman uzerinde hafif bakis yavaslatmasi
    nisanTut: true,           // true: nisan tusu basili tutulur · false: bas-ac / bas-kapat (oyuncu modulu okur)
    comelTut: false,          // true: comelme basili tutulur · false: bas-ac / bas-kapat
    fpsGoster: false,
  };
}

const ARALIK = { hassasiyet: [0.1, 4], nisanHassasiyet: [0.1, 3], fov: [60, 110], ses: [0, 1], muzik: [0, 1], kumandaHassasiyet: [0.2, 3], kumandaOlu: [0.02, 0.4] };
const MANTIK = ['tersY', 'kan', 'titresim', 'otoAtes', 'nisanYardimi', 'nisanTut', 'comelTut', 'fpsGoster'];

// deger dogrulama: gecersizse undefined doner
function dogrula(ad, v) {
  if (ARALIK[ad]) { v = +v; if (!Number.isFinite(v)) return undefined; return Math.min(ARALIK[ad][1], Math.max(ARALIK[ad][0], v)); }
  if (MANTIK.includes(ad)) return v === 'false' || v === '0' ? false : !!v;
  if (ad === 'kalite') {
    if (v === 'oto') return 'oto';
    v = Math.round(+v); return Number.isFinite(v) ? Math.min(3, Math.max(0, v)) : undefined;
  }
  if (ad === 'ad') {
    v = String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16).trim();
    return v || 'Oyuncu';
  }
  if (ad === 'tuslar') {
    if (!v || typeof v !== 'object') return undefined;
    const y = {};
    for (const a of EYLEMLER) {
      const l = Array.isArray(v[a]) ? v[a] : VARSAYILAN_TUSLAR[a];
      y[a] = l.filter((k) => typeof k === 'string' && k.length > 0 && k.length < 40).slice(0, 6);
    }
    return y;
  }
  return v;                                   // bilinmeyen ad: oldugu gibi (baska modulun ek ayari)
}

/* ---------- depo ---------- */
const deger = varsayilanlar();
let otoHatira = null;                         // onceki oturumda 'oto'nun vardigi kalite
let depoVar = true, kayitZ = 0;

function yukle() {
  let ham = null;
  try { ham = JSON.parse(localStorage.getItem(ANAHTAR) || 'null'); } catch (e) { depoVar = typeof localStorage !== 'undefined'; }
  if (!ham || typeof ham !== 'object') return;
  for (const ad in ham) {
    if (ad === '_oto') { const o = Math.round(+ham._oto); if (o >= 0 && o <= 3) otoHatira = o; continue; }
    if (ad === '_s') continue;
    const v = dogrula(ad, ham[ad]);
    if (v !== undefined) deger[ad] = v;
  }
}
function kaydetSimdi() {
  kayitZ = 0;
  if (!depoVar) return;
  try {
    const o = Object.assign({ _s: 1 }, deger);
    if (otoHatira != null) o._oto = otoHatira;
    localStorage.setItem(ANAHTAR, JSON.stringify(o));
  } catch (e) { depoVar = false; }           // gizli sekme / kota: sessizce vazgec
}
function kaydet() { if (!kayitZ && typeof setTimeout !== 'undefined') kayitZ = setTimeout(kaydetSimdi, 250); }

yukle();
G.ayar = deger;                               // erken bagla: baska modullerin ust duzey okumalari da dogru degeri gorsun

/* ---------- dinamik kalite ---------- */
// Olcum gercek kare suresiyle (performance.now) yapilir; test/elle surulen dongude (G.test, ?dur) ve gizli sekmede olcum yok.
const K = {
  acik: false,            // 'oto' etkin mi
  son: 0,                 // onceki gec zamani (ms)
  n: 0, t: 0,             // pencere: kare sayisi, sure (sn)
  bekle: 3,               // isinma (sn): durum degisimi / kalite degisimi sonrasi olcme
  kotu: 0, iyi: 0,        // art arda kotu / iyi pencere
  yenileme: 60,           // gorulen en yuksek pencere FPS'i (ekran yenileme tahmini)
  yasak: [0, 0, 0, 0],    // bu kaliteye su zamana (ms) kadar cikma
  yasakSure: [0, 20, 20, 20],
  cikis: -1e9,            // son yukseltme zamani (ms)
  fps: 60,
};
const PENCERE = 1.5;

function otoBaslangic() {
  const m = mobilMi();
  let k = m ? 1 : 2;
  if (otoHatira != null) k = m ? Math.min(otoHatira, 2) : otoHatira;
  return k;
}
function kaliteUygula() {
  const urlK = G.url ? G.url.kalite : null;
  if (urlK != null) { K.acik = false; G.kalite = urlK; return; }      // ?kalite= oturum boyunca kazanir
  if (deger.kalite === 'oto') { K.acik = true; G.kalite = otoBaslangic(); pencereSifirla(3); }
  else { K.acik = false; G.kalite = deger.kalite; }
}
function pencereSifirla(bekle) { K.n = 0; K.t = 0; K.kotu = 0; K.iyi = 0; if (bekle > K.bekle) K.bekle = bekle; }

function kaliteDegis(yeni, z) {
  const eski = G.kalite;
  if (yeni === eski) return;
  if (yeni < eski) {
    // yukselttikten kisa sure sonra dustuyse o kalite bu cihaza fazla: bir sure (katlanarak) yasakla
    if (z - K.cikis < 30000) K.yasakSure[eski] = Math.min(600, K.yasakSure[eski] * 3);
    K.yasak[eski] = z + K.yasakSure[eski] * 1000;
  } else K.cikis = z;
  G.kalite = yeni;
  otoHatira = yeni; kaydet();
  pencereSifirla(4);                           // yeni kalitede golge/doku yeniden kurulur; takilmayi olcme
}

function kaliteOlc() {
  const z = simdi();
  let ka = (z - K.son) / 1000; K.son = z;
  if (!(ka > 0) || ka > 0.25) { K.n = 0; K.t = 0; return; }           // sekme degisimi / takilma: pencereyi at
  K.fps += (1 / ka - K.fps) * 0.05;
  if (!K.acik || G.test || (G.url && G.url.dur) || G.durum === 'yukleme') return;
  if (typeof document !== 'undefined' && document.hidden) return;
  if (K.bekle > 0) { K.bekle -= ka; return; }
  K.n++; K.t += ka;
  if (K.t < PENCERE) return;
  const fps = K.n / K.t; K.n = 0; K.t = 0;
  const m = mobilMi();
  if (fps > K.yenileme) K.yenileme = Math.min(fps, 144);
  const alt = m ? 27 : 46;                                            // bunun altinda kalite duser
  const ust = Math.max(m ? 50 : 55, Math.min(K.yenileme, 62) * 0.93); // yukseltmek icin ekran hizina yakin olmali
  const k = G.kalite, tavan = m ? 2 : 3;
  if (fps < alt) {
    K.iyi = 0; K.kotu++;
    if (k > 0 && (K.kotu >= 2 || fps < alt * 0.55)) kaliteDegis(k - 1, z);
  } else if (fps >= ust) {
    K.kotu = 0; K.iyi++;
    if (k < tavan && K.iyi >= 8 && z >= K.yasak[k + 1]) kaliteDegis(k + 1, z);
  } else { K.kotu = 0; K.iyi = 0; }
}

/* ---------- modul ---------- */
const ayar = {
  ad: 'ayar',
  deger,
  varsayilan: varsayilanlar(),
  EYLEMLER,

  kur() {
    G.ayar = deger;
    kaliteUygula();
    olay.on('durum', () => pencereSifirla(2.5));
    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', () => { if (kayitZ) { clearTimeout(kayitZ); kaydetSimdi(); } });
      document.addEventListener('visibilitychange', () => { if (document.hidden && kayitZ) { clearTimeout(kayitZ); kaydetSimdi(); } pencereSifirla(1.5); });
    }
  },

  gec() { kaliteOlc(); },

  // ayar yaz: dogrular, kaydeder, olay 'ayar' {ad, deger} yayar. Donus: yazilan (dogrulanmis) deger.
  yaz(ad, v) {
    const y = dogrula(ad, v);
    if (y === undefined) return deger[ad];
    if (typeof y !== 'object' && deger[ad] === y) return y;
    deger[ad] = y;
    kaydet();
    if (ad === 'kalite') { if (y !== 'oto') otoHatira = null; kaliteUygula(); }
    olay.yay('ayar', { ad, deger: y });
    return y;
  },
  oku(ad) { return deger[ad]; },

  // varsayilana don: ad verilirse yalniz o, verilmezse hepsi (oyuncu adi kalir)
  sifirla(ad) {
    const v = varsayilanlar();
    if (ad) return ayar.yaz(ad, v[ad]);
    for (const k in v) if (k !== 'ad') ayar.yaz(k, v[k]);
    return deger;
  },

  /* tus atama (menu icin). kodlar: dizi ya da tek kod. cihaz: 'klavye' | 'kumanda' verilirse yalniz o cihazin atamalari degisir.
     Ayni kod baska bir eylemdeyse oradan silinir (cakisma olmaz). */
  tusYaz(eylem, kodlar, cihaz) {
    if (!EYLEMLER.includes(eylem)) return null;
    kodlar = (Array.isArray(kodlar) ? kodlar : [kodlar]).filter(Boolean);
    const y = tusKopya(deger.tuslar);
    const kok = (k) => k.split(':')[0];
    for (const a of EYLEMLER) {
      if (a === eylem) continue;
      y[a] = y[a].filter((k) => !kodlar.some((n) => n === k || (kok(n) === kok(k) && (n === kok(n) || k === kok(k)))));
    }
    const kalan = cihaz ? y[eylem].filter((k) => kumandaKodu(k) !== (cihaz === 'kumanda')) : [];
    y[eylem] = kalan.concat(kodlar);
    return ayar.yaz('tuslar', y);
  },
  tusSifirla() { return ayar.yaz('tuslar', tusKopya(null)); },

  // teshis / gosterge
  get fps() { return K.fps; },
  get otoAcik() { return K.acik; },
  kaydet: kaydetSimdi,
  _k: K, _olc: kaliteOlc,
};

export default ayar;
