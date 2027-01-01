var $ = DO.$, el = DO.el, kok = $('#evren'), tuval = $('#ev-tuval'), giris = $('#ev-giris'), panel = $('#ev-panel'), ic = $('#ev-ic'), baslik = $('#ev-ad'), kumeY = $('#ev-kume'), geri = $('#ev-geri'), secici = $('#ev-adalar'), etk = $('#ev-etiketler'), sayfa = $('#ev-sayfa'), kat = $('#ev-dunya'), yuzey = $('#ev-yuzey'), golge = $('.ev-golge', kok);
if (!kok) return;
var sakin = matchMedia('(prefers-reduced-motion: reduce)'), cekim = /[?&]cekim/.test(location.search), hafif = !cekim && (matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 8) < 4);
var D = null; try { D = DO.dunya(tuval, { hafif: hafif }); } catch (e) { console.warn('3B sahne açılamadı', e); }

/* ---------- Durum: '' genel, {ada}, {ada, duygu} ---------- */
var durum = { ada: null, duygu: null }, dalis = null, W = 1, H = 1, dar = false;
function bilgi(k) { return DO.adalar.find(function (a) { return a.kume === k; }); }
DO.adalar.forEach(function (a) { secici.append(el('button', { type: 'button', 'data-kume': a.kume, onclick: function () { git(a.kume); } }, [el('span', { class: 'nokta', 'aria-hidden': 'true' }), a.ad])); });

function git(k, ad, odaklama) {
  if (dalis) return;
  durum = { ada: k || null, duygu: ad || null };
  kok.classList.toggle('odakta', !!k); panel.hidden = !k;
  DO.$$('button', secici).forEach(function (b) { var s = b.dataset.kume === k; if (s) { b.setAttribute('aria-current', 'true'); var o = b.offsetLeft - (secici.clientWidth - b.offsetWidth) / 2; secici.scrollTo({ left: o, behavior: sakin.matches ? 'auto' : 'smooth' }); } else b.removeAttribute('aria-current'); });
  if (k) { panelCiz(k, ad); panel.style.animation = 'none'; void panel.offsetWidth; panel.style.animation = ''; if (!odaklama) baslik.focus({ preventScroll: true }); }
  if (!odaklama && window.scrollY > innerHeight * .3 && !kok.classList.contains('tam')) window.scrollTo({ top: 0 });
  hedefle(); if (DO.ses) { DO.ses.ortam(k || null); DO.ses.anlat(ad ? null : k); } uyan();
}
function panelCiz(k, ad) {
  var a = bilgi(k), d = ad && DO.duygu(ad); panel.dataset.kume = k; ic.textContent = '';
  $('span', geri).textContent = d ? a.ad : 'Bütün adalar'; baslik.textContent = d ? d.ad : a.ad;
  kumeY.replaceChildren(el('span', { class: 'nokta', 'aria-hidden': 'true' }), d ? d.kisa : DO.kumeler[k]);
  if (!d) { ic.append(el('p', { class: 'ev-metin' }, a.soz), el('div', { class: 'ev-duygular', role: 'group', 'aria-label': a.ad + ' duyguları' }, DO.duygular.filter(function (x) { return x.kume === k; }).map(function (x) { return el('button', { type: 'button', onclick: function () { git(k, x.ad); } }, [DO.ikon(x.ikon), x.ad]); }))); return; }
  var ekle = el('button', { type: 'button', class: 'ev-dugme ikincil', onclick: function () { if (DO.defter.var(d.ad)) return; DO.defter.ekle(d.ad, 'evren'); isaret(); if (DO.ses) DO.ses.cal('fener', .7); DO.bildir(d.ad + ' defterine eklendi. Ağaçta bir fener yandı.'); } });
  function isaret() { var v = DO.defter.var(d.ad); ekle.textContent = v ? 'Defterinde' : 'Deftere ekle'; if (v) ekle.setAttribute('aria-disabled', 'true'); }
  isaret();
  ic.append(el('p', { class: 'ev-metin' }, d.tanim), el('p', { class: 'ev-ornek' }, d.ornek), el('div', { class: 'ev-eylem' }, [el('button', { type: 'button', class: 'ev-dugme', onclick: function () { dal(d); } }, [DO.ikon('book-open'), 'Öyküsünü oku']), ekle]));
}
geri.addEventListener('click', geriGit);
function geriGit() { var k = durum.ada; if (durum.duygu) git(k); else { git(null); var b = $('[data-kume=' + k + ']', secici); if (b) b.focus({ preventScroll: true }); } }
function tam(ac) { var b = $('#ev-tam'); if (kok.classList.contains('tam') === ac) return; kok.classList.toggle('tam', ac); kat.classList.toggle('tam', ac); document.body.classList.toggle('ev-kilit', ac); b.setAttribute('aria-pressed', String(ac)); b.setAttribute('aria-label', ac ? 'Tam ekrandan çık' : 'Tam ekran gez'); b.replaceChildren(ac ? DO.ikon('minimize') : DO.ikon('maximize')); DO.$$('body>*').forEach(function (x) { if (x !== kok && x !== kat && x !== sayfa && x.tagName !== 'SCRIPT' && x.tagName !== 'STYLE') x.inert = ac; }); boyutla(); }
$('#ev-tam').addEventListener('click', function () { tam(!kok.classList.contains('tam')); });
$('#ev-gez').addEventListener('click', function () { git('umut'); });
document.addEventListener('keydown', function (e) { if (e.key !== 'Escape' || e.defaultPrevented) return; if (kok.contains(document.activeElement) && durum.ada) geriGit(); else if (kok.classList.contains('tam')) tam(false); });

/* ---------- Kitaba dalış → oturum ---------- */
function oturumaGec(d) {
  var o = DO.oturum.al(), p = { duygu: d.ad, belirsiz: false, adim: 1 }, pr = $('#oturum-uygulama');
  if (o.duygu !== d.ad) { p.once = 0; p.sonra = 0; p.sonraSecildi = false; p.hikaye = ''; }
  tam(false); git(null, null, true); DO.oturum.koy(p); if (pr) pr.scrollIntoView({ block: 'start', behavior: 'instant' });
}
function dal(d) {
  if (dalis) return;
  if (!D || sakin.matches) { oturumaGec(d); return; }
  dalis = { t: 0, d: d }; kok.classList.add('sade', 'dalista'); if (DO.ses) DO.ses.cal('sayfa', .7); uyan();
  hedef = { x: 0, y: .5, z: .55, yaw: yakinAci(K.yaw, .0), pit: 1.12, uz: 1.7, ox: 0, oy: 0 };
}
function dalisBitti() { var d = dalis.d; dalis = null; kok.classList.remove('sade', 'dalista'); oturumaGec(d); Object.assign(K, hedef); setTimeout(function () { sayfa.classList.remove('acik'); }, 60); }

if (!D) { kok.classList.add('sade', 'duz'); document.documentElement.classList.add('duz-dunya'); return; }

/* ---------- Kamera ---------- */
var K = { x: 0, y: 1.6, z: 0, yaw: .1, pit: .5, uz: 60, ox: 0, oy: 0 }, hedef = Object.assign({}, K), serbest = { yaw: .42, pit: .2, yakin: 1 }, zaman = 0, son = 0, gorunur = true, istek = 0, tutma = null, sonDokunus = -9;
function yakinAci(a, b) { var p = Math.PI * 2; return b + Math.round((a - b) / p) * p; }
function adaBul(k) { return D.adalar.find(function (a) { return a.kume === k; }); }
function hedefle() {
  if (!D) return;
  var tm = kok.classList.contains('tam'), a = durum.ada && adaBul(durum.ada);
  if (a) { var o = durum.duygu && a.kureler.find(function (x) { return x.ad === durum.duygu; }), p = a.grup.position, yn = o ? o.u * .3 : 0, kay = o ? o.u * (dar ? 1.9 : 2.7) : 0;
    hedef = { x: p.x + Math.cos(a.aci) * kay, y: a.taban + (o ? 1.55 : 1.05), z: p.z - Math.sin(a.aci) * kay, yaw: yakinAci(K.yaw, a.aci + yn), pit: dar ? .2 : .24, uz: dar ? (o ? 12.4 : 13.6) : (o ? 7.9 : W < 1200 ? 10.3 : 9.4), ox: dar ? 0 : -.2, oy: dar ? .19 : -.02 }; }
  else hedef = { x: 0, y: dar ? 1.1 : 1.0, z: 0, yaw: serbest.yaw, pit: serbest.pit, uz: (dar ? 34 : tm ? 32 : 37) * serbest.yakin, ox: dar || tm ? 0 : -.195, oy: dar && !tm ? -.13 : -.015 };
}
function boyutla() {
  if (!D) return;
  W = kat.clientWidth; H = kat.clientHeight; if (!W || !H) return; dar = W < 761; D.yerles(dar ? 7.4 : 9.6);
  D.boyut(W, H, oran()); hedefle(); uyan();
}
var kalite = 1; function oran() { return cekim ? devicePixelRatio : Math.max(.7, Math.min(devicePixelRatio || 1, hafif ? 1.75 : 2) * kalite); }
new ResizeObserver(boyutla).observe(kat);

/* Sürükle: döndür. Kısa dokunuş: en yakın ada ya da küre. */
var parmak = new Map(), ara = 0;
yuzey.addEventListener('pointerdown', function (e) { parmak.set(e.pointerId, e); if (parmak.size === 1) { tutma = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() }; } else tutma = null; try { yuzey.setPointerCapture(e.pointerId); } catch (h) { /* bırakılmış parmak */ } yuzey.classList.add('tutuldu'); ara = 0; });
yuzey.addEventListener('pointermove', function (e) {
  if (!parmak.has(e.pointerId)) return; parmak.set(e.pointerId, e);
  if (parmak.size === 2 && !durum.ada) { var p = Array.from(parmak.values()), m = Math.hypot(p[0].clientX - p[1].clientX, p[0].clientY - p[1].clientY); if (ara) yakinlas(ara / m); ara = m; return; }
  if (!tutma || dalis) return; var dx = e.clientX - tutma.x, dy = e.clientY - tutma.y; tutma.x = e.clientX; tutma.y = e.clientY; sonDokunus = zaman;
  if (durum.ada) { hedef.yaw -= dx * .005; var a = adaBul(durum.ada), m2 = yakinAci(hedef.yaw, a.aci); hedef.yaw = Math.max(m2 - .85, Math.min(m2 + .85, hedef.yaw)); }
  else { serbest.yaw -= dx * .006; if (e.pointerType === 'mouse' || kok.classList.contains('tam')) serbest.pit = Math.max(.08, Math.min(.85, serbest.pit + dy * .004)); hedefle(); }
  uyan();
});
function yakinlas(k) { serbest.yakin = Math.max(.55, Math.min(1.35, serbest.yakin * k)); hedefle(); uyan(); }
function birak(e) {
  parmak.delete(e.pointerId); if (!parmak.size) yuzey.classList.remove('tutuldu');
  if (e.type === 'pointerup' && tutma && !dalis && Math.hypot(e.clientX - tutma.x0, e.clientY - tutma.y0) < 9 && performance.now() - tutma.t < 500) {
    var b = kat.getBoundingClientRect(), s = yakin(e.clientX - b.left, e.clientY - b.top); if (s) git(s[0], s[1]);
  } tutma = null;
}
yuzey.addEventListener('pointerup', birak); yuzey.addEventListener('pointercancel', birak);
yuzey.addEventListener('wheel', function (e) { if (!kok.classList.contains('tam') || durum.ada) return; e.preventDefault(); yakinlas(Math.exp(e.deltaY * .001)); }, { passive: false });
function yakin(x, y) {
  var en = null, m = 1e9, a = durum.ada && adaBul(durum.ada);
  if (a) { a.kureler.forEach(function (o) { var p = ekran(o.grup, 0), u = Math.hypot(p.x - x, p.y - y); if (u < 46 && u < m) { m = u; en = [a.kume, o.ad]; } }); if (en) return en; }
  D.adalar.forEach(function (b) { if (b === a) return; var p = ekran(b.grup, .6), q = H * 3.0 / p.uz, u = Math.hypot(p.x - x, p.y - y); if (p.on && u < q && p.uz < m) { m = p.uz; en = [b.kume]; } }); return en;
}
function ekran(o, dy) { return D.ekran(o, dy, W, H); }

/* ---------- Adlar ---------- */
var adEt = D.adalar.map(function (a) { var b = el('button', { type: 'button', tabindex: '-1', onclick: function () { git(a.kume); } }, a.bilgi.ad); etk.append(b); return b; }),
  kuEt = D.kureler.map(function (o) { var b = el('button', { type: 'button', tabindex: '-1', class: 'gizli', onclick: function () { git(o.ada.kume, o.ad); } }, o.ad); etk.append(b); return b; }), sol = 0;
function koyEt(b, p, op) { var g = op < .04 || !p.on; b.classList.toggle('gizli', g); if (g) return; if (!b.gen) b.gen = b.offsetWidth; var x = Math.max(6 + b.gen / 2, Math.min(W - 6 - b.gen / 2, p.x)); b.style.opacity = op.toFixed(2); b.style.transform = 'translate(' + (x - b.gen / 2).toFixed(1) + 'px,' + (p.y - 16).toFixed(1) + 'px)'; }
function etiketle() {
  var sf = kok.classList.contains('tam') ? 1 : Math.max(0, 1 - Math.max(0, kat.getBoundingClientRect().top - kok.getBoundingClientRect().top) / (H * .22)), HB = kok.clientHeight; if (yer) sf = 0; if (sf !== etk.sf) { etk.sf = sf; etk.style.opacity = sf; golge.style.opacity = sf; etk.style.visibility = sf ? '' : 'hidden'; } if (!sf) return;
  var tm = kok.classList.contains('tam'), engelX = !dar && !tm ? kok.querySelector('.ev-sutun').offsetLeft + kok.querySelector('.ev-sutun').offsetWidth : 0, engelY = dar && !tm ? giris.offsetTop + giris.offsetHeight + 18 : 0;
  var yerler = D.adalar.map(function (a) { return ekran(a.grup, -1.15); }), orta = yerler.reduce(function (t, q) { return t + q.x / yerler.length; }, 0);
  D.adalar.forEach(function (a, i) { var p = yerler[i], op = durum.ada ? 0 : Math.max(0, Math.min(1, (K.uz + 5 - p.uz) / 6)); op = Math.max(op, durum.ada || dar ? 0 : .72); if (p.x - 70 < engelX && engelX) op = 0; if (p.y < engelY || p.y > HB - 104) op = 0; if (K.uz > hedef.uz + 9) op = 0; if (p.x < 10 || p.x > W - 10) op = 0;
    // Arkadaki adanın adı, önünde duran başka adanın (ya da ortadaki kitabın) üstüne yazılmasın
    if (p.uz > K.uz + 5) op *= Math.max(0, Math.min(1, Math.abs(p.x - orta) / (H / K.uz) - 4.6));
    yerler.forEach(function (q, j) { if (j === i || !q.on || q.uz > p.uz - 3) return; var b = H / q.uz, dx = Math.abs(q.x - p.x) / (b * 3.6), dy = (q.y - p.y) / b; if (dy > -.8 && dy < 6.6) op *= Math.max(0, Math.min(1, (dx - .75) * 4)); });
    koyEt(adEt[i], p, op); });
  D.kureler.forEach(function (o, i) { var b = kuEt[i]; if (o.ada.odak < .6) { b.classList.add('gizli'); return; } var p = ekran(o.grup, -.42 - o.sec * .1); b.classList.toggle('secili', durum.duygu === o.ad); var disi = durum.duygu !== o.ad && (p.x < 14 || p.x > W - 14); koyEt(b, p, disi || p.x < engelX + 20 && engelX ? 0 : (o.ada.odak - .6) / .4 * (durum.duygu && durum.duygu !== o.ad ? (dar ? 0 : .75) : 1)); });
}

/* ---------- Sayfa boyunca yolculuk: her bölümün kendi yeri, havası ve sesi ---------- */
// u: bölüm içindeki ilerleme 0..1; kamera okurken de yavaşça yer değiştirir
function adada(k, o) { return function (u) { var a = adaBul(k), p = a.grup.position; o = o || {}; return { x: p.x, y: a.taban + (o.y || .95), z: p.z, yaw: a.aci + (o.don || 0) + (u - .3) * 1.1, pit: (o.pit || .17) + u * .12, uz: (dar ? 13.2 : 9.8) * (o.uz || 1), oy: dar ? .06 : .05 }; }; }
var YOL = [
  ['kapak', 'genel', null, function (u) { return { x: 0, y: 1.0, z: .2, yaw: .1 + u * .7, pit: .42 - u * .1, uz: dar ? 13 : 9.5, oy: .04 }; }],
  ['ozet-analiz', 'gece', 'kesif', function (u) { return { x: 0, y: 1.8, z: 0, yaw: D.ayYon - Math.PI + .1 + u * .5, pit: .015 + u * .1, uz: dar ? 34 : 27, oy: .06 }; }],
  ['uygulamali-prototip', '', '', function (u) { var o = DO.duygu(DO.oturum.al().duygu); return adada(o ? o.kume : 'umut')(u); }],
  ['sinif-panosu', 'bag', 'bag', adada('bag', { uz: 1.25, y: 1.3 })],
  ['kuramsal-tutarlilik', 'genel', 'umut', function (u) { return { x: 0, y: 2.5, z: 0, yaw: 5.6 + u * 1.4, pit: .1 + u * .2, uz: dar ? 15 : 11.5, oy: .03 }; }],
  ['metin-havuzu', 'kendilik', 'kendilik', adada('kendilik')],
  ['arayuz-gunluk', 'bag', 'bag', adada('bag')],
  ['oyunla-ogrenme', 'kesif', 'kesif', adada('kesif', { uz: 1.1, y: 1.25, pit: .1 })],
  ['duygu-atolyesi', 'umut', 'umut', function (u) { return D.atolye ? D.atolye(u, dar) : adada('umut', { uz: 1.15, y: 1.3, don: .3 })(u); }],
  ['etik', 'gerilim', 'gerilim', adada('gerilim', { uz: 1.15, y: 1.4 })],
  ['arastirma-deseni', 'gece', 'kesif', function (u) { var p = D.balina.position; return { x: p.x, y: (D.balina.ty || p.y) + .3, z: p.z, yaw: D.balina.aci + .55 - u * 1.2, pit: .1 + u * .12, uz: dar ? 13.5 : 10, oy: .05 }; }],
  ['takvim', 'umut', 'umut', adada('umut')],
  ['riskler', 'ofke', 'ofke', adada('ofke', { uz: 1.08, y: 1.15 })],
  ['eylem', 'umut', 'umut', function (u) { return { x: 0, y: -1.2, z: 0, yaw: 2.2 + u, pit: -.05 + u * .2, uz: dar ? 30 : 22, oy: .02 }; }],
  ['kaynakca', 'bag', 'bag', function (u) { return { x: 0, y: .7, z: .3, yaw: -.35 + u * .5, pit: .55, uz: dar ? 11 : 8, oy: .04 }; }],
  ['son', 'gece', 'kesif', function () { return { x: 0, y: 1.6, z: 0, yaw: 1.2 + zaman * .02, pit: .16, uz: dar ? 34 : 29, oy: .04 }; }]
].map(function (a) { var e = a[0] === 'son' ? $('footer.alt') : document.getElementById(a[0]); return { ad: a[0], hava: a[1], ses: a[2], poz: a[3], e: e, y: e && $('.yaprak', e) }; }).filter(function (a) { return a.e; });
var yer = null, hava = 'genel', seferUz = 0;
function bul() {
  if (dalis || kok.classList.contains('tam') || kok.getBoundingClientRect().bottom > innerHeight * .5) return null;
  var h = innerHeight, y = YOL[0]; YOL.forEach(function (a) { if (a.e.offsetParent && a.e.getBoundingClientRect().top < h * .62) y = a; }); return y;
}
function ortulu() { if (!yer || !yer.y || W > 960) return false; var r = yer.y.getBoundingClientRect(); return r.top <= 0 && r.bottom >= innerHeight; }
function bak() {
  var y = bul(), o = y && y.ad === 'uygulamali-prototip' ? DO.duygu(DO.oturum.al().duygu) : null, hv = y ? y.hava || (o ? o.kume : 'umut') : durum.ada || 'genel';
  if (y !== yer) { yer = y; D.balina.izle = !!y && y.ad === 'arastirma-deseni'; if (!y) hedefle(); else if (y.ad === 'arastirma-deseni' && DO.ses) DO.ses.cal('balina', .55); if (DO.ses && y) DO.ses.anlat(null); }
  hava = hv; if (DO.ses) DO.ses.ortam(y ? (y.ses === '' ? hv : y.ses) : durum.ada);
  if (!y) return; var r = y.e.getBoundingClientRect(), u = Math.max(0, Math.min(1, (innerHeight * .62 - r.top) / (r.height + 1))), p = y.poz(sakin.matches ? .2 : u);
  p.yaw = yakinAci(K.yaw, p.yaw); p.ox = 0; hedef = p;
}
// Uzun geçişte kamera önce yükselip geri çekilir, sonra iner: adaların içinden geçmez
function yay() { var d = dalis || sakin.matches ? 0 : Math.hypot(hedef.x - K.x, hedef.z - K.z), k = Math.min(1, d / 11); if (!yer || k < .02) return K; return Object.assign({}, K, { uz: K.uz + k * 13, pit: K.pit + k * .22 }); }

/* ---------- Kare ---------- */
function kare(dt) {
  zaman += dt; bak(); var h = sakin.matches ? 1 : 1 - Math.exp(-dt * (dalis ? 2.1 : 2.6));
  if (!yer && !durum.ada && !dalis && !tutma && !sakin.matches && zaman - sonDokunus > 3) { serbest.yaw += dt * .03; hedef.yaw = serbest.yaw; }
  ['x', 'y', 'z', 'yaw', 'pit', 'uz', 'ox', 'oy'].forEach(function (k) { K[k] += (hedef[k] - K[k]) * h; });
  if (!yer && !durum.ada && !dalis && Math.abs(serbest.yaw - K.yaw) > Math.PI) { serbest.yaw = yakinAci(K.yaw, serbest.yaw); hedef.yaw = serbest.yaw; }
  D.adalar.forEach(function (a) { a.odak += ((durum.ada === a.kume && !dalis && !yer ? 1 : 0) - a.odak) * h; }); D.kureler.forEach(function (o) { o.sec += ((durum.duygu === o.ad ? 1 : 0) - o.sec) * h; });
  D.hava(hava, sakin.matches ? 1 : 1 - Math.exp(-dt * 1.3)); D.canlandir(sakin.matches ? 4 : zaman, dt); D.kamera.setViewOffset(W, H, K.ox * W, K.oy * H, W, H); D.bak(yay()); D.kamera.updateMatrixWorld(); D.ciz(); etiketle();
  if (!tuval.classList.contains('hazir')) tuval.classList.add('hazir');
  if (dalis) { dalis.t += dt; if (dalis.t > 1.25) sayfa.classList.add('acik'); if (dalis.t > 1.85) dalisBitti(); }
}
/* Yavaş cihazda çözünürlüğü düşür */
var olcu = 0, kac = 0;
function olc(ms) { if (cekim || ms > 400) return; olcu += ms; if (++kac < 40) return; var o = olcu / kac; olcu = kac = 0; if (o > 27 && kalite > .5) { kalite *= .82; boyutla(); } }
function dongu(z) {
  istek = 0; if (document.hidden || document.documentElement.classList.contains('at-acik')) return; var ms = z - (son || z - 16);
  if (yer && ms < 30) { istek = requestAnimationFrame(dongu); return; } // okurken 30 kare/sn yeter
  son = z; var ortu = ortulu(), man = manzaraAcik();
  if (man && z - manZ > 90) { manzaraCiz(Math.min(.1, (z - manZ) / 1000)); manZ = z; kare(0); }
  if (!ortu) { if (!yer) olc(ms); kare(Math.min(.05, ms / 1000)); }
  if (sakin.matches) { if (Math.abs(K.uz - hedef.uz) > .01) istek = requestAnimationFrame(dongu); }
  else if (!ortu || man) istek = requestAnimationFrame(dongu); // yaprak ekranı tümüyle örtünce durur; kaydırınca uyanır
}
function uyan() { if (D && !cekim && !istek) { son = 0; istek = requestAnimationFrame(dongu); } }
addEventListener('scroll', uyan, { passive: true });
document.addEventListener('visibilitychange', function () { if (!document.hidden) uyan(); });
tuval.addEventListener('webglcontextlost', function (e) { e.preventDefault(); kok.classList.add('sade'); tuval.classList.remove('hazir'); D.ciz = function () {}; });

/* ---------- Oturumun üstündeki manzara: aynı sahne, seçilen duygunun adası ---------- */
var man = $('#pr-manzara'), manX = man && man.getContext('2d'), manG = false, manZ = 0;
function manzaraAcik() { return man && !man.hidden && manG; }
function manzaraCiz(dt) {
  var o = DO.duygu(DO.oturum.al().duygu); if (!o) return; var a = adaBul(o.kume), w = man.clientWidth, h = man.clientHeight, q = Math.min(devicePixelRatio || 1, hafif ? 1.5 : 2); if (!w) return;
  zaman += dt; if (man.width !== Math.round(w * q) || man.height !== Math.round(h * q)) { man.width = Math.round(w * q); man.height = Math.round(h * q); }
  D.adalar.forEach(function (b) { b.odak = 0; }); D.kureler.forEach(function (k) { k.sec = k.ad === o.ad ? 1 : 0; }); D.canlandir(sakin.matches ? 4 : zaman, dt);
  var p = a.grup.position, g = tuval.width / W; D.bak({ x: p.x, y: a.taban + 1.2, z: p.z, yaw: a.aci + Math.sin(zaman * .12) * .22, pit: .15, uz: 6.6 }); D.kose(w, h, W, H); manX.drawImage(tuval, 0, tuval.height - h * g, w * g, h * g, 0, 0, man.width, man.height);
}
if (man) {
  new IntersectionObserver(function (g) { manG = g[0].isIntersecting; uyan(); }).observe(man);
  var manYaz = function (o) { var v = !!DO.duygu(o.duygu) && (o.adim < 2 || o.adim === 5); if (man.hidden === v) man.hidden = !v; if (v) uyan(); }; DO.oturum.on(manYaz); manYaz(DO.oturum.al());
}

function fener() { D.fener(DO.defter.kelimeler().length); uyan(); } DO.defter.on(fener); fener();
boyutla(); Object.assign(K, hedef); K.uz = sakin.matches ? hedef.uz : hedef.uz * 1.45; K.pit = .5; K.yaw = hedef.yaw - .5;
// Çekim ve sınama için
DO.evren = { D: D, yer: function () { return yer && yer.ad; }, git: git, kare: kare, dal: dal, tam: tam, durum: function () { return durum; }, K: K, serbest: serbest, manzara: manzaraCiz, koy: function (k) { Object.assign(K, k); Object.assign(hedef, k); } };
