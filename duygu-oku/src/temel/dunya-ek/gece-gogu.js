// Gece Göğü: hava() geceye döndüğünde ufkun üstünde sekiz özgün takımyıldız belirir. Bakılan yöndeki takımyıldızın
// çizgileri yıldızdan yıldıza kendi kendine çizilir, ardından eski gök atlaslarındaki gibi solgun bir resmi görünür.
// Çizim sayısı: 3 (resimler, çizgiler + kayan yıldızlar, yıldızlar). Gündüz ve kapakta hiçbiri çizilmez.
DO.dunyaEk.push(function (ek) {
  var U = ek.U, r = ek.r, ar = ek.ar, hafif = ek.hafif, TAU = Math.PI * 2;
  var sakin = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  /* ---------- Biçimler: x −1..1, y −.7..7 (yukarı artı) ----------
     yon: gökteki yönü (ay 3.2'de) · yildiz: [x, y, parlaklık] · cizgi: yıldız sıraları (çizilme sırasıyla)
     resim: { a: [yay, yay…] uç uca eklenen yumuşak yaylar, d: dolgu, t: tarama açısı, w: çizgi kalınlığı } */
  function ayna(p) { return p.map(function (q) { return [-q[0], q[1]]; }); }
  function cember(x, y, R, b, s) { var p = [], i; b = b || 0; s = s || TAU; for (i = 0; i <= 14; i++) p.push([x + Math.cos(b + s * i / 14) * R, y + Math.sin(b + s * i / 14) * R]); return p; }
  function satirlar(yon) { var L = [], i, k; for (i = 0; i < 5; i++) { k = i / 5; L.push({ a: [[[yon * .14, .17 - k * .42], [yon * .32, .27 - k * .42], [yon * .56, .27 - k * .42], [yon * (i % 2 ? .7 : .84), (i % 2 ? .25 : .19) - k * .42]]], w: .55 }); } return L; }

  var KITAP = {
    yon: 3.52, egim: .05,
    yildiz: [[0, .2, 1], [-.5, .42, .6], [-.96, .26, .85], [-.98, -.3, .6], [-.5, -.13, .45], [0, -.4, 1], [.5, -.13, .45], [.98, -.3, .6], [.96, .26, .85], [.5, .42, .6], [.03, .44, .5], [-.12, .6, .35], [.17, .66, .45]],
    cizgi: [[5, 0, 1, 2, 3, 4, 5], [0, 9, 8, 7, 6, 5]],
    resim: (function () {
      var ust = [[0, .2], [-.22, .39], [-.5, .42], [-.96, .26]], alt = [[-.98, -.3], [-.5, -.13], [-.2, -.17], [0, -.4]];
      return [{ a: [ust, [[-.96, .26], [-.98, -.3]], alt, [[0, -.4], [0, .2]]], d: .5, t: .5 }, { a: [ayna(ust), [[.96, .26], [.98, -.3]], ayna(alt), [[0, -.4], [0, .2]]], d: .4, t: -.5 },
        { a: [[[-1.04, .2], [-1.06, -.4], [-.55, -.24], [-.2, -.28], [0, -.5], [.2, -.28], [.55, -.24], [1.06, -.4], [1.04, .2]]], w: .7 }].concat(satirlar(-1), satirlar(1));
    })()
  };
  var BALINA = {
    yon: 2.86, egim: .1,
    yildiz: [[-.96, -.02, .7], [-.66, .31, .75], [-.3, .36, .55], [.1, .27, .5], [.7, .15, .9], [.44, .56, .8], [1.02, .42, .8], [.2, -.18, .5], [-.15, -.3, .55], [-.5, -.33, .6], [-.08, -.64, .7], [-.6, .05, 1], [-.72, .6, .35], [-.53, .52, .4], [-.32, .62, .35]],
    cizgi: [[0, 1, 2, 3, 4, 5], [4, 6], [0, 9, 8, 7, 4], [9, 10, 8]],
    resim: [
      { a: [[[-.96, -.02], [-.9, .16], [-.66, .31], [-.3, .36], [.1, .27], [.42, .15], [.68, .2]], [[.68, .2], [.6, .4], [.44, .56]], [[.44, .56], [.62, .53], [.75, .4]], [[.75, .4], [.88, .46], [1.02, .42]], [[1.02, .42], [.9, .24], [.74, .1]], [[.74, .1], [.48, -.04], [.2, -.18], [-.15, -.3], [-.5, -.33], [-.82, -.24], [-.96, -.02]]], d: .5, t: .35 },
      { a: [[[-.38, -.22], [-.3, -.45], [-.08, -.64]], [[-.08, -.64], [-.1, -.4], [-.16, -.22]]], d: .7 },
      { a: [[[-.95, -.05], [-.76, -.1], [-.54, -.03]]], w: .9 }, { a: [[[-.86, -.16], [-.6, -.22], [-.3, -.2], [.1, -.1]]], w: .5 }, { a: [[[-.76, -.23], [-.52, -.275], [-.24, -.24], [.05, -.16]]], w: .5 },
      { a: [[[-.52, .37], [-.55, .52], [-.72, .58]]], w: .7 }, { a: [[[-.52, .37], [-.49, .54], [-.32, .6]]], w: .7 }, { a: [cember(-.6, .05, .035)], w: .7 }
    ]
  };
  var FENER = {
    yon: .14, egim: -.06,
    yildiz: [[0, .7, .6], [0, .46, .7], [-.3, .26, .7], [-.38, -.04, .55], [-.26, -.36, .5], [-.34, -.52, .75], [.34, -.52, .75], [.26, -.36, .5], [.38, -.04, .55], [.3, .26, .7], [0, -.08, 1.25], [-.58, .12, .4], [-.84, .2, .5], [.58, .12, .4], [.84, .2, .5], [-.56, -.24, .4], [-.8, -.36, .5], [.56, -.24, .4], [.8, -.36, .5]],
    cizgi: [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 1], [2, 9], [4, 7], [11, 12], [13, 14], [15, 16], [17, 18]],
    resim: [{ a: [cember(0, .58, .12, -.9, 4.94)] }, { a: [[[-.1, .46], [.1, .46]], [[.1, .46], [.16, .33], [.3, .26]], [[.3, .26], [-.3, .26]], [[-.3, .26], [-.16, .33], [-.1, .46]]], d: .8 },
      { a: [[[-.26, .26], [-.38, -.04], [-.26, -.36]], [[-.26, -.36], [.26, -.36]], [[.26, -.36], [.38, -.04], [.26, .26]], [[.26, .26], [-.26, .26]]], d: .35 }, { a: [[[-.26, -.36], [-.34, -.52]], [[-.34, -.52], [.34, -.52]], [[.34, -.52], [.26, -.36]], [[.26, -.36], [-.26, -.36]]], d: .8 },
      { a: [[[0, .14], [-.12, -.08], [-.08, -.24], [0, -.28], [.08, -.24], [.12, -.08], [0, .14]]], d: 1 }, { a: [[[-.12, .26], [-.17, -.04], [-.12, -.36]]], w: .5 }, { a: [[[.12, .26], [.17, -.04], [.12, -.36]]], w: .5 },
      { a: [cember(0, -.06, .5, 2.75, .8)], w: .5 }, { a: [cember(0, -.06, .5, -.4, .8)], w: .5 }, { a: [cember(0, -.06, .92, 2.85, .6)], w: .4 }, { a: [cember(0, -.06, .92, -.3, .6)], w: .4 }]
  };
  var TAC = [[[-.1, -.08], [-.3, -.2], [-.52, -.11]], [[-.52, -.11], [-.74, -.12], [-.87, .05], [-.79, .2]], [[-.79, .2], [-.86, .36], [-.73, .5], [-.56, .46]], [[-.56, .46], [-.5, .62], [-.35, .68], [-.22, .6]]]; // ağacın sol tacı
  var AGAC = {
    yon: 5.02, egim: -.04,
    yildiz: [[-.26, -.7, .6], [0, -.16, .9], [-.42, .12, .6], [-.79, .2, .7], [-.56, .46, .6], [0, .7, .95], [.56, .46, .6], [.8, .2, .7], [.44, .1, .6], [.26, -.7, .6], [-.18, .36, .7], [.2, .34, .7]],
    cizgi: [[0, 1, 2, 3, 4, 5, 6, 7, 8, 1, 9], [1, 10, 5], [1, 11]],
    resim: [{ a: TAC.concat([[[-.22, .6], [-.12, .71], [0, .74], [.12, .71], [.22, .6]]], TAC.map(function (p) { return ayna(p).reverse(); }).reverse(), [[[.1, -.08], [-.1, -.08]]]), d: .45, t: .9 },
      { a: [[[-.32, -.72], [-.12, -.58], [-.08, -.34], [-.1, -.08]], [[-.1, -.08], [.1, -.08]], [[.1, -.08], [.08, -.34], [.12, -.58], [.32, -.72]], [[.32, -.72], [0, -.64], [-.32, -.72]]], d: .8 },
      { a: [[[-.02, -.1], [-.2, .06], [-.42, .12], [-.62, .16]]], w: .9 }, { a: [[[0, -.1], [-.08, .16], [-.18, .36], [-.32, .48]]], w: .9 }, { a: [[[.02, -.1], [.1, .14], [.2, .34], [.24, .5]]], w: .9 }, { a: [[[.04, -.1], [.24, .02], [.44, .1], [.62, .18]]], w: .9 }]
      .concat([[-.6, .3], [-.42, .3], [-.3, .2], [-.04, .5], [.06, .3], [.36, .42], [.5, .28], [.3, .18], [-.5, .02], [.56, .02], [-.16, .56]].map(function (q, i) { var a = i * 1.9, c = Math.cos(a) * .045, s = Math.sin(a) * .045; return { a: [[[q[0] - c, q[1] - s], [q[0] - s * .5, q[1] + c * .5], [q[0] + c, q[1] + s]], [[q[0] + c, q[1] + s], [q[0] + s * .5, q[1] - c * .5], [q[0] - c, q[1] - s]]], d: .9, w: .5 }; }))
  };
  var GEMI = {
    yon: .8, egim: .07,
    yildiz: [[-.94, .08, .8], [-.52, -.4, .6], [.52, -.4, .6], [.94, .08, .8], [.42, -.06, .5], [0, .62, 1], [-.42, -.06, .5], [0, -.4, .4], [.7, .52, .35], [-.62, .46, .35]],
    cizgi: [[5, 6, 0, 1, 7, 2, 3, 4, 5, 7]],
    resim: [{ a: [[[-.94, .08], [-.42, -.06]], [[-.42, -.06], [0, -.4]], [[0, -.4], [.42, -.06]], [[.42, -.06], [.94, .08]], [[.94, .08], [.52, -.4]], [[.52, -.4], [-.52, -.4]], [[-.52, -.4], [-.94, .08]]], d: .55, t: .3 }, { a: [[[0, .62], [-.42, -.06]], [[-.42, -.06], [0, -.4]], [[0, -.4], [0, .62]]], d: .75 }, { a: [[[0, .62], [.42, -.06]], [[.42, -.06], [0, -.4]], [[0, -.4], [0, .62]]], d: .3, t: -.9 },
      { a: [[[-1.04, -.5], [-.86, -.45], [-.66, -.52], [-.44, -.46], [-.22, -.53], [0, -.47], [.22, -.53], [.44, -.46], [.66, -.52], [.86, -.45], [1.04, -.5]]], w: .8 }, { a: [[[-.7, -.6], [-.5, -.56], [-.3, -.62], [-.1, -.57], [.1, -.62], [.3, -.57], [.5, -.61]]], w: .6 }]
  };
  var TURNA = {
    yon: 5.76, egim: .03,
    yildiz: [[-.96, .12, .6], [-.76, .34, .8], [-.24, -.2, .6], [.06, -.46, .9], [.32, -.16, .6], [.94, .36, .85], [-.3, .7, .9], [.06, -.02, .6], [.46, .66, .9]],
    cizgi: [[0, 1, 2, 3, 4, 5, 3], [2, 6, 7, 8, 4], [2, 7, 4]],
    resim: [{ a: [[[-.24, -.2], [-.3, .7]], [[-.3, .7], [.06, -.02]], [[.06, -.02], [-.24, -.2]]], d: .7 }, { a: [[[.06, -.02], [.46, .66]], [[.46, .66], [.32, -.16]], [[.32, -.16], [.06, -.02]]], d: .45, t: 1.1 }, { a: [[[-.24, -.2], [.06, -.02]], [[.06, -.02], [.32, -.16]], [[.32, -.16], [.06, -.46]], [[.06, -.46], [-.24, -.2]]], d: .3, t: -.4 },
      { a: [[[-.24, -.2], [-.76, .34]], [[-.76, .34], [-.64, .12]], [[-.64, .12], [.06, -.46]], [[.06, -.46], [-.24, -.2]]], d: .55 }, { a: [[[-.76, .34], [-.96, .12]], [[-.96, .12], [-.69, .22]], [[-.69, .22], [-.76, .34]]], d: .9 }, { a: [[[.32, -.16], [.94, .36]], [[.94, .36], [.06, -.46]], [[.06, -.46], [.32, -.16]]], d: .6 }]
  };
  var KEDI = {
    yon: 4.28, egim: 0,
    yildiz: [[-.36, .68, .75], [-.2, .53, .4], [.02, .68, .75], [.08, .34, .5], [.3, -.02, .5], [.44, -.5, .8], [.78, -.6, .55], [.98, -.32, .55], [.84, -.04, .85], [-.38, .36, .55], [-.2, .1, .5], [-.22, -.62, .8], [-.17, .38, 1], [-.72, .56, .4], [-.86, .4, .3]],
    cizgi: [[8, 7, 6, 5, 4, 3, 2, 1, 0, 9, 10, 11, 5]],
    resim: [{ a: [[[-.2, .54], [-.3, .57], [-.36, .68]], [[-.36, .68], [-.41, .52], [-.41, .4], [-.36, .27], [-.2, .2]], [[-.2, .2], [-.23, -.1], [-.24, -.4], [-.34, -.64]], [[-.34, -.64], [.1, -.65], [.44, -.62]], [[.44, -.62], [.5, -.36], [.34, -.04], [.14, .2], [.09, .38], [.07, .52], [.02, .68]], [[.02, .68], [-.08, .57], [-.2, .54]]], d: .6, t: .8 },
      { a: [[[.42, -.62], [.76, -.64], [.98, -.42], [.96, -.18], [.84, -.04]], [[.84, -.04], [.82, -.2], [.86, -.38], [.72, -.52], [.45, -.5]]], d: .7 }, { a: [[[.02, -.64], [.02, -.42], [.18, -.26], [.34, -.24]]], w: .7 }, { a: [[[-.1, -.62], [-.12, -.4], [-.1, -.14]]], w: .6 }, { a: [[[-.41, .36], [-.6, .4]]], w: .5 }, { a: [[[-.4, .33], [-.6, .31]]], w: .5 }]
  };
  var UCURTMA = {
    yon: 1.82, egim: 0,
    yildiz: [[.5, .7, .9], [-.02, .3, .75], [.12, -.22, .95], [.86, .16, .75], [.4, .24, .5], [-.12, -.4, .5], [-.4, -.36, .55], [-.6, -.56, .5], [-.92, -.54, .7]],
    cizgi: [[0, 1, 2, 3, 0, 4, 2, 5, 6, 7, 8], [1, 4, 3]],
    resim: [{ a: [[[.5, .7], [-.02, .3]], [[-.02, .3], [.4, .24]], [[.4, .24], [.5, .7]]], d: .75 }, { a: [[[.5, .7], [.86, .16]], [[.86, .16], [.4, .24]], [[.4, .24], [.5, .7]]], d: .4, t: .7 }, { a: [[[-.02, .3], [.12, -.22]], [[.12, -.22], [.4, .24]], [[.4, .24], [-.02, .3]]], d: .35, t: -.6 }, { a: [[[.86, .16], [.12, -.22]], [[.12, -.22], [.4, .24]], [[.4, .24], [.86, .16]]], d: .65 },
      { a: [[[.12, -.22], [0, -.36], [-.12, -.4], [-.26, -.36], [-.4, -.36], [-.5, -.46], [-.6, -.56], [-.76, -.6], [-.92, -.54]]], w: .9 }].concat([[-.12, -.4, .1], [-.4, -.36, -.5], [-.6, -.56, -.6]].map(function (q) { var c = Math.cos(q[2] + 1.4) * .1, s = Math.sin(q[2] + 1.4) * .1, e = c * .45, f = s * .45; return { a: [[[q[0] - c - f, q[1] - s + e], [q[0] + c + f, q[1] + s - e]], [[q[0] + c + f, q[1] + s - e], [q[0] + c - f, q[1] + s + e]], [[q[0] + c - f, q[1] + s + e], [q[0] - c + f, q[1] - s - e]], [[q[0] - c + f, q[1] - s - e], [q[0] - c - f, q[1] - s + e]]], d: .9, w: .6 }; }))
  };
  var SEKIL = [KITAP, BALINA, FENER, AGAC, GEMI, TURNA, KEDI, UCURTMA], N = SEKIL.length;

  /* ---------- Resim atlası: ince kalemle taranmış solgun desenler ---------- */
  var HW = hafif ? 288 : 512, HH = HW * .75, OLC = HW * .44; // hücre ±1.136 × ±.852 birim
  var tuval = document.createElement('canvas'); tuval.width = HW * 4; tuval.height = HH * 2;
  (function () {
    var c = tuval.getContext('2d'), kal = HW / 512;
    function yay(p, ilk) { // Catmull-Rom → Bezier
      if (ilk) c.moveTo(p[0][0], p[0][1]);
      for (var i = 0; i < p.length - 1; i++) { var a = p[Math.max(0, i - 1)], b = p[i], d = p[i + 1], e = p[Math.min(p.length - 1, i + 2)]; c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]); }
    }
    SEKIL.forEach(function (S, n) {
      S.resim.forEach(function (R) {
        function yol() { c.beginPath(); R.a.forEach(function (p, i) { yay(p, !i); }); }
        c.save(); c.beginPath(); c.rect(n % 4 * HW, (n >> 2) * HH, HW, HH); c.clip(); c.translate((n % 4 + .5) * HW, ((n >> 2) + .5) * HH); c.scale(OLC, -OLC); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#fff';
        if (R.d) { c.save(); yol(); c.clip(); var g = c.createRadialGradient(-.25, .4, .05, 0, 0, 1.25); g.addColorStop(0, 'rgba(255,255,255,' + R.d * .62 + ')'); g.addColorStop(1, 'rgba(255,255,255,' + R.d * .1 + ')'); c.fillStyle = g; c.fillRect(-2, -2, 4, 4);
          if (R.t) { c.rotate(R.t); c.lineWidth = 1.1 * kal / OLC; for (var y = -1.3; y < 1.3; y += .034) { c.globalAlpha = .2 + .16 * Math.sin(y * 9); c.beginPath(); c.moveTo(-1.6, y); c.quadraticCurveTo(0, y + .05, 1.6, y); c.stroke(); } }
          c.restore(); }
        if (R.w !== 0) { yol(); c.globalAlpha = .85 * Math.min(1, .45 + (R.w || 1) * .55); c.lineWidth = 2.5 * (R.w || 1) * kal / OLC; c.stroke(); c.globalAlpha = .13; c.lineWidth = 11 * kal / OLC; c.stroke(); }
        c.restore();
      });
    });
  })();
  var doku = new U.CanvasTexture(tuval); doku.anisotropy = 4;

  /* ---------- Ortak gölgelendirici: şekil koordinatı → gök yönü ----------
     Gök sonsuz uzakta: yalnız kameranın dönüşü kullanılır. Yükseklik görünen göğün üst kenarına uyar; böylece kamera aşağı
     bakarken de takımyıldız adaların arkasında kaybolmaz. */
  var BOY = .14, DAR = .45, ort = { t: { value: 0 }, g: { value: 0 }, px: { value: 800 }, b: { value: SEKIL.map(function () { return 0; }) }, yn: { value: SEKIL.map(function (s) { return new U.Vector2(s.yon, s.egim); }) } };
  var ORTAK = ['uniform float t,g,px;uniform float b[' + N + '];uniform vec2 yn[' + N + '];',
    'float orta(){float e=asin(clamp(-viewMatrix[1][2],-1.,1.))+atan((1.+projectionMatrix[2][1])/projectionMatrix[1][1]);float dik=step(projectionMatrix[1][1],projectionMatrix[0][0]);return clamp(e-mix(.108,.128,dik),.025,.2);}',
    'vec4 gok(float az,float el){vec3 d=vec3(sin(az)*cos(el),sin(el),cos(az)*cos(el));return projectionMatrix*vec4(mat3(viewMatrix)*d*150.,1.);}',
    // Dik ekranda görüş dar: takımyıldız biraz küçülür ve bakılan yöne yaklaşır
    'vec4 yer(vec2 p,vec2 s){float c=cos(s.y),q=sin(s.y),k=' + BOY + ',a=s.x;if(projectionMatrix[0][0]>projectionMatrix[1][1]){k*=.8;float y=atan(-viewMatrix[0][2],-viewMatrix[2][2]);a=y+(mod(a-y+3.14159,6.28318)-3.14159)*' + DAR + ';}p=mat2(c,q,-q,c)*p*k;float el=orta()+p.y;return gok(a-p.x/cos(el),el);}', ''].join('\n');
  function malzeme(ek2, v, f) { var u = Object.assign({}, ort, ek2); return new U.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: U.DoubleSide, blending: U.AdditiveBlending, uniforms: u, vertexShader: ORTAK + v, fragmentShader: f }); }
  function geo(o) { var q = new U.BufferGeometry(); Object.keys(o).forEach(function (k) { q.setAttribute(k, new U.Float32BufferAttribute(o[k][0], o[k][1])); }); return q; }

  /* Resimler */
  var p = [], uv = [], ix = [];
  SEKIL.forEach(function (S, n) { var x = HW / 2 / OLC, y = HH / 2 / OLC, u0 = n % 4 / 4, v0 = 1 - (n >> 2) / 2; p.push(-x, y, n, x, y, n, -x, -y, n, x, -y, n); uv.push(u0, v0, u0 + .25, v0, u0, v0 - .5, u0 + .25, v0 - .5); ix.push(n * 4, n * 4 + 2, n * 4 + 1, n * 4 + 1, n * 4 + 2, n * 4 + 3); });
  var rg = geo({ position: [p, 3], uv: [uv, 2] }); rg.setIndex(ix);
  var resim = new U.Mesh(rg, malzeme({ d: { value: doku } },
    'varying vec2 k;varying vec3 q;void main(){int n=int(position.z+.5);k=uv;q=vec3(position.xy,g*smoothstep(.55,1.,b[n])*(.92+.08*sin(t*.5+position.z*2.)));gl_Position=yer(position.xy,yn[n]);}',
    'uniform sampler2D d;varying vec2 k;varying vec3 q;void main(){float a=texture2D(d,k).a*q.z;gl_FragColor=vec4(mix(vec3(.55,.78,1.),vec3(1.,.86,.66),clamp(.5+q.y*.7-q.x*.15,0.,1.)),a*.3);}'));

  /* Çizgiler: her parça ekranda sabit kalınlıkta bir şerit; uçlarında yıldıza pay bırakır. n ≥ N: kayan yıldız */
  var A = [], O = [], NK = hafif ? 2 : 3; ix = [];
  function serit(a, z, n, s0, s1) { var i = A.length / 4; [[0, -1], [0, 1], [1, -1], [1, 1]].forEach(function (k) { A.push(a[0], a[1], z[0], z[1]); O.push(k[0], k[1], n, k[0] ? s1 : s0); }); ix.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); }
  SEKIL.forEach(function (S, n) {
    var top = 0, s = 0; S.ne = S.yildiz.map(function () { return 1; }); // ne: çizginin yıldıza vardığı an
    function boy(a, z) { return Math.hypot(a[0] - z[0], a[1] - z[1]); }
    S.cizgi.forEach(function (L) { for (var i = 1; i < L.length; i++) top += boy(S.yildiz[L[i - 1]], S.yildiz[L[i]]); });
    S.cizgi.forEach(function (L) { for (var i = 1; i < L.length; i++) { var a = S.yildiz[L[i - 1]], z = S.yildiz[L[i]], u = boy(a, z), h = .042 / u, s1 = s + u / top; S.ne[L[i - 1]] = Math.min(S.ne[L[i - 1]], s); S.ne[L[i]] = Math.min(S.ne[L[i]], s1); serit([a[0] + (z[0] - a[0]) * h, a[1] + (z[1] - a[1]) * h], [z[0] + (a[0] - z[0]) * h, z[1] + (a[1] - z[1]) * h], n, s, s1); s = s1; } });
  });
  for (var i = 0; i < NK; i++) serit([0, 0], [0, 0], N + i, 0, 1);
  var kay = []; for (i = 0; i < NK; i++) kay.push(0, 0, 0, 0); // yön, yükseklik payı, ilerleme, eğim
  var cg = geo({ position: [A.map(function () { return 0; }).slice(0, A.length / 4 * 3), 3], uc: [A, 4], oz: [O, 4] }); cg.setIndex(ix);
  var cizgi = new U.Mesh(cg, malzeme({ ky: { value: kay }, en: { value: 1.6 } }, [
    'attribute vec4 uc,oz;uniform vec4 ky[' + NK + '];uniform float en;varying vec4 k;varying float o;',
    'void main(){int n=int(oz.z+.5);vec4 a,z;float w=5.*en;k=vec4(oz.y,oz.w,0.,oz.x);',
    'if(n<' + N + '){a=yer(uc.xy,yn[n]);z=yer(uc.zw,yn[n]);o=g;k.z=b[n]*.62/.55;w=3.5*en;k.w=-1.-oz.z;}',
    'else{vec4 m=ky[n-' + N + '];float e=orta()+m.y,u=m.z*.3,kl=max(0.,u-.15*sin(m.z*3.1416));a=gok(m.x+kl*cos(m.w),e-kl*sin(m.w));z=gok(m.x+u*cos(m.w),e-u*sin(m.w));o=g*sin(m.z*3.1416);}',
    'vec2 q=z.xy/z.w-a.xy/a.w;q.x*=projectionMatrix[1][1]/projectionMatrix[0][0];q=normalize(q+vec2(1e-6,0.));vec4 r=oz.x>.5?z:a;vec2 nn=vec2(-q.y*projectionMatrix[0][0]/projectionMatrix[1][1],q.x);r.xy+=nn*oz.y*w/px*r.w;if(a.w<=0.||z.w<=0.||o<=0.)r=vec4(2.,2.,2.,1.);gl_Position=r;}'].join('\n'),
    ['uniform float t;varying vec4 k;varying float o;void main(){float y=abs(k.x);',
      'if(k.w<-.5){float s=smoothstep(1.,.0,y);s=s*s;float c=smoothstep(k.z,k.z-.012,k.y),uc=exp(-pow((k.z-k.y)*26.,2.))*step(k.z,1.02);float gz=exp(-pow((k.y-fract(t*.045-k.w*.37)*1.9)*13.,2.))*step(1.,k.z);gl_FragColor=vec4(mix(vec3(.72,.88,1.),vec3(1.,.9,.7),min(1.,uc+gz)),s*c*o*(.38+uc*.9+gz*.45));}',
      'else{float a=pow(k.w,2.6),w=.12+.88*k.w;float s=smoothstep(w,0.,y);float bas=smoothstep(.93,1.,k.w)*.6;gl_FragColor=vec4(mix(vec3(.6,.82,1.),vec3(1.,.96,.86),k.w),(s*a+bas*s)*o);}}'].join('\n')));

  /* Yıldızlar: takımyıldızlarınki + ufka yakın küçük dolgu yıldızları */
  p = []; O = [];
  SEKIL.forEach(function (S, n) { S.yildiz.forEach(function (y, i) { p.push(y[0], y[1], n); O.push(y[2], S.ne[i] === 1 && i ? .9 : S.ne[i], r()); }); });
  for (i = 0; i < (hafif ? 110 : 240); i++) { p.push(r() * TAU, Math.pow(r(), .8) * .34 + .015, -1); O.push(Math.pow(r(), 3) * .34 + .1, 0, r()); }
  var yildiz = new U.Points(geo({ position: [p, 3], oz: [O, 3] }), malzeme({}, [
    'attribute vec3 oz;varying vec4 k;void main(){float s=oz.x,o=g*(.82+.18*sin(t*(.7+oz.z)+oz.z*80.));',
    'if(position.z<-.5){gl_Position=gok(position.x,position.y);k=vec4(o*(.3+s)*1.5*smoothstep(.0,.07,position.y),oz.z,0.,0.);s*=.42;}',
    'else{int n=int(position.z+.5);float v=smoothstep(oz.y-.02,oz.y+.1,b[n]*1.14);float p=v*(1.-v)*4.;gl_Position=yer(position.xy,yn[n]);k=vec4(o*(.42+.58*v+p*.5),oz.z,v,s);s*=.62+.38*v+p*.35;}',
    'gl_PointSize=max(3.,s*px*.05);}'].join('\n'),
    'varying vec4 k;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);float c=smoothstep(.2,.05,r)+exp(-r*r*16.)*.5+exp(-r*5.)*.3;vec2 a=abs(q);float i=(exp(-a.y*34.)*pow(max(0.,1.-a.x),3.)+exp(-a.x*34.)*pow(max(0.,1.-a.y),3.))*.55*k.z*smoothstep(.45,.9,k.w);if(k.w<.01)c=smoothstep(1.,.1,r);vec3 rk=mix(vec3(.74,.88,1.),vec3(1.,.87,.68),smoothstep(.45,.75,k.y));gl_FragColor=vec4(mix(rk,vec3(1.),smoothstep(.35,.0,r)*.8),(c+i)*k.x*smoothstep(1.,.8,r));}'));

  var hepsi = [resim, cizgi, yildiz]; hepsi.forEach(function (m, i) { m.frustumCulled = false; m.visible = false; m.renderOrder = -8.9 + i * .1; ek.sahne.add(m); }); // ayın ve bulutların arkasında

  (ek.D.sus = ek.D.sus || []).push(resim); // yavaş cihazda yalnız yıldızlar ve çizgiler kalır (zz-butce.js)

  /* ---------- Kareler ---------- */
  function kar(n, k) { var s = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }
  function fark(a, b) { a = (a - b) % TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; }
  var olay = -1, olayYon = 0, SURE = 12, boyut = new U.Vector2();
  ek.canli.push(function (t, dt) {
    var h = Math.max(0, Math.min(1, (ek.hava() - .5) / .42)); h = h * h * (3 - 2 * h);
    var od = 0; ek.D.adalar.forEach(function (a) { od = Math.max(od, a.odak); }); ort.g.value = h * .74 * (1 - .6 * od); // bir adaya bakılırken kürelerin adları öne çıksın
    var ac = h > .004; hepsi.forEach(function (m) { m.visible = ac; }); if (!ac) { ort.b.value.fill(0); return; }
    var c = ek.kamera, e = c.matrixWorld.elements, yon = Math.atan2(-e[8], -e[10]), gen = Math.atan(1 / c.projectionMatrix.elements[0]), dik = c.projectionMatrix.elements[0] > c.projectionMatrix.elements[5], b = ort.b.value, i, T;
    ort.t.value = t; ek.D.cizer.getDrawingBufferSize(boyut); ort.px.value = boyut.y; cizgi.material.uniforms.en.value = Math.max(1, ek.D.cizer.getPixelRatio()) * .9;
    // Bakılan takımyıldız çizilir; görüşten iyice çıkınca yalnız yıldızları kalır
    for (i = 0; i < N; i++) { T = Math.abs(fark(SEKIL[i].yon, yon)) * (dik ? DAR : 1); if (sakin.matches) b[i] = 1; else if (h > .5 && T < gen + .02) b[i] = Math.min(1, b[i] + dt / 5.5); else if (T > gen + (dik ? .1 : .3)) b[i] = Math.max(0, b[i] - dt / 3); }
    // Kayan yıldız: on iki saniyede bir, dört seferde bir küçük bir demet
    var n = Math.floor(t / SURE), u = t - n * SURE - kar(n, 1) * 5; if (n !== olay && u > 0) { olay = n; olayYon = yon + (kar(n, 2) - .62) * Math.min(1, gen * 1.5); }
    for (i = 0; i < NK; i++) { var k = (u - i * .42) / (1.5 + kar(n, i + 3) * .5), v = !sakin.matches && n === olay && k > 0 && k < 1 && (!i || n % 4 === 2); kay[i * 4] = olayYon + (i ? (kar(n, i + 6) - .5) * .3 : 0); kay[i * 4 + 1] = .11 - i * .035; kay[i * 4 + 2] = v ? k : 0; kay[i * 4 + 3] = .42 + kar(n, 9) * .12 + i * .03; }
  });
});
