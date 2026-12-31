// NEFES FENERİ — fener nefesle parlar ve söner. Örnek etkinlik (biçim bu dosyadaki gibidir).
var KAPAK = '<svg viewBox="0 0 320 180"><defs><linearGradient id="nf-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#123a48"/><stop offset="1" stop-color="#3f7f86"/></linearGradient><radialGradient id="nf-i"><stop offset="0" stop-color="#ffe3a3"/><stop offset=".35" stop-color="#ffc76b" stop-opacity=".55"/><stop offset="1" stop-color="#ffc76b" stop-opacity="0"/></radialGradient></defs><rect width="320" height="180" fill="url(#nf-g)"/><path d="M0 132q40-10 80 0t80 0 80 0 80 0v48H0z" fill="#1d5560"/><circle cx="160" cy="84" r="86" fill="url(#nf-i)"/><path d="M136 62h48l7 48q-31 14-62 0z" fill="#ffcf7d"/><path d="M136 62h48l-4-9h-40z" fill="#8a4f2a"/><path d="M129 110q31 14 62 0l-3 9q-28 11-56 0z" fill="#8a4f2a"/><path d="M148 62l-3 52M172 62l3 52M160 62v55" stroke="#c98435" stroke-width="2" fill="none"/><path d="M152 53q8-22 16 0" stroke="#e8d9bb" stroke-width="2.5" fill="none"/><path d="M0 148q40-10 80 0t80 0 80 0 80 0v32H0z" fill="#174852"/><g fill="#ffe3a3" opacity=".8"><circle cx="52" cy="40" r="1.6"/><circle cx="96" cy="24" r="1.2"/><circle cx="246" cy="34" r="1.6"/><circle cx="286" cy="58" r="1.2"/><circle cx="222" cy="18" r="1"/></g></svg>';
// [ad, saniye, hedef parlaklık]; tur: kaç nefeste kendiliğinden biter; ne: ne zaman işe yarar
var DUZEN = {
  yumusak: { ad: 'Yumuşak', acik: 'Al 4, ver 6', ne: 'Gergin ya da öfkeliyken yavaşlamak için.', tur: 6, a: [['Nefes al', 4, 1], ['Yavaşça ver', 6, 0]] },
  kare: { ad: 'Kare', acik: 'Al 4, tut 4, ver 4, bekle 4', ne: 'Sınavdan ya da sunumdan önce toparlanmak için.', tur: 4, a: [['Nefes al', 4, 1], ['Tut', 4, 1], ['Nefes ver', 4, 0], ['Bekle', 4, 0]] },
  kisa: { ad: 'Kısa', acik: 'Al 3, ver 3', ne: 'İlk kez deniyorsan ya da uzun nefes zor geliyorsa.', tur: 8, a: [['Nefes al', 3, 1], ['Nefes ver', 3, 0]] }
};
var HAZIR = ['Hazırlan', 3, .35];
// Bitince sorulan soru: [düğme, kapanış metni, deftere eklenebilecek sözcükler]
var SONRA = [
  ['Daha sakin', 'Nefesin yavaşlayınca bedenin de yavaşladı. Bu feneri istediğin yerde, ekran olmadan da yakabilirsin: gözünü kapat, içinden say.', ['Rahatlama']],
  ['Aynı gibi', 'Olabilir. Nefes her seferinde aynı etkiyi yapmaz. Başka bir ritmi ya da başka bir zamanı deneyebilirsin.', []],
  ['Hâlâ gergin', 'Bunu fark etmen de bir adım. Duygunun adını koymak, biraz yürümek ya da güvendiğin birine anlatmak da iyi gelebilir.', ['Tedirginlik', 'Kaygı']]
];
DO.atolye.ekle({
  id: 'nefes-feneri', ad: 'Nefes Feneri', oda: 'sakin', ikon: 'wind', sure: '2 dk', sira: 1, kapak: KAPAK,
  ozet: 'Fener nefesinle birlikte parlar, nefesinle birlikte söner.',
  kur: function (kok, a) {
    var el = a.el, kayit = a.yukle({}) || {}, duzen = DUZEN[kayit.duzen] ? kayit.duzen : 'yumusak', sesli = kayit.ses !== false, dur = null, tur = 0;
    kok.innerHTML = '<p class="giris">Rahat bir yere otur, omuzlarını bırak. Fener parlarken burnundan nefes al, sönerken yavaşça ver. Zorlamana gerek yok. Başın dönerse ya da istemezsen bırak, normal nefesine dön.</p>' +
      '<div class="nf-sahne"><svg viewBox="0 0 400 300" role="img" aria-label="Deniz üstünde, nefesle parlayıp sönen bir fener"><defs><radialGradient id="nf-isik"><stop offset="0" stop-color="#ffe9b8"/><stop offset=".3" stop-color="#ffc76b" stop-opacity=".6"/><stop offset="1" stop-color="#ffc76b" stop-opacity="0"/></radialGradient></defs><path class="nf-su" d="M-300 232q50-12 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0v68H-300z"/><circle class="nf-isik" cx="200" cy="140" r="150" fill="url(#nf-isik)"/><g class="nf-fener"><path d="M160 104h80l12 80q-52 24-104 0z" fill="#ffcf7d"/><path d="M160 104h80l-7-15h-66z" fill="#8a4f2a"/><path d="M148 184q52 24 104 0l-5 14q-47 19-94 0z" fill="#8a4f2a"/><path d="M180 104l-5 88M220 104l5 88M200 104v94" stroke="#c98435" stroke-width="3" fill="none"/></g><path class="nf-su on" d="M-300 256q50-12 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0v44H-300z"/></svg><p class="nf-tur" aria-hidden="true"></p><p class="nf-alt"><span class="nf-soz" role="status" aria-live="polite"></span><span class="nf-say" aria-hidden="true"></span></p></div>';
    var soz = kok.querySelector('.nf-soz'), say = kok.querySelector('.nf-say'), turY = kok.querySelector('.nf-tur'), fener = kok.querySelector('.nf-fener'), isik = kok.querySelector('.nf-isik');
    function goster(p) { isik.style.opacity = .25 + p * .75; isik.setAttribute('r', a.sakin ? 140 : 95 + p * 65); fener.style.transform = a.sakin ? '' : 'scale(' + (.86 + p * .22) + ')'; }
    function yaz(m) { if (soz.textContent !== m) soz.textContent = m; }
    function sayi(n) { n = n ? String(n) : ''; if (say.textContent !== n) say.textContent = n; }
    function turYaz() { turY.textContent = dur ? 'Nefes ' + Math.min(tur + 1, DUZEN[duzen].tur) + ' / ' + DUZEN[duzen].tur : ''; }
    function cal(hz, sn) { if (sesli) a.nota(hz, sn || 1.6, { guc: .06 }); }
    function sakla() { a.kaydet({ duzen: duzen, ses: sesli }); }
    function eskiyiSil() { var e = kok.querySelector('.nf-sor'), b = kok.querySelector('.at-bitis'); if (e) e.remove(); if (b) b.remove(); }
    var basla = el('button', { type: 'button', class: 'dugme', onclick: function () { if (dur) bitti(); else yurut(); } });
    var sesD = el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { sesli = !sesli; sesCiz(); sakla(); if (sesli) cal(392, .8); } });
    function sesCiz() { sesD.replaceChildren(sesli ? a.ikon('volume-2') : a.ikon('volume-x'), sesli ? 'Ses açık' : 'Ses kapalı'); sesD.setAttribute('aria-pressed', String(sesli)); }
    function hazir(m) { if (dur) dur(); dur = null; tur = 0; basla.replaceChildren(a.ikon('play'), 'Başla'); goster(.35); sayi(0); turYaz(); yaz(m || 'Hazır olunca başla.'); }
    // Bitir düğmesi ya da hedef nefes sayısı: en az iki nefes alındıysa “nasılsın” sorusu, sonra kapanış kartı
    function bitti() {
      var n = tur, d = DUZEN[duzen]; if (n < 2) { hazir('Durdu. Hazır olunca yeniden başla.'); return; }
      hazir('Fener yandı.'); cal(262, 2.4);
      var kutu = el('section', { class: 'nf-sor', tabindex: '-1', 'aria-labelledby': 'nf-sor-b' }, [el('h3', { id: 'nf-sor-b' }, 'Fener yandı'), el('p', {}, n + ' nefes boyunca fenerle birlikte kaldın. Şimdi bedenin nasıl?'),
        el('div', { class: 'at-dugmeler' }, SONRA.map(function (s) { return el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { kutu.remove(); a.bitir({ baslik: s[0] === 'Daha sakin' ? 'Fener artık sende' : 'Bugünlük bu kadar', metin: s[1], duygular: s[2], not: 'Nefes Feneri: ' + d.ad + ' ritimle ' + n + ' nefes aldım. Sonrasında: ' + s[0].toLocaleLowerCase('tr') + '.' }); } }, s[0]); }))]);
      kok.append(kutu); kutu.focus({ preventScroll: true }); kutu.scrollIntoView({ block: 'nearest', behavior: a.sakin ? 'auto' : 'smooth' });
    }
    function yurut() {
      var d = DUZEN[duzen], A = d.a, i = -1, t0 = 0, p0 = .35, s = HAZIR; eskiyiSil(); tur = 0; basla.replaceChildren(a.ikon('square'), 'Bitir'); yaz(s[0]); if (sesli) a.sesAc();
      dur = a.kare(function (t) {
        var k = Math.min(1, (t - t0) / s[1]), y = k * k * (3 - 2 * k); goster(p0 + (s[2] - p0) * y); sayi(Math.max(1, Math.ceil(s[1] - (t - t0))));
        if (k < 1) return; p0 = s[2]; t0 = t; i = (i + 1) % A.length; if (!i && s !== HAZIR) tur++;
        if (tur >= d.tur) { bitti(); return false; }
        s = A[i]; yaz(s[0]); turYaz(); cal(s[2] ? 392 : 294);
      }); turYaz();
    }
    var ipucu = el('p', { class: 'nf-ne kucuk soluk' });
    function ipucuYaz() { var d = DUZEN[duzen], sn = d.a.reduce(function (n, x) { return n + x[1]; }, 0) * d.tur; ipucu.textContent = d.ne + ' ' + d.tur + ' nefes, yaklaşık ' + (sn < 55 ? sn + ' saniye' : Math.round(sn / 60) + ' dakika') + ' sürer; istediğin an bitirebilirsin.'; }
    var sec = el('fieldset', { class: 'nf-duzen' }, [el('legend', {}, 'Ritim seç')].concat(Object.keys(DUZEN).map(function (k) { return el('label', {}, [el('input', { type: 'radio', name: 'nf-d', value: k, checked: k === duzen, onchange: function () { var surer = !!dur; duzen = k; sakla(); ipucuYaz(); if (surer) { dur(); dur = null; yurut(); } } }), el('span', {}, [el('strong', {}, DUZEN[k].ad), el('small', {}, DUZEN[k].acik)])]); })));
    kok.append(el('div', { class: 'at-dugmeler nf-orta' }, [basla, sesD]), sec, ipucu); sesCiz(); ipucuYaz(); hazir();
    return function () { /* a.kare, a.sonra, a.dinle kendiliğinden temizlenir; başka bir şey açtıysan burada kapat */ };
  }
});
