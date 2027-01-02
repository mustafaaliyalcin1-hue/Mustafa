// 2B giriş sayfası: gözlükte başlatma, gözlük yokken önizleme, eşleşme, ayarlar, el hareketi rehberi.
import * as THREE from 'three';
import { perdeYap } from './acilis/perde.js';
import { odaYap } from './acilis/oda.js';
import { HAREKET } from './acilis/eller.js';
import { UYGULAMA } from './esles.js';

const SAYFA = (sunucu, adres) => `
<div id="medya2b"></div>
<div class="sayfa">
  <header class="giris">
    <canvas class="manzara" aria-hidden="true"></canvas>
    <div class="giris-ic">
      <h1>Jarvis</h1>
      <p class="tanim" data-tanim>Gözlüğünü tak. Görüş yavaşça açılır, odan olduğu gibi kalır, ekranlar üstüne gelir.</p>
      <div class="dugmeler">
        <button class="ana" data-kod-al hidden>Eşleşme kodu al</button>
        <button class="ana" data-basla disabled><span>Hazırlanıyor</span></button>
        <button class="ikinci" data-onizle hidden>Önizle</button>
      </div>
      <section class="esles" data-esles hidden aria-label="Gözlüğü hesabına bağla">
        <p class="durum-yazi" data-esles-mesaj role="status" aria-live="polite"></p>
        <div data-esles-kod hidden>
          <p class="kod" data-kod></p>
          <p class="kucuk" data-kod-sure></p>
          <h3>Kodu onaylamak için birini yap</h3>
          <ol class="yollar">
            <li data-yol-pc></li>
            <li><b>Eski Jarvis ile:</b> telefonunda <a href="https://${UYGULAMA}/" target="_blank" rel="noopener">${UYGULAMA}</a> sayfasını aç, ⚙ işaretine bas, “VR gözlüğünü eşleştir” bölümüne kodu yaz. Bu tuş yalnız o sayfada uygulama anahtarın kayıtlıysa görünür.</li>
            <li><b>Anahtarla:</b> <a data-esles-adres href="${sunucu}/esles" target="_blank" rel="noopener">${sunucu.replace(/^https?:\/\//, '')}/esles</a> sayfasını aç, kodu ve anahtarını yaz. Anahtar, Render’da jarvis-server’ın Environment bölümündeki JARVIS_APP_SECRET değeridir. Kimseyle paylaşma.</li>
          </ol>
        </div>
      </section>
      <p class="durum-yazi" data-mesaj role="status" aria-live="polite"></p>
    </div>
  </header>

  <p class="bagli" data-bagli hidden></p>

  <section class="bolum" aria-labelledby="b-el">
    <h2 id="b-el">El hareketleri</h2>
    <ul class="hareketler">${HAREKET.map(h => `<li>${h.cizim}<div><h3>${h.ad}</h3><p>${h.metin}</p></div></li>`).join('')}</ul>
    <p class="kucuk">Avucun yüzüne dönükken çimdiklersen gözlüğün kendi menüsü açılır, Jarvis o sırada bekler.</p>
  </section>

  <section class="bolum" aria-labelledby="b-muzik">
    <h2 id="b-muzik">Spotify gözlükten çalsın</h2>
    <ol class="yollar">
      <li><b>Spotify’ı gözlükte aç:</b> Meta Horizon Store’daki ücretsiz Spotify uygulaması en iyisi. Kurmak istemezsen <a href="https://open.spotify.com/" target="_blank" rel="noopener">tarayıcıda aç</a>.</li>
      <li><b>Bir şarkı başlat,</b> Spotify penceresini kapatma.</li>
      <li><b>Bu sayfaya dön,</b> Başlat’a bas. Müzik arkada sürer, ücretsiz hesap da olur.</li>
    </ol>
    <p class="kucuk" style="margin-top:14px">Sonra “Spotify’dan … çal”, “Müziği durdur”, “Sonraki şarkı” de. Bunun için bilgisayarın açık ve oradaki Jarvis köprüsü güncel olmalı.</p>
  </section>

  <section class="bolum" aria-labelledby="b-model">
    <h2 id="b-model">3D modeller</h2>
    <p>“Modelleri göster” ya da “Sedanı göster” de. Model odanda belirince çimdikleyip taşı, iki elinle büyüt, hızla fırlatınca dağılır. “Ayır” dersen parçalarına açılır, “birleştir” toplar, “rengini göster” gerçek rengine çevirir.</p>
    <p class="kucuk" style="margin-top:14px">Araç modelleri: Daniel Zhabotinsky ve REM_Yankee, Sketchfab, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, sadeleştirildi.</p>
  </section>

  <section class="bolum" aria-labelledby="b-ayar">
    <h2 id="b-ayar">Ayarlar</h2>
    <div class="ayarlar">
      <label class="ayar"><span><b>“Hey Jarvis” ile uyansın</b><small>Kapalıysa yalnızca el hareketiyle dinler.</small></span><input type="checkbox" role="switch" data-ayar="uyandirma"></label>
      <label class="ayar"><span><b>Kısa açılış</b><small>Görüş yaklaşık iki saniyede açılır.</small></span><input type="checkbox" role="switch" data-ayar="kisaAcilis"></label>
      <label class="ayar"><span><b>Jarvis’in sesi</b><small data-ses-yazi></small></span><input type="range" min="0" max="100" step="5" data-ses></label>
      <div class="ayar" data-kaldir-satir hidden><span><b>Eşleşmeyi kaldır</b><small>Bu cihaz hesabını kullanamaz olur, yeniden kod gerekir.</small></span><button class="ikinci" data-kaldir>Kaldır</button></div>
    </div>
  </section>
</div>
<div class="onizleme-cubuk" data-cubuk hidden>
  <p data-cubuk-ipucu>Etrafa bakmak için sürükle</p>
  <form data-sor-form><input type="text" data-sor autocomplete="off" enterkeyhint="send" aria-label="Jarvis’e yaz" placeholder="Jarvis’e yaz"><button class="ikinci dolu">Gönder</button></form>
  <button class="ikinci" data-gec>Açılışı geç</button>
  <button class="ikinci" data-kapat>Kapat</button>
</div>`;

export default function kur(J) {
  const { bus, durum, ayar, kamera, isleyici } = J;
  const kok = document.getElementById('kabuk'), eskiMedya = document.getElementById('medya2b');
  const adres = (location.host + location.pathname).replace(/index\.html$/, '').replace(/\/$/, '');
  kok.innerHTML = SAYFA(J.sunucuAdresi.replace(/[<>"']/g, ''), adres);
  if (eskiMedya) kok.querySelector('#medya2b').replaceWith(eskiMedya); // medya modülü kabı önceden kurduysa onu kullan
  const $ = s => kok.querySelector(`[data-${s}]`);
  const baslaD = $('basla'), onizleD = $('onizle'), mesaj = $('mesaj');
  const yaz = (m = '', tur = '') => { mesaj.textContent = m; mesaj.dataset.tur = tur; };

  // ---- mikrofon izni ve gözlüğe giriş
  let mikDurum = 'bekliyor', mesgul = false, xr = { ar: false, vr: false }, mikDenendi = false;
  const mikYaz = d => { mikDurum = d; durum.mikrofon = d; };
  const mikOku = async () => { try { const s = await navigator.permissions.query({ name: 'microphone' }); const g = () => mikYaz({ granted: 'var', denied: 'yok' }[s.state] || 'bekliyor'); g(); s.onchange = g; } catch {} };
  async function mikIste() {
    if (mikDurum === 'var' || mikDenendi || !navigator.mediaDevices?.getUserMedia) return;
    mikDenendi = true;
    try { const a = await navigator.mediaDevices.getUserMedia({ audio: true }); a.getTracks().forEach(t => t.stop()); mikYaz('var'); } catch { mikYaz('yok'); }
  }
  // eşleşmeden önce asıl düğme kod düğmesidir; başlatma ikinci sıraya geçer
  const baslaAyar = () => { const k = xr.ar || xr.vr, es = !!durum.eslesti || !J.beyin; baslaD.className = k && !es ? 'ikinci' : 'ana'; if (k && !mesgul) dugmeYaz(es ? 'Gözlükte başlat' : 'Eşleşmeden başlat'); };
  const dugmeYaz = t => { baslaD.firstElementChild.textContent = t; };
  async function gir() {
    if (mesgul || durum.xr) return; mesgul = true; yaz();
    try {
      if (mikDurum !== 'var' && !mikDenendi) { dugmeYaz('Mikrofon izni bekleniyor'); await mikIste(); }
      // İzin penceresi uzun kaldıysa tarayıcı dokunuşu eskimiş sayar: gözlük oturumu için ikinci dokunuş gerekir
      if (navigator.userActivation && !navigator.userActivation.isActive) { dugmeYaz('Şimdi gir'); yaz(mikDurum === 'var' ? 'Mikrofon açık. Girmek için bir kez daha dokun.' : 'Mikrofon izni verilmedi; Jarvis seni duyamaz ama ekranlar çalışır. Girmek için bir kez daha dokun.'); return; }
      dugmeYaz('Açılıyor'); await J.basla();
    } catch (e) {
      dugmeYaz('Gözlükte başlat');
      if (e?.name === 'SecurityError' || e?.name === 'NotAllowedError') yaz('Gözlük girişe izin vermedi. Düğmeye bir kez daha dokun, çıkan pencerede izin ver.', 'hata');
      else { yaz('Gözlük oturumu açılamadı. Sayfayı yenileyip tekrar dene.', 'hata'); J.hataYaz('kabuk gir', e); }
    } finally { mesgul = false; }
  }
  baslaD.addEventListener('click', () => xr.ar || xr.vr ? gir() : onizle());
  onizleD.addEventListener('click', onizle);

  bus.on('hazir', v => {
    xr = v; baslaD.disabled = false;
    if (v.ar || v.vr) { baslaAyar(); onizleD.hidden = false; }
    else {
      dugmeYaz('Önizle'); onizleD.hidden = true;
      $('tanim').textContent = 'Jarvis bir Meta Quest gözlüğünde çalışır. Gözlüğün tarayıcısında bu adresi aç, ya da buradan nasıl göründüğüne bak.';
      const a = document.createElement('p'); a.className = 'adres'; a.textContent = adres; $('tanim').after(a);
    }
  });
  bus.on('xr:basladi', () => { onizlemeKapat(); document.body.classList.add('xr'); });
  bus.on('xr:bitti', () => { document.body.classList.remove('xr'); baslaAyar(); yaz(); manzaraCiz(); });

  // ---- karşılama resmi: açılış perdesi + oda bir kez çizilip resme çevrilir (sürekli çizim yok)
  const manzara = kok.querySelector('.manzara');
  function manzaraCiz() {
    if (durum.xr || durum.mod !== 'yok') return;
    const s = new THREE.Scene(), oda = odaYap(), perde = perdeYap(J.tema), k = new THREE.PerspectiveCamera(1, innerWidth / innerHeight, 0.02, 60);
    const dik = innerWidth < innerHeight; k.fov = dik ? 84 : 66; k.position.set(0, 1.5, 0.15); k.rotation.set(dik ? -0.26 : -0.17, dik ? -0.1 : -0.1, 0, 'YXZ'); k.updateProjectionMatrix();
    perde.mesh.position.copy(k.position); perde.mesh.rotation.copy(k.rotation); perde.ayarla(3.95, 4.3);
    s.add(oda.grup, perde.mesh);
    try { isleyici.render(s, k); const c = isleyici.domElement; manzara.width = c.width; manzara.height = c.height; manzara.getContext('2d').drawImage(c, 0, 0); } catch (e) { J.hataYaz('manzara', e); }
    oda.birak(); perde.birak(); isleyici.clear();
  }
  let bek = 0; addEventListener('resize', () => { clearTimeout(bek); bek = setTimeout(manzaraCiz, 250); });

  // ---- önizleme: 3B sahne sayfada, bakınan kamera
  let oda = null, hedefY = 0, hedefP = 0, yaw = 0, pitch = 0, suruk = null;
  const isin = new THREE.Raycaster(), fare = new THREE.Vector2(), tuval = isleyici.domElement, cubuk = $('cubuk');
  const gorusAyarla = () => { kamera.aspect = innerWidth / innerHeight; kamera.fov = Math.min(104, Math.max(68, 2 * Math.atan(0.58 / kamera.aspect) * 180 / Math.PI)); /* dar ekranda HUD'un iki yanı da sığsın */ kamera.updateProjectionMatrix(); };
  function onizle() {
    if (durum.xr || durum.mod === 'onizleme') return;
    durum.mod = 'onizleme'; oda = odaYap(); J.sahne.add(oda.grup);
    yaw = pitch = hedefY = hedefP = 0; kamera.position.set(0, 1.5, 0); kamera.rotation.set(0, 0, 0, 'YXZ');
    isleyici.setSize(innerWidth, innerHeight); gorusAyarla(); kamera.updateMatrixWorld(); J.bas.konum.copy(kamera.position); J.bas.yon.copy(kamera.quaternion);
    tuval.classList.add('onizleme-tuval'); document.body.prepend(tuval); document.body.classList.add('onizleme');
    cubuk.hidden = false; sorAyarla(); $('kapat').focus({ preventScroll: true });
    bus.emit('onizleme:basladi', {});
  }
  function onizlemeKapat() {
    if (!oda) return;
    bus.emit('hud:kapa', { kaynak: 'cikis' }); bus.emit('panel:hepsini-kapa', {}); bus.emit('konus:sus', {});
    oda.birak(); oda = null; if (durum.mod === 'onizleme') durum.mod = 'yok';
    tuval.remove(); tuval.classList.remove('onizleme-tuval'); document.body.classList.remove('onizleme'); cubuk.hidden = true;
    bus.emit('onizleme:bitti', {}); if (!durum.xr) baslaD.focus({ preventScroll: true });
  }
  addEventListener('resize', () => { if (oda) gorusAyarla(); });
  tuval.addEventListener('pointerdown', e => {
    if (!oda || J.el?.sahne) return; // çizim, oyun… sürüklemeyi kendisi kullanır
    fare.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); isin.setFromCamera(fare, kamera);
    const nes = [...J.etkilesim.liste.keys()].filter(n => { for (let a = n; a; a = a.parent) if (!a.visible) return false; return true; });
    if (nes.length && isin.intersectObjects(nes, true).length) return; // panel/düğme tutuluyor: kamera dönmesin
    suruk = { id: e.pointerId, x: e.clientX, y: e.clientY }; tuval.setPointerCapture?.(e.pointerId);
  });
  tuval.addEventListener('pointermove', e => {
    if (!suruk || suruk.id !== e.pointerId) return;
    const k = kamera.fov * Math.PI / 180 / innerHeight; hedefY += (e.clientX - suruk.x) * k; hedefP += (e.clientY - suruk.y) * k; suruk.x = e.clientX; suruk.y = e.clientY;
    hedefP = Math.max(-1.1, Math.min(1.1, hedefP));
  });
  for (const o of ['pointerup', 'pointercancel']) tuval.addEventListener(o, () => { suruk = null; });
  addEventListener('keydown', e => {
    if (!oda || e.target.matches?.('input')) { if (oda && e.key === 'Escape') e.target.blur(); return; }
    const a = { ArrowLeft: [0.15, 0], ArrowRight: [-0.15, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key];
    if (a) { hedefY += a[0]; hedefP = Math.max(-1.1, Math.min(1.1, hedefP + a[1])); e.preventDefault(); } else if (e.key === 'Escape') onizlemeKapat();
  });
  $('kapat').addEventListener('click', onizlemeKapat);
  $('gec').addEventListener('click', () => bus.emit('acilis:gec', {}));
  bus.on('acilis:basla', () => { $('gec').hidden = false; }); bus.on('acilis:bitti', () => { $('gec').hidden = true; });
  const sorG = $('sor');
  const sorAyarla = () => { const a = !!durum.eslesti; $('sor-form').hidden = !a; $('cubuk-ipucu').textContent = a ? 'Etrafa bakmak için sürükle' : 'Etrafa bakmak için sürükle. Konuşmak için önce hesabını bağla.'; };
  $('sor-form').addEventListener('submit', e => { e.preventDefault(); const m = sorG.value.trim(); if (!m) return; sorG.value = ''; bus.emit('sor', { metin: m }); });

  // ---- eşleşme
  var es = $('esles'), esMesaj = $('esles-mesaj'); let kodBitis = 0, kodSay = 0, kodIs = 0;
  const beyinVar = () => typeof J.beyin?.eslesBaslat === 'function';
  let pcAcildi = false;
  function pcYolu() { // bilgisayarın durumuna göre ne yapılacağını açıkça yaz
    const b = '<b>Bilgisayarla:</b> ', v2 = /^[2-9]/.test(durum.kopruSurum || '');
    $('yol-pc').innerHTML = b + (pcAcildi ? 'bilgisayarında açılan pencerede kodu karşılaştır, “Evet”e bas.' : durum.pcBagli && !v2 ? 'bilgisayarındaki Jarvis köprüsü eski sürüm, bu pencereyi açamıyor. Güncelleme komutu Claude sohbetinde. Güncelleyince yeni kod al.' : durum.pcBagli ? 'pencere açılmadı. Gözlük ve bilgisayar aynı Wi-Fi’da olmalı, sonra yeni kod al.' : 'bilgisayarın şu an bağlı değil. Bilgisayarını aç, sonra yeni kod al.');
  }
  function eslesGoster(kodlu) { $('kod-al').hidden = kodlu || !beyinVar() || !!durum.eslesti; $('esles-kod').hidden = !kodlu; $('tanim').hidden = kodlu; if (kodlu) pcYolu(); baslaAyar(); }
  function kodDurdur() { clearInterval(kodSay); kodBitis = 0; eslesGoster(false); }
  async function kodAl() {
    const is = ++kodIs, d = $('kod-al'); d.disabled = true; esMesaj.dataset.tur = ''; esMesaj.textContent = 'Kod isteniyor';
    const yavas = setTimeout(() => { if (is === kodIs) esMesaj.textContent = 'Sunucu uyanıyor, bir dakika kadar sürebilir'; }, 4000);
    try {
      const v = await J.beyin.eslesBaslat(); pcAcildi = !!v.bilgisayar; const kod = String(v?.kod || ''); if (!/^\d{6}$/.test(kod)) throw new Error('kod gelmedi');
      if (durum.eslesti) return;
      $('kod').innerHTML = `<span>${kod.slice(0, 3)}</span><span>${kod.slice(3)}</span>`; $('kod').setAttribute('aria-label', kod.split('').join(' '));
      esMesaj.textContent = ''; eslesGoster(true); $('kod').scrollIntoView({ block: 'center', behavior: 'smooth' }); kodBitis = Date.now() + (v.sure || 300) * 1000; clearInterval(kodSay);
      const say = () => { const k = Math.round((kodBitis - Date.now()) / 1000); if (k <= 0) { kodDurdur(); d.textContent = 'Yeni kod al'; esMesaj.textContent = 'Kodun süresi doldu.'; return; } $('kod-sure').textContent = `Kod ${Math.floor(k / 60)}:${String(k % 60).padStart(2, '0')} daha geçerli. Onaylayınca burası kendiliğinden kapanır.`; };
      say(); kodSay = setInterval(say, 1000);
    } catch { esMesaj.dataset.tur = 'hata'; esMesaj.textContent = 'Sunucudan kod alınamadı. İnternetini kontrol edip tekrar dene.'; }
    finally { clearTimeout(yavas); d.disabled = false; }
  }
  $('kod-al').addEventListener('click', kodAl);
  function baglantiYaz() {
    const var_ = beyinVar(), e = !!durum.eslesti;
    es.hidden = !var_ || e; if (e) kodDurdur(); else { $('kod-al').hidden = !var_ || !$('esles-kod').hidden; if (!$('esles-kod').hidden) pcYolu(); } if (e) $('kod-al').hidden = true; baslaAyar();
    if (!e && xr.ar) $('tanim').textContent = durum.sunucuBakildi && !durum.sunucu ? 'Sunucuya ulaşılamıyor. Gözlüğün internetini kontrol et, birazdan yeniden denenecek.' : 'Gözlük eşleşmedi. Önce hesabına bağla, yoksa Jarvis sana cevap veremez.'; else if (e && xr.ar) $('tanim').textContent = 'Görüş yavaşça açılır, odan olduğu gibi kalır, ekranlar üstüne gelir.';
    const b = $('bagli'); b.hidden = !var_ || !e; b.dataset.iyi = String(!!durum.kopru);
    b.textContent = durum.kopru ? 'Hesabın bağlı, bilgisayarın açık.' : durum.sunucu ? 'Hesabın bağlı ama bilgisayarın görünmüyor. Bilgisayarını aç, Jarvis köprüsünü başlat.' : 'Hesabın bağlı. Sunucuya ulaşılıyor.';
    $('kaldir-satir').hidden = !e || typeof J.beyin?.eslesKaldir !== 'function'; sorAyarla();
  }
  bus.on('baglanti', baglantiYaz); bus.on('hazir', baglantiYaz);
  const kal = $('kaldir'); let kalSor = 0;
  kal.addEventListener('click', async () => {
    if (!kalSor) { kal.textContent = 'Evet, kaldır'; kal.classList.add('tehlike'); kalSor = setTimeout(() => { kalSor = 0; kal.textContent = 'Kaldır'; kal.classList.remove('tehlike'); }, 5000); return; }
    clearTimeout(kalSor); kalSor = 0; kal.textContent = 'Kaldır'; kal.classList.remove('tehlike');
    try { await J.beyin.eslesKaldir(); } catch (e) { J.hataYaz('eşleşme kaldır', e); } baglantiYaz();
  });

  // ---- ayarlar
  for (const k of kok.querySelectorAll('[data-ayar]')) { const ad = k.dataset.ayar; k.checked = !!ayar.get(ad, ad === 'uyandirma'); k.addEventListener('change', () => ayar.set(ad, k.checked)); }
  const sesG = $('ses'), sesYaz = () => { $('ses-yazi').textContent = +sesG.value ? `Yüzde ${sesG.value}` : 'Kapalı'; sesG.style.setProperty('--dolu', sesG.value + '%'); };
  sesG.value = Math.round(ayar.get('sesDuzeyi', 0.9) * 100); sesYaz();
  sesG.addEventListener('input', sesYaz); sesG.addEventListener('change', () => ayar.set('sesDuzeyi', sesG.value / 100));
  bus.on('ayar:degisti', v => { const k = kok.querySelector(`[data-ayar="${v.ad}"]`); if (k) k.checked = !!v.deger; if (v.ad === 'sesDuzeyi' && document.activeElement !== sesG) { sesG.value = Math.round(Math.min(1, v.deger) * 100); sesYaz(); } });

  mikOku(); baglantiYaz(); manzaraCiz();

  return {
    onizle, onizlemeKapat,
    tick(dt) { // önizleme kamerası: hedefe yumuşak yaklaşır
      if (!oda) return;
      const k = 1 - Math.pow(0.5, dt / 0.045); yaw += (hedefY - yaw) * k; pitch += (hedefP - pitch) * k; kamera.rotation.set(pitch, yaw, 0, 'YXZ');
    },
  };
}
