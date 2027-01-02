// Çizgi matematiği: yumuşatma, sadeleştirme, saklama. Saf işlevler, tarayıcı gerekmez. Nokta: [x, y, z, yarıçap] ardışık.

// Denetim noktalarından (n adet, 4'lü) düzgün eğri: karesel B-eğrisi, dönüşün keskinliğine göre ara nokta. Dönen: yazılan nokta sayısı.
export function egri(K, n, cikti, enCok, hangi) { // hangi: her noktanın denetim sırası (kesirli)
  let m = 0, sr = 0; const koy = (x, y, z, r) => { if (m < enCok) { if (hangi) hangi[m] = sr; const j = m++ * 4; cikti[j] = x; cikti[j + 1] = y; cikti[j + 2] = z; cikti[j + 3] = r; } };
  if (n < 1) return 0; koy(K[0], K[1], K[2], K[3]); if (n === 1) return m;
  for (let i = 1; i < n - 1; i++) {
    const a = (i - 1) * 4, b = i * 4, c = b + 4, ax = i === 1 ? K[a] : (K[a] + K[b]) / 2, ay = i === 1 ? K[a + 1] : (K[a + 1] + K[b + 1]) / 2, az = i === 1 ? K[a + 2] : (K[a + 2] + K[b + 2]) / 2, ar = i === 1 ? K[a + 3] : (K[a + 3] + K[b + 3]) / 2;
    const son = i === n - 2, cx = son ? K[c] : (K[b] + K[c]) / 2, cy = son ? K[c + 1] : (K[b + 1] + K[c + 1]) / 2, cz = son ? K[c + 2] : (K[b + 2] + K[c + 2]) / 2, cr = son ? K[c + 3] : (K[b + 3] + K[c + 3]) / 2;
    const ux = K[b] - ax, uy = K[b + 1] - ay, uz = K[b + 2] - az, vx = cx - K[b], vy = cy - K[b + 1], vz = cz - K[b + 2], lu = Math.hypot(ux, uy, uz) || 1e-9, lv = Math.hypot(vx, vy, vz) || 1e-9;
    const don = Math.acos(Math.max(-1, Math.min(1, (ux * vx + uy * vy + uz * vz) / (lu * lv)))), s = Math.max(1, Math.min(6, Math.ceil(don / 0.19)));
    for (let k = 1; k <= s; k++) { const t = k / s, p = (1 - t) * (1 - t); sr = i - 0.5 + t; const q = 2 * t * (1 - t), w = t * t; koy(ax * p + K[b] * q + cx * w, ay * p + K[b + 1] * q + cy * w, az * p + K[b + 2] * q + cz * w, ar * p + K[b + 3] * q + cr * w); }
  }
  if (n === 2) { sr = 1; koy(K[4], K[5], K[6], K[7]); } return m;
}

// Uçları yuvarla ve fırça gibi incelt: baş/son uca ikişer kapak halkası. P (n nokta) → C; dönen: yeni sayı. Tek nokta küçük bir top olur.
export function uclar(P, n, C, bas, son, D, E) {
  let m = 0; const koy = (x, y, z, r, d) => { const j = m * 4; C[j] = x; C[j + 1] = y; C[j + 2] = z; C[j + 3] = r; if (E) E[m] = d; m++; }, INCE = 0.012;
  let dx = 0, dy = 1, dz = 0, ex = 0, ey = 1, ez = 0; if (n > 1) { const b = Math.min(n - 1, 2) * 4; let l = Math.hypot(dx = P[b] - P[0], dy = P[b + 1] - P[1], dz = P[b + 2] - P[2]) || 1; dx /= l; dy /= l; dz /= l; const q = (n - 1) * 4, a = Math.max(0, n - 3) * 4; l = Math.hypot(ex = P[q] - P[a], ey = P[q + 1] - P[a + 1], ez = P[q + 2] - P[a + 2]) || 1; ex /= l; ey /= l; ez /= l; }
  const q = (n - 1) * 4, f0 = bas && n > 1 ? 0.55 : 1, f1 = son && n > 1 ? 0.55 : 1, r0 = P[3] * f0, r1 = P[q + 3] * f1, d0 = D ? D[0] : 0, d1 = D ? D[n - 1] : 0;
  if (bas) { koy(P[0] - dx * r0, P[1] - dy * r0, P[2] - dz * r0, 1e-5, d0); koy(P[0] - dx * r0 * 0.7, P[1] - dy * r0 * 0.7, P[2] - dz * r0 * 0.7, r0 * 0.71, d0); }
  let top = 0; if (son) for (let i = 1; i < n; i++) { const a = i * 4; top += Math.hypot(P[a] - P[a - 4], P[a + 1] - P[a - 3], P[a + 2] - P[a - 2]); }
  let yol = 0; for (let i = 0; i < n; i++) { const a = i * 4; if (i) yol += Math.hypot(P[a] - P[a - 4], P[a + 1] - P[a - 3], P[a + 2] - P[a - 2]); let k = 1; if (bas && yol < INCE) k = Math.min(k, f0 + (1 - f0) * yol / INCE); if (son && top - yol < INCE) k = Math.min(k, f1 + (1 - f1) * (top - yol) / INCE); koy(P[a], P[a + 1], P[a + 2], P[a + 3] * k, D ? D[i] : 0); }
  if (son) { koy(P[q] + ex * r1 * 0.7, P[q + 1] + ey * r1 * 0.7, P[q + 2] + ez * r1 * 0.7, r1 * 0.71, d1); koy(P[q] + ex * r1, P[q + 1] + ey * r1, P[q + 2] + ez * r1, 1e-5, d1); } return m;
}
// Silgi için: uzun dilimleri en çok `ara` metrelik parçalara böl
export function siklastir(P, ara = 0.008) { const C = []; for (let i = 0; i < P.length; i += 4) { if (i) { const l = Math.hypot(P[i] - P[i - 4], P[i + 1] - P[i - 3], P[i + 2] - P[i - 2]), k = Math.ceil(l / ara); for (let j = 1; j < k; j++) for (let q = 0; q < 4; q++) C.push(P[i - 4 + q] + (P[i + q] - P[i - 4 + q]) * j / k); } C.push(P[i], P[i + 1], P[i + 2], P[i + 3]); } return Float32Array.from(C); }

// Douglas–Peucker; yarıçap farkı da sapmaya sayılır. P: Float32Array(n*4) → yeni Float32Array
export function sadelestir(P, n, pay = 0.0003) {
  if (n < 3) return P.slice(0, n * 4); const kal = new Uint8Array(n), yigin = [0, n - 1]; kal[0] = kal[n - 1] = 1; let say = 2;
  while (yigin.length) { const b = yigin.pop(), a = yigin.pop(); if (b - a < 2) continue; const A = a * 4, B = b * 4, dx = P[B] - P[A], dy = P[B + 1] - P[A + 1], dz = P[B + 2] - P[A + 2], dr = P[B + 3] - P[A + 3], L = dx * dx + dy * dy + dz * dz || 1e-12; let e = -1, en = pay;
    for (let i = a + 1; i < b; i++) { const j = i * 4, x = P[j] - P[A], y = P[j + 1] - P[A + 1], z = P[j + 2] - P[A + 2], t = Math.max(0, Math.min(1, (x * dx + y * dy + z * dz) / L)), d = Math.hypot(x - dx * t, y - dy * t, z - dz * t) + Math.abs(P[j + 3] - P[A + 3] - dr * t) * 0.6; if (d > en) { en = d; e = i; } }
    if (e > 0) { kal[e] = 1; say++; yigin.push(a, e, e, b); } }
  const C = new Float32Array(say * 4); for (let i = 0, k = 0; i < n; i++) if (kal[i]) { C.set(P.subarray(i * 4, i * 4 + 4), k * 4); k++; } return C;
}

// ---- saklama: konumlar 0,5 mm'lik Int16, yarıçap 0,05 mm; base64
const B64 = typeof btoa === 'function';
function yaz64(I) { const B = new Uint8Array(I.buffer, I.byteOffset, I.byteLength); let s = ''; for (let i = 0; i < B.length; i += 8192) s += String.fromCharCode(...B.subarray(i, i + 8192)); return B64 ? btoa(s) : Buffer.from(s, 'binary').toString('base64'); }
function oku64(s) { const b = atob(s), B = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) B[i] = b.charCodeAt(i); return new Int16Array(B.buffer); }
// seritler: [{P, renk, kalin}], yon: çizenin baktığı yön (rad). Nokta sayısı sınırı aşılırsa sapma payı büyütülür.
export function paketle(seritler, yon, enCokNokta = 6000) {
  let L = seritler, pay = 0.0004; const say = () => L.reduce((t, s) => t + s.P.length / 4, 0); while (say() > enCokNokta && pay < 0.006) { pay *= 1.6; L = seritler.map(s => ({ ...s, P: sadelestir(s.P, s.P.length / 4, pay) })); }
  const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const s of L) for (let i = 0; i < s.P.length; i += 4) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], s.P[i + k]); b[k] = Math.max(b[k], s.P[i + k]); }
  const m = a.map((v, k) => (v + b[k]) / 2), y = (v, k) => Math.max(-32767, Math.min(32767, Math.round(v * k)));
  return { s: 1, yon: +yon.toFixed(3), boy: b.map((v, k) => +(v - a[k]).toFixed(3)), y: +m[1].toFixed(3), L: L.map(s => { const I = new Int16Array(s.P.length); for (let i = 0; i < I.length; i += 4) { for (let k = 0; k < 3; k++) I[i + k] = y(s.P[i + k] - m[k], 2000); I[i + 3] = y(s.P[i + 3], 20000); } return [s.renk, s.kalin, yaz64(I)]; }) };
}
// merkez [x,y,z] ve yön farkıyla geri aç
export function ac(k, merkez, donus) {
  const c = Math.cos(donus), s = Math.sin(donus); return (k?.L || []).map(([renk, kalin, v]) => { const I = oku64(v), P = new Float32Array(I.length); for (let i = 0; i < I.length; i += 4) { const x = I[i] / 2000, z = I[i + 2] / 2000; P[i] = merkez[0] + x * c + z * s; P[i + 1] = merkez[1] + I[i + 1] / 2000; P[i + 2] = merkez[2] - x * s + z * c; P[i + 3] = I[i + 3] / 20000; } return { renk, kalin, P }; }).filter(s => s.P.length >= 4);
}
