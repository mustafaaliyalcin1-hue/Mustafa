// Giriş sayfası, alttaki kumanda çubuğu, klavye ve bakış. Bilgisayar sürümüne özel.
import * as THREE from 'three';
import { perdeYap } from './acilis/perde.js';
import { HAREKET } from './acilis/eller.js';
import { UYGULAMA } from './esles.js';

const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const S = { carpi: 'M6 6l12 12M18 6 6 18', mik: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3M5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21', el: 'M7.500 12V6.500a1.500 1.500 0 0 1 3 0V11M10.500 10.500v-6a1.500 1.500 0 0 1 3 0v6M13.500 11V5.500a1.500 1.500 0 0 1 3 0V13M16.500 9.500a1.500 1.500 0 0 1 3 0V15a6 6 0 0 1-6 6h-1c-2.500 0-4-1-5.300-3L4.600 14.300a1.500 1.500 0 0 1 2.400-1.800l.500.700', arka: 'M4 7h3l1.500-2.500h7L17 7h3v12H4zM12 9.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7', tam: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', soru: 'M9 9a3 3 0 1 1 4.500 2.600c-1 .600-1.500 1.100-1.500 2.400M12 17.500v.1', cik: 'M14 4h6v16h-6M4 12h11M11 8l4 4-4 4' };
const TUS = [['Boşluk', 'Jarvis dinlesin'], ['Enter', 'Jarvis’e yaz'], ['H', 'Kask ekranını aç, kapat'], ['Esc', 'Paneli kapat, soruda vazgeç'], ['F', 'Tam ekran'], ['Yön tuşları', 'Etrafa bak, Home ortalar']];

const SAYFA = sunucu => `
<div class="sayfa">
  <header class="giris">
    <canvas class="manzara" aria-hidden="true"></canvas>
    <div class="giris-ic">
      <h1>Jarvis</h1>
      <p class="tanim" data-tanim>Bilgisayar sürümü. “Hey Jarvis” de, yaz, fareyle tıkla ya da elini kameraya göster.</p>
      <div class="dugmeler">
        <button class="ana" data-kod-al hidden>Eşleşme kodu al</button>
        <button class="ana" data-basla disabled><span>Hazırlanıyor</span></button>
      </div>
      <p class="misafir-not" data-misafir-gir><a class="ikinci" href="?misafir&gir">Misafir olarak gir</a><span>Jarvis senin değilse bunu kullan: kod ve hesap gerekmez.</span></p>
      <p class="misafir-not" data-misafir-not hidden><span>Modeller, çizim, piyano, oyunlar, zamanlayıcılar ve hava durumu açık. Sohbet, WhatsApp ve bilgisayar kumandası misafir modunda yok.</span><span data-misafir-ses></span><a href="./">Kendi Jarvis’ine dön</a></p>
      <section class="esles" data-esles hidden aria-label="Bu sayfayı hesabına bağla">
        <p class="durum-yazi" data-esles-mesaj role="status" aria-live="polite"></p>
        <div data-esles-kod hidden>
          <p class="kod" data-kod></p>
          <p class="kucuk" data-kod-sure></p>
          <h3>Kodu onaylamak için birini yap</h3>
          <ol class="yollar">
            <li data-yol-pc></li>
            <li><b>Eski Jarvis ile:</b> telefonunda <a href="https://${UYGULAMA}/" target="_blank" rel="noopener">${UYGULAMA}</a> sayfasını aç, ⚙ işaretine bas, “VR gözlüğünü eşleştir” bölümüne kodu yaz. Bu tuş yalnız o sayfada uygulama anahtarın kayıtlıysa görünür.</li>
            <li><b>Anahtarla:</b> <a href="${sunucu}/esles" target="_blank" rel="noopener">${sunucu.replace(/^https?:\/\//, '')}/esles</a> sayfasını aç, kodu ve anahtarını yaz. Anahtar, Render’da jarvis-server’ın Environment bölümündeki JARVIS_APP_SECRET değeridir. Kimseyle paylaşma.</li>
          </ol>
        </div>
      </section>
      <p class="durum-yazi" data-mesaj role="status" aria-live="polite"></p>
    </div>
  </header>
  <p class="bagli" data-bagli hidden></p>
  <section class="bolum" aria-labelledby="b-ayar">
    <h2 id="b-ayar">Ayarlar</h2>
    <div class="ayarlar">
      <label class="ayar" data-sahip><span><b>“Hey Jarvis” ile uyansın</b><small>Kapalıysa yalnız boşluk tuşu, düğme ya da el hareketiyle dinler.</small></span><input type="checkbox" role="switch" data-ayar="uyandirma"></label>
      <label class="ayar"><span><b>Elleri kamerayla gör</b><small>Kamera görüntüsü bilgisayarından çıkmaz ve kaydedilmez. Kapalıyken her şey fare ve klavyeyle çalışır.</small></span><input type="checkbox" role="switch" data-ayar="elKamera"></label>
      <label class="ayar"><span><b>Arkada kamera görüntüsü olsun</b><small>Kask ekranı karanlık yerine kendi odanın üstüne gelir.</small></span><input type="checkbox" role="switch" data-ayar="kameraArka"></label>
      <label class="ayar"><span><b>Elimde zırh eldiveni olsun</b><small>Kamera ellerini görürken eldivenler elinin üstüne oturur.</small></span><input type="checkbox" role="switch" data-ayar="zirh"></label>
      <label class="ayar"><span><b>Kısa açılış</b><small>Zırhlı giriş atlanır, görüş yaklaşık iki saniyede açılır.</small></span><input type="checkbox" role="switch" data-ayar="kisaAcilis"></label>
      <label class="ayar"><span><b>Jarvis’in sesi</b><small data-ses-yazi></small></span><input type="range" min="0" max="100" step="5" data-ses></label>
      <div class="ayar" data-kaldir-satir hidden><span><b>Eşleşmeyi kaldır</b><small>Bu tarayıcı hesabını kullanamaz olur, yeniden kod gerekir.</small></span><button class="ikinci" data-kaldir>Kaldır</button></div>
    </div>
  </section>
  <section class="bolum" aria-labelledby="b-tus">
    <h2 id="b-tus">Klavye ve fare</h2>
    <dl class="tuslar">${TUS.map(([a, b]) => `<div><dt><kbd>${a}</kbd></dt><dd>${b}</dd></div>`).join('')}</dl>
    <p class="kucuk">Panelleri üst şeridinden sürükle. 3D modelde sol tuş taşır, sağ tuş çevirir, tekerlek büyütür. Boş yeri sürüklersen etrafa bakarsın.</p>
  </section>
  <section class="bolum" aria-labelledby="b-el">
    <h2 id="b-el">El hareketleri</h2>
    <ul class="hareketler">${HAREKET.map(h => `<li>${h.cizim}<div><h3>${h.ad}</h3><p>${h.metin}</p></div></li>`).join('')}</ul>
    <p class="kucuk">Kameranın yarım metre kadar önünde, aydınlık yerde en iyi çalışır.</p>
  </section>
  <section class="bolum" aria-labelledby="b-model">
    <h2 id="b-model">3D modeller</h2>
    <p>“Modelleri göster” ya da “Sedanı göster” de. “Ayır” dersen parçalarına açılır, “birleştir” toplar, “rengini göster” gerçek rengine çevirir.</p>
    <p class="kucuk" style="margin-top:14px">Araç modelleri: Daniel Zhabotinsky ve REM_Yankee, Sketchfab, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, sadeleştirildi. El bulma: Google MediaPipe, Apache 2.0.</p>
  </section>
</div>
<div class="cubuk" data-cubuk data-fare="yok" hidden>
  <button data-dinle aria-pressed="false" title="Konuş (boşluk)">${svg(S.mik)}<span>Konuş</span></button>
  <form data-sor-form><input type="text" data-sor autocomplete="off" enterkeyhint="send" aria-label="Jarvis’e yaz" placeholder="Jarvis’e yaz"></form>
  <button data-el-dugme aria-pressed="false" title="Elleri kamerayla gör">${svg(S.el)}<span data-el-yazi>El</span></button>
  <button data-arka-dugme aria-pressed="false" aria-label="Arkada kamera görüntüsü" title="Arkada kamera görüntüsü">${svg(S.arka)}</button>
  <button data-yardim aria-label="Yardım" title="Yardım">${svg(S.soru)}</button>
  <button data-tam aria-label="Tam ekran" title="Tam ekran (F)">${svg(S.tam)}</button>
  <button class="sahne" data-sahne hidden title="Açık olanı kapat (Esc)">${svg(S.carpi)}<span></span></button>
  <button data-gec hidden>Açılışı geç</button>
  <button data-cik aria-label="Çık" title="Çık">${svg(S.cik)}</button>
</div>`;

export default function kur(J) {
  const { bus, durum, ayar, kamera, isleyici } = J, kok = document.getElementById('kabuk'), tuval = isleyici.domElement;
  const M = J.misafir, VARSAYILAN = { uyandirma: true, elKamera: !M, kameraArka: false, kisaAcilis: false, zirh: true }, al = ad => !!ayar.get(ad, VARSAYILAN[ad]);
  kok.innerHTML = SAYFA(J.sunucuAdresi.replace(/[<>"']/g, '')); const $ = s => kok.querySelector(`[data-${s}]`);
  const baslaD = $('basla'), mesaj = $('mesaj'), cubuk = $('cubuk'), sorG = $('sor');
  const yaz = (m = '', tur = '') => { mesaj.textContent = m; mesaj.dataset.tur = tur; }, dugmeYaz = t => { baslaD.firstElementChild.textContent = t; };

  // ---- açma: önce izinler (pencereler açılışın üstüne gelmesin), sonra Jarvis
  let mesgul = false, hazir = false;
  const izinOku = async ad => { try { return (await navigator.permissions.query({ name: ad })).state; } catch { return 'prompt'; } };
  async function mikIste() { if (!navigator.mediaDevices?.getUserMedia) { durum.mikrofon = 'yok'; return; } try { const a = await navigator.mediaDevices.getUserMedia({ audio: true }); a.getTracks().forEach(t => t.stop()); durum.mikrofon = 'var'; } catch { durum.mikrofon = 'yok'; } }
  async function gir() {
    if (mesgul || durum.xr) return; mesgul = true; yaz(); J.ses?.uyandir?.();
    try {
      if (M) durum.mikrofon = 'yok'; else if (await izinOku('microphone') !== 'granted') { dugmeYaz('Mikrofon izni bekleniyor'); await mikIste(); } else durum.mikrofon = 'var';
      if (al('elKamera') && await J.kameraEl?.kameraVar?.()) { dugmeYaz(await izinOku('camera') === 'granted' ? 'Kamera açılıyor' : 'Kamera izni bekleniyor'); await J.kameraEl.ac(); }
      await J.basla();
    } catch (e) { J.hataYaz('kabuk gir', e); yaz('Jarvis açılamadı. Sayfayı yenileyip tekrar dene.', 'hata'); }
    finally { mesgul = false; baslaAyar(); }
  }
  const baslaAyar = () => { const es = M || !!durum.eslesti || !J.beyin; baslaD.className = es ? 'ana' : 'ikinci'; if (!mesgul && hazir) dugmeYaz(M ? 'Misafir olarak gir' : es ? 'Jarvis’i aç' : 'Eşleşmeden aç'); };
  baslaD.addEventListener('click', gir);
  bus.on('hazir', () => { hazir = true; baslaD.disabled = false; baglantiYaz(); });

  // ---- karşılama resmi: arka plan + açılış perdesi bir kez çizilir
  const manzara = kok.querySelector('.manzara');
  function manzaraCiz() {
    if (durum.xr || !J.arka?.mesh) return; const s = new THREE.Scene(), perde = perdeYap(J.tema), k = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.02, 60), a = J.arka.mesh, eski = a.parent;
    k.position.set(0, 1.5, 0); k.rotation.set(-0.1, 0, 0); a.position.copy(k.position); a.visible = true; perde.mesh.position.copy(k.position); perde.mesh.rotation.copy(k.rotation); perde.ayarla(3.95, 4.3); s.add(a, perde.mesh);
    try { isleyici.render(s, k); manzara.width = tuval.width; manzara.height = tuval.height; manzara.getContext('2d').drawImage(tuval, 0, 0); } catch (e) { J.hataYaz('manzara', e); }
    eski?.add(a); perde.birak(); isleyici.clear();
  }
  let bek = 0; bus.on('boyut', () => { clearTimeout(bek); bek = setTimeout(manzaraCiz, 250); });

  // ---- oturum
  bus.on('xr:basladi', () => {
    yaw = pitch = hedefY = hedefP = 0; kamera.position.set(0, 1.5, 0); kamera.rotation.set(0, 0, 0, 'YXZ'); kamera.updateMatrixWorld(); J.bas.konum.copy(kamera.position); J.bas.yon.copy(kamera.quaternion);
    tuval.classList.add('tuval'); document.body.prepend(tuval); document.body.classList.add('acik'); cubuk.hidden = false; elYaz(); document.activeElement?.blur?.();
    if (J.kameraEl?.hata && al('elKamera')) setTimeout(() => durum.xr && bus.emit('bildirim', { metin: J.kameraEl.hata, tur: 'uyari', sure: 7 }), 7000);
  });
  bus.on('xr:bitti', () => { bus.emit('hud:kapa', { kaynak: 'cikis' }); bus.emit('panel:hepsini-kapa', {}); bus.emit('konus:sus', {}); tuval.remove(); document.body.classList.remove('acik', 'bosta'); cubuk.hidden = true; if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); baslaAyar(); yaz(); setTimeout(manzaraCiz, 50); baslaD.focus({ preventScroll: true }); });

  // ---- bakış: boş yeri sürükle ya da yön tuşları; ekran dışında açılan şeye kendiliğinden döner
  let hedefY = 0, hedefP = 0, yaw = 0, pitch = 0, suruk = null, bosta = 0, bakSonra = 0;
  const isin = new THREE.Raycaster(), fare = new THREE.Vector2(), sinir = x => Math.max(-0.9, Math.min(0.9, x));
  tuval.addEventListener('pointerdown', e => {
    const sahne = !!J.el?.sahne; if (!durum.xr || e.button !== (sahne ? 2 : 0) || (sahne && J.ozellik?.aktif === 'mezura')) return; if (document.activeElement !== document.body) document.activeElement?.blur?.();
    if (sahne) { suruk = { id: e.pointerId, x: e.clientX, y: e.clientY }; tuval.setPointerCapture?.(e.pointerId); return; } // çizim, oyun… sol tuşu kendisi kullanır; bakış sağ tuşla döner
    fare.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); isin.setFromCamera(fare, kamera);
    const nes = [...J.etkilesim.liste.entries()].filter(([n, o]) => { if (o.etkin === false) return false; for (let a = n; a; a = a.parent) if (!a.visible) return false; return true; }).map(([n]) => n);
    if (nes.length && isin.intersectObjects(nes, true).length) return; // panel/model tutuluyor: bakış dönmesin
    suruk = { id: e.pointerId, x: e.clientX, y: e.clientY }; tuval.setPointerCapture?.(e.pointerId);
  });
  tuval.addEventListener('pointermove', e => { bosta = 0; if (!suruk || suruk.id !== e.pointerId) return; const k = kamera.fov * Math.PI / 180 / innerHeight; hedefY += (e.clientX - suruk.x) * k; hedefP = sinir(hedefP + (e.clientY - suruk.y) * k); suruk.x = e.clientX; suruk.y = e.clientY; });
  for (const o of ['pointerup', 'pointercancel']) tuval.addEventListener(o, () => { suruk = null; });
  addEventListener('pointermove', () => { bosta = 0; }, { passive: true }); addEventListener('keydown', () => { bosta = 0; });
  const v = new THREE.Vector3(), q = new THREE.Quaternion();
  function gorunsun(n, yari) { // n ekranın dışında kalıyorsa en az dönüşle içeri al
    v.copy(n).sub(J.bas.konum); const u = v.length() || 1; q.setFromAxisAngle(v.clone().set(0, 1, 0), hedefY).invert(); v.applyQuaternion(q); const az = Math.atan2(v.x, -v.z), g = Math.atan(yari / u), e = Math.atan(Math.tan(kamera.fov * Math.PI / 360) * kamera.aspect) * 0.94, f = Math.max(0, e - g); if (az > f) hedefY -= az - f; else if (az < -f) hedefY += -f - az;
  }
  bus.on('model:acildi', () => { bakSonra = 0.05; });

  // ---- klavye
  const onayVar = () => J.panel?.onay != null, hudGecis = () => bus.emit(durum.hud ? 'hud:kapa' : 'hud:ac', { kaynak: 'tus' });
  const sesli = !M || !!J.kulak?.sesVar?.(); // misafir: tarayıcı sesi yazıya çevirebiliyorsa konuşur, yoksa yazar
  const dinleGecis = () => { if (!sesli && !J.acilis?.oynuyor) return sorG.focus(); if (J.acilis?.oynuyor) return bus.emit('acilis:gec', {}); bus.emit(J.kulak?.dinliyor?.() ? 'dinle:bitir' : 'dinle:basla', { kaynak: 'dugme' }); };
  const tamEkran = () => { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => {}); };
  addEventListener('keydown', e => {
    if (!durum.xr || e.ctrlKey || e.altKey || e.metaKey) return; const yaziyor = e.target.matches?.('input,textarea'), dugmede = e.target.closest?.('button,a');
    if (yaziyor) { if (e.key === 'Escape') e.target.blur(); return; } if (dugmede && (e.key === ' ' || e.key === 'Enter')) return;
    if (!e.repeat && J.ozellik?.tus?.(e, true)) { e.preventDefault(); return; }
    const bak = { ArrowLeft: [0.15, 0], ArrowRight: [-0.15, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key];
    if (bak) { hedefY += bak[0]; hedefP = sinir(hedefP + bak[1]); } else if (e.repeat) return;
    else if (e.key === ' ') dinleGecis(); else if (e.key === 'Enter') sorG.focus(); else if (e.key === 'Home') { hedefY = Math.round(hedefY / (2 * Math.PI)) * 2 * Math.PI; hedefP = 0; setTimeout(() => bus.emit('gorus:ortala', {}), 350); }
    else if (e.key === 'h' || e.key === 'H') hudGecis(); else if (e.key === 'f' || e.key === 'F') tamEkran(); else if (e.key === 'Escape') kacis(); else return;
    e.preventDefault();
  });
  addEventListener('keyup', e => { J.ozellik?.tus?.(e, false); });
  const sahneD = $('sahne'); let sahneAd = ''; sahneD.addEventListener('click', () => { sahneD.blur(); J.ozellik?.kapat(); });
  const sahneYaz = () => { const a = J.ozellik?.baslik?.() || ''; if (a === sahneAd) return; sahneAd = a; sahneD.hidden = !a; sahneD.lastElementChild.textContent = a + ' · kapat'; };
  function kacis() {
    const din = J.kulak?.dinliyor?.(); if (din) bus.emit('dinle:iptal', {}); if (onayVar()) return bus.emit('onay:cevap', { id: J.panel.onay, evet: false, kaynak: 'klavye' }); if (din) return; if (J.ozellik?.aktif) return J.ozellik.kapat();
    const L = [...(J.panel?._acik?.values?.() || [])].filter(p => !p.onay).sort((a, b) => b.acildi - a.acildi); if (L[0]) return J.panel.kapa(L[0].id); const m = J.model?.liste?.(); if (m?.length) J.model.kapat(m[m.length - 1].ad); else if (J.acilis?.oynuyor) bus.emit('acilis:gec', {});
  }

  // ---- kumanda çubuğu
  $('dinle').addEventListener('click', e => { dinleGecis(); e.currentTarget.blur(); });
  $('sor-form').addEventListener('submit', e => { e.preventDefault(); const m = sorG.value.trim(); if (!m) return; sorG.value = ''; bus.emit('sor', { metin: m }); });
  $('yardim').addEventListener('click', e => { bus.emit('eylem', { ad: 'panel_ac', veri: { tur: 'yardim' } }); e.currentTarget.blur(); });
  $('tam').addEventListener('click', e => { tamEkran(); e.currentTarget.blur(); }); $('cik').addEventListener('click', () => J.bitir()); $('gec').addEventListener('click', () => bus.emit('acilis:gec', {}));
  $('el-dugme').addEventListener('click', async e => { const d = e.currentTarget; d.blur(); if (J.kameraEl?.acik) { ayar.set('elKamera', false); J.kameraEl.kapat(); return; } ayar.set('elKamera', true); if (!(await J.kameraEl?.ac?.())) bus.emit('bildirim', { metin: J.kameraEl?.hata || 'Kamera açılamadı.', tur: 'uyari', sure: 6 }); });
  $('arka-dugme').addEventListener('click', async e => { e.currentTarget.blur(); const y = !al('kameraArka'); if (y && !J.kameraEl?.acik && !(await J.kameraEl?.ac?.())) return bus.emit('bildirim', { metin: J.kameraEl?.hata || 'Kamera açılamadı.', tur: 'uyari', sure: 6 }); ayar.set('kameraArka', y); });
  function elYaz() { const a = !!J.kameraEl?.acik, h = !!J.kameraEl?.hazir; $('el-dugme').setAttribute('aria-pressed', String(a)); $('el-yazi').textContent = a ? h ? 'El açık' : 'El yükleniyor' : 'El kapalı'; $('arka-dugme').setAttribute('aria-pressed', String(a && al('kameraArka'))); }
  bus.on('kamera:durum', elYaz); bus.on('jarvis:durum', ({ durum: d }) => { const k = d === 'dinliyor'; $('dinle').setAttribute('aria-pressed', String(k)); $('dinle').querySelector('span').textContent = k ? 'Dinliyor' : 'Konuş'; });
  bus.on('acilis:basla', () => { $('gec').hidden = false; }); bus.on('acilis:bitti', () => { $('gec').hidden = true; });

  // ---- eşleşme
  const es = $('esles'), esMesaj = $('esles-mesaj'); let kodBitis = 0, kodSay = 0, kodIs = 0, pcAcildi = false;
  const beyinVar = () => !M && typeof J.beyin?.eslesBaslat === 'function';
  function pcYolu() {
    const v2 = /^[2-9]/.test(durum.kopruSurum || '');
    $('yol-pc').innerHTML = '<b>En kolayı:</b> ' + (pcAcildi ? 'bu bilgisayarda açılan küçük Jarvis penceresinde kodu karşılaştır, “Evet”e bas. Pencere “gözlük” yazsa da bu sayfa içindir.' : durum.pcBagli && !v2 ? 'bilgisayarındaki Jarvis köprüsü eski sürüm, izin penceresini açamıyor. Güncelleyince yeni kod al.' : durum.pcBagli ? 'izin penceresi açılmadı. Jarvis köprüsü başka bir bilgisayarda ya da ağda çalışıyor olabilir. Aşağıdaki yollardan birini kullan.' : 'bu bilgisayarda Jarvis köprüsü çalışırsa izin penceresi kendiliğinden açılır. Köprü şu an bağlı değil: başlat, sonra yeni kod al.');
  }
  function eslesGoster(kodlu) { $('kod-al').hidden = kodlu || !beyinVar() || !!durum.eslesti; $('esles-kod').hidden = !kodlu; $('tanim').hidden = kodlu; if (kodlu) pcYolu(); baslaAyar(); }
  function kodDurdur() { clearInterval(kodSay); kodBitis = 0; eslesGoster(false); }
  async function kodAl() {
    const is = ++kodIs, d = $('kod-al'); d.disabled = true; esMesaj.dataset.tur = ''; esMesaj.textContent = 'Kod isteniyor'; const yavas = setTimeout(() => { if (is === kodIs) esMesaj.textContent = 'Sunucu uyanıyor, bir dakika kadar sürebilir'; }, 4000);
    try {
      const v = await J.beyin.eslesBaslat(); pcAcildi = !!v.bilgisayar; const kod = String(v?.kod || ''); if (!/^\d{6}$/.test(kod)) throw new Error('kod gelmedi'); if (durum.eslesti) return;
      $('kod').innerHTML = `<span>${kod.slice(0, 3)}</span><span>${kod.slice(3)}</span>`; $('kod').setAttribute('aria-label', kod.split('').join(' ')); esMesaj.textContent = ''; eslesGoster(true); $('kod').scrollIntoView({ block: 'center', behavior: 'smooth' }); kodBitis = Date.now() + (v.sure || 300) * 1000; clearInterval(kodSay);
      const say = () => { const k = Math.round((kodBitis - Date.now()) / 1000); if (k <= 0) { kodDurdur(); d.textContent = 'Yeni kod al'; esMesaj.textContent = 'Kodun süresi doldu.'; return; } $('kod-sure').textContent = `Kod ${Math.floor(k / 60)}:${String(k % 60).padStart(2, '0')} daha geçerli. Onaylayınca burası kendiliğinden kapanır.`; }; say(); kodSay = setInterval(say, 1000);
    } catch (e) { esMesaj.dataset.tur = 'hata'; esMesaj.textContent = /deneme|eşleşme/i.test(e?.message || '') ? e.message : 'Sunucudan kod alınamadı. İnternetini kontrol edip tekrar dene.'; }
    finally { clearTimeout(yavas); d.disabled = false; }
  }
  $('kod-al').addEventListener('click', kodAl);
  bus.on('esles:bitti', v => { if (!durum.eslesti) { kodDurdur(); $('kod-al').textContent = 'Yeni kod al'; esMesaj.textContent = v?.durum === 'reddedildi' ? 'Eşleşme reddedildi.' : 'Kodun süresi doldu.'; } });
  function baglantiYaz() {
    const var_ = beyinVar(), e = !!durum.eslesti; es.hidden = !var_ || e; if (e) { clearInterval(kodSay); $('esles-kod').hidden = true; $('tanim').hidden = false; $('kod-al').hidden = true; } else { $('kod-al').hidden = !var_ || !$('esles-kod').hidden; if (!$('esles-kod').hidden) pcYolu(); } baslaAyar();
    $('misafir-gir').hidden = M; $('misafir-not').hidden = !M;
    $('tanim').textContent = M ? 'Misafir modu. Kod ve hesap gerekmez: konuş, yaz ya da fareyle tıkla.' : e ? 'Bilgisayar sürümü. “Hey Jarvis” de, yaz, fareyle tıkla ya da elini kameraya göster.' : durum.sunucuBakildi && !durum.sunucu ? 'Sunucuya ulaşılamıyor. İnternetini kontrol et, birazdan yeniden denenecek.' : 'Bu sayfa henüz eşleşmedi. Bir kez hesabına bağla, yoksa Jarvis sana cevap veremez.';
    const b = $('bagli'); b.hidden = !var_ || !e; b.dataset.iyi = String(!!durum.kopru); b.textContent = durum.kopru ? 'Hesabın bağlı, Jarvis köprüsü çalışıyor.' : durum.sunucu ? 'Hesabın bağlı ama Jarvis köprüsü çalışmıyor. Köprüyü başlat, yoksa Claude, WhatsApp ve Spotify çalışmaz.' : 'Hesabın bağlı. Sunucuya ulaşılıyor.';
    $('kaldir-satir').hidden = !e || typeof J.beyin?.eslesKaldir !== 'function';
  }
  bus.on('baglanti', baglantiYaz);
  const kal = $('kaldir'); let kalSor = 0;
  kal.addEventListener('click', async () => {
    const eski = () => { kalSor = 0; kal.textContent = 'Kaldır'; kal.classList.remove('tehlike'); }; if (!kalSor) { kal.textContent = 'Evet, kaldır'; kal.classList.add('tehlike'); kalSor = setTimeout(eski, 5000); return; }
    clearTimeout(kalSor); eski(); try { await J.beyin.eslesKaldir(); } catch (e) { J.hataYaz('eşleşme kaldır', e); } baglantiYaz();
  });

  // ---- ayarlar
  for (const k of kok.querySelectorAll('[data-ayar]')) { const ad = k.dataset.ayar; k.checked = al(ad); k.addEventListener('change', () => ayar.set(ad, k.checked)); }
  const sesG = $('ses'), sesYaz = () => { $('ses-yazi').textContent = +sesG.value ? `Yüzde ${sesG.value}` : 'Kapalı'; sesG.style.setProperty('--dolu', sesG.value + '%'); };
  sesG.value = Math.round(ayar.get('sesDuzeyi', 0.9) * 100); sesYaz(); sesG.addEventListener('input', sesYaz); sesG.addEventListener('change', () => ayar.set('sesDuzeyi', sesG.value / 100));
  bus.on('ayar:degisti', v => { const k = kok.querySelector(`[data-ayar="${v.ad}"]`); if (k) k.checked = al(v.ad); if (v.ad === 'kameraArka') elYaz(); if (v.ad === 'sesDuzeyi' && document.activeElement !== sesG) { sesG.value = Math.round(Math.min(1, v.deger) * 100); sesYaz(); } });
  if (M) { for (const n of kok.querySelectorAll('[data-sahip]')) n.hidden = true; $('dinle').hidden = !sesli; $('misafir-ses').textContent = sesli ? '“Konuş”a basarsan sesini tarayıcının kendi konuşma hizmeti yazıya çevirir (Chrome’da Google). Yazarsan mikrofon hiç açılmaz.' : 'Bu tarayıcı sesi yazıya çeviremiyor, komutlarını yazarak ver.'; if (J.PARAM.has('gir')) { history.replaceState(null, '', '?misafir'); bus.once('hazir', () => setTimeout(gir, 150)); } }
  baglantiYaz(); manzaraCiz();

  return {
    tick(dt) { sahneYaz();
      if (!durum.xr) return; bosta += dt; const B = bosta > 5 && document.activeElement !== sorG && durum.girdi !== 'yok'; if (B !== document.body.classList.contains('bosta')) document.body.classList.toggle('bosta', B);
      const im = J.el?.isin?.('sag'), c = suruk ? 'grabbing' : durum.girdi === 'fare' && im?.vuruyor ? 'pointer' : ''; if (tuval.style.cursor !== c) tuval.style.cursor = c;
      if (bakSonra > 0 && (bakSonra -= dt) <= 0) for (const m of J.model?._liste || []) if (m.gor) gorunsun(m.konum, m.enUzun * m.olcek * 0.5);
      const k = 1 - Math.pow(0.5, dt / 0.07); yaw += (hedefY - yaw) * k; pitch += (hedefP - pitch) * k; const gb = J.girisBak; kamera.rotation.set(pitch + (gb?.p || 0), yaw, gb?.r || 0, 'YXZ'); const gf = Math.min(112, J.tabanFov + (gb?.f || 0)); if (Math.abs(gf - kamera.fov) > 0.01) { kamera.fov = gf; kamera.updateProjectionMatrix(); } // girişte bakışı zırh çizelgesi yürütür
    },
  };
}
