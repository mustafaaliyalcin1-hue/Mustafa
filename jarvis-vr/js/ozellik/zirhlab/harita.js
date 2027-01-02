// Uçuş kipinin haritası: kendimizin ürettiği, kenarları birbirine bağlanan (sonsuz akan) bir ada dünyası. Saf hesap; kendi işçisinde (Worker) çalışır, işçi yoksa sayfada.
// Dönen: v = yarım duyarlıklı 4 kanal (yükseklik/100 m, kent yoğunluğu, yol, bitki örtüsü), h = yükseklik (m), yer = kalkış noktası (m). Gerçek bir yer değildir.
export const D = 16384, N = 768, EN_YUKSEK = 1250; // kenar (m), doku, en yüksek tepe (m)
const ras = t => () => ((t = (t * 16807) % 2147483647) / 2147483647), kis = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ara = (x, a, b) => { const k = kis((x - a) / (b - a)); return k * k * (3 - 2 * k); };

// döşenebilir gradyan gürültüsü: f = dünyanın enine düşen hücre sayısı
function gurultu(f, tohum) { const r = ras(tohum), gx = new Float32Array(f * f), gy = new Float32Array(f * f); for (let i = 0; i < f * f; i++) { const a = r() * 6.28318; gx[i] = Math.cos(a); gy[i] = Math.sin(a); }
  return (u, v) => { u *= f; v *= f; const x0 = Math.floor(u), y0 = Math.floor(v), x = u - x0, y = v - y0, a = ((x0 % f) + f) % f, b = ((y0 % f) + f) % f, a1 = a + 1 === f ? 0 : a + 1, b1 = b + 1 === f ? 0 : b + 1, sx = x * x * x * (x * (x * 6 - 15) + 10), sy = y * y * y * (y * (y * 6 - 15) + 10), i = b * f + a, j = b * f + a1, k = b1 * f + a, l = b1 * f + a1;
    const n0 = gx[i] * x + gy[i] * y, n1 = gx[j] * (x - 1) + gy[j] * y, n2 = gx[k] * x + gy[k] * (y - 1), n3 = gx[l] * (x - 1) + gy[l] * (y - 1), p = n0 + (n1 - n0) * sx; return (p + (n2 + (n3 - n2) * sx - p) * sy) * 1.5; }; }

// 32 → 16 bit kayan sayı (küçük değerler sıfıra iner)
const F = new Float32Array(1), U = new Uint32Array(F.buffer); function hf(x) { F[0] = x; const u = U[0], s = (u >>> 16) & 0x8000, e = ((u >>> 23) & 255) - 112; return e <= 0 ? s : e >= 31 ? s | 0x7bff : s | (e << 10) | ((u >>> 13) & 0x3ff); }

export function uret() {
  const kita = [3, 6, 12, 24].map((f, i) => gurultu(f, 101 + i * 37)), dag = [9, 18, 36, 72].map((f, i) => gurultu(f, 977 + i * 53)), maske = gurultu(4, 4243), su = [5, 11, 23].map((f, i) => gurultu(f, 615 + i * 71)), tepe = gurultu(48, 31), orman = [20, 61].map((f, i) => gurultu(f, 88 + i));
  const h = new Float32Array(N * N), bitki = new Float32Array(N * N), yak = new Float32Array(N * N);
  for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) { const u = i / N, v = j / N, wx = tepe(u * 0.25 + 0.3, v * 0.25) * 0.012, u1 = u + wx, v1 = v - wx; let c = 0, g = 0.62; for (const f of kita) { c += f(u1, v1) * g; g *= 0.5; } c += 0.07;
      const m = ara(maske(u, v), -0.1, 0.4) * ara(c, 0.03, 0.26); let d = 0, w = 1, g2 = 0.55; if (m > 0.004) for (const f of dag) { let n = 1 - Math.abs(f(u1, v1)) * 1.5; n = n > 0 ? n * n : 0; d += n * g2 * w; w = kis(n * 1.5); g2 *= 0.5; }
      let y = c > 0 ? 6 + 330 * Math.pow(c, 1.35) + m * 1050 * d * d * 1.35 + (tepe(u, v) + 0.5) * 42 * ara(c, 0, 0.1) : 900 * c; let s = 0, g3 = 0.6; for (const f of su) { s += f(u1, v1) * g3; g3 *= 0.45; } const ir = c > 0 && y < 330 ? 1 - ara(Math.abs(s), 0.006, 0.03) : 0; if (ir > 0) y = y + (-4 - y) * ir * (1 - ara(y, 120, 330)); // ırmak yatakları
      const k = j * N + i; h[k] = Math.min(EN_YUKSEK, y); bitki[k] = kis(0.5 + orman[0](u, v) * 0.9 + orman[1](u, v) * 0.5); } }
  // kentler: kıyıya yakın, düz, birbirinden uzak yerler
  const r = ras(5501), al = (i, j) => h[((j % N) + N) % N * N + ((i % N) + N) % N], K = []; for (let d = 0; d < 9000 && K.length < 17; d++) { const i = r() * N | 0, j = r() * N | 0, y = al(i, j); if (y < 7 || y > 85 || Math.abs(al(i + 9, j) - y) + Math.abs(al(i, j + 9) - y) > 45) continue; if (K.some(k => { const x = Math.abs(k.i - i), z = Math.abs(k.j - j); return Math.hypot(Math.min(x, N - x), Math.min(z, N - z)) < 105; })) continue; K.push({ i, j, r: (K.length < 5 ? 42 : 20) + r() * 14 }); }
  const kent = new Float32Array(N * N), yol = new Float32Array(N * N); for (const k of K) { const R = Math.ceil(k.r); for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const i = ((k.i + a) % N + N) % N, j = ((k.j + b) % N + N) % N, q = j * N + i, n = 1 - Math.hypot(a, b) / k.r + orman[1](i / N, j / N) * 0.5; if (h[q] > 3 && n > 0) kent[q] = Math.max(kent[q], kis(n * 1.25)); } }
  for (let a = 0; a < K.length; a++) { const A = K[a], L = K.map((B, b) => { let x = B.i - A.i, z = B.j - A.j; x -= Math.round(x / N) * N; z -= Math.round(z / N) * N; return { b, x, z, u: Math.hypot(x, z) }; }).filter(B => B.b !== a).sort((p, q) => p.u - q.u).slice(0, 2); for (const B of L) { const n = Math.ceil(B.u * 2), e = Math.sin(a * 7 + B.b) * B.u * 0.12; for (let s = 0; s <= n; s++) { const t = s / n, k = Math.sin(t * Math.PI) * e, x = A.i + B.x * t - B.z / B.u * k, z = A.j + B.z * t + B.x / B.u * k, i = ((Math.round(x) % N) + N) % N, j = ((Math.round(z) % N) + N) % N; yol[j * N + i] = 1; } } }
  const v = new Uint16Array(N * N * 4); for (let q = 0; q < N * N; q++) { v[q * 4] = hf(h[q] / 100); v[q * 4 + 1] = hf(kent[q]); v[q * 4 + 2] = hf(yol[q]); v[q * 4 + 3] = hf(bitki[q]); }
  // kalkış: denizi yakın bir kentin kenarı
  let en = -9, yer = { x: 0, z: 0 }; for (const k of K) { let s = 0, d = 0; for (let a = 0; a < 16; a++) for (const u of [14, 26, 40, 60]) { const y = al(Math.round(k.i + Math.sin(a * 0.3927) * u), Math.round(k.j - Math.cos(a * 0.3927) * u)); if (y < 0) s++; d = Math.max(d, y); } const p = (s > 8 && s < 40 ? 1 : 0) + Math.min(1, d / 700) + k.r / 80; if (p > en) { en = p; yer = { x: (k.i + 0.5) / N * D, z: (k.j + 0.5) / N * D }; } }
  return { v, h, yer };
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = () => { const s = uret(); self.postMessage(s, [s.v.buffer, s.h.buffer]); };
