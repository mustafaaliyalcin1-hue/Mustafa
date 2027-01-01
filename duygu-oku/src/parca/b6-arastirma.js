var kok = DO.$('#b6-hesap'); if (!kok) return;
var el = DO.el, g = function (id) { return DO.$('#b6-' + id, kok); };

/* Ters standart normal dağılım: Acklam'ın rasyonel yaklaşımı (bağıl hata < 1,2e-9) */
function tersNormal(p) {
  var a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239],
    b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572],
    c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783],
    d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416], q, r;
  if (p > 0.97575) return -tersNormal(1 - p);
  if (p < 0.02425) { q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  q = p - 0.5; r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
function yukari(x) { return Math.ceil(x - 1e-9); }
function hesapla(v) {
  var s = { za: tersNormal(1 - v.a / 2), zb: tersNormal(v.g) };
  s.n0 = 2 * Math.pow(s.za + s.zb, 2) / (v.d * v.d);
  s.fr = 1 - v.r * v.r; s.n1 = s.n0 * s.fr;
  s.de = 1 + (v.m - 1) * v.i; s.n2 = s.n1 * s.de;
  s.n3 = s.n2 / (1 - v.k / 100);
  s.n = yukari(s.n3); s.sinif = yukari(s.n3 / v.m);
  return s;
}
function tr(x, b) { return x.toLocaleString('tr-TR', { minimumFractionDigits: b || 0, maximumFractionDigits: b || 0 }); }
function kisa(x) { return x.toLocaleString('tr-TR', { maximumFractionDigits: 3 }); }

var ALAN = { d: [0.05, 3], r: [0, 0.95], m: [2, 60, true], i: [0, 0.5], k: [0, 60] };
function degerler() {
  var v = { a: +g('a').value, g: +g('g').value }, tamam = true;
  Object.keys(ALAN).forEach(function (k) {
    var s = ALAN[k], gir = g(k), t = gir.value.trim().replace(',', '.'), x = /^(\d+\.?\d*|\.\d+)$/.test(t) ? +t : NaN,
      ok = x >= s[0] && x <= s[1] && (!s[2] || x % 1 === 0), h = DO.$('.b6-hata', gir.closest('.b6-g'));
    if (!ok) { tamam = false;
      if (!h) { h = el('p', { class: 'b6-hata kucuk', id: 'b6-' + k + '-h' }); (gir.closest('.b6-sayac') || gir).after(h); }
      h.textContent = kisa(s[0]) + ' ile ' + kisa(s[1]) + ' arasında bir ' + (s[2] ? 'tam sayı' : 'sayı') + ' yazın.';
      gir.setAttribute('aria-invalid', 'true');
    } else { if (h) h.remove(); gir.removeAttribute('aria-invalid'); }
    gir.setAttribute('aria-describedby', (ok ? '' : 'b6-' + k + '-h ') + 'b6-' + k + '-y');
    v[k] = x;
  });
  return tamam ? v : null;
}
function yaz(id, m) { if (g(id).textContent !== m) g(id).textContent = m; }
function ciz() {
  var v = degerler(); g('ayrinti').hidden = !v; g('uyari').hidden = true;
  if (!v) { yaz('n', '–'); yaz('t', '–'); yaz('s', '–'); yaz('ozet', 'Sonuç için işaretli kutuları düzeltin.'); return; }
  var s = hesapla(v), tam = s.sinif * v.m;
  yaz('n', tr(s.n)); yaz('t', tr(2 * s.n)); yaz('s', tr(2 * s.sinif));
  yaz('ozet', 'Her grupta ' + tr(s.sinif) + ' sınıf gerekir. Sınıflar bölünmeden alınırsa grup başına ' + tr(tam) + ', toplam ' + tr(2 * tam) + ' öğrenciyle başlanır.');
  if (s.sinif < 2) { g('uyari').hidden = false;
    yaz('uyari', 'Her grupta tek sınıf olursa programın etkisi o sınıfın ve öğretmenin etkisinden ayrılamaz. Hesap tek sınıfı yeterli gösterse de her gruba birden çok sınıf alınmalıdır.'); }
  var adim = [
    [el('div', {}, ['Temel sayı: 2 · (z', el('sub', {}, '1−α/2'), ' + z', el('sub', {}, '1−β'), ')² ÷ d²']), '2 · (' + tr(s.za, 3) + ' + ' + tr(s.zb, 3) + ')² ÷ ' + kisa(v.d) + '² = ' + tr(s.n0, 1)],
    ['Ön test kontrolü (ANCOVA): × (1 − r²)', tr(s.n0, 1) + ' × ' + tr(s.fr, 3) + ' = ' + tr(s.n1, 1)],
    ['Tasarım etkisi: × [1 + (m − 1) · ICC]', tr(s.n1, 1) + ' × [1 + ' + (v.m - 1) + ' · ' + kisa(v.i) + '] = ' + tr(s.n1, 1) + ' × ' + tr(s.de, 2) + ' = ' + tr(s.n2, 1)],
    ['Öğrenci kaybı: ÷ (1 − kayıp oranı)', tr(s.n2, 1) + ' ÷ ' + kisa(1 - v.k / 100) + ' = ' + tr(s.n3, 1) + ' → yukarı yuvarlanır: ' + tr(s.n)],
    ['Grup başına sınıf: ÷ m', tr(s.n3, 1) + ' ÷ ' + v.m + ' = ' + tr(s.n3 / v.m, 2) + ' → yukarı yuvarlanır: ' + tr(s.sinif)]];
  g('adim').replaceChildren.apply(g('adim'), adim.map(function (a) { return el('li', {}, [a[0], el('span', {}, a[1])]); }));
  var ic = [0, 0.05, 0.1, 0.15, 0.2, 0.25]; if (ic.indexOf(v.i) < 0) ic.push(v.i);
  var sat = ic.sort(function (a, b) { return a - b; }).map(function (i) { return { i: i, s: hesapla(Object.assign({}, v, { i: i })) }; }), ust = sat[sat.length - 1].s.n;
  g('icc').replaceChildren.apply(g('icc'), sat.map(function (x) { var sec = x.i === v.i;
    return el('tr', { class: sec ? 'b6-secili' : null }, [
      el('th', { scope: 'row' }, [x.i.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 3 }), sec ? el('small', {}, 'girilen') : null]),
      el('td', { 'aria-hidden': 'true' }, el('span', { class: 'b6-cubuk', style: 'width:' + (100 * x.s.n / ust).toFixed(1) + '%' })),
      el('td', {}, tr(x.s.n)), el('td', {}, tr(x.s.sinif))]); }));
}
var form = DO.$('form', kok);
/* Sayı kutuları: − / + düğmeleri ve ↑ ↓ tuşları (telefonda klavye açmadan denemek için) */
var ADIM = { d: 0.05, r: 0.05, m: 1, i: 0.01, k: 1 };
function oyna(k, yon) {
  var gir = g(k), s = ALAN[k], t = gir.value.trim().replace(',', '.'), x = /^(\d+\.?\d*|\.\d+)$/.test(t) ? +t : +gir.defaultValue.replace(',', '.');
  x = Math.min(s[1], Math.max(s[0], Math.round((x + yon * ADIM[k]) / ADIM[k] + yon * 1e-6) * ADIM[k]));
  gir.value = x.toLocaleString('tr-TR', { minimumFractionDigits: ADIM[k] < 1 ? 2 : 0, maximumFractionDigits: 2, useGrouping: false }); ciz();
}
Object.keys(ADIM).forEach(function (k) {
  var gir = g(k), ad = DO.$('label', gir.parentNode).textContent, kutu = el('div', { class: 'b6-sayac' });
  function dugme(yon) { var b = el('button', { type: 'button', class: 'ekran', tabindex: '-1', 'aria-label': ad + ': ' + (yon < 0 ? 'azalt' : 'artır') }, DO.ikon(yon < 0 ? 'minus' : 'plus'));
    b.addEventListener('click', function () { oyna(k, yon); }); return b; }
  gir.before(kutu); kutu.append(dugme(-1), gir, dugme(1));
  gir.addEventListener('keydown', function (e) { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); oyna(k, e.key === 'ArrowUp' ? 1 : -1); } });
});
form.addEventListener('input', ciz); form.addEventListener('change', ciz);
form.addEventListener('submit', function (e) { e.preventDefault(); });
g('sifirla').addEventListener('click', function () { form.reset(); ciz(); if (DO.bildir) DO.bildir('Örnek değerlere dönüldü.'); });
ciz();
