// SON CEMBER · girdi: klavye/fare (isaretci kilidi, ham fare) + oyun kumandasi + sanal (dokunmatik/test) → eylemler.
// Olaylar yalnizca BIRIKTIRILIR; karenin basinda (ilk guncelle ya da gec cagrisinda) bir kez tuketilir. Kare boyunca
// eylem/basildi/eksen/bakis sabittir, sonraki karenin basinda yenilenir (kimsenin sifirlamasi gerekmez).
//
// YON KURALLARI (kullanan moduller icin):
//   eksen.x  : +1 saga, −1 sola          eksen.z : −1 ILERI, +1 geri (yon=0 iken −z'ye bakildigi icin yerel eksenle ayni)
//   eksen.ileri = −z, eksen.sag = x (ayni bilgi, isaret karismasin diye). Boy ≤ 1 (capraz 0.707).
//   bakis.dx : s.yon'a EKLENECEK aci (rad; fare saga → negatif)     bakis.dy : s.egim'e EKLENECEK aci (rad; fare yukari → pozitif, tersY uygulanmis)
//   Hassasiyet, nisan (ADS) hassasiyeti ve gorus acisi orani uygulanmistir: kamera yalnizca  yon += dx; egim += dy  yapar.
import { G, olay } from './cekirdek.js';
import { EYLEMLER, VARSAYILAN_TUSLAR, EYLEM_ADLARI, tusAdi, kumandaKodu } from './girdi-tuslar.js';

const N = EYLEMLER.length;
const SIRA = {}; EYLEMLER.forEach((a, i) => { SIRA[a] = i; });
const ILERI = SIRA.ileri, GERI = SIRA.geri, SOL = SIRA.sol, SAG = SIRA.sag, KOS = SIRA.kos, DURAKLAT = SIRA.duraklat;

const UZUN_MS = 220;            // ':uzun' / ':kisa' esigi
const FARE_RAD = 0.0014;        // rad / fare sayimi (hassasiyet 1)
const DOK_RAD = 0.0042;         // rad / ekran pikseli (dokunmatik, hassasiyet 1)
const PAD_YAW = 3.0, PAD_PITCH = 1.9;   // rad/sn (cubuk sonuna kadar, hassasiyet 1)
const simdi = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/* ---------- eylem durumu (kare basinda guncellenir) ---------- */
const basili = new Uint8Array(N), kenar = new Uint8Array(N), birakti = new Uint8Array(N), analogD = new Float32Array(N);
const onceki = new Uint8Array(N);
/* ---------- birikenler (olay isleyicileri yazar) ---------- */
const biriken = new Uint8Array(N);      // son kareden beri basma kenari sayisi
const fizSayi = new Int16Array(N);      // eyleme bagli, su an basili fiziksel kod sayisi
const sanalD = new Float32Array(N);     // sanal(ad, deger)
let fareX = 0, fareY = 0, dokX = 0, dokY = 0, sanalBX = 0, sanalBY = 0, sanalEX = 0, sanalEZ = 0, tekerBiriken = 0, sanalTeker = 0;

const eksen = { x: 0, z: 0, ileri: 0, sag: 0 };
const bakis = { dx: 0, dy: 0 };
let teker = 0, sonKare = -1, cihaz = 'klavye';

/* ---------- kod → eylem baglari ---------- */
const kodlar = new Map();               // kod → { down, t0, uzunOldu, an, pad, duz[], kisa[], uzun[] }
let uzunKodlar = [];
function kodAl(kod) {
  let k = kodlar.get(kod);
  if (!k) { k = { kod, down: false, t0: 0, uzunOldu: false, an: 1, pad: kumandaKodu(kod), duz: [], kisa: [], uzun: [] }; kodlar.set(kod, k); }
  return k;
}
function baglariKur() {
  fizikselBirak();
  kodlar.forEach((k) => { k.duz.length = 0; k.kisa.length = 0; k.uzun.length = 0; });
  const t = (G.ayar && G.ayar.tuslar) || {};
  for (let a = 0; a < N; a++) {
    const liste = Array.isArray(t[EYLEMLER[a]]) ? t[EYLEMLER[a]] : VARSAYILAN_TUSLAR[EYLEMLER[a]];
    for (let j = 0; j < liste.length; j++) {
      const ham = liste[j]; if (typeof ham !== 'string' || !ham) continue;
      const i = ham.indexOf(':');
      const k = kodAl(i > 0 ? ham.slice(0, i) : ham), tur = i > 0 ? ham.slice(i + 1) : '';
      const dizi = tur === 'uzun' ? k.uzun : tur === 'kisa' ? k.kisa : k.duz;
      if (dizi.indexOf(a) < 0) dizi.push(a);
    }
  }
  uzunKodlar = []; kodlar.forEach((k) => { if (k.uzun.length) uzunKodlar.push(k); });
}

let yakala = null;                      // sonrakiTus() bekliyor
function yakalaBitir(kod) { const y = yakala; yakala = null; fizikselBirak(); if (y) y(kod); }

function kodBas(kod, z) {
  if (yakala) { yakalaBitir(kod === 'Escape' ? null : kod); return; }
  const k = kodlar.get(kod);
  if (!k || k.down) return;
  k.down = true; k.t0 = z; k.uzunOldu = false;
  const d = k.duz;
  for (let i = 0; i < d.length; i++) {
    const a = d[i];
    if (k.pad && a === KOS) { padKos = true; biriken[a]++; continue; }   // L3: cubuk birakilana kadar kos
    if (fizSayi[a]++ === 0) biriken[a]++;
  }
}
function kodBirak(kod, z) {
  const k = kodlar.get(kod);
  if (!k || !k.down) return;
  k.down = false;
  const d = k.duz;
  for (let i = 0; i < d.length; i++) { const a = d[i]; if (!(k.pad && a === KOS) && fizSayi[a] > 0) fizSayi[a]--; }
  if (k.uzunOldu) { for (let i = 0; i < k.uzun.length; i++) if (fizSayi[k.uzun[i]] > 0) fizSayi[k.uzun[i]]--; }
  else if (z - k.t0 < UZUN_MS || !k.uzun.length) { for (let i = 0; i < k.kisa.length; i++) biriken[k.kisa[i]]++; }
  k.uzunOldu = false;
}
function kodVur(kod) {                  // anlik (tekerlek): yalniz kenar
  if (yakala) { yakalaBitir(kod); return; }
  const k = kodlar.get(kod); if (!k) return;
  for (let i = 0; i < k.duz.length; i++) biriken[k.duz[i]]++;
}
// odak kaybi / kilit kaybi: basili butun fiziksel tuslari birak (kenar uretmeden)
function fizikselBirak() {
  kodlar.forEach((k) => { k.down = false; k.uzunOldu = false; });
  fizSayi.fill(0); biriken.fill(0);
  padKos = false; fareX = fareY = 0; tekerBiriken = 0;
}

/* ---------- isaretci kilidi ---------- */
let kilitli = false, hamFare = true, kilitBekliyor = false, kendiBiraktim = false, sonEsc = -1e9, sonKilitDuraklat = -1e9, dinleniyor = false;
const hedefEl = () => G.tuval || (typeof document !== 'undefined' ? document.body : null);
const oyunda = () => (G.durum === 'oyun' || G.durum === 'ucak' || G.durum === 'izle') && !G.duraklat;
const kilitDestegi = () => { const h = hedefEl(); return !!(h && h.requestPointerLock); };

function kilitle() {
  if (G.test || G.mobil || typeof document === 'undefined') return false;
  const h = hedefEl();
  if (!h || !h.requestPointerLock) return false;
  if (document.pointerLockElement === h) return true;
  kendiBiraktim = false; kilitBekliyor = false;
  const yedek = (e) => {
    if (hamFare && e && e.name === 'NotSupportedError') {             // ham fare desteklenmiyor: duz kilit
      hamFare = false;
      try { const p = h.requestPointerLock(); if (p && p.catch) p.catch(() => { kilitBekliyor = true; }); } catch (_) { kilitBekliyor = true; }
    } else kilitBekliyor = true;                                      // Esc sonrasi bekleme vb.: sonraki tus/tikta yeniden dene
  };
  try {
    const p = hamFare ? h.requestPointerLock({ unadjustedMovement: true }) : h.requestPointerLock();
    if (p && p.catch) p.catch(yedek);
  } catch (e) { yedek(e); }
  return true;
}
function serbest() {
  kendiBiraktim = true; kilitBekliyor = false;
  if (typeof document !== 'undefined' && document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
}
function kilitDegisti() {
  const yeni = document.pointerLockElement === hedefEl() && !!document.pointerLockElement;
  if (yeni === kilitli) return;
  kilitli = yeni;
  if (!yeni) {
    fizikselBirak();
    const z = simdi();
    // kullanici Esc ile cikti (tarayici Esc tusunu bize vermez) ya da pencere degisti: duraklat eylemi uret
    if (!kendiBiraktim && oyunda() && z - sonEsc > 400) { biriken[DURAKLAT]++; sonKilitDuraklat = z; }
  } else { fareX = fareY = 0; kilitBekliyor = false; }
  kendiBiraktim = false;
  olay.yay('girdi:kilit', { kilitli });
}

/* ---------- olay isleyicileri ---------- */
function cihazAyarla(c) { if (c !== cihaz) { cihaz = c; olay.yay('girdi:cihaz', { cihaz: c }); } }
function yaziAlani(t) { return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable); }
const fareEtkin = (e) => kilitli || G.test || (!kilitDestegi() && e.target === G.tuval);

function tusBas(e) {
  if (yaziAlani(e.target)) return;
  const kod = e.code; if (!kod) return;
  if (yakala) { e.preventDefault(); if (!e.repeat) yakalaBitir(kod === 'Escape' ? null : kod); return; }
  // oyun sirasinda tarayici kisayollari calismasin (Ctrl+R/S/D, Tab, Bosluk, ok tuslari…); F5/F11/F12 ve komut tusu serbest
  if ((oyunda() || kilitli) && !e.metaKey && kod !== 'F5' && kod !== 'F11' && kod !== 'F12') e.preventDefault();
  if (e.repeat) return;
  const z = simdi();
  cihazAyarla('klavye');
  if (kod === 'Escape') { if (z - sonKilitDuraklat < 400) return; sonEsc = z; }
  else if (kilitBekliyor && oyunda()) kilitle();
  kodBas(kod, z);
}
function tusBirak(e) { if (e.code) kodBirak(e.code, simdi()); }

function fareBas(e) {
  if (yakala) { if (e.target === G.tuval || !yaziAlani(e.target)) { e.preventDefault(); yakalaBitir('Mouse' + e.button); } return; }
  if (!fareEtkin(e)) {
    // oyunda tuvale tiklaninca imleci yakala (bu tik ates sayilmaz)
    if (e.target === G.tuval && oyunda() && !G.mobil && cihaz !== 'dokunmatik') kilitle();
    return;
  }
  if (e.button === 1) e.preventDefault();                             // orta tik: otomatik kaydirma acilmasin
  cihazAyarla('klavye');
  kodBas('Mouse' + e.button, simdi());
}
function fareBirak(e) { kodBirak('Mouse' + e.button, simdi()); }
function fareOyna(e) {
  if (!kilitli && !(G.test && e.target === G.tuval)) return;
  const mx = e.movementX || 0, my = e.movementY || 0;
  if (mx > 700 || mx < -700 || my > 700 || my < -700) return;         // kilit aninda gelen sicrama
  fareX += mx; fareY += my;
  if (cihaz !== 'klavye' && (mx || my)) cihazAyarla('klavye');
}
function tekerDon(e) {
  if (!kilitli && !yakala && !(e.target === G.tuval && oyunda())) return;
  e.preventDefault();
  if (!e.deltaY) return;
  const yukari = e.deltaY < 0;
  tekerBiriken += yukari ? 1 : -1;
  kodVur(yukari ? 'WheelUp' : 'WheelDown');
}
function odakGitti() { fizikselBirak(); }
function cikisUyar(e) {                                               // Ctrl+W: comelip ilerlerken sekme kapanmasin
  const c = kodlar.get('ControlLeft'), c2 = kodlar.get('ControlRight');
  if (!G.test && oyunda() && ((c && c.down) || (c2 && c2.down))) { e.preventDefault(); e.returnValue = ''; return ''; }
}

/* ---------- oyun kumandasi (standart duzen) ---------- */
const PADKOD = []; for (let i = 0; i < 17; i++) PADKOD.push('Pad' + i);
const padDown = new Uint8Array(17);
let padVar = false, padKos = false, padIvme = 0, padX = 0, padZ = 0, padDx = 0, padDy = 0, padBoy = 0, aktifPad = null, yavas = 1;

function kumandaOku(z, dt) {
  padX = padZ = padDx = padDy = padBoy = 0;
  if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
  if (!padVar && (G.kare % 90) !== 0) return;                         // bagli degilken seyrek yokla
  let liste = null;
  try { liste = navigator.getGamepads(); } catch (_) { return; }
  let gp = null;
  if (liste) for (let i = 0; i < liste.length; i++) { const g = liste[i]; if (g && g.connected) { if (!gp || (g.mapping === 'standard' && gp.mapping !== 'standard')) gp = g; } }
  if (!gp) {
    if (padVar) { for (let i = 0; i < 17; i++) if (padDown[i]) { padDown[i] = 0; kodBirak(PADKOD[i], z); } padKos = false; padVar = false; aktifPad = null; }
    return;
  }
  padVar = true; aktifPad = gp;
  let etkin = false;
  const b = gp.buttons, nb = Math.min(17, b.length);
  for (let i = 0; i < nb; i++) {
    const d = b[i]; if (!d) continue;
    const v = typeof d === 'number' ? d : (d.value != null ? d.value : (d.pressed ? 1 : 0));
    // tetikler analog: esik + geri donus payi
    const bas = (i === 6 || i === 7) ? (padDown[i] ? v > 0.16 : v > 0.3) : (d.pressed === true || v > 0.5);
    if (i === 6 || i === 7) { const k = kodlar.get(PADKOD[i]); if (k) k.an = Math.min(1, Math.max(0, (v - 0.12) / 0.83)); }
    if (bas !== (padDown[i] === 1)) { padDown[i] = bas ? 1 : 0; etkin = true; if (bas) kodBas(PADKOD[i], z); else kodBirak(PADKOD[i], z); }
  }
  const e = gp.axes, a = G.ayar || {};
  const olu = a.kumandaOlu != null ? a.kumandaOlu : 0.12;
  // sol cubuk: dairesel olu bolge, yeniden olcekleme
  let x = e[0] || 0, y = e[1] || 0, m = Math.hypot(x, y);
  if (m > olu) {
    const o = Math.min(1, (m - olu) / (0.96 - olu)) / m;
    padX = x * o; padZ = y * o; padBoy = Math.min(1, (m - olu) / (0.96 - olu)); etkin = true;
  }
  if (padKos && (padBoy < 0.45 || padZ > 0.3)) padKos = false;        // cubuk birakildi / geri cekildi: kosu biter
  // sag cubuk: ustel egri + sona dayaninca donus ivmesi
  x = e[2] || 0; y = e[3] || 0; m = Math.hypot(x, y);
  if (m > olu) {
    etkin = true;
    const o = Math.min(1, (m - olu) / (0.97 - olu));
    const nisan = (G.ben && G.ben.nisan) || 0;
    if (o > 0.9) padIvme = Math.min(1, padIvme + dt / 0.38); else padIvme = Math.max(0, padIvme - dt / 0.1);
    const egri = Math.pow(o, 2.1) * (1 + 0.85 * padIvme * (1 - 0.65 * nisan));
    const h = (a.kumandaHassasiyet != null ? a.kumandaHassasiyet : 1) * bakisCarpani() * nisanYavaslat(dt) * dt;
    padDx = -(x / m) * egri * PAD_YAW * h;
    padDy = -(y / m) * egri * PAD_PITCH * h;
  } else { padIvme = 0; nisanYavaslat(dt); }
  if (etkin) cihazAyarla('kumanda');
}

/* Hafif nisan yavaslatmasi (yalniz kumanda): nisangah gorunen bir dusmanin uzerindeyken bakis hizi dusurulur. Nisani cekmez. */
let yavasHedef = null, yavasGorus = true, yavasSayac = 0;
const _g = { x: 0, y: 0, z: 0 }, _h = { x: 0, y: 0, z: 0 };
function nisanYavaslat(dt) {
  let hedefCarpan = 1;
  const ben = G.ben, a = G.ayar || {};
  if (a.nisanYardimi !== false && ben && ben.canli && G.durum === 'oyun' && ben.durus !== 'parasut' && ben.durus !== 'dusus' && ben.durus !== 'arac') {
    const cy = Math.cos(ben.egim), fx = -Math.sin(ben.yon) * cy, fy = Math.sin(ben.egim), fz = -Math.cos(ben.yon) * cy;
    const gx = ben.pos.x, gy = ben.pos.y + (ben.boy < 1.5 ? 1.05 : 1.62), gz = ben.pos.z;
    const l = G.savascilar, mod = G.m.mod;
    let enIyi = 0, enS = null;
    for (let i = 0; i < l.length; i++) {
      const s = l[i];
      if (s === ben || !s.canli) continue;
      const dx = s.pos.x - gx, dy = s.pos.y + (s.boy || 1.8) * 0.62 - gy, dz = s.pos.z - gz;
      const u2 = dx * dx + dy * dy + dz * dz;
      if (u2 > 14400 || u2 < 1) continue;                             // 120 m
      const u = Math.sqrt(u2), ic = (dx * fx + dy * fy + dz * fz) / u;
      if (ic < 0.94) continue;
      const aci = Math.acos(ic > 1 ? 1 : ic), govde = Math.atan2(0.6, u);
      let t = 1 - (aci - govde) / 0.07; if (t <= 0) continue; if (t > 1) t = 1;
      if (t > enIyi) {
        if (mod && mod.dusman ? !mod.dusman(ben, s) : s.takim === ben.takim) continue;
        enIyi = t; enS = s;
      }
    }
    if (enS) {
      // gorus hatti seyrek denetlenir (hedef degisince hemen)
      if (enS !== yavasHedef || ++yavasSayac >= 6) {
        yavasSayac = 0; yavasHedef = enS; yavasGorus = true;
        const f = G.m.fizik;
        if (f && f.gorus) {
          _g.x = gx; _g.y = gy; _g.z = gz; _h.x = enS.pos.x; _h.y = enS.pos.y + (enS.boy || 1.8) * 0.62; _h.z = enS.pos.z;
          try { yavasGorus = !!f.gorus(_g, _h); } catch (_) { yavasGorus = true; }
        }
        const p = G.m.patlayici;
        if (yavasGorus && p && p.sisVar) { try { if (p.sisVar(_g, _h)) yavasGorus = false; } catch (_) { /* yok say */ } }
      }
      if (yavasGorus) hedefCarpan = 1 - enIyi * (0.38 + 0.12 * (ben.nisan || 0));
    } else yavasHedef = null;
  }
  yavas += (hedefCarpan - yavas) * Math.min(1, dt * 14);
  return yavas;
}

// nisan (ADS) ve durbun: gorus acisi daraldikca ayni el hareketi ekranda ayni yolu alsin
function bakisCarpani() {
  const a = G.ayar || {}, ben = G.ben, kam = G.kamera;
  const nisan = ben ? (ben.nisan || 0) : 0;
  if (nisan <= 0.001) return 1;
  let oran = 1;
  if (kam && kam.fov > 1 && a.fov > 1) {
    oran = Math.tan(kam.fov * 0.008726646) / Math.tan(a.fov * 0.008726646);
    if (!(oran < 1)) oran = 1; else if (oran < 0.04) oran = 0.04;
  }
  const n = a.nisanHassasiyet != null ? a.nisanHassasiyet : 1;
  return oran * (1 + (n - 1) * nisan);
}

/* ---------- kare basi: birikenleri tuket ---------- */
function kareBasi(dt) {
  if (sonKare === G.kare) return;
  sonKare = G.kare;
  const z = simdi();
  if (!(dt > 0)) dt = 1 / 60;
  kumandaOku(z, dt);

  for (let i = 0; i < uzunKodlar.length; i++) {
    const k = uzunKodlar[i];
    if (k.down && !k.uzunOldu && z - k.t0 >= UZUN_MS) {
      k.uzunOldu = true;
      for (let j = 0; j < k.uzun.length; j++) { const a = k.uzun[j]; if (fizSayi[a]++ === 0) biriken[a]++; }
    }
  }
  for (let i = 0; i < N; i++) {
    const fiz = fizSayi[i] > 0, d = fiz || sanalD[i] > 0.5 || (i === KOS && padKos);
    const b = d || biriken[i] > 0;                                    // kare icinde basilip birakilan tus da bir kare basili sayilir
    kenar[i] = (biriken[i] > 0 || (d && !onceki[i])) ? 1 : 0;
    birakti[i] = (basili[i] && !b) ? 1 : 0;
    basili[i] = b ? 1 : 0; onceki[i] = d ? 1 : 0;
    analogD[i] = b ? (!fiz && sanalD[i] > 0 ? Math.min(1, sanalD[i]) : 1) : 0;
    biriken[i] = 0;
  }
  // analog tetik: eylemin tek kaynagi kumanda tetigiyse basma miktari
  for (let p = 6; p <= 7; p++) {
    const k = padDown[p] ? kodlar.get(PADKOD[p]) : null;
    if (k && k.down) for (let j = 0; j < k.duz.length; j++) { const a = k.duz[j]; if (fizSayi[a] === 1 && !(sanalD[a] > 0.5)) analogD[a] = k.an; }
  }

  // hareket ekseni
  let x = (basili[SAG] ? 1 : 0) - (basili[SOL] ? 1 : 0) + padX + sanalEX;
  let zz = (basili[GERI] ? 1 : 0) - (basili[ILERI] ? 1 : 0) + padZ + sanalEZ;
  const m = Math.hypot(x, zz);
  if (m > 1) { x /= m; zz /= m; }
  eksen.x = x; eksen.z = zz; eksen.sag = x; eksen.ileri = zz ? -zz : 0;

  // bakis
  const a = G.ayar || {};
  const h = (a.hassasiyet != null ? a.hassasiyet : 1) * ((fareX || fareY || dokX || dokY) ? bakisCarpani() : 1);
  let dx = -(fareX * FARE_RAD + dokX * DOK_RAD) * h + padDx;
  let dy = -(fareY * FARE_RAD + dokY * DOK_RAD) * h + padDy;
  if (a.tersY) dy = -dy;
  bakis.dx = dx + sanalBX; bakis.dy = dy + sanalBY;
  fareX = fareY = dokX = dokY = sanalBX = sanalBY = 0;

  teker = tekerBiriken + sanalTeker; tekerBiriken = 0; sanalTeker = 0;
}

/* ---------- modul ---------- */
let duzen = null;                       // klavye duzeni (tus adlari icin)

const girdi = {
  ad: 'girdi',
  EYLEMLER, EYLEM_ADLARI,
  eksen, bakis,

  kur() {
    baglariKur();
    olay.on('ayar', (v) => { if (v && v.ad === 'tuslar') baglariKur(); });
    olay.on('durum', (v) => {
      // menuye / sonuc ekranina donunce imleci birak; mac bitince basili kalmis sanal tuslari temizle
      if (v && (v.yeni === 'menu' || v.yeni === 'bitti')) { serbest(); sanalD.fill(0); sanalEX = sanalEZ = 0; padKos = false; }
    });
    if (typeof window === 'undefined' || dinleniyor) return;
    dinleniyor = true;
    window.addEventListener('keydown', tusBas, false);
    window.addEventListener('keyup', tusBirak, false);
    document.addEventListener('mousedown', fareBas, false);
    document.addEventListener('mouseup', fareBirak, false);
    document.addEventListener('mousemove', fareOyna, false);
    document.addEventListener('wheel', tekerDon, { passive: false });
    document.addEventListener('contextmenu', (e) => { if (e.target === G.tuval || kilitli) e.preventDefault(); }, false);
    document.addEventListener('pointerlockchange', kilitDegisti, false);
    document.addEventListener('pointerlockerror', () => { kilitBekliyor = true; }, false);
    window.addEventListener('blur', odakGitti, false);
    document.addEventListener('visibilitychange', () => { if (document.hidden) odakGitti(); }, false);
    window.addEventListener('beforeunload', cikisUyar, false);
    window.addEventListener('gamepadconnected', () => { padVar = true; }, false);
    try {
      if (navigator.keyboard && navigator.keyboard.getLayoutMap) navigator.keyboard.getLayoutMap().then((m) => { duzen = m; }, () => {});
    } catch (_) { /* desteklenmiyor */ }
  },

  macBasla() { sanalD.fill(0); sanalEX = sanalEZ = sanalBX = sanalBY = 0; biriken.fill(0); padKos = false; yavas = 1; yavasHedef = null; },
  guncelle(dt) { kareBasi(dt); },
  gec(dt) { kareBasi(dt); },

  // basili mi (bu kare)
  eylem(ad) { const i = SIRA[ad]; return i !== undefined && basili[i] === 1; },
  // bu kare basildi mi (kenar)
  basildi(ad) { const i = SIRA[ad]; return i !== undefined && kenar[i] === 1; },
  // bu kare birakildi mi
  birakildi(ad) { const i = SIRA[ad]; return i !== undefined && birakti[i] === 1; },
  // 0..1: kumanda tetigi / sanal analog deger (klavye-fare icin 0 ya da 1). Arac gazi/freni icin.
  analog(ad) { const i = SIRA[ad]; return i !== undefined ? analogD[i] : 0; },

  /* Dokunmatik ve test icin sanal girdi.
     sanal('<eylem>', true|false|0..1) : eylemi basili tut / birak (ayni kare icinde bas-birak da bir kenar uretir)
     sanal('eksenX', −1..1), sanal('eksenZ', −1..1) : hareket (z: −1 ileri); degistirilene kadar kalir
     sanal('bakisX', rad), sanal('bakisY', rad) : bu kareye EKLENEN donus (bakis.dx/dy ile ayni isaret; hassasiyet uygulanmaz)
     sanal('tekerlek', ±n) : tekerlek centigi */
  sanal(ad, v) {
    const i = SIRA[ad];
    if (i !== undefined) {
      const y = v === true ? 1 : (v ? +v || 0 : 0);
      if (y > 0.5 && !(sanalD[i] > 0.5)) biriken[i]++;
      sanalD[i] = y;
      return;
    }
    v = +v || 0;
    if (ad === 'eksenX') sanalEX = v < -1 ? -1 : v > 1 ? 1 : v;
    else if (ad === 'eksenZ') sanalEZ = v < -1 ? -1 : v > 1 ? 1 : v;
    else if (ad === 'bakisX') sanalBX += v;
    else if (ad === 'bakisY') sanalBY += v;
    else if (ad === 'tekerlek') sanalTeker += v;
  },
  // dokunmatik bakis: parmak hareketi ekran pikseli olarak (saga +, asagi +); hassasiyet, nisan ve tersY uygulanir
  sanalBakis(px, py) { dokX += +px || 0; dokY += +py || 0; if (cihaz !== 'dokunmatik') cihazAyarla('dokunmatik'); },
  // bir kareligine eylem kenari (dugmeye dokunma): sanal(ad,true) + sanal(ad,false) ile ayni
  vur(ad) { const i = SIRA[ad]; if (i !== undefined) biriken[i]++; },

  kilitle, serbest,
  get kilitli() { return kilitli; },
  get cihaz() { return cihaz; },             // 'klavye' | 'kumanda' | 'dokunmatik' (son kullanilan)
  get tekerlek() { return teker; },          // bu karedeki centik sayisi (+ yukari)
  get kumanda() { return padVar; },

  // tus atama ekrani: siradaki tus / fare dugmesi / tekerlek / kumanda dugmesinin kodunu verir (Esc → null)
  sonrakiTus() {
    return new Promise((coz) => { if (yakala) yakala(null); yakala = coz; });
  },
  tusIptal() { if (yakala) yakalaBitir(null); },
  tusAdi(kod) { return tusAdi(kod, duzen); },
  // eylemin atamalari (kod dizisi)
  atama(ad) { const t = G.ayar && G.ayar.tuslar; return ((t && t[ad]) || VARSAYILAN_TUSLAR[ad] || []).slice(); },
  // ipucu metni: kullanilan cihaza gore eylemin ilk tusunun adi ("F", "X / □ (basılı tut)"); dokunmatikte ''
  ipucu(ad) {
    if (cihaz === 'dokunmatik') return '';
    const t = G.ayar && G.ayar.tuslar, l = (t && t[ad]) || VARSAYILAN_TUSLAR[ad];
    if (!l) return '';
    const pad = cihaz === 'kumanda';
    for (let i = 0; i < l.length; i++) if (kumandaKodu(l[i]) === pad) return tusAdi(l[i], duzen);
    return l.length ? tusAdi(l[0], duzen) : '';
  },

  // titresim: kumanda motoru + telefon (ayar.titresim). guc 0..1, sure sn
  titre(guc, sure) {
    if (G.ayar && G.ayar.titresim === false) return;
    guc = Math.min(1, Math.max(0, guc == null ? 0.5 : guc)); sure = Math.min(2, Math.max(0.02, sure || 0.12));
    try {
      if (cihaz === 'kumanda' && aktifPad && aktifPad.vibrationActuator && aktifPad.vibrationActuator.playEffect) {
        const p = aktifPad.vibrationActuator.playEffect('dual-rumble', { duration: sure * 1000, strongMagnitude: guc, weakMagnitude: Math.min(1, guc * 1.3) });
        if (p && p.catch) p.catch(() => {});
      } else if (cihaz === 'dokunmatik' && typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(Math.round(sure * 1000 * (0.4 + 0.6 * guc)));
    } catch (_) { /* desteklenmiyor */ }
  },

  // hepsini birak (menu acilirken vb.)
  birak() { fizikselBirak(); sanalD.fill(0); sanalEX = sanalEZ = 0; },
};

export default girdi;
