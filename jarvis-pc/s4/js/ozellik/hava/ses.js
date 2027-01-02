// Yağmur, rüzgâr ve gök gürültüsü: hepsi süzülmüş gürültü, dosya yok. Jarvis'in kendi ses bağlamını ve efekt çıkışını kullanır.
export function havaSesi(J) {
  const ctx = J.ses?.baglam?.(), cikis = J.ses?.cikis; if (!ctx || !cikis) return null;
  const sr = ctx.sampleRate, T = ctx.createBuffer(2, sr * 4, sr); for (let k = 0; k < 2; k++) { const d = T.getChannelData(k); let b = 0; const n = d.length, x = sr >> 2; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b = 0.96 * b + 0.04 * w; d[i] = w * 0.35 + b * 1.6; } for (let i = 0; i < x; i++) { const t = i / x; d[i] = d[i] * Math.sqrt(t) + d[n - x + i] * Math.sqrt(1 - t); } } // ucu başına bindirilir: döngüde dikiş duyulmaz
  const ana = ctx.createGain(); ana.gain.value = 0; ana.connect(cikis); const dug = [ana], kay = [];
  const yol = (tip, f, Q, hiz) => { const s = ctx.createBufferSource(); s.buffer = T; s.loop = true; s.loopEnd = 3.75; s.playbackRate.value = hiz; const z = ctx.createBiquadFilter(); z.type = tip; z.frequency.value = f; z.Q.value = Q; const g = ctx.createGain(); g.gain.value = 0; s.connect(z).connect(g).connect(ana); s.start(0, Math.random() * 3); kay.push(s); dug.push(s, z, g); return { z, g }; };
  const ince = yol('highpass', 2600, 0.4, 1), kalin = yol('bandpass', 620, 0.5, 0.8), ruz = yol('bandpass', 300, 1.1, 0.5);
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.09; lg.gain.value = 130; lfo.connect(lg).connect(ruz.z.frequency); lfo.start(); kay.push(lfo); dug.push(lfo, lg);
  const git = (p, v, s = 0.7) => p.setTargetAtTime(v, ctx.currentTime, s);
  return {
    duzey(yagmur, ruzgar) { git(ince.g.gain, yagmur * 0.085); git(kalin.g.gain, yagmur * 0.075); git(ruz.g.gain, ruzgar * 0.16, 1.2); }, ana: (v, s = 0.4) => git(ana.gain, v, s),
    gurle(guc = 1) { const t = ctx.currentTime + 0.02, s = ctx.createBufferSource(), z = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = T; s.loop = true; s.playbackRate.value = 0.32; z.type = 'lowpass'; z.frequency.setValueAtTime(260, t); z.frequency.exponentialRampToValueAtTime(70, t + 3.2); g.gain.setValueAtTime(0, t); let x = t; for (const [dt, v] of [[0.25, 0.5], [0.35, 0.28], [0.3, 0.42], [0.5, 0.2], [0.5, 0.26], [1.6, 0.0001]]) { x += dt; g.gain.linearRampToValueAtTime(v * 0.55 * guc, x); } s.connect(z).connect(g).connect(ana); s.start(t, Math.random() * 2); s.stop(x + 0.05); s.onended = () => { s.disconnect(); z.disconnect(); g.disconnect(); }; },
    birak() { git(ana.gain, 0, 0.12); setTimeout(() => { for (const k of kay) try { k.stop(); } catch { /* başlamamış */ } for (const d of dug) d.disconnect(); }, 700); },
  };
}
