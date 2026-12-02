// Eym Dr. Arena 3D · Keskin Nişancı (sürgülü tüfek, t=1) modeli.
// Koordinatlar metre: namlu -Z yönünde, +Y yukarı, X silahın ince eni. Namlu ekseni y=0.01, kabza z≈0..0.1 altında.
// Teknik: yan profil Shape'leri küçük pahla Extrude edilir (delikler gerçekten içinden görünür), yuvarlak parçalar
// Lathe / silindir. Her varyantın geometrisi bir kez kurulur, malzeme başına tek geometride birleştirilip önbelleğe alınır.
// Varyantlar: 0 Dengeli · 1 Hafif (susturucu, iskelet dipçik, kısa el kundağı) · 2 İsabetli (büyük dürbün, yükseltilmiş
// yanak desteği, ayarlı dipçik) · 3 Ağır (namlu freni, kalın namlu, büyük şarjör, ağır dipçik + tek ayak, katlı iki ayak).
// Yalnızca EYM.gunMats malzemeleri: d koyu metal, a enderlik rengi, p mat polimer, s parlak çelik, l dürbün camı.
(function () {
  'use strict';
  var E = window.EYM, T = window.THREE;
  if (!E || !T) return;

  var BY = 0.01;          // namlu (iç eksen) yüksekliği
  var ONB = {};           // varyant → { list: [[malzeme, geometri]...], muzzle }

  // ---------- yardımcılar ----------

  // Köşeleri yuvarlatılabilen çokgen: pts = [[u, v, r?], ...] → Shape / Path
  function poly(pts, P) {
    var s = P || new T.Shape(), n = pts.length;
    for (var i = 0; i < n; i++) {
      var p = pts[i], x = p[0], y = p[1], r = p[2] || 0;
      if (!r) { if (i) s.lineTo(x, y); else s.moveTo(x, y); continue; }
      var a = pts[(i + n - 1) % n], c = pts[(i + 1) % n];
      var ax = a[0] - x, ay = a[1] - y, cx = c[0] - x, cy = c[1] - y;
      var la = Math.hypot(ax, ay) || 1, lc = Math.hypot(cx, cy) || 1;
      var ra = Math.min(r, la * 0.45), rc = Math.min(r, lc * 0.45);
      var x1 = x + ax / la * ra, y1 = y + ay / la * ra;
      if (i) s.lineTo(x1, y1); else s.moveTo(x1, y1);
      s.quadraticCurveTo(x, y, x + cx / lc * rc, y + cy / lc * rc);
    }
    return s;
  }

  // Shape'i w kalınlığında çıkar; pah dış ölçüyü büyütmez (bevelOffset = -b), kalınlık z=0 etrafında ortalı
  function extrude(sh, w, o) {
    var b = o.b || 0, bt = Math.min(b, w * 0.3), dep = Math.max(w - 2 * bt, 0.0004);
    var g = new T.ExtrudeGeometry(sh, {
      depth: dep, steps: 1, curveSegments: o.cs || 3,
      bevelEnabled: b > 0, bevelThickness: bt, bevelSize: b, bevelOffset: -b, bevelSegments: 1,
    });
    g.translate(0, 0, -dep / 2);
    return g;
  }

  // Yan profil: noktalar dünya koordinatında [z, y, r?] → X yönünde w kalınlığında, ortası o.x
  function side(pts, w, o) {
    o = o || {};
    var cv = function (a) { return a.map(function (p) { return [-p[0], p[1], p[2] || 0]; }); };
    var sh = poly(cv(pts));
    (o.holes || []).forEach(function (h) { sh.holes.push(poly(cv(h), new T.Path())); });
    var g = extrude(sh, w, o);
    g.rotateY(Math.PI / 2);                 // şekil u → dünya -z, kalınlık → dünya x
    if (o.x) g.translate(o.x, 0, 0);
    return g;
  }

  // Ön/arka profil: [x, y, r?] → Z yönünde d boyunda, ortası z0
  function front(sh, d, z0, o) {
    var g = extrude(sh, d, o || {});
    g.translate(0, 0, z0);
    return g;
  }

  // Döndürme profili: [z, r] arka→ön sırasıyla, Z ekseni etrafında (x=0, y=cy)
  function lathe(pts, cy, seg) {
    var g = new T.LatheGeometry(pts.map(function (p) { return new T.Vector2(Math.max(p[1], 0), -p[0]); }), seg || 16);
    g.rotateX(-Math.PI / 2);                // lathe +Y → dünya -Z
    g.translate(0, cy, 0);
    return g;
  }

  // a noktasından b noktasına silindir (ra a ucunda, rb b ucunda)
  var UP = new T.Vector3(0, 1, 0);
  function cyl(a, b, ra, rb, seg, open) {
    var A = new T.Vector3(a[0], a[1], a[2]), Bv = new T.Vector3(b[0], b[1], b[2]);
    var d = Bv.clone().sub(A), L = d.length();
    var g = new T.CylinderGeometry(rb, ra, L, seg || 12, 1, !!open);
    g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, d.normalize())));
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    return g;
  }
  function cylZ(r1, r2, z1, z2, x, y, seg, open) { return cyl([x, y, z1], [x, y, z2], r1, r2, seg, open); }
  function box(w, h, d, x, y, z) { var g = new T.BoxGeometry(w, h, d); g.translate(x, y, z); return g; }
  function ball(r, x, y, z, ws, hs) { var g = new T.SphereGeometry(r, ws || 10, hs || 8); g.translate(x, y, z); return g; }
  // Z eksenine dik disk (yön +1: +Z'ye bakar, -1: -Z'ye bakar)
  function disc(r, y, z, dir, seg) { var g = new T.CircleGeometry(r, seg || 16); if (dir < 0) g.rotateY(Math.PI); g.translate(0, y, z); return g; }
  function rrect(hw, hh, r, cx, cy) { cx = cx || 0; cy = cy || 0; return [[cx - hw, cy - hh, r], [cx + hw, cy - hh, r], [cx + hw, cy + hh, r], [cx - hw, cy + hh, r]]; }
  // Yan profil için yuvarlak köşeli dikdörtgen (z1 arka, z2 ön)
  function slot(z1, z2, y1, y2, r) { return [[z1, y1, r], [z2, y1, r], [z2, y2, r], [z1, y2, r]]; }

  // Geometrileri tek geometride birleştir (konum + normal + uv)
  function merge(list) {
    var gs = list.map(function (g) { return g.index ? g.toNonIndexed() : g; }), n = 0;
    gs.forEach(function (g) { n += g.attributes.position.count; });
    var P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), o = 0;
    gs.forEach(function (g) {
      var c = g.attributes.position.count;
      P.set(g.attributes.position.array, o * 3);
      N.set(g.attributes.normal.array, o * 3);
      if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2);
      o += c;
    });
    var out = new T.BufferGeometry();
    out.setAttribute('position', new T.BufferAttribute(P, 3));
    out.setAttribute('normal', new T.BufferAttribute(N, 3));
    out.setAttribute('uv', new T.BufferAttribute(U, 2));
    out.computeBoundingSphere();
    return out;
  }

  // ---------- parçalar ----------

  // Picatinny benzeri ray: dişli yan profil (zr arka, zf ön)
  function rail(zr, zf, yb, yt, pitch, w) {
    var pts = [[zr, yb], [zr, yt - 0.002], [zr - 0.002, yt]], L = zr - zf, n = Math.max(1, Math.round(L / pitch) - 1);
    var step = L / (n + 1), sw = step * 0.46, dep = 0.0035;
    for (var k = 0; k < n; k++) {
      var zc = zr - (k + 1) * step;
      pts.push([zc + sw / 2, yt], [zc + sw / 2, yt - dep], [zc - sw / 2, yt - dep], [zc - sw / 2, yt]);
    }
    pts.push([zf + 0.002, yt], [zf, yt - 0.002], [zf, yb]);
    return side(pts, w, {});
  }

  // Dürbün: gövde (lathe), camlar, renk bantları, eyer + taretler, halkalar
  function scope(add, o) {
    var y = o.y, z0 = o.z0, zf = o.zf, rt = o.rt, re = o.re, ro = o.ro, bell = o.bell, tk = o.tk || 1, zs = o.zs;
    add('d', lathe([
      [z0 + 0.004, re - 0.0055], [z0 + 0.004, re - 0.0012], [z0 - 0.004, re], [z0 - 0.042, re - 0.0008],
      [z0 - 0.048, re - 0.0035], [z0 - 0.06, re - 0.0035], [z0 - 0.08, rt], [zf + bell + 0.032, rt],
      [zf + bell, ro - 0.0015], [zf + 0.004, ro], [zf, ro - 0.0012], [zf, ro - 0.0048],
    ], y, 18));
    // camlar (biraz içeride)
    add('l', disc(re - 0.0055, y, z0 + 0.0015, 1, 18));
    add('l', disc(ro - 0.0048, y, zf + 0.0025, -1, 18));
    // büyütme halkası ve objektif bandı (enderlik rengi)
    add('a', cylZ(re + 0.0007, re + 0.0004, z0 - 0.012, z0 - 0.03, 0, y, 18, true));
    add('a', cylZ(ro + 0.0007, ro + 0.0007, zf + 0.022, zf + 0.007, 0, y, 18, true));
    if (o.shade) add('d', cylZ(ro - 0.0012, ro - 0.0012, zf + 0.001, zf - o.shade, 0, y, 18, true)), add('a', cylZ(ro + 0.0005, ro + 0.0005, zf - o.shade + 0.012, zf - o.shade, 0, y, 18, true));
    // taret eyeri
    add('d', front(poly(rrect(rt + 0.0045, rt + 0.0045, 0.006, 0, y)), 0.05 * tk, zs, { b: 0.002, cs: 2 }));
    var t0 = rt + 0.0045;
    // üst taret (yükseklik)
    add('d', cyl([0, y + t0 - 0.002, zs], [0, y + t0 + 0.009, zs], 0.0105, 0.0105, 14));
    add('a', cyl([0, y + t0 + 0.009, zs], [0, y + t0 + 0.009 + 0.015 * tk, zs], 0.0135 * tk, 0.0125 * tk, 12));
    add('s', cyl([0, y + t0 + 0.009 + 0.015 * tk, zs], [0, y + t0 + 0.0105 + 0.015 * tk, zs], 0.008 * tk, 0.0065 * tk, 10));
    // sağ taret (rüzgâr)
    add('d', cyl([t0 - 0.002, y, zs], [t0 + 0.008, y, zs], 0.0095, 0.0095, 12));
    add('a', cyl([t0 + 0.008, y, zs], [t0 + 0.008 + 0.012 * tk, y, zs], 0.0118 * tk, 0.011 * tk, 12));
    // sol odak çarkı (büyük, ince)
    add('d', cyl([-t0 + 0.002, y, zs], [-t0 - 0.006, y, zs], 0.009, 0.009, 12));
    add('a', cyl([-t0 - 0.006, y, zs], [-t0 - 0.006 - 0.007 * tk, y, zs], 0.017 * tk, 0.016 * tk, 16));
    // halkalar (alt tabanı raya oturur) + sol cıvata somunları
    var R = rt + 0.0045, al = 0.9, yb = o.yb;
    o.rings.forEach(function (zr) {
      var sh = new T.Shape();
      sh.moveTo(-0.0165, yb); sh.lineTo(0.0165, yb); sh.lineTo(0.0165, yb + 0.008);
      sh.lineTo(R * Math.cos(-al), y + R * Math.sin(-al));
      sh.absarc(0, y, R, -al, Math.PI + al, false);
      sh.lineTo(-0.0165, yb + 0.008);
      var h = new T.Path(); h.absarc(0, y, rt + 0.0002, 0, Math.PI * 2, true); sh.holes.push(h);
      add('d', front(sh, 0.016, zr, { b: 0.0012, cs: 5 }));
      add('s', cyl([-0.0165, yb + 0.006, zr], [-0.021, yb + 0.006, zr], 0.0038, 0.0038, 6));
    });
  }

  // ---------- varyant kurulumu ----------
  function build(v) {
    var B = { d: [], a: [], p: [], s: [], l: [] };
    function add(m, g) { B[m].push(g); }
    var HF = v === 1, IS = v === 2, AG = v === 3;
    var muzzleZ;

    // Gövde (mekanizma) + sürgü kapağı
    add('d', cylZ(0.024, 0.024, 0.09, -0.24, 0, BY, 18));
    add('d', lathe([[0.13, 0], [0.13, 0.0075], [0.123, 0.0135], [0.108, 0.0185], [0.088, 0.0185]], BY, 14));
    add('a', cylZ(0.0035, 0.0035, 0.137, 0.129, 0, BY, 8));                 // kurma göstergesi
    // fişek atma penceresi (sağda) ve içindeki parlak sürgü
    add('p', box(0.0024, 0.017, 0.07, 0.0226, BY + 0.0075, 0.0));
    add('s', box(0.003, 0.011, 0.058, 0.0233, BY + 0.0075, 0.0));
    // sürgü kolu + topuzu (sağda, aşağı-arkaya kıvrık)
    add('s', cyl([0.012, BY, 0.058], [0.027, BY, 0.058], 0.0085, 0.0085, 10));
    add('s', cyl([0.022, BY + 0.001, 0.058], [0.051, BY - 0.021, 0.07], 0.0045, 0.0042, 8));
    add('a', ball(0.0108, 0.055, BY - 0.024, 0.0715, 10, 8));

    // Şasi (şarjör yuvası + tetik bölgesi)
    add('d', side([[0.095, 0.004], [0.095, -0.03, 0.006], [0.075, -0.043, 0.006], [-0.068, -0.043], [-0.072, -0.064, 0.004],
      [-0.178, -0.064, 0.004], [-0.184, -0.043], [-0.25, -0.038], [-0.25, 0.004]], 0.05, { b: 0.003 }));
    // Üst ray
    add('d', rail(0.072, -0.3, 0.031, 0.046, IS ? 0.0135 : 0.0145, 0.021));

    // Tabanca kabzası
    add('p', side([[0.002, -0.034], [0.072, -0.034], [0.074, -0.052, 0.012], [0.09, -0.095, 0.012], [0.106, -0.148, 0.008],
      [0.1, -0.162, 0.006], [0.044, -0.16, 0.006], [0.038, -0.146, 0.004], [0.03, -0.116, 0.008], [0.032, -0.1, 0.006],
      [0.02, -0.08, 0.01], [0.012, -0.05, 0.004]], 0.034, { b: 0.006 }));
    // Tetik korkuluğu + tetik + şarjör mandalı
    add('d', side([[0.016, -0.04], [-0.062, -0.04], [-0.062, -0.066, 0.012], [-0.048, -0.078, 0.008], [0.016, -0.078, 0.004]], 0.012,
      { b: 0.0015, holes: [[[0.008, -0.045], [-0.054, -0.045], [-0.054, -0.062, 0.008], [-0.044, -0.0705, 0.006], [0.008, -0.0705]]] }));
    add('s', side([[-0.017, -0.042], [-0.016, -0.05, 0.003], [-0.02, -0.06, 0.004], [-0.028, -0.0645], [-0.026, -0.058],
      [-0.023, -0.05, 0.003], [-0.025, -0.042]], 0.006, {}));
    add('s', box(0.014, 0.012, 0.005, 0, -0.048, -0.068));

    // Şarjör + taban plakası (Ağır: uzun şarjör)
    var mb = AG ? -0.152 : -0.104;
    add('p', side([[-0.085, -0.05], [-0.167, -0.05], [-0.172 - (AG ? 0.004 : 0), mb], [-0.089 - (AG ? 0.004 : 0), mb]], 0.04, { b: 0.003 }));
    var zo = AG ? -0.004 : 0;
    add('a', side([[-0.084 + zo, mb + 0.002, 0.003], [-0.175 + zo, mb + 0.002, 0.003], [-0.177 + zo, mb - 0.013, 0.004],
      [-0.086 + zo, mb - 0.013, 0.004]], 0.044, { b: 0.002 }));
    if (AG) add('p', side([[-0.09, -0.07], [-0.165, -0.07], [-0.167, -0.078], [-0.091, -0.078]], 0.042, {}));   // kabartma şerit

    // El kundağı (içinden namlu görünen yuvalı kılıf)
    var hf = HF ? -0.56 : -0.635, ns = HF ? 5 : 6, holes = [];
    for (var k = 0; k < ns; k++) { var zc = -0.29 - 0.052 * k; holes.push(slot(zc + 0.018, zc - 0.018, -0.013, 0.001, 0.006)); }
    if (HF) for (var k2 = 0; k2 < 4; k2++) { var zc2 = -0.315 - 0.052 * k2; holes.push(slot(zc2 + 0.012, zc2 - 0.012, 0.014, 0.024, 0.004)); }
    add('a', side([[-0.235, 0.034], [hf + 0.027, 0.034, 0.006], [hf, 0.022, 0.004], [hf, -0.026, 0.004], [hf + 0.023, -0.04, 0.006],
      [-0.26, -0.04, 0.006], [-0.245, -0.036], [-0.235, -0.036]], 0.054, { b: 0.0035, cs: 2, holes: holes }));
    // kundak ön ucunda namlu çıkış halkası
    add('d', cylZ(0.0215, 0.0195, hf + 0.002, hf - 0.008, 0, BY, 14));

    // Namlu (paslanmaz çelik): kundak içinde düz, dışarıda yivli (Ağır: kalın düz namlu)
    var zb = -0.928;
    if (AG) {
      add('s', cylZ(0.019, 0.019, -0.235, hf, 0, BY, 12));
      add('s', cylZ(0.0185, 0.017, hf, zb, 0, BY, 16));
    } else {
      add('s', cylZ(0.0165, 0.0165, -0.235, hf, 0, BY, 12));
      var fl = [], n = 6, ro = 0.0152, ri = 0.0118;
      for (var f = 0; f < n; f++) {
        var a0 = f * Math.PI * 2 / n, h = Math.PI / n;
        fl.push([Math.cos(a0 - h * 0.42) * ro, Math.sin(a0 - h * 0.42) * ro], [Math.cos(a0 + h * 0.42) * ro, Math.sin(a0 + h * 0.42) * ro],
          [Math.cos(a0 + h * 0.75) * ri, Math.sin(a0 + h * 0.75) * ri], [Math.cos(a0 + h * 1.25) * ri, Math.sin(a0 + h * 1.25) * ri]);
      }
      var fg = front(poly(fl), hf - zb, (hf + zb) / 2, {});
      fg.translate(0, BY, 0);
      add('s', fg);
    }
    add('d', cylZ(0.0108, 0.0108, zb + 0.002, zb - 0.018, 0, BY, 10));           // diş omzu

    // Namlu ucu
    if (HF) {
      // susturucu
      add('d', lathe([[zb + 0.006, 0.0125], [zb - 0.002, 0.0185], [zb - 0.012, 0.0205], [-1.168, 0.0205], [-1.176, 0.018],
        [-1.18, 0.012], [-1.18, 0.0045]], BY, 18));
      add('a', cylZ(0.0213, 0.0213, -0.955, -0.97, 0, BY, 18, true));
      add('a', cylZ(0.0213, 0.0213, -1.135, -1.15, 0, BY, 18, true));
      add('p', cylZ(0.0207, 0.0207, -0.99, -1.115, 0, BY, 18, true));            // kavrama kılıfı
      add('p', disc(0.0046, BY, -1.1785, -1, 10));
      muzzleZ = -1.18;
    } else if (AG) {
      // büyük namlu freni: içinden görünen yan pencereler
      var bz = [-0.952, -0.978, -1.004].map(function (c) { return slot(c + 0.0075, c - 0.0075, BY - 0.0125, BY + 0.0125, 0.005); });
      add('d', side([[zb, BY + 0.021, 0.004], [-1.03, BY + 0.021, 0.006], [-1.037, BY + 0.012], [-1.037, BY - 0.012],
        [-1.03, BY - 0.021, 0.006], [zb, BY - 0.021, 0.004]], 0.046, { b: 0.003, cs: 2, holes: bz }));
      add('a', cylZ(0.0205, 0.0205, zb + 0.012, zb - 0.002, 0, BY, 16));
      add('p', disc(0.0055, BY, -1.0372, -1, 10));
      muzzleZ = -1.037;
    } else {
      // diş koruyucu (İsabetli: uzun konik)
      var e = IS ? -0.992 : -0.979;
      add('d', lathe([[zb - 0.014, 0.012], [zb - 0.019, 0.0138], [e + (IS ? 0.03 : 0.007), 0.0138], [e + 0.001, IS ? 0.0118 : 0.0122], [e, 0.0045]], BY, 16));
      add('a', cylZ(0.0142, 0.0142, zb - 0.022, zb - 0.03, 0, BY, 16, true));
      add('p', disc(0.0046, BY, e + 0.0005, -1, 10));
      muzzleZ = e;
    }

    // Dipçik
    if (HF) {
      // iskelet dipçik (hafif alaşım, enderlik rengi)
      add('a', side([[0.09, -0.008], [0.13, -0.008, 0.006], [0.162, 0.028, 0.008], [0.452, 0.033, 0.006], [0.466, 0.027],
        [0.466, -0.106], [0.45, -0.114, 0.006], [0.4, -0.114, 0.01], [0.14, -0.042, 0.01], [0.09, -0.04]], 0.03,
        { b: 0.004, holes: [
          [[0.17, 0.016, 0.006], [0.288, 0.019, 0.006], [0.288, -0.058, 0.008]],
          [[0.304, 0.019, 0.006], [0.432, 0.021, 0.006], [0.432, -0.098, 0.008], [0.304, -0.064, 0.008]],
        ] }));
      add('p', side([[0.18, 0.024], [0.18, 0.04, 0.006], [0.44, 0.043, 0.006], [0.44, 0.026]], 0.034, { b: 0.004 }));   // yanak pedi
      add('p', side([[0.464, 0.034, 0.006], [0.49, 0.036, 0.008], [0.492, -0.114, 0.008], [0.464, -0.112, 0.006]], 0.038, { b: 0.005 }));
    } else {
      var deep = AG ? -0.14 : -0.12;
      add('p', side([[0.09, -0.012], [0.128, -0.012, 0.006], [0.158, 0.026, 0.01], [0.452, 0.032, 0.006], [0.464, 0.026],
        [0.464, deep + 0.01], [0.448, deep, 0.006], [AG ? 0.33 : 0.37, deep, 0.012]].concat(AG
        ? [[0.25, -0.1, 0.02], [0.19, -0.07, 0.02], [0.14, -0.048, 0.01], [0.09, -0.04]]
        : [[0.33, -0.097, 0.014], [0.27, -0.09, 0.016], [0.2, -0.058, 0.02], [0.14, -0.044, 0.01], [0.09, -0.038]]),
        AG ? 0.046 : 0.042, { b: 0.006 }));
      // yanak desteği (İsabetli: yükseltilmiş, çelik direkli)
      var ry = IS ? 0.02 : 0;
      add('a', side([[0.17, 0.022 + ry], [0.172, 0.05 + ry, 0.008], [AG ? 0.41 : 0.39, (AG ? 0.058 : 0.054) + ry, 0.008], [AG ? 0.42 : 0.4, 0.024 + ry]],
        AG ? 0.042 : 0.038, { b: 0.004 }));
      if (IS) {
        add('s', cyl([0, 0.024, 0.22], [0, 0.046, 0.22], 0.0045, 0.0045, 8));
        add('s', cyl([0, 0.024, 0.35], [0, 0.046, 0.35], 0.0045, 0.0045, 8));
        add('d', cyl([-0.0215, 0.006, 0.22], [-0.026, 0.006, 0.22], 0.0055, 0.0055, 8));   // kilit düğmesi
      }
      // dipçik botu: ara plaka + lastik (İsabetli: boy ayarı çubuklarıyla aralıklı)
      var pz = IS ? 0.016 : 0;
      if (IS) {
        add('s', cylZ(0.0042, 0.0042, 0.455, 0.475, 0, 0.0, 8));
        add('s', cylZ(0.0042, 0.0042, 0.455, 0.475, 0, -0.09, 8));
      }
      add('a', side([[0.462 + pz, 0.03], [0.473 + pz, 0.03], [0.473 + pz, deep + 0.004], [0.462 + pz, deep + 0.004]], 0.044, { b: 0.0015 }));
      add('p', side([[0.472 + pz, 0.034, 0.008], [0.497 + pz, 0.036, 0.01], [0.499 + pz, deep - 0.002, 0.01], [0.472 + pz, deep, 0.008]],
        0.046, { b: 0.005 }));
      if (AG) {
        // yan renk paneli (dipçiğin iki yanından taşar) + tek ayak
        add('a', side([[0.24, 0.012, 0.008], [0.44, 0.014, 0.008], [0.44, -0.122, 0.008], [0.34, -0.122, 0.01], [0.27, -0.082, 0.01]], 0.0475, {}));
        add('d', cyl([0, -0.138, 0.405], [0, -0.152, 0.405], 0.0115, 0.0115, 12));
        add('s', cyl([0, -0.152, 0.405], [0, -0.172, 0.405], 0.0052, 0.0052, 8));
        add('p', cyl([0, -0.172, 0.405], [0, -0.181, 0.405], 0.0125, 0.0105, 12));
      } else {
        add('s', cyl([0, deep - 0.002, 0.405], [0, deep - 0.009, 0.405], 0.0055, 0.0055, 8));   // kayış halkası
      }
    }

    // Katlanmış iki ayak (Ağır)
    if (AG) {
      add('d', side([[-0.345, -0.034], [-0.398, -0.034], [-0.398, -0.056, 0.005], [-0.345, -0.056, 0.005]], 0.042, { b: 0.002 }));
      [-1, 1].forEach(function (sx) {
        var x = sx * 0.0135;
        add('d', cylZ(0.0062, 0.0062, -0.36, -0.53, x, -0.06, 10));
        add('s', cylZ(0.0045, 0.0045, -0.53, -0.598, x, -0.06, 8));
        add('p', ball(0.0078, x, -0.06, -0.603, 8, 6));
      });
    } else {
      add('s', cyl([0, -0.04, hf + 0.06], [0, -0.048, hf + 0.06], 0.005, 0.005, 8));      // ön kayış/ayak bağlantısı
    }

    // Dürbün
    if (IS) scope(add, { y: 0.09, z0: 0.012, zf: -0.43, rt: 0.019, re: 0.03, ro: 0.04, bell: 0.07, zs: -0.185, tk: 1.25, rings: [-0.1, -0.285], yb: 0.046, shade: 0.05 });
    else if (HF) scope(add, { y: 0.083, z0: -0.005, zf: -0.31, rt: 0.0172, re: 0.0255, ro: 0.0255, bell: 0.035, zs: -0.155, tk: 0.9, rings: [-0.095, -0.22], yb: 0.046 });
    else scope(add, { y: 0.085, z0: 0, zf: -0.37, rt: 0.0178, re: 0.0275, ro: 0.031, bell: 0.05, zs: -0.172, tk: 1, rings: [-0.1, -0.25], yb: 0.046 });

    var list = [];
    ['d', 'p', 's', 'a', 'l'].forEach(function (m) { if (B[m].length) list.push([m, merge(B[m])]); });
    return { list: list, muzzle: new T.Vector3(0, BY, muzzleZ) };
  }

  E.guns[1] = function (v, M) {
    var g = new T.Group();
    try {
      v = +v;
      if (!(v >= 0 && v <= 3)) v = 0;           // tanımsız varyantlar dengeli modele düşer
      var o = ONB[v] || (ONB[v] = build(v));
      o.list.forEach(function (q) { g.add(new T.Mesh(q[1], M[q[0]] || M.d)); });
      g.userData.muzzle = o.muzzle.clone();
    } catch (e) {
      // asla hata fırlatma: en basit yedek model
      console.error('keskin nişancı modeli', e);
      while (g.children.length) g.remove(g.children[0]);
      var mk = function (w, h, d, x, y, z, m) { var b = new T.Mesh(new T.BoxGeometry(w, h, d), m || M.d); b.position.set(x, y, z); g.add(b); };
      mk(0.06, 0.09, 0.8, 0, 0, -0.2); mk(0.03, 0.03, 0.5, 0, 0.01, -0.8); mk(0.06, 0.06, 0.35, 0, 0.09, -0.2, M.a); mk(0.05, 0.1, 0.3, 0, -0.02, 0.35, M.a);
      g.userData.muzzle = new T.Vector3(0, 0.02, -0.98);
    }
    return g;
  };
})();
