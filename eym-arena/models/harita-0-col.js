// Eym Dr. Arena 3D · Harita 0 "Çöl Kalesi" (gündüz çöl kalesi) görsel modeli.
// Oyun çarpışmayı yalnızca duvar kutularıyla, kule parçalarıyla ve zeminle yapar; buradaki süslerin hepsi
// ya o kutuların çocuğu (yüzeye 0.15 m'den yakın) ya da oyun alanının dışında / zemine yapışık dekordur.
// Çizim çağrısı az olsun diye süsler birleştirilmiş tek geometrilerde, renkler köşe rengiyle verilir.
(function () {
  'use strict';
  if (!window.EYM || !window.THREE) return;
  const T = THREE, PI = Math.PI;

  // ---------- yardımcılar ----------
  // tohumlu rastgele: her maçta aynı görünüm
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
  const _c = new T.Color();
  // renk tonu: c rengini f ile çarp (0xRRGGBB → Color)
  function ton(c, f) { return new T.Color(c).multiplyScalar(f); }

  // ---------- birleştirici: çok parçayı tek geometride toplar ----------
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _s = new T.Vector3(), _p = new T.Vector3(),
    _v = new T.Vector3(), _n = new T.Vector3(), _nm = new T.Matrix3();
  function Yapi() { this.P = []; this.N = []; this.C = []; this.U = []; this.I = []; }
  // g: kaynak geometri · mat: Matrix4 · col: renk · uk: kutu boyu (metre uv için) · us: [u,v,çevir] uv ölçeği
  Yapi.prototype.ekle = function (g, mat, col, uk, us) {
    const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, b = this.P.length / 3;
    _nm.getNormalMatrix(mat); _c.set(col);
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i), ly = pos.getY(i), lz = pos.getZ(i);
      _v.set(lx, ly, lz).applyMatrix4(mat); this.P.push(_v.x, _v.y, _v.z);
      _n.fromBufferAttribute(nor, i);
      if (uk) { // kutu: uv = yüzeyin metre koordinatı (doku her boyda aynı ölçekte)
        const ax = Math.abs(_n.x), ay = Math.abs(_n.y);
        if (ay > 0.5) this.U.push(lx * uk[0], lz * uk[2]); else if (ax > 0.5) this.U.push(lz * uk[2], ly * uk[1]); else this.U.push(lx * uk[0], ly * uk[1]);
      } else if (uv) {
        const u = uv.getX(i) * (us ? us[0] : 1), w = uv.getY(i) * (us ? us[1] : 1);
        if (us && us[2]) this.U.push(w, u); else this.U.push(u, w);
      } else this.U.push(0, 0);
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
  // kutu: merkez (x,y,z), boy (sx,sy,sz), dönüş (rx,ry,rz)
  Yapi.prototype.kutu = function (x, y, z, sx, sy, sz, col, rx, ry, rz) {
    return this.ekle(GE().box, mtx(x, y, z, sx, sy, sz, rx, ry, rz), col, [sx, sy, sz]);
  };
  // birim geometriyle şekil (silindir, kubbe, koni ...)
  Yapi.prototype.sekil = function (g, x, y, z, sx, sy, sz, col, rx, ry, rz, us) {
    return this.ekle(g, mtx(x, y, z, sx, sy, sz, rx, ry, rz), col, null, us);
  };
  // iki nokta arasında kiriş (kutu, kalınlık t)
  Yapi.prototype.kiris = function (a, b, t, col, t2) {
    const d = new T.Vector3().subVectors(b, a), L = d.length(), c = new T.Vector3().addVectors(a, b).multiplyScalar(0.5);
    _q.setFromUnitVectors(new T.Vector3(1, 0, 0), d.normalize());
    _m.compose(c, _q, _s.set(L, t, t2 || t));
    return this.ekle(GE().box, _m, col, [L, t, t2 || t]);
  };
  Yapi.prototype.bos = function () { return this.I.length === 0; };
  Yapi.prototype.mesh = function (mat) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.N, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.C, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.U, 2));
    g.setIndex(this.I); g.computeBoundingSphere(); g.computeBoundingBox();
    return new T.Mesh(g, mat);
  };

  // ---------- birim geometriler (bir kez) ----------
  let _ge = null;
  function GE() {
    if (_ge) return _ge;
    const yaprak = (() => { // palmiye yaprağı: sarkan, ortası katlı şerit (uzunluk 1, yerel +x yönünde)
      const P = [], I = [], S = 6;
      for (let i = 0; i <= S; i++) {
        const t = i / S, w = 0.2 * Math.sin(PI * Math.min(1, t * 1.15 + 0.05)) + 0.01, y = 0.18 * t - 0.62 * t * t;
        P.push(t, y + 0.03, 0, t, y - 0.02, w, t, y - 0.02, -w);
      }
      for (let i = 0; i < S; i++) { const a = i * 3, b = a + 3; I.push(a, b, a + 1, b, b + 1, a + 1, a, a + 2, b, b, a + 2, b + 2, a, a + 1, b, b, a + 1, b + 1, a, b, a + 2, b, b + 2, a + 2); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I);
      g.computeVertexNormals(); g.setAttribute('uv', new T.Float32BufferAttribute(new Array(P.length / 3 * 2).fill(0), 2)); return g;
    })();
    _ge = {
      box: new T.BoxGeometry(1, 1, 1),
      cyl6: new T.CylinderGeometry(0.5, 0.5, 1, 6, 1),
      cyl8: new T.CylinderGeometry(0.5, 0.5, 1, 8, 1),
      cyl10: new T.CylinderGeometry(0.5, 0.5, 1, 10, 1),
      govde: new T.CylinderGeometry(0.42, 0.5, 1, 7, 1),
      kubbe: new T.SphereGeometry(0.5, 12, 6, 0, PI * 2, 0, PI / 2),
      tepe: new T.SphereGeometry(0.5, 10, 4, 0, PI * 2, 0, PI / 2),
      etek: new T.CylinderGeometry(0.33, 0.5, 1, 9, 1),
      kat: new T.CylinderGeometry(0.478, 0.5, 1, 8, 1),
      tumsek: (() => { const g = new T.SphereGeometry(0.5, 14, 5, 0, PI * 2, 0, 0.95), c = 0.5 * Math.cos(0.95), rb = 0.5 * Math.sin(0.95);
        g.translate(0, -c, 0); g.scale(0.5 / rb, 1 / (0.5 - c), 0.5 / rb); g.computeVertexNormals(); return g; })(),
      torba: new T.SphereGeometry(0.5, 8, 5),
      pir: new T.ConeGeometry(0.5, 1, 4, 1),
      koni8: new T.ConeGeometry(0.5, 1, 8, 1),
      kaya: new T.DodecahedronGeometry(0.5, 0),
      yaprak,
    };
    return _ge;
  }

  // ---------- dokular (modül düzeyinde önbellek; start() her maçta sahneyi yeniden kurar) ----------
  function tuval(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function doku(c, rx, ry) {
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4;
    if (rx) t.repeat.set(rx, ry); return t;
  }
  // Kesme taş duvar: 3 m × 3 m karo, 5 sıra blok, harç derzleri, kenar ışık/gölge (dikişsiz)
  let _tas = null;
  function tasDoku() {
    if (_tas) return _tas;
    const N = 512, c = tuval(N, N), x = c.getContext('2d'), r = rng(7);
    x.fillStyle = '#5e4630'; x.fillRect(0, 0, N, N);
    const hs = []; let top = 0;
    for (let i = 0; i < 5; i++) { const h = 0.85 + r() * 0.3; hs.push(h); top += h; }
    let y = 0;
    for (let i = 0; i < 5; i++) {
      const h = hs[i] / top * N, x0 = r() * N; let xx = x0;
      while (xx < x0 + N - 1) {
        let w = (0.23 + r() * 0.22) * N; if (xx + w > x0 + N - 40) w = x0 + N - xx;
        const L = 50 + r() * 12, sat = 30 + r() * 14, hue = 28 + r() * 8;
        for (const o of [0, -N]) {
          const bx = xx + o + 2.5, by = y + 2.5, bw = w - 5, bh = h - 5;
          if (bx > N || bx + bw < 0) continue;
          x.fillStyle = `hsl(${hue},${sat}%,${L}%)`; x.fillRect(bx, by, bw, bh);
          x.fillStyle = 'rgba(255,236,200,.28)'; x.fillRect(bx, by, bw, 4); x.fillRect(bx, by, 3, bh);
          x.fillStyle = 'rgba(70,45,25,.32)'; x.fillRect(bx, by + bh - 5, bw, 5); x.fillRect(bx + bw - 4, by, 4, bh);
          x.save(); x.beginPath(); x.rect(bx, by, bw, bh); x.clip();
          const rr = rng(Math.floor(xx * 13 + y * 7));
          for (let k = 0; k < 70; k++) { x.fillStyle = rr() < 0.5 ? 'rgba(60,40,20,.12)' : 'rgba(255,240,210,.12)'; const s = 1 + rr() * 3; x.fillRect(bx + rr() * bw, by + rr() * bh, s, s); }
          for (let k = 0; k < 3; k++) { // aşınmış lekeler
            const gx = bx + rr() * bw, gy = by + rr() * bh, gr = 10 + rr() * 25, gg = x.createRadialGradient(gx, gy, 0, gx, gy, gr);
            gg.addColorStop(0, rr() < 0.5 ? 'rgba(90,60,35,.16)' : 'rgba(255,235,200,.14)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gg; x.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
          }
          if (rr() < 0.25) { // çatlak
            x.strokeStyle = 'rgba(50,32,18,.45)'; x.lineWidth = 1.2; x.beginPath(); let cx = bx + rr() * bw, cy = by; x.moveTo(cx, cy);
            for (let k = 0; k < 5; k++) { cx += (rr() - 0.5) * 14; cy += bh / 5; x.lineTo(cx, cy); } x.stroke();
          }
          x.restore();
        }
        xx += w;
      }
      y += h;
    }
    _tas = doku(c);
    return _tas;
  }
  // Kum: rüzgâr dalgacıkları + tane gürültüsü (6 m karo, dikişsiz)
  let _kum = null;
  function kumDoku() {
    if (_kum) return _kum;
    const N = 512, c = tuval(N, N), x = c.getContext('2d'), d = x.createImageData(N, N), r = rng(11), TP = PI * 2;
    for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
      const u = px / N, v = py / N;
      const ph = v * 13 + 0.3 * Math.sin(TP * u * 2 + 1.3) + 0.12 * Math.sin(TP * (u * 3 + v * 2)) + 0.05 * Math.sin(TP * (u * 7 - v * 5));
      const s = Math.sin(TP * ph), rip = s > 0 ? Math.pow(s, 3) * 0.9 : -Math.pow(-s, 1.6) * 0.55;
      const low = 0.04 * Math.sin(TP * u) * Math.sin(TP * v * 2) + 0.03 * Math.sin(TP * (u * 2 + v));
      const f = 1 + rip * 0.075 + low + (r() - 0.5) * 0.09, i = (py * N + px) * 4;
      d.data[i] = Math.min(255, 208 * f); d.data[i + 1] = Math.min(255, 175 * f); d.data[i + 2] = Math.min(255, 131 * f); d.data[i + 3] = 255;
    }
    x.putImageData(d, 0, 0);
    for (let k = 0; k < 260; k++) { // çakıl taneleri
      const px = r() * N, py = r() * N, s = 1 + r() * 2.2;
      x.fillStyle = 'rgba(95,70,45,.55)'; x.fillRect(px, py, s, s); x.fillStyle = 'rgba(255,245,220,.5)'; x.fillRect(px, py, s * 0.5, s * 0.5);
    }
    _kum = doku(c);
    return _kum;
  }
  // Tahta kalaslar: 1.6 m karo, 5 kalas, damar çizgileri, çivi
  let _tah = null;
  function tahtaDoku() {
    if (_tah) return _tah;
    const N = 256, c = tuval(N, N), x = c.getContext('2d'), r = rng(23), ph = N / 5;
    for (let i = 0; i < 5; i++) {
      const L = 30 + r() * 10; x.fillStyle = `hsl(${26 + r() * 6},${38 + r() * 12}%,${L}%)`; x.fillRect(0, i * ph, N, ph);
      for (let k = 0; k < 14; k++) {
        x.strokeStyle = r() < 0.6 ? 'rgba(40,22,10,.25)' : 'rgba(255,220,170,.12)'; x.lineWidth = 0.8 + r();
        const yy = i * ph + 3 + r() * (ph - 6), a = r() * 3; x.beginPath(); x.moveTo(0, yy);
        for (let xx = 0; xx <= N; xx += 16) x.lineTo(xx, yy + Math.sin(xx / N * PI * 2 * 2 + a) * 1.5);
        x.stroke();
      }
      x.fillStyle = 'rgba(25,14,6,.75)'; x.fillRect(0, i * ph, N, 2.5); x.fillStyle = 'rgba(255,225,180,.15)'; x.fillRect(0, i * ph + 2.5, N, 1.5);
      const cut = r() * N; x.fillStyle = 'rgba(25,14,6,.7)'; x.fillRect(cut, i * ph, 2, ph);
      x.fillStyle = '#2a2622'; [cut - 7, cut + 5].forEach((cx) => { x.fillRect(((cx % N) + N) % N, i * ph + 8, 3, 3); x.fillRect(((cx % N) + N) % N, i * ph + ph - 11, 3, 3); });
    }
    _tah = doku(c, 1 / 1.6, 1 / 1.6);
    return _tah;
  }
  // Genel yüzey gürültüsü (süs parçaları için hafif doku, 2 m karo)
  let _gur = null;
  function gurDoku() {
    if (_gur) return _gur;
    const N = 256, c = tuval(N, N), x = c.getContext('2d'), r = rng(31);
    x.fillStyle = '#ececec'; x.fillRect(0, 0, N, N);
    for (let k = 0; k < 60; k++) {
      const gx = r() * N, gy = r() * N, gr = 8 + r() * 30;
      for (const ox of [0, -N, N]) for (const oy of [0, -N, N]) {
        const g = x.createRadialGradient(gx + ox, gy + oy, 0, gx + ox, gy + oy, gr);
        g.addColorStop(0, r() < 0.5 ? 'rgba(120,120,120,.18)' : 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g; x.fillRect(gx + ox - gr, gy + oy - gr, gr * 2, gr * 2);
      }
    }
    for (let k = 0; k < 1800; k++) { x.fillStyle = r() < 0.5 ? 'rgba(80,80,80,.14)' : 'rgba(255,255,255,.2)'; x.fillRect(r() * N, r() * N, 1 + r() * 2, 1 + r() * 2); }
    _gur = doku(c, 0.5, 0.5);
    return _gur;
  }

  // Zemin büyük ölçek haritası: oyun alanının kuşbakışı (1 piksel ≈ 8 cm): sıkışmış yollar, teker izleri,
  // taş döşeli meydan, doğuş işaretleri, yanık izleri, kurumuş çamur çatlakları. 128 gri = renk değişmez.
  let _mak = null;
  function makroDoku(m) {
    if (_mak) return _mak;
    const W = 1024, H = 768, c = tuval(W, H), x = c.getContext('2d'), r = rng(41);
    x.fillStyle = 'rgb(128,128,128)'; x.fillRect(0, 0, W, H);
    x.setTransform(W / 81, 0, 0, H / 61, 40.5 * W / 81, 30.5 * H / 61); // dünya metresiyle (X, Z) çiz
    const leke = (X, Z, R, col) => {
      const g = x.createRadialGradient(X, Z, 0, X, Z, R); g.addColorStop(0, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
      x.fillStyle = g; x.fillRect(X - R, Z - R, 2 * R, 2 * R);
    };
    for (let i = 0; i < 70; i++) leke(-42 + r() * 84, -32 + r() * 64, 3 + r() * 8, r() < 0.5 ? 'rgba(150,142,128,.32)' : 'rgba(112,104,96,.28)');
    for (const q of m.h) { leke(q[0], q[1], q[2] * 0.95, 'rgba(158,150,134,.55)'); leke(q[0] + 2, q[1] + 2, q[2] * 0.5, 'rgba(165,158,142,.35)'); }
    // sıkışmış toprak yollar (koyu, hafif soğuk)
    const yol = (pts, w) => {
      x.lineCap = x.lineJoin = 'round';
      for (const [lw, a] of [[w * 1.6, 0.1], [w, 0.16], [w * 0.55, 0.14]]) {
        x.strokeStyle = `rgba(96,86,80,${a})`; x.lineWidth = lw; x.beginPath(); x.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length - 1; i++) x.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
        const l = pts[pts.length - 1]; x.lineTo(l[0], l[1]); x.stroke();
      }
    };
    yol([[-40, 0], [-31, -3], [-19, -4], [-7, -6.5], [6, -6.5], [17, -2.5], [30, 1], [40, 0]], 2.6);
    yol([[-34, 3], [-18, 7], [-6, 13.5], [7, 14], [17, 9], [30, 3], [38, 1]], 2.2);
    yol([[-18, -3], [-20, -12], [-30, -21], [-38, -24]], 1.8);
    yol([[18, 4], [21, 13], [30, 21], [38, 25]], 1.8);
    yol([[34, -12], [26, -8], [14, -10], [5, -15], [-6, -16]], 1.6);
    // teker izleri (kesikli diş deseni)
    const iz = (pts) => {
      x.setLineDash([0.24, 0.16]); x.lineWidth = 0.32; x.strokeStyle = 'rgba(70,58,48,.42)';
      for (const o of [-0.85, 0.85]) {
        x.beginPath(); x.moveTo(pts[0][0], pts[0][1] + o);
        for (let i = 1; i < pts.length - 1; i++) x.quadraticCurveTo(pts[i][0], pts[i][1] + o, (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1] + 2 * o) / 2);
        x.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1] + o); x.stroke();
      }
      x.setLineDash([]);
    };
    iz([[-41, -28.6], [-20, -28.7], [0, -27.5], [14, -26.5], [28, -27.5], [41, -28.4]]);
    iz([[-41, 27.6], [-22, 28.4], [-2, 26.4], [10, 26.8], [24, 28.6], [41, 27.4]]);
    // taş döşeli meydan (orta yapının çevresi), kenarlara doğru kumla örtülür
    for (let gx = -8; gx < 8; gx += 1.05) for (let gz = -8; gz < 8; gz += 0.95) {
      const sx = gx + (Math.floor(gz) % 2 ? 0.5 : 0), d = Math.max(Math.abs(sx), Math.abs(gz)); if (d < 4.2) continue;
      const a = Math.max(0, Math.min(1, (8.3 - Math.hypot(sx, gz) * 0.92) / 2.5)) * (0.55 + r() * 0.35); if (a <= 0.02) continue;
      x.fillStyle = `rgba(${150 + r() * 20},${144 + r() * 16},${136 + r() * 12},${a * 0.8})`; x.fillRect(sx + 0.06, gz + 0.06, 0.93, 0.83);
      x.strokeStyle = `rgba(78,66,56,${a * 0.7})`; x.lineWidth = 0.07; x.strokeRect(sx + 0.03, gz + 0.03, 0.99, 0.89);
    }
    // doğuş işaretleri: yıpranmış beyaz boya halka + oklar
    for (const s of [-1, 1]) {
      const X = 37 * s; x.setLineDash([1.1, 0.35]); x.strokeStyle = 'rgba(232,228,218,.36)'; x.lineWidth = 0.22;
      x.beginPath(); x.arc(X, 0, 2.4, 0, PI * 2); x.stroke(); x.setLineDash([]);
      x.strokeStyle = 'rgba(190,70,58,.4)'; x.lineWidth = 0.3; x.beginPath(); x.arc(X, 0, 1.6, 0, PI * 2); x.stroke();
      x.fillStyle = 'rgba(232,228,218,.3)';
      for (let k = 0; k < 3; k++) { const ax = X - s * (4 + k * 1.2); x.beginPath(); x.moveTo(ax - s * 0.5, -0.7); x.lineTo(ax - s * 1.0, 0); x.lineTo(ax - s * 0.5, 0.7); x.lineTo(ax - s * 0.2, 0.7); x.lineTo(ax - s * 0.7, 0); x.lineTo(ax - s * 0.2, -0.7); x.fill(); }
    }
    // kurumuş çamur çatlakları
    for (const [cx, cz, R] of [[-31, -7, 3.2], [27, 9, 2.8], [-4, 27, 2.4], [6, -27, 2.2]]) {
      leke(cx, cz, R * 1.3, 'rgba(150,116,100,.45)');
      x.strokeStyle = 'rgba(80,58,46,.4)'; x.lineWidth = 0.07;
      for (let k = 0; k < 26; k++) {
        let px = cx + (r() - 0.5) * R * 1.6, pz = cz + (r() - 0.5) * R * 1.6, a = r() * PI * 2; x.beginPath(); x.moveTo(px, pz);
        for (let j = 0; j < 7; j++) { a += (r() - 0.5) * 1.4; px += Math.cos(a) * 0.45; pz += Math.sin(a) * 0.45; if (Math.hypot(px - cx, pz - cz) > R) break; x.lineTo(px, pz); }
        x.stroke();
      }
    }
    // yanık izleri + dağınık taşlar
    for (const [cx, cz] of [[-6, -12], [16, 15], [-26, 6], [8, 21], [30, -21]]) { leke(cx, cz, 1.8, 'rgba(48,40,36,.5)'); leke(cx, cz, 0.8, 'rgba(30,26,24,.45)'); }
    for (let i = 0; i < 900; i++) {
      const X = -40 + r() * 80, Z = -30 + r() * 60, s = 0.05 + r() * 0.12;
      x.fillStyle = 'rgba(70,58,50,.55)'; x.fillRect(X, Z, s, s * 0.8); x.fillStyle = 'rgba(210,205,195,.4)'; x.fillRect(X, Z, s * 0.5, s * 0.4);
    }
    // duvar diplerinde rüzgârın biriktirdiği açık kum
    for (const w of m.w) { x.fillStyle = 'rgba(160,152,136,.18)'; x.fillRect(w[0] - w[2] / 2 - 0.4, w[1] - w[3] / 2 - 0.4, w[2] + 2.0, w[3] + 2.0); }
    x.setTransform(1, 0, 0, 1, 0, 0);
    _mak = new T.CanvasTexture(c); _mak.anisotropy = 4;
    return _mak;
  }

  // ---------- malzemeler (önbellekte) ----------
  const MT = {};
  function mat(k) {
    if (MT[k]) return MT[k];
    const S = (o) => new T.MeshStandardMaterial(o);
    if (k === 'duvar') MT[k] = S({ map: tasDoku(), vertexColors: true, roughness: 0.92 });
    else if (k === 'sus') MT[k] = S({ map: gurDoku(), vertexColors: true, roughness: 0.86 });
    else if (k === 'kule') MT[k] = S({ map: tahtaDoku(), vertexColors: true, roughness: 0.88 });
    else if (k === 'dis') MT[k] = S({ map: gurDoku(), vertexColors: true, roughness: 1, flatShading: true });
    else if (k === 'isik') MT[k] = new T.MeshBasicMaterial({ color: 0xffc46a });
    else if (k === 'diszemin') { const t = kumDoku().clone(); t.needsUpdate = true; t.repeat.set(57, 49); MT[k] = S({ map: t, color: 0xe6dccd, roughness: 1 }); }
    return MT[k];
  }

  // Oyun alanı zemini: kum dokusu + büyük ölçek haritası + duvar diplerinde yumuşak temas gölgesi (shader'da)
  const ZU = { tMak: { value: null }, uB: { value: [] }, uN: { value: 0 } };
  for (let i = 0; i < 40; i++) ZU.uB.value.push(new T.Vector4(0, 0, 0, 0));
  function floor(m) {
    if (MT.zemin) return MT.zemin;
    const t = kumDoku().clone(); t.needsUpdate = true; t.repeat.set(81 / 6, 61 / 6);
    ZU.tMak.value = makroDoku(m);
    const mt = new T.MeshStandardMaterial({ map: t, color: 0xd8cdbf, roughness: 0.97, metalness: 0 });
    mt.onBeforeCompile = (sh) => {
      sh.uniforms.tMak = ZU.tMak; sh.uniforms.uB = ZU.uB; sh.uniforms.uN = ZU.uN;
      sh.vertexShader = 'varying vec2 vUvM;\nvarying vec3 vWp;\n' + sh.vertexShader
        .replace('#include <uv_vertex>', '#include <uv_vertex>\n vUvM = uv;')
        .replace('#include <project_vertex>', '#include <project_vertex>\n vWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'uniform sampler2D tMak;\nuniform vec4 uB[40];\nuniform int uN;\nvarying vec2 vUvM;\nvarying vec3 vWp;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', [
          '#include <map_fragment>',
          ' diffuseColor.rgb *= texture2D(tMak, vUvM).rgb * 2.0;',
          ' float ao = 1.0;',
          ' for (int i = 0; i < 40; i++) { if (i >= uN) break; vec4 b = uB[i]; vec2 q = abs(vWp.xz - b.xy) - b.zw;',
          '   float d = length(max(q, 0.0)); ao *= mix(0.6, 1.0, smoothstep(0.0, 1.3, d)); }',
          ' diffuseColor.rgb *= ao;',
        ].join('\n'));
    };
    MT.zemin = mt;
    return mt;
  }

  // ---------- atmosfer: gökyüzü kubbesi, uzak mesa/şehir silueti, güneş ışığı ----------
  const UFUK = new T.Color(0xead9b9);
  let _gok = null;
  function gokMesh() {
    if (!_gok) {
      const sd = new T.Vector3(8, 14, 5).normalize();
      _gok = {
        g: new T.SphereGeometry(97, 32, 16),
        m: new T.ShaderMaterial({
          side: T.BackSide, depthWrite: false, fog: false,
          uniforms: { cZ: { value: new T.Color(0x2c6bbf) }, cM: { value: new T.Color(0x7cb2e3) }, cH: { value: UFUK }, cG: { value: new T.Color(0xd8c19a) }, sD: { value: sd } },
          vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          fragmentShader: [
            'uniform vec3 cZ, cM, cH, cG, sD; varying vec3 vD;',
            'float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
            'float n1(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
            '  return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0, 1.0)), f.x), f.y); }',
            'void main(){',
            '  vec3 d = normalize(vD); float y = d.y;',
            '  vec3 c = y > 0.0 ? mix(cH, cM, smoothstep(0.0, 0.2, y)) : mix(cH, cG, smoothstep(0.0, -0.15, y));',
            '  c = mix(c, cZ, smoothstep(0.18, 0.95, y));',
            '  float s = max(dot(d, sD), 0.0);',
            '  if (y > 0.0) {', // ince sirrus bulutları
            '    vec2 p = d.xz / (y + 0.12) * 1.9 + vec2(4.0, 2.0);',
            '    float n = n1(p) * 0.55 + n1(p * 2.3 + 7.1) * 0.3 + n1(p * 5.7 + 3.3) * 0.15;',
            '    float cl = smoothstep(0.56, 0.86, n) * smoothstep(0.03, 0.3, y) * (1.0 - smoothstep(0.75, 0.98, y));',
            '    c = mix(c, vec3(1.0, 0.985, 0.955), cl * 0.8);',
            '  }',
            '  c += vec3(1.0, 0.86, 0.6) * (pow(s, 6.0) * 0.22 + pow(s, 60.0) * 0.35);',
            '  c = mix(c, vec3(1.0, 0.98, 0.9), smoothstep(0.9992, 0.9996, s));',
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
  // Uzak siluet halkası: kameraya bağlı (sonsuz uzakta gibi), iki katman: mesalar + doğuda şehir, önde kum tepeleri
  let _hal = null;
  function halkaMesh() {
    if (!_hal) {
      const P = [], C = [], I = [], r = rng(57);
      const katman = (R, N, prof, renk, pus) => {
        const b = P.length / 3;
        for (let i = 0; i <= N; i++) {
          const a = i / N * PI * 2, h = prof(a), cx = Math.cos(a) * R, cz = Math.sin(a) * R, tc = renk(a, h);
          const mc = tc.clone().lerp(UFUK, pus);
          P.push(cx, -30, cz, cx, -0.5, cz, cx, h, cz);
          C.push(UFUK.r, UFUK.g, UFUK.b, mc.r, mc.g, mc.b, tc.r, tc.g, tc.b);
        }
        for (let i = 0; i < N; i++) { const a = b + i * 3, c = a + 3; I.push(a, c, a + 1, c, c + 1, a + 1, a + 1, c + 1, a + 2, c + 1, c + 2, a + 2); }
      };
      // mesalar: düz tepe, dik yamaç, etekte döküntü
      const mes = [];
      for (let i = 0; i < 16; i++) { const c = r() * PI * 2; if (Math.abs(((c + PI) % (PI * 2)) - PI) < 0.42) continue; mes.push([c, 0.05 + r() * 0.12, 7 + r() * 9]); }
      const sehir = []; // doğu ufkunda kubbeli şehir
      for (let i = 0; i < 26; i++) sehir.push([-0.3 + r() * 0.6, 0.006 + r() * 0.02, 3 + r() * 4.5, r() < 0.25 ? 1 : 0]);
      const minare = [-0.22, -0.11, 0.02, 0.09, 0.2].map((c) => [c + (r() - 0.5) * 0.02, 10 + r() * 4]);
      const kubbe = [[-0.16, 0.022], [-0.05, 0.032], [0.06, 0.018], [0.15, 0.026]];
      const fa = (a, c) => { let d = a - c; d = ((d + PI) % (PI * 2) + PI * 2) % (PI * 2) - PI; return d; };
      katman(90, 2400, (a) => {
        let h = 2 + 1.3 * Math.sin(a * 5 + 1) + 0.8 * Math.sin(a * 13 + 2) + 0.4 * Math.sin(a * 31);
        for (const q of mes) {
          const t = Math.abs(fa(a, q[0])) / q[1];
          const f = t < 0.78 ? 1 - 0.03 * Math.sin(a * 140) : t < 0.86 ? 1 - (t - 0.78) / 0.08 * 0.45 : 0.55 * (1 - Math.min(1, (t - 0.86) / 0.6)) ** 1.5;
          h = Math.max(h, q[2] * f);
        }
        const e = fa(a, 0);
        if (Math.abs(e) < 0.34) {
          let s = 2.2;
          for (const b of sehir) if (Math.abs(e - b[0]) < b[1]) s = Math.max(s, b[2] + (b[3] ? 1.2 : 0));
          for (const k of kubbe) { const t = (e - k[0]) / k[1]; if (Math.abs(t) < 1) s = Math.max(s, 5.5 + Math.sqrt(1 - t * t) * k[1] * 90 * 0.8); }
          for (const n of minare) { const t = Math.abs(e - n[0]); if (t < 0.0035) s = Math.max(s, n[1]); else if (t < 0.006) s = Math.max(s, n[1] - 1.6); }
          h = Math.max(h * (Math.abs(e) > 0.3 ? 1 : 0.5), s);
        }
        return h;
      }, (a, h) => {
        const e = Math.abs(fa(a, 0));
        if (e < 0.32 && h < 16) return new T.Color(0xc4b3a0).lerp(UFUK, 0.42);
        return new T.Color(h > 6 ? 0xa86f52 : 0xb88a66).lerp(UFUK, 0.4);
      }, 0.85);
      katman(84, 700, (a) => 1.6 + 1.4 * Math.sin(a * 6 + 0.5) ** 2 + 1.1 * Math.sin(a * 11 + 2) + 0.5 * Math.sin(a * 23), () => new T.Color(0xd5ae78).lerp(UFUK, 0.28), 0.9);
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I);
      _hal = { g, m: new T.MeshBasicMaterial({ vertexColors: true, fog: false, depthWrite: false, side: T.DoubleSide }) };
    }
    const o = new T.Mesh(_hal.g, _hal.m);
    o.frustumCulled = false; o.renderOrder = -9;
    o.onBeforeRender = function (r, s, cam) { this.position.copy(cam.position); this.updateMatrixWorld(); };
    return o;
  }
  function atmo(sc, m, dl) {
    sc.background = new T.Color(0x8fbbe3);
    sc.fog = new T.Fog(UFUK.getHex(), 34, 97);
    sc.children.forEach((o) => { if (o.isHemisphereLight) { o.color.set(0xcfe1ff); o.groundColor.set(0xa27a4e); o.intensity = 0.68; } });
    if (dl) { dl.color.set(0xffe2b8); dl.intensity = 1.15; dl.shadow.bias = -0.0005; }
    sc.add(gokMesh(), halkaMesh());
  }

  // ---------- duvarlar ----------
  const R = {
    kap: 0xe6d3aa, kai: 0x8f7050, pil: 0xd0ad80, mer: 0xd8bb8c, ahs: 0x5b3c24, ahs2: 0x7d5634, dem: 0x35312d,
    kir: 0xb5392a, tur: 0x1d7f87, lac: 0x2f4d8e, saf: 0xe3a234, kre: 0xece0c4, kap2: 0x2d2119, ker: 0xc99764,
  };
  const KUMAS = [R.kir, R.tur, R.lac];
  let FENER = []; // fener camlarının dünya konumları (decor tek mesh yapar)
  function wall(w, m, kenar) {
    const x = w[0], z = w[1], W = w[2], D = w[3], Hh = w[4], hy = Hh / 2;
    const ev = !kenar && Math.min(W, D) >= 3.5, bX = W >= D, Lw = bX ? W : D, Tw = bX ? D : W;
    const r = rng(Math.floor(x * 31 + z * 17 + W * 7 + D * 3 + 1000));
    // gövde: tam olarak BoxGeometry(W, Hh, D) · uv dünya metresi/3 (bütün duvarlarda aynı taş ölçeği), taban koyu
    const g = new T.BoxGeometry(W, Hh, D);
    const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, col = [];
    const tn = ev ? [1.05, 0.92, 0.82] : kenar ? [0.97, 0.93, 0.89] : [1.0, 0.96, 0.92];
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i), ax = Math.abs(nor.getX(i)), ay = Math.abs(nor.getY(i));
      if (ay > 0.5) uv.setXY(i, (px + x) / 3, (pz + z) / 3); else if (ax > 0.5) uv.setXY(i, (pz + z) / 3, (py + hy) / 3); else uv.setXY(i, (px + x) / 3, (py + hy) / 3);
      const f = py < 0 ? 0.74 : 1.02; col.push(tn[0] * f, tn[1] * f, tn[2] * f);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    const b = new T.Mesh(g, mat('duvar')); b.position.set(x, hy, z); b.castShadow = b.receiveShadow = true;

    const S = new Yapi(), Y = new Yapi(); // S: taş dokulu çocuklar · Y: düz renkli süsler (taç, ahşap, kumaş, demir)
    // duvar çerçevesi: a = uzunluk boyunca, o = kalınlık boyunca (yerel)
    const K = (Q, a, y, o, la, h, lb, c, ra) => bX ? Q.kutu(a, y, o, la, h, lb, c, ra || 0, 0, 0) : Q.kutu(o, y, a, lb, h, la, c, 0, 0, -(ra || 0));
    const Kd = (Q, a, y, o, la, h, lb, c, rn) => bX ? Q.kutu(a, y, o, la, h, lb, c, 0, 0, rn) : Q.kutu(o, y, a, lb, h, la, c, rn, 0, 0); // yüz normali etrafında dönük
    const kazik = (a, y, o, L, rr, c) => bX ? Y.sekil(GE().cyl6, a, y, o, rr * 2, L, rr * 2, c, PI / 2, 0, 0) : Y.sekil(GE().cyl6, o, y, a, rr * 2, L, rr * 2, c, 0, 0, PI / 2);
    const tc = (c, j) => ton(c, 1 + (r() - 0.5) * (j || 0.1));
    const mazgal = (Q, a, y, o, la, h, lb) => { K(Y, a, y, o, la, h, lb, tc(0xbe9466, 0.12)); K(Y, a, y + h / 2 + 0.04, o, la + 0.08, 0.08, lb + 0.08, tc(R.kap, 0.05)); };
    const fener = (a, y, s, yuz) => { // duvara asılı fener: demir kol + kafes, cam ayrı mesh
      const o = s * (yuz + 0.2);
      K(Y, a, y + 0.26, s * (yuz + 0.13), 0.05, 0.05, 0.26, R.dem);
      K(Y, a, y + 0.17, o, 0.24, 0.04, 0.24, R.dem); K(Y, a, y - 0.17, o, 0.24, 0.04, 0.24, R.dem);
      for (const da of [-0.1, 0.1]) for (const dob of [-0.1, 0.1]) K(Y, a + da, y, o + dob, 0.03, 0.34, 0.03, R.dem);
      if (bX) Y.sekil(GE().pir, a, y + 0.27, o, 0.3, 0.16, 0.3, R.dem, 0, PI / 4, 0); else Y.sekil(GE().pir, o, y + 0.27, a, 0.3, 0.16, 0.3, R.dem, 0, PI / 4, 0);
      FENER.push(bX ? [x + a, hy + y, z + o] : [x + o, hy + y, z + a]);
    };
    const sancak = (a, ytop, h, o, s, c) => { // asılı kumaş sancak: çubuk + kumaş + alt şerit + baklava
      const ob = s * (o + 0.025), w2 = 1.3;
      kazik(a, ytop + 0.05, s * (o + 0.06), 0.12, 0.05, R.dem);
      K(Y, a, ytop + 0.03, s * (o + 0.05), w2 + 0.2, 0.07, 0.07, R.ahs);
      K(Y, a, ytop - h / 2, ob, w2, h, 0.03, c);
      K(Y, a, ytop - h + 0.35, s * (o + 0.035), w2, 0.16, 0.03, R.saf);
      K(Y, a, ytop - 0.22, s * (o + 0.035), w2, 0.08, 0.03, R.saf);
      Kd(Y, a, ytop - h * 0.45, s * (o + 0.04), 0.5, 0.5, 0.03, R.kre, PI / 4);
      Kd(Y, a, ytop - h * 0.45, s * (o + 0.045), 0.28, 0.28, 0.03, c, PI / 4);
    };

    if (kenar) {
      // ---- dış sur: kaide, taç, mazgallar, burçlar, kapı ----
      const s = (bX ? z : x) < 0 ? 1 : -1, yuz = Tw / 2, top = hy;
      K(S, 0, -hy + 0.3, s * (yuz + 0.05), Lw, 0.6, 0.1, ton(R.kai, 1));
      K(S, 0, -hy + 0.2, -s * (yuz + 0.25), Lw + 1, 1.0, 0.5, ton(R.kai, 1));
      K(Y, 0, top + 0.1, 0, Lw + 0.3, 0.2, Tw + 0.24, R.kap);
      const burclar = []; // [a merkez, genişlik, yükseklik artışı, köşe mi]
      const kapi = !bX; // doğu ve batı surunda kale kapısı
      if (bX) { burclar.push([Lw / 2 + 1.6, 3.7, 3.0, 1], [-Lw / 2 - 1.6, 3.7, 3.0, 1]); for (const a of [-20, 0, 20]) burclar.push([a, 3.6, 2.2, 0]); }
      else { burclar.push([-4.4, 3.4, 2.6, 0], [4.4, 3.4, 2.6, 0], [-18, 3.6, 2.2, 0], [18, 3.6, 2.2, 0]); }
      const bos = (a, p) => !burclar.some((q) => Math.abs(a - q[0]) < q[1] / 2 + p) && !(kapi && Math.abs(a) < 2.8 + p);
      // mazgallar
      for (let a = -Lw / 2 + 0.8; a <= Lw / 2 - 0.8; a += 1.6) if (bos(a, 0.5)) mazgal(Y, a, top + 0.2 + 0.36, 0, 0.74, 0.72, Tw * 0.9);
      // iç yüz: plastırlar, ahşap kiriş uçları, fenerler
      for (let a = -Lw / 2 + 5; a < Lw / 2 - 3; a += 6) {
        if (!bos(a, 0.8)) continue;
        K(S, a, (-hy + 0.6 + hy - 0.05) / 2, s * (yuz + 0.06), 0.7, 2 * hy - 0.65, 0.12, tc(R.pil, 0.08));
        if (Math.round((a + 100) / 6) % 2 === 0) fener(a, 0.2, s, yuz + 0.12);
      }
      for (let a = -Lw / 2 + 1.1; a < Lw / 2 - 0.6; a += 1.2) if (bos(a, 0.2) && Math.abs(((a + Lw / 2 - 5) % 6 + 6) % 6) > 0.6 && Math.abs(((a + Lw / 2 - 5) % 6 + 6) % 6) < 5.4) kazik(a, top - 0.7, s * (yuz + 0.05), 0.2, 0.085, tc(R.ahs, 0.2));
      // burçlar: içeri 0.15 m taşar, dışarı uzanır
      burclar.forEach((q, k) => {
        const [a, la, ek, kose] = q, d0 = yuz + 0.15, d1 = yuz + (kose ? 4.2 : 2.6), lb = d0 + d1, oc = s * (d0 - lb / 2);
        const ht = Hh + ek;
        K(S, a, -hy + ht / 2 - 0.3, oc, la, ht + 0.6, lb, ton(0xf0e0d0, 0.96));
        K(Y, a, -hy + ht + 0.09, oc, la + 0.24, 0.18, lb + 0.24, R.kap);
        // burç mazgalları (çevre)
        const yt = -hy + ht + 0.18 + 0.35;
        for (let i = 0; i < 3; i++) { const aa = a - la / 2 + 0.35 + i * (la - 0.7) / 2; mazgal(Y, aa, yt, s * d0 - s * 0.2, 0.6, 0.7, 0.4); mazgal(Y, aa, yt, -s * d1 + s * 0.2, 0.6, 0.7, 0.4); }
        for (let i = 1; i < 3; i++) { const oo = s * d0 - s * i * lb / 3; mazgal(Y, a - la / 2 + 0.2, yt, oo, 0.4, 0.7, 0.6); mazgal(Y, a + la / 2 - 0.2, yt, oo, 0.4, 0.7, 0.6); }
        // iç yüzde ok mazgalı + sancak
        K(Y, a, -hy + ht - 1.3, s * (d0 + 0.012), 0.16, 0.9, 0.02, R.kap2);
        if (!kose) sancak(a, -hy + ht - 2.1, 2.6, d0, s, KUMAS[(k + (bX ? 0 : 1)) % 3]);
        else { // köşe burcunda bayrak direği
          const fa = a + (a > 0 ? -0.6 : 0.6), fo = oc;
          K(Y, fa, -hy + ht + 1.6, fo, 0.08, 3.2, 0.08, R.dem);
          K(Y, fa + (a > 0 ? -0.6 : 0.6), -hy + ht + 2.75, fo, 1.2, 0.7, 0.03, s > 0 ? R.kir : R.tur);
          K(Y, fa + (a > 0 ? -0.6 : 0.6), -hy + ht + 2.75, fo, 1.21, 0.14, 0.035, R.saf);
        }
      });
      if (kapi) { // kale kapısı: taş çerçeve, ahşap kanatlar, demir kuşaklar, üstte yüksek korkuluk
        K(S, -2.15, -hy + 1.95, s * (yuz + 0.07), 0.7, 3.9, 0.14, tc(R.pil)); K(S, 2.15, -hy + 1.95, s * (yuz + 0.07), 0.7, 3.9, 0.14, tc(R.pil));
        K(S, 0, top + 0.75, 0, 5.0, 1.5, Tw + 0.1, ton(0xf0e0d0, 0.96));
        K(Y, 0, top + 1.55, 0, 5.2, 0.16, Tw + 0.3, R.kap);
        for (const a of [-1.8, -0.6, 0.6, 1.8]) mazgal(Y, a, top + 1.95, 0, 0.6, 0.65, Tw * 0.9);
        K(Y, 0, -hy + 1.7, s * (yuz + 0.035), 3.6, 3.4, 0.07, R.ahs);
        for (let i = 0; i < 7; i++) K(Y, -1.55 + i * 0.52, -hy + 1.7, s * (yuz + 0.05), 0.04, 3.4, 0.04, ton(R.ahs, 0.7));
        for (const yy of [0.55, 1.7, 2.85]) K(Y, 0, -hy + yy, s * (yuz + 0.08), 3.6, 0.12, 0.1, R.dem);
        K(Y, 0, -hy + 1.7, s * (yuz + 0.08), 0.05, 3.4, 0.1, R.dem);
        K(Y, 0, -hy + 3.55, s * (yuz + 0.075), 4.4, 0.3, 0.15, R.ahs2);
        K(Y, 0, -hy + 1.7, -s * (yuz + 0.04), 3.6, 3.4, 0.08, R.ahs);
      }
    } else if (ev) {
      // ---- kerpiç yapı (Sahel üslubu): kaide, korkuluk, köşe sivrileri, toron kazıkları, kapı + tente, pencere ----
      K(S, 0, -hy + 0.225, 0, Lw + 0.16, 0.45, Tw + 0.16, ton(R.kai, 1.05));
      const pt = 0.32, ph = 0.45, yp = hy + ph / 2;
      K(S, 0, yp, Tw / 2 - pt / 2, Lw, ph, pt, ton(0xffe8d0, 1)); K(S, 0, yp, -Tw / 2 + pt / 2, Lw, ph, pt, ton(0xffe8d0, 1));
      K(S, Lw / 2 - pt / 2, yp, 0, pt, ph, Tw - 2 * pt, ton(0xffe8d0, 1)); K(S, -Lw / 2 + pt / 2, yp, 0, pt, ph, Tw - 2 * pt, ton(0xffe8d0, 1));
      K(Y, 0, hy + ph + 0.04, Tw / 2 - pt / 2, Lw + 0.06, 0.08, pt + 0.08, R.kap); K(Y, 0, hy + ph + 0.04, -Tw / 2 + pt / 2, Lw + 0.06, 0.08, pt + 0.08, R.kap);
      K(Y, Lw / 2 - pt / 2, hy + ph + 0.04, 0, pt + 0.08, 0.08, Tw, R.kap); K(Y, -Lw / 2 + pt / 2, hy + ph + 0.04, 0, pt + 0.08, 0.08, Tw, R.kap);
      const siv = (a, o) => { // köşe sivrisi: konik kerpiç + yuvarlak tepe
        const px = bX ? a : o, pz = bX ? o : a;
        Y.sekil(GE().govde, px, hy + 0.7, pz, 0.62, 1.4, 0.62, tc(R.ker, 0.08));
        Y.sekil(GE().tepe, px, hy + 1.4, pz, 0.52, 0.4, 0.52, tc(R.ker, 0.08));
      };
      for (const sa of [-1, 1]) for (const so of [-1, 1]) siv(sa * (Lw / 2 - 0.26), so * (Tw / 2 - 0.26));
      if (Lw >= 7) for (const so of [-1, 1]) siv(0, so * (Tw / 2 - 0.26));
      // toron kazıkları (dört yüzde iki sıra)
      const sira = Hh >= 2.8 ? [hy - 0.75, hy - 1.85] : [hy - 0.7];
      for (const yy of sira) {
        for (let a = -Lw / 2 + 0.8; a < Lw / 2 - 0.5; a += 1.05) for (const so of [-1, 1]) kazik(a, yy, so * (Tw / 2 + 0.04), 0.22, 0.06, tc(R.ahs2, 0.25));
        for (let o = -Tw / 2 + 0.8; o < Tw / 2 - 0.5; o += 1.05) for (const sa of [-1, 1]) {
          const px = bX ? sa * (Lw / 2 + 0.04) : o, pz = bX ? o : sa * (Lw / 2 + 0.04);
          if (bX) Y.sekil(GE().cyl6, px, yy, pz, 0.12, 0.22, 0.12, tc(R.ahs2, 0.25), 0, 0, PI / 2); else Y.sekil(GE().cyl6, px, yy, pz, 0.12, 0.22, 0.12, tc(R.ahs2, 0.25), PI / 2, 0, 0);
        }
      }
      // kapı: oyun alanının ortasına bakan uzun yüz (merkez yapıda iki yan)
      const kapilar = (Math.abs(x) < 1 && Math.abs(z) < 1) ? [[1, 'x'], [-1, 'x']] : [[Math.abs(x) > Math.abs(z) ? (x > 0 ? -1 : 1) : (z > 0 ? -1 : 1), Math.abs(x) > Math.abs(z) ? 'x' : 'z']];
      kapilar.forEach(([sg, ek], k) => {
        // kapının bulunduğu yüz: dünya ekseni ek, işaret sg
        const fx = ek === 'x', yz = fx ? W / 2 : D / 2, L = fx ? D : W;
        const P = (u, y, o, lu, h, lo, c, rr) => fx ? Y.kutu(sg * (yz + o), y, u, lo, h, lu, c, 0, 0, rr ? -sg * rr : 0) : Y.kutu(u, y, sg * (yz + o), lu, h, lo, c, rr ? sg * rr : 0, 0, 0);
        const dh = Math.min(2.2, Hh - 0.6);
        P(0, -hy + dh / 2, 0.02, 1.25, dh, 0.04, R.kap2);
        P(0, -hy + dh + 0.1, 0.06, 1.9, 0.18, 0.12, R.ahs);
        P(-0.68, -hy + dh / 2, 0.04, 0.12, dh, 0.08, R.ahs2); P(0.68, -hy + dh / 2, 0.04, 0.12, dh, 0.08, R.ahs2);
        const cc = KUMAS[(k + Math.abs(Math.round(x + z))) % 3];
        for (let i = 0; i < 5; i++) P(-0.9 + i * 0.45, -hy + dh + 0.42, 0.075, 0.45, 0.32, 0.03, i % 2 ? R.kre : cc, 0.95);
        if (L >= 5 && Hh >= 2.6) for (const u of [-L / 2 + 0.9, L / 2 - 0.9]) { P(u, -hy + 2.0, 0.02, 0.5, 0.55, 0.04, R.kap2); P(u, -hy + 1.68, 0.06, 0.7, 0.08, 0.12, R.ahs2); }
      });
    } else {
      // ---- iç kale duvarı: kaide, köşe taşları, plastırlar, taç, alçak mazgallar ----
      K(S, 0, -hy + 0.25, 0, Lw + 0.16, 0.5, Tw + 0.16, ton(R.kai, 1));
      for (let yy = -hy + 0.5; yy < hy - 0.3; yy += 0.9) for (const sa of [-1, 1]) for (const so of [-1, 1]) K(S, sa * (Lw / 2 - 0.21), yy + 0.24, so * (Tw / 2 - 0.21), 0.5, 0.42, 0.5, ton(0xfff0dc, 1.03));
      const np = Math.max(1, Math.round(Lw / 3.4));
      for (let i = 1; i < np; i++) { const a = -Lw / 2 + i * Lw / np; for (const so of [-1, 1]) K(S, a, 0.25, so * (Tw / 2 + 0.05), 0.55, 2 * hy - 0.6, 0.1, tc(R.pil, 0.06)); }
      K(Y, 0, hy + 0.08, 0, Lw + 0.2, 0.16, Tw + 0.2, R.kap);
      if (Lw >= 10) for (let a = -Lw / 2 + 0.6; a <= Lw / 2 - 0.5; a += 1.5) mazgal(Y, a, hy + 0.16 + 0.2, 0, 0.62, 0.4, Tw * 0.55);
      if (Hh >= 3) for (let i = 0; i < np; i++) { const a0 = -Lw / 2 + i * Lw / np; for (let a = a0 + 0.55; a < a0 + Lw / np - 0.4; a += 0.8) for (const so of [-1, 1]) kazik(a, hy - 0.55, so * (Tw / 2 + 0.04), 0.2, 0.07, tc(R.ahs, 0.2)); }
      if (Lw >= 10) { const so = r() < 0.5 ? -1 : 1; sancak(-Lw / 4, hy - 0.3, 2.0, Tw / 2, so, KUMAS[Math.floor(r() * 3)]); fener(Lw / 4, 0.4, -so, Tw / 2); }
      else if (Lw >= 6) fener(0, 0.4, r() < 0.5 ? -1 : 1, Tw / 2);
    }
    if (!S.bos()) { for (let i = 0; i < S.U.length; i++) S.U[i] /= 3; const sm = S.mesh(mat('duvar')); sm.castShadow = sm.receiveShadow = true; b.add(sm); }
    if (!Y.bos()) { const ym = Y.mesh(mat('sus')); ym.castShadow = ym.receiveShadow = true; b.add(ym); }
    return b;
  }

  // ---------- gözetleme kuleleri ----------
  // Çarpışma: mkTowers ile birebir aynı parçalar (platform 7×7×0.5, rampa, 4 direk), tek birleşik mesh'te.
  function towers(sc, m) {
    const out = [], gs = [];
    m.tw.forEach((t, k) => {
      const H = t[2], L = H * 2.8, g = new T.Group(), r = rng(300 + k);
      g.position.set(t[0], 0, t[1]); g.rotation.y = [0, PI, -PI / 2, PI / 2][t[3]];
      const C = new Yapi(), D = new Yapi(), tc = (c, j) => ton(c, 1 + (r() - 0.5) * (j || 0.12));
      const rl = Math.hypot(H, L), ra = -Math.atan2(H, L);
      C.kutu(0, H - 0.25, 0, 7, 0.5, 7, ton(0xb98250, 1));
      C.kutu(3.5 + L / 2, H / 2 - 0.16, 0, rl, 0.3, 3, ton(0xb07a46, 1), 0, 0, ra);
      for (const c of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) C.sekil(GE().cyl8, c[0], H / 2, c[1], 0.7, H, 0.7, ton(0x8a6040, 1), 0, 0, 0, [2.2, H, 1]);
      const cm = C.mesh(mat('kule')); cm.castShadow = cm.receiveShadow = true; g.add(cm); out.push(cm);
      // süsler (çarpışmasız): taş ayaklar, kirişler, payandalar, korkuluk, rampa çıtaları, gölgelik, bayrak
      const W1 = 0x5a3a22, W2 = 0x74502f, cc = [R.kir, R.tur, R.lac][k % 3];
      const top = (u) => H / 2 - 0.16 - (u - 3.5 - L / 2) * H / L + 0.15 * Math.sqrt(1 + (H / L) * (H / L));
      for (const c of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) { D.kutu(c[0], 0.3, c[1], 1.0, 0.9, 1.0, tc(0xa48a68)); D.kutu(c[0], 0.78, c[1], 0.86, 0.08, 0.86, tc(0xcdb48a)); }
      for (const s of [-1, 1]) { D.kutu(0, H - 0.63, s * 3, 7.0, 0.26, 0.26, W1); D.kutu(s * 3, H - 0.63, 0, 0.26, 0.26, 7.0, W1); }
      for (const z0 of [-1.5, 0, 1.5]) D.kutu(0, H - 0.6, z0, 6.0, 0.2, 0.16, W2);
      for (const c of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) {
        D.kiris(new T.Vector3(c[0], H - 2.3, c[1]), new T.Vector3(c[0] - Math.sign(c[0]) * 1.8, H - 0.7, c[1]), 0.16, W2);
        D.kiris(new T.Vector3(c[0], H - 2.3, c[1]), new T.Vector3(c[0], H - 0.7, c[1] - Math.sign(c[1]) * 1.8), 0.16, W2);
        for (const yy of [1.2, H - 1.2]) D.sekil(GE().cyl8, c[0], yy, c[1], 0.76, 0.1, 0.76, R.dem);
      }
      // korkuluk: rampa yönü (+x) ortası açık
      const E = 3.42, ust = H + 1.0, orta = H + 0.55;
      const dikme = (x, z, h) => D.kutu(x, H + h / 2, z, 0.11, h, 0.11, W1);
      for (const p of [-1.7, 0, 1.7]) { dikme(-E, p, 1.0); dikme(p, E, 1.0); dikme(p, -E, 1.0); }
      dikme(E, -1.75, 1.0); dikme(E, 1.75, 1.0);
      for (const yy of [ust, orta]) {
        D.kutu(-E, yy, 0, 0.08, 0.08, 6.9, W2); D.kutu(0, yy, E, 6.9, 0.08, 0.08, W2); D.kutu(0, yy, -E, 6.9, 0.08, 0.08, W2);
        D.kutu(E, yy, -2.6, 0.08, 0.08, 1.75, W2); D.kutu(E, yy, 2.6, 0.08, 0.08, 1.75, W2);
      }
      // rampa korkuluğu + çıtalar
      const u1 = 3.5 + L - 0.4;
      for (const s of [-1, 1]) {
        for (let u = 3.5 + 1.8; u < u1; u += 2.6) D.kutu(u, top(u) + 0.45, s * 1.42, 0.08, 0.9, 0.08, W1);
        D.kiris(new T.Vector3(3.4, H + 0.95, s * 1.42), new T.Vector3(u1, top(u1) + 0.9, s * 1.42), 0.07, W2);
      }
      for (let u = 4.0; u < 3.5 + L - 0.3; u += 0.62) D.kutu(u, top(u) + 0.025, 0, 0.09, 0.05, 2.8, W1, 0, 0, ra);
      // gölgelik: köşe direkleri, piramit kumaş, saçak, bayrak
      for (const c of [[-E, -E], [E, -E], [-E, E], [E, E]]) D.kutu(c[0], H + 1.7, c[1], 0.13, 3.4, 0.13, W1);
      D.sekil(GE().pir, 0, H + 3.4 + 0.62, 0, 10.7, 1.24, 10.7, R.kre, 0, PI / 4, 0);
      for (const s of [-1, 1]) { D.kutu(0, H + 3.28, s * 3.78, 7.6, 0.3, 0.04, cc); D.kutu(s * 3.78, H + 3.28, 0, 0.04, 0.3, 7.6, cc); }
      for (const s of [-1, 1]) { D.kutu(0, H + 3.12, s * 3.79, 7.6, 0.05, 0.05, R.saf); D.kutu(s * 3.79, H + 3.12, 0, 0.05, 0.05, 7.6, R.saf); }
      D.kutu(0, H + 5.0, 0, 0.06, 1.6, 0.06, R.dem); D.kutu(0.42, H + 5.55, 0, 0.8, 0.46, 0.03, cc); D.kutu(0.42, H + 5.38, 0, 0.8, 0.08, 0.035, R.saf);
      const dm = D.mesh(mat('sus')); dm.castShadow = dm.receiveShadow = true; g.add(dm);
      gs.push(g);
    });
    gs.forEach((g) => sc.add(g));
    return out;
  }

  // ---------- dekor ----------
  function kuleIci(m, x, z, p) { // nokta bir kulenin platform/rampa izinde mi?
    for (const t of m.tw) {
      const H = t[2], L = H * 2.8; let u = x - t[0], v = z - t[1];
      if (t[3] == 1) u = -u; else if (t[3] == 2) [u, v] = [v, u]; else if (t[3] == 3) [u, v] = [-v, u];
      if ((Math.abs(u) < 3.5 + p && Math.abs(v) < 3.5 + p) || (u >= 3.5 - p && u <= 3.5 + L + p && Math.abs(v) < 1.5 + p)) return true;
    }
    return false;
  }
  Yapi.prototype.silindir = function (g, a, b, r0, col) { // a→b ekseninde silindir
    const d = new T.Vector3().subVectors(b, a), L = d.length();
    _q.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
    _m.compose(new T.Vector3().addVectors(a, b).multiplyScalar(0.5), _q, _s.set(r0 * 2, L, r0 * 2));
    return this.ekle(g, _m, col);
  };
  function palmiye(O, r, x, z, h, egim, yon) {
    const pt = (t) => new T.Vector3(x + Math.cos(yon) * egim * h * t * t, t * h, z + Math.sin(yon) * egim * h * t * t);
    for (let i = 0; i < 6; i++) O.silindir(GE().govde, pt(i / 6), pt((i + 1) / 6), 0.26 - i * 0.022, ton(i % 2 ? 0x7a5a3a : 0x67492f, 0.95 + r() * 0.1));
    const tp = pt(1);
    const yesil = [0x4d7a30, 0x5a8836, 0x66923b, 0x7b9a40, 0x948a48];
    for (let j = 0; j < 10; j++) {
      const L = 2.6 + r() * 1.4, a = j / 10 * PI * 2 + r() * 0.4;
      O.ekle(GE().yaprak, mtx(tp.x, tp.y, tp.z, L, L * 0.9, L * 1.25, 0, a, (r() - 0.35) * 0.5), yesil[Math.floor(r() * (j % 4 ? 4 : 5))]);
    }
    for (let j = 0; j < 4; j++) { const a = j * 1.7; O.sekil(GE().kaya, tp.x + Math.cos(a) * 0.22, tp.y - 0.25, tp.z + Math.sin(a) * 0.22, 0.24, 0.26, 0.24, 0x5b4024); }
  }
  function cadir(O, r, x, z, yon, L, W, H, c1, c2) { // bedevi çadırı: A çatı, koyu yün, açık çizgiler, direkler
    const P = new T.Matrix4().makeRotationY(yon).setPosition(x, 0, z), M2 = new T.Matrix4();
    const kp = (px, py, pz, sx, sy, sz, c, rx) => O.ekle(GE().box, M2.multiplyMatrices(P, mtx(px, py, pz, sx, sy, sz, rx || 0, 0, 0)), c, [sx, sy, sz]);
    const a = Math.atan2(H, W / 2), sl = Math.hypot(H, W / 2);
    for (const s of [-1, 1]) {
      kp(0, H / 2, s * W / 4, L, 0.08, sl, c1, s * a);
      for (const f of [-0.3, 0.05, 0.4]) kp(f * L, H / 2 + 0.05, s * W / 4, 0.3, 0.06, sl, c2, s * a);
    }
    kp(-L / 2 + 0.1, H * 0.45, 0, 0.06, H * 0.9, W * 0.5, ton(c1, 0.8));
    for (const px of [-L / 2 - 0.3, L / 2 + 0.3]) kp(px, H / 2 + 0.1, 0, 0.1, H + 0.2, 0.1, 0x5a3a22);
    kp(L / 2 + 0.9, 0.04, 0, 2.2, 0.06, 1.6, R.kir);
  }
  function harabe(O, r, x, z, rad, h) { // yıkık yuvarlak kule
    const tas = 0xb39065;
    O.sekil(GE().cyl10, x, h / 2 - 0.3, z, rad * 2, h + 0.6, rad * 2, ton(tas, 0.95));
    O.sekil(GE().cyl10, x, 0.4, z, rad * 2 + 0.5, 1.2, rad * 2 + 0.5, ton(tas, 0.75));
    for (let i = 0; i < 10; i++) {
      if (r() < 0.3) continue; const a = i / 10 * PI * 2, mh = 0.4 + r() * 1.6;
      O.kutu(x + Math.cos(a) * (rad - 0.3), h + mh / 2, z + Math.sin(a) * (rad - 0.3), 0.9, mh, 0.6, ton(tas, 0.9 + r() * 0.15), 0, -a, 0);
    }
    O.kutu(x + rad - 0.05, 1.2, z, 0.2, 2.2, 1.1, 0x2d2119);
    for (let i = 0; i < 8; i++) { const a = r() * PI * 2, d = rad + 0.5 + r() * 2.5, s = 0.5 + r() * 1.1; O.sekil(GE().kaya, x + Math.cos(a) * d, s * 0.25, z + Math.sin(a) * d, s, s * 0.7, s * 1.2, ton(tas, 0.85 + r() * 0.2), r(), r() * 3, r()); }
  }
  function butte(O, r, x, z, rad, h) { // katmanlı kaya kütlesi
    const renk = [0xb3724f, 0xc2875b, 0xb97b54, 0xc99363];
    const sq = 0.8 + r() * 0.2, ry = r() * 3;
    O.sekil(GE().etek, x, h * 0.2, z, rad * 2.9, h * 0.4, rad * 2.9 * sq, ton(0xc08a5c, 1), 0, ry, 0);
    let y = h * 0.3;
    for (let i = 0; i < 4; i++) { const lh = h * 0.7 / 4 * (0.85 + r() * 0.3), rr = rad * Math.pow(0.956, i); O.sekil(GE().kat, x, y + lh / 2, z, rr * 2, lh, rr * 2 * sq, ton(renk[i % 4], 0.97 + r() * 0.06), 0, ry, 0); y += lh; }
    O.sekil(GE().cyl8, x, y + 0.1, z, rad * 2 * Math.pow(0.956, 4) * 0.98, 0.2, rad * 2 * Math.pow(0.956, 4) * 0.98 * sq, ton(0xc9946a, 1), 0, ry, 0);
    for (let i = 0; i < 10; i++) { const a = r() * PI * 2, d = rad + r() * 3, s = 0.8 + r() * 2; O.sekil(GE().kaya, x + Math.cos(a) * d, s * 0.2, z + Math.sin(a) * d, s, s * 0.6, s, ton(renk[i % 4], 0.9), r(), r() * 3, r()); }
  }
  function decor(sc, m, ctx) {
    ctx = ctx || {};
    const aw = ctx.aw || [];
    // zemin shader'ı için temas gölgesi kutuları: duvarlar + kule direkleri
    let n = 0; const put = (x, z, hx, hz) => { if (n < 40) ZU.uB.value[n++].set(x, z, hx, hz); };
    aw.forEach((w) => put(w[0], w[1], w[2] / 2, w[3] / 2));
    m.tw.forEach((t) => { for (const c of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) put(t[0] + c[0], t[1] + c[1], 0.3, 0.3); });
    ZU.uN.value = n;

    // dış kum zemini
    const dz = new T.Mesh(new T.PlaneGeometry(300, 260), mat('diszemin')); dz.rotation.x = -PI / 2; dz.position.y = -0.06; sc.add(dz);

    // dışarıdaki her şey tek birleşik mesh (gölge yok)
    const O = new Yapi(), r = rng(77);
    const KUM = [0xc29e6a, 0xba9662, 0xc8a573, 0xb38e5b];
    for (let i = 0; i < 46; i++) {
      const a = r() * PI * 2, rx = 50 + r() * 30, x = Math.cos(a) * rx * 1.1, z = Math.sin(a) * rx * 0.9;
      if (Math.abs(x) < 49 && Math.abs(z) < 39) continue;
      if (Math.hypot(x + 58, z - 6) < 14) continue;
      O.sekil(GE().tumsek, x, -0.2, z, 18 + r() * 24, 2.0 + r() * 4.0, 10 + r() * 12, KUM[i % 4], 0, r() * PI, 0);
    }
    // sur diplerine yığılmış kum
    for (let i = 0; i < 24; i++) {
      const s = i % 4, t = r() - 0.5, len = 5 + r() * 7, hh = 0.6 + r() * 0.9, wd = 2.4 + r() * 2;
      const x = s < 2 ? t * 76 : (s === 2 ? -1 : 1) * (41.1 + wd / 2), z = s < 2 ? (s === 0 ? -1 : 1) * (31.1 + wd / 2) : t * 56;
      O.sekil(GE().tumsek, x, -0.1, z, s < 2 ? len : wd * 1.4, hh, s < 2 ? wd * 1.4 : len, KUM[(i + 1) % 4]);
    }
    // batı vahası: su, kıyı, sazlar, palmiyeler, çadırlar, kuyu
    const vx = -58, vz = 6;
    O.sekil(GE().cyl10, vx, -0.03, vz, 16, 0.1, 11, 0x9a7b56);
    O.sekil(GE().cyl10, vx, 0.0, vz, 13, 0.1, 8.5, 0x2a8a9a);
    O.sekil(GE().cyl10, vx + 1, 0.01, vz - 0.5, 8, 0.1, 5, 0x3aa5b0);
    for (let i = 0; i < 18; i++) { const a = r() * PI * 2; O.sekil(GE().pir, vx + Math.cos(a) * (6.6 + r()), 0.5, vz + Math.sin(a) * (4.4 + r() * 0.8), 0.25, 1.0 + r() * 0.8, 0.25, i % 3 ? 0x5c7d36 : 0x7d8f45, 0, r(), (r() - 0.5) * 0.3); }
    for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 + r() * 0.4, d = 1 + r() * 0.35; palmiye(O, r, vx + Math.cos(a) * 9 * d, vz + Math.sin(a) * 6.5 * d, 6.5 + r() * 4, 0.12 + r() * 0.18, a + (r() - 0.5)); }
    cadir(O, r, -52, -9, 0.3, 5, 4, 2.0, 0x3b2a20, 0xd9c7a2);
    cadir(O, r, -63, -6, -0.4, 6, 4.4, 2.2, 0xe2d4b4, 0xb5392a);
    cadir(O, r, -50, 19, 1.2, 4.5, 3.6, 1.9, 0x4a3426, 0xe3a234);
    O.sekil(GE().cyl10, -50, 0.45, 9, 1.6, 0.9, 1.6, 0xa58b68); O.sekil(GE().cyl10, -50, 0.92, 9, 1.3, 0.06, 1.3, 0x2a5f6a);
    O.kutu(-50.75, 1.3, 9, 0.12, 1.8, 0.12, 0x5a3a22); O.kutu(-49.25, 1.3, 9, 0.12, 1.8, 0.12, 0x5a3a22); O.kutu(-50, 2.2, 9, 1.8, 0.12, 0.12, 0x5a3a22);
    // kuzey ve doğu palmiye kümeleri, kamp
    for (const [px, pz, k] of [[12, 44, 5], [30, 47, 3], [-24, 46, 4], [56, -18, 4], [54, 24, 3], [-20, -46, 3], [22, -47, 4]])
      for (let i = 0; i < k; i++) palmiye(O, r, px + (r() - 0.5) * 9, pz + (r() - 0.5) * 6, 6 + r() * 4.5, 0.1 + r() * 0.2, r() * PI * 2);
    cadir(O, r, 52, 6, 1.4, 5.5, 4.2, 2.1, 0x3b2a20, 0xece0c4);
    cadir(O, r, 55, -4, 1.9, 4.6, 3.8, 1.9, 0xe2d4b4, 0x1d7f87);
    cadir(O, r, 6, 40, 0.1, 5, 4, 2, 0x4a3426, 0xb5392a);
    // yıkık kuleler, kaya kütleleri, eski sur kalıntıları
    harabe(O, r, -52, -40, 2.6, 8); harabe(O, r, 56, 40, 2.3, 6.5); harabe(O, r, -46, 44, 2.0, 5);
    butte(O, r, 40, -52, 7, 14); butte(O, r, -12, -60, 5, 9); butte(O, r, 66, 30, 6, 11); butte(O, r, -30, 60, 6, 12);
    for (const [x0, z0, L, a] of [[-48, 30, 9, 0.4], [46, -36, 10, -0.3], [8, -40, 8, 0.1], [62, 6, 7, 1.4]]) {
      for (let i = 0; i < 6; i++) { const t = (i / 5 - 0.5) * L, hh = 0.8 + r() * 2.2; O.kutu(x0 + Math.cos(a) * t, hh / 2 - 0.2, z0 + Math.sin(a) * t, L / 6 + 0.05, hh, 1.0, ton(0xb39065, 0.85 + r() * 0.2), 0, -a, 0); }
    }
    for (let i = 0; i < 60; i++) { // dağınık kayalar
      const a = r() * PI * 2, d = 47 + r() * 40, x = Math.cos(a) * d * 1.05, z = Math.sin(a) * d * 0.85, s = 0.4 + r() * 1.4;
      if (Math.abs(x) < 43 && Math.abs(z) < 33) continue;
      O.sekil(GE().kaya, x, s * 0.2, z, s, s * 0.6, s * 1.1, ton(0xa8805a, 0.85 + r() * 0.25), r(), r() * 3, r());
    }
    if (!O.bos()) { const om = O.mesh(mat('dis')); om.receiveShadow = false; sc.add(om); }

    // içeride duvar diplerine dayalı kum torbaları, sandıklar, variller (derinlik < 0.4 m)
    const I = new Yapi(), F = new Yapi(), ri = rng(91);
    const dolu = (x, z, ex) => aw.some((w) => Math.abs(x - w[0]) < w[2] / 2 + ex && Math.abs(z - w[1]) < w[3] / 2 + ex);
    const torbalar = (cx, cz, nx, nz, L) => { // (nx,nz): duvardan dışa normal; L: yığın boyu
      const tx = -nz, tz = nx, yaw = Math.atan2(-tz, tx);
      for (let row = 0; row < 3; row++) {
        const cnt = Math.floor(L / 0.6) - row, off = row === 1 ? 0.3 : 0;
        for (let i = 0; i < cnt; i++) {
          const t = -L / 2 + 0.32 + off + i * 0.6 + (row === 2 ? 0.3 : 0), d = row === 2 ? 0.17 : 0.19;
          I.sekil(GE().torba, cx + tx * t + nx * d, 0.12 + row * 0.21, cz + tz * t + nz * d, 0.6, 0.25, 0.34, ton(ri() < 0.5 ? 0xa8946a : 0x968458, 0.92 + ri() * 0.16), 0, yaw + (ri() - 0.5) * 0.15, 0);
        }
      }
    };
    const sandik = (cx, cz, nx, nz, k) => {
      const yaw = Math.atan2(nx, nz);
      for (let i = 0; i < k; i++) {
        const s = 0.36, x = cx - nz * i * 0.4, z = cz + nx * i * 0.4, y = s / 2 + (i === 2 ? s : 0), xx = i === 2 ? cx - nz * 0.2 : x, zz = i === 2 ? cz + nx * 0.2 : z;
        I.kutu(xx + nx * 0.19, y, zz + nz * 0.19, s, s, s, ton(0x8a6038, 0.9 + ri() * 0.2), 0, yaw, 0);
        I.kutu(xx + nx * 0.19, y, zz + nz * 0.19, s + 0.02, 0.05, s + 0.02, 0x4e3420, 0, yaw, 0);
      }
    };
    const varil = (cx, cz, nx, nz) => {
      const x = cx + nx * 0.2, z = cz + nz * 0.2, c = ri() < 0.5 ? 0x2f5d6e : 0x8a3b2a;
      I.sekil(GE().cyl10, x, 0.29, z, 0.38, 0.58, 0.38, c);
      for (const yy of [0.12, 0.46]) I.sekil(GE().cyl10, x, yy, z, 0.4, 0.04, 0.4, 0x2c2a28);
    };
    for (let k = 4; k < aw.length; k++) {
      const w = aw[k], faces = [];
      if (w[3] >= 2) { faces.push([w[0] + w[2] / 2, w[1], 1, 0, w[3]]); faces.push([w[0] - w[2] / 2, w[1], -1, 0, w[3]]); }
      if (w[2] >= 2) { faces.push([w[0], w[1] + w[3] / 2, 0, 1, w[2]]); faces.push([w[0], w[1] - w[3] / 2, 0, -1, w[2]]); }
      for (let f = 0; f < faces.length; f++) {
        if (ri() > 0.42) continue;
        const [fx, fz, nx, nz, len] = faces[f], t = (ri() - 0.5) * Math.max(0, len - 3.2), cx = fx - nz * t, cz = fz + nx * t, L = 2.4;
        const ok = [-L / 2 - 0.4, 0, L / 2 + 0.4].every((s) => { const px = cx - nz * s + nx * 0.25, pz = cz + nx * s + nz * 0.25; return !dolu(px, pz, 0.05) && !kuleIci(m, px, pz, 0.4) && Math.abs(px) < 39.5 && Math.abs(pz) < 29.5; });
        if (!ok) continue;
        const tip = ri();
        if (tip < 0.55) torbalar(cx, cz, nx, nz, L); else if (tip < 0.8) sandik(cx, cz, nx, nz, 3); else { varil(cx - nz * 0.3, cz + nx * 0.3, nx, nz); varil(cx + nz * 0.25, cz - nx * 0.25, nx, nz); }
      }
    }
    // doğuş noktalarının yanında sur dibinde siper torbaları
    for (const s of [-1, 1]) for (const zz of [-8, 8]) torbalar(s * 39.95, zz, -s, 0, 3.0);
    if (!I.bos()) { const im = I.mesh(mat('sus')); im.castShadow = im.receiveShadow = true; sc.add(im); }
    // fener camları (tek mesh)
    for (const p of FENER) F.kutu(p[0], p[1], p[2], 0.16, 0.28, 0.16, 0xffffff);
    FENER = [];
    if (!F.bos()) sc.add(F.mesh(mat('isik')));
  }

  // ---------- kayıt ----------
  const guv = (f, ad) => function () { try { return f.apply(null, arguments); } catch (e) { console.error('Çöl Kalesi ' + ad, e); return undefined; } };
  const eskiAtmo = atmo;
  window.EYM.maps[0] = {
    atmo: guv(function (sc, m, dl) { FENER = []; return eskiAtmo(sc, m, dl); }, 'atmo'),
    floor: guv(floor, 'floor'),
    wall: guv(wall, 'wall'),
    towers: guv(towers, 'towers'),
    decor: guv(decor, 'decor'),
  };
})();
