// Parmak ucu ışık izleri + savurma bıçağı. İkisi de tek şerit ağı; sönmeyi GPU doğum zamanından hesaplar.
import { malzeme, hex, kis, ara } from './efekt-havuz.js';

const IZ = 10, ORN = 22, ALT = 2, OMUR = 0.36;            // 10 parmak ucu, 22 örnek, örnek arası 2 dilim
const BIC = 2, BORN = 26, BALT = 3;                        // 2 el, 26 örnek, 3 dilim
const rgb = (h) => `vec3(${hex(h).map(x => x.toFixed(4)).join(',')})`;

// Catmull-Rom (tek eksen)
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

function seritAg(J, ad, serit, nokta, adim, nit, vert, frag, sira) {
  const T = J.THREE, d = new Float32Array(serit * nokta * 2 * adim), t = new T.InterleavedBuffer(d, adim); t.setUsage(T.DynamicDrawUsage);
  const g = new T.BufferGeometry(); let o = 0; for (const [n, s] of nit) { g.setAttribute(n, new T.InterleavedBufferAttribute(t, s, o)); o += s; }
  const ix = []; for (let i = 0; i < nokta - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  const tum = new Uint16Array(ix.length * serit); g.setIndex(new T.BufferAttribute(tum, 1)); g.index.setUsage(T.DynamicDrawUsage);
  const m = new T.Mesh(g, malzeme(J, { uniforms: { uT: { value: 0 } }, vertexShader: vert, fragmentShader: frag })); m.name = 'efekt-' + ad; m.frustumCulled = false; m.renderOrder = sira; m.visible = false; m.matrixAutoUpdate = false;
  for (let s = 0; s < serit; s++) for (let i = 0; i < ix.length; i++) tum[s * ix.length + i] = ix[i] + s * nokta * 2;
  J.sahne.add(m); return { d, t, g, m, adim };
}

export function izKur(J) {
  const V = J.THREE.Vector3, T = J.tema;
  // ---- parmak izleri
  const NOK = (ORN - 1) * ALT + 1;
  const A = seritAg(J, 'iz', IZ, NOK, 10, [['position', 3], ['teget', 3], ['ozel', 4]], /* glsl */`
    attribute vec3 teget; attribute vec4 ozel; uniform float uT; varying vec3 vO;
    void main() {
      vec3 P = (viewMatrix * vec4(position, 1.0)).xyz, t = (viewMatrix * vec4(teget, 0.0)).xyz; float yas = clamp((uT - ozel.x) / ${OMUR}, 0.0, 1.0), kal = 1.0 - yas;
      vec3 y = cross(t, P); float l = length(y); y = l > 1e-8 ? y / l : vec3(0.0);
      float w = max(mix(0.0006, 0.0034, kal) * (0.55 + 0.45 * ozel.z), 0.0008 * -P.z) * 2.6;
      P += y * ozel.y * w; vO = vec3(ozel.y * 2.6, yas, ozel.z * kal * kal); gl_Position = projectionMatrix * vec4(P, 1.0);
    }`, /* glsl */`
    varying vec3 vO;
    void main() {
      float y = abs(vO.x), c = 1.0 - smoothstep(0.25, 0.95, y), h = exp(-y * y * 0.9) * 0.5; if (vO.z < 0.004) discard;
      float q = smoothstep(0.12, 0.72, vO.y); vec3 r = mix(${rgb(T.buz)}, ${rgb(T.amber)}, q) + vec3(0.1, 0.03, 0.06) * 4.0 * q * (1.0 - q);
      gl_FragColor = vec4((r * (c * 0.92 + h * r) + (1.0 - smoothstep(0.0, 0.45, y)) * 0.18 * (1.0 - vO.y)) * vO.z, min(0.95, c * 0.66 + exp(-y * y * 0.45) * 0.3) * vO.z);
    }`, 200);
  const iz = []; for (let i = 0; i < IZ; i++) iz.push({ n: 0, p: new Float32Array(ORN * 3), t0: new Float32Array(ORN), g: new Float32Array(ORN), son: new V(), h: 0, var: false, canli: 0 });

  // Her kare: parmak ucu konumu (ya da takip yoksa null)
  function besle(i, p, dt, carpan) {
    const z = iz[i], t = J.zaman; if (!p) { z.var = false; return; }
    if (!z.var || z.son.distanceTo(p) > 0.25) { z.var = true; z.son.copy(p); z.n = 0; z.h = 0; return; } // takip yeni geldi: çizgi çekme
    const v = z.son.distanceTo(p) / dt; z.h += (v - z.h) * (1 - Math.exp(-dt * 28)); z.son.copy(p);
    const guc = ara(z.h, 0.55, 1.7) * carpan, s = (z.n - 1) * 3;
    const uzak = z.n < 2 || Math.hypot(p.x - z.p[s - 3], p.y - z.p[s - 2], p.z - z.p[s - 1]) > 0.007;
    if (guc > 0.01) z.canli = t;
    if (t - z.canli > OMUR) { z.n = 0; if (guc <= 0.01) return; }
    if (uzak) { if (z.n === ORN) { z.p.copyWithin(0, 3); z.t0.copyWithin(0, 1); z.g.copyWithin(0, 1); z.n--; } z.n++; }
    const k = z.n - 1; z.p[k * 3] = p.x; z.p[k * 3 + 1] = p.y; z.p[k * 3 + 2] = p.z; z.t0[k] = t; z.g[k] = guc;
  }
  function yazIz(z, taban) {
    const d = A.d, n = z.n; let o = taban * A.adim, px = 0, py = 0, pz = 0;
    for (let j = 0; j < NOK; j++) {
      const f = Math.min(j / ALT, n - 1), i = Math.min(f | 0, Math.max(0, n - 2)), u = f - i, a = Math.max(0, i - 1) * 3, b = i * 3, c = Math.min(n - 1, i + 1) * 3, e = Math.min(n - 1, i + 2) * 3, p = z.p;
      const x = cr(p[a], p[b], p[c], p[e], u), y = cr(p[a + 1], p[b + 1], p[c + 1], p[e + 1], u), w = cr(p[a + 2], p[b + 2], p[c + 2], p[e + 2], u), c1 = c / 3;
      if (j === 0) { px = 2 * x - cr(p[a], p[b], p[c], p[e], 0.5); py = 2 * y - cr(p[a + 1], p[b + 1], p[c + 1], p[e + 1], 0.5); pz = 2 * w - cr(p[a + 2], p[b + 2], p[c + 2], p[e + 2], 0.5); }
      const t0 = z.t0[i] + (z.t0[c1] - z.t0[i]) * u, g = z.g[i] + (z.g[c1] - z.g[i]) * u;
      for (let s = -1; s < 2; s += 2) { d[o] = x; d[o + 1] = y; d[o + 2] = w; if (j >= (n - 1) * ALT + 1) { d[o + 3] = d[o - 2 * A.adim + 3]; d[o + 4] = d[o - 2 * A.adim + 4]; d[o + 5] = d[o - 2 * A.adim + 5]; } else { d[o + 3] = x - px; d[o + 4] = y - py; d[o + 5] = w - pz; } d[o + 6] = t0; d[o + 7] = s; d[o + 8] = g; o += A.adim; }
      px = x; py = y; pz = w;
    }
  }

  // ---- savurma bıçağı: dış kenar parmak uçlarının çizdiği yay, iç kenar avuca doğru eriyen hilal
  const BN = (BORN - 1) * BALT + 1;
  const B = seritAg(J, 'bicak', BIC, BN, 8, [['position', 3], ['ozel', 4], ['bos', 1]], /* glsl */`
    attribute vec4 ozel; varying vec4 vO; void main() { vO = ozel; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`, /* glsl */`
    varying vec4 vO; // x: boydan boya 0 (kuyruk)..1 (uç), y: 0 iç..1 dış kenar, z: güç, w: olaydan beri 0..1
    float cizgi(float y, float m, float w) { float d = abs(y - m) / max(w, fwidth(y) * 0.9); return exp(-d * d * 1.6); }
    void main() {
      float s = vO.x, y = vO.y, sil = smoothstep(vO.w * 1.5 - 0.5, vO.w * 1.5 - 0.02, s) * (1.0 - vO.w * vO.w);
      float ucu = smoothstep(0.0, 0.25, s) * (1.0 - smoothstep(0.93, 1.0, s));
      float kenar = cizgi(y, 0.93, 0.022), hale = exp(-pow((y - 0.93) * 9.0, 2.0)) * 0.4, perde = pow(clamp(y / 0.93, 0.0, 1.0), 4.0) * step(y, 0.93) * 0.5 + 0.05 * y;
      float tel = cizgi(y, 0.74, 0.008) * 0.7 * smoothstep(0.2, 0.7, s) + cizgi(y, 0.52, 0.007) * 0.5 * smoothstep(0.4, 0.8, s) + cizgi(y, 0.28, 0.006) * 0.35 * smoothstep(0.55, 0.9, s);
      vec3 r = mix(${rgb(T.amber)}, ${rgb(T.buz)}, smoothstep(0.12, 0.62, s)), a = mix(${rgb(T.ana)}, r, 0.4);
      float g = vO.z * sil * ucu;
      gl_FragColor = vec4((r * (kenar + hale + tel) + vec3(0.2) * kenar + a * perde) * g, min(0.92, kenar * 0.9 + hale * 0.8 + perde * 0.95 + tel * 0.7) * g);
    }`, 201);
  const bic = []; for (let i = 0; i < BIC; i++) bic.push({ n: 0, dis: new Float32Array(BORN * 3), ic: new Float32Array(BORN * 3), t0: new Float32Array(BORN), olay: -9, son: new V(), kilit: false, guc: 1 });
  const _a = new V(), _e = new V(), _d = new V();
  function ekle(z, dis, ic, t) { // geçmiş halkası
    if (z.n === BORN) { z.dis.copyWithin(0, 3); z.ic.copyWithin(0, 3); z.t0.copyWithin(0, 1); z.n--; }
    const k = z.n++ * 3; z.dis[k] = dis.x; z.dis[k + 1] = dis.y; z.dis[k + 2] = dis.z; z.ic[k] = ic.x; z.ic[k + 1] = ic.y; z.ic[k + 2] = ic.z; z.t0[z.n - 1] = t;
  }
  const SURE = 0.62;
  function bicakBesle(e, avuc, uc, dt) {
    const z = bic[e], t = J.zaman, T1 = t - z.olay;
    if (z.olay > 0 && T1 > SURE) { z.olay = -9; z.n = 0; z.kilit = false; }
    if (!avuc || z.kilit) { if (!avuc && z.olay < 0) z.n = 0; return; }
    const v = z.son.distanceTo(uc) / dt; z.son.copy(uc); if (v > 25) { if (z.olay < 0) z.n = 0; return; }
    if (z.olay > 0) { if (T1 > 0.16 || v < 0.5) { z.kilit = true; return; } }
    else if (v < 0.45) { z.n = 0; return; }
    else while (z.n && t - z.t0[0] > 0.3) { z.dis.copyWithin(0, 3); z.ic.copyWithin(0, 3); z.t0.copyWithin(0, 1); z.n--; }
    _d.subVectors(uc, avuc).normalize(); _a.copy(uc).addScaledVector(_d, 0.05); _e.copy(avuc).addScaledVector(_d, -0.02);
    const k = (z.n - 1) * 3; if (z.n && Math.hypot(_a.x - z.dis[k], _a.y - z.dis[k + 1], _a.z - z.dis[k + 2]) < 0.006) return;
    ekle(z, _a, _e, t);
  }
  const _m = new V(), _y = new V(), _q = new J.THREE.Quaternion();
  function savur(e, nokta, yon, guc) {
    const z = bic[e], k = (z.n - 1) * 3; let yol = 0; for (let i = 3; i <= k; i += 3) yol += Math.hypot(z.dis[i] - z.dis[i - 3], z.dis[i + 1] - z.dis[i - 2], z.dis[i + 2] - z.dis[i - 1]);
    z.olay = J.zaman; z.guc = 0.7 + 0.3 * kis(guc ?? 1); z.kilit = false;
    if (z.n >= 4 && yol > 0.12) return;
    // Geçmiş yoksa (kumanda, fare, takip boşluğu): baş çevresinde, hareket yönünde bir yay kur
    z.n = 0; z.kilit = true; _m.copy(J.bas.konum); _m.y -= 0.25; _a.subVectors(nokta, _m); if (_a.lengthSq() < 0.02) _a.copy(J.bas.ileri).multiplyScalar(0.5);
    _y.copy(yon); if (_y.lengthSq() < 1e-4) _y.copy(J.bas.sag); _y.crossVectors(_a, _y); if (_y.lengthSq() < 1e-6) _y.set(0, 1, 0); _y.normalize();
    for (let i = 0; i < BORN; i++) { _q.setFromAxisAngle(_y, -0.62 + 0.78 * i / (BORN - 1)); _d.copy(_a).applyQuaternion(_q); _e.copy(_m).addScaledVector(_d, 0.72); _d.multiplyScalar(1.06).add(_m); ekle(z, _d, _e, J.zaman); }
  }
  // Savurma düzlemi göze yandan bakarsa bıçak çizgiye iner; iç kenarı göze dönük yöne doğru açarız.
  function yazBicak(e) {
    yanYon(bic[e]);
    const z = bic[e], d = B.d, n = z.n, w = kis((J.zaman - z.olay) / SURE); let o = e * BN * 2 * B.adim;
    for (let j = 0; j < BN; j++) {
      const s = j / (BN - 1), f = s * (n - 1), i = Math.min(f | 0, n - 2), u = f - i, a = Math.max(0, i - 1) * 3, b = i * 3, c = (i + 1) * 3, q = Math.min(n - 1, i + 2) * 3, D = z.dis, I = z.ic;
      const pr = Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(s, 1.5) * 0.97 + 0.015)), 0.75); // hilal profili: en geniş yer uca yakın
      const x = cr(D[a], D[b], D[c], D[q], u), y = cr(D[a + 1], D[b + 1], D[c + 1], D[q + 1], u), v = cr(D[a + 2], D[b + 2], D[c + 2], D[q + 2], u);
      const ix = x + ((cr(I[a], I[b], I[c], I[q], u) - x) * 0.4 + yan.x) * pr, iy = y + ((cr(I[a + 1], I[b + 1], I[c + 1], I[q + 1], u) - y) * 0.4 + yan.y) * pr, iz2 = v + ((cr(I[a + 2], I[b + 2], I[c + 2], I[q + 2], u) - v) * 0.4 + yan.z) * pr;
      d[o] = ix; d[o + 1] = iy; d[o + 2] = iz2; d[o + 3] = s; d[o + 4] = 0; d[o + 5] = z.guc; d[o + 6] = w; o += 8;
      d[o] = x; d[o + 1] = y; d[o + 2] = v; d[o + 3] = s; d[o + 4] = 1; d[o + 5] = z.guc; d[o + 6] = w; o += 8;
    }
  }
  const yan = new V();
  function yanYon(z) { const n = z.n, o = (n >> 1) * 3, s = (n - 1) * 3, D = z.dis, I = z.ic; _a.set(D[s] - D[0], D[s + 1] - D[1], D[s + 2] - D[2]); _e.set(D[o], D[o + 1], D[o + 2]).sub(J.bas.konum); yan.crossVectors(_a, _e).normalize(); _d.set(I[o] - D[o], I[o + 1] - D[o + 1], I[o + 2] - D[o + 2]); if (yan.dot(_d) < 0) yan.negate(); yan.multiplyScalar(0.085 * kis(_e.length() / 0.45, 0.6, 1.6)); }
  const BIX = (BN - 1) * 6, AIX = (NOK - 1) * 6;
  // Yalnız canlı şeritleri çiz: canlılar tampona sıkışık yazılır, çizim aralığı ona göre kısalır.
  function ciz() {
    const t = J.zaman; A.m.material.uniforms.uT.value = t; let n = 0;
    for (const z of iz) { if (z.n < 2 || t - z.canli > OMUR) continue; yazIz(z, n * NOK * 2); n++; }
    A.m.visible = n > 0; if (n) { A.g.setDrawRange(0, n * AIX); A.t.needsUpdate = true; }
    let ilk = -1, son = -1; for (let e = 0; e < BIC; e++) if (bic[e].olay > 0 && bic[e].n > 2) { yazBicak(e); if (ilk < 0) ilk = e; son = e; }
    B.m.visible = ilk >= 0; if (ilk >= 0) { B.g.setDrawRange(ilk * BIX, (son - ilk + 1) * BIX); B.t.needsUpdate = true; }
  }
  return { besle, bicakBesle, savur, ciz, iz, sil() { for (const z of iz) { z.n = 0; z.var = false; } for (const z of bic) { z.n = 0; z.olay = -9; z.kilit = false; } } };
}
