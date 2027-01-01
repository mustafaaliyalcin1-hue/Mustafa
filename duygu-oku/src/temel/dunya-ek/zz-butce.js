// Bütçe: ekran kartını yormadan açılış ve yavaş cihazda kendiliğinden sadeleşme. Adı bu yüzden zz: bütün eklerden sonra çalışır.
// 1) Gölgelendiriciler (≈36) arka planda derlenir; bu sırada sayfa donmaz, tuval hazır olunca yavaşça belirir.
// 2) Kareler uzun süre yavaş kalırsa önce süs ekleri (D.sus: uçurtmalar, canlılar, toz, gök resimleri) çizilmez, okurken gerekirse çözünürlük de iner.
//    Kapakta çözünürlüğü zaten evren.js düşürür; burası ondan sonra devreye girer. Görüntü alırken kapatmak için adrese ?cekim ekle.
DO.dunyaEk.push(function (ek) {
  var D = ek.D, cizer = D.cizer, tuval = cizer.domElement; if (/[?&]cekim/.test(location.search)) return;

  /* ---------- 1) Arka planda derleme ---------- */
  var hazir = false, bas = performance.now(), EN_COK = 2200, asilCiz = D.ciz;
  function ac() { if (hazir) return; hazir = true; tuval.style.opacity = ''; }
  D.ciz = function () { if (!hazir && performance.now() - bas < EN_COK) return; ac(); asilCiz(); };
  if (cizer.compileAsync && cizer.extensions.get('KHR_parallel_shader_compile')) {
    tuval.style.opacity = '0';
    cizer.compileAsync(ek.sahne, ek.kamera).then(bitti, bitti);
  } else ac();
  function bitti() {
    if (hazir) return; ac(); var e = DO.evren;
    // Kapaktaysak kameranın yaklaşma hareketi görünürken başlasın
    if (e && !e.yer() && !e.durum().ada && scrollY < 40 && !matchMedia('(prefers-reduced-motion: reduce)').matches) { e.K.uz *= 1.3; e.K.pit += .2; }
    dispatchEvent(new Event('scroll')); // uyuyan kare döngüsünü uyandırır
  }

  /* ---------- 2) Yavaş cihaz ---------- */
  var on = 0, top = 0, say = 0, ust = 0, kademe = 0, carpan = 1, boy = null, asilBoyut = D.boyut, KARE = 45;
  D.boyut = function (w, h, oran) { boy = [w, h, oran]; asilBoyut(w, h, Math.max(Math.min(.7, oran), oran * carpan)); };
  function sadeles() {
    kademe++;
    if (kademe === 1) { D.yavas = true; var a = D.adaYasami || {}; (D.sus || []).concat(a.canlilar, a.bulut).forEach(function (o) { if (o) o.layers.set(1); }); } // kamera yalnız 0. katmanı görür
    else if (boy) { carpan *= .8; D.boyut.apply(D, boy); }
  }
  ek.canli.push(function () {
    var z = performance.now(), ms = z - on; if (!hazir || kademe > 3) { on = z; return; }
    if (ms < 5) return; on = z; if (ms > 400) return; // aynı karede ikinci çağrı; uyanma ya da sekme değişimi
    top += ms; if (++say < KARE) return;
    var ort = top / say, okurken = DO.evren && DO.evren.yer(); top = say = 0; // okurken döngü zaten ~33 ms'de bir çizer
    ust = ort > (okurken ? 50 : 34) ? ust + 1 : 0;
    if (ust > 1) { ust = 0; if (!kademe || okurken) sadeles(); }
  });
  D.butce = { sadeles: sadeles, hazir: function () { return hazir; }, kademe: function () { return kademe; } };
});
