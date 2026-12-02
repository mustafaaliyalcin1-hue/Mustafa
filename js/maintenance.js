// Mola / bakım: uygulama belirli bir saate kadar kapalı kalır, sonra kendiliğinden açılır.
// Kaynaklar: 1) sitedeki kapali.json {"until": <ms>} → bütün cihazlar
//            2) Hata Kumandası'ndan gelen "bakim" komutu (zaman damgası) → yalnızca o cihaz
import { readChaos } from "./chaos.js";

let fileUntil = 0;
let fileOff = false; // {"bakim": true} → süresiz bakım
let el = null;

async function fetchFile() {
  try {
    const r = await fetch(`kapali.json?t=${Date.now()}`, { cache: "no-store" });
    if (r.ok) { const j = await r.json(); fileUntil = +j.until || 0; fileOff = j.bakim === true; }
  } catch { /* çevrimdışı: son bilinen değer */ }
  tick();
}

const until = () => Math.max(fileUntil, +readChaos().bakim || 0);
const fmt = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

function tick() {
  const left = until() - Date.now();
  if (fileOff) {
    // Süresiz bakım: geri sayım yok
    if (!el || !el.classList.contains("maint")) {
      el?.remove();
      el = document.createElement("div");
      el.className = "pause-screen maint";
      el.setAttribute("role", "alertdialog");
      el.setAttribute("aria-label", "Uygulama bakımda");
      el.innerHTML = `<div class="pause-box">
        <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
        <h2>Bakımdayız</h2>
        <p>Uygulamayı senin için daha da güzelleştiriyoruz. Kısa süre sonra yeniden açılacak.</p>
        <p class="pause-note">İlerlemen ve yıldızların güvende.</p>
      </div>`;
      document.body.appendChild(el);
    }
    return;
  }
  if (el?.classList.contains("maint")) { el.remove(); el = null; }
  if (left > 0) {
    if (!el) {
      el = document.createElement("div");
      el.className = "pause-screen";
      el.setAttribute("role", "alertdialog");
      el.setAttribute("aria-label", "Uygulama kısa bir mola veriyor");
      el.innerHTML = `<div class="pause-box">
        <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
        <h2>Kısa bir mola</h2>
        <p>Uygulama biraz dinleniyor. Birazdan yeniden açılacak.</p>
        <div class="pause-time" id="pauseTime">${fmt(left)}</div>
        <p class="pause-note">Bu sırada su içip biraz hareket edebilirsin.</p>
      </div>`;
      document.body.appendChild(el);
    }
    el.querySelector("#pauseTime").textContent = fmt(left);
  } else if (el) {
    el.remove(); el = null;
  }
}

fetchFile();
setInterval(tick, 1000);
setInterval(fetchFile, 30000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) fetchFile(); });
