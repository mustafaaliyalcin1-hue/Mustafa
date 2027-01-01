// El bulma işçisi: MediaPipe HandLandmarker (Google, Apache-2.0), dosyaları bu siteden gelir. Gelen kare işlenir ve hemen silinir.
const TABAN = new URL('../../el-modeli/', import.meta.url).href; let bulucu = null;
const yolla = m => postMessage(m);
async function yukle() {
  const { HandLandmarker, FilesetResolver } = await import(TABAN + 'vision_bundle.mjs');
  const dosya = { wasmLoaderPath: TABAN + 'vision_wasm_module_internal.js', wasmBinaryPath: TABAN + 'vision_wasm_module_internal.wasm' };
  const kur = delegate => HandLandmarker.createFromOptions(dosya, { baseOptions: { modelAssetPath: TABAN + 'hand_landmarker.task', delegate }, runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: 0.55, minHandPresenceConfidence: 0.55, minTrackingConfidence: 0.5 });
  let gpu = true; try { bulucu = await kur('GPU'); await dene(); } catch (e) { gpu = false; try { bulucu?.close(); } catch { /* kapanmış */ } bulucu = await kur('CPU'); await dene(); }
  yolla({ tip: 'hazir', gpu });
}
let son = 0;
async function dene() { const c = new OffscreenCanvas(64, 48); c.getContext('2d').fillRect(0, 0, 64, 48); bulucu.detectForVideo(c, son = performance.now()); } // ilk çalıştırma yavaştır ve ekran kartı sorunu burada çıkar
const duz = L => { const f = new Float32Array(63); L.forEach((p, i) => { f[i * 3] = p.x; f[i * 3 + 1] = p.y; f[i * 3 + 2] = p.z; }); return f; };
let arka = 0;
onmessage = async ({ data: m }) => {
  if (m.tip === 'yukle') { try { await yukle(); } catch (e) { yolla({ tip: 'hata', olumcul: true, hata: String(e?.stack || e) }); } }
  else if (m.tip === 'kare') {
    const t0 = performance.now(), t = son = Math.max(son + 1, t0);
    try {
      const r = bulucu.detectForVideo(m.kare, t), eller = r.landmarks.map((L, i) => ({ g: duz(L), d: duz(r.worldLandmarks[i]), ad: r.handedness[i]?.[0]?.categoryName === 'Left' ? SOL : SAG, puan: r.handedness[i]?.[0]?.score ?? 0 }));
      arka = 0; yolla({ tip: 'eller', eller, oran: m.oran, sure: performance.now() - t0 });
    } catch (e) { yolla({ tip: 'hata', olumcul: ++arka > 20, hata: String(e) }); } finally { m.kare.close(); }
  }
};
// Model etiketi, aynalanmamış görüntüde kişinin gerçek eli olacak biçimde (arac/el-foto.mjs ile sınandı)
const SOL = 'sol', SAG = 'sag';
