// AYÇEKEN · dünya yükseklik alanı (saf JS; Node'da da çalışır). Her bölgenin kendi zemin dosyası temel yüksekliği değiştirebilir.
import { BOLGE, DUNYA } from './veri.js';
const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967295; };
export function gurultu(x, z) { const i = Math.floor(x), j = Math.floor(z); let u = x - i, v = z - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; }           // 0..1
export function fbm(x, z, n = 4) { let a = .5, s = 0, t = 0; for (let i = 0; i < n; i++) { s += a * gurultu(x, z); t += a; a *= .5; x = x * 2.03 + 17.1; z = z * 2.03 - 9.7; } return s / t; }
export const yumusak = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const karis = (a, b, t) => a + (b - a) * t;
const parcaUzak = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return [Math.hypot(x - ax - dx * t, z - az - dz * t), t]; };
// Bölge başına varsayılan ada biçimi: ic = plato yüksekliği, kenar = r'ye yaklaşınca indiği yükseklik
const TEMEL = { hub: { ic: 6, kenar: -3 }, tuzla: { ic: 1, kenar: -4.6 }, carsi: { ic: -3, kenar: -4.6 }, koru: { ic: -3, kenar: -4.6 }, gemi: { ic: -3, kenar: -4.6 }, burun: { ic: 2, kenar: -5 } };
// Sular çekilince (−4) yürünen kum setleri (üstü −2.2; orta suda 2 m derin)
export const SETLER = [['hub', 'tuzla'], ['hub', 'carsi'], ['hub', 'koru'], ['hub', 'gemi'], ['gemi', 'burun'], ['koru', 'burun']];
const OZEL = {};
export async function bolgeZeminleriniYukle() {
  await Promise.all(Object.keys(BOLGE).map(async id => { try { OZEL[id] = (await import(`../bolgeler/${id}.zemin.js`)).zemin; } catch (e) { if (!/Failed to fetch|not found|Cannot find|404/i.test(e.message)) console.warn('zemin', id, e); } }));
}
export function hamYukseklik(x, z) {
  let h = -11 + (fbm(x * .02 + 5, z * .02 + 9) - .5) * 7;
  for (const [a, b] of SETLER) { const A = BOLGE[a], B = BOLGE[b], kiv = Math.sin(x * .05 + z * .07) * 3; const [d] = parcaUzak(x + kiv, z - kiv, A.x, A.z, B.x, B.z);
    const k = 1 - yumusak(3.5, 14, d); if (k > 0) h = karis(h, Math.max(h, -2.3 + (gurultu(x * .15, z * .15) - .5) * .5), k); }
  for (const id in BOLGE) { const B = BOLGE[id], lx = x - B.x, lz = z - B.z, d = Math.hypot(lx, lz); if (d > B.r * 1.35) continue;
    const T = TEMEL[id], kn = d + (fbm(x * .06, z * .06) - .5) * 9;
    const ic = 1 - yumusak(B.r * .55, B.r * .98, kn); let a = karis(T.kenar, T.ic, ic) + (fbm(x * .09 + 3, z * .09) - .5) * 1.1;
    if (OZEL[id] && d < B.r) { const o = OZEL[id](lx, lz, a, { gurultu, fbm, yumusak, karis }); if (Number.isFinite(o)) a = karis(a, o, 1 - yumusak(B.r * .9, B.r, d)); }
    h = karis(h, Math.max(a, h), 1 - yumusak(B.r, B.r * 1.35, d)); if (d < B.r * .9) h = a; else if (d < B.r) h = karis(a, h, yumusak(B.r * .9, B.r, d)); }
  const k = Math.max(Math.abs(x), Math.abs(z)); return karis(h, -16, yumusak(178, 196, k));
}
// Izgaraya örneklenmiş hali: hem çizim hem fizik bunu kullanır, ayak yere tam basar.
export const N = Math.round(DUNYA.yari * 2 / DUNYA.hucre), V = N + 1;
export let IZGARA = null;
export function izgaraKur() { IZGARA = new Float32Array(V * V); for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) IZGARA[j * V + i] = hamYukseklik(i * DUNYA.hucre - DUNYA.yari, j * DUNYA.hucre - DUNYA.yari); return IZGARA; }
// Üçgenleme: hücre köşegeni (i+1,j)–(i,j+1); arazi.js de aynı köşegeni çizmeli.
export function yukseklik(x, z) { const fx = Math.min(N - 1e-4, Math.max(0, (x + DUNYA.yari) / DUNYA.hucre)), fz = Math.min(N - 1e-4, Math.max(0, (z + DUNYA.yari) / DUNYA.hucre)); const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j;
  const a = IZGARA[j * V + i], b = IZGARA[j * V + i + 1], c = IZGARA[(j + 1) * V + i], d = IZGARA[(j + 1) * V + i + 1]; return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v); }
export function normal(x, z, o) { const e = .8, nx = yukseklik(x - e, z) - yukseklik(x + e, z), nz = yukseklik(x, z - e) - yukseklik(x, z + e), l = Math.hypot(nx, 2 * e, nz); return o ? o.set(nx / l, 2 * e / l, nz / l) : { x: nx / l, y: 2 * e / l, z: nz / l }; }
