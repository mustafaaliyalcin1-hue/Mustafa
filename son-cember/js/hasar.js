// SON CEMBER · hasar: Savasci yapisi, hasar/zirh/olum, isabet kutulari, patlama alani, iyilesme ve plaka takma.
//
// HASAR AKISI
//   ver({hedef, kaynak, miktar, bolge, nokta, yon, silah, zirhDeler})
//     miktar = GOVDE hasari (mesafe azalmasi uygulanmis). Kafa/uzuv carpanini BU MODUL uygular (silah verisinden);
//     carpan zaten uygulandiysa `carpansiz:true` ver. silah: silah id'si, w ya da 'gaz'|'dusme'|'parca'|'roket'|'arac'|'yumruk'...
//     hedef yerelse hemen uygulanir. Degilse `agOyun.hasarGonder(paket)` ile sahibine gider ve atana aninda his vermek icin
//     `isabet` olayi `tahmini:true` ile yayilir (uzak hedef burada OLDURULMEZ; olum sahibinden gelir).
//   uygula(p)  agdan gelen paket: p.kesin yoksa "benim savascima hasar istegi", p.kesin varsa sahibinin kesin sonucu
//     (`paket(isabetOlayi)` uretir; agOyun: hedef.yerel && !tahmini olan her `isabet`i yayar, alan taraf uygula(p) cagirir).
//   isabet olayi (sozlesmeye ek alanlar): canHasar, zirhHasar, plakaKirildi, kafa, canSon, zirhSon, tahmini.
//     Olay nesneleri halka havuzundandir (32); saklayacaksan kopyala.
// ISABET KUTULARI: kafa kuresi + 2 govde + 2 kol + 2 bacak kapsulu; ayakta/comelme/kayma arasinda yumusak gecis, egilme (yatis) dahil.
// SURELI ISLER: iyilestir/plakaTak → olay `iyiles {s, tur, asama:'basla'|'bitti'|'iptal', sure}`, `plaka {s, asama, sure}`.
//   Hareket iptal etmez; ates (olay `ates`), olum, yuzme/atlayis iptal eder. Ilerleme: islem(s) → {tur, oran, kalan, sure}|null.
import { G, olay, THREE } from './cekirdek.js';

const V3 = THREE.Vector3;
const PLAKA = 50, ZIRH_AZAMI = 150, CAN_AZAMI = 100;
const GOZ_AYAKTA = 1.62, GOZ_COMEL = 1.05, GOZ_KAYMA = 0.75;
const EGILME = 0.3;                    // tam egilmede gozun yana kaymasi (m)

/* ---------- isabet kutusu tablolari: [ax, ay, af, bx, by, bf, r, egilmeAgirligi]  (x saga, y yukari, f ileri) ---------- */
const BOLGE = ['kafa', 'govde', 'govde', 'uzuv', 'uzuv', 'uzuv', 'uzuv'];
const N = 7, S = 8;
const AYAKTA = new Float32Array([
  0, 1.66, 0.02, 0, 1.66, 0.02, 0.125, 1,            // kafa (kure)
  0, 1.18, 0, 0, 1.40, 0, 0.2, 0.6,                  // gogus
  0, 0.92, 0, 0, 1.10, 0, 0.17, 0.15,                // karin + kalca
  -0.27, 1.42, 0.02, -0.14, 1.22, 0.34, 0.065, 0.7,  // sol kol (silahi tutar)
  0.27, 1.42, 0.02, 0.14, 1.22, 0.34, 0.065, 0.7,    // sag kol
  -0.1, 0.80, 0, -0.11, 0.11, 0, 0.11, 0,          // sol bacak
  0.1, 0.80, 0, 0.11, 0.11, 0, 0.11, 0,            // sag bacak
]);
const COMEL = new Float32Array([
  0, 1.09, 0.08, 0, 1.09, 0.08, 0.125, 1,
  0, 0.68, 0.02, 0, 0.86, 0.06, 0.2, 0.6,
  0, 0.42, -0.06, 0, 0.58, -0.02, 0.17, 0.15,
  -0.27, 0.88, 0.08, -0.14, 0.72, 0.38, 0.065, 0.7,
  0.27, 0.88, 0.08, 0.14, 0.72, 0.38, 0.065, 0.7,
  -0.11, 0.42, 0.02, -0.12, 0.11, 0.26, 0.11, 0,
  0.11, 0.36, -0.02, 0.12, 0.11, -0.3, 0.11, 0,
]);
const KAYMA = new Float32Array([
  0, 0.78, -0.28, 0, 0.78, -0.28, 0.125, 1,
  0, 0.46, -0.12, 0, 0.60, -0.2, 0.2, 0.6,
  0, 0.26, 0.08, 0, 0.34, 0.0, 0.17, 0.15,
  -0.27, 0.62, -0.14, -0.14, 0.56, 0.2, 0.065, 0.7,
  0.27, 0.62, -0.14, 0.14, 0.56, 0.2, 0.065, 0.7,
  -0.1, 0.22, 0.2, -0.11, 0.14, 0.85, 0.11, 0,
  0.1, 0.22, 0.2, 0.11, 0.14, 0.85, 0.11, 0,
]);

/* ---------- modul duzeyi gecici degerler (kare basina bellek ayirma yok) ---------- */
const _a = new V3(), _b = new V3(), _c = new V3();
const isinSonuc = { s: null, mesafe: 0, bolge: 'govde', nokta: new V3() };
const nesneSonuc = { n: null, mesafe: 0, nokta: new V3() };
const islemSonuc = { tur: '', oran: 0, kalan: 0, sure: 0 };
const OLAY_N = 32;
const olayHavuz = [];
for (let i = 0; i < OLAY_N; i++) {
  olayHavuz.push({ hedef: null, kaynak: null, miktar: 0, bolge: 'govde', nokta: new V3(), yon: new V3(), zirh: false, zirhKirildi: false,
    oldu: false, silah: null, canHasar: 0, zirhHasar: 0, plakaKirildi: false, kafa: false, canSon: 0, zirhSon: 0, tahmini: false });
}
let olayI = 0;
const nesneler = [];

/* ---------- kucuk yardimcilar ---------- */
function coz(x) { return (x && typeof x === 'object') ? x : (x != null ? G.savasciBul(x) : null); }
function silahId(x) { return (x && typeof x === 'object') ? x.id : (x != null ? x : null); }
function ozel(s) {
  let g = s.g || (s.g = {});
  g = g.hasar || (g.hasar = { c: 0, k: 0, t: -1e9, it: null, ib: 0, is: 0, seri: false, koruma: -1, olumsuz: false, olumZaman: -1 });
  return g;
}
function durusHedef(s, g) {           // hedef comelme (hc) ve kayma (hk) oranlari
  const d = s.durus;
  g.hc = (d === 'comel' || d === 'kayma' || d === 'arac') ? 1 : 0;
  g.hk = d === 'kayma' ? 1 : 0;
}
function durusTaze(s) {               // yumusatilmis degerler bayatsa (guncelle calismiyorsa) hedefe otur
  const g = ozel(s);
  if (Math.abs(G.zaman - g.t) > 0.12) { durusHedef(s, g); g.c = g.hc; g.k = g.hk; }
  return g;
}
function gozY(g) {
  const y = GOZ_AYAKTA + (GOZ_COMEL - GOZ_AYAKTA) * g.c;
  return y + (GOZ_KAYMA - y) * g.k;
}
function dusmanMi(a, b) {
  const m = G.m.mod;
  if (m && m.dusman) return !!m.dusman(a, b);
  return a.takim == null || b.takim == null || a.takim !== b.takim;
}
function carpan(bolge, sid) {
  if (bolge !== 'kafa' && bolge !== 'uzuv') return 1;
  const sv = G.m.silahVeri, v = sv && sv.silahlar && sv.silahlar[sid];
  if (bolge === 'kafa') {
    if (v) return v.kafa;
    if (sid === 'yumruk' && sv && sv.sabit) return sv.sabit.yumruk.kafa;
    return sid ? 1.5 : 1;
  }
  return v ? v.uzuv : 0.85;
}

/* ---------- isin–kure / isin–kapsul (analitik; d birim vektor). Donus: mesafe ya da -1 ---------- */
function isinKure(ox, oy, oz, dx, dy, dz, cx, cy, cz, r) {
  const x = ox - cx, y = oy - cy, z = oz - cz;
  const b = x * dx + y * dy + z * dz, c = x * x + y * y + z * z - r * r;
  if (c <= 0) return 0;                       // cikis noktasi icinde
  if (b > 0) return -1;
  const h = b * b - c;
  return h < 0 ? -1 : -b - Math.sqrt(h);
}
function isinKapsul(ox, oy, oz, dx, dy, dz, ax, ay, az, bx, by, bz, r) {
  const bax = bx - ax, bay = by - ay, baz = bz - az;
  const oax = ox - ax, oay = oy - ay, oaz = oz - az;
  const baba = bax * bax + bay * bay + baz * baz;
  const bard = bax * dx + bay * dy + baz * dz;
  const baoa = bax * oax + bay * oay + baz * oaz;
  const rdoa = dx * oax + dy * oay + dz * oaz;
  const oaoa = oax * oax + oay * oay + oaz * oaz;
  const a = baba - bard * bard;
  let b = baba * rdoa - baoa * bard;
  let c = baba * oaoa - baoa * baoa - r * r * baba;
  let h = b * b - a * c;
  if (a > 1e-9 && h >= 0) {
    const t = (-b - Math.sqrt(h)) / a;
    const y = baoa + t * bard;
    if (y > 0 && y < baba) return t >= 0 ? t : (c <= 0 ? 0 : -1);   // govde (silindir) kismi
    // uclardaki yarim kureler
    const ux = y <= 0 ? oax : ox - bx, uy = y <= 0 ? oay : oy - by, uz = y <= 0 ? oaz : oz - bz;
    b = dx * ux + dy * uy + dz * uz; c = ux * ux + uy * uy + uz * uz - r * r; h = b * b - c;
    if (h > 0) { const t2 = -b - Math.sqrt(h); return t2 >= 0 ? t2 : (c <= 0 ? 0 : -1); }
    return -1;
  }
  if (a <= 1e-9) {                            // isin eksene kosut: iki uc kuresi
    const t1 = isinKure(ox, oy, oz, dx, dy, dz, ax, ay, az, r), t2 = isinKure(ox, oy, oz, dx, dy, dz, bx, by, bz, r);
    return t1 < 0 ? t2 : (t2 < 0 ? t1 : Math.min(t1, t2));
  }
  return -1;
}

function haricMi(s, haric) {
  if (haric == null) return false;
  if (haric === s || haric === s.id) return true;
  if (Array.isArray(haric)) { for (let i = 0; i < haric.length; i++) if (haric[i] === s || haric[i] === s.id) return true; }
  return false;
}

// tek savasciya isin: en yakin kutu. Donus mesafe (yoksa -1); bolge indisi _kutu'da
let _kutu = 0;
function isinTek(s, ox, oy, oz, dx, dy, dz, max) {
  const g = durusTaze(s), p = s.pos;
  // kaba eleme: govdeyi saran kure
  const my = p.y + 0.9 - 0.35 * g.c;
  const ex = p.x - ox, ey = my - oy, ez = p.z - oz;
  const iz = ex * dx + ey * dy + ez * dz;
  if (iz < -1.3 || iz > max + 1.3) return -1;
  if (ex * ex + ey * ey + ez * ez - iz * iz > 1.69) return -1;
  const sn = Math.sin(s.yon), cs = Math.cos(s.yon);
  const rx = cs, rz = -sn, fx = -sn, fz = -cs;            // sag ve ileri (yon 0 → −z)
  const c = g.c, k = g.k, yat = (s.yatis || 0) * EGILME;
  let en = -1;
  for (let i = 0; i < N; i++) {
    const o = i * S;
    let ax = AYAKTA[o] + (COMEL[o] - AYAKTA[o]) * c, ay = AYAKTA[o + 1] + (COMEL[o + 1] - AYAKTA[o + 1]) * c, af = AYAKTA[o + 2] + (COMEL[o + 2] - AYAKTA[o + 2]) * c;
    let bx = AYAKTA[o + 3] + (COMEL[o + 3] - AYAKTA[o + 3]) * c, by = AYAKTA[o + 4] + (COMEL[o + 4] - AYAKTA[o + 4]) * c, bf = AYAKTA[o + 5] + (COMEL[o + 5] - AYAKTA[o + 5]) * c;
    if (k > 0) {
      ax += (KAYMA[o] - ax) * k; ay += (KAYMA[o + 1] - ay) * k; af += (KAYMA[o + 2] - af) * k;
      bx += (KAYMA[o + 3] - bx) * k; by += (KAYMA[o + 4] - by) * k; bf += (KAYMA[o + 5] - bf) * k;
    }
    const r = AYAKTA[o + 6] + (COMEL[o + 6] - AYAKTA[o + 6]) * c, e = yat * AYAKTA[o + 7];
    ax += e; bx += e;
    const wax = p.x + rx * ax + fx * af, way = p.y + ay, waz = p.z + rz * ax + fz * af;
    let t;
    if (i === 0) t = isinKure(ox, oy, oz, dx, dy, dz, wax, way, waz, r);
    else t = isinKapsul(ox, oy, oz, dx, dy, dz, wax, way, waz, p.x + rx * bx + fx * bf, p.y + by, p.z + rz * bx + fz * bf, r);
    if (t >= 0 && t <= max && (en < 0 || t < en)) { en = t; _kutu = i; }
  }
  return en;
}

/* ---------- hasarin uygulanmasi ---------- */
function olayAl() { const e = olayHavuz[olayI]; olayI = (olayI + 1) % OLAY_N; return e; }

function olumIsle(s, katil, sid, kafa, nokta) {
  if (!s.canli) return;
  const g = ozel(s);
  s.canli = false; s.can = 0;
  s.tetik = false; s.nisan = 0; s.doluyor = false; s.kosuyor = false;
  if (g.it) islemBitir(s, g, 'iptal');
  g.olumZaman = G.zaman;
  // katil yoksa (gaz, dusme) son 10 sn icinde vuran sayilir
  if ((!katil || katil === s) && s.sonHasar && s.sonHasar.kaynak && s.sonHasar.kaynak !== s && G.zaman - (s.sonHasar.kaynakZaman || -1e9) < 10) katil = s.sonHasar.kaynak;
  if (katil === s) katil = null;
  if (katil) katil.oldurme = (katil.oldurme || 0) + 1;
  const mac = G.mac;
  if (mac && mac.mod === 'br') { let n = 0; const l = G.savascilar; for (let i = 0; i < l.length; i++) if (l[i].canli) n++; mac.sag = n; }
  _c.copy(nokta || s.pos); if (!nokta) _c.y += 1;
  olay.yay('olum', { kurban: s, katil: katil || null, silah: sid, kafa: !!kafa, nokta: _c.clone() });
  olay.yay('oldurme:akisi', { katil: katil || null, kurban: s, silah: sid, kafa: !!kafa });
}

// hedefin can/zirhini dusur, olayi yay. miktar SON hasardir. tahmin: uzak hedef (oldurme yok)
function isle(hedef, kaynak, miktar, bolge, nokta, yon, sid, zirhDeler, tahmin) {
  const g = ozel(hedef);
  const zirhOnce = hedef.zirh || 0;
  let zh = 0;
  if (!zirhDeler && zirhOnce > 0) { zh = Math.min(zirhOnce, miktar); hedef.zirh = zirhOnce - zh; if (hedef.zirh < 0.01) hedef.zirh = 0; }
  let ch = Math.min(miktar - zh, hedef.can);
  if (ch < 0) ch = 0;
  let can = hedef.can - ch;
  if (can < 0.01) can = 0;
  const olumcul = can <= 0;
  if (olumcul && (tahmin || g.olumsuz || (hedef === G.ben && G.mac && G.mac.mod === 'poligon'))) { can = Math.min(hedef.can, 1); ch = hedef.can - can; }
  hedef.can = can;
  const oldu = olumcul && !g.olumsuz && !(hedef === G.ben && G.mac && G.mac.mod === 'poligon');
  const sh = hedef.sonHasar || (hedef.sonHasar = { kaynak: null, zaman: -1e9 });
  sh.zaman = G.zaman; sh.silah = sid; sh.bolge = bolge;
  if (kaynak && kaynak !== hedef) { sh.kaynak = kaynak; sh.kaynakZaman = G.zaman; kaynak.hasarToplam = (kaynak.hasarToplam || 0) + zh + ch; }

  const e = olayAl();
  e.hedef = hedef; e.kaynak = kaynak || null; e.miktar = zh + ch; e.bolge = bolge; e.silah = sid;
  if (nokta) e.nokta.copy(nokta); else { e.nokta.copy(hedef.pos); e.nokta.y += 1.1; }
  if (yon) e.yon.copy(yon); else if (kaynak && kaynak !== hedef) { e.yon.subVectors(hedef.pos, kaynak.pos); if (e.yon.lengthSq() > 1e-8) e.yon.normalize(); else e.yon.set(0, -1, 0); } else e.yon.set(0, -1, 0);
  e.zirh = zh > 0; e.zirhHasar = zh; e.canHasar = ch;
  e.zirhKirildi = zirhOnce > 0 && hedef.zirh <= 0;
  e.plakaKirildi = Math.ceil(zirhOnce / PLAKA - 1e-6) > Math.ceil(hedef.zirh / PLAKA - 1e-6);
  e.oldu = oldu; e.kafa = bolge === 'kafa'; e.canSon = hedef.can; e.zirhSon = hedef.zirh; e.tahmini = !!tahmin;
  if (oldu && !tahmin) {
    // once isabet (kan, vurus isareti), sonra olum
    olay.yay('isabet', e);
    olumIsle(hedef, kaynak, sid, e.kafa, e.nokta);
  } else olay.yay('isabet', e);
  return zh + ch;
}

function gecerli(hedef, kaynak) {
  if (!hedef || !hedef.canli || hedef.durus === 'ucakta') return false;
  if (G.durum === 'bitti' || G.durum === 'menu') return false;
  if (kaynak && kaynak !== hedef && !dusmanMi(kaynak, hedef)) return false;     // dost atesi yok
  const g = ozel(hedef);
  if (g.koruma > G.zaman && kaynak !== hedef) return false;                     // dogus korumasi
  return true;
}

/* ---------- sureli isler ---------- */
function islemBitir(s, g, asama) {
  const tur = g.it; g.it = null;
  if (tur === 'plaka') olay.yay('plaka', { s, asama, sure: g.is });
  else olay.yay('iyiles', { s, tur, asama, sure: g.is });
}
function islemBasla(s, g, tur, sure, seri) {
  if (g.it && g.it !== tur) islemBitir(s, g, 'iptal');
  g.it = tur; g.ib = G.zaman; g.is = sure; g.seri = !!seri;
  if (tur === 'plaka') olay.yay('plaka', { s, asama: 'basla', sure });
  else olay.yay('iyiles', { s, tur, asama: 'basla', sure });
}
function islemUygun(s) {
  const d = s.durus;
  return !!(s && s.canli && s.yerel !== false && d !== 'ucakta' && d !== 'dusus' && d !== 'parasut' && d !== 'yuzme' && d !== 'tirman');
}
function sure(ad, yedek) { const sb = G.m.silahVeri && G.m.silahVeri.sabit; return (sb && sb[ad] && sb[ad].sure) || yedek; }

const M = {
  ad: 'hasar',
  PLAKA, ZIRH_AZAMI, CAN_AZAMI,

  kur() {
    olay.on('ates', (e) => {            // ates sureli isi ve dogus korumasini bozar
      const s = e && e.s; if (!s || !s.g || !s.g.hasar) return;
      const g = s.g.hasar;
      if (g.it) islemBitir(s, g, 'iptal');
      g.koruma = -1;
    });
  },

  guncelle(dt) {
    const l = G.savascilar, z = G.zaman;
    const yenilenme = G.mac && (G.mac.mod === 'catisma' || G.mac.mod === 'poligon');
    const kc = 1 - Math.exp(-14 * dt), kk = 1 - Math.exp(-11 * dt);
    for (let i = 0; i < l.length; i++) {
      const s = l[i], g = ozel(s);
      durusHedef(s, g);
      if (z - g.t > 0.12) { g.c = g.hc; g.k = g.hk; } else { g.c += (g.hc - g.c) * kc; g.k += (g.hk - g.k) * kk; }
      g.t = z;
      if (!s.canli) continue;
      if (g.it) {
        if (!islemUygun(s)) islemBitir(s, g, 'iptal');
        else if (z >= g.ib + g.is) M._tamamla(s, g);
      }
      // catisma/poligon: 5 sn hasar almayinca can yenilenir (br'de yalniz sargi/ilk yardim)
      if (yenilenme && s.yerel !== false && s.can < CAN_AZAMI && z - s.sonHasar.zaman > 5) s.can = Math.min(CAN_AZAMI, s.can + 18 * dt);
    }
  },

  _tamamla(s, g) {
    const tur = g.it, env = s.env, sb = G.m.silahVeri && G.m.silahVeri.sabit;
    if (tur === 'plaka') {
      if (env.plaka > 0 && s.zirh < ZIRH_AZAMI) { env.plaka--; s.zirh = Math.min(ZIRH_AZAMI, s.zirh + PLAKA); }
      islemBitir(s, g, 'bitti');
      if (g.seri && env.plaka > 0 && s.zirh < ZIRH_AZAMI) islemBasla(s, g, 'plaka', sure('plaka', 1.8), true);
    } else if (tur === 'sargi') {
      if (env.sargi > 0) { env.sargi--; s.can = Math.min(CAN_AZAMI, s.can + ((sb && sb.sargi.can) || 25)); }
      islemBitir(s, g, 'bitti');
      if (g.seri && env.sargi > 0 && s.can < CAN_AZAMI) islemBasla(s, g, 'sargi', sure('sargi', 3), true);
    } else {
      if (env.ilkyardim > 0) { env.ilkyardim--; s.can = CAN_AZAMI; }
      islemBitir(s, g, 'bitti');
    }
  },

  /* ----- Savasci ----- */
  yeniSavasci(o) {
    o = o || {};
    const id = o.id != null ? o.id : 'ben';
    const tur = o.tur || 'bot';
    const s = {
      id, ad: o.ad || (tur === 'ben' ? 'Oyuncu' : 'Savaşçı'), tur, yerel: o.yerel != null ? !!o.yerel : tur !== 'uzak', takim: o.takim != null ? o.takim : id,
      pos: new V3(), hiz: new V3(), yon: 0, egim: 0, yatis: 0,
      durus: 'ayakta', yerde: true, zeminMalzeme: 'cim', boy: 1.8, yaricap: 0.35,
      can: CAN_AZAMI, zirh: 0, canli: true, bayginlik: 0,
      silahlar: [null, null], aktif: 0, nisan: 0, tetik: false, doluyor: false, kosuyor: false,
      env: { mermi: { hafif: 0, orta: 0, agir: 0, sacma: 0, roket: 0 }, plaka: 0, sargi: 0, ilkyardim: 0, bomba: { parca: 0, sis: 0, flas: 0 }, para: 0 },
      secBomba: 'parca', arac: null, oldurme: 0, hasarToplam: 0, sonHasar: { kaynak: null, zaman: -1e9, kaynakZaman: -1e9, silah: null, bolge: null },
      model: null, g: {},
    };
    if (o.pos) s.pos.copy(o.pos);
    ozel(s);
    return s;
  },

  // goz konumu (yumusatilmis durus + egilme). hedef verilmezse yeni vektor ayrilir
  goz(s, hedef) {
    hedef = hedef || new V3();
    const g = durusTaze(s), yat = (s.yatis || 0) * EGILME;
    hedef.set(s.pos.x + Math.cos(s.yon) * yat, s.pos.y + gozY(g) - Math.abs(yat) * 0.18, s.pos.z - Math.sin(s.yon) * yat);
    return hedef;
  },
  gozYuksekligi(s) { return gozY(durusTaze(s)); },
  // bakis yonu (birim): yon 0 → −z, + sola; egim + yukari
  bakis(s, hedef) {
    hedef = hedef || new V3();
    const ce = Math.cos(s.egim || 0);
    hedef.set(-Math.sin(s.yon) * ce, Math.sin(s.egim || 0), -Math.cos(s.yon) * ce);
    return hedef;
  },
  // bolgenin dunya konumu ('kafa'|'govde'|'bacak'): bot nisani, patlama, izleme kamerasi icin
  nokta(s, bolge, hedef) {
    hedef = hedef || new V3();
    const g = durusTaze(s), i = (bolge === 'kafa' ? 0 : bolge === 'bacak' ? 5 : 1) * S, c = g.c, k = g.k;
    // kutunun orta noktasi (bacakta iki bacagin ortasi: x = 0)
    let x = (AYAKTA[i] + AYAKTA[i + 3]) / 2, y = (AYAKTA[i + 1] + AYAKTA[i + 4]) / 2, f = (AYAKTA[i + 2] + AYAKTA[i + 5]) / 2;
    x += ((COMEL[i] + COMEL[i + 3]) / 2 - x) * c; y += ((COMEL[i + 1] + COMEL[i + 4]) / 2 - y) * c; f += ((COMEL[i + 2] + COMEL[i + 5]) / 2 - f) * c;
    x += ((KAYMA[i] + KAYMA[i + 3]) / 2 - x) * k; y += ((KAYMA[i + 1] + KAYMA[i + 4]) / 2 - y) * k; f += ((KAYMA[i + 2] + KAYMA[i + 5]) / 2 - f) * k;
    if (bolge === 'bacak') x = 0;
    x += (s.yatis || 0) * EGILME * AYAKTA[i + 7];
    const sn = Math.sin(s.yon), cs = Math.cos(s.yon);
    hedef.set(s.pos.x + cs * x - sn * f, s.pos.y + y, s.pos.z - sn * x - cs * f);
    return hedef;
  },

  /* ----- isin ----- */
  // en yakin savasci isabeti. haric: savasci | id | dizi. Donen nesne PAYLASILIR (saklayacaksan kopyala)
  isinSavasci(o, d, max, haric) {
    if (max == null) max = 1000;
    const l = G.savascilar, ox = o.x, oy = o.y, oz = o.z, dx = d.x, dy = d.y, dz = d.z;
    let en = max, bulunan = null, kutu = 0;
    for (let i = 0; i < l.length; i++) {
      const s = l[i];
      if (!s.canli || s.durus === 'ucakta' || haricMi(s, haric)) continue;
      const t = isinTek(s, ox, oy, oz, dx, dy, dz, en);
      if (t >= 0 && t <= en) { en = t; bulunan = s; kutu = _kutu; }
    }
    if (!bulunan) return null;
    isinSonuc.s = bulunan; isinSonuc.mesafe = en; isinSonuc.bolge = BOLGE[kutu];
    isinSonuc.nokta.set(ox + dx * en, oy + dy * en, oz + dz * en);
    return isinSonuc;
  },
  // tek savasciya isin (bot gorus denetimi, yumruk): → {s, mesafe, bolge, nokta}|null
  isinTek(s, o, d, max) {
    if (!s || !s.canli) return null;
    const t = isinTek(s, o.x, o.y, o.z, d.x, d.y, d.z, max == null ? 1000 : max);
    if (t < 0) return null;
    isinSonuc.s = s; isinSonuc.mesafe = t; isinSonuc.bolge = BOLGE[_kutu];
    isinSonuc.nokta.set(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t);
    return isinSonuc;
  },

  /* ----- hasar ----- */
  ver(h) {
    const hedef = coz(h.hedef), kaynak = coz(h.kaynak);
    if (!gecerli(hedef, kaynak)) return 0;
    const sid = silahId(h.silah), bolge = h.bolge || 'govde';
    let miktar = +h.miktar || 0;
    if (!(miktar > 0)) return 0;
    const ag = G.m.agOyun;
    const uzak = hedef.yerel === false && ag && ag.hasarGonder;
    if (uzak) {
      // sahibine gonder (ham miktar; carpani o uygular), burada yalniz tahmini his
      const p = h.nokta, y = h.yon;
      ag.hasarGonder({ hedef: hedef.id, kaynak: kaynak ? kaynak.id : null, miktar, bolge, silah: sid, zirhDeler: !!h.zirhDeler, carpansiz: !!h.carpansiz,
        nokta: p ? [p.x, p.y, p.z] : null, yon: y ? [y.x, y.y, y.z] : null });
    }
    if (!h.carpansiz) miktar *= carpan(bolge, sid);
    return isle(hedef, kaynak, miktar, bolge, h.nokta, h.yon, sid, !!h.zirhDeler, !!uzak);
  },

  // agdan gelen paket (bkz. dosya basi)
  uygula(p) {
    if (!p) return 0;
    const hedef = coz(p.hedef), kaynak = coz(p.kaynak);
    if (!hedef) return 0;
    const nokta = p.nokta ? (Array.isArray(p.nokta) ? _a.fromArray(p.nokta) : _a.copy(p.nokta)) : null;
    const yon = p.yon ? (Array.isArray(p.yon) ? _b.fromArray(p.yon) : _b.copy(p.yon)) : null;
    const sid = silahId(p.silah), bolge = p.bolge || 'govde';
    if (!p.kesin) {                                   // istek: yalniz kendi savascim icin
      if (hedef.yerel === false || !gecerli(hedef, kaynak)) return 0;
      let miktar = +p.miktar || 0;
      if (!(miktar > 0)) return 0;
      if (!p.carpansiz) miktar *= carpan(bolge, sid);
      return isle(hedef, kaynak, miktar, bolge, nokta, yon, sid, !!p.zirhDeler, false);
    }
    // kesin sonuc: durumu yaz, olaylari yay
    if (hedef.yerel !== false && hedef.tur !== 'uzak') return 0;       // kendi savascimin sonucunu ben urettim
    if (!hedef.canli) return 0;
    if (p.canSon != null) hedef.can = p.canSon;
    if (p.zirhSon != null) hedef.zirh = p.zirhSon;
    const tahminEdildi = kaynak && kaynak.yerel !== false;             // atan bendim: isabet zaten yayildi
    if (kaynak && kaynak !== hedef) {
      const sh = hedef.sonHasar; sh.kaynak = kaynak; sh.kaynakZaman = sh.zaman = G.zaman;
      if (!tahminEdildi) kaynak.hasarToplam = (kaynak.hasarToplam || 0) + (+p.miktar || 0);
    }
    if (!tahminEdildi) {
      const e = olayAl();
      e.hedef = hedef; e.kaynak = kaynak || null; e.miktar = +p.miktar || 0; e.bolge = bolge; e.silah = sid;
      if (nokta) e.nokta.copy(nokta); else { e.nokta.copy(hedef.pos); e.nokta.y += 1.1; }
      if (yon) e.yon.copy(yon); else e.yon.set(0, -1, 0);
      e.zirh = !!p.zirh; e.zirhKirildi = !!p.zirhKirildi; e.plakaKirildi = !!p.plakaKirildi; e.oldu = !!p.oldu; e.kafa = bolge === 'kafa';
      e.zirhHasar = +p.zirhHasar || 0; e.canHasar = +p.canHasar || 0; e.canSon = hedef.can; e.zirhSon = hedef.zirh; e.tahmini = false;
      olay.yay('isabet', e);
    }
    if (p.oldu) olumIsle(hedef, kaynak, sid, bolge === 'kafa', nokta);
    return +p.miktar || 0;
  },

  // isabet olayi → aga gidecek duz nesne (agOyun yayar; alan taraf uygula(p) cagirir)
  paket(e) {
    return { kesin: 1, hedef: e.hedef.id, kaynak: e.kaynak ? e.kaynak.id : null, miktar: Math.round(e.miktar * 10) / 10, bolge: e.bolge, silah: e.silah,
      nokta: [+e.nokta.x.toFixed(2), +e.nokta.y.toFixed(2), +e.nokta.z.toFixed(2)], yon: [+e.yon.x.toFixed(3), +e.yon.y.toFixed(3), +e.yon.z.toFixed(3)],
      zirh: e.zirh ? 1 : 0, zirhKirildi: e.zirhKirildi ? 1 : 0, plakaKirildi: e.plakaKirildi ? 1 : 0, oldu: e.oldu ? 1 : 0,
      zirhHasar: Math.round(e.zirhHasar * 10) / 10, canHasar: Math.round(e.canHasar * 10) / 10, canSon: Math.round(e.canSon * 10) / 10, zirhSon: Math.round(e.zirhSon * 10) / 10 };
  },

  // patlama: mesafe azalmasi + gorus hatti. sec: {ic (tam hasar yaricapi), zirhDeler, kendine (kendi hasar carpani .7)}. Donus: toplam hasar
  alan(nokta, yaricap, miktar, kaynak, silah, sec) {
    kaynak = coz(kaynak);
    const nx = nokta.x, ny = nokta.y, nz = nokta.z;       // icerideki cagrilar (zincirleme patlama) gecicileri ezebilir
    const ic = sec && sec.ic != null ? sec.ic : yaricap * 0.22;
    const kendine = sec && sec.kendine != null ? sec.kendine : 0.7;
    const fz = G.m.fizik, l = G.savascilar;
    let toplam = 0;
    for (let i = 0; i < l.length; i++) {
      const s = l[i];
      if (!s || !s.canli || s.durus === 'ucakta') continue;
      const p = s.pos, g = durusTaze(s), ust = gozY(g) + 0.1;
      const dx = p.x - nx, dz = p.z - nz;
      if (dx * dx + dz * dz > (yaricap + 0.4) * (yaricap + 0.4)) continue;
      const yy = Math.max(p.y + 0.15, Math.min(p.y + ust, ny));        // govde ekseninde patlamaya en yakin yukseklik
      const dy = yy - ny, m = Math.sqrt(dx * dx + dy * dy + dz * dz) - 0.25;
      if (m > yaricap) continue;
      let oran = 1;
      if (fz && fz.gorus && m > 0.6) {
        _a.set(nx, ny + 0.2, nz);
        _b.set(p.x, p.y + ust * 0.62, p.z);
        if (!fz.gorus(_a, _b)) {
          _a.set(nx, ny + 0.2, nz); _b.set(p.x, p.y + ust, p.z);
          if (!fz.gorus(_a, _b)) {
            _a.set(nx, ny + 0.2, nz); _b.set(p.x, p.y + 0.25, p.z);
            if (!fz.gorus(_a, _b)) continue;                           // tam siper
            oran = 0.45;                                               // yalniz ayaklar acikta
          } else oran = 0.7;
        }
      }
      const t = m <= ic ? 0 : (m - ic) / Math.max(0.01, yaricap - ic);
      let hasar = miktar * (0.14 + 0.86 * Math.pow(1 - t, 1.3)) * oran;
      if (s === kaynak) hasar *= kendine;
      _a.set(p.x, p.y + ust * 0.62, p.z);
      _b.set(dx, (p.y + ust * 0.62) - ny, dz);
      if (_b.lengthSq() > 1e-6) _b.normalize(); else _b.set(0, 1, 0);
      toplam += M.ver({ hedef: s, kaynak, miktar: hasar, bolge: 'govde', nokta: _a, yon: _b, silah, zirhDeler: !!(sec && sec.zirhDeler), carpansiz: true });
    }
    // kayitli nesneler (varil, arac, hedef tahtasi)
    for (let i = nesneler.length - 1; i >= 0; i--) {
      if (i >= nesneler.length) continue;
      const n = nesneler[i], p = n.pos;
      if (!p || !n.vur) continue;
      const dx = p.x - nx, dy = p.y - ny, dz = p.z - nz;
      const m = Math.sqrt(dx * dx + dy * dy + dz * dz) - (n.r || 0.5);
      if (m > yaricap) continue;
      const t = m <= ic ? 0 : (m - ic) / Math.max(0.01, yaricap - ic);
      try { n.vur({ miktar: miktar * (0.14 + 0.86 * Math.pow(1 - t, 1.3)), kaynak, silah: silahId(silah), patlama: true, nokta: _a.set(nx, ny, nz) }); } catch (e) { (G.hatalar || []).push('hasar: nesne.vur: ' + (e && e.message)); }
    }
    return toplam;
  },

  /* ----- hasar alabilen nesneler: n = {pos:{x,y,z} (merkez), r, vur({miktar, kaynak, silah, patlama, nokta})} ----- */
  // `alan` bunlara da hasar verir. Mermi isabeti icin sahibi `vurus` olayini (fizik etiketi) dinler ya da isinNesne kullanir.
  // vur() icinde hemen yeni patlama baslatma (bir sonraki kareye ertele): zincirleme ayni karede ic ice girmesin.
  nesneEkle(n) { if (n && nesneler.indexOf(n) < 0) nesneler.push(n); return n; },
  nesneSil(n) { const i = nesneler.indexOf(n); if (i >= 0) nesneler.splice(i, 1); },
  isinNesne(o, d, max) {
    if (max == null) max = 1000;
    let en = max, b = null;
    for (let i = 0; i < nesneler.length; i++) {
      const n = nesneler[i], p = n.pos; if (!p) continue;
      const t = isinKure(o.x, o.y, o.z, d.x, d.y, d.z, p.x, p.y, p.z, n.r || 0.5);
      if (t >= 0 && t < en) { en = t; b = n; }
    }
    if (!b) return null;
    nesneSonuc.n = b; nesneSonuc.mesafe = en; nesneSonuc.nokta.set(o.x + d.x * en, o.y + d.y * en, o.z + d.z * en);
    return nesneSonuc;
  },

  /* ----- iyilesme ve plaka ----- */
  // tur verilmezse: can < 50 ve ilk yardim varsa o, yoksa sargi. sec.seri: bitince (gerekiyorsa) yenisine basla. Donus: basladi mi
  iyilestir(s, tur, sec) {
    if (!islemUygun(s) || s.can >= CAN_AZAMI) return false;
    const env = s.env;
    if (!tur) tur = (env.ilkyardim > 0 && (s.can < 50 || env.sargi <= 0)) ? 'ilkyardim' : 'sargi';
    if (tur !== 'sargi' && tur !== 'ilkyardim') return false;
    if (!(env[tur] > 0)) return false;
    const g = ozel(s);
    if (g.it === tur) return true;
    islemBasla(s, g, tur, sure(tur, tur === 'sargi' ? 3 : 6), sec && sec.seri);
    return true;
  },
  plakaTak(s, sec) {
    if (!islemUygun(s) || s.zirh >= ZIRH_AZAMI || !(s.env.plaka > 0)) return false;
    const g = ozel(s);
    if (g.it === 'plaka') return true;
    islemBasla(s, g, 'plaka', sure('plaka', 1.8), sec && sec.seri);
    return true;
  },
  iptal(s) { const g = s && s.g && s.g.hasar; if (g && g.it) { islemBitir(s, g, 'iptal'); return true; } return false; },
  // suren is: {tur:'sargi'|'ilkyardim'|'plaka', oran 0..1, kalan sn, sure}|null (paylasilan nesne)
  islem(s) {
    const g = s && s.g && s.g.hasar;
    if (!g || !g.it) return null;
    islemSonuc.tur = g.it; islemSonuc.sure = g.is;
    islemSonuc.oran = Math.max(0, Math.min(1, (G.zaman - g.ib) / g.is));
    islemSonuc.kalan = Math.max(0, g.ib + g.is - G.zaman);
    return islemSonuc;
  },
  plakaSayisi(s) { return Math.ceil((s.zirh || 0) / PLAKA - 1e-6); },      // dolu/yarim plaka yuvasi (0..3)

  /* ----- olum ve dogus ----- */
  // sec: {kafa, nokta}
  oldur(s, katil, silah, sec) {
    s = coz(s); if (!s || !s.canli) return false;
    olumIsle(s, coz(katil), silahId(silah), sec && sec.kafa, sec && sec.nokta);
    return true;
  },
  // sec: {can=100, zirh=0, yon, koruma (sn; catisma'da varsayilan 1.5)}. Envantere dokunmaz (mod doldurur). Olay `dogus {s}`
  dogur(s, pos, sec) {
    s = coz(s); if (!s) return null;
    const g = ozel(s);
    if (pos) s.pos.copy(pos);
    s.hiz.set(0, 0, 0);
    if (sec && sec.yon != null) s.yon = sec.yon;
    s.egim = 0; s.yatis = 0;
    s.can = sec && sec.can != null ? sec.can : CAN_AZAMI;
    s.zirh = sec && sec.zirh != null ? sec.zirh : 0;
    s.canli = true; s.bayginlik = 0; s.durus = 'ayakta'; s.boy = 1.8; s.yerde = true;
    s.nisan = 0; s.tetik = false; s.doluyor = false; s.kosuyor = false; s.arac = null;
    s.sonHasar.kaynak = null; s.sonHasar.zaman = s.sonHasar.kaynakZaman = -1e9;
    g.it = null; g.c = 0; g.k = 0; g.olumZaman = -1;
    const kor = sec && sec.koruma != null ? sec.koruma : (G.mac && G.mac.mod === 'catisma' ? 1.5 : 0);
    g.koruma = kor > 0 ? G.zaman + kor : -1;
    olay.yay('dogus', { s });
    return s;
  },
  // olumsuzluk (poligon hedefi, egitim): can 1'in altina dusmez
  olumsuz(s, acik) { ozel(s).olumsuz = acik !== false; },
  dusman: dusmanMi,
};

export default M;
