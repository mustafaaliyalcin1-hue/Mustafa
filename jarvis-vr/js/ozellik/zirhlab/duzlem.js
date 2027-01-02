// Gözlüğün tanıdığı gerçek yüzeyler (XRFrame.detectedPlanes). Yalnız kullanıcı "odamı tanı" dediyse (ayar odaTani) ve gözlük veriyorsa doludur; uydurma yüzey üretilmez.
import { V } from './ortak.js';
const AD = { wall: 'Duvar', floor: 'Zemin', ceiling: 'Tavan', door: 'Kapı', window: 'Pencere', table: 'Masa', desk: 'Masa', couch: 'Koltuk', sofa: 'Koltuk', bed: 'Yatak', shelf: 'Raf', storage: 'Dolap', screen: 'Ekran', lamp: 'Lamba', plant: 'Bitki', 'wall art': 'Tablo', chair: 'Sandalye' }, EN_COK = 24;
const havuz = Array.from({ length: EN_COK }, () => ({ ad: '', tur: '', k: V(), n: V(), u: V(), v: V(), yu: 0, yv: 0, alan: 0 })), L = [];
// dönen dizi ve içindekiler ortaktır: saklanacaksa kopyalanır
export function duzlemler(J, kare) {
  L.length = 0; const P = kare && J.ayar.get('odaTani') ? kare.detectedPlanes : null, ref = P && J.isleyici.xr.getReferenceSpace?.(); if (!ref) return L;
  for (const p of P) { if (L.length >= EN_COK) break; let poz = null; try { poz = kare.getPose(p.planeSpace, ref); } catch { /* bu karede yok */ } if (!poz || !p.polygon?.length) continue; const et = String(p.semanticLabel || '').toLowerCase(); if (et === 'global mesh') continue;
    const m = poz.transform.matrix; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of p.polygon) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z); } const o = havuz[L.length]; let A = 0; for (let i = 0; i < p.polygon.length; i++) { const q = p.polygon[i], r = p.polygon[(i + 1) % p.polygon.length]; A += q.x * r.z - r.x * q.z; } o.alan = Math.abs(A) / 2; o.yu = (x1 - x0) / 2; o.yv = (z1 - z0) / 2; if (!(o.yu > 0.06 && o.yv > 0.06)) continue;
    o.u.set(m[0], m[1], m[2]); o.n.set(m[4], m[5], m[6]); o.v.set(m[8], m[9], m[10]); o.k.set(m[12], m[13], m[14]).addScaledVector(o.u, (x0 + x1) / 2).addScaledVector(o.v, (z0 + z1) / 2); const yatay = Math.abs(o.n.y) > 0.8; o.tur = et && AD[et] ? et : !yatay ? 'wall' : o.k.y > 1.9 ? 'ceiling' : o.k.y < 0.12 ? 'floor' : 'table'; o.ad = AD[et] || (yatay ? AD[o.tur] : 'Duvar'); L.push(o); }
  return L;
}
