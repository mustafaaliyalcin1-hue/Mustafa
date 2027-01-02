// KÜRE FİZİĞİ: toplar ↔ düzlem, levha (duvar/masa), kutu, çember (pota), küre (el ve öbür toplar). Saf JS: three ya da tarayıcı istemez, node ile denenir.
// Sabit adım 1/120 sn. Adım içinde çarpma ANI hesaplanır (süpürme): top ne kadar hızlı olursa olsun ince duvardan geçmez.
// Bellek baştan ayrılır; adim() nesne üretmez. Uzunluk metre, hız m/sn, açısal hız rad/sn. Kütleler eşit, top içi boş küre sayılır.
export const ADIM = 1 / 120;
const DOKUN = 0.0006, YAVAS = 0.28, EN_HIZLI = 30, EYLEM = 2 / 3; // EYLEM: içi boş kürenin eylemsizlik katsayısı (I = 2/3 m r²)
const kis = (x, a, b) => x < a ? a : x > b ? b : x;

// ---- yüzeyler. n: dışa bakan birim yön. sek 0..1 sekme çarpanı, sur sürtünme, iz: çarpınca hangi yüzey olduğu bilinsin diye serbest etiket
export const duzlem = (n, d, o = {}) => ({ tip: 1, n, d, sek: 1, sur: 0.5, iz: '', ...o });                       // yarım uzay: n·p ≥ d tarafı boş
export const levha = (c, n, u, v, yu, yv, o = {}) => ({ tip: 2, c, n, u, v, yu, yv, sek: 1, sur: 0.5, iz: '', ...o }); // iki yüzlü dikdörtgen; yu/yv yarı boylar
export const kutu = (c, u, v, w, yu, yv, yw, o = {}) => ({ tip: 3, c, u, v, w, yu, yv, yw, sek: 1, sur: 0.5, iz: '', ...o });
export const cember = (c, n, R, r, o = {}) => ({ tip: 4, c, n, R, r, sek: 0.8, sur: 0.4, iz: '', ...o });               // pota halkası: R halka, r boru yarıçapı

// Noktanın yüzeye uzaklığı ve dışa yönü → O.d, O.x/y/z (ortak çıktı)
const O = { d: 0, x: 0, y: 1, z: 0 };
export function uzaklik(y, px, py, pz) {
  if (y.tip === 1) { const n = y.n; O.d = n[0] * px + n[1] * py + n[2] * pz - y.d; O.x = n[0]; O.y = n[1]; O.z = n[2]; return O; }
  const c = y.c, dx = px - c[0], dy = py - c[1], dz = pz - c[2]; let qx, qy, qz;
  if (y.tip === 2) {
    const u = y.u, v = y.v, n = y.n, a = kis(dx * u[0] + dy * u[1] + dz * u[2], -y.yu, y.yu), b = kis(dx * v[0] + dy * v[1] + dz * v[2], -y.yv, y.yv);
    qx = dx - u[0] * a - v[0] * b; qy = dy - u[1] * a - v[1] * b; qz = dz - u[2] * a - v[2] * b; O.x = n[0]; O.y = n[1]; O.z = n[2];
  } else if (y.tip === 3) {
    const u = y.u, v = y.v, w = y.w, a = dx * u[0] + dy * u[1] + dz * u[2], b = dx * v[0] + dy * v[1] + dz * v[2], e = dx * w[0] + dy * w[1] + dz * w[2], ia = y.yu - Math.abs(a), ib = y.yv - Math.abs(b), ie = y.yw - Math.abs(e);
    if (ia > 0 && ib > 0 && ie > 0) { const k = ia < ib && ia < ie ? u : ib < ie ? v : w, s = (k === u ? a : k === v ? b : e) < 0 ? -1 : 1; O.d = -Math.min(ia, ib, ie); O.x = k[0] * s; O.y = k[1] * s; O.z = k[2] * s; return O; }
    const A = a - kis(a, -y.yu, y.yu), B = b - kis(b, -y.yv, y.yv), E = e - kis(e, -y.yw, y.yw); qx = u[0] * A + v[0] * B + w[0] * E; qy = u[1] * A + v[1] * B + w[1] * E; qz = u[2] * A + v[2] * B + w[2] * E; O.x = 0; O.y = 1; O.z = 0;
  } else {
    const n = y.n, h = dx * n[0] + dy * n[1] + dz * n[2]; let rx = dx - n[0] * h, ry = dy - n[1] * h, rz = dz - n[2] * h, l = Math.hypot(rx, ry, rz); if (l < 1e-6) { rx = Math.abs(n[0]) < 0.9 ? 1 : 0; ry = rx ? 0 : 1; rz = 0; l = 1; }
    const k = y.R / l; qx = dx - rx * k; qy = dy - ry * k; qz = dz - rz * k; const L = Math.hypot(qx, qy, qz); O.d = L - y.r; if (L > 1e-7) { O.x = qx / L; O.y = qy / L; O.z = qz / L; } else { O.x = n[0]; O.y = n[1]; O.z = n[2]; } return O;
  }
  const L = Math.hypot(qx, qy, qz); O.d = L; if (L > 1e-7) { O.x = qx / L; O.y = qy / L; O.z = qz / L; } return O;
}

const topYap = i => ({ i, acik: false, tut: false, r: 0.1, sek: 0.78, sur: 0.55, x: 0, y: 1, z: 0, ox: 0, oy: 1, oz: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, q: new Float64Array([0, 0, 0, 1]), yerde: 0, temas: false, sikis: false, yok: -1, yokT: 0 });
const elYap = i => ({ i, el: i >> 2, acik: false, r: 0.04, x0: 0, y0: 0, z0: 0, x1: 0, y1: 0, z1: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, bx: 0, by: 0, bz: 0, tx: 0, ty: 0, tz: 0 });

export class Dunya {
  constructor(enCok = 6) {
    this.toplar = Array.from({ length: enCok }, (_, i) => topYap(i)); this.eller = Array.from({ length: 8 }, (_, i) => elYap(i)); // el başına 4 küre
    this.sabit = []; this.yer = -9.81; this.hava = 0.05; this.artik = 0; this.zaman = 0;
    this.vurus = Array.from({ length: 48 }, () => ({ top: 0, hiz: 0, tur: '', iz: '', x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0 })); this.vurusSay = 0; // son adim() sırasındaki çarpmalar
  }
  birak(t, x, y, z, vx = 0, vy = 0, vz = 0) { t.acik = true; t.tut = false; t.x = t.ox = x; t.y = t.oy = y; t.z = t.oz = z; t.vx = vx; t.vy = vy; t.vz = vz; t.yerde = 0; this._kis(t); }
  _kis(t) { const h = Math.hypot(t.vx, t.vy, t.vz); if (h > EN_HIZLI) { const k = EN_HIZLI / h; t.vx *= k; t.vy *= k; t.vz *= k; } }
  // elin küresi: bu karedeki yeri. Yeni göründüyse ya da sıçradıysa itmesiz başlar.
  elKoy(i, x, y, z, r, yeni) { const e = this.eller[i]; if (yeni || !e.acik || Math.hypot(x - e.x1, y - e.y1, z - e.z1) > 0.3) { e.x0 = e.x = x; e.y0 = e.y = y; e.z0 = e.z = z; } else { e.x0 = e.x1; e.y0 = e.y1; e.z0 = e.z1; } e.x1 = x; e.y1 = y; e.z1 = z; e.r = r; e.acik = true; }
  elSil(i) { this.eller[i].acik = false; }
  // dt kadar ilerlet; kalan süre birikir, çizim için ara() ikisinin arasını verir
  adim(dt) {
    this.vurusSay = 0; this.artik = Math.min(this.artik + Math.max(0, dt), 0.1); const n = Math.floor(this.artik / ADIM + 1e-9); if (!n) return 0; this.artik -= n * ADIM;
    for (const e of this.eller) { if (!e.acik) continue; const T = n * ADIM; e.vx = (e.x1 - e.x) / T; e.vy = (e.y1 - e.y) / T; e.vz = (e.z1 - e.z) / T; const h = Math.hypot(e.vx, e.vy, e.vz); if (h > 9) { e.x = e.x1; e.y = e.y1; e.z = e.z1; e.vx = e.vy = e.vz = 0; } }
    for (let i = 0; i < n; i++) this._kucuk(); return n;
  }
  ara(t, v) { const k = t.tut ? 1 : this.artik / ADIM; v.x = t.ox + (t.x - t.ox) * k; v.y = t.oy + (t.y - t.oy) * k; v.z = t.oz + (t.z - t.oz) * k; return v; }
  _kucuk() {
    const L = this.toplar, E = this.eller, S = this.sabit, N = L.length, h = ADIM; this.zaman += h;
    for (const t of L) { if (!t.acik) continue; t.ox = t.x; t.oy = t.y; t.oz = t.z; t.temas = false; t.sikis = false; if (t.tut) continue; t.vy += this.yer * h; const s = Math.hypot(t.vx, t.vy, t.vz), f = 1 - Math.min(0.5, (0.02 + this.hava * s) * h); t.vx *= f; t.vy *= f; t.vz *= f; this._kis(t); }
    let kalan = h;
    for (let it = 0; it < 48 && kalan > 1e-9; it++) {
      let en = kalan, cozuldu = false; const sik = it > 20;
      for (let i = 0; i < N; i++) {
        const t = L[i]; if (!t.acik || t.sikis) continue; let degdi = false;
        if (!t.tut) {
          for (let k = 0; k < S.length; k++) { const y = S[k]; uzaklik(y, t.x, t.y, t.z); const g = O.d - t.r, vn = t.vx * O.x + t.vy * O.y + t.vz * O.z;
            if (g <= DOKUN) { if (g < 0) { const it_ = Math.min(-g, 0.006); t.x += O.x * it_; t.y += O.y * it_; t.z += O.z * it_; } if (vn < -1e-5) { this._carp(t, O.x, O.y, O.z, 0, 0, 0, y.sek, y.sur, y.iz, 'yuzey'); degdi = cozuldu = true; } else if (vn < 0.02) t.temas = true; }
            else if (y.tip === 4) { const s = Math.hypot(t.vx, t.vy, t.vz); if (s > 1e-6) en = Math.min(en, Math.max(g, DOKUN) / s); } // halka dışbükey değil: en kötü durumu say
            else if (vn < -1e-5) en = Math.min(en, (g - DOKUN * 0.5) / -vn); } // dışbükey yüzeyde teğet kök asla geç kalmaz
          for (let k = 0; k < 8; k++) { const e = E[k]; if (!e.acik || (t.yok === e.el && this.zaman < t.yokT)) continue; let dx = t.x - e.x, dy = t.y - e.y, dz = t.z - e.z; const d = Math.hypot(dx, dy, dz) || 1e-6; dx /= d; dy /= d; dz /= d; const g = d - t.r - e.r, vn = (t.vx - e.vx) * dx + (t.vy - e.vy) * dy + (t.vz - e.vz) * dz;
            if (g <= DOKUN) { if (g < 0) { const it_ = Math.min(-g, 0.006); t.x += dx * it_; t.y += dy * it_; t.z += dz * it_; } if (vn < -1e-5) { this._carp(t, dx, dy, dz, e.vx, e.vy, e.vz, 0.72, 0.7, 'el', 'el'); degdi = cozuldu = true; } } else if (vn < -1e-5) en = Math.min(en, (g - DOKUN * 0.5) / -vn); }
        }
        for (let k = i + 1; k < N; k++) { const b = L[k]; if (!b.acik || b.sikis || (t.tut && b.tut)) continue; let dx = t.x - b.x, dy = t.y - b.y, dz = t.z - b.z; const d = Math.hypot(dx, dy, dz) || 1e-6; dx /= d; dy /= d; dz /= d; const g = d - t.r - b.r, vn = (t.vx - b.vx) * dx + (t.vy - b.vy) * dy + (t.vz - b.vz) * dz;
          if (g <= DOKUN) { if (g < 0) { const it_ = Math.min(-g, 0.006) * (t.tut || b.tut ? 1 : 0.5); if (!t.tut) { t.x += dx * it_; t.y += dy * it_; t.z += dz * it_; } if (!b.tut) { b.x -= dx * it_; b.y -= dy * it_; b.z -= dz * it_; } } if (vn < -1e-5) { this._ikili(t, b, dx, dy, dz, vn); degdi = cozuldu = true; } }
          else if (vn < -1e-5) en = Math.min(en, (g - DOKUN * 0.5) / -vn); }
        if (degdi && sik && !t.tut) { t.sikis = true; t.vx *= 0.5; t.vy *= 0.5; t.vz *= 0.5; } // el ile duvar arasında ezilen top bu adımda beklesin; öbürleri sürsün
      }
      if (cozuldu) continue; en = Math.max(en, 1e-7); if (en > kalan) en = kalan; kalan -= en;
      for (const t of L) if (t.acik && !t.tut && !t.sikis) { t.x += t.vx * en; t.y += t.vy * en; t.z += t.vz * en; }
      for (const e of E) if (e.acik) { e.x += e.vx * en; e.y += e.vy * en; e.z += e.vz * en; }
    }
    if (kalan > 1e-9) for (const e of E) if (e.acik) { e.x += e.vx * kalan; e.y += e.vy * kalan; e.z += e.vz * kalan; }
    for (const t of L) { if (!t.acik || t.tut) continue; t.yerde = t.temas ? t.yerde + h : 0;
      if (t.temas) { const f = Math.pow(0.5, h / 2.2), s = Math.hypot(t.vx, t.vy, t.vz); t.vx *= f; t.vz *= f; t.wx *= f; t.wy *= f * 0.995; t.wz *= f; if (t.yerde > 0.3 && s < 0.02 && Math.hypot(t.wx, t.wy, t.wz) * t.r < 0.03) { t.vx = t.vz = t.wx = t.wy = t.wz = 0; } }
      const w = Math.hypot(t.wx, t.wy, t.wz); if (w > 1e-5) { const a = w * h / 2, s = Math.sin(a) / w, x = t.wx * s, y = t.wy * s, z = t.wz * s, c = Math.cos(a), q = t.q, X = q[0], Y = q[1], Z = q[2], W = q[3]; q[0] = c * X + x * W + y * Z - z * Y; q[1] = c * Y + y * W + z * X - x * Z; q[2] = c * Z + z * W + x * Y - y * X; q[3] = c * W - x * X - y * Y - z * Z; const l = 1 / Math.hypot(q[0], q[1], q[2], q[3]); q[0] *= l; q[1] *= l; q[2] *= l; q[3] *= l; } }
  }
  // sabit/kinematik yüzeye çarpma: sekme + sürtünme; sürtünme topu döndürür, dönen top sekince yön değiştirir
  _carp(t, nx, ny, nz, sx, sy, sz, sek, sur, iz, tur) {
    const rx = t.vx - sx, ry = t.vy - sy, rz = t.vz - sz, vn = rx * nx + ry * ny + rz * nz, r = t.r, h = -vn, e = h < YAVAS ? 0 : t.sek * sek * (1 - 0.018 * Math.min(h, 12)); const jn = -(1 + e) * vn;
    const tx = rx - vn * nx - (t.wy * nz - t.wz * ny) * r, ty = ry - vn * ny - (t.wz * nx - t.wx * nz) * r, tz = rz - vn * nz - (t.wx * ny - t.wy * nx) * r, s = Math.hypot(tx, ty, tz); // temas noktasının yüzeydeki kayma hızı: v + ω×(−r n)
    t.vx += nx * jn; t.vy += ny * jn; t.vz += nz * jn;
    if (s > 1e-6) { const jt = Math.min(Math.max(sur, 0) * t.sur * 2 * jn, s / (1 + 1 / EYLEM)), k = jt / s, ix = -tx * k, iy = -ty * k, iz_ = -tz * k, c = 1 / (EYLEM * r); t.vx += ix; t.vy += iy; t.vz += iz_; t.wx -= (ny * iz_ - nz * iy) * c; t.wy -= (nz * ix - nx * iz_) * c; t.wz -= (nx * iy - ny * ix) * c; }
    t.temas = true; if (h > YAVAS) this._not(t.i, h, tur, iz, t.x - nx * r, t.y - ny * r, t.z - nz * r, nx, ny, nz);
  }
  _ikili(a, b, nx, ny, nz, vn) {
    const h = -vn, e = h < YAVAS ? 0 : a.sek * b.sek, pa = a.tut ? 0 : b.tut ? 1 : 0.5, pb = b.tut ? 0 : a.tut ? 1 : 0.5, j = -(1 + e) * vn;
    a.vx += nx * j * pa; a.vy += ny * j * pa; a.vz += nz * j * pa; b.vx -= nx * j * pb; b.vy -= ny * j * pb; b.vz -= nz * j * pb; if (h > YAVAS) this._not(a.i, h, 'top', '', a.x - nx * a.r, a.y - ny * a.r, a.z - nz * a.r, nx, ny, nz);
  }
  _not(top, hiz, tur, iz, x, y, z, nx, ny, nz) { if (this.vurusSay >= this.vurus.length) return; const v = this.vurus[this.vurusSay++]; v.top = top; v.hiz = hiz; v.tur = tur; v.iz = iz; v.x = x; v.y = y; v.z = z; v.nx = nx; v.ny = ny; v.nz = nz; }
}

// Fırlatma hızı: bırakma anından önceki ~80 ms'ye en küçük kareler doğrusu. Parmak açılırken el yavaşlamış olur; bu yüzden son ~70 ms'nin en hızlı penceresi ağır basar.
export class HizOlcer {
  constructor(n = 32) { this.n = n; this.b = new Float64Array(n * 4); this.i = 0; this.say = 0; this.h = new Float64Array(4); this.s = new Float64Array(3); }
  sifirla() { this.say = 0; }
  ekle(t, x, y, z) { const j = this.i * 4; this.b[j] = t; this.b[j + 1] = x; this.b[j + 2] = y; this.b[j + 3] = z; this.i = (this.i + 1) % this.n; if (this.say < this.n) this.say++; }
  _pencere(bas, sure) { // bas'ıncı en yeni örnekte biten pencere → this.h = [hız boyu, vx, vy, vz]
    const B = this.b, n = this.n, j0 = (this.i - 1 - bas + 2 * n) % n, tSon = B[j0 * 4]; let m = 0, st = 0, sx = 0, sy = 0, sz = 0;
    for (let k = bas; k < this.say; k++) { const j = ((this.i - 1 - k + 2 * n) % n) * 4; if (tSon - B[j] > sure) break; m++; st += B[j]; sx += B[j + 1]; sy += B[j + 2]; sz += B[j + 3]; }
    const H = this.h; H.fill(0); if (m < 2) return H; st /= m; sx /= m; sy /= m; sz /= m; let p = 0, a = 0, b = 0, c = 0;
    for (let k = bas; k < bas + m; k++) { const j = ((this.i - 1 - k + 2 * n) % n) * 4, d = B[j] - st; p += d * d; a += d * (B[j + 1] - sx); b += d * (B[j + 2] - sy); c += d * (B[j + 3] - sz); }
    if (p < 1e-9) return H; H[1] = a / p; H[2] = b / p; H[3] = c / p; H[0] = Math.hypot(H[1], H[2], H[3]); return H;
  }
  hiz(sure = 0.08, geri = 0.07) { // → s [vx,vy,vz]
    const S = this.s; S.fill(0); if (this.say < 3) return S; const son = this.b[((this.i - 1 + this.n) % this.n) * 4]; let en = -1, vx = 0, vy = 0, vz = 0, x = 0, y = 0, z = 0;
    for (let k = 0; k < this.say - 2; k++) { if (son - this.b[((this.i - 1 - k + 2 * this.n) % this.n) * 4] > geri) break; const H = this._pencere(k, sure); if (!k) { x = H[1]; y = H[2]; z = H[3]; } if (H[0] > en) { en = H[0]; vx = H[1]; vy = H[2]; vz = H[3]; } }
    S[0] = vx * 0.75 + x * 0.25; S[1] = vy * 0.75 + y * 0.25; S[2] = vz * 0.75 + z * 0.25; return S;
  }
}
