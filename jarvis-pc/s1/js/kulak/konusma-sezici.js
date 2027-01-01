// Konuşma var mı? Önce Silero (sinir ağı); yüklenene dek ya da yüklenemezse enerji tabanlı yedek. Pencere 512 örnek = 32 ms.
export const PENCERE = 512, MS = 32;
export async function sileroKur(ort, model, sec = { executionProviders: ['wasm'] }) {
  const o = await ort.InferenceSession.create(model, sec), sr = new ort.Tensor('int64', BigInt64Array.from([16000n]), []); let h, c, acik = false;
  const sifirla = () => { h = new ort.Tensor('float32', new Float32Array(128), [2, 1, 64]); c = new ort.Tensor('float32', new Float32Array(128), [2, 1, 64]); acik = false; }; sifirla();
  return { ad: 'silero', sifirla, async olasilik(p) { const r = await o.run({ input: new ort.Tensor('float32', p, [1, PENCERE]), sr, h, c }); h = r.hn; c = r.cn; return r.output.data[0]; },
    async konusma(p) { const v = await this.olasilik(p); acik = v > (acik ? 0.35 : 0.5); return acik; } };
}
export function enerjiKur() { // gürültü tabanını izler; tabanın ~3 katı ve mutlak alt sınırın üstü = konuşma
  let taban = 0.004, acik = false;
  return { ad: 'enerji', sifirla() { acik = false; }, taban: () => taban,
    gozle(r) { taban += (r - taban) * (r < taban ? 0.25 : 0.004); taban = Math.min(0.03, Math.max(0.0006, taban)); },
    async konusma(p) { const r = rms(p); acik = r > Math.max(acik ? 0.005 : 0.008, taban * (acik ? 2.2 : 3.2)); if (!acik) this.gozle(r); return acik; } };
}
export const rms = p => { let t = 0; for (let i = 0; i < p.length; i++) t += p[i] * p[i]; return Math.sqrt(t / p.length); };

// Söz başı/sonu: pencere pencere beslenir. Zamanlar mutlak örnek numarası.
// en: {sessizlik, konusmasiz, enCok} ms · koruma: bu örnekten önceki konuşma söz başı sayılmaz (uyandırma sözcüğünün kuyruğu)
export function sozAyirici({ bas, koruma = bas, sessizlik = 900, konusmasiz = 6000, enCok = 20000 }) {
  let n = 0, aday = 0, soz = -1, son = 0, susma = 0, ust = 0;
  return {
    get sozBasi() { return soz; }, get sonKonusma() { return son; },
    ver(konusma, w0) { // → null | {olay:'basladi'} | {olay:'bitti', neden} | {olay:'sessiz'}
      const w1 = w0 + PENCERE, gecen = (w1 - bas) / 16;
      if (soz < 0) {
        if (konusma && w0 >= koruma) { if (!n) aday = w0; n++; } else n = Math.max(0, n - 1);
        if (n >= 3) { soz = aday; son = w1; susma = 0; return { olay: 'basladi' }; }
        return gecen >= konusmasiz ? { olay: 'sessiz' } : null;
      }
      if (konusma) { ust++; if (ust >= 2) { susma = 0; son = w1; } else susma += MS; } else { ust = 0; susma += MS; } // tek pencerelik tıkırtı susmayı bozmaz
      if (susma >= sessizlik) return { olay: 'bitti', neden: 'sessizlik' };
      return gecen >= enCok ? { olay: 'bitti', neden: 'sure' } : null;
    },
  };
}
export function wavYap(pcm, hz = 16000) { // Int16Array → WAV
  const b = new ArrayBuffer(44 + pcm.length * 2), v = new DataView(b), y = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  y(0, 'RIFF'); v.setUint32(4, 36 + pcm.length * 2, true); y(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, hz, true); v.setUint32(28, hz * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); y(36, 'data'); v.setUint32(40, pcm.length * 2, true);
  new Int16Array(b, 44).set(pcm); return b;
}
