// NEFES FENERİ — fener nefesle parlar ve söner. Örnek etkinlik (biçim bu dosyadaki gibidir).
var KAPAK = '<svg viewBox="0 0 320 180"><defs><linearGradient id="nf-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#123a48"/><stop offset="1" stop-color="#3f7f86"/></linearGradient><radialGradient id="nf-i"><stop offset="0" stop-color="#ffe3a3"/><stop offset=".35" stop-color="#ffc76b" stop-opacity=".55"/><stop offset="1" stop-color="#ffc76b" stop-opacity="0"/></radialGradient></defs><rect width="320" height="180" fill="url(#nf-g)"/><path d="M0 132q40-10 80 0t80 0 80 0 80 0v48H0z" fill="#1d5560"/><circle cx="160" cy="84" r="86" fill="url(#nf-i)"/><path d="M136 62h48l7 48q-31 14-62 0z" fill="#ffcf7d"/><path d="M136 62h48l-4-9h-40z" fill="#8a4f2a"/><path d="M129 110q31 14 62 0l-3 9q-28 11-56 0z" fill="#8a4f2a"/><path d="M148 62l-3 52M172 62l3 52M160 62v55" stroke="#c98435" stroke-width="2" fill="none"/><path d="M152 53q8-22 16 0" stroke="#e8d9bb" stroke-width="2.5" fill="none"/><path d="M0 148q40-10 80 0t80 0 80 0 80 0v32H0z" fill="#174852"/><g fill="#ffe3a3" opacity=".8"><circle cx="52" cy="40" r="1.6"/><circle cx="96" cy="24" r="1.2"/><circle cx="246" cy="34" r="1.6"/><circle cx="286" cy="58" r="1.2"/><circle cx="222" cy="18" r="1"/></g></svg>';
// [ad, saniye, hedef parlaklık]
var DUZEN = { yumusak: { ad: 'Yumuşak', acik: 'Al 4, ver 6', a: [['Nefes al', 4, 1], ['Yavaşça ver', 6, 0]] }, kare: { ad: 'Kare', acik: 'Al 4, bekle 4, ver 4, bekle 4', a: [['Nefes al', 4, 1], ['Bekle', 4, 1], ['Nefes ver', 4, 0], ['Bekle', 4, 0]] }, kisa: { ad: 'Kısa', acik: 'Al 3, ver 3', a: [['Nefes al', 3, 1], ['Nefes ver', 3, 0]] } };
DO.atolye.ekle({
  id: 'nefes-feneri', ad: 'Nefes Feneri', oda: 'sakin', ikon: 'wind', sure: '2 dk', sira: 1, kapak: KAPAK,
  ozet: 'Fener nefesinle birlikte parlar, nefesinle birlikte söner.',
  kur: function (kok, a) {
    var el = a.el, duzen = 'yumusak', dur = null, tur = 0;
    kok.innerHTML = '<p class="giris">Rahat bir yere otur. Fener parlarken nefes al, sönerken ver. Başın dönerse ya da istemezsen bırak, normal nefesine dön.</p>' +
      '<div class="nf-sahne"><svg viewBox="0 0 400 300" role="img" aria-label="Nefesle parlayan bir fener"><defs><radialGradient id="nf-isik"><stop offset="0" stop-color="#ffe9b8"/><stop offset=".3" stop-color="#ffc76b" stop-opacity=".6"/><stop offset="1" stop-color="#ffc76b" stop-opacity="0"/></radialGradient></defs><path class="nf-su" d="M-300 232q50-12 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0v68H-300z"/><circle class="nf-isik" cx="200" cy="140" r="150" fill="url(#nf-isik)"/><g class="nf-fener"><path d="M160 104h80l12 80q-52 24-104 0z" fill="#ffcf7d"/><path d="M160 104h80l-7-15h-66z" fill="#8a4f2a"/><path d="M148 184q52 24 104 0l-5 14q-47 19-94 0z" fill="#8a4f2a"/><path d="M180 104l-5 88M220 104l5 88M200 104v94" stroke="#c98435" stroke-width="3" fill="none"/></g><path class="nf-su on" d="M-300 256q50-12 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0v44H-300z"/></svg><p class="nf-soz" role="status" aria-live="polite"></p></div>';
    var soz = kok.querySelector('.nf-soz'), fener = kok.querySelector('.nf-fener'), isik = kok.querySelector('.nf-isik');
    function goster(p) { isik.style.opacity = .25 + p * .75; isik.setAttribute('r', a.sakin ? 140 : 95 + p * 65); fener.style.transform = a.sakin ? '' : 'scale(' + (.86 + p * .22) + ')'; }
    var basla = el('button', { type: 'button', class: 'dugme', onclick: function () { if (dur) durdur(); else yurut(); } });
    function yaz(m) { if (soz.textContent !== m) soz.textContent = m; }
    function durdur() { if (dur) dur(); dur = null; basla.textContent = 'Başla'; goster(.35); yaz('Hazır olunca başla.'); if (tur >= 2) a.bitir({ baslik: 'Fener yandı', metin: tur + ' nefes boyunca burada durdun. Şimdi bedeninde bir fark var mı? Olmasa da olur.', duygular: ['Rahatlama'] }); tur = 0; }
    function yurut() {
      var A = DUZEN[duzen].a, i = 0, t0 = 0, p0 = .35; basla.textContent = 'Bitir'; yaz(A[0][0]); a.nota(392, 1.6, { guc: .06 });
      dur = a.kare(function (t) { var s = A[i], k = Math.min(1, (t - t0) / s[1]), y = k * k * (3 - 2 * k); goster(p0 + (s[2] - p0) * y); if (k >= 1) { p0 = s[2]; t0 = t; i = (i + 1) % A.length; if (!i) tur++; yaz(A[i][0]); a.nota(A[i][2] ? 392 : 294, 1.6, { guc: .06 }); } });
    }
    var sec = el('fieldset', { class: 'nf-duzen' }, [el('legend', {}, 'Ritim')].concat(Object.keys(DUZEN).map(function (k) { return el('label', {}, [el('input', { type: 'radio', name: 'nf-d', value: k, checked: k === duzen, onchange: function () { duzen = k; if (dur) { dur(); dur = null; yurut(); } } }), el('span', {}, [el('strong', {}, DUZEN[k].ad), el('small', {}, DUZEN[k].acik)])]); })));
    kok.append(el('div', { class: 'at-dugmeler nf-orta' }, basla), sec); durdur();
    return function () { /* a.kare, a.sonra, a.dinle kendiliğinden temizlenir; başka bir şey açtıysan burada kapat */ };
  }
});
