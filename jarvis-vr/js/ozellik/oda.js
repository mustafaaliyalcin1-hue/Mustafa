// ODA YÜZEYLERİ: toplar nereden seksin, ışın nereye çarpsın? Zemin (y=0, 'local-floor') her zaman var.
// Gözlük düzlem tanıma veriyorsa (XRFrame.detectedPlanes, ayar 'odaTani') gerçek duvar/masa; vermiyorsa kullanıcının çevresinde görünmez bir kutu.
// Saf hesap: three istemez; XR çağrısı yalnız algila() içinde. Bilgisayar sürümünde kare yoktur, kutu kullanılır.
import { duzlem, levha, uzaklik } from './fizik.js';
const YARI = 2.5, TAVAN = 2.5, PAY = 1.1, KAPI = /door|window|floor|wall art|screen|global mesh/i, EN_COK = 24;
const SEK = { zemin: 1, duvar: 0.92, tavan: 0.85, masa: 0.9, sinir: 0.9 };

export function odaKur() {
  const c = [0, 0], kenar = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]].map(n => duzlem(n, 0, { iz: 'sinir', sek: SEK.sinir, sur: 0.35 }));
  const zemin = duzlem([0, 1, 0], 0, { iz: 'zemin', sek: SEK.zemin, sur: 0.55 }), tavan = duzlem([0, -1, 0], -TAVAN, { iz: 'tavan', sek: SEK.tavan, sur: 0.3 });
  const api = { yuzeyler: [], gercek: [], kaynak: 'sinir', duvar: 0, masa: 0, surum: 0, tavanY: TAVAN, aci: 0 }; let kuruldu = false, son = -9, imza = '', bosKare = 0;

  function sirala() { // fizik dizisi yerinde yenilenir (aynı dizi nesnesi kalır)
    const L = api.yuzeyler; L.length = 0; L.push(zemin); if (!api.duvar) L.push(...kenar); if (!api.tavanVar) L.push(tavan); L.push(...api.gercek); api.surum++;
  }
  function kutuKoy() { for (const y of kenar) { const n = y.n; y.d = n[0] * c[0] + n[2] * c[1] - YARI; } }
  api.ortala = (x, z, aci = 0) => { c[0] = x; c[1] = z; api.aci = aci; const s = Math.sin(aci), k = Math.cos(aci); kenar[0].n = [k, 0, -s]; kenar[1].n = [-k, 0, s]; kenar[2].n = [s, 0, k]; kenar[3].n = [-s, 0, -k]; kutuKoy(); kuruldu = true; sirala(); };
  api.tavanKoy = y => { api.tavanY = y; tavan.d = -y; };

  // ---- gerçek düzlemler. Düzlem uzayında +Y dışa bakan yön, çokgen y=0'da (x,z)
  function algila(kare, ref) {
    const P = kare?.detectedPlanes; if (!P || !ref) return false; let yeni = ''; const L = [];
    for (const p of P) { if (L.length >= EN_COK) break; if (KAPI.test(p.semanticLabel || '')) continue; let poz = null; try { poz = kare.getPose(p.planeSpace, ref); } catch { /* bu karede yok */ } if (!poz || !p.polygon?.length) continue;
      const m = poz.transform.matrix; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of p.polygon) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z); } const yu = (x1 - x0) / 2, yv = (z1 - z0) / 2; if (!(yu > 0.08 && yv > 0.08)) continue;
      const u = [m[0], m[1], m[2]], n = [m[4], m[5], m[6]], v = [m[8], m[9], m[10]], mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, k = [m[12] + u[0] * mx + v[0] * mz, m[13] + u[1] * mx + v[1] * mz, m[14] + u[2] * mx + v[2] * mz];
      const yatay = Math.abs(n[1]) > 0.8; if (yatay && k[1] < 0.12) continue; // zemin zaten var
      const iz = !yatay ? 'duvar' : /ceiling/i.test(p.semanticLabel || '') || k[1] > 1.9 ? 'tavan' : 'masa';
      L.push(levha(k, n, u, v, yu, yv, { iz, sek: SEK[iz], sur: iz === 'masa' ? 0.55 : 0.35 })); yeni += `${iz}${k.map(a => a.toFixed(2))}${n.map(a => a.toFixed(2))}${yu.toFixed(2)}${yv.toFixed(2)};`; }
    if (!L.length) { if (api.gercek.length && ++bosKare > 6) { api.gercek = []; imza = ''; say(); return true; } return false; }
    bosKare = 0; if (yeni === imza) return false; imza = yeni; api.gercek = L; say(); return true;
  }
  function say() { api.duvar = api.gercek.filter(y => y.iz === 'duvar').length; api.masa = api.gercek.filter(y => y.iz === 'masa').length; api.tavanVar = api.gercek.some(y => y.iz === 'tavan'); api.kaynak = api.gercek.length ? 'algilanan' : 'sinir'; if (api.duvar < 2) api.duvar = 0; sirala(); } // tek duvar odayı kapatmaz: görünmez kutu da kalsın

  // her karede: kullanıcı kutunun kenarına yaklaşınca kutu onunla kayar; düzlemlere saniyede iki kez bakılır
  api.tick = (t, bx, bz, kare, ref) => {
    if (!kuruldu) api.ortala(bx, bz, 0); const dx = bx - c[0], dz = bz - c[1], u = Math.hypot(dx, dz); if (u > PAY) { const k = (u - PAY) / u; c[0] += dx * k; c[1] += dz * k; kutuKoy(); }
    if (kare && (t - son > 0.5 || t < son)) { son = t; algila(kare, ref); }
  };
  api.algila = algila; api.merkez = c;
  api.sifirla = () => { kuruldu = false; api.gercek = []; imza = ''; son = -9; api.duvar = api.masa = 0; api.tavanVar = false; api.kaynak = 'sinir'; };

  // ışın → ilk yüzey. V = {d, x,y,z, nx,ny,nz, iz}; bir şeye değmezse null
  const V = { d: 0, x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0, iz: '' };
  api.isin = (ox, oy, oz, dx, dy, dz, enCok = 8) => {
    V.d = enCok; V.iz = ''; for (const y of api.yuzeyler) { const n = y.n, p = n[0] * dx + n[1] * dy + n[2] * dz; if (Math.abs(p) < 1e-6) continue; const k = y.tip === 1 ? y.d : n[0] * y.c[0] + n[1] * y.c[1] + n[2] * y.c[2], t = (k - n[0] * ox - n[1] * oy - n[2] * oz) / p; if (t <= 0.02 || t >= V.d || (y.tip === 1 && p > 0)) continue;
      const x = ox + dx * t, Y = oy + dy * t, z = oz + dz * t; if (y.tip === 2) { const a = x - y.c[0], b = Y - y.c[1], e = z - y.c[2]; if (Math.abs(a * y.u[0] + b * y.u[1] + e * y.u[2]) > y.yu || Math.abs(a * y.v[0] + b * y.v[1] + e * y.v[2]) > y.yv) continue; }
      const s = p > 0 ? -1 : 1; V.d = t; V.x = x; V.y = Y; V.z = z; V.nx = n[0] * s; V.ny = n[1] * s; V.nz = n[2] * s; V.iz = y.iz; }
    return V.iz ? V : null;
  };
  // noktanın altındaki en yüksek yatay yüzey (zemin ya da masa)
  api.taban = (x, y, z) => { let h = 0; for (const g of api.gercek) if (g.iz === 'masa' && g.c[1] < y + 0.02 && g.c[1] > h) { const a = x - g.c[0], b = z - g.c[2]; if (Math.abs(a * g.u[0] + b * g.u[2]) <= g.yu && Math.abs(a * g.v[0] + b * g.v[2]) <= g.yv) h = g.c[1]; } return h; };
  // top odanın dışında mı (kayıp)? Gerçek duvarlarda çevreden 6 m, kutuda 1 m pay
  api.disinda = (x, y, z) => !(y > -0.8 && y < 7 && Math.hypot(x - c[0], z - c[1]) < (api.duvar ? 6 : YARI * 1.5 + 1));
  api.icinde = (x, y, z, r) => api.yuzeyler.every(s => uzaklik(s, x, y, z).d > r);
  return api;
}
