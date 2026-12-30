// SON CEMBER · arazi-doku: arazi golgelendiricisinin kendi kucuk, DIKISSIZ doku verisi (saf diziler; THREE yok).
// desen (RGBA): R cim lifi · G toprak/cakil · B kaya (catlak + katman) · A asfalt (agrega + catlak)
// nrm   (RGBA): RG genel zemin kabartisi normali (xy) · B, A genis bulut gurultusu (renk cesitliligi, leke sinirlari)

function karma(ix, iz, t) {
  let h = Math.imul(ix, 0x27d4eb2d) ^ Math.imul(iz, 0x165667b1) ^ Math.imul(t + 1, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}
const GX = [1, -1, 1, -1, 1.4142, -1.4142, 0, 0], GZ = [1, 1, -1, -1, 0, 0, 1.4142, -1.4142];
// periyodik egim gurultusu: x,z kafes biriminde; per = periyot (tam sayi)
function pg(x, z, per, t) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const x0 = ((ix % per) + per) % per, z0 = ((iz % per) + per) % per, x1 = (x0 + 1) % per, z1 = (z0 + 1) % per;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  const a = karma(x0, z0, t) & 7, b = karma(x1, z0, t) & 7, c = karma(x0, z1, t) & 7, d = karma(x1, z1, t) & 7;
  const n00 = GX[a] * fx + GZ[a] * fz, n10 = GX[b] * (fx - 1) + GZ[b] * fz;
  const n01 = GX[c] * fx + GZ[c] * (fz - 1), n11 = GX[d] * (fx - 1) + GZ[d] * (fz - 1);
  const s = n00 + (n10 - n00) * u, y = n01 + (n11 - n01) * u;
  return (s + (y - s) * v) * 0.72;
}
function pfbm(u, v, f0, okt, t) {
  let top = 0, gen = 1, olc = 0, f = f0;
  for (let i = 0; i < okt; i++) { top += gen * pg(u * f, v * f, f, t + i * 13); olc += gen; gen *= 0.5; f *= 2; }
  return top / olc;
}
// periyodik hucre (Worley) gurultusu: en yakin tohuma uzaklik (hucre biriminde)
function hucre(u, v, n, t) {
  const x = u * n, z = v * n, ix = Math.floor(x), iz = Math.floor(z);
  let en = 9;
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    const cx = ix + dx, cz = iz + dz, k = karma(((cx % n) + n) % n, ((cz % n) + n) % n, t);
    const px = cx + (k & 1023) / 1023, pz = cz + ((k >>> 10) & 1023) / 1023;
    const d = (px - x) * (px - x) + (pz - z) * (pz - z);
    if (d < en) en = d;
  }
  return Math.sqrt(en);
}
const kis = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const yum = (a, b, v) => { let t = (v - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };

export function desenUret(S) {
  const desen = new Uint8Array(S * S * 4), nrm = new Uint8Array(S * S * 4), yuk = new Float32Array(S * S);
  const ince = S >= 512 ? 128 : 64;
  for (let j = 0; j < S; j++) {
    const v = j / S;
    for (let i = 0; i < S; i++) {
      const u = i / S, q = (j * S + i) * 4;
      // cim: kisa lifli, yuksek frekansli
      const cim = 0.5 + 0.42 * pfbm(u, v, 8, 3, 3) + 0.34 * pg(u * 64, v * 64, 64, 9) + 0.26 * pg(u * ince, v * ince, ince, 10);
      // toprak: topakli zemin + acik renkli cakillar
      const cakil = 1 - hucre(u, v, 30, 21) * 1.5;
      const toprak = 0.46 + 0.44 * pfbm(u, v, 6, 4, 17) + 0.34 * yum(0.52, 0.86, cakil) - 0.16 * yum(0.5, 0.9, 1 - hucre(u, v, 13, 23) * 1.3);
      // kaya: sirtli gurultu + egik katman cizgileri
      const sirt = 1 - Math.abs(pfbm(u, v, 4, 4, 31)) * 2.4;
      const katman = 0.5 + 0.5 * Math.sin((v * 22 + pfbm(u, v, 3, 3, 37) * 2.6) * 6.2832);
      const kaya = 0.5 * kis(sirt) + 0.26 * katman + 0.24 * (0.5 + pg(u * 48, v * 48, 48, 41));
      // asfalt: ince agrega + ag catlaklar + yama lekeleri
      const catlak = (1 - yum(0.0, 0.016, Math.abs(pfbm(u, v, 3, 3, 53)))) * yum(-0.1, 0.25, pfbm(u, v, 2, 2, 55));   // yer yer
      const asfalt = 0.5 + 0.26 * pg(u * ince, v * ince, ince, 57) + 0.2 * pg(u * 96, v * 96, 96, 58) + 0.22 * pfbm(u, v, 4, 2, 59) - 0.34 * catlak;
      desen[q] = kis(cim) * 255; desen[q + 1] = kis(toprak) * 255; desen[q + 2] = kis(kaya) * 255; desen[q + 3] = kis(asfalt) * 255;
      // kabarti yuksekligi (normal icin) ve bulutlar
      yuk[j * S + i] = 0.5 * pfbm(u, v, 5, 4, 71) + 0.28 * (1 - hucre(u, v, 24, 73)) + 0.14 * pg(u * 96, v * 96, 96, 75);
      nrm[q + 2] = kis(0.5 + 0.85 * pfbm(u, v, 2, 4, 81)) * 255;
      nrm[q + 3] = kis(0.5 + 0.85 * pfbm(u, v, 3, 4, 87)) * 255;
    }
  }
  const guc = S * 0.085;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const dx = (yuk[j * S + ((i + 1) % S)] - yuk[j * S + ((i + S - 1) % S)]) * guc;
    const dz = (yuk[((j + 1) % S) * S + i] - yuk[((j + S - 1) % S) * S + i]) * guc;
    const l = 1 / Math.sqrt(dx * dx + dz * dz + 1), q = (j * S + i) * 4;
    nrm[q] = kis(0.5 - dx * l * 0.5) * 255; nrm[q + 1] = kis(0.5 - dz * l * 0.5) * 255;
  }
  return { desen, nrm, boy: S };
}
