// Eym Dr. Arena 3D · Taş Golem (boss) görsel modeli.
// EYM.golem() → { g, bd, legL, legR, armL, armR, gunG, fl, rocks, eyeM, ms, muzzle, enrage }  (hata olursa null → oyun eski modele döner)
//   g      : kök grup (orijin = iki ayağın ortası, zemin y 0, +y yukarı, golemin önü -Z)
//   legL/R : kalça pivotları (∓0.95, 2.4, 0); bacak aşağı uzanır, taban y -2.4 · oyun rotation.x ile sallar
//   bd     : üst gövde (orijini g ile aynı) · armL/armR omuz pivotları (∓2.2, 5.4, 0), kol -Y yönünde uzanır
//            armL: dev yumruklu vuruş kolu (yumruk merkezi pivottan ~4 m aşağıda) · armR: rotation.x≈1 iken ön kol topun kovanına girer
//   gunG   : "Golem Topu" (bd içinde (2.2, 4.15, -2.1)): taş kovan + demir bantlar + 6 döner demir namlu, namlular -Z
//            namlu ağzı gunG uzayında muzzle = (0, 0.05, -3.9); ateş ederken (fl görünürken) namlular kendiliğinden döner
//   fl     : namlu alevi (gunG çocuğu, başta gizli) · rocks: bd çocuğu, gövdenin çevresinde dönen kayalar (mermi geçer)
//   eyeM   : göz malzemesi (MeshBasicMaterial, turuncu; oyun öfkede rengini değiştirir)
//   enrage(): çatlaklar, eklemler ve çekirdek kızıla döner, parlaklık artar
//   ms     : mermi hedefleri = pivot gruplarının içindeki 16 görünmez basit kutu (userData.gol=1, kafada ayrıca head=1)
// Görünür parçalar her pivot grubunda malzemeye göre tek geometride birleştirilir (24 çizim çağrısı, ~9 bin üçgen).
// Dokular kodla çizilir (sabit tohumlu rastgele); geometri ve dokular modül düzeyinde bir kez kurulur, malzemeler
// her golem için yenidir (öfke rengi sonraki maça taşınmasın).
(function () {
  'use strict';
  try {
    if (typeof THREE === 'undefined') return;
    const EYM = (window.EYM = window.EYM || {});
    const V3 = THREE.Vector3, M4 = THREE.Matrix4, QT = THREE.Quaternion, EU = THREE.Euler, PI = Math.PI;
    const MAG = 0xff5a0c, HOT = 0xffd070, DEEP = 0xe8420a; // magma renkleri: çatlak/eklem, çekirdek, iç hacim

    // ---------- yardımcılar ----------
    function rng(s) { // tohumlu rastgele: her maçta aynı görünüm
      return function () {
        s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    const cl = (v, a, b) => Math.max(a, Math.min(b, v));
    const T = (x, y, z, rx, ry, rz, sx, sy, sz) => new M4().compose(
      new V3(x || 0, y || 0, z || 0),
      new QT().setFromEuler(new EU(rx || 0, ry || 0, rz || 0)),
      new V3(sx == null ? 1 : sx, sy == null ? (sx == null ? 1 : sx) : sy, sz == null ? (sx == null ? 1 : sx) : sz));
    // Y eksenli geometriyi a→b doğrultusuna yerleştiren matris
    function along(a, b, s) {
      const d = b.clone().sub(a), q = new QT().setFromUnitVectors(new V3(0, 1, 0), d.clone().normalize());
      return new M4().compose(a.clone().add(b).multiplyScalar(0.5), q, new V3(s || 1, 1, s || 1));
    }

    // ---------- dokular (modül düzeyinde bir kez) ----------
    function tuval(n) { const c = document.createElement('canvas'); c.width = c.height = n; return c; }
    function doku(c) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
    // dikişsiz değer gürültüsü (N px karo, P hücre) ve katmanlı hâli
    function gurultu(N, P, r) {
      const L = new Float32Array(P * P); for (let i = 0; i < L.length; i++) L[i] = r();
      return (x, y) => {
        const fx = x / N * P, fy = y / N * P, ix = Math.floor(fx), iy = Math.floor(fy);
        let tx = fx - ix, ty = fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
        const x0 = ((ix % P) + P) % P, y0 = ((iy % P) + P) % P, x1 = (x0 + 1) % P, y1 = (y0 + 1) % P;
        const a = L[y0 * P + x0], b = L[y0 * P + x1], c = L[y1 * P + x0], d = L[y1 * P + x1];
        return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
      };
    }
    function fbm(N, P0, oct, r) {
      const ns = []; for (let k = 0; k < oct; k++) ns.push(gurultu(N, P0 << k, r));
      return (x, y) => { let s = 0, a = 1, t = 0; for (let k = 0; k < oct; k++) { s += ns[k](x, y) * a; t += a; a *= 0.55; } return s / t; };
    }
    // karo kenarından taşan çizimler için 9 kopya
    function karo(N, f) { for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) f(ox, oy); }

    let TX = null;
    function dokular() {
      if (TX) return TX;
      // --- taş: benekli gri-bej kaya, liken lekeleri, koyu çatlaklar (renk + kabartma); çatlakların ışıyan hâli ayrı dokuda
      const N = 512, r = rng(101), c = tuval(N), x = c.getContext('2d'), im = x.createImageData(N, N), D = im.data;
      const f1 = fbm(N, 4, 5, r), f2 = fbm(N, 3, 3, r), f3 = fbm(N, 32, 2, r);
      for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
        const v = f1(px, py), h = cl((f2(px, py) - 0.42) * 2.4, 0, 1), s = f3(px, py), i = (py * N + px) * 4;
        const L = 0.92 + (v - 0.5) * 0.95 + (s - 0.5) * 0.28 + (r() - 0.5) * 0.08;
        D[i] = cl(L * (150 - 14 * h), 0, 255); D[i + 1] = cl(L * (149 - 2 * h), 0, 255); D[i + 2] = cl(L * (144 - 26 * h), 0, 255); D[i + 3] = 255;
      }
      x.putImageData(im, 0, 0);
      for (let k = 0; k < 2600; k++) { // tane benekleri
        const a = r() < 0.55; x.fillStyle = a ? 'rgba(38,34,30,.32)' : 'rgba(235,230,215,.22)';
        const s = 1 + r() * (a ? 2.2 : 1.6); x.fillRect(r() * N, r() * N, s, s);
      }
      for (let k = 0; k < 46; k++) { // liken / aşınma lekeleri
        const px = r() * N, py = r() * N, rr = 3 + r() * 9, li = r() < 0.6;
        karo(N, (ox, oy) => {
          const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, rr);
          g.addColorStop(0, li ? 'rgba(178,180,118,.38)' : 'rgba(60,52,44,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)');
          x.fillStyle = g; x.fillRect(px + ox - rr, py + oy - rr, rr * 2, rr * 2);
        });
      }
      // çatlak yolları
      const yollar = [];
      const yol = (px, py, a, n, w) => {
        const p = [[px, py, w]];
        for (let i = 0; i < n; i++) {
          a += (r() - 0.5) * 1.1; const L = 9 + r() * 17; px += Math.cos(a) * L; py += Math.sin(a) * L; w *= 0.9; p.push([px, py, w]);
          if (r() < 0.2 && n > 3) yol(px, py, a + (r() < 0.5 ? 1 : -1) * (0.6 + r() * 0.7), Math.floor(n * 0.5), w * 0.75);
        }
        yollar.push(p);
      };
      for (let k = 0; k < 3; k++) yol(r() * N, r() * N, r() * PI * 2, 6 + Math.floor(r() * 4), 2.2 + r() * 1.2);
      const cizYol = (ctx, kal, renk) => {
        ctx.strokeStyle = renk; ctx.lineCap = ctx.lineJoin = 'round';
        for (const p of yollar) for (let i = 1; i < p.length; i++) {
          ctx.lineWidth = kal(p[i][2]);
          karo(N, (ox, oy) => { ctx.beginPath(); ctx.moveTo(p[i - 1][0] + ox, p[i - 1][1] + oy); ctx.lineTo(p[i][0] + ox, p[i][1] + oy); ctx.stroke(); });
        }
      };
      cizYol(x, (w) => w + 6, 'rgba(110,62,38,.3)');   // ısıdan kararmış kenar
      cizYol(x, (w) => w, 'rgba(26,17,12,.95)');        // çatlak
      const e = tuval(N), ex = e.getContext('2d');
      ex.fillStyle = '#000'; ex.fillRect(0, 0, N, N);
      ex.shadowColor = 'rgba(255,72,0,1)'; ex.shadowBlur = 7;
      cizYol(ex, (w) => w, 'rgb(255,104,16)');
      ex.shadowBlur = 0; cizYol(ex, (w) => w * 0.4, 'rgb(255,214,120)');

      // --- yosun: koyu-açık yeşil kümeler + ince lif çizgileri
      const M = 256, mc = tuval(M), mx = mc.getContext('2d'), mi = mx.createImageData(M, M), MD = mi.data;
      const g1 = fbm(M, 4, 4, r), g2 = fbm(M, 32, 2, r);
      for (let py = 0; py < M; py++) for (let px = 0; px < M; px++) {
        const v = g1(px, py), s = g2(px, py), i = (py * M + px) * 4, L = 0.9 + (v - 0.5) * 1.1 + (s - 0.5) * 0.7 + (r() - 0.5) * 0.12;
        MD[i] = cl(L * 70, 0, 255); MD[i + 1] = cl(L * 104, 0, 255); MD[i + 2] = cl(L * 40, 0, 255); MD[i + 3] = 255;
      }
      mx.putImageData(mi, 0, 0);
      mx.lineCap = 'round';
      for (let k = 0; k < 1100; k++) {
        const px = r() * M, py = r() * M, a = r() * PI * 2, L = 1.5 + r() * 3, li = r() < 0.6;
        mx.strokeStyle = li ? 'rgba(168,196,86,.5)' : 'rgba(22,38,14,.45)'; mx.lineWidth = 1 + r();
        mx.beginPath(); mx.moveTo(px, py); mx.lineTo(px + Math.cos(a) * L, py + Math.sin(a) * L); mx.stroke();
      }

      // --- dövme demir: koyu gri, pas lekeleri, çizikler
      const ic = tuval(M), ix = ic.getContext('2d'), ii = ix.createImageData(M, M), ID = ii.data, h1 = fbm(M, 4, 4, r);
      for (let py = 0; py < M; py++) for (let px = 0; px < M; px++) {
        const v = h1(px, py), i = (py * M + px) * 4, L = 0.82 + (v - 0.5) * 0.55 + (r() - 0.5) * 0.08;
        ID[i] = cl(L * 104, 0, 255); ID[i + 1] = cl(L * 104, 0, 255); ID[i + 2] = cl(L * 108, 0, 255); ID[i + 3] = 255;
      }
      ix.putImageData(ii, 0, 0);
      for (let k = 0; k < 22; k++) {
        const px = r() * M, py = r() * M, rr = 6 + r() * 22;
        karo(M, (ox, oy) => {
          const g = ix.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, rr);
          g.addColorStop(0, 'rgba(128,64,28,.5)'); g.addColorStop(0.6, 'rgba(100,58,32,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
          ix.fillStyle = g; ix.fillRect(px + ox - rr, py + oy - rr, rr * 2, rr * 2);
        });
      }
      for (let k = 0; k < 50; k++) {
        const px = r() * M, py = r() * M, a = r() * PI, L = 6 + r() * 22;
        ix.strokeStyle = 'rgba(190,190,196,.22)'; ix.lineWidth = 1;
        ix.beginPath(); ix.moveTo(px, py); ix.lineTo(px + Math.cos(a) * L, py + Math.sin(a) * L); ix.stroke();
      }
      TX = { st: doku(c), cr: doku(e), mo: doku(mc), ir: doku(ic) };
      return TX;
    }

    // ---------- geometri üreticileri ----------
    // Taş blok: 3×3×3 bölmeli kutu → pahlı kenarlar + pürüzlü yüzey (köşe noktaları tohumlu rastgele itilir).
    // o: { s tohum, b pah (m), j pürüz (m), tp üstte daralma oranı (eksi = üst geniş), sk [x,z] üst kayma oranı, n:1 → bölmesiz yonga }
    function blok(w, h, d, o) {
      const seg = o.n === 1 ? 1 : 3, g = new THREE.BoxGeometry(1, 1, 1, seg, seg, seg), P = g.attributes.position, r = rng(o.s * 7919 + 13);
      const m = Math.min(w, h, d), b = Math.min(o.b == null ? m * 0.16 : o.b, m * 0.3), j = o.j == null ? m * 0.05 : o.j;
      const bx = b / w, by = b / h, bz = b / d, tp = o.tp || 0, sk = o.sk || [0, 0], J = new Map();
      for (let i = 0; i < P.count; i++) {
        let x = P.getX(i), y = P.getY(i), z = P.getZ(i);
        const key = (Math.round(x * 6) + 3) * 49 + (Math.round(y * 6) + 3) * 7 + (Math.round(z * 6) + 3);
        if (seg === 3) {
          const rm = (v, bb) => (Math.abs(v) > 0.4 ? v : Math.sign(v) * (0.5 - bb));
          x = rm(x, bx); y = rm(y, by); z = rm(z, bz);
          const ix = cl(x, bx - 0.5, 0.5 - bx), iy = cl(y, by - 0.5, 0.5 - by), iz = cl(z, bz - 0.5, 0.5 - bz);
          let dx = (x - ix) * w, dy = (y - iy) * h, dz = (z - iz) * d; const L = Math.hypot(dx, dy, dz);
          if (L > 1e-6) { dx *= b / L; dy *= b / L; dz *= b / L; }
          x = ix * w + dx; y = iy * h + dy; z = iz * d + dz;
        } else { x *= w; y *= h; z *= d; }
        const t = y / h + 0.5, f = 1 - tp * t;
        x = x * f + sk[0] * t * h; z = z * f + sk[1] * t * h;
        let q = J.get(key); if (!q) { q = [(r() - 0.5) * 2 * j, (r() - 0.5) * 2 * j, (r() - 0.5) * 2 * j]; J.set(key, q); }
        P.setXYZ(i, x + q[0], y + q[1], z + q[2]);
      }
      return g;
    }
    // Birim yarıçaplı pürüzlü kaya (ikosahedron); normaller pürüzden önceki küre normalleri (yosun için yumuşak gölge)
    function kayaGeo(o) {
      const g = new THREE.IcosahedronGeometry(1, o.d == null ? 1 : o.d), P = g.attributes.position, r = rng(o.s * 104729 + 7), J = new Map(), j = o.j == null ? 0.16 : o.j;
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i), key = Math.round(x * 999) + ',' + Math.round(y * 999) + ',' + Math.round(z * 999);
        let k = J.get(key); if (k == null) { k = 1 + (r() - 0.5) * 2 * j; J.set(key, k); }
        P.setXYZ(i, x * k, y * k, z * k);
      }
      return g;
    }
    // Herhangi bir geometriyi konuma bağlı pürüzle boz (aynı noktalar aynı yere gider → dikiş açılmaz)
    function pur(g, j, s) {
      const P = g.attributes.position, r = rng(s), J = new Map();
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i), key = Math.round(x * 500) + ',' + Math.round(y * 500) + ',' + Math.round(z * 500);
        let q = J.get(key); if (!q) { q = [(r() - 0.5) * 2 * j, (r() - 0.5) * 2 * j, (r() - 0.5) * 2 * j]; J.set(key, q); }
        P.setXYZ(i, x + q[0], y + q[1], z + q[2]);
      }
      return g;
    }

    // ---------- birleştirici ----------
    // parça: { g geometri, m matris, c renk, flat düz gölge, inv içi görünsün (sargı ve normal ters) }
    // Çıktı indekssiz; UV'ler model uzayında kutu izdüşümü (2 m'de bir karo, parça başına rastgele kaydırma).
    const UVR = rng(777), TS = 0.5;
    function merge(parts) {
      let n = 0;
      parts.forEach((p) => { n += p.g.index ? p.g.index.count : p.g.attributes.position.count; });
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2);
      const v = [new V3(), new V3(), new V3()], nv = [new V3(), new V3(), new V3()], e1 = new V3(), e2 = new V3(), fn = new V3(), nm = new THREE.Matrix3();
      let o = 0;
      for (const p of parts) {
        const g = p.g, P = g.attributes.position, N = g.attributes.normal, I = g.index, cnt = I ? I.count : P.count;
        nm.getNormalMatrix(p.m);
        const flip = (p.m.determinant() < 0) !== !!p.inv, ou = UVR(), ov = UVR(), c = p.c || new THREE.Color(1, 1, 1), fv = p.fv || 0;
        for (let k = 0; k < cnt; k += 3) {
          const id = [I ? I.getX(k) : k, I ? I.getX(k + 1) : k + 1, I ? I.getX(k + 2) : k + 2];
          if (flip) { const t = id[1]; id[1] = id[2]; id[2] = t; }
          for (let q = 0; q < 3; q++) v[q].fromBufferAttribute(P, id[q]).applyMatrix4(p.m);
          e1.subVectors(v[1], v[0]); e2.subVectors(v[2], v[0]); fn.crossVectors(e1, e2).normalize();
          const ff = 1 - fv * UVR();
          for (let q = 0; q < 3; q++) {
            if (p.flat || !N) nv[q].copy(fn);
            else { nv[q].fromBufferAttribute(N, id[q]).applyMatrix3(nm).normalize(); if (p.inv) nv[q].negate(); }
          }
          const ax = Math.abs(fn.x), ay = Math.abs(fn.y), az = Math.abs(fn.z);
          for (let q = 0; q < 3; q++, o++) {
            const a = v[q], u = ax >= ay && ax >= az ? a.z : a.x, w = ax >= ay && ax >= az ? a.y : ay >= az ? a.z : a.y;
            pos[o * 3] = a.x; pos[o * 3 + 1] = a.y; pos[o * 3 + 2] = a.z;
            nor[o * 3] = nv[q].x; nor[o * 3 + 1] = nv[q].y; nor[o * 3 + 2] = nv[q].z;
            uv[o * 2] = u * TS + ou; uv[o * 2 + 1] = w * TS + ov;
            const f = (0.96 + UVR() * 0.08) * ff;
            col[o * 3] = c.r * f; col[o * 3 + 1] = c.g * f; col[o * 3 + 2] = c.b * f;
          }
        }
        g.dispose();
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      out.setAttribute('color', new THREE.BufferAttribute(col, 3));
      out.computeBoundingBox(); out.computeBoundingSphere();
      return out;
    }

    // ---------- model (bir kez) ----------
    let GEO = null;
    function build() {
      const set = () => ({ ST: [], MO: [], LV: [], IR: [], EY: [], FL: [] });
      const LG = [set(), set()], B = set(), AL = set(), AR = set(), GN = set(), SP = set(), RK = set();
      const r = rng(4242);
      let sd = 1;
      const TAS = [0xf0ebe0, 0xe0e0dc, 0xe8e6d6, 0xdcd6cc];
      const ton = (c) => (c != null ? new THREE.Color(c) : new THREE.Color(TAS[Math.floor(r() * TAS.length)]).multiplyScalar(0.9 + r() * 0.14));
      const tas = (S, w, h, d, M, o) => { o = o || {}; S.ST.push({ g: blok(w, h, d, Object.assign({ s: sd++ }, o)), m: M, c: ton(o.c), flat: 1 }); };
      const kaya = (S, M, o) => { o = o || {}; S.ST.push({ g: kayaGeo(Object.assign({ s: sd++ }, o)), m: M, c: ton(o.c), flat: 1 }); };
      const kubbe = () => pur(new THREE.SphereGeometry(1, 8, 3, 0, PI * 2, 0, PI / 2).translate(0, -0.25, 0), 0.08, sd++);
      const yosun = (S, sx, sy, sz, M) => S.MO.push({ g: kubbe(), m: M.clone().multiply(new M4().makeScale(sx, sy, sz)), c: new THREE.Color(1, 1, 1).multiplyScalar(0.85 + r() * 0.25), flat: 0 });
      const sarkan = (S, x, y, z, M, h) => S.MO.push({ g: new THREE.ConeGeometry(0.07, h || 0.45, 5), m: M.clone().multiply(T(x, y - (h || 0.45) / 2, z, PI, r() * 2, (r() - 0.5) * 0.3)), c: new THREE.Color(0xd8e8c0), flat: 1 });
      const lav = (S, geo, M, col, fv) => S.LV.push({ g: geo, m: M, c: new THREE.Color(col == null ? MAG : col), flat: 1, fv: fv || 0 });
      const demir = (S, geo, M, o) => { o = o || {}; S.IR.push({ g: geo, m: M, c: new THREE.Color(o.c == null ? 0xffffff : o.c), flat: !!o.flat, inv: !!o.inv }); };
      const Box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
      const Ico = (rad, det) => new THREE.IcosahedronGeometry(rad, det || 0);
      // yüzey çatlağı: M çerçevesinde z=0 düzleminde 2B noktaları izleyen ince ışıyan şerit (uca doğru incelir)
      const catlak = (S, M, pts, w) => {
        for (let i = 1; i < pts.length; i++) {
          const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy), k = 1 - (i - 1) / pts.length;
          lav(S, Box(len + w * 0.7, w * (0.45 + 0.55 * k), 0.13), M.clone().multiply(T((x0 + x1) / 2, (y0 + y1) / 2, 0, 0, 0, Math.atan2(dy, dx))));
        }
      };

      // ===== bacaklar (kalça pivotu uzayı; s = -1 sol, +1 sağ) =====
      [-1, 1].forEach((s, li) => {
        const S = LG[li];
        lav(S, Ico(0.5), T(0, -0.05, 0), DEEP);                                                  // kalça eklemi
        tas(S, 1.3, 1.02, 1.35, T(s * 0.03, -0.56, 0.02, 0.04, s * 0.05, 0), { tp: -0.12, b: 0.2 }); // uyluk
        lav(S, Box(0.95, 0.3, 0.95), T(0, -1.1, 0.02), DEEP);                                    // diz arası
        tas(S, 0.85, 0.62, 0.45, T(0, -1.12, -0.64, 0.18, 0, s * 0.06), { b: 0.12 });            // diz kapağı
        tas(S, 1.2, 0.74, 1.25, T(0, -1.52, 0.04, -0.03, -s * 0.04, 0), { tp: 0.1, b: 0.16 });  // baldır
        lav(S, Box(0.95, 0.2, 0.95), T(0, -1.93, 0), DEEP);                                       // bilek arası
        tas(S, 1.62, 0.42, 1.95, T(0, -2.19, -0.28, 0, s * 0.03, 0), { b: 0.1, j: 0.04 });       // ayak tabanı
        [-0.52, 0, 0.52].forEach((x, k) => tas(S, 0.46, 0.36, 0.5, T(x + s * 0.02, -2.22, -1.36 - (k === 1 ? 0.06 : 0), 0, (r() - 0.5) * 0.3, 0), { b: 0.09 })); // parmaklar
        tas(S, 0.95, 0.36, 0.5, T(0, -2.22, 0.78), { b: 0.1 });                                   // topuk
        lav(S, Box(1.25, 0.16, 0.25), T(0, -2.2, -1.12));                                         // parmak arası
        catlak(S, T(s * 0.03, -0.56, -0.68), [[-0.32, 0.32], [-0.12, 0.1], [0.04, 0.04], [0.18, -0.26]], 0.06); // uyluk önü
        catlak(S, T(0, -1.52, -0.6), [[0.3 * s, 0.25], [0.12 * s, 0.02], [0.2 * s, -0.22]], 0.05);       // baldır önü
        yosun(S, 0.62, 0.14, 0.6, T(s * 0.22, -1.97, -0.6, 0, r(), 0));                           // ayak üstü
        yosun(S, 0.34, 0.1, 0.22, T(0, -0.8, -0.66));                                              // diz kapağı üstü
        yosun(S, 0.12, 0.36, 0.42, T(s * 0.7, -0.4, 0.1));                                         // uyluk dış yanı
      });

      // ===== gövde (bd uzayı = g uzayı) =====
      lav(B, Box(2.0, 3.0, 1.3), T(0, 4.3, 0.1), DEEP);                                           // magma iç hacmi (taş aralarından görünür)
      tas(B, 2.4, 0.95, 1.6, T(0, 2.66, 0.05), { tp: -0.06, b: 0.2 });                            // leğen
      [-1, 1].forEach((s) => tas(B, 0.62, 0.72, 1.15, T(s * 1.42, 2.8, 0.05, 0, 0, s * 0.18), { b: 0.14 })); // kalça taşları
      tas(B, 1.85, 0.58, 0.62, T(0, 3.33, -0.6, 0.06, 0, 0), { b: 0.12 });                       // karın 1
      [-1, 1].forEach((s) => tas(B, 0.92, 0.6, 0.62, T(s * 0.5, 3.93, -0.64, -0.04, s * 0.06, 0), { b: 0.12 })); // karın 2
      [-1, 1].forEach((s) => tas(B, 0.55, 1.45, 1.25, T(s * 1.12, 3.7, 0.12, 0, 0, s * 0.07), { b: 0.12 }));    // yan karın
      tas(B, 3.05, 1.55, 1.5, T(0, 5.62, 0.64, -0.1, 0, 0), { tp: -0.1, b: 0.26, j: 0.08 });        // sırt üstü (kambur)
      tas(B, 2.6, 1.25, 1.35, T(0, 4.2, 0.6, 0.04, 0, 0), { tp: -0.12, b: 0.22, j: 0.07 });          // sırt altı
      [[5.1, 0.42, 0.5], [4.55, 0.36, 0.44], [3.85, 0.34, 0.4]].forEach(([y, w, h]) => tas(B, w, h, 0.42, T(0, y, 1.36, 0.3, 0, 0), { n: 1, j: 0.04 })); // omurga taşları
      const PEC = (s) => T(s * 0.95, 5.22, -0.6, -0.1, s * 0.12, s * 0.05);
      [-1, 1].forEach((s) => tas(B, 1.42, 1.35, 0.85, PEC(s), { b: 0.18 }));                       // göğüs plakaları
      lav(B, Ico(0.4, 1), T(0, 4.6, -0.98, 0.3, 0.2, 0), HOT, 0.3);                                    // çekirdek
      for (let k = 0; k < 7; k++) {                                                                // çekirdek yuvası: sivri kırıklar
        const a = k / 7 * PI * 2 + 0.25;
        tas(B, 0.3, 0.24, 0.42, T(Math.cos(a) * 0.62, 4.6 + Math.sin(a) * 0.56, -0.93, 0, 0, a), { n: 1, j: 0.05 });
      }
      [-1, 1].forEach((s) => {                                                                     // çekirdekten yayılan çatlaklar
        const F = PEC(s).multiply(T(0, 0, -0.43));
        catlak(B, F, [[-s * 0.62, -0.6], [-s * 0.36, -0.32], [-s * 0.3, -0.06], [-s * 0.04, 0.16], [s * 0.18, 0.46]], 0.07);
        catlak(B, F, [[-s * 0.36, -0.32], [-s * 0.02, -0.4], [s * 0.3, -0.3]], 0.05);
      });
      catlak(B, T(0, 3.33, -0.92), [[-0.12, 0.28], [-0.2, 0.05], [-0.05, -0.12], [-0.22, -0.26]], 0.05);
      catlak(B, T(0, 5.7, 1.47, 0.1, PI, 0), [[1.1, 0.5], [0.8, 0.25], [0.85, -0.05], [0.5, -0.3]], 0.07);  // sırt
      catlak(B, T(0, 4.2, 1.28, -0.04, PI, 0), [[-0.6, 0.35], [-0.75, 0.1], [-0.5, -0.12], [-0.7, -0.4]], 0.06);
      tas(B, 3.2, 0.8, 1.8, T(0, 6.0, 0.25, 0.08, 0, 0), { tp: 0.1, b: 0.2 });                    // omuz kuşağı / ense
      [-1, 1].forEach((s) => kaya(B, T(s * 2.3, 6.1, 0.05, 0.2, s * 0.4, s * 0.15, 1.0, 0.72, 0.95), { j: 0.12 })); // omuz kayaları
      // sırt dikenleri (geriye yatık sivri taşlar)
      [[-0.85, 6.5, 1.05, 0.55, 0.2, 0.25, 0.5, 1.4], [0.6, 6.7, 1.1, 0.62, -0.1, -0.2, 0.55, 1.6], [-0.05, 6.15, 1.38, 0.95, 0, 0.05, 0.45, 1.1],
        [1.3, 6.2, 0.95, 0.5, 0, -0.5, 0.4, 0.9], [-1.45, 6.15, 0.9, 0.45, 0, 0.55, 0.4, 0.85]]
        .forEach(([x, y, z, rx, ry, rz, w, h]) => tas(B, w, h, w * 0.9, T(x, y, z, rx, ry, rz), { tp: 0.72, b: 0.08, j: 0.04 }));
      [-1, 1].forEach((s) => tas(B, 0.36, 0.8, 0.34, T(s * 2.6, 6.95, 0.25, 0.1, 0, -s * 0.35), { tp: 0.7, b: 0.06, j: 0.03 })); // omuz dikenleri
      // baş (öne eğik, omuzlara gömülü)
      tas(B, 1.42, 1.15, 1.32, T(0, 7.07, -0.52, 0.05, 0, 0), { tp: 0.12, b: 0.22 });             // kafatası
      tas(B, 0.26, 0.36, 0.3, T(0, 6.9, -1.14, -0.25, 0, 0), { n: 1, tp: 0.35, j: 0.02 });            // burun taşı
      [-1, 1].forEach((s) => tas(B, 0.76, 0.3, 0.62, T(s * 0.36, 7.32, -1.07, 0.25, s * 0.1, s * 0.18), { b: 0.1 })); // çatık kaşlar
      [-1, 1].forEach((s) => B.EY.push({ g: Box(0.38, 0.14, 0.1), m: T(s * 0.35, 7.1, -1.18, 0, 0, s * 0.2), flat: 1 })); // gözler
      [-1, 1].forEach((s) => tas(B, 0.36, 0.3, 0.42, T(s * 0.6, 6.82, -1.0, 0, s * 0.2, 0), { n: 1 })); // elmacık
      tas(B, 1.22, 0.46, 1.0, T(0, 6.27, -0.84, -0.12, 0, 0), { tp: -0.1, b: 0.12 });             // çene
      lav(B, Box(0.9, 0.09, 0.8), T(0, 6.5, -0.9));                                              // ağız aralığı
      lav(B, Box(0.8, 0.3, 0.7), T(0, 6.42, -0.35), DEEP);                                          // boyun aralığı
      tas(B, 0.3, 0.42, 0.3, T(-0.36, 7.62, -0.28, 0.2, 0.4, 0.3), { n: 1, tp: 0.5 });             // tepe kırıkları
      tas(B, 0.24, 0.3, 0.26, T(-0.05, 7.66, -0.05, -0.2, 0.2, -0.1), { n: 1, tp: 0.4 });
      [[0.32, 7.72, -0.3, 0.12, 0.55, 0.2], [0.45, 7.64, -0.12, 0.08, 0.36, -0.5], [0.2, 7.62, -0.05, 0.07, 0.3, 0.6]]  // tepedeki magma kristalleri
        .forEach(([x, y, z, w, h, rz]) => lav(B, new THREE.OctahedronGeometry(1, 0), T(x, y, z, 0.2, 0.5, rz, w, h, w), HOT, 0.35));
      // yosun
      [-1, 1].forEach((s) => yosun(B, 0.85, 0.22, 0.8, T(s * 2.25, 6.75, 0.0, 0, r(), 0)));
      yosun(B, 0.7, 0.18, 0.6, T(0.05, 7.55, -0.45, 0, 0.4, 0));
      yosun(B, 0.7, 0.16, 0.6, T(-0.75, 6.38, 0.62));
      yosun(B, 0.6, 0.15, 0.5, T(0.75, 6.42, 0.95));
      yosun(B, 0.55, 0.12, 0.34, T(-0.95, 5.88, -0.62));
      [-1, 1].forEach((s) => yosun(B, 0.34, 0.12, 0.5, T(s * 1.45, 3.15, 0.05)));
      [[-2.0, 5.55, -0.75, 0.5], [-1.7, 5.5, -0.7, 0.35], [2.5, 5.5, -0.62, 0.42], [-1.2, 5.6, -1.0, 0.3], [-0.6, 5.55, -1.05, 0.38], [2.0, 5.55, -0.72, 0.3]]
        .forEach(([x, y, z, h]) => sarkan(B, x, y, z, new M4(), h));                               // sarkan yosun

      // ===== sol kol: vuruş kolu (omuz pivotu uzayı; kol hafifçe dışa açık, yumruk bacağa çarpmasın) =====
      const AF = T(0, 0, 0, 0, 0, -0.127), A = (x, y, z, rx, ry, rz, sx, sy, sz) => AF.clone().multiply(T(x, y, z, rx, ry, rz, sx, sy, sz));
      kaya(AL, A(0, 0, 0, 0.3, 0.5, 0, 0.74), { j: 0.12 });                                        // omuz topu
      lav(AL, Ico(0.6), A(0, -0.42, 0), DEEP);
      tas(AL, 0.95, 1.45, 1.0, A(0, -1.2, 0.02, 0, 0.1, 0), { tp: -0.1, b: 0.16 });                // üst kol
      tas(AL, 0.55, 0.75, 0.38, A(0.06, -1.1, -0.56, -0.08, 0, 0), { b: 0.1 });                    // pazı taşı
      lav(AL, Box(0.78, 0.3, 0.78), A(0, -2.02, 0));                                                // dirsek
      tas(AL, 0.6, 0.5, 0.48, A(0, -2.05, 0.5, 0.2, 0, 0), { b: 0.1 });                            // dirsek taşı
      tas(AL, 1.2, 1.2, 1.25, A(0, -2.75, 0, 0, -0.08, 0), { tp: 0.14, b: 0.18 });                 // ön kol (bileğe doğru kalınlaşır)
      lav(AL, Box(1.0, 0.22, 1.0), A(0, -3.38, 0));                                                 // bilek
      demir(AL, new THREE.CylinderGeometry(0.8, 0.8, 0.3, 8), A(0, -3.33, 0, 0, PI / 8, 0), { flat: 1 }); // kırık pranga
      for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; demir(AL, Box(0.1, 0.1, 0.1), A(Math.cos(a) * 0.8, -3.33, Math.sin(a) * 0.8, 0, -a, 0), { flat: 1, c: 0xcfcfcf }); }
      demir(AL, new THREE.TorusGeometry(0.15, 0.045, 4, 8), A(-0.86, -3.62, 0.15, 0, PI / 2, 0, 1, 1.3, 1), { flat: 1 }); // zincir halkaları
      demir(AL, new THREE.TorusGeometry(0.15, 0.045, 4, 8), A(-0.88, -3.9, 0.15, 0, 0, 0, 1, 1.3, 1), { flat: 1 });
      demir(AL, new THREE.TorusGeometry(0.15, 0.045, 4, 6, PI * 1.3), A(-0.88, -4.16, 0.15, 0, PI / 2, PI * 1.1, 1, 1.3, 1), { flat: 1 }); // kopuk halka
      tas(AL, 1.55, 1.25, 1.55, A(0, -4.0, 0.03, 0.05, 0.1, 0), { b: 0.22, j: 0.07 });             // yumruk
      [-0.54, -0.18, 0.18, 0.54].forEach((x) => tas(AL, 0.4, 0.46, 0.44, A(x, -4.42, -0.66, 0.25 + (r() - 0.5) * 0.2, (r() - 0.5) * 0.2, 0), { b: 0.1 })); // boğumlar
      tas(AL, 1.35, 0.34, 0.55, A(0, -4.6, -0.28, 0.1, 0, 0), { b: 0.1 });                          // parmak altı (vuruş yüzü)
      tas(AL, 0.42, 0.55, 0.45, A(0.55, -3.75, -0.72, 0.3, 0, -0.25), { b: 0.1 });                  // başparmak
      lav(AL, Box(1.3, 0.3, 0.3), A(0, -4.32, -0.48));                                              // boğum araları
      catlak(AL, A(0, -2.75, -0.64), [[-0.3, 0.42], [-0.1, 0.15], [0.12, 0.08], [0.2, -0.2], [0.05, -0.45]], 0.06);
      catlak(AL, A(0, -3.9, -0.8), [[0.5, 0.4], [0.2, 0.18], [0.25, -0.05], [-0.1, -0.2]], 0.06);
      catlak(AL, A(-0.79, -2.8, 0, 0, -PI / 2, 0), [[0.2, 0.4], [0.05, 0.1], [0.15, -0.2], [-0.1, -0.45]], 0.05);
      yosun(AL, 0.62, 0.12, 0.62, A(-0.12, -2.16, 0.05));
      yosun(AL, 0.32, 0.1, 0.28, A(0, -1.8, 0.52));
      yosun(AL, 0.5, 0.1, 0.45, A(-0.25, -3.37, 0.35));

      // ===== sağ kol: topu tutan kol (rotation.x≈1 iken ön kolun ucu topun eğik kovan ağzına girer) =====
      kaya(AR, T(0, 0, 0, 0.4, -0.3, 0, 0.68), { j: 0.12 });                                      // omuz topu
      lav(AR, Ico(0.55), T(0, -0.36, 0), DEEP);
      tas(AR, 0.9, 1.25, 0.95, T(0, -1.05, 0, 0, -0.1, 0), { tp: -0.08, b: 0.15 });              // üst kol
      lav(AR, Box(0.72, 0.26, 0.72), T(0, -1.78, 0));                                              // dirsek
      tas(AR, 0.5, 0.45, 0.42, T(0, -1.8, 0.47, -0.2, 0, 0), { b: 0.1 });                          // dirsek taşı
      tas(AR, 1.0, 1.05, 1.0, T(0, -2.38, 0), { tp: 0.06, b: 0.14 });                               // ön kol (ucu kovanın içinde)
      catlak(AR, T(0.47, -1.05, 0, 0, PI / 2, 0), [[0.25, 0.4], [0.05, 0.12], [0.12, -0.15], [-0.15, -0.4]], 0.04);
      yosun(AR, 0.42, 0.36, 0.1, T(0, -1.0, 0.49));

      // ===== Golem Topu (gunG uzayı; namlular -Z, eksen y 0.05) =====
      // taş kovan: yan kesiti (z, y) beşgen, arka yüzü kol doğrultusuna dik eğik "ağız"
      const ks = new THREE.Shape();
      [[-1.05, -0.56], [0.72, -0.56], [0.72, -0.38], [0.06, 0.64], [-1.05, 0.64]].forEach((p, k) => (k ? ks.lineTo(p[0], p[1]) : ks.moveTo(p[0], p[1])));
      const kg = new THREE.ExtrudeGeometry(ks, { depth: 1.11, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: 1, curveSegments: 1 });
      kg.translate(0, 0, -0.555); pur(kg, 0.025, 9);
      GN.ST.push({ g: kg, m: new M4().set(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1), c: ton(0xd8d2c4), flat: 1 });
      tas(GN, 0.5, 0.3, 0.55, T(-0.1, 0.72, -0.62, 0, 0.3, 0), { n: 1, j: 0.04 });                // kovan üstü taş
      [-0.95, -0.35].forEach((z) => {                                                              // demir bantlar + perçinler
        demir(GN, Box(1.37, 1.36, 0.16), T(0, 0.04, z), { flat: 1 });
        [-1, 1].forEach((s) => [-0.4, 0.42].forEach((y) => demir(GN, Box(0.06, 0.1, 0.1), T(s * 0.7, y, z), { flat: 1, c: 0xd0d0d0 })));
      });
      demir(GN, new THREE.CylinderGeometry(0.56, 0.58, 0.32, 12), T(0, 0.05, -1.2, PI / 2, 0, 0));   // ön bilezik
      demir(GN, new THREE.CylinderGeometry(0.42, 0.42, 0.34, 12), T(0.8, -0.1, 0.22, 0, 0, PI / 2)); // yan magma tamburu
      demir(GN, new THREE.CylinderGeometry(0.46, 0.46, 0.08, 12), T(0.8, -0.1, 0.22, 0, 0, PI / 2), { c: 0xc8c8c8 });
      lav(GN, new THREE.CylinderGeometry(0.24, 0.24, 0.04, 12), T(0.98, -0.1, 0.22, 0, 0, PI / 2), HOT);
      [-1, 1].forEach((s) => [-0.75, -0.65, -0.55].forEach((z) => lav(GN, Box(0.05, 0.42, 0.06), T(s * 0.635, 0.05, z)))); // havalandırma yarıkları
      lav(GN, Box(1.1, 1.18, 0.07), T(0, 0.13, 0.39, -0.57, 0, 0));                                 // kovan ağzındaki magma halkası
      // döner namlu demeti (ayrı grupta döner; eksen = grubun z ekseni)
      demir(SP, new THREE.CylinderGeometry(0.13, 0.13, 2.75, 8), T(0, 0, -2.4, PI / 2, 0, 0));       // mil
      for (let k = 0; k < 6; k++) {
        const a = k * PI / 3, x = Math.cos(a) * 0.3, y = Math.sin(a) * 0.3;
        demir(SP, new THREE.CylinderGeometry(0.115, 0.115, 2.75, 8, 1, true), T(x, y, -2.43, PI / 2, 0, 0));
        demir(SP, new THREE.RingGeometry(0.06, 0.115, 8), T(x, y, -3.805, 0, PI, 0), { flat: 1 });
        demir(SP, new THREE.CylinderGeometry(0.06, 0.06, 0.3, 8, 1, true), T(x, y, -3.655, PI / 2, 0, 0), { inv: 1, c: 0x555555 });
        lav(SP, new THREE.CircleGeometry(0.06, 8), T(x, y, -3.6, 0, PI, 0));
      }
      [-1.55, -2.65].forEach((z) => demir(SP, new THREE.CylinderGeometry(0.47, 0.47, 0.16, 12), T(0, 0, z, PI / 2, 0, 0)));
      demir(SP, new THREE.CylinderGeometry(0.47, 0.47, 0.36, 12, 1, true), T(0, 0, -3.6, PI / 2, 0, 0)); // ağız kılıfı
      demir(SP, new THREE.RingGeometry(0.41, 0.47, 12), T(0, 0, -3.78, 0, PI, 0), { flat: 1 });
      demir(SP, new THREE.CylinderGeometry(0.47, 0.47, 0.36, 12, 1, true), T(0, 0, -3.6, PI / 2, 0, 0, 0.88, 1, 0.88), { inv: 1, c: 0x666666 });
      // namlu alevi (fl kendi geometrisi; orijin namlu ağzında, -Z'ye uzanır)
      const FL = [];
      FL.push({ g: new THREE.ConeGeometry(0.34, 1.2, 8), m: T(0, 0, -0.6, -PI / 2, 0, 0) });
      FL.push({ g: Ico(0.32, 0), m: T(0, 0, -0.12) });
      for (let k = 0; k < 4; k++) {
        const a = k * PI / 2 + PI / 4;
        FL.push({ g: new THREE.ConeGeometry(0.09, 0.6, 4), m: along(new V3(0, 0, -0.05), new V3(Math.cos(a) * 0.5, Math.sin(a) * 0.5, -0.4)) });
      }

      // ===== dönen kayalar (bd uzayı, gövde ekseni çevresinde, omuz-baş hizasında) =====
      for (let k = 0; k < 6; k++) {
        const a = k / 6 * PI * 2 + 0.4 + (r() - 0.5) * 0.4, R = 4.1 + r() * 0.4, y = 5.95 + (k % 3) * 0.55 + r() * 0.2, s = 0.3 + r() * 0.26;
        kaya(RK, T(Math.cos(a) * R, y, Math.sin(a) * R, r() * 3, r() * 3, r() * 3, s * (1 + r() * 0.4), s * (0.75 + r() * 0.3), s), { j: 0.2 });
        if (k % 2 === 0) lav(RK, new THREE.OctahedronGeometry(0.1 + r() * 0.05, 0), T(Math.cos(a + 0.18) * (R + 0.1), y - 0.4, Math.sin(a + 0.18) * (R + 0.1), r(), r(), r()));
      }

      const fin = (S) => { const o = {}; for (const k in S) if (S[k].length) o[k] = merge(S[k]); return o; };
      return { legs: LG.map(fin), bd: fin(B), armL: fin(AL), armR: fin(AR), gun: fin(GN), spin: fin(SP), rocks: fin(RK), fl: merge(FL) };
    }

    // ---------- mermi hedefleri (görünür ayrıntı yerine basit görünmez kutular) ----------
    // [grup, w, h, d, x, y, z, kafa]; kol kutuları kolun eğik çerçevesinde
    const HIT = {
      leg: [[1.4, 2.0, 1.45, 0, -1.0, 0], [1.7, 0.56, 2.6, 0, -2.12, -0.42]],
      bd: [[2.6, 1.05, 1.7, 0, 2.65, 0.05], [2.5, 1.45, 1.85, 0, 3.8, 0.05], [3.2, 2.1, 2.4, 0, 5.45, 0.15],
        [1.95, 1.4, 1.9, -2.3, 6.1, 0.05], [1.95, 1.4, 1.9, 2.3, 6.1, 0.05], [1.4, 1.5, 1.55, 0, 6.95, -0.62, 1]],
      armL: [[1.0, 2.4, 1.05, 0, -1.0, 0], [1.25, 1.3, 1.3, 0, -2.78, 0], [1.65, 1.45, 1.75, 0, -4.05, -0.08]],
      armR: [[0.95, 2.6, 1.0, 0, -1.3, 0]],
      gun: [[1.3, 1.22, 1.8, 0, 0.04, -0.17], [1.0, 1.0, 2.85, 0, 0.05, -2.47]],
    };
    const BOX1 = new THREE.BoxGeometry(1, 1, 1);

    EYM.golem = function () {
      try {
        if (!GEO) GEO = build();
        const tx = dokular(), S = (o) => new THREE.MeshStandardMaterial(o);
        const M = {
          ST: S({ map: tx.st, bumpMap: tx.st, bumpScale: 0.035, emissiveMap: tx.cr, emissive: 0xffffff, emissiveIntensity: 0.85, roughness: 0.93, metalness: 0, vertexColors: true }),
          MO: S({ map: tx.mo, bumpMap: tx.mo, bumpScale: 0.03, roughness: 1, metalness: 0, vertexColors: true }),
          IR: S({ map: tx.ir, bumpMap: tx.ir, bumpScale: 0.015, roughness: 0.5, metalness: 0.45, vertexColors: true }),
          LV: new THREE.MeshBasicMaterial({ vertexColors: true }),
          EY: new THREE.MeshBasicMaterial({ color: 0xff8a1a }),
        };
        const PX = new THREE.MeshBasicMaterial({ color: 0xff00ff, wireframe: true, visible: false });
        const g = new THREE.Group(), bd = new THREE.Group(), ms = [];
        const put = (parent, set) => {
          const out = {};
          for (const k in set) { const m = new THREE.Mesh(set[k], M[k]); m.castShadow = k === 'ST' || k === 'IR' || k === 'MO'; parent.add(m); out[k] = m; }
          return out;
        };
        const piv = (parent, x, y, z) => { const q = new THREE.Group(); q.position.set(x, y, z); parent.add(q); return q; };
        const hits = (parent, list, F) => list.forEach(([w, h, d, x, y, z, head]) => {
          const m = new THREE.Mesh(BOX1, PX); m.applyMatrix4((F ? F.clone() : new M4()).multiply(T(x, y, z, 0, 0, 0, w, h, d)));
          m.visible = false; m.castShadow = false; m.userData.gol = 1; if (head) m.userData.head = 1; parent.add(m); ms.push(m);
        });

        g.add(bd);
        const legL = piv(g, -0.95, 2.4, 0), legR = piv(g, 0.95, 2.4, 0);
        put(legL, GEO.legs[0]); put(legR, GEO.legs[1]);
        hits(legL, HIT.leg); hits(legR, HIT.leg);
        const bm = put(bd, GEO.bd); hits(bd, HIT.bd);
        const armL = piv(bd, -2.2, 5.4, 0), armR = piv(bd, 2.2, 5.4, 0);
        armR.rotation.x = 1;
        put(armL, GEO.armL); hits(armL, HIT.armL, T(0, 0, 0, 0, 0, -0.127));
        put(armR, GEO.armR); hits(armR, HIT.armR);
        const gunG = piv(bd, 2.2, 4.15, -2.1);
        put(gunG, GEO.gun); hits(gunG, HIT.gun);
        const spin = piv(gunG, 0, 0.05, 0), sm = put(spin, GEO.spin);
        const fl = new THREE.Mesh(GEO.fl, new THREE.MeshBasicMaterial({ color: 0xffc04a, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false }));
        fl.position.set(0, 0.05, -3.9); fl.visible = false; gunG.add(fl);
        const rocks = new THREE.Group(); bd.add(rocks); put(rocks, GEO.rocks);

        // canlılık: çekirdek/çatlak nabzı, ateş ederken dönen namlular (oyun döngüsüne dokunmadan, çizimden hemen önce)
        const st = { en: 0, a: 0, v: 0, t: 0, seen: -9 };
        const BASE = new THREE.Color(1, 1, 1), ENR = new THREE.Color(1, 0.42, 0.32);
        if (bm.LV) bm.LV.onBeforeRender = function () {
          try {
            const t = performance.now() / 1000, p = Math.sin(t * 2.6);
            M.LV.color.copy(st.en ? ENR : BASE).multiplyScalar(0.9 + 0.1 * p);
            M.ST.emissiveIntensity = (st.en ? 1.5 : 0.85) * (0.85 + 0.15 * p);
          } catch (e) { /* yok say */ }
        };
        const turn = function () {
          try {
            const now = performance.now() / 1000; let dt = now - st.t; st.t = now; if (!(dt >= 0 && dt < 0.1)) dt = 0.016;
            if (fl.visible) st.seen = now;
            const target = now - st.seen < 0.45 ? 15 : 0;
            st.v += (target - st.v) * Math.min(1, dt * (target ? 6 : 1.4)); st.a = (st.a + st.v * dt) % (PI * 2);
            spin.rotation.z = st.a; spin.updateMatrixWorld(true);
          } catch (e) { /* yok say */ }
        };
        for (const k in sm) sm[k].onBeforeRender = turn;
        const enrage = function () {
          try { st.en = 1; M.ST.emissive.setRGB(1, 0.45, 0.36); M.LV.color.copy(ENR); M.EY.color.set(0xff2200); } catch (e) { /* yok say */ }
        };

        return { g, bd, legL, legR, armL, armR, gunG, fl, rocks, eyeM: M.EY, ms, muzzle: new V3(0, 0.05, -3.9), enrage };
      } catch (e) {
        console.error('golem modeli (eski model kullanılacak)', e);
        return null;
      }
    };
    // Isınma: dokular + geometri (~0.1–0.3 s) boş bir anda önceden kurulsun, golem doğarken oyun takılmasın
    const isit = () => { try { dokular(); if (!GEO) GEO = build(); } catch (e) { /* golem() yine dener */ } };
    if (window.requestIdleCallback) requestIdleCallback(isit, { timeout: 4000 }); else setTimeout(isit, 1500);
  } catch (e) {
    console.error('golem.js yüklenemedi', e);
  }
})();
