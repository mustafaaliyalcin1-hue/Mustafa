// AYÇEKEN · fizik: yükseklik alanı + Y ekseninde dönmüş kutular + silindirler + yüzen/hareketli platformlar.
import { yukseklik, normal } from './zemin.js';
import { HAREKET } from './veri.js';
const KH = 8;
export function kur(G) {
  const hash = new Map(), hareketli = [], anahtar = (i, j) => i * 4096 + j;
  let sayac = 0;
  const kapsa = c => { if (c.tip === 'sil') return c.r; const s = Math.abs(Math.sin(c.ry)), k = Math.abs(Math.cos(c.ry)); return Math.max(c.hx * k + c.hz * s, c.hx * s + c.hz * k); };
  const ekle = c => { c.id = ++sayac; c.aktif = true; c.dx = c.dy = c.dz = 0; const R = kapsa(c) + (c.pay || 0), i0 = Math.floor((c.x - R) / KH), i1 = Math.floor((c.x + R) / KH), j0 = Math.floor((c.z - R) / KH), j1 = Math.floor((c.z + R) / KH);
    c.hucre = []; for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = anahtar(i, j); let l = hash.get(k); if (!l) hash.set(k, l = []); l.push(c); c.hucre.push(k); } return c; };
  const F = {
    // Kutu: merkez (x,y,z), yarı boylar (hx,hy,hz), ry = mesh.rotation.y ile aynı. egim: üst yüzün yerel +z yönünde metre/metre yükselişi (rampa/merdiven)
    kutu: o => ekle({ tip: 'kutu', ry: 0, egim: 0, tur: 'tas', ...o }),
    // Dik silindir: (x,z), r, y0..y1
    silindir: o => ekle({ tip: 'sil', tur: 'tas', ...o }),
    // Suda yüzen kutu: üst yüzü su seviyesi + bord; altMin/ustMax merkez y sınırları. nesne verilirse konumu her karede ona yazılır
    yuzen(o) { const c = F.kutu({ tur: 'ahsap', bord: .35, altMin: -99, ustMax: 99, ...o }); c.guncelle = () => { const h = G.gelgit.seviye + c.bord - c.hy + (G.su?.dalga?.(c.x, c.z) ?? 0) * .35; F.tasi(c, c.x, Math.min(c.ustMax, Math.max(c.altMin, h)), c.z); c.nesne?.position.set(c.x, c.y, c.z); }; c.y = Math.min(c.ustMax, Math.max(c.altMin, G.gelgit.seviye + c.bord - c.hy)); hareketli.push(c); return c; },
    // Kendi yolunda gezen platform: guncelle(dt,t,c) içinde F.tasi çağrılır; 'pay' = ilk konumdan en fazla yatay uzaklık
    hareketli(o, guncelle) { const c = F.kutu(o); c.guncelle = (dt, t) => guncelle(dt, t, c); hareketli.push(c); return c; },
    tasi(c, x, y, z) { c.dx += x - c.x; c.dy += y - c.y; c.dz += z - c.z; c.x = x; c.y = y; c.z = z; },
    sil(c) { c.aktif = false; for (const k of c.hucre) { const l = hash.get(k), i = l.indexOf(c); if (i >= 0) l.splice(i, 1); } const i = hareketli.indexOf(c); if (i >= 0) hareketli.splice(i, 1); },
    yakin(x, z, r, f) { const g = ++sayac, i1 = Math.floor((x + r) / KH), j1 = Math.floor((z + r) / KH); for (let i = Math.floor((x - r) / KH); i <= i1; i++) for (let j = Math.floor((z - r) / KH); j <= j1; j++) { const l = hash.get(anahtar(i, j)); if (l) for (let n = l.length; n--;) { const c = l[n]; if (c.aktif && c.gor !== g) { c.gor = g; f(c); } } } },
    ustY(c, x, z) { if (c.tip === 'sil') return c.y1; let y = c.y + c.hy; if (c.egim) { const s = Math.sin(c.ry), k = Math.cos(c.ry), dx = x - c.x, dz = z - c.z, lz = dx * s + dz * k; y += Math.max(-c.hz, Math.min(c.hz, lz)) * c.egim; } return y; },
    icinde(c, x, z, r = 0) { const dx = x - c.x, dz = z - c.z; if (c.tip === 'sil') return dx * dx + dz * dz < (c.r + r) ** 2; const s = Math.sin(c.ry), k = Math.cos(c.ry), lx = dx * k - dz * s, lz = dx * s + dz * k; return Math.abs(lx) < c.hx + r && Math.abs(lz) < c.hz + r; },
    // (x,z)'de yUst + adım altındaki en yüksek zemin → {y, c (null=arazi), tur}
    zemin(x, z, yUst = 1e3, r = .15, adim = HAREKET.adim) { let y = yukseklik(x, z), cc = null; F.yakin(x, z, r, c => { if (c.gecirgen || !F.icinde(c, x, z, r)) return; const u = F.ustY(c, x, z); if (u <= yUst + adim && u > y) { y = u; cc = c; } }); return { y, c: cc, tur: cc ? cc.tur : (y < G.gelgit.seviye + .5 ? 'islak' : 'kum') }; },
    // e: {pos(ayak), vel, r, h, yerde}. Yerçekimi/kaldırma dahil değildir; vel'i çağıran ayarlar. Duvar kaydırır, zemine oturtur, platform taşır
    hareket(e, dt) {
      const p = e.pos, v = e.vel, yer = e.zeminC; if (e.yerde && yer?.aktif && (yer.dx || yer.dy || yer.dz)) { p.x += yer.dx; p.y += yer.dy; p.z += yer.dz; }
      const n = Math.max(1, Math.ceil(Math.hypot(v.x, v.y, v.z) * dt / (e.r * .7))), d = dt / n; e.duvar = false; let yerde = false, zc = null;
      for (let s = 0; s < n; s++) {
        const eskiY = p.y; const ox = p.x, oz = p.z; p.x += v.x * d; p.z += v.z * d;
        // dik yamaç: arazide 50 dereceden dik yokuş çıkılmaz
        if (e.yerde && !e.suda) { const y1 = yukseklik(p.x, p.z), y0 = yukseklik(ox, oz), yol = Math.hypot(p.x - ox, p.z - oz); if (yol > 1e-5 && y1 > p.y + .02 && (y1 - y0) / yol > 1.25) { const m = normal(p.x, p.z), l = Math.hypot(m.x, m.z) || 1, k = ((p.x - ox) * m.x + (p.z - oz) * m.z) / l; p.x -= m.x / l * k; p.z -= m.z / l * k; e.duvar = true; } }
        F.yakin(p.x, p.z, e.r + .1, c => { if (c.gecirgen) return; const u = F.ustY(c, p.x, p.z), alt = c.tip === 'sil' ? c.y0 : c.y - c.hy; if (u <= p.y + (e.yerde || e.suda ? HAREKET.adim : .12) || alt >= p.y + e.h) return;
          const dx = p.x - c.x, dz = p.z - c.z;
          if (c.tip === 'sil') { const m = Math.hypot(dx, dz), R = c.r + e.r; if (m < R) { const q = m > 1e-4 ? (R - m) / m : R; p.x += dx * q; p.z += dz * q; e.duvar = true; } return; }
          const S = Math.sin(c.ry), K = Math.cos(c.ry), lx = dx * K - dz * S, lz = dx * S + dz * K, qx = Math.max(-c.hx, Math.min(c.hx, lx)), qz = Math.max(-c.hz, Math.min(c.hz, lz)); let ex = lx - qx, ez = lz - qz; const m = Math.hypot(ex, ez);
          if (m >= e.r) return; if (m > 1e-5) { const q = (e.r - m) / m; ex *= q; ez *= q; } else { const ax = c.hx - Math.abs(lx), az = c.hz - Math.abs(lz); if (ax < az) { ex = Math.sign(lx || 1) * (ax + e.r); ez = 0; } else { ez = Math.sign(lz || 1) * (az + e.r); ex = 0; } }
          p.x += ex * K + ez * S; p.z += -ex * S + ez * K; e.duvar = true; });
        p.y += v.y * d;
        if (v.y > 0) F.yakin(p.x, p.z, e.r, c => { if (c.gecirgen || c.tip === 'sil' && 0) return; const alt = c.tip === 'sil' ? c.y0 : c.y - c.hy; if (alt > eskiY + e.h * .6 && p.y + e.h > alt && F.icinde(c, p.x, p.z, e.r * .5)) { p.y = alt - e.h; v.y = 0; } });
        const z = F.zemin(p.x, p.z, Math.max(p.y, eskiY), e.r * .55, e.yerde && v.y <= 0 ? HAREKET.adim : .1);
        const yapis = e.yerde && v.y <= 0 && !e.suda ? .4 : 0; if (p.y <= z.y + yapis && v.y <= .01 || p.y < z.y) { p.y = z.y; if (v.y < 0) { e.dususHizi = -v.y; v.y = 0; } yerde = true; zc = z.c; e.zeminTur = z.tur; } else { yerde = false; zc = null; }
        e.yerde = yerde; e.zeminC = zc;
      }
      const L = 197; p.x = Math.max(-L, Math.min(L, p.x)); p.z = Math.max(-L, Math.min(L, p.z)); return e;
    },
    // Işın: ilk çarpma uzaklığı (yoksa max). Kamera, ay atışı ve görüş için. yari: kalınlık
    isin(o, d, max, yari = 0) { let en = max, mx = o.x + d.x * max / 2, mz = o.z + d.z * max / 2; const R = max / 2 + yari;
      F.yakin(mx, mz, R, c => { if (c.gecirgen || c.kameraGecer) return; let ox = o.x - c.x, oz = o.z - c.z, dx = d.x, dz = d.z, hx, hy, hz, oy;
        if (c.tip === 'sil') { hx = hz = c.r * .9; hy = (c.y1 - c.y0) / 2; oy = o.y - (c.y1 + c.y0) / 2; } else { const S = Math.sin(c.ry), K = Math.cos(c.ry); [ox, oz] = [ox * K - oz * S, ox * S + oz * K]; [dx, dz] = [d.x * K - d.z * S, d.x * S + d.z * K]; hx = c.hx; hy = c.hy; hz = c.hz; oy = o.y - c.y; }
        hx += yari; hy += yari; hz += yari; let t0 = 0, t1 = en; for (const [a, b, h] of [[ox, dx, hx], [oy, d.y, hy], [oz, dz, hz]]) { if (Math.abs(b) < 1e-8) { if (Math.abs(a) > h) return; continue; } let p = (-h - a) / b, q = (h - a) / b; if (p > q) [p, q] = [q, p]; t0 = Math.max(t0, p); t1 = Math.min(t1, q); if (t0 > t1) return; } if (t0 > 0) en = Math.min(en, t0); });
      for (let t = .4; t < en; t += .6) if (o.y + d.y * t - yari < yukseklik(o.x + d.x * t, o.z + d.z * t)) { en = Math.max(0, t - .5); break; } return en; },
    guncelle(dt, t) { for (const c of hareketli) { c.dx = c.dy = c.dz = 0; c.guncelle(dt, t); } },
    yukseklik, normal, _hash: hash,
  };
  return F;
}
