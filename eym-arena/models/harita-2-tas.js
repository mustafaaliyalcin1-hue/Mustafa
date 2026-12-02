// Eym Dr. Arena 3D · Harita 2 "Taş Arena" (alacakaranlıkta antik, yıkık taş arena / taş ocağı) görsel modeli.
// Taş Golem boss savaşı da bu haritada geçer.
// Çarpışma: wall() oyunun box() kutusunun birebir aynısını döndürür (BoxGeometry(W, H, D), merkez (x, H/2, z)).
// Bütün süsler decor()'da birkaç birleşik ağda çizilir; hiçbiri vurulabilir listeye (G.wm) girmez. İç bloklarda süsler
// kutu yüzeyine en çok ~0.15 m taşar (kaide basamakları, kornişler; meşale kolları duvar dibinde); tribün, kemerler
// ve kuleler oyun alanının dışındadır. Dokular kodla çizilir (sabit tohumlu), geometriler bir kez kurulup saklanır.
(function () {
  'use strict';
  if (!window.EYM || !window.THREE) return;
  if (!EYM.maps) EYM.maps = [];
  const T = THREE, PI = Math.PI;

  // ---------- sabitler ----------
  const SIS = 0x5c3450;              // sis = ufuk rengi (gökyüzünün alt bandı da bu renk: kamera uzak düzlemi görünmez)
  const FN = 32, FF = 99;            // sis yakın / uzak (kameranın uzak düzlemi 100)
  const BW = [[0, -30.5, 81, 1, 4], [0, 30.5, 81, 1, 4], [-40.5, 0, 1, 61, 4], [40.5, 0, 1, 61, 4]];
  const NR = 12, RD = 0.85, RH = 0.5, Y0 = 4.3, YB = 3.4; // tribün: sıra sayısı, derinlik, rıht, ilk sıra üstü, taban
  const UT = { value: 0 };           // ortak zaman (ateş, kor, magma nabzı)
  const RUN = new T.Color(1.0, 0.56, 0.2), KOR = new T.Color(1.25, 0.5, 0.12), LAV = new T.Color(1.3, 0.62, 0.18), LAV2 = new T.Color(0.62, 0.12, 0.02);
  const C = {
    demir: 0x2d2826, demir2: 0x45403c, bronz: 0x6e4b2c, ahsap: 0x5b3d27, ahsap2: 0x75523a, ip: 0x8f7a58,
    kumas: 0x6c1d24, kumas2: 0x2b2c4c, sirma: 0xb98a32, kara: 0x0b0807,
  };

  // ---------- yardımcılar ----------
  function rng(s) {
    return function () {
      s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // arazi yüksekliği (oyundaki ght ile aynı formül)
  function zemin(x, z, m) {
    let h = 0;
    for (const q of m.h) { const d = Math.hypot(x - q[0], z - q[1]); if (d < q[2]) h += q[3] * (0.5 + 0.5 * Math.cos(PI * d / q[2])); }
    return h;
  }
  // oyunun start() içindeki aw ile aynı hesap (decor'a aw gelmezse)
  function hesapAw(m) {
    return BW.concat(m.w).map((w) => [w[0], w[1], w[2], w[3], w[4] + Math.max(...[[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].map((c) => zemin(w[0] + c[0] * w[2] / 2, w[1] + c[1] * w[3] / 2, m)))]);
  }
  const _c = new T.Color();
  function ton(c, f) { return new T.Color(c).multiplyScalar(f); }
  // periyodik değer gürültüsü (P×P ızgara, u,v ∈ [0,1) dikişsiz)
  function pnoise(seed, P) {
    const r = rng(seed), g = new Float32Array(P * P); for (let i = 0; i < P * P; i++) g[i] = r();
    const at = (i, j) => g[(((j % P) + P) % P) * P + (((i % P) + P) % P)];
    return (u, v) => {
      const x = u * P, y = v * P, ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const a = at(ix, iy), b = at(ix + 1, iy), c = at(ix, iy + 1), d = at(ix + 1, iy + 1);
      return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
    };
  }

  // ---------- birleştirici: çok parçayı tek geometride toplar ----------
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _s = new T.Vector3(), _p = new T.Vector3(),
    _v = new T.Vector3(), _n = new T.Vector3(), _nm = new T.Matrix3();
  // us: kutularda 1 uv birimi kaç metre (taş dokusu 3 m'lik karo → 1/3)
  function Yapi(us) { this.P = []; this.N = []; this.C = []; this.U = []; this.I = []; this.us = us || 1; }
  Yapi.prototype.ekle = function (g, mat, col, uk, us) {
    const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, b = this.P.length / 3;
    _nm.getNormalMatrix(mat); _c.set(col);
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i), ly = pos.getY(i), lz = pos.getZ(i);
      _v.set(lx, ly, lz).applyMatrix4(mat); this.P.push(_v.x, _v.y, _v.z);
      _n.fromBufferAttribute(nor, i);
      if (uk) { // kutu: uv = yüzeyin metre koordinatı
        const ax = Math.abs(_n.x), ay = Math.abs(_n.y);
        if (ay > 0.5) this.U.push(lx * uk[0], lz * uk[2]); else if (ax > 0.5) this.U.push(lz * uk[2], ly * uk[1]); else this.U.push(lx * uk[0], ly * uk[1]);
      } else if (uv) this.U.push(uv.getX(i) * (us ? us[0] : 1), uv.getY(i) * (us ? us[1] : 1));
      else this.U.push(0, 0);
      _n.applyMatrix3(_nm).normalize(); this.N.push(_n.x, _n.y, _n.z);
      this.C.push(_c.r, _c.g, _c.b);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.I.push(b + g.index.getX(i));
    else for (let i = 0; i < pos.count; i++) this.I.push(b + i);
    return this;
  };
  function mtx(x, y, z, sx, sy, sz, rx, ry, rz) {
    _e.set(rx || 0, ry || 0, rz || 0); _q.setFromEuler(_e);
    return _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
  }
  Yapi.prototype.kutu = function (x, y, z, sx, sy, sz, col, rx, ry, rz) {
    const k = this.us; return this.ekle(GE().box, mtx(x, y, z, sx, sy, sz, rx, ry, rz), col, [sx * k, sy * k, sz * k]);
  };
  Yapi.prototype.sekil = function (g, x, y, z, sx, sy, sz, col, rx, ry, rz, us) {
    return this.ekle(g, mtx(x, y, z, sx, sy, sz, rx, ry, rz), col, null, us);
  };
  // iki nokta arasında kiriş (kutu, kalınlık t)
  Yapi.prototype.kiris = function (a, b, t, col) {
    const d = new T.Vector3().subVectors(b, a), L = d.length(), c = new T.Vector3().addVectors(a, b).multiplyScalar(0.5);
    _q.setFromUnitVectors(new T.Vector3(1, 0, 0), d.normalize());
    _m.compose(c, _q, _s.set(L, t, t));
    const k = this.us; return this.ekle(GE().box, _m, col, [L * k, t * k, t * k]);
  };
  // dört köşeli düz yüzey, köşe başına renk (Color)
  Yapi.prototype.dortgen = function (p, c) {
    const b = this.P.length / 3, a = new T.Vector3(...p[0]), e1 = new T.Vector3(...p[1]).sub(a), e2 = new T.Vector3(...p[3]).sub(a), n = e1.cross(e2).normalize();
    for (let i = 0; i < 4; i++) { this.P.push(...p[i]); this.N.push(n.x, n.y, n.z); this.C.push(c[i].r, c[i].g, c[i].b); this.U.push(i === 1 || i === 2 ? 1 : 0, i >= 2 ? 1 : 0); }
    this.I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  Yapi.prototype.bos = function () { return this.I.length === 0; };
  Yapi.prototype.geo = function () {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.N, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.C, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.U, 2));
    g.setIndex(this.I); g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  };

  // Yüz çerçevesi: (cx, cz) yüzün zemindeki orta noktası, (nx, nz) dışa normal, L yüz boyu.
  // u yüz boyunca (U = (nz, 0, -nx)), y yükseklik, o yüzden dışarı uzaklık. ra: yüz düzleminde dönüş.
  const _d = new T.Vector3(), _w = new T.Vector3(), _N = new T.Vector3(), _M4 = new T.Matrix4();
  function Yuz(cx, cz, nx, nz, L) { this.cx = cx; this.cz = cz; this.nx = nx; this.nz = nz; this.ux = nz; this.uz = -nx; this.L = L; }
  Yuz.prototype.m = function (u, y, o, a, h, b, ra) {
    const c = Math.cos(ra || 0), s = Math.sin(ra || 0);
    _d.set(this.ux * c, s, this.uz * c); _w.set(-this.ux * s, c, -this.uz * s); _N.set(this.nx, 0, this.nz);
    _M4.makeBasis(_d, _w, _N).scale(_s.set(a, h, b));
    _M4.setPosition(this.cx + this.ux * u + this.nx * o, y, this.cz + this.uz * u + this.nz * o);
    return _M4;
  };
  Yuz.prototype.p = function (u, y, o) { return [this.cx + this.ux * u + this.nx * o, y, this.cz + this.uz * u + this.nz * o]; };
  Yuz.prototype.kutu = function (Q, u, y, o, a, h, b, col, ra) { const k = Q.us; return Q.ekle(GE().box, this.m(u, y, o, a, h, b, ra), col, [a * k, h * k, b * k]); };
  Yuz.prototype.sekil = function (Q, g, u, y, o, a, h, b, col, ra) { return Q.ekle(g, this.m(u, y, o, a, h, b, ra), col); };
  function yuzler(x, z, W, D) { return [new Yuz(x, z + D / 2, 0, 1, W), new Yuz(x, z - D / 2, 0, -1, W), new Yuz(x + W / 2, z, 1, 0, D), new Yuz(x - W / 2, z, -1, 0, D)]; }

  // Rün işaretleri (birim karede çizgiler)
  const GLIF = [
    [[0.4, 0, 0.4, 1], [0.4, 0.78, 0.85, 1], [0.4, 0.48, 0.85, 0.72]],
    [[0.2, 0, 0.2, 1], [0.8, 0, 0.8, 1], [0.2, 0.62, 0.8, 0.38]],
    [[0.5, 0, 0.5, 1], [0.15, 0.72, 0.5, 0.42], [0.85, 0.72, 0.5, 0.42]],
    [[0.3, 0, 0.3, 1], [0.3, 1, 0.78, 0.72], [0.78, 0.72, 0.3, 0.46]],
    [[0.18, 0.18, 0.82, 0.82], [0.18, 0.82, 0.82, 0.18]],
    [[0.5, 0, 0.5, 1], [0.2, 0.28, 0.8, 0.72]],
    [[0.22, 0, 0.5, 1], [0.5, 1, 0.78, 0], [0.34, 0.42, 0.66, 0.42]],
    [[0.5, 0, 0.5, 1], [0.5, 0.52, 0.86, 0.88], [0.5, 0.52, 0.14, 0.88]],
    [[0.5, 0, 0.18, 0.5], [0.18, 0.5, 0.5, 1], [0.5, 1, 0.82, 0.5], [0.82, 0.5, 0.5, 0]],
  ];
  function glif(Q, F, u, y, o, s, k, col, t) {
    for (const g of GLIF[k % GLIF.length]) {
      const x0 = (g[0] - 0.5) * s, y0 = (g[1] - 0.5) * s, x1 = (g[2] - 0.5) * s, y1 = (g[3] - 0.5) * s;
      F.kutu(Q, u + (x0 + x1) / 2, y + (y0 + y1) / 2, o, Math.hypot(x1 - x0, y1 - y0) + t, t, 0.025, col, Math.atan2(y1 - y0, x1 - x0));
    }
  }

  // ---------- birim geometriler (bir kez) ----------
  let _ge = null;
  function duz(g) { g = g.toNonIndexed(); g.computeVertexNormals(); return g; } // keskin kenarlı (düz gölgeli) biçim
  function GE() {
    if (_ge) return _ge;
    const ao = 1.3, ys = 1.8, sh = new T.Shape(); // kapı açıklığı (yüz düzleminde, +z'ye bakar)
    sh.moveTo(-ao, 0); sh.lineTo(ao, 0); sh.lineTo(ao, ys); sh.absarc(0, ys, ao, 0, PI, false); sh.lineTo(-ao, 0);
    const kp = [[0, 0], [0.16, 0], [0.27, 0.05], [0.39, 0.16], [0.47, 0.32], [0.52, 0.45], [0.49, 0.48], [0.44, 0.42], [0.35, 0.29], [0.18, 0.21], [0, 0.19]];
    _ge = {
      box: new T.BoxGeometry(1, 1, 1),
      cyl6: new T.CylinderGeometry(0.5, 0.5, 1, 6, 1),
      cyl8: new T.CylinderGeometry(0.5, 0.5, 1, 8, 1),
      cyl10: new T.CylinderGeometry(0.5, 0.5, 1, 10, 1),
      govde: new T.CylinderGeometry(0.42, 0.5, 1, 9, 1),
      kubbe: new T.SphereGeometry(0.5, 10, 4, 0, PI * 2, 0, PI / 2),
      koni8: new T.ConeGeometry(0.5, 1, 8, 1),
      kesik: duz(new T.CylinderGeometry(0.2, 0.5, 1, 4, 1)),  // kırık piramit (köşeler eksenlerde: π/4 döndür)
      pir: duz(new T.ConeGeometry(0.5, 1, 4, 1)),
      kaya: new T.DodecahedronGeometry(0.5, 0),
      kaya2: new T.IcosahedronGeometry(0.5, 0),
      acik: new T.ShapeGeometry(sh, 8),
      kase: new T.LatheGeometry(kp.map((p) => new T.Vector2(p[0], p[1])), 12),
      kemer: {},
    };
    return _ge;
  }
  // tribün kemer dizisi bölmesi: genişlik bw, yükseklik 5.6, kalınlık 1.2 (merkez z=0), açıklık 2.9 m
  function kemerGeo(bw) {
    const k = bw.toFixed(3); if (GE().kemer[k]) return GE().kemer[k];
    const s = new T.Shape(), h = new T.Path(), a = 1.45, ys = 3.0;
    s.moveTo(-bw / 2, 0); s.lineTo(bw / 2, 0); s.lineTo(bw / 2, 5.6); s.lineTo(-bw / 2, 5.6); s.lineTo(-bw / 2, 0);
    h.moveTo(-a, 0.5); h.lineTo(-a, ys); h.absarc(0, ys, a, PI, 0, true); h.lineTo(a, 0.5); h.lineTo(-a, 0.5);
    s.holes.push(h);
    const g = new T.ExtrudeGeometry(s, { depth: 1.2, bevelEnabled: false, curveSegments: 7 });
    g.translate(0, 0, -0.6);
    return (GE().kemer[k] = g);
  }

  // ---------- dokular (modül düzeyinde önbellek; start() her maçta sahneyi yeniden kurar) ----------
  function tuval(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function doku(c, rx, ry) {
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4;
    if (rx) t.repeat.set(rx, ry); return t;
  }
  function tane(x, w, h, amp, r) { // ince gren
    const d = x.getImageData(0, 0, w, h), a = d.data;
    for (let i = 0; i < a.length; i += 4) { const n = (r() - 0.5) * amp; a[i] += n; a[i + 1] += n; a[i + 2] += n; }
    x.putImageData(d, 0, 0);
  }
  function lekeC(x, X, Y, R, col) { // yumuşak leke (col: 'rgba(...,a)')
    const g = x.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
    x.fillStyle = g; x.fillRect(X - R, Y - R, 2 * R, 2 * R);
  }
  // Kesme taş (duvar, sütun, tribün): 3 m × 3 m karo, 4 sıra iri blok, harç derzi, pah ışığı, akıntı izi, kırık kenar
  let _tas = null;
  function tasDoku() {
    if (_tas) return _tas;
    const N = 512, c = tuval(N, N), x = c.getContext('2d'), r = rng(7);
    x.fillStyle = '#3d312c'; x.fillRect(0, 0, N, N);
    const kat = [1.05, 0.9, 1.1, 0.95], top = kat.reduce((a, b) => a + b, 0);
    let y = 0;
    for (let i = 0; i < kat.length; i++) {
      const h = i === kat.length - 1 ? N - y : Math.round(kat[i] / top * N), x0 = r() * N; let xx = x0;
      while (xx < x0 + N - 1) {
        let w = (0.24 + r() * 0.26) * N; if (xx + w > x0 + N - 0.15 * N) w = x0 + N - xx;
        const L = 45 + r() * 13, sat = 13 + r() * 12, hue = 14 + r() * 16, sd = Math.floor(r() * 1e9);
        for (const o of [0, -N]) blok(x, xx + o, y, w, h, hue, sat, L, sd, N);
        xx += w;
      }
      y += h;
    }
    tane(x, N, N, 14, r);
    _tas = doku(c); return _tas;
  }
  function blok(x, bx0, by0, w, h, hue, sat, L, sd, N) {
    const rr = rng(sd), g = 2.5, bx = bx0 + g, by = by0 + g, bw = w - 2 * g, bh = h - 2 * g;
    if (bx > N || bx + bw < 0) return;
    x.save(); x.beginPath(); x.rect(bx, by, bw, bh); x.clip();
    x.fillStyle = `hsl(${hue},${sat}%,${L}%)`; x.fillRect(bx, by, bw, bh);
    for (let k = 0; k < 5; k++) lekeC(x, bx + rr() * bw, by + rr() * bh, 15 + rr() * 45, rr() < 0.55 ? 'rgba(60,40,34,.16)' : 'rgba(255,238,222,.13)');
    for (let k = 0; k < 3; k++) if (rr() < 0.55) { // yağmur akıntısı
      const sx = bx + rr() * bw, sw = 3 + rr() * 12, gg = x.createLinearGradient(0, by, 0, by + bh);
      gg.addColorStop(0, 'rgba(35,24,22,.2)'); gg.addColorStop(1, 'rgba(35,24,22,0)'); x.fillStyle = gg; x.fillRect(sx, by, sw, bh * (0.4 + rr() * 0.6));
    }
    for (let k = 0; k < 110; k++) { x.fillStyle = rr() < 0.55 ? 'rgba(40,28,24,.17)' : 'rgba(255,240,226,.12)'; const s = 1 + rr() * 2.5; x.fillRect(bx + rr() * bw, by + rr() * bh, s, s); }
    for (let k = 0; k < 7; k++) { x.fillStyle = 'rgba(28,20,18,.38)'; x.beginPath(); x.ellipse(bx + rr() * bw, by + rr() * bh, 1.2 + rr() * 2.6, 1 + rr() * 2, 0, 0, PI * 2); x.fill(); }
    x.fillStyle = 'rgba(255,236,216,.2)'; x.fillRect(bx, by, bw, 3); x.fillRect(bx, by, 3, bh);
    x.fillStyle = 'rgba(28,18,15,.32)'; x.fillRect(bx, by + bh - 4, bw, 4); x.fillRect(bx + bw - 3, by, 3, bh);
    x.fillStyle = '#3d312c'; // kırık kenarlar
    for (let k = 0; k < 8; k++) {
      const e = Math.floor(rr() * 4), t = rr(), px = e < 2 ? bx + t * bw : (e === 2 ? bx : bx + bw), py = e < 2 ? (e === 0 ? by : by + bh) : by + t * bh;
      x.beginPath(); x.ellipse(px, py, 2 + rr() * 6, 2 + rr() * 5, rr() * 3, 0, PI * 2); x.fill();
    }
    if (rr() < 0.32) { // çatlak
      let cx = bx + rr() * bw, cy = by; x.strokeStyle = 'rgba(25,17,14,.6)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(cx, cy);
      for (let k = 0; k < 6; k++) { cx += (rr() - 0.5) * 18; cy += bh / 6; x.lineTo(cx, cy); } x.stroke();
    }
    x.restore();
  }
  // Döşeme taşı: 4 m karo, düzensiz plakalar, toprak dolmuş derzler, aşınma, çatlak ve kırık plakalar
  let _dos = null;
  function dosemeDoku() {
    if (_dos) return _dos;
    const N = 512, c = tuval(N, N), x = c.getContext('2d'), r = rng(13);
    x.fillStyle = '#1f1713'; x.fillRect(0, 0, N, N);
    let y = 0;
    while (y < N - 1) {
      let h = 96 + r() * 80; if (N - y - h < 90) h = N - y;
      const x0 = r() * N; let xx = x0;
      while (xx < x0 + N - 1) {
        let w = 100 + r() * 125; if (xx + w > x0 + N - 80) w = x0 + N - xx;
        const sd = Math.floor(r() * 1e9), q = r(), hue = q < 0.15 ? 220 + r() * 40 : 16 + r() * 24, sat = q < 0.15 ? 4 + r() * 4 : 5 + r() * 8, L = 25 + r() * 13 + (r() < 0.2 ? -5 : 0);
        for (const o of [0, -N]) plaka(x, xx + o, y, w, h, hue, sat, L, sd, N);
        xx += w;
      }
      y += h;
    }
    tane(x, N, N, 13, r);
    _dos = doku(c); return _dos;
  }
  function plaka(x, bx0, by0, w, h, hue, sat, L, sd, N) {
    const rr = rng(sd), g = 3.5, bx = bx0 + g, by = by0 + g, bw = w - 2 * g, bh = h - 2 * g;
    if (bx > N || bx + bw < 0) return;
    const ch = () => 1 + rr() * 7, jt = () => (rr() - 0.5) * 3;
    x.save(); x.beginPath();
    x.moveTo(bx + ch(), by + jt()); x.lineTo(bx + bw / 2, by + jt()); x.lineTo(bx + bw - ch(), by + jt()); x.lineTo(bx + bw + jt(), by + ch());
    x.lineTo(bx + bw + jt(), by + bh / 2); x.lineTo(bx + bw + jt(), by + bh - ch()); x.lineTo(bx + bw - ch(), by + bh + jt()); x.lineTo(bx + bw / 2, by + bh + jt());
    x.lineTo(bx + ch(), by + bh + jt()); x.lineTo(bx + jt(), by + bh - ch()); x.lineTo(bx + jt(), by + bh / 2); x.lineTo(bx + jt(), by + ch()); x.closePath();
    x.fillStyle = `hsl(${hue},${sat}%,${L}%)`; x.fill(); x.clip();
    const gg = x.createRadialGradient(bx + bw / 2, by + bh / 2, 0, bx + bw / 2, by + bh / 2, Math.max(bw, bh) * 0.72);
    gg.addColorStop(0, 'rgba(255,240,226,.08)'); gg.addColorStop(1, 'rgba(18,10,6,.26)'); x.fillStyle = gg; x.fillRect(bx - 5, by - 5, bw + 10, bh + 10);
    for (let k = 0; k < 7; k++) lekeC(x, bx + rr() * bw, by + rr() * bh, 10 + rr() * 45, rr() < 0.65 ? 'rgba(30,18,12,.22)' : 'rgba(255,238,222,.09)');
    for (const [cx, cy] of [[bx, by], [bx + bw, by], [bx, by + bh], [bx + bw, by + bh]]) if (rr() < 0.5) { x.fillStyle = '#1f1713'; x.beginPath(); x.ellipse(cx, cy, 4 + rr() * 10, 3 + rr() * 8, rr() * 3, 0, PI * 2); x.fill(); }
    for (let k = 0; k < 130; k++) { x.fillStyle = rr() < 0.55 ? 'rgba(30,20,16,.18)' : 'rgba(255,240,226,.1)'; const s = 1 + rr() * 2.2; x.fillRect(bx + rr() * bw, by + rr() * bh, s, s); }
    for (let k = 0; k < 5; k++) { x.fillStyle = 'rgba(25,16,12,.4)'; x.beginPath(); x.ellipse(bx + rr() * bw, by + rr() * bh, 1.5 + rr() * 3, 1.2 + rr() * 2.5, 0, 0, PI * 2); x.fill(); }
    x.fillStyle = 'rgba(255,236,216,.06)'; x.fillRect(bx, by, bw, 2); x.fillRect(bx, by, 2, bh);
    x.fillStyle = 'rgba(20,12,8,.24)'; x.fillRect(bx, by + bh - 3, bw, 3); x.fillRect(bx + bw - 3, by, 3, bh);
    const cat = (w1, a1) => { // kenardan kenara çatlak
      let cx = bx + rr() * bw, cy = by, dx = (rr() - 0.5) * 0.6; const st = 7;
      x.strokeStyle = `rgba(22,14,10,${a1})`; x.lineWidth = w1; x.beginPath(); x.moveTo(cx, cy);
      for (let k = 0; k < st; k++) { cx += dx * bh / st + (rr() - 0.5) * 12; cy += bh / st; x.lineTo(cx, cy); } x.stroke();
    };
    if (rr() < 0.45) cat(1.3, 0.6);
    if (rr() < 0.2) cat(2.6, 0.85);
    if (rr() < 0.15) cat(1.1, 0.5);
    x.restore();
  }
  // Toprak: kızıl-kahve, çok katlı gürültü, çakıl taneleri (3 m karo, dikişsiz)
  let _top = null;
  function topraDoku() {
    if (_top) return _top;
    const N = 512, c = tuval(N, N), x = c.getContext('2d'), r = rng(19), n1 = pnoise(3, 5), n2 = pnoise(4, 13), n3 = pnoise(5, 37), n4 = pnoise(6, 9);
    const d = x.createImageData(N, N);
    for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
      const u = px / N, v = py / N, f = 0.74 + n1(u, v) * 0.24 + n2(u, v) * 0.16 + n3(u, v) * 0.1 + (r() - 0.5) * 0.1, k = n4(u, v), i = (py * N + px) * 4;
      d.data[i] = (90 + k * 12) * f; d.data[i + 1] = (68 + k * 3) * f; d.data[i + 2] = (56 - k * 3) * f; d.data[i + 3] = 255;
    }
    x.putImageData(d, 0, 0);
    for (let k = 0; k < 560; k++) { // çakıllar (kenarda sarar)
      const px = r() * N, py = r() * N, s = 0.9 + Math.pow(r(), 2.6) * 4.5, a = r() * 3, L = 22 + r() * 22, sat = 5 + r() * 10, hue = 15 + r() * 20;
      for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) {
        const X = px + ox, Y = py + oy; if (X < -10 || X > N + 10 || Y < -10 || Y > N + 10) continue;
        x.fillStyle = 'rgba(20,12,8,.45)'; x.beginPath(); x.ellipse(X + 1, Y + 1.2, s, s * 0.75, a, 0, PI * 2); x.fill();
        x.fillStyle = `hsl(${hue},${sat}%,${L}%)`; x.beginPath(); x.ellipse(X, Y, s, s * 0.75, a, 0, PI * 2); x.fill();
        x.fillStyle = 'rgba(255,240,226,.14)'; x.beginPath(); x.ellipse(X - s * 0.3, Y - s * 0.3, s * 0.4, s * 0.3, a, 0, PI * 2); x.fill();
      }
    }
    _top = doku(c); return _top;
  }
  // Genel yüzey gürültüsü (demir, ahşap, kumaş için; 2 m karo)
  let _gur = null;
  function gurDoku() {
    if (_gur) return _gur;
    const N = 256, c = tuval(N, N), x = c.getContext('2d'), r = rng(31);
    x.fillStyle = '#e6e6e6'; x.fillRect(0, 0, N, N);
    for (let k = 0; k < 60; k++) {
      const gx = r() * N, gy = r() * N, gr = 8 + r() * 30, cc = r() < 0.5 ? 'rgba(110,110,110,.2)' : 'rgba(255,255,255,.22)';
      for (const ox of [0, -N, N]) for (const oy of [0, -N, N]) lekeC(x, gx + ox, gy + oy, gr, cc);
    }
    for (let k = 0; k < 1800; k++) { x.fillStyle = r() < 0.5 ? 'rgba(70,70,70,.15)' : 'rgba(255,255,255,.2)'; x.fillRect(r() * N, r() * N, 1 + r() * 2, 1 + r() * 2); }
    _gur = doku(c, 0.5, 0.5); return _gur;
  }

  // ---------- yerleşim planı (zemin dokusu ile süsler aynı yerleri kullanır) ----------
  const CATLAK = [ // magma çatlakları: [x, z, yön (rad), uzunluk]
    [-5, 1.9, 1.35, 9], [-3.3, -1.3, -0.55, 8], [-6.7, -1.1, -2.5, 7], [-3.6, 1.2, 0.5, 5],
    [7, -4, 0.45, 12], [21, 4.5, 2.7, 7], [33, 6, -2.1, 9], [34, -5.5, 2.4, 7],
    [-28, -14, -0.75, 8], [-16, 22, 0.25, 7], [26, -24, 0.95, 6], [-31, 20, -1.25, 6], [10, 22, -0.4, 6], [-20, -24, 2.9, 6],
  ];
  let _plan = null;
  function plan(m) {
    if (_plan && _plan.m === m) return _plan;
    const aw = hesapAw(m), r = rng(123);
    const dolu = (x, z, e) => Math.abs(x) > 39.6 - e || Math.abs(z) > 29.6 - e || aw.some((w) => Math.abs(x - w[0]) < w[2] / 2 + e && Math.abs(z - w[1]) < w[3] / 2 + e);
    const catlak = [];
    const yuru = (x, z, a, L, dal) => {
      const pts = [[x, z]]; let s = 0;
      while (s < L) {
        a += (r() - 0.5) * 0.95; const st = 0.4 + r() * 0.5, nx = x + Math.cos(a) * st, nz = z + Math.sin(a) * st;
        if (dolu(nx, nz, 0.3)) break;
        x = nx; z = nz; pts.push([x, z]); s += st;
        if (dal > 0 && r() < 0.13) yuru(x, z, a + (r() < 0.5 ? 1 : -1) * (0.6 + r() * 0.7), L * 0.32 * (0.5 + r()), dal - 1);
      }
      if (pts.length > 1) catlak.push({ pts, k: dal });
    };
    for (const c of CATLAK) yuru(c[0], c[1], c[2], c[3], 2);
    // iç yüzler (sur): z=-30 (n +z), z=30 (n -z), x=-40 (n +x), x=40 (n -x)
    const yuz = [new Yuz(0, -30, 0, 1, 80), new Yuz(0, 30, 0, -1, 80), new Yuz(-40, 0, 1, 0, 60), new Yuz(40, 0, -1, 0, 60)];
    const mesale = [];
    yuz.forEach((f, si) => {
      const n = Math.floor((f.L / 2 - 3) / 6);
      for (let k = -n; k <= n; k++) if (k && k % 2 === 0) mesale.push({ si, u: k * 6, p: f.p(k * 6, 0, 0.45) });
    });
    const tip = []; // iç blok türleri
    for (let k = 4; k < aw.length; k++) {
      const w = aw[k], o = m.w[k - 4] || w, W = w[2], D = w[3], H0 = o[4];
      tip[k] = W === 3 && D === 3 && H0 >= 6.5 ? 'monolit' : W === 3 && D === 3 && H0 >= 5 ? 'sutun' : W === 3 && D === 3 ? 'run'
        : W >= 4 && D >= 4 && H0 <= 4.2 ? 'sunak' : W >= 4 && D >= 4 ? 'heykel' : 'genel';
    }
    _plan = { m, aw, catlak, yuz, mesale, tip };
    return _plan;
  }

  // ---------- zemin büyük ölçek haritaları (1 piksel ≈ 8 cm, dünya metresiyle çizilir) ----------
  // renk: 128 gri = renk değişmez · maske: R toprak, G magma ışığı, B ateş ışığı havuzu
  let _mak = null;
  function makro(m) {
    if (_mak) return _mak;
    const P = plan(m), W = 1024, H = 768, r = rng(41);
    const yeni = (fill) => { const c = tuval(W, H), x = c.getContext('2d'); x.fillStyle = fill; x.fillRect(0, 0, W, H); x.setTransform(W / 81, 0, 0, H / 61, 40.5 * W / 81, 30.5 * H / 61); return [c, x]; };
    const yol = (x, pts) => { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); x.stroke(); };
    x0: {
      // ---- renk ----
      var [c1, x] = yeni('rgb(128,128,128)');
      for (let i = 0; i < 120; i++) lekeC(x, -42 + r() * 84, -32 + r() * 64, 2 + r() * 8, r() < 0.45 ? 'rgba(156,146,138,.4)' : 'rgba(92,82,80,.45)');
      for (let i = 0; i < 260; i++) lekeC(x, -41 + r() * 82, -31 + r() * 62, 0.4 + r() * 1.4, 'rgba(70,56,52,.35)');
      for (let i = 0; i < 30; i++) lekeC(x, -42 + r() * 84, -32 + r() * 64, 3 + r() * 6, 'rgba(150,118,104,.25)');
      // tören çemberi (ortada, oyulmuş oluklar) · altıgen dizilen taş sütunların göbeği
      lekeC(x, 0, 0, 9.5, 'rgba(152,148,144,.35)');
      x.lineCap = 'round'; x.strokeStyle = 'rgba(42,30,26,.62)';
      for (const [R, lw] of [[8.0, 0.14], [8.75, 0.14], [2.3, 0.12], [2.75, 0.08]]) { x.lineWidth = lw; x.beginPath(); x.arc(0, 0, R, 0, PI * 2); x.stroke(); }
      x.lineWidth = 0.1;
      for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2 + PI / 6; x.beginPath(); x.moveTo(Math.cos(a) * 2.75, Math.sin(a) * 2.75); x.lineTo(Math.cos(a) * 8.0, Math.sin(a) * 8.0); x.stroke(); }
      for (let k = 0; k < 48; k++) { // çember arasında işaretler
        const a = k / 48 * PI * 2, c = Math.cos(a), s = Math.sin(a); x.lineWidth = 0.07; x.beginPath();
        if (k % 4 === 0) { x.moveTo(c * 8.12, s * 8.12); x.lineTo(c * 8.62, s * 8.62); } else { x.moveTo(c * 8.3, s * 8.3); x.lineTo(c * 8.45, s * 8.45); }
        x.stroke();
      }
      // doğuş çemberleri
      for (const sx of [-37, 37]) { x.lineWidth = 0.1; x.beginPath(); x.arc(sx, 0, 2.2, 0, PI * 2); x.stroke(); x.beginPath(); x.arc(sx, 0, 1.5, 0, PI * 2); x.stroke(); }
      // çatlakların çevresi isli/koyu
      for (const c of P.catlak) { x.strokeStyle = 'rgba(40,18,10,.22)'; x.lineWidth = 0.9; yol(x, c.pts); x.strokeStyle = 'rgba(30,12,6,.55)'; x.lineWidth = 0.26; yol(x, c.pts); }
      // yanık izleri, duvar dibi kiri
      for (let i = 0; i < 9; i++) { const X = -36 + r() * 72, Z = -26 + r() * 52; lekeC(x, X, Z, 1.6 + r() * 1.4, 'rgba(40,30,28,.45)'); }
      for (const f of P.yuz) for (let u = -f.L / 2; u <= f.L / 2; u += 1.5) { const p = f.p(u, 0, 0.6); lekeC(x, p[0], p[2], 2.2, 'rgba(70,58,54,.12)'); }
      for (let i = 0; i < 1100; i++) { const X = -40 + r() * 80, Z = -30 + r() * 60, s = 0.05 + r() * 0.12; x.fillStyle = 'rgba(60,48,44,.5)'; x.fillRect(X, Z, s, s * 0.8); x.fillStyle = 'rgba(220,210,200,.35)'; x.fillRect(X, Z, s * 0.5, s * 0.4); }
      x.setTransform(1, 0, 0, 1, 0, 0);
    }
    // ---- maske kanalları (ayrı tuvallerde beyaz çizilir, sonra birleştirilir) ----
    const [c2, xe] = yeni('#000'), [c3, xm] = yeni('#000'), [c4, xw] = yeni('#000');
    // toprak: duvar dipleri, tepeler, plakası sökülmüş yamalar
    for (const f of P.yuz) for (let u = -f.L / 2 - 1; u <= f.L / 2 + 1; u += 0.7 + r() * 1.2) { const p = f.p(u, 0, 0.1 + r() * 0.8); lekeC(xe, p[0], p[2], 0.5 + r() * 1.3, 'rgba(255,255,255,.85)'); }
    for (const q of m.h) {
      xe.fillStyle = '#fff'; xe.beginPath(); xe.arc(q[0], q[1], q[2] * 0.82, 0, PI * 2); xe.fill(); lekeC(xe, q[0], q[1], q[2] * 1.08, 'rgba(255,255,255,.8)');
      for (let i = 0; i < 16; i++) { const a = r() * PI * 2, d = q[2] * (0.8 + r() * 0.45); lekeC(xe, q[0] + Math.cos(a) * d, q[1] + Math.sin(a) * d, 1 + r() * 2, 'rgba(255,255,255,.85)'); }
    }
    for (let i = 0; i < 70; i++) lekeC(xe, -40 + r() * 80, -30 + r() * 60, 2 + r() * 6, 'rgba(255,255,255,.3)');
    for (let i = 0; i < 64; i++) {
      const X = -38 + r() * 76, Z = -28 + r() * 56; if (Math.hypot(X, Z) < 9.5) continue;
      const k = 2 + Math.floor(r() * 4), R = 0.35 + r() * 0.9;
      for (let j = 0; j < k; j++) lekeC(xe, X + (r() - 0.5) * R * 2, Z + (r() - 0.5) * R * 2, R * (0.6 + r() * 0.6), 'rgba(255,255,255,.9)');
    }
    // magma: çatlak boyunca hâle (keskin çekirdek ayrıca ışıklı şerit olarak çizilir)
    xm.lineCap = xm.lineJoin = 'round';
    for (const c of P.catlak) for (const [lw, a] of [[1.6, 0.1], [0.95, 0.14], [0.5, 0.22], [0.22, 0.4]]) { xm.strokeStyle = `rgba(255,255,255,${a * (c.k === 2 ? 1 : 0.75)})`; xm.lineWidth = lw; yol(xm, c.pts); }
    // ateş ışığı havuzları: meşale dipleri, sunaklar, açık kapı
    for (const t of P.mesale) lekeC(xw, t.p[0], t.p[2], 3.4, 'rgba(255,255,255,.55)');
    P.aw.forEach((w, k) => {
      if (P.tip[k] === 'sunak') lekeC(xw, w[0], w[1], 8.5, 'rgba(255,255,255,.75)');
      else if (P.tip[k] === 'run') lekeC(xw, w[0], w[1], 5.5, 'rgba(255,255,255,.55)');
    });
    lekeC(xw, 38.5, 0, 4.2, 'rgba(255,255,255,.7)');
    const a1 = xe.getImageData(0, 0, W, H).data, a2 = xm.getImageData(0, 0, W, H).data, a3 = xw.getImageData(0, 0, W, H).data;
    const c5 = tuval(W, H), x5 = c5.getContext('2d'), d5 = x5.createImageData(W, H);
    for (let i = 0; i < a1.length; i += 4) { d5.data[i] = a1[i]; d5.data[i + 1] = a2[i]; d5.data[i + 2] = a3[i]; d5.data[i + 3] = 255; }
    x5.putImageData(d5, 0, 0);
    const t1 = new T.CanvasTexture(c1), t2 = new T.CanvasTexture(c5); t1.anisotropy = t2.anisotropy = 4;
    _mak = { renk: t1, maske: t2 };
    return _mak;
  }

  // ---------- malzemeler (önbellekte) ----------
  const MT = {};
  function mat(k) {
    if (MT[k]) return MT[k];
    const S = (o) => new T.MeshStandardMaterial(o);
    if (k === 'tas') MT[k] = S({ map: tasDoku(), vertexColors: true, roughness: 0.9 });
    else if (k === 'sus') MT[k] = S({ map: gurDoku(), vertexColors: true, roughness: 0.72, metalness: 0.15 });
    else if (k === 'isik') MT[k] = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    else if (k === 'diszemin') { const t = topraDoku().clone(); t.needsUpdate = true; t.repeat.set(320 / 3, 280 / 3); MT[k] = S({ map: t, color: 0x6a5c58, roughness: 1 }); }
    else if (k === 'ates') {
      MT[k] = new T.ShaderMaterial({
        uniforms: { uT: UT, uFN: { value: FN }, uFF: { value: FF } },
        transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false,
        vertexShader: [
          'uniform float uT, uFN, uFF; attribute vec2 ofs; attribute vec4 prm; varying vec2 vO; varying float vK, vS, vF;',
          'void main(){',
          '  vO = ofs; vK = prm.w; vS = prm.z; vec4 mv;',
          '  if (prm.w < 0.5) {', // alev: dikey eksen etrafında kameraya döner, tabanı sabit
          '    vec3 c = position; vec2 h = normalize(cameraPosition.xz - c.xz + vec2(1e-4, 0.0)); vec3 rt = vec3(h.y, 0.0, -h.x);',
          '    float sw = 1.0 + 0.13 * sin(uT * 9.0 + prm.z * 30.0) * sin(uT * 5.3 + prm.z * 7.0);',
          '    mv = modelViewMatrix * vec4(c + rt * ofs.x * prm.x + vec3(0.0, (ofs.y * 0.5 + 0.5) * prm.y * sw, 0.0), 1.0);',
          '  } else { mv = modelViewMatrix * vec4(position, 1.0); mv.xy += ofs * prm.x; }',
          '  vF = 1.0 - smoothstep(uFN, uFF, -mv.z);',
          '  gl_Position = projectionMatrix * mv;',
          '}',
        ].join('\n'),
        fragmentShader: [
          'uniform float uT; varying vec2 vO; varying float vK, vS, vF;',
          'float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
          'float n1(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
          '  return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0, 1.0)), f.x), f.y); }',
          'void main(){',
          '  vec3 col;',
          '  if (vK < 0.5) {',
          '    float y = vO.y * 0.5 + 0.5, x = vO.x, t = uT * 2.3 + vS * 17.0;',
          '    float n = n1(vec2(x * 2.4 + vS * 5.0, y * 3.4 - t * 1.9)) * 0.62 + n1(vec2(x * 5.2 - vS, y * 7.5 - t * 3.3)) * 0.38;',
          '    float xs = x + (n - 0.5) * 0.55 * y;',
          '    float wid = (1.0 - y) * 0.82 * smoothstep(-0.05, 0.28, y) + 0.05;',
          '    float d = abs(xs) / wid;',
          '    float a = (1.0 - smoothstep(0.5, 1.0, d + (n - 0.5) * 0.6 * y + y * y * 0.55)) * smoothstep(0.0, 0.08, y);',
          '    float core = 1.0 - smoothstep(0.0, 0.62, d * 0.8 + y * 0.95);',
          '    col = (mix(vec3(0.92, 0.26, 0.04), vec3(1.0, 0.7, 0.26), core) + vec3(0.3, 0.26, 0.14) * core * core) * a * 1.15;',
          '  } else {',
          '    float r = length(vO), fl = 0.86 + 0.14 * sin(uT * 7.0 + vS * 40.0) * sin(uT * 3.3 + vS * 11.0);',
          '    col = vec3(1.0, 0.46, 0.15) * exp(-r * r * 4.5) * (1.0 - smoothstep(0.8, 1.0, r)) * 0.3 * fl;',
          '  }',
          '  gl_FragColor = vec4(col * vF, 1.0);',
          '}',
        ].join('\n'),
      });
    } else if (k === 'kor') {
      MT[k] = new T.ShaderMaterial({
        uniforms: { uT: UT, uFN: { value: FN }, uFF: { value: FF } },
        transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
        vertexShader: [
          'uniform float uT, uFN, uFF; attribute vec4 prm; varying float vA;',
          'void main(){',
          '  float life = fract(uT * prm.y + prm.z);',
          '  vec3 p = position + vec3(sin(uT * 1.7 + prm.z * 40.0) * 0.45 * life, life * prm.x, cos(uT * 1.3 + prm.z * 23.0) * 0.45 * life);',
          '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
          '  vA = smoothstep(0.0, 0.12, life) * (1.0 - smoothstep(0.5, 1.0, life)) * (1.0 - smoothstep(uFN, uFF, -mv.z)) * (0.6 + 0.4 * sin(uT * 13.0 + prm.z * 70.0));',
          '  gl_PointSize = clamp(prm.w * 320.0 / -mv.z, 1.0, 9.0);',
          '  gl_Position = projectionMatrix * mv;',
          '}',
        ].join('\n'),
        fragmentShader: [
          'varying float vA;',
          'void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; float a = 1.0 - d * 2.0;',
          '  gl_FragColor = vec4(vec3(1.0, 0.55, 0.18) * a * a * vA * 1.7, 1.0); }',
        ].join('\n'),
      });
    }
    return MT[k];
  }

  // ---------- zemin: döşeme + toprak karışımı, büyük ölçek renk, magma ve ateş ışığı (ışınım), duvar dibi gölgesi ----------
  const ZU = { tMak: { value: null }, tMsk: { value: null }, tTop: { value: null }, uT: UT, uB: { value: [] }, uN: { value: 0 } };
  for (let i = 0; i < 24; i++) ZU.uB.value.push(new T.Vector4(0, 0, 0, 0));
  function floor(m) {
    if (MT.zemin) return MT.zemin;
    const t = dosemeDoku().clone(); t.needsUpdate = true; t.repeat.set(81 / 4, 61 / 4);
    const mk = makro(m);
    ZU.tMak.value = mk.renk; ZU.tMsk.value = mk.maske; ZU.tTop.value = topraDoku();
    const mt = new T.MeshStandardMaterial({ map: t, roughness: 0.94, metalness: 0, emissive: 0x000000 });
    mt.onBeforeCompile = (sh) => {
      for (const k in ZU) sh.uniforms[k] = ZU[k];
      sh.vertexShader = 'varying vec2 vUvM;\nvarying vec3 vWp;\n' + sh.vertexShader
        .replace('#include <uv_vertex>', '#include <uv_vertex>\n vUvM = uv;')
        .replace('#include <project_vertex>', '#include <project_vertex>\n vWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'uniform sampler2D tMak, tMsk, tTop;\nuniform float uT;\nuniform vec4 uB[24];\nuniform int uN;\nvarying vec2 vUvM;\nvarying vec3 vWp;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', [
          ' vec4 sl = texture2D(map, vUv);',
          ' vec3 ea = texture2D(tTop, vUvM * vec2(27.0, 20.3333)).rgb;',
          ' vec4 ms = texture2D(tMsk, vUvM);',
          ' float nb = texture2D(tTop, vUvM * vec2(6.1, 4.6)).g + texture2D(tTop, vUvM * vec2(17.3, 13.1)).r - 0.62;',
          ' float e = smoothstep(0.44, 0.58, ms.r + nb * 1.1);',
          ' vec3 base = mix(mix(sl.rgb, ea, smoothstep(0.08, 0.44, ms.r) * 0.45), ea, e) * (1.0 - 0.9 * e * (1.0 - e));',
          ' diffuseColor.rgb *= base * texture2D(tMak, vUvM).rgb * 2.0;',
          ' float ao = 1.0;',
          ' for (int i = 0; i < 24; i++) { if (i >= uN) break; vec4 b = uB[i]; vec2 q = abs(vWp.xz - b.xy) - b.zw;',
          '   float d = length(max(q, 0.0)); ao *= mix(0.55, 1.0, smoothstep(0.0, 1.4, d)); }',
          ' diffuseColor.rgb *= ao;',
        ].join('\n'))
        .replace('#include <emissivemap_fragment>', [
          '#include <emissivemap_fragment>',
          ' float mg = ms.g, pl = 0.82 + 0.18 * sin(uT * 1.6 + vWp.x * 0.45 + vWp.z * 0.3);',
          ' totalEmissiveRadiance += mix(vec3(0.5, 0.05, 0.0), vec3(1.0, 0.5, 0.12), smoothstep(0.25, 0.9, mg)) * mg * 1.1 * pl;',
          ' totalEmissiveRadiance += vec3(0.55, 0.25, 0.08) * ms.b * ms.b * 0.32 * (0.93 + 0.07 * sin(uT * 6.0 + vWp.x));',
        ].join('\n'));
    };
    MT.zemin = mt;
    return mt;
  }

  // ---------- atmosfer: alacakaranlık gökyüzü (kubbe kameraya bağlı), sis, ışıklar ----------
  let _gok = null;
  function gokMesh() {
    if (!_gok) {
      _gok = {
        g: new T.SphereGeometry(96, 40, 20),
        m: new T.ShaderMaterial({
          side: T.BackSide, depthWrite: false, fog: false,
          uniforms: {
            cS: { value: new T.Color(SIS) }, cP: { value: new T.Color(0x7a3462) }, cO: { value: new T.Color(0xc4524e) },
            cM: { value: new T.Color(0x3a1f58) }, cZ: { value: new T.Color(0x110a24) },
            sD: { value: new T.Vector3(8, -0.4, 5).normalize() }, mD: { value: new T.Vector3(-0.72, 0.52, -0.46).normalize() },
          },
          vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          fragmentShader: [
            'uniform vec3 cS, cP, cO, cM, cZ, sD, mD; varying vec3 vD;',
            'float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
            'float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }',
            'float n1(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
            '  return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0, 1.0)), f.x), f.y); }',
            'void main(){',
            '  vec3 d = normalize(vD); float y = d.y;',
            '  vec2 hz = normalize(d.xz + vec2(1e-5)); float sg = pow(max(dot(hz, normalize(sD.xz)) * 0.5 + 0.5, 0.0), 3.6);',
            '  vec3 c = mix(cS, mix(cP, cO, sg), smoothstep(0.08, 0.22, y));',  // alt bant sis rengi (uzak düzlem görünmez)
            '  c = mix(c, cM, smoothstep(0.24 + 0.14 * sg, 0.58 + 0.1 * sg, y));',
            '  c = mix(c, cZ, smoothstep(0.58, 1.0, y));',
            '  float s = max(dot(d, sD), 0.0);',
            '  c += vec3(1.0, 0.5, 0.28) * pow(s, 10.0) * 0.26 * smoothstep(0.06, 0.2, y);',
            '  if (y > 0.06) {', // alttan aydınlanmış bulut şeritleri
            '    vec2 p = d.xz / (y + 0.16); p = vec2(p.x * 0.8 + p.y * 0.5, p.y * 2.2 - p.x * 0.7);',
            '    float n = n1(p * 1.3 + 3.0) * 0.55 + n1(p * 3.1 + 9.0) * 0.3 + n1(p * 7.7 + 1.0) * 0.15;',
            '    float cl = smoothstep(0.5, 0.8, n) * smoothstep(0.12, 0.24, y) * (1.0 - smoothstep(0.45, 0.82, y));',
            '    vec3 cc = mix(vec3(0.25, 0.12, 0.28), vec3(0.92, 0.44, 0.4), sg * 0.8 + 0.08);',
            '    c = mix(c, cc, cl * 0.62);',
            '  }',
            '  if (y > 0.28) { vec3 q = d * 150.0, i = floor(q); float h = h3(i);', // yıldızlar
            '    c += vec3(0.92, 0.9, 1.0) * step(0.9965, h) * (1.0 - smoothstep(0.05, 0.3, length(fract(q) - 0.5))) * smoothstep(0.28, 0.6, y) * (0.45 + 0.55 * h3(i + 7.0)); }',
            '  float mm = dot(d, mD);', // hilal ay
            '  c += vec3(0.26, 0.2, 0.32) * pow(max(mm, 0.0), 300.0);',
            '  float disc = smoothstep(0.99935, 0.99955, mm), cut = smoothstep(0.99935, 0.99955, dot(d, normalize(mD + vec3(0.013, 0.008, -0.004))));',
            '  c = mix(c, vec3(1.0, 0.94, 0.86), disc * (1.0 - cut * 0.94));',
            '  gl_FragColor = vec4(c, 1.0);',
            '}',
          ].join('\n'),
        }),
      };
    }
    const o = new T.Mesh(_gok.g, _gok.m);
    o.frustumCulled = false; o.renderOrder = -10;
    o.onBeforeRender = function (r, s, cam) { this.position.copy(cam.position); this.updateMatrixWorld(); };
    return o;
  }
  function atmo(sc, m, dl) {
    sc.background = new T.Color(SIS);
    sc.fog = new T.Fog(SIS, FN, FF);
    sc.children.forEach((o) => { if (o.isHemisphereLight) { o.color.set(0xbca8e8); o.groundColor.set(0x6e4c40); o.intensity = 0.92; } });
    if (dl) { dl.color.set(0xffc49c); dl.intensity = 1.0; dl.shadow.bias = -0.0006; }
    sc.add(gokMesh());
  }

  // ---------- duvarlar: tam olarak box() kutusu (çarpışma ve isabet bu ağla) ----------
  function wall(w, m, kenar) {
    const x = w[0], z = w[1], W = w[2], D = w[3], H = w[4], hy = H / 2;
    const g = new T.BoxGeometry(W, H, D);
    const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, col = [];
    const tp = kenar ? 'kenar' : (plan(m).tip[4 + m.w.findIndex((q) => q[0] === x && q[1] === z)] || 'genel');
    const tn = { kenar: [0.94, 0.88, 0.9], sutun: [1.02, 0.98, 0.95], monolit: [0.9, 0.86, 0.86], run: [0.74, 0.68, 0.7], sunak: [0.97, 0.9, 0.85], heykel: [1.04, 1.0, 0.96], genel: [1, 0.96, 0.93] }[tp];
    const k = { kenar: 3, sutun: 5.6, monolit: 6.5, run: 3.2, sunak: 3.4, heykel: 3.8, genel: 3 }[tp]; // taş blok ölçeği (m)
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i), ax = Math.abs(nor.getX(i)), ay = Math.abs(nor.getY(i));
      if (ay > 0.5) uv.setXY(i, (px + x) / k, (pz + z) / k); else if (ax > 0.5) uv.setXY(i, (pz + z) / k, (py + hy) / k); else uv.setXY(i, (px + x) / k, (py + hy) / k);
      const f = ay > 0.5 && nor.getY(i) > 0 ? 1.05 : py < 0 ? 0.66 : 1.0; col.push(tn[0] * f, tn[1] * f, tn[2] * f);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    const b = new T.Mesh(g, mat('tas')); b.position.set(x, hy, z); b.castShadow = b.receiveShadow = true;
    return b;
  }
  function towers() { return []; } // Taş Arena'da kule yok

  // ---------- iç bloklar ----------
  const tcF = (r) => (c, j) => ton(c, 1 + (r() - 0.5) * (j || 0.08));
  function kaideYap(S, x, z, W, D, r, y0) { // iki basamaklı kaide (yüzeyden 0.15 m taşar)
    const tc = tcF(r), b = y0 || 0;
    S.kutu(x, b / 2 + 0.2, z, W + 0.3, b + 0.4, D + 0.3, tc(0xc6b8ae));
    S.kutu(x, b + 0.5, z, W + 0.16, 0.2, D + 0.16, tc(0xd8ccc2));
    S.kutu(x, b + 0.635, z, W + 0.07, 0.07, D + 0.07, tc(0xe4d8ce));
  }
  function kirikTepe(S, x, z, W, D, H, r, n) { // kırık üst: eğik parçalar + kenar dişleri + taş kırıntısı
    const tc = tcF(r);
    for (let i = 0; i < n; i++) {
      const sx = 0.8 + r() * 0.9, sy = 0.25 + r() * 0.55, sz = 0.7 + r() * 0.9, px = (r() - 0.5) * (W - sx), pz = (r() - 0.5) * (D - sz);
      S.kutu(x + px, H + sy / 2 - 0.06, z + pz, sx, sy, sz, tc(0xd4c8be, 0.12), (r() - 0.5) * 0.14, r() * 0.5, (r() - 0.5) * 0.14);
    }
    for (let i = 0; i < 12; i++) {
      const e = i % 4, t = (r() - 0.5) * 0.85, s = 0.28 + r() * 0.4, h = 0.08 + r() * 0.3;
      const px = e < 2 ? t * W : (e === 2 ? 1 : -1) * (W / 2 - s / 2), pz = e < 2 ? (e === 0 ? 1 : -1) * (D / 2 - s / 2) : t * D;
      S.kutu(x + px, H + h / 2 - 0.02, z + pz, s, h, s, tc(0xcfc3b9, 0.12), 0, r(), 0);
    }
    for (let i = 0; i < 4; i++) { const s = 0.15 + r() * 0.25; S.sekil(GE().kaya, x + (r() - 0.5) * W * 0.8, H + s * 0.25, z + (r() - 0.5) * D * 0.8, s, s * 0.7, s, tc(0xbcb0a6, 0.15), r(), r() * 3, r()); }
  }
  // kırık yivli sütun (3×3, 6 m): yivler, rün kuşağı, kırık tepe
  function sutun(S, G, w, r) {
    const [x, z, W, D, H] = w, tc = tcF(r);
    kaideYap(S, x, z, W, D, r);
    for (const F of yuzler(x, z, W, D)) {
      for (let i = 0; i < 3; i++) glif(G, F, -0.92 + i * 0.92, 2.58, 0.075, 0.38, Math.floor(r() * 9), RUN, 0.055);
    }
    for (const sx of [-1, 1]) for (const s2 of [-1, 1]) S.kutu(x + sx * (W / 2 - 0.1), (0.7 + H - 0.1) / 2, z + s2 * (D / 2 - 0.1), 0.24, H - 0.8 - r() * 0.5, 0.24, tc(0xe2d8ce, 0.04)); // köşe pahları
    S.kutu(x, 2.58, z, W + 0.1, 0.62, D + 0.1, tc(0x8a7a72, 0.05));
    S.kutu(x, 2.23, z, W + 0.15, 0.08, D + 0.15, tc(0xe2d6cc)); S.kutu(x, 2.93, z, W + 0.15, 0.08, D + 0.15, tc(0xe2d6cc));
    for (const y of [1.45, 4.0, 5.2]) if (y < H - 0.5) S.kutu(x, y, z, W + 0.07, 0.07, D + 0.07, tc(0xcabeb4)); // tambur derzleri
    kirikTepe(S, x, z, W, D, H, r, 2 + Math.floor(r() * 2));
  }
  // dikili taş (3×3, 7 m): merkeze bakan yüzde ışıklı güneş kabartması, yan yüzlerde rün sütunu, kırık piramit tepe
  function monolit(S, G, w, r) {
    const [x, z, W, D, H] = w, tc = tcF(r), sz = z > 0 ? -1 : 1;
    kaideYap(S, x, z, W, D, r);
    for (const sx of [-1, 1]) for (const s2 of [-1, 1]) S.kutu(x + sx * (W / 2 - 0.09), (0.7 + H - 0.3) / 2, z + s2 * (D / 2 - 0.09), 0.24, H - 1.0, 0.24, tc(0xe0d4ca, 0.04)); // köşe pahları
    const F = new Yuz(x, z + sz * D / 2, 0, sz, W), yc = 3.7;
    F.kutu(S, 0, yc, 0.02, 2.45, 3.3, 0.04, tc(0x9a8a82));
    for (const [u, y, a, h] of [[0, yc + 1.65, 2.6, 0.14], [0, yc - 1.65, 2.6, 0.14], [-1.24, yc, 0.14, 3.3], [1.24, yc, 0.14, 3.3]]) F.kutu(S, u, y, 0.06, a, h, 0.08, tc(0xeee4da));
    for (let k = 0; k < 18; k++) { const a = k / 18 * PI * 2; F.kutu(G, Math.cos(a) * 0.78, yc + 0.2 + Math.sin(a) * 0.78, 0.055, 0.25, 0.07, 0.03, RUN, a + PI / 2); }
    for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2 + PI / 8; F.kutu(G, Math.cos(a) * 1.0, yc + 0.2 + Math.sin(a) * 1.0, 0.055, 0.3, 0.06, 0.03, RUN, a); }
    for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2; F.kutu(G, Math.cos(a) * 0.32, yc + 0.2 + Math.sin(a) * 0.32, 0.055, 0.14, 0.06, 0.03, RUN, a + PI / 2); }
    F.kutu(G, 0, yc + 0.2, 0.06, 0.16, 0.16, 0.03, RUN, PI / 4);
    for (let i = 0; i < 3; i++) glif(G, F, -0.55 + i * 0.55, yc - 1.15, 0.055, 0.34, Math.floor(r() * 9), RUN, 0.05);
    for (const G2 of [new Yuz(x + W / 2, z, 1, 0, D), new Yuz(x - W / 2, z, -1, 0, D)]) for (let i = 0; i < 5; i++) glif(G, G2, 0, 1.6 + i * 0.62, 0.03, 0.42, Math.floor(r() * 9), RUN, 0.055);
    S.kutu(x, H - 0.14, z, W + 0.2, 0.28, D + 0.2, tc(0xe6dad0));
    S.sekil(GE().kesik, x, H + 0.55, z, (W - 0.12) / 0.7071, 1.1, (D - 0.12) / 0.7071, tc(0xd8ccc2), 0, PI / 4, 0);
    for (let i = 0; i < 3; i++) { const s = 0.2 + r() * 0.25; S.sekil(GE().kaya, x + (r() - 0.5) * 0.8, H + 1.1 + s * 0.15, z + (r() - 0.5) * 0.8, s, s * 0.7, s, tc(0xc8bcb2), r(), r(), r()); }
  }
  // ateş kasesi (sunak tepesi / tribün): kase + kor + alev + hâle + kıvılcım
  function kase(D, G, x, y, z, R, ates, kor, r, kac) {
    D.sekil(GE().kase, x, y, z, R * 2, R * 1.6, R * 2, ton(C.bronz, 0.9 + r() * 0.2));
    D.sekil(GE().cyl8, x, y + R * 0.74, z, R * 2.06, 0.05, R * 2.06, C.demir2);
    G.sekil(GE().kubbe, x, y + R * 0.52, z, R * 1.62, R * 0.36, R * 1.62, KOR);
    ates.push([x, y + R * 0.55, z, R * 0.72, R * 2.3, r(), 0], [x, y + R * 1.1, z, R * 3.6, 0, r(), 1]);
    for (let i = 0; i < kac; i++) kor.push([x + (r() - 0.5) * R, y + R * 0.8, z + (r() - 0.5) * R, R * 2.6 + r() * R * 3, 0.25 + r() * 0.35, r(), 0.035 + r() * 0.03]);
  }
  // büyük sunak (4×4, 4 m): basamaklar, köşe sütunceleri, panolar (batı yüzü ışıklı), kornis, büyük ateş kasesi
  function sunak(S, D, G, w, r, ates, kor) {
    const [x, z, W, Dd, H] = w, tc = tcF(r);
    S.kutu(x, 0.15, z, W + 0.42, 0.3, Dd + 0.42, tc(0xbcaea4));
    S.kutu(x, 0.42, z, W + 0.22, 0.24, Dd + 0.22, tc(0xd0c4ba));
    for (const sx of [-1, 1]) for (const s2 of [-1, 1]) {
      const cx = x + sx * (W / 2 - 0.1), cz = z + s2 * (Dd / 2 - 0.1);
      S.sekil(GE().cyl10, cx, (0.54 + H - 0.45) / 2, cz, 0.5, H - 0.99, 0.5, tc(0xe8dcd2), 0, 0, 0, [0.52, (H - 1) / 3]);
      S.kutu(cx, 0.62, cz, 0.6, 0.16, 0.6, tc(0xd8ccc2)); S.kutu(cx, H - 0.53, cz, 0.6, 0.16, 0.6, tc(0xd8ccc2));
    }
    for (const F of yuzler(x, z, W, Dd)) {
      const yc = 2.2, isik = F.nx < -0.5, Q = isik ? G : S, cc = isik ? RUN : ton(0x3a2c28, 1);
      F.kutu(S, 0, yc, 0.015, 2.5, 2.1, 0.03, tc(0x8e7e76));
      for (const [u, y, a, h] of [[0, yc + 1.1, 2.75, 0.16], [0, yc - 1.1, 2.75, 0.16], [-1.3, yc, 0.16, 2.2], [1.3, yc, 0.16, 2.2]]) F.kutu(S, u, y, 0.05, a, h, 0.1, tc(0xeee2d8));
      for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2; glif(Q, F, Math.cos(a) * 0.66, yc + Math.sin(a) * 0.66, 0.045, 0.28, k + Math.floor(r() * 3), cc, 0.045); }
      glif(Q, F, 0, yc, 0.045, 0.42, 8, cc, 0.06);
    }
    S.kutu(x, H - 0.24, z, W + 0.32, 0.32, Dd + 0.32, tc(0xe4d8ce));
    S.kutu(x, H + 0.07, z, W + 0.06, 0.14, Dd + 0.06, tc(0xd6cac0));
    D.sekil(GE().cyl8, x, H + 0.39, z, 1.2, 0.5, 1.2, C.bronz);
    kase(D, G, x, H + 0.6, z, 1.2, ates, kor, r, 40);
  }
  // rün taşı (3×3, 3.5 m): koyu taş, iki ışıklı rün kuşağı, yüzlerinde magma çatlakları, küçük ateş kasesi
  function runTasi(S, D, G, w, r, ates, kor) {
    const [x, z, W, Dd, H] = w, tc = tcF(r), bant = [1.25, 2.55];
    kaideYap(S, x, z, W, Dd, r);
    for (const yb of bant) {
      S.kutu(x, yb, z, W + 0.08, 0.5, Dd + 0.08, tc(0x4e4240, 0.05));
      for (const F of yuzler(x, z, W, Dd)) for (let i = 0; i < 4; i++) glif(G, F, -1.05 + i * 0.7, yb, 0.065, 0.32, Math.floor(r() * 9), RUN, 0.05);
    }
    for (const F of yuzler(x, z, W, Dd)) for (let c = 0; c < 2; c++) {
      let u = (r() - 0.5) * 2.2, y = 0.72;
      for (let k = 0; k < 14; k++) {
        const u2 = Math.max(-1.4, Math.min(1.4, u + (r() - 0.5) * 0.55)), y2 = y + 0.12 + r() * 0.16;
        if (y2 > H - 0.5) break;
        if (!bant.some((b) => Math.abs((y + y2) / 2 - b) < 0.3)) F.kutu(G, (u + u2) / 2, (y + y2) / 2, 0.012, Math.hypot(u2 - u, y2 - y) + 0.03, 0.045, 0.02, LAV, Math.atan2(y2 - y, u2 - u));
        u = u2; y = y2;
      }
    }
    S.kutu(x, H - 0.16, z, W + 0.26, 0.3, Dd + 0.26, tc(0x6a5c58));
    kase(D, G, x, H + 0.0, z, 0.7, ates, kor, r, 18);
  }
  // heykel kaidesi (4×4, 5 m): panolar, kitabe, kırık dev heykelin ayakları + kalkan ya da mızrak
  function heykel(S, D, G, w, r, m, kind) {
    const [x, z, W, Dd, H] = w, tc = tcF(r);
    let tmax = 0; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) tmax = Math.max(tmax, zemin(x + (i / 4 - 0.5) * W, z + (j / 4 - 0.5) * Dd, m));
    kaideYap(S, x, z, W, Dd, r, tmax);
    for (const F of yuzler(x, z, W, Dd)) {
      const ph = (H - tmax) * 0.48, yc = tmax + 0.75 + (H - tmax - 1.1) / 2;
      F.kutu(S, 0, yc, 0.015, 2.7, ph, 0.03, tc(0x9c8c84));
      for (const [u, y, a, h] of [[0, yc + ph / 2 + 0.08, 3.0, 0.16], [0, yc - ph / 2 - 0.08, 3.0, 0.16], [-1.43, yc, 0.16, ph + 0.32], [1.43, yc, 0.16, ph + 0.32]]) F.kutu(S, u, y, 0.05, a, h, 0.1, tc(0xeee2d8));
      if (F.nx < -0.5) for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) glif(S, F, -1.0 + i * 0.4, yc + 0.45 - row * 0.45, 0.04, 0.26, Math.floor(r() * 9), ton(0x3a2c28, 1), 0.04);
    }
    S.kutu(x, H - 0.3, z, W + 0.34, 0.36, Dd + 0.34, tc(0xe6dad0));
    S.kutu(x, H - 0.05, z, W + 0.12, 0.14, Dd + 0.12, tc(0xd6cac0));
    const MR = 0xfff2e6, y1 = H + 0.32;
    S.kutu(x + 0.1, H + 0.17, z, 3.0, 0.3, 2.9, tc(0xe8dcd2));
    for (const s of [-1, 1]) {
      const lz = z + s * 0.72, lh = s > 0 ? 1.9 : 1.3;
      S.kutu(x - 0.25, y1 + 0.22, lz, 1.5, 0.44, 0.72, tc(MR, 0.04));
      S.kutu(x - 1.04, y1 + 0.15, lz, 0.3, 0.3, 0.68, tc(MR, 0.04));
      S.sekil(GE().govde, x + 0.15, y1 + 0.42 + lh / 2, lz, 0.9, lh, 0.9, tc(MR, 0.04), PI, 0, 0);
      S.sekil(GE().cyl10, x + 0.15, y1 + 0.62, lz, 0.97, 0.07, 0.97, tc(0x9a7a60));
      for (let i = 0; i < 4; i++) S.kutu(x + 0.15 + (r() - 0.5) * 0.5, y1 + 0.42 + lh + 0.04, lz + (r() - 0.5) * 0.5, 0.22 + r() * 0.2, 0.08 + r() * 0.15, 0.22 + r() * 0.2, tc(MR, 0.06), 0, r(), 0);
    }
    if (kind) { // bacağa dayalı kalkan
      S.sekil(GE().cyl10, x + 0.05, y1 + 0.88, z - 1.22, 1.75, 0.16, 1.75, tc(0xd8ccc2), PI / 2 - 0.22, 0, 0);
      S.sekil(GE().kubbe, x + 0.05, y1 + 0.86, z - 1.32, 0.45, 0.3, 0.45, tc(0xe6dad0), -PI / 2 - 0.22, 0, 0);
    } else { // kırık mızrak
      S.kutu(x + 0.3, y1 + 0.07, z + 0.05, 2.6, 0.13, 0.13, tc(0xa89080), 0, 0.55, 0);
      S.sekil(GE().pir, x - 0.82, y1 + 0.07, z + 0.73, 0.22, 0.5, 0.1, tc(0xb0a49a), 0, 0.55, PI / 2);
    }
  }
  function genel(S, w, r) { const [x, z, W, D, H] = w, tc = tcF(r); kaideYap(S, x, z, W, D, r); S.kutu(x, H - 0.16, z, W + 0.24, 0.3, D + 0.24, tc(0xe0d4ca)); }

  // ---------- sur (iç yüz): kaide şeridi, kornis, yıkık korkuluk, pilastrlar, meşaleler, sancaklar, kapı ----------
  function mesale(D, f, u, y, o0, ates, kor, r) {
    f.kutu(D, u, y - 0.1, o0 + 0.02, 0.2, 0.46, 0.04, C.demir);
    f.kutu(D, u, y - 0.22, o0 + 0.17, 0.06, 0.06, 0.3, C.demir); f.kutu(D, u, y, o0 + 0.17, 0.06, 0.06, 0.3, C.demir);
    f.kutu(D, u, y - 0.1, o0 + 0.32, 0.05, 0.3, 0.05, C.demir);
    f.sekil(D, GE().koni8, u, y + 0.13, o0 + 0.33, 0.3, 0.28, 0.3, C.demir2, PI);
    const p = f.p(u, y + 0.27, o0 + 0.33);
    ates.push([p[0], p[1], p[2], 0.17, 0.62, r(), 0], [p[0], p[1] + 0.3, p[2], 1.3, 0, r(), 1]);
    for (let i = 0; i < 3; i++) kor.push([p[0], p[1] + 0.2, p[2], 1.2 + r(), 0.4 + r() * 0.4, r(), 0.03]);
  }
  function sancak(D, f, u, r) {
    if (Math.abs(u) < 3.5 || Math.abs(u) > f.L / 2 - 1.2) return;
    const top = 3.58, w2 = 1.1, h = 1.7 + r() * 0.5, cc = r() < 0.7 ? C.kumas : C.kumas2, eg = (r() - 0.5) * 0.05;
    f.kutu(D, u, top + 0.03, 0.08, w2 + 0.26, 0.06, 0.06, C.demir);
    f.kutu(D, u, top - h / 2, 0.04, w2, h, 0.025, cc, eg);
    f.kutu(D, u, top - 0.24, 0.055, w2, 0.09, 0.02, C.sirma, eg);
    f.kutu(D, u, top - h + 0.3, 0.055, w2, 0.07, 0.02, C.sirma, eg);
    f.kutu(D, u, top - h * 0.48, 0.056, 0.44, 0.44, 0.02, C.sirma, PI / 4);
    f.kutu(D, u, top - h * 0.48, 0.062, 0.25, 0.25, 0.02, cc, PI / 4);
    for (let i = 0; i < 4; i++) { const l = 0.08 + r() * 0.45; f.kutu(D, u - w2 / 2 + w2 / 8 + i * w2 / 4, top - h - l / 2 + 0.01, 0.04, w2 / 4 - 0.025, l, 0.025, cc); }
  }
  function kapi(S, D, G, f, acik, ates, kor, r) {
    const tc = tcF(r), ao = 1.3, ys = 1.8;
    f.sekil(D, GE().acik, 0, 0, 0.012, 1, 1, 1, C.kara);
    for (const s of [-1, 1]) { f.kutu(S, s * (ao + 0.32), ys / 2, 0.1, 0.64, ys, 0.2, tc(0xe0d4ca)); f.kutu(S, s * (ao + 0.32), ys + 0.06, 0.13, 0.76, 0.14, 0.26, tc(0xeee2d8)); }
    for (let k = 0; k < 9; k++) {
      const th = PI * (k + 0.5) / 9, rr = ao + 0.31, key = k === 4;
      f.kutu(S, Math.cos(th) * rr, ys + Math.sin(th) * rr + (key ? 0.06 : 0), 0.1, key ? 0.58 : 0.52, key ? 0.74 : 0.6, 0.2, tc(key ? 0xf2e6dc : 0xe2d6cc, 0.06), th - PI / 2);
    }
    const bot = acik ? 2.3 : 0; // açık kapıda ızgara yukarı çekilmiş
    for (let u = -ao + 0.16; u <= ao - 0.15; u += 0.26) {
      const top = ys + Math.sqrt(Math.max(0, ao * ao - u * u)) - 0.04;
      if (top - bot > 0.1) f.kutu(D, u, (top + bot) / 2, 0.05, 0.06, top - bot, 0.06, C.demir);
      if (acik && top - bot > 0.1) f.sekil(D, GE().pir, u, bot - 0.08, 0.05, 0.09, 0.18, 0.09, C.demir, PI);
    }
    for (const y of acik ? [2.45, 2.85] : [0.5, 1.15, 1.8, 2.45]) {
      const hw = y < ys ? ao : Math.sqrt(Math.max(0, ao * ao - (y - ys) * (y - ys)));
      f.kutu(D, 0, y, 0.06, 2 * hw - 0.06, 0.07, 0.05, C.demir);
    }
    if (acik) { // golem kapısı: içerisi kor ışığında
      const alt = new T.Color(0.95, 0.36, 0.09), ust = new T.Color(0.16, 0.045, 0.025);
      G.dortgen([f.p(-ao, 0, 0.022), f.p(ao, 0, 0.022), f.p(ao, ys, 0.022), f.p(-ao, ys, 0.022)], [alt, alt, ust, ust]);
      const p = f.p(0, 1.0, 0.6);
      ates.push([p[0], p[1], p[2], 3.0, 0, r(), 1]);
      for (let i = 0; i < 10; i++) { const q = f.p((r() - 0.5) * 2.4, 0.15, 0.3 + r() * 0.6); kor.push([q[0], q[1], q[2], 2 + r() * 2.5, 0.18 + r() * 0.2, r(), 0.04]); }
    }
  }
  function sur(S, D, G, f, si, r, ates, kor) {
    const tc = tcF(r), L = f.L;
    f.kutu(S, 0, 0.26, 0.07, L, 0.52, 0.14, tc(0xb4a69c));
    f.kutu(S, 0, 3.74, 0.09, L, 0.2, 0.18, tc(0xd8ccc2));
    f.kutu(S, 0, 3.95, 0.15, L, 0.14, 0.3, tc(0xe4d8ce));
    const bab = []; // korkuluk babaları (yer yer yıkık) + küpeşte
    for (let u = -L / 2 - 0.25; u <= L / 2 + 0.25; u += 1.3) {
      const yik = Math.sin(u * 0.21 + si * 2.1) + Math.sin(u * 0.53 + si) * 0.5 > 0.9;
      if (yik && r() < 0.85) { bab.push(null); continue; }
      bab.push(u); f.kutu(S, u, 4.42, -0.2, 0.28, 0.84, 0.28, tc(0xdcd0c6, 0.1));
    }
    for (let i = 0; i + 1 < bab.length; i++) if (bab[i] !== null && bab[i + 1] !== null) f.kutu(S, (bab[i] + bab[i + 1]) / 2, 4.9, -0.2, 1.38, 0.14, 0.36, tc(0xe6dad0, 0.06));
    const n = Math.floor((L / 2 - 3) / 6);
    for (let k = -n; k <= n; k++) {
      if (!k) continue;
      const u = k * 6;
      f.kutu(S, u, 2.1, 0.06, 0.72, 3.2, 0.12, tc(0xd2c6bc, 0.05));
      f.kutu(S, u, 3.56, 0.1, 0.88, 0.16, 0.2, tc(0xe4d8ce));
      f.kutu(S, u, 0.6, 0.1, 0.86, 0.2, 0.2, tc(0xc8bcb2));
      if (k % 2 === 0) mesale(D, f, u, 2.95, 0.12, ates, kor, r);
      else if (r() < 0.8) sancak(D, f, u + (r() < 0.5 ? -3 : 3), r);
    }
    kapi(S, D, G, f, si === 3, ates, kor, r); // doğu kapısı (golemin çıktığı yer) açık
  }

  // ---------- tribün (oyun alanı dışı): basamaklı oturma sıraları, merdivenler, kemerli arka duvar, köşe kuleleri ----------
  function tribun(O, D, G, ates, kor, r) {
    const tc = tcF(r), ph = [r() * 6.3, r() * 6.3, r() * 6.3, r() * 6.3];
    const cok = (s, u) => { // u konumunda üstten kaç sıra yıkılmış
      const n = Math.sin(u * 0.105 + ph[s]) * 0.62 + Math.sin(u * 0.29 + ph[s] * 2.1) * 0.38 + Math.sin(u * 0.83 + ph[s] * 3.3) * 0.14;
      return Math.max(0, Math.min(NR - 2, Math.round((n - 0.22) * 10)));
    };
    // s: 0 güney (z<0), 1 kuzey (z>0), 2 batı (x<0), 3 doğu (x>0) · u kenar boyunca, d merkezden uzaklık
    const K = (s, u0, u1, d0, d1, y0, y1, col) => {
      const ns = s < 2, sg = s === 0 || s === 2 ? -1 : 1, um = (u0 + u1) / 2, dm = sg * (d0 + d1) / 2;
      if (ns) O.kutu(um, (y0 + y1) / 2, dm, u1 - u0, y1 - y0, d1 - d0, col); else O.kutu(dm, (y0 + y1) / 2, um, d1 - d0, y1 - y0, u1 - u0, col);
    };
    const P3 = (s, u, d, y) => { const ns = s < 2, sg = s === 0 || s === 2 ? -1 : 1; return ns ? [u, y, sg * d] : [sg * d, y, u]; };
    const tas = (s, u, d, y, sz) => { const p = P3(s, u, d, y); O.sekil(r() < 0.5 ? GE().kaya : GE().kaya2, p[0], p[1] + sz * 0.15, p[2], sz, sz * 0.7, sz * 1.1, tc(0xa89a90, 0.25), r() * 3, r() * 3, r() * 3); };
    const merd = [[-30, -10, 10, 30], [-30, -10, 10, 30], [-16, 16], [-16, 16]];
    const parca = (a, b) => { const out = []; let u = a; while (u < b - 0.01) { let L = 2.5 + r() * 4; if (u + L > b - 1.5) L = b - u; out.push([u, u + L]); u += L; } return out; };
    for (let s = 0; s < 4; s++) for (let i = 0; i < NR; i++) {
      const ns = s < 2, d0 = (ns ? 31 : 41) + i * RD, d1 = d0 + RD, top = Y0 + i * RH, half = ns ? 41 + (i + 1) * RD : 31 + i * RD;
      const gaps = merd[s].filter((q) => Math.abs(q) < half - 1);
      let a = -half; const iv = [];
      for (const q of gaps) { iv.push([a, q - 0.6]); a = q + 0.6; }
      iv.push([a, half]);
      for (const [a0, b0] of iv) for (const [p0, p1] of parca(a0, b0)) {
        const lost = cok(s, (p0 + p1) / 2);
        if (i >= NR - lost) continue;
        const kir = lost > 0 && i === NR - lost - 1, tp = top - (kir ? r() * 0.3 : 0), sc = tc(0xc4b8ae, 0.07);
        K(s, p0, p1, d0, d1, YB, tp, sc);
        if (!kir) K(s, p0 + 0.02, p1 - 0.02, d0 - 0.06, d0 + RD * 0.55, tp, tp + 0.1, ton(sc, 1.12)); // oturak taşı
        else for (let k = 0; k < 3; k++) tas(s, p0 + r() * (p1 - p0), d0 + r() * RD, tp, 0.4 + r() * 0.7);
      }
      for (const q of gaps) {
        if (i >= NR - cok(s, q)) continue;
        K(s, q - 0.58, q + 0.58, d0, d0 + RD / 2, YB, top - RH / 2, tc(0xb8aca2, 0.05));
        K(s, q - 0.58, q + 0.58, d0 + RD / 2, d1, YB, top, tc(0xbcb0a6, 0.05));
      }
    }
    // arka duvar + kemer dizisi
    for (let s = 0; s < 4; s++) {
      const ns = s < 2, sg = s === 0 || s === 2 ? -1 : 1, half = ns ? 41 + NR * RD + 1.2 : 31 + NR * RD, d0 = (ns ? 31 : 41) + NR * RD, d1 = d0 + 1.2;
      const nb = Math.round(2 * half / 5), bw = 2 * half / nb, kg = kemerGeo(bw);
      let onceki = -1;
      for (let b = 0; b < nb; b++) {
        const u0 = -half + b * bw, u1 = u0 + bw, um = (u0 + u1) / 2, lost = cok(s, um);
        const yb = Y0 + (NR - 1 - lost) * RH + 0.6 + (lost ? r() * 0.4 : 0);
        K(s, u0, u1, d0, d1, YB, yb, tc(0xb8aca2, 0.06));
        if (lost === 0) {
          const col = tc(0xc8bcb2, 0.05), p = P3(s, um, d0 + 0.6, yb);
          if (ns) O.sekil(kg, p[0], p[1], p[2], 1, 1, 1, col, 0, 0, 0, [1 / 3, 1 / 3]); else O.sekil(kg, p[0], p[1], p[2], 1, 1, 1, col, 0, PI / 2, 0, [1 / 3, 1 / 3]);
          for (const ue of [u0, u1]) { K(s, ue - 0.3, ue + 0.3, d0 - 0.24, d0, yb, yb + 5.3, tc(0xd6cac0)); K(s, ue - 0.38, ue + 0.38, d0 - 0.32, d0, yb + 5.3, yb + 5.6, tc(0xe2d6cc)); }
          K(s, u0, u1, d0 - 0.18, d1 + 0.18, yb + 5.6, yb + 5.92, tc(0xe0d4ca));
          if (r() < 0.55) K(s, u0 + 0.2, u1 - 0.2, d0 + 0.1, d1 - 0.1, yb + 5.92, yb + 6.6 + r() * 0.6, tc(0xc4b8ae));
        } else if (lost <= 4) {
          for (const [a0, a1] of [[u0, u0 + 0.95], [u1 - 0.95, u1]]) { const hh = 0.8 + r() * (5 - lost); K(s, a0, a1, d0, d1, yb, yb + hh, tc(0xbfb3a9, 0.06)); K(s, a0 + 0.1, a1 - 0.25, d0 + 0.1, d1 - 0.3, yb + hh, yb + hh + 0.2 + r() * 0.3, tc(0xbfb3a9, 0.1)); }
          for (let k = 0; k < 4; k++) tas(s, u0 + r() * bw, d0 - r() * 2.2, yb - 0.2, 0.5 + r() * 0.8);
        }
        onceki = lost;
      }
    }
    // köşe kuleleri (yıkık)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const cx = sx * (41 + NR * RD + 0.6), cz = sz * (31 + NR * RD + 0.6), hh = 17 + r() * 5, col = tc(0xb4a89e, 0.05);
      O.kutu(cx, (YB + hh) / 2, cz, 6.4, hh - YB, 6.4, col);
      for (const y of [10.4, 16.0]) if (y < hh - 0.5) O.kutu(cx, y, cz, 6.8, 0.35, 6.8, tc(0xe0d4ca));
      for (const y of [12.6, 18.2]) if (y < hh - 1.2) { O.kutu(cx - sx * 3.21, y, cz, 0.04, 1.6, 0.5, ton(C.kara, 1)); O.kutu(cx, y, cz - sz * 3.21, 0.5, 1.6, 0.04, ton(C.kara, 1)); }
      for (let k = 0; k < 10; k++) {
        if (r() < 0.25) continue; const e = k % 4, t = (r() - 0.5) * 5.2, s2 = 0.9 + r() * 0.7, h2 = 0.4 + r() * 2.2;
        const px = e < 2 ? t : (e === 2 ? 1 : -1) * (3.2 - s2 / 2), pz = e < 2 ? (e === 0 ? 1 : -1) * (3.2 - s2 / 2) : t;
        O.kutu(cx + px, hh + h2 / 2 - 0.05, cz + pz, s2, h2, s2, tc(0xb4a89e, 0.08));
      }
    }
    // köşe ayakları (sur köşeleri) + mangallar
    const mangal = (x, y, z, R) => {
      for (let k = 0; k < 3; k++) { const a = k / 3 * PI * 2 + 0.3; D.kiris(new T.Vector3(x + Math.cos(a) * 0.45, y, z + Math.sin(a) * 0.45), new T.Vector3(x + Math.cos(a) * 0.14, y + 1.0, z + Math.sin(a) * 0.14), 0.06, C.demir); }
      D.sekil(GE().cyl8, x, y + 0.55, z, 0.62, 0.04, 0.62, C.demir);
      kase(D, G, x, y + 0.98, z, R, ates, kor, r, 6);
    };
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = sx * 40.9, z = sz * 30.9;
      O.kutu(x, 2.6, z, 1.6, 5.2, 1.6, tc(0xc8bcb2)); O.kutu(x, 5.3, z, 1.85, 0.2, 1.85, tc(0xe2d6cc));
      kase(D, G, x, 5.4, z, 0.55, ates, kor, r, 6);
    }
    for (const sg of [-1, 1]) { for (const u of [-20, 20]) mangal(u, Y0, sg * (31 + RD * 0.5), 0.45); for (const u of [-16, 16]) mangal(sg * (41 + RD * 0.5), Y0, u, 0.45); }
    // taş ocağı vinci (güney tribününde, yıkık bölümün üstünde)
    let cx = 18, best = -1; for (let u = 8; u <= 34; u += 1) { const l = cok(0, u); if (l > best) { best = l; cx = u; } }
    const ri = NR - best - 1, y = Y0 + ri * RH, zb = -(31 + (ri + 0.5) * RD), V = T.Vector3;
    const ap = new V(cx, y + 10.5, zb + 3.2);
    D.kiris(new V(cx - 1.8, y, zb), ap, 0.3, C.ahsap); D.kiris(new V(cx + 1.8, y, zb), ap, 0.3, C.ahsap);
    for (const t of [0.3, 0.62]) D.kiris(new V(cx - 1.8 * (1 - t), y + 10.5 * t, zb + 3.2 * t), new V(cx + 1.8 * (1 - t), y + 10.5 * t, zb + 3.2 * t), 0.18, C.ahsap2);
    D.kiris(ap, new V(cx, y, zb - 4.5), 0.05, C.ip);
    const wc = new V(cx, y + 2.0, zb - 1.6), WR = 1.9;
    for (const sd of [-0.6, 0.6]) for (let k = 0; k < 20; k++) {
      const a0 = k / 20 * PI * 2, a1 = (k + 1) / 20 * PI * 2;
      D.kiris(new V(cx + sd, wc.y + Math.cos(a0) * WR, wc.z + Math.sin(a0) * WR), new V(cx + sd, wc.y + Math.cos(a1) * WR, wc.z + Math.sin(a1) * WR), 0.12, C.ahsap2);
      if (k % 5 === 0) D.kiris(new V(cx + sd, wc.y, wc.z), new V(cx + sd, wc.y + Math.cos(a0) * WR, wc.z + Math.sin(a0) * WR), 0.08, C.ahsap);
    }
    for (let k = 0; k < 20; k += 2) { const a = k / 20 * PI * 2; D.kiris(new V(cx - 0.6, wc.y + Math.cos(a) * WR, wc.z + Math.sin(a) * WR), new V(cx + 0.6, wc.y + Math.cos(a) * WR, wc.z + Math.sin(a) * WR), 0.07, C.ahsap); }
    D.kiris(new V(cx - 0.9, wc.y, wc.z), new V(cx + 0.9, wc.y, wc.z), 0.12, C.demir);
    for (const sd of [-0.85, 0.85]) { D.kiris(new V(cx + sd, y, wc.z - 1.2), new V(cx + sd, wc.y, wc.z), 0.14, C.ahsap); D.kiris(new V(cx + sd, y, wc.z + 1.2), new V(cx + sd, wc.y, wc.z), 0.14, C.ahsap); }
    D.kiris(ap, new V(cx, wc.y + 0.1, wc.z), 0.04, C.ip);
    D.kiris(ap, new V(cx, ap.y - 5.6, ap.z), 0.045, C.ip);
    D.kiris(new V(cx, ap.y - 5.6, ap.z), new V(cx - 0.45, ap.y - 5.95, ap.z), 0.04, C.ip); D.kiris(new V(cx, ap.y - 5.6, ap.z), new V(cx + 0.45, ap.y - 5.95, ap.z), 0.04, C.ip);
    O.kutu(cx, ap.y - 6.35, ap.z, 1.2, 0.8, 0.95, tc(0xc0b4aa));
  }

  // ---------- moloz: blok ve sur dipleri, tepelerde gömülü kayalar, çakıl, taş ocağı blokları (alçak, çarpışmasız) ----------
  function moloz(S, P, m, r) {
    const tc = tcF(r), aw = P.aw;
    const kaya = (x, z, s, h) => { const y = zemin(x, z, m); S.sekil(r() < 0.5 ? GE().kaya : GE().kaya2, x, y + s * h * 0.22, z, s, s * h, s * (0.8 + r() * 0.5), tc(0xa89a90, 0.25), r() * 3, r() * 3, r() * 3); };
    for (let k = 4; k < aw.length; k++) {
      const w = aw[k];
      for (let i = 0; i < 9; i++) {
        const e = i % 4, t = (r() - 0.5) * 1.1, d = 0.25 + r() * 0.8;
        const x = e < 2 ? w[0] + t * w[2] : w[0] + (e === 2 ? 1 : -1) * (w[2] / 2 + d), z = e < 2 ? w[1] + (e === 0 ? 1 : -1) * (w[3] / 2 + d) : w[1] + t * w[3];
        kaya(x, z, 0.14 + r() * 0.28, 0.7);
      }
    }
    for (const f of P.yuz) for (let u = -f.L / 2 + 2; u < f.L / 2 - 2; u += 5 + r() * 6) {
      if (Math.abs(u) < 3.2) continue;
      const k = 4 + Math.floor(r() * 6);
      for (let i = 0; i < k; i++) { const p = f.p(u + (r() - 0.5) * 2.2, 0, 0.2 + r() * 0.7); kaya(p[0], p[2], 0.2 + r() * 0.4, 0.7); }
    }
    for (const q of m.h) for (let i = 0; i < 28; i++) { const a = r() * PI * 2, d = Math.sqrt(r()) * q[2] * 0.95; kaya(q[0] + Math.cos(a) * d, q[1] + Math.sin(a) * d, 0.3 + r() * 0.55, 0.6); }
    for (let i = 0; i < 80; i++) {
      const x = -39 + r() * 78, z = -29 + r() * 58;
      if (aw.some((w) => Math.abs(x - w[0]) < w[2] / 2 + 0.3 && Math.abs(z - w[1]) < w[3] / 2 + 0.3)) continue;
      kaya(x, z, 0.08 + r() * 0.16, 0.6);
    }
    for (const [cx, cz, sx, sz] of [[-39.55, -29.2, 1, 1], [39.55, 29.2, -1, -1], [-39.55, 28.8, 1, -1]]) { // köşelerde kesme blok yığını
      S.kutu(cx, 0.3, cz, 0.85, 0.6, 1.1, tc(0xcfc3b9, 0.1), 0, 0.05, 0);
      S.kutu(cx + sx * 0.05, 0.3, cz - sz * 1.25, 0.8, 0.6, 1.0, tc(0xcfc3b9, 0.1), 0, -0.08, 0);
      S.kutu(cx, 0.88, cz - sz * 0.6, 0.78, 0.55, 1.0, tc(0xd8ccc2, 0.1), 0, 0.12, 0);
      S.kutu(cx + sx * 1.15, 0.28, cz + sz * 0.05, 1.1, 0.56, 0.8, tc(0xcfc3b9, 0.1), 0, 0.1, 0);
    }
  }

  // ---------- magma çatlaklarının ışıklı çekirdeği (zeminde ince şeritler) ----------
  function catlakSerit(G, P, m, kor, r) {
    for (const c of P.catlak) {
      const pts = c.pts, w0 = c.k === 2 ? 0.05 : 0.034, n = pts.length - 1;
      // her noktada komşu parçaların ortalama dikmesi: parçalar birleşik (boşluksuz) şerit olur
      const nr = pts.map((p, i) => {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
        return [-dz / L, dx / L, w0 * (1 - i / n * 0.65), zemin(p[0], p[1], m) + 0.03];
      });
      for (let i = 0; i < n; i++) {
        const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], A = nr[i], B = nr[i + 1];
        for (const [f, col, dy] of [[2.0, LAV2, 0], [1, LAV, 0.01]]) {
          G.dortgen([[x0 - A[0] * A[2] * f, A[3] + dy, z0 - A[1] * A[2] * f], [x1 - B[0] * B[2] * f, B[3] + dy, z1 - B[1] * B[2] * f], [x1 + B[0] * B[2] * f, B[3] + dy, z1 + B[1] * B[2] * f], [x0 + A[0] * A[2] * f, A[3] + dy, z0 + A[1] * A[2] * f]], [col, col, col, col]);
        }
      }
      for (let i = 0; i < pts.length; i += 3) if (r() < 0.6) { const p = pts[i]; kor.push([p[0], zemin(p[0], p[1], m) + 0.05, p[1], 0.8 + r() * 1.6, 0.18 + r() * 0.2, r(), 0.03]); }
    }
  }

  // ---------- ateş ve kıvılcım geometrileri ----------
  function atesGeo(list) {
    const P = [], O = [], Q = [], I = [];
    list.forEach((a, k) => {
      for (const [ox, oy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(a[0], a[1], a[2]); O.push(ox, oy); Q.push(a[3], a[4], a[5], a[6]); }
      I.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3);
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('ofs', new T.Float32BufferAttribute(O, 2)); g.setAttribute('prm', new T.Float32BufferAttribute(Q, 4));
    g.setIndex(I); g.boundingSphere = new T.Sphere(new T.Vector3(), 200);
    return g;
  }
  function korGeo(list) {
    const P = [], Q = [];
    for (const k of list) { P.push(k[0], k[1], k[2]); Q.push(k[3], k[4], k[5], k[6]); }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('prm', new T.Float32BufferAttribute(Q, 4));
    g.boundingSphere = new T.Sphere(new T.Vector3(), 200);
    return g;
  }

  // ---------- bütün süsler: bir kez kurulur, her maçta yeni ağlarla sahneye eklenir ----------
  let DEC = null;
  function kur(m, aw) {
    if (DEC && DEC.m === m) return DEC;
    const P = plan(m), S = new Yapi(1 / 3), O = new Yapi(1 / 3), D = new Yapi(0.5), G = new Yapi(1), ates = [], kor = [];
    for (let k = 4; k < aw.length; k++) {
      const w = aw[k], t = P.tip[k], rr = rng(500 + k);
      if (t === 'sutun') sutun(S, G, w, rr);
      else if (t === 'monolit') monolit(S, G, w, rr);
      else if (t === 'run') runTasi(S, D, G, w, rr, ates, kor);
      else if (t === 'sunak') sunak(S, D, G, w, rr, ates, kor);
      else if (t === 'heykel') heykel(S, D, G, w, rr, m, w[1] > 0 ? 1 : 0);
      else genel(S, w, rr);
    }
    P.yuz.forEach((f, si) => sur(S, D, G, f, si, rng(700 + si), ates, kor));
    tribun(O, D, G, ates, kor, rng(77));
    moloz(S, P, m, rng(91));
    catlakSerit(G, P, m, kor, rng(93));
    DEC = { m, ic: S.geo(), dis: O.geo(), dm: D.geo(), gl: G.geo(), ates: atesGeo(ates), kor: korGeo(kor), nA: ates.length, nK: kor.length };
    return DEC;
  }
  function decor(sc, m, ctx) {
    ctx = ctx || {};
    const aw = ctx.aw || hesapAw(m);
    let n = 0; aw.forEach((w) => { if (n < 24) ZU.uB.value[n++].set(w[0], w[1], w[2] / 2, w[3] / 2); }); ZU.uN.value = n; // zeminde temas gölgesi
    const D = kur(m, aw);
    const ic = new T.Mesh(D.ic, mat('tas')); ic.castShadow = ic.receiveShadow = true; sc.add(ic);
    const dis = new T.Mesh(D.dis, mat('tas')); sc.add(dis);
    const dm = new T.Mesh(D.dm, mat('sus')); dm.castShadow = dm.receiveShadow = true; sc.add(dm);
    sc.add(new T.Mesh(D.gl, mat('isik')));
    const at = new T.Mesh(D.ates, mat('ates')); at.frustumCulled = false; at.renderOrder = 5;
    at.onBeforeRender = function () { UT.value = performance.now() / 1000; const k = 0.88 + 0.12 * Math.sin(UT.value * 2.2); mat('isik').color.setRGB(k, k, k); };
    sc.add(at);
    const kr = new T.Points(D.kor, mat('kor')); kr.frustumCulled = false; kr.renderOrder = 6; sc.add(kr);
    const dz = new T.Mesh(new T.PlaneGeometry(320, 280), mat('diszemin')); dz.rotation.x = -PI / 2; dz.position.y = -0.08; sc.add(dz);
  }

  // ---------- kayıt ----------
  const guv = (f, ad) => function () { try { return f.apply(null, arguments); } catch (e) { console.error('Taş Arena ' + ad, e); return undefined; } };
  EYM.maps[2] = { atmo: guv(atmo, 'atmo'), floor: guv(floor, 'floor'), wall: guv(wall, 'wall'), towers: guv(towers, 'towers'), decor: guv(decor, 'decor') };
})();
