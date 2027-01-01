// Yayından önce çalıştır: node arac/surum.mjs
// Kod dosyalarının özetinden sürüm üretir; index.html'e ve surum.json'a yazar. Sayfa bununla eski dosyaları kendisi bırakır.
import crypto from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const kok = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), L = ['index.html'];
const gez = d => { for (const e of fs.readdirSync(path.join(kok, d), { withFileTypes: true })) { const y = d + '/' + e.name; if (e.isDirectory()) gez(y); else if (/\.(js|css|json)$/.test(e.name)) L.push(y); } };
gez('js'); gez('css'); gez('vendor/three'); L.sort();
const ad = path.join(kok, 'index.html'), ham = fs.readFileSync(ad, 'utf8').replace(/window\.__surum = '[^']*'/, "window.__surum = 'yok'"), h = crypto.createHash('sha256');
for (const f of L) h.update(f + '\0').update(f === 'index.html' ? ham : fs.readFileSync(path.join(kok, f)));
const surum = h.digest('hex').slice(0, 12); fs.writeFileSync(ad, ham.replace("window.__surum = 'yok'", `window.__surum = '${surum}'`)); fs.writeFileSync(path.join(kok, 'surum.json'), JSON.stringify({ surum, dosyalar: L }) + '\n'); console.log(surum, L.length, 'dosya');
