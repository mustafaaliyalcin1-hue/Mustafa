// DUYGU EVRENİ — 3B sahne (modeller, ışık, çizim). Arayüz ve etkileşim: parca/evren.js
// DO.dunya(canvas, {hafif}) → {kare(t,dt), kamera, boyut, adalar, kureler, fener(n), ...}; WebGL yoksa null.
// Hiçbir hazır model kullanılmaz: bütün biçimler burada kodla üretilir. three.js alt kümesi: temel/three-ozel.js (UCB)
DO.adalar = [
  { kume: 'gerilim', ad: 'Fırtına Kayalığı', soz: 'Hava burada çabuk döner. Bulut gelir, bir süre durur, sonra yine açılır.' },
  { kume: 'ofke', ad: 'Köz Dağı', soz: 'İçi sıcak bir dağ. Sesi yükseldiğinde çoğu zaman korumak istediği bir şey vardır.' },
  { kume: 'bag', ad: 'Işıklı Pencereler', soz: 'Bir pencere, bekleyen biri, uzakta kalan bir ses. Bu adada herkes birine bağlı.' },
  { kume: 'kesif', ad: 'Merak Feneri', soz: 'Fener döndükçe karanlıkta yeni bir şey görünür. Buraya soru sormaya gelinir.' },
  { kume: 'kendilik', ad: 'Ayna Gölü', soz: 'Su durulunca insan kendine bakar. Her gördüğünü hemen beğenmek zorunda değildir.' },
  { kume: 'umut', ad: 'Filiz Bahçesi', soz: 'Küçük şeyler burada yavaş büyür. Bazen büyüdüklerini ertesi gün fark edersin.' }
];
DO.dunya = function (tuval, ayar) {
  var U = window.UCB; if (!U) return null;
  var hafif = !!ayar.hafif, cizer;
  try { var dn = document.createElement('canvas'); if (!dn.getContext('webgl2')) return null; } catch (e) { return null; } // WebGL yoksa three.js konsola hata yazmadan sessizce vazgeçilir
  try { cizer = new U.WebGLRenderer({ canvas: tuval, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!ayar.sakla }); } catch (e) { return null; }
  cizer.toneMapping = U.ACESFilmicToneMapping; cizer.toneMappingExposure = 1.12;
  cizer.shadowMap.enabled = true; cizer.shadowMap.type = U.PCFSoftShadowMap; cizer.shadowMap.autoUpdate = false;
  var sahne = new U.Scene(), kamera = new U.PerspectiveCamera(36, 1, 0.1, 260);
  sahne.fog = new U.FogExp2(0x4d7480, 0.0085);

  /* ---------- Yardımcılar ---------- */
  var tohum = 7; function r() { tohum = (tohum + 0x6D2B79F5) | 0; var t = Math.imul(tohum ^ tohum >>> 15, 1 | tohum); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  function ar(a, b) { return a + (b - a) * r(); }
  function kar(x, y, z) { var s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }
  function gur(x, y, z) { // 3B değer gürültüsü, −1..1
    var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), a = x - xi, b = y - yi, c = z - zi, s = 0;
    a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c);
    for (var i = 0; i < 8; i++) { var p = i & 1, q = i >> 1 & 1, k = i >> 2; s += kar(xi + p, yi + q, zi + k) * (p ? a : 1 - a) * (q ? b : 1 - b) * (k ? c : 1 - c); }
    return s * 2 - 1;
  }
  var TAU = Math.PI * 2;
  function renk(h) { return new U.Color(h); }
  function V(x, y, z) { return new U.Vector3(x, y, z); }
  // Parçaları tek çizimlik gövdede toplar (köşe rengi, isteğe bağlı dikey geçiş)
  function Yapi() { this.p = []; this.n = []; this.c = []; }
  Yapi.prototype.ekle = function (g, rk, o) {
    o = o || {}; var m = new U.Matrix4(), e = new U.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'), k = o.k == null ? 1 : o.k;
    m.compose(V(o.x || 0, o.y || 0, o.z || 0), new U.Quaternion().setFromEuler(e), V((o.sx || 1) * k, (o.sy || 1) * k, (o.sz || 1) * k));
    if (g.index) g = g.toNonIndexed(); else g = g.clone();
    if (o.egri) { var q = g.attributes.position; for (var j = 0; j < q.count; j++) { var v = V(q.getX(j), q.getY(j), q.getZ(j)); o.egri(v); q.setXYZ(j, v.x, v.y, v.z); } g.computeVertexNormals(); }
    g.applyMatrix4(m); if (!o.yumusak) g.computeVertexNormals();
    g.computeBoundingBox();
    var P = g.attributes.position, N = g.attributes.normal, a = renk(rk), b = o.ust != null ? renk(o.ust) : a, lo = g.boundingBox.min.y, hi = g.boundingBox.max.y - lo || 1, t = new U.Color(), oyn = o.oyna == null ? .05 : o.oyna;
    for (var i = 0; i < P.count; i += 3) { var par = 1 + (r() - .5) * 2 * oyn;
      for (var s = 0; s < 3; s++) { var y = (P.getY(i + s) - lo) / hi; t.copy(a).lerp(b, y).multiplyScalar(par);
        this.p.push(P.getX(i + s), P.getY(i + s), P.getZ(i + s)); this.n.push(N.getX(i + s), N.getY(i + s), N.getZ(i + s)); this.c.push(t.r, t.g, t.b); } }
    return this;
  };
  var ANA = new U.MeshStandardMaterial({ vertexColors: true, roughness: .86, metalness: 0 });
  Yapi.prototype.geo = function () { var g = new U.BufferGeometry(); g.setAttribute('position', new U.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new U.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new U.Float32BufferAttribute(this.c, 3)); return g; };
  Yapi.prototype.mesh = function (mat, golge) { var m = new U.Mesh(this.geo(), mat || ANA); m.castShadow = golge !== false; m.receiveShadow = golge !== false; return m; };
  // İncelen dal: noktalar boyunca yarıçapı r0→r1
  function dal(nokta, r0, r1, dil) {
    var c = new U.CatmullRomCurve3(nokta), n = Math.max(5, nokta.length * 4), g = new U.TubeGeometry(c, n, 1, dil || 8, false), P = g.attributes.position, d = (dil || 8) + 1, pt = V();
    for (var i = 0; i <= n; i++) { c.getPointAt(i / n, pt); var R = r0 + (r1 - r0) * Math.pow(i / n, .75);
      for (var j = 0; j < d; j++) { var q = i * d + j; P.setXYZ(q, pt.x + (P.getX(q) - pt.x) * R, pt.y + (P.getY(q) - pt.y) * R, pt.z + (P.getZ(q) - pt.z) * R); } }
    g.computeVertexNormals(); return g;
  }
  function doku(w, h, f) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); var t = new U.CanvasTexture(c); t.colorSpace = U.SRGBColorSpace; t.anisotropy = 4; return t; }
  var isikDoku = doku(128, 128, function (x) { var g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.5)'); g.addColorStop(.45, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  function parilti(rk, boy, guc) { var s = new U.Sprite(new U.SpriteMaterial({ map: isikDoku, color: rk, transparent: true, opacity: guc, depthWrite: false, blending: U.AdditiveBlending, fog: false })); s.scale.setScalar(boy); return s; }
  function isikli(rk, k) { return new U.MeshBasicMaterial({ color: renk(rk).multiplyScalar(k || 1.6) }); }
  var gecV = V(), olV = V(), yakinGizle = []; // kameraya çok yaklaşan uçan şeyler gizlenir
  var canli = []; // her karede çalışan küçük hareketler: f(t, dt)

  /* ---------- Gök, yıldız, bulut denizi ---------- */
  var gok = new U.Mesh(new U.SphereGeometry(170, 32, 24), new U.ShaderMaterial({ side: U.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, kut: { value: 0 }, a0: { value: V(.16, .35, .38) }, a1: { value: V(.78, .44, .27) }, a2: { value: V(.045, .19, .245) }, a3: { value: V(.022, .066, .115) } },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: ['varying vec3 d;uniform float t,kut;uniform vec3 a0,a1,a2,a3;',
      'float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}',
      'float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}',
      'void main(){vec3 v=normalize(d);float y=v.y;float g=.5+.5*dot(normalize(v.xz+1e-4),normalize(vec2(-.75,-.65)));', // g: gün batımı yönü
      'vec3 ust=a3,orta=a2,uf=mix(a0,a1,g*g),alt=mix(vec3(.05,.15,.19),a2,.55);',
      'vec3 c=mix(uf,orta,smoothstep(-.03,.2,y));c=mix(c,ust,smoothstep(.1,.6,y));c=mix(alt,c,smoothstep(-.34,-.02,y));',
      'float b=n(v*vec3(3.,11.,3.)+vec3(t*.012,0,0))*.6+n(v*vec3(7.,26.,7.)-vec3(t*.018,0,0))*.4;c+=uf*smoothstep(.55,.9,b)*.22*smoothstep(-.05,.08,y)*smoothstep(.45,.1,y);',
      // Kutup ışığı: yalnızca gece paletlerinde, yavaş perde
      'if(kut>.01){vec2 q=normalize(v.xz+1e-4);float e=.05+.09*n(vec3(q*2.4,t*.03));float s=smoothstep(e-.015,e+.03,y)*exp(-max(y-e,0.)*8.5);float ip=.35+.65*n(vec3(q*17.,t*.12));float yer=smoothstep(.3,.75,n(vec3(q*1.6+4.,t*.02)));c+=kut*s*ip*yer*mix(vec3(.1,.72,.5),vec3(.42,.28,.75),clamp((y-e)*5.,0.,1.));}',
      'gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'].join('\n') })); gok.renderOrder = -10; sahne.add(gok);
  (function () {
    var n = hafif ? 380 : 800, p = [], s = [];
    for (var i = 0; i < n; i++) { var a = r() * TAU, y = Math.pow(r(), .8) * .95 + .05, k = Math.sqrt(1 - y * y); p.push(Math.cos(a) * k * 150, y * 150, Math.sin(a) * k * 150); s.push(r()); }
    var g = new U.BufferGeometry(); g.setAttribute('position', new U.Float32BufferAttribute(p, 3)); g.setAttribute('s', new U.Float32BufferAttribute(s, 1));
    var m = new U.ShaderMaterial({ transparent: true, depthWrite: false, blending: U.AdditiveBlending, fog: false, uniforms: { t: { value: 0 }, o: { value: 1 } },
      vertexShader: 'attribute float s;uniform float t,o;varying float a;void main(){a=(.35+.65*s)*(.75+.25*sin(t*(.4+s)+s*90.))*smoothstep(10.,60.,position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=(1.1+pow(s,6.)*2.6)*o;}',
      fragmentShader: 'varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.95,.86,a*smoothstep(.5,.1,r));}' });
    var y = new U.Points(g, m); y.renderOrder = -9; sahne.add(y); canli.push(function (t) { m.uniforms.t.value = t; m.uniforms.o.value = cizer.getPixelRatio(); gok.material.uniforms.t.value = t; });
  })();
  var bulutDoku = doku(256, 128, function (x) { var k = tohum; for (var i = 0; i < 26; i++) { var u = ar(-1, 1), R = ar(16, 40) * (1 - Math.abs(u) * .55), cx = 128 + u * 84, cy = 76 - R * .35 + ar(-6, 6), g = x.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 128); } tohum = k; });
  (function () {
    var n = hafif ? 22 : 40;
    for (var i = 0; i < n; i++) (function (i) {
      var a = i / n * TAU + ar(-.1, .1), R = i % 3 ? ar(17, 44) : ar(5, 15), gun = .5 + .5 * Math.cos(a - 3.86), b = ar(12, 24) * (R > 17 ? 1.5 : .8);
      var s = new U.Sprite(new U.SpriteMaterial({ map: bulutDoku, color: renk(0x5f96a3).lerp(renk(0xf3b98f), gun * gun * .8), transparent: true, opacity: ar(.3, .55), depthWrite: false, fog: false }));
      s.scale.set(b, b * .42, 1); s.position.y = R > 17 ? ar(-13, -8) : ar(-12, -8.5); s.renderOrder = -5; sahne.add(s);
      canli.push(function (t) { var q = a + t * .0035; s.position.x = Math.cos(q) * R; s.position.z = Math.sin(q) * R; });
    })(i);
  })();

  /* ---------- Işık ---------- */
  sahne.add(new U.HemisphereLight(0xa9d3dc, 0x4a3a3c, 1.25));
  var gunes = new U.DirectionalLight(0xffcf9c, 3.1); gunes.position.set(-17, 17, -8); gunes.castShadow = true;
  gunes.shadow.mapSize.setScalar(hafif ? 1536 : 3072); var gk = gunes.shadow.camera; gk.left = gk.bottom = -17; gk.right = gk.top = 17; gk.near = 2; gk.far = 60; gunes.shadow.bias = -.0006; gunes.shadow.normalBias = .03; gunes.shadow.radius = 4; sahne.add(gunes);
  var dolgu = new U.DirectionalLight(0x8fc4e8, .95); dolgu.position.set(12, 9, 16); sahne.add(dolgu);
  var agacIsik = new U.PointLight(0xffc877, 34, 15, 1.7); agacIsik.position.set(0, 3.1, 1.3); sahne.add(agacIsik);

  /* ---------- Ada gövdesi ---------- */
  // Üstü hafif engebeli, altı damarlı kaya; renk eğime ve derinliğe göre
  function adaGovde(Y, R, derin, sd, rk) {
    var S = 56, H = 7, K = 9, P = [], i, j;
    function kenar(a) { return R * (1 + .13 * gur(Math.cos(a) * 1.4 + sd, Math.sin(a) * 1.4, sd) + .05 * gur(Math.cos(a) * 4 + sd, Math.sin(a) * 4, 3)); }
    for (i = 0; i <= H; i++) { P.push([]); for (j = 0; j < S; j++) { var a = j / S * TAU, k = i / H, q = kenar(a) * k, x = Math.cos(a) * q, z = Math.sin(a) * q; P[i].push(V(x, yer(x, z, R, sd) - Math.pow(k, 9) * .1, z)); } }
    for (i = 1; i <= K; i++) { var L = []; for (j = 0; j < S; j++) { var b = j / S * TAU, u = i / K, pr = Math.pow(1 - u, .62) * (1 - .22 * Math.sin(u * 7 + sd)), kk = kenar(b) * pr, dik = 1 + .24 * gur(Math.cos(b) * 2.2 + sd, u * 4, Math.sin(b) * 2.2);
      var s = gur(Math.cos(b) * 3.2, sd * 2, Math.sin(b) * 3.2) * .5 + .5; L.push(V(Math.cos(b) * kk * dik, -.1 - derin * u * (.72 + .5 * s * (1 - u * .3)), Math.sin(b) * kk * dik)); } P.push(L); }
    var A = renk(rk[0]), A2 = renk(rk[1]), B = renk(rk[2]), C = renk(rk[3]), t = new U.Color(), n = V(), e1 = V(), e2 = V();
    function yuz(a, b, c, ust, u) {
      e1.subVectors(b, a); e2.subVectors(c, a); n.crossVectors(e1, e2).normalize();
      if (n.lengthSq() < .5) return;
      if (ust) t.copy(A).lerp(A2, Math.max(0, Math.min(1, .5 + .9 * gur(a.x * .9 + 9, sd, a.z * .9)))); else t.copy(B).lerp(C, Math.min(1, u * 1.15 + gur(a.x * 2, a.y * 3, a.z * 2) * .22));
      t.multiplyScalar(1 + (r() - .5) * .07);
      [a, b, c].forEach(function (v) { Y.p.push(v.x, v.y, v.z); Y.n.push(n.x, n.y, n.z); Y.c.push(t.r, t.g, t.b); });
    }
    for (i = 0; i < P.length - 1; i++) for (j = 0; j < S; j++) { var jj = (j + 1) % S, ust = i < H, u2 = (i - H) / K; yuz(P[i][j], P[i + 1][jj], P[i + 1][j], ust, u2); if (i) yuz(P[i][j], P[i][jj], P[i + 1][jj], ust, u2); }
  }
  function yer(x, z, R, sd) { return .1 * gur(x * .7 + sd, sd, z * .7) + .035 * gur(x * 2.4, sd, z * 2.4); }
  function serp(n, ic, dis, f) { for (var i = 0; i < n; i++) { var a = r() * TAU, q = Math.sqrt(ar(ic * ic, dis * dis)); f(Math.cos(a) * q, Math.sin(a) * q, i); } }
  var TAS = new U.DodecahedronGeometry(1, 0), KURE = new U.IcosahedronGeometry(1, 2), KURE1 = new U.IcosahedronGeometry(1, 1), KUTU = new U.BoxGeometry(1, 1, 1);
  function sil(a, b, h, n) { return new U.CylinderGeometry(a, b, h, n || 12); }
  function top3(k) { return function (v) { var d = 1 + .16 * gur(v.x * 1.7 + k, v.y * 1.7, v.z * 1.7) + .05 * gur(v.x * 5, v.y * 5 + k, v.z * 5); v.multiplyScalar(d); if (v.y < 0) v.y *= .72; }; }
  function cim(Y, R, sd, a, b, n, bos) { serp(n, 0, R * .86, function (x, z) { if (bos && bos(x, z)) return; var y = yer(x, z, R, sd), k = ar(.05, .11); for (var i = 0; i < 3; i++) Y.ekle(new U.ConeGeometry(.018, 1, 3), a, { x: x + ar(-.05, .05), y: y + k * .7, z: z + ar(-.05, .05), sy: k * 1.7, rx: ar(-.35, .35), rz: ar(-.35, .35), ust: b }); }); }
  function agac(Y, x, y, z, k, govde, alt, ust) {
    Y.ekle(dal([V(0, -.1, 0), V(.03, .4, .02), V(-.02, .85, 0)], .085, .04, 6), govde, { x: x, y: y, z: z, k: k });
    [[0, 1.12, 0, .44], [.26, .9, .08, .29], [-.24, .96, -.06, .31], [.02, .88, -.26, .27], [-.04, .9, .25, .26]].forEach(function (b, i) { Y.ekle(KURE, alt, { x: x + b[0] * k, y: y + b[1] * k, z: z + b[2] * k, k: b[3] * k, ry: i, ust: ust, egri: top3(i + x * 9), oyna: .03 }); });
  }
  function cam(Y, x, y, z, k, alt, ust) { Y.ekle(sil(.05, .07, .3, 6), 0x5b4334, { x: x, y: y + .1 * k, z: z, k: k }); [[.36, .55, .42], [.28, .5, .74], [.18, .42, 1.04]].forEach(function (b, i) { Y.ekle(new U.ConeGeometry(b[0], b[1], 9, 2), alt, { x: x, y: y + b[2] * k, z: z, k: k, ry: i + x, ust: ust, egri: function (v) { v.x += .03 * gur(v.x * 6, v.y * 6, i); v.z += .03 * gur(i, v.y * 6, v.z * 6); } }); }); }

  /* ---------- Merkez: kitap ve öykü ağacı ---------- */
  var merkez = new U.Group(); sahne.add(merkez);
  (function () {
    var Y = new Yapi(), R = 4.5, sd = 2.3; adaGovde(Y, R, 5.6, sd, [0x6f9a5e, 0x93b46a, 0x7a6552, 0x3c4a50]);
    var bos = function (x, z) { return Math.abs(x) < 3 && Math.abs(z) < 2.25; };
    cim(Y, R, sd, 0x4f7d4c, 0xb4cd7c, hafif ? 60 : 130, bos);
    serp(16, 3.3, 4.2, function (x, z) { if (!bos(x, z)) Y.ekle(TAS, 0x6b7674, { x: x, y: yer(x, z, R, sd), z: z, k: ar(.08, .2), sy: .7, ry: r() * 6, ust: 0xb0b5a7 }); });
    [[-3.45, -1.5, .95], [-3.0, -2.55, 1.2], [3.35, -1.75, 1.1], [2.75, -2.75, .8], [-3.75, .1, .65]].forEach(function (a) { cam(Y, a[0], yer(a[0], a[1], R, sd), a[1], a[2], 0x2f5c50, 0x7fa574); });
    // Çiçekler
    serp(46, 3.1, 4.15, function (x, z) { if (bos(x, z)) return; var y = yer(x, z, R, sd), c = [0xf4d58a, 0xf6efe0, 0xe99a86][r() * 3 | 0], h = ar(.12, .22); Y.ekle(sil(.008, .01, h, 3), 0x5d8a4e, { x: x, y: y + h / 2, z: z }); Y.ekle(KURE1, c, { x: x, y: y + h, z: z, k: .04, sy: .7 }); });
    // Kitap kapağı
    Y.ekle(KUTU, 0x1b5a4a, { x: -1.52, y: .2, z: 0, sx: 3.0, sy: .09, sz: 4.0, rz: -.02, oyna: 0 }); Y.ekle(KUTU, 0x1b5a4a, { x: 1.52, y: .2, z: 0, sx: 3.0, sy: .09, sz: 4.0, rz: .02, oyna: 0 });
    Y.ekle(sil(.13, .13, 4.0, 16), 0x174c3f, { y: .19, rx: Math.PI / 2, yumusak: true, oyna: 0 });
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (k) { Y.ekle(KUTU, 0xd9b26a, { x: k[0] * 2.86, y: .2, z: k[1] * 1.84, sx: .34, sy: .115, sz: .34, oyna: 0 }); });
    // Kurdele
    Y.ekle(new U.PlaneGeometry(.2, 1.5, 1, 10), 0xc8553d, { x: .5, y: .3, z: 2.55, rx: -Math.PI / 2, egri: function (v) { v.z = -Math.pow(Math.max(0, (.75 - v.y) / 1.5), 2) * .5 + .02; v.x += .05 * Math.sin(v.y * 4); }, oyna: 0 });
    merkez.add(Y.mesh());

    // Sayfa blokları: sırtta yükselip kenara inen eğri
    function pr(u) { return .27 + .34 * Math.pow(Math.sin(Math.PI * Math.pow(u, .52)), .85) * (1 - .3 * u) + .1 * (1 - u); }
    function sayfaDoku(sag) { return doku(1024, 1400, function (x, w, h) {
      x.fillStyle = '#f6ecd6'; x.fillRect(0, 0, w, h); var g = x.createLinearGradient(sag ? 0 : w, 0, sag ? 190 : w - 190, 0); g.addColorStop(0, 'rgba(120,84,46,.5)'); g.addColorStop(1, 'rgba(120,84,46,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = '#3d3a34'; x.textBaseline = 'top'; var ol = sag ? 170 : 110, gen = w - 280, y = 130;
      if (!sag) { x.font = '600 74px Literata,Georgia,serif'; x.fillText('Yeni Takım', ol, y); y += 140; }
      x.font = '400 41px Literata,Georgia,serif';
      var m = (DO.hikayeler || []).filter(function (o) { return o.baslik === 'Yeni Takım'; })[0] || (DO.hikayeler || [])[0], s = m ? m.paragraflar.join(' ').replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1').split(' ') : [], b = sag ? 105 : 0, l = '';
      for (var i = b; i < s.length && y < h - 170; i++) { if (x.measureText(l + s[i]).width > gen) { x.fillText(l, ol, y); y += 66; l = ''; } l += s[i] + ' '; } }); }
    [-1, 1].forEach(function (yon) {
      var G = 26, D = 3.72, W = 2.8, p = [], uv = [], ix = [], i;
      for (i = 0; i <= G; i++) { var u = i / G; [-1, 1].forEach(function (z) { p.push(yon * u * W, pr(u), z * D / 2); uv.push(yon > 0 ? u : 1 - u, z > 0 ? 0 : 1); }); }
      for (i = 0; i < G; i++) { var a = i * 2; yon > 0 ? ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) : ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      var g = new U.BufferGeometry(); g.setAttribute('position', new U.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new U.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
      var m = new U.Mesh(g, new U.MeshStandardMaterial({ map: sayfaDoku(yon > 0), roughness: .95 })); m.receiveShadow = m.castShadow = true; merkez.add(m);
      // Kenarlar: sayfa katları
      var q = [], n2 = [], c = [], K = 12, A = renk(0xe9dcc0), B = renk(0xb9a582);
      function dort(a, b, d, e, nn, k) { [a, b, d, b, e, d].forEach(function (v) { q.push(v[0], v[1], v[2]); n2.push(nn[0], nn[1], nn[2]); var t = k % 2 ? A : B; c.push(t.r, t.g, t.b); }); }
      for (var k = 0; k < K; k++) { var f0 = k / K, f1 = (k + 1) / K, yy = function (u, f) { return .24 + (pr(u) - .24) * f; };
        for (i = 0; i < G; i++) { var u0 = i / G, u1 = (i + 1) / G; [-1, 1].forEach(function (z) { var zz = z * D / 2, P0 = [yon * u0 * W, yy(u0, f0), zz], P1 = [yon * u1 * W, yy(u1, f0), zz], P2 = [yon * u0 * W, yy(u0, f1), zz], P3 = [yon * u1 * W, yy(u1, f1), zz]; dort(P0, P1, P2, P3, [0, 0, z], k); }); }
        dort([yon * W, yy(1, f0), D / 2], [yon * W, yy(1, f0), -D / 2], [yon * W, yy(1, f1), D / 2], [yon * W, yy(1, f1), -D / 2], [yon, 0, 0], k); }
      var ge = new U.BufferGeometry(); ge.setAttribute('position', new U.Float32BufferAttribute(q, 3)); ge.setAttribute('normal', new U.Float32BufferAttribute(n2, 3)); ge.setAttribute('color', new U.Float32BufferAttribute(c, 3));
      merkez.add(new U.Mesh(ge, new U.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: U.DoubleSide })));
    });

    // Ağaç: sırttan yükselir, kökleri sayfalara yayılır
    var T = new Yapi(), G0 = 0x5a4031, G1 = 0x9a7350, uclar = [], zt = -.75;
    T.ekle(dal([V(0, .25, zt), V(.12, 1.0, zt + .05), V(-.1, 1.8, zt - .02), V(.06, 2.6, zt)], .44, .21, 14), G0, { ust: G1, egri: function (v) { var a = Math.atan2(v.z - zt, v.x), k = 1 + .1 * Math.sin(a * 6 + v.y * 2.2); v.x *= k; v.z = zt + (v.z - zt) * k; } });
    [[-1.5, .1], [-1.15, .95], [1.45, .2], [1.0, 1.0], [-.75, -.75], [.8, -.7], [.1, 1.25]].forEach(function (k) { var u = Math.abs(k[0]) / 2.8; T.ekle(dal([V(0, .85, zt), V(k[0] * .3, .62, zt + k[1] * .3), V(k[0] * .7, pr(u * .7) + .05, zt + k[1] * .7), V(k[0], pr(u) + .0, zt + k[1])], .17, .025, 7), G0, { ust: G1 }); });
    [[-1.75, 3.75, .15, .15], [1.8, 3.6, .25, .15], [-.7, 4.75, -.75, .14], [.85, 4.6, -.6, .14], [.1, 4.1, 1.15, .13], [.2, 3.7, -1.45, .12]].forEach(function (b, i) {
      var uc = V(b[0], b[1], zt + b[2]), bas = V(.05, 2.05 + (i % 3) * .2, zt), orta = V(b[0] * .5, 2.8 + (i % 2) * .22, zt + b[2] * .45); T.ekle(dal([bas, orta, uc], b[3], .045, 7), G0, { ust: G1 }); uclar.push(uc);
      for (var k = 0; k < 3; k++) { var a = Math.atan2(b[2], b[0]) + (k - 1) * .95, q = V(uc.x + Math.cos(a) * .72, uc.y + .12 + k * .16, uc.z + Math.sin(a) * .72); T.ekle(dal([orta.clone().lerp(uc, .5), uc.clone().lerp(q, .4), q], .06, .02, 5), G0, { ust: G1 }); uclar.push(q); } });
    var kum = [], kt = tohum;
    uclar.forEach(function (u, i) { var k = i % 4 === 0 ? ar(.66, .8) : ar(.42, .58); kum.push([u, k]); T.ekle(new U.IcosahedronGeometry(1, 3), 0xa8622f, { x: u.x, y: u.y + .14, z: u.z, k: k, sy: .8, ry: i, ust: 0xf0ad4a, egri: top3(i * 3.1), oyna: .05, yumusak: false }); });
    kum.push([V(0, 4.75, zt), .85]); T.ekle(new U.IcosahedronGeometry(1, 3), 0xb56a33, { x: 0, y: 4.75, z: zt, k: .92, sy: .78, ust: 0xf5b957, egri: top3(77) });
    var am = T.mesh(new U.MeshStandardMaterial({ vertexColors: true, roughness: .85, emissive: 0x7a4415, emissiveIntensity: .5 })); merkez.add(am);
    // Yaprak kabuğu: kümelerin yüzeyinde küçük yapraklar
    var n = hafif ? 900 : 2200, yg = new U.BufferGeometry(); yg.setAttribute('position', new U.Float32BufferAttribute([0, 0, -.5, .24, .06, 0, 0, 0, .5, 0, 0, -.5, 0, 0, .5, -.24, .06, 0], 3)); yg.computeVertexNormals();
    var ym = new U.InstancedMesh(yg, new U.MeshStandardMaterial({ roughness: .8, side: U.DoubleSide, emissive: 0x7a4212, emissiveIntensity: .5 }), n), M = new U.Matrix4(), Q = new U.Quaternion(), c1 = renk(0xb4602a), c2 = renk(0xffc35c), c3 = renk(0x9db36a), tc = new U.Color();
    for (var i = 0; i < n; i++) { var K = kum[r() * kum.length | 0], a = r() * TAU, y = ar(-.75, 1), s = Math.sqrt(1 - y * y), R2 = K[1] * ar(.94, 1.14); M.compose(V(K[0].x + Math.cos(a) * s * R2, K[0].y + .14 + y * R2 * .82, K[0].z + Math.sin(a) * s * R2), Q.setFromEuler(new U.Euler(ar(-1, 1), a, ar(-1, 1))), V(1, 1, 1).multiplyScalar(ar(.12, .21))); ym.setMatrixAt(i, M); tc.copy(c1).lerp(c2, Math.max(0, Math.min(1, y * .5 + .5 + ar(-.2, .2)))); if (r() < .1) tc.lerp(c3, .7); ym.setColorAt(i, tc); }
    ym.castShadow = true; merkez.add(ym); tohum = kt;
    var pr1 = parilti(0xffc36b, 9.5, .2); pr1.position.set(0, 3.6, zt); merkez.add(pr1);
    canli.push(function (t) { am.rotation.z = ym.rotation.z = Math.sin(t * .5) * .004; pr1.material.opacity = .19 + .03 * Math.sin(t * .9); });

    // Deftere eklenen her sözcük bir fener
    var FN = 24, fg = new Yapi().ekle(sil(.055, .07, .15, 8), 0xffffff, { oyna: 0 }).geo(), fm = isikli(0xffd689, 1.7), kap = new Yapi().ekle(sil(.03, .075, .04, 8), 0x5a4031, { y: .095, oyna: 0 }).ekle(sil(.004, .004, .3, 3), 0x5a4031, { y: .26, oyna: 0 }).geo();
    dunya.fenerler = [];
    for (i = 0; i < FN; i++) { var u = uclar[(i * 7 + 4) % uclar.length], g2 = new U.Group(), yz = Math.atan2(u.z - zt, u.x), kk = 1.02 + (i % 3) * .1; g2.position.set(u.x * kk + Math.cos(yz) * .1, u.y - .55 - (i % 4) * .1, zt + (u.z - zt) * kk + .12);
      g2.add(new U.Mesh(fg, fm), new U.Mesh(kap, ANA)); var gl = parilti(0xffb95a, 1, .75); g2.add(gl); g2.visible = false; g2.b = 0; merkez.add(g2); dunya.fenerler.push(g2); (function (g, i) { canli.push(function (t, dt) { if (!g.visible) return; g.b = Math.min(1, g.b + dt * 1.2); g.scale.setScalar(g.b * (2 - g.b)); g.rotation.z = Math.sin(t * 1.1 + i) * .06; }); })(g2, i); }

    // Kitaptan yükselen harfler
    var harf = 'aöykübdeıümiçgş'.split(''), hs = [];
    harf.forEach(function (h, i) { var d = doku(96, 96, function (x) { x.font = '500 66px Literata,Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff1cf'; x.fillText(h, 48, 50); }); var s = new U.Sprite(new U.SpriteMaterial({ map: d, transparent: true, depthWrite: false, fog: false })); merkez.add(s); hs.push(s);
      var f = i / harf.length, a = i * 2.4; canli.push(function (t) { var k = (t * .045 + f) % 1, q = 1.0 + k * 1.9, w = a + k * 2.6; s.position.set(Math.cos(w) * q, .75 + k * 4.6, .5 + Math.sin(w) * q * .8); s.material.opacity = Math.min(1, k * 6) * Math.pow(1 - k, 1.2) * .9; s.scale.setScalar(.24 + .12 * Math.sin(k * 3.1)); }); });
    // Düşen yapraklar
    for (i = 0; i < (hafif ? 8 : 16); i++) (function (i) { var m = new U.Mesh(yg, new U.MeshStandardMaterial({ color: [0xf2c067, 0xd98a45, 0xffdf90][i % 3], side: U.DoubleSide })), a = r() * TAU, q = ar(1.2, 3.4), h = r(), v = ar(.03, .055); m.scale.setScalar(.17); merkez.add(m); canli.push(function (t) { var k = (t * v + h) % 1; m.position.set(Math.cos(a + k * 1.6) * q + Math.sin(k * 21) * .25, 4.6 - k * 7.5, zt + Math.sin(a + k * 1.6) * q); m.rotation.set(k * 19, k * 13, Math.sin(k * 25)); m.scale.setScalar(.17 * Math.min(1, k * 12, (1 - k) * 8)); }); })(i);
  })();

  /* ---------- Altı ada ---------- */
  var adalar = [], kureler = [];
  // Her adanın +z yönü dışarı (odaklanan kamera) bakar
  var kur = {
    gerilim: function (g, Y, R, sd) {
      adaGovde(Y, R, 3.3, sd, [0x5c6f70, 0x7e8f84, 0x545a63, 0x2b343e]);
      [[-.5, -.5, .62, 1.9, .1], [-1.05, -.15, .42, 1.15, -.16], [.15, -.95, .5, 1.45, .12], [-.95, -.95, .4, .95, 0], [.95, -.75, .34, .75, .2]].forEach(function (k, i) { Y.ekle(new U.CylinderGeometry(.34, 1, 1, 7, 5), 0x3f4852, { x: k[0], y: k[3] / 2 - .08, z: k[1], sx: k[2], sz: k[2], sy: k[3], rz: k[4], ry: i * 2, ust: 0xa1aeae, egri: function (v) { var a = .24 * gur(v.x * 3 + i * 5, v.y * 3.5, v.z * 3); v.x += a * .7; v.z += a * .7; if (v.y > .45) v.y += v.x * .3; } }); });
      serp(16, .5, 1.95, function (x, z) { Y.ekle(TAS, 0x4a535c, { x: x, y: yer(x, z, R, sd), z: z, k: ar(.05, .17), ry: r() * 6, sy: .75, ust: 0x909c9d }); });
      // Rüzgâra eğilmiş ağaç
      Y.ekle(dal([V(1.0, -.05, .45), V(1.02, .45, .43), V(1.2, .9, .4), V(1.62, 1.2, .3)], .085, .02, 7), 0x3b3230, { ust: 0x77645a });
      [[1.12, .72, .41, 1.5, .8, .6], [1.3, 1.0, .38, 1.75, .95, .1], [1.2, .9, .4, 1.45, 1.28, .3]].forEach(function (d) { Y.ekle(dal([V(d[0], d[1], d[2]), V((d[0] + d[3]) / 2, (d[1] + d[4]) / 2 + .08, (d[2] + d[5]) / 2), V(d[3], d[4], d[5])], .035, .008, 5), 0x3b3230, { ust: 0x77645a }); });
      cim(Y, R, sd, 0x4c6a62, 0x9ab09a, 34);
      // Bulut
      var B = new Yapi(); [[0, 0, 0, .62], [.62, -.05, .1, .46], [-.6, -.04, .05, .5], [.28, .26, -.1, .46], [-.28, .22, .12, .44], [1.05, -.12, -.02, .28], [-1.05, -.12, 0, .3], [.1, -.06, .4, .42], [-.1, -.05, -.42, .4]].forEach(function (k, i) { B.ekle(new U.IcosahedronGeometry(1, 3), 0x4d6072, { x: k[0], y: k[1], z: k[2], k: k[3], sy: .74, ust: 0xc3cfd2, egri: top3(i * 5), oyna: .015, yumusak: true }); });
      var b = B.mesh(null, true); b.position.set(-.3, 3.05, -.45); b.castShadow = false; g.add(b);
      var N = hafif ? 50 : 100, p = new Float32Array(N * 6), lg = new U.BufferGeometry(), su = []; for (var i = 0; i < N; i++) su.push([ar(-1.15, 1.15), r(), ar(-.45, .45), ar(.8, 1.25)]); lg.setAttribute('position', new U.BufferAttribute(p, 3));
      var L = new U.LineSegments(lg, new U.LineBasicMaterial({ color: 0xbfe0ee, transparent: true, opacity: .42 })); L.position.copy(b.position); L.frustumCulled = false; g.add(L);
      var ic = parilti(0xcfe2ff, 2.6, 0); ic.position.set(-.3, 2.95, -.2); g.add(ic);
      canli.push(function (t) { for (var i = 0; i < N; i++) { var s = su[i], k = (t * s[3] * .75 + s[1]) % 1, y = -.3 - k * 2.6, x = s[0] + k * .3; p.set([x, y, s[2], x - .016, y + .15, s[2]], i * 6); } lg.attributes.position.needsUpdate = true; b.position.x = L.position.x = -.3 + Math.sin(t * .25) * .12;
        var f = t % 9; ic.material.opacity = f < 1.6 ? .5 * Math.sin(f / 1.6 * Math.PI) : 0; }); // yavaş, yumuşak aydınlanma: ani çakma yok
      return [2.05, 2.35, 1.9];
    },
    ofke: function (g, Y, R, sd) {
      adaGovde(Y, R, 3.2, sd, [0x6d5149, 0x8c6a55, 0x5a4540, 0x2c2628]);
      Y.ekle(new U.CylinderGeometry(.36, 1.42, 1.75, 30, 9, true), 0x4a3634, { x: -.15, y: .8, z: -.45, ust: 0x94695a, egri: function (v) { var a = Math.atan2(v.z, v.x), k = 1 + .13 * Math.sin(a * 7 + gur(v.x, v.y * 2, v.z) * 2) * (.6 - v.y * .3) + .1 * gur(v.x * 3, v.y * 3, v.z * 3), h = (v.y + .875) / 1.75; k *= 1 - .16 * Math.sin(h * Math.PI); v.x *= k; v.z *= k; if (h > .95) v.y += .09 * Math.sin(a * 3 + 1); } });
      serp(20, .9, 2.0, function (x, z) { if (z < -.2 && Math.abs(x) < 1.2) return; Y.ekle(TAS, 0x3e3232, { x: x, y: yer(x, z, R, sd), z: z, k: ar(.05, .19), ry: r() * 6, sy: .75, ust: 0x8d6a5e }); });
      [[1.35, .55, .6], [-1.55, .55, .5]].forEach(function (k) { Y.ekle(dal([V(0, -.05, 0), V(.05, .5, 0), V(-.05, 1.0, .05)], .07, .02, 6), 0x2f2726, { x: k[0], z: k[1], k: k[2] * 1.4, ust: 0x5e4a44 }); Y.ekle(dal([V(.03, .45, 0), V(.25, .7, .1), V(.32, .95, .1)], .035, .008, 5), 0x2f2726, { x: k[0], z: k[1], k: k[2] * 1.4, ust: 0x5e4a44 }); });
      cim(Y, R, sd, 0x7a5a38, 0xd09a55, 26, function (x, z) { return Math.hypot(x + .15, z + .45) < 1.4; });
      var L = new Yapi(); L.ekle(new U.CircleGeometry(.42, 20), 0xffb14d, { x: -.15, y: 1.6, z: -.45, rx: -Math.PI / 2, oyna: 0 });
      function yuz(a, h) { var q = (1.42 + (.36 - 1.42) * h) * (1 - .16 * Math.sin(h * Math.PI)) * 1.06; return V(-.15 + Math.cos(a) * q, -.07 + h * 1.75, -.45 + Math.sin(a) * q); }
      [[1.45, .15], [.75, .34], [2.35, .28]].forEach(function (k, i) { var n = []; for (var h = 1.0; h > k[1]; h -= .12) n.push(yuz(k[0] + Math.sin(h * 7 + i) * .13, h)); L.ekle(dal(n, .075, .03, 6), 0xd9441c, { ust: 0xff9a3d, oyna: 0 }); });
      L.ekle(sil(.4, .46, .05, 16), 0xf2672b, { x: .1, y: .035, z: 1.05, sz: .75, egri: function (v) { var k = 1 + .22 * gur(v.x * 4, 2, v.z * 4); v.x *= k; v.z *= k; }, oyna: .03 });
      var lm = new U.MeshBasicMaterial({ vertexColors: true }); g.add(L.mesh(lm, false));
      var i1 = parilti(0xff8a45, 2.7, .5), i2 = parilti(0xff8a45, 1.7, .28); i1.position.set(-.15, 1.85, -.45); i2.position.set(.1, .15, 1.05); g.add(i1, i2);
      var pi = new U.PointLight(0xff7a3a, 7, 5, 1.8); pi.position.set(-.1, 1.2, 1.1); if (!hafif) g.add(pi);
      for (var i = 0; i < 6; i++) (function (i) { var s = new U.Sprite(new U.SpriteMaterial({ map: bulutDoku, color: 0x9c8078, transparent: true, depthWrite: false })); g.add(s); canli.push(function (t) { var k = (t * .07 + i / 6) % 1; s.position.set(-.15 + Math.sin(i * 3 + k * 3) * .2 + k * .5, 1.85 + k * 2, -.5); s.scale.set(.7 + k * 1.9, .5 + k * 1.2, 1); s.material.opacity = Math.sin(k * Math.PI) * .42; }); })(i);
      kivilcim(g, 22, 0xffb066, -.15, 1.7, -.45, .3, 2.0);
      canli.push(function (t) { var k = 1 + .1 * Math.sin(t * 1.3) + .05 * Math.sin(t * 3.1); lm.color.setScalar(1.12 * k); i1.material.opacity = .46 * k; pi.intensity = 7 * k; });
      return [1.75, 2.2, 1.75];
    },
    bag: function (g, Y, R, sd) {
      adaGovde(Y, R, 3.2, sd, [0x6a9468, 0x8fb277, 0x75604f, 0x3a4349]);
      function ev(x, z, ry, w, h, d, duvar, cati) {
        var c = Math.cos(ry), s = Math.sin(ry); function p(a, b, e) { return { x: x + a * c + e * s, y: b, z: z - a * s + e * c, ry: ry }; } function E(geo, rk, a, b, e, o) { Y.ekle(geo, rk, Object.assign(p(a, b, e), o || {})); }
        E(KUTU, duvar, 0, h / 2 - .05, 0, { sx: w, sy: h + .1, sz: d, ust: 0xfff3dc, oyna: .015 });
        // Beşik çatı
        var u = new U.BufferGeometry(), W = w / 2 + .1, D = d / 2 + .1, y = w * .55; u.setAttribute('position', new U.Float32BufferAttribute([-W, 0, D, W, 0, D, 0, y, D, W, 0, -D, -W, 0, -D, 0, y, -D, -W, 0, -D, -W, 0, D, 0, y, D, -W, 0, -D, 0, y, D, 0, y, -D, W, 0, D, W, 0, -D, 0, y, -D, W, 0, D, 0, y, -D, 0, y, D, -W, 0, D, -W, 0, -D, W, 0, -D, -W, 0, D, W, 0, -D, W, 0, D], 3)); u.computeVertexNormals();
        E(u, cati, 0, h - .01, 0, { ust: 0xe39a78 });
        E(KUTU, 0x8a5a48, w * .26, h + y * .72, -d * .18, { sx: .12, sy: .38, sz: .12 }); E(KUTU, 0x6b4a35, 0, .2, d / 2 + .01, { sx: .19, sy: .42, sz: .03 }); E(KUTU, 0x9b8a72, 0, .0, d / 2 + .1, { sx: .32, sy: .07, sz: .2 });
        var I = new Yapi(), pp = [[-w * .3, h * .56, d / 2 + .012], [w * .3, h * .56, d / 2 + .012], [0, h + y * .33, d / 2 + .112]];
        pp.forEach(function (k, i) { var b = i === 2 ? .13 : .18; I.ekle(KUTU, 0xffcf7d, Object.assign(p(k[0], k[1], k[2]), { sx: b, sy: b * 1.15, sz: .02, oyna: 0 })); E(KUTU, 0x6b4a35, k[0], k[1], k[2] + .008, { sx: .018, sy: b * 1.15, sz: .02 }); E(KUTU, 0x6b4a35, k[0], k[1], k[2] + .008, { sx: b, sy: .018, sz: .02 }); E(KUTU, 0x7a5740, k[0], k[1] - b * .62, k[2] + .02, { sx: b + .06, sy: .03, sz: .05 }); });
        [[-1, 0], [1, 0]].forEach(function (k) { I.ekle(KUTU, 0xffcf7d, Object.assign(p(k[0] * (w / 2 + .006), h * .56, 0), { sx: .02, sy: .2, sz: .2, oyna: 0 })); });
        g.add(I.mesh(new U.MeshBasicMaterial({ vertexColors: true, color: renk(0xffffff).multiplyScalar(1.5) }), false)); var q = p(0, h * .55, d / 2 + .2), l = parilti(0xffb765, 1.5, .34); l.position.set(q.x, q.y, q.z); g.add(l);
      }
      ev(-.85, -.3, .32, .95, .72, .85, 0xe6d0ad, 0xa34d3c); ev(.95, -.45, -.38, .78, .62, .72, 0xd8dcc6, 0x3f6d77);
      agac(Y, -1.55, -.0, -1.05, 1.05, 0x5b4334, 0x3f7355, 0xa9c67c); agac(Y, .1, 0, -1.35, 1.25, 0x5b4334, 0x3f7355, 0xb7cc80); agac(Y, 1.75, 0, .35, .7, 0x5b4334, 0x44785a, 0xa9c67c);
      // Yol, bank, posta kutusu
      for (var i = 0; i < 9; i++) { var k = i / 8, x = -.6 + k * 1.3; Y.ekle(sil(.13, .15, .05, 7), 0x9c9482, { x: x, y: yer(x, .55, R, sd) + .02, z: .42 + Math.sin(k * Math.PI) * .32, ry: i, sx: ar(.8, 1.1), ust: 0xc9c0aa }); }
      [[0, .2, 0, .72, .035, .2], [0, .38, -.1, .72, .13, .03]].forEach(function (b) { Y.ekle(KUTU, 0x8b5e3f, { x: .15 + b[0], y: b[1], z: 1.4 + b[2], sx: b[3], sy: b[4], sz: b[5] }); }); [-.28, .28].forEach(function (x) { Y.ekle(KUTU, 0x4b4038, { x: .15 + x, y: .1, z: 1.4, sx: .04, sy: .24, sz: .18 }); });
      cim(Y, R, sd, 0x4d7f50, 0xb0cd7e, 60, function (x, z) { return Math.abs(z + .3) < .7 && Math.abs(x) < 1.6; });
      // Evler arası ışık dizisi
      var A = V(-.6, 1.32, .15), C = V(.85, 1.18, -.02), L = new Yapi(), n = []; for (i = 0; i <= 12; i++) { k = i / 12; var v = A.clone().lerp(C, k); v.y -= Math.sin(k * Math.PI) * .28; v.z += Math.sin(k * Math.PI) * .2; n.push(v); if (i && i < 12) L.ekle(KURE1, 0xffd488, { x: v.x, y: v.y - .05, z: v.z, k: .036, oyna: 0 }); }
      Y.ekle(dal(n, .007, .007, 4), 0x4b4038); g.add(L.mesh(isikli(0xffd488, 1.7), false));
      for (i = 0; i < 4; i++) (function (i) { var s = new U.Sprite(new U.SpriteMaterial({ map: bulutDoku, color: 0xe8e2d8, transparent: true, depthWrite: false })); g.add(s); canli.push(function (t) { var k = (t * .09 + i / 4) % 1; s.position.set(-.72 + k * .35 + Math.sin(k * 5 + i) * .06, 1.5 + k * 1.1, -.5); s.scale.set(.25 + k * .7, .2 + k * .5, 1); s.material.opacity = Math.sin(k * Math.PI) * .4; }); })(i);
      return [1.95, 2.3, 1.95];
    },
    kesif: function (g, Y, R, sd) {
      adaGovde(Y, R, 3.4, sd, [0xb39a63, 0xd3bb7c, 0x8a7258, 0x3f474c]);
      Y.ekle(sil(.62, .8, .3, 9), 0x6f6a63, { x: -.35, y: .1, z: -.55, ust: 0xaaa394, egri: function (v) { var k = 1 + .1 * gur(v.x * 5, v.y * 5, v.z * 5); v.x *= k; v.z *= k; } });
      for (var i = 0; i < 6; i++) { var a = i / 6, b = (i + 1) / 6; Y.ekle(sil(.43 - .17 * b, .43 - .17 * a, .3, 24), i % 2 ? 0xc65b43 : 0xf3e7cf, { x: -.35, y: .4 + i * .3, z: -.55, yumusak: true, oyna: 0 }); }
      Y.ekle(sil(.4, .36, .07, 20), 0x4b5557, { x: -.35, y: 2.08, z: -.55 }); Y.ekle(new U.ConeGeometry(.33, .32, 16), 0x9c4030, { x: -.35, y: 2.6, z: -.55, ust: 0xc65b43 }); Y.ekle(KURE1, 0xd9b26a, { x: -.35, y: 2.79, z: -.55, k: .045 });
      for (i = 0; i < 10; i++) { var q = i / 10 * TAU; Y.ekle(sil(.012, .012, .17, 4), 0x39413f, { x: -.35 + Math.cos(q) * .37, y: 2.2, z: -.55 + Math.sin(q) * .37 }); if (i % 2) Y.ekle(sil(.014, .014, .34, 4), 0x39413f, { x: -.35 + Math.cos(q) * .24, y: 2.28, z: -.55 + Math.sin(q) * .24 }); }
      Y.ekle(new U.TorusGeometry(.37, .014, 5, 24), 0x39413f, { x: -.35, y: 2.28, z: -.55, rx: Math.PI / 2 });
      Y.ekle(KUTU, 0x5d4636, { x: -.35, y: .46, z: -.1, sx: .2, sy: .42, sz: .06 }); [[.95, .02], [1.45, -.12]].forEach(function (k) { Y.ekle(KUTU, 0x46585c, { x: -.35 + k[1], y: k[0], z: -.55 + Math.sqrt(Math.max(0, .125 - k[1] * k[1])) - .03, sx: .09, sy: .15, sz: .08 }); });
      // Teleskop
      var X = 1.05, Z = .55; [0, 2.1, 4.2].forEach(function (a) { Y.ekle(dal([V(0, .62, 0), V(Math.cos(a) * .24, 0, Math.sin(a) * .24)], .022, .018, 5), 0x6b4a35, { x: X, z: Z }); }); Y.ekle(sil(.075, .1, .72, 14), 0xc39a55, { x: X + .1, y: .82, z: Z, rz: -.95, yumusak: true, oyna: 0 }); Y.ekle(sil(.115, .115, .1, 14), 0x36555a, { x: X + .37, y: 1.01, z: Z, rz: -.95 }); Y.ekle(sil(.05, .05, .14, 10), 0x36555a, { x: X - .2, y: .6, z: Z, rz: -.95 });
      // Kristaller
      var C = new Yapi(); [[1.35, -.75, .55, .1], [1.6, -.5, .36, .35], [1.12, -.98, .4, -.25], [-1.6, .45, .42, -.2], [-1.4, .72, .27, .3]].forEach(function (k, i) { C.ekle(new U.OctahedronGeometry(1, 0), 0x3f9c97, { x: k[0], y: k[2] * .62, z: k[1], sx: k[2] * .32, sz: k[2] * .32, sy: k[2], rz: k[3], ry: i, ust: 0xd6fff0 }); }); g.add(C.mesh(new U.MeshStandardMaterial({ vertexColors: true, roughness: .25, metalness: .1, emissive: 0x1d5b56, emissiveIntensity: .7 })));
      serp(14, 1.1, 2.0, function (x, z) { Y.ekle(TAS, 0x857a68, { x: x, y: yer(x, z, R, sd), z: z, k: ar(.05, .13), ry: r() * 6, sy: .7, ust: 0xd9cdae }); }); cim(Y, R, sd, 0x8b8a4c, 0xe0ce83, 46);
      cam(Y, -1.45, 0, -.7, .8, 0x4a7355, 0xb4b86f); cam(Y, .6, 0, -1.45, .95, 0x4a7355, 0xb4b86f);
      var is = new U.Mesh(sil(.1, .1, .24, 12), isikli(0xffe6a8, 2)); is.position.set(-.35, 2.27, -.55); g.add(is); var gl = parilti(0xffdc8c, 2.4, .7); gl.position.copy(is.position); g.add(gl);
      var hg = new U.CylinderGeometry(.75, .07, 5.2, 24, 1, true); hg.translate(0, 2.6, 0); hg.rotateZ(-Math.PI / 2);
      var hm = new U.ShaderMaterial({ transparent: true, depthWrite: false, side: U.DoubleSide, blending: U.AdditiveBlending, fog: false, vertexShader: 'varying float u;varying vec3 n,e;void main(){u=position.x/5.2;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float u;varying vec3 n,e;void main(){float f=pow(abs(dot(n,e)),1.6);gl_FragColor=vec4(1.,.86,.55,f*pow(1.-u,1.7)*.42);}' });
      var hz = new U.Group(); hz.position.copy(is.position); [0, Math.PI].forEach(function (a) { var m = new U.Mesh(hg, hm); m.rotation.y = a; hz.add(m); }); g.add(hz); canli.push(function (t) { hz.rotation.y = t * .32; });
      return [1.7, 2.2, 1.85];
    },
    kendilik: function (g, Y, R, sd) {
      adaGovde(Y, R, 3.3, sd, [0x7d9a80, 0xa2b48b, 0x776571, 0x3b3f4c]);
      // Göl
      var gx = .12, gz = .42, pts = [], kn = function (a) { return 1.18 * (1 + .1 * Math.sin(a * 2 + 1) + .06 * Math.sin(a * 3)); };
      var sg = new U.CircleGeometry(1, 64), P = sg.attributes.position; for (var i = 1; i < P.count; i++) { var a = Math.atan2(P.getY(i), P.getX(i)), q = kn(a); P.setXY(i, Math.cos(a) * q, Math.sin(a) * q * .78); } sg.rotateX(-Math.PI / 2);
      var sm = new U.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 w,o;void main(){o=position;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
        fragmentShader: 'varying vec3 w,o;uniform float t;void main(){vec3 v=normalize(cameraPosition-w);float k=sin(o.x*9.+t*.7)*.012+sin(o.z*13.-t*.9+o.x*4.)*.012;vec3 n=normalize(vec3(k,1.,k*.8));vec3 r=reflect(-v,n);float f=.25+.75*pow(1.-max(dot(n,v),0.),2.2);vec3 s=mix(vec3(.95,.62,.5),vec3(.1,.33,.42),smoothstep(.0,.62,r.y+k*3.));vec3 d=mix(vec3(.05,.22,.27),vec3(.14,.4,.42),smoothstep(.4,1.1,length(o.xz)));vec3 c=mix(d,s,f);float h=smoothstep(.985,1.,sin(length(o.xz-vec2(.2,.1))*15.-t*1.1))*smoothstep(1.,.1,length(o.xz));c+=h*.09;gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' });
      var su = new U.Mesh(sg, sm); su.position.set(gx, .115, gz); g.add(su); canli.push(function (t) { sm.uniforms.t.value = t; });
      for (i = 0; i < 40; i++) { a = i / 40 * TAU + ar(-.05, .05); q = kn(a) * 1.05; Y.ekle(TAS, 0x7e7f7f, { x: gx + Math.cos(a) * q, y: .08, z: gz + Math.sin(a) * q * .78, k: ar(.08, .15), sy: .62, ry: r() * 6, ust: 0xcfc9bd }); }
      // Ayakta duran ayna
      var ax = -.35, az = -1.12, AY = new Yapi(), oval = new U.TorusGeometry(.62, .07, 10, 48); AY.ekle(oval, 0xb88c4d, { y: 1.12, sy: 1.35, ust: 0xf0cf8c, yumusak: true, oyna: 0 }); AY.ekle(KURE1, 0xf0cf8c, { y: 2.06, k: .1 }); [-1, 1].forEach(function (s) { AY.ekle(dal([V(s * .5, .6, 0), V(s * .62, .25, .02), V(s * .5, -.06, .06)], .06, .05, 7), 0xb88c4d); });
      var ag = new U.Group(), am = AY.mesh(); ag.add(am); var cm = new U.Mesh(new U.CircleGeometry(.62, 48), sm); cm.scale.y = 1.35; cm.position.y = 1.12;
      cm.material = new U.ShaderMaterial({ side: U.DoubleSide, uniforms: { t: sm.uniforms.t }, vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=position.xy;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'varying vec2 u;varying vec3 w;uniform float t;void main(){vec3 v=normalize(cameraPosition-w);float y=u.y+v.y*.5+sin(u.x*5.+t*.4)*.015;vec3 c=mix(vec3(.95,.68,.5),vec3(.22,.5,.55),smoothstep(-.4,.7,y));c=mix(c,vec3(.93,.96,.92),smoothstep(.07,.0,abs(u.x+u.y*.5-.12+v.x*.5))*.35);c*=1.-.3*smoothstep(.4,.62,length(u));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' });
      ag.add(cm); ag.position.set(ax, .05, az); ag.rotation.set(-.06, .2, 0); g.add(ag);
      // Kiraz ağaçları, nilüfer, taş adımlar
      agac(Y, 1.45, 0, -.8, 1.3, 0x5c4142, 0xc4748a, 0xffd9d6); agac(Y, -1.6, 0, -.35, .95, 0x5c4142, 0xc4748a, 0xffd9d6);
      [[.55, .75, .15], [.3, .95, .1], [-.45, .25, .13], [.75, .2, .09]].forEach(function (k, i) { Y.ekle(new U.CircleGeometry(1, 14, .3, 5.7), 0x4e8a62, { x: gx + k[0] - .1, y: .128, z: gz + k[1] - .4, k: k[2], rx: -Math.PI / 2, ry: 0, oyna: .02 }); if (i % 2 === 0) for (var j = 0; j < 7; j++) { var w = j / 7 * TAU; Y.ekle(KURE1, 0xf2a9bb, { x: gx + k[0] - .1 + Math.cos(w) * .04, y: .165, z: gz + k[1] - .4 + Math.sin(w) * .04, sx: .035, sy: .05, sz: .035, ust: 0xfff0ee }); } });
      cim(Y, R, sd, 0x5d8566, 0xbfcd9a, 54, function (x, z) { return Math.hypot(x - gx, (z - gz) / .78) < 1.35; });
      for (i = 0; i < 9; i++) (function (i) { var m = new U.Mesh(new U.CircleGeometry(.035, 5), new U.MeshStandardMaterial({ color: 0xffc9cd, side: U.DoubleSide })), a = r() * TAU, h = r(), x0 = i % 3 ? 1.45 : -1.6, z0 = i % 3 ? -.8 : -.35; g.add(m); canli.push(function (t) { var k = (t * .06 + h) % 1; m.position.set(x0 + Math.cos(a) * .5 - k * .7 * (x0 > 0 ? 1 : -1) + Math.sin(k * 16) * .08, 1.5 - k * 1.35, z0 + Math.sin(a) * .5 + k * .7); m.rotation.set(k * 14, k * 9, 0); m.scale.setScalar(Math.min(1, k * 9, (1 - k) * 9)); }); })(i);
      return [2.15, 2.5, 1.95];
    },
    umut: function (g, Y, R, sd) {
      adaGovde(Y, R, 3.2, sd, [0x6fa25a, 0xa1c46c, 0x7b6350, 0x3a454a]);
      // Yel değirmeni
      var x0 = -.75, z0 = -.75; Y.ekle(sil(.27, .46, 1.35, 9), 0xe7d7b8, { x: x0, y: .62, z: z0, ust: 0xfff6e2 }); Y.ekle(new U.ConeGeometry(.38, .42, 9), 0x8e4636, { x: x0, y: 1.5, z: z0, ust: 0xd1775c }); Y.ekle(KUTU, 0x6b4a35, { x: x0, y: .24, z: z0 + .42, sx: .2, sy: .4, sz: .06, rx: -.13 });
      var D = new Yapi(); D.ekle(sil(.06, .06, .14, 10), 0x6b4a35, { rx: Math.PI / 2 }); for (var i = 0; i < 4; i++) { var a = i / 4 * TAU, c = Math.cos(a), s = Math.sin(a); D.ekle(KUTU, 0x6b4a35, { x: c * .42, y: s * .42, sx: .84, sy: .035, sz: .03, rz: a }); D.ekle(KUTU, 0xfbf0d8, { x: c * .52 - s * .085, y: s * .52 + c * .085, sx: .56, sy: .15, sz: .014, rz: a, oyna: .01 }); for (var j = 0; j < 4; j++) D.ekle(KUTU, 0xb08f68, { x: c * (.28 + j * .16) - s * .085, y: s * (.28 + j * .16) + c * .085, sx: .012, sy: .16, sz: .022, rz: a }); }
      var dm = D.mesh(); dm.position.set(x0, 1.36, z0 + .42); g.add(dm); canli.push(function (t) { dm.rotation.z = -t * .4; });
      // Büyük filiz
      var fx = .55, fz = .35; Y.ekle(KURE, 0x5a4433, { x: fx, y: .0, z: fz, sx: .4, sy: .17, sz: .4, ust: 0x7f6048, egri: top3(4) }); Y.ekle(dal([V(fx, .05, fz), V(fx + .03, .5, fz), V(fx - .04, .92, fz + .02)], .05, .032, 9), 0x5c9a4c, { ust: 0xb8dd79 });
      function yaprak(rz, ry, k) { var gg = new U.PlaneGeometry(1, 1, 12, 6); Y.ekle(gg, 0x4d9a4c, { x: fx - .04, y: .9, z: fz + .02, ry: ry, rz: rz, k: k, ust: 0xc9ea86, oyna: .02, egri: function (v) { var u = v.x + .5, w = v.y * 2 * .3 * Math.sin(Math.PI * Math.pow(u, .75)); v.set(u, .32 * Math.sin(u * 2.4) + Math.abs(w) * .3, w); } }); }
      var tek = ANA.clone(); tek.side = U.DoubleSide; yaprak(.1, .25, .75); yaprak(.18, Math.PI - .15, .62); yaprak(.75, 1.6, .34);
      // Çiçek tarhları
      [[1.25, -.65], [-.2, 1.2], [-1.35, .45], [1.4, .85]].forEach(function (m, q) { for (var i = 0; i < 9; i++) { var x = m[0] + ar(-.34, .34), z = m[1] + ar(-.26, .26), h = ar(.2, .42), rk = [0xf6c14f, 0xfff1d8, 0xf0906e, 0xf3a9b6][(q + (i % 3 === 0)) % 4]; Y.ekle(sil(.011, .014, h, 4), 0x4e8a48, { x: x, y: h / 2, z: z }); Y.ekle(KURE1, 0xd99a35, { x: x, y: h + .012, z: z, k: .03 }); for (var j = 0; j < 6; j++) { var a = j / 6 * TAU; Y.ekle(KURE1, rk, { x: x + Math.cos(a) * .046, y: h, z: z + Math.sin(a) * .046, sx: .034, sy: .013, sz: .034 }); } } });
      agac(Y, 1.0, 0, -1.4, 1.2, 0x5b4334, 0x4b8a4d, 0xcfe08a); agac(Y, -1.75, 0, -.3, .75, 0x5b4334, 0x4b8a4d, 0xcfe08a);
      for (i = 0; i < 9; i++) { a = -.2 + i * .23; Y.ekle(KUTU, 0xe9dcc2, { x: Math.cos(a + .55) * 1.95, y: .17, z: Math.sin(a + .55) * 1.95, sx: .05, sy: .36, sz: .05, ry: -a }); if (i < 8) { var b = a + .115 + .55; Y.ekle(KUTU, 0xe9dcc2, { x: Math.cos(b) * 1.94, y: .24, z: Math.sin(b) * 1.94, sx: .025, sy: .04, sz: .46, ry: -b }); } }
      cim(Y, R, sd, 0x4f8f48, 0xc6df7f, 80);
      // Kelebekler
      var kg = new U.BufferGeometry(); kg.setAttribute('position', new U.Float32BufferAttribute([0, 0, -.05, .09, 0, -.09, .07, 0, .02, 0, 0, .05, .07, 0, .02, .06, 0, .08, 0, 0, -.05, .07, 0, .02, 0, 0, .05], 3)); kg.computeVertexNormals();
      for (i = 0; i < 4; i++) (function (i) { var b = new U.Group(), m = new U.MeshStandardMaterial({ color: [0xffd06b, 0xfff3df, 0xf39a78, 0xbfe3d4][i], side: U.DoubleSide, emissive: 0x553311, emissiveIntensity: .5 }), s = new U.Mesh(kg, m), q = new U.Mesh(kg, m); q.scale.x = -1; b.add(s, q); g.add(b); canli.push(function (t) { var k = t * (.32 + i * .06) + i * 1.7, x = Math.cos(k) * (.75 + i * .15), z = .35 + Math.sin(k * 1.3) * .8; b.position.set(x, .62 + .22 * Math.sin(k * 2.1) + i * .1, z); b.rotation.y = -k + Math.sin(k) * .5; var f = Math.sin(t * 9 + i) * .95; s.rotation.z = f; q.rotation.z = -f; }); })(i);
      g.yon = tek;
      return [1.85, 2.3, 1.9];
    }
  };
  function kivilcim(g, n, rk, x, y, z, a, h) { var p = new Float32Array(n * 3), ge = new U.BufferGeometry(), s = []; for (var i = 0; i < n; i++) s.push([r() * TAU, r(), ar(.12, .24), r()]); ge.setAttribute('position', new U.BufferAttribute(p, 3)); var m = new U.Points(ge, new U.PointsMaterial({ color: rk, size: .07, map: isikDoku, transparent: true, depthWrite: false, blending: U.AdditiveBlending })); m.frustumCulled = false; g.add(m);
    canli.push(function (t) { for (var i = 0; i < n; i++) { var q = s[i], k = (t * q[2] + q[1]) % 1; p[i * 3] = x + Math.cos(q[0] + k * 3) * (a * .4 + k * a * 2 * q[3]); p[i * 3 + 1] = y + k * h * (.5 + q[3] * .5); p[i * 3 + 2] = z + Math.sin(q[0] + k * 3) * (a * .4 + k * a * 2 * q[3]); } ge.attributes.position.needsUpdate = true; }); }

  // Duygu küreleri: içinde Lucide simgesi olan cam bilye
  var kureG = new U.SphereGeometry(.2, 40, 28), KR = { gerilim: 0x4f8fcf, ofke: 0xe0713a, bag: 0x2fae94, kesif: 0xe0a32c, kendilik: 0xdb7ba0, umut: 0x5fa84c };
  function camBilye(rk) { return new U.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { c: { value: renk(rk) }, g: { value: 0 } }, vertexShader: 'varying vec3 n,e;void main(){n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader: 'uniform vec3 c;uniform float g;varying vec3 n,e;void main(){float f=1.-max(dot(n,e),0.);float r=pow(f,2.4);float s=pow(max(dot(n,normalize(vec3(-.5,.75,.55))),0.),46.);float a=pow(max(dot(n,normalize(vec3(.35,-.8,.4))),0.),4.);vec3 k=c*(.5+.32*n.y)+c*r*1.25+vec3(1.)*s*.95+c*a*.4;gl_FragColor=vec4(k*(1.+g*.4),min(1.,.7+r*.4+s));\n#include <colorspace_fragment>\n}' }); }
  function simge(ad) { return doku(128, 128, function () { /* resim sonradan çizilir */ }); }
  function simgeCiz(t, ad) { var s = document.getElementById('i-' + ad); if (!s) return; var im = new Image(); im.onload = function () { var x = t.image.getContext('2d'); x.clearRect(0, 0, 128, 128); x.shadowColor = 'rgba(10,40,45,.45)'; x.shadowBlur = 7; x.drawImage(im, 16, 16, 96, 96); t.needsUpdate = true; dunya.degisti = true; };
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + s.innerHTML + '</svg>'); }

  var YER = [[0, -.55], [1, .75], [2, -.2], [3, .85], [4, -.75], [5, .45]];
  DO.adalar.forEach(function (A, i) {
    var g = new U.Group(), Y = new Yapi(), sd = 11 + i * 7.3, R = 2.15, yuk = kur[A.kume](g, Y, R, sd), m = Y.mesh(A.kume === 'umut' ? g.yon : null); g.add(m); sahne.add(g);
    var a = { kume: A.kume, bilgi: A, grup: g, aci: i / 6 * TAU + .42, taban: YER[i][1], kureler: [], ust: V(), odak: 0 }; adalar.push(a);
    var L = DO.duygular.filter(function (d) { return d.kume === A.kume; }), n = L.length;
    L.forEach(function (d, j) {
      var k = new U.Group(), b = new U.Mesh(kureG, camBilye(KR[A.kume])), t = simge(), s = new U.Sprite(new U.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })), h = parilti(KR[A.kume], 1.0, .26); simgeCiz(t, d.ikon); s.scale.setScalar(.235); b.renderOrder = 5; s.renderOrder = 6; h.renderOrder = 4; k.add(h, b, s); g.add(k);
      var u = n > 1 ? j / (n - 1) - .5 : 0, o = { ad: d.ad, duygu: d, ada: a, grup: k, cam: b, isik: h, simge: s, u: u, faz: i + j * 1.7, sec: 0, yer: V() }; a.kureler.push(o); kureler.push(o);
      canli.push(function (t) { // odakta: karşıdan okunur yay; genelde: adanın üstünde toplu
        var f = a.odak, w = u * (n > 4 ? 2.5 : n > 3 ? 2.2 : 1.7), gx = u * 1.9, gy = yuk[1] + .75 - Math.abs(u) * .9, gz = -.1, fx = Math.sin(w) * 1.95, fy = 1.95 + Math.cos(w) * .8 + (j % 2 ? .0 : .1), fz = .95 + Math.cos(w) * .55;
        k.position.set(gx + (fx - gx) * f, gy + (fy - gy) * f + Math.sin(t * .8 + o.faz) * .06, gz + (fz - gz) * f); var q = (.62 + .38 * f) * (1 + o.sec * .32); k.scale.setScalar(q); b.material.uniforms.g.value = o.sec; h.material.opacity = .16 + .3 * o.sec; });
    });
    canli.push(function (t) { g.position.y = a.taban + Math.sin(t * .35 + i * 1.3) * .09; });
  });

  /* ---------- Taş adımlar ve kâğıt kuşlar ---------- */
  var tasM = new U.InstancedMesh(new Yapi().ekle(TAS, 0x6f7a78, { sy: .5, ust: 0xc2c4b2 }).geo(), ANA, 6 * 7); tasM.castShadow = false; tasM.receiveShadow = true; tasM.frustumCulled = false; sahne.add(tasM);
  var kagM = new U.MeshStandardMaterial({ color: 0xfff6e4, side: U.DoubleSide, roughness: 1, emissive: 0x6b5a44, emissiveIntensity: .35 });
  function uc(p) { var g = new U.BufferGeometry(); g.setAttribute('position', new U.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; }
  var govG = uc([0, 0, .34, .03, .07, -.05, -.03, .07, -.05, 0, 0, .34, 0, -.09, -.02, .03, .07, -.05, 0, 0, .34, -.03, .07, -.05, 0, -.09, -.02, 0, .22, -.42, .03, .07, -.05, 0, -.09, -.02, 0, .22, -.42, 0, -.09, -.02, -.03, .07, -.05, 0, 0, .34, .0, .16, .36, .02, .04, .2, 0, .16, .36, 0, .1, .48, 0, .11, .37]), kanG = uc([0, 0, .13, 0, 0, -.13, .52, .07, -.1, 0, 0, .13, .52, .07, -.1, .3, .05, .09]);
  for (var bi = 0; bi < (hafif ? 5 : 9); bi++) (function (i) { var b = new U.Group(), a = new U.Mesh(kanG, kagM), c = new U.Mesh(kanG, kagM); a.position.y = c.position.y = .06; c.scale.x = -1; b.add(new U.Mesh(govG, kagM), a, c); b.scale.setScalar(ar(.75, 1.15)); sahne.add(b); yakinGizle.push(b); var R = ar(5.4, 9.5), h = ar(3.2, 6.8), v = ar(.07, .11) * (i % 3 ? 1 : -1), f = i / 9 * TAU, w = ar(3.2, 4.4); canli.push(function (t) { var q = f + t * v; b.position.set(Math.cos(q) * R, h + Math.sin(t * .5 + i) * .5, Math.sin(q) * R); b.rotation.set(0, -q + (v > 0 ? 0 : Math.PI), v > 0 ? .22 : -.22, 'YXZ'); var s = Math.sin(t * w + i) * (.45 + .25 * Math.sin(t * .4 + i)); a.rotation.z = s + .12; c.rotation.z = -s - .12; }); })(bi);


  /* ---------- Gök balinası: sırtında küçük bir bahçe taşır ---------- */
  var balina = new U.Group(); sahne.add(balina); balina.aci = 3.05; balina.ty = 3.1; balina.position.set(Math.sin(3.05) * 16.5, 3.1, Math.cos(3.05) * 16.5);
  (function () {
    var N = 30, S = 18, L = 5.4, p = [], ix = [], Y = new Yapi();
    function rk(u) { return (.98 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(u, .56) * .985 + .008)), .78)) * (1 - .15 * u) + .07 * u; }
    for (var i = 0; i <= N; i++) { var u = i / N, R = rk(u), z = L * (.42 - u); for (var j = 0; j < S; j++) { var a = j / S * TAU, c = Math.cos(a), s = Math.sin(a), alt = s < 0 ? .78 + .16 * Math.sin(u * Math.PI) * (u < .5 ? 1.25 : 1) : .74; p.push(c * R * (1 + (u < .3 ? .07 : 0)), s * R * alt + .28 * u * u * u + (s < 0 ? -.05 * Math.sin(u * 9) * (1 - u) : 0), z); } }
    for (i = 0; i < N; i++) for (j = 0; j < S; j++) { var A = i * S + j, B = i * S + (j + 1) % S; ix.push(A, A + S, B, B, A + S, B + S); }
    var g = new U.BufferGeometry(); g.setAttribute('position', new U.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); Y.ekle(g, 0xe6e9df, { ust: 0x2b5872, oyna: .035 });
    // Karın renk sınırı: alt yarı açık, sırt koyu
    for (i = 0; i < Y.p.length; i += 9) { var ny = (Y.n[i + 1] + Y.n[i + 4] + Y.n[i + 7]) / 3, my = (Y.p[i + 1] + Y.p[i + 4] + Y.p[i + 7]) / 3, k = Math.max(0, Math.min(1, .5 + (ny + my * .5 + .18) * 2.6)), q = renk(0xdfe5db).lerp(renk(0x2d5f7c), k).multiplyScalar(1 + (r() - .5) * .07); for (j = 0; j < 3; j++) { Y.c[i + j * 3] = q.r; Y.c[i + j * 3 + 1] = q.g; Y.c[i + j * 3 + 2] = q.b; } }
    function kanat(n, o) { var v = [], f = []; n.forEach(function (k) { v.push(k[0], k[1] + .035, k[2], k[0], k[1] - .035, k[2]); }); for (var i = 1; i < n.length - 1; i++) f.push(0, i * 2, i * 2 + 2, 1, i * 2 + 3, i * 2 + 1); for (i = 0; i < n.length; i++) { var a = i * 2, b = (i + 1) % n.length * 2; f.push(a, a + 1, b, b, a + 1, b + 1); } var g = new U.BufferGeometry(); g.setAttribute('position', new U.Float32BufferAttribute(v, 3)); g.setIndex(f); g.computeVertexNormals(); Y.ekle(g, 0x2b5872, Object.assign({ ust: 0x4c8299, oyna: .04 }, o)); }
    [1, -1].forEach(function (s) { // yüzgeçler ve kuyruk
      kanat([[s * .7, -.3, 1.05], [s * 1.35, -.52, .8], [s * 1.95, -.72, .2], [s * 1.9, -.72, -.05], [s * 1.25, -.55, .1], [s * .72, -.36, .45]]);
      kanat([[0, .3, -2.85], [s * .45, .34, -3.1], [s * 1.08, .42, -3.62], [s * .98, .4, -3.72], [s * .45, .33, -3.55], [0, .3, -3.4]]);
      Y.ekle(KURE1, 0x10222b, { x: s * .8, y: -.1, z: 1.62, k: .062 }); Y.ekle(KURE1, 0xf6efdc, { x: s * .845, y: -.075, z: 1.655, k: .02 });
    });
    kanat([[0, .62, -.95], [0, .92, -1.35], [0, .62, -1.5]], { oyna: 0 });
    var m = Y.mesh(new U.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: U.DoubleSide, emissive: 0x16323f, emissiveIntensity: .55 }), false); balina.add(m);
    // Sırt bahçesi
    var B2 = new Yapi(), by = .6; B2.ekle(new U.SphereGeometry(1, 18, 8, 0, TAU, 0, Math.PI / 2), 0x5f8f52, { y: by, z: .55, sx: .62, sy: .2, sz: .95, ust: 0xa3c86c, egri: function (v) { v.multiplyScalar(1 + .08 * gur(v.x * 4, v.y * 4, v.z * 4)); } });
    agac(B2, -.12, by + .12, .2, .74, 0x5b4334, 0xc06f86, 0xffd6d2); agac(B2, .24, by + .12, .86, .46, 0x5b4334, 0x3f7355, 0xb7cc80); cam(B2, -.26, by + .1, 1.0, .42, 0x2f5c50, 0x7fa574);
    B2.ekle(KUTU, 0xe6d0ad, { x: .16, y: by + .27, z: .42, sx: .22, sy: .2, sz: .24, oyna: 0 }); B2.ekle(new U.ConeGeometry(.21, .18, 4), 0xa34d3c, { x: .16, y: by + .455, z: .42, ry: Math.PI / 4 }); balina.add(B2.mesh(null, false));
    var I = new Yapi(); I.ekle(KUTU, 0xffcf7d, { x: .275, y: by + .28, z: .42, sx: .012, sy: .08, sz: .08, oyna: 0 }); I.ekle(KUTU, 0xffcf7d, { x: .16, y: by + .28, z: .545, sx: .08, sy: .08, sz: .012, oyna: 0 }); balina.add(I.mesh(isikli(0xffcf7d, 1.7), false)); var pl = parilti(0xffb765, .8, .5); pl.position.set(.3, by + .3, .5); balina.add(pl);
    // Yan taraftaki yıldız benekleri
    var np = [], gz = new U.BufferGeometry(); for (i = 0; i < 46; i++) { var u2 = ar(.12, .82), s2 = i % 2 ? 1 : -1, a2 = ar(-.12, .85), R2 = rk(u2) * 1.03; np.push(s2 * Math.cos(a2) * R2, Math.sin(a2) * R2 * .76 + .28 * u2 * u2 * u2, L * (.42 - u2)); } gz.setAttribute('position', new U.Float32BufferAttribute(np, 3));
    balina.add(new U.Points(gz, new U.PointsMaterial({ color: 0xbfe9ff, size: .13, map: isikDoku, transparent: true, depthWrite: false, blending: U.AdditiveBlending })));
    var P = m.geometry.attributes.position, ilk = P.array.slice();
    canli.push(function (t) {
      for (var i = 0; i < P.count; i++) { var x = ilk[i * 3], y = ilk[i * 3 + 1], z = ilk[i * 3 + 2], k = Math.max(0, (.6 - z) / 4.2), w = Math.abs(x) > 1 && z > -.3 ? (Math.abs(x) - .95) * Math.sin(t * .8) * .38 : 0; P.array[i * 3 + 1] = y + Math.sin(t * .95 + z * .55) * .62 * k * k + w; } P.needsUpdate = true;
      var q = 3.05 + t * .028; balina.position.set(Math.sin(q) * 16.5, 3.1 + Math.sin(t * .22) * .8, Math.cos(q) * 16.5); balina.rotation.set(-Math.cos(t * .22) * .06, q + Math.PI / 2, Math.sin(t * .3) * .05, 'YXZ'); balina.aci = q; balina.ty = balina.position.y; });
  })();

  /* ---------- Ay, kayan yıldız ---------- */
  var AY = 3.2;
  (function () {
    var ay = new U.Sprite(new U.SpriteMaterial({ map: doku(512, 512, function (x) { var g = x.createRadialGradient(215, 200, 20, 256, 256, 236); g.addColorStop(0, '#fffaf0'); g.addColorStop(.7, '#f6e6c6'); g.addColorStop(1, '#d9bd96'); x.fillStyle = g; x.beginPath(); x.arc(256, 256, 236, 0, TAU); x.fill(); x.clip(); var k = tohum; for (var i = 0; i < 34; i++) { var a = r() * TAU, q = Math.sqrt(r()) * 225, R = i < 7 ? ar(34, 70) : ar(6, 22); x.fillStyle = 'rgba(150,125,105,' + (i < 7 ? .13 : .2) + ')'; x.beginPath(); x.ellipse(256 + Math.cos(a) * q, 256 + Math.sin(a) * q, R, R * ar(.75, 1), a, 0, TAU); x.fill(); } tohum = k; }), transparent: true, depthWrite: false, fog: false, toneMapped: false }));
    var hale = parilti(0xffdfae, 74, .3), Y = V(Math.sin(AY) * 140, 17, Math.cos(AY) * 140); ay.scale.setScalar(25); ay.renderOrder = -7; hale.renderOrder = -8; ay.position.copy(Y); hale.position.copy(Y); sahne.add(hale, ay);
    var iz = new U.Mesh(new U.PlaneGeometry(1, 1), new U.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: U.DoubleSide, blending: U.AdditiveBlending, uniforms: { o: { value: 0 } }, vertexShader: 'varying vec2 k;void main(){k=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 k;uniform float o;void main(){float a=pow(k.x,3.)*smoothstep(.5,.0,abs(k.y-.5));gl_FragColor=vec4(1.,.95,.84,a*o);}' })); iz.frustumCulled = false; sahne.add(iz);
    var x = V(), y = V(), z = V(), M = new U.Matrix4();
    canli.push(function (t) { var n = Math.floor(t / 7), k = (t % 7) / 1.3; iz.visible = k < 1; if (k >= 1) return; var a = AY + (kar(n, 1, 2) - .5) * 2.4 + (n % 2 ? 0 : 2.6), h = .16 + kar(n, 5, 3) * .2, u = k * .22, b = a - u; z.set(-Math.sin(b), 0, -Math.cos(b)); x.set(-Math.cos(b), -.38, Math.sin(b)).normalize(); y.crossVectors(z, x).normalize(); M.makeBasis(x, y, z); iz.quaternion.setFromRotationMatrix(M); iz.position.set(Math.sin(b) * 135, (h - u * .38) * 135, Math.cos(b) * 135); iz.scale.set(17, .7, 1); iz.material.uniforms.o.value = Math.sin(k * Math.PI) * .95; });
  })();

  /* ---------- Şelaleler: adadan boşluğa dökülüp sise karışır ---------- */
  var suM = new U.ShaderMaterial({ transparent: true, depthWrite: false, side: U.DoubleSide, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 k;void main(){k=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 k;uniform float t;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float s=1.-k.y;float a=n(vec2(k.x*15.,k.y*5.+t*2.3))*.6+n(vec2(k.x*34.,k.y*9.+t*3.4))*.4;float ke=smoothstep(0.,.16,k.x)*smoothstep(1.,.84,k.x);float o=ke*(.5+.6*a)*(1.-smoothstep(.35,1.,s))*smoothstep(0.,.03,s);gl_FragColor=vec4(mix(vec3(.36,.68,.75),vec3(.93,.99,1.),smoothstep(.35,.75,a+s*.2)),o);\n#include <colorspace_fragment>\n}' });
  canli.push(function (t) { suM.uniforms.t.value = t; });
  function selale(g, a, R, en, boy) { var q = new U.PlaneGeometry(en, 1, 6, 26), P = q.attributes.position; for (var i = 0; i < P.count; i++) { var s = .5 - P.getY(i), k = Math.min(1, s * 9); P.setXYZ(i, P.getX(i) * (1 + s * .5), .1 - Math.pow(s, 1.25) * boy, -.28 * (1 - k) + .16 * k + .3 * Math.sqrt(s)); } q.computeVertexNormals(); var m = new U.Mesh(q, suM), b = new U.Group(); b.add(m); b.position.set(Math.sin(a) * R, 0, Math.cos(a) * R); b.rotation.y = a; m.renderOrder = 3; g.add(b); for (i = 0; i < 2; i++) (function (i) { var s = new U.Sprite(new U.SpriteMaterial({ map: bulutDoku, color: 0xd8eef0, transparent: true, opacity: .3, depthWrite: false })); s.position.set((i - .5) * en, -boy * (.72 + i * .12), .45); b.add(s); canli.push(function (t) { s.scale.set(en * (2.6 + .3 * Math.sin(t * .7 + i * 2)), en * 1.5, 1); }); })(i); }
  selale(merkez, .3, 4.42, .8, 6.2); selale(merkez, 3.5, 4.4, .65, 6); adalar.forEach(function (a) { if (a.kume === 'kendilik') selale(a.grup, .12, 2.12, .62, 4.4); if (a.kume === 'umut') selale(a.grup, -.95, 2.1, .42, 4.2); if (a.kume === 'gerilim') selale(a.grup, .75, 2.1, .38, 4); });

  /* ---------- Uzak adacıklar, kâğıt gemiler, dilek fenerleri ---------- */
  (function () {
    var Y = new Yapi(), n = hafif ? 8 : 14, M = new U.Matrix4(), Q = new U.Quaternion(); adaGovde(Y, 1.5, 2.5, 41, [0x5f8a5c, 0x8bb06c, 0x6d5a50, 0x35424a]); cam(Y, -.4, .05, .2, 1.0, 0x2f5c50, 0x7fa574); cam(Y, .5, .05, -.3, .75, 0x2f5c50, 0x7fa574); agac(Y, .35, 0, .55, .8, 0x5b4334, 0x3f7355, 0xb7cc80);
    var I = new U.InstancedMesh(Y.geo(), ANA, n); I.frustumCulled = false; for (var i = 0; i < n; i++) { var a = i / n * TAU + ar(-.2, .2), R = ar(25, 46); M.compose(V(Math.sin(a) * R, ar(-5, 5.5), Math.cos(a) * R), Q.setFromEuler(new U.Euler(0, r() * 6, 0)), V(1, 1, 1).multiplyScalar(ar(.55, 1.5))); I.setMatrixAt(i, M); } sahne.add(I);
    // Kâğıt gemi
    var v = []; function uc(a, b, c) { v.push.apply(v, a.concat(b, c)); } [1, -1].forEach(function (s) { var on = [0, .42, 1], ar2 = [0, .42, -1], yan = [s * .42, .3, 0], k1 = [0, 0, .5], k2 = [0, 0, -.5]; uc(on, yan, k1); uc(yan, k2, k1); uc(yan, ar2, k2); uc([s * .05, .2, .5], [s * .05, .2, -.5], [0, 1.02, 0]); });
    var gg = new U.BufferGeometry(); gg.setAttribute('position', new U.Float32BufferAttribute(v, 3)); gg.computeVertexNormals(); var gm = new U.MeshStandardMaterial({ color: 0xfff6e4, side: U.DoubleSide, roughness: 1, emissive: 0x7a6248, emissiveIntensity: .45 });
    for (i = 0; i < (hafif ? 3 : 5); i++) (function (i) { var b = new U.Group(), l = parilti(0xffb765, 1.5, .55); l.position.set(0, .5, .75); b.add(new U.Mesh(gg, gm), l); b.scale.setScalar(ar(.75, 1.1)); sahne.add(b); yakinGizle.push(b); var R = [7.2, 13.6, 18, 12, 21][i], y = [-2.6, -1.8, -3.4, 5.6, .5][i], v = (i % 2 ? 1 : -1) * .3 / R, f = i * 1.9 + .6; canli.push(function (t) { var q = f + t * v; b.position.set(Math.sin(q) * R, y + Math.sin(t * .6 + i) * .16, Math.cos(q) * R); b.rotation.set(Math.sin(t * .6 + i + 1) * .07, q + (v > 0 ? 1 : -1) * Math.PI / 2, Math.sin(t * .5 + i) * .08, 'YXZ'); }); })(i);
    // Dilek fenerleri
    var N = hafif ? 16 : 30, fg = new Yapi().ekle(new U.CylinderGeometry(.15, .11, .3, 9, 1), 0xff9a4a, { ust: 0xffd28a, oyna: .02 }).geo(), F = new U.InstancedMesh(fg, new U.MeshBasicMaterial({ vertexColors: true, color: renk(0xffffff).multiplyScalar(1.25) }), N), s = [], pp = new Float32Array(N * 3), pg = new U.BufferGeometry(); F.frustumCulled = false; for (i = 0; i < N; i++) s.push([r() * TAU, ar(5.5, 21), r(), ar(.008, .014), ar(.7, 1.3)]); pg.setAttribute('position', new U.BufferAttribute(pp, 3)); var pn = new U.Points(pg, new U.PointsMaterial({ color: 0xff9d4d, size: 1.5, map: isikDoku, transparent: true, opacity: .5, depthWrite: false, blending: U.AdditiveBlending })); pn.frustumCulled = false; sahne.add(F, pn); Q.identity();
    canli.push(function (t) { for (var i = 0; i < N; i++) { var q = s[i], k = (t * q[3] + q[2]) % 1, a = q[0] + t * .012 + Math.sin(t * .2 + i) * .03, z = q[4] * Math.min(1, k * 9, (1 - k) * 9); gecV.set(Math.sin(a) * q[1], -5 + k * 17, Math.cos(a) * q[1]); z *= Math.max(0, Math.min(1, (gecV.distanceTo(kamera.position) - 3.5) / 4)); pp[i * 3] = gecV.x; pp[i * 3 + 1] = gecV.y; pp[i * 3 + 2] = gecV.z; F.setMatrixAt(i, M.compose(gecV, Q, olV.setScalar(z))); } F.instanceMatrix.needsUpdate = true; pg.attributes.position.needsUpdate = true; });
  })();

  /* ---------- Hava paletleri: [karşı ufuk, gün batımı ufku, orta gök, üst gök] ---------- */
  function hv(a, b, c, d, sis, gun, guc, kut) { return { g: [V().fromArray(a), V().fromArray(b), V().fromArray(c), V().fromArray(d)], sis: renk(sis), gun: renk(gun), guc: guc, kut: kut || 0 }; }
  var HAVA = {
    genel: hv([.16, .35, .38], [.78, .44, .27], [.045, .19, .245], [.022, .066, .115], 0x4d7480, 0xffcf9c, 3.1, .25),
    gerilim: hv([.2, .3, .38], [.4, .47, .54], [.075, .135, .2], [.028, .05, .095], 0x55697a, 0xc9d8ea, 2.3),
    ofke: hv([.34, .15, .15], [.95, .36, .15], [.19, .075, .1], [.06, .025, .055], 0x7a4a44, 0xffab70, 3.2),
    bag: hv([.24, .22, .36], [.95, .47, .28], [.115, .13, .26], [.03, .045, .13], 0x5d5f80, 0xffc48f, 2.8),
    kesif: hv([.09, .23, .34], [.2, .33, .44], [.022, .085, .17], [.008, .022, .065], 0x34586c, 0xbcd4f2, 2.2, 1),
    kendilik: hv([.4, .3, .45], [.95, .5, .47], [.22, .165, .31], [.06, .055, .16], 0x7b6a8c, 0xffc9b4, 2.9),
    umut: hv([.19, .39, .36], [.95, .58, .28], [.07, .27, .29], [.028, .125, .19], 0x4f8580, 0xffdca0, 3.4),
    gece: hv([.07, .17, .3], [.24, .26, .42], [.028, .07, .16], [.01, .02, .065], 0x2f4a66, 0xc4d2f4, 2.1, 1.1)
  };

  /* ---------- Yerleşim, kamera, çizim ---------- */
  var halka = 0;
  function yerles(R) { if (R === halka) return; halka = R; var M = new U.Matrix4(), Q = new U.Quaternion(), n = 0;
    adalar.forEach(function (a, i) { a.grup.position.set(Math.sin(a.aci) * R, a.taban, Math.cos(a.aci) * R); a.grup.rotation.y = a.aci; a.taban = YER[i][1] * (R < 9 ? 1.7 : 1.15) - .35;
      for (var k = 0; k < 7; k++) { var u = (k + .7) / 7.4, q = 4.6 + (R - 2.3 - 4.6) * u, w = a.aci + Math.sin(u * Math.PI) * .09 * (i % 2 ? 1 : -1); M.compose(V(Math.sin(w) * q, a.taban * u - .12 + Math.sin(u * Math.PI) * -.32, Math.cos(w) * q), Q.setFromEuler(new U.Euler(0, k * 2.1 + i, 0)), V(1, 1, 1).multiplyScalar(.2 + .07 * Math.sin(k * 5 + i))); tasM.setMatrixAt(n++, M); } });
    tasM.instanceMatrix.needsUpdate = true; cizer.shadowMap.needsUpdate = true; }
  yerles(9.6);
  var gecici = V();
  Object.assign(dunya, {
    sahne: sahne, cizer: cizer, kamera: kamera, adalar: adalar, kureler: kureler, yerles: yerles, U: U,
    boyut: function (w, h, oran) { cizer.setPixelRatio(oran); cizer.setSize(w, h, false); kamera.aspect = w / h; },
    fener: function (n) { dunya.fenerler.forEach(function (f, i) { var v = i < n; if (v && !f.visible) f.b = 0; f.visible = v; }); },
    bak: function (k) { kamera.position.set(k.x + Math.sin(k.yaw) * Math.cos(k.pit) * k.uz, k.y + Math.sin(k.pit) * k.uz, k.z + Math.cos(k.yaw) * Math.cos(k.pit) * k.uz); kamera.lookAt(k.x, k.y, k.z); },
    canlandir: function (t, dt) { for (var i = 0; i < canli.length; i++) canli[i](t, dt); },
    balina: balina, ayYon: AY,
    // Hava: gök, sis ve gün ışığı yavaşça o yerin rengine döner
    hava: function (ad, h) { var p = HAVA[ad] || HAVA.genel, u = gok.material.uniforms; for (var i = 0; i < 4; i++) u['a' + i].value.lerp(p.g[i], h); u.kut.value += (p.kut - u.kut.value) * h; sahne.fog.color.lerp(p.sis, h); gunes.color.lerp(p.gun, h); gunes.intensity += (p.guc - gunes.intensity) * h; },
    // Aynı tuvalin köşesine küçük bir görüntü çizer (oturum manzarası); ardından ana sahne yeniden çizilmelidir
    kose: function (w, h, W, H) { cizer.setViewport(0, 0, w, h); kamera.aspect = w / h; kamera.clearViewOffset(); kamera.updateProjectionMatrix(); kamera.updateMatrixWorld(); gok.position.copy(kamera.position); cizer.render(sahne, kamera); cizer.setViewport(0, 0, W, H); kamera.aspect = W / H; },
    ciz: function () {
      // Balina kameraya yaklaşınca üstünden geçer; yalnız ona bakılan bölümde (izle) alçalır
      balina.iz = (balina.iz || 0) + ((balina.izle ? 1 : 0) - (balina.iz || 0)) * .05;
      var bp = balina.position, bk = Math.max(0, Math.min(1, (15 - Math.hypot(bp.x - kamera.position.x, bp.z - kamera.position.z)) / 6)) * (1 - balina.iz); bk = bk * bk * (3 - 2 * bk);
      if (balina.ty !== undefined) bp.y = balina.ty + Math.max(0, kamera.position.y + 7 - balina.ty) * bk;
      yakinGizle.forEach(function (b) { b.visible = b.position.distanceTo(kamera.position) > 6.5; });  gok.position.copy(kamera.position); cizer.render(sahne, kamera); },
    ekran: function (o, dy, w, h) { o.getWorldPosition(gecici); gecici.y += dy; var u = gecici.distanceTo(kamera.position); gecici.project(kamera); return { x: (gecici.x + 1) / 2 * w, y: (1 - gecici.y) / 2 * h, uz: u, on: gecici.z < 1 }; }
  });
  // Ekler: src/temel/dunya-ek/*.js → DO.dunyaEk.push(function (ek) {...})
  DO.dunyaEk.forEach(function (f) { try { f({ U: U, D: dunya, sahne: sahne, kamera: kamera, hafif: hafif, canli: canli, yakinGizle: yakinGizle, Yapi: Yapi, ANA: ANA, V: V, renk: renk, r: r, ar: ar, gur: gur, parilti: parilti, isikDoku: isikDoku, adaGovde: adaGovde, agac: agac, cam: cam, hava: function () { return gok.material.uniforms.kut.value; } }); } catch (e) { console.error('[dunya-ek]', e); } });
  cizer.shadowMap.needsUpdate = true;
  return dunya;
};
DO.dunyaEk = [];
var dunya = {};
