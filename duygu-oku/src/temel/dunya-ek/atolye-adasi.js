// Atölye Adası: adalar halkasının çok üstünde yüzen camlı ahşap atölye. Bacasından harfler çıkar, yükseldikçe kâğıt kuşa döner.
// Çizim sayısı: 4 (telefonda 3). Gövde, ışıklı iç mekân ve rüzgârgülü tek gövdedir; ayrım köşe başına "oz" özniteliğiyle yapılır.
DO.dunyaEk.push(function (ek) {
  var U = ek.U, D = ek.D, V = ek.V, renk = ek.renk, r = ek.r, ar = ek.ar, gur = ek.gur, Yapi = ek.Yapi, hafif = ek.hafif, TAU = Math.PI * 2;
  var MERKEZ = V(0, 19.4, 0), YON = .12; // öteki durakların hiçbirinin görüş alanına girmeyen yükseklik
  var KR = [0x4f8fcf, 0xe0713a, 0x2fae94, 0xe0a32c, 0xdb7ba0, 0x5fa84c]; // altı kümenin rengi
  var KUTU = new U.BoxGeometry(1, 1, 1), TOP = new U.IcosahedronGeometry(1, 1), TAS = new U.DodecahedronGeometry(1, 0);
  function sil(a, b, h, n, acik) { return new U.CylinderGeometry(a, b, h, n || 10, 1, !!acik); }
  // Uca doğru incelen damla: noktalar boyunca yarıçap r0 → r1
  function akis(noktalar, r0, r1) {
    var e = new U.CatmullRomCurve3(noktalar), n = 24, g = new U.TubeGeometry(e, n, 1, 8, false), P = g.attributes.position, q = V();
    for (var i = 0; i <= n; i++) { e.getPointAt(i / n, q); var R = r0 + (r1 - r0) * Math.pow(i / n, .7) + .018 * Math.sin(i * 1.1); for (var j = 0; j < 9; j++) { var k = i * 9 + j; P.setXYZ(k, q.x + (P.getX(k) - q.x) * R, q.y + (P.getY(k) - q.y) * R, q.z + (P.getZ(k) - q.z) * R); } }
    g.computeVertexNormals(); return g;
  }
  function ip(noktalar, k) { return new U.TubeGeometry(new U.CatmullRomCurve3(noktalar), noktalar.length * 3, k, 4, false); }

  var grup = new U.Group(); grup.position.copy(MERKEZ); grup.rotation.y = YON; ek.sahne.add(grup);

  /* ---------- Birleştirici: her parçaya ışıma, dönme, salınım ve pişmiş sıcak ışık yazar ---------- */
  var B = { p: [], n: [], c: [], oz: [] }, sicak = []; // sicak: dışarıya vuran fener ve pencere ışıkları [konum, güç]
  function kat(Y, o) {
    o = o || {}; var M = o.M, p = V(), n = V(), l = V(), N3 = M && new U.Quaternion().setFromRotationMatrix(M), i, k;
    for (i = 0; i < Y.p.length; i += 3) {
      p.set(Y.p[i], Y.p[i + 1], Y.p[i + 2]); n.set(Y.n[i], Y.n[i + 1], Y.n[i + 2]); var R = Y.c[i], G = Y.c[i + 1], A = Y.c[i + 2], w = 0;
      if (o.lamba) { // iç mekân: ışığı burada hesaplanır
        k = .3; o.lamba.forEach(function (q) { l.subVectors(q[0], p); var d = l.length(); k += q[1] * Math.max(0, l.dot(n) / (d || 1) * .8 + .2) / (1 + d * d * 1.5); });
        R *= k * 1.2; G *= k * .93; A *= k * .62;
      }
      if (M) { p.applyMatrix4(M); n.applyQuaternion(N3); }
      if (!o.isik) sicak.forEach(function (q) { l.subVectors(q[0], p); var d = l.length(); w += q[1] * Math.max(0, l.dot(n) / (d || 1) * .85 + .15) / (1 + d * d * 3); });
      B.p.push(p.x, p.y, p.z); B.n.push(n.x, n.y, n.z); B.c.push(R, G, A); B.oz.push(o.isik || 0, o.cark ? 1 : 0, o.sal ? o.sal(p) : 0, w);
    }
  }

  /* ---------- Ev (kendi yerel ekseninde: ön yüz +z) ---------- */
  var EN = 2.2, DER = 1.75, DUV = .98, CATI = 1.02, TB = .16, evM = new U.Matrix4().compose(V(-.3, 0, -.62), new U.Quaternion().setFromEuler(new U.Euler(0, -.3, 0)), V(1, 1, 1));
  var E = new Yapi(), I = new Yapi(), C = [], hale = [], ON = DER / 2, tepe = TB + DUV + CATI;
  function evden(x, y, z) { return V(x, y, z).applyMatrix4(evM); }
  function kutu(Y, rk, x, y, z, a, b, c, o) { Y.ekle(KUTU, rk, Object.assign({ x: x, y: y, z: z, sx: a, sy: b, sz: c }, o || {})); }
  var AGAC = 0x8d5f3c, AGAC2 = 0xc4946a, KOYU = 0x5a3d2c, KREM = 0xf7deb4;
  (function () {
    var i, s, x, z, y;
    kutu(E, 0x6f6a66, 0, .02, 0, EN + .16, .26, DER + .16, { ust: 0xa49b8e });
    // Ön veranda ve basamak
    for (i = 0; i < 11; i++) kutu(E, 0x8a6240, -EN / 2 + .1 + i * .2, .12, ON + .3, .188, .05, .62, { ust: 0xb98d62, oyna: .12 });
    kutu(E, 0x7a5638, 0, .05, ON + .3, EN, .1, .54); kutu(E, 0x9a7350, .12, .03, ON + .7, .7, .1, .2, { ust: 0xc09468 });
    // Yan ve arka duvarlar: dikey tahtalar
    for (s = -1; s < 2; s += 2) for (i = 0; i < 12; i++) kutu(E, AGAC, s * EN / 2, TB + DUV / 2, -ON + (i + .5) * DER / 12, .06, DUV, DER / 12 - .012, { ust: AGAC2, oyna: .16 });
    for (i = 0; i < 14; i++) { x = -EN / 2 + (i + .5) * EN / 14; y = DUV + CATI * (1 - Math.abs(x) / (EN / 2)); kutu(E, AGAC, x, TB + y / 2, -ON, EN / 14 - .012, y, .06, { ust: AGAC2, oyna: .16 }); }
    // Taşıyıcılar ve ön cephe doğramaları
    for (s = -1; s < 2; s += 2) { kutu(E, KOYU, s * EN / 2, TB + DUV / 2, ON, .12, DUV + .04, .12); kutu(E, KOYU, s * EN / 2, TB + DUV / 2, -ON, .12, DUV + .04, .12); kutu(E, KOYU, s * EN / 2, TB + DUV, 0, .1, .09, DER + .1); }
    kutu(E, KOYU, 0, TB + DUV, ON, EN + .1, .1, .1); kutu(E, KOYU, 0, TB + .04, ON, EN, .08, .09);
    [-.62, -.2, .62].forEach(function (a) { kutu(E, KOYU, a, TB + DUV / 2, ON, .055, DUV, .07); });
    [[-.86, .42], [-.41, .36], [.86, .42]].forEach(function (a) { kutu(E, KOYU, a[0], TB + .55, ON, a[1], .032, .05); });
    // Kapı: iki kanat camlı
    [.0, .42].forEach(function (a) { kutu(E, 0x2f6e6a, a, TB + .46, ON + .04, .035, .84, .05); kutu(E, 0x2f6e6a, a + .2, TB + .46, ON + .04, .035, .84, .05); kutu(E, 0x2f6e6a, a + .1, TB + .13, ON + .04, .2, .2, .045); kutu(E, 0x2f6e6a, a + .1, TB + .87, ON + .04, .22, .05, .05); kutu(E, 0x2f6e6a, a + .1, TB + .54, ON + .04, .2, .028, .045); });
    E.ekle(TOP, 0xe8bf6a, { x: .235, y: TB + .42, z: ON + .08, k: .025 });
    // Üçgen alınlık: güneş gibi açılan çıtalar
    kutu(E, KOYU, 0, TB + DUV + CATI / 2, ON, .06, CATI, .07);
    [-1, 1].forEach(function (s) { [.52, 1.02].forEach(function (a) { var L = a < .6 ? .66 : .74; kutu(E, KOYU, s * Math.cos(a) * L / 2, TB + DUV + Math.sin(a) * L / 2, ON, L, .04, .05, { rz: s > 0 ? a : -a }); }); });
    E.ekle(new U.TorusGeometry(.24, .024, 5, 14, Math.PI), KOYU, { y: TB + DUV + .03, z: ON });
    // Çatı: kat kat ahşap kiremit
    var a = Math.atan2(CATI, EN / 2), boy = Math.hypot(CATI, EN / 2) + .24, SR = 8, ST = 13, uz = DER + .44, mor = [0x5d4672, 0x6f5487, 0x7c6093, 0x54405f, 0x86699a];
    [-1, 1].forEach(function (s) {
      function yer(d, h) { return { x: s * (d * Math.cos(a) + h * Math.sin(a)), y: tepe - d * Math.sin(a) + h * Math.cos(a) }; }
      var q = yer(boy / 2, .02); kutu(E, 0x4c3527, q.x, q.y, .04, boy, .05, uz, { rz: s > 0 ? -a : a, ust: 0x6a4a35 });
      for (var j = 0; j < SR; j++) for (var i = 0; i < ST; i++) { var d = (j + .55) * boy / SR, zz = .04 - uz / 2 + (i + .5 + (j % 2 ? .22 : -.22)) * uz / ST, h = yer(d, .065);
        if (s > 0 && j > 2 && j < 6 && i > 5 && i < 10) continue; // tepe penceresinin yeri
        kutu(E, mor[r() * 5 | 0], h.x, h.y, zz, boy / SR * 1.22, .032, uz / ST - .012, { rz: s > 0 ? -a + .09 : a - .09, oyna: .1 }); }
      var on = yer(boy / 2, .05); [ON + .27, -ON - .19].forEach(function (zz) { kutu(E, KREM, on.x, on.y, zz, boy + .06, .1, .05, { rz: s > 0 ? -a : a, oyna: .03 }); });
    });
    for (i = 0; i < 9; i++) kutu(E, 0x8b6f9f, 0, tepe + .09, .04 - uz / 2 + (i + .5) * uz / 9, .17, .06, uz / 9 - .015, { oyna: .1 });
    // Tepe penceresi (sağ yamaç)
    var d0 = 4.5 * boy / SR + .02, tx = d0 * Math.cos(a) + .07 * Math.sin(a), ty = tepe - d0 * Math.sin(a) + .07 * Math.cos(a), tz = .04 - uz / 2 + 8 * uz / ST; 
    I.ekle(KUTU, 0xffb95a, { x: tx, y: ty, z: tz, sx: .46, sy: .03, sz: .56, rz: -a, oyna: 0 });
    [[-.24, 0, .05, .64], [.24, 0, .05, .64], [0, 0, .03, .6]].forEach(function (k) { kutu(E, KOYU, tx + k[0] * Math.cos(a) + .02, ty - k[0] * Math.sin(a) + .02, tz, k[2], .06, k[3], { rz: -a, oyna: 0 }); });
    [-.3, 0, .3].forEach(function (k) { kutu(E, KOYU, tx + .02, ty + .02, tz + k, .5, .06, k ? .05 : .03, { rz: -a, oyna: 0 }); });
    // Sağ yan pencereler, denizlik ve saksılar
    [-.42, .36].forEach(function (z, j) {
      I.ekle(KUTU, 0xffcf86, { x: EN / 2 + .035, y: TB + .56, z: z, sx: .02, sy: .46, sz: .44, oyna: 0 });
      kutu(E, KREM, EN / 2 + .05, TB + .56, z, .03, .48, .03); kutu(E, KREM, EN / 2 + .05, TB + .6, z, .03, .03, .46); [-.23, .23].forEach(function (k) { kutu(E, KREM, EN / 2 + .05, TB + .56, z + k, .05, .54, .045); }); kutu(E, KREM, EN / 2 + .05, TB + .81, z, .06, .05, .54);
      kutu(E, 0x7a5638, EN / 2 + .1, TB + .28, z, .15, .1, .5); for (i = 0; i < 9; i++) E.ekle(TOP, i % 3 ? 0x5d9150 : [0xf3a9b6, 0xf6c14f][j], { x: EN / 2 + ar(.06, .15), y: TB + ar(.35, .43), z: z + ar(-.22, .22), k: ar(.035, .06) });
    });
    // Baca: hafif eğri, tuğla tuğla; ağzı kalem ucu gibi genişler
    var bx = .5, bz = -.42;
    for (i = 0; i < 10; i++) { y = tepe - .62 + i * .115; var kay = Math.sin(i * .5) * .025; for (var j = 0; j < 4; j++) { var g = j * Math.PI / 2, yan = i % 2 ? .035 : -.035; E.ekle(KUTU, [0xa9654c, 0xb9775a, 0x935540, 0xc58a6b][r() * 4 | 0], { x: bx + kay + Math.sin(g) * .1 + Math.cos(g) * yan, y: y, z: bz + Math.cos(g) * .1 - Math.sin(g) * yan, sx: .2, sy: .1, sz: .09, ry: g, oyna: .08 }); } }
    E.ekle(new U.CylinderGeometry(.23, .16, .13, 8, 1, true), 0x5b4a48, { x: bx - .02, y: tepe + .56, z: bz, ry: .39, ust: 0x9b8480 });
    I.ekle(new U.CircleGeometry(.19, 8), 0xffc36e, { x: bx - .02, y: tepe + .585, z: bz, rx: -Math.PI / 2, oyna: 0 });
    C.push(evden(bx - .02, tepe + .62, bz));
  })();

  // İç mekân: gerçek bir oda; ışığı kat() içinde pişirilir
  var O = new Yapi(), LAMBA = [[V(-.42, TB + .92, .22), 1.9], [V(.5, TB + .95, .05), 1.7]];
  (function () {
    var i, j, D1 = ON - .04, W1 = EN / 2 - .04;
    O.ekle(new U.PlaneGeometry(2 * W1, 2 * D1, 10, 8), 0xa87448, { y: TB + .012, rx: -Math.PI / 2, oyna: .1 });
    O.ekle(new U.PlaneGeometry(2 * W1, DUV + CATI, 12, 12), 0xd9b98a, { y: TB + (DUV + CATI) / 2, z: -D1, oyna: .03, egri: function (v) { var h = v.y + (DUV + CATI) / 2, en = h > DUV ? W1 * (1 - (h - DUV) / CATI) : W1; v.x = Math.max(-en, Math.min(en, v.x)); } });
    [-1, 1].forEach(function (s) { O.ekle(new U.PlaneGeometry(2 * D1, DUV, 8, 6), 0xcfae80, { x: s * W1, y: TB + DUV / 2, ry: -s * Math.PI / 2, oyna: .04 });
      O.ekle(new U.PlaneGeometry(1, 1, 6, 6), 0xb98a5c, { oyna: .05, egri: function (v) { var u = v.x + .5; v.set(s * W1 * u, TB + DUV - .03 + CATI * (1 - u) * .97, s * v.y * 2 * D1); } }); });
    // Kiriş ve sarkan lambalar
    [-.35, .5].forEach(function (z) { kutu(O, 0x7a5236, 0, TB + DUV + .02, z, 2 * W1, .07, .07); });
    LAMBA.forEach(function (q, i) { kutu(O, 0x4a382c, q[0].x, q[0].y + .22, q[0].z, .012, .34, .012); O.ekle(new U.ConeGeometry(.15, .12, 12, 1, true), i ? 0x3f7d78 : 0xc8553d, { x: q[0].x, y: q[0].y + .07, z: q[0].z, oyna: 0 }); I.ekle(TOP, 0xfff0c8, { x: q[0].x, y: q[0].y, z: q[0].z, k: .055, oyna: 0 }); });
    // Raflar: kitaplar ve boya kavanozları
    [.42, .72, 1.12].forEach(function (y, k) { var w = k === 2 ? 1.0 : 1.7; kutu(O, 0x7a5236, 0, TB + y, -D1 + .1, w, .03, .19); for (var x = -w / 2 + .05; x < w / 2 - .05;) { if (r() < .24) { var c = KR[r() * 6 | 0]; O.ekle(sil(.045, .045, .11, 8), c, { x: x + .05, y: TB + y + .07, z: -D1 + .11, oyna: 0 }); O.ekle(sil(.047, .047, .02, 8), 0xf3ead6, { x: x + .05, y: TB + y + .135, z: -D1 + .11 }); x += .125; } else { var t = ar(.026, .046), h = ar(.14, .21); kutu(O, [0xc8553d, 0x2f6e6a, 0xe0a32c, 0x7c6093, 0xf0e2c6, 0x4f8fcf, 0x8f3f4c][r() * 7 | 0], x + t / 2, TB + y + .015 + h / 2, -D1 + .1, t, h, .13, { oyna: .02 }); x += t + .004; } } });
    // Çalışma masası, kâğıtlar, kavanozda fırçalar
    kutu(O, 0x8f6038, -.52, TB + .36, .2, .8, .04, .46, { ust: 0xd0a06c }); [[-.87, .01], [-.17, .01], [-.87, .39], [-.17, .39]].forEach(function (k) { kutu(O, 0x6e4a2e, k[0], TB + .18, k[1], .045, .35, .045); });
    [[-.66, .26, .3], [-.42, .2, -.25], [-.52, .34, .05]].forEach(function (k, i) { kutu(O, [0xfff8e8, 0xf7ead0, 0xfff8e8][i], k[0], TB + .386 + i * .003, k[1], .17, .006, .22, { ry: k[2], oyna: 0 }); }); 
    for (i = 0; i < 4; i++) O.ekle(sil(.034, .034, .08, 8), KR[i], { x: -.84 + i * .085, y: TB + .42, z: .05, oyna: 0 });
    O.ekle(sil(.045, .04, .12, 8), 0xe8ddc6, { x: -.22, y: TB + .44, z: .1 }); for (i = 0; i < 5; i++) O.ekle(sil(.007, .007, .2, 4), 0xb07a46, { x: -.22 + (i - 2) * .014, y: TB + .55, z: .1, rz: (2 - i) * .13, rx: (i % 2 - .5) * .2 });
    kutu(O, 0x6e4a2e, -.5, TB + .2, .56, .2, .03, .2); [-.08, .08].forEach(function (k) { kutu(O, 0x6e4a2e, -.5 + k, TB + .1, .56 + k * .8, .025, .2, .025); kutu(O, 0x6e4a2e, -.5 - k, TB + .1, .56 + k * .8, .025, .2, .025); });
    // Şövale: tuvalde küçük bir ada resmi
    var sx = .72, sz = .12; [-1, 1].forEach(function (s) { kutu(O, 0x6e4a2e, sx + s * .12, TB + .36, sz, .028, .74, .028, { rz: s * .1 }); }); kutu(O, 0x6e4a2e, sx, TB + .24, sz + .03, .36, .03, .06);
    kutu(O, 0x2c6f86, sx, TB + .46, sz + .035, .42, .4, .02, { ust: 0xf2b27a, oyna: 0 }); O.ekle(new U.CircleGeometry(.055, 12), 0xfff0c4, { x: sx + .1, y: TB + .56, z: sz + .05, oyna: 0 }); O.ekle(new U.CircleGeometry(.12, 10, 0, Math.PI), 0x5fa84c, { x: sx - .05, y: TB + .4, z: sz + .052, oyna: .06 }); O.ekle(new U.CircleGeometry(.12, 10, Math.PI, Math.PI), 0x6d5145, { x: sx - .05, y: TB + .4, z: sz + .052, oyna: .06 });
    // Tavandan sarkan kâğıt kuşlar
    [[-.1, 1.22, .35], [.25, 1.42, .1], [-.4, 1.36, -.2]].forEach(function (k, i) { kutu(O, 0x8a6a4a, k[0], TB + k[1] + .16, k[2], .006, .28, .006); [-1, 1].forEach(function (s) { O.ekle(new U.CircleGeometry(.12, 3), [0xfff3dc, 0xf7c9b0, 0xcfe6df][i], { x: k[0] + s * .06, y: TB + k[1], z: k[2], rx: -1.2, rz: s * .5, sx: .8, sy: .5, oyna: 0 }); }); });
  })();

  /* ---------- Ada, bahçe ve dışarıdaki işler ---------- */
  var Y = new Yapi(), RA = 2.75, sd = 63.4, S = new Yapi(), F = new Yapi(), W = new Yapi(), askilar = [], fenerler = [];
  function yuk(x, z) { return .1 * gur(x * .7 + sd, sd, z * .7) + .035 * gur(x * 2.4, sd, z * 2.4); }
  ek.adaGovde(Y, RA, 4.1, sd, [0x6c9a62, 0x9dbd74, 0xa38b78, 0x59626f]);
  var RG = V(1.72, 2.06, .5); // rüzgârgülünün göbeği
  (function () {
    var i, j, k, x, z, a;
    ek.agac(Y, -2.0, yuk(-2.0, -.35), -.35, 1.45, 0x5b4640, 0x7a62a6, 0xe2cbf0); ek.agac(Y, 1.75, 0, -1.25, 1.05, 0x5b4640, 0x6f5a9c, 0xd6bdec);
    ek.cam(Y, -1.35, 0, -1.95, 1.35, 0x2f5c50, 0x7fa574); ek.cam(Y, .85, 0, -2.1, 1.1, 0x2f5c50, 0x7fa574); ek.cam(Y, -2.15, 0, -1.25, .8, 0x2f5c50, 0x7fa574);
    // Taş yol
    for (i = 0; i < 8; i++) { k = i / 7; x = -.45 + k * .75 + Math.sin(k * 5) * .12; z = .78 + k * 1.55; Y.ekle(sil(.15, .17, .05, 7), 0x9c9482, { x: x, y: yuk(x, z) + .02, z: z, ry: i * 1.7, sx: ar(.8, 1.15), sz: ar(.7, 1), ust: 0xd6ccb4 }); }
    // Boya kavanozları: önde yarım ay, fırçaları içinde
    function kavanoz(x, z, k, rk, firca) { var y = yuk(x, z); Y.ekle(sil(.15, .14, .27, 14), rk, { x: x, y: y + .135 * k, z: z, k: k, oyna: .02 }); Y.ekle(new U.TorusGeometry(.15, .018, 5, 16), 0xf4ecda, { x: x, y: y + .285 * k, z: z, k: k, rx: Math.PI / 2, oyna: 0 }); Y.ekle(sil(.146, .15, .04, 14, true), 0xf4ecda, { x: x, y: y + .265 * k, z: z, k: k, oyna: 0 }); Y.ekle(new U.CircleGeometry(.14, 14), rk, { x: x, y: y + .275 * k, z: z, k: k, rx: -Math.PI / 2, oyna: 0 });
      kutu(Y, 0xfaf3e2, x, y + .13 * k, z + .143 * k, .15 * k, .11 * k, .015 * k, { oyna: 0 }); for (var j = 0; j < 2; j++) Y.ekle(sil(.018, .012, .12, 5), rk, { x: x + (j ? .1 : -.085) * k, y: y + (.21 - j * .03) * k, z: z + .118 * k, k: k, oyna: 0 });
      if (firca) { var e = firca, L = .62 * k, c = Math.cos(e), s = Math.sin(e); Y.ekle(sil(.017, .022, .5, 6), 0xc68a4e, { x: x - s * L * .62, y: y + .2 * k + c * L * .62, z: z, k: k, rz: e, ust: 0x8a4b36 }); Y.ekle(sil(.028, .024, .09, 6), 0xc9ced0, { x: x - s * L * 1.08, y: y + .2 * k + c * L * 1.08, z: z, k: k, rz: e, oyna: 0 }); Y.ekle(new U.ConeGeometry(.034, .15, 6), rk, { x: x - s * L * 1.27, y: y + .2 * k + c * L * 1.27, z: z, k: k, rz: e, oyna: .02 }); } }
    kavanoz(-1.66, 1.3, 1.15, KR[4], -.2); kavanoz(-1.24, 1.55, .95, KR[3], 0); kavanoz(-1.28, 1.12, .8, KR[0], -.3); kavanoz(-.88, 1.78, .72, KR[2], .2); kavanoz(.72, 1.62, .9, KR[5], -.25);
    // Devrilmiş kavanoz: boya kıyıdan aşağı süzülür
    x = 1.18; z = 1.72; Y.ekle(sil(.15, .14, .3, 14), 0xf4ecda, { x: x, y: yuk(x, z) + .16, z: z, rx: 1.45, rz: -.35, oyna: 0 }); Y.ekle(new U.CircleGeometry(.125, 12), KR[1], { x: x + .055, y: yuk(x, z) + .15, z: z + .155, rx: -.1, ry: .35, oyna: 0 });
    var su = []; [[1.24, .06, 1.9], [1.3, .055, 2.1], [1.33, .05, 2.32], [1.36, -.05, 2.52], [1.37, -.35, 2.56], [1.36, -.75, 2.5], [1.35, -1.05, 2.42]].forEach(function (q) { su.push(V(q[0], q[1], q[2])); });
    Y.ekle(akis(su, .12, .02), KR[1], { oyna: .01, yumusak: true }); Y.ekle(akis([V(1.4, .06, 2.05), V(1.5, .04, 2.28), V(1.55, -.08, 2.42), V(1.56, -.4, 2.42)], .07, .015), KR[1], { oyna: .01, yumusak: true });
    [[1.35, -1.32, 2.4, .035], [1.35, -1.55, 2.4, .022], [1.56, -.56, 2.42, .024]].forEach(function (q) { Y.ekle(TOP, KR[1], { x: q[0], y: q[1], z: q[2], k: q[3], sy: 1.7, oyna: 0 }); });
    Y.ekle(sil(.3, .3, .03, 14), KR[1], { x: 1.26, y: yuk(1.26, 2.0) + .03, z: 2.0, sz: .75, oyna: 0, egri: function (v) { var q = 1 + .22 * gur(v.x * 7, 1, v.z * 7); v.x *= q; v.z *= q; } });
    // Kıyıda renkli kalemlerden çit
    for (i = 0; i < 15; i++) { a = 1.02 + i * .135; if (a > 2.65) break; x = Math.sin(a) * 2.42; z = Math.cos(a) * 2.42; j = KR[i % 6]; k = .4 + .1 * Math.sin(i * 2.2); var yy = yuk(x, z); Y.ekle(sil(.052, .052, k, 6), j, { x: x, y: yy + k / 2, z: z, rz: ar(-.05, .05), oyna: .06 }); Y.ekle(new U.ConeGeometry(.052, .12, 6), 0xecc99a, { x: x, y: yy + k + .06, z: z, oyna: .02 }); Y.ekle(new U.ConeGeometry(.02, .05, 6), j, { x: x, y: yy + k + .1, z: z, oyna: 0 }); }
    // Çimen, çiçek, taş
    function bos(x, z) { return Math.abs(x + .3) < 1.35 && z > -1.7 && z < .85; }
    for (i = 0; i < (hafif ? 130 : 260); i++) { a = r() * TAU; k = Math.sqrt(r()) * RA * .88; x = Math.cos(a) * k; z = Math.sin(a) * k; if (bos(x, z)) continue; k = ar(.05, .11); for (j = 0; j < 3; j++) Y.ekle(new U.ConeGeometry(.018, 1, 3), 0x4f8450, { x: x + ar(-.05, .05), y: yuk(x, z) + k * .7, z: z + ar(-.05, .05), sy: k * 1.7, rx: ar(-.35, .35), rz: ar(-.35, .35), ust: 0xbcd481 }); }
    for (i = 0; i < 80; i++) { a = r() * TAU; k = ar(1.5, 2.45); x = Math.cos(a) * k; z = Math.sin(a) * k; if (bos(x, z)) continue; j = ar(.12, .24); Y.ekle(sil(.008, .01, j, 3), 0x5d8a4e, { x: x, y: yuk(x, z) + j / 2, z: z }); Y.ekle(TOP, [0xcdb2e6, 0xf6efe0, 0xf4d58a][i % 3], { x: x, y: yuk(x, z) + j, z: z, k: .042, sy: .75 }); }
    for (i = 0; i < 12; i++) { a = r() * TAU; x = Math.cos(a) * 2.35; z = Math.sin(a) * 2.35; Y.ekle(TAS, 0x767c80, { x: x, y: yuk(x, z), z: z, k: ar(.08, .18), sy: .7, ry: r() * 6, ust: 0xc3c2b4 }); }

    // Rüzgârgülü: altı kümenin renginde katlanmış kâğıt
    Y.ekle(ip([V(RG.x, -.1, RG.z - .1), V(RG.x + .03, 1, RG.z - .1), V(RG.x, RG.y + .5, RG.z - .1)], .04), 0x7a5638, { ust: 0xc4946a }); Y.ekle(TOP, 0xe8bf6a, { x: RG.x, y: RG.y + .54, z: RG.z - .1, k: .065 });
    for (i = 0; i < 6; i++) { a = i / 6 * TAU; // Kanat: düz yarı + merkeze kıvrılan uç
      var g = new U.PlaneGeometry(1, 1, 8, 5), c = Math.cos(a), s = Math.sin(a);
      W.ekle(g, KR[i], { oyna: .015, ust: KR[i], egri: function (v) { var u = v.x + .5, w = v.y + .5, R = .1 + .68 * u, b = w * .92 * Math.pow(u, .8), kv = Math.max(0, w - .45) / .55, X = Math.cos(b) * R * (1 - .42 * kv * kv * u), Q = Math.sin(b) * R * (1 - .5 * kv * kv * u), Z = .19 * Math.sin(kv * 1.9) * u + .02; v.set(RG.x + X * c - Q * s, RG.y + X * s + Q * c, RG.z + Z); } }); }
    W.ekle(TOP, 0xfff3d8, { x: RG.x, y: RG.y, z: RG.z + .06, k: .085, oyna: 0 }); 

    // Fener ipi: rüzgârgülünün direğinden evin alnına
    function halat(A, Z, sark, n, f) { var p = []; for (var i = 0; i <= n; i++) { var k = i / n, v = A.clone().lerp(Z, k); v.y -= Math.sin(k * Math.PI) * sark; p.push(v); if (i && i < n) f(v, i); } Y.ekle(ip(p, .009), 0x4b4038); }
    var kose1 = evden(EN / 2 + .1, TB + DUV - .02, ON + .22), kose2 = evden(-EN / 2 - .1, TB + DUV - .02, ON + .22), dalU = V(-2.18, 1.3, 1.0); Y.ekle(ip([V(-2.18, -.1, 1.0), V(-2.2, .7, 1.0), V(-2.18, 1.38, 1.0)], .03), 0x7a5638, { ust: 0xc4946a }); Y.ekle(TOP, 0xe8bf6a, { x: -2.18, y: 1.4, z: 1.0, k: .05 });
    halat(V(RG.x, RG.y + .46, RG.z - .1), evden(0, tepe - .02, ON + .3), .34, 6, function (v, i) { fenerler.push([v, KR[(i * 5 + 1) % 6]]); });
    fenerler.push([kose1, KR[3]], [kose2, KR[1]]);
    fenerler.forEach(function (q) { var v = q[0]; S.ekle(sil(.006, .006, .1, 3), 0x4b4038, { x: v.x, y: v.y - .05, z: v.z }); S.ekle(sil(.03, .07, .035, 8), 0x5a4031, { x: v.x, y: v.y - .11, z: v.z }); S.ekle(sil(.07, .045, .025, 8), 0x5a4031, { x: v.x, y: v.y - .275, z: v.z }); F.ekle(new U.CylinderGeometry(.07, .06, .14, 8), q[1], { x: v.x, y: v.y - .195, z: v.z, ust: 0xffe2a4, oyna: 0 }); q[2] = V(v.x, v.y - .2, v.z); });
    // Kuruyan resimler: evden mor ağaca ipte
    halat(kose2.clone().add(V(-.02, .02, 0)), dalU, .16, 5, function (v, i) { askilar.push(v); var g = new U.PlaneGeometry(.17, .22, 2, 3), y = .12; S.ekle(g, 0xfff6e2, { x: v.x, y: v.y - y, z: v.z, ry: .2, oyna: 0 }); S.ekle(new U.CircleGeometry(.05, 9), KR[(i * 2 + 1) % 6], { x: v.x + .004, y: v.y - y + .01, z: v.z + .014, ry: .2, oyna: 0 }); S.ekle(new U.PlaneGeometry(.12, .022), KR[(i * 2) % 6], { x: v.x + .004, y: v.y - y - .07, z: v.z + .014, ry: .2, rz: .1, oyna: 0 }); });
    // Palet biçiminde tabela
    x = -.52; z = 2.25; Y.ekle(sil(.025, .03, .55, 6), 0x6b4a35, { x: x, y: yuk(x, z) + .25, z: z }); Y.ekle(sil(.24, .24, .035, 20), 0xc79a66, { x: x, y: yuk(x, z) + .6, z: z + .03, rx: Math.PI / 2 - .1, sx: 1.2, sz: .88, ust: 0xe3bd8a, oyna: .01 }); for (i = 0; i < 6; i++) { a = .5 + i * .8; Y.ekle(TOP, KR[i], { x: x + Math.cos(a) * .175, y: yuk(x, z) + .6 + Math.sin(a) * .13, z: z + .055, sx: .04, sy: .036, sz: .018, oyna: 0 }); }
  })();

  /* ---------- Işıklar: gerçek lamba yerine köşelere pişirilir ---------- */
  sicak.push([evden(-.5, .55, ON + .12), 1.5], [evden(.45, .55, ON + .12), 1.5], [evden(EN / 2 + .25, .6, 0), .9]);
  fenerler.forEach(function (q) { sicak.push([q[2], .55]); });
  kat(Y); kat(E, { M: evM }); kat(O, { M: evM, isik: 1, lamba: LAMBA }); kat(I, { M: evM, isik: 1.35 }); kat(W, { cark: true, isik: .42 });
  var ustY = fenerler.concat(askilar.map(function (v) { return [v]; }));
  function sal(p) { var en = 1e9, h = 0; ustY.forEach(function (q) { var d = Math.hypot(q[0].x - p.x, q[0].z - p.z); if (d < en) { en = d; h = q[0].y - p.y; } }); return Math.max(0, h); }
  kat(S, { sal: sal }); kat(F, { sal: sal, isik: 1.3 });

  var zaman = { value: 0 }, govde = new U.BufferGeometry();
  [['position', B.p, 3], ['normal', B.n, 3], ['color', B.c, 3], ['oz', B.oz, 4]].forEach(function (q) { govde.setAttribute(q[0], new U.Float32BufferAttribute(q[1], q[2])); });
  var mal = new U.MeshStandardMaterial({ vertexColors: true, roughness: .84, metalness: 0, side: U.DoubleSide });
  mal.onBeforeCompile = function (s) {
    s.uniforms.zt = zaman; s.uniforms.rg = { value: RG };
    s.vertexShader = 'attribute vec4 oz;uniform float zt;uniform vec3 rg;varying vec2 vOz;\n' + s.vertexShader
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nfloat da=zt*.55*oz.y;mat2 dm=mat2(cos(da),-sin(da),sin(da),cos(da));objectNormal.xy=mix(objectNormal.xy,dm*objectNormal.xy,oz.y);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nif(oz.y>.5)transformed.xy=dm*(transformed.xy-rg.xy)+rg.xy;float sl=oz.z*(sin(zt*1.15+position.x*1.6)*.16+sin(zt*2.1+position.x*4.)*.05);transformed.x+=sl;transformed.z+=sl*.7;vOz=oz.xw;');
    s.fragmentShader = 'varying vec2 vOz;uniform float zt;\n' + s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 kr=diffuseColor.rgb;diffuseColor.rgb*=1.-min(vOz.x,1.);')
      .replace('#include <emissivemap_fragment>', 'float ny=.96+.04*sin(zt*1.7);totalEmissiveRadiance+=kr*vOz.x*ny+kr*vec3(1.,.56,.22)*min(vOz.y,1.6)*ny*(1.-min(vOz.x,1.));');
  };
  var ev = new U.Mesh(govde, mal); ev.castShadow = ev.receiveShadow = true; grup.add(ev);

  /* ---------- Cam: yalnız eğik ışık yansımaları ---------- */
  if (!hafif) (function () {
    var p = [], u = [], z = ON + .015; function uc(a, b, c) { [a, b, c].forEach(function (k) { var q = evden(k[0], k[1], z); p.push(q.x, q.y, q.z); u.push(k[0], k[1]); }); }
    var w = EN / 2, y0 = TB, y1 = TB + DUV; uc([-w, y0], [w, y0], [w, y1]); uc([-w, y0], [w, y1], [-w, y1]); uc([-w, y1], [w, y1], [0, tepe]);
    var g = new U.BufferGeometry(); g.setAttribute('position', new U.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new U.Float32BufferAttribute(u, 2));
    var m = new U.Mesh(g, new U.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: U.DoubleSide, blending: U.AdditiveBlending, vertexShader: 'varying vec2 k;varying vec3 w;void main(){k=uv;vec4 q=modelMatrix*vec4(position,1.);w=normalize(cameraPosition-q.xyz);gl_Position=projectionMatrix*viewMatrix*q;}',
      fragmentShader: 'varying vec2 k;varying vec3 w;void main(){float d=k.x*.8+k.y+w.x*1.4;float s=smoothstep(.06,.0,abs(fract(d*.55)-.4)-.07)+.6*smoothstep(.03,.0,abs(fract(d*.55)-.62)-.012);gl_FragColor=vec4(vec3(.75,.9,1.)*(s*.1+.02),1.);}' }));
    m.renderOrder = 2; grup.add(m);
  })();

  /* ---------- Harfler ve haleler: tek nokta bulutu ---------- */
  var BACA = C[0], harf = 'aöykübdeıümiçgşğ', NH = hafif ? 20 : 32, np = [], nr = [], nt = [], i;
  fenerler.forEach(function (q) { np.push(q[2].x, q[2].y, q[2].z + .06); var c = renk(q[1]).lerp(renk(0xffc070), .55); nr.push(c.r, c.g, c.b); nt.push(-1, .95, r(), .34); });
  [[evden(-.45, TB + .6, ON + .3), 1.7, .2], [evden(.5, TB + .6, ON + .3), 1.7, .2], [evden(0, TB + 1.35, ON + .25), 1.5, .16], [evden(EN / 2 + .25, TB + .55, 0), 1.5, .2], [BACA.clone().add(V(0, .05, 0)), 1.0, .5]].forEach(function (q) { np.push(q[0].x, q[0].y, q[0].z); var c = renk(0xffb765); nr.push(c.r, c.g, c.b); nt.push(-1, q[1], r(), q[2]); });
  for (i = 0; i < NH; i++) { np.push(BACA.x, BACA.y, BACA.z); var hc = renk([0x4c3566, 0x1f6a68, 0x8a3f3a, 0x4c3566][i % 4]); nr.push(hc.r, hc.g, hc.b); nt.push(i % 16, ar(.2, .33), (i + r() * .6) / NH, r()); }
  var tuval = document.createElement('canvas'); tuval.width = tuval.height = 512; var cx = tuval.getContext('2d'); 
  function harfYaz() { cx.clearRect(0, 0, 512, 512); cx.font = '600 92px Literata,Georgia,serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#fff'; for (var i = 0; i < 16; i++) cx.fillText(harf[i], i % 4 * 128 + 64, (i >> 2) * 128 + 62); }
  harfYaz(); var doku = new U.CanvasTexture(tuval); doku.flipY = false; if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { harfYaz(); doku.needsUpdate = true; });
  var ng = new U.BufferGeometry(); ng.setAttribute('position', new U.Float32BufferAttribute(np, 3)); ng.setAttribute('rk', new U.Float32BufferAttribute(nr, 3)); ng.setAttribute('tur', new U.Float32BufferAttribute(nt, 4)); ng.computeBoundingSphere(); ng.boundingSphere.radius += 3;
  // Ortak yol: bacadan dar bir sütun olarak çıkar, sonra rüzgârla sola açılan sarmala döner
  var YOLU = 'vec3 yol(float k,float f){float a=k*7.5+f*6.283;float q=.05+.62*k*k+.16*k*sin(f*40.);return vec3(-2.3*k*k+cos(a)*q,1.75*(1.-pow(1.-k,1.5)),sin(a)*q*.8+.6*k*k);}\n';
  var nm = new U.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, premultipliedAlpha: true, uniforms: { t: zaman, h: { value: 800 }, d: { value: doku }, isik: { value: ek.isikDoku } },
    vertexShader: YOLU + 'attribute vec3 rk;attribute vec4 tur;uniform float t,h;varying vec3 c;varying vec4 z;void main(){vec3 p=position;c=rk;float s=tur.y,o;if(tur.x<-.5){o=tur.w*(.92+.08*sin(t*1.3+tur.z*20.));z=vec4(-1.,0.,0.,1.);}else{float k=fract(t*.055+tur.z);p+=yol(k,tur.w);s*=.5+.7*smoothstep(0.,.35,k);o=smoothstep(0.,.05,k)*(1.-smoothstep(.72,.98,k));c=mix(vec3(1.,.8,.42),c,smoothstep(.06,.34,k));float a=sin(t*.7+tur.w*30.)*.55;z=vec4(tur.x,cos(a),sin(a),1.);}z.w=o;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=s*h*projectionMatrix[1][1]*.5/-m.z;}',
    fragmentShader: 'uniform sampler2D d,isik;varying vec3 c;varying vec4 z;void main(){if(z.x<-.5){float g=texture2D(isik,gl_PointCoord).a;gl_FragColor=vec4(pow(c,vec3(.4545))*g*z.w,0.);}else{vec2 q=gl_PointCoord-.5;q=mat2(z.y,z.z,-z.z,z.y)*q*1.35;if(max(abs(q.x),abs(q.y))>.49)discard;vec2 g=(vec2(mod(z.x,4.),floor(z.x/4.))+q+.5)/4.;float a=texture2D(d,g).a*z.w;gl_FragColor=vec4(pow(c,vec3(.4545))*a,a*.95);}}' });
  var nk = new U.Points(ng, nm); nk.renderOrder = 4; grup.add(nk);

  /* ---------- Kuşlar: harf sütununun ucunda doğar, atölyenin üstünde geniş bir halka çizer ---------- */
  var kg = [0, 0, .34, .03, .07, -.05, -.03, .07, -.05, 0, 0, .34, 0, -.09, -.02, .03, .07, -.05, 0, 0, .34, -.03, .07, -.05, 0, -.09, -.02, 0, .22, -.42, .03, .07, -.05, 0, -.09, -.02, 0, .22, -.42, 0, -.09, -.02, -.03, .07, -.05, 0, 0, .34, 0, .16, .36, .02, .04, .2, 0, .16, .36, 0, .1, .48, 0, .11, .37], kn = [0, .06, .13, 0, .06, -.13, .52, .13, -.1, 0, .06, .13, .52, .13, -.1, .3, .11, .09];
  for (i = 0; i < 18; i += 3) kg.push(kn[i], kn[i + 1], kn[i + 2]); for (i = 0; i < 18; i += 3) kg.push(-kn[i], kn[i + 1], kn[i + 2]);
  var kb = new U.BufferGeometry(), NK = hafif ? 9 : 13, kus, km; kb.setAttribute('position', new U.Float32BufferAttribute(kg, 3)); kb.computeVertexNormals();
  km = new U.ShaderMaterial({ side: U.DoubleSide, uniforms: { t: zaman, b: { value: BACA } },
    vertexShader: YOLU + ['uniform float t;uniform vec3 b;varying vec3 n;varying vec3 c;',
      // k: ömür; ilk bölümde sütunun ucundan ayrılır, sonra evin çevresinde yükselen geniş halka
      'vec3 yer(float k,float f){vec3 a=yol(.78,f)+b;float w=f*2.2+2.6+k*7.2;float R=1.9+1.7*smoothstep(0.,.5,k)+.5*f;vec3 h=vec3(cos(w)*R-.2,b.y+.75-k*.5+.45*sin(k*15.+f*9.)+f*.5,sin(w)*R*.75);return mix(a,h,smoothstep(0.,.3,k));}',
      'void main(){float f=instanceMatrix[3].x,k=fract(t*.032+instanceMatrix[3].y),s=instanceMatrix[3].z;vec3 p=yer(k,f),q=yer(k+.004,f),z=normalize(q-p),x=normalize(cross(vec3(0.,1.,0.),z)),y=cross(z,x);',
      'float e=sin(t*(4.6+f*1.5)+f*30.)*(.5+.3*sin(t*.5+f*20.))+.12;vec3 v=position;float g=abs(v.x);if(g>.05)v=vec3(sign(v.x)*g*cos(e),v.y+g*sin(e),v.z);',
      's*=smoothstep(0.,.08,k)*(1.-smoothstep(.9,1.,k));float yat=.3;x=x*cos(yat)+y*sin(yat);y=cross(z,x);vec3 nn=normal;if(g>.05)nn=vec3(-sign(v.x)*sin(e)*abs(nn.y),cos(e)*nn.y,nn.z);',
      'n=normalize(mat3(modelMatrix)*(x*nn.x+y*nn.y+z*nn.z));c=vec3(1.);\n#ifdef USE_INSTANCING_COLOR\nc=instanceColor;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*vec4(p+(x*v.x+y*v.y+z*v.z)*s,1.);}'].join('\n'),
    fragmentShader: 'varying vec3 n;varying vec3 c;void main(){vec3 m=normalize(n);if(!gl_FrontFacing)m=-m;float g=max(dot(m,normalize(vec3(-.67,.67,-.32))),0.),d=max(dot(m,normalize(vec3(.55,.4,.73))),0.);gl_FragColor=vec4(c*(vec3(.68,.64,.62)+vec3(.75,.58,.38)*g+vec3(.3,.33,.36)*d),1.);\n#include <colorspace_fragment>\n}' });
  kus = new U.InstancedMesh(kb, km, NK); var M4 = new U.Matrix4();
  for (i = 0; i < NK; i++) { M4.identity().setPosition((i * .618) % 1, (i + .5 * r()) / NK, ar(.62, .95)); kus.setMatrixAt(i, M4); kus.setColorAt(i, i % 3 === 1 ? renk(KR[(i / 3 | 0) % 6]).lerp(renk(0xfff6e4), .45) : renk(0xfff6e4)); }
  kus.boundingSphere = ng.boundingSphere.clone(); kus.boundingSphere.center.copy(BACA); kus.boundingSphere.radius = 6; grup.add(kus);

  ek.canli.push(function (t) { if (ek.kamera.position.distanceTo(MERKEZ) > 70) return; zaman.value = t; nm.uniforms.h.value = D.cizer.domElement.height; grup.position.y = MERKEZ.y + Math.sin(t * .35 + .8) * .07; });

  /* ---------- Bölümün kamera durağı ---------- */
  D.atolyeAdasi = grup;
  D.atolye = function (u, dar) { return { x: 0, y: MERKEZ.y + (dar ? 1.55 : 1.75), z: 0, yaw: .1 + u * .8, pit: .13 + u * .1, uz: dar ? 18.8 : 13, oy: dar ? .06 : .05 }; };
});
