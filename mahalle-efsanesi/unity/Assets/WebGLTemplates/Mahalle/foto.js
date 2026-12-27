// MAHALLE EFSANESİ · fotoğraf modunda çekilen resmin penceresi: bak, indir, paylaş. Unity JPEG'i window.__foto(blob) ile verir (index.html).
const STIL = `
.mf { position: fixed; inset: 0; z-index: 4; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px; box-sizing: border-box; padding: calc(14px + env(safe-area-inset-top)) calc(14px + env(safe-area-inset-right)) calc(16px + env(safe-area-inset-bottom)) calc(14px + env(safe-area-inset-left)); background: rgba(9, 24, 35, .78); touch-action: auto; animation: mfAc .15s ease-out }
@keyframes mfAc { from { opacity: 0 } }
.mf figure { display: flex; flex-direction: column; min-height: 0; margin: 0; padding: 10px 10px 0; background: #fffaf0; border-radius: 6px; box-shadow: 2px 7px 0 #06161f }
.mf img { display: block; min-height: 0; max-width: min(900px, calc(100vw - 48px)); max-height: calc(100vh - 170px); max-height: calc(100dvh - 170px); object-fit: contain; border-radius: 3px; -webkit-touch-callout: default }
.mf figcaption { padding: 7px 4px 9px; text-align: center; font: 600 16px/1.3 Yazi, system-ui, sans-serif; color: #143a52 }
.mf div { display: flex; gap: 10px; width: min(460px, 100%) }
.mf button { flex: 1 1 0; min-height: 48px; padding: 0 12px; font: 600 17px/1 Yazi, system-ui, sans-serif; border: 0; border-radius: 9px; cursor: pointer; color: #2b2118; background: #ebdcb8; box-shadow: 0 4px 0 #c9b27c }
.mf button.ana { color: #fff3d6; background: #d8501a; box-shadow: 0 4px 0 #b83f10 }
.mf button:active { transform: translateY(3px); box-shadow: 0 1px 0 #b83f10 }
.mf button:focus-visible { outline: 3px solid #f7ecd2; outline-offset: 3px }
@media (orientation: landscape) and (max-height: 500px) { .mf { flex-direction: row } .mf img { max-width: calc(100vw - 250px); max-height: calc(100vh - 80px) } .mf div { flex-direction: column; width: 160px } .mf button { flex: none } }
@media (prefers-reduced-motion: reduce) { .mf { animation: none } }`;
let acik = null, adres = null, no = 0;
export function kapat() { acik?.remove(); acik = null; if (adres) URL.revokeObjectURL(adres); adres = null; removeEventListener('keydown', tus, true); document.getElementById('unity-canvas')?.focus(); }
/// Pencere açıkken tuşlar oyuna gitmez; Esc kapatır.
function tus(e) { if (e.key === 'Tab' || e.key === 'Enter' || e.key === ' ') { e.stopImmediatePropagation(); return; } e.stopImmediatePropagation(); if (e.key === 'Escape') { e.preventDefault(); kapat(); } }
export function goster(blob) {
  kapat(); if (!document.getElementById('mf-stil')) { const s = document.createElement('style'); s.id = 'mf-stil'; s.textContent = STIL; document.head.append(s); }
  adres = URL.createObjectURL(blob); const ad = 'mahalle-efsanesi-' + (++no) + '.jpg', k = document.createElement('section'); k.className = 'mf'; k.setAttribute('role', 'dialog'); k.setAttribute('aria-label', 'Çektiğin fotoğraf');
  const f = document.createElement('figure'), i = document.createElement('img'), y = document.createElement('figcaption'), b = document.createElement('div'); i.src = adres; i.alt = 'Oyunda çektiğin fotoğraf'; y.textContent = 'Kavaklıdere hatırası'; f.append(i, y);
  const dugme = (yazi, ana, fn) => { const d = document.createElement('button'); d.type = 'button'; d.textContent = yazi; if (ana) d.className = 'ana'; d.addEventListener('click', fn); b.append(d); return d; };
  dugme('İndir', true, () => { const a = document.createElement('a'); a.href = adres; a.download = ad; a.click(); });
  const dosya = new File([blob], ad, { type: 'image/jpeg' }); if (navigator.canShare?.({ files: [dosya] })) dugme('Paylaş', false, () => navigator.share({ files: [dosya] }).catch(() => {}));
  const kd = dugme('Kapat', false, kapat); for (const t of ['contextmenu', 'touchmove', 'pointerdown', 'mousedown']) k.addEventListener(t, e => e.stopPropagation(), { passive: true });
  k.append(f, b); document.body.append(k); acik = k; if (document.pointerLockElement) document.exitPointerLock(); addEventListener('keydown', tus, true); kd.focus();
}
