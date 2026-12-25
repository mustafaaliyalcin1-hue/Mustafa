var KopruLib = {
  MK_Yaz: function (k, v) { try { localStorage.setItem(UTF8ToString(k), UTF8ToString(v)); } catch (e) {} },
  MK_Oku: function (k) {
    var s = ''; try { s = localStorage.getItem(UTF8ToString(k)) || ''; } catch (e) {}
    var n = lengthBytesUTF8(s) + 1, p = _malloc(n); stringToUTF8(s, p, n); return p;
  },
  MK_Sil: function (k) { try { localStorage.removeItem(UTF8ToString(k)); } catch (e) {} },
  MK_Dokunmatik: function () { try { return (window.matchMedia('(pointer: coarse)').matches || /[?&]dokunmatik/.test(location.search)) ? 1 : 0; } catch (e) { return 0; } },
  MK_Dpr: function () { return window.__dpr || window.devicePixelRatio || 1; },
  MK_Guvenli: function (i) { return window.__guvenli ? window.__guvenli[i] || 0 : 0; },
  MK_Titret: function (ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} },
  MK_Adres: function () { var s = location.search || '', n = lengthBytesUTF8(s) + 1, p = _malloc(n); stringToUTF8(s, p, n); return p; },
  MK_TamEkran: function () { try { var d = document, e = d.documentElement; if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else { var f = e.requestFullscreen || e.webkitRequestFullscreen; if (f) f.call(e); } } catch (e) {} },
  MK_Hazir: function () { if (window.__hazir) window.__hazir(); },
  MK_Ilerleme: function (o, s) { if (window.__ilerleme) window.__ilerleme(o, UTF8ToString(s)); },
  MK_Imlec: function (k) { try { var c = document.querySelector('#unity-canvas'); if (k) { if (document.pointerLockElement !== c && c.requestPointerLock) { var p = c.requestPointerLock(); if (p && p.catch) p.catch(function () {}); } } else if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {} }
};
mergeInto(LibraryManager.library, KopruLib);
