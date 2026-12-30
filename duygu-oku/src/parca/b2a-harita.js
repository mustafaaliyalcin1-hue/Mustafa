var kap = DO.$('#b2a-harita'); if (!kap) return;
var duzlem = DO.$('.b2a-duzlem', kap), bilgi = DO.$('.b2a-bilgi', kap), dugmeler = DO.$('.b2a-dugmeler', kap);
var SVG = 'http://www.w3.org/2000/svg', secili = 0, gosterilen = -1, kume = '', uzerinde = -1;

function sekil(k) {
  var s = document.createElementNS(SVG, 'svg'), u = document.createElementNS(SVG, 'use');
  s.setAttribute('class', 'b2a-sekil'); s.setAttribute('viewBox', '0 0 16 16'); s.setAttribute('aria-hidden', 'true'); s.dataset.kume = k;
  u.setAttribute('href', '#b2a-' + k); s.append(u); return s;
}

/* Duygu noktaları: konum veri.js'teki hosluk/enerji değerinden gelir (-1..1) */
var sirali = []; Object.keys(DO.kumeler).forEach(function (k) { DO.duygular.forEach(function (d) { if (d.kume === k) sirali.push(d); }); });
var n = sirali.map(function (d, i) {
  var ad = DO.el('span', { class: 'b2a-ad' + (d.ad.indexOf(' ') > 0 ? ' b2a-iki' : '') }, d.ad);
  var b = DO.el('button', { type: 'button', class: 'b2a-duygu', 'aria-pressed': 'false', tabindex: '-1',
    style: 'left:' + (50 + d.hosluk * 45) + '%;top:' + (50 - d.enerji * 45) + '%', onfocus: function () { sec(i); } }, [sekil(d.kume), ad]);
  duzlem.append(b); return { d: d, b: b, ad: ad };
});

function goster(i) {
  if (i === gosterilen) return; gosterilen = i; var d = sirali[i];
  function satir(a, m) { return DO.el('div', {}, [DO.el('dt', {}, a), DO.el('dd', {}, m)]); }
  bilgi.replaceChildren(
    DO.el('div', {}, [DO.el('h4', {}, d.ad), DO.el('span', { class: 'b2a-kume' }, [sekil(d.kume), DO.kumeler[d.kume]])]),
    DO.el('p', {}, d.tanim),
    DO.el('dl', {}, [satir('Örnek', d.ornek), satir('Benzer', bagla(d.benzer)), satir('Karşıt', bagla(d.karsit))]));
}
/* Benzer/karşıt metnindeki sözcük haritadaki bir duyguysa düğme olur; metin aynı kalır */
function bagla(m) {
  return String(m || '').split(/(, | veya )/).map(function (p) {
    var i = sirali.findIndex(function (d) { return d.ad.toLocaleLowerCase('tr') === p.toLocaleLowerCase('tr'); });
    return i < 0 ? p : DO.el('button', { type: 'button', class: 'b2a-git', title: 'Haritada göster', onclick: function () { sec(i); n[i].b.focus({ preventScroll: true }); } }, p);
  });
}
function sec(i) {
  [secili, i].forEach(function (j) { n[j].b.setAttribute('aria-pressed', String(j === i)); n[j].b.tabIndex = j === i ? 0 : -1; });
  secili = i; goster(i);
  if (kume && sirali[i].kume !== kume) kumeSec(''); // öne çıkarılan kümenin dışından seçim: süzgeç kalkar
}

/* Küme düğmeleri: aynı zamanda gösterge (lejant) */
function kumeSec(k) {
  kume = k;
  DO.$$('button', dugmeler).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.k === k)); });
  n.forEach(function (x) { x.b.classList.toggle('geride', !!k && x.d.kume !== k); });
  if (k && sirali[secili].kume !== k) sec(sirali.findIndex(function (d) { return d.kume === k; }));
}
[''].concat(Object.keys(DO.kumeler)).forEach(function (k) {
  dugmeler.append(DO.el('button', { type: 'button', 'data-k': k, onclick: function () { kumeSec(kume === k ? '' : k); } }, k ? [sekil(k), DO.kumeler[k]] : 'Tümü'));
});

/* Dokunma: noktayı tam tutturmak gerekmez, işaretçiye en yakın nokta ya da ad seçilir */
function yakin(x, y) {
  var en = -1, m = 30;
  n.forEach(function (o, i) {
    var r = o.b.getBoundingClientRect(), a = o.ad.getBoundingClientRect();
    var u = Math.min(Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2),
      Math.hypot(Math.max(a.left - x, 0, x - a.right), Math.max(a.top - y, 0, y - a.bottom)));
    if (u < m) { m = u; en = i; }
  }); return en;
}
function uzerineGel(i) {
  if (i === uzerinde) return;
  if (uzerinde >= 0) n[uzerinde].b.classList.remove('uzerinde');
  uzerinde = i; if (i >= 0) n[i].b.classList.add('uzerinde');
  goster(i >= 0 ? i : secili);
}
// Basınca tarayıcı düğmeye kendisi odaklanmasın; hedefi tıklamada en yakına göre biz seçeriz
duzlem.addEventListener('mousedown', function (e) { e.preventDefault(); });
duzlem.addEventListener('click', function (e) {
  var b = e.target.closest('.b2a-duygu'), i = e.detail ? yakin(e.clientX, e.clientY) : -1;
  if (i < 0 && b) i = n.findIndex(function (o) { return o.b === b; });
  if (i >= 0) { n[i].b.focus({ preventScroll: true }); sec(i); }
});
duzlem.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') uzerineGel(yakin(e.clientX, e.clientY)); });
duzlem.addEventListener('pointerleave', function () { uzerineGel(-1); });
duzlem.addEventListener('keydown', function (e) {
  var yon = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], i;
  if (yon) { i = secili; do i = (i + yon + n.length) % n.length; while (kume && sirali[i].kume !== kume && i !== secili); } else if (e.key === 'Home') i = 0; else if (e.key === 'End') i = n.length - 1; else return;
  e.preventDefault(); n[i].b.focus();
});

/* Ad yerleşimi: her ad için 8 aday konum; çakışmayı en aza indiren düzen aranır */
function yerlestir() {
  var W = duzlem.clientWidth, H = duzlem.clientHeight; if (!W) return;
  var dz = duzlem.getBoundingClientRect();
  var sabit = DO.$$('.b2a-uc', duzlem).map(function (u) { var r = u.getBoundingClientRect(); return [r.left - dz.left, r.top - dz.top, r.right - dz.left, r.bottom - dz.top]; });
  var nokta = n.map(function (o) { return [W * (50 + o.d.hosluk * 45) / 100, H * (50 - o.d.enerji * 45) / 100]; });
  function ort(a, b, p) { return Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]) + p) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]) + p); }
  var aday = n.map(function (o, i) {
    var w = o.ad.offsetWidth, h = o.ad.offsetHeight, x = nokta[i][0], y = nokta[i][1];
    return [[x + 13, y - h / 2], [x - 13 - w, y - h / 2], [x - w / 2, y + 12], [x - w / 2, y - 12 - h], [x - 9, y + 12], [x - 9, y - 12 - h], [x + 9 - w, y + 12], [x + 9 - w, y - 12 - h]].map(function (k, s) {
      if (s > 1) k[0] = Math.max(4, Math.min(W - 4 - w, k[0])); // üst/alt adlar kenardan içeri kayabilir
      var r = [k[0], k[1], k[0] + w, k[1] + h], c = s * 0.6;
      c += 5000 * (Math.max(0, 4 - r[0]) + Math.max(0, r[2] - W + 4) + Math.max(0, 4 - r[1]) + Math.max(0, r[3] - H + 4));
      nokta.forEach(function (q, j) { if (j !== i) c += 40 * ort(r, [q[0] - 9, q[1] - 9, q[0] + 9, q[1] + 9], 3); });
      sabit.forEach(function (q) { c += 40 * ort(r, q, 3); });
      return { r: r, c: c };
    });
  });
  var en = null, enC = Infinity;
  for (var bas = 0; bas < n.length; bas++) {
    var s = n.map(function () { return 0; }), top = 0;
    for (var tur = 0; tur < 6; tur++) for (var t = 0; t < n.length; t++) {
      var i = (t + bas) % n.length, m = Infinity, iyi = 0;
      aday[i].forEach(function (a, k) { var c = a.c; for (var j = 0; j < n.length; j++) if (j !== i) c += 40 * ort(a.r, aday[j][s[j]].r, 3); if (c < m) { m = c; iyi = k; } });
      s[i] = iyi;
    }
    for (var a = 0; a < n.length; a++) { top += aday[a][s[a]].c; for (var b = 0; b < a; b++) top += 40 * ort(aday[a][s[a]].r, aday[b][s[b]].r, 3); }
    if (top < enC) { enC = top; en = s; }
  }
  // Ad, 2px kenarlı 28px düğmenin iç köşesine göre konumlanır (merkezden 12px)
  n.forEach(function (o, i) { var r = aday[i][en[i]].r; o.ad.style.left = (r[0] - nokta[i][0] + 12) + 'px'; o.ad.style.top = (r[1] - nokta[i][1] + 12) + 'px'; });
}
kap.hidden = false; kumeSec(''); sec(0);
var sonW = 0; function yenile() { if (duzlem.clientWidth !== sonW) { sonW = duzlem.clientWidth; yerlestir(); } }
yenile(); if (window.ResizeObserver) new ResizeObserver(yenile).observe(duzlem); else addEventListener('resize', yenile);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(yerlestir);
