// EKRAN AYARI: tarayıcı ekranın gerçek boyunu bilemez. Banka kartı her yerde aynı boydadır (85,6 × 54 mm): kart ekrana dayanır, çerçeve karta uydurulur.
// Saklanan: 1 cm kaç CSS pikseli. Ayarlanmadıysa tarayıcının varsayımı (96 nokta/inç) kullanılır ve sonuç "yaklaşık" sayılır.
const VARSAYIM = 96 / 2.54, EN = 8.56, BOY = 5.398;
export const pxCm = J => { const n = +J.ayar.get('mezura:pxcm', 0); return n > 15 && n < 200 ? n : VARSAYIM; };
export const ayarli = J => !!J.ayar.get('mezura:pxcm', 0);

export function ayarAc(J, bitti) {
  const k = document.createElement('section'); k.className = 'kart-ayar'; k.dataset.fare = 'yok'; k.setAttribute('aria-label', 'Cetvel ayarı');
  k.innerHTML = '<div class="kart" aria-hidden="true"></div><p>Bir banka kartını ekrana daya. Çerçeve kartla aynı boya gelene kadar çubuğu kaydır.</p><input type="range" min="22" max="110" step="0.2" aria-label="Kartın ekrandaki boyu"><div class="dugmeler"><button class="ana" data-tamam>Tamam</button><button class="ikinci" data-atla>Şimdilik geç</button></div>';
  const kart = k.querySelector('.kart'), cubuk = k.querySelector('input'), ciz = () => { kart.style.width = EN * cubuk.value + 'px'; kart.style.height = BOY * cubuk.value + 'px'; kart.style.borderRadius = 0.32 * cubuk.value + 'px'; };
  cubuk.value = pxCm(J); ciz(); cubuk.addEventListener('input', ciz); const sil = () => k.remove(), son = ok => { if (!k.isConnected) return; if (ok) J.ayar.set('mezura:pxcm', +cubuk.value); sil(); bitti(ok); };
  k.addEventListener('wheel', e => { e.preventDefault(); cubuk.value = +cubuk.value - Math.sign(e.deltaY) * 0.4; ciz(); }, { passive: false });
  k.querySelector('[data-tamam]').addEventListener('click', () => son(true)); k.querySelector('[data-atla]').addEventListener('click', () => son(false)); k.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') son(false); if (e.key === 'Enter') { e.preventDefault(); son(true); } });
  document.body.append(k); cubuk.focus({ preventScroll: true }); return sil;
}
