// Uçurtma Şenliği: Filiz Bahçesi'ndeki makaralardan ve Işıklı Pencereler'in evlerinden altı kümenin renginde uçurtmalar yükselir;
// aralarında üç sıcak hava balonu süzülür. Rüzgâr büyük ağacın çevresinde döner, bu yüzden iki adada da uçurtmalar aynı yana yatar.
// Çizim sayısı: 2. Uçurtma, ip, kuyruk ve balonların hepsi tek gövdedir; hareketi köşe gölgelendiricisi hesaplar (durumsuz: yalnız t'ye bağlı).
DO.dunyaEk.push(function (ek) {
  var U = ek.U, D = ek.D, V = ek.V, renk = ek.renk, r = ek.r, Yapi = ek.Yapi, hafif = ek.hafif, TAU = Math.PI * 2;
  var MAVI = 0x4f8fcf, TURUNCU = 0xe0713a, CAM = 0x2fae94, SARI = 0xe0a32c, PEMBE = 0xdb7ba0, YESIL = 0x5fa84c, KREM = 0xfff1d6, KR = [MAVI, TURUNCU, CAM, SARI, PEMBE, YESIL];
  var KUTU = new U.BoxGeometry(1, 1, 1), TOP = new U.IcosahedronGeometry(1, 1);
  function sil(a, b, h, n, acik) { return new U.CylinderGeometry(a, b, h, n || 10, 1, !!acik); }
  function ada(k) { return D.adalar.find(function (a) { return a.kume === k; }); }
  var ADA = [ada('umut'), ada('bag')];

  /* ---------- Kim nereden, nereye uçuyor (ada ekseninde; +z dışarı, yani okura bakar) ---------- */
  // a: ada, ip: ipin bağlandığı yer, yer: gökteki yeri, dar: telefondaki yeri, k: boy, bicim, renk, L: kuyruk boyu
  var RAF = V(1.66, .02, -.02); // Filiz Bahçesi'ndeki makara sehpası
  function makara(i) { return V(RAF.x + .02, .43, RAF.z + (i - 2.5) * .17); }
  var UC = [
    { a: 0, ip: makara(3), yer: V(3.05, 2.2, -2.3), dar: V(1.75, 3.55, -2.2), k: .64, bicim: 'alti', renk: null, L: 2.5, bas: 1 },
    { a: 1, ip: V(-.67, .93, .24), yer: V(2.75, 2.45, -2.3), dar: V(1.5, 3.5, -2.2), k: .56, bicim: 'kitap', renk: CAM, L: 2.1, bas: 1 },
    { a: 0, ip: makara(5), yer: V(4.5, 1.35, -1.8), dar: V(2.35, 2.35, -1.5), k: .42, bicim: 'baklava', renk: PEMBE, L: 1.9 },
    { a: 0, ip: makara(0), yer: V(2.2, 3.75, -3.7), dar: V(.75, 4.6, -3.2), k: .43, bicim: 'alti', renk: MAVI, L: 1.9 },
    { a: 1, ip: V(.8, .8, -.02), yer: V(4.05, 3.35, -3.0), dar: V(2.2, 4.4, -2.6), k: .46, bicim: 'baklava', renk: TURUNCU, L: 2.1 },
    { a: 1, ip: V(.43, .4, 1.36), yer: V(4.35, 1.15, -1.6), dar: V(2.3, 2.3, -1.4), k: .42, bicim: 'alti', renk: PEMBE, L: 1.7 },
    { a: 0, ip: makara(2), yer: V(4.35, 3.5, -3.6), dar: V(1.95, 5.3, -3.2), k: .48, bicim: 'baklava', renk: SARI, L: 2.2 }
  ].filter(function (o) { return !hafif || o.renk !== MAVI; }); // telefonda ağacın önüne düşen mavi uçurtma yok. bas: uzaktan bakınca yalnız bunlar görünür
  // Balonlar: ikisi adalarının yanında bekler, üçüncüsü bütün takımadanın çevresini dolaşır
  var BL = [{ a: 0, yer: V(-3.75, 2.35, -2.9), dar: V(-1.9, 3.5, -3.4), k: .66 }, { a: 1, yer: V(-3.6, 2.45, -2.6), dar: V(-1.8, 3.6, -3.2), k: .62 }, { R: 12.8, y: 6.9, k: .86 }];
  var NU = UC.length, NB = BL.length;

  /* ---------- Birleştirici: tp = (tür, sıra no, s, ışık) ---------- */
  // tür 0 uçurtma gövdesi (s: çırpınma), 1 kuyruk (s: kuyruk boyunca, x: en, y: boy), 2 ip (s: 0..1, x: yan), 3 balon (s: sepet sallanması), 4 alev, 5 adaya bağlı
  var B = { p: [], n: [], c: [], tp: [] };
  function kose(x, y, z, nx, ny, nz, c, t, no, s, is) { B.p.push(x, y, z); B.n.push(nx, ny, nz); B.c.push(c.r, c.g, c.b); B.tp.push(t, no, s, is || 0); }
  function kat(Y, t, no, s, is) { for (var i = 0; i < Y.p.length; i += 3) kose(Y.p[i], Y.p[i + 1], Y.p[i + 2], Y.n[i], Y.n[i + 1], Y.n[i + 2], { r: Y.c[i], g: Y.c[i + 1], b: Y.c[i + 2] }, t, no, typeof s === 'function' ? s(Y.p[i + 1]) : s || 0, is); }
  function ac(c, k) { return renk(c).lerp(renk(KREM), k); }
  function koyu(c, k) { return renk(c).multiplyScalar(k); }

  /* ---------- Uçurtma gövdeleri (yarıçap 1; +z ipe bakan yüz) ---------- */
  // Kâğıt yüzey: köşeler [x, y], çerçeve geriye doğru hafifçe kavisli; f: köşe başına çırpınma
  function yuzey(no, k, c, z, f, egim) {
    var q = k.map(function (v, i) { return V(v[0], v[1], (z || 0) - (egim ? egim(v[0], v[1]) : 0)); });
    for (var i = 1; i < q.length - 1; i++) { var n = V().subVectors(q[i], q[0]).cross(V().subVectors(q[i + 1], q[0])).normalize(); if (n.z < 0) n.negate(); [0, i, i + 1].forEach(function (j) { kose(q[j].x, q[j].y, q[j].z, n.x, n.y, n.z, c, 0, no, f ? f[j] : 0, .16); }); }
  }
  function cita(no, a, b, en, c, egim) { // çerçeveyle birlikte bükülen ince çubuk
    var d = V(b[0] - a[0], b[1] - a[1], 0).normalize(), x = -d.y * en, y = d.x * en;
    for (var i = 0; i < 6; i++) { var p = lerp2(a, b, i / 6), q = lerp2(a, b, (i + 1) / 6); yuzey(no, [[p[0] - x, p[1] - y], [q[0] - x, q[1] - y], [q[0] + x, q[1] + y], [p[0] + x, p[1] + y]], c, .018, null, egim); } }
  function lerp2(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
  // Kenar püskülü: kesilmiş kâğıt şeritler, ucu serbest
  function puskul(no, a, b, n, boy, renkler, egim) { var m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], u = Math.hypot(m[0], m[1]), dx = m[0] / u * boy, dy = m[1] / u * boy;
    for (var i = 0; i < n; i++) { var p = lerp2(a, b, (i + .08) / n), q = lerp2(a, b, (i + .92) / n), h = .82 + .3 * r(); yuzey(no, [p, q, [q[0] + dx * h, q[1] + dy * h - .03], [p[0] + dx * h, p[1] + dy * h - .03]], renkler[i % renkler.length], -.005, [0, 0, 1, 1], egim); } }
  var BICIM = {
    // Çıtalı, püsküllü altıgen: her diliminde bir renk
    alti: function (no, o) {
      var K = [], i, e = function (x, y) { return .1 * (x * x + y * y); }, C = koyu(0x6b4a30, 1); for (i = 0; i < 6; i++) K.push([Math.cos(i / 6 * TAU), Math.sin(i / 6 * TAU)]);
      for (i = 0; i < 6; i++) { var a = K[i], b = K[(i + 1) % 6], ana = o.renk ? (i % 2 ? ac(o.renk, .82) : renk(o.renk)) : renk(KR[[3, 1, 4, 0, 2, 5][i]]), ic = o.renk ? (i % 2 ? renk(o.renk) : ac(o.renk, .82)) : ac(KREM, 0);
        var p = lerp2([0, 0], a, .42), q = lerp2([0, 0], b, .42), m = lerp2(a, b, .5), ortaP = lerp2([0, 0], m, .74);
        yuzey(no, [a, b, ortaP], ana, 0, null, e); yuzey(no, [a, ortaP, p], ana, 0, null, e); yuzey(no, [b, q, ortaP], ana, 0, null, e); // yıldız biçiminde iç desen
        yuzey(no, [p, ortaP, q], ic, 0, null, e); yuzey(no, [[0, 0], p, q], ic, 0, null, e);
        if (i !== 1) puskul(no, a, b, hafif ? 5 : 7, i === 4 ? .3 : .22, [ana, ac(KREM, 0)], e); }
      for (i = 0; i < 3; i++) cita(no, K[i], K[i + 3], .016, C, e);
      return [.9, [[-.5, .866], [.5, .866], [0, 0]]];
    },
    // Baklava: dört dilim, ortasında açık kuşak, yan uçlarında kurdele
    baklava: function (no, o) {
      var T = [0, .98], S = [.76, .28], A = [0, -1.12], W = [-.76, .28], O = [0, .28], e = function (x) { return .3 * Math.abs(x); }, R = [renk(o.renk), koyu(o.renk, .72), ac(o.renk, .45), renk(o.renk)];
      [[T, W], [S, T], [A, S], [W, A]].forEach(function (k, i) { var c = [R[0], R[2], R[0], R[2]][i], a1 = lerp2(O, k[0], .46), b1 = lerp2(O, k[1], .46), a2 = lerp2(O, k[0], .64), b2 = lerp2(O, k[1], .64); yuzey(no, [O, a1, b1], i % 2 ? R[1] : ac(o.renk, .7), 0, null, e); yuzey(no, [a1, a2, b2, b1], ac(KREM, 0), 0, null, e); yuzey(no, [a2, k[0], k[1], b2], c, 0, null, e); });
      cita(no, T, A, .016, koyu(0x6b4a30, 1), e); [S, W].forEach(function (k) { yuzey(no, [O, k, [k[0], k[1] - .03]], koyu(0x6b4a30, 1), .015, null, e); var y = Math.sign(k[0]); for (var i = 0; i < 3; i++) { var g = .07, x = k[0] + y * i * .035; yuzey(no, [[x - g / 2, k[1]], [x + g / 2, k[1]], [x + g / 2 + y * .1 * (i + 1), k[1] - .42 - i * .05], [x - g / 2 + y * .1 * (i + 1), k[1] - .4 - i * .05]], i % 2 ? ac(KREM, 0) : R[0], -.01 * i, [0, 0, 1.5, 1.5], e); } });
      return [1.1, [[0, .8], [-.7, .28], [.7, .28], [0, -.6]]];
    },
    // Açık kitap: kapak, iki yana açılan sayfalar, satırlar
    kitap: function (no, o) {
      var n = 6, H = .74, W = 1.02, e = function (x) { var u = Math.min(1.1, Math.abs(x) / W); return .3 * u * u - .2 * Math.sin(Math.min(1, u) * Math.PI) - .02; }, KG = renk(0xfff4dc), KG2 = renk(0xf1ddb8), YZ = renk(0x8d7657);
      [-1, 1].forEach(function (s) {
        for (var i = 0; i < n; i++) { var a = s * W * i / n, b = s * W * (i + 1) / n; yuzey(no, [[a, -H], [b, -H], [b, H], [a, H]], i ? KG : KG2, 0, null, e); }
        for (i = 0; i < n; i++) { a = s * (W + .08) * i / n; b = s * (W + .08) * (i + 1) / n; yuzey(no, [[a, -H - .09], [b, -H - .09], [b, H + .09], [a, H + .09]], renk(o.renk), -.05, null, e); }
        for (var j = 0; j < 7; j++) { var y = H - .2 - j * .18, son = j === 6 ? .55 : .84 + .06 * Math.sin(j * 5 + s); if (s < 0 && j < 3) continue; for (i = 0; i < 4; i++) { a = .16 + (son - .16) * i / 4; b = .16 + (son - .16) * (i + 1) / 4; yuzey(no, [[s * a, y], [s * b, y], [s * b, y + .05], [s * a, y + .05]], YZ, .016, null, e); } }
        if (s < 0) for (i = 0; i < 4; i++) { a = -.2 - .6 * i / 4; b = -.2 - .6 * (i + 1) / 4; yuzey(no, [[a, .08], [b, .08], [b, .54], [a, .54]], i % 2 ? ac(o.renk, .25) : ac(o.renk, .45), .014, null, e); } // resimli sayfa
      });
      return [.84, [[-.6, .6], [.6, .6], [0, -.5]]];
    }
  };

  /* ---------- Kuyruk ve ipler ---------- */
  // en = 0: ince ip. Yan yönü normalin x'inde (±1) taşınır; gölgelendirici onu ekranda en az bir piksel enle açar
  function serit(t, no, n, en, c, s0, s1, is) { for (var i = 0; i < n; i++) { var a = s0 + (s1 - s0) * i / n, b = s0 + (s1 - s0) * (i + 1) / n, ea = typeof en === 'function' ? en(i / n) : en, eb = typeof en === 'function' ? en((i + 1) / n) : en, cc = typeof c === 'function' ? c(i) : c; [[a, -ea, -1], [b, -eb, -1], [b, eb, 1], [a, -ea, -1], [b, eb, 1], [a, ea, 1]].forEach(function (k) { kose(k[1], 0, 0, en ? 0 : k[2], 0, en ? 1 : 0, cc, t, no, k[0], is); }); } }
  UC.forEach(function (o, no) {
    var bilgi = BICIM[o.bicim](no, o), ana = o.renk || TURUNCU, n = hafif ? 14 : 22, i; o.alt = bilgi[0]; o.faz = no * 2.37 + .6;
    if (o.bicim === 'baklava') serit(1, no, n + 6, function (k) { return .085 * (1 - k * .55); }, function (i) { return i % 6 < 3 ? renk(ana) : ac(KREM, 0); }, 0, 1, .16); // çizgili tek kurdele
    else { // ince ip üstünde kâğıt fiyonklar
      serit(1, no, n, 0, ac(0xcbb18a, .3), 0, 1, .1); var adet = o.bicim === 'kitap' ? 6 : 8;
      for (i = 0; i < adet; i++) { var s = (i + 1) / adet, g = .2 * (1 - s * .35), c = !o.renk ? renk(KR[i % 6]) : i % 2 ? ac(KREM, 0) : renk(ana);
        [-1, 1].forEach(function (y) { [[0, 0, y * g, g * .55, y * g * .92, -g * .5], [0, 0, y * g * .92, -g * .5, y * g * .5, -g * .62]].forEach(function (k, q) { for (var j = 0; j < 6; j += 2) kose(k[j], k[j + 1], 0, 0, 0, 1, q ? koyu(c.getHex(), .8) : c, 1, no, s, .16); }); }); }
    }
    serit(2, no, hafif ? 8 : 14, 0, ac(0xf3e4c4, 0), 0, 1, .22);
  });

  /* ---------- Balonlar (yarıçap 1; merkez kubbenin ortası) ---------- */
  function balon(no, desen) {
    var DL = 12, IC = hafif ? 2 : 4, S = DL * IC, H = hafif ? 14 : 20, i, j, P = [];
    function nokta(u, a) { // u: 0 tepe, 1 ağız
      var y, R, ust = .52; if (u < ust) { var w = u / ust * Math.PI / 2; y = Math.cos(w) * 1.02; R = Math.sin(w); } else { var v = (u - ust) / (1 - ust); y = -1.32 * v; R = .25 + .75 * (1 - Math.pow(v, 1.75)); }
      var dilim = Math.abs(Math.sin(a * DL / 2)); R *= 1 + .045 * (Math.pow(dilim, .7) - .6) * Math.min(1, u * 4); return V(Math.cos(a) * R, y, Math.sin(a) * R); }
    for (i = 0; i <= H; i++) { P.push([]); for (j = 0; j < S; j++) { var a = j / S * TAU, u = i / H, e = .004, p = nokta(u, a), n = V().subVectors(nokta(u, a - e), nokta(u, a + e)).cross(V().subVectors(nokta(Math.max(0, u - e), a), nokta(Math.min(1, u + e), a))); if (n.lengthSq() < 1e-14) n.set(0, 1, 0); n.normalize(); if (n.dot(p) < 0 && i < H * .7) n.negate(); P[i].push([p, n]); } }
    for (i = 0; i < H; i++) for (j = 0; j < S; j++) { var j2 = (j + 1) % S, c = desen(Math.floor(j / IC), (i + .5) / H, (j % IC + .5) / IC), is = .1 + .5 * Math.pow((i + 1) / H, 1.6); [P[i][j], P[i + 1][j2], P[i + 1][j], P[i][j], P[i][j2], P[i + 1][j2]].forEach(function (q) { kose(q[0].x, q[0].y, q[0].z, q[1].x, q[1].y, q[1].z, c, 3, no, 0, is); }); }
    // Etek, halatlar, brülör, sepet
    var Y = new Yapi(), IP = 0x6a5440; Y.ekle(sil(.245, .2, .2, 18, true), 0x8a3f33, { y: -1.4, ust: 0xd1775c, oyna: .02 });
    for (i = 0; i < 4; i++) { var g = i * TAU / 4 + TAU / 8, x = Math.cos(g), z = Math.sin(g); Y.ekle(new U.CylinderGeometry(.009, .009, .62, 4), IP, { x: x * .2, y: -1.72, z: z * .2, rz: 0 }); }
    Y.ekle(new U.TorusGeometry(.1, .014, 5, 14), 0x9aa0a0, { y: -1.66, rx: Math.PI / 2 }); Y.ekle(sil(.045, .06, .1, 8), 0x777c7c, { y: -1.72 }); [0, Math.PI / 2].forEach(function (g) { Y.ekle(KUTU, 0x777c7c, { y: -1.7, ry: g + TAU / 8, sx: .4, sy: .016, sz: .016 }); });
    for (i = 0; i < 5; i++) Y.ekle(sil(.215 - (4 - i) * .008, .207 - (4 - i) * .008, .062, 14), i % 2 ? 0x8a5a34 : 0xb98450, { y: -2.27 + i * .06, oyna: .16 });
    Y.ekle(new U.TorusGeometry(.215, .026, 6, 18), 0x6b4128, { y: -1.99, rx: Math.PI / 2, ust: 0xa56b42 });
    for (i = 0; i < 6; i++) { g = i / 6 * TAU + .3; Y.ekle(TOP, 0xd9c39a, { x: Math.cos(g) * .245, y: -2.12, z: Math.sin(g) * .245, sx: .042, sy: .06, sz: .042 }); }
    // Yükü: fidan, öykü kitapları, dürbünlü gezgin
    if (no === 0) { Y.ekle(sil(.014, .018, .26, 5), 0x5c9a4c, { x: .05, y: -1.88, z: .06 }); [[.05, -1.72, .06, .075], [.0, -1.79, .1, .055], [.1, -1.79, .03, .055]].forEach(function (k) { Y.ekle(TOP, 0x4b8a4d, { x: k[0], y: k[1], z: k[2], k: k[3], ust: 0xcfe08a }); }); }
    else [[0, .24, .2, 0xc8553d], [.03, .2, .17, 0xe0a32c], [-.02, .18, .15, 0x4f8fcf]].forEach(function (k, i) { Y.ekle(KUTU, k[3], { x: .02 + k[0], y: -1.965 + i * .05, z: .03, sx: k[1], sy: .045, sz: k[2], ry: i * .35 + no }); });
    kat(Y, 3, no, function (y) { return Math.max(0, -1.35 - y); }, .06);
    var F = new Yapi(); F.ekle(new U.ConeGeometry(.055, .34, 8, 3), 0xff9a3c, { y: .17, ust: 0xfff0b8, oyna: 0, egri: function (v) { var h = v.y + .17; if (h < .1) { v.x *= .6; v.z *= .6; } } }); kat(F, 4, no, 0, 2.6);
  }
  balon(0, function (d) { return d % 2 ? ac(KREM, 0) : renk(KR[d / 2]); }); // altı küme, altı dilim
  balon(1, function (d, u, w) { var k = (d + Math.floor(u * 7)) % 4; return u < .1 ? renk(TURUNCU) : k === 0 ? renk(CAM) : k === 1 ? ac(CAM, .45) : k === 2 ? ac(KREM, 0) : ac(SARI, .25); }); // sarmal
  balon(2, function (d, u, w) { var z = Math.abs(w - .5) * .16 * (d % 2 ? 1 : -1), h = u + z; return h < .22 ? renk(0xb8493f) : h < .34 ? ac(KREM, 0) : h < .46 ? renk(SARI) : h < .56 ? ac(KREM, 0) : h < .68 ? renk(0x2f7f86) : renk(0xb8493f); }); // zikzak kuşaklar

  /* ---------- Makara sehpası (Filiz Bahçesi) ---------- */
  (function () {
    var Y = new Yapi(), M = Math.PI / 2, i;
    [-.5, .5].forEach(function (z) { [-1, 1].forEach(function (s) { Y.ekle(KUTU, 0x7a5638, { x: RAF.x + s * .09, y: .2, z: RAF.z + z * 1.06, sx: .035, sy: .52, sz: .04, rz: s * .32, ust: 0xb98d62 }); }); });
    Y.ekle(sil(.016, .016, 1.16, 6), 0x5a3d2c, { x: RAF.x, y: .43, z: RAF.z, rx: M });
    for (i = 0; i < 6; i++) { var m = makara(i); Y.ekle(sil(.062, .062, .09, 12), KR[[0, 5, 3, 1, 2, 4][i]], { x: RAF.x, y: m.y, z: m.z, rx: M, oyna: .1 }); [-1, 1].forEach(function (s) { Y.ekle(sil(.088, .088, .014, 12), 0xc4946a, { x: RAF.x, y: m.y, z: m.z + s * .052, rx: M, ust: 0xe3bd8a }); }); }
    kat(Y, 5, 0, 0, .03);
  })();

  var geo = new U.BufferGeometry(); [['position', B.p, 3], ['normal', B.n, 3], ['color', B.c, 3], ['tp', B.tp, 4]].forEach(function (q) { geo.setAttribute(q[0], new U.Float32BufferAttribute(q[1], q[2])); });
  function dizi(n) { return { value: new Float32Array(n * 4) }; }
  function yaz(u, i, x, y, z, w) { u = u.value; i *= 4; u[i] = x; u[i + 1] = y; u[i + 2] = z; u[i + 3] = w; }
  var un = { zt: { value: 0 }, uP: dizi(NU), uA: dizi(NU), uR: dizi(NU), uB: dizi(NB), uC: dizi(NB), uI: dizi(2), pik: { value: .001 } };

  /* ---------- Rüzgâr: uçurtma ipinin ucunda bir küre yüzeyinde gezer; kuyruk onun geçmişteki yerlerini izler ---------- */
  var ORTAK = ['attribute vec4 tp;uniform float zt,pik;uniform vec4 uP[' + NU + '],uA[' + NU + '],uR[' + NU + '],uB[' + NB + '],uC[' + NB + '],uI[2];varying float vIs;varying float vAlev;',
    // uP: yer, boy · uA: ip kökü, evre · uR: rüzgâr yönü (x, z), kuyruk boyu, gövdenin alt ucu
    'float esinti(float t,vec3 p){return .5+.5*sin(t*.46-dot(p.xz,vec2(.31,.23)))*(.6+.4*sin(t*.19+p.x*.2));}',
    'vec3 uc(float t,vec4 P,vec4 A,vec3 w){float f=A.w,g=esinti(t,P.xyz);vec3 y=vec3(-w.z,0.,w.x);',
    'vec3 d=P.xyz-A.xyz+y*(sin(t*.43+f)*.5+sin(t*.97+f*2.3)*.17)+vec3(0.,sin(t*.57+f*1.7)*.2+sin(t*1.31+f*3.1)*.06+(g-.5)*.55,0.);return A.xyz+normalize(d)*length(P.xyz-A.xyz);}',
    // Kuyruğun s noktasındaki yeri: gecikmiş uçurtma + rüzgârla savrulma + büyüyen dalga
    'vec3 kuy(float s,float t,vec4 P,vec4 A,vec4 R,vec3 w,vec3 alt){float g=esinti(t-s*.9,P.xyz),f=A.w;vec3 y=vec3(-w.z,0.,w.x);vec3 k=uc(t-s*1.25,P,A,w);float L=R.z;',
    'return k+alt+L*s*(w*(.42+.3*g+.12*s)+vec3(0.,-.86+.34*g+.2*s,0.))+L*s*(y*sin(s*6.5-t*2.7+f)*.13+vec3(0.,1.,0.)*sin(s*5.2-t*2.1+f*2.)*.05);}'].join('\n');
  var HESAP = ['int tur=int(tp.x+.5),no=int(tp.y+.5);vec3 yr=position,objectNormal=normal;vIs=tp.w;vAlev=0.;',
    'if(tur<3){vec4 P=uP[no],A=uA[no],R=uR[no];vec3 w=vec3(R.x,0.,R.y);float k=P.w,s=tp.z,f=A.w,ince=clamp(k/.3,0.,1.);vec3 m=uc(zt,P,A,w),h=(m-uc(zt-.22,P,A,w))/.22;',
    // Gövde ekseni: yüzü ipe ve rüzgâra döner, tepesi gittiği yana yatar
    'vec3 N=normalize(normalize(A.xyz-m)*.62-w*.5+vec3(0.,.05,0.));vec3 Y=vec3(0.,1.,0.)+h*.55+vec3(-w.z,0.,w.x)*.05*sin(zt*2.3+f);Y=normalize(Y-N*dot(Y,N));vec3 X=cross(Y,N);',
    'if(tur==0){float c=sin(zt*8.5+position.x*7.+position.y*5.+f)*.5+sin(zt*13.+position.x*11.-position.y*4.)*.3;float z=position.z-s*(.1+.1*c)-.012*c*dot(position.xy,position.xy);yr=m+(X*(position.x+s*.03*c)+Y*position.y+N*z)*k;objectNormal=normalize(X*normal.x+Y*normal.y+N*(normal.z)+X*s*c*.5);}',
    'else if(tur==1){vec3 alt=-Y*R.w*k,q=kuy(s,zt,P,A,R,w,alt),q2=kuy(s+.02,zt,P,A,R,w,alt),T=normalize(q2-q),W=normalize(cross(T,N));float a=.85*sin(s*7.-zt*2.3+f)+.25*sin(zt*5.+s*15.);vec3 M=cross(W,T);W=W*cos(a)+M*sin(a);M=cross(W,T);float ka=.35+.3*sin(zt*7.+s*31.);float bs=k*2.;',
    'if(abs(normal.x)>.5){vec3 G=normalize(cross(T,cameraPosition-q));q+=G*normal.x*max(.006,pik*length(cameraPosition-q)*.45)*ince;objectNormal=normalize(cameraPosition-q);}else{q+=(W*position.x-T*position.y+M*ka*abs(position.x))*bs;objectNormal=normalize(M-W*sign(position.x)*ka*step(.001,abs(position.y)));}yr=q;}',
    'else{vec3 b=m+N*k*.45;vec3 q=mix(A.xyz,b,s);float sk=(.32+.12*sin(zt*.8+f))*(1.-.4*esinti(zt,P.xyz));q.y-=sk*4.*s*(1.-s);q+=X*sin(s*9.-zt*6.)*.012*s*(1.-s)*4.;vec3 T=b-A.xyz;T.y-=sk*4.*(1.-2.*s);vec3 e=cameraPosition-q;q+=normalize(cross(T,e))*normal.x*max(.0035,pik*length(e)*.42)*ince;yr=q;objectNormal=normalize(e);}}',
    'else if(tur<5){vec4 K=uB[no],C=uC[no];vec3 p=position;float al=C.x;if(tur==4){p.xz*=.7+.5*al;p.y*=al*(1.+.18*sin(zt*23.)+.1*sin(zt*37.));p.y-=1.66;p.xz*=step(.02,al);}else vIs*=.35+1.5*al;',
    'float cy=cos(C.y),sy=sin(C.y);p.x+=tp.z*C.z;p.z+=tp.z*C.w;p.x*=1.+.012*sin(zt*1.7+p.y*3.);vec3 n=normal;float te=C.z*.35;p.xy=mat2(1.,te,-te,1.)*p.xy;p.xz=mat2(cy,-sy,sy,cy)*p.xz;n.xz=mat2(cy,-sy,sy,cy)*n.xz;yr=K.xyz+p*K.w;objectNormal=n;vAlev=tur==4?1.:0.;}',
    'else{vec4 I=uI[no];float c=cos(I.w),s=sin(I.w);mat2 d=mat2(c,-s,s,c);yr.xz=d*position.xz;yr+=I.xyz;objectNormal.xz=d*normal.xz;}'].join('\n');
  var mal = new U.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: 0, side: U.DoubleSide });
  mal.onBeforeCompile = function (s) {
    Object.assign(s.uniforms, un);
    s.vertexShader = ORTAK + '\n' + s.vertexShader.replace('#include <beginnormal_vertex>', HESAP).replace('#include <begin_vertex>', 'vec3 transformed=yr;');
    // İnce kâğıt ve kumaş: arkadan gelen gün ışığını geçirir
    s.fragmentShader = 'varying float vIs;varying float vAlev;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#if NUM_DIR_LIGHTS>0\ntotalEmissiveRadiance+=diffuseColor.rgb*directionalLights[0].color*max(dot(-normal,directionalLights[0].direction),0.)*.3*(1.-vAlev);\n#endif\ntotalEmissiveRadiance+=diffuseColor.rgb*vIs;');
  };
  var ag = new U.Mesh(geo, mal); ag.frustumCulled = false; ek.sahne.add(ag);

  /* ---------- Brülör ışığının halesi ---------- */
  var hp = new Float32Array(NB * 3), hc = new Float32Array(NB * 3), hg = new U.BufferGeometry(); hg.setAttribute('position', new U.BufferAttribute(hp, 3)); hg.setAttribute('color', new U.BufferAttribute(hc, 3));
  var hale = new U.Points(hg, new U.PointsMaterial({ size: 2.6, map: ek.isikDoku, vertexColors: true, transparent: true, depthWrite: false, blending: U.AdditiveBlending })); hale.frustumCulled = false; ek.sahne.add(hale);
  (D.sus = D.sus || []).push(ag, hale); // yavaş cihazda çizilmez (zz-butce.js)

  /* ---------- Her karede: adaların yerine göre kökleri taşı ---------- */
  var v = V(), RZ = [.66, -.75];
  function yumusak(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function dunyaya(a, p, h) { var c = Math.cos(a.aci), s = Math.sin(a.aci), g = a.grup.position; return h.set(g.x + p.x * c + p.z * s, g.y + p.y, g.z - p.x * s + p.z * c); }
  // Sadelik: bir adanın uçurtmaları ancak o adaya gelince hep birlikte görünür; bütün adalara uzaktan bakarken ada başına bir tane kalır
  function gorunme(a, ks, genel, bas) { var g = a.grup.position, baska = 0, u = Math.hypot(g.x - ks.x, g.z - ks.z); D.adalar.forEach(function (b) { if (b !== a) baska = Math.max(baska, b.odak); }); return Math.max(yumusak(5, 6.8, u) * (1 - yumusak(14, 15.4, u)), bas ? genel : 0) * (1 - baska); }
  ek.canli.push(function (t) {
    if (D.yavas) return;
    var ks = ek.kamera.position, genel = yumusak(22.5, 25.5, Math.hypot(ks.x, ks.z)), dar = Math.hypot(ADA[0].grup.position.x, ADA[0].grup.position.z) < 8.5;
    un.zt.value = t; un.pik.value = 2 * Math.tan(ek.kamera.fov * Math.PI / 360) / (D.cizer.domElement.height || 800);
    ADA.forEach(function (a, i) { yaz(un.uI, i, a.grup.position.x, a.grup.position.y, a.grup.position.z, a.aci); });
    UC.forEach(function (o, i) {
      var a = ADA[o.a], c = Math.cos(a.aci), s = Math.sin(a.aci), p = dar ? o.dar || o.yer : o.yer; dunyaya(a, o.ip, v); yaz(un.uA, i, v.x, v.y, v.z, o.faz);
      // Adaya yaklaşılınca uçurtmalar duygu kürelerinin üstüne yükselir
      dunyaya(a, p, v); v.y += a.odak * 1.1; var yakin = yumusak(4.5, 7.5, v.distanceTo(ks)) * gorunme(a, ks, genel, o.bas);
      yaz(un.uP, i, v.x, v.y, v.z, o.k * yakin * (dar ? .8 : 1)); yaz(un.uR, i, RZ[0] * c + RZ[1] * s, -RZ[0] * s + RZ[1] * c, o.L * (dar ? .8 : 1) * yakin, o.alt);
    });
    BL.forEach(function (o, i) {
      // Alev yanar, balon biraz sonra yükselir; söner, ağır ağır iner
      var e = (t / 15 + i * .37 + .08) % 1, al = yumusak(0, .05, e) * (1 - yumusak(.2, .3, e)), h = -.3 * Math.cos((e - .12) * TAU), q;
      if (o.a != null) { var a = ADA[o.a]; dunyaya(a, dar ? o.dar : o.yer, v); v.y += a.odak * 3.4; } else { q = 1.1 + t * .012; v.set(Math.sin(q) * o.R, o.y, Math.cos(q) * o.R); }
      v.x += Math.sin(t * .13 + i * 2) * .32; v.z += Math.cos(t * .11 + i) * .32; v.y += h; var k = o.k * (dar ? .8 : 1) * yumusak(4.5, 7, v.distanceTo(ks)) * (o.a != null ? gorunme(ADA[o.a], ks, genel, !o.a) : 1);
      yaz(un.uB, i, v.x, v.y, v.z, k); yaz(un.uC, i, al, t * .035 + i * 1.3, Math.sin(t * .62 + i) * .05, Math.cos(t * .53 + i * 2) * .04);
      hp[i * 3] = v.x; hp[i * 3 + 1] = v.y - 1.5 * k; hp[i * 3 + 2] = v.z; var g = (.1 + .5 * al) * (k > 0 ? 1 : 0); hc[i * 3] = g; hc[i * 3 + 1] = g * .55; hc[i * 3 + 2] = g * .2;
    });
    hg.attributes.position.needsUpdate = hg.attributes.color.needsUpdate = true;
  });
});
