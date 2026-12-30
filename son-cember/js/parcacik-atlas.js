// SON CEMBER · parcacik ve cikartma doku atlaslari (kodla uretilir; yalniz parcacik.js ice aktarir).
// Her atlas 4x4 hucre. Hucre: rgb = parlaklik (gri), a = ortu. Cikartmada parlaklik .5 = notr (golgelendirici 2 ile carpar).
import { THREE, rastgele } from './cekirdek.js';

const PI2 = Math.PI * 2;
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const kis = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

// deger gurultusu (64x64 kafes, sarmali) + fbm
function gurultuKur(tohum) {
  const r = rastgele(tohum), N = 64, t = new Float32Array(N * N);
  for (let i = 0; i < t.length; i++) t[i] = r();
  const al = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const x0 = xi & 63, x1 = (xi + 1) & 63, y0 = (yi & 63) * N, y1 = ((yi + 1) & 63) * N;
    const a = t[y0 + x0], b = t[y0 + x1], c = t[y1 + x0], d = t[y1 + x1];
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
  const fbm = (x, y, o) => { let s = 0, g = 0.5, top = 0; for (let i = 0; i < (o || 4); i++) { s += al(x, y) * g; top += g; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; g *= 0.5; } return s / top; };
  // acisal (dikissiz) gurultu: th acisi, f siklik, k kaydirma
  const aci = (th, f, k) => fbm(Math.cos(th) * f + 31 + k, Math.sin(th) * f + 47 + k * 1.7, 3);
  return { al, fbm, aci };
}

// Atlas kurucu: hucre(i, ciz(x, r), boya(u, v, m, o)) — ciz: [-1,1] koordinatli beyaz maske (y asagi); boya: o[0]=parlaklik, o[1]=ortu
function atlasKur(S, tohum) {
  const ana = document.createElement('canvas'); ana.width = ana.height = S * 4;
  const ax = ana.getContext('2d');
  const c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d', { willReadFrequently: true });
  const o = [1, 0];
  const hucre = (i, ciz, boya) => {
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, S, S);
    if (ciz) { x.setTransform(S / 2, 0, 0, S / 2, S / 2, S / 2); x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineJoin = 'round'; ciz(x, rastgele(tohum + ':' + i)); x.setTransform(1, 0, 0, 1, 0, 0); }
    const im = x.getImageData(0, 0, S, S), d = im.data;
    for (let py = 0, k = 0; py < S; py++) {
      const v = 1 - (py + 0.5) / S * 2;
      for (let px = 0; px < S; px++, k += 4) {
        const u = (px + 0.5) / S * 2 - 1;
        o[0] = 1; o[1] = d[k + 3] / 255;
        if (boya) boya(u, v, o[1], o);
        const kenar = 1 - ss(0.88, 0.985, Math.max(Math.abs(u), Math.abs(v)));   // hucreler birbirine sizmasin
        const l = kis(o[0]) * 255;
        d[k] = d[k + 1] = d[k + 2] = l; d[k + 3] = kis(o[1]) * kenar * 255;
      }
    }
    ax.putImageData(im, (i & 3) * S, (i >> 2) * S);
  };
  const bitir = (aniso) => {
    const t = new THREE.CanvasTexture(ana);
    t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = aniso || 1; t.needsUpdate = true;
    return t;
  };
  return { hucre, bitir, tuval: ana };
}

const daire = (x, cx, cy, r) => { x.beginPath(); x.arc(cx, cy, Math.max(r, 0.001), 0, PI2); x.fill(); };
// duzensiz leke: ic ice dairelerin birlesimi
function leke(x, r, cx, cy, yar, n) {
  daire(x, cx, cy, yar * 0.72);
  for (let i = 0; i < n; i++) { const a = r() * PI2, d = yar * (0.35 + 0.5 * r()); daire(x, cx + Math.cos(a) * d, cy + Math.sin(a) * d, yar * (0.28 + 0.34 * r())); }
}
// sivrilen serit (a acisinda, d0→d1, kalinlik w→w*uc)
function serit(x, cx, cy, a, d0, d1, w, uc) {
  const c = Math.cos(a), s = Math.sin(a), nx = -s, ny = c;
  x.beginPath();
  x.moveTo(cx + c * d0 + nx * w, cy + s * d0 + ny * w); x.lineTo(cx + c * d1 + nx * w * uc, cy + s * d1 + ny * w * uc);
  x.lineTo(cx + c * d1 - nx * w * uc, cy + s * d1 - ny * w * uc); x.lineTo(cx + c * d0 - nx * w, cy + s * d0 - ny * w);
  x.closePath(); x.fill();
}

/* =================== PARCACIK ATLASI ===================
 0 yumusak isilti · 1-3 duman · 4 kivilcim · 5 kan damlasi · 6 kan sisi · 7-8 alev · 9 kiymik · 10 yaprak · 11 kovan · 12 su · 13 moloz · 14 kan seridi · 15 toz */
export function parcacikAtlasi(S) {
  const A = atlasKur(S, 'sc-parcacik'), g = gurultuKur('sc-pg');
  A.hucre(0, null, (u, v, m, o) => { const r2 = u * u + v * v; o[1] = Math.exp(-r2 * 5) * (1 - ss(0.7, 0.95, Math.sqrt(r2))); });
  for (let i = 1; i <= 3; i++) {
    const k = i * 13.7;
    A.hucre(i, null, (u, v, m, o) => {
      const r = Math.hypot(u, v);
      const n = g.fbm(u * 1.7 + k, v * 1.7 + k * 0.6, 4), n2 = g.fbm(u * 4.2 + k * 2, v * 4.2 - k, 3);
      const govde = 1 - ss(0.12, 0.92, r + (n - 0.5) * 0.85);
      o[1] = govde * (0.5 + 0.5 * n2) * (0.75 + 0.25 * ss(0.2, 0.7, n));
      o[0] = 0.62 + 0.38 * g.fbm(u * 2.6 - k + v * 0.5, v * 2.6 + k, 3) + 0.12 * v;      // ustten aydinlik kabartilar
    });
  }
  A.hucre(4, null, (u, v, m, o) => { const r2 = u * u + v * v; o[1] = Math.exp(-r2 * 34) + 0.3 * Math.exp(-r2 * 5.5); });
  A.hucre(5, null, (u, v, m, o) => {
    const th = Math.atan2(v, u), r = Math.hypot(u, v) * (1 + 0.16 * (g.aci(th, 1.4, 3) - 0.5));
    o[1] = 1 - ss(0.5, 0.66, r);
    const pr = Math.exp(-((u + 0.2) * (u + 0.2) + (v - 0.24) * (v - 0.24)) * 26);     // islak parilti
    o[0] = 0.6 + 0.3 * (1 - r) + 0.3 * pr;
  });
  A.hucre(6, (x, r) => {
    for (let i = 0; i < 90; i++) { const a = r() * PI2, d = Math.pow(r(), 0.7) * 0.78; daire(x, Math.cos(a) * d, Math.sin(a) * d, 0.012 + 0.045 * r() * r() * (1.1 - d)); }
  }, (u, v, m, o) => {
    const r = Math.hypot(u, v), n = g.fbm(u * 3 + 5, v * 3 + 2, 3);
    o[1] = Math.max(m * 0.95, 0.5 * Math.exp(-r * r * 3.2) * ss(0.3, 0.7, n) * (1 - ss(0.6, 0.9, r)));
    o[0] = 0.7 + 0.3 * n;
  });
  for (let i = 7; i <= 8; i++) {
    const k = i * 7.3;
    A.hucre(i, null, (u, v, m, o) => {
      const y = v * 0.5 + 0.5;                                    // 0 alt, 1 ust (dil)
      const gen = 0.62 * Math.pow(1 - y, 0.55) + 0.05;
      const n = g.fbm(u * 2.4 + k, v * 2.0 - k, 4), n2 = g.fbm(u * 5 + k, v * 4 + k * 2, 2);
      const d = Math.abs(u + (n - 0.5) * 0.5 * y) / gen + ss(0.75, 1, y) + (n2 - 0.5) * 0.5;
      const alt = ss(-0.95, -0.6, v);
      o[1] = (1 - ss(0.35, 1, d)) * alt * (0.65 + 0.35 * n);
      o[0] = 0.55 + 0.45 * (1 - ss(0, 0.8, d)) * (1 - y * 0.5);
    });
  }
  A.hucre(9, (x, r) => {                                         // kiymik: ince sivri parca
    x.beginPath(); x.moveTo(-0.12, 0.8); x.lineTo(0.1, 0.72); x.lineTo(0.2, 0.05); x.lineTo(0.05, -0.82); x.lineTo(-0.1, -0.3); x.lineTo(-0.22, 0.3); x.closePath(); x.fill();
  }, (u, v, m, o) => { o[0] = 0.62 + 0.38 * g.fbm(u * 14, v * 1.6, 3) - 0.2 * ss(0, 0.2, u); });
  A.hucre(10, (x) => {                                           // yaprak
    x.beginPath(); x.moveTo(0, 0.82); x.quadraticCurveTo(0.62, 0.3, 0.1, -0.8); x.quadraticCurveTo(0, -0.84, -0.1, -0.8); x.quadraticCurveTo(-0.62, 0.3, 0, 0.82); x.fill();
  }, (u, v, m, o) => { const dam = Math.abs(u - v * 0.02); o[0] = 0.72 + 0.28 * g.fbm(u * 6, v * 6, 2) - 0.3 * (1 - ss(0, 0.05, dam)) - 0.12 * (1 - ss(0, 0.03, Math.abs(((v * 4 + Math.abs(u) * 3) % 1) - 0.5))); });
  A.hucre(11, (x) => {                                           // kovan (dikey silindir)
    x.beginPath(); x.moveTo(-0.17, 0.74); x.lineTo(0.17, 0.74); x.lineTo(0.17, -0.5); x.lineTo(0.13, -0.62); x.lineTo(0.13, -0.76); x.lineTo(-0.13, -0.76); x.lineTo(-0.13, -0.62); x.lineTo(-0.17, -0.5); x.closePath(); x.fill();
  }, (u, v, m, o) => {
    const s = u / 0.17, sil = Math.sqrt(Math.max(0, 1 - s * s));
    o[0] = 0.25 + 0.5 * sil + 0.45 * Math.exp(-(s + 0.35) * (s + 0.35) * 14) - 0.3 * ss(0.62, 0.7, -v) * ss(-0.62, -0.58, -v + 0) - 0.25 * (1 - ss(0, 0.04, Math.abs(v + 0.66)));
    if (v > 0.7) o[0] *= 0.35;                                   // agiz ici karanlik
  });
  A.hucre(12, null, (u, v, m, o) => {
    const r = Math.hypot(u, v);
    o[1] = (1 - ss(0.42, 0.62, r)) * (0.45 + 0.55 * ss(0.05, 0.55, r));
    o[0] = 0.7 + 0.3 * Math.exp(-((u + 0.18) * (u + 0.18) + (v - 0.2) * (v - 0.2)) * 22);
  });
  A.hucre(13, (x, r) => {                                        // moloz: koseli parca
    const n = 6; x.beginPath();
    for (let i = 0; i < n; i++) { const a = i / n * PI2 + r() * 0.5, d = 0.42 + 0.34 * r(); if (i) x.lineTo(Math.cos(a) * d, Math.sin(a) * d); else x.moveTo(Math.cos(a) * d, Math.sin(a) * d); }
    x.closePath(); x.fill();
  }, (u, v, m, o) => { o[0] = 0.5 + 0.35 * g.fbm(u * 5, v * 5, 3) + 0.25 * (v * 0.6 - u * 0.4); });
  A.hucre(14, (x) => {                                           // kan seridi: bas + sivri kuyruk (ucus yonu +v)
    x.beginPath(); x.moveTo(0, -0.84); x.quadraticCurveTo(0.2, 0.2, 0.24, 0.5); x.arc(0, 0.5, 0.24, 0, Math.PI, true); x.quadraticCurveTo(-0.2, 0.2, 0, -0.84); x.fill();
  }, (u, v, m, o) => { o[0] = 0.6 + 0.25 * ss(-0.8, 0.6, v) + 0.3 * Math.exp(-((u + 0.08) * (u + 0.08) + (v - 0.52) * (v - 0.52)) * 40); });
  A.hucre(15, null, (u, v, m, o) => {
    const r = Math.hypot(u, v), n = g.fbm(u * 2.2 + 40, v * 2.2 + 11, 4), n2 = g.fbm(u * 9, v * 9 + 3, 2);
    o[1] = (1 - ss(0.05, 0.9, r + (n - 0.5) * 0.6)) * (0.55 + 0.45 * n2);
    o[0] = 0.72 + 0.28 * n;
  });
  return A.bitir(1);
}

/* =================== CIKARTMA ATLASI ===================
 0-1 delik beton · 2 delik metal · 3 delik ahsap · 4 delik cam · 5 delik toprak · 6 kan carpma · 7 kan yonlu puskurme (+v) · 8 kan benek · 9 kan akinti (asagi)
 10-11 kan golu · 12-13 yanik · 14-15 catlak */
export function cikartmaAtlasi(S, aniso) {
  const A = atlasKur(S, 'sc-cikartma'), g = gurultuKur('sc-cg');
  const catlakCiz = (x, r, adet, uz, kal) => {                    // merkezden dallanan kirik cizgiler
    const dal = (px, py, a, kalan, w, der) => {
      x.lineWidth = w; x.beginPath(); x.moveTo(px, py);
      while (kalan > 0) {
        const adim = 0.05 + 0.06 * r(); a += (r() - 0.5) * 0.9; px += Math.cos(a) * adim; py += Math.sin(a) * adim; kalan -= adim; x.lineTo(px, py);
        if (der < 2 && r() < 0.16) { x.stroke(); dal(px, py, a + (r() < 0.5 ? 1 : -1) * (0.5 + r() * 0.7), kalan * 0.6, w * 0.6, der + 1); x.lineWidth = w; x.beginPath(); x.moveTo(px, py); }
        if (Math.hypot(px, py) > 0.84) break;
      }
      x.stroke();
    };
    for (let i = 0; i < adet; i++) dal(0, 0, (i + r() * 0.7) / adet * PI2, uz * (0.6 + 0.4 * r()), kal * (0.7 + 0.6 * r()), 0);
  };
  // --- kursun delikleri
  for (let i = 0; i < 2; i++) {
    const k = i * 5.3;
    A.hucre(i, (x, r) => catlakCiz(x, r, 3 + i * 2, 0.5, 0.014), (u, v, m, o) => {
      const th = Math.atan2(v, u), r = Math.hypot(u, v), n = g.fbm(u * 9 + k, v * 9 - k, 3);
      const ra = r * (1 + 0.5 * (g.aci(th, 1.6, k) - 0.5));
      const cek = 1 - ss(0.085, 0.125, r * (1 + 0.3 * (g.aci(th, 2.5, k + 9) - 0.5)));
      const krater = 1 - ss(0.2, 0.36, ra + (n - 0.5) * 0.1);
      const is = (1 - ss(0.2, 0.8, r)) * 0.3;
      let l = 0.3, a = is;
      l += (0.14 - l) * m; a = Math.max(a, m * 0.8);                                // catlaklar koyu
      const kl = 0.36 + 0.5 * ss(0.1, 0.3, ra) + (n - 0.5) * 0.3;                   // kopmus siva: acik, deligin dibi golgeli
      l += (kl - l) * krater; a = Math.max(a, krater * 0.9);
      l += (0.02 - l) * cek; a = Math.max(a, cek);
      o[0] = l; o[1] = a;
    });
  }
  A.hucre(2, null, (u, v, m, o) => {                             // metal: temiz delik, parlak ciplak metal halka, kalkmis boya
    const th = Math.atan2(v, u), r = Math.hypot(u, v), n = g.fbm(u * 12, v * 12, 2);
    const cek = 1 - ss(0.085, 0.105, r), halka = 1 - ss(0.15, 0.19, r * (1 + 0.2 * (g.aci(th, 3, 1) - 0.5)));
    const boya = 1 - ss(0.2, 0.3, r * (1 + 0.5 * (g.aci(th, 2.2, 6) - 0.5)));
    let l = 0.28, a = (1 - ss(0.2, 0.7, r)) * 0.3;
    l += (0.34 + n * 0.1 - l) * boya; a = Math.max(a, boya * 0.75);
    l += (0.86 + 0.14 * Math.sin(th * 2 + 1) - l) * halka; a = Math.max(a, halka * 0.95);
    l += (0.02 - l) * cek; a = Math.max(a, cek);
    o[0] = l; o[1] = a;
  });
  A.hucre(3, (x, r) => {                                         // ahsap: lif boyunca kalkan kiymiklar (dikey)
    for (let i = 0; i < 13; i++) { const yon = r() < 0.5 ? 1 : -1, sx = (r() - 0.5) * 0.3; serit(x, sx, 0, yon * Math.PI / 2 + (r() - 0.5) * 0.16, 0.05, 0.25 + r() * 0.5, 0.02 + r() * 0.025, 0.1); }
  }, (u, v, m, o) => {
    const r = Math.hypot(u * 1.25, v * 0.85), n = g.fbm(u * 16, v * 2, 3);
    const cek = 1 - ss(0.08, 0.12, r);
    let l = 0.3, a = (1 - ss(0.15, 0.55, r)) * 0.35;
    l += (0.66 + n * 0.3 - l) * m; a = Math.max(a, m * 0.85);
    l += (0.03 - l) * cek; a = Math.max(a, cek);
    o[0] = l; o[1] = a;
  });
  A.hucre(4, (x, r) => {                                         // cam: isinsal + halka catlaklar
    for (let i = 0; i < 11; i++) { const a = (i + r() * 0.8) / 11 * PI2; x.lineWidth = 0.012 + r() * 0.012; x.beginPath(); x.moveTo(Math.cos(a) * 0.06, Math.sin(a) * 0.06); const d = 0.45 + r() * 0.42, a2 = a + (r() - 0.5) * 0.25; x.lineTo(Math.cos(a2) * d * 0.55, Math.sin(a2) * d * 0.55); x.lineTo(Math.cos(a) * d, Math.sin(a) * d); x.stroke(); }
    for (let h = 0; h < 3; h++) { const yr = 0.2 + h * 0.17 + r() * 0.05; x.lineWidth = 0.011; for (let i = 0; i < 5; i++) { const a = r() * PI2; x.beginPath(); x.arc(0, 0, yr, a, a + 0.4 + r() * 0.7); x.stroke(); } }
  }, (u, v, m, o) => {
    const r = Math.hypot(u, v), n = g.fbm(u * 20, v * 20, 2);
    const cek = 1 - ss(0.05, 0.075, r), buz = (1 - ss(0.06, 0.24, r)) * (0.5 + 0.5 * n);
    let l = 0.5, a = 0;
    l = 0.92; a = Math.max(m * 0.8, buz * 0.7);
    l += (0.1 - l) * cek; a = Math.max(a, cek * 0.9);
    o[0] = l; o[1] = a;
  });
  A.hucre(5, (x, r) => { for (let i = 0; i < 26; i++) { const a = r() * PI2, d = 0.2 + r() * 0.5; daire(x, Math.cos(a) * d, Math.sin(a) * d, 0.012 + r() * 0.03); } }, (u, v, m, o) => {
    const th = Math.atan2(v, u), r = Math.hypot(u, v) * (1 + 0.4 * (g.aci(th, 1.8, 2) - 0.5));
    o[1] = Math.max(0.85 * Math.exp(-r * r * 22), m * 0.5, 0.35 * (1 - ss(0.1, 0.5, r)));
    o[0] = 0.16 + 0.2 * ss(0.05, 0.4, r);
  });
  // --- kan
  // govde: acisal gurultulu duzensiz leke (cx, cy merkez; R yaricap) → ortu
  const govde = (u, v, cx, cy, R, k) => {
    const du = u - cx, dv = v - cy, th = Math.atan2(dv, du), r = Math.hypot(du, dv);
    const Rr = R * (1 + 0.55 * (g.aci(th, 1.7, k) - 0.5) + 0.3 * (g.aci(th, 5, k + 3) - 0.5));
    return 1 - ss(Rr - 0.025, Rr, r);
  };
  const kanBoya = (cx, cy, R, k) => (u, v, m, o) => {
    const n = g.fbm(u * 6 + 3, v * 6 + 8, 3), a = R > 0 ? Math.max(m, govde(u, v, cx, cy, R, k)) : m;
    o[0] = 0.5 - 0.1 * a + (n - 0.5) * 0.16; o[1] = a * (0.9 + 0.1 * n);
  };
  const damla = (x, px, py, b, uz, a) => { x.beginPath(); x.ellipse(px, py, Math.max(0.004, b * uz), Math.max(0.004, b), a, 0, PI2); x.fill(); };
  A.hucre(6, (x, r) => {                                         // carpma: govde + isinsal uzamis damlalar, birkac ince serit
    for (let i = 0; i < 9; i++) { const a = r() * PI2, d1 = 0.3 + r() * 0.5, w = 0.014 + r() * 0.014; serit(x, 0, 0, a, 0.1, d1, w, 0.12); if (r() < 0.6) damla(x, Math.cos(a) * (d1 + 0.03), Math.sin(a) * (d1 + 0.03), w * (0.5 + r() * 0.5), 1.8, a); }
    for (let i = 0; i < 110; i++) { const a = r() * PI2, d = 0.2 + Math.pow(r(), 1.6) * 0.68, b = 0.006 + 0.04 * r() * r() * (1.15 - d); damla(x, Math.cos(a) * d, Math.sin(a) * d, b, 1 + d * 2.2 * r(), a); }
  }, kanBoya(0, 0, 0.19, 1));
  A.hucre(7, (x, r) => {                                         // yonlu puskurme: alttan yukari yelpaze (+v)
    for (let i = 0; i < 110; i++) {
      const a = -Math.PI / 2 + (r() + r() - 1) * 0.62, d = 0.12 + Math.pow(r(), 0.8) * 1.36, b = (0.01 + 0.045 * r() * r()) * (1.25 - d * 0.6);
      const px = Math.cos(a) * d, py = 0.62 + Math.sin(a) * d; if (Math.abs(px) > 0.84 || py < -0.84) continue;
      damla(x, px, py, b, 1.6 + d * 2.2, a);
    }
    for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (r() - 0.5) * 0.8; serit(x, 0, 0.62, a, 0.08, 0.5 + r() * 0.7, 0.018 + r() * 0.012, 0.1); }
  }, kanBoya(0, -0.62, 0.13, 2));
  A.hucre(8, (x, r) => {                                         // benek: ince sis lekeleri
    for (let i = 0; i < 190; i++) { const a = r() * PI2, d = Math.abs(r() + r() + r() - 1.5) * 0.62; daire(x, Math.cos(a) * d, Math.sin(a) * d, 0.005 + 0.03 * r() * r()); }
    for (let i = 0; i < 7; i++) { const a = r() * PI2, d = r() * 0.4, b = 0.03 + r() * 0.04; damla(x, Math.cos(a) * d, Math.sin(a) * d, b, 1 + r() * 0.8, r() * PI2); }
  }, kanBoya(0, 0, 0, 3));
  A.hucre(9, (x, r) => {                                         // akinti: leke + asagi suzulen damlalar (duvar)
    for (let i = 0; i < 6; i++) {
      const sx = (i - 2.5) * 0.085 + (r() - 0.5) * 0.06, uz = 0.25 + r() * r() * 0.95, w = 0.012 + r() * 0.014, y1 = Math.min(0.8, -0.38 + uz);
      x.beginPath(); x.moveTo(sx - w * 1.6, -0.4); x.lineTo(sx + w * 1.6, -0.4); x.lineTo(sx + w * 0.7, y1); x.lineTo(sx - w * 0.7, y1); x.closePath(); x.fill();
      damla(x, sx, y1, w * 1.25, 1.5, Math.PI / 2);
    }
    for (let i = 0; i < 40; i++) { const a = r() * PI2, d = 0.3 + r() * 0.45, b = 0.006 + 0.025 * r() * r(); damla(x, Math.cos(a) * d, -0.42 + Math.sin(a) * d * 0.8, b, 1 + r(), a); }
  }, kanBoya(0, 0.42, 0.27, 4));
  for (let i = 10; i <= 11; i++) {
    const k = i * 3.1, lob = i === 10 ? 1.1 : 1.9;
    A.hucre(i, null, (u, v, m, o) => {                           // gol: puruzsuz kenarli, kenarda koyu halka
      const th = Math.atan2(v, u), r = Math.hypot(u, v);
      const R = 0.66 * (1 + (i === 10 ? 0.34 : 0.46) * (g.aci(th, lob, k) - 0.5) + 0.07 * (g.aci(th, 5, k + 4) - 0.5));
      const n = g.fbm(u * 3 + k, v * 3 - k, 3);
      o[1] = (1 - ss(R - 0.035, R, r)) * 0.97;
      o[0] = 0.4 + 0.1 * ss(R - 0.45, R, r) - 0.1 * (1 - ss(0, 0.05, Math.abs(r - (R - 0.05)))) + (n - 0.5) * 0.06;
    });
  }
  // --- yanik
  for (let i = 12; i <= 13; i++) {
    const k = i * 2.7;
    A.hucre(i, (x, r) => { for (let j = 0; j < 46; j++) { const a = r() * PI2, d = 0.35 + r() * 0.5; daire(x, Math.cos(a) * d, Math.sin(a) * d, 0.006 + r() * 0.02); } }, (u, v, m, o) => {
      const th = Math.atan2(v, u), r = Math.hypot(u, v), n = g.fbm(u * 5 + k, v * 5 + k, 4);
      const isin = g.aci(th, 5.5, k), ra = r * (1.15 - 0.55 * isin) + (n - 0.5) * 0.2;
      const cek = 1 - ss(0.1, 0.62, ra), dis = (1 - ss(0.3, 0.92, r * (1.05 - 0.4 * g.aci(th, 9, k + 2)))) * 0.45;
      o[1] = Math.max(cek * 0.96, dis * (0.6 + 0.4 * n), m * 0.5 * (1 - ss(0.7, 0.9, r)));
      o[0] = 0.03 + 0.2 * ss(0.15, 0.8, ra) + 0.1 * n * cek * (1 - ss(0, 0.25, r));          // ortada kul grisi benek
    });
  }
  // --- catlak
  for (let i = 14; i <= 15; i++) {
    A.hucre(i, (x, r) => catlakCiz(x, r, i === 14 ? 5 : 7, 0.95, 0.02), (u, v, m, o) => {
      const r = Math.hypot(u, v);
      o[1] = Math.max(m * 0.92, 0.3 * (1 - ss(0, 0.16, r))); o[0] = 0.1 + 0.1 * (1 - m);
    });
  }
  return A.bitir(aniso || 4);
}
