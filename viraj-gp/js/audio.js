// Viraj GP · ses (WebAudio ile sentez; dosya gerekmez)
export class Sound {
  constructor() { this.ctx = null; this.vol = 0.8; this.on = true; }

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());
    this.master = ctx.createGain(); this.master.gain.value = this.vol;
    const comp = ctx.createDynamicsCompressor();
    this.master.connect(comp); comp.connect(ctx.destination);

    // motor: iki testere + bir kare dalga, distorsiyon, alçak geçiren
    this.eng = ctx.createGain(); this.eng.gain.value = 0;
    const shaper = ctx.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = (i / 1023) * 2 - 1; curve[i] = Math.tanh(x * 2.2); }
    shaper.curve = curve;
    this.lp = ctx.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 1400; this.lp.Q.value = 2.5;
    this.o1 = ctx.createOscillator(); this.o1.type = 'sawtooth';
    this.o2 = ctx.createOscillator(); this.o2.type = 'square';
    this.o3 = ctx.createOscillator(); this.o3.type = 'sawtooth';
    const g1 = ctx.createGain(); g1.gain.value = 0.5;
    const g2 = ctx.createGain(); g2.gain.value = 0.22;
    const g3 = ctx.createGain(); g3.gain.value = 0.3;
    this.o1.connect(g1); this.o2.connect(g2); this.o3.connect(g3);
    g1.connect(shaper); g2.connect(shaper); g3.connect(shaper);
    shaper.connect(this.lp); this.lp.connect(this.eng); this.eng.connect(this.master);
    this.o1.start(); this.o2.start(); this.o3.start();

    // gürültü kaynakları
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
    const mk = (type, f, q) => {
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
      const g = ctx.createGain(); g.gain.value = 0;
      src.connect(fl); fl.connect(g); g.connect(this.master); src.start();
      return { g, fl };
    };
    this.wind = mk('lowpass', 500, 0.5);
    this.squeal = mk('bandpass', 1500, 9);
    this.rumble = mk('lowpass', 160, 1);
    // diğer araçlar (geçişlerde vızıltı)
    this.other = ctx.createOscillator(); this.other.type = 'sawtooth';
    this.otherG = ctx.createGain(); this.otherG.gain.value = 0;
    const olp = ctx.createBiquadFilter(); olp.type = 'lowpass'; olp.frequency.value = 1800;
    this.other.connect(olp); olp.connect(this.otherG); this.otherG.connect(this.master); this.other.start();
  }

  setVolume(v) { this.vol = v; if (this.master) this.master.gain.value = v; }

  // her karede: rpm, gaz, hız (m/s), kayma, kerb, en yakın rakip (mesafe, hız)
  update(st) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, k = 0.06;
    const on = st && st.active;
    const rpm = st ? st.rpm : 0, f = rpm / 60;
    this.o1.frequency.setTargetAtTime(f * 1.5, t, 0.03);
    this.o2.frequency.setTargetAtTime(f * 3.0 * 1.003, t, 0.03);
    this.o3.frequency.setTargetAtTime(f * 0.75, t, 0.03);
    this.lp.frequency.setTargetAtTime(700 + (st ? st.thr : 0) * 2600 + rpm * 0.08, t, k);
    this.eng.gain.setTargetAtTime(on ? 0.1 + (st.thr || 0) * 0.14 : 0, t, k);
    const v = st ? st.v : 0;
    this.wind.g.gain.setTargetAtTime(on ? Math.min(0.25, v * v * 0.00003) : 0, t, k);
    this.squeal.g.gain.setTargetAtTime(on ? Math.min(0.22, (st.slip || 0) * 0.25) : 0, t, 0.04);
    this.rumble.g.gain.setTargetAtTime(on ? (st.kerb || 0) * Math.min(1, v / 25) * 0.6 : 0, t, 0.03);
    this.rumble.fl.frequency.setTargetAtTime(90 + v * 2, t, 0.05);
    const od = st && st.otherDist != null ? st.otherDist : 999;
    this.otherG.gain.setTargetAtTime(on ? Math.min(0.1, 3 / Math.max(8, od * od) * 4) : 0, t, 0.05);
    if (st && st.otherRpm) this.other.frequency.setTargetAtTime(st.otherRpm / 60 * 1.5, t, 0.05);
  }

  beep(freq = 880, dur = 0.18, vol = 0.25) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  thud(strength = 1) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const fl = this.ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 320 + strength * 40;
    const g = this.ctx.createGain();
    const v = Math.min(0.9, 0.15 + strength * 0.05);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    src.connect(fl); fl.connect(g); g.connect(this.master); src.start(t, Math.random()); src.stop(t + 0.4);
  }
  stopAll() { this.update(null); }
}
