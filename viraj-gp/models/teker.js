// Viraj GP · MODEL: lastik ve jant
// SÖZLEŞME (değiştirme): eksen X, merkez orijinde, dış yarıçap 0.36 m, w = lastik genişliği (ön 0.37, arka 0.41).
//  buildTyre(w) → BufferGeometry, 'color' köşe renkli: kauçuk çok koyu (~0.07 gri), yanaklardaki hamur şeridi BEYAZ (1,1,1).
//    Oyunda InstancedMesh örnek rengiyle çarpılır → şerit hamur rengini alır (kırmızı/sarı/beyaz), kauçuk siyah kalır.
//  buildRim(w) → BufferGeometry, 'color' köşe renkli (sabit renkler). Örnek rengi KULLANILMAZ.
//  Her biri en fazla ~900 üçgen (80 tekerlek aynı anda çizilir).
//
// Yapım notları:
// - Kauçuk ~0.015'te tutulur: örnek rengiyle (sarı/kırmızı) çarpılınca kahverengiye kaçmasın. Ton farkları (jant dibinde
//   koyu, yanak ortasında biraz açık, sırtta koyu) köşe renkleriyle verilen sahte ortam gölgesidir.
// - Oyun aynı geometriyi sol ve sağ tekerde aynalamadan kullanıyor (js/car.js), bu yüzden lastik de jant da
//   X'e göre simetrik: iki yanakta şerit ve yazı, iki yüzde kollar/göbek/somun; fren diski ve kaliper ortada (x = 0).
// - Lastik ve jant dudağı aynı bölüm sayısını (28) ve açıyı kullanır: kesişme çizgisi düzgün kalır.
// - Kaliper jantla birlikte döner (örnekli tek geometri); tek parça olduğu için dönüş de okunur.
import * as THREE from 'three';

const TAM = Math.PI * 2;
const S = 28; // çevre bölümü (lastik + jant dudağı/halka/fıçı)

// doğrusal renk (köşe renkleri doğrusal uzayda; onaltılık renkler THREE.Color ile çevrilir)
const hex = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const gri = (v, mavi = 1.08) => [v, v * 1.02, v * mavi];

// Üçgen biriktirici: konum + normal + renk, indekssiz (renk sınırları keskin kalsın diye)
class Yap {
  constructor() { this.p = []; this.n = []; this.c = []; }
  // sarım otomatik: yüz normali verilen köşe normallerinin ortalamasıyla aynı yöne baksın
  tri(a, b, c, na, nb, nc, ca, cb, cc) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
    if (fx * (na[0] + nb[0] + nc[0]) + fy * (na[1] + nb[1] + nc[1]) + fz * (na[2] + nb[2] + nc[2]) < 0) {
      [b, c] = [c, b]; [nb, nc] = [nc, nb]; [cb, cc] = [cc, cb];
    }
    this.p.push(...a, ...b, ...c); this.n.push(...na, ...nb, ...nc); this.c.push(...ca, ...cb, ...cc);
  }
  quad(a, b, c, d, na, nb, nc, nd, ca, cb, cc, cd) {
    this.tri(a, b, c, na, nb, nc, ca, cb, cc);
    this.tri(a, c, d, na, nc, nd, ca, cc, cd);
  }
  // düz dörtgen: normal köşegenlerin çarpımından, ipucu yönüne çevrilir
  flat(a, b, c, d, ipucu, ca, cb = ca, cc = cb, cd = ca) {
    const p = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], q = [d[0] - b[0], d[1] - b[1], d[2] - b[2]];
    let n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    const l = Math.hypot(...n) || 1, sg = n[0] * ipucu[0] + n[1] * ipucu[1] + n[2] * ipucu[2] < 0 ? -1 : 1;
    n = n.map((v) => (v * sg) / l);
    this.quad(a, b, c, d, n, n, n, n, ca, cb, cc, cd);
  }
  // dönel şerit: a → b profil noktaları {r, x, nr, nx}; ca: a kenarı rengi, cb: b kenarı rengi
  band(a, b, segs, ca, cb = ca, ofs = 0) {
    const P = (p, t) => [p.x, p.r * Math.cos(t), p.r * Math.sin(t)];
    const N = (p, t) => [p.nx, p.nr * Math.cos(t), p.nr * Math.sin(t)];
    for (let j = 0; j < segs; j++) {
      const t0 = ofs + (j / segs) * TAM, t1 = ofs + ((j + 1) / segs) * TAM;
      this.quad(P(a, t0), P(a, t1), P(b, t1), P(b, t0), N(a, t0), N(a, t1), N(b, t1), N(b, t0), ca, ca, cb, cb);
    }
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    return g;
  }
}

// profil noktası (s = taraf: +1 / −1, X'e göre aynalanır)
const pt = (s, r, x, nr, nx) => { const l = Math.hypot(nr, nx) || 1; return { r, x: s * x, nr: nr / l, nx: (s * nx) / l }; };
// silindirik → kartezyen (eksen X)
const cyl = (x, r, t) => [x, r * Math.cos(t), r * Math.sin(t)];
const cylN = (nx, nr, t) => [nx, nr * Math.cos(t), nr * Math.sin(t)];
const lerp = (a, b, u) => a + (b - a) * u;
const D = Math.PI / 180;

// ───────────────────────── LASTİK ─────────────────────────
// Kesit (18 inç, alçak profil): jant dudağının arkasından çıkan yanak (~13 cm), ortası hafif tümsekli;
// tümseğin üstünde 2 cm'lik hamur şeridi, altında hayalî marka yazısı, üstünde ince kod işaretleri;
// 4,2 cm yarıçaplı yuvarlak omuz, düz sırt (slick).
const KAUCUK = gri(0.0155); // yanak
const DIP = gri(0.005); // jant dudağının dibi (gölge)
const ALT = gri(0.0115);
const OMUZ = gri(0.012);
const SIRT = gri(0.0085, 1.1); // güneşe en çok bakan yüz: kırmızı/sarı örnek rengiyle kızıllaşmasın // basma yüzeyi
const SERIT = [1, 1, 1]; // hamur şeridi: örnek rengini aynen alır
const YAZI = gri(0.86, 1); // marka yazısı (örnek rengini alır, gerçek lastiklerdeki gibi renkli okunur)
const KOD = gri(0.42, 1); // ince ölçü/kod işaretleri

// hayalî yazılar: [orta açı°, [harf genişlikleri°]], boşluk 0.75°
const KELIMELER = [
  [0, [2.1, 1.9, 0.9, 2.2, 2.0, 1.7, 0, 2.1, 2.0]], // 0 = kelime arası
  [180, [2.0, 2.2, 0.9, 2.1]],
];
const KODLAR = [90, 270]; // üç ince çizgi: ölçü/üretim kodu izlenimi

export function buildTyre(w) {
  const hw = w / 2;
  const Y = new Yap();
  const sirt = [];
  for (const s of [-1, 1]) {
    // [r, x] (s=+1 için), yanakta normal komşulardan; omuz yayında normal yayın kendisinden
    const yay = (f) => [0.318 + 0.042 * Math.sin(f * D), hw - 0.05 + 0.042 * Math.cos(f * D), Math.sin(f * D), Math.cos(f * D)];
    const K = [
      [0.229, hw - 0.042], // P0 dudak arkası (gizli)
      [0.255, hw - 0.011], // P1
      [0.28, hw - 0.001], // P2 şerit altı (tümsek)
      [0.3, hw - 0.002], // P3 şerit üstü
      yay(10), yay(45), yay(90), // P4 omuz başı, P5, P6 sırt kenarı
    ];
    const p = K.map((k, i) => {
      if (k.length === 4) return pt(s, k[0], k[1], k[2], k[3]);
      const a = K[Math.max(0, i - 1)], b = K[i + 1];
      return pt(s, k[0], k[1], -(b[1] - a[1]), b[0] - a[0]);
    });
    Y.band(p[0], p[1], S, DIP, ALT);
    Y.band(p[1], p[2], S, ALT, KAUCUK);
    Y.band(p[2], p[3], S, SERIT); // hamur şeridi (örnek rengiyle boyanır)
    Y.band(p[3], p[4], S, KAUCUK, KAUCUK);
    Y.band(p[4], p[5], S, KAUCUK, OMUZ);
    Y.band(p[5], p[6], S, OMUZ, SIRT);
    sirt.push(p[6]);

    // yanak yüzeyindeki yükseltilmiş blok (yazı/işaret): a–b bandı içinde r0–r1, açı t0–t1
    const blok = (a, b, r0, r1, t0, t1, renk) => {
      const yuz = (r) => {
        const u = (r - a.r) / (b.r - a.r);
        const nx = lerp(a.nx, b.nx, u), nr = lerp(a.nr, b.nr, u), l = Math.hypot(nx, nr);
        return { x: lerp(a.x, b.x, u) + (nx / l) * 0.0012, r: r + (nr / l) * 0.0012, nx: nx / l, nr: nr / l };
      };
      const A = yuz(r0), B = yuz(r1);
      Y.quad(cyl(A.x, A.r, t0), cyl(A.x, A.r, t1), cyl(B.x, B.r, t1), cyl(B.x, B.r, t0),
        cylN(A.nx, A.nr, t0), cylN(A.nx, A.nr, t1), cylN(B.nx, B.nr, t1), cylN(B.nx, B.nr, t0), renk, renk, renk, renk);
    };
    // marka yazısı: şeridin altında, P1–P2 bandında
    for (const [orta, harfler] of KELIMELER) {
      const bos = 0.75, top = harfler.reduce((t, h) => t + (h || 1.2), 0) + bos * (harfler.length - 1);
      let t = (orta - top / 2) * D * s; // iki yanak da dışarıdan bakınca aynı yönde okunsun
      for (const h of harfler) {
        const t1 = t + (h || 1.2) * D * s;
        if (h) blok(p[1], p[2], 0.2595, 0.2735, Math.min(t, t1), Math.max(t, t1), YAZI);
        t = t1 + bos * D * s;
      }
    }
    // kod işaretleri: şeridin üstünde, P3–P4 bandında; üç ince çizgi
    for (const orta of KODLAR) {
      for (const [a0, a1] of [[-5.5, -1.2], [-0.4, 2.0], [2.8, 5.2]]) {
        blok(p[3], p[4], 0.3045, 0.3095, (orta + a0) * D, (orta + a1) * D, KOD);
      }
    }
  }
  Y.band(sirt[0], sirt[1], S, SIRT); // düz sırt
  return Y.geo();
}

// ───────────────────────── JANT ─────────────────────────
// 18 inç dövme jant: ince parlak dudak, grafit renkli hafif konik kapak halkası (5 küçük civata),
// beş çift (10) sırtlı, uca doğru genişleyen kol içe doğru çukurlaşarak öne çıkık göbeğe iner; göbekte parlak tutucu halka ve
// altıgen merkez somunu (ucunda pim deliği). Kolların arasından: ortada karbon fren diski (çan + sürtünme halkası),
// arkasında koyu fren kanalı yüzü, diski kavrayan kaliper ve koyu jant fıçısı görünür.
const DUDAK = hex('#c3c9d1'), DUDAK_IC = hex('#8d949e');
const HALKA_DIS = hex('#4a5059'), HALKA_IC = hex('#2c3036'), CIVATA = hex('#c9ced5');
const FICI = hex('#0f1114');
const KOL_KOK = hex('#30353c'), KOL_UC = hex('#58606a'), SIRT_KOK = hex('#3c424a'), SIRT_UC = hex('#737b86'), KOL_YAN = hex('#1b1e23');
const GOBEK_DIS = hex('#3d434b'), GOBEK_IC = hex('#59616b'), GOBEK_YAN = hex('#14161a');
const TUTUCU = hex('#9aa2ac'), SOMUN = hex('#d3d8de'), SOMUN_YAN = hex('#a9b0b9'), PIM = hex('#2a2e34');
// jantın içi gölgede: koyu tonlar (metalik malzeme gökyüzünü yansıtıp açmasın)
const CAN = hex('#3a3e44'), DISK_IC = hex('#2b2c2f'), DISK_DIS = hex('#3b3d41'), DISK_KENAR = hex('#151618'), KANAL = hex('#060708');
const KALIPER = hex('#80868f'), KALIPER_UST = hex('#a6acb5'), KALIPER_KOYU = hex('#474c54');

export function buildRim(w) {
  const hw = w / 2, xf = hw - 0.03; // xf: jant dudağının yüzü
  const Y = new Yap();
  const SG = 12, SD = 20; // göbek ve disk bölümleri (kolların arkasında kalır)
  const rFici = 0.214;
  for (const s of [1, -1]) {
    // ince dudak: dış kenarı lastiğin altına girer, yüzü düz
    Y.band(pt(s, 0.2405, xf - 0.003, 0.55, 0.83), pt(s, 0.226, xf, -0.06, 1), S, DUDAK, DUDAK_IC);
    // kapak halkası: dudağın iç kenarından içe doğru hafif konik
    const hx = (r) => xf - 0.01 * ((0.226 - r) / 0.027); // halka yüzünün x'i (s=+1)
    Y.band(pt(s, 0.226, xf, -0.25, 0.97), pt(s, 0.199, xf - 0.01, -0.25, 0.97), S, HALKA_DIS, HALKA_IC);
    // halkadaki 5 küçük civata (kol çiftlerinin arasında)
    for (let k = 0; k < 5; k++) {
      const t = (k / 5) * TAM + 36 * D, rc = 0.2125, h = 0.003, da = h / rc;
      const xa = s * (hx(rc - h) + 0.0012), xb = s * (hx(rc + h) + 0.0012);
      Y.flat(cyl(xa, rc - h, t - da), cyl(xa, rc - h, t + da), cyl(xb, rc + h, t + da), cyl(xb, rc + h, t - da), [s, 0, 0], CIVATA);
    }

    // kollar: 5 çift, çift içinde ±10° (kökte birleşir). Kökte dar ve gömük, uçta geniş ve halkanın altına girer
    const r0 = 0.07, r1 = 0.205, derin = 0.013;
    for (let k = 0; k < 10; k++) {
      const t = Math.floor(k / 2) * 72 * D + (k % 2 ? 10 : -10) * D;
      const xo = (r) => xf - lerp(0.043, 0.011, (r - r0) / (r1 - r0)); // kol ön yüzü (s=+1)
      const yari = [0.0105 / r0, 0.0165 / r1];
      const on = [], sirt = [], arka = [];
      [r0, r1].forEach((r, i) => {
        const x = s * xo(r);
        on.push([cyl(x, r, t - yari[i]), cyl(x, r, t + yari[i])]);
        sirt.push(cyl(x + s * 0.0018, r, t));
        arka.push([cyl(x - s * derin, r, t - yari[i]), cyl(x - s * derin, r, t + yari[i])]);
      });
      const ip = [s, 0, 0];
      // ön yüz: ortada sırt çizgisi olan iki eğik yarım
      Y.flat(on[0][0], on[1][0], sirt[1], sirt[0], ip, KOL_KOK, KOL_UC, SIRT_UC, SIRT_KOK);
      Y.flat(sirt[0], sirt[1], on[1][1], on[0][1], ip, SIRT_KOK, SIRT_UC, KOL_UC, KOL_KOK);
      // yan duvarlar
      Y.flat(on[0][0], on[1][0], arka[1][0], arka[0][0], [0, Math.sin(t), -Math.cos(t)], KOL_YAN);
      Y.flat(on[0][1], on[1][1], arka[1][1], arka[0][1], [0, -Math.sin(t), Math.cos(t)], KOL_YAN);
    }

    // göbek: kol köklerinin önüne çıkan hafif kubbeli kapak + diske inen yan duvar
    Y.band(pt(s, 0.076, xf - 0.037, 0.2, 0.98), pt(s, 0.044, xf - 0.031, 0.2, 0.98), SG, GOBEK_DIS, GOBEK_IC);
    Y.band(pt(s, 0.076, xf - 0.037, 1, 0), pt(s, 0.076, 0.016, 1, 0), SG, GOBEK_YAN);
    // parlak tutucu halka (iç kenarı somunun altında kalır)
    Y.band(pt(s, 0.044, xf - 0.031, 0.1, 1), pt(s, 0.026, xf - 0.029, 0, 1), SG, TUTUCU, SOMUN_YAN);
    // altıgen merkez somunu, ucunda koyu pim deliği
    const sr = 0.029, sx0 = xf - 0.033, sx1 = xf - 0.014, sxu = xf - 0.01;
    for (let j = 0; j < 6; j++) {
      const t0 = (j / 6) * TAM + Math.PI / 6, t1 = ((j + 1) / 6) * TAM + Math.PI / 6, tm = (t0 + t1) / 2;
      const yn = cylN(0, 1, tm), un = cylN(s * 0.93, 0.36, tm);
      Y.quad(cyl(s * sx0, sr, t0), cyl(s * sx0, sr, t1), cyl(s * sx1, sr, t1), cyl(s * sx1, sr, t0), yn, yn, yn, yn, SOMUN_YAN, SOMUN_YAN, SOMUN, SOMUN);
      Y.tri([s * sxu, 0, 0], cyl(s * sx1, sr, t0), cyl(s * sx1, sr, t1), [s, 0, 0], un, un, PIM, SOMUN, SOMUN);
    }
  }

  // jant fıçısı (iç yüz): kolların arasından bakınca lastiğin içi görünmesin
  Y.band(pt(1, rFici, xf - 0.006, -1, 0), pt(-1, rFici, xf - 0.006, -1, 0), S, FICI);

  // fren diski (x = ±0.016): çan + sürtünme halkası + çevresindeki koyu fren kanalı yüzü (aynı düzlem, aynı bölüm sayısı)
  for (const f of [1, -1]) {
    Y.band(pt(f, 0.076, 0.016, 0, 1), pt(f, 0.104, 0.016, 0, 1), SD, CAN);
    Y.band(pt(f, 0.104, 0.016, 0, 1), pt(f, 0.168, 0.016, 0, 1), SD, DISK_IC, DISK_DIS);
    Y.band(pt(f, 0.168, 0.016, 0, 1), pt(f, rFici + 0.0035, 0.016, 0, 1), SD, DISK_KENAR, KANAL); // fıçının arkasına taşar: köşede aralık kalmasın
  }

  // kaliper: diskin dış kenarını iki yandan kavrayan kavisli blok (jantla birlikte döner)
  {
    const ta = 1.15, tb = 2.05, n = 3, ri = 0.138, ro = 0.196, X = 0.043;
    for (let i = 0; i < n; i++) {
      const t0 = lerp(ta, tb, i / n), t1 = lerp(ta, tb, (i + 1) / n);
      Y.quad(cyl(-X, ro, t0), cyl(X, ro, t0), cyl(X, ro, t1), cyl(-X, ro, t1),
        cylN(0, 1, t0), cylN(0, 1, t0), cylN(0, 1, t1), cylN(0, 1, t1), KALIPER, KALIPER, KALIPER, KALIPER);
      for (const xs of [X, -X]) {
        const nn = [Math.sign(xs), 0, 0];
        Y.quad(cyl(xs, ri, t0), cyl(xs, ro, t0), cyl(xs, ro, t1), cyl(xs, ri, t1), nn, nn, nn, nn, KALIPER_KOYU, KALIPER_UST, KALIPER_UST, KALIPER_KOYU);
      }
    }
    Y.flat(cyl(-X, ri, ta), cyl(X, ri, ta), cyl(X, ro, ta), cyl(-X, ro, ta), [0, Math.sin(ta), -Math.cos(ta)], KALIPER_KOYU, KALIPER_KOYU, KALIPER, KALIPER);
    Y.flat(cyl(-X, ri, tb), cyl(X, ri, tb), cyl(X, ro, tb), cyl(-X, ro, tb), [0, -Math.sin(tb), Math.cos(tb)], KALIPER_KOYU, KALIPER_KOYU, KALIPER, KALIPER);
  }
  return Y.geo();
}

// Önizleme: oyundaki gibi örnekli çizim (InstancedMesh + setColorAt ile hamur rengi)
// q: don=<radyan> tekerleri döndürür
export async function preview({ env, q }) {
  const g = new THREE.Group();
  const don = q && q.has('don') ? +q.get('don') : 0;
  const hamur = ['#ff3b47', '#ffd23f', '#eef0f3'];
  const gen = [0.37, 0.41, 0.41];
  const tMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0 });
  const rMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.6, envMap: env });
  const M = new THREE.Matrix4(), c = new THREE.Color();
  gen.forEach((w, i) => {
    const t = new THREE.InstancedMesh(buildTyre(w), tMat, 1), r = new THREE.InstancedMesh(buildRim(w), rMat, 1);
    M.makeRotationX(don + i * 0.7); M.setPosition(0, 0.36, (i - 1) * 0.95);
    t.setMatrixAt(0, M); r.setMatrixAt(0, M);
    t.setColorAt(0, c.set(hamur[i]));
    g.add(t, r);
  });
  return g;
}
