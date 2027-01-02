// Ses üretimi (dosya yok): saf işlevler, { L, R, dongu? } Float32Array döndürür. Normalde isci.js içinde çalışır.
const IKIPI = 2 * Math.PI, rast = tohum => () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647) * 2 - 1;
export const frekans = midi => 440 * Math.pow(2, (midi - 69) / 12);
function dengele(S, tepe) { let e = 1e-9; for (const d of [S.L, S.R]) for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > e) e = a; } const k = tepe / e; for (const d of [S.L, S.R]) for (let i = 0; i < d.length; i++) d[i] *= k; return S; }
function sonu(S, n) { const N = S.L.length; for (let i = 0; i < n; i++) { const k = i / n; S.L[N - 1 - i] *= k; S.R[N - 1 - i] *= k; } return S; }

// Piyano: gerçek telde üst sesler tam kat değildir (sertlik), çekiç telin 1/8'ine vurur, her nota birkaç hafif ayrı akortlu teldir,
// sönüm iki basamaklıdır (önce hızlı, sonra uzun). Üstüne çekicin keçe sesi ve gövde tıkırtısı.
export function piyano(midi, sr) {
  const f0 = frekans(midi), sure = Math.min(4.2, 2.6 + 1.8 * Math.sqrt(130 / f0)), N = Math.round(sr * sure), L = new Float32Array(N), R = new Float32Array(N), r = rast(midi * 977 + 13), B = 0.00006 + 0.00016 * Math.pow(f0 / 261, 1.25), en = Math.min(30, Math.floor(Math.min(9500, sr * 0.45) / f0)), uz = Math.pow(261 / f0, 0.45);
  for (let n = 1; n <= en; n++) {
    const fn = n * f0 * Math.sqrt(1 + B * n * n); if (fn > sr * 0.46) break; const a = (Math.abs(Math.sin(Math.PI * n / 8.2)) + 0.07) * Math.pow(n, -0.72) * Math.exp(-fn / (2300 + f0 * 2.6)) * (n === 1 ? 0.95 : 1), t1 = 0.62 * uz / (1 + 0.16 * n + fn / 5200), t2 = 3.4 * uz / (1 + 0.14 * n + fn / 3600), pay = 0.66 + 0.02 * Math.min(10, n);
    for (let tel = 0; tel < 2; tel++) { // iki tel: çok hafif akort farkı → canlı, yavaş dalgalanma; sol/sağ karışımı ayrı → hafif genişlik
      const w = IKIPI * fn * (1 + (tel ? 1 : -1) * (0.00022 + 0.00010 * r())) / sr, c = Math.cos(w), s = Math.sin(w), faz = Math.PI * r() * 0.5; let x = Math.sin(faz), y = Math.cos(faz), e1 = pay, e2 = 1 - pay; const k1 = Math.exp(-1 / (t1 * sr)), k2 = Math.exp(-1 / (t2 * sr)), g = a * 0.5, sol = g * (tel ? 0.62 : 1) * (1 + 0.14 * r()), sag = g * (tel ? 1 : 0.62) * (1 + 0.14 * r()), ata = Math.round(sr * 0.0011);
      for (let i = 0; i < N; i++) { const e = (e1 + e2) * (i < ata ? i / ata : 1); L[i] += x * e * sol; R[i] += x * e * sag; const nx = x * c + y * s; y = y * c - x * s; x = nx; e1 *= k1; e2 *= k2; if (!(i & 1023) && (e1 + e2) * a < 2e-5) break; }
    }
  }
  const M = Math.round(sr * 0.11); let l1 = 0, l2 = 0, b1 = 0; for (let i = 0; i < M; i++) { const t = i / sr, g = r(), kece = Math.exp(-t * 190) * 0.34, tk = Math.exp(-t * 46) * 0.085; l1 += (g - l1) * 0.30; l2 += (r() - l2) * 0.30; b1 = (Math.sin(IKIPI * 92 * t) + 0.7 * Math.sin(IKIPI * 171 * t + 1) + 0.4 * Math.sin(IKIPI * 318 * t + 2)) * tk; const a = Math.min(1, i / (sr * 0.0006)); L[i] += (l1 * kece + b1) * a; R[i] += (l2 * kece + b1) * a; }
  return sonu(dengele({ L, R }, 0.9), Math.round(sr * 0.25));
}
// Elektro piyano: çınlayan ince çubuk (14. kat, kısa) + yumuşak gövde; sert vurunca süzgeç açılır ve hırlar.
export function elektro(midi, sr) {
  const f = frekans(midi), sure = Math.min(4, 2.4 + 130 / f), N = Math.round(sr * sure), L = new Float32Array(N), R = new Float32Array(N), w = IKIPI * f / sr, uz = Math.pow(261 / f, 0.35), ust = f * 14 < sr * 0.42 ? 14 : f * 7 < sr * 0.42 ? 7 : 3;
  for (let i = 0; i < N; i++) { const t = i / sr, a = Math.min(1, t / 0.0015), e = 0.55 * Math.exp(-t / (0.5 * uz)) + 0.45 * Math.exp(-t / (1.9 * uz)), m = 1.55 * Math.exp(-t / (0.42 * uz)) + 0.22, p = w * i, g = Math.sin(p + m * Math.sin(p)) * e, cn = Math.sin(p * ust + 0.5 * Math.sin(p * 3)) * Math.exp(-t / 0.085) * 0.16, al = Math.sin(p * 1.0016 + 0.45 * Math.sin(p * 2)) * e * 0.42, ur = Math.sin(p * 0.9984 + 0.45 * Math.sin(p * 2 + 1)) * e * 0.42; L[i] = (g + cn + al) * a; R[i] = (g + cn * 0.7 + ur) * a; }
  return sonu(dengele({ L, R }, 0.82), Math.round(sr * 0.25));
}
// Org: çekmeli borular. Bütün üst sesler döngüye tam sayıda sığar, bu yüzden döngü duyulmaz.
export function org(midi, sr) {
  const f = frekans(midi), k = Math.max(1, Math.round(f / 2)), N = Math.round(k * 2 * sr / f), L = new Float32Array(N), R = new Float32Array(N), r = rast(midi * 31 + 7), K = [[0.5, 0.55], [1, 1], [1.5, 0.5], [2, 0.72], [3, 0.42], [4, 0.36], [5, 0.14], [6, 0.17], [8, 0.16]];
  for (const [o, g0] of K) { const d = Math.round(o * 2 * k), w = IKIPI * d / N; if (w > 2.7) continue; const g = g0 * Math.exp(-f * o / 7000), a = r() * 3.1, b = a + r() * 0.9; for (let i = 0; i < N; i++) { L[i] += Math.sin(w * i + a) * g; R[i] += Math.sin(w * i + b) * g; } }
  return { ...dengele({ L, R }, 0.5), dongu: true };
}

// ---- davul
export const DAVUL = ['bas', 'trampet', 'hihat', 'tom1', 'tom2', 'zil'];
export function davul(ad, sr) {
  const sure = { bas: 0.62, trampet: 0.42, hihat: 0.28, tom1: 0.75, tom2: 0.95, zil: 2.6 }[ad], N = Math.round(sr * sure), L = new Float32Array(N), R = new Float32Array(N), r = rast(ad.length * 7919 + ad.charCodeAt(0) * 131 + ad.charCodeAt(ad.length - 1)), T = i => i / sr;
  const yaz = (i, l, s) => { L[i] += l; R[i] += s; };
  if (ad === 'bas' || ad === 'tom1' || ad === 'tom2') {
    const [f1, f2, kay, son, sert, tik] = { bas: [165, 47, 34, 6.2, 1.9, 0.34], tom1: [205, 138, 17, 6.4, 1.25, 0.16], tom2: [142, 92, 15, 5.2, 1.3, 0.14] }[ad]; let p = 0, lp = 0;
    for (let i = 0; i < N; i++) { const t = T(i), f = f2 + (f1 - f2) * Math.exp(-t * kay); p += IKIPI * f / sr; const a = Math.min(1, t / 0.0008), s = Math.tanh((Math.sin(p) + (ad === 'bas' ? 0 : 0.24 * Math.sin(p * 1.593) * Math.exp(-t * 11) + 0.12 * Math.sin(p * 2.136) * Math.exp(-t * 15))) * sert * Math.exp(-t * son)); lp += (r() - lp) * 0.45; const n = lp * Math.exp(-t * (ad === 'bas' ? 210 : 95)) * tik * 2; yaz(i, (s + n) * a, (s + n * 0.8) * a); }
  } else if (ad === 'trampet') {
    let a1 = 0, a2 = 0, b1 = 0, b2 = 0; for (let i = 0; i < N; i++) { const t = T(i), ton = (Math.sin(IKIPI * 188 * t + 1.4 * Math.exp(-t * 60)) * Math.exp(-t * 21) + 0.6 * Math.sin(IKIPI * 332 * t) * Math.exp(-t * 28)) * 0.62, e = Math.exp(-t * 15) * 0.55 + Math.exp(-t * 70) * 0.6, x = r(), y = r(); a1 += (x - a1) * 0.13; b1 += (y - b1) * 0.13; a2 += (x - a1 - a2) * 0.72; b2 += (y - b1 - b2) * 0.72; const a = Math.min(1, t / 0.0006); yaz(i, (ton + a2 * e) * a, (ton + b2 * e) * a); }
  } else { // madeni sesler: uyumsuz üst sesler + süzülmüş hava
    const zil = ad === 'zil', n = zil ? 46 : 26, F = Array.from({ length: n }, (_, i) => { const u = (i + 0.5 + 0.45 * r()) / n, f = zil ? 340 * Math.pow(27, u) : 3200 * Math.pow(3.3, u); return [f, Math.pow(0.55 + 0.45 * Math.abs(r()), 2) * (zil ? Math.pow(u + 0.18, 0.5) : 1), zil ? 0.35 + 1.25 * (1 - u) * (0.6 + 0.4 * Math.abs(r())) : 0.045, r() * 3, r() * 3]; }).filter(x => x[0] < sr * 0.45);
    for (const [f, g, s, a, b] of F) { const w = IKIPI * f / sr, k = Math.exp(-1 / (s * sr)); let e = g; for (let i = 0; i < N; i++) { L[i] += Math.sin(w * i + a) * e; R[i] += Math.sin(w * i + b) * e; e *= k; if (e < 1e-4) break; } }
    let a1 = 0, b1 = 0; for (let i = 0; i < N; i++) { const t = T(i), x = r(), y = r(); a1 += (x - a1) * 0.55; b1 += (y - b1) * 0.55; const e = zil ? 5.5 * Math.exp(-t * 2.3) * (0.35 + 0.65 * Math.exp(-t * 16)) : 3.4 * Math.exp(-t * 40), a = Math.min(1, t / (zil ? 0.0022 : 0.0005)); L[i] = (L[i] + (x - a1) * e) * a; R[i] = (R[i] + (y - b1) * e) * a; }
  }
  return sonu(dengele({ L, R }, 0.9), Math.round(sr * 0.03));
}
export const uret = (t, n, sr) => t === 'davul' ? davul(n, sr) : t === 'org' ? org(n, sr) : t === 'elektro' ? elektro(n, sr) : piyano(n, sr);
