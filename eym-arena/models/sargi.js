// Eym Dr. Arena 3D · sargı bezi (can paketi, +35 can).
// Yeşil ilk yardım çantası: yumuşak kenarlı kumaş gövde, dört yanında kabarık beyaz artı,
// üstünde iki kayışla bağlı sargı rulosu (tokalı), fermuar ve altında dönen yeşil ışık halkası.
// Oyun bu grubu yerden 0.5 m yukarıda döndürüp hafifçe zıplatır; model orijinde ortalıdır.
// Geometri, doku ve malzemeler modül düzeyinde bir kez kurulur (boss maçında çok sayıda paket olabilir).
(function () {
  'use strict';
  if (!window.THREE || !window.EYM) return;
  const T = window.THREE;

  // ---- ölçüler (metre) ----
  const PW = 0.40, PD = 0.28, PH = 0.22;      // çanta: en (X), derinlik (Z), yükseklik (Y)
  const BV = 0.022;                           // kenar yuvarlaklığı (pah)
  const CR = 0.045;                           // üstten bakışta köşe yarıçapı
  const D = PH - 2 * BV;                      // düz yan yüzün yüksekliği
  const YB = -0.056;                          // çanta merkezinin yüksekliği
  const RR = 0.062, RL = 0.32, SINK = 0.012;  // rulo: yarıçap, boy, yumuşak kapağa gömülme
  const YR = YB + PH / 2 + RR - SINK;         // rulo ekseninin yüksekliği
  const SX = 0.11, SW = 0.032, ST = 0.005;    // kayış: x konumu, eni, kalınlığı
  const OFS = 0.0015;                         // kayışın kumaştan aralığı
  const GLY = -0.30;                          // ışık halkasının yüksekliği

  let C = null; // önbellek: { geo, mat }

  // ---- yardımcılar ----
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
  function tex(c, rep) {
    const t = new T.CanvasTexture(c);
    if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; }
    t.anisotropy = 4;
    return t;
  }

  // İndeksli/indekssiz geometrileri tek geometride birleştirir (konum, normal, uv).
  function merge(list) {
    const gs = list.map((g) => (g.index ? g.toNonIndexed() : g));
    let n = 0; gs.forEach((g) => { n += g.attributes.position.count; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    let o = 0;
    gs.forEach((g) => {
      pos.set(g.attributes.position.array, o * 3);
      nor.set(g.attributes.normal.array, o * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
      o += g.attributes.position.count;
    });
    const m = new T.BufferGeometry();
    m.setAttribute('position', new T.BufferAttribute(pos, 3));
    m.setAttribute('normal', new T.BufferAttribute(nor, 3));
    m.setAttribute('uv', new T.BufferAttribute(uv, 2));
    m.computeBoundingSphere();
    return m;
  }

  // İndekssiz geometride kırışık açısına göre yumuşak normaller (ExtrudeGeometry düz gölgeli gelir).
  function soften(g, deg) {
    const p = g.attributes.position.array, cnt = g.attributes.position.count, lim = Math.cos(deg * Math.PI / 180);
    const fn = new Float32Array(cnt * 3), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
    for (let i = 0; i < cnt; i += 3) {
      a.fromArray(p, i * 3); b.fromArray(p, i * 3 + 3); c.fromArray(p, i * 3 + 6);
      c.sub(b); b.sub(a); c.cross(b); // (c-b)x(b-a)
      const l = c.length();
      if (l > 1e-12) c.multiplyScalar(-1 / l); else c.set(0, 1, 0);
      for (let k = 0; k < 3; k++) { fn[(i + k) * 3] = c.x; fn[(i + k) * 3 + 1] = c.y; fn[(i + k) * 3 + 2] = c.z; }
    }
    const key = (i) => Math.round(p[i * 3] * 1e4) + '_' + Math.round(p[i * 3 + 1] * 1e4) + '_' + Math.round(p[i * 3 + 2] * 1e4);
    const groups = new Map();
    for (let i = 0; i < cnt; i++) { const k = key(i); let l = groups.get(k); if (!l) groups.set(k, (l = [])); l.push(i); }
    const out = new Float32Array(cnt * 3);
    for (let i = 0; i < cnt; i++) {
      let x = 0, y = 0, z = 0;
      const fx = fn[i * 3], fy = fn[i * 3 + 1], fz = fn[i * 3 + 2];
      for (const j of groups.get(key(i))) {
        const jx = fn[j * 3], jy = fn[j * 3 + 1], jz = fn[j * 3 + 2];
        if (fx * jx + fy * jy + fz * jz >= lim) { x += jx; y += jy; z += jz; }
      }
      const l = Math.hypot(x, y, z) || 1;
      out[i * 3] = x / l; out[i * 3 + 1] = y / l; out[i * 3 + 2] = z / l;
    }
    // yön kontrolü: üçgen sarımı ters çıkarsa eski normalle aynı tarafa çevir
    const old = g.attributes.normal ? g.attributes.normal.array : null;
    if (old) for (let i = 0; i < cnt; i++) {
      if (out[i * 3] * old[i * 3] + out[i * 3 + 1] * old[i * 3 + 1] + out[i * 3 + 2] * old[i * 3 + 2] < 0) {
        out[i * 3] *= -1; out[i * 3 + 1] *= -1; out[i * 3 + 2] *= -1;
      }
    }
    g.setAttribute('normal', new T.BufferAttribute(out, 3));
  }

  // ---- dokular ----
  const GREEN = '#1a9e5c', GREEN_D = '#127a46', GREEN_L = '#5fd394';

  // Kumaş yan yüz: u yönünde 8 cm'de bir tekrar, v çantanın tüm yüksekliği (üst = tuvalin üstü).
  function texSide() {
    const W = 64, H = 256, [c, x] = canvas(W, H), py = H / PH; // metre → piksel
    x.fillStyle = GREEN; x.fillRect(0, 0, W, H);
    // ripstop örgü
    for (let i = 0; i < W; i += 8) { x.fillStyle = i % 32 ? 'rgba(0,40,20,.07)' : 'rgba(0,40,20,.13)'; x.fillRect(i, 0, 1, H); }
    for (let j = 0; j < H; j += 8) { x.fillStyle = j % 32 ? 'rgba(0,40,20,.07)' : 'rgba(0,40,20,.13)'; x.fillRect(0, j, W, 1); }
    // kenar biyesi (pah başlangıcı) + dikiş
    const top = BV * py, bot = H - BV * py;
    x.fillStyle = GREEN_D; x.fillRect(0, 0, W, top); x.fillRect(0, bot, W, H - bot);
    x.fillStyle = 'rgba(0,30,15,.55)'; x.fillRect(0, top - 1, W, 3); x.fillRect(0, bot - 2, W, 3);
    x.fillStyle = 'rgba(210,255,225,.55)';
    for (let i = 0; i < W; i += 8) { x.fillRect(i + 1, top + 6, 5, 1.6); x.fillRect(i + 1, bot - 8, 5, 1.6); }
    // fermuar (kapak çizgisi)
    const zy = top + 15;
    x.fillStyle = '#1c2128'; x.fillRect(0, zy, W, 6);
    x.fillStyle = '#8a929c'; for (let i = 0; i < W; i += 4) x.fillRect(i, zy + 1, 2, 4);
    x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, zy + 6, W, 2);
    const t = tex(c, true);
    // ExtrudeGeometry yan uv: (kenar boyunca x ya da y, 1 - z); z = yükseklik (pah dahil -BV..D+BV)
    t.repeat.set(1 / 0.08, -1 / PH); t.offset.set(0, (1 + BV) / PH);
    return t;
  }
  // Kumaş üst/alt yüz: yalnızca örgü.
  function texCap() {
    const [c, x] = canvas(64, 64);
    x.fillStyle = GREEN_D; x.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 64; i += 8) { x.fillStyle = i % 32 ? 'rgba(0,40,20,.08)' : 'rgba(0,40,20,.15)'; x.fillRect(i, 0, 1, 64); x.fillRect(0, i, 64, 1); }
    const t = tex(c, true); t.repeat.set(1 / 0.08, 1 / 0.08); return t;
  }

  // Sargı rulosu (torna profili): v bölgeleri → uç halkaları, yuvarlak kenar, gazlı bez yüzü.
  const RE = 0.008; // rulo kenar yuvarlaklığı
  const PROF = [ // [yarıçap, eksen boyunca konum, v]
    [0.0005, -RL / 2, 0.0], [RR - RE, -RL / 2, 0.22],
    [RR - RE + RE * Math.SQRT1_2, -RL / 2 + RE - RE * Math.SQRT1_2, 0.26], [RR, -RL / 2 + RE, 0.3],
    [RR, RL / 2 - RE, 0.7], [RR - RE + RE * Math.SQRT1_2, RL / 2 - RE + RE * Math.SQRT1_2, 0.74],
    [RR - RE, RL / 2, 0.78], [0.0005, RL / 2, 1.0],
  ];
  function texGauze() {
    const W = 128, H = 512, [c, x] = canvas(W, H);
    // satır satır: v → profil üzerindeki yer (flipY: tuval üstü v = 1)
    for (let row = 0; row < H; row++) {
      const v = 1 - (row + 0.5) / H;
      let k = 0; while (k < PROF.length - 2 && v > PROF[k + 1][2]) k++;
      const A = PROF[k], B = PROF[k + 1], f = (v - A[2]) / (B[2] - A[2] || 1);
      const r = A[0] + (B[0] - A[0]) * f;
      if (k === 0 || k === PROF.length - 2) {
        // uç yüzü: iç içe sarım halkaları, ortada sıkı çekirdek
        const ring = (r * 1000) % 3.2; // ~3.2 mm katman
        let col = ring < 1.0 ? '#cfc6b2' : '#f1ece0';
        if (r < 0.009) col = r < 0.004 ? '#8e8571' : '#b8ae98';
        else if (r > RR - RE - 0.004) col = '#e6dfcf';
        x.fillStyle = col; x.fillRect(0, row, W, 1);
      } else if (k === 3) {
        // gazlı bez yüzü
        x.fillStyle = '#ece6d8'; x.fillRect(0, row, W, 1);
      } else {
        x.fillStyle = '#ebe5d7'; x.fillRect(0, row, W, 1);
      }
    }
    // gazlı bez dokuması (yalnız yan yüz satırları)
    const y0 = Math.round((1 - PROF[4][2]) * H), y1 = Math.round((1 - PROF[3][2]) * H);
    for (let i = 0; i < W; i += 3) { x.fillStyle = 'rgba(120,105,80,.15)'; x.fillRect(i, y0, 1, y1 - y0); }
    for (let j = y0; j < y1; j += 3) { x.fillStyle = 'rgba(120,105,80,.13)'; x.fillRect(0, j, W, 1); }
    // kenar şeridi (yeşil iplik) ve son katmanın kenarı (rulo olduğu anlaşılsın)
    x.fillStyle = 'rgba(26,158,92,.75)'; x.fillRect(0, y0 + 5, W, 2); x.fillRect(0, y1 - 7, W, 2);
    const g = x.createLinearGradient(0, 0, 14, 0); g.addColorStop(0, 'rgba(90,75,50,.45)'); g.addColorStop(1, 'rgba(90,75,50,0)');
    x.fillStyle = g; x.fillRect(2, y0, 14, y1 - y0);
    x.fillStyle = 'rgba(70,58,40,.55)'; x.fillRect(1, y0, 1.5, y1 - y0);
    return tex(c, false);
  }

  // Altta dönen ışık halkası: yumuşak yeşil hale + dört parçalı keskin halka.
  function texGlow() {
    const S = 128, [c, x] = canvas(S, S), m = S / 2;
    const g = x.createRadialGradient(m, m, 0, m, m, m);
    g.addColorStop(0, 'rgba(70,255,160,.42)'); g.addColorStop(0.55, 'rgba(60,240,150,.22)');
    g.addColorStop(0.8, 'rgba(50,230,140,.10)'); g.addColorStop(1, 'rgba(40,220,130,0)');
    x.fillStyle = g; x.fillRect(0, 0, S, S);
    x.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const a0 = i * Math.PI / 2 + 0.16, a1 = (i + 1) * Math.PI / 2 - 0.16;
      x.strokeStyle = 'rgba(60,255,150,.35)'; x.lineWidth = 9; x.beginPath(); x.arc(m, m, m * 0.8, a0, a1); x.stroke();
      x.strokeStyle = 'rgba(170,255,205,.95)'; x.lineWidth = 3.5; x.beginPath(); x.arc(m, m, m * 0.8, a0, a1); x.stroke();
    }
    return tex(c, false);
  }

  // ---- geometriler ----
  // Köşeleri yuvarlatılmış dikdörtgen; noktalar elle üretilir (absarc+lineTo üst üste binen
  // noktalar bırakıyor, pah o noktalarda dışarı taşıyordu).
  function roundedRect(w, h, r, k) {
    const pts = [], cx = w / 2 - r, cy = h / 2 - r, q = (v) => Math.round(v * 1e7) / 1e7;
    [[cx, -cy, -Math.PI / 2], [cx, cy, 0], [-cx, cy, Math.PI / 2], [-cx, -cy, Math.PI]].forEach(([x, y, a0]) => {
      for (let i = 0; i <= k; i++) { const a = a0 + (Math.PI / 2) * i / k; pts.push(new T.Vector2(q(x + r * Math.cos(a)), q(y + r * Math.sin(a)))); }
    });
    return new T.Shape(pts);
  }

  // Çanta gövdesi: üstten bakış şekli yukarı doğru çekilir, kenarlar pahlı ve yumuşak.
  function geoBody() {
    const g = new T.ExtrudeGeometry(roundedRect(PW - 2 * BV, PD - 2 * BV, CR, 4), {
      depth: D, bevelEnabled: true, bevelThickness: BV, bevelSize: BV, bevelSegments: 2, curveSegments: 1,
    });
    g.translate(0, 0, -D / 2);
    g.rotateX(-Math.PI / 2); // şekil y → -z, çekim → +y
    g.translate(0, YB, 0);
    soften(g, 50);
    g.computeBoundingSphere();
    return g;
  }

  // Sargı rulosu: yuvarlak kenarlı torna gövdesi, ekseni X boyunca.
  function geoRoll() {
    const pts = PROF.map((p) => new T.Vector2(p[0], p[1]));
    const SEG = 18, g = new T.LatheGeometry(pts, SEG);
    const uv = g.attributes.uv;
    for (let i = 0; i <= SEG; i++) for (let j = 0; j < PROF.length; j++) uv.setY(i * PROF.length + j, PROF[j][2]);
    g.rotateZ(-Math.PI / 2);
    g.rotateX(0.5); // son katman kenarı önden görünsün
    g.translate(0, YR, 0);
    return g;
  }

  // Kayış: (z, y) kesit profili boyunca kapalı şerit; dış yüz + iki kenar (iç yüz kumaşa yapışık, çizilmez).
  function strapProfile() {
    const zc = PD / 2 - BV, yT = YB + D / 2, yBo = YB - D / 2, rc = BV + OFS, Rr = RR + OFS;
    // köşe dairesi ile rulo dairesine dıştan teğet doğrunun normal açısı
    const dz = 0 - zc, dy = YR - yT, dl = Math.hypot(dz, dy), del = Math.atan2(dy, dz);
    const ac = Math.acos(Math.max(-1, Math.min(1, (rc - Rr) / dl)));
    let phi = del - ac; if (phi < 0 || phi > Math.PI / 2) phi = del + ac;
    if (!(phi > 0 && phi < Math.PI / 2)) phi = 0.73;
    const P = [], arc = (cz, cy, r, a0, a1, n, skip) => {
      for (let i = skip ? 1 : 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; P.push([cz + r * Math.cos(a), cy + r * Math.sin(a), Math.cos(a), Math.sin(a)]); }
    };
    arc(zc, yBo, rc, -Math.PI / 2, 0, 3);                 // ön alt köşe
    arc(zc, yT, rc, 0, phi, 2);                           // ön üst köşe
    arc(0, YR, Rr, phi, Math.PI - phi, 8);                // rulonun üstü
    arc(-zc, yT, rc, Math.PI - phi, Math.PI, 2);          // arka üst köşe
    arc(-zc, yBo, rc, Math.PI, Math.PI * 1.5, 3);         // arka alt köşe
    return P; // [z, y, nz, ny]
  }
  function geoStraps() {
    const P = strapProfile(), N = P.length, pos = [], nor = [], uv = [];
    const v3 = (x, p, t) => [x, p[1] + p[3] * t, p[0] + p[2] * t];
    const quad = (a, b, c, d, na, nb, nc, nd, u0, u1, w0, w1) => {
      // a-b-c-d saat yönünün tersine (dışarıdan bakınca); sarım normale göre düzeltilir
      const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      const s = na[0] * cr[0] + na[1] * cr[1] + na[2] * cr[2];
      const V = s >= 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c], Nn = s >= 0 ? [na, nb, nc, na, nc, nd] : [na, nc, nb, na, nd, nc];
      const U = s >= 0 ? [[u0, w0], [u1, w0], [u1, w1], [u0, w0], [u1, w1], [u0, w1]] : [[u0, w0], [u1, w1], [u1, w0], [u0, w0], [u0, w1], [u1, w1]];
      for (let i = 0; i < 6; i++) { pos.push(...V[i]); nor.push(...Nn[i]); uv.push(...U[i]); }
    };
    let len = 0;
    for (const sx of [-SX, SX]) {
      const xa = sx - SW / 2, xb = sx + SW / 2;
      for (let i = 0; i < N; i++) {
        const p = P[i], q = P[(i + 1) % N], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const np = [0, p[3], p[2]], nq = [0, q[3], q[2]];
        // dış yüz
        quad(v3(xa, p, OFS + ST), v3(xb, p, OFS + ST), v3(xb, q, OFS + ST), v3(xa, q, OFS + ST), np, np, nq, nq, 0, 1, len * 8, (len + l) * 8);
        // kenarlar
        const nl = [-1, 0, 0], nr = [1, 0, 0];
        quad(v3(xa, p, OFS), v3(xa, p, OFS + ST), v3(xa, q, OFS + ST), v3(xa, q, OFS), nl, nl, nl, nl, 0, 0.1, 0, 0.1);
        quad(v3(xb, p, OFS), v3(xb, p, OFS + ST), v3(xb, q, OFS + ST), v3(xb, q, OFS), nr, nr, nr, nr, 0, 0.1, 0, 0.1);
        len += l;
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.computeBoundingSphere();
    return g;
  }

  // Metal parçalar: kayış tokaları (ön/arka) + fermuar çekeceği.
  function geoMetal() {
    const parts = [], zf = PD / 2 + OFS + ST + 0.0025;
    for (const sz of [1, -1]) for (const sx of [-SX, SX]) {
      const t = new T.TorusGeometry(0.026, 0.0034, 4, 4);
      t.rotateZ(Math.PI / 4); t.scale(1.12, 0.74, 1);
      t.translate(sx, YB - 0.03, sz * zf);
      parts.push(t);
    }
    // fermuar çekeceği (kapak çizgisinden sarkan küçük dil)
    const zipY = YB + PH / 2 - BV - (15 + 3) / (256 / PH);
    const tab = new T.BoxGeometry(0.011, 0.026, 0.004);
    tab.translate(0.076, zipY - 0.011, PD / 2 + 0.003);
    parts.push(tab);
    const ring = new T.TorusGeometry(0.006, 0.0018, 4, 6);
    ring.translate(0.076, zipY + 0.002, PD / 2 + 0.002);
    parts.push(ring);
    return merge(parts);
  }

  // Kabarık beyaz artı: dört yan yüzde (oyunda döndüğü için her açıdan görünür).
  function geoPlus() {
    const S = 0.104, A = 0.036, s = S / 2, a = A / 2, sh = new T.Shape();
    sh.moveTo(-a, s); sh.lineTo(a, s); sh.lineTo(a, a); sh.lineTo(s, a); sh.lineTo(s, -a); sh.lineTo(a, -a);
    sh.lineTo(a, -s); sh.lineTo(-a, -s); sh.lineTo(-a, -a); sh.lineTo(-s, -a); sh.lineTo(-s, a); sh.lineTo(-a, a); sh.lineTo(-a, s);
    const base = new T.ExtrudeGeometry(sh, { depth: 0.003, bevelEnabled: true, bevelThickness: 0.0025, bevelSize: 0.0035, bevelSegments: 1, curveSegments: 1 });
    const parts = [];
    const put = (ry, x, z, sc) => { const g = new T.BufferGeometry().copy(base); g.scale(sc, sc, 1); g.translate(0, 0, -0.0015); g.rotateY(ry); g.translate(x, YB, z); parts.push(g); };
    put(0, 0, PD / 2, 1); put(Math.PI, 0, -PD / 2, 1);
    put(Math.PI / 2, PW / 2, 0, 0.92); put(-Math.PI / 2, -PW / 2, 0, 0.92);
    return merge(parts);
  }

  function geoGlow() {
    const g = new T.PlaneGeometry(0.8, 0.8);
    g.rotateX(-Math.PI / 2); g.translate(0, GLY, 0);
    return g;
  }

  function build() {
    const S = (o) => new T.MeshStandardMaterial(o);
    const em = 0x0d6a3a;
    const mat = {
      side: S({ map: texSide(), roughness: 0.82, metalness: 0, emissive: em, emissiveIntensity: 0.34 }),
      cap: S({ map: texCap(), roughness: 0.85, metalness: 0, emissive: em, emissiveIntensity: 0.2 }),
      gauze: S({ map: texGauze(), roughness: 0.95, metalness: 0, emissive: 0x403d34, emissiveIntensity: 0.22 }),
      strap: S({ color: 0x2a2e36, roughness: 0.9, metalness: 0.05 }),
      metal: S({ color: 0xd3d8df, roughness: 0.32, metalness: 0.45 }),
      plus: S({ color: 0xffffff, roughness: 0.45, metalness: 0, emissive: 0xffffff, emissiveIntensity: 0.38 }),
      glow: new T.MeshBasicMaterial({ map: texGlow(), transparent: true, depthWrite: false, side: T.DoubleSide }),
    };
    const geo = { body: geoBody(), roll: geoRoll(), straps: geoStraps(), metal: geoMetal(), plus: geoPlus(), glow: geoGlow() };
    return { geo, mat };
  }

  window.EYM.bandage = function () {
    try {
      if (!C) C = build();
      const { geo, mat } = C, grp = new T.Group();
      grp.name = 'sargi';
      const add = (g, m, sh) => {
        const o = new T.Mesh(g, m);
        o.castShadow = !!sh; o.matrixAutoUpdate = false; o.updateMatrix();
        grp.add(o); return o;
      };
      add(geo.body, [mat.cap, mat.side], true);   // ExtrudeGeometry grupları: 0 = üst/alt, 1 = yanlar
      add(geo.roll, mat.gauze, true);
      add(geo.straps, mat.strap, true);
      add(geo.metal, mat.metal, false);
      add(geo.plus, mat.plus, false);
      const gl = add(geo.glow, mat.glow, false);
      gl.renderOrder = 2;
      return grp;
    } catch (e) {
      console.error('sargı modeli kurulamadı', e);
      C = null;
      return null;
    }
  };
})();
