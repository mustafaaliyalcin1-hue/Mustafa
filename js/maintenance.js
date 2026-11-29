// Mola / bakım: uygulama belirli bir saate kadar kapalı kalır, sonra kendiliğinden açılır.
// Kaynaklar: 1) sitedeki kapali.json {"until": <ms>} → bütün cihazlar
//            2) Hata Kumandası'ndan gelen "bakim" komutu (zaman damgası) → yalnızca o cihaz
import { readChaos } from "./chaos.js";

let fileUntil = 0;
let el = null;

async function fetchFile() {
  try {
    const r = await fetch(`kapali.json?t=${Date.now()}`, { cache: "no-store" });
    if (r.ok) { const j = await r.json(); fileUntil = +j.until || 0; }
  } catch { /* çevrimdışı: son bilinen değer */ }
  tick();
}

const until = () => Math.max(fileUntil, +readChaos().bakim || 0);
const fmt = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

function tick() {
  const left = until() - Date.now();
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
