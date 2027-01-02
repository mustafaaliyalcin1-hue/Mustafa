// Ses iş parçacığı: mikrofonu 16 kHz mono'ya indirir, 80 ms'lik (1280 örnek) parçalar hâlinde işçiye yollar.
// Kapı kapalıyken hiçbir örnek bu iş parçacığından dışarı çıkmaz.
const HEDEF = 16000, PARCA = 1280, KOL = 24, FAZ = 64;
class Yakala extends AudioWorkletProcessor {
  constructor() {
    super();
    this.oran = sampleRate / HEDEF; this.acik = false; this.bitti = false; this.port2 = null;
    // pencereli sinc alçak geçiren süzgeç, FAZ ara konum için önceden hesaplı
    const kes = Math.min(1, 1 / this.oran) * 0.92, yari = Math.ceil(KOL * Math.max(1, this.oran) / 2); this.yari = yari; this.uz = yari * 2;
    this.cek = []; for (let f = 0; f < FAZ; f++) { const h = new Float32Array(this.uz); let t = 0; for (let i = 0; i < this.uz; i++) { const x = i - yari + 1 - f / FAZ, p = Math.PI * x * kes, w = Math.abs(x) >= yari ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * x / yari); h[i] = (Math.abs(p) < 1e-6 ? 1 : Math.sin(p) / p) * w; t += h[i]; } for (let i = 0; i < this.uz; i++) h[i] /= t; this.cek.push(h); }
    this.gecmis = new Float32Array(this.uz + 4096); this.dolu = this.uz; this.konum = this.yari; this.cik = new Float32Array(PARCA); this.n = 0;
    this.port.onmessage = ({ data: d }) => { if (d.port) this.port2 = d.port; if ('acik' in d && d.acik !== this.acik) { this.acik = d.acik; this.n = 0; } if (d.bitir) this.bitti = true; };
  }
  process(g) {
    if (this.bitti) return false;
    const k = g[0]; if (!this.acik || !this.port2) return true;
    const n = k[0]?.length || 128; if (this.dolu + n > this.gecmis.length) { const at = Math.floor(this.konum) - this.yari + 1; this.gecmis.copyWithin(0, at, this.dolu); this.dolu -= at; this.konum -= at; }
    for (let i = 0; i < n; i++) { let s = 0; for (let c = 0; c < k.length; c++) s += k[c][i]; this.gecmis[this.dolu + i] = k.length ? s / k.length : 0; } this.dolu += n;
    while (Math.floor(this.konum) + this.yari + 1 < this.dolu) {
      const b = Math.floor(this.konum), h = this.cek[Math.floor((this.konum - b) * FAZ)], at = b - this.yari + 1; let s = 0;
      for (let i = 0; i < this.uz; i++) s += this.gecmis[at + i] * h[i];
      this.cik[this.n++] = s; this.konum += this.oran;
      if (this.n === PARCA) { const p = this.cik; this.port2.postMessage(p, [p.buffer]); this.cik = new Float32Array(PARCA); this.n = 0; }
    }
    return true;
  }
}
registerProcessor('jarvis-yakala', Yakala);
