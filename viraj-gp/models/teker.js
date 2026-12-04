// Viraj GP · MODEL: lastik ve jant
// SÖZLEŞME (değiştirme): eksen X, merkez orijinde, dış yarıçap 0.36 m, w = lastik genişliği (ön 0.37, arka 0.41).
//  buildTyre(w) → BufferGeometry, 'color' köşe renkli: kauçuk çok koyu (~0.07 gri), yanaklardaki hamur şeridi BEYAZ (1,1,1).
//    Oyunda InstancedMesh örnek rengiyle çarpılır → şerit hamur rengini alır (kırmızı/sarı/beyaz), kauçuk siyah kalır.
//  buildRim(w) → BufferGeometry, 'color' köşe renkli (sabit renkler). Örnek rengi KULLANILMAZ.
//  Her biri en fazla ~900 üçgen (80 tekerlek aynı anda çizilir).
//
// Not (2022 sonrası 18 inç görünüm): kauçuk ~0.03'e indirildi; 0.07 sarı örnek rengiyle çarpılınca kahverengi görünüyordu.
// Oyun aynı geometriyi sol ve sağ tekerde aynalamadan kullanıyor (js/car.js), bu yüzden lastik de jant da
// X'e göre simetrik: iki yanakta şerit, iki yüzde jant kapağı var (iç yüzdeki kapak fren kanalı gibi okunur).
import * as THREE from 'three';

const TAM = Math.PI * 2;

// doğrusal renk (köşe renkleri doğrusal uzayda; onaltılık renkler THREE.Color ile çevrilir)
const hex = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const KAUCUK = [0.017, 0.0175, 0.019]; // yanak: sarıyla çarpılınca bile siyah kalacak kadar koyu
const SIRT = [0.012, 0.0125, 0.0135]; // basma yüzeyi (düz, desensiz)
const SERIT = [1, 1, 1]; // hamur şeridi: örnek rengini aynen alır
const YAZI = [0.92, 0.92, 0.92]; // yanaktaki yazı şeridi çizgileri (marka yok)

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
  // dönel şerit: a → b profil noktaları {r, x, nr, nx}; col sabit renk ya da (j) => renk
  band(a, b, segs, col, colB = null, ofs = 0) {
    const P = (p, t) => [p.x, p.r * Math.cos(t), p.r * Math.sin(t)];
    const N = (p, t) => [p.nx, p.nr * Math.cos(t), p.nr * Math.sin(t)];
    for (let j = 0; j < segs; j++) {
      const t0 = ofs + (j / segs) * TAM, t1 = ofs + ((j + 1) / segs) * TAM;
      const ca = typeof col === 'function' ? col(j) : col, cb = colB || ca;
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

// ───────────────────────── LASTİK ─────────────────────────
// Kesit: jant dudağının arkasından çıkan alçak yanak (18 inç → yanak ~13 cm), yanakta kalın hamur şeridi,
// yuvarlatılmış omuz, düz sırt (slick). 36 bölüm: yandan bakınca yuvarlak.
const S_LASTIK = 36;
// yazı şeridi "kelimeleri" (derece): iki karşılıklı yay, farklı uzunlukta → dönüş görünür
const YAZILAR = [
  [90, [6, 2.4, 3.6, 2.4, 7.5]],
  [270, [3.2, 8, 3.2]],
];

export function buildTyre(w) {
  const hw = w / 2, xf = hw - 0.03; // xf: jant dudağının yüzü
  const Y = new Yap();
  const kenar = [];
  for (const s of [-1, 1]) {
    // P0 dudak arkası (gizli) → P1 şerit altı → P2 şerit üstü / omuz başı → omuz yayı → P5 sırt kenarı
    const p = [pt(s, 0.236, xf - 0.004, -0.55, 0.84), pt(s, 0.273, hw - 0.005, -0.16, 0.99)];
    for (const f of [0, 30, 60, 90]) { // omuz yayı: merkez (0.32, hw−0.042), yarıçap 0.04
      const a = (f * Math.PI) / 180;
      p.push(pt(s, 0.32 + 0.04 * Math.sin(a), hw - 0.042 + 0.04 * Math.cos(a), Math.sin(a), Math.cos(a)));
    }
    Y.band(p[0], p[1], S_LASTIK, KAUCUK); // alt yanak
    Y.band(p[1], p[2], S_LASTIK, SERIT); // hamur şeridi (örnek rengiyle boyanır)
    Y.band(p[2], p[3], S_LASTIK, KAUCUK); // omuz
    Y.band(p[3], p[4], S_LASTIK, KAUCUK);
    Y.band(p[4], p[5], S_LASTIK, KAUCUK, SIRT);
    kenar.push(p[5]);

    // yazı şeridi: alt yanakta, yüzeyden 2 mm dışarıda ince bloklar
    const a0 = p[0], a1 = p[1];
    const sn = [a0.nx, a0.nr]; // alt yanak yüz normali (x, r)
    const onYuz = (r) => { const k = (r - a0.r) / (a1.r - a0.r); return a0.x + k * (a1.x - a0.x) + sn[0] * 0.002; };
    const rr = (r) => r + sn[1] * 0.002;
    const r0 = 0.2505, r1 = 0.2625;
    for (const [orta, bloklar] of YAZILAR) {
      const bosluk = 1.3, top = bloklar.reduce((t, b) => t + b, 0) + bosluk * (bloklar.length - 1);
      let t = ((orta - top / 2) * Math.PI) / 180;
      for (const b of bloklar) {
        const t1 = t + (b * Math.PI) / 180;
        const n0 = cylN(sn[0], sn[1], t), n1 = cylN(sn[0], sn[1], t1);
        Y.quad(cyl(onYuz(r0), rr(r0), t), cyl(onYuz(r0), rr(r0), t1), cyl(onYuz(r1), rr(r1), t1), cyl(onYuz(r1), rr(r1), t),
          n0, n1, n1, n0, YAZI, YAZI, YAZI, YAZI);
        t = t1 + (bosluk * Math.PI) / 180;
      }
    }
  }
  Y.band(kenar[0], kenar[1], S_LASTIK, SIRT); // düz sırt
  return Y.geo();
}

// ───────────────────────── JANT ─────────────────────────
// 18 inç jant: parlak dudak halkası, içe gömük hafif içbükey kapak (wheel cover), 5 kıvrık aerodinamik yarık,
// gömük göbek ve altıgen merkez somunu. Yarıklar koyu: içerideki fren kanalı izlenimi.
const S_JANT = 32;
const DUDAK = hex('#a7aeb8'), DUVAR = hex('#2a2e35'), KAPAK = hex('#5b626d'), KAPAK_KENAR = hex('#3d434c');
const YARIK = hex('#08090b'), YARIK_ICI = hex('#1a1612'), GOBEK = hex('#0e0f12'), SOMUN = hex('#cfd4db'), SOMUN_UC = hex('#7e858f');
const VURGU = hex('#e8ecf1');

export function buildRim(w) {
  const hw = w / 2, xf = hw - 0.03;
  const Y = new Yap();
  for (const s of [1, -1]) {
    // jant dudağı: yuvarlatılmış ön yüz + kapağa inen iç duvar
    Y.band(pt(s, 0.2445, xf, 0.5, 0.87), pt(s, 0.223, xf, -0.05, 1), S_JANT, DUDAK);
    Y.band(pt(s, 0.223, xf, -0.9, 0.45), pt(s, 0.2145, xf - 0.015, -0.9, 0.45), S_JANT, DUVAR);
    // kapak: hafif içbükey disk (kenarda koyu halka)
    const xk = [xf - 0.014, xf - 0.0195, xf - 0.0165], rk = [0.2165, 0.14, 0.066];
    Y.band(pt(s, rk[0], xk[0], -0.07, 1), pt(s, rk[1], xk[1], 0, 1), S_JANT, KAPAK_KENAR, KAPAK);
    Y.band(pt(s, rk[1], xk[1], 0, 1), pt(s, rk[2], xk[2], 0.06, 1), S_JANT, KAPAK);
    const kapakX = (r) => (r >= rk[1] ? xk[1] + ((r - rk[1]) / (rk[0] - rk[1])) * (xk[0] - xk[1]) : xk[2] + ((r - rk[2]) / (rk[1] - rk[2])) * (xk[1] - xk[2]));
    // göbek çukuru: iç duvar + taban
    const xt = xf - 0.034;
    Y.band(pt(s, rk[2], xk[2], -1, 0), pt(s, rk[2], xt, -1, 0), S_JANT, GOBEK);
    const tabR = 0.07, nt = 12;
    for (let j = 0; j < nt; j++) {
      const t0 = (j / nt) * TAM, t1 = ((j + 1) / nt) * TAM, n = [s, 0, 0];
      Y.tri([s * xt, 0, 0], cyl(s * xt, tabR, t0), cyl(s * xt, tabR, t1), n, n, n, GOBEK, GOBEK, GOBEK);
    }
    // altıgen merkez somunu (yüzeyden biraz taşar, ucu hafif sivri)
    const sr = 0.045, sx0 = xt, sx1 = xf - 0.011, sxu = xf - 0.005;
    for (let j = 0; j < 6; j++) {
      const t0 = (j / 6) * TAM + Math.PI / 6, t1 = ((j + 1) / 6) * TAM + Math.PI / 6, tm = (t0 + t1) / 2;
      const yn = cylN(0, 1, tm);
      Y.quad(cyl(s * sx0, sr, t0), cyl(s * sx0, sr, t1), cyl(s * sx1, sr, t1), cyl(s * sx1, sr, t0), yn, yn, yn, yn, SOMUN, SOMUN, SOMUN, SOMUN);
      const un = cylN(s * 0.93, 0.37, tm);
      Y.tri([s * sxu, 0, 0], cyl(s * sx1, sr, t0), cyl(s * sx1, sr, t1), un, un, un, SOMUN_UC, SOMUN, SOMUN);
    }
    // 5 kıvrık yarık: içten dışa ~32° süpürülür, dışa doğru genişler; kapaktan 2 mm önde
    const rIc = 0.09, rDis = 0.198, supur = 0.56, istasyon = 4;
    for (let k = 0; k < 5; k++) {
      const t0 = (k / 5) * TAM + 0.3;
      const kenarA = [], kenarB = [];
      for (let i = 0; i < istasyon; i++) {
        const u = i / (istasyon - 1), r = rIc + u * (rDis - rIc);
        const tc = t0 + supur * u * (0.6 + 0.4 * u); // dışa doğru artan süpürme
        const yari = (0.006 + 0.011 * u) / r; // açısal yarı genişlik
        const x = s * (kapakX(r) + 0.002);
        kenarA.push(cyl(x, r, tc - yari)); kenarB.push(cyl(x, r, tc + yari));
      }
      const n = [s, 0, 0];
      for (let i = 0; i < istasyon - 1; i++) {
        Y.quad(kenarA[i], kenarA[i + 1], kenarB[i + 1], kenarB[i], n, n, n, n, YARIK, YARIK, YARIK_ICI, YARIK_ICI);
      }
    }
    // tek bir açık renk yay (~50°): desen 5 katlı simetrik olmasın, dönüş uzaktan da okunsun
    {
      const r0 = 0.186, r1 = 0.198, ta = 1.02, yay = 0.84, nb = 4, n = [s, 0, 0];
      const x0 = s * (kapakX(r0) + 0.002), x1 = s * (kapakX(r1) + 0.002);
      for (let i = 0; i < nb; i++) {
        const a = ta + (yay * i) / nb, b = ta + (yay * (i + 1)) / nb;
        Y.quad(cyl(x0, r0, a), cyl(x0, r0, b), cyl(x1, r1, b), cyl(x1, r1, a), n, n, n, n, VURGU, VURGU, VURGU, VURGU);
      }
    }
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
