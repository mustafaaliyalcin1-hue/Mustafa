// El efektleri için çizim havuzları: çizgi, halka (yay/sarmal), nokta. Her havuz TEK çizim çağrısı.
// Her kare sıfırlanıp yeniden doldurulur (anlık kip); bellek baştan ayrılır, kare başına nesne üretilmez.
// Karışım ön-çarpımlı: renk ışık olarak eklenir, `a` arkayı azıcık koyultur → açık renkli duvarda da seçilir.

// sRGB üçlüler (gölgelendirici doğrudan ekrana yazar)
export const hex = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
export const kis = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const ara = (x, a, b) => { const k = kis((x - a) / (b - a)); return k * k * (3 - 2 * k); }; // smoothstep
export const cik = x => 1 - Math.pow(1 - kis(x), 3);
export const gir = x => { x = kis(x); return x * x * x; };
export const TAU = Math.PI * 2;

export function malzeme(J, o) {
  const T = J.THREE;
  return J.mat.isikShader({
    blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
    depthTest: false, side: T.DoubleSide, ...o,
  });
}

// Ortak kesit: y = çekirdek yarı kalınlığı cinsinden uzaklık
export const KESIT = /* glsl */`
  vec4 kesit(float y, vec3 renk, float alfa) {
    float cekirdek = 1.0 - smoothstep(0.55, 1.35, y);
    float hale = exp(-y * y * 0.42) * 0.42;
    vec3 isik = renk * (cekirdek * 0.86 + hale * mix(vec3(1.0), renk, 0.7)) + vec3(1.0) * (1.0 - smoothstep(0.0, 0.7, y)) * 0.16;
    float koyu = cekirdek * 0.66 + exp(-y * y * 0.24) * 0.34;
    return vec4(isik * alfa, min(koyu, 0.96) * alfa);
  }`;
export const GENIS = '3.6'; // dörtgen, çekirdeğin kaç katı geniş (hale + koyu kenar payı)
// Uzakta ~2 pikselin altına inmesin; incelen çizgi kalınlık yerine saydamlık kaybeder.
const ENAZ = /* glsl */`float enaz(float w, float z, out float s) { float m = 0.00075 * max(-z, 0.05); float k = max(w, m); s = clamp(w / k, 0.3, 1.0); return k; }`;

function havuz(J, ad, geo, adim, enCok, nitelik, vert, frag, sira) {
  const T = J.THREE, g = new T.InstancedBufferGeometry(); g.index = geo.index; g.setAttribute('position', geo.attributes.position);
  const d = new Float32Array(enCok * adim), tampon = new T.InstancedInterleavedBuffer(d, adim, 1); tampon.setUsage(T.DynamicDrawUsage);
  nitelik.forEach((n, i) => g.setAttribute(n, new T.InterleavedBufferAttribute(tampon, 4, i * 4)));
  const m = new T.Mesh(g, malzeme(J, { vertexShader: vert, fragmentShader: frag })); m.name = 'efekt-' + ad; m.frustumCulled = false; m.renderOrder = sira; m.visible = false; m.matrixAutoUpdate = false;
  const aralik = { start: 0, count: 0 };
  return { d, mesh: m, n: 0, enCok, adim,
    yer() { return this.n < enCok ? this.n++ * adim : -1; },
    bitir() { g.instanceCount = this.n; m.visible = this.n > 0; if (this.n) { aralik.count = this.n * adim; tampon.updateRanges[0] = aralik; tampon.needsUpdate = true; } } };
}

export function havuzlariKur(J) {
  const T = J.THREE;
  // ---- çizgi: her zaman göze dönük, iki ucu ayrı saydam, üstünde akan nabız
  const cg = new T.BufferGeometry(); cg.setAttribute('position', new T.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); cg.setIndex([0, 1, 2, 0, 2, 3]);
  const C = havuz(J, 'cizgi', cg, 16, 260, ['iA', 'iB', 'iRenk', 'iEk'], /* glsl */`
    attribute vec4 iA, iB, iRenk, iEk; varying vec2 vU; varying vec4 vR; varying float vN; ${ENAZ}
    void main() {
      vec3 A = (viewMatrix * vec4(iA.xyz, 1.0)).xyz, B = (viewMatrix * vec4(iB.xyz, 1.0)).xyz, P = mix(A, B, position.x);
      vec3 y = cross(B - A, P); float l = length(y); y = l > 1e-7 ? y / l : vec3(1.0, 0.0, 0.0);
      float s, w = enaz(mix(iA.w, iB.w, position.x), P.z, s);
      P += y * position.y * w * ${GENIS};
      vU = vec2(position.x, position.y * ${GENIS}); vR = vec4(iRenk.rgb, iRenk.a * s * mix(iEk.x, iEk.y, position.x)); vN = iEk.z;
      gl_Position = projectionMatrix * vec4(P, 1.0);
    }`, /* glsl */`
    varying vec2 vU; varying vec4 vR; varying float vN; ${KESIT}
    void main() { float n = exp(-pow((vU.x - vN) * 3.2, 2.0)); gl_FragColor = kesit(abs(vU.y), vR.rgb, min(1.0, vR.a * (1.0 + 2.2 * n))); }`, 204);
  // ---- halka: yay, sarmal, huni; kesikli olabilir, kuyruğu sönebilir
  const DIL = 72, hp = [], hi = [];
  for (let i = 0; i <= DIL; i++) hp.push(i / DIL, -1, 0, i / DIL, 1, 0);
  for (let i = 0; i < DIL; i++) hi.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  const hg = new T.BufferGeometry(); hg.setAttribute('position', new T.Float32BufferAttribute(hp, 3)); hg.setIndex(hi);
  const H = havuz(J, 'halka', hg, 24, 96, ['iM', 'iU', 'iV', 'iRenk', 'iEk', 'iEk2'], /* glsl */`
    attribute vec4 iM, iU, iV, iRenk, iEk, iEk2; varying vec2 vU; varying vec4 vR; varying vec3 vK; ${ENAZ}
    void main() {
      float t = position.x, a = iV.w + t * iEk.x, R = iM.w + iEk.z * t; vec3 n = cross(iU.xyz, iV.xyz);
      vec3 d = iU.xyz * cos(a) + iV.xyz * sin(a), te = (iV.xyz * cos(a) - iU.xyz * sin(a)) * R * iEk.x + d * iEk.z + n * iEk.w;
      vec3 P = (viewMatrix * vec4(iM.xyz + d * R + n * iEk.w * t, 1.0)).xyz; te = (viewMatrix * vec4(te, 0.0)).xyz;
      vec3 y = cross(te, P); float l = length(y); y = l > 1e-8 ? y / l : vec3(0.0, 1.0, 0.0);
      float s, w = enaz(iU.w, P.z, s); P += y * position.y * w * ${GENIS};
      vU = vec2(t, position.y * ${GENIS}); vR = vec4(iRenk.rgb, iRenk.a * s); vK = vec3(iEk.y, iEk2.xy);
      gl_Position = projectionMatrix * vec4(P, 1.0);
    }`, /* glsl */`
    varying vec2 vU; varying vec4 vR; varying vec3 vK; ${KESIT}
    void main() {
      float a = vR.a * mix(1.0, vU.x * vU.x, vK.y);
      if (vK.y > 0.01) a *= 1.0 - smoothstep(0.94, 1.0, vU.x);
      if (vK.x > 0.5) { float f = abs(fract(vU.x * vK.x) - 0.5) * 2.0; a *= 1.0 - smoothstep(vK.z - 0.06, vK.z + 0.06, f); }
      gl_FragColor = kesit(abs(vU.y), vR.rgb, a);
    }`, 203);
  // ---- nokta: göze dönük yumuşak ışık; iEk.x sertlik (0 hale, 1 net nokta)
  const ng = new T.BufferGeometry(); ng.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); ng.setIndex([0, 1, 2, 0, 2, 3]);
  const N = havuz(J, 'nokta', ng, 12, 180, ['iP', 'iRenk', 'iEk'], /* glsl */`
    attribute vec4 iP, iRenk, iEk; varying vec2 vU; varying vec4 vR; varying float vS; ${ENAZ}
    void main() {
      vec3 P = (viewMatrix * vec4(iP.xyz, 1.0)).xyz; float s, w = enaz(iP.w, P.z, s), G = mix(1.0, 3.0, iEk.x);
      P.xy += position.xy * w * G; vU = position.xy * G; vR = vec4(iRenk.rgb, iRenk.a * s); vS = iEk.x; gl_Position = projectionMatrix * vec4(P, 1.0);
    }`, /* glsl */`
    varying vec2 vU; varying vec4 vR; varying float vS; ${KESIT}
    void main() {
      float r = length(vU); float h = max(0.0, 1.0 - r); h = h * h * (0.55 + 0.45 * h);
      vec4 yumusak = vec4((vR.rgb * 0.8 + 0.2 * h) * h * vR.a, h * 0.42 * vR.a);
      gl_FragColor = mix(yumusak, kesit(r, vR.rgb, vR.a) * (1.0 - smoothstep(2.3, 3.0, r)), vS);
    }`, 205);
  J.sahne.add(C.mesh, H.mesh, N.mesh);

  const P = {
    C, H, N,
    basla() { C.n = H.n = N.n = 0; }, bitir() { C.bitir(); H.bitir(); N.bitir(); },
    // a,b: Vector3 · w yarı kalınlık (m) · r renk üçlüsü · al saydamlık · ua/ub uç saydamlıkları · nabiz 0..1 konumu
    cizgi(a, b, wa, wb, r, al, ua = 1, ub = 1, nabiz = -9) { P.cizgi6(a.x, a.y, a.z, b.x, b.y, b.z, wa, wb, r, al, ua, ub, nabiz); },
    cizgi6(ax, ay, az, bx, by, bz, wa, wb, r, al, ua = 1, ub = 1, nabiz = -9) {
      if (al < 0.006) return; const i = C.yer(), d = C.d; if (i < 0) return;
      d[i] = ax; d[i + 1] = ay; d[i + 2] = az; d[i + 3] = wa; d[i + 4] = bx; d[i + 5] = by; d[i + 6] = bz; d[i + 7] = wb;
      d[i + 8] = r[0]; d[i + 9] = r[1]; d[i + 10] = r[2]; d[i + 11] = al; d[i + 12] = ua; d[i + 13] = ub; d[i + 14] = nabiz;
    },
    // m merkez, u/v düzlem eksenleri, R yarıçap, w yarı kalınlık, bas başlangıç açısı, uz yay uzunluğu (rad)
    halka(m, u, v, R, w, r, al, bas = 0, uz = TAU, kesik = 0, doluluk = 0.6, sarmal = 0, kalkis = 0, kuyruk = 0) {
      if (al < 0.006) return; const i = H.yer(), d = H.d; if (i < 0) return;
      d[i] = m.x; d[i + 1] = m.y; d[i + 2] = m.z; d[i + 3] = R; d[i + 4] = u.x; d[i + 5] = u.y; d[i + 6] = u.z; d[i + 7] = w; d[i + 8] = v.x; d[i + 9] = v.y; d[i + 10] = v.z; d[i + 11] = bas;
      d[i + 12] = r[0]; d[i + 13] = r[1]; d[i + 14] = r[2]; d[i + 15] = al; d[i + 16] = uz; d[i + 17] = kesik; d[i + 18] = sarmal; d[i + 19] = kalkis; d[i + 20] = kuyruk; d[i + 21] = doluluk;
    },
    nokta(x, y, z, yar, r, al, sert = 1) {
      if (al < 0.006) return; const i = N.yer(), d = N.d; if (i < 0) return;
      d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = yar; d[i + 4] = r[0]; d[i + 5] = r[1]; d[i + 6] = r[2]; d[i + 7] = al; d[i + 8] = sert;
    },
  };

  // ---- kıvılcımlar: kapalı formda (sürtünmeli) hareket eden küçük çizgicikler
  const K = 110, k = { p: new Float32Array(K * 3), v: new Float32Array(K * 3), t0: new Float32Array(K).fill(-99), om: new Float32Array(K).fill(0.001), r: new Float32Array(K), kar: new Float32Array(K), s: new Float32Array(K) }; let sira = 0;
  const gecici = [0, 0, 0];
  // buz→amber ortası yeşile kaçmasın diye sıcak beyazdan geçer
  P.karis = (a, b, x, c = gecici) => { const s = 4 * x * (1 - x); c[0] = a[0] + (b[0] - a[0]) * x + 0.1 * s; c[1] = a[1] + (b[1] - a[1]) * x + 0.03 * s; c[2] = a[2] + (b[2] - a[2]) * x + 0.06 * s; return c; };
  P.kivilcim = (x, y, z, vx, vy, vz, omur, yar, karisim, surt = 5) => { const i = sira++ % K, j = i * 3; k.p[j] = x; k.p[j + 1] = y; k.p[j + 2] = z; k.v[j] = vx; k.v[j + 1] = vy; k.v[j + 2] = vz; k.t0[i] = J.zaman; k.om[i] = omur; k.r[i] = yar; k.kar[i] = karisim; k.s[i] = surt; };
  P.kivilcimSil = () => k.t0.fill(-99);
  P.kivilcimCiz = (buz, amber) => {
    for (let i = 0; i < K; i++) {
      const t = J.zaman - k.t0[i], q = t / k.om[i]; if (q < 0 || q >= 1) continue;
      const j = i * 3, s = k.s[i], y1 = (1 - Math.exp(-s * t)) / s, y0 = (1 - Math.exp(-s * Math.max(0, t - 0.035))) / s, p = k.p, v = k.v;
      const c = P.karis(buz, amber, kis(k.kar[i] + q * 0.35)), a = (1 - q) * (1 - q) * 0.95, x = p[j] + v[j] * y1, y = p[j + 1] + v[j + 1] * y1, z = p[j + 2] + v[j + 2] * y1;
      P.cizgi6(p[j] + v[j] * y0, p[j + 1] + v[j + 1] * y0, p[j + 2] + v[j + 2] * y0, x, y, z, k.r[i] * 0.4, k.r[i], c, a, 0, 1);
    }
  };
  return P;
}
