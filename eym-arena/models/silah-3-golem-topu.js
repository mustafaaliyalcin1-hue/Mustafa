// Eym Dr. Arena 3D · Golem Topu (Taramalı türü t=3, Mitik, varyant v=18) modeli.
// Taş Golem'in kolundaki topun elde taşınan hâli: oyma taş bloklar (aralarından magma çekirdeği görünür), demir kelepçeler,
// taş kabza, önde dönen 4 namlulu kısa top (taş tambur + dövme demir namlular, kızgın namlu ağızları).
// silah-3-taramali.js'den SONRA yüklenir ve EYM.guns[3]'ü sarmalar: v=18 bu model, diğer varyantlar taramalı tüfeğe gider.
// Koordinatlar metre; namlu −Z, +Y yukarı, kabza orijine yakın (taramalı tüfekle aynı düzen). Namlu demeti ekseni y = BY.
// Kendi malzemeleri: taş (dokulu, yosunlu, çatlakları parlayan), magma, demir, kızgın parıltı. Dokular kodla çizilir
// (CanvasTexture, sabit tohumlu rastgele, modül düzeyinde bir kez). Enderlik rengi (M.a) yalnızca çekirdeğin çevresindeki iki halkada.
// Ateş ederken (oyundaki namlu alevi görünürken) namlu demeti hızlanarak döner, magma daha çok parlar. Dosya asla hata fırlatmaz.
(function () {
  'use strict';
  try {
    if (!window.EYM || !window.THREE) return;
    const T = window.THREE;
    const EYM = window.EYM;
    if (!EYM.guns) EYM.guns = [];
    const BY = 0.012;   // döner namlu demetinin ekseni
    const MZ = -0.962;  // namlu ağzı (demetin önü)
    const RZ = -0.412;  // döner kısmın arka yüzü (taş tambur başlangıcı)

    // ---------- yardımcılar ----------
    const C = {}; // geometri önbelleği (bütün kopyalar aynı geometriyi paylaşır)
    const geo = (k, f) => C[k] || (C[k] = f());

    // sabit tohumlu rastgele (mulberry32) ve konumdan türeyen karma (aynı noktaya hep aynı sapma → dikiş açılmaz)
    function rng(seed) {
      let a = seed >>> 0;
      return () => {
        a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    function hsh(a, b, c, s) {
      let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 1274126177) ^ Math.imul(s + 1, -2048144777);
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      h ^= h >>> 16;
      return (h >>> 0) / 4294967296;
    }

    // 2B çizgi: [a,b] düz, [a,b,ka,kb] ikinci derece eğri. sx: ilk eksenin işareti
    function draw(o, pts, sx) {
      pts.forEach((p, i) => {
        if (!i) o.moveTo(p[0] * sx, p[1]);
        else if (p.length > 2) o.quadraticCurveTo(p[2] * sx, p[3], p[0] * sx, p[1]);
        else o.lineTo(p[0] * sx, p[1]);
      });
      return o;
    }
    function shape(pts, holes, sx) {
      const s = draw(new T.Shape(), pts, sx);
      (holes || []).forEach((h) => s.holes.push(draw(new T.Path(), h, sx)));
      return s;
    }
    // pahlı ekstrüzyon, kalınlık ekseninde ortalı (pah dış çizgiyi b kadar büyütür)
    function ext(sh, w, b, cs, bs) {
      const d = Math.max(1e-4, w - 2 * b);
      const g = new T.ExtrudeGeometry(sh, {
        depth: d, steps: 1, curveSegments: cs || 3, bevelEnabled: b > 0,
        bevelThickness: b, bevelSize: b, bevelOffset: 0, bevelSegments: bs || 1,
      });
      g.translate(0, 0, -d / 2);
      return g;
    }
    // yan profil (z, y) → X ekseninde w kalınlık; ön profil (x, y) → Z ekseninde d derinlik
    const side = (pts, w, b, holes, cs, bs) => { const g = ext(shape(pts, holes, -1), w, b, cs, bs); g.rotateY(Math.PI / 2); return g; };
    const face = (pts, d, b, holes, cs) => ext(shape(pts, holes, 1), d, b, cs);
    // Z ekseni boyunca torna: [yarıçap, ileri mesafe] (ileri = −Z)
    const lathe = (pts, seg) => { const g = new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1])), seg); g.rotateX(-Math.PI / 2); return g; };
    // X ekseni boyunca torna (yan çekirdek halkası): [yarıçap, x]
    const latheX = (pts, seg) => { const g = new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1])), seg); g.rotateZ(-Math.PI / 2); return g; };
    const at = (q, x, y, z, rx, ry, rz) => {
      const c = q.clone();
      if (rx) c.rotateX(rx);
      if (ry) c.rotateY(ry);
      if (rz) c.rotateZ(rz);
      c.translate(x || 0, y || 0, z || 0);
      return c;
    };
    // köşeleri yuvarlatılmış dikdörtgen (kelepçe, dipçik plakası)
    const rr = (hw, hh, r) => [[0, -hh], [hw - r, -hh], [hw, -hh + r, hw, -hh], [hw, hh - r], [hw - r, hh, hw, hh], [-hw + r, hh], [-hw, hh - r, -hw, hh], [-hw, -hh + r], [-hw + r, -hh, -hw, -hh]];

    // konuma bağlı sarsıntı: yontulmuş taş görünümü
    function jit(q, amp, sd) {
      const p = q.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const kx = Math.round(x * 1e4), ky = Math.round(y * 1e4), kz = Math.round(z * 1e4);
        p.setXYZ(i, x + (hsh(kx, ky, kz, sd) * 2 - 1) * amp, y + (hsh(kx, ky, kz, sd + 1) * 2 - 1) * amp, z + (hsh(kx, ky, kz, sd + 2) * 2 - 1) * amp);
      }
      return q;
    }
    // taş blok: bölmeli kutu → kenarlar ch kadar pahlanır, yüzeyler sarsılır, yer yer kırık (içe göçük) noktalar
    // tp: arka uçtaki (+Z) daralma oranı
    function rock(w, h, d, sd, amp, ch, seg, tp) {
      const q = new T.BoxGeometry(w, h, d, seg[0], seg[1], seg[2]).toNonIndexed();
      const p = q.attributes.position, hx = w / 2, hy = h / 2, hz = d / 2;
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const kx = Math.round(x * 1e4), ky = Math.round(y * 1e4), kz = Math.round(z * 1e4);
        const ax = Math.abs(x) / hx, ay = Math.abs(y) / hy, az = Math.abs(z) / hz;
        const q4 = (a) => a * a * a * a, mx = q4(Math.max(ay, az)), my = q4(Math.max(ax, az)), mz = q4(Math.max(ax, ay));
        const s = tp ? 1 + (tp - 1) * (z / hz + 1) / 2 : 1;
        const r = (n) => hsh(kx, ky, kz, sd * 7 + n) * 2 - 1;
        const chip = hsh(kx, ky, kz, sd * 7 + 5) < 0.14 ? amp * 2.2 : 0;
        const ix = Math.sign(x) * ax * ax * ax * ax, iy = Math.sign(y) * ay * ay * ay * ay, iz = Math.sign(z) * az * az * az * az;
        const il = Math.hypot(ix, iy, iz) || 1;
        x = (x - Math.sign(x) * ch * q4(ax) * mx) * s + r(1) * amp - ix / il * chip;
        y = (y - Math.sign(y) * ch * q4(ay) * my) * s + r(2) * amp - iy / il * chip;
        z = z - Math.sign(z) * ch * q4(az) * mz + r(3) * amp - iz / il * chip;
        p.setXYZ(i, x, y, z);
      }
      return q;
    }
    // birleştir (yalnızca konum) → düz (köşeli) normaller → kutu izdüşümlü UV (s: metre başına doku tekrarı)
    function merge(list, s) {
      const qs = list.map((q) => (q.index ? q.toNonIndexed() : q));
      let n = 0;
      qs.forEach((q) => { n += q.attributes.position.count; });
      const pos = new Float32Array(n * 3);
      let o = 0;
      qs.forEach((q) => { pos.set(q.attributes.position.array, o * 3); o += q.attributes.position.count; });
      const r = new T.BufferGeometry();
      r.setAttribute('position', new T.BufferAttribute(pos, 3));
      r.computeVertexNormals();
      boxUV(r, s);
      r.computeBoundingSphere();
      return r;
    }
    function boxUV(q, s) {
      const p = q.attributes.position.array, n = p.length / 9, uv = new Float32Array(n * 6);
      for (let t = 0; t < n; t++) {
        const o = t * 9;
        const ux = p[o + 3] - p[o], uy = p[o + 4] - p[o + 1], uz = p[o + 5] - p[o + 2];
        const vx = p[o + 6] - p[o], vy = p[o + 7] - p[o + 1], vz = p[o + 8] - p[o + 2];
        const nx = Math.abs(uy * vz - uz * vy), ny = Math.abs(uz * vx - ux * vz), nz = Math.abs(ux * vy - uy * vx);
        for (let k = 0; k < 3; k++) {
          const X = p[o + k * 3], Y = p[o + k * 3 + 1], Z = p[o + k * 3 + 2];
          let a, b;
          if (nx >= ny && nx >= nz) { a = Z; b = Y; } else if (ny >= nz) { a = X + 0.37; b = Z + 0.21; } else { a = X + 0.53; b = Y + 0.77; }
          uv[t * 6 + k * 2] = a * s;
          uv[t * 6 + k * 2 + 1] = b * s;
        }
      }
      q.setAttribute('uv', new T.BufferAttribute(uv, 2));
    }
    // köşe renkleri: yukarı bakan yüzlerde yosun, alttakiler biraz gölgeli
    function moss(q, sd) {
      const p = q.attributes.position.array, nr = q.attributes.normal.array, c = new Float32Array(p.length);
      for (let i = 0; i < p.length; i += 3) {
        const ny = nr[i + 1];
        const h = hsh(Math.round(p[i] * 70), Math.round(p[i + 1] * 70), Math.round(p[i + 2] * 70), sd);
        const m = Math.min(1, Math.max(0, (ny - 0.3) / 0.45)) * Math.max(0, h * 1.3 - 0.3);
        const ao = ny < -0.4 ? 0.7 : 1;
        c[i] = ao * (1 - m * 0.58);
        c[i + 1] = ao * (1 - m * 0.4);
        c[i + 2] = ao * (1 - m * 0.72);
      }
      q.setAttribute('color', new T.BufferAttribute(c, 3));
      return q;
    }

    // ---------- dokular (kodla çizilir, bir kez) ----------
    let TX = null;
    const cv = (n) => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
    const wrap = (n, f) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) f(i * n, j * n); }; // dikişsiz döşeme
    const blob = (x, px, py, r, c0, c1) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, c0); g.addColorStop(1, c1); x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r); };
    const line = (x, P, ox, oy) => { x.beginPath(); P.forEach((p, k) => (k ? x.lineTo(p[0] + ox, p[1] + oy) : x.moveTo(p[0] + ox, p[1] + oy))); x.stroke(); };
    function tex(c) { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t; }

    // taş: renk + aynı çatlakların parlayan hâli (emissive)
    function stoneTex(N) {
      const R = rng(4721), c = cv(N), x = c.getContext('2d'), e = cv(N), y = e.getContext('2d');
      x.fillStyle = '#7b756c'; x.fillRect(0, 0, N, N);
      y.fillStyle = '#000'; y.fillRect(0, 0, N, N);
      for (let i = 0; i < 44; i++) { // lekeler
        const px = R() * N, py = R() * N, r = 10 + R() * 44, a = 0.08 + R() * 0.14, v = R();
        const col = v < 0.45 ? '214,204,188' : v < 0.75 ? '52,46,40' : '104,90,70';
        wrap(N, (ox, oy) => blob(x, px + ox, py + oy, r, `rgba(${col},${a})`, `rgba(${col},0)`));
      }
      for (let i = 0; i < 2600; i++) { // kum tanesi
        const v = R(), a = 0.05 + R() * 0.1;
        x.fillStyle = v < 0.5 ? `rgba(20,16,12,${a})` : `rgba(235,228,215,${a * 0.8})`;
        x.fillRect(R() * N, R() * N, 1 + R() * 1.6, 1 + R() * 1.6);
      }
      x.lineCap = 'round';
      for (let i = 0; i < 70; i++) { // keski izleri
        const px = R() * N, py = R() * N, an = R() * Math.PI, l = 5 + R() * 12, dx = Math.cos(an) * l, dy = Math.sin(an) * l;
        wrap(N, (ox, oy) => {
          x.strokeStyle = 'rgba(30,26,22,0.22)'; x.lineWidth = 1.6; line(x, [[px, py], [px + dx, py + dy]], ox, oy);
          x.strokeStyle = 'rgba(230,222,205,0.14)'; x.lineWidth = 1; line(x, [[px + 1, py + 1], [px + dx + 1, py + dy + 1]], ox, oy);
        });
      }
      const MC = ['rgba(78,104,40,0.55)', 'rgba(98,128,52,0.5)', 'rgba(60,84,34,0.6)', 'rgba(124,146,66,0.45)'];
      for (let i = 0; i < 7; i++) { // yosun kümeleri
        const cx = R() * N, cy = R() * N, rad = 8 + R() * 16, D = [];
        for (let k = 0; k < 40; k++) { const a = R() * 6.283, d = Math.sqrt(R()) * rad; D.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1 + R() * 2.4, Math.floor(R() * 4)]); }
        wrap(N, (ox, oy) => D.forEach((d) => { x.fillStyle = MC[d[3]]; x.beginPath(); x.arc(d[0] + ox, d[1] + oy, d[2], 0, 6.283); x.fill(); }));
      }
      const K = []; // çatlaklar (dallanan rastgele yürüyüş)
      const walk = (px, py, an, n, w, gl) => {
        const P = [[px, py]];
        for (let k = 0; k < n; k++) {
          an += (R() - 0.5) * 0.9;
          const l = 4 + R() * 6;
          px += Math.cos(an) * l; py += Math.sin(an) * l; P.push([px, py]);
          if (n > 6 && R() < 0.18) walk(px, py, an + (R() < 0.5 ? 1 : -1) * (0.6 + R() * 0.6), Math.floor(n * 0.45), w * 0.7, gl);
        }
        K.push({ P, w, gl });
      };
      for (let i = 0; i < 8; i++) walk(R() * N, R() * N, R() * 6.283, 10 + Math.floor(R() * 12), 1, i % 2 === 0);
      x.lineJoin = 'round';
      K.forEach((k) => wrap(N, (ox, oy) => {
        x.strokeStyle = 'rgba(22,14,10,0.85)'; x.lineWidth = 3.2 * k.w; line(x, k.P, ox, oy);
        x.strokeStyle = k.gl ? 'rgba(150,50,12,0.95)' : 'rgba(40,26,18,0.9)'; x.lineWidth = 1.3 * k.w; line(x, k.P, ox, oy);
      }));
      y.lineCap = y.lineJoin = 'round';
      K.forEach((k) => {
        if (!k.gl) return;
        wrap(N, (ox, oy) => {
          y.shadowColor = '#ff3c00'; y.shadowBlur = 6; y.strokeStyle = '#ff5a12'; y.lineWidth = 2 * k.w; line(y, k.P, ox, oy);
          y.shadowBlur = 0; y.strokeStyle = '#ffc04a'; y.lineWidth = 0.9 * k.w; line(y, k.P, ox, oy);
        });
      });
      return { map: tex(c), glow: tex(e) };
    }
    // magma: parlak akış üstünde soğumuş kabuk plakaları (aralıkları parlar)
    function lavaTex(N) {
      const R = rng(9133), c = cv(N), x = c.getContext('2d');
      x.fillStyle = '#ff6a10'; x.fillRect(0, 0, N, N);
      for (let i = 0; i < 26; i++) {
        const px = R() * N, py = R() * N, r = 6 + R() * 22, hot = R() < 0.55, a = 0.5 + R() * 0.4;
        const col = hot ? '255,226,120' : '190,30,0';
        wrap(N, (ox, oy) => blob(x, px + ox, py + oy, r, `rgba(${col},${a})`, `rgba(${col},0)`));
      }
      const G = 5, cs = N / G, P = [];
      for (let i = 0; i < G; i++) { P.push([]); for (let j = 0; j < G; j++) P[i].push([(i + 0.5 + (R() - 0.5) * 0.7) * cs, (j + 0.5 + (R() - 0.5) * 0.7) * cs]); }
      const cor = (i, j) => { const p = P[i % G][j % G]; return [p[0] + (i >= G ? N : 0), p[1] + (j >= G ? N : 0)]; };
      for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
        const Q = [cor(i, j), cor(i + 1, j), cor(i + 1, j + 1), cor(i, j + 1)];
        const cx = (Q[0][0] + Q[1][0] + Q[2][0] + Q[3][0]) / 4, cy = (Q[0][1] + Q[1][1] + Q[2][1] + Q[3][1]) / 4;
        const f = 0.72 + R() * 0.12, poly = [];
        Q.forEach((q, k) => {
          const n = Q[(k + 1) % 4], mf = f * (0.86 + R() * 0.2);
          poly.push([cx + (q[0] - cx) * f, cy + (q[1] - cy) * f], [cx + ((q[0] + n[0]) / 2 - cx) * mf, cy + ((q[1] + n[1]) / 2 - cy) * mf]);
        });
        const sh = 30 + Math.floor(R() * 22), fill = `rgb(${sh + 14},${Math.floor(sh * 0.35)},${Math.floor(sh * 0.2)})`;
        wrap(N, (ox, oy) => {
          x.fillStyle = fill; x.beginPath();
          poly.forEach((p, k) => (k ? x.lineTo(p[0] + ox, p[1] + oy) : x.moveTo(p[0] + ox, p[1] + oy)));
          x.closePath(); x.fill();
        });
      }
      return tex(c);
    }
    // dövme demir: çekiç izleri, pas, çizikler
    function ironTex(N) {
      const R = rng(5309), c = cv(N), x = c.getContext('2d');
      x.fillStyle = '#5b5752'; x.fillRect(0, 0, N, N);
      for (let i = 0; i < 70; i++) {
        const px = R() * N, py = R() * N, r = 3 + R() * 7, a = 0.1 + R() * 0.12;
        wrap(N, (ox, oy) => {
          const g = x.createRadialGradient(px + ox - r * 0.3, py + oy - r * 0.3, 0, px + ox, py + oy, r);
          g.addColorStop(0, `rgba(200,196,188,${a})`); g.addColorStop(0.6, `rgba(30,28,26,${a})`); g.addColorStop(1, 'rgba(30,28,26,0)');
          x.fillStyle = g; x.fillRect(px + ox - r, py + oy - r, 2 * r, 2 * r);
        });
      }
      for (let i = 0; i < 14; i++) {
        const px = R() * N, py = R() * N, r = 6 + R() * 16, a = 0.22 + R() * 0.25;
        wrap(N, (ox, oy) => blob(x, px + ox, py + oy, r, `rgba(122,58,24,${a})`, 'rgba(122,58,24,0)'));
      }
      for (let i = 0; i < 1400; i++) { const a = 0.05 + R() * 0.1; x.fillStyle = R() < 0.5 ? `rgba(15,14,12,${a})` : `rgba(220,214,204,${a})`; x.fillRect(R() * N, R() * N, 1, 1); }
      x.lineCap = 'round';
      for (let i = 0; i < 24; i++) {
        const px = R() * N, py = R() * N, an = R() * Math.PI, l = 6 + R() * 18;
        wrap(N, (ox, oy) => { x.strokeStyle = 'rgba(225,220,210,0.13)'; x.lineWidth = 0.8; line(x, [[px, py], [px + Math.cos(an) * l, py + Math.sin(an) * l]], ox, oy); });
      }
      return tex(c);
    }
    function textures() {
      if (TX !== null) return TX;
      try {
        const s = stoneTex(256);
        TX = { stone: s.map, crack: s.glow, lava: lavaTex(128), iron: ironTex(128) };
      } catch (e) { TX = false; }
      return TX;
    }

    // ---------- geometri ----------
    const ST = 1 / 0.26, LV = 1 / 0.12, IR = 1 / 0.2; // doku tekrarı (metre başına)
    // arka gövde: dipçik bloğu, 3 taş blok, kabza
    const gStone = () => geo('stone', () => moss(merge([
      at(rock(0.086, 0.108, 0.092, 11, 0.0026, 0.007, [3, 3, 3], 0.88), 0, -0.004, 0.166, 0.02),
      at(rock(0.100, 0.128, 0.178, 21, 0.003, 0.006, [3, 4, 5]), 0, 0.010, 0.028, 0, 0, -0.02),
      at(rock(0.097, 0.122, 0.158, 31, 0.003, 0.006, [3, 4, 4]), 0, 0.009, -0.149, 0, 0, 0.045),
      at(rock(0.094, 0.118, 0.158, 41, 0.003, 0.006, [3, 4, 4]), 0, 0.011, -0.317, 0, -0.03, -0.03),
      jit(side([[0.052, -0.040], [0.118, -0.040], [0.124, -0.060], [0.166, -0.150], [0.170, -0.168], [0.158, -0.180], [0.112, -0.182], [0.102, -0.172], [0.094, -0.150], [0.084, -0.128], [0.078, -0.104], [0.070, -0.080], [0.058, -0.060]], 0.046, 0.006, null, 3, 2), 0.0012, 51),
    ], ST), 61));
    // magma çekirdeği: blokların içinden geçer, yalnızca aralıklardan görünür
    const gMagma = () => geo('magma', () => merge([at(new T.BoxGeometry(0.07, 0.084, 0.513), 0, 0.010, -0.1285)], LV));
    // yan çekirdek (golemin göğsündeki parlayan çekirdek gibi): orta bloğun iki yanından taşan magma kubbeleri
    const CX = 0.0505; // orta bloğun yan yüzü
    const gCore = () => geo('core', () => {
      const d = latheX([[0.0172, -0.006], [0.0172, 0.003], [0.0148, 0.0075], [0.009, 0.0108], [0, 0.012]], 12); // alttan üste: yüzler dışa bakar
      return merge([at(d, CX, 0.009, -0.149), at(d, -CX, 0.009, -0.149, 0, Math.PI, 0)], LV);
    });
    // çekirdek çevresindeki halkalar (enderlik rengi)
    const gBezel = () => geo('bezel', () => {
      const ring = latheX([[0.0168, -0.003], [0.0235, -0.003], [0.025, 0.0005], [0.0235, 0.004], [0.0168, 0.004]], 12);
      return merge([at(ring, CX + 0.001, 0.009, -0.149), at(ring, -CX - 0.001, 0.009, -0.149, 0, Math.PI, 0)], IR);
    });
    // demir: kelepçeler + perçinler, tetik korkuluğu, tetik, tambur yatağı, nişangâhlar, dipçik plakası
    const gIron = () => geo('iron', () => {
      const rivet = new T.SphereGeometry(0.0055, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2);
      const clamp = (hw, hh) => {
        const L = [face(rr(hw, hh, 0.012), 0.026, 0.002)];
        [-1, 1].forEach((sx) => [-1, 1].forEach((sy) => L.push(at(rivet, sx * (hw + 0.0005), sy * (hh - 0.026), 0, 0, 0, -sx * Math.PI / 2))));
        return merge(L, 1);
      };
      return merge([
        at(clamp(0.0565, 0.0705), 0, 0.010, 0.030, 0, 0, -0.02),
        at(clamp(0.0535, 0.0655), 0, 0.011, -0.330, 0, -0.03, -0.03),
        side([[0.062, -0.050], [-0.036, -0.050], [-0.036, -0.064], [-0.024, -0.094], [0.062, -0.094], [0.070, -0.086]], 0.014, 0.0015,
          [[[0.055, -0.060], [-0.028, -0.060], [-0.028, -0.066], [-0.018, -0.087], [0.057, -0.087]]]),
        side([[0.020, -0.052], [0.030, -0.052], [0.034, -0.066], [0.042, -0.078], [0.036, -0.080], [0.024, -0.068]], 0.008, 0.001),
        at(lathe([[0.044, 0], [0.050, 0.003], [0.050, 0.019], [0.044, 0.022]], 10), 0, BY, -0.392),
        at(face([[-0.012, 0.068], [0.012, 0.068], [0.012, 0.094], [0.004, 0.094], [0.004, 0.084], [-0.004, 0.084], [-0.004, 0.094], [-0.012, 0.094]], 0.008, 0), 0, 0, 0.085),
        at(face([[-0.006, 0.074], [0.006, 0.074], [0.003, 0.097], [-0.003, 0.097]], 0.01, 0), 0, 0, -0.33),
        at(face(rr(0.040, 0.051, 0.012), 0.010, 0.0015), 0, -0.004, 0.215),
      ], IR);
    });
    // döner kısım (yerel eksen: namlu demetinin ekseni, z dünya ile aynı)
    const BA = [0, 1, 2, 3].map((k) => Math.PI / 4 + k * Math.PI / 2), BR = 0.031, BZ = -0.52; // namlu açıları, yarıçapı, arka ucu
    const gRotStone = () => geo('rotStone', () => moss(merge([
      jit(at(lathe([[0, 0], [0.046, 0], [0.056, 0.008], [0.056, 0.058], [0.0525, 0.062], [0.0525, 0.072], [0.056, 0.076], [0.056, 0.132], [0.047, 0.142], [0.02, 0.146], [0, 0.146]], 8), 0, 0, RZ, 0, 0, Math.PI / 8), 0.0009, 71),
    ], ST), 81));
    const gRotIron = () => geo('rotIron', () => {
      const tube = lathe([[0.0145, 0], [0.0145, 0.400]], 8);
      const lip = lathe([[0.0145, 0.412], [0.0172, 0.414], [0.0172, 0.434], [0.0155, 0.440], [0.0090, 0.440], [0.0090, 0.434]], 8);
      const plate = (r) => lathe([[0.012, 0], [r - 0.004, 0], [r, 0.004], [r, 0.012], [r - 0.004, 0.016], [0.012, 0.016]], 8);
      const L = [];
      BA.forEach((a) => { const x = Math.cos(a) * BR, y = Math.sin(a) * BR; L.push(at(tube, x, y, BZ), at(lip, x, y, BZ)); });
      L.push(at(plate(0.050), 0, 0, -0.676, 0, 0, Math.PI / 8), at(plate(0.054), 0, 0, -0.848, 0, 0, Math.PI / 8));
      L.push(at(lathe([[0.011, 0], [0.011, 0.31]], 8), 0, 0, -0.55));
      L.push(at(lathe([[0.011, 0], [0.016, 0.002], [0.016, 0.012], [0.010, 0.018], [0, 0.020]], 8), 0, 0, -0.864));
      return merge(L, IR);
    });
    // kızgın parıltı: namlu uçlarının arkasındaki kızgın bant, namlu içi, tamburdaki magma oluğu
    const gRotGlow = () => geo('rotGlow', () => {
      const band = lathe([[0.0151, 0.399], [0.0151, 0.413]], 8);
      const bore = new T.CircleGeometry(0.0091, 8);
      const L = [];
      BA.forEach((a) => { const x = Math.cos(a) * BR, y = Math.sin(a) * BR; L.push(at(band, x, y, BZ), at(bore, x, y, BZ - 0.434, 0, Math.PI, 0)); });
      L.push(at(lathe([[0.0533, 0.063], [0.0533, 0.071]], 8), 0, 0, RZ, 0, 0, Math.PI / 8));
      return merge(L, LV);
    });

    // ---------- malzemeler (kopya başına; dokular ortak) ----------
    function mats(M) {
      const X = textures() || {}, S = (o) => new T.MeshStandardMaterial(o);
      return {
        stone: S({ color: 0xffffff, map: X.stone || null, bumpMap: X.stone || null, bumpScale: 0.0022, vertexColors: true,
          emissive: X.crack ? 0xffffff : 0x000000, emissiveMap: X.crack || null, emissiveIntensity: 1, roughness: 0.93, metalness: 0 }),
        magma: S({ color: 0xffffff, map: X.lava || null, emissive: X.lava ? 0xffffff : 0xff5a10, emissiveMap: X.lava || null, emissiveIntensity: 1, roughness: 0.6, metalness: 0 }),
        core: S({ color: 0xffffff, map: X.lava || null, emissive: X.lava ? 0xffb070 : 0xff7a20, emissiveMap: X.lava || null, emissiveIntensity: 2, roughness: 0.4, metalness: 0 }),
        iron: S({ color: 0xffffff, map: X.iron || null, bumpMap: X.iron || null, bumpScale: 0.0012, roughness: 0.55, metalness: 0.35 }),
        glow: S({ color: 0x3a1204, emissive: 0xff5212, emissiveIntensity: 1.2, roughness: 0.4, metalness: 0 }),
        acc: (M && M.a) || S({ color: 0xff3b5c, emissive: 0xff3b5c, emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.7 }),
      };
    }

    // ---------- model ----------
    function golemTopu(M) {
      const g = new T.Group(), m = mats(M), all = [];
      const put = (q, mt, par) => { const o = new T.Mesh(q, mt); (par || g).add(o); all.push(o); return o; };
      put(gStone(), m.stone);
      put(gMagma(), m.magma);
      put(gCore(), m.core);
      put(gBezel(), m.acc);
      put(gIron(), m.iron);
      const rotor = new T.Group();
      rotor.position.set(0, BY, 0);
      g.add(rotor);
      put(gRotStone(), m.stone, rotor);
      put(gRotIron(), m.iron, rotor);
      put(gRotGlow(), m.glow, rotor);

      // dönme + parıltı: her çizimden hemen önce (oyunda ateş ederken namlu alevi görünür → demet hızlanır)
      const st = { a: 0, w: 0, t: 0, hot: 0 };
      const tick = () => {
        try {
          const now = performance.now() / 1000;
          let dt = st.t ? now - st.t : 0;
          st.t = now;
          dt = Math.min(0.1, Math.max(0, dt));
          const par = g.parent, f = par && par.userData && par.userData.f;
          if (f && f.visible) st.hot = 0.35; else st.hot = Math.max(0, st.hot - dt);
          const goal = st.hot > 0 ? 24 : (f ? 0 : 0.8); // oyunda boşta durur, vitrinde yavaşça döner
          st.w += (goal - st.w) * Math.min(1, dt * (goal > st.w ? 5 : 1.6));
          st.a = (st.a + st.w * dt) % (Math.PI * 2);
          rotor.rotation.z = st.a;
          rotor.updateMatrixWorld(true);
          const heat = Math.min(1, st.w / 24), puls = 0.5 + 0.5 * Math.sin(now * 2.3);
          m.stone.emissiveIntensity = 0.85 + 0.25 * puls + 0.5 * heat;
          m.magma.emissiveIntensity = 0.95 + 0.25 * puls + 0.6 * heat;
          m.core.emissiveIntensity = 1.8 + 0.4 * puls + 0.6 * heat;
          m.glow.emissiveIntensity = 1.05 + 0.25 * puls + 1.2 * heat;
          if (TX && TX.lava) TX.lava.offset.set(0, (now * 0.03) % 1);
        } catch (e) { /* yoksay */ }
      };
      all.forEach((o) => { o.onBeforeRender = tick; });

      g.userData.muzzle = new T.Vector3(0, BY, MZ);
      return g;
    }

    // en kötü durum: basit kutu (taramalı dosyası da yoksa)
    function yedek(M) {
      const g = new T.Group();
      try {
        const mt = (M && M.d) || new T.MeshStandardMaterial({ color: 0x6f6a62 });
        const a = new T.Mesh(new T.BoxGeometry(0.1, 0.12, 0.6), mt); a.position.set(0, 0.01, -0.15); g.add(a);
        const b = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 0.4, 8), mt); b.rotation.x = Math.PI / 2; b.position.set(0, BY, -0.65); g.add(b);
      } catch (e) { /* yoksay */ }
      g.userData.muzzle = new T.Vector3(0, BY, -0.85);
      return g;
    }

    const base = EYM.guns[3];
    EYM.guns[3] = function (v, M) {
      if (v === 18) {
        try { return golemTopu(M); } catch (e) { try { console.error('Golem Topu modeli', e); } catch (_) { /* yoksay */ } }
      }
      try { if (base) return base(v, M); } catch (e) { try { console.error('taramalı tüfek modeli', e); } catch (_) { /* yoksay */ } }
      return yedek(M);
    };
  } catch (e) {
    try { console.error('silah-3-golem-topu.js yüklenemedi', e); } catch (_) { /* yoksay */ }
  }
})();
