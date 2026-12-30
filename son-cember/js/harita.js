// SON CEMBER · harita: Karasu Adasi'nin PLANI (saf veri; THREE yok, DOM yok; Node'da `import()` ile de calisir). Tohum sabit:
// her cihazda ayni ada. Sozlesme §3 ve §5/5.
//
// KURALLAR (bu dosyadaki veriyi kullanan herkes icin):
//  - Bina: {id, tip, x, z, donY, gx, gz, kat, bolge, y}. (x,z) taban MERKEZI, gx = yerel x boyu (cephe genisligi), gz = yerel z boyu (derinlik).
//    donY three.js `rotation.y`dir: yerel (lx,lz) → dunya (x + lx·cos + lz·sin, z − lx·sin + lz·cos).
//    ON CEPHE (kapi) yerel +z yonundedir: dunyada (sin donY, cos donY) yonu sokaga/avluya bakar. y = zemin kotu (duzluk kotu).
//  - Yol: {noktalar:[[x,z],...], gen, tur, ad, bolge}. Kavsaklarda iki yolun da o noktada kosesi (ortak nokta) vardir.
//  - Duzluk: {x, z, r, y, gecis, guc?, bolge?|bina?|ikmal?}. r icinde zemin tam y kotundadir, r..r+gecis arasinda dogaya karisir.
//    Buyuk yerlesim duzlukleri (bolge alanli) once, bina ve ikmal duzlukleri sonra gelir.
//  - Arac noktasi donY: aracin yerel +z ekseni yol boyunca (three.js rotation.y).
import * as Z from './harita-zemin.js';

const { kis, kar, yum } = Z;
const TOHUM = 0x5C17AD;
const BOYUT = 1024;
const KAT = 3.0;

// bina tipleri: taban olculeri (m) ve kat araligi
const TIPLER = {
  ev: { gx: 9, gz: 8, kat: [1, 2] }, evBuyuk: { gx: 13, gz: 10, kat: [2, 2] }, dukkan: { gx: 10, gz: 9, kat: [1, 2] },
  apartman: { gx: 16, gz: 12, kat: [3, 5] }, depo: { gx: 22, gz: 14, kat: [1, 1] }, hangar: { gx: 34, gz: 26, kat: [1, 1] },
  kule: { gx: 5, gz: 5, kat: [3, 3] }, kulube: { gx: 5, gz: 4, kat: [1, 1] }, ahir: { gx: 18, gz: 10, kat: [1, 1] },
  fabrika: { gx: 36, gz: 24, kat: [2, 2] }, ofis: { gx: 16, gz: 12, kat: [2, 3] }, kisla: { gx: 26, gz: 9, kat: [1, 2] },
  fener: { gx: 8, gz: 8, kat: [6, 6] }, garaj: { gx: 8, gz: 6, kat: [1, 1] },
};

function uret() {
  const rnd = Z.uretec(TOHUM);
  const ara = (a, b) => a + (b - a) * rnd();

  /* ================= bolgeler ================= */
  // aci: bolgenin yerel cercevesi (u,v) → dunya: (x + u·cos − v·sin, z + u·sin + v·cos). Kiyi bolgelerinde +v denize bakar.
  const bolgeler = [
    { id: 'kasaba', ad: 'Karasu', x: 0, z: 40, r: 90, tur: 'yerlesim', aci: 0.12 },
    { id: 'liman', ad: 'Liman', x: -250, z: 210, r: 80, tur: 'liman', aci: 0.8727 },
    { id: 'sanayi', ad: 'Sanayi Bölgesi', x: 240, z: 150, r: 85, tur: 'sanayi', aci: -0.15 },
    { id: 'us', ad: 'Askerî Üs', x: 200, z: -220, r: 90, tur: 'askeri', aci: -0.9273 },
    { id: 'ciftlik', ad: 'Çiftlikler', x: -220, z: -120, r: 70, tur: 'tarim', aci: 0.3 },
    { id: 'fener', ad: 'Deniz Feneri', x: -40, z: -340, r: 40, tur: 'fener', aci: 3.0243 },
    { id: 'koy', ad: 'Balıkçı Köyü', x: 60, z: 300, r: 50, tur: 'koy', aci: -0.1972 },
    { id: 'maden', ad: 'Maden Ocağı', x: -330, z: 20, r: 45, tur: 'maden', aci: 0 },
    { id: 'tepe', ad: 'Radar Tepesi', x: 30, z: -140, r: 50, tur: 'tepe', aci: 0 },
  ];
  const B = {};
  for (const b of bolgeler) { B[b.id] = b; b.c = Math.cos(b.aci); b.s = Math.sin(b.aci); }
  const yer = (id, u, v) => { const b = B[id]; return [b.x + u * b.c - v * b.s, b.z + u * b.s + v * b.c]; };

  /* ================= zemin katmani A: ham + yerlesim duzlukleri + cukur ================= */
  const bolgeDuz = [];                      // buyuk duzlukler (sirayla uygulanir)
  const cukurlar = [{ x: -326, z: 22, r: 44, derinlik: 18, bolge: 'maden' }];
  function zeminA(x, z) {
    const d = Z.kiyi(x, z);
    let h = Z.ham(x, z, d);
    for (let i = 0; i < bolgeDuz.length; i++) {
      const w = Z.duzlukAgirlik(bolgeDuz[i], x, z, d);
      if (w > 0) h += (bolgeDuz[i].y - h) * w;
    }
    for (let i = 0; i < cukurlar.length; i++) h -= Z.cukurDerinlik(cukurlar[i], x, z);
    return h;
  }
  function ortalama(x, z, r) {              // daire icinde ortalama zemin (o ana kadarki duzluklerle)
    let t = 0, n = 0;
    for (let a = -r; a <= r; a += r / 4) for (let b = -r; b <= r; b += r / 4) {
      if (a * a + b * b > r * r) continue;
      t += zeminA(x + a, z + b); n++;
    }
    return t / n;
  }
  function duzEkle(o) {
    if (o.y === undefined) o.y = Math.round(Math.max(o.enAz || 2.4, ortalama(o.x, o.z, o.r * 0.8) + (o.ek || 0)) * 10) / 10;
    delete o.enAz; delete o.ek;
    bolgeDuz.push(o);
    return o;
  }
  duzEkle({ x: 0, z: 40, r: 108, gecis: 46, bolge: 'kasaba' });
  duzEkle({ x: -250, z: 210, r: 96, gecis: 40, y: 2.8, bolge: 'liman' });
  duzEkle({ x: 240, z: 150, r: 106, gecis: 40, bolge: 'sanayi', enAz: 4.5 });
  duzEkle({ x: 200, z: -220, r: 104, gecis: 42, bolge: 'us', enAz: 12 });
  duzEkle({ x: 60, z: 300, r: 62, gecis: 34, y: 2.8, bolge: 'koy' });
  { const [fx, fz] = yer('fener', 0, 2); duzEkle({ x: fx, z: fz, r: 31, gecis: 26, bolge: 'fener', enAz: 11 }); }
  duzEkle({ x: 30, z: -140, r: 33, gecis: 14, bolge: 'tepe', ek: -0.3 });
  duzEkle({ x: -298, z: 22, r: 88, gecis: 38, bolge: 'maden', enAz: 21.5 });
  duzEkle({ x: -220, z: -120, r: 60, gecis: 60, guc: 0.7, bolge: 'ciftlik', enAz: 8 });   // tarla arazisi: hafif yatistirma
  // ciftlik avlulari (her biri kendi kotunda)
  const AVLU = [[-34, -32, 0], [20, 33, Math.PI], [50, -40, 0]];
  const avlular = AVLU.map(([u, v, don]) => {
    const [x, z] = yer('ciftlik', u, v);
    return { x, z, don: B.ciftlik.aci + don, pad: null };
  });
  for (const a of avlular) a.pad = duzEkle({ x: a.x, z: a.z, r: 42, gecis: 18, bolge: 'ciftlik', avlu: true });

  /* ================= yollar ================= */
  const yollar = [];
  function egri(k, adim) {                  // Catmull-Rom; kontrol noktalarindan gecer
    const n = k.length, cik = [];
    for (let i = 0; i < n - 1; i++) {
      const p0 = k[i > 0 ? i - 1 : 0], p1 = k[i], p2 = k[i + 1], p3 = k[i + 2 < n ? i + 2 : n - 1];
      const parca = Math.max(1, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / (adim || 11)));
      for (let j = 0; j < parca; j++) {
        const t = j / parca, t2 = t * t, t3 = t2 * t;
        cik.push([
          0.5 * (2 * p1[0] + (p2[0] - p0[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (3 * p1[0] - p0[0] - 3 * p2[0] + p3[0]) * t3),
          0.5 * (2 * p1[1] + (p2[1] - p0[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (3 * p1[1] - p0[1] - 3 * p2[1] + p3[1]) * t3),
        ]);
      }
    }
    cik.push(k[n - 1].slice());
    return cik;
  }
  function yolEkle(ad, tur, gen, noktalar, bolge) {
    const y = { ad, noktalar, gen, tur, bolge: bolge || null };
    yollar.push(y); return y;
  }
  // yerlesim sokaklari: [tur, gen, [u,v], [u,v], sinif]
  const SOKAK = {
    kasaba: [
      ['asfalt', 8, [-100, 0], [100, 0], 'ana'], ['asfalt', 8, [0, -100], [0, 100], 'ana'],
      ['asfalt', 6, [-78, -44], [78, -44], 'yan'], ['asfalt', 6, [-78, 44], [78, 44], 'yan'],
      ['asfalt', 6, [-50, -74], [-50, 74], 'yan'], ['asfalt', 6, [50, -74], [50, 74], 'yan'],
    ],
    liman: [
      ['asfalt', 7, [-85, 42], [85, 42], 'ana'], ['asfalt', 7, [-78, -5], [78, -5], 'ana'], ['asfalt', 7, [0, -60], [0, 42], 'ana'],
      ['asfalt', 6, [-55, -5], [-55, 42], 'yan'], ['asfalt', 6, [55, -5], [55, 42], 'yan'],
    ],
    sanayi: [
      ['asfalt', 8, [-92, 0], [70, 0], 'ana'], ['asfalt', 8, [0, -85], [0, 80], 'ana'],
      ['asfalt', 6, [-62, -52], [62, -52], 'ana'], ['asfalt', 6, [-62, 52], [62, 52], 'ana'],
      ['asfalt', 6, [-62, -52], [-62, 52], 'ana'], ['asfalt', 6, [62, -52], [62, 52], 'ana'],
    ],
    us: [
      ['asfalt', 7, [-95, 0], [58, 0], 'ana'], ['asfalt', 7, [0, -70], [0, 70], 'ana'],
      ['asfalt', 6, [-58, -44], [52, -44], 'ana'], ['asfalt', 6, [-58, 44], [52, 44], 'ana'],
      ['asfalt', 6, [52, -44], [52, 44], 'ana'], ['asfalt', 6, [-58, -44], [-58, 44], 'ana'],
    ],
    koy: [
      ['asfalt', 6, [0, -45], [0, 20], 'ana'], ['toprak', 5, [-50, 20], [50, 20], 'ana'], ['toprak', 5, [-45, -14], [45, -14], 'ana'],
    ],
    ciftlik: [['toprak', 5, [-62, 0], [60, 0], 'ana']],
  };
  const sokaklar = {};                      // bolge → [{a, b, gen, sinif, yol}]
  for (const id in SOKAK) {
    sokaklar[id] = SOKAK[id].map((s, i) => {
      const a = yer(id, s[2][0], s[2][1]), b = yer(id, s[3][0], s[3][1]);
      return { a, b, gen: s[1], sinif: s[4], yol: yolEkle(id + '-' + i, s[0], s[1], [a, b], id) };
    });
  }
  // ciftlik avlu yollari (avludan ana tarla yoluna)
  avlular.forEach((a, i) => {
    const b = B.ciftlik, v = -(a.x - b.x) * b.s + (a.z - b.z) * b.c, u = (a.x - b.x) * b.c + (a.z - b.z) * b.s;
    a.yol = yolEkle('ciftlik-avlu-' + i, 'toprak', 4, [[a.x, a.z], yer('ciftlik', u, 0)], 'ciftlik');
    a.v = v;
  });
  // bolgeleri baglayan yollar
  const P = (id, u, v) => yer(id, u, v);
  const MC = cukurlar[0], MK = Math.round((MC.r + 11) * 0.7071);
  yolEkle('kasaba-liman', 'asfalt', 8, egri([P('kasaba', -100, 0), [-148, 66], [-186, 122], P('liman', 0, -60)]));
  yolEkle('kasaba-sanayi', 'asfalt', 8, egri([P('kasaba', 100, 0), [128, 104], P('sanayi', -92, 0)]));
  yolEkle('kasaba-us', 'asfalt', 8, egri([P('kasaba', 0, -100), [68, -80], [118, -112], P('us', -95, 0)]));
  yolEkle('kasaba-koy', 'asfalt', 7, egri([P('kasaba', 0, 100), [6, 198], [32, 236], P('koy', 0, -45)]));
  yolEkle('sanayi-us', 'asfalt', 7, egri([P('sanayi', 0, -85), [272, 8], [302, -58], [292, -128], P('us', 0, 70)]));
  yolEkle('liman-koy', 'toprak', 5, egri([P('liman', 78, -5), [-140, 282], [-52, 312], P('koy', -45, -14)]));
  yolEkle('kasaba-ciftlik', 'toprak', 5, egri([P('kasaba', -50, -74), [-100, -62], P('ciftlik', 60, 0)]));
  yolEkle('ciftlik-maden', 'toprak', 5, egri([P('ciftlik', -62, 0), [-314, -96], [-318, -52], [MC.x + MK, MC.z - MK]]));
  yolEkle('maden-kenar', 'toprak', 5, egri([[MC.x + MK, MC.z - MK], [MC.x + MC.r + 11, MC.z], [MC.x + MK, MC.z + MK]], 6), 'maden');
  yolEkle('maden-liman', 'toprak', 5, egri([[MC.x + MK, MC.z + MK], [-296, 110], P('liman', -78, -5)]));
  yolEkle('ciftlik-fener', 'toprak', 5, egri([P('ciftlik', 14, 0), [-186, -172], [-150, -242], [-95, -300], P('fener', 0, -16)]));
  yolEkle('us-fener', 'toprak', 5, egri([P('us', -58, -44), [80, -252], [10, -292], [-50, -306], [-95, -300]]));
  {                                         // radar tepesine sarmal yol
    const k = []; const a0 = Math.atan2(-112 + 140, 118 - 30), r0 = Math.hypot(118 - 30, -112 + 140);
    for (let i = 0; i <= 44; i++) { const t = i / 44, r = r0 - (r0 - 30) * t, a = a0 - 5.8 * t; k.push([30 + r * Math.cos(a), -140 + r * Math.sin(a)]); }
    k[0] = [118, -112];
    yolEkle('tepe-yolu', 'toprak', 5, k, 'tepe');
  }
  {                                         // ocagin dibine inen rampa
    const k = [];
    for (let i = 0; i <= 14; i++) { const t = i / 14, r = MC.r + 11 - (MC.r + 3) * t, a = 4.6 * t; k.push([MC.x + r * Math.cos(a), MC.z + r * Math.sin(a)]); }
    yolEkle('maden-rampa', 'toprak', 5, k, 'maden');
  }

  // kavsaklar: kesisen iki yola da ortak kose ekle (bot yol agi icin)
  (function kavsakla() {
    const ek = yollar.map(() => []);        // yol → [{i (parca), t, p}]
    const yakin = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.7;
    for (let a = 0; a < yollar.length; a++) for (let b = a + 1; b < yollar.length; b++) {
      const A = yollar[a].noktalar, C = yollar[b].noktalar;
      for (let i = 0; i < A.length - 1; i++) for (let j = 0; j < C.length - 1; j++) {
        const p = A[i], q = A[i + 1], r = C[j], s = C[j + 1];
        const d1x = q[0] - p[0], d1z = q[1] - p[1], d2x = s[0] - r[0], d2z = s[1] - r[1];
        const pay = d1x * d2z - d1z * d2x;
        if (Math.abs(pay) < 1e-6) continue;
        const t = ((r[0] - p[0]) * d2z - (r[1] - p[1]) * d2x) / pay;
        const u = ((r[0] - p[0]) * d1z - (r[1] - p[1]) * d1x) / pay;
        const e1 = 0.7 / Math.hypot(d1x, d1z), e2 = 0.7 / Math.hypot(d2x, d2z);
        if (t < -e1 || t > 1 + e1 || u < -e2 || u > 1 + e2) continue;
        let k = [p[0] + d1x * kis(t, 0, 1), p[1] + d1z * kis(t, 0, 1)];
        for (const v of [p, q, r, s]) if (yakin(k, v)) { k = v; break; }
        if (!yakin(k, p) && !yakin(k, q)) ek[a].push({ i, t: kis(t, 0, 1), p: [k[0], k[1]] });
        if (!yakin(k, r) && !yakin(k, s)) ek[b].push({ i: j, t: kis(u, 0, 1), p: [k[0], k[1]] });
      }
    }
    yollar.forEach((y, a) => {
      if (!ek[a].length) return;
      ek[a].sort((m, n) => (m.i - n.i) || (m.t - n.t));
      const yeni = []; let e = 0;
      for (let i = 0; i < y.noktalar.length; i++) {
        yeni.push(y.noktalar[i]);
        while (e < ek[a].length && ek[a][e].i === i) {
          const p = ek[a][e++].p;
          if (!yakin(p, yeni[yeni.length - 1])) yeni.push(p);
        }
      }
      y.noktalar = yeni;
    });
  })();
  for (const y of yollar) for (const p of y.noktalar) { p[0] = Math.round(p[0] * 100) / 100; p[1] = Math.round(p[1] * 100) / 100; }

  // yol parcalari icin uzamsal izgara (32 m)
  const YH = 32, YN = BOYUT / YH;
  const yolIzgara = new Array(YN * YN);
  const parcalar = [];
  yollar.forEach((y, yi) => {
    let s0 = 0;
    for (let i = 0; i < y.noktalar.length - 1; i++) {
      const a = y.noktalar[i], b = y.noktalar[i + 1];
      const pr = { ax: a[0], az: a[1], bx: b[0], bz: b[1], gen: y.gen, yol: yi, s: s0, boy: Math.hypot(b[0] - a[0], b[1] - a[1]) };
      s0 += pr.boy; parcalar.push(pr);
      const x0 = Math.floor((Math.min(a[0], b[0]) + 512) / YH), x1 = Math.floor((Math.max(a[0], b[0]) + 512) / YH);
      const z0 = Math.floor((Math.min(a[1], b[1]) + 512) / YH), z1 = Math.floor((Math.max(a[1], b[1]) + 512) / YH);
      for (let gz = Math.max(0, z0); gz <= Math.min(YN - 1, z1); gz++) for (let gx = Math.max(0, x0); gx <= Math.min(YN - 1, x1); gx++) {
        (yolIzgara[gz * YN + gx] || (yolIzgara[gz * YN + gx] = [])).push(pr);
      }
    }
    y.uzunluk = s0;
  });
  function parcaUzak(pr, x, z) {
    const dx = pr.bx - pr.ax, dz = pr.bz - pr.az;
    let t = pr.boy > 0 ? ((x - pr.ax) * dx + (z - pr.az) * dz) / (pr.boy * pr.boy) : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    return Math.hypot(x - pr.ax - dx * t, z - pr.az - dz * t);
  }
  const yolSon = { uzaklik: 999, kenar: 999, yol: null, parca: null };
  // en yakin yol: uzaklik = merkez cizgisine, kenar = yol kenarina (0 = yolun ustu). halka: aranacak hucre halkasi (1 → ≥32 m dogru)
  function yolBul(x, z, halka) {
    const cx = Math.floor((x + 512) / YH), cz = Math.floor((z + 512) / YH);
    let enK = 999, enU = 999, enP = null;
    const h = halka || 2;
    for (let gz = cz - h; gz <= cz + h; gz++) {
      if (gz < 0 || gz >= YN) continue;
      for (let gx = cx - h; gx <= cx + h; gx++) {
        if (gx < 0 || gx >= YN) continue;
        const l = yolIzgara[gz * YN + gx]; if (!l) continue;
        for (let i = 0; i < l.length; i++) {
          const u = parcaUzak(l[i], x, z), k = u - l[i].gen * 0.5;
          if (k < enK) { enK = k; enU = u; enP = l[i]; }
        }
      }
    }
    yolSon.uzaklik = enU; yolSon.kenar = enK < 0 ? 0 : enK; yolSon.parca = enP; yolSon.yol = enP ? yollar[enP.yol] : null;
    return yolSon;
  }
  const yolUzakligi = (x, z) => yolBul(x, z, 2).kenar;
  // yol uzerinde s (m) konumu: {x, z, dx, dz}
  function yolNokta(y, s) {
    const n = y.noktalar; let kalan = kis(s, 0, y.uzunluk);
    for (let i = 0; i < n.length - 1; i++) {
      const boy = Math.hypot(n[i + 1][0] - n[i][0], n[i + 1][1] - n[i][1]);
      if (kalan <= boy || i === n.length - 2) {
        const t = boy > 0 ? Math.min(1, kalan / boy) : 0;
        return { x: kar(n[i][0], n[i + 1][0], t), z: kar(n[i][1], n[i + 1][1], t), dx: (n[i + 1][0] - n[i][0]) / (boy || 1), dz: (n[i + 1][1] - n[i][1]) / (boy || 1) };
      }
      kalan -= boy;
    }
    return { x: n[0][0], z: n[0][1], dx: 1, dz: 0 };
  }
  const yolAd = (ad) => yollar.find((y) => y.ad === ad);

  /* ================= ayrilmis alanlar, ikmal ve arac noktalari ================= */
  const rezervler = [];                     // {x, z, r, ne}: bina konmaz
  const tamDuz = bolgeDuz.filter((p) => p.guc === undefined);
  function cekirdek(x, z, pay) {            // (x,z) tam duz bir yerlesim cekirdeginde mi → duzluk | null
    for (let i = tamDuz.length - 1; i >= 0; i--) {
      const p = tamDuz[i];
      if (Math.hypot(x - p.x, z - p.z) <= p.r - (pay || 0)) return p;
    }
    return null;
  }
  const ikmalNoktalari = [];
  const IKMAL = [['kasaba', 26, -15], ['liman', 13, 18], ['sanayi', 15, 15], ['us', -15, 15], ['ciftlik', 8, 11], ['koy', 11, 3], ['maden', 66, -4], ['fener', 9, -12]];
  for (const [id, u, v] of IKMAL) {
    const [hx, hz] = yer(id, u, v);
    let en = null;
    for (let hal = 0; hal < 40 && !en; hal++) {            // hedefin cevresinde uygun ilk yer
      for (let k = 0; k < (hal ? 10 : 1); k++) {
        const a = k * 0.628 + hal * 0.37, x = hx + Math.cos(a) * hal * 1.5, z = hz + Math.sin(a) * hal * 1.5;
        const yb = yolBul(x, z, 1);
        if (yb.kenar < 4.5 || yb.kenar > 16 || Z.kiyi(x, z) < 14) continue;
        let cukurda = false;
        for (const c of cukurlar) if (Math.hypot(x - c.x, z - c.z) < c.r + 6) cukurda = true;
        if (cukurda) continue;
        en = { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, bolge: id }; break;
      }
    }
    if (!en) en = { x: hx, z: hz, bolge: id };
    ikmalNoktalari.push(en);
    rezervler.push({ x: en.x, z: en.z, r: 7.5, ne: 'ikmal' });
  }
  { const [x, z] = yer('us', 26, 22); rezervler.push({ x, z, r: 15, ne: 'helikopter pisti' }); }
  rezervler.push({ x: 30, z: -140, r: 9, ne: 'radar' });
  { const [x, z] = yer('kasaba', 25, 21); rezervler.push({ x, z, r: 13, ne: 'meydan' }); }

  const aracNoktalari = [];
  const ARAC = [
    ['kasaba-0', 0.22, 1, 'kamyonet'], ['kasaba-3', 0.62, -1, 'atv'], ['kasaba-1', 0.82, 1, 'kamyonet'],
    ['liman-0', 0.3, -1, 'kamyonet'], ['liman-1', 0.72, 1, 'atv'],
    ['sanayi-0', 0.3, 1, 'kamyonet'], ['sanayi-3', 0.62, 1, 'atv'],
    ['us-0', 0.3, 1, 'kamyonet'], ['us-2', 0.45, -1, 'atv'],
    ['ciftlik-0', 0.42, 1, 'atv'], ['koy-1', 0.3, -1, 'kamyonet'],
    ['maden-kenar', 0.5, -1, 'kamyonet'], ['ciftlik-fener', 0.975, 1, 'atv'], ['tepe-yolu', 0.99, 1, 'atv'],
  ];
  for (const [ad, oran, yan, tip] of ARAC) {
    const y = yolAd(ad); if (!y) continue;
    const p = yolNokta(y, y.uzunluk * oran);
    const kay = y.tur === 'asfalt' ? y.gen * 0.5 - 1.5 : y.gen * 0.5 + 1.7;
    const x = p.x + -p.dz * yan * kay, z = p.z + p.dx * yan * kay;      // sol normal (−dz, dx)
    aracNoktalari.push({ x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, donY: Math.round(Math.atan2(p.dx, p.dz) * 1e4) / 1e4, tip, bolge: y.bolge || 'kir' });
    rezervler.push({ x, z, r: 4.2, ne: 'arac' });
  }

  /* ================= binalar ================= */
  const binalar = [];
  function koseler(b, pay, hedef) {
    const c = Math.cos(b.donY), s = Math.sin(b.donY), hx = b.gx * 0.5 + pay, hz = b.gz * 0.5 + pay;
    hedef[0] = b.x + hx * c + hz * s; hedef[1] = b.z - hx * s + hz * c;
    hedef[2] = b.x - hx * c + hz * s; hedef[3] = b.z + hx * s + hz * c;
    hedef[4] = b.x - hx * c - hz * s; hedef[5] = b.z + hx * s - hz * c;
    hedef[6] = b.x + hx * c - hz * s; hedef[7] = b.z - hx * s - hz * c;
    return hedef;
  }
  // nokta → binanin yerel cercevesinde kutuya uzaklik
  function kutuUzak(b, x, z) {
    const c = Math.cos(b.donY), s = Math.sin(b.donY), dx = x - b.x, dz = z - b.z;
    const lx = Math.abs(dx * c - dz * s) - b.gx * 0.5, lz = Math.abs(dx * s + dz * c) - b.gz * 0.5;
    if (lx <= 0 && lz <= 0) return Math.max(lx, lz);
    return Math.hypot(Math.max(lx, 0), Math.max(lz, 0));
  }
  const kA = new Array(8), kB = new Array(8);
  function kutularCakisir(a, b, pay) {       // ayiran eksen sinamasi (iki dondurulmus dikdortgen)
    if (Math.hypot(a.x - b.x, a.z - b.z) > (Math.hypot(a.gx, a.gz) + Math.hypot(b.gx, b.gz)) * 0.5 + pay) return false;
    koseler(a, pay * 0.5, kA); koseler(b, pay * 0.5, kB);
    for (let e = 0; e < 4; e++) {
      const o = e < 2 ? a : b, ac = o.donY + (e & 1 ? Math.PI / 2 : 0), ex = Math.cos(ac), ez = -Math.sin(ac);
      let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
      for (let i = 0; i < 8; i += 2) {
        const pa = kA[i] * ex + kA[i + 1] * ez, pb = kB[i] * ex + kB[i + 1] * ez;
        if (pa < a0) a0 = pa; if (pa > a1) a1 = pa; if (pb < b0) b0 = pb; if (pb > b1) b1 = pb;
      }
      if (a1 < b0 || b1 < a0) return false;
    }
    return true;
  }
  const kT = new Array(8);
  const red = {};                           // teshis: neden reddedildi
  function gecerli(b, sec) {
    const hd = Math.hypot(b.gx, b.gz) * 0.5;
    koseler(b, 1, kT);
    // kiyi
    const kiyiPay = sec.kiyi !== undefined ? sec.kiyi : 12;
    for (let i = 0; i < 8; i += 2) if (Z.kiyi(kT[i], kT[i + 1]) < kiyiPay) { red.kiyi = (red.kiyi | 0) + 1; return false; }
    if (Math.abs(b.x) > 470 || Math.abs(b.z) > 470) return false;
    // ayrilmis alanlar ve cukurlar
    for (const r of rezervler) if (kutuUzak(b, r.x, r.z) < r.r) { red.rezerv = (red.rezerv | 0) + 1; return false; }
    for (const c of cukurlar) if (kutuUzak(b, c.x, c.z) < c.r + 5) { red.cukur = (red.cukur | 0) + 1; return false; }
    // duz cekirdek mi
    let cek = cekirdek(b.x, b.z, hd + 6.5);
    // oteki binalar
    const araPay = sec.ara !== undefined ? sec.ara : 2.4;
    for (const o of binalar) {
      if (kutularCakisir(b, o, araPay)) { red.bina = (red.bina | 0) + 1; return false; }
      // duz cekirdek disinda iki binanin duzlugu birbirini bozmasin
      if (!cek || !o.cek || cek !== o.cek) {
        const uz = Math.hypot(b.x - o.x, b.z - o.z), ohd = Math.hypot(o.gx, o.gz) * 0.5;
        if (uz < hd + ohd + 11 + 13) { red.komsu = (red.komsu | 0) + 1; return false; }
      }
    }
    // yollar
    const yolPay = cek ? 3.4 : 10;
    const cx = Math.floor((b.x + 512) / YH), cz = Math.floor((b.z + 512) / YH), hal = Math.ceil((hd + 16) / YH);
    for (let gz = cz - hal; gz <= cz + hal; gz++) for (let gx = cx - hal; gx <= cx + hal; gx++) {
      if (gx < 0 || gz < 0 || gx >= YN || gz >= YN) continue;
      const l = yolIzgara[gz * YN + gx]; if (!l) continue;
      for (const pr of l) {
        const pay = sec.yolHaric === pr.yol ? 2.8 : yolPay;      // avlunun kendi yolu: yalniz ustune binmesin
        const adim = Math.max(1, Math.ceil(pr.boy / 1.5));
        for (let k = 0; k <= adim; k++) {
          const t = k / adim;
          if (kutuUzak(b, kar(pr.ax, pr.bx, t), kar(pr.az, pr.bz, t)) < pr.gen * 0.5 + pay) { red.yol = (red.yol | 0) + 1; return false; }
        }
      }
    }
    // zemin: cekirdek disinda egimli yere kurma
    if (!cek) {
      let en = 1e9, ust = -1e9;
      koseler(b, 4, kT);
      for (let i = 0; i < 8; i += 2) { const h = zeminA(kT[i], kT[i + 1]); if (h < en) en = h; if (h > ust) ust = h; }
      const h0 = zeminA(b.x, b.z); if (h0 < en) en = h0; if (h0 > ust) ust = h0;
      if (ust - en > (sec.egim || 2.6) || en < 2.0) { red.egim = (red.egim | 0) + 1; return false; }
    }
    b.cek = cek;
    return true;
  }
  function katSec(tip) { const k = TIPLER[tip].kat; return k[0] + Math.floor(rnd() * (k[1] - k[0] + 1)); }
  function binaKoy(tip, x, z, donY, bolge, sec) {
    const t = TIPLER[tip];
    const b = { id: binalar.length + 1, tip, x, z, donY, gx: t.gx, gz: t.gz, kat: 1, bolge, y: 0, cek: null };
    if (!gecerli(b, sec || {})) return null;
    b.kat = (sec && sec.kat) || katSec(tip);
    binalar.push(b);
    return b;
  }
  // bir sokagin iki yanina parsel parsel bina diz. torba: {tip: adet} (azaltilir)
  function sokakDiz(s, torba, kota, bolge, sec) {
    const L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]), dx = (s.b[0] - s.a[0]) / L, dz = (s.b[1] - s.a[1]) / L;
    let konan = 0;
    const yanlar = rnd() < 0.5 ? [1, -1] : [-1, 1];
    for (let yi = 0; yi < 2; yi++) {
      const yan = yanlar[yi], sinir = yi ? kota : Math.ceil(kota / 2);
      let t = ara(2, 7);
      while (t < L - 5 && konan < sinir) {
        const adlar = Object.keys(torba).filter((k) => torba[k] > 0);
        if (!adlar.length) return konan;
        // agirlikli secim; sigmazsa daha kucuklerini dene
        let top = 0; for (const k of adlar) top += torba[k];
        let r = rnd() * top, sec1 = adlar[0];
        for (const k of adlar) { r -= torba[k]; if (r <= 0) { sec1 = k; break; } }
        const sira = [sec1].concat(adlar.filter((k) => k !== sec1).sort((a, b) => TIPLER[b].gx - TIPLER[a].gx));
        let kondu = null;
        const geri = ara(1.6, 3.4);
        for (const tip of sira) {
          const tp = TIPLER[tip];
          if (t + tp.gx > L - 2) continue;
          const kay = s.gen * 0.5 + 2 + geri + tp.gz * 0.5, m = t + tp.gx * 0.5;
          const nx = -dz * yan, nz = dx * yan;                    // sokaktan parsele
          kondu = binaKoy(tip, s.a[0] + dx * m + nx * kay, s.a[1] + dz * m + nz * kay, Math.atan2(-nx, -nz), bolge, sec);
          if (kondu) { torba[tip]--; konan++; t += tp.gx + ara(2, 4.6) + (rnd() < (sec && sec.bosluk || 0) ? ara(7, 13) : 0); break; }
        }
        if (!kondu) t += 3;
      }
    }
    return konan;
  }
  function bolgeDiz(id, torbalar, sec) {
    const liste = sokaklar[id];
    // once iri yapilar (fabrika, hangar, kisla): yer kalmadan yerlessinler
    for (const sinif of ['ana', 'yan']) {
      const torba = torbalar[sinif]; if (!torba) continue;
      const iri = {}; let var_ = false;
      for (const k in torba) if (TIPLER[k].gx >= ((sec && sec.iri) || 26) && torba[k] > 0) { iri[k] = torba[k]; var_ = true; }
      if (!var_) continue;
      for (let tur = 0; tur < 2; tur++) for (const s of liste) {
        let kalan = 0; for (const k in iri) kalan += iri[k];
        if (kalan) sokakDiz(s, iri, Math.max(1, Math.ceil(kalan / liste.length)), id, sec);
      }
      for (const k in iri) torba[k] = iri[k];
    }
    for (const sinif of ['ana', 'yan']) {
      const torba = torbalar[sinif]; if (!torba) continue;
      const hedef = sinif === 'ana' ? liste.filter((s) => s.sinif === 'ana') : liste;
      for (let tur = 0; tur < 7; tur++) {                         // kota ile esit dagit; kalan olursa yeniden dolas
        let kalan = 0; for (const k in torba) kalan += torba[k];
        if (!kalan) break;
        let boy = 0; for (const s of hedef) boy += Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
        for (const s of hedef) sokakDiz(s, torba, Math.ceil(kalan * Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) / boy * 1.1), id, sec);
      }
    }
  }
  // ada ici dolgu: sokak cephesi dolunca kalanlari arka parsellere, sokak izgarasina hizali yerlestir
  function dolgu(id, torba, r, deneme, sec) {
    const b = B[id];
    for (let d = 0; d < deneme; d++) {
      const adlar = Object.keys(torba).filter((k) => torba[k] > 0);
      if (!adlar.length) return;
      const tip = adlar[Math.floor(rnd() * adlar.length)];
      const a = rnd() * 6.2832, u = Math.sqrt(rnd()) * r, x = b.x + Math.cos(a) * u, z = b.z + Math.sin(a) * u;
      const yb = yolBul(x, z, 1); if (!yb.parca) continue;
      // en yakin sokaga bak, izgaraya hizali
      const pr = yb.parca, dx = (pr.bx - pr.ax) / pr.boy, dz = (pr.bz - pr.az) / pr.boy;
      const yan = (x - pr.ax) * -dz + (z - pr.az) * dx > 0 ? 1 : -1;
      if (binaKoy(tip, x, z, Math.atan2(dz * yan, -dx * yan), id, sec)) torba[tip]--;
    }
  }
  const kalanlar = {};
  function kalanYaz(id, torbalar) { for (const s in torbalar) for (const k in torbalar[s]) if (torbalar[s][k] > 0) kalanlar[id + ':' + k] = torbalar[s][k]; }
  // yerel cercevede tek tek (avlu/kume) yerlesim: [tip, u, v, onYon (yerel aci; 0 = +v'ye bakar)]
  function kumeKoy(ox, oz, aci, liste, bolge, sec) {
    const c = Math.cos(aci), s = Math.sin(aci);
    for (const [tip, u, v, on] of liste) {
      let ok = null;
      for (let d = 0; d < 14 && !ok; d++) {                       // sigmazsa biraz kaydir
        const ju = u + (d ? ara(-1, 1) * d * 1.2 : 0), jv = v + (d ? ara(-1, 1) * d * 1.2 : 0);
        // yerel on yon (sin on, cos on) → dunya
        const fu = Math.sin(on || 0), fv = Math.cos(on || 0);
        const fx = fu * c - fv * s, fz = fu * s + fv * c;
        ok = binaKoy(tip, ox + ju * c - jv * s, oz + ju * s + jv * c, Math.atan2(fx, fz), bolge, sec);
      }
      if (!ok) kalanlar[bolge + ':' + tip + '@kume'] = (kalanlar[bolge + ':' + tip + '@kume'] | 0) + 1;
    }
  }
  const PI = Math.PI;

  // --- kasaba: ana caddelerde apartman/dukkan, ara sokaklarda evler
  let T = { ana: { apartman: 12, dukkan: 16, ofis: 4 }, yan: { ev: 32, evBuyuk: 10, garaj: 6, kulube: 2 } };
  bolgeDiz('kasaba', T, { bosluk: 0.12, iri: 13 });
  dolgu('kasaba', T.yan, 96, 900, {}); kalanYaz('kasaba', T);
  // --- liman: rihtim boyunca depolar
  T = { ana: { depo: 8, ofis: 3 }, yan: { dukkan: 2, ev: 4, garaj: 2, kulube: 3 } };
  bolgeDiz('liman', T, { kiyi: 13 }); kalanYaz('liman', T);
  // --- sanayi
  T = { ana: { fabrika: 4, hangar: 2, depo: 9, ofis: 4, garaj: 3, kulube: 2 } };
  bolgeDiz('sanayi', T, { ara: 4 }); kalanYaz('sanayi', T);
  // --- us: kislalar, hangarlar; cevrede nobet kuleleri
  T = { ana: { hangar: 3, kisla: 8, depo: 4, ofis: 2, garaj: 3 } };
  bolgeDiz('us', T, { ara: 4 }); kalanYaz('us', T);
  kumeKoy(B.us.x, B.us.z, B.us.aci, [
    ['kule', -92, -14, PI / 2], ['kule', -74, -62, PI / 4], ['kule', -74, 62, PI * 0.75], ['kule', 0, 86, PI], ['kule', 70, 60, -PI * 0.75], ['kule', 72, -58, -PI / 4], ['kule', -6, -84, 0],
  ], 'us', { kiyi: 9 });
  // --- koy
  T = { ana: { ev: 10, kulube: 4, dukkan: 1, garaj: 1 } };
  bolgeDiz('koy', T, { kiyi: 9 }); kalanYaz('koy', T);
  // --- ciftlik avlulari: ev, ahir, ambar, garaj, kulube
  avlular.forEach((a, i) => {
    kumeKoy(a.x, a.z, a.don, [
      [i === 1 ? 'ev' : 'evBuyuk', 0, -14, 0], ['ahir', -20, 5, PI / 2], ['depo', 21, 6, -PI / 2], ['garaj', 16, -15, 0], ['kulube', -15, -16, 0],
    ], 'ciftlik', { yolHaric: yollar.indexOf(a.yol) });
  });
  // --- fener burnu
  { const [x, z] = yer('fener', 0, 2);
    kumeKoy(x, z, B.fener.aci, [['fener', 0, 15, PI], ['ev', -15, -8, PI / 2], ['kulube', 13, -6, -PI / 2], ['kulube', 15, 8, -PI / 2]], 'fener', { kiyi: 9 }); }
  // --- radar tepesi (radar anteni merkezde: bina-askeri)
  kumeKoy(30, -140, 0, [['ofis', -4, 15.5, PI], ['kule', -19, -12, PI / 2], ['kulube', 18, -13, -PI / 2], ['garaj', -22, 3, PI / 2], ['kulube', 2, -22, 0]], 'tepe', { kat: 0 });
  // --- maden: ocak kenarinda santiye
  kumeKoy(MC.x, MC.z, 0, [
    ['ofis', 76, -22, -PI / 2], ['depo', 80, 9, -PI / 2], ['depo', 70, 46, -PI * 0.6], ['garaj', 58, -62, -PI * 0.3], ['kulube', 72, -50, -PI / 2], ['kulube', 94, -6, -PI / 2], ['kule', 65, 26, -PI / 2], ['kulube', 48, 70, PI],
  ], 'maden', {});
  // --- kir: yol kenari ve orman ici tek yapilar (her biri kendi duzlugunde)
  function yolKenari(ad, oran, yan, tip, ekGeri, bolge) {
    const y = yolAd(ad); if (!y) return null;
    const tp = TIPLER[tip];
    for (let d = 0; d < 16; d++) {
      const p = yolNokta(y, y.uzunluk * oran + (d ? (d % 2 ? 1 : -1) * Math.ceil(d / 2) * 5 : 0));
      const kay = y.gen * 0.5 + 10.6 + (ekGeri || 0) + tp.gz * 0.5, nx = -p.dz * yan, nz = p.dx * yan;
      const b = binaKoy(tip, p.x + nx * kay, p.z + nz * kay, Math.atan2(-nx, -nz), bolge || 'kir', { ara: 3 });
      if (b) return b;
    }
    kalanlar['kir:' + tip + '@' + ad] = 1; return null;
  }
  function serbest(tip, x, z, bolge) {
    for (let d = 0; d < 30; d++) {
      const a = d * 2.4, r = d * 1.6, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      const yb = yolBul(px, pz, 2);
      // en yakin yola (yoksa kasabaya) baksin
      let fx = -px, fz = 40 - pz;
      if (yb.parca) { const pr = yb.parca; fx = (pr.ax + pr.bx) * 0.5 - px; fz = (pr.az + pr.bz) * 0.5 - pz; }
      const b = binaKoy(tip, px, pz, Math.atan2(fx, fz), bolge || 'kir', { ara: 3 });
      if (b) return b;
    }
    kalanlar['kir:' + tip + '@' + x + ',' + z] = 1; return null;
  }
  yolKenari('kasaba-liman', 0.45, 1, 'dukkan');      // yol ustu bakkal + tamirhane
  yolKenari('kasaba-liman', 0.62, -1, 'garaj');
  yolKenari('kasaba-koy', 0.5, -1, 'ev');
  yolKenari('kasaba-koy', 0.62, 1, 'ahir');
  yolKenari('kasaba-sanayi', 0.5, 1, 'garaj');
  yolKenari('kasaba-us', 0.42, -1, 'kulube');
  yolKenari('sanayi-us', 0.5, -1, 'depo');
  yolKenari('sanayi-us', 0.3, 1, 'kulube');
  yolKenari('liman-koy', 0.5, 1, 'ev');
  yolKenari('liman-koy', 0.72, -1, 'kulube');
  yolKenari('ciftlik-maden', 0.45, 1, 'ahir', 0, 'ciftlik');
  yolKenari('maden-liman', 0.5, -1, 'kulube');
  yolKenari('ciftlik-fener', 0.4, 1, 'kulube');
  yolKenari('ciftlik-fener', 0.68, -1, 'ev');
  yolKenari('us-fener', 0.45, 1, 'kule');
  yolKenari('kasaba-ciftlik', 0.5, 1, 'ev');
  yolKenari('kasaba-ciftlik', 0.75, -1, 'kulube', 0, 'ciftlik');
  serbest('kulube', -95, 165); serbest('kulube', 150, 20); serbest('kulube', -140, -10); serbest('kulube', 185, -70);
  serbest('ev', -60, -105); serbest('kulube', 110, 230); serbest('kule', -235, 60); serbest('kulube', -40, -215);
  serbest('ahir', -262, -62, 'ciftlik'); serbest('kulube', -182, -66, 'ciftlik'); serbest('kulube', 215, 262);

  /* ================= duzlukler ================= */
  const duzlukler = bolgeDuz.slice();
  for (const b of binalar) {
    const hd = Math.hypot(b.gx, b.gz) * 0.5;
    let y;
    if (b.cek) y = b.cek.y;
    else {
      koseler(b, 0, kT);
      y = zeminA(b.x, b.z) * 2;
      for (let i = 0; i < 8; i += 2) y += zeminA(kT[i], kT[i + 1]);
      y = Math.round(y / 6 * 10) / 10 + 0.1;
    }
    b.y = y;
    duzlukler.push({ x: Math.round(b.x * 100) / 100, z: Math.round(b.z * 100) / 100, r: Math.round((hd + 5.5) * 10) / 10, y, gecis: b.cek ? 9 : 13, bina: b.id });
    delete b.cek;
  }
  for (const n of ikmalNoktalari) {
    const c = cekirdek(n.x, n.z, 6);
    n.y = c ? c.y : Math.round(zeminA(n.x, n.z) * 10) / 10;
    duzlukler.push({ x: n.x, z: n.z, r: 5.5, y: n.y, gecis: 7, ikmal: true });
  }
  const kucukDuz = duzlukler.slice(bolgeDuz.length);
  // katman B: A + bina/ikmal duzlukleri (yol duzlemesi HARIC; oyunda arazi.yukseklik kullan)
  function zeminB(x, z) {
    let h = zeminA(x, z), d;
    for (let i = 0; i < kucukDuz.length; i++) {
      const p = kucukDuz[i];
      if (Math.abs(x - p.x) > p.r + p.gecis || Math.abs(z - p.z) > p.r + p.gecis) continue;
      if (d === undefined) d = Z.kiyi(x, z);
      const w = Z.duzlukAgirlik(p, x, z, d);
      if (w > 0) h += (p.y - h) * w;
    }
    return h;
  }

  /* ================= tarlalar (yalniz zemin rengi; arazi golgelendiricisi kullanir) ================= */
  const tarlalar = [];
  const tarlaDene = (x, z, gx, gz, donY, tur) => {
    const t = { x: Math.round(x), z: Math.round(z), gx, gz, donY, tur };
    koseler(t, 2, kT);
    let en = 1e9, ust = -1e9;
    for (let i = 0; i < 8; i += 2) {
      if (Z.kiyi(kT[i], kT[i + 1]) < 30) return false;
      const h = zeminA(kT[i], kT[i + 1]); if (h < en) en = h; if (h > ust) ust = h;
    }
    if (ust - en > 11) return false;
    const c = Math.cos(donY), s = Math.sin(donY);
    for (let a = -1; a <= 1; a += 0.25) for (let d = -1; d <= 1; d += 0.25) {
      const px = t.x + a * gx * 0.5 * c + d * gz * 0.5 * s, pz = t.z - a * gx * 0.5 * s + d * gz * 0.5 * c;
      if (yolBul(px, pz, 1).kenar < 2.5) return false;
      const ck = cekirdek(px, pz, -4); if (ck) return false;
      for (const q of cukurlar) if (Math.hypot(px - q.x, pz - q.z) < q.r + 12) return false;
      if (Math.hypot(px - Z.TEPE.x, pz - Z.TEPE.z) < Z.TEPE.r) return false;
    }
    for (const b of binalar) if (kutularCakisir(t, b, 7)) return false;
    for (const o of tarlalar) if (kutularCakisir(t, o, 4)) return false;
    tarlalar.push(t); return true;
  };
  const TUR = ['ekin', 'surulmus', 'ekin', 'nadas'];
  for (let d = 0; d < 2500 && tarlalar.length < 11; d++) {            // ciftliklerin cevresi
    const a = rnd() * 6.2832, u = 45 + rnd() * 175;
    tarlaDene(B.ciftlik.x + Math.cos(a) * u, B.ciftlik.z + Math.sin(a) * u, 34 + Math.floor(rnd() * 5) * 6, 28 + Math.floor(rnd() * 4) * 6, B.ciftlik.aci + (rnd() < 0.5 ? 0 : Math.PI / 2), TUR[tarlalar.length % 4]);
  }
  for (let d = 0; d < 1500 && tarlalar.length < 17; d++) {            // kasabanin guneyi ve koy yolu
    const x = -150 + rnd() * 300, z = 150 + rnd() * 110;
    tarlaDene(x, z, 36 + Math.floor(rnd() * 4) * 6, 30 + Math.floor(rnd() * 3) * 6, 0.12 + (rnd() < 0.5 ? 0 : Math.PI / 2), TUR[(tarlalar.length + 1) % 4]);
  }

  /* ================= sorgular ================= */
  function bolgeBul(x, z) {
    let en = null, enO = 1;
    for (let i = 0; i < bolgeler.length; i++) {
      const b = bolgeler[i], o = Math.hypot(x - b.x, z - b.z) / b.r;
      if (o <= enO) { enO = o; en = b; }
    }
    return en;
  }
  // bina izgarasi (32 m): binaBul(x,z,pay) → ayak izi (pay kadar genisletilmis) icindeyse bina
  const binaIzgara = new Array(YN * YN);
  for (const b of binalar) {
    const hd = Math.hypot(b.gx, b.gz) * 0.5 + 8;
    for (let gz = Math.floor((b.z - hd + 512) / YH); gz <= Math.floor((b.z + hd + 512) / YH); gz++)
      for (let gx = Math.floor((b.x - hd + 512) / YH); gx <= Math.floor((b.x + hd + 512) / YH); gx++) {
        if (gx < 0 || gz < 0 || gx >= YN || gz >= YN) continue;
        (binaIzgara[gz * YN + gx] || (binaIzgara[gz * YN + gx] = [])).push(b);
      }
  }
  function binaBul(x, z, pay) {
    const gx = Math.floor((x + 512) / YH), gz = Math.floor((z + 512) / YH);
    if (gx < 0 || gz < 0 || gx >= YN || gz >= YN) return null;
    const l = binaIzgara[gz * YN + gx]; if (!l) return null;
    const p = Math.min(pay || 0, 8);
    for (let i = 0; i < l.length; i++) if (kutuUzak(l[i], x, z) <= p) return l[i];
    return null;
  }
  // tutarlilik sinamasi (Node: node -e "import('./son-cember/js/harita.js').then(m=>console.log(m.default.sina()))")
  function sina() {
    const hatalar = [], say = {};
    const ic = (b, x, z, pay) => kutuUzak(b, x, z) <= pay;
    for (const b of binalar) {
      say[b.tip] = (say[b.tip] | 0) + 1;
      if (!duzlukler.some((d) => d.bina === b.id)) hatalar.push('duzluk yok: bina ' + b.id);
      const c = Math.cos(b.donY), s = Math.sin(b.donY);
      for (let a = -1; a <= 1; a += 0.5) for (let d = -1; d <= 1; d += 0.5) {
        const x = b.x + a * b.gx * 0.5 * c + d * b.gz * 0.5 * s, z = b.z - a * b.gx * 0.5 * s + d * b.gz * 0.5 * c;
        if (Z.kiyi(x, z) < 8) hatalar.push('kiyida: bina ' + b.id);
        if (Math.abs(zeminB(x, z) - b.y) > 0.05) hatalar.push('alti duz degil: bina ' + b.id);
        if (yolBul(x, z, 1).kenar < 2.5) hatalar.push('yola binmis: bina ' + b.id);
        for (const o of binalar) if (o.id > b.id && ic(o, x, z, 1)) hatalar.push('cakisma: bina ' + b.id + ' / ' + o.id);
      }
    }
    for (const y of yollar) for (const p of y.noktalar) if (Z.kiyi(p[0], p[1]) < 6 || zeminB(p[0], p[1]) < 0.8) { hatalar.push('yol suda: ' + y.ad); break; }
    for (const n of ikmalNoktalari) if (Z.kiyi(n.x, n.z) < 10 || binaBul(n.x, n.z, 4) || yolBul(n.x, n.z, 1).kenar > 20) hatalar.push('ikmal: ' + n.bolge);
    for (const n of aracNoktalari) if (Z.kiyi(n.x, n.z) < 8 || binaBul(n.x, n.z, 1.5)) hatalar.push('arac: ' + n.bolge);
    return { tamam: hatalar.length === 0, hatalar: Array.from(new Set(hatalar)), bina: binalar.length, tipler: say, yol: yollar.length, duzluk: duzlukler.length, ikmal: ikmalNoktalari.length, arac: aracNoktalari.length, tarla: tarlalar.length };
  }
  for (const b of bolgeler) { delete b.c; delete b.s; }
  for (const b of binalar) { b.x = Math.round(b.x * 100) / 100; b.z = Math.round(b.z * 100) / 100; b.donY = Math.round(b.donY * 1e4) / 1e4; }

  return {
    boyut: BOYUT, tohum: TOHUM, katYuksekligi: KAT, tipler: TIPLER,
    bolgeler, binalar, yollar, duzlukler, ikmalNoktalari, aracNoktalari,
    cukurlar, tarlalar, rezervler,
    bolgeBul, yolUzakligi, yolBul, yolNokta, binaBul, sina,
    adaMaskesi: Z.adaMaskesi, kiyiUzakligi: Z.kiyi, falez: Z.falez,
    hamYukseklik: zeminB,                     // yol duzlemesi haric cozumsel yukseklik (Node sinamalari, harita cizimi)
    _teshis: { kalanlar, red },
  };
}

const plan = uret();

export default Object.assign({ ad: 'harita', kur() {} }, plan);
