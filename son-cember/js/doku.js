// SON CEMBER · doku: kodla uretilen, dosenebilir (kenarlari uyan) PBR dokulari.
// al(ad, {tekrar}) → { map (sRGB), normalMap, roughnessMap (G = puruz, B = metal, R = oyuk golgesi), aoMap, [metalnessMap] }
// Tembel: ilk istenince uretilir (512²'de ~10–25 ms), sonra onbellekten. Telefonda 256/512.
// Yontem: birkac ortak, dosenebilir gurultu alani (bir kez) + her doku icin piksel basina "boya" islevi
// (renk + yukseklik + puruz + metal) → yukseklikten normal ve oyuk golgesi. Yon: v yukari (akintilar −v'ye akar).
import { G, THREE, rastgele } from './cekirdek.js';
import { TABLO, alanBagla } from './doku-boya.js';

const ADLAR = ['beton', 'sivali', 'tugla', 'metal', 'pasliMetal', 'ahsap', 'asfalt', 'toprak', 'cim', 'kum', 'kaya', 'kiremit', 'cam',
  'kumas', 'kamuflaj', 'boyaliMetal', 'oluklu', 'karo', 'kontrplak'];

let N = 0, M = 0, S = 0;            // doku boyu, maske, kaydirma
let alanlar = null;                 // ortak gurultu alanlari
let H = null;                       // yukseklik tamponu (yeniden kullanilir)
const ham = new Map();              // ad → { map, normalMap, orm, metalli, metre }
const hazir = new Map();            // 'ad|tx|ty' → disari verilen nesne
const sureler = {};                 // ad → ms (olcum)

/* ---------- boy ---------- */
function boySec() {
  const q = G.url?.ham?.get?.('dokuBoy');
  if (q && [128, 256, 512, 1024].includes(+q)) return +q;
  if (G.mobil) return G.kalite >= 2 ? 512 : 256;
  return G.kalite <= 0 ? 256 : 512;
}

/* ---------- dosenebilir deger gurultusu (fBm) ---------- */
function gurultu(taban, oktav, tohum, kal) {
  const out = new Float32Array(N * N), rnd = rastgele(tohum);
  const i0 = new Int32Array(N), i1 = new Int32Array(N), w = new Float32Array(N);
  let f = taban, amp = 1;
  for (let o = 0; o < oktav && f <= N; o++, f *= 2, amp *= kal) {
    const L = new Float32Array(f * f);
    for (let i = 0; i < L.length; i++) L[i] = rnd();
    for (let x = 0; x < N; x++) {
      const p = x * f / N, a = Math.floor(p); let t = p - a; t = t * t * t * (t * (t * 6 - 15) + 10);
      i0[x] = a; i1[x] = (a + 1) % f; w[x] = t;
    }
    for (let y = 0, i = 0; y < N; y++) {
      const r0 = i0[y] * f, r1 = i1[y] * f, wy = w[y];
      for (let x = 0; x < N; x++, i++) {
        const a = i0[x], b = i1[x], wx = w[x];
        const ust = L[r0 + a] + (L[r0 + b] - L[r0 + a]) * wx, alt = L[r1 + a] + (L[r1 + b] - L[r1 + a]) * wx;
        out[i] += amp * (ust + (alt - ust) * wy);
      }
    }
  }
  return out;
}
function esitle(F) {                 // 0..1'e yay
  let mn = 1e9, mx = -1e9;
  for (let i = 0; i < F.length; i++) { const v = F[i]; if (v < mn) mn = v; if (v > mx) mx = v; }
  const k = 1 / (mx - mn || 1);
  for (let i = 0; i < F.length; i++) F[i] = (F[i] - mn) * k;
  return F;
}
// alan bukme: izgara izini kirar, organik bicim verir (iki alan da donemli oldugu icin sonuc da dosenir)
function buk(F, A, B, k) {
  const out = new Float32Array(N * N);
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const px = x + (A[i] - 0.5) * k + N, py = y + (B[i] - 0.5) * k + N;
    const x0 = px | 0, y0 = py | 0, fx = px - x0, fy = py - y0;
    const a = F[((y0 & M) << S) | (x0 & M)], b = F[((y0 & M) << S) | ((x0 + 1) & M)];
    const c = F[(((y0 + 1) & M) << S) | (x0 & M)], d = F[(((y0 + 1) & M) << S) | ((x0 + 1) & M)];
    out[i] = a + (b - a) * fx + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy;
  }
  return out;
}
function alanKur() {
  N = boySec(); M = N - 1; S = Math.log2(N) | 0;
  const w1 = esitle(gurultu(4, 3, 11, 0.5)), w2 = esitle(gurultu(4, 3, 23, 0.5));
  const K = esitle(buk(gurultu(2, 5, 101, 0.52), w1, w2, N * 0.16));      // kaba: buyuk lekeler
  const K2 = esitle(buk(gurultu(3, 5, 202, 0.5), w2, w1, N * 0.14));
  const O = esitle(buk(gurultu(6, 5, 303, 0.55), w1, w2, N * 0.06));      // orta
  const O2 = esitle(buk(gurultu(5, 5, 404, 0.5), w2, w1, N * 0.08));
  const I = esitle(gurultu(16, 5, 505, 0.6));                             // ince
  const B = new Float32Array(N * N), r = rastgele(606);                   // beyaz
  for (let i = 0; i < B.length; i++) B[i] = r();
  const Y = esitle(buk(gurultu(2, 2, 707, 0.4), w2, w1, N * 0.2));          // yumusak: uzun, temiz es yukselti egrileri (catlak)
  const Y2 = esitle(buk(gurultu(3, 2, 808, 0.4), w1, w2, N * 0.2));
  alanlar = { N, M, S, K, K2, O, O2, I, B, Y, Y2 };
  H = new Float32Array(N * N);
  alanBagla(alanlar);
}

/* ---------- uretim ---------- */
const o = { r: 0, g: 0, b: 0, a: 1, h: 0.5, p: 0.8, m: 0 };
function uret(ad) {
  if (!alanlar) alanKur();
  const t0 = performance.now(), t = TABLO[ad];
  const n4 = N * N * 4, renk = new Uint8ClampedArray(n4), orm = new Uint8ClampedArray(n4), nor = new Uint8ClampedArray(n4);
  const boya = t.boya, inv = 1 / N;
  let metalli = false;
  for (let y = 0, i = 0, j = 0; y < N; y++) {
    const v = y * inv;
    for (let x = 0; x < N; x++, i++, j += 4) {
      o.a = 1; o.m = 0;
      boya(x, y, x * inv, v, o);
      H[i] = o.h;
      renk[j] = o.r; renk[j + 1] = o.g; renk[j + 2] = o.b; renk[j + 3] = o.a * 255;
      orm[j + 1] = o.p * 255; orm[j + 2] = o.m * 255; orm[j + 3] = 255;
      if (o.m > 0.02) metalli = true;
    }
  }
  // yukseklik → normal (OpenGL: +Y = +v) ve oyuk golgesi; golge renge de hafifce islenir
  const guc = (t.normal || 3) * N / 512, d = Math.max(1, Math.round(N / 170)), oy = (t.oyuk == null ? 2.2 : t.oyuk);
  for (let y = 0, i = 0, j = 0; y < N; y++) {
    const ya = ((y - 1) & M) << S, yb = ((y + 1) & M) << S, yc = ((y - d) & M) << S, yd = ((y + d) & M) << S, y0 = y << S;
    for (let x = 0; x < N; x++, i++, j += 4) {
      const xa = (x - 1) & M, xb = (x + 1) & M, h = H[i];
      const nx = (H[y0 | xa] - H[y0 | xb]) * guc, ny = (H[ya | x] - H[yb | x]) * guc;
      const il = 127.5 / Math.sqrt(nx * nx + ny * ny + 1);
      nor[j] = 127.5 + nx * il; nor[j + 1] = 127.5 + ny * il; nor[j + 2] = 127.5 + il; nor[j + 3] = 255;
      const ort = (H[y0 | ((x - d) & M)] + H[y0 | ((x + d) & M)] + H[yc | x] + H[yd | x]) * 0.25;
      let c = 1 - (ort - h) * oy; c = c < 0.35 ? 0.35 : c > 1 ? 1 : c;
      orm[j] = c * 255;
      const k = 0.62 + 0.38 * c;
      renk[j] *= k; renk[j + 1] *= k; renk[j + 2] *= k;
    }
  }
  const kayit = { map: dokuYap(renk, true), normalMap: dokuYap(nor, false), orm: dokuYap(orm, false), metalli, metre: t.metre || 1, saydam: !!t.saydam };
  kayit.map.name = 'doku:' + ad; kayit.normalMap.name = 'doku:' + ad + ':normal'; kayit.orm.name = 'doku:' + ad + ':orm';
  sureler[ad] = +(performance.now() - t0).toFixed(1);
  return kayit;
}
function anizo(renkMi) {
  const mx = G.renderer?.capabilities?.getMaxAnisotropy?.() || 1;
  return Math.min(mx, G.mobil ? (renkMi ? 4 : 2) : (renkMi ? 8 : 4));
}
function dokuYap(veri, renkMi) {
  const t = new THREE.DataTexture(veri, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.colorSpace = renkMi ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = anizo(renkMi);
  t.needsUpdate = true;
  return t;
}
function hamAl(ad) {
  let k = ham.get(ad);
  if (!k) {
    if (!TABLO[ad]) { G.hata?.('doku', 'al', new Error('bilinmeyen doku: ' + ad + ' (beton verildi)')); return hamAl('beton'); }
    k = uret(ad); ham.set(ad, k);
  }
  return k;
}

export default {
  ad: 'doku',
  adlar: ADLAR,
  async kur() { if (!alanlar) alanKur(); },          // yalniz ortak gurultu alanlari (~40 ms); dokular ilk istenince

  // al('tugla') / al('tugla', {tekrar: 4}) / al('tugla', {tekrar: [4, 2]})
  // Donen nesne dogrudan malzemeye yayilabilir: new MeshStandardMaterial({ ...doku.al('beton') }) (metalli dokuda metalness: 1 ver).
  al(ad, sec) {
    let tx = 1, ty = 1;
    const tk = sec && sec.tekrar;
    if (Array.isArray(tk)) { tx = +tk[0] || 1; ty = +tk[1] || tx; } else if (tk && typeof tk === 'object') { tx = +tk.x || 1; ty = +tk.y || tx; } else if (tk) tx = ty = +tk || 1;
    const anahtar = ad + '|' + tx + '|' + ty;
    let s = hazir.get(anahtar);
    if (s) return s;
    const k = hamAl(ad);
    const kop = (t) => { if (tx === 1 && ty === 1) return t; const c = t.clone(); c.repeat.set(tx, ty); c.needsUpdate = true; return c; };   // kaynak (GPU dokusu) paylasilir
    const orm = kop(k.orm);
    s = { map: kop(k.map), normalMap: kop(k.normalMap), roughnessMap: orm, aoMap: orm };
    if (k.metalli) s.metalnessMap = orm;
    Object.defineProperty(s, 'metre', { value: k.metre });       // sayilamaz: yayinca malzemeye karismaz
    Object.defineProperty(s, 'metalli', { value: k.metalli });
    Object.defineProperty(s, 'saydam', { value: k.saydam });
    hazir.set(anahtar, s);
    return s;
  },
  varMi(ad) { return !!TABLO[ad]; },
  // bir dosemenin dunyadaki onerilen kenari (m): UV'yi metreyle kuranlar tekrar = uzunluk / metre(ad) kullanir
  metre(ad) { return (TABLO[ad] || TABLO.beton).metre || 1; },
  // yukleme ekraninda onceden uretmek icin: await doku.isit(['beton','tugla']) (kare basina bir doku)
  async isit(liste) {
    for (const ad of (liste || ADLAR)) { if (!ham.has(ad) && TABLO[ad]) { hamAl(ad); await new Promise((r) => setTimeout(r, 0)); } }
  },
  // arayuz/onizleme icin 2B tuval (kanal: 'map' | 'normalMap' | 'orm'); v yukari olacak bicimde cevrilir
  tuval(ad, kanal) {
    const k = hamAl(ad), t = k[kanal || 'map'] || k.map, c = document.createElement('canvas');
    c.width = c.height = N;
    const x = c.getContext('2d'), im = x.createImageData(N, N), src = t.image.data;
    for (let y = 0; y < N; y++) im.data.set(src.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4);
    if (kanal === 'orm') for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255;
    x.putImageData(im, 0, 0);
    return c;
  },
  // olcum: dokuyu onbellege koymadan yeniden uretir, ms dondurur (deneme icin)
  olc(ad) { const t = performance.now(), k = uret(ad); const ms = performance.now() - t; k.map.dispose(); k.normalMap.dispose(); k.orm.dispose(); return +ms.toFixed(1); },
  get boy() { return N || boySec(); },
  sureler,
};
