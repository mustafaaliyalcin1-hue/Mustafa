// Kulak işçisi: 16 kHz sesi alır; (1) "Hey Jarvis"i gözlüğün içinde arar, (2) istenince sözü kaydedip WAV olarak ana iş parçacığına verir.
// Uyanma ya da açık istek olmadan hiçbir ses bu işçiden çıkmaz; yalnızca son birkaç saniye bellekte döner.
import { PARCA, boruKur, kararci } from './uyandirma-boru.js';
import { PENCERE, sileroKur, enerjiKur, sozAyirici, wavYap, rms } from './konusma-sezici.js';
const HZ = 16000, HALKA = HZ * 24, TABAN = new URL('../../../uyandirma/', import.meta.url).href;
const halka = new Int16Array(HALKA); let uc = 0, kesinti = 0; // uc: şimdiye kadar gelen örnek sayısı
const yedek = enerjiKur(), gozcu = enerjiKur(); let silero = null, boru = null, ort = null, ortSoz = null;
const karar = kararci(); let uyanik = false, konusuyor = false, kayit = null, sonCanli = -1e9, uyanmaYeri = -1, maliyet = 0;
const kuyruk = []; let isliyor = false;
const yolla = (m, t) => postMessage(m, t || []);

function ortAl() {
  return ortSoz ||= (async () => {
    const m = await import(TABAN + 'ort.wasm.min.mjs'); ort = m.default?.InferenceSession ? m.default : m;
    Object.assign(ort.env.wasm, { numThreads: 1, proxy: false, wasmPaths: { mjs: TABAN + 'ort-wasm-simd-threaded.mjs', wasm: TABAN + 'ort-wasm-simd-threaded.wasm' } }); ort.env.logLevel = 'error'; return ort;
  })().catch(e => { ortSoz = null; throw e; });
}
const model = async ad => { const r = await fetch(TABAN + ad + '.onnx'); if (!r.ok) throw new Error(ad + ' ' + r.status); return new Uint8Array(await r.arrayBuffer()); };
async function sileroYukle() { if (silero) return; try { const o = await ortAl(); silero = await sileroKur(o, await model('silero_vad')); yolla({ tip: 'sezici', ad: 'silero' }); } catch (e) { yolla({ tip: 'sezici', ad: 'enerji', hata: String(e) }); } }
let boruSoz = null;
async function uyandirmaAyarla(ac) {
  uyanik = ac;
  if (ac) { boruSoz ||= (async () => { const t = performance.now(); const o = await ortAl(); const [mel, gomme, kar] = await Promise.all([model('melspectrogram'), model('embedding_model'), model('hey_jarvis_v0.1')]); const b = await boruKur(o, { mel, gomme, karar: kar }); return [b, performance.now() - t]; })();
    try { const [b, ms] = await boruSoz; if (!uyanik) return; boru = b; yolla({ tip: 'uyandirma', hazir: true, ms: Math.round(ms) }); } catch (e) { boruSoz = null; yolla({ tip: 'uyandirma', hazir: false, hata: String(e) }); } }
  else { const b = boru; boru = null; boruSoz = null; karar.sifirla(); sirayla(() => b?.birak()); yolla({ tip: 'uyandirma', hazir: false }); }
}
function yaz(p) { for (let i = 0; i < p.length; i++) halka[(uc + i) % HALKA] = Math.max(-32768, Math.min(32767, Math.round(p[i] * 32767))); uc += p.length; }
function oku(a, b) { const c = new Int16Array(Math.max(0, b - a)); for (let i = 0; i < c.length; i++) c[i] = halka[(a + i) % HALKA]; return c; }
const pen = new Float32Array(PENCERE);

function kayitBasla(d) {
  const uy = d.kaynak === 'uyandirma' && uyanmaYeri >= 0 && uc - uyanmaYeri < HZ * 3;
  const bas = uy ? uyanmaYeri : uc + (d.gecikme || 0) * 16, enErken = Math.max(kesinti, uc - HALKA + HZ, 0), on = (d.onTampon ?? 400) * 16;
  const ilk = Math.max(enErken, uy ? bas - HZ * 0.5 : d.gecikme ? bas : bas - on); // sezici buradan ısınır
  kayit = { no: d.no, uy, bas, taban: uy ? Math.max(enErken, bas - HZ * 1.3) : ilk, on, w: ilk, t: performance.now(), sezici: silero || yedek, soz: sozAyirici({ bas, koruma: uy ? bas + 3200 : ilk, sessizlik: d.sessizlik, konusmasiz: d.konusmasiz, enCok: d.enCok }) };
  kayit.sezici.sifirla(); uyanmaYeri = -1;
}
function kayitBitir(neden) {
  const k = kayit; if (!k) return; kayit = null; boru && sirayla(() => boru?.sifirla()); karar.sifirla();
  if (k.soz.sozBasi < 0) return yolla({ tip: 'sessiz', no: k.no });
  const bitisik = k.uy && k.soz.sozBasi < k.bas + HZ * 0.6; // "Hey Jarvis hava nasıl": sözcüğü de gönder, metinden ayıklanır
  const a = bitisik ? k.taban : Math.max(k.taban, k.soz.sozBasi - k.on), b = Math.min(uc, neden === 'sessizlik' ? k.soz.sonKonusma + HZ * 0.3 : uc), w = wavYap(oku(Math.round(a), Math.round(b)));
  yolla({ tip: 'bitti', no: k.no, neden, wav: w, sure: (b - a) / HZ, bitisik, sezici: k.sezici.ad, susma: (uc - k.soz.sonKonusma) / HZ }, [w]);
}
async function parca(p) {
  const r = rms(p); yaz(p); gozcu.gozle(r);
  if (kayit) {
    yolla({ tip: 'seviye', v: Math.min(1, Math.pow(r * 7, 0.7)) });
    while (kayit && kayit.w + PENCERE <= uc) {
      for (let i = 0; i < PENCERE; i++) pen[i] = halka[(kayit.w + i) % HALKA] / 32768;
      const k = kayit; let s; try { s = await k.sezici.konusma(pen.slice()); } catch (e) { k.sezici = yedek; s = await yedek.konusma(pen); }
      if (kayit !== k) break; const o = k.soz.ver(s, k.w); k.w += PENCERE;
      if (o?.olay === 'basladi') yolla({ tip: 'soz', no: k.no }); else if (o?.olay === 'bitti') kayitBitir(o.neden); else if (o?.olay === 'sessiz') kayitBitir('sessiz');
    }
    return;
  }
  if (!uyanik || !boru) return;
  if (kuyruk.length > 25) return; // cihaz yetişemiyorsa arama atlanır, kayıt etkilenmez
  if (r > Math.max(0.0012, gozcu.taban() * 1.5)) sonCanli = uc;
  const t = performance.now(), sk = await boru.isle(p, uc - sonCanli > HZ * 2); maliyet += (performance.now() - t - maliyet) * 0.05;
  if (karar.ver(sk, uc / HZ, konusuyor) && !kayit) { uyanmaYeri = uc; yolla({ tip: 'uyandi', skor: sk, maliyet }); }
}
function sirayla(f) { kuyruk.push(f); if (!isliyor) dondur(); }
async function dondur() { isliyor = true; while (kuyruk.length) { const x = kuyruk.shift(); try { await (typeof x === 'function' ? x() : parca(x)); } catch (e) { yolla({ tip: 'hata', hata: String(e?.stack || e) }); } } isliyor = false; }

onmessage = ({ data: d }) => {
  if (d.tip === 'ses') { d.port.onmessage = ({ data: p }) => sirayla(p); }
  else if (d.tip === 'kesinti') sirayla(() => { kesinti = uc; boru?.sifirla(); karar.sifirla(); });
  else if (d.tip === 'uyandirma') uyandirmaAyarla(d.acik);
  else if (d.tip === 'sezici') sileroYukle();
  else if (d.tip === 'konusuyor') konusuyor = d.v;
  else if (d.tip === 'basla') sirayla(() => kayitBasla(d));
  else if (d.tip === 'bitir') sirayla(() => kayitBitir('istek'));
  else if (d.tip === 'iptal') sirayla(() => { kayit = null; });
  else if (d.tip === 'bilgi') yolla({ tip: 'bilgi', uc, maliyet, sezici: silero ? 'silero' : 'enerji', uyandirma: !!boru, kuyruk: kuyruk.length });
};
