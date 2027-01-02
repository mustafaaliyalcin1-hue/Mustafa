// Efekt sesleri: hepsi WebAudio ile kodda üretilir, dosya yok. Tek aile: re–la–mi beşlileri, yumuşak FM cam tınısı + süzülmüş hava.
// efektKur(ctx, cikis) → { cal(ad, {guc:0..1, pan:-1..1}), sus(), adlar }. OfflineAudioContext ile de çalışır (ölçüm için).
const D2 = 73.42, A2 = 110, D3 = 146.83, A3 = 220, D4 = 293.66, E4 = 329.63, A4 = 440, B4 = 493.88, D5 = 587.33, E5 = 659.26, A5 = 880, B5 = 987.77, E6 = 1318.5;
const TAVAN = 0.385; // -8.3 dBFS: toplam çıkış bunu aşamaz

export function efektKur(...arg) { // (ctx, cikis) ya da ses.js'in çağırdığı gibi (J, ctx, cikis)
  const cikis = arg.pop(), ctx = arg.pop();
  // çıkış: küçük sesler doğrusal geçer, üst üste binince yumuşakça tavana yaslanır (kırpma yok)
  const giris = ctx.createGain(), tavan = ctx.createWaveShaper(), N = 4097, e = new Float32Array(N), DIZ = 0.29;
  for (let i = 0; i < N; i++) { const x = i / (N - 1) * 2 - 1, a = Math.abs(x); e[i] = Math.sign(x) * (a < DIZ ? a : DIZ + (TAVAN - DIZ) * Math.tanh((a - DIZ) / (TAVAN - DIZ))); }
  tavan.curve = e; giris.connect(tavan); tavan.connect(cikis);
  // ortak küçük oda yankısı (0.9 sn, koyu)
  const sr = ctx.sampleRate, ir = ctx.createBuffer(2, Math.round(sr * 0.9), sr); let tohum = 7; const rast = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < d.length; i++) { const t = i / d.length; y += (rast() - y) * (0.5 - 0.38 * t); d[i] = y * Math.pow(1 - t, 3.2) * Math.min(1, i / (sr * 0.004)); } }
  const oda = ctx.createConvolver(); oda.buffer = ir; const odaG = ctx.createGain(); odaG.gain.value = 0.5; oda.connect(odaG); odaG.connect(giris);
  // gürültü: 2 sn'lik tek tampon herkese yeter
  const gt = ctx.createBuffer(1, sr * 2, sr); { const d = gt.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = rast(); b = 0.97 * b + 0.03 * w; d[i] = w * 0.45 + b * 2.2; } }

  const calan = []; let sonUstunde = -1;
  function ses(t, pan, guc, yanki) { // bir efektin kendi kanalı
    const g = ctx.createGain(), p = ctx.createStereoPanner(), y = ctx.createGain(); g.gain.value = guc; p.pan.value = Math.max(-0.8, Math.min(0.8, pan)); y.gain.value = yanki; g.connect(p); p.connect(giris); p.connect(y); y.connect(oda);
    return { g, p, y, t, n: 0, bitir() { const i = calan.indexOf(this); if (i >= 0) calan.splice(i, 1); g.disconnect(); p.disconnect(); y.disconnect(); } };
  }
  const izle = (S, kaynak, bas, son) => { S.n++; kaynak.onended = () => { kaynak.disconnect(); if (--S.n === 0) S.bitir(); }; kaynak.start(bas); kaynak.stop(son); };
  function zarf(p, t, ata, sure, tepe, tut = 0) { p.setValueAtTime(0.00001, t); p.linearRampToValueAtTime(tepe, t + ata); if (tut) p.setValueAtTime(tepe, t + ata + tut); p.exponentialRampToValueAtTime(tepe * 0.001, t + sure); p.linearRampToValueAtTime(0, t + sure + 0.012); }
  // FM cam tını. f2: kayma hedefi, m: kip oranı, k: parlaklık
  function ton(S, t, f, sure, tepe, { f2, kay = sure * 0.6, ata = 0.006, m = 2, k = 0.9, tut = 0, tur = 'sine', det = 0 } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = tur; o.detune.value = det; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + kay);
    if (k) { const q = ctx.createOscillator(), h = ctx.createGain(); q.frequency.setValueAtTime(f * m, t); if (f2) q.frequency.exponentialRampToValueAtTime(f2 * m, t + kay); h.gain.setValueAtTime(f * k, t); h.gain.exponentialRampToValueAtTime(f * k * 0.02 + 0.01, t + sure * 0.7); q.connect(h); h.connect(o.frequency); izle(S, q, t, t + sure + 0.02); }
    zarf(g.gain, t, ata, sure, tepe, tut); o.connect(g); g.connect(S.g); izle(S, o, t, t + sure + 0.02);
  }
  // süzülmüş hava: f1→f2→f3 süpürmesi
  function hava(S, t, sure, tepe, f1, f2, { f3, q = 1.1, ata = sure * 0.3, tur = 'bandpass', orta = 0.5 } = {}) {
    const b = ctx.createBufferSource(), s = ctx.createBiquadFilter(), g = ctx.createGain(); b.buffer = gt; b.loop = true; s.type = tur; s.Q.value = q; s.frequency.setValueAtTime(f1, t); s.frequency.exponentialRampToValueAtTime(f2, t + sure * (f3 ? orta : 1)); if (f3) s.frequency.exponentialRampToValueAtTime(f3, t + sure);
    zarf(g.gain, t, ata, sure, tepe); b.connect(s); s.connect(g); g.connect(S.g); izle(S, b, t, t + sure + 0.02);
  }
  const tik = (S, t, tepe, f = 2600) => { hava(S, t, 0.03, tepe * 1.6, f, f * 0.6, { q: 1.6, ata: 0.0015 }); ton(S, t, f * 0.32, 0.045, tepe * 0.7, { ata: 0.0015, k: 0.6, m: 2.7 }); };
  const govde = (S, t, f, sure, tepe) => ton(S, t, f * 1.9, sure, tepe, { f2: f, kay: 0.07, ata: 0.004, k: 0.25, m: 1 });

  // ad: [yankı payı, çizim]
  const EF = {
    ac: [0.5, (S, t) => { hava(S, t, 0.55, 0.34, 260, 2600, { f3: 900, q: 0.8, ata: 0.13, orta: 0.4 }); govde(S, t, D2, 0.4, 0.16); ton(S, t + 0.03, D4, 0.55, 0.085, { f2: D5, kay: 0.16, k: 0.7 }); ton(S, t + 0.13, A4, 0.6, 0.07); ton(S, t + 0.2, E5, 0.75, 0.06); ton(S, t + 0.26, A5, 0.7, 0.03, { k: 0.4 }); }],
    kapa: [0.35, (S, t) => { hava(S, t, 0.5, 0.36, 2400, 240, { q: 0.9, ata: 0.16 }); ton(S, t, E5, 0.34, 0.06, { f2: A4, kay: 0.28 }); ton(S, t + 0.08, D5, 0.36, 0.06, { f2: D4, kay: 0.3 }); govde(S, t + 0.36, D2, 0.34, 0.24); tik(S, t + 0.365, 0.05, 1900); }],
    savur: [0.25, (S, t) => { hava(S, t, 0.34, 0.5, 500, 3400, { f3: 700, q: 1.5, ata: 0.11, orta: 0.42 }); ton(S, t + 0.02, A4, 0.26, 0.035, { f2: E5 * 1.5, kay: 0.14, ata: 0.05, k: 0.3 }); }],
    sec: [0.18, (S, t) => { tik(S, t, 0.07, 2900); ton(S, t, E5, 0.16, 0.12, { ata: 0.003, k: 0.7 }); ton(S, t + 0.012, B5, 0.12, 0.04, { k: 0.3 }); }],
    ustunde: [0.1, (S, t) => { ton(S, t, A5, 0.07, 0.034, { ata: 0.005, k: 0.25 }); }],
    onay: [0.4, (S, t) => { ton(S, t, A4, 0.3, 0.11); ton(S, t + 0.1, E5, 0.5, 0.12); ton(S, t + 0.105, A5, 0.42, 0.035, { k: 0.3 }); }],
    ret: [0.25, (S, t) => { ton(S, t, D4, 0.22, 0.15, { k: 0.5 }); ton(S, t + 0.11, A3, 0.34, 0.16, { k: 0.5 }); }],
    bildirim: [0.5, (S, t) => { ton(S, t, E5, 0.5, 0.1, { k: 1.1 }); ton(S, t + 0.13, B5, 0.7, 0.07, { k: 0.8 }); ton(S, t + 0.13, E5, 0.5, 0.035, { k: 0.3 }); }],
    hata: [0.3, (S, t) => { for (const a of [0, 0.19]) { ton(S, t + a, A3, 0.24, 0.13, { k: 0.8, m: 1.5 }); ton(S, t + a, A3 * 1.06, 0.24, 0.08, { k: 0.4 }); } govde(S, t, A2 * 0.8, 0.3, 0.12); }],
    dinle: [0.35, (S, t) => { hava(S, t, 0.3, 0.12, 700, 2400, { q: 1.2 }); ton(S, t, A4, 0.24, 0.09, { f2: D5, kay: 0.08 }); ton(S, t + 0.09, A5, 0.36, 0.09, { k: 0.6 }); }],
    'dinle-bitti': [0.3, (S, t) => { ton(S, t, A5, 0.18, 0.075, { k: 0.5 }); ton(S, t + 0.07, D5, 0.3, 0.1, { k: 0.5 }); }],
    tut: [0.12, (S, t) => { tik(S, t, 0.06, 2000); govde(S, t, D3, 0.15, 0.15); ton(S, t + 0.01, A4, 0.14, 0.05, { k: 0.5 }); }],
    birak: [0.16, (S, t) => { tik(S, t, 0.04, 2500); ton(S, t, D5, 0.17, 0.07, { f2: A4, kay: 0.1, k: 0.5 }); govde(S, t + 0.01, A2, 0.13, 0.08); }],
    // uyanan makine: derin re, beşlisi, yavaş açılan süzgeç, hafif atım
    'acilis-guc': [0.4, (S, t) => { const sz = ctx.createBiquadFilter(), g = ctx.createGain(), L = 2.9; sz.type = 'lowpass'; sz.Q.value = 2.2; sz.frequency.setValueAtTime(70, t); sz.frequency.exponentialRampToValueAtTime(900, t + 1.9); sz.frequency.exponentialRampToValueAtTime(180, t + L); g.gain.setValueAtTime(0.00001, t); g.gain.linearRampToValueAtTime(0.085, t + 0.9); g.gain.linearRampToValueAtTime(0.15, t + 1.9); g.gain.exponentialRampToValueAtTime(0.0002, t + L); g.gain.linearRampToValueAtTime(0, t + L + 0.02); sz.connect(g); g.connect(S.g);
      for (const [f, d] of [[D2 / 2, 0], [D2, -5], [D2, 6], [A2, 3]]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.detune.value = d; o.frequency.setValueAtTime(f * 0.5, t); o.frequency.exponentialRampToValueAtTime(f, t + 1.5); o.connect(sz); izle(S, o, t, t + L + 0.03); }
      hava(S, t + 0.2, 2.4, 0.1, 160, 1500, { f3: 300, ata: 1.5, orta: 0.72, q: 0.7 }); ton(S, t + 1.5, D4, 1.2, 0.03, { ata: 0.3, k: 0.5 }); ton(S, t + 1.7, A4, 1.1, 0.02, { ata: 0.25, k: 0.4 }); }],
    // sırayla kapanan dört kilit, sonuncusu daha tok; kısık çağrıda (guc ≤ 0.9) yalnız iki küçük kilit
    'acilis-plaka': [0.3, (S, t, guc) => { (guc > 0.9 ? [0, 0.15, 0.28, 0.47] : [0, 0.13]).forEach((a, i) => { const b = i === 3; hava(S, t + Math.max(0, a - 0.08), 0.09, 0.09, 900, 1900, { q: 2, ata: 0.06 }); tik(S, t + a, b ? 0.11 : 0.075, [1700, 1950, 2200, 1400][i]); govde(S, t + a, [A2, A2, 123.5, D2][i], b ? 0.42 : 0.16, b ? 0.24 : 0.12); ton(S, t + a + 0.004, [D4, E4, A4, D4][i], b ? 0.5 : 0.18, 0.03, { k: 1.2, m: 2.76 }); }); }],
    'acilis-tarama': [0.4, (S, t) => { hava(S, t, 1.15, 0.3, 420, 3200, { f3: 800, q: 5, ata: 0.4, orta: 0.6 }); ton(S, t, D4, 1.1, 0.045, { f2: A4, kay: 0.9, ata: 0.3, k: 0.6 }); for (let i = 0; i < 6; i++) ton(S, t + 0.12 + i * 0.14, [A4, D5, E5, A5, B5, E6][i], 0.13, 0.03, { k: 0.3 }); }],
    'acilis-hazir': [0.6, (S, t) => { govde(S, t, D2, 0.7, 0.15); hava(S, t, 0.8, 0.1, 500, 2600, { f3: 900, ata: 0.2, q: 0.8 }); [D4, A4, D5, E5, A5].forEach((f, i) => ton(S, t + i * 0.055, f, 1.5 - i * 0.08, [0.075, 0.07, 0.055, 0.05, 0.024][i], { k: 0.6, ata: 0.012 })); }],
    uyandi: [0.4, (S, t) => { ton(S, t, D5, 0.22, 0.1, { k: 0.7 }); ton(S, t + 0.075, A5, 0.42, 0.1, { k: 0.6 }); ton(S, t + 0.08, E6, 0.3, 0.02, { k: 0.2 }); }],
  };

  // ölçülmüş denge: en gür 50 ms'leri birbirine yaklaştırır (ustunde bilerek çok kısık)
  const DENGE = { ac: 1.9, kapa: 1.65, savur: 2.5, sec: 2, ustunde: 1.5, onay: 1.9, ret: 1.8, bildirim: 2.1, hata: 1.5, dinle: 2.1, 'dinle-bitti': 2, tut: 1.7, birak: 1.8, 'acilis-guc': 1.15, 'acilis-plaka': 1.5, 'acilis-tarama': 3, 'acilis-hazir': 1.75, uyandi: 2 };

  function cal(ad, { guc = 1, pan = 0, an } = {}) {
    const E = EF[ad]; if (!E) return false; const t = an ?? ctx.currentTime + 0.005;
    if (ad === 'ustunde') { if (t - sonUstunde < 0.07) return false; sonUstunde = t; }
    while (calan.length >= 8) { const s = calan.shift(); s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(0, t, 0.012); } // en eskisi yumuşakça çekilir
    const S = ses(t, pan, Math.max(0, Math.min(1, guc)) * (DENGE[ad] || 1), E[0]); S.ad = ad; calan.push(S); E[1](S, t, guc); return true;
  }
  return { cal, adlar: Object.keys(EF), sus() { const t = ctx.currentTime; for (const s of calan) s.g.gain.setTargetAtTime(0, t, 0.02); }, get sayi() { return calan.length; } };
}
