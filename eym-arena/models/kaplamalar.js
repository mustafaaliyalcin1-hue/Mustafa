// Eym Dr. Arena 3D · silah kaplamaları (v 11–17). Dokuların hepsi burada kodla çizilir (özgün, fotoğraf yok);
// rastgelelik sabit tohumlu, her açılışta aynı desen çıkar.
//
// Arayüz:
//   EYM.skin(v)      → { main, dark } (MeshStandardMaterial) ya da null. v başına bir kez üretilir, önbellekte tutulur.
//                      main: M.d / M.a / M.s kullanan ağlara, dark: M.p (polimer: kabza, dipçik) kullananlara. M.l / M.v aynen kalır.
//   EYM.skinTick(t)  → t saniye; gökkuşağı kaplamalarını yavaşça kaydırır (her karede çağrılabilir, çok ucuz).
//   EYM.skinList     → [{ v, t, r, ad }] kaplama listesi (t silah türü, r enderlik).
//
// Doku yerleşimi: silah geometrilerinin UV'leri birbirinden çok farklı (Box, Cylinder, Extrude, Lathe, birleştirilmiş
// parçalar), o yüzden malzeme dokuyu UV yerine modelin kendi koordinatlarından üç yönlü (triplanar) okur: her yüz,
// normaline en yakın eksenden izdüşümle boyanır → bütün parçalarda aynı ölçek, gerilme yok, dikiş yok.
// (three.js r110–r135 dışında ya da kopyalanan malzemede düz UV + RepeatWrapping'e döner.)
(function () {
  'use strict';
  try {
    if (!window.EYM || !window.THREE) return;
    const T = window.THREE;
    const REV = parseInt(T.REVISION, 10) || 0;
    const TRI = REV >= 110 && REV < 136; // mapTexelToLinear / emissiveMapTexelToLinear bu aralıkta var

    // ---------- rastgele + gürültü (hepsi kesintisiz döşenir) ----------
    function rng(seed) {
      let a = seed >>> 0;
      return function () {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    // periyodik gradyan (Perlin) gürültüsü: x,y kafes koordinatı, px,py periyot (2'nin kuvveti, ≤ 256)
    function perlin(rnd) {
      const P = new Uint16Array(512), GX = new Float32Array(256), GY = new Float32Array(256);
      for (let i = 0; i < 256; i++) { P[i] = i; const a = rnd() * 6.2831853; GX[i] = Math.cos(a); GY[i] = Math.sin(a); }
      for (let i = 255; i > 0; i--) { const j = (rnd() * (i + 1)) | 0, t = P[i]; P[i] = P[j]; P[j] = t; }
      for (let i = 0; i < 256; i++) P[i + 256] = P[i];
      return function (x, y, px, py) {
        const xf = Math.floor(x), yf = Math.floor(y), fx = x - xf, fy = y - yf, mx = px - 1, my = py - 1;
        const xi = xf & mx, yi = yf & my, x1 = (xi + 1) & mx, y1 = (yi + 1) & my;
        const a = P[P[xi] + yi], b = P[P[x1] + yi], c = P[P[xi] + y1], d = P[P[x1] + y1];
        const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
        const n00 = GX[a] * fx + GY[a] * fy, n10 = GX[b] * (fx - 1) + GY[b] * fy;
        const n01 = GX[c] * fx + GY[c] * (fy - 1), n11 = GX[d] * (fx - 1) + GY[d] * (fy - 1);
        const i0 = n00 + (n10 - n00) * u, i1 = n01 + (n11 - n01) * u;
        return (i0 + (i1 - i0) * v) * 1.4; // ≈ −1…1
      };
    }
    // fraktal gürültü; u,v döşeme koordinatı (0…1 bir döşeme), px,py ilk oktavın periyodu.
    // Oktavlar kafes içinde kaydırılır (periyot bozulmaz), yoksa hepsi u=0 / v=0 çizgisinde sıfırlanıp iz bırakır
    function fbm(N, u, v, px, py, oct) {
      let s = 0, a = 1, w = 0, fx = px, fy = py;
      for (let i = 0; i < oct; i++) { s += a * N(u * fx + 0.31 + i * 0.618, v * fy + 0.67 + i * 0.382, fx, fy); w += a; a *= 0.5; fx *= 2; fy *= 2; }
      return s / w;
    }
    // kesintisiz Voronoi: n×n hücre, hücre başına bir nokta. o[0] en yakın kenara uzaklık (hücre birimi),
    // o[1] hücre no, o[2] noktaya uzaklık, o[3..4] pikselden noktaya vektör
    function voronoi(rnd, n) {
      const PX = new Float32Array(n * n), PY = new Float32Array(n * n), WR = new Int32Array(n + 8);
      for (let i = 0; i < n * n; i++) { PX[i] = 0.08 + rnd() * 0.84; PY[i] = 0.08 + rnd() * 0.84; }
      for (let k = -4; k < n + 4; k++) WR[k + 4] = ((k % n) + n) % n;
      return function (u, v, o) {
        u -= Math.floor(u); v -= Math.floor(v);
        const x = u * n, y = v * n;
        let ix = Math.floor(x), iy = Math.floor(y);
        if (ix >= n) ix = n - 1; if (iy >= n) iy = n - 1;
        const fx = x - ix, fy = y - iy;
        let md = 9, mx = 0, my = 0, gi = 0, gj = 0, mc = 0;
        for (let j = -1; j <= 1; j++) {
          const row = WR[iy + j + 4] * n;
          for (let i = -1; i <= 1; i++) {
            const c = row + WR[ix + i + 4], rx = i + PX[c] - fx, ry = j + PY[c] - fy, d = rx * rx + ry * ry;
            if (d < md) { md = d; mx = rx; my = ry; gi = i; gj = j; mc = c; }
          }
        }
        let bn = 9, bl = 1; // en yakın kenar: bn / √bl (karekök sona); en yakın noktanın 3×3 komşuluğu yeterli
        for (let j = gj - 1; j <= gj + 1; j++) {
          const row = WR[iy + j + 4] * n;
          for (let i = gi - 1; i <= gi + 1; i++) {
            const c = row + WR[ix + i + 4], rx = i + PX[c] - fx, ry = j + PY[c] - fy;
            const dx = rx - mx, dy = ry - my, l2 = dx * dx + dy * dy;
            if (l2 > 1e-6) { const num = ((mx + rx) * dx + (my + ry) * dy) * 0.5; if (num * num * bl < bn * bn * l2) { bn = num; bl = l2; } }
          }
        }
        o[0] = bn / Math.sqrt(bl); o[1] = mc; o[2] = Math.sqrt(md); o[3] = mx; o[4] = my;
      };
    }
    const cl = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
    const ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
    const mix = (a, b, t) => a + (b - a) * t;
    const fr = (x) => x - Math.floor(x);

    function canvas(s) { const c = document.createElement('canvas'); c.width = c.height = s; return c; }
    // her piksel için fn(u, v, renk[3], ışıma[3]) (0…1). v yukarı doğru artar (dokunun üstü = modelde yukarı)
    function paint(s, fn) {
      const cc = canvas(s), ce = canvas(s), xc = cc.getContext('2d'), xe = ce.getContext('2d');
      const ic = xc.createImageData(s, s), ie = xe.createImageData(s, s), dc = ic.data, de = ie.data;
      const c = [0, 0, 0], g = [0, 0, 0];
      for (let y = 0; y < s; y++) {
        const v = 1 - (y + 0.5) / s;
        for (let x = 0; x < s; x++) {
          fn((x + 0.5) / s, v, c, g);
          const k = (y * s + x) * 4;
          dc[k] = c[0] * 255; dc[k + 1] = c[1] * 255; dc[k + 2] = c[2] * 255; dc[k + 3] = 255;
          de[k] = g[0] * 255; de[k + 1] = g[1] * 255; de[k + 2] = g[2] * 255; de[k + 3] = 255;
        }
      }
      xc.putImageData(ic, 0, 0); xe.putImageData(ie, 0, 0);
      return { c: cc, e: ce };
    }
    // s×s ızgara (s 2'nin kuvveti): pahalı alanlar küçük ızgarada hesaplanır, büyük dokuda yumuşak (çift doğrusal) okunur
    function grid(s, fn) { // fn(u, v, k): k dizi sırası
      for (let y = 0; y < s; y++) { const v = 1 - (y + 0.5) / s; for (let x = 0; x < s; x++) fn((x + 0.5) / s, v, y * s + x); }
    }
    function lin(F, s, u, v) {
      let fx = u * s - 0.5, fy = (1 - v) * s - 0.5;
      const x0 = Math.floor(fx), y0 = Math.floor(fy), m = s - 1; fx -= x0; fy -= y0;
      const a = x0 & m, b = (x0 + 1) & m, c = (y0 & m) * s, d = ((y0 + 1) & m) * s;
      const p = F[c + a] + (F[c + b] - F[c + a]) * fx, q = F[d + a] + (F[d + b] - F[d + a]) * fx;
      return p + (q - p) * fy;
    }
    function field(s, fn) {
      const F = new Float32Array(s * s);
      grid(s, (u, v, k) => { F[k] = fn(u, v); });
      return (u, v) => lin(F, s, u, v);
    }

    // ---------- 11 · Zehir: siyah zemin, zehir yeşili duman kıvrımları ----------
    function genZehir() {
      const N = perlin(rng(1101));
      const QX = field(64, (u, v) => fbm(N, u, v, 2, 2, 3)), QY = field(64, (u, v) => fbm(N, u + 0.37, v + 0.71, 2, 2, 3));
      const M = field(32, (u, v) => fbm(N, u + 0.53, v + 0.19, 2, 2, 2));
      return paint(256, (u, v, c, g) => {
        const qx = QX(u, v), qy = QY(u, v), m = M(u, v);
        const n = fbm(N, u + 0.3 * qx, v + 0.3 * qy, 4, 4, 4);
        const n2 = fbm(N, u - 0.25 * qy + 0.5, v + 0.25 * qx, 8, 8, 2);
        const dens = cl(0.55 + m * 1.6);
        let w = Math.max(0, 1 - Math.abs(n) * 4.2); w = w * w * w * (0.35 + 0.65 * dens);
        let w2 = Math.max(0, 1 - Math.abs(n2) * 5.5); w2 = w2 * w2 * w2 * 0.5 * dens;
        const fog = dens * dens * 0.1 * (0.6 + 0.4 * (qx + 1) * 0.5);
        const k = Math.min(1, w + w2), k4 = k * k * k * k;
        c[0] = 0.015 + fog * 0.25 + k * 0.32 + k4 * 0.5;
        c[1] = 0.025 + fog * 0.9 + k * 0.92 + k4 * 0.08;
        c[2] = 0.02 + fog * 0.25 + k * 0.1 + k4 * 0.42;
        const e = k * Math.sqrt(k) + fog * 0.6;
        g[0] = e * 0.38 + k4 * 0.4; g[1] = e; g[2] = e * 0.12 + k4 * 0.3;
      });
    }

    // ---------- 12 · Alev: koyu kızıldan sarıya, yukarı yalayan alev dilleri ----------
    function flameCol(h, o) { // 0 koyu kızıl → kırmızı → turuncu → sarı → açık sarı
      h = cl(h);
      if (h < 0.35) { const t = h / 0.35; o[0] = mix(0.13, 0.62, t); o[1] = mix(0.005, 0.04, t); o[2] = mix(0.01, 0.0, t); }
      else if (h < 0.62) { const t = (h - 0.35) / 0.27; o[0] = mix(0.62, 1.0, t); o[1] = mix(0.04, 0.32, t); o[2] = 0; }
      else if (h < 0.85) { const t = (h - 0.62) / 0.23; o[0] = 1; o[1] = mix(0.32, 0.72, t); o[2] = mix(0, 0.05, t); }
      else { const t = (h - 0.85) / 0.15; o[0] = 1; o[1] = mix(0.72, 0.95, t); o[2] = mix(0.05, 0.55, t); }
    }
    function genAlev() {
      const N = perlin(rng(1201)), W = field(64, (u, v) => fbm(N, u, v, 2, 1, 3));
      // alev sırası (döşeme başına 2): keskin, girdaplı üst kenar = yukarı sivrilen alev dilleri; aşağı doğru kızıla söner.
      // prof iki uçta da 0 → sıralar dikişsiz birleşir; arkadaki ikinci sıra boşlukları doldurur
      const prof = (t) => ss(0, 0.1, t) * Math.pow(1 - t, 1.35);
      return paint(256, (u, v, c, g) => {
        const w = W(u, v), y = -v;
        const n = fbm(N, u + 0.1 * w, v, 8, 2, 4);
        const n2 = fbm(N, u + 0.5, v + 0.3 * n, 16, 4, 2);
        const h1 = prof(fr(y * 2 + 0.65 * n + 0.3 * w)) * (0.95 + 0.6 * n2);
        const h2 = prof(fr(y * 2 + 0.5 + 0.6 * n2 + 0.35 * n - 0.3 * w)) * (0.75 + 0.4 * n);
        const h = Math.max(h1, h2 * 0.8) + 0.06 + 0.06 * n;
        flameCol(h, c);
        const e = ss(0.42, 1, h);
        g[0] = c[0] * e; g[1] = c[1] * e; g[2] = c[2] * e;
      });
    }

    // ---------- 13 · Buz: açık mavi, kırık buz parçaları ----------
    function genBuz() {
      const R = rng(1301), N = perlin(R), V = voronoi(R, 5), V2 = voronoi(R, 13);
      const SH = new Float32Array(25), GX = new Float32Array(25), GY = new Float32Array(25);
      for (let i = 0; i < 25; i++) { SH[i] = R(); const a = R() * 6.2832; GX[i] = Math.cos(a); GY[i] = Math.sin(a); }
      const FN = field(128, (u, v) => fbm(N, u, v, 8, 8, 3)), MK = field(32, (u, v) => fbm(N, u + 0.3, v + 0.6, 2, 2, 2));
      const o = [0, 0, 0, 0, 0], o2 = [0, 0, 0, 0, 0];
      return paint(256, (u, v, c, g) => {
        V(u, v, o);
        const id = o[1], e1 = o[0], mk = ss(-0.05, 0.2, MK(u, v));
        if (mk > 0) V2(u, v, o2);
        const t = cl(0.25 + SH[id] * 0.55 + (o[3] * GX[id] + o[4] * GY[id]) * 0.6 + FN(u, v) * 0.18); // parça içi ışık eğimi
        let r = mix(0.3, 0.84, t), gg = mix(0.62, 0.94, t), b = mix(0.9, 1.0, t);
        const crack = 1 - ss(0.01, 0.045, e1);                                  // kırık çizgisi (beyaz)
        const shade = ss(0.04, 0.065, e1) * (1 - ss(0.065, 0.16, e1));          // kırığın yanında koyu kırılma
        const mic = mk > 0 ? (1 - ss(0.02, 0.065, o2[0])) * mk * 0.7 : 0; // ince çatlaklar
        r *= 1 - shade * 0.4; gg *= 1 - shade * 0.25; b *= 1 - shade * 0.08;
        const wv = Math.max(crack, mic);
        c[0] = mix(r, 0.96, wv); c[1] = mix(gg, 0.99, wv); c[2] = mix(b, 1, wv);
        const e = wv * 0.85 + 0.1 * t;
        g[0] = e * 0.72; g[1] = e * 0.92; g[2] = e;
      });
    }

    // ---------- 14 · Don: koyu maviden beyaza, kırağı kristalleri ----------
    function genDon() {
      const R = rng(1401), N = perlin(R), S = 512;
      const D = field(64, (u, v) => cl(0.58 + 1.7 * fbm(N, u, v, 2, 2, 3))); // kırağı yoğunluğu
      const bg = paint(256, (u, v, c, g) => {
        const d = D(u, v), f = fbm(N, u, v, 16, 16, 2), hz = d * d * (0.45 + 0.15 * f);
        c[0] = mix(0.025, 0.1, d) + hz * 0.8; c[1] = mix(0.07, 0.27, d) + hz * 0.85; c[2] = mix(0.2, 0.58, d) + hz * 0.9;
        g[0] = hz * 0.25; g[1] = hz * 0.35; g[2] = hz * 0.45;
      });
      const cc = canvas(S), ce = canvas(S), xc = cc.getContext('2d'), xe = ce.getContext('2d');
      xc.drawImage(bg.c, 0, 0, S, S); xe.drawImage(bg.e, 0, 0, S, S);
      const L = [[], [], []]; // derinliğe göre çizgi parçaları (x1,y1,x2,y2)
      let bx0 = 0, by0 = 0, rad = 0; // şu anki kristalin merkezi / yarıçapı (kenardan taşanlar karşı kenara da çizilir)
      function seg(lv, x1, y1, x2, y2) {
        for (let oy = -S; oy <= S; oy += S) {
          if (by0 + oy < -rad || by0 + oy > S + rad) continue;
          for (let ox = -S; ox <= S; ox += S) {
            if (bx0 + ox < -rad || bx0 + ox > S + rad) continue;
            L[lv].push(x1 + ox, y1 + oy, x2 + ox, y2 + oy);
          }
        }
      }
      function branch(x, y, a, len, lv) {
        const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
        seg(lv, x, y, ex, ey);
        if (lv >= 2 || len < 5) return;
        const k = lv === 0 ? 6 : 3;
        for (let i = 1; i <= k; i++) {
          const t = (i - 0.3 + R() * 0.6) / (k + 0.4), px = x + (ex - x) * t, py = y + (ey - y) * t;
          const sl = len * (1 - t) * (lv === 0 ? 0.55 : 0.45) * (0.6 + R() * 0.7);
          branch(px, py, a + 1.0472, sl, lv + 1);
          branch(px, py, a - 1.0472, sl, lv + 1);
        }
      }
      let placed = 0;
      for (let tries = 0; placed < 42 && tries < 500; tries++) {
        const x = R(), y = R(), d = D(x, 1 - y);
        if (R() > d * 1.2 + 0.05) continue;
        placed++;
        bx0 = x * S; by0 = y * S;
        if (R() < 0.6) { // tüy gibi uzayan kırağı dalı
          const len = 50 + R() * 110 * (0.5 + d), a = R() * 6.2832;
          rad = len; branch(bx0, by0, a, len, 0);
          if (R() < 0.5) branch(bx0, by0, a + 2.4 + R() * 1.4, len * 0.6, 0);
        } else { // altı kollu kar kristali
          const len = 12 + R() * 22, a = R() * 1.05;
          rad = len;
          for (let i = 0; i < 6; i++) branch(bx0, by0, a + i * 1.0472, len, 1);
        }
      }
      const LW = [3.2, 2.1, 1.4], A = [0.9, 0.75, 0.6];
      for (let lv = 0; lv < 3; lv++) {
        const q = L[lv];
        [[xc, 'rgba(236,248,255,' + A[lv] + ')'], [xe, 'rgba(160,220,255,' + A[lv] * 0.85 + ')']].forEach(([x, col]) => {
          x.lineCap = 'round'; x.lineWidth = LW[lv]; x.strokeStyle = col; x.beginPath();
          for (let i = 0; i < q.length; i += 4) { x.moveTo(q[i], q[i + 1]); x.lineTo(q[i + 2], q[i + 3]); }
          x.stroke();
        });
      }
      xc.fillStyle = 'rgba(255,255,255,0.95)'; xe.fillStyle = 'rgba(210,240,255,0.95)';
      for (let i = 0; i < 220; i++) { // ince parıltı noktaları
        const x = Math.floor(R() * S), y = Math.floor(R() * S), z = R() < 0.25 ? 3 : 2;
        xc.fillRect(x, y, z, z); xe.fillRect(x, y, z, z);
      }
      return { c: cc, e: ce };
    }

    // ---------- 15 · Lav: siyah-kızıl kabuk, parlayan lav çatlak ağı ----------
    function genLav() {
      const R = rng(1501), N = perlin(R), V = voronoi(R, 5), V2 = voronoi(R, 12);
      const WX = field(128, (u, v) => fbm(N, u, v, 4, 4, 3)), WY = field(128, (u, v) => fbm(N, u + 0.5, v + 0.3, 4, 4, 3));
      const WD = field(32, (u, v) => fbm(N, u, v + 0.4, 4, 4, 2)), TM = field(32, (u, v) => fbm(N, u + 0.5, v, 4, 4, 2));
      const o = [0, 0, 0, 0, 0];
      return paint(256, (u, v, c, g) => {
        const wx = WX(u, v), wy = WY(u, v), uu = u + 0.045 * wx, vv = v + 0.045 * wy; // kıvrık çatlaklar
        V(uu, vv, o); const e1 = o[0];
        const tm = ss(-0.05, 0.25, TM(u, v));
        let thin = 0;
        if (tm > 0) { V2(uu + 0.02 * wy, vv - 0.02 * wx, o); const q2 = o[0] / 0.06; thin = Math.exp(-q2 * q2) * tm * 0.75; }
        const wd = 0.05 + 0.06 * cl(0.5 + WD(u, v) * 1.5); // çatlak genişliği yer yer değişir
        const q = e1 / wd, core = Math.exp(-q * q);
        const halo = Math.exp(-e1 / 0.16) * 0.55;
        const hot = Math.min(1, core + thin * (1 - core)), h2 = hot * hot;
        const rough = 0.5 + 0.5 * fbm(N, u + 0.2, v + 0.8, 16, 16, 2);
        // kabuk: kara bazalt, çatlağa doğru kızıl
        const r = 0.05 + 0.06 * rough + halo * 0.35, gg = 0.025 + 0.03 * rough + halo * 0.04, b = 0.02 + 0.025 * rough;
        // lav: kızıl → turuncu → sarı çekirdek
        const lg = mix(0.18, 0.85, h2), lb = 0.3 * h2 * h2;
        c[0] = mix(r, 1, hot); c[1] = mix(gg, lg, hot); c[2] = mix(b, lb, hot);
        const e = hot + halo * 0.35;
        g[0] = cl(e); g[1] = cl(e * lg * 0.9 + halo * 0.02); g[2] = cl(e * lb * 0.8);
      });
    }

    // ---------- 16 · Gökkuşağı (akan, sedef) · 17 · Gökkuşağı (sık bant + karbon örgü) ----------
    function rainbow(h, o, soft) { // kosinüs paleti: yumuşak geçişli, göz yormayan gökkuşağı
      const a = 6.2831853 * h;
      o[0] = mix(0.5 + 0.5 * Math.cos(a), 1, soft);
      o[1] = mix(0.5 + 0.5 * Math.cos(a - 2.0944), 1, soft);
      o[2] = mix(0.5 + 0.5 * Math.cos(a - 4.1888), 1, soft);
    }
    function genGok1() {
      const N = perlin(rng(1601)), W = field(64, (u, v) => fbm(N, u, v, 2, 2, 3));
      return paint(256, (u, v, c, g) => {
        const f = fbm(N, u + 0.4, v + 0.1, 16, 16, 2);
        rainbow(u + v + 0.22 * W(u, v), c, 0.14);
        const k = 0.86 + 0.14 * f; // sedef dokusu
        c[0] *= k; c[1] *= k; c[2] *= k;
        g[0] = c[0] * 0.8; g[1] = c[1] * 0.8; g[2] = c[2] * 0.8;
      });
    }
    function genGok2() {
      const N = perlin(rng(1701)), W = field(64, (u, v) => fbm(N, u, v, 2, 2, 2));
      return paint(256, (u, v, c, g) => {
        rainbow(2 * (u - v) + 0.12 * W(u, v), c, 0.1);
        const gx = u * 16, gy = v * 16, ix = Math.floor(gx), iy = Math.floor(gy);
        const f = (ix + iy) & 1 ? gx - ix : gy - iy; // karbon örgü: komşu karelerde lif yönü değişir
        const k = 0.68 + 0.32 * Math.sqrt(Math.sin(Math.PI * f));
        c[0] *= k; c[1] *= k; c[2] *= k;
        g[0] = c[0] * 0.75; g[1] = c[1] * 0.75; g[2] = c[2] * 0.75;
      });
    }

    // ---------- kaplama tanımları ----------
    // tile: bir doku döşemesinin modeldeki boyu (model birimi; silah boyuna göre). m/d: ana / koyu malzeme
    // (r pürüz, m metallik, e ışıma, c koyu renk çarpanı). flow: gökkuşağı akışı (döşeme/sn)
    const DEF = {
      11: { ad: 'Asker · Zehir', t: 3, r: 2, gen: genZehir, tile: 0.45, m: { r: 0.42, m: 0.3, e: 0.55 }, d: { c: 0x8a8a8a, r: 0.7, m: 0.1, e: 0.3 } },
      12: { ad: 'Alev Pompalı', t: 2, r: 3, gen: genAlev, tile: 0.42, m: { r: 0.45, m: 0.2, e: 0.5 }, d: { c: 0x7a6a66, r: 0.72, m: 0.1, e: 0.28 } },
      13: { ad: 'Arı · Buz', t: 4, r: 1, gen: genBuz, tile: 0.36, m: { r: 0.3, m: 0.05, e: 0.3 }, d: { c: 0x8696a8, r: 0.55, m: 0.05, e: 0.16 } },
      14: { ad: 'Don Keskin', t: 1, r: 3, gen: genDon, tile: 0.5, m: { r: 0.35, m: 0.2, e: 0.45 }, d: { c: 0x80889a, r: 0.65, m: 0.1, e: 0.25 } },
      15: { ad: 'Lav Tabancası', t: 0, r: 1, gen: genLav, tile: 0.17, m: { r: 0.62, m: 0.15, e: 0.6 }, d: { c: 0x8a7a76, r: 0.88, m: 0.05, e: 0.35 } },
      16: { ad: 'Gökkuşağı Tüfeği', t: 3, r: 4, gen: genGok1, tile: 0.42, m: { r: 0.3, m: 0.25, e: 0.38 }, d: { c: 0x6c6c6c, r: 0.6, m: 0.1, e: 0.2 }, flow: [0.05, 0.05, 0.05] },
      17: { ad: 'Gökkuşağı Makineli', t: 4, r: 3, gen: genGok2, tile: 0.32, m: { r: 0.32, m: 0.25, e: 0.34 }, d: { c: 0x6c6c6c, r: 0.62, m: 0.1, e: 0.18 }, flow: [0.04, -0.04, 0.04] },
    };

    // ---------- üç yönlü (triplanar) doku okuma ----------
    const TRI_FN = [
      'varying vec3 vTriP;', 'varying vec3 vTriN;',
      'vec4 eymTri( sampler2D t ) {',
      '\tvec3 w = abs( normalize( vTriN ) ); w *= w; w *= w;',
      '\tw /= ( w.x + w.y + w.z + 1e-5 );',
      '\treturn texture2D( t, vTriP.zy ) * w.x + texture2D( t, vTriP.xz ) * w.y + texture2D( t, vTriP.xy ) * w.z;',
      '}', '',
    ].join('\n');
    const MAP_F = '#ifdef USE_MAP\n\tvec4 texelColor = eymTri( map );\n\ttexelColor = mapTexelToLinear( texelColor );\n\tdiffuseColor *= texelColor;\n#endif';
    const EMI_F = '#ifdef USE_EMISSIVEMAP\n\tvec4 emissiveColor = eymTri( emissiveMap );\n\temissiveColor.rgb = emissiveMapTexelToLinear( emissiveColor ).rgb;\n\ttotalEmissiveRadiance *= emissiveColor.rgb;\n#endif';
    // bütün kaplamalarda aynı işlev → aynı gölgelendirici programı paylaşılır; tekdüze değerler malzemeye özel (userData)
    function triCompile(sh) {
      const U = this.userData && this.userData.eymTri;
      if (!U || sh.vertexShader.indexOf('#include <begin_vertex>') < 0 || sh.fragmentShader.indexOf('#include <map_fragment>') < 0) return;
      sh.uniforms.uTriS = U.s; sh.uniforms.uTriO = U.o;
      sh.vertexShader = 'uniform float uTriS;\nuniform vec3 uTriO;\nvarying vec3 vTriP;\nvarying vec3 vTriN;\n' +
        sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvTriP = position * uTriS + uTriO;\n\tvTriN = normal;');
      sh.fragmentShader = TRI_FN + sh.fragmentShader.replace('#include <map_fragment>', MAP_F).replace('#include <emissivemap_fragment>', EMI_F);
    }

    function tex(cv, rep) {
      const t = new T.CanvasTexture(cv);
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.repeat.set(rep, rep); // yalnızca düz UV yedeğinde kullanılır
      t.anisotropy = 4;
      return t;
    }
    const cache = {}, flowing = [], ms = {};
    function build(v) {
      const D = DEF[v];
      if (!D) return null;
      const t0 = (window.performance && performance.now()) || Date.now();
      const im = D.gen();
      ms[v] = Math.round((((window.performance && performance.now()) || Date.now()) - t0) * 10) / 10;
      const map = tex(im.c, 2), emi = tex(im.e, 2);
      const U = { s: { value: 1 / D.tile }, o: { value: new T.Vector3(0.13 * v, 0.37 * v, 0.71 * v) } };
      const mk = (p, col) => {
        const m = new T.MeshStandardMaterial({
          color: col || 0xffffff, map: map, emissiveMap: emi, emissive: 0xffffff, emissiveIntensity: p.e,
          roughness: p.r, metalness: p.m,
        });
        if (TRI) { m.userData.eymTri = U; m.onBeforeCompile = triCompile; }
        m.name = 'kaplama-' + v;
        return m;
      };
      const r = { main: mk(D.m), dark: mk(D.d, D.d.c) };
      if (D.flow) flowing.push({ U: U, f: D.flow, base: U.o.value.clone(), map: map, emi: emi });
      return r;
    }

    EYM.skinList = Object.keys(DEF).map((k) => ({ v: +k, t: DEF[k].t, r: DEF[k].r, ad: DEF[k].ad }));
    EYM.skin = function (v) {
      try {
        v = +v;
        if (!(v in cache)) cache[v] = build(v);
        return cache[v];
      } catch (e) {
        try { console.warn('kaplama', v, e); } catch (_) { /* yok */ }
        cache[v] = null;
        return null;
      }
    };
    EYM.skin.ms = ms; // üretim süreleri (ms), denetim için
    EYM.skinTick = function (t) {
      try {
        for (let i = 0; i < flowing.length; i++) {
          const F = flowing[i], o = F.U.o.value;
          o.set(F.base.x + F.f[0] * t, F.base.y + F.f[1] * t, F.base.z + F.f[2] * t);
          if (!TRI) { const x = (F.f[0] * t) % 1; F.map.offset.x = F.emi.offset.x = x; }
        }
      } catch (e) { /* sessiz */ }
    };
  } catch (e) {
    try { console.warn('kaplamalar.js', e); } catch (_) { /* yok */ }
  }
})();
