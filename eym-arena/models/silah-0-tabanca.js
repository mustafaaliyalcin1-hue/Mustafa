// Eym Dr. Arena 3D · Tabanca (t=0) modeli.
// Koordinatlar metre: namlu -Z yönünde, +Y yukarı, X silahın ince eni. Namlu ekseni y≈0.02, kabza orijin çevresinde.
// Teknik: yan profil Shape'leri küçük pahla (bevel) Extrude edilir; yuvarlak parçalar Lathe ile döndürülür.
// Yalnızca EYM.gunMats malzemeleri kullanılır (d koyu metal, a enderlik rengi, p polimer, s çelik, l cam, v vizör).
(function () {
  'use strict';
  var E = window.EYM;
  if (!E || !window.THREE) return;
  var T = window.THREE;
  var Y0 = 0.02;   // namlu ekseni yüksekliği
  var GC = {};     // geometri önbelleği: bütün çağrılar (oyun, envanter kartları) aynı geometrileri paylaşır

  function onb(k, f) { return GC[k] || (GC[k] = f()); }

  // Nokta listesinden kapalı şekil (isteğe bağlı delikleriyle)
  function yol(o, p) { o.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) o.lineTo(p[i][0], p[i][1]); o.closePath(); return o; }
  function sekil(p, delikler) {
    var s = yol(new T.Shape(), p);
    if (delikler) for (var i = 0; i < delikler.length; i++) s.holes.push(yol(new T.Path(), delikler[i]));
    return s;
  }
  function ext(sh, d, b, seg) {
    return new T.ExtrudeGeometry(sh, {
      depth: Math.max(1e-4, d - 2 * b), steps: 1, curveSegments: 5,
      bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: seg || 1,
    });
  }
  // Yan profil (z,y) → X yönünde w kalınlığında, ortası x0'da (pah dış ölçüyü büyütmez)
  function yan(sh, w, x0, b, seg) {
    b = Math.min(b || 0, w * 0.3);
    var g = ext(sh, w, b, seg);
    g.rotateY(-Math.PI / 2);
    g.translate((w - 2 * b) / 2 + (x0 || 0), 0, 0);
    return g;
  }
  // Arka görünüş profili (x,y) → Z yönünde d boyunda, ortası z0'da
  function arka(sh, d, z0, b, seg) {
    b = Math.min(b || 0, d * 0.3);
    var g = ext(sh, d, b, seg);
    g.translate(0, 0, z0 - (d - 2 * b) / 2);
    return g;
  }
  // Döndürülmüş parça: profil [yarıçap, öne doğru uzaklık], z0'dan -Z yönüne
  function torna(p, seg, z0, y) {
    var g = new T.LatheGeometry(p.map(function (q) { return new T.Vector2(q[0], q[1]); }), seg || 12);
    g.rotateX(-Math.PI / 2);
    g.translate(0, y == null ? Y0 : y, z0);
    return g;
  }
  function kutu(w, h, d) { return onb('k' + w + ',' + h + ',' + d, function () { return new T.BoxGeometry(w, h, d); }); }
  function ekle(g, geo, mat, x, y, z) { var m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); g.add(m); return m; }

  // Kabza çizgileri (14° geriye eğik): ön kayış ve arka kayış z(y)
  function zf(y) { return -0.024 + 0.25 * (-0.03 - y); }
  function zr(y) { return 0.044 + 0.25 * (-0.04 - y); }
  // Kabza eğimine uyan bant (y1 üst, y2 alt), önden/arkadan içeri payıyla
  function bant(y1, y2, on, ar) { return [[zf(y1) + on, y1], [zr(y1) - ar, y1], [zr(y2) - ar, y2], [zf(y2) + on, y2]]; }

  // ---------- Profiller ----------
  // Sürgü: arka z=0.035, burun z=-0.305, y -0.006…0.052; burunda 20° pah
  var SURGU = [[0.035, -0.006], [0.035, 0.041], [0.025, 0.052], [-0.262, 0.052], [-0.305, 0.036], [-0.305, 0.0], [-0.299, -0.006]];
  // Hafif sürgü pencereleri (içinden namlu görünür)
  function pencere(c) { return [[c + 0.010, 0.009], [c + 0.002, 0.040], [c - 0.013, 0.040], [c - 0.005, 0.009]]; }
  var PENCERE = [pencere(-0.135), pencere(-0.172), pencere(-0.209)];
  // Sürgü yan kakması (enderlik rengi): öne doğru keskin bıçak biçimi
  var KAKMA = [[-0.108, 0.005], [-0.128, 0.040], [-0.250, 0.040], [-0.276, 0.024], [-0.276, 0.005]];
  // Gövde (polimer): toz kapağı + tetik korkuluğu, tetik boşluğu delik
  var GOVDE = [[-0.292, -0.004], [0.030, -0.004], [0.030, -0.050], [0.000, -0.077], [-0.108, -0.077], [-0.123, -0.068],
    [-0.128, -0.050], [-0.126, -0.032], [-0.140, -0.028], [-0.278, -0.028], [-0.292, -0.016]];
  var TETIK_BOSLUK = [[-0.117, -0.024], [-0.117, -0.060], [-0.109, -0.067], [-0.022, -0.066], [-0.019, -0.062], [-0.025, -0.024]];
  // Kabza: üstte kuyruk (beavertail), 14° eğik
  var KABZA = [[-0.025, -0.004], [0.030, -0.004], [0.056, -0.009], [0.063, -0.016], [0.056, -0.024], [0.046, -0.030],
    [zr(-0.040), -0.040], [zr(-0.150), -0.150], [zr(-0.150) - 0.006, -0.158], [zf(-0.158) + 0.004, -0.158], [zf(-0.150), -0.150],
    [zf(-0.076) + 0.002, -0.076], [-0.019, -0.062], [-0.025, -0.024]];
  // Tetik (kavisli bıçak)
  var TETIK = [[-0.058, -0.020], [-0.070, -0.020], [-0.080, -0.030], [-0.087, -0.045], [-0.089, -0.058], [-0.083, -0.060],
    [-0.078, -0.047], [-0.071, -0.035], [-0.058, -0.027]];
  // Şarjör tabanı
  function taban(y) { return [[zf(y) - 0.004, y + 0.002], [zr(y) + 0.003, y + 0.002], [zr(y) + 0.005, y - 0.004], [zr(y) - 0.001, y - 0.010], [zf(y) - 0.001, y - 0.010], [zf(y) - 0.006, y - 0.004]]; }
  // Toz kapağı altı ray (dişli)
  function ray() {
    var p = [[-0.150, -0.026], [-0.150, -0.0365]];
    for (var k = 0; k < 5; k++) { var z = -0.166 - k * 0.022; p.push([z, -0.0365], [z, -0.032], [z - 0.007, -0.032], [z - 0.007, -0.0365]); }
    p.push([-0.272, -0.0365], [-0.272, -0.026]);
    return p;
  }
  // Arka tırtıllar (öne eğik)
  function tirtil(z0, n) { var r = []; for (var i = 0; i < n; i++) { var z = z0 - i * 0.0085; r.push([[z, 0.004], [z + 0.004, 0.004], [z + 0.004 - 0.009, 0.046], [z - 0.009, 0.046]]); } return r; }

  // Harf şekilleri (kalın, köşeli): E, Y, M — u okuma yönü (sol yandan bakınca soldan sağa)
  function harfE(u, y, w, h, t) { return [[u, y], [u + w, y], [u + w, y + t], [u + t, y + t], [u + t, y + h / 2 - t / 2], [u + w * 0.8, y + h / 2 - t / 2], [u + w * 0.8, y + h / 2 + t / 2], [u + t, y + h / 2 + t / 2], [u + t, y + h - t], [u + w, y + h - t], [u + w, y + h], [u, y + h]]; }
  function harfY(u, y, w, h, t) { var c = u + w / 2, m = y + h * 0.45; return [[c - t / 2, y], [c + t / 2, y], [c + t / 2, m], [u + w, y + h], [u + w - t * 1.1, y + h], [c, m + t * 0.8], [u + t * 1.1, y + h], [u, y + h], [c - t / 2, m]]; }
  function harfM(u, y, w, h, t) { return [[u, y], [u + t, y], [u + t, y + h * 0.6], [u + w / 2, y + h * 0.28], [u + w - t, y + h * 0.6], [u + w - t, y], [u + w, y], [u + w, y + h], [u + w - t * 0.9, y + h], [u + w / 2, y + h * 0.62], [u + t * 0.9, y + h], [u, y + h]]; }

  function yap(v, M) {
    var d = M.d, a = M.a || M.d, p = M.p || M.d, s = M.s || M.d, l = M.l || M.a, vz = M.v || M.a;
    var g = new T.Group();
    var hafif = v === 1, isabet = v === 2, agir = v === 3, eym = v === 9;
    var SW = agir ? 0.054 : 0.05;
    var muz = new T.Vector3(0, Y0, -0.318);

    // --- Sürgü ---
    ekle(g, onb('surgu' + SW + (hafif ? 'h' : ''), function () { return yan([sekil(SURGU, hafif ? PENCERE : null)], SW, 0, 0.0045, 1); }), d);
    // Arka tırtıllar (mat siyah yivler)
    ekle(g, onb('tirtil' + SW + (eym ? 'e' : ''), function () {
      var r = tirtil(0.026, 5);
      if (eym) r = r.concat(tirtil(-0.084, 3)); // Eym: ön tırtıllar da var
      return yan(r.map(function (q) { return sekil(q); }), SW + 0.002, 0, 0.0007);
    }), p);
    // Yan kakma (enderlik rengi) — hafifte pencereler, Eym'de yazı var
    if (!hafif && !eym) ekle(g, onb('kakma' + SW, function () { return yan([sekil(KAKMA)], SW + 0.003, 0, 0.0012); }), a);
    // Üst şerit (sürgü sırtı)
    if (!eym) ekle(g, kutu(0.011, 0.002, hafif ? 0.17 : 0.15), a, 0, 0.0525, hafif ? -0.19 : -0.174);
    // Atım penceresi: namlu sırtı (çelik), sağa kaçık
    ekle(g, kutu(0.0375, 0.0175, 0.062), s, 0.0069 + (SW - 0.05) / 2, 0.0448, -0.053);
    // Arka plaka (kameraya bakan yüz)
    ekle(g, onb('arkaplaka', function () { return arka([sekil([[-0.013, 0.006], [0.013, 0.006], [0.013, 0.033], [0.009, 0.037], [-0.009, 0.037], [-0.013, 0.033]])], 0.004, 0.0355, 0.0008); }), a);
    // Namlu (içi oyuk) + yay kılavuzu ucu
    ekle(g, onb('namlu', function () { var L = 0.243; return torna([[0.0105, 0], [0.0105, L - 0.003], [0.0094, L], [0.0058, L], [0.0058, L - 0.03]], 14, -0.07); }), hafif ? a : s);
    ekle(g, onb('kilavuz', function () { var c = new T.CylinderGeometry(0.0045, 0.0045, 0.006, 10); c.rotateX(Math.PI / 2); return c; }), s, 0, 0.003, -0.305);

    // --- Nişangâhlar ---
    if (!isabet) {
      ekle(g, onb('gez', function () { return arka([sekil([[-0.018, 0.051], [0.018, 0.051], [0.016, 0.0625], [0.0035, 0.0625], [0.0035, 0.0575], [-0.0035, 0.0575], [-0.0035, 0.0625], [-0.016, 0.0625]])], 0.012, 0.021, 0.0012); }), d);
      ekle(g, onb('gezNokta', function () { return arka([sekil([[-0.010, 0.0575], [-0.0065, 0.0575], [-0.0065, 0.061], [-0.010, 0.061]]), sekil([[0.0065, 0.0575], [0.010, 0.0575], [0.010, 0.061], [0.0065, 0.061]])], 0.0015, 0.0275, 0); }), a);
    }
    ekle(g, onb('arpacik', function () { return yan([sekil([[-0.274, 0.051], [-0.286, 0.051], [-0.284, 0.0625], [-0.277, 0.0625]])], 0.0045, 0, 0.0008); }), a);

    // --- Gövde, kabza, tetik ---
    ekle(g, onb('govde', function () { return yan([sekil(GOVDE, [TETIK_BOSLUK])], 0.036, 0, 0.0025, 2); }), p);
    ekle(g, onb('kabza' + (agir ? 'a' : ''), function () { return yan([sekil(KABZA)], agir ? 0.048 : 0.044, 0, 0.004, 2); }), p);
    // Kabza yivleri: kabza eğimine uyan bantlar (Eym'de enderlik renginde)
    ekle(g, onb('kabzaBant', function () {
      var r = [], y = -0.048;
      for (var i = 0; i < 6; i++) { r.push(sekil(bant(y, y - 0.0115, 0.008, 0.009))); y -= 0.0155; }
      return yan(r, agir ? 0.051 : 0.047, 0, 0.0009);
    }), eym ? a : d);
    // Kabza ön kayışında renk şeridi
    ekle(g, onb('kabzaSerit', function () { return yan([sekil([[zf(-0.046) + 0.0015, -0.046], [zf(-0.046) + 0.0055, -0.046], [zf(-0.140) + 0.0055, -0.140], [zf(-0.140) + 0.0015, -0.140]])], 0.0465, 0, 0.0008); }), a);
    // Arka kayış şeridi (birinci şahıs görünümde kameraya bakar)
    ekle(g, onb('arkaKayis', function () { return yan([sekil([[zr(-0.050) - 0.006, -0.050], [zr(-0.050) + 0.0015, -0.050], [zr(-0.140) + 0.0015, -0.140], [zr(-0.140) - 0.006, -0.140]])], 0.026, 0, 0.001); }), a);
    ekle(g, onb('tetik', function () { return yan([sekil(TETIK)], 0.008, 0, 0.0015); }), a);
    // Kumandalar (çelik): sürgü durdurucu (sol), söküm kolu, şarjör düğmesi
    ekle(g, onb('durdurucu', function () { return yan([sekil([[-0.066, -0.0065], [-0.026, -0.0065], [-0.019, -0.011], [-0.025, -0.0155], [-0.056, -0.0145], [-0.066, -0.011]])], 0.003, -0.0195, 0.0006); }), s);
    ekle(g, kutu(0.040, 0.006, 0.010), s, 0, -0.016, -0.105);
    ekle(g, kutu(0.0475, 0.010, 0.009), s, 0, -0.037, -0.0135);

    // --- Şarjör tabanı / uzatılmış şarjör ---
    if (agir || eym) {
      var ya = agir ? -0.222 : -0.206;
      ekle(g, onb('uzunSarjor' + ya, function () { return yan([sekil(bant(-0.150, ya, 0.004, 0.004))], 0.038, 0, 0.0025, 2); }), d);
      ekle(g, onb('uzunSerit' + ya, function () { return yan([sekil(bant(-0.166, -0.172, 0.0025, 0.0025)), sekil(bant(ya + 0.020, ya + 0.014, 0.0025, 0.0025))], 0.0395, 0, 0.0006); }), agir ? s : a);
      ekle(g, onb('taban' + ya, function () { return yan([sekil(taban(ya))], 0.042, 0, 0.002, 2); }), a);
    } else {
      ekle(g, onb('taban', function () { return yan([sekil(taban(-0.158))], 0.040, 0, 0.002, 2); }), a);
    }

    // --- Varyant parçaları ---
    if (!agir) ekle(g, onb('ray', function () { return yan([sekil(ray())], 0.030, 0, 0.001); }), d);

    if (hafif) {
      // Susturucu: sekizgenimsi gövde + enderlik renginde halkalar
      var LS = 0.25, z0 = -0.300;
      ekle(g, onb('susturucu', function () { return torna([[0.0125, 0], [0.0125, 0.012], [0.0205, 0.015], [0.0225, 0.021], [0.0225, LS - 0.02], [0.0205, LS - 0.006], [0.0165, LS], [0.0065, LS], [0.0065, LS - 0.02]], 12, z0); }), d);
      ekle(g, onb('susHalka', function () {
        var r = [], hs = [0.032, 0.118, 0.204];
        hs.forEach(function (h) { r.push([0.017, h], [0.0233, h + 0.002], [0.0233, h + 0.010], [0.017, h + 0.012]); });
        return torna(r, 12, z0);
      }), a);
      muz.set(0, Y0, z0 - LS - 0.008);
    }

    if (isabet) {
      // Kırmızı nokta nişangâhı: renkli gövde, cam, nokta
      var DIS = [[-0.021, 0.050], [0.021, 0.050], [0.021, 0.068], [0.015, 0.087], [-0.015, 0.087], [-0.021, 0.068]];
      var IC = [[-0.0155, 0.060], [0.0155, 0.060], [0.0155, 0.067], [0.0105, 0.080], [-0.0105, 0.080], [-0.0155, 0.067]];
      ekle(g, onb('optikGovde', function () { return arka([sekil(DIS, [IC])], 0.032, 0.003, 0.002, 2); }), a);
      ekle(g, onb('optikTaban', function () { return yan([sekil([[0.024, 0.050], [0.024, 0.0545], [0.018, 0.0575], [-0.016, 0.0575], [-0.022, 0.0545], [-0.022, 0.050]])], 0.036, 0, 0.0012); }), d);
      ekle(g, onb('optikCam', function () { return arka([sekil([[-0.0165, 0.059], [0.0165, 0.059], [0.0165, 0.0675], [0.011, 0.081], [-0.011, 0.081], [-0.0165, 0.0675]])], 0.002, -0.009, 0); }), l);
      ekle(g, kutu(0.0035, 0.0035, 0.0015), a, 0, 0.0695, -0.007);
      // Lazer modülü (ray altında) + yayıcı
      ekle(g, onb('lazer', function () { return yan([sekil([[-0.196, -0.0355], [-0.270, -0.0355], [-0.277, -0.041], [-0.277, -0.054], [-0.270, -0.060], [-0.206, -0.060], [-0.196, -0.050]])], 0.027, 0, 0.002, 2); }), d);
      ekle(g, onb('lazerUc', function () { var c = new T.CylinderGeometry(0.0055, 0.0055, 0.004, 12); c.rotateX(Math.PI / 2); return c; }), a, 0, -0.0475, -0.278);
      ekle(g, onb('lazerSerit', function () { return yan([sekil([[-0.214, -0.040], [-0.258, -0.040], [-0.262, -0.044], [-0.218, -0.044]])], 0.0285, 0, 0.0005); }), a);
    }

    if (agir) {
      // Namlu freni: koyu gövde, yan delikler; ağır toz kapağı ağırlığı (çelik)
      ekle(g, onb('fren', function () {
        return yan([sekil([[-0.305, -0.004], [-0.305, 0.044], [-0.313, 0.051], [-0.368, 0.051], [-0.381, 0.042], [-0.381, 0.000], [-0.374, -0.006], [-0.311, -0.006]],
          [[[-0.316, 0.007], [-0.327, 0.007], [-0.333, 0.041], [-0.322, 0.041]], [[-0.339, 0.007], [-0.350, 0.007], [-0.356, 0.041], [-0.345, 0.041]]])], 0.052, 0, 0.003, 2);
      }), d);
      ekle(g, onb('frenKakma', function () { return yan([sekil([[-0.361, 0.004], [-0.372, 0.004], [-0.376, 0.012], [-0.376, 0.038], [-0.370, 0.045], [-0.362, 0.045]])], 0.0545, 0, 0.0008); }), a);
      ekle(g, onb('agirlik', function () { return yan([sekil([[-0.150, -0.026], [-0.150, -0.040], [-0.166, -0.050], [-0.362, -0.050], [-0.377, -0.040], [-0.377, -0.008], [-0.292, -0.008], [-0.280, -0.026]])], 0.034, 0, 0.0025, 2); }), s);
      ekle(g, onb('agirSerit', function () { return yan([sekil([[-0.178, -0.039], [-0.352, -0.039], [-0.358, -0.0445], [-0.184, -0.0445]])], 0.0355, 0, 0.0006); }), a);
      muz.set(0, Y0, -0.392);
    }

    if (eym) {
      // Kompansatör (enderlik rengi, üst ve yan delikli) + çelik ağız halkası
      ekle(g, onb('komp', function () {
        return yan([sekil([[-0.303, -0.006], [-0.303, 0.044], [-0.311, 0.052], [-0.322, 0.052], [-0.326, 0.044], [-0.331, 0.052], [-0.340, 0.052], [-0.344, 0.044], [-0.349, 0.052], [-0.356, 0.052], [-0.366, 0.040], [-0.366, 0.004], [-0.358, -0.006]],
          [[[-0.315, 0.008], [-0.324, 0.008], [-0.329, 0.034], [-0.320, 0.034]], [[-0.334, 0.008], [-0.343, 0.008], [-0.348, 0.034], [-0.339, 0.034]]])], 0.05, 0, 0.003, 2);
      }), a);
      ekle(g, onb('kompAgiz', function () { return torna([[0.0125, 0], [0.0125, 0.003], [0.0105, 0.005], [0.0062, 0.005], [0.0062, 0.0]], 14, -0.364); }), s);
      // Üst ray (dişli) + altında parlayan şerit
      ekle(g, onb('ustRay', function () {
        var r = [[-0.020, 0.051], [-0.020, 0.0585]];
        for (var k = 0; k < 8; k++) { var z = -0.028 - k * 0.026; r.push([z, 0.0585], [z, 0.0555], [z - 0.010, 0.0555], [z - 0.010, 0.0585]); }
        r.push([-0.240, 0.0585], [-0.246, 0.051]);
        return yan([sekil(r)], 0.022, 0, 0.0009);
      }), d);
      ekle(g, kutu(0.026, 0.003, 0.224), a, 0, 0.0525, -0.132);
      // Sol yanda "EYM" kabartması + çerçeve; sağ yanda ok desenleri
      ekle(g, onb('eymYazi', function () {
        var h = 0.022, y = 0.010, t = 0.0048, r = [];
        r.push(sekil(harfE(-0.236, y, 0.017, h, t)), sekil(harfY(-0.214, y, 0.020, h, t)), sekil(harfM(-0.189, y, 0.022, h, t)));
        // çerçeve (iç boşluklu)
        r.push(sekil([[-0.258, 0.004], [-0.158, 0.004], [-0.140, 0.040], [-0.250, 0.040], [-0.270, 0.026], [-0.270, 0.004]],
          [[[-0.262, 0.0075], [-0.162, 0.0075], [-0.146, 0.0365], [-0.248, 0.0365], [-0.2665, 0.0255], [-0.2665, 0.0075]]]));
        return yan(r, 0.002, -SW / 2 - 0.0005, 0.0004);
      }), a);
      ekle(g, onb('eymSag', function () {
        var r = [];
        for (var i = 0; i < 4; i++) { var z = -0.150 - i * 0.026; r.push(sekil([[z, 0.006], [z - 0.008, 0.006], [z - 0.020, 0.022], [z - 0.008, 0.038], [z, 0.038], [z - 0.012, 0.022]])); }
        return yan(r, 0.002, SW / 2 + 0.0005, 0.0004);
      }), a);
      muz.set(0, Y0, -0.374);
    }

    if (v === 10) {
      // Imposter: eski vizör ve ek parçalar aynen
      [[0.075, 0.05, 0.13, 0, 0.045, -0.12, vz], [0.07, 0.06, 0.09, 0, 0.04, 0.1, a], [0.03, 0.07, 0.04, -0.025, -0.17, 0.06, a], [0.03, 0.07, 0.04, 0.025, -0.17, 0.06, a]]
        .forEach(function (q) { ekle(g, kutu(q[0], q[1], q[2]), q[6], q[3], q[4], q[5]); });
    }

    g.userData.muzzle = muz;
    return g;
  }

  // Bir şey ters giderse: eski basit kutu tabanca (oyun hiç bozulmasın)
  function yedek(v, M) {
    var g = new T.Group(), d = (M && M.d) || new T.MeshStandardMaterial(), a = (M && M.a) || d;
    [[0.06, 0.07, 0.3, 0, 0.02, -0.12, a], [0.05, 0.05, 0.26, 0, -0.03, -0.1, d], [0.05, 0.13, 0.06, 0, -0.1, 0.03, d]].forEach(function (q) {
      var m = new T.Mesh(new T.BoxGeometry(q[0], q[1], q[2]), q[6]); m.position.set(q[3], q[4], q[5]); g.add(m);
    });
    g.userData.muzzle = new T.Vector3(0, 0.02, v === 1 ? -0.58 : -0.38);
    return g;
  }

  E.guns[0] = function (v, M) {
    try { return yap(+v || 0, M); } catch (e) { try { console.error('tabanca modeli', e); } catch (_) {} return yedek(+v || 0, M); }
  };
})();
