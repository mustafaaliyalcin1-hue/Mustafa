// Viraj GP · pist geometrisi (three.js'ten bağımsız; Node'da da çalışır)
// Pist "kaplumbağa" komutlarıyla tanımlanır: ['S', uzunluk] düzlük, ['R'|'L', derece, yarıçap] viraj.
// Uçlarda '*' işaretli iki düzlüğün boyu, pistin tam kapanması için otomatik ayarlanır.

export const HALF_W = 7.5;      // pist yarı genişliği (m)
export const DS = 2;            // örnek aralığı (m)
export const G = 9.81;

// Referans aracın fiziği (takım puanı bunu biraz değiştirir)
export const CAR = {
  mu: 1.7,          // düşük hızdaki yanal tutunma (g cinsinden)
  cd: 2.6e-4,       // yere basma kuvveti katsayısı (v² ile artar)
  latCap: 5.4,      // en fazla yanal ivme (g)
  brkCap: 5.6,      // en fazla fren ivmesi (g)
  pm: 1000,         // güç / kütle (W/kg)
  drag: 1.29e-3,    // hava direnci (a = drag·v²)
  roll: 0.15,       // yuvarlanma direnci (m/s²)
};

export function latMax(v, k = 1, car = CAR) {
  return Math.min(car.latCap, car.mu * k * (1 + car.cd * v * v)) * G;
}
export function brkMax(v, k = 1, car = CAR) {
  return Math.min(car.brkCap, car.mu * 0.95 * k * (1 + car.cd * 1.1 * v * v)) * G;
}
export function accMax(v, power = 1, k = 1, car = CAR, drag = car.drag) {
  const trac = car.mu * 0.5 * k * (1 + car.cd * v * v) * G;
  return Math.min(trac, (car.pm * power) / Math.max(v, 1)) - drag * v * v - car.roll;
}

// ---------------------------------------------------------------------------
// Pist listesi (hepsi hayalî; yer adları yalnızca tema için)
// pts: köşe noktaları [x, z, viraj yarıçapı] (saat yönünde). İlk kenar ana düzlüktür.
// ---------------------------------------------------------------------------
export const TRACKS = [
  {
    id: 'bogaz', name: 'Boğaz Park', place: 'İstanbul', laps: 5, theme: 'sehir', scale: 1.15,
    pts: [[0, 0, 120], [1100, 0, 40], [1100, 300, 150], [1250, 520, 70], [1100, 820, 45], [650, 820, 60],
      [550, 600, 70], [300, 650, 35], [250, 350, 140], [-150, 300, 50]],
  },
  {
    id: 'kapadokya', name: 'Kapadokya Ring', place: 'Nevşehir', laps: 5, theme: 'kapadokya', scale: 1.2,
    pts: [[0, 0, 80], [800, 0, 30], [700, 250, 90], [900, 450, 40], [600, 600, 120], [300, 520, 35],
      [380, 300, 60], [150, 200, 45], [-100, 380, 32], [-250, 150, 90]],
  },
  {
    id: 'ege', name: 'Ege Sahil Pisti', place: 'İzmir', laps: 5, theme: 'sahil', scale: 1.1,
    pts: [[0, 0, 250], [1300, 0, 140], [1600, 250, 90], [1500, 600, 300], [1000, 750, 60], [700, 600, 80],
      [400, 800, 50], [100, 650, 200], [-200, 400, 120]],
  },
  {
    id: 'karadeniz', name: 'Karadeniz Orman', place: 'Trabzon', laps: 5, theme: 'orman', scale: 1.2,
    pts: [[0, 0, 150], [900, 0, 60], [1000, 300, 110], [1300, 450, 70], [1250, 800, 180], [900, 1000, 45],
      [650, 750, 100], [350, 850, 55], [100, 700, 80], [250, 400, 90], [-50, 250, 60]],
  },
  {
    id: 'toros', name: 'Toros Kanyon', place: 'Mersin', laps: 5, theme: 'kanyon', scale: 1.05,
    pts: [[0, 0, 100], [1000, 0, 35], [950, 300, 40], [500, 280, 30], [700, 480, 70], [1000, 650, 32],
      [550, 800, 90], [250, 650, 45], [300, 420, 70], [-50, 330, 50]],
  },
];

// ---------------------------------------------------------------------------
// Köşeleri yay ile yumuşatılmış kapalı çokgen → yoğun nokta listesi
function filletPath(def) {
  const sc = def.scale || 1;
  const P = def.pts.map((p) => [p[0] * sc, p[1] * sc, p[2]]);
  const n = P.length, STEP = 3;
  const info = [];
  for (let i = 0; i < n; i++) {
    const a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n];
    let ix = b[0] - a[0], iz = b[1] - a[1]; const il = Math.hypot(ix, iz); ix /= il; iz /= il;
    let ox = c[0] - b[0], oz = c[1] - b[1]; const ol = Math.hypot(ox, oz); ox /= ol; oz /= ol;
    const th = Math.atan2(ix * oz - iz * ox, ix * ox + iz * oz); // + = sağa dönüş
    const T = b[2] * Math.tan(Math.abs(th) / 2);
    info.push({ ix, iz, ox, oz, th, T, r: b[2], b, outLen: ol });
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    if (info[i].T + info[j].T > info[i].outLen - 10) throw new Error(def.id + ': köşe ' + i + '-' + j + ' arası kısa');
  }
  const pts = [], marks = [];
  for (let i = 0; i < n; i++) {
    const f = info[i], b = f.b;
    const sx = b[0] - f.ix * f.T, sz = b[1] - f.iz * f.T;
    if (pts.length) {
      const [px, pz] = pts[pts.length - 1], L = Math.hypot(sx - px, sz - pz), m = Math.max(1, Math.round(L / STEP));
      for (let k = 1; k <= m; k++) pts.push([px + ((sx - px) * k) / m, pz + ((sz - pz) * k) / m]);
    } else pts.push([sx, sz]);
    const a0 = pts.length - 1;
    let h = Math.atan2(f.iz, f.ix), x = sx, z = sz;
    const arc = Math.abs(f.th) * f.r, m = Math.max(2, Math.round(arc / STEP)), dh = f.th / m, st = arc / m;
    for (let k = 0; k < m; k++) { h += dh / 2; x += Math.cos(h) * st; z += Math.sin(h) * st; h += dh / 2; pts.push([x, z]); }
    marks.push([a0, pts.length - 1]);
  }
  const [px, pz] = pts[pts.length - 1], [qx, qz] = pts[0];
  const L = Math.hypot(qx - px, qz - pz), m = Math.max(1, Math.round(L / STEP));
  for (let k = 1; k < m; k++) pts.push([px + ((qx - px) * k) / m, pz + ((qz - pz) * k) / m]);
  return { pts, mainA: marks[0][1], mainB: marks[1][0] };
}

function smoothClosed(pts, win, passes) {
  let p = pts;
  const n = p.length;
  for (let k = 0; k < passes; k++) {
    const q = new Array(n);
    for (let i = 0; i < n; i++) {
      let sx = 0, sz = 0;
      for (let j = -win; j <= win; j++) { const o = p[(i + j + n) % n]; sx += o[0]; sz += o[1]; }
      q[i] = [sx / (2 * win + 1), sz / (2 * win + 1)];
    }
    p = q;
  }
  return p;
}

function resample(pts, ds) {
  const n = pts.length, cum = [0];
  for (let i = 1; i <= n; i++) {
    const a = pts[i - 1], b = pts[i % n];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const L = cum[n], N = Math.round(L / ds), step = L / N;
  const X = new Float64Array(N), Z = new Float64Array(N);
  let j = 0;
  for (let i = 0; i < N; i++) {
    const s = i * step;
    while (cum[j + 1] < s) j++;
    const f = (s - cum[j]) / (cum[j + 1] - cum[j] || 1), a = pts[j], b = pts[(j + 1) % n];
    X[i] = a[0] + (b[0] - a[0]) * f; Z[i] = a[1] + (b[1] - a[1]) * f;
  }
  return { X, Z, L, N, step };
}

function smoothArr(a, win, passes = 1) {
  const n = a.length;
  let p = a;
  for (let k = 0; k < passes; k++) {
    const q = new Float64Array(n);
    let acc = 0;
    for (let j = -win; j <= win; j++) acc += p[(j + n) % n];
    for (let i = 0; i < n; i++) {
      q[i] = acc / (2 * win + 1);
      acc += p[(i + win + 1) % n] - p[(i - win + n) % n];
    }
    p = q;
  }
  return p;
}

// ---------------------------------------------------------------------------
export function buildTrack(def) {
  const fp = filletPath(def);
  const raw = fp.pts;
  const sm = smoothClosed(raw, 3, 2);
  const { X, Z, L, N, step } = resample(sm, DS);
  // ana düzlüğün yeri
  let cum = 0, sA = 0, sB = 0;
  for (let i = 1; i < raw.length; i++) {
    cum += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]);
    if (i === fp.mainA) sA = cum;
    if (i === fp.mainB) sB = cum;
  }
  const mainLen = sB - sA;
  // başlangıç çizgisi ana düzlüğün %58'inde
  const shift = Math.round((sA + mainLen * 0.58) / step) % N;
  const rot = (A) => { const B = new Float64Array(N); for (let i = 0; i < N; i++) B[i] = A[(i + shift) % N]; return B; };
  const CX = rot(X), CZ = rot(Z);
  const straight = { before: mainLen * 0.58, after: mainLen * 0.42 };

  const TX = new Float64Array(N), TZ = new Float64Array(N), K = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const a = (i - 1 + N) % N, b = (i + 1) % N;
    let tx = CX[b] - CX[a], tz = CZ[b] - CZ[a];
    const l = Math.hypot(tx, tz); tx /= l; tz /= l;
    TX[i] = tx; TZ[i] = tz;
  }
  for (let i = 0; i < N; i++) {
    const a = (i - 1 + N) % N, b = (i + 1) % N;
    const cr = TX[a] * TZ[b] - TZ[a] * TX[b], dt = TX[a] * TX[b] + TZ[a] * TZ[b];
    K[i] = Math.atan2(cr, dt) / (2 * step);
  }
  const KS = smoothArr(K, 10, 2);          // yumuşatılmış eğrilik
  const NX = new Float64Array(N), NZ = new Float64Array(N);
  for (let i = 0; i < N; i++) { NX[i] = -TZ[i]; NZ[i] = TX[i]; } // sağ yön

  // yön: saat yönü mü? (işaretli alan)
  let area = 0;
  for (let i = 0; i < N; i++) { const j = (i + 1) % N; area += CX[i] * CZ[j] - CX[j] * CZ[i]; }
  const cw = area > 0; // x sağ, z aşağı ekranda saat yönü
  const inside = cw ? 1 : -1; // pistin iç tarafı (sağ = +1)

  const t = {
    def, id: def.id, name: def.name, N, L, step, CX, CZ, TX, TZ, NX, NZ, K, KS, inside, straight,
  };
  buildEdges(t);
  buildRacingLine(t);
  buildProfile(t);
  buildPit(t);
  buildDRS(t);
  return t;
}

// kenar şeritleri, çakıl, bariyer mesafeleri
function buildEdges(t) {
  const { N, KS } = t;
  t.kerb = new Uint8Array(N);        // 1: viraj kerbi
  t.gravelL = new Uint8Array(N); t.gravelR = new Uint8Array(N);
  t.wallL = new Float64Array(N); t.wallR = new Float64Array(N);
  const big = smoothArr(KS.map((k) => Math.abs(k)), 30, 1);
  for (let i = 0; i < N; i++) {
    const ak = Math.abs(KS[i]);
    if (ak > 1 / 320) t.kerb[i] = 1;
    // virajın dışında çakıl havuzu
    if (big[i] > 1 / 600) { if (KS[i] > 0) t.gravelL[i] = 1; else t.gravelR[i] = 1; }
    const base = 15 + Math.min(10, big[i] * 1600);
    t.wallL[i] = HALF_W + base; t.wallR[i] = HALF_W + base;
  }
  // kerbleri biraz genişlet (çıkış/giriş)
  const k2 = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (t.kerb[i]) for (let j = -12; j <= 12; j++) k2[(i + j + N) % N] = 1;
  t.kerb = k2;
  // iç tarafta bariyer, eğrilik merkezini geçmesin
  for (let i = 0; i < N; i++) {
    const r = 1 / Math.max(1e-6, Math.abs(KS[i]));
    const lim = Math.max(HALF_W + 4, r * 0.8);
    if (KS[i] > 0) t.wallR[i] = Math.min(t.wallR[i], lim); else t.wallL[i] = Math.min(t.wallL[i], lim);
  }
  t.wallL = smoothArr(t.wallL, 8, 2); t.wallR = smoothArr(t.wallR, 8, 2);
}

function buildRacingLine(t) {
  const { N, CX, CZ, NX, NZ } = t;
  const D = new Float64Array(N);
  const lim = HALF_W - 1.5;
  for (const k of [24, 12, 6, 3, 2, 1]) {
    for (let it = 0; it < 70; it++) {
      for (let i = 0; i < N; i++) {
        const a = (i - k + N) % N, b = (i + k) % N;
        const ax = CX[a] + NX[a] * D[a], az = CZ[a] + NZ[a] * D[a];
        const bx = CX[b] + NX[b] * D[b], bz = CZ[b] + NZ[b] * D[b];
        const mx = (ax + bx) / 2 - CX[i], mz = (az + bz) / 2 - CZ[i];
        let tg = mx * NX[i] + mz * NZ[i];
        D[i] += (tg - D[i]) * 0.7;
        if (D[i] > lim) D[i] = lim; else if (D[i] < -lim) D[i] = -lim;
      }
    }
  }
  t.line = D;
  // çizginin eğriliği ve adım uzunlukları
  const LX = new Float64Array(N), LZ = new Float64Array(N);
  for (let i = 0; i < N; i++) { LX[i] = CX[i] + NX[i] * D[i]; LZ[i] = CZ[i] + NZ[i] * D[i]; }
  const LK = new Float64Array(N), LS = new Float64Array(N);
  const q = 3;
  for (let i = 0; i < N; i++) {
    const a = (i - q + N) % N, b = (i + q) % N;
    const x1 = LX[a], z1 = LZ[a], x2 = LX[i], z2 = LZ[i], x3 = LX[b], z3 = LZ[b];
    const A = Math.hypot(x2 - x1, z2 - z1), B = Math.hypot(x3 - x2, z3 - z2), C = Math.hypot(x3 - x1, z3 - z1);
    const cr = (x2 - x1) * (z3 - z1) - (z2 - z1) * (x3 - x1);
    LK[i] = (2 * cr) / Math.max(1e-6, A * B * C);
    const j = (i + 1) % N;
    LS[i] = Math.hypot(LX[j] - LX[i], LZ[j] - LZ[i]);
  }
  t.LX = LX; t.LZ = LZ; t.LK = smoothArr(LK, 3, 2); t.LS = LS;
}

// referans aracın en hızlı tur hız profili (yarı-ideal çizgide)
export function speedProfile(t, k = 1, power = 1) {
  const { N, LK, LS } = t;
  const V = new Float64Array(N);
  const LAT = 0.95; // gerçek araçta bir aks önce sınıra gelir, çekiş de pay ister: en yüksek yanal ivmenin %95'i
  for (let i = 0; i < N; i++) {
    const r = 1 / Math.max(1e-5, Math.abs(LK[i]));
    let v = 120;
    // v² = r·a(v) çözümü (sabit noktalı yineleme)
    for (let j = 0; j < 12; j++) v = Math.min(120, Math.sqrt(r * latMax(v, k) * LAT));
    V[i] = v;
  }
  // sürtünme çemberi: virajda kullanılan yanal tutunma, fren ve çekiş için kalan payı azaltır
  const left = (v, i) => {
    const q = Math.min(1, (v * v * Math.abs(LK[i])) / (latMax(v, k) * LAT));
    return Math.sqrt(Math.max(0.05, 1 - q * q));
  };
  for (let rep = 0; rep < 3; rep++) {
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, v = V[i];
      const trac = CAR.mu * 0.5 * k * (1 + CAR.cd * v * v) * G * left(v, i);
      const a = Math.min(trac, (CAR.pm * power) / Math.max(v, 1)) - CAR.drag * v * v - CAR.roll;
      const vmax = Math.sqrt(v * v + 2 * Math.max(0, a) * LS[i]);
      if (V[j] > vmax) V[j] = vmax;
    }
    for (let i = N - 1; i >= 0; i--) {
      const j = (i + 1) % N;
      const vmax = Math.sqrt(V[j] * V[j] + 2 * brkMax(V[j], k) * 0.92 * left(V[j], j) * LS[i]);
      if (V[i] > vmax) V[i] = vmax;
    }
  }
  let T = 0;
  for (let i = 0; i < N; i++) T += LS[i] / ((V[i] + V[(i + 1) % N]) / 2);
  return { V, T };
}

function buildProfile(t) {
  const p = speedProfile(t);
  t.V = p.V; t.T0 = p.T;
}

// pit yolu: ana düzlüğün iç tarafında, bariyerle ayrılmış
function buildPit(t) {
  const { N, step, L } = t;
  const side = t.inside;
  t.pitSide = side;
  const sIn = L - Math.min(340, t.straight.before - 40), sOut = Math.min(250, t.straight.after - 60); // giriş/çıkış (çizgi s=0)
  const ramp = 110;
  t.pit = { side, sIn, sOut, ramp, laneD: side * (HALF_W + 9.5), wallD: side * (HALF_W + 3.2), boxS: [] };
  const span = (sOut - sIn + L) % L;
  const core0 = sIn + ramp, core1 = sIn + span - ramp;
  // pit kutuları (10 takım) çekirdek bölgenin ortasında
  const mid = sIn + span / 2;
  for (let k = 0; k < 10; k++) t.pit.boxS.push(((mid - 120 + k * 26.5) % L + L) % L);
  t.pit.core0 = core0; t.pit.core1 = core1; t.pit.span = span;
  // pit tarafında bariyeri pit yolunun ötesine al
  for (let i = 0; i < N; i++) {
    const s = i * step;
    const u = ((s - sIn) % L + L) % L;
    if (u < span) {
      const w = HALF_W + 26;
      if (side > 0) t.wallR[i] = Math.max(t.wallR[i], w); else t.wallL[i] = Math.max(t.wallL[i], w);
    }
  }
}
// pit içindeki yanal konum (u: pit girişinden itibaren mesafe)
export function pitLaneD(t, u) {
  const p = t.pit;
  const enter = HALF_W - 2.5;
  if (u < p.ramp) { const f = smooth01(u / p.ramp); return p.side * (enter + (Math.abs(p.laneD) - enter) * f); }
  if (u > p.span - p.ramp) { const f = smooth01((p.span - u) / p.ramp); return p.side * (enter + (Math.abs(p.laneD) - enter) * f); }
  return p.laneD;
}
export const smooth01 = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

function buildDRS(t) {
  const { N, KS, step, L } = t;
  const flat = Array.from(KS, (k) => Math.abs(k) < 1 / 700);
  // dairesel düz bölümleri bul
  let st = flat.findIndex((f) => !f);
  if (st < 0) st = 0;
  const segs = [];
  let run = -1;
  for (let c = 1; c <= N; c++) {
    const i = (st + c) % N;
    if (flat[i]) { if (run < 0) run = i; }
    else if (run >= 0) { segs.push([run, (i - run + N) % N]); run = -1; }
  }
  if (run >= 0) segs.push([run, (st - run + N) % N]);
  segs.sort((a, b) => b[1] - a[1]);
  t.drs = segs.filter((s) => s[1] * step > 480).slice(0, 2).map(([i0, n]) => {
    const s0 = (i0 * step + 90) % L, len = n * step - 160;
    return { s0, len, det: ((s0 - 160) % L + L) % L };
  });
}

// ---------------------------------------------------------------------------
// sorgular
export function wrapS(t, s) { s %= t.L; return s < 0 ? s + t.L : s; }
export function sampleAt(t, s, A) { // dairesel doğrusal ara değer
  const f = wrapS(t, s) / t.step, i = Math.floor(f), u = f - i;
  return A[i % t.N] * (1 - u) + A[(i + 1) % t.N] * u;
}
export function posAt(t, s, d, out) {
  const f = wrapS(t, s) / t.step, i = Math.floor(f) % t.N, j = (i + 1) % t.N, u = f - Math.floor(f);
  const cx = t.CX[i] + (t.CX[j] - t.CX[i]) * u, cz = t.CZ[i] + (t.CZ[j] - t.CZ[i]) * u;
  let nx = t.NX[i] + (t.NX[j] - t.NX[i]) * u, nz = t.NZ[i] + (t.NZ[j] - t.NZ[i]) * u;
  const l = Math.hypot(nx, nz); nx /= l; nz /= l;
  out.x = cx + nx * d; out.z = cz + nz * d; out.tx = nz; out.tz = -nx;
  return out;
}

// en yakın merkez çizgisi noktası (ipucu ile yerel arama)
export function project(t, x, z, hint = -1) {
  const { N, CX, CZ } = t;
  let best = -1, bd = Infinity;
  const scan = (a, b) => {
    for (let c = a; c <= b; c++) {
      const i = (c + N) % N, dx = x - CX[i], dz = z - CZ[i], d2 = dx * dx + dz * dz;
      if (d2 < bd) { bd = d2; best = i; }
    }
  };
  if (hint >= 0) scan(hint - 40, hint + 40);
  if (hint < 0 || bd > 50 * 50) { bd = Infinity; scan(0, N - 1); }
  // komşu parçaya izdüşüm
  const i = best, j = (i + 1) % N, h = (i - 1 + N) % N;
  let seg = i, u = 0;
  {
    const ex = CX[j] - CX[i], ez = CZ[j] - CZ[i], l2 = ex * ex + ez * ez;
    const w = ((x - CX[i]) * ex + (z - CZ[i]) * ez) / l2;
    if (w >= 0) { seg = i; u = Math.min(1, w); }
    else {
      const fx = CX[i] - CX[h], fz = CZ[i] - CZ[h], m2 = fx * fx + fz * fz;
      seg = h; u = Math.max(0, Math.min(1, ((x - CX[h]) * fx + (z - CZ[h]) * fz) / m2));
    }
  }
  const k = (seg + 1) % N;
  const px = CX[seg] + (CX[k] - CX[seg]) * u, pz = CZ[seg] + (CZ[k] - CZ[seg]) * u;
  const nx = t.NX[seg] + (t.NX[k] - t.NX[seg]) * u, nz = t.NZ[seg] + (t.NZ[k] - t.NZ[seg]) * u;
  const d = (x - px) * nx + (z - pz) * nz;
  return { i: best, s: (seg + u) * t.step, d };
}

// ızgara (start) konumları: k = 0 pole
export function gridSlot(t, k) {
  return { s: wrapS(t, -11 - k * 8.5), d: (k % 2 === 0 ? -1 : 1) * 3.3 * -t.inside };
}
