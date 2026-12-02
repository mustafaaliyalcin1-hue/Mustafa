// Eym Dr. Arena 3D · Pompalı tüfek modeli (silah t=2)
// Yöntem: parçaların yan profilleri (z,y) çizilir, X boyunca ExtrudeGeometry ile kalınlık + pah verilir;
// namlu, şarjör borusu gibi yuvarlak parçalar Lathe/Cylinder. Aynı malzemeli parçalar tek mesh'te birleştirilir
// (az çizim çağrısı), her varyantın geometrisi modül düzeyinde bir kez üretilip önbelleğe alınır.
// Eksenler: metre; namlu -Z yönünde; +Y yukarı; X silahın ince eni. Namlu ekseni y≈0.03, kabza z≈0.05 altında.
// Varyantlar: 0 Dengeli · 1 Hafif · 2 İsabetli · 3 Ağır. Yalnızca EYM.gunMats malzemeleri (d,a,p,s,l) kullanılır.
(function () {
  'use strict';
  var EYM = window.EYM || (window.EYM = {});
  if (!EYM.guns) EYM.guns = [];

  var KEYS = ['d', 'p', 's', 'a', 'l']; // birleştirme sırası = malzeme anahtarı
  var CACHE = {};                       // CACHE[v] = { g: {d: geo, ...}, mz: Vector3 }
  var BY = 0.03;                        // namlu (bore) ekseninin yüksekliği

  // ---------- yardımcılar ----------
  function shape(pts, holes) {
    var s = new THREE.Shape();
    s.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
    s.closePath();
    if (holes) holes.forEach(function (h) {
      var p = new THREE.Path();
      p.moveTo(h[0][0], h[0][1]);
      for (var j = 1; j < h.length; j++) p.lineTo(h[j][0], h[j][1]);
      p.closePath();
      s.holes.push(p);
    });
    return s;
  }
  // çoklu çokgen mi? ([[[z,y],...],[[z,y],...]])
  function multi(pts) { return Array.isArray(pts[0][0]); }

  // Yan profil: pts = [[z,y],...] (ya da çokgen dizisi), w = toplam X kalınlığı, b = pah, holes = delikler
  function side(pts, w, b, holes) {
    b = b || 0;
    var sh = multi(pts) ? pts.map(function (q) { return shape(q); }) : shape(pts, holes);
    var dep = Math.max(0.0005, w - 2 * b);
    var g = new THREE.ExtrudeGeometry(sh, { depth: dep, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: b > 0 ? 2 : 1, curveSegments: 3, steps: 1 });
    g.translate(0, 0, -dep / 2);
    g.rotateY(-Math.PI / 2); // şekil x → dünya z, şekil y → dünya y, kalınlık → dünya x
    return g;
  }
  // Kesit: pts = [[x,y],...], zF (ön, daha negatif) → zB (arka) boyunca uzat
  function sect(pts, zF, zB, b, holes) {
    b = b || 0;
    var dep = Math.max(0.0005, (zB - zF) - 2 * b);
    var g = new THREE.ExtrudeGeometry(shape(pts, holes), { depth: dep, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: b > 0 ? 1 : 1, curveSegments: 3, steps: 1 });
    g.translate(0, 0, zF + b);
    return g;
  }
  // Torna: rz = [[yarıçap, z],...] Z ekseni çevresinde döndür
  function lathe(rz, seg, y) {
    var pts = rz.map(function (q) { return new THREE.Vector2(q[0], -q[1]); });
    var g = new THREE.LatheGeometry(pts, seg || 14);
    g.rotateX(-Math.PI / 2); // torna yüksekliği h → z = -h (yukarıda -z verildiği için z korunur)
    g.translate(0, y === undefined ? BY : y, 0);
    return g;
  }
  // Z boyunca silindir (y, z merkez)
  function cylZ(r, y, z0, z1, seg, open) {
    var g = new THREE.CylinderGeometry(r, r, Math.abs(z1 - z0), seg || 12, 1, !!open);
    g.rotateX(Math.PI / 2);
    g.translate(0, y, (z0 + z1) / 2);
    return g;
  }
  // X boyunca silindir (pim/vida)
  function cylX(r, len, x, y, z, seg) {
    var g = new THREE.CylinderGeometry(r, r, len, seg || 8);
    g.rotateZ(Math.PI / 2);
    g.translate(x, y, z);
    return g;
  }
  function cylY(r, h, x, y, z, seg) {
    var g = new THREE.CylinderGeometry(r, r, h, seg || 10);
    g.translate(x, y, z);
    return g;
  }
  function box(w, h, d, x, y, z) {
    var g = new THREE.BoxGeometry(w, h, d);
    g.translate(x, y, z);
    return g;
  }
  // Uzun altıgen yarık (delik/oluk): merkez (zc,yc), boy L, yükseklik H
  function slot(zc, yc, L, H) {
    var a = L / 2, c = H / 2, e = Math.min(c, a * 0.5);
    return [[zc - a, yc], [zc - a + e, yc - c], [zc + a - e, yc - c], [zc + a, yc], [zc + a - e, yc + c], [zc - a + e, yc + c]];
  }
  function rect(z0, y0, z1, y1) { return [[z0, y0], [z1, y0], [z1, y1], [z0, y1]]; }

  // Aynı malzemeli geometrileri tek BufferGeometry'de birleştir (BufferGeometryUtils r128 çekirdekte yok)
  function merge(list) {
    var parts = [], n = 0, i;
    for (i = 0; i < list.length; i++) {
      var g = list[i].index ? list[i].toNonIndexed() : list[i];
      parts.push(g); n += g.attributes.position.count;
    }
    var P = new Float32Array(n * 3), N = new Float32Array(n * 3), o = 0;
    for (i = 0; i < parts.length; i++) {
      var pa = parts[i].attributes.position, na = parts[i].attributes.normal;
      for (var k = 0; k < pa.count; k++) {
        P[o] = pa.getX(k); P[o + 1] = pa.getY(k); P[o + 2] = pa.getZ(k);
        if (na) { N[o] = na.getX(k); N[o + 1] = na.getY(k); N[o + 2] = na.getZ(k); }
        o += 3;
      }
    }
    for (i = 0; i < list.length; i++) { if (parts[i] !== list[i]) parts[i].dispose(); list[i].dispose(); }
    var out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(P, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    out.computeBoundingBox(); out.computeBoundingSphere();
    return out;
  }

  // Pompa kundağı yan profili: zr arka, zf ön (zf < zr), üst/alt çizgi, el durdurucu dudak, alt tırtıl sayısı
  function forendPts(zr, zf, top, bot, lip, n) {
    var p = [[zr + 0.002, top - 0.007], [zr - 0.008, top], [zf + 0.008, top], [zf - 0.002, top - 0.007],
      [zf - 0.004, bot + 0.012], [zf + 0.003, bot - lip], [zf + 0.022, bot - lip], [zf + 0.03, bot]];
    var a = zf + 0.03, e = zr - 0.03, st = (e - a) / n;
    for (var i = 0; i < n; i++) {
      var z0 = a + st * i;
      p.push([z0 + st * 0.3, bot + 0.005], [z0 + st * 0.7, bot + 0.005], [z0 + st, bot]);
    }
    p.push([zr - 0.022, bot - lip], [zr - 0.003, bot - lip], [zr + 0.004, bot + 0.012]);
    return p;
  }

  // ---------- model ----------
  function build(v) {
    var B = { d: [], p: [], s: [], a: [], l: [] };
    function add(k, g) { B[k].push(g); }
    var H = v === 1, I = v === 2, A = v === 3; // Hafif, İsabetli, Ağır
    var zMz;                                    // namlu ucu z

    // --- gövde (receiver): pahlı yan profil ---
    var RF = -0.128, RB = 0.092;
    add('d', side([[RF, -0.016], [RF, 0.047], [RF + 0.008, 0.054], [0.035, 0.054], [0.07, 0.046], [RB, 0.043], [RB, -0.016]], 0.054, 0.003));
    add('d', side([[RF + 0.004, -0.012], [RF + 0.004, -0.034], [RF + 0.012, -0.043], [RB - 0.01, -0.043], [RB - 0.002, -0.034], [RB - 0.002, -0.012]], 0.047, 0.003));
    // gövde yan şeridi (enderlik rengi, iki yanda da hafif kabarık, pahlı kakma)
    add('a', side([[RF + 0.01, -0.004], [RF + 0.01, 0.014], [0.018, 0.014], [0.032, 0.0], [RB - 0.01, 0.0],
      [RB - 0.01, -0.011], [0.026, -0.011], [0.012, -0.004]], 0.0578, 0.0008));
    // fişek atma penceresi (mat siyah çerçeve) + içinde parlak sürgü kilidi
    add('p', side(rect(-0.098, 0.018, -0.018, 0.047), 0.0572, 0));
    add('s', side([[-0.092, 0.023], [-0.032, 0.023], [-0.025, 0.0325], [-0.032, 0.042], [-0.092, 0.042]], 0.0584, 0.0012));
    // pimler
    add('s', cylX(0.0042, 0.0505, 0, -0.031, -0.104, 8));
    add('s', cylX(0.0042, 0.0505, 0, -0.031, 0.07, 8));
    // emniyet düğmesi (gövde üstü arka)
    add('s', side([[0.058, 0.05], [0.061, 0.062], [0.079, 0.062], [0.082, 0.05]], 0.014, 0.0015));

    // --- namlu ---
    var rb = A ? 0.0205 : 0.0185, zEnd = A ? -0.75 : -0.772;
    add('d', lathe([[0.0115, zEnd + 0.06], [0.0115, zEnd], [rb - 0.0012, zEnd], [rb - 0.0005, zEnd + 0.005],
      [rb - 0.001, -0.4], [rb, -0.17], [rb + 0.003, -0.162], [rb + 0.003, -0.128], [rb + 0.002, -0.12]], 14));
    zMz = zEnd;

    // --- şarjör borusu (A'da yalnızca kundak içinde kısa eylem borusu) ---
    var tubeEnd = H ? -0.5 : A ? -0.47 : -0.66, ty = -0.009, tr = 0.0155;
    add('d', cylZ(tr, ty, RF + 0.004, tubeEnd, 14, true));
    if (!A) {
      // boru kapağı (parlak çelik, yuvarlak burun)
      add('s', lathe([[0.0, tubeEnd - 0.03], [0.009, tubeEnd - 0.03], [0.014, tubeEnd - 0.025], [0.0165, tubeEnd - 0.016],
        [0.0165, tubeEnd + 0.002], [0.0148, tubeEnd + 0.006]], 12)
        .translate(0, ty - BY, 0));
      // namlu–boru kelepçesi
      var zc = tubeEnd + 0.045;
      add('d', sect([[-0.0205, -0.022], [0.0205, -0.022], [0.0225, -0.015], [0.0225, 0.04], [0.0165, 0.05], [-0.0165, 0.05], [-0.0225, 0.04], [-0.0225, -0.015]],
        zc - 0.012, zc + 0.012, 0.002));
    }
    // eylem çubukları (pompa ile gövde arası parlak şerit)
    add('s', box(0.05, 0.005, 0.11, 0, -0.005, -0.178));

    // --- pompa kundağı ---
    if (H) {
      // ince, delikli hafif kundak
      add('a', side(forendPts(-0.235, -0.425, 0.017, -0.038, 0.006, 4), 0.058, 0.003,
        [slot(-0.29, -0.01, 0.036, 0.013), slot(-0.37, -0.01, 0.036, 0.013)]));
    } else {
      var fr = -0.205, ff = A ? -0.48 : -0.455, fb = A ? -0.054 : -0.05;
      add('a', side(forendPts(fr, ff, 0.022, fb, 0.007, 6), A ? 0.072 : 0.068, 0.004));
      // kavrama olukları (koyu şeritler)
      var gr = [], n = A ? 7 : 6, a0 = ff + 0.05, a1 = fr - 0.05;
      for (var i = 0; i < n; i++) { var z = a0 + (a1 - a0) * i / (n - 1); gr.push(rect(z - 0.0035, fb + 0.011, z + 0.0035, 0.009)); }
      add('d', side(gr, (A ? 0.072 : 0.068) + 0.0016, 0));
    }

    // --- tetik korkuluğu + tetik ---
    add('d', side([[-0.034, -0.04], [-0.034, -0.058], [-0.026, -0.074], [-0.012, -0.08], [0.03, -0.08], [0.043, -0.07], [0.043, -0.04]], 0.014, 0.002,
      [[[-0.027, -0.044], [-0.027, -0.057], [-0.021, -0.068], [-0.01, -0.073], [0.026, -0.073], [0.036, -0.065], [0.036, -0.044]]]));
    add('s', side([[0.002, -0.044], [0.01, -0.044], [0.008, -0.055], [0.012, -0.066], [0.008, -0.069], [0.0, -0.058]], 0.006, 0));

    // --- tabanca kabzası (parmak yuvalı) ---
    add('p', side([[0.034, -0.04], [0.039, -0.07], [0.046, -0.082], [0.043, -0.094], [0.05, -0.107], [0.048, -0.119], [0.055, -0.133],
      [0.061, -0.156], [0.069, -0.165], [0.111, -0.165], [0.117, -0.157], [0.104, -0.11], [0.096, -0.075], [0.096, -0.05], [0.104, -0.04]], 0.038, 0.004));

    // --- dipçik ---
    if (H) {
      // iskelet dipçik: dış çerçeve + iki büyük boşluk
      var yin = function (z) { return -0.032 - 0.2205 * (z - 0.112); };
      add('p', side([[0.088, 0.043], [0.2, 0.038], [0.405, 0.038], [0.41, 0.032], [0.41, -0.098], [0.402, -0.104], [0.375, -0.104],
        [0.112, -0.046], [0.088, -0.03]], 0.034, 0.003,
        [[[0.13, 0.024], [0.196, 0.024], [0.266, yin(0.266)], [0.13, yin(0.13)]],
          [[0.218, 0.024], [0.394, 0.024], [0.394, yin(0.394)], [0.288, yin(0.288)]]]));
      add('a', side([[0.405, 0.04], [0.428, 0.042], [0.431, 0.03], [0.431, -0.096], [0.425, -0.106], [0.405, -0.106]], 0.04, 0.003));
    } else {
      var hv = A ? 0.008 : 0;
      add('p', side([[0.088, 0.043], [0.2, 0.038 + hv * 0.5], [0.405, 0.038 + hv * 0.5], [0.41, 0.032], [0.41, -0.098 - hv], [0.402, -0.104 - hv],
        [0.375, -0.104 - hv], [0.24, -0.068 - hv], [0.15, -0.05], [0.112, -0.046], [0.088, -0.03]], A ? 0.05 : 0.044, 0.004));
      // dipçik kakması (enderlik rengi ok şeridi)
      add('a', side([[0.14, 0.011], [0.16, 0.024], [0.385, 0.024], [0.385, -0.004], [0.16, -0.004]], (A ? 0.05 : 0.044) + 0.0016, 0));
      if (A) add('a', side([[0.26, -0.026], [0.385, -0.026], [0.385, -0.06 - hv], [0.33, -0.06 - hv]], 0.0516, 0));
      // dip pedi (Ağır'da kalın, oluklu)
      var pe = A ? 0.455 : 0.436;
      add('d', side([[0.405, 0.042 + hv * 0.5], [pe - 0.004, 0.044 + hv * 0.5], [pe, 0.03], [pe, -0.098 - hv], [pe - 0.006, -0.11 - hv], [0.405, -0.108 - hv]], A ? 0.056 : 0.048, 0.003));
      if (A) add('p', side([rect(0.418, 0.018, pe - 0.008, 0.024), rect(0.418, -0.03, pe - 0.008, -0.024), rect(0.418, -0.078, pe - 0.008, -0.072)], 0.0595, 0));
    }

    // --- varyanta özel parçalar ---
    if (!H && !I) {
      // havalandırmalı nişan rayı (namlu üstü) + arpacık
      var posts = [];
      for (var zz = zEnd + 0.03; zz < -0.15; zz += 0.062) posts.push(rect(zz, 0.045, zz + 0.01, 0.0525));
      add('d', side(posts, 0.007, 0));
      add('a', side([[-0.122, 0.052], [zEnd + 0.026, 0.052], [zEnd + 0.022, 0.0555], [-0.122, 0.0555]], 0.0075, 0));
      add('a', new THREE.SphereGeometry(0.0042, 8, 6).translate(0, 0.06, zEnd + 0.03));
    }
    if (H) {
      // delikli namlu ısı kalkanı
      var hs = [];
      for (var k = 0; k < 7; k++) hs.push(slot(-0.19 - k * 0.055, 0.04, 0.034, 0.009));
      add('d', side([[-0.15, 0.03], [-0.15, 0.049], [-0.158, 0.054], [-0.546, 0.054], [-0.556, 0.047], [-0.556, 0.03]], 0.04, 0.004, hs));
      add('a', new THREE.SphereGeometry(0.0042, 8, 6).translate(0, 0.052, zEnd + 0.02));
      // uzun delikli susturucu-şok (pahlı kutu, gerçek delikler)
      var c0 = zEnd + 0.006, c1 = -0.965;
      add('a', side([[c0, 0.014], [c0, 0.046], [c0 - 0.006, 0.052], [c1 + 0.008, 0.052], [c1, 0.045], [c1, 0.015], [c1 + 0.008, 0.008], [c0 - 0.006, 0.008]], 0.042, 0.003,
        [slot(-0.815, 0.03, 0.026, 0.02), slot(-0.85, 0.03, 0.026, 0.02), slot(-0.885, 0.03, 0.026, 0.02), slot(-0.92, 0.03, 0.026, 0.02)]));
      add('d', lathe([[0.0125, c0 + 0.002], [0.0125, c1 - 0.004], [0.0, c1 - 0.004]], 12)); // iç namlu (deliklerden görünür)
      add('d', lathe([[0.0225, c0 + 0.012], [0.0225, c0 - 0.004]], 14)); // bağlantı bileziği
      zMz = c1;
    }
    if (I) {
      // gövde üstü dişli ray
      var z0r = -0.115, z1r = 0.062, rl = [[z0r, 0.05], [z0r, 0.063], [z0r + 0.003, 0.067]];
      for (var zr = z0r + 0.008; zr < z1r - 0.008; zr += 0.011) rl.push([zr, 0.067], [zr, 0.063], [zr + 0.005, 0.063], [zr + 0.005, 0.067]);
      rl.push([z1r - 0.003, 0.067], [z1r, 0.063], [z1r, 0.05]);
      add('d', side(rl, 0.022, 0));
      // kompakt tüp nişangâh: kaide + gövde + enderlik halkası/ayar başlıkları + iki cam + kırmızı nokta
      var OY = 0.098, o0 = -0.072, o1 = 0.016;
      add('d', side([[-0.056, 0.064], [-0.05, 0.084], [0.0, 0.084], [0.006, 0.064]], 0.026, 0.002));
      add('s', cylX(0.0045, 0.006, -0.015, 0.071, -0.025, 8));
      add('d', lathe([[0.0158, o0 + 0.003], [0.0205, o0], [0.0215, o0 + 0.006], [0.0185, o0 + 0.022], [0.0182, o1 - 0.014],
        [0.0198, o1 - 0.01], [0.0198, o1], [0.0158, o1 + 0.002]], 16, OY));
      add('a', lathe([[0.0192, -0.042], [0.0212, -0.039], [0.0212, -0.017], [0.0192, -0.014]], 16, OY));
      add('a', cylY(0.0068, 0.012, 0, OY + 0.025, -0.028, 12));
      add('a', cylX(0.0068, 0.012, -0.025, OY, -0.028, 12));
      add('l', cylZ(0.0162, OY, o0 + 0.003, o0 + 0.006, 16));
      add('l', cylZ(0.0162, OY, o1 - 0.002, o1 + 0.0005, 16));
      add('a', new THREE.SphereGeometry(0.0022, 6, 4).translate(0, OY, o1 + 0.002));
      // arpacık kulesi + ucu
      add('d', side([[zEnd + 0.008, 0.046], [zEnd + 0.012, 0.068], [zEnd + 0.018, 0.074], [zEnd + 0.034, 0.074], [zEnd + 0.04, 0.066], [zEnd + 0.046, 0.046]], 0.016, 0.0015,
        [[[zEnd + 0.018, 0.058], [zEnd + 0.034, 0.058], [zEnd + 0.034, 0.068], [zEnd + 0.018, 0.068]]]));
      add('a', box(0.004, 0.012, 0.004, 0, 0.066, zEnd + 0.026));
      // ayarlı yanak desteği
      add('a', side([[0.16, 0.034], [0.172, 0.053], [0.33, 0.053], [0.344, 0.034]], 0.034, 0.003));
      add('s', cylY(0.004, 0.022, 0, 0.042, 0.2, 8));
      add('s', cylY(0.004, 0.022, 0, 0.042, 0.3, 8));
    }
    if (A) {
      // kutu şarjör + şarjör yuvası + taban plakası
      add('d', side([[-0.119, -0.04], [-0.122, -0.12], [-0.129, -0.188], [-0.13, -0.198], [-0.056, -0.198], [-0.054, -0.188], [-0.05, -0.12], [-0.048, -0.04]], 0.048, 0.003));
      add('d', side([[-0.126, -0.04], [-0.126, -0.06], [-0.118, -0.068], [-0.046, -0.068], [-0.04, -0.06], [-0.04, -0.04]], 0.058, 0.003));
      add('a', side([[-0.135, -0.194], [-0.135, -0.212], [-0.05, -0.212], [-0.05, -0.194]], 0.056, 0.002));
      add('a', side([[-0.117, -0.085], [-0.114, -0.17], [-0.105, -0.17], [-0.108, -0.085]], 0.0505, 0)); // şarjör göstergesi şeridi
      // dikey pompa tutamağı
      add('p', side([[-0.37, -0.05], [-0.369, -0.09], [-0.366, -0.128], [-0.36, -0.138], [-0.33, -0.138], [-0.324, -0.128], [-0.326, -0.09], [-0.33, -0.05]], 0.034, 0.004));
      // yan fişeklik (sol yan, birinci şahısta görünür): plaka + 6 fişek + kayış
      add('d', side([[-0.117, -0.03], [-0.117, 0.03], [-0.111, 0.036], [0.017, 0.036], [0.023, 0.03], [0.023, -0.03], [0.017, -0.036], [-0.111, -0.036]], 0.005, 0.0015).translate(-0.0295, 0, 0));
      for (var j = 0; j < 6; j++) {
        var sz = -0.1 + j * 0.0222;
        add('a', lathe([[0.0, -0.033], [0.0074, -0.033], [0.0094, -0.0305], [0.0094, 0.0155]], 10, 0).rotateX(Math.PI / 2).translate(-0.0418, 0, sz)); // fişek gövdesi (kıvrık ağız üstte)
        add('s', cylY(0.0101, 0.012, -0.0418, -0.0215, sz, 10));
      }
      add('p', side(rect(-0.115, -0.017, 0.021, -0.008), 0.004, 0.001).translate(-0.0525, 0, 0));
      // ağır namlu freni + kapı kırıcı dişler (gerçek yan delikler)
      var b0 = zEnd + 0.012, b1 = zEnd - 0.085;
      add('a', side([[b0, 0.0], [b0, 0.058], [b0 - 0.008, 0.066], [b1 + 0.004, 0.066], [b1, 0.06], [b1 - 0.012, 0.064], [b1 - 0.012, 0.048], [b1, 0.044],
        [b1, 0.016], [b1 - 0.012, 0.012], [b1 - 0.012, -0.004], [b1, 0.0], [b1 + 0.004, -0.006], [b0 - 0.008, -0.006]], 0.06, 0.004,
        [slot(b0 - 0.03, 0.03, 0.022, 0.03), slot(b0 - 0.062, 0.03, 0.022, 0.03)]));
      add('d', lathe([[0.0115, b0 + 0.004], [0.0115, b1 - 0.001], [0.0, b1 - 0.001]], 12));
      add('d', lathe([[0.03, b0 + 0.014], [0.03, b0 - 0.002]], 14)); // fren bileziği
      zMz = b1 - 0.012;
    }

    var out = { g: {}, mz: new THREE.Vector3(0, BY, zMz) };
    KEYS.forEach(function (k) { if (B[k].length) out.g[k] = merge(B[k]); });
    return out;
  }

  // Basit yedek model (bir şey ters giderse; asla hata fırlatmaz)
  function fallback(M) {
    var g = new THREE.Group();
    try {
      var d = (M && M.d) || new THREE.MeshBasicMaterial({ color: 0x333333 }), a = (M && M.a) || d;
      [[0.06, 0.08, 0.55, 0, 0, -0.1, d], [0.05, 0.05, 0.7, 0, 0.03, -0.4, d], [0.07, 0.06, 0.22, 0, -0.04, -0.35, a], [0.05, 0.1, 0.3, 0, -0.02, 0.3, a], [0.04, 0.12, 0.06, 0, -0.1, 0.05, d]]
        .forEach(function (q) { var m = new THREE.Mesh(new THREE.BoxGeometry(q[0], q[1], q[2]), q[6]); m.position.set(q[3], q[4], q[5]); g.add(m); });
      g.userData.muzzle = new THREE.Vector3(0, 0.02, -0.82);
    } catch (e) { /* yut */ }
    return g;
  }

  EYM.guns[2] = function (v, M) {
    try {
      v = (v === 1 || v === 2 || v === 3) ? v : 0;
      var c = CACHE[v] || (CACHE[v] = build(v));
      var grp = new THREE.Group();
      grp.name = 'pompali-v' + v;
      KEYS.forEach(function (k) {
        if (c.g[k] && M && M[k]) { var m = new THREE.Mesh(c.g[k], M[k]); m.name = 'pompali-' + k; grp.add(m); }
      });
      grp.userData.muzzle = c.mz.clone();
      return grp;
    } catch (e) {
      try { console.error('pompalı modeli', e); } catch (e2) { /* yut */ }
      return fallback(M);
    }
  };
})();
