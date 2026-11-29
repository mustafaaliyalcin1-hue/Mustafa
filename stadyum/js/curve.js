// Stadyum planı: süperelips taban eğrisi, gerçek ofset (sıra eğrileri), yay uzunluğu tabloları.
// Koordinatlar metre; saha merkezde, uzun eksen x, yukarı y.

export const PLAN = { a: 66, b: 43, n: 4.6, M: 2048 };

function superellipse(t, a, b, n) {
  const c = Math.cos(t), s = Math.sin(t);
  return [a * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), b * Math.sign(s) * Math.pow(Math.abs(s), 2 / n)];
}

// Taban eğrisini yay uzunluğuna göre eşit aralıklı M noktaya örnekle
function buildBase() {
  const { a, b, n, M } = PLAN;
  const S = 16384;
  const raw = [];
  const cum = [0];
  for (let i = 0; i <= S; i++) {
    raw.push(superellipse((i / S) * Math.PI * 2, a, b, n));
    if (i > 0) {
      const dx = raw[i][0] - raw[i - 1][0], dz = raw[i][1] - raw[i - 1][1];
      cum.push(cum[i - 1] + Math.hypot(dx, dz));
    }
  }
  const L = cum[S];
  const px = new Float64Array(M), pz = new Float64Array(M), nx = new Float64Array(M), nz = new Float64Array(M);
  let j = 0;
  for (let i = 0; i < M; i++) {
    const target = (i / M) * L;
    while (cum[j + 1] < target) j++;
    const f = (target - cum[j]) / (cum[j + 1] - cum[j] || 1);
    px[i] = raw[j][0] + (raw[j + 1][0] - raw[j][0]) * f;
    pz[i] = raw[j][1] + (raw[j + 1][1] - raw[j][1]) * f;
  }
  for (let i = 0; i < M; i++) {
    const i0 = (i - 2 + M) % M, i1 = (i + 2) % M;
    let tx = px[i1] - px[i0], tz = pz[i1] - pz[i0];
    const l = Math.hypot(tx, tz) || 1;
    tx /= l; tz /= l;
    // dışa dönük normal (CCW için tanjantın sağı)
    let ox = tz, oz = -tx;
    if (ox * px[i] + oz * pz[i] < 0) { ox = -ox; oz = -oz; }
    nx[i] = ox; nz[i] = oz;
  }
  // Köşelerde normal yumuşatma (ofset eğrileri pürüzsüz olsun)
  for (let pass = 0; pass < 6; pass++) {
    const tx = Float64Array.from(nx), tz = Float64Array.from(nz);
    for (let i = 0; i < M; i++) {
      let sx = 0, sz = 0;
      for (let k = -3; k <= 3; k++) { const q = (i + k + M) % M; sx += tx[q]; sz += tz[q]; }
      const l = Math.hypot(sx, sz); nx[i] = sx / l; nz[i] = sz / l;
    }
  }
  return { px, pz, nx, nz, L, M };
}

export const BASE = buildBase();

// u ∈ [0,1) taban yay parametresi → nokta + normal (doğrusal ara değer)
export function baseAt(u) {
  const { M, px, pz, nx, nz } = BASE;
  let f = (((u % 1) + 1) % 1) * M;
  const i = Math.floor(f) % M, k = (i + 1) % M;
  f -= Math.floor(f);
  let ox = nx[i] + (nx[k] - nx[i]) * f, oz = nz[i] + (nz[k] - nz[i]) * f;
  const l = Math.hypot(ox, oz);
  return { x: px[i] + (px[k] - px[i]) * f, z: pz[i] + (pz[k] - pz[i]) * f, nx: ox / l, nz: oz / l };
}

// d ofsetli sıra eğrisi için kümülatif uzunluk tablosu
export function rowTable(d) {
  const { M, px, pz, nx, nz } = BASE;
  const cum = new Float64Array(M + 1);
  let lx = px[0] + nx[0] * d, lz = pz[0] + nz[0] * d;
  for (let i = 1; i <= M; i++) {
    const q = i % M;
    const x = px[q] + nx[q] * d, z = pz[q] + nz[q] * d;
    cum[i] = cum[i - 1] + Math.hypot(x - lx, z - lz);
    lx = x; lz = z;
  }
  return cum;
}

// sıra tablosunda uzunluk → u
export function uFromLength(cum, len) {
  const M = BASE.M;
  const total = cum[M];
  len = ((len % total) + total) % total;
  let lo = 0, hi = M;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= len) lo = m; else hi = m; }
  const f = (len - cum[lo]) / (cum[hi] - cum[lo] || 1);
  return (lo + f) / M;
}
export function lengthFromU(cum, u) {
  const M = BASE.M;
  const f = (((u % 1) + 1) % 1) * M;
  const i = Math.floor(f);
  return cum[i] + (cum[i + 1] - cum[i]) * (f - i);
}

// Dünya noktası → {u, d}  (taban eğrisine dik izdüşüm)
const angTable = (() => {
  const { M, px, pz } = BASE;
  const a = new Float64Array(M);
  for (let i = 0; i < M; i++) a[i] = Math.atan2(pz[i], px[i]);
  return a;
})();
export function locateUD(x, z) {
  const { M, px, pz, nx, nz } = BASE;
  const ang = Math.atan2(z, x);
  let best = 0, bd = 1e9;
  for (let i = 0; i < M; i += 8) {
    let d = Math.abs(angTable[i] - ang); if (d > Math.PI) d = 2 * Math.PI - d;
    if (d < bd) { bd = d; best = i; }
  }
  let bi = best, bc = 1e9;
  for (let k = -260; k <= 260; k++) {
    const i = (best + k + M) % M;
    const vx = x - px[i], vz = z - pz[i];
    const cr = Math.abs(vx * nz[i] - vz * nx[i]);
    if (cr < bc) { bc = cr; bi = i; }
  }
  const d = (x - px[bi]) * nx[bi] + (z - pz[bi]) * nz[bi];
  return { u: bi / M, d };
}
