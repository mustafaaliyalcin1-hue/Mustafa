// VİZÖR · kişi algılama işçisi (klasik worker). Görüntü telefondan çıkmaz: model de hesap da buradadır.
var module = { exports: {} }, exports = module.exports, det = null;
onmessage = async e => {
  const m = e.data;
  if (m.kur) {
    try {
      importScripts(m.kok + 'vision_bundle.js'); const V = module.exports, F = await V.FilesetResolver.forVisionTasks(m.kok.replace(/\/$/, ''));
      det = await V.ObjectDetector.createFromOptions(F, { baseOptions: { modelAssetPath: m.kok + 'kisi.tflite', delegate: 'CPU' }, runningMode: 'IMAGE', scoreThreshold: .38, maxResults: 20, categoryAllowlist: ['person'] });
      det.detect(new ImageData(320, 320)); postMessage({ hazir: 1 });
    } catch (h) { postMessage({ hata: String(h && h.message || h) }); }
    return;
  }
  try { const r = det.detect(new ImageData(new Uint8ClampedArray(m.b), 320, 320)); postMessage({ n: m.n, k: r.detections.map(d => [d.boundingBox.originX, d.boundingBox.originY, d.boundingBox.width, d.boundingBox.height, d.categories[0].score]) }); }
  catch (h) { postMessage({ n: m.n, k: [], sorun: String(h && h.message || h) }); }
};
