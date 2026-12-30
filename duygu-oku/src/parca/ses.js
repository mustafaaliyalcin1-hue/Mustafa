// SES — varsayılan kapalı. Müzik, ada ortam sesleri, anlatıcı ve küçük efektler (ElevenLabs ile üretildi; src/ses/*.mp3, sayfaya gömülü).
// DO.ses: ac/kapat → degistir(), ortam(kume), anlat(kume), cal(ad), kis(true|false) (sesli okuma sürerken kısar)
var depo = null, tampon = {}, ctx = null, acik = false, ana, muzikG, ortamG = null, kume = null, soz = null, kisik = false, kisan = {}, uyarildi = {}, hazirlik = false, dugmeler = DO.$$('[data-ses]');
function veri(ad) { if (!depo) { var e = document.getElementById('do-sesler'); try { depo = JSON.parse(e ? e.textContent : '{}'); } catch (h) { depo = {}; } } return depo[ad]; }
function yukle(ad) {
  if (tampon[ad]) return tampon[ad]; var b = veri(ad); if (!b) return Promise.reject(new Error('ses yok: ' + ad));
  // Bozuk veri ya da çözülemeyen ses sayfayı durdurmaz: söz reddedilir, çağıran sessiz kalır
  return tampon[ad] = new Promise(function (ok, no) {
    var s = atob(b), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    var p = ctx.decodeAudioData(u.buffer, ok, no); if (p && p.catch) p.catch(no);
  });
}
function cal(ad, guc, dongu, sn) {
  var g = ctx.createGain(), k = ctx.createBufferSource(); g.gain.value = 0; g.connect(ana); g.kaynak = k;
  yukle(ad).then(function (b) { if (g.bitti) return; k.buffer = b; if (dongu) { k.loop = true; k.loopStart = .06; k.loopEnd = b.duration - .06; } k.connect(g); k.start(); git(g, dongu && kisik ? 0 : guc, sn || .02); })
    .catch(function (e) { g.bitti = true; g.disconnect(); if (!uyarildi[ad]) { uyarildi[ad] = 1; console.warn('ses çalınamadı: ' + ad + (e && e.message ? ' (' + e.message + ')' : '')); } });
  // Tek seferlik sesler bitince ağdan ayrılır (uzun oturumda düğüm birikmesin)
  if (!dongu) k.addEventListener('ended', function () { g.bitti = true; g.disconnect(); });
  return g;
}
function git(g, d, sn) { var t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(d, t + sn); }
function sustur(g, sn) { if (!g) return; g.bitti = true; git(g, 0, sn); setTimeout(function () { try { g.kaynak.stop(); } catch (e) { /* başlamamış */ } g.disconnect(); }, sn * 1000 + 80); }
function muzikGuc() { return kisik ? 0 : soz ? .1 : .26; }
function ciz() { dugmeler.forEach(function (b) { b.replaceChildren(acik ? DO.ikon('volume-2') : DO.ikon('volume-x'), acik ? 'Sesi kapat' : 'Sesi aç'); b.classList.toggle('acik', acik); if (hazirlik) b.setAttribute('aria-busy', 'true'); else b.removeAttribute('aria-busy'); }); }
// Tarayıcı sesi kendisi durdurmuş olabilir (ilk dokunuş kuralı, telefon araması, sekme değişimi)
function uyandir() { if (ctx && acik && !document.hidden && ctx.state !== 'running') { try { var p = ctx.resume(); if (p && p.catch) p.catch(function () { /* sonraki dokunuşta yeniden denenir */ }); } catch (e) { /* kapalı bağlam */ } } }
function uyut() { if (ctx && ctx.state === 'running') { try { var p = ctx.suspend(); if (p && p.catch) p.catch(function () { }); } catch (e) { /* kapalı bağlam */ } } }
function vazgec(m) { if (!acik) return; acik = false; hazirlik = false; if (ana) git(ana, 0, .1); uyut(); ciz(); DO.bildir(m); }
function degistir() {
  acik = !acik;
  if (acik && !ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); ana = ctx.createGain(); ana.connect(ctx.destination); ana.gain.value = 0; } catch (e) { acik = false; DO.bildir('Bu tarayıcı sesi desteklemiyor.'); return; } }
  if (acik) {
    uyandir(); git(ana, 1, .8);
    if (!veri('muzik')) { vazgec('Bu sayfada ses dosyası yok.'); return; }
    if (!muzikG) {
      muzikG = cal('muzik', muzikGuc(), true, 2); hazirlik = true;
      // Müzik çözülene kadar düğme "meşgul"; çözülemezse ses kapanır ve bir sonraki denemede baştan yüklenir
      tampon.muzik.then(function () { hazirlik = false; ciz(); }, function () { delete tampon.muzik; muzikG = null; vazgec('Ses açılamadı. Bir daha dene.'); });
    }
    var k = kume; kume = null; ortam(k);
  } else if (ctx) { hazirlik = false; sustur(soz, .3); soz = null; git(ana, 0, .5); setTimeout(function () { if (!acik) uyut(); }, 600); }
  ciz(); DO.bildir(acik ? 'Ses açık' : 'Ses kapalı');
}
function ortam(k) {
  if (kume === k) return; kume = k; if (!acik) return;
  sustur(ortamG, 1.6); ortamG = k && veri(k) ? cal(k, kisik ? 0 : .5, true, 1.8) : null;
}
function anlat(k) {
  sustur(soz, .25); soz = null; if (!acik || kisik || !k || !veri('anlat-' + k)) { if (muzikG && ctx) git(muzikG, muzikGuc(), .8); return; }
  var g = soz = cal('anlat-' + k, .95, false, .05); git(muzikG, muzikGuc(), .5);
  function bitti() { if (soz === g) { soz = null; if (muzikG) git(muzikG, muzikGuc(), 1.5); } }
  g.kaynak.onended = bitti; tampon['anlat-' + k].catch(bitti); // çözülemeyen anlatım müziği kısık bırakmasın
}
dugmeler.forEach(function (b) { b.addEventListener('click', degistir); });
// Sekme gizlenince durur, dönünce sürer; ses açıkken tarayıcı durdurduysa ilk dokunuş ya da tuş yeniden başlatır
document.addEventListener('visibilitychange', function () { if (ctx && acik) { if (document.hidden) uyut(); else uyandir(); } });
window.addEventListener('pagehide', function () { if (acik) uyut(); }); window.addEventListener('pageshow', uyandir);
['pointerdown', 'keydown', 'touchend'].forEach(function (o) { document.addEventListener(o, uyandir, { capture: true, passive: true }); });
// Gizli sekmede istenen kısa efekt çalınmaz (dönünce hepsi birden duyulmasın)
DO.ses = { degistir: degistir, ortam: ortam, anlat: anlat, cal: function (ad, guc) { if (acik && !kisik && !document.hidden && veri(ad)) cal(ad, guc || .5, false); },
  // neden: aynı anda birden çok yer kısabilir (sesli okuma, atölye); hepsi bırakınca açılır
  kis: function (b, neden) { kisan[neden || 'okuma'] = b; kisik = Object.keys(kisan).some(function (n) { return kisan[n]; }); b = kisik; if (!ctx) return; if (b) { sustur(soz, .2); soz = null; } if (muzikG) git(muzikG, muzikGuc(), .5); if (ortamG) git(ortamG, b ? 0 : .5, .5); },
  durum: function () { return { acik: acik, kume: kume, soz: !!soz, ctx: ctx && ctx.state, hazirlik: hazirlik, hazir: Object.keys(tampon) }; } };
