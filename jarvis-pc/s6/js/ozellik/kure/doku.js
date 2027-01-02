// Ülke sınırlarını (veri/ulkeler.json) küre dokusuna çevirir. Kimlik dokusu: hangi nokta hangi ülke. Çizgi dokusu: kıyıya (R) ve sınıra (G) uzaklık.
// Uzaklık dokusu sayesinde çizgiler her büyütmede keskin kalır. İş küçük dilimlere bölünür; kare atlatmaz. three gerekmez (ülke bulma kısmı saf).
export const W = 2048, H = 1024, ENUZ = 0.9; // ENUZ: çizgi dokusunun kapsadığı en büyük uzaklık (derece)
const DER = Math.PI / 180, MINIK = 0.55; // haritada çizilemeyecek kadar küçük ülkelerin işaret yarıçapı (derece)
const ara = () => new Promise(c => setTimeout(c, 0));
let soz = null;
export const veriAl = () => soz ||= fetch(new URL('../../../../veri/ulkeler.json', import.meta.url)).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(coz).catch(h => { soz = null; throw h; });
// → {liste:[{no, kod, ad, baskent, x, y, boy, halka:[Int32Array…]}]}; no 1'den başlar, 0 deniz
export function coz(v) {
  const liste = v.ulkeler.map(([kod, ad, baskent, x, y, boy, h], i) => ({ no: i + 1, kod, ad, baskent, x, y, boy, halka: h.map(d => { const o = new Int32Array(d.length); let a = 0, b = 0; for (let j = 0; j < d.length; j += 2) { o[j] = a += d[j]; o[j + 1] = b += d[j + 1]; } return o; }) }));
  return { liste, kod: new Map(liste.map(u => [u.kod, u])) };
}
const X = a => (a / 100 + 180) * W / 360, Y = b => (b / 100 + 90) * H / 180;

export async function kimlikYap(V, dilim = 7) {
  const K = new Uint8Array(W * H); let t = performance.now();
  for (const u of [...V.liste].sort((a, b) => b.halka.length - a.halka.length)) { // minikler en son: büyük komşunun üstünde kalsın
    const kes = new Map();
    for (const q of u.halka) for (let i = 0, n = q.length; i < n; i += 2) { // tarama çizgisi: satır ortasını kesen kenarlar
      const j = (i + 2) % n; let x0 = X(q[i]), y0 = Y(q[i + 1]), x1 = X(q[j]), y1 = Y(q[j + 1]); if (y0 === y1) continue; if (y0 > y1) { [x0, x1] = [x1, x0]; [y0, y1] = [y1, y0]; }
      for (let s = Math.max(0, Math.ceil(y0 - 0.5)); s < H && s + 0.5 < y1; s++) { let L = kes.get(s); if (!L) kes.set(s, L = []); L.push(x0 + (s + 0.5 - y0) * (x1 - x0) / (y1 - y0)); }
    }
    for (const [s, L] of kes) { L.sort((a, b) => a - b); for (let i = 0; i + 1 < L.length; i += 2) for (let x = Math.ceil(L[i] - 0.5); x < L[i + 1] - 0.5; x++) K[s * W + ((x % W) + W) % W] = u.no; }
    if (!u.halka.length) daire(u, (k, d) => { if (d < MINIK) K[k] = u.no; }, MINIK);
    if (performance.now() - t > dilim) { await ara(); t = performance.now(); }
  }
  return K;
}
function daire(u, fn, r) { // merkezin çevresindeki dokular ve derece cinsinden uzaklıkları
  const c = Math.cos(u.y * DER), x = X(u.x * 100), y = Y(u.y * 100), ry = Math.ceil(r * H / 180) + 1, rx = Math.ceil(ry / c); for (let j = Math.floor(y) - ry; j <= y + ry; j++) if (j >= 0 && j < H) for (let i = Math.floor(x) - rx; i <= x + rx; i++) fn(j * W + ((i % W) + W) % W, Math.hypot((i + 0.5 - x) * c, j + 0.5 - y) * 180 / H);
}
export async function cizgiYap(V, dilim = 7) {
  const D = new Uint8Array(W * H * 2).fill(255), kim = new Map(), anah = (a, b, c, d) => { const p = ((a % 36000) + 36000) % 36000 * 18001 + b + 9000, q = ((c % 36000) + 36000) % 36000 * 18001 + d + 9000; return p < q ? p + ',' + q : q + ',' + p; };
  const gez = fn => { for (const u of V.liste) for (const q of u.halka) for (let i = 0, n = q.length; i < n; i += 2) { const j = (i + 2) % n; if (q[i + 1] <= -8990 && q[j + 1] <= -8990 || Math.abs(q[i] - q[j]) < 2 && Math.min(q[i + 1], q[j + 1]) <= -9000) continue; if (fn(q[i], q[i + 1], q[j], q[j + 1], u.no) === false) return; } };
  gez((a, b, c, d, no) => { const k = anah(a, b, c, d), e = kim.get(k); kim.set(k, e === undefined ? no : e === no ? -1 : 0); }); // >0 kıyı, 0 iki ülke arası, -1 aynı ülkenin içinde (çizilmez)
  const L = []; gez((a, b, c, d) => { const k = anah(a, b, c, d), e = kim.get(k); if (e === undefined || e === -1) return; kim.delete(k); L.push(X(a), Y(b), X(c), Y(d), e === 0 ? 1 : 0); });
  const R = ENUZ * H / 180, CAR = 180 / H / ENUZ * 255; let t = performance.now();
  for (let n = 0; n < L.length; n += 5) {
    const x0 = L[n], y0 = L[n + 1], kn = L[n + 4], ek = Math.max(0.03, Math.cos(((y0 + L[n + 3]) / 2 * 180 / H - 90) * DER)), rx = R / ek, dx = (L[n + 2] - x0) * ek, dy = L[n + 3] - y0, uz = dx * dx + dy * dy || 1e-9;
    const s0 = Math.max(0, Math.floor(Math.min(y0, L[n + 3]) - R)), s1 = Math.min(H - 1, Math.ceil(Math.max(y0, L[n + 3]) + R)), a0 = Math.floor(Math.min(x0, L[n + 2]) - rx), a1 = Math.ceil(Math.max(x0, L[n + 2]) + rx);
    for (let s = s0; s <= s1; s++) { const py = s + 0.5 - y0; for (let i = a0; i <= a1; i++) { const px = (i + 0.5 - x0) * ek; let q = (px * dx + py * dy) / uz; q = q < 0 ? 0 : q > 1 ? 1 : q; const ux = px - q * dx, uy = py - q * dy, d = Math.sqrt(ux * ux + uy * uy) * CAR, k = (s * W + ((i % W) + W) % W) * 2 + kn; if (d < D[k]) D[k] = d; } }
    if (!(n % 200) && performance.now() - t > dilim) { await ara(); t = performance.now(); }
  }
  for (const u of V.liste) if (!u.halka.length) daire(u, (k, d) => { const e = Math.abs(d - MINIK) / ENUZ * 255; if (e < D[k * 2]) D[k * 2] = e; }, MINIK + ENUZ);
  return D;
}
// boylam/enlem (derece) → ülke no; kıyıya çok yakın denizse en yakın kara (parmak payı: tol derece)
export function bul(K, x, y, tol = 0) {
  const c = Math.max(0.05, Math.cos(y * DER)), px = (x + 180) * W / 360, py = (y + 90) * H / 180, al = (i, j) => j < 0 || j >= H ? 0 : K[Math.floor(j) * W + ((Math.floor(i) % W) + W) % W], d = al(px, py); if (d || !tol) return d;
  for (let r = tol / 3; r <= tol + 1e-6; r += tol / 3) for (let a = 0; a < 8; a++) { const k = al(px + Math.cos(a * Math.PI / 4) * r / c * W / 360, py + Math.sin(a * Math.PI / 4) * r * H / 180); if (k) return k; } return 0;
}
// yerel yön (küre: boylam 0 → +Z, doğu → +X) ↔ boylam/enlem
export const yonYaz = (v, x, y) => v.set(Math.sin(x * DER) * Math.cos(y * DER), Math.sin(y * DER), Math.cos(x * DER) * Math.cos(y * DER));
// işlenmiş harita bellekte bir kez tutulur (kure ve uzay paylaşır); hata olursa sonraki istekte yeniden denenir
let kSoz = null, cSoz = null;
export const kimlikAl = () => kSoz ||= veriAl().then(async V => ({ V, K: await kimlikYap(V) })).catch(h => { kSoz = null; throw h; });
export const haritaAl = () => cSoz ||= kimlikAl().then(async H => ({ ...H, C: await cizgiYap(H.V) })).catch(h => { cSoz = null; throw h; });
