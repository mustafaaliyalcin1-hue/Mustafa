// Eym Dr. Arena 3D · Harita 1: "Neon Depo" — gece, neon ışıklı depo.
// Renk dili: batı yarısı camgöbeği (oyuncu tarafı), doğu yarısı eflatun (rakip tarafı), orta mor.
// Bütün dokular kodla çizilir (CanvasTexture) ve modül düzeyinde bir kez üretilip önbellekte tutulur.
// Çarpışma: duvarın kendi geometrisi tam BoxGeometry(g, y, d); süslemeler onun çocukları (yalnızca görsel).
(function () {
  'use strict';
  if (typeof THREE === 'undefined') return;
  var EYM = window.EYM || (window.EYM = {});
  if (!EYM.maps) EYM.maps = [];
  var T = THREE;
  var K = null; // önbellek: dokular, malzemeler, ortak geometriler
  var HL = [];  // neon hâle kayıtları (duvarlar/kuleler doldurur, decor tek ağ olarak çizer)

  // ---------- küçük yardımcılar ----------
  function cv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function rng(s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function aniso() { try { return (typeof ren !== 'undefined' && ren && ren.capabilities) ? Math.min(8, ren.capabilities.getMaxAnisotropy()) : 4; } catch (e) { return 4; } }
  function tex(c, rep) { var t = new T.CanvasTexture(c); t.anisotropy = aniso(); if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
  function F(s) { return '700 ' + s + 'px "Barlow Condensed","Arial Narrow",Arial,sans-serif'; }
  // taraf rengi: batı camgöbeği, doğu eflatun, orta mor
  function side(x) { return x < -3 ? 'c' : x > 3 ? 'm' : 'v'; }
  var NEON = { c: 'nc', m: 'nm', v: 'nv' };
  var NCOL = { c: new T.Color(0x2dd4ff), m: new T.Color(0xff3ccf), v: new T.Color(0x9b6bff) };

  // ---------- doku atlası yerleşimi (1024x1024, piksel: x, y, g, y) ----------
  var A = {
    st: [0, 0, 128, 128], sl: [128, 0, 128, 128], sb: [256, 0, 64, 128],
    nc: [320, 0, 48, 128], nm: [368, 0, 48, 128], nv: [416, 0, 48, 128], nw: [464, 0, 48, 128],
    ry: [512, 0, 128, 128], rr: [640, 0, 64, 128], cc: [704, 0, 128, 128],
    lr: [832, 0, 64, 64], lg: [896, 0, 64, 64], la: [960, 0, 64, 64],
    fx: [832, 64, 64, 64], ep: [896, 64, 64, 64], vt: [960, 64, 64, 64],
    hz: [0, 128, 640, 48], dn: [640, 128, 384, 96],
    ct: [0, 176, 512, 212], co: [512, 224, 512, 212], ce: [0, 388, 512, 212],
    cr: [512, 436, 212, 212], cs: [724, 436, 212, 212], cp: [936, 436, 88, 88],
    wn: [0, 600, 512, 128], dr: [512, 648, 256, 232], gt: [768, 648, 256, 256],
    sd: [0, 728, 512, 128], sn: [0, 856, 512, 96], lb: [0, 952, 512, 72],
    dp: [512, 880, 144, 144], ex: [656, 880, 112, 56], ch: [768, 904, 128, 60], chm: [896, 904, 128, 60],
  };
  var UNI = { st: 1, sl: 1, sb: 1, nc: 1, nm: 1, nv: 1, nw: 1, ry: 1, rr: 1, cc: 1, lr: 1, lg: 1, la: 1 };
  // bölge → uv dikdörtgeni [u0,v0,u1,v1]; f: bölgenin bir kısmı (0..1 kesirleri)
  function U(n, f) {
    var a = A[n] || A.st, i = UNI[n] ? 10 : 2, x0 = a[0] + i, y0 = a[1] + i, w = a[2] - 2 * i, h = a[3] - 2 * i;
    if (f) { x0 += w * f[0]; w *= (f[2] - f[0]); y0 += h * (1 - f[3]); h *= (f[3] - f[1]); }
    return [x0 / 1024, 1 - (y0 + h) / 1024, (x0 + w) / 1024, 1 - y0 / 1024];
  }
  function flipU(r) { return [r[2], r[1], r[0], r[3]]; }

  // ---------- doku çizimleri ----------
  function speck(x, a, n, al, sz, r) {
    for (var i = 0; i < n; i++) { x.fillStyle = r() < 0.5 ? 'rgba(0,0,0,' + al + ')' : 'rgba(255,255,255,' + al + ')'; x.fillRect(a[0] + r() * a[2], a[1] + r() * a[3], sz, sz); }
  }
  function hazard(x, X, Y, W, H, sw) {
    x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip();
    x.fillStyle = '#e3b31f'; x.fillRect(X, Y, W, H); x.fillStyle = '#15171d';
    for (var s = -H; s < W + H; s += sw * 2) { x.beginPath(); x.moveTo(X + s, Y + H); x.lineTo(X + s + sw, Y + H); x.lineTo(X + s + sw + H, Y); x.lineTo(X + s + H, Y); x.fill(); }
    x.restore();
  }
  function neonText(x, e, a, txt, size, col, plate) {
    var cx = a[0] + a[2] / 2, cy = a[1] + a[3] / 2 + 2;
    x.fillStyle = plate || '#0b0f19'; x.fillRect(a[0], a[1], a[2], a[3]);
    x.strokeStyle = '#2a3244'; x.lineWidth = 4; x.strokeRect(a[0] + 2, a[1] + 2, a[2] - 4, a[3] - 4);
    x.font = F(size); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 3; x.strokeStyle = '#e6fbff'; x.strokeText(txt, cx, cy);
    e.save(); e.beginPath(); e.rect(a[0], a[1], a[2], a[3]); e.clip();
    e.font = F(size); e.textAlign = 'center'; e.textBaseline = 'middle';
    e.shadowColor = col; e.shadowBlur = 22; e.lineWidth = 7; e.strokeStyle = col; e.strokeText(txt, cx, cy); e.strokeText(txt, cx, cy);
    e.shadowBlur = 0; e.lineWidth = 2.5; e.strokeStyle = '#ffffff'; e.strokeText(txt, cx, cy);
    e.restore();
  }

  function drawAtlas() {
    var c = cv(1024, 1024), x = c.getContext('2d'), ce = cv(1024, 1024), e = ce.getContext('2d'), r = rng(11), i, j, a;
    e.fillStyle = '#000'; e.fillRect(0, 0, 1024, 1024);
    x.fillStyle = '#283042'; x.fillRect(0, 0, 1024, 1024);
    var fill = function (n, col) { var q = A[n]; x.fillStyle = col; x.fillRect(q[0], q[1], q[2], q[3]); };
    var efill = function (n, col) { var q = A[n]; e.fillStyle = col; e.fillRect(q[0], q[1], q[2], q[3]); };
    // düz bölgeler
    fill('st', '#2a3245'); speck(x, A.st, 900, 0.05, 2, r); for (i = 0; i < 40; i++) { x.fillStyle = 'rgba(255,255,255,.03)'; x.fillRect(0, r() * 128, 128, 1); }
    fill('sl', '#6f7a8f'); speck(x, A.sl, 900, 0.06, 2, r);
    fill('sb', '#0c0f16');
    fill('nc', '#c9f6ff'); efill('nc', '#38d8ff');
    fill('nm', '#ffd2f3'); efill('nm', '#ff40d0');
    fill('nv', '#e2d6ff'); efill('nv', '#a07cff');
    fill('nw', '#f2f8ff'); efill('nw', '#dfeeff');
    fill('ry', '#d6a51f'); speck(x, A.ry, 700, 0.07, 2, r);
    fill('rr', '#a3212e'); speck(x, A.rr, 300, 0.06, 2, r);
    fill('cc', '#4a505c'); speck(x, A.cc, 1500, 0.08, 2, r);
    fill('lr', '#ffb3b3'); efill('lr', '#ff2a3a'); fill('lg', '#b9ffd6'); efill('lg', '#2bff8a'); fill('la', '#ffe1a8'); efill('la', '#ffa21f');
    // yangın dolabı, elektrik panosu, menfez
    a = A.fx; fill('fx', '#b0222f'); x.fillStyle = '#e9eef5'; x.fillRect(a[0] + 12, a[1] + 10, 40, 30); x.fillStyle = '#c8202c'; x.fillRect(a[0] + 22, a[1] + 14, 20, 24); x.fillStyle = '#fff'; x.font = F(11); x.textAlign = 'center'; x.fillText('YANGIN', a[0] + 32, a[1] + 54);
    a = A.ep; fill('ep', '#7d8696'); x.strokeStyle = '#4a5160'; x.lineWidth = 2; x.strokeRect(a[0] + 4, a[1] + 4, 56, 56); x.fillStyle = '#e3b31f'; x.beginPath(); x.moveTo(a[0] + 32, a[1] + 14); x.lineTo(a[0] + 48, a[1] + 42); x.lineTo(a[0] + 16, a[1] + 42); x.fill(); x.fillStyle = '#111'; x.fillRect(a[0] + 31, a[1] + 22, 3, 12); x.fillRect(a[0] + 31, a[1] + 36, 3, 3);
    a = A.vt; fill('vt', '#1b212d'); for (i = 0; i < 8; i++) { x.fillStyle = '#3a4456'; x.fillRect(a[0] + 4, a[1] + 5 + i * 7, 56, 3); x.fillStyle = '#07090d'; x.fillRect(a[0] + 4, a[1] + 8 + i * 7, 56, 3); }
    // tehlike şeridi
    a = A.hz; hazard(x, a[0], a[1], a[2], a[3], 22); speck(x, a, 1400, 0.12, 2, r); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(a[0], a[1], a[2], 3); x.fillRect(a[0], a[1] + a[3] - 3, a[2], 3);
    // rampa numaraları 01..04 (ışıklı levha)
    a = A.dn; for (i = 0; i < 4; i++) { var dx = a[0] + i * 96; x.fillStyle = '#e9edf3'; x.fillRect(dx + 4, a[1] + 4, 88, 88); x.fillStyle = '#10141c'; x.font = F(64); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('0' + (i + 1), dx + 48, a[1] + 52); e.fillStyle = '#4c5260'; e.fillRect(dx + 4, a[1] + 4, 88, 88); }
    // konteyner yanları (oluklu)
    function contSide(n, base, lite, dark, code) {
      var q = A[n]; x.fillStyle = base; x.fillRect(q[0], q[1], q[2], q[3]);
      var nr = 26, w = q[2] / nr;
      for (var k = 0; k < nr; k++) { var px = q[0] + k * w; x.fillStyle = lite; x.fillRect(px + w * 0.15, q[1], w * 0.25, q[3]); x.fillStyle = dark; x.fillRect(px + w * 0.62, q[1], w * 0.22, q[3]); }
      x.fillStyle = dark; x.fillRect(q[0], q[1], q[2], 12); x.fillRect(q[0], q[1] + q[3] - 14, q[2], 14); x.fillRect(q[0], q[1], 10, q[3]); x.fillRect(q[0] + q[2] - 10, q[1], 10, q[3]);
      x.fillStyle = 'rgba(235,240,245,.75)'; x.font = F(20); x.textAlign = 'left'; x.textBaseline = 'top'; x.fillText(code, q[0] + 26, q[1] + 22); x.font = F(13); x.fillText('22G1  MAX 30.480 KG', q[0] + 26, q[1] + 44);
      for (var s = 0; s < 40; s++) { x.fillStyle = 'rgba(20,12,8,' + (0.05 + r() * 0.1) + ')'; x.fillRect(q[0] + r() * q[2], q[1] + 12, 2 + r() * 4, 20 + r() * 90); }
      speck(x, q, 1600, 0.07, 2, r);
    }
    contSide('ct', '#2b6c78', '#3b8796', '#1b4952', 'NDXU 470217 3');
    contSide('co', '#9a4b2c', '#b5603b', '#673018', 'KRMU 308154 6');
    // konteyner uçları: sol yarı turkuaz, sağ yarı turuncu (kapılar)
    function ends(X, base, lite, dark) {
      var q = A.ce, w = q[2] / 2; x.fillStyle = base; x.fillRect(X, q[1], w, q[3]);
      for (var k = 0; k < 6; k++) { x.fillStyle = lite; x.fillRect(X + 12, q[1] + 24 + k * 30, w - 24, 6); }
      x.fillStyle = dark; x.fillRect(X, q[1], 14, q[3]); x.fillRect(X + w - 14, q[1], 14, q[3]); x.fillRect(X, q[1], w, 16); x.fillRect(X, q[1] + q[3] - 18, w, 18); x.fillRect(X + w / 2 - 2, q[1] + 16, 4, q[3] - 34);
      [0.22, 0.4, 0.6, 0.78].forEach(function (f) { var bx = X + w * f; x.fillStyle = '#b9c2cc'; x.fillRect(bx - 2, q[1] + 18, 4, q[3] - 38); x.fillStyle = '#d8dee5'; x.fillRect(bx - 6, q[1] + q[3] * 0.55, 12, 18); });
      speck(x, [X, q[1], w, q[3]], 700, 0.07, 2, r);
    }
    ends(A.ce[0], '#2b6c78', '#347f8d', '#1b4952'); ends(A.ce[0] + 256, '#9a4b2c', '#ab5734', '#673018');
    a = A.cr; x.fillStyle = '#80422a'; x.fillRect(a[0], a[1], a[2], a[3] / 2); x.fillStyle = '#285f6a'; x.fillRect(a[0], a[1] + a[3] / 2, a[2], a[3] / 2);
    for (i = 0; i < 14; i++) { x.fillStyle = 'rgba(255,255,255,.06)'; x.fillRect(a[0], a[1] + i * 15, a[2], 4); }
    x.fillStyle = '#15181f'; x.fillRect(a[0], a[1] + a[3] / 2 - 3, a[2], 6); speck(x, a, 600, 0.08, 2, r);
    // sandık yüzü: üst üste iki sandık
    a = A.cs; for (i = 0; i < 2; i++) {
      var sy = a[1] + i * a[3] / 2, sh = a[3] / 2; x.fillStyle = i ? '#46546a' : '#3e4b5f'; x.fillRect(a[0], sy, a[2], sh);
      for (j = 1; j < 6; j++) { x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(a[0] + j * a[2] / 6, sy, 2, sh); }
      x.strokeStyle = '#7d899b'; x.lineWidth = 10; x.strokeRect(a[0] + 5, sy + 5, a[2] - 10, sh - 10);
      x.strokeStyle = '#5d6879'; x.lineWidth = 6; x.beginPath(); x.moveTo(a[0] + 10, sy + 10); x.lineTo(a[0] + a[2] - 10, sy + sh - 10); x.stroke();
      x.fillStyle = 'rgba(230,236,244,.8)'; x.font = F(26); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(i ? 'D7-B' : 'D7-A', a[0] + a[2] * 0.3, sy + sh * 0.5);
      x.fillStyle = '#e3b31f'; x.fillRect(a[0] + a[2] * 0.62, sy + sh * 0.32, 34, 34); x.fillStyle = '#15171d'; x.font = F(26); x.fillText('!', a[0] + a[2] * 0.62 + 17, sy + sh * 0.32 + 19);
    }
    speck(x, a, 900, 0.07, 2, r);
    a = A.cp; x.fillStyle = '#2b3542'; x.fillRect(a[0], a[1], a[2], a[3]); x.strokeStyle = '#7d899b'; x.lineWidth = 6; x.strokeRect(a[0] + 3, a[1] + 3, a[2] - 6, a[3] - 6);
    // pencere bandı: çerçeve + cam (cam ardında uzak şehir ışıkları)
    a = A.wn; x.fillStyle = '#1a2130'; x.fillRect(a[0], a[1], a[2], a[3]);
    for (i = 0; i < 4; i++) for (j = 0; j < 2; j++) {
      var gx = a[0] + 8 + i * 126, gy = a[1] + 8 + j * 58, gw = 118, gh2 = 52;
      var gr = x.createLinearGradient(0, gy, 0, gy + gh2); gr.addColorStop(0, '#0c1428'); gr.addColorStop(1, '#1b2647'); x.fillStyle = gr; x.fillRect(gx, gy, gw, gh2);
      x.fillStyle = 'rgba(160,200,255,.08)'; x.beginPath(); x.moveTo(gx + 20, gy); x.lineTo(gx + 44, gy); x.lineTo(gx + 14, gy + gh2); x.lineTo(gx - 10 < gx ? gx : gx, gy + gh2); x.fill();
      e.fillStyle = '#0a1530'; e.fillRect(gx, gy, gw, gh2);
      if (j === 1) for (var w2 = 0; w2 < 26; w2++) { var lx = gx + r() * gw, ly = gy + 18 + r() * (gh2 - 20); e.fillStyle = r() < 0.6 ? 'rgba(255,200,120,.75)' : 'rgba(140,210,255,.8)'; e.fillRect(lx, ly, 2, 2); }
    }
    // kepenk kapı
    a = A.dr; x.fillStyle = '#58667e'; x.fillRect(a[0], a[1], a[2], a[3]);
    for (i = 0; i < a[3]; i += 11) { x.fillStyle = 'rgba(255,255,255,.10)'; x.fillRect(a[0], a[1] + i, a[2], 3); x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(a[0], a[1] + i + 8, a[2], 3); }
    x.fillStyle = '#222833'; x.fillRect(a[0], a[1] + a[3] - 14, a[2], 14); x.fillStyle = '#1b2230'; x.fillRect(a[0] + 30, a[1] + a[3] * 0.45, a[2] - 60, 14);
    var dg = x.createLinearGradient(0, a[1] + a[3] * 0.6, 0, a[1] + a[3]); dg.addColorStop(0, 'rgba(0,0,0,0)'); dg.addColorStop(1, 'rgba(0,0,0,.35)'); x.fillStyle = dg; x.fillRect(a[0], a[1], a[2], a[3]); speck(x, a, 900, 0.06, 2, r);
    // ızgara
    a = A.gt; x.fillStyle = '#05070b'; x.fillRect(a[0], a[1], a[2], a[3]);
    for (i = 0; i < a[2]; i += 7) { x.fillStyle = '#3d475a'; x.fillRect(a[0] + i, a[1], 2, a[3]); x.fillStyle = '#6a7489'; x.fillRect(a[0] + i, a[1], 1, a[3]); }
    for (i = 0; i < a[3]; i += 28) { x.fillStyle = '#333c4d'; x.fillRect(a[0], a[1] + i, a[2], 3); }
    x.strokeStyle = '#4b5568'; x.lineWidth = 6; x.strokeRect(a[0] + 3, a[1] + 3, a[2] - 6, a[3] - 6);
    // tabelalar
    neonText(x, e, A.sd, 'DEPO 7', 104, '#ff40d0');
    neonText(x, e, A.sn, 'NEON DEPO', 80, '#38d8ff');
    a = A.lb; ['A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'K1', 'K2'].forEach(function (t, k) { var px = a[0] + k * 64; x.fillStyle = '#e1b322'; x.fillRect(px + 3, a[1] + 3, 58, a[3] - 6); x.fillStyle = '#14161c'; x.font = F(40); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, px + 32, a[1] + a[3] / 2 + 2); });
    a = A.ex; x.fillStyle = '#0f7a3c'; x.fillRect(a[0], a[1], a[2], a[3]); x.fillStyle = '#fff'; x.font = F(34); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ÇIKIŞ →', a[0] + a[2] / 2, a[1] + a[3] / 2 + 2);
    e.fillStyle = '#1fbf62'; e.fillRect(a[0], a[1], a[2], a[3]); e.fillStyle = '#e8fff0'; e.font = F(34); e.textAlign = 'center'; e.textBaseline = 'middle'; e.fillText('ÇIKIŞ →', a[0] + a[2] / 2, a[1] + a[3] / 2 + 2);
    [['ch', '#38d8ff'], ['chm', '#ff40d0']].forEach(function (p) {
      var q = A[p[0]]; x.fillStyle = '#0b0f19'; x.fillRect(q[0], q[1], q[2], q[3]);
      for (var k = 0; k < 3; k++) { var ox = q[0] + 18 + k * 34; [x, e].forEach(function (g) { g.lineWidth = 9; g.strokeStyle = g === x ? '#dff6ff' : p[1]; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(ox, q[1] + 12); g.lineTo(ox + 22, q[1] + 30); g.lineTo(ox, q[1] + 48); g.stroke(); }); }
    });
    // baklava desenli sac
    a = A.dp; x.fillStyle = '#5a6375'; x.fillRect(a[0], a[1], a[2], a[3]);
    for (i = 0; i < 12; i++) for (j = 0; j < 12; j++) { x.save(); x.translate(a[0] + 6 + i * 12, a[1] + 6 + j * 12); x.rotate((i + j) % 2 ? 0.7 : -0.7); x.fillStyle = '#8d97aa'; x.fillRect(-4, -1, 8, 2); x.fillStyle = '#3c4352'; x.fillRect(-4, 1, 8, 1); x.restore(); }
    speck(x, a, 500, 0.07, 2, r);
    return { map: tex(c), em: tex(ce) };
  }

  // bölme duvarı dokusu: 2 m x 4 m (512x1024) — oluklu sac, beton süpürgelik, tehlike bandı
  function drawPart() {
    var W = 512, H = 1024, c = cv(W, H), x = c.getContext('2d'), r = rng(5), pm = H / 4, i;
    var Y = function (m) { return H - m * pm; }; // metre (alttan) → piksel
    x.fillStyle = '#22304a'; x.fillRect(0, 0, W, H);
    for (i = 0; i < 8; i++) { var px = i * 64; x.fillStyle = '#31446a'; x.fillRect(px + 6, 0, 10, H); x.fillStyle = '#2a3b5c'; x.fillRect(px + 16, 0, 14, H); x.fillStyle = '#151e31'; x.fillRect(px + 40, 0, 9, H); }
    x.fillStyle = '#0d1320'; x.fillRect(0, 0, 4, H); x.fillStyle = '#3a4c70'; x.fillRect(4, 0, 2, H);
    for (i = 0; i < 14; i++) { x.fillStyle = '#7e8aa0'; x.beginPath(); x.arc(14, Y(0.6 + i * 0.25), 3, 0, 7); x.fill(); x.fillStyle = 'rgba(90,40,20,.18)'; x.fillRect(12, Y(0.6 + i * 0.25), 4, 30 + r() * 60); }
    x.fillStyle = '#121a2a'; x.fillRect(0, Y(2.02), W, 8); x.fillStyle = '#3d5078'; x.fillRect(0, Y(2.02) + 8, W, 2);
    // kir: alttan yukarı
    var g = x.createLinearGradient(0, Y(1.4), 0, Y(0.5)); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(5,6,10,.45)'); x.fillStyle = g; x.fillRect(0, Y(1.4), W, Y(0.5) - Y(1.4));
    for (i = 0; i < 60; i++) { x.fillStyle = 'rgba(0,0,0,' + (0.04 + r() * 0.08) + ')'; x.fillRect(r() * W, Y(3.2) + r() * pm * 2, 2 + r() * 3, 30 + r() * 120); }
    // beton süpürgelik + tehlike şeridi
    x.fillStyle = '#41475a'; x.fillRect(0, Y(0.5), W, 0.5 * pm); speck(x, [0, Y(0.5), W, 0.5 * pm], 2500, 0.1, 2, r);
    x.fillStyle = '#5a6176'; x.fillRect(0, Y(0.5), W, 5); x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(0, Y(0.5) + 5, W, 4);
    hazard(x, 0, Y(0.4), W, 0.26 * pm, 34); speck(x, [0, Y(0.4), W, 0.26 * pm], 1800, 0.15, 3, r);
    speck(x, [0, 0, W, H], 9000, 0.035, 2, r);
    return tex(c, true);
  }
  // dış duvar dokusu: 4 m x 8 m (512x1024) — beton alt panel + dikey oluklu kaplama
  function drawOuter() {
    var W = 512, H = 1024, c = cv(W, H), x = c.getContext('2d'), r = rng(9), pm = H / 8, i;
    var Y = function (m) { return H - m * pm; };
    x.fillStyle = '#2c3954'; x.fillRect(0, 0, W, H);
    for (i = 0; i < 20; i++) { var px = i * 25.6; x.fillStyle = '#3a4a6c'; x.fillRect(px + 3, 0, 6, H); x.fillStyle = '#1a2338'; x.fillRect(px + 17, 0, 5, H); }
    x.fillStyle = '#10172a'; x.fillRect(0, 0, 3, H); x.fillRect(0, Y(4.05), W, 4);
    for (i = 0; i < 90; i++) { x.fillStyle = 'rgba(0,0,0,' + (0.04 + r() * 0.08) + ')'; x.fillRect(r() * W, r() * Y(1.3), 2 + r() * 3, 40 + r() * 160); }
    var g = x.createLinearGradient(0, Y(2.4), 0, Y(1.2)); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.4)'); x.fillStyle = g; x.fillRect(0, Y(2.4), W, 1.2 * pm);
    x.fillStyle = '#474d5c'; x.fillRect(0, Y(1.2), W, 1.2 * pm); speck(x, [0, Y(1.2), W, 1.2 * pm], 3500, 0.1, 2, r);
    for (i = 0; i < 4; i++) { x.fillStyle = '#2b2f38'; x.beginPath(); x.arc(64 + i * 128, Y(0.8), 4, 0, 7); x.fill(); }
    x.fillStyle = '#5d6475'; x.fillRect(0, Y(1.2), W, 4);
    x.fillStyle = '#d8a920'; x.fillRect(0, Y(0.32), W, 0.12 * pm);
    speck(x, [0, 0, W, H], 9000, 0.035, 2, r);
    return tex(c, true);
  }
  // zemin ayrıntısı: 3 m'lik beton/epoksi plaka (gri 128 = nötr)
  function drawDetail() {
    var W = 512, c = cv(W, W), x = c.getContext('2d'), r = rng(21), i;
    x.fillStyle = '#808080'; x.fillRect(0, 0, W, W);
    for (i = 0; i < 160; i++) { var gx = r() * W, gy = r() * W, rr = 20 + r() * 90, g = x.createRadialGradient(gx, gy, 0, gx, gy, rr), v = r() < 0.5 ? '0,0,0' : '255,255,255'; g.addColorStop(0, 'rgba(' + v + ',.06)'); g.addColorStop(1, 'rgba(' + v + ',0)'); x.fillStyle = g; x.fillRect(gx - rr, gy - rr, rr * 2, rr * 2); }
    speck(x, [0, 0, W, W], 14000, 0.07, 1.5, r);
    for (i = 0; i < 26; i++) { x.strokeStyle = 'rgba(255,255,255,' + (0.05 + r() * 0.07) + ')'; x.lineWidth = 1; x.beginPath(); var sx = r() * W, sy = r() * W; x.moveTo(sx, sy); x.lineTo(sx + (r() - 0.5) * 120, sy + (r() - 0.5) * 40); x.stroke(); }
    x.fillStyle = '#3a3a3a'; x.fillRect(0, 0, W, 3); x.fillRect(0, 0, 3, W); x.fillStyle = '#9a9a9a'; x.fillRect(0, 3, W, 1); x.fillRect(3, 0, 1, W);
    return tex(c, true);
  }
  // zemin yerleşimi (renk) + ışıma (emissive): dünya koordinatıyla çizilir
  function drawFloor(m) {
    var S = 1024, c = cv(S, S), x = c.getContext('2d'), ce = cv(512, 512), e = ce.getContext('2d'), r = rng(31), i;
    var tr = function (g, s) { g.setTransform(s / 81, 0, 0, s / 61, s * 40.5 / 81, s * 30.5 / 61); };
    tr(x, S); x.fillStyle = '#2b3346'; x.fillRect(-41, -31, 82, 62);
    x.fillStyle = 'rgba(40,110,140,.10)'; x.fillRect(-41, -11.5, 82, 23);
    for (i = 0; i < 260; i++) { var gx = (r() - 0.5) * 81, gz = (r() - 0.5) * 61, rr = 1 + r() * 6, g = x.createRadialGradient(gx, gz, 0, gx, gz, rr), v = r() < 0.55 ? '0,0,0' : '200,220,255'; g.addColorStop(0, 'rgba(' + v + ',.07)'); g.addColorStop(1, 'rgba(' + v + ',0)'); x.fillStyle = g; x.fillRect(gx - rr, gz - rr, rr * 2, rr * 2); }
    // duvar diplerinde ortam kapanması (yumuşak gölge)
    var walls = [[0, -30.5, 81, 1], [0, 30.5, 81, 1], [-40.5, 0, 1, 61], [40.5, 0, 1, 61]].concat(m.w || []);
    x.save(); x.shadowColor = 'rgba(0,0,0,.75)'; x.shadowBlur = 16; x.fillStyle = 'rgba(0,0,0,.6)';
    walls.forEach(function (w) { x.fillRect(w[0] - w[2] / 2, w[1] - w[3] / 2, w[2], w[3]); });
    x.shadowBlur = 40; x.shadowColor = 'rgba(0,0,0,.45)'; (m.tw || []).forEach(function (t) { x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(t[0] - 3.5, t[1] - 3.5, 7, 7); });
    x.restore();
    // ışıma: neon duvar dipleri, çevre şeridi, lamba havuzları
    tr(e, 512); e.fillStyle = '#000'; e.fillRect(-41, -31, 82, 62);
    var rgba = function (k, a) { var C = NCOL[k]; return 'rgba(' + (C.r * 255 | 0) + ',' + (C.g * 255 | 0) + ',' + (C.b * 255 | 0) + ',' + a + ')'; };
    e.save(); e.shadowBlur = 14;
    (m.w || []).forEach(function (w) { var k = side(w[0]); e.shadowColor = rgba(k, 0.32); e.fillStyle = rgba(k, 0.18); e.fillRect(w[0] - w[2] / 2, w[1] - w[3] / 2, w[2], w[3]); });
    e.restore();
    var lg = e.createLinearGradient(-40, 0, 40, 0); lg.addColorStop(0, rgba('c', 1)); lg.addColorStop(0.45, rgba('c', 1)); lg.addColorStop(0.5, rgba('v', 1)); lg.addColorStop(0.55, rgba('m', 1)); lg.addColorStop(1, rgba('m', 1));
    [[2.4, 0.05], [1.2, 0.1], [0.5, 0.16]].forEach(function (p) { e.globalAlpha = p[1]; e.strokeStyle = lg; e.lineWidth = p[0]; e.strokeRect(-38.8, -28.8, 77.6, 57.6); });
    e.globalAlpha = 1;
    LAMPS.forEach(function (p) { var g = e.createRadialGradient(p[0], p[1], 0, p[0], p[1], 5); g.addColorStop(0, 'rgba(150,185,255,.16)'); g.addColorStop(1, 'rgba(150,185,255,0)'); e.fillStyle = g; e.fillRect(p[0] - 5, p[1] - 5, 10, 10); });
    return { map: tex(c), em: tex(ce) };
  }
  var LAMPS = [];
  [-24.3, -8.1, 8.1, 24.3].forEach(function (lx) { [-18, 0, 18].forEach(function (lz) { LAMPS.push([lx, lz]); }); });

  // yer işaretleri (çıkartma) dokusu 1024x512 + ışıma
  var D = {
    yl: [0, 0, 256, 32], wl: [0, 32, 256, 32], lc: [256, 0, 128, 32], lm: [384, 0, 128, 32], lv: [256, 32, 128, 32],
    hz: [0, 64, 512, 64], ar: [512, 0, 128, 128], A: [768, 0, 128, 128], B: [896, 0, 128, 128],
    n1: [0, 128, 128, 128], n2: [128, 128, 128, 128], n3: [256, 128, 128, 128], n4: [384, 128, 128, 128],
    em: [512, 128, 256, 256], kc: [768, 128, 256, 256], tm: [0, 256, 512, 128], ys: [0, 384, 512, 128],
  };
  function DU(n) { var a = D[n], i = 3; return [(a[0] + i) / 1024, 1 - (a[1] + a[3] - i) / 512, (a[0] + a[2] - i) / 1024, 1 - (a[1] + i) / 512]; }
  function drawDecal() {
    var c = cv(1024, 512), x = c.getContext('2d'), ce = cv(1024, 512), e = ce.getContext('2d'), r = rng(41);
    e.fillStyle = '#000'; e.fillRect(0, 0, 1024, 512);
    var worn = function (a, n) { x.save(); x.globalCompositeOperation = 'destination-out'; for (var i = 0; i < n; i++) { x.fillStyle = 'rgba(0,0,0,' + (0.2 + r() * 0.6) + ')'; x.fillRect(a[0] + r() * a[2], a[1] + r() * a[3], 1 + r() * 4, 1 + r() * 3); } x.restore(); };
    var paint = function (n, col, wear) { var a = D[n]; x.fillStyle = col; x.fillRect(a[0], a[1], a[2], a[3]); worn(a, wear); };
    paint('yl', '#e0b524', 500); paint('wl', '#e4e9f0', 500);
    [['lc', '#38d8ff'], ['lm', '#ff40d0'], ['lv', '#a07cff']].forEach(function (p) { var a = D[p[0]]; x.fillStyle = '#e8fbff'; x.fillRect(a[0], a[1], a[2], a[3]); e.fillStyle = p[1]; e.fillRect(a[0], a[1], a[2], a[3]); e.fillStyle = '#ffffff'; e.fillRect(a[0], a[1] + 12, a[2], 8); });
    var a = D.hz; hazard(x, a[0], a[1], a[2], a[3], 26); worn(a, 900);
    var glyph = function (n, t, s, col) { var q = D[n]; x.fillStyle = col; x.font = F(s); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, q[0] + q[2] / 2, q[1] + q[3] / 2 + 4); worn(q, 400); };
    glyph('A', 'A', 128, '#e4e9f0'); glyph('B', 'B', 128, '#e4e9f0');
    glyph('n1', '01', 104, '#e4e9f0'); glyph('n2', '02', 104, '#e4e9f0'); glyph('n3', '03', 104, '#e4e9f0'); glyph('n4', '04', 104, '#e4e9f0');
    a = D.ar; x.fillStyle = '#e4e9f0'; x.beginPath(); x.moveTo(a[0] + 64, a[1] + 6); x.lineTo(a[0] + 112, a[1] + 58); x.lineTo(a[0] + 80, a[1] + 58); x.lineTo(a[0] + 80, a[1] + 122); x.lineTo(a[0] + 48, a[1] + 122); x.lineTo(a[0] + 48, a[1] + 58); x.lineTo(a[0] + 16, a[1] + 58); x.fill(); worn(a, 300);
    a = D.em; var cx = a[0] + 128, cy = a[1] + 128;
    var hex = function (g, R0, w) { g.lineWidth = w; g.beginPath(); for (var k = 0; k <= 6; k++) { var an = Math.PI / 6 + k * Math.PI / 3; g[k ? 'lineTo' : 'moveTo'](cx + Math.cos(an) * R0, cy + Math.sin(an) * R0); } g.stroke(); };
    x.strokeStyle = '#e0b524'; hex(x, 118, 8); x.strokeStyle = '#e8fbff'; hex(x, 96, 5);
    e.strokeStyle = '#7a6cff'; e.shadowColor = '#7a6cff'; e.shadowBlur = 10; hex(e, 96, 5); e.shadowBlur = 0;
    x.fillStyle = '#e4e9f0'; x.font = F(170); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('7', cx, cy + 8); worn(a, 900);
    a = D.kc; x.strokeStyle = '#e0b524'; x.lineWidth = 12; x.strokeRect(a[0] + 8, a[1] + 8, a[2] - 16, a[3] - 16);
    x.save(); x.beginPath(); x.rect(a[0] + 14, a[1] + 14, a[2] - 28, a[3] - 28); x.clip(); x.lineWidth = 7; for (var s = -256; s < 512; s += 34) { x.beginPath(); x.moveTo(a[0] + s, a[1] + 256); x.lineTo(a[0] + s + 256, a[1]); x.stroke(); } x.restore(); worn(a, 1500);
    a = D.tm; for (var k = 0; k < 7; k++) { x.strokeStyle = 'rgba(6,7,10,' + (0.14 + r() * 0.16) + ')'; x.lineWidth = 6 + r() * 5; x.beginPath(); var yy = a[1] + 20 + r() * 88; x.moveTo(a[0], yy); x.bezierCurveTo(a[0] + 170, yy + (r() - 0.5) * 80, a[0] + 340, yy + (r() - 0.5) * 80, a[0] + 512, yy + (r() - 0.5) * 40); x.stroke(); }
    a = D.ys; x.fillStyle = '#e4e9f0'; x.font = F(118); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('YAVAŞ', a[0] + 256, a[1] + 68); worn(a, 1400);
    return { map: tex(c), em: tex(ce) };
  }

  // gökyüzü kubbesi ve şehir silueti
  function drawSky() {
    var c = cv(512, 256), x = c.getContext('2d'), r = rng(3), g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#03050b'); g.addColorStop(0.3, '#070b1a'); g.addColorStop(0.44, '#121633'); g.addColorStop(0.5, '#2a1d44'); g.addColorStop(0.53, '#141427'); g.addColorStop(1, '#07080f');
    x.fillStyle = g; x.fillRect(0, 0, 512, 256);
    for (var i = 0; i < 260; i++) { var y = r() * 105; x.fillStyle = 'rgba(220,230,255,' + (0.2 + r() * 0.6) * (1 - y / 120) + ')'; x.fillRect(r() * 512, y, r() < 0.1 ? 2 : 1, 1); }
    return tex(c);
  }
  function drawSkyline() {
    var W = 1024, H = 256, c = cv(W, H), x = c.getContext('2d'), r = rng(77);
    var bld = function (px, bw, bh, col, win, ant) {
      [px, px - W, px + W].forEach(function (ox) {
        if (ox > W || ox + bw < 0) return;
        x.fillStyle = col; x.fillRect(ox, H - bh, bw, bh);
        if (ant) { x.fillRect(ox + bw * 0.5, H - bh - 18, 2, 18); x.fillStyle = '#ff3344'; x.fillRect(ox + bw * 0.5 - 1, H - bh - 19, 4, 3); }
      });
      var rr = rng((px * 131 + bh * 7) | 0);
      for (var wy = H - bh + 6; wy < H - 4; wy += 7) for (var wx = 3; wx < bw - 4; wx += 5) {
        if (rr() < win) { var k = rr(); x.fillStyle = k < 0.55 ? 'rgba(255,196,120,' + (0.45 + rr() * 0.5) + ')' : k < 0.85 ? 'rgba(150,210,255,' + (0.4 + rr() * 0.5) + ')' : 'rgba(255,255,255,.8)'; [px, px - W, px + W].forEach(function (ox) { x.fillRect(ox + wx, wy, 2, 3); }); }
      }
      if (rr() < 0.22) { var nc = rr() < 0.5 ? '#ff40d0' : '#38d8ff', sy = H - bh + 10 + rr() * 30; [px, px - W, px + W].forEach(function (ox) { x.fillStyle = nc; x.fillRect(ox + 4, sy, bw - 8, 4); }); }
    };
    var px = 0; while (px < W) { var bw = 26 + r() * 50; bld(px, bw, 140 + r() * 112, '#121731', 0.05, r() < 0.3); px += bw + r() * 4; }
    px = 0; while (px < W) { bw = 18 + r() * 44; bld(px, bw, 80 + r() * 130, '#0a0d1b', 0.13, r() < 0.15); px += bw + 2 + r() * 10; }
    x.fillStyle = '#070912'; x.fillRect(0, H - 30, W, 30);
    var t = tex(c, true); t.repeat.set(3, 1); return t;
  }
  function drawHalo() {
    var c = cv(256, 128), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = '#000'; x.fillRect(0, 0, 256, 128); x.fillStyle = g; x.fillRect(4, 0, 120, 128);
    var rg = x.createRadialGradient(192, 64, 0, 192, 64, 60); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = rg; x.fillRect(128, 0, 128, 128);
    return tex(c);
  }

  // ---------- önbellek ----------
  function kit() {
    if (K) return K;
    var at = drawAtlas(), S = function (o) { return new T.MeshStandardMaterial(o); };
    K = {
      atlas: at,
      mA: S({ map: at.map, emissiveMap: at.em, emissive: 0xffffff, roughness: 0.55, metalness: 0.25 }),
      mPart: S({ map: drawPart(), roughness: 0.6, metalness: 0.2 }),
      mOut: S({ map: drawOuter(), roughness: 0.75, metalness: 0.15 }),
      inv: new T.MeshBasicMaterial({ visible: false }),
      box: new T.BoxGeometry(1, 1, 1), pl: new T.PlaneGeometry(1, 1),
      cyl: new T.CylinderGeometry(1, 1, 1, 10, 1, true), cylC: new T.CylinderGeometry(1, 1, 1, 14),
      uT: { value: 0 },
    };
    return K;
  }

  // ---------- geometri birleştirici (az çizim çağrısı için) ----------
  var _v = new T.Vector3(), _nm = new T.Matrix3(), _o = new T.Object3D(), _q = new T.Quaternion(), _Y = new T.Vector3(0, 1, 0);
  function GB() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.k = 0; }
  // uv: [u0,v0,u1,v1] ya da kutu için yüz başına 6 bölge dizisi; col: köşe rengi (isteğe bağlı)
  GB.prototype.add = function (geo, mtx, uv, col) {
    var P = geo.attributes.position, N = geo.attributes.normal, UV = geo.attributes.uv, I = geo.index, b = this.k, i;
    _nm.getNormalMatrix(mtx);
    var per = Array.isArray(uv[0]), fv = per ? P.count / uv.length : 0;
    for (i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(mtx); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize(); this.n.push(_v.x, _v.y, _v.z);
      var r = per ? uv[Math.min(uv.length - 1, Math.floor(i / fv))] : uv, a = UV ? UV.getX(i) : 0, bb = UV ? UV.getY(i) : 0;
      this.u.push(r[0] + a * (r[2] - r[0]), r[1] + bb * (r[3] - r[1]));
      if (col) this.c.push(col.r, col.g, col.b);
    }
    var flip = mtx.determinant() < 0;
    if (I) for (i = 0; i < I.count; i += 3) { var x0 = I.getX(i), x1 = I.getX(i + 1), x2 = I.getX(i + 2); if (flip) this.i.push(b + x0, b + x2, b + x1); else this.i.push(b + x0, b + x1, b + x2); }
    else for (i = 0; i < P.count; i += 3) { if (flip) this.i.push(b + i, b + i + 2, b + i + 1); else this.i.push(b + i, b + i + 1, b + i + 2); }
    this.k += P.count;
  };
  GB.prototype.geo = function () {
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
    if (this.c.length) g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i); g.computeBoundingSphere(); return g;
  };
  function MX(base, x, y, z, sx, sy, sz, rx, ry, rz) {
    _o.position.set(x, y, z); _o.rotation.set(rx || 0, ry || 0, rz || 0); _o.scale.set(sx, sy, sz); _o.updateMatrix();
    return base ? new T.Matrix4().multiplyMatrices(base, _o.matrix) : _o.matrix.clone();
  }
  function bx(gb, base, x, y, z, sx, sy, sz, uv) { gb.add(K.box, MX(base, x, y, z, sx, sy, sz), typeof uv === 'string' ? U(uv) : uv); }
  function quad(gb, base, x, y, z, sx, sy, ry, uv) { gb.add(K.pl, MX(base, x, y, z, sx, sy, 1, 0, ry || 0, 0), typeof uv === 'string' ? U(uv) : uv); }
  // a→b arası kiriş (kare kesit)
  function beam(gb, base, a, b, th, uv, cyl) {
    var d = new T.Vector3().subVectors(b, a), L = d.length(); if (L < 1e-4) return;
    _q.setFromUnitVectors(_Y, d.normalize());
    var m = new T.Matrix4().compose(new T.Vector3().addVectors(a, b).multiplyScalar(0.5), _q, new T.Vector3(th, L, th));
    if (base) m.premultiply(base);
    gb.add(cyl ? K.cyl : K.box, m, typeof uv === 'string' ? U(uv) : uv);
  }
  function V(x, y, z) { return new T.Vector3(x, y, z); }
  // dünya ölçekli uv (metre): doku tekrarları duvarlar arasında süreklidir
  function worldUV(g, ox, oz, tw, th, yoff) {
    var p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, hy = g.parameters.height / 2;
    for (var i = 0; i < p.count; i++) {
      var X = p.getX(i) + ox, Y = p.getY(i) + hy + yoff, Z = p.getZ(i) + oz, nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i);
      if (Math.abs(ny) > 0.5) uv.setXY(i, X / tw, Z / tw);
      else if (Math.abs(nx) > 0.5) uv.setXY(i, (nx > 0 ? -Z : Z) / tw, Y / th);
      else uv.setXY(i, (nz > 0 ? X : -X) / tw, Y / th);
    }
    uv.needsUpdate = true;
  }
  // neon hâle kaydı: c merkez (dünya), t şerit yönü, n yüzey normali
  function halo(c, t, n, len, h, k, s) { HL.push({ c: c, t: t, n: n, len: len, h: h, col: NCOL[k] || NCOL.c, s: s || 1 }); }

  // ---------- atmosfer ----------
  function atmo(sc, m, dl) {
    HL = []; kit();
    sc.background = new T.Color(0x06080f);
    sc.fog = new T.Fog(0x0e1328, 32, 125);
    sc.children.forEach(function (o) {
      if (o.isHemisphereLight) { o.color.set(0x92a8e6); o.groundColor.set(0x2b2440); o.intensity = 0.85; }
      if (o.isPointLight) { var k = side(o.position.x); o.color.copy(NCOL[k]); o.intensity = k === 'v' ? 0.95 : 1.2; o.distance = 38; o.position.y = 6.1; }
    });
    if (dl) { dl.color.set(0xb4c8ff); dl.intensity = 0.55; }
  }

  // ---------- zemin ----------
  function floor(m) {
    var k = kit();
    if (k.floorMat) return k.floorMat;
    var fl = drawFloor(m), det = drawDetail();
    var mat = new T.MeshStandardMaterial({ map: fl.map, emissiveMap: fl.em, emissive: 0xffffff, roughness: 0.6, metalness: 0.05 });
    mat.extensions = { derivatives: true };
    mat.onBeforeCompile = function (s) {
      s.uniforms.tDet = { value: det }; s.uniforms.uT = k.uT;
      s.vertexShader = 'varying vec3 vWP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      s.fragmentShader = 'uniform sampler2D tDet;\nuniform float uT;\nvarying vec3 vWP;\n' + s.fragmentShader
        .replace('#include <map_fragment>', '#include <map_fragment>\nvec3 dT = texture2D(tDet, vWP.xz / 3.0).rgb;\nfloat dL = dot(dT, vec3(0.3333));\ndiffuseColor.rgb *= dT * 2.0;')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + (0.5 - dL) * 1.2, 0.15, 1.0);')
        .replace('#include <emissivemap_fragment>', [
          '#include <emissivemap_fragment>',
          // tümseklerde parlayan eş yükselti çizgileri (holografik arazi)
          'float hH = vWP.y;',
          'if (hH > 0.03) {',
          '  float q = hH / 0.45; float fq = fract(q); float dq = min(fq, 1.0 - fq); float fw = max(fwidth(q), 1e-4);',
          '  float ln = 1.0 - smoothstep(0.0, fw * 1.6, dq);',
          '  vec3 cc = mix(vec3(0.18, 0.83, 1.0), vec3(1.0, 0.24, 0.81), smoothstep(-8.0, 8.0, vWP.x));',
          '  float pulse = 0.65 + 0.35 * sin(uT * 1.6 - hH * 2.2);',
          '  float fade = smoothstep(0.03, 0.35, hH);',
          '  totalEmissiveRadiance += cc * (ln * 0.85 * pulse + 0.05) * fade;',
          '}'].join('\n'));
    };
    mat.customProgramCacheKey = function () { return 'neonDepoZemin'; };
    k.floorMat = mat;
    return mat;
  }

  // ---------- duvarlar ----------
  function wall(w, m, isBorder) {
    var k = kit(), x = w[0], z = w[1], W = w[2], D = w[3], H = w[4];
    var geo = new T.BoxGeometry(W, H, D), style = isBorder ? 'dis' : (W >= 4.5 && D >= 4.5) ? 'kont' : (W <= 3.5 && D <= 3.5) ? 'sandik' : 'bolme';
    var mat = k.mPart;
    if (style === 'bolme') worldUV(geo, x, z, 2, 4, 0);
    else if (style === 'dis') { worldUV(geo, x, z, 4, 8, 0); mat = k.mOut; }
    else if (style === 'sandik') { setFaceUV(geo, [U('cs'), U('cs'), U('cp'), U('sb'), U('cs'), U('cs')]); mat = k.mA; }
    else { setFaceUV(geo, W >= D ? [U('ce'), flipU(U('ce')), U('cr'), U('sb'), U('ct'), U('co')] : [U('ct'), U('co'), U('cr'), U('sb'), flipU(U('ce')), U('ce')]); mat = k.mA; }
    var mesh = new T.Mesh(geo, mat);
    mesh.position.set(x, H / 2, z); mesh.castShadow = mesh.receiveShadow = true;
    try {
      var gb = new GB();
      if (style === 'bolme') partDetail(gb, x, z, W, D, H);
      else if (style === 'sandik') crateDetail(gb, x, z, W, D, H);
      else if (style === 'kont') contDetail(gb, x, z, W, D, H);
      else outerDetail(gb, mesh, x, z, W, D, H);
      if (gb.k) { var dm = new T.Mesh(gb.geo(), k.mA); dm.castShadow = dm.receiveShadow = true; mesh.add(dm); }
    } catch (e) { console.error('neon duvar süsü', e); }
    return mesh;
  }
  function setFaceUV(g, rects) {
    var uv = g.attributes.uv;
    for (var i = 0; i < uv.count; i++) { var r = rects[Math.min(5, Math.floor(i / 4))]; uv.setXY(i, r[0] + uv.getX(i) * (r[2] - r[0]), r[1] + uv.getY(i) * (r[3] - r[1])); }
    uv.needsUpdate = true;
  }
  // yerel çerçeve: uzun eksen x, kalınlık z (D > W ise 90° döndürülür)
  function frame(W, D) { return W >= D ? new T.Matrix4() : new T.Matrix4().makeRotationY(Math.PI / 2); }
  // yerel noktayı dünyaya çevir (hâle kayıtları için)
  function toW(base, ox, oy, oz, lx, ly, lz) { return V(lx, ly, lz).applyMatrix4(base).add(V(ox, oy, oz)); }
  function dirW(base, lx, ly, lz) { return V(lx, ly, lz).transformDirection(base); }

  function partDetail(gb, x, z, W, D, H) {
    var base = frame(W, D), L = Math.max(W, D), t = Math.min(W, D), y0 = -H / 2, top = H / 2, i;
    var h = Math.abs(Math.round(x * 7 + z * 13));
    bx(gb, base, 0, top + 0.04, 0, L + 0.06, 0.08, t + 0.1, 'st');
    bx(gb, base, 0, top - 0.02, 0, L + 0.02, 0.05, t + 0.04, 'sl');
    var n = Math.max(1, Math.round(L / 4)), sp = L / n, posts = [];
    for (i = 0; i <= n; i++) posts.push(-L / 2 + i * sp);
    posts.forEach(function (px, j) {
      var e = (j === 0 || j === n), pw = e ? 0.2 : 0.16, pxx = e ? px + (j ? -0.1 : 0.1) : px;
      bx(gb, base, pxx, 0, 0, pw, H, t + 0.1, 'st');
      bx(gb, base, pxx, y0 + 0.06, 0, pw + 0.14, 0.12, t + 0.14, 'sl');
    });
    // neon şeritler (dikmeler arası), iki yüzde
    for (i = 0; i < n; i++) {
      var a = posts[i] + 0.15, b = posts[i + 1] - 0.15, cxl = (a + b) / 2, len = b - a;
      [-1, 1].forEach(function (sg) {
        var wc = toW(base, x, H / 2, z, cxl, top - 0.16, sg * (t / 2 + 0.03)), kk = side(wc.x);
        bx(gb, base, cxl, top - 0.16, sg * (t / 2 + 0.03), len, 0.05, 0.05, NEON[kk]);
        halo(wc, dirW(base, 1, 0, 0), dirW(base, 0, 0, sg), len, 0.9, kk);
      });
    }
    // borular (uzun bölmelerde bir yüzde)
    if (L >= 9.5) {
      [[2.05, 'ry'], [2.22, 'rr']].forEach(function (p) {
        gb.add(K.cyl, MX(base, 0, y0 + p[0], t / 2 + 0.08, 0.045, L - 0.1, 0.045, 0, 0, Math.PI / 2), U(p[1]));
      });
      posts.forEach(function (px) { bx(gb, base, px, y0 + 2.13, t / 2 + 0.07, 0.1, 0.34, 0.06, 'sl'); });
    }
    // etiket levhaları, oklar, pano/yangın dolabı
    var lab = h % 8;
    [-1, 1].forEach(function (sg) {
      var ex = -L / 2 + Math.min(1.1, L * 0.2);
      gb.add(K.pl, MX(base, ex, y0 + 1.85, sg * (t / 2 + 0.012), 0.5, 0.56, 1, 0, sg > 0 ? 0 : Math.PI, 0), U('lb', [lab / 8, 0, (lab + 1) / 8, 1]));
      if (L >= 6) {
        var wc = toW(base, x, H / 2, z, 0, y0 + 1.45, sg * (t / 2 + 0.012));
        gb.add(K.pl, MX(base, 0, y0 + 1.45, sg * (t / 2 + 0.012), 1.2, 0.56, 1, 0, sg > 0 ? 0 : Math.PI, 0), U(side(wc.x) === 'm' ? 'chm' : 'ch'));
      }
    });
    if (L >= 9.5) {
      var it = h % 3 === 0 ? 'fx' : h % 3 === 1 ? 'ep' : 'vt';
      bx(gb, base, L / 2 - 1.4, y0 + 1.3, -(t / 2 + 0.07), 0.55, 0.7, 0.14, [U('st'), U('st'), U('st'), U('st'), U('st'), U(it)]);
      bx(gb, base, -L / 4, top - 0.55, -(t / 2 + 0.03), 0.7, 0.35, 0.06, [U('st'), U('st'), U('st'), U('st'), U('st'), U('vt')]);
    }
  }

  function crateDetail(gb, x, z, W, D, H) {
    var y0 = -H / 2, top = H / 2, i;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) { bx(gb, null, c[0] * W / 2, 0, c[1] * D / 2, 0.14, H + 0.02, 0.14, 'sl'); });
    var rings = [y0 + 0.06, top - 0.05]; if (H > 2.2) rings.push(0);
    rings.forEach(function (y) { bx(gb, null, 0, y, D / 2, W + 0.08, 0.1, 0.08, 'sl'); bx(gb, null, 0, y, -D / 2, W + 0.08, 0.1, 0.08, 'sl'); bx(gb, null, W / 2, y, 0, 0.08, 0.1, D + 0.08, 'sl'); bx(gb, null, -W / 2, y, 0, 0.08, 0.1, D + 0.08, 'sl'); });
    // üst kenar neonları + tepe ikaz lambası
    var kk = side(x);
    [[0, D / 2 + 0.06, W - 0.3, 0.05, 1, 0], [0, -D / 2 - 0.06, W - 0.3, 0.05, -1, 0]].forEach(function (s) {
      bx(gb, null, s[0], top - 0.2, s[1], s[2], 0.05, s[3], NEON[kk]); halo(V(x, H - 0.2, z + s[1]), V(1, 0, 0), V(0, 0, s[4]), s[2], 0.8, kk);
    });
    [[W / 2 + 0.06, 1], [-W / 2 - 0.06, -1]].forEach(function (s) {
      bx(gb, null, s[0], top - 0.2, 0, 0.05, 0.05, D - 0.3, NEON[kk]); halo(V(x + s[0], H - 0.2, z), V(0, 0, 1), V(s[1], 0, 0), D - 0.3, 0.8, kk);
    });
    bx(gb, null, 0, top + 0.08, 0, 0.26, 0.16, 0.26, 'st'); bx(gb, null, 0, top + 0.2, 0, 0.18, 0.1, 0.18, 'la');
    for (i = -1; i <= 1; i += 2) bx(gb, null, i * W * 0.25, top + 0.03, 0, 0.12, 0.06, D * 0.9, 'sl');
  }

  function contDetail(gb, x, z, W, D, H) {
    var y0 = -H / 2, top = H / 2, kk = side(x);
    [-W / 2, W / 2].forEach(function (cx) { [-D / 2, 0, D / 2].forEach(function (cz) { [y0 + 0.08, top - 0.08].forEach(function (cy) { bx(gb, null, cx, cy, cz, 0.22, 0.17, 0.22, 'st'); }); }); });
    [-W / 2, W / 2].forEach(function (cx) { [-D / 2, D / 2].forEach(function (cz) { bx(gb, null, cx, 0, cz, 0.12, H, 0.12, 'sb'); }); });
    // üst kenar neonu
    [[0, D / 2 + 0.05, W - 0.4, 0.05, 1], [0, -D / 2 - 0.05, W - 0.4, 0.05, -1]].forEach(function (s) {
      bx(gb, null, 0, top - 0.24, s[1], s[2], 0.05, s[3], NEON[kk]); halo(V(x, H - 0.24, z + s[1]), V(1, 0, 0), V(0, 0, s[4]), s[2], 0.8, kk);
    });
    [[W / 2 + 0.05, 1], [-W / 2 - 0.05, -1]].forEach(function (s) {
      bx(gb, null, s[0], top - 0.24, 0, 0.05, 0.05, D - 0.4, NEON[kk]); halo(V(x + s[0], H - 0.24, z), V(0, 0, 1), V(s[1], 0, 0), D - 0.4, 0.8, kk);
    });
    // çatıda küçük havalandırma ve ikaz lambası
    bx(gb, null, W * 0.25, top + 0.12, -D * 0.25, 0.9, 0.24, 0.7, [U('st'), U('st'), U('vt'), U('st'), U('vt'), U('vt')]);
    bx(gb, null, -W * 0.3, top + 0.08, D * 0.3, 0.22, 0.16, 0.22, 'lr');
  }

  // dış duvar: 4 m çarpışma kutusu, üstüne 8.4 m'ye kadar görsel uzantı, kolonlar, pencere bandı, kepenkler, tabelalar
  var HV = 8.4;
  function outerDetail(gb, mesh, x, z, W, D, H) {
    var k = K, along = W >= D, L = along ? W : D, i;
    var rot = along ? (z < 0 ? 0 : Math.PI) : (x < 0 ? Math.PI / 2 : -Math.PI / 2);
    var base = new T.Matrix4().makeRotationY(rot), y0 = -H / 2, t = 1;
    // görsel uzantı (aynı dış duvar malzemesi)
    if (HV > H + 0.05) {
      var eg = new T.BoxGeometry(W, HV - H, D); worldUV(eg, x, z, 4, 8, H);
      var ext = new T.Mesh(eg, k.mOut); ext.position.y = H / 2 + (HV - H) / 2; ext.castShadow = false; ext.receiveShadow = true; mesh.add(ext);
    }
    var Y = function (wy) { return wy - H / 2; }; // dünya yüksekliği → yerel
    var n = Math.round(L / (along ? 8.1 : 7.625)), sp = L / n, fz = t / 2;
    var east = !along && x > 0, west = !along && x < 0, sign = east ? 'sd' : west ? 'sn' : null;
    for (i = 0; i <= n; i++) {
      var px = -L / 2 + i * sp;
      bx(gb, base, px, Y((HV + 0.5) / 2), fz + 0.06, 0.42, HV + 0.5, 0.12, 'st');
      bx(gb, base, px, Y((HV + 0.5) / 2), fz + 0.13, 0.12, HV + 0.5, 0.06, 'sl');
      bx(gb, base, px, Y(0.08), fz + 0.1, 0.62, 0.16, 0.2, 'sl');
    }
    bx(gb, base, 0, Y(HV + 0.1), 0, L, 0.2, t + 0.3, 'st');
    for (i = 0; i < n; i++) {
      var bc = -L / 2 + (i + 0.5) * sp, bw = sp - 0.45, mid = (i === n / 2 - 1 || i === n / 2);
      var wc = toW(base, x, H / 2, z, bc, Y(4.25), fz + 0.03), kk = side(wc.x);
      // sınırı belli eden neon hat (4.25 m)
      bx(gb, base, bc, Y(4.25), fz + 0.03, bw, 0.06, 0.06, NEON[kk]);
      halo(wc, dirW(base, 1, 0, 0), dirW(base, 0, 0, 1), bw, 1.1, kk);
      if (!(sign && mid)) {
        quad(gb, base, bc, Y(6.6), fz + 0.012, bw, 2.0, 0, 'wn');
        bx(gb, base, bc, Y(5.55), fz + 0.06, bw, 0.1, 0.12, 'st');
        bx(gb, base, bc, Y(7.65), fz + 0.04, bw, 0.1, 0.08, 'st');
      }
      // kepenk kapılar (uzun duvarlarda)
      var dock = along ? (i === 1 || i === 4 || i === 6 ? (z < 0 ? [1, 2, 3][[1, 4, 6].indexOf(i)] : [4, 3, 2][[1, 4, 6].indexOf(i)]) : 0) : (i === 1 || i === n - 2 ? 1 + (i > 1) + (x > 0 ? 2 : 0) : 0);
      if (dock) {
        quad(gb, base, bc, Y(1.8), fz + 0.012, 4, 3.6, 0, 'dr');
        [-2.1, 2.1].forEach(function (o) { bx(gb, base, bc + o, Y(1.85), fz + 0.06, 0.2, 3.7, 0.12, 'hz'); });
        bx(gb, base, bc, Y(3.78), fz + 0.07, 4.4, 0.16, 0.14, 'st');
        gb.add(K.pl, MX(base, bc, Y(4.75), fz + 0.03, 0.7, 0.7, 1), U('dn', [(dock - 1) / 4, 0, dock / 4, 1]));
        bx(gb, base, bc + 2.55, Y(3.1), fz + 0.05, 0.16, 0.16, 0.1, dock % 2 ? 'lg' : 'lr');
      } else if (!mid || !sign) {
        var it = (i + (along ? 0 : 1)) % 3;
        if (it === 0) bx(gb, base, bc - 1.5, Y(1.4), fz + 0.08, 0.55, 0.75, 0.16, [U('st'), U('st'), U('st'), U('st'), U('fx'), U('st')]);
        if (it === 1) bx(gb, base, bc + 1.2, Y(1.7), fz + 0.1, 0.9, 1.2, 0.2, [U('st'), U('st'), U('st'), U('st'), U('ep'), U('st')]);
        if (it === 2) { gb.add(K.pl, MX(base, bc, Y(2.9), fz + 0.03, 1.1, 0.55, 1), U('ex')); }
        // dikey kablo kanalı
        bx(gb, base, bc - 3, Y(2.3), fz + 0.05, 0.12, 4.6, 0.08, 'sl');
      }
    }
    // büyük neon tabela (doğu: DEPO 7, batı: NEON DEPO)
    if (sign) {
      var sw = sign === 'sd' ? 7.2 : 8.4, sh = sign === 'sd' ? 1.8 : 1.5, sy = 6.5;
      bx(gb, base, 0, Y(sy), fz + 0.22, sw + 0.3, sh + 0.3, 0.1, 'sb');
      quad(gb, base, 0, Y(sy), fz + 0.275, sw, sh, 0, sign);
      var kc = sign === 'sd' ? 'm' : 'c', wcs = toW(base, x, H / 2, z, 0, Y(sy), fz + 0.3);
      halo(wcs, dirW(base, 1, 0, 0), dirW(base, 0, 0, 1), sw + 2.5, sh + 2.6, kc, 0.9);
      [-1, 1].forEach(function (s) { beam(gb, base, V(s * sw * 0.4, Y(sy + sh / 2 + 0.15), fz + 0.22), V(s * sw * 0.4, Y(HV), fz + 0.15), 0.05, 'sl'); });
    }
  }

  // ---------- kuleler (çarpışma düzeni mkTowers ile birebir; görünüm ayrı birleşik ağ) ----------
  function towers(sc, m) {
    var k = kit(), out = [];
    (m.tw || []).forEach(function (t, ti) {
      var H = t[2], L = H * 2.8, g = new T.Group();
      g.position.set(t[0], 0, t[1]); g.rotation.y = [0, Math.PI, -Math.PI / 2, Math.PI / 2][t[3]] || 0;
      var add = function (geo, x, y, z, rz) { var o = new T.Mesh(geo, k.inv); o.position.set(x, y, z); if (rz) o.rotation.z = rz; g.add(o); out.push(o); };
      add(new T.BoxGeometry(7, 0.5, 7), 0, H - 0.25, 0);
      add(new T.BoxGeometry(Math.hypot(H, L), 0.3, 3), 3.5 + L / 2, H / 2 - 0.16, 0, -Math.atan2(H, L));
      [[-3, -3], [3, -3], [-3, 3], [3, 3]].forEach(function (c) { add(new T.CylinderGeometry(0.35, 0.35, H, 8), c[0], H / 2, c[1]); });
      try {
        g.updateMatrixWorld(true);
        var gb = new GB(); towerVis(gb, H, L, side(t[0]), g.matrixWorld);
        var vm = new T.Mesh(gb.geo(), k.mA); vm.castShadow = vm.receiveShadow = true; g.add(vm);
      } catch (e) { console.error('neon kule görünümü', e); }
      sc.add(g);
    });
    return out;
  }
  function towerVis(gb, H, L, kk, gm) {
    var i, nr = NEON[kk];
    // güverte: yanlar tehlike şeridi, üst ızgara
    gb.add(K.box, MX(null, 0, H - 0.27, 0, 7, 0.46, 7), [U('hz'), U('hz'), U('sb'), U('st'), U('hz'), U('hz')]);
    for (i = 0; i < 4; i++) gb.add(K.pl, MX(null, -1.75 + (i % 2) * 3.5, H + 0.004, -1.75 + (i >> 1) * 3.5, 3.5, 3.5, 1, -Math.PI / 2, 0, 0), U('gt'));
    bx(gb, null, 0, H - 0.04, 3.52, 7.1, 0.08, 0.06, 'sl'); bx(gb, null, 0, H - 0.04, -3.52, 7.1, 0.08, 0.06, 'sl');
    bx(gb, null, 3.52, H - 0.04, 0, 0.06, 0.08, 7.1, 'sl'); bx(gb, null, -3.52, H - 0.04, 0, 0.06, 0.08, 7.1, 'sl');
    // ayaklar + tehlike bilezikleri + taban plakaları + diz destekleri
    [[-3, -3], [3, -3], [-3, 3], [3, 3]].forEach(function (c) {
      gb.add(K.cylC, MX(null, c[0], (H - 0.5) / 2, c[1], 0.3, H - 0.5, 0.3), U('sl'));
      gb.add(K.cyl, MX(null, c[0], 0.55, c[1], 0.315, 1.0, 0.315), U('hz'));
      bx(gb, null, c[0], 0.05, c[1], 0.8, 0.1, 0.8, 'st');
      beam(gb, null, V(c[0], H - 1.9, c[1]), V(c[0] - Math.sign(c[0]) * 1.4, H - 0.5, c[1]), 0.12, 'st');
      beam(gb, null, V(c[0], H - 1.9, c[1]), V(c[0], H - 0.5, c[1] - Math.sign(c[1]) * 1.4), 0.12, 'st');
    });
    // korkuluk: dikmeler, orta ray, neon üst ray (rampa ağzı açık)
    var rail = function (a, b) {
      var d = a.distanceTo(b), np = Math.max(1, Math.round(d / 1.75));
      for (var j = 0; j <= np; j++) { var p = a.clone().lerp(b, j / np); bx(gb, null, p.x, H + 0.52, p.z, 0.06, 1.04, 0.06, 'st'); }
      beam(gb, null, V(a.x, H + 0.55, a.z), V(b.x, H + 0.55, b.z), 0.05, 'st');
      beam(gb, null, V(a.x, H + 1.06, a.z), V(b.x, H + 1.06, b.z), 0.06, nr);
      beam(gb, null, V(a.x, H + 0.06, a.z), V(b.x, H + 0.06, b.z), 0.1, 'ry');
    };
    var e = 3.42;
    rail(V(-e, 0, -e), V(e, 0, -e)); rail(V(-e, 0, e), V(e, 0, e)); rail(V(-e, 0, -e), V(-e, 0, e));
    rail(V(e, 0, -e), V(e, 0, -1.55)); rail(V(e, 0, 1.55), V(e, 0, e));
    // rampa
    var a = Math.atan2(H, L), S = Math.hypot(H, L), rb = MX(null, 3.5 + L / 2, H / 2 - 0.16, 0, 1, 1, 1, 0, 0, -a);
    gb.add(K.box, MX(rb, 0, 0, 0, S, 0.3, 3), [U('st'), U('st'), U('sb'), U('st'), U('st'), U('st')]);
    var ns = Math.ceil(S / 2.5);
    for (i = 0; i < ns; i++) gb.add(K.pl, MX(rb, -S / 2 + (i + 0.5) * S / ns, 0.154, 0, S / ns, 2.9, 1, -Math.PI / 2, 0, 0), U('dp'));
    for (i = 0; i < S / 0.55 - 1; i++) bx(gb, rb, -S / 2 + 0.4 + i * 0.55, 0.17, 0, 0.05, 0.035, 2.8, 'sl');
    [-1, 1].forEach(function (s) {
      bx(gb, rb, 0, -0.04, s * 1.55, S, 0.42, 0.1, 'st');
      bx(gb, rb, 0, 0.19, s * 1.61, S - 0.1, 0.04, 0.04, nr);
      var p0 = V(3.5, H, s * 1.55), p1 = V(3.5 + L, 0, s * 1.55), np = Math.round(S / 2.2);
      for (var j = 0; j <= np; j++) { var p = p0.clone().lerp(p1, j / np); bx(gb, null, p.x, p.y + 0.5, p.z, 0.06, 1.0, 0.06, 'st'); }
      beam(gb, null, V(p0.x, p0.y + 1.0, p0.z), V(p1.x - 0.2, p1.y + 1.0, p1.z), 0.05, 'sl');
      [0.35, 0.65].forEach(function (f) { var u = 3.5 + L * f, hy = H * (1 - f) - 0.3; bx(gb, null, u, hy / 2, s * 1.42, 0.14, hy, 0.14, 'st'); });
    });
  }

  // ---------- çevre ve süsleme ----------
  function decor(sc, m, ctx) {
    var k = kit(), ght = (ctx && ctx.ght) || function () { return 0; };
    // gök kubbesi + şehir silueti: kamerayı izler (gökkutusu), sisten etkilenmez, derinliğe yazmaz
    if (!k.skyM) {
      k.skyM = new T.MeshBasicMaterial({ map: drawSky(), side: T.BackSide, fog: false, depthWrite: false, depthTest: false });
      k.cityM = new T.MeshBasicMaterial({ map: drawSkyline(), side: T.BackSide, fog: false, depthWrite: false, depthTest: false, alphaTest: 0.5, transparent: false });
      k.skyG = new T.SphereGeometry(90, 32, 16); k.cityG = new T.CylinderGeometry(84, 84, 40, 64, 1, true);
    }
    var sky = new T.Mesh(k.skyG, k.skyM), city = new T.Mesh(k.cityG, k.cityM);
    sky.renderOrder = -20; city.renderOrder = -19; sky.frustumCulled = city.frustumCulled = false;
    sky.onBeforeRender = function (r, s, c) { var e = c.matrixWorld.elements; this.matrixWorld.makeTranslation(e[12], e[13], e[14]); k.uT.value = performance.now() / 1000; };
    city.onBeforeRender = function (r, s, c) { var e = c.matrixWorld.elements; this.matrixWorld.makeTranslation(e[12], 16, e[14]); };
    sc.add(sky, city);
    // dış zemin (yalnızca yukarıdan görünür)
    var og = new T.Mesh(new T.PlaneGeometry(240, 240), new T.MeshLambertMaterial({ color: 0x0b0e17 }));
    og.rotation.x = -Math.PI / 2; og.position.y = -0.05; sc.add(og);

    // çatı: makas kirişler, aşıklar, gezer vinç, asılı lambalar (tek birleşik ağ)
    var gb = new GB(), i;
    for (i = 1; i <= 9; i++) {
      var tx = -40.5 + i * 8.1, yb = 8.6, yt = 10.4, nseg = 20, zs = 61 / nseg;
      beam(gb, null, V(tx, yb, -30.3), V(tx, yb, 30.3), 0.2, 'st'); beam(gb, null, V(tx, yt, -30.3), V(tx, yt, 30.3), 0.22, 'st');
      for (var j = 0; j <= nseg; j++) {
        var zz = -30.5 + j * zs; beam(gb, null, V(tx, yb, zz), V(tx, yt, zz), 0.1, 'st');
        if (j < nseg) beam(gb, null, V(tx, j % 2 ? yb : yt, zz), V(tx, j % 2 ? yt : yb, zz + zs), 0.08, 'st');
      }
    }
    for (i = 0; i <= 10; i++) beam(gb, null, V(-40.5, 10.6, -30 + i * 6), V(40.5, 10.6, -30 + i * 6), 0.14, 'st');
    // vinç yolu + köprü + araba + kanca (en alt nokta ~7 m)
    [-29.75, 29.75].forEach(function (zr) { bx(gb, null, 0, 8.05, zr, 81, 0.35, 0.3, 'st'); });
    var cxr = 12;
    [-0.7, 0.7].forEach(function (o) { bx(gb, null, cxr + o, 8.6, 0, 0.45, 0.6, 59.3, [U('hz'), U('hz'), U('ry'), U('ry'), U('ry'), U('ry')]); });
    [-29.4, 29.4].forEach(function (zr) { bx(gb, null, cxr, 8.45, zr, 2.4, 0.5, 0.7, 'ry'); });
    bx(gb, null, cxr, 9.1, 6, 1.9, 0.55, 2.2, 'ry'); bx(gb, null, cxr, 9.42, 6, 1.2, 0.1, 1.5, 'st');
    [-0.25, 0.25].forEach(function (o) { beam(gb, null, V(cxr + o, 8.85, 6), V(cxr + o, 7.6, 6), 0.03, 'sl', true); });
    bx(gb, null, cxr, 7.4, 6, 0.7, 0.45, 0.4, 'ry'); bx(gb, null, cxr, 7.05, 6, 0.14, 0.3, 0.14, 'st');
    // asılı endüstriyel lambalar
    LAMPS.forEach(function (p) {
      beam(gb, null, V(p[0], 8.6, p[1]), V(p[0], 8.0, p[1]), 0.025, 'sb', true);
      gb.add(new T.CylinderGeometry(0.2, 0.55, 0.38, 14), MX(null, p[0], 7.82, p[1], 1, 1, 1), U('st'));
      gb.add(K.cylC, MX(null, p[0], 7.62, p[1], 0.5, 0.03, 0.5), U('nw'));
    });
    // renkli nokta ışıkların kaynağı: makaslardan sarkan neon halka armatürler
    if (!k.ring) k.ring = new T.TorusGeometry(0.85, 0.05, 6, 28);
    sc.children.forEach(function (o) {
      if (!o.isPointLight) return; var lx = o.position.x, lz = o.position.z, ly = o.position.y + 0.25, kk = side(lx);
      gb.add(k.ring, MX(null, lx, ly, lz, 1, 1, 1, Math.PI / 2, 0, 0), U(NEON[kk]));
      bx(gb, null, lx, ly + 0.06, lz, 1.8, 0.05, 0.06, 'st'); bx(gb, null, lx, ly + 0.06, lz, 0.06, 0.05, 1.8, 'st');
      beam(gb, null, V(lx, ly + 0.08, lz), V(lx, 10.4, lz), 0.03, 'sb', true);
    });
    var roof = new T.Mesh(gb.geo(), k.mA); roof.castShadow = false; roof.receiveShadow = false; sc.add(roof);

    // ışık konileri (toplamalı, kenarlarda sönen sahte hacim ışığı)
    var cg = new GB(), cone = new T.CylinderGeometry(0.45, 3.4, 7.55, 24, 1, true);
    LAMPS.forEach(function (p) { cg.add(cone, MX(null, p[0], 7.55 / 2, p[1], 1, 1, 1), [0, 0, 1, 1]); });
    if (!k.coneM) k.coneM = new T.ShaderMaterial({
      uniforms: { uC: { value: new T.Color(0.62, 0.74, 1.0) } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
      vertexShader: 'varying float vH; varying vec3 vN; varying vec3 vV; void main(){ vH = position.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 uC; varying float vH; varying vec3 vN; varying vec3 vV; void main(){ float f = abs(dot(normalize(vN), normalize(vV))); float h = clamp(vH / 7.55, 0.0, 1.0); float a = pow(f, 2.0) * (0.02 + 0.11 * h * h) * smoothstep(0.0, 0.8, vH); gl_FragColor = vec4(uC * a, 1.0); }',
    });
    var cones = new T.Mesh(cg.geo(), k.coneM); cones.renderOrder = 5; sc.add(cones);

    // yer işaretleri (araziyi izleyen çıkartmalar)
    if (!k.decM) {
      var dt = drawDecal();
      k.decM = new T.MeshStandardMaterial({ map: dt.map, emissiveMap: dt.em, emissive: 0xffffff, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, roughness: 0.5, metalness: 0 });
    }
    var dg = new GB();
    var dec = function (x, z, w, l, ry, reg) {
      var sx = Math.max(1, Math.ceil(w / 1.5)), sz = Math.max(1, Math.ceil(l / 1.5));
      dg.add(new T.PlaneGeometry(1, 1, sx, sz), MX(null, x, 0, z, 1, 1, 1, 0, ry, 0).multiply(new T.Matrix4().makeRotationX(-Math.PI / 2)).multiply(new T.Matrix4().makeScale(w, l, 1)), DU(reg));
    };
    var line = function (x1, z1, x2, z2, wd, reg) {
      var L = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.ceil(L / 4)), ry = Math.atan2(-(x2 - x1), -(z2 - z1));
      for (var q = 0; q < n; q++) { var f = (q + 0.5) / n, cx = x1 + (x2 - x1) * f, cz = z1 + (z2 - z1) * f; dec(cx, cz, wd, L / n, ry, typeof reg === 'function' ? reg(cx) : reg); }
    };
    var rect = function (cx, cz, w, d, wd, reg) { line(cx - w / 2, cz - d / 2, cx + w / 2, cz - d / 2, wd, reg); line(cx - w / 2, cz + d / 2, cx + w / 2, cz + d / 2, wd, reg); line(cx - w / 2, cz - d / 2 + wd / 2, cx - w / 2, cz + d / 2 - wd / 2, wd, reg); line(cx + w / 2, cz - d / 2 + wd / 2, cx + w / 2, cz + d / 2 - wd / 2, wd, reg); };
    var led = function (cx) { var s = side(cx); return s === 'c' ? 'lc' : s === 'm' ? 'lm' : 'lv'; };
    rect(0, 0, 77.6, 57.6, 0.09, led); // çevre LED hattı
    rect(0, 0, 75.2, 55.2, 0.12, 'yl'); // yaya yolu çizgisi
    (m.w || []).forEach(function (w) {
      if (w[2] >= 4.5 && w[3] >= 4.5) { rect(w[0], w[1], w[2] + 1.4, w[3] + 1.4, 0.14, 'yl'); dec(w[0] + (w[0] < 0 ? 1 : -1) * (w[2] / 2 + 2.2), w[1], 1.6, 1.6, w[0] < 0 ? -Math.PI / 2 : Math.PI / 2, w[0] < 0 ? 'n1' : 'n2'); }
      else if (w[2] <= 3.5 && w[3] <= 3.5) { rect(w[0], w[1], w[2] + 1.4, w[3] + 1.4, 0.12, 'wl'); dec(w[0] + (w[0] < 0 ? -1 : 1) * (w[2] / 2 + 1.7), w[1] + 2.6, 1.2, 1.2, w[0] < 0 ? -Math.PI / 2 : Math.PI / 2, w[0] < 0 ? 'n3' : 'n4'); }
    });
    (m.tw || []).forEach(function (t) {
      rect(t[0], t[1], 7.6, 7.6, 0.3, 'hz');
      var H = t[2], L = H * 2.8, dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]], d = dirs[t[3]] || dirs[0], fx = t[0] + d[0] * (3.5 + L + 0.4), fz = t[1] + d[1] * (3.5 + L + 0.4);
      dec(fx, fz, 3.2, 0.45, d[0] ? Math.PI / 2 : 0, 'hz');
    });
    dec(-35.6, 5.5, 2.6, 2.6, -Math.PI / 2, 'A'); dec(35.6, -5.5, 2.6, 2.6, Math.PI / 2, 'B');
    dec(0, 19, 6, 6, 0, 'em'); dec(0, -19, 6, 6, Math.PI, 'em');
    [[-30, -8, -Math.PI / 2], [30, 8, Math.PI / 2], [-10, 26.5, -Math.PI / 2], [10, -26.5, Math.PI / 2], [-31, 18, Math.PI], [31, -18, 0]].forEach(function (a) { dec(a[0], a[1], 1.1, 2.2, a[2], 'ar'); });
    [[-30, -26, -Math.PI / 2], [30, 26, Math.PI / 2]].forEach(function (a) { dec(a[0], a[1], 4.2, 1.05, a[2], 'ys'); });
    [[-24, -25, 0.3], [21, 25.5, 2.9], [6, 17.5, 1.2], [-8, -17, 4.1], [33, -9, 1.7]].forEach(function (a) { dec(a[0], a[1], 7, 1.6, a[2], 'tm'); });
    // yükleme kapılarının önü: taralı alan
    [[-32.4, -1], [-8.1, -1], [8.1, -1], [24.3, 1], [0, 1], [-16.2, 1]].forEach(function (p) { var bc = p[0] + 4.05; dec(bc, p[1] * 27.4, 4.2, 4.2, 0, 'kc'); });
    var dgeo = dg.geo(), P = dgeo.attributes.position, N = dgeo.attributes.normal;
    for (i = 0; i < P.count; i++) {
      var X = P.getX(i), Z = P.getZ(i), h0 = ght(X, Z), hx = ght(X + 0.2, Z) - ght(X - 0.2, Z), hz = ght(X, Z + 0.2) - ght(X, Z - 0.2);
      P.setY(i, h0 + 0.015); _v.set(-hx / 0.4, 1, -hz / 0.4).normalize(); N.setXYZ(i, _v.x, _v.y, _v.z);
    }
    dgeo.computeBoundingSphere();
    var decals = new T.Mesh(dgeo, k.decM); decals.receiveShadow = true; decals.renderOrder = 1; sc.add(decals);

    // neon hâleleri (toplamalı, tek ağ): ışığın duvara vuruşu ve tabela parıltısı
    if (!k.haloM) k.haloM = new T.MeshBasicMaterial({ map: drawHalo(), vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false });
    var hb = new GB(), bandUV = [4 / 256, 0, 124 / 256, 1], blobUV = [130 / 256, 0, 254 / 256, 1], mt = new T.Matrix4(), up = new T.Vector3();
    HL.forEach(function (h) {
      up.crossVectors(h.n, h.t).normalize();
      mt.makeBasis(h.t, up, h.n).scale(V(h.len + 0.6, h.h, 1)).setPosition(h.c.x + h.n.x * 0.01, h.c.y, h.c.z + h.n.z * 0.01);
      var col = h.col.clone().multiplyScalar(0.33 * h.s);
      hb.add(K.pl, mt, h.h > 2 ? blobUV : bandUV, col);
      // zemine yansıyan ışık şeridi (yalnızca alçak neonlar)
      if (h.c.y < 3.6 && h.h < 2) {
        var fy = ght(h.c.x + h.n.x * 0.6, h.c.z + h.n.z * 0.6) + 0.02;
        mt.makeBasis(h.t, new T.Vector3().crossVectors(_Y, h.t), _Y).scale(V(h.len, 1.3, 1)).setPosition(h.c.x + h.n.x * 0.75, fy, h.c.z + h.n.z * 0.75);
        hb.add(K.pl, mt, bandUV, h.col.clone().multiplyScalar(0.06));
      }
    });
    HL = [];
    if (hb.k) { var hm = new T.Mesh(hb.geo(), k.haloM); hm.renderOrder = 6; sc.add(hm); }
  }

  function safe(fn, name) { return function () { try { return fn.apply(null, arguments); } catch (e) { console.error('Neon Depo ' + name, e); } }; }
  EYM.maps[1] = { atmo: safe(atmo, 'atmo'), floor: safe(floor, 'floor'), wall: safe(wall, 'wall'), towers: safe(towers, 'towers'), decor: safe(decor, 'decor') };
})();
