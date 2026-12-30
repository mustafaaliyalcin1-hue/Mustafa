// SON CEMBER · cekirdek: G (ortak durum), olay, rastgele, durum makinesi, mac yasam dongusu.
// DOM'a dokunmaz (Node'da da ice aktarilabilir); tuval/renderer/dongu main.js'te.
// ONEMLI: bu dosyayi her yerde './cekirdek.js' diye, SORGU EKI OLMADAN ice aktar (yoksa iki ayri G olusur).
import * as THREE from '../vendor/three/three.module.min.js';
export { THREE };

const KOK = typeof globalThis !== 'undefined' ? globalThis : {};
const DURUMLAR = ['yukleme', 'menu', 'ucak', 'oyun', 'izle', 'bitti'];
const BENZETIM = { ucak: true, oyun: true, izle: true };   // guncelle(dt) bu durumlarda calisir

/* ---------- rastgele: mulberry32 (oynanisi etkileyen her sey bundan) ---------- */
function karma(v) {                       // yazi/sayi → 32 bit tohum (FNV-1a)
  if (typeof v === 'number' && Number.isFinite(v)) return v >>> 0;
  const s = String(v); let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
export function rastgele(tohum) {
  let a = karma(tohum);
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// ayni mac tohumundan modullere ozel, birbirinden bagimsiz ureticiler: rastgele.alt(G.mac.tohum, 'ganimet')
rastgele.alt = (tohum, etiket) => rastgele((Math.imul(karma(tohum) ^ 0x9E3779B9, 0x85EBCA6B) ^ karma(etiket)) >>> 0);
rastgele.karma = karma;

/* ---------- olay yolu (yazarken kopyala: yay sirasinda on/kapat guvenli, yay bellek ayirmaz) ---------- */
const dinleyiciler = new Map();
export const olay = {
  on(ad, fn) {
    if (typeof fn !== 'function') return () => {};
    const d = dinleyiciler.get(ad);
    dinleyiciler.set(ad, d ? d.concat(fn) : [fn]);
    return () => olay.kapat(ad, fn);
  },
  bir(ad, fn) { const k = (v) => { olay.kapat(ad, k); fn(v); }; return olay.on(ad, k); },
  kapat(ad, fn) {
    const d = dinleyiciler.get(ad); if (!d) return;
    const i = d.indexOf(fn); if (i < 0) return;
    const y = d.slice(); y.splice(i, 1); dinleyiciler.set(ad, y);
  },
  yay(ad, veri) {
    const d = dinleyiciler.get(ad); if (!d) return;
    for (let i = 0; i < d.length; i++) {
      try { d[i](veri); } catch (e) { hata('olay', ad, e); }
    }
  },
};

/* ---------- URL parametreleri ---------- */
function urlOku() {
  const p = new URLSearchParams(typeof location !== 'undefined' && location.search ? location.search : '');
  const sayi = (ad, min, max, tam) => {
    if (!p.has(ad)) return null;
    let v = parseFloat(p.get(ad)); if (!Number.isFinite(v)) return null;
    if (tam) v = Math.round(v);
    return Math.min(max, Math.max(min, v));
  };
  const liste = (ad) => p.has(ad) ? p.get(ad).split(',').map((s) => s.trim()).filter(Boolean) : null;
  let basla = null;
  const b = liste('basla');
  if (b && b.length >= 2 && Number.isFinite(+b[0]) && Number.isFinite(+b[1])) basla = { x: +b[0], z: +b[1], yon: Number.isFinite(+b[2]) ? +b[2] : 0 };
  const oyna = p.get('oyna');
  return {
    test: p.has('test'),
    oyna: p.has('oyna') ? (['br', 'catisma', 'poligon'].includes(oyna) ? oyna : 'br') : null,
    ucaksiz: p.has('ucaksiz'),
    basla,                                    // {x, z, yon (rad)}
    bot: sayi('bot', 0, 99, true),
    zorluk: sayi('zorluk', 0, 2, true),
    tohum: p.has('tohum') ? karma(Number.isFinite(+p.get('tohum')) ? +p.get('tohum') : p.get('tohum')) : null,
    sessiz: p.has('sessiz'),
    kalite: sayi('kalite', 0, 3, true),
    dur: p.has('dur'),
    yalniz: liste('yalniz'),
    oda: p.get('oda') || null,
    mqtt: p.get('mqtt') || null,
    mobil: p.has('mobil') ? p.get('mobil') !== '0' : null,   // ek: ?mobil / ?mobil=0 ile zorla
    ham: p,
  };
}

/* ---------- G ---------- */
function gKur() {
  const sahne = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(70, 16 / 9, 0.08, 2600);
  kamera.rotation.order = 'YXZ';
  kamera.position.set(0, 70, 190); kamera.lookAt(0, 20, 0);
  sahne.add(kamera);
  return {
    __cekirdek: 1,
    THREE, sahne, kamera, renderer: null, tuval: null,
    zaman: 0, gercek: 0, dt: 0, kare: 0, fps: 60,
    gen: 1280, yuk: 720,
    durum: 'yukleme', duraklat: false, hazir: false,
    mac: null, ben: null, savascilar: [],
    ayar: { hassasiyet: 1, nisanHassasiyet: 1, tersY: false, fov: 90, ses: 0.8, muzik: 0.5, kalite: 'oto', kan: true, titresim: true, otoAtes: false, tuslar: {}, ad: 'Oyuncu' },
    mobil: false, test: false,
    m: {}, moduller: [], hatalar: [],
    url: urlOku(),
  };
}
// ayni sayfada cekirdek iki kez yuklenirse (yanlis yol/sorgu eki) tek G paylasilsin
export const G = (KOK.SC && KOK.SC.__cekirdek) ? KOK.SC : gKur();
if (!G.olay) G.olay = olay;
G.rastgele = rastgele;
G.test = G.url.test;
KOK.SC = G;

/* ---------- hata defteri: ayni hata bir kez yazilir, sonra yalniz sayilir ---------- */
const hataIzi = new Map();
function hata(modul, yer, e) {
  const mesaj = (e && e.message) ? e.message : String(e);
  const anahtar = modul + '|' + yer + '|' + mesaj;
  let k = hataIzi.get(anahtar);
  if (k) { k.sayi++; k.sonKare = G.kare; return k; }
  k = { modul, yer, mesaj, yigin: (e && e.stack) || '', sayi: 1, kare: G.kare, sonKare: G.kare, zaman: G.gercek };
  hataIzi.set(anahtar, k);
  if (G.hatalar.length < 300) G.hatalar.push(k);
  if (typeof console !== 'undefined') console.error('[SC] ' + modul + '.' + yer + ': ' + mesaj + (k.yigin ? '\n' + k.yigin : ''));
  return k;
}
G.hata = hata;

/* ---------- kalite 0..3 (degisince olay 'kalite' {yeni, eski}; main piksel oranini uygular) ---------- */
let kalite = 2;
Object.defineProperty(G, 'kalite', {
  enumerable: true, configurable: true,
  get() { return kalite; },
  set(v) {
    v = Math.max(0, Math.min(3, Math.round(+v)));
    if (!Number.isFinite(v) || v === kalite) return;
    const eski = kalite; kalite = v;
    olay.yay('kalite', { yeni: v, eski });
  },
});

/* ---------- yukleme ilerlemesi (main.js ekrani baglar) ---------- */
G.yukleme = (metin, oran) => { olay.yay('yukleme', { metin, oran }); };

/* ---------- durum makinesi ---------- */
G.DURUMLAR = DURUMLAR;
G.benzetimde = () => BENZETIM[G.durum] === true && !(G.duraklat && !(G.mac && G.mac.online));
G.durumAyarla = (d) => {
  if (!DURUMLAR.includes(d)) { hata('cekirdek', 'durumAyarla', new Error('bilinmeyen durum: ' + d)); return; }
  const eski = G.durum;
  if (d === eski) return;
  // mac surerken menuye donulurse (duraklatma menusunden cikis) once temizlik
  if (d === 'menu' && G.mac && !G.mac.bitti) macKapat({ kazanan: null, sira: 0, neden: 'cikis' }, false);
  if (d === 'menu' || d === 'bitti') G.duraklat = false;
  G.durum = d;
  olay.yay('durum', { yeni: d, eski });
};

/* ---------- savascilar ---------- */
const savasciDizin = new Map();
G.savasciEkle = (s) => {
  if (!s) return s;
  const eski = savasciDizin.get(s.id);
  if (eski && eski !== s) { const i = G.savascilar.indexOf(eski); if (i >= 0) G.savascilar.splice(i, 1); }
  if (G.savascilar.indexOf(s) < 0) G.savascilar.push(s);
  savasciDizin.set(s.id, s);
  olay.yay('savasci:ekle', { s });
  return s;
};
G.savasciCikar = (s) => {
  if (s != null && typeof s !== 'object') s = G.savasciBul(s);
  if (!s) return;
  const i = G.savascilar.indexOf(s); if (i >= 0) G.savascilar.splice(i, 1);
  if (savasciDizin.get(s.id) === s) savasciDizin.delete(s.id);
  olay.yay('savasci:cikar', { s });
};
G.savasciBul = (id) => {
  const s = savasciDizin.get(id);
  if (s) return s;
  const l = G.savascilar;                      // dizi dogrudan degistirildiyse
  for (let i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
  return null;
};

// hasar modulu yokken kullanilan asgari Savasci (sozlesme §4 alanlarinin tamami)
G.asgariSavasci = (o) => {
  o = o || {};
  const id = o.id != null ? o.id : 'ben';
  return {
    id, ad: o.ad || 'Oyuncu', tur: o.tur || 'bot', yerel: o.yerel != null ? o.yerel : (o.tur !== 'uzak'), takim: o.takim != null ? o.takim : id,
    pos: new THREE.Vector3(), hiz: new THREE.Vector3(), yon: 0, egim: 0, yatis: 0,
    durus: 'ayakta', yerde: true, zeminMalzeme: 'cim', boy: 1.8, yaricap: 0.35,
    can: 100, zirh: 0, canli: true, bayginlik: 0,
    silahlar: [null, null], aktif: 0, nisan: 0, tetik: false, doluyor: false, kosuyor: false,
    env: { mermi: { hafif: 0, orta: 0, agir: 0, sacma: 0, roket: 0 }, plaka: 0, sargi: 0, ilkyardim: 0, bomba: { parca: 0, sis: 0, flas: 0 }, para: 0 },
    secBomba: 'parca', arac: null, oldurme: 0, hasarToplam: 0, sonHasar: { kaynak: null, zaman: -1e9 }, model: null, g: {},
  };
};

/* ---------- modul cagrilari (hepsi sarili: bir modulun hatasi oyunu durdurmaz) ---------- */
let gunListe = [], gecListe = [];
G.modulleriBagla = () => {                     // moduller.js yukleme bitince cagirir
  gunListe = G.moduller.filter((m) => typeof m.guncelle === 'function');
  gecListe = G.moduller.filter((m) => typeof m.gec === 'function');
};
function cagir(m, fn, a) {
  if (typeof m[fn] !== 'function') return;
  try {
    const r = m[fn](a);
    if (r && typeof r.then === 'function') r.then(null, (e) => hata(m.ad, fn, e));
  } catch (e) { hata(m.ad, fn, e); }
}
function hepsi(fn, a, haric) {
  const l = G.moduller;
  for (let i = 0; i < l.length; i++) if (l[i] !== haric) cagir(l[i], fn, a);
}

// bir benzetim + gecis adimi. benzet=false ise yalniz gec (menu, duraklatma).
G.kareIsle = (dt, benzet) => {
  G.dt = dt;
  if (benzet) {
    G.zaman += dt;
    for (let i = 0; i < gunListe.length; i++) {
      const m = gunListe[i];
      try { m.guncelle(dt); } catch (e) { hata(m.ad, 'guncelle', e); }
    }
  }
  for (let i = 0; i < gecListe.length; i++) {
    const m = gecListe[i];
    try { m.gec(dt); } catch (e) { hata(m.ad, 'gec', e); }
  }
  G.kare++;
};

// test kancasi: n benzetim adimi, cizimsiz (dt ≤ 0.05)
G.adim = (dt, n) => {
  dt = Math.min(0.05, Math.max(0, Number.isFinite(+dt) ? +dt : 1 / 60));
  n = Math.max(1, (n | 0) || 1);
  for (let i = 0; i < n; i++) { G.gercek += dt; G.kareIsle(dt, G.benzetimde()); }
  return G.zaman;
};
G.ciz = () => {};                               // main.js doldurur

/* ---------- mac ---------- */
let bekleyenMac = null;
function yereKoy(s, x, z, yon) {
  let y = 0;
  try {
    const zm = G.m.fizik && G.m.fizik.zemin ? G.m.fizik.zemin(x, z, 1e3) : null;
    if (zm && Number.isFinite(zm.y)) y = zm.y;
    else if (G.m.arazi && G.m.arazi.yukseklik) { const h = G.m.arazi.yukseklik(x, z); if (Number.isFinite(h)) y = Math.max(0, h); }
  } catch (e) { hata('cekirdek', 'yereKoy', e); }
  s.pos.set(x, y, z); s.hiz.set(0, 0, 0); s.yon = yon || 0; s.egim = 0; s.durus = 'ayakta'; s.yerde = true;
}

G.macBasla = (secenek) => {
  secenek = secenek || {};
  if (!G.hazir) { bekleyenMac = secenek; return null; }       // kurulum bitince baslar
  if (G.mac && !G.mac.bitti) macKapat({ kazanan: null, sira: 0, neden: 'yeniden' }, false);
  const u = G.url;
  const mod = ['br', 'catisma', 'poligon'].includes(secenek.mod) ? secenek.mod : 'br';
  const varsayilanBot = mod === 'br' ? (G.mobil ? 19 : 29) : mod === 'catisma' ? 11 : 0;
  const mac = Object.assign({}, secenek, {
    mod,
    tohum: secenek.tohum != null ? karma(secenek.tohum) : (u.tohum != null ? u.tohum : ((Math.random() * 4294967296) >>> 0)),
    online: !!secenek.online,
    evSahibi: secenek.evSahibi != null ? !!secenek.evSahibi : true,
    botSayisi: mod === 'poligon' ? 0 : (secenek.botSayisi != null ? secenek.botSayisi | 0 : (u.bot != null ? u.bot : varsayilanBot)),
    zorluk: secenek.zorluk != null ? Math.max(0, Math.min(2, secenek.zorluk | 0)) : (u.zorluk != null ? u.zorluk : 1),
    basZaman: Date.now(),
    sag: 0, takimSkor: [0, 0],
    ucaksiz: secenek.ucaksiz != null ? !!secenek.ucaksiz : (u.ucaksiz || !!u.basla),   // ek alan
    basla: secenek.basla || u.basla || null,                                          // ek alan {x,z,yon}
    bitti: false, sonuc: null,
  });
  G.mac = mac;
  G.zaman = 0; G.duraklat = false;
  G.savascilar.length = 0; savasciDizin.clear(); G.ben = null;
  const oncekiDurum = G.durum;

  // 1) savascilar: mod modulu kurar (digerlerinden ONCE cagrilir ki onlarin macBasla'si G.ben'i gorsun)
  const modM = G.m.mod;
  if (modM) cagir(modM, 'macBasla', mac);
  // 2) yedek: G.ben hala yoksa tek basina olustur
  if (!G.ben) {
    const o = { id: (G.m.ag && G.m.ag.bagli && G.m.ag.benId != null) ? G.m.ag.benId : 'ben', ad: (G.ayar && G.ayar.ad) || 'Oyuncu', tur: 'ben', takim: mod === 'catisma' ? 0 : undefined };
    let s = null;
    try { s = G.m.hasar && G.m.hasar.yeniSavasci ? G.m.hasar.yeniSavasci(o) : null; } catch (e) { hata('hasar', 'yeniSavasci', e); }
    if (!s) s = G.asgariSavasci(o);
    s.tur = 'ben'; s.yerel = true;
    if (mod === 'br' && s.takim == null) s.takim = s.id;
    const b = mac.basla || { x: 0, z: 40, yon: 0 };
    yereKoy(s, b.x, b.z, b.yon);
    G.ben = s;
    G.savasciEkle(s);
  } else if (G.savascilar.indexOf(G.ben) < 0) G.savasciEkle(G.ben);
  // 3) oteki moduller, §5 sirasiyla
  hepsi('macBasla', mac, modM);
  if (!mac.sag) { let n = 0; for (const s of G.savascilar) if (s.canli !== false) n++; mac.sag = n; }
  // 4) durum (bir modul macBasla icinde kendisi ayarladiysa dokunma)
  if (G.durum === oncekiDurum || !BENZETIM[G.durum]) {
    G.durumAyarla(mod === 'br' && !mac.ucaksiz && G.m.ucak ? 'ucak' : 'oyun');
  }
  olay.yay('mac:basla', mac);
  return mac;
};

function macKapat(sonuc, durumDegistir) {
  const mac = G.mac;
  if (!mac || mac.bitti) return;
  mac.bitti = true;
  mac.sonuc = sonuc = sonuc || { kazanan: null, sira: 0, neden: 'bitti' };
  G.duraklat = false;
  hepsi('macBitir', sonuc);
  if (durumDegistir) G.durumAyarla('bitti');
  olay.yay('mac:bitir', sonuc);
}
G.macBitir = (sonuc) => macKapat(sonuc, true);

// main.js kurulum bitince cagirir: beklemeye alinmis macBasla varsa calistirir
G.hazirOl = () => {
  G.hazir = true;
  if (bekleyenMac) { const b = bekleyenMac; bekleyenMac = null; G.macBasla(b); return true; }
  return false;
};

export default G;
