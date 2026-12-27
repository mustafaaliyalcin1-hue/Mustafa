/* Kopru.cs'nin tarayıcı yarısı. Sayfa tarafı (window.__dpr, __guvenli, __ilerleme, __hazir): WebGLTemplates/Mahalle/index.html */
var KopruLib = {
  $MK: {
    bellek: {},     // yazılan her değer burada da durur: localStorage kapalıysa (gizli sekme, dolu alan) oturum boyunca oyun yine kaydeder
    isaret: '',     // son dokunulan aygıt: touch, mouse, pen
    izle: 0,
    dinle: 0
  },
  MK_Yaz__deps: ['$MK'],
  MK_Yaz: function (k, v) {
    k = UTF8ToString(k); v = UTF8ToString(v); MK.bellek[k] = v;
    try { localStorage.setItem(k, v); } catch (e) {}
  },
  MK_Oku__deps: ['$MK', '$lengthBytesUTF8', '$stringToUTF8', 'malloc'],
  MK_Oku: function (k) {
    k = UTF8ToString(k); var s = null;
    if (Object.prototype.hasOwnProperty.call(MK.bellek, k)) s = MK.bellek[k];
    else { try { s = localStorage.getItem(k); } catch (e) {} }
    s = s || ''; var n = lengthBytesUTF8(s) + 1, p = _malloc(n); stringToUTF8(s, p, n); return p;
  },
  MK_Sil__deps: ['$MK'],
  MK_Sil: function (k) { k = UTF8ToString(k); delete MK.bellek[k]; try { localStorage.removeItem(k); } catch (e) {} },
  MK_Dokunmatik__deps: ['$MK'],
  MK_Dokunmatik: function () {
    if (!MK.izle) { MK.izle = 1; window.addEventListener('pointerdown', function (e) { MK.isaret = e.pointerType || MK.isaret; }, true); }
    if (/[?&]dokunmatik/.test(location.search)) return 1;
    if (MK.isaret) return MK.isaret === 'touch' ? 1 : 0;
    try { return window.matchMedia('(pointer: coarse)').matches ? 1 : 0; } catch (e) { return 0; }
  },
  MK_Dpr: function () { return window.__dpr || window.devicePixelRatio || 1; },
  MK_Guvenli: function (i) { return window.__guvenli ? window.__guvenli[i] || 0 : 0; },
  MK_Titret: function (ms) {
    try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(ms); } catch (e) {}
  },
  MK_Adres__deps: ['$lengthBytesUTF8', '$stringToUTF8', 'malloc'],
  MK_Adres: function () { var s = location.search || '', n = lengthBytesUTF8(s) + 1, p = _malloc(n); stringToUTF8(s, p, n); return p; },
  MK_TamEkranVar: function () { return (document.fullscreenEnabled || document.webkitFullscreenEnabled) ? 1 : 0; },
  MK_TamEkran: function () {
    try {
      var d = document, e = d.documentElement, s;
      if (d.fullscreenElement || d.webkitFullscreenElement) s = (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      else { var f = e.requestFullscreen || e.webkitRequestFullscreen; if (f) s = f.call(e); }
      if (s && s.catch) s.catch(function () {});
    } catch (e) {}
  },
  MK_Hazir: function () { if (window.__hazir) window.__hazir(); },
  MK_Ilerleme: function (o, s) { if (window.__ilerleme) window.__ilerleme(o, UTF8ToString(s)); },
  MK_Imlec: function (k) {
    try {
      var c = document.querySelector('#unity-canvas');
      if (k) {
        if (document.pointerLockElement !== c && c.requestPointerLock) { var p = c.requestPointerLock(); if (p && p.catch) p.catch(function () {}); }
      } else if (document.pointerLockElement) document.exitPointerLock();
    } catch (e) {}
  },
  /* Çevrim içi oda: index.html oda.js'i yükler, gelenler window.__odaKuyruk sırasında bekler */
  MK_OdaKomut: function (ad, veri) { if (window.__odaKomut) window.__odaKomut(UTF8ToString(ad), UTF8ToString(veri)); },
  MK_OdaDurum: function (h, y) { if (window.__odaDurum) window.__odaDurum(UTF8ToString(h), UTF8ToString(y)); },
  MK_OdaSay: function () { return window.__odaKuyruk ? window.__odaKuyruk.length : 0; },
  MK_OdaAl__deps: ['$lengthBytesUTF8', '$stringToUTF8', 'malloc'],
  MK_OdaAl: function () { var s = window.__odaKuyruk.shift() || '', n = lengthBytesUTF8(s) + 1, p = _malloc(n); stringToUTF8(s, p, n); return p; },
  /* Fotoğraf modu: JPEG sayfada açılır (foto.js) */
  MK_Foto: function (p, n) { if (window.__foto) window.__foto(new Blob([HEAPU8.slice(p, p + n)], { type: 'image/jpeg' })); },
  MK_Gizlenince__deps: ['$MK'],
  MK_Gizlenince: function (cb) {
    if (MK.dinle) return; MK.dinle = 1;
    function soyle(g) { if (window.__coktu) return; try { {{{ makeDynCall('vi', 'cb') }}}(g); } catch (e) { console.error(e); } }
    document.addEventListener('visibilitychange', function () { soyle(document.hidden ? 1 : 0); });
    window.addEventListener('pagehide', function () { soyle(1); });
    window.addEventListener('beforeunload', function () { soyle(1); });
  }
};
mergeInto(LibraryManager.library, KopruLib);
