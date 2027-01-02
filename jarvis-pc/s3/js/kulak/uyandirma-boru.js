// "Hey Jarvis" boru hattı (openWakeWord, Apache-2.0): ses → melspektrogram → konuşma gömmesi → skor.
// Saf JS: hem işçide hem Node sınamasında aynı kod çalışır. Girdi: 1280 örneklik (80 ms) 16 kHz Float32 (-1..1).
export const PARCA = 1280;
const MEL = 32, PENCERE = 76, ADIM = 8, GOMME = 96, SON = 16, EK = 480; // EK: melspektrogram pencere taşması (3 atlama)
export async function boruKur(ort, modeller, sec = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' }) {
  const [mel, gom, kar] = await Promise.all([modeller.mel, modeller.gomme, modeller.karar].map(m => ort.InferenceSession.create(m, sec)));
  const MELUZ = PENCERE + ADIM * (SON - 1); // 16 gömmeyi baştan hesaplamaya yetecek melspektrogram geçmişi
  const ham = new Float32Array(EK + PARCA), mels = new Float32Array(MELUZ * MEL), ozn = new Float32Array(SON * GOMME); let sayi = 0, borc = 0;
  const T = (v, s) => new ort.Tensor('float32', v, s);
  async function gomme(n) { // son n adımın gömmeleri tek seferde
    const g = new Float32Array(n * PENCERE * MEL);
    for (let i = 0; i < n; i++) { const son = MELUZ - (n - 1 - i) * ADIM; g.set(mels.subarray((son - PENCERE) * MEL, son * MEL), i * PENCERE * MEL); }
    const r = await gom.run({ [gom.inputNames[0]]: T(g, [n, PENCERE, MEL, 1]) }); return r[gom.outputNames[0]].data;
  }
  let bos = null; // sıfırlanınca gömme geçmişi bununla dolar
  async function sifirla() { ham.fill(0); mels.fill(1); sayi = borc = 0; bos ||= Float32Array.from(await gomme(1)); for (let i = 0; i < SON; i++) ozn.set(bos, i * GOMME); }
  await sifirla();
  return {
    sifirla,
    // → skor 0..1. bekle=true (oda sessiz): yalnız ucuz olan melspektrogram hesaplanır; ses gelince eksik gömmeler topluca tamamlanır, sonuç değişmez.
    async isle(p, bekle = false) {
      ham.copyWithin(0, PARCA); for (let i = 0; i < PARCA; i++) ham[EK + i] = p[i] * 32767; // model int16 genliği bekler
      const r = await mel.run({ [mel.inputNames[0]]: T(ham.slice(), [1, ham.length]) }), m = r[mel.outputNames[0]].data;
      if (m.length !== ADIM * MEL) throw new Error('melspektrogram boyu ' + m.length);
      mels.copyWithin(0, m.length); for (let i = 0, o = mels.length - m.length; i < m.length; i++) mels[o + i] = m[i] / 10 + 2;
      sayi++; borc = Math.min(SON, borc + 1); if (bekle) return 0;
      const g = await gomme(borc); ozn.copyWithin(0, borc * GOMME); ozn.set(g, (SON - borc) * GOMME); borc = 0;
      const k = await kar.run({ [kar.inputNames[0]]: T(ozn.slice(), [1, SON, GOMME]) });
      return sayi <= 5 ? 0 : k[kar.outputNames[0]].data[0];
    },
    async birak() { await Promise.all([mel, gom, kar].map(s => s.release?.())); },
  };
}
// Karar: eşik + ardışık sayısı + soğuma. Jarvis konuşurken eşik yükselir ki kendi sesi uyandırmasın.
export function kararci({ esik = 0.5, esikKonusma = 0.8, ardisik = 2, soguma = 2 } = {}) {
  let n = 0, kilit = -1e9;
  return { sifirla() { n = 0; }, ver(skor, sn, konusuyor) { n = skor >= (konusuyor ? esikKonusma : esik) ? n + 1 : 0; if (n >= ardisik && sn - kilit >= soguma) { kilit = sn; n = 0; return true; } return false; } };
}
