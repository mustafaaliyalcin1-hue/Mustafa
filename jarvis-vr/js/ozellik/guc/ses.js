// Güç sesleri: ağır gövde + işlenmiş metal + basınç. Tamponlar saf işlevle hesaplanır (node ile dinlenip ölçülebilir), ilk kullanımda bir kez; sonra yalnız çalınır.
// Derinlik 90–350 Hz ve doyurulmuş harmoniklerde: gözlüğün küçük hoparlöründe de "vurur". Küçük tonlar oyun/ortak.js sesKur'dan gelir.
export const HZ = 24000;
const PI2 = Math.PI * 2, kis = (x, a, b) => x < a ? a : x > b ? b : x;
const rast = s => () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1;
// durum değişkenli süzgeç (bant/alçak/yüksek): kesim her örnekte değişebilir
const suz = () => { let a = 0, b = 0; return (x, f, q, tur) => { const g = 2 * Math.sin(Math.PI * Math.min(f, HZ / 6.5) / HZ); a += g * b; const y = x - a - q * b; b += g * y; return tur === 0 ? a : tur === 1 ? b : y; }; };
const SURE = { patla: 1, sok: 1.9, blok: 0.55, cik: 0.5, gir: 0.28, kes: 0.45, kalk: 1, kalkan: 0.75, it: 0.7, kap: 0.35 };

function kipler(d, t0, F, tau, guc) { for (let i = 0; i < F.length; i++) { const w = PI2 * F[i] / HZ, T = tau / (1 + F[i] / 5200), N = Math.min(d.length, Math.round((t0 + T * 7) * HZ)); for (let n = Math.round(t0 * HZ), k = 0; n < N; n++, k++) d[n] += guc / (1 + i * 0.35) * Math.sin(w * k) * Math.exp(-k / (T * HZ)) * Math.min(1, k / 12); } }
function dip(d, t0, f0, f1, kay, tau, guc, doy) { let p = 0; for (let n = Math.round(t0 * HZ), k = 0; n < d.length; n++, k++) { const t = k / HZ, z = Math.exp(-t / tau); if (z < 0.002) break; p += PI2 * (f1 + (f0 - f1) * Math.exp(-t / kay)) / HZ; d[n] += guc * Math.tanh(doy * z * (Math.sin(p) + 0.28 * Math.sin(p * 2.02 + 0.5))) * Math.min(1, k / 24); } }
// gürültü demeti: kesim f0→f1, zarf zarf(t)
function esinti(d, r, t0, sure, f, q, tur, zarf) { const s = suz(), N = Math.min(d.length, Math.round((t0 + sure) * HZ)); for (let n = Math.round(t0 * HZ), k = 0; n < N; n++, k++) { const t = k / HZ; d[n] += s(r(), f(t), q, tur) * zarf(t); } }
const USTEL = (a, b, T) => t => a * Math.pow(b / a, Math.min(1, t / T));

const YAZ = {
  // füze çarpması: kırılma, koyulaşarak dağılan gövde, derin dip, dökülen parçalar
  patla(d, r) { esinti(d, r, 0, 0.05, () => 3400, 0.7, 1, t => 0.9 * Math.exp(-t / 0.009)); dip(d, 0, 260, 84, 0.05, 0.17, 0.7, 2.8); esinti(d, r, 0, 0.9, USTEL(3200, 260, 0.5), 0.6, 0, t => 2.3 * (1 - Math.exp(-t / 0.004)) * Math.exp(-t / 0.15)); for (let i = 0; i < 9; i++) kipler(d, 0.1 + i * 0.055 + 0.02 * r(), [1900 + 900 * r(), 3300 + 700 * r()], 0.018, 0.05 * (1 - i / 10)); },
  // yer şoku: yumruğun inişi (metal + kütle), yere yayılan gürleme, uzaklaşan dalga
  sok(d, r) { kipler(d, 0, [310, 471, 702, 1130, 1740], 0.07, 0.3); esinti(d, r, 0, 0.06, () => 2600, 0.8, 1, t => 0.8 * Math.exp(-t / 0.011)); dip(d, 0, 290, 72, 0.06, 0.34, 0.75, 3.2); dip(d, 0.03, 190, 118, 0.3, 0.3, 0.3, 2); let y = 0; esinti(d, r, 0.02, 1.8, USTEL(1100, 190, 1.1), 0.8, 0, t => { y += (r() - y) * 0.0016; return 2.6 * (0.75 + 9 * y) * (1 - Math.exp(-t / 0.03)) * Math.exp(-t / 0.42); }); esinti(d, r, 0.06, 1.3, USTEL(380, 1500, 0.9), 0.9, 1, t => 0.5 * Math.sin(Math.PI * Math.min(1, t / 1.25)) ** 1.5); for (let i = 0; i < 14; i++) kipler(d, 0.3 + i * 0.07 + 0.03 * r(), [1300 + 900 * r()], 0.014, 0.05 * (1 - i / 16)); },
  // kalkana çarpan atış: cam-metal çınlama, tok darbe, sönen cızırtı
  blok(d, r) { kipler(d, 0, [437, 655, 1129, 1717, 2603], 0.11, 0.34); dip(d, 0, 260, 96, 0.03, 0.09, 0.8, 2); esinti(d, r, 0, 0.4, USTEL(5200, 1500, 0.3), 0.5, 1, t => 0.5 * Math.exp(-t / 0.05) * (0.55 + 0.45 * Math.sign(Math.sin(t * 610)))); },
  // bıçak: üç kademe kilit, açılan çelik, çınlayan ağız
  cik(d, r) { for (let i = 0; i < 3; i++) { kipler(d, i * 0.052, [1480 + i * 260, 2310 + i * 340, 3890], 0.02, 0.34); esinti(d, r, i * 0.052, 0.02, () => 2400, 0.7, 1, t => 0.5 * Math.exp(-t / 0.004)); } dip(d, 0, 240, 130, 0.02, 0.04, 0.5, 1.5); esinti(d, r, 0.01, 0.3, USTEL(1600, 3600, 0.17), 0.28, 1, t => 0.42 * Math.min(1, t / 0.13) ** 2 * Math.exp(-Math.max(0, t - 0.14) / 0.035)); kipler(d, 0.15, [2790, 3340, 3475], 0.16, 0.16); },
  gir(d, r) { esinti(d, r, 0, 0.16, USTEL(3200, 1100, 0.14), 0.35, 1, t => 0.3 * Math.sin(Math.PI * Math.min(1, t / 0.16))); kipler(d, 0.15, [720, 1310, 2240], 0.03, 0.5); dip(d, 0.15, 220, 120, 0.02, 0.04, 0.5, 1.6); },
  // kesiş: havayı yaran ağız, kopan metal
  kes(d, r) { esinti(d, r, 0, 0.3, USTEL(3600, 620, 0.16), 0.5, 1, t => 0.9 * Math.min(1, t / 0.006) * Math.exp(-t / 0.045)); kipler(d, 0.006, [1240, 1893, 2677, 3550], 0.075, 0.24); dip(d, 0.004, 330, 118, 0.022, 0.07, 0.85, 2); kipler(d, 0.09, [890, 1555], 0.05, 0.1); },
  // füze kalkışı: kapak vuruşu, ateşleme, uzaklaşan yırtılma
  kalk(d, r) { dip(d, 0, 240, 84, 0.03, 0.07, 0.8, 2); esinti(d, r, 0, 0.95, t => t < 0.12 ? 700 + 15000 * t : 2500 * Math.exp(-(t - 0.12) / 0.34) + 260, 0.75, 1, t => 0.95 * Math.min(1, t / 0.035) * Math.exp(-t / 0.24)); let p = 0; for (let n = 0; n < d.length; n++) { const t = n / HZ; p += (92 + 120 * Math.exp(-t / 0.2)) / HZ; d[n] += 0.26 * Math.tanh(3 * ((p % 1) - 0.5)) * Math.min(1, t / 0.03) * Math.exp(-t / 0.2); } },
  // kalkan açılışı: bilekten dışa petek petek kilitlenme, yükselen alan uğultusu
  kalkan(d, r) { let p = 0, q = 0; const s = suz(); for (let n = 0; n < d.length; n++) { const t = n / HZ, k = Math.min(1, t / 0.24), f = 116 * Math.pow(2, k * 0.9); p += f / HZ; q += f * 1.503 / HZ; d[n] += s(0.55 * ((p % 1) - 0.5) + 0.4 * ((q % 1) - 0.5), 320 + 1900 * k * Math.exp(-Math.max(0, t - 0.24) / 0.12), 0.5, 0) * Math.min(1, t / 0.02) * Math.exp(-Math.max(0, t - 0.2) / 0.16); } for (let i = 0; i < 13; i++) kipler(d, i * 0.0185, [900 + i * 105, 1710 + i * 150], 0.011, 0.14); dip(d, 0.235, 230, 110, 0.03, 0.08, 0.6, 1.8); },
  // itme dalgası
  it(d, r) { dip(d, 0, 230, 88, 0.06, 0.13, 0.6, 2.4); esinti(d, r, 0, 0.65, USTEL(380, 2300, 0.28), 0.6, 1, t => 1.9 * Math.min(1, t / 0.02) * Math.exp(-t / 0.15)); },
  // nesne avuca oturdu
  kap(d, r) { dip(d, 0, 250, 110, 0.025, 0.06, 0.8, 1.8); kipler(d, 0, [520, 1040, 1730], 0.045, 0.22); esinti(d, r, 0, 0.1, () => 1500, 0.8, 1, t => 0.3 * Math.exp(-t / 0.02)); },
};
export function dalga(ad) { const d = new Float32Array(Math.round(SURE[ad] * HZ)), r = rast(ad.length * 7919 + ad.charCodeAt(0) * 131); YAZ[ad](d, r); let tp = 1e-6, on = 0; for (let i = 0; i < d.length; i++) { const x = d[i]; d[i] = x - on + 0.9965 * (i ? d[i - 1] : 0); on = x; tp = Math.max(tp, Math.abs(d[i])); } const son = Math.round(d.length * 0.25); for (let i = 0; i < d.length; i++) { const k = Math.min(1, (d.length - 1 - i) / son); d[i] = Math.tanh(1.25 * d[i] / tp) / 0.85 * k * k; } return d; }
export const ADLAR = Object.keys(YAZ);

const KUTU = new Map(); // tamponlar sayfa boyunca bir kez; birkaç yüz KB
export function gucSes(J) {
  const c = J.ses?.baglam?.(), cikis = J.ses?.cikis; if (!c || !cikis) return { cal() {}, hazirla() {}, birak() {} };
  const ana = c.createGain(); ana.gain.value = 0.9; ana.connect(cikis); let canli = 0;
  const al = ad => { let b = KUTU.get(ad); if (!b) { const d = dalga(ad); b = c.createBuffer(1, d.length, HZ); b.copyToChannel(d, 0); KUTU.set(ad, b); } return b; };
  return {
    // ilk vuruşta gecikme olmasın: birer birer, kareler arasında hesapla
    async hazirla(L) { for (const ad of L) if (!KUTU.has(ad)) { await new Promise(r => setTimeout(r, 30)); al(ad); } },
    cal(ad, guc = 0.5, nokta, hiz = 1, gec = 0) {
      if (canli > 9) return; const k = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); k.buffer = al(ad); k.playbackRate.value = hiz * (0.965 + Math.random() * 0.07); g.gain.value = guc;
      if (nokta) { const b = J.bas, x = nokta.x - b.konum.x, y = nokta.y - b.konum.y, z = nokta.z - b.konum.z; p.pan.value = kis(0.8 * (x * b.sag.x + y * b.sag.y + z * b.sag.z) / (Math.hypot(x, y, z) || 1), -0.8, 0.8); }
      canli++; k.connect(g).connect(p).connect(ana); k.onended = () => { canli--; k.disconnect(); g.disconnect(); p.disconnect(); }; k.start(c.currentTime + 0.004 + gec);
    },
    birak() { setTimeout(() => ana.disconnect(), 2200); },
  };
}
