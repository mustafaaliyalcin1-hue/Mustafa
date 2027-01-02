// Zırh, giriş ve enerji sesleri. Ağır, hassas makine: çarpma (tok) + işlenmiş metal gövde (kipler) + süzülmüş servo + basınç.
// Küçük hoparlör için derinlik 120–400 Hz ve harmoniklerde; altı yalnız kulaklığa armağan. ses-efekt.js kurar, tek başına kullanılmaz.
// Çarpma anları (çağrıdan sonra): zirh-kilit 0 · govde-kapan 0, 0.13, 0.34 (asıl) · kask-in 1.14 (oturma) · kask-kilit 0 · tam-guc 0.62 (patlama) · ucus-ac 0.05 · enerji-dol tepe 0.95 · enerji-at 0
const D3 = 146.83, E3 = 164.81, A3 = 220, B3 = 246.94, D4 = 293.66, E4 = 329.63, A4 = 440, D5 = 587.33, E5 = 659.26, D2 = 73.42, A2 = 110;
const MERDIVEN = [D3, E3, A3, B3, D4, E4, A4, D4 * 1.6818]; // sistem-ac: guc 0.5→1 basamak basamak yukarı

export function zirhEfekt({ ctx, gt, izle, zarf, hava }) {
  const rastYap = s => () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1; // -1..1, tohumlu
  // tamponlar açılışta bir kez hesaplanır; kendi düşük hızlarında (tarayıcı çevirir) → yarı iş
  const tampon = (sr, sn, yaz) => { const N = Math.round(sr * sn), b = ctx.createBuffer(1, N, sr), d = b.getChannelData(0); yaz(d, N); let tp = 0; for (let i = 0; i < N; i++) tp = Math.max(tp, Math.abs(d[i])); const son = Math.round(N * 0.3); for (let i = 0; i < N; i++) { const k = Math.min(1, (N - 1 - i) / son); d[i] *= k * k / tp; } return b; };

  // --- işlenmiş metal: çok kipli, çabuk sönen gövde. Çan değil: tizler 10–20 ms'de ölür, iki küçük sekme gövdeyi "oturtur".
  const ORAN = [1, 1.47, 2.09, 2.56, 3.39, 4.08, 5.13, 6.7, 8.27, 10.1];
  const metal = (taban, tau, sn, tiz, tohum, sr = 24000) => tampon(sr, sn, (d, N) => {
    const r = rastYap(tohum), k = new Float32Array(N);
    for (let i = 0; i < ORAN.length; i++) {
      const f = taban * ORAN[i] * (1 + 0.035 * r()), w = 2 * Math.PI * f / sr, T = tau / (1 + Math.pow(f / 1100, 1.25)), q = Math.exp(-1 / (T * sr)), c = 2 * q * Math.cos(w), q2 = q * q, a = (0.75 + 0.25 * r()) * Math.pow(i + 1, -tiz) * (r() < 0 ? -1 : 1), M = Math.min(N, Math.round(T * sr * 9));
      let y1 = 0, y2 = 0, x = a * Math.sin(w); for (let n = 0; n < M; n++) { const y = c * y1 - q2 * y2 + x; x = 0; y2 = y1; y1 = y; k[n] += y; }
    }
    const s1 = Math.round(sr * (0.010 + 0.003 * r())), s2 = Math.round(sr * (0.024 + 0.005 * r())), qa = Math.exp(-1 / (0.0005 * sr)), qs = Math.exp(-1 / (0.0035 * sr)); let s = 0, a = 1, g = 1.1;
    for (let n = 0; n < N; n++) { s += (r() - s) * 0.5; g *= qs; d[n] = (k[n] + (n >= s1 ? 0.42 * k[n - s1] : 0) + (n >= s2 ? 0.2 * k[n - s2] : 0) + s * g) * (1 - a); a *= qa; }
  });
  // --- tok: kütle çarpması. Davul gibi ötmesin: perdesi 25 ms'de oturur, üç uyumsuz kısmi + koyu gürültü gövdesi, çabuk söner; doyurulmuş
  // (harmonikleri küçük hoparlörde derinlik duyurur), altında kulaklık için bir sekizli.
  const tok = (dip, sn, tau, doy, tohum, sr = 16000) => tampon(sr, sn, (d, N) => {
    const r = rastYap(tohum), al = 1 - Math.exp(-2 * Math.PI * 520 / sr), yu = 1 - Math.exp(-2 * Math.PI * 110 / sr), qz = Math.exp(-1 / (tau * sr)), qa = Math.exp(-1 / (0.001 * sr)), qk = Math.exp(-1 / (0.018 * sr)), qg = Math.exp(-1 / (tau * 0.7 * sr));
    let p = 0, z = 1, a = 1, k = 1, g = 1, n1 = 0, n2 = 0, n3 = 0;
    for (let n = 0; n < N; n++) { z *= qz; k *= qk; g *= qg; p += 2 * Math.PI * dip * (1 + 1.9 * k) / sr; n1 += (r() - n1) * al; n2 += (n1 - n2) * al; n3 += (n2 - n3) * yu;
      d[n] = (Math.tanh(doy * (z * 0.8 * Math.sin(p) + z * z * (0.45 * Math.sin(p * 1.58 + 0.4) + 0.3 * Math.sin(p * 2.31 + 1)) + g * 3.4 * (n2 - n3))) + 0.35 * z * Math.sin(p / 2)) * (1 - a); a *= qa; }
  });
  const MET = [metal(395, 0.085, 0.45, 0.5, 11), metal(352, 0.095, 0.45, 0.55, 29), metal(441, 0.075, 0.45, 0.45, 53)], AGIR = metal(208, 0.17, 0.9, 0.5, 83), TOK = tok(138, 0.32, 0.045, 1.6, 17), DEV = tok(122, 0.62, 0.085, 1.9, 41);

  // --- dalga biçimleri: tek salıngaçla dolu tını
  const dalga = h => { const g = new Float32Array(h.length + 1); h.forEach((x, i) => { g[i + 1] = x; }); return ctx.createPeriodicWave(new Float32Array(h.length + 1), g); };
  const DISLI = dalga([0.35, 0.2, 0.9, 0.15, 0.3, 0.1, 0.5, 0.05, 0.12, 0.05, 0.22]), SICAK = dalga([1, 0.5, 0.3, 0.16, 0.12, 0.05, 0.05, 0.02]);

  function vur(S, t, b, tepe, hiz = 1, kes = 0, yer) { // tampon → (süzgeç) → (yer) → kanal
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = hiz; g.gain.value = tepe; let u = s;
    if (kes) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.5; f.frequency.value = kes; u = s.connect(f); }
    u.connect(g); if (yer) { const p = ctx.createStereoPanner(); p.pan.value = yer; g.connect(p).connect(S.g); } else g.connect(S.g);
    izle(S, s, t, t + b.duration / hiz + 0.01);
  }
  // küçük hassas motor: dişli dalgası, kayan perde, kayan dar süzgeç; yumuşak kalkar, çabuk durur
  function servo(S, t, sure, tepe, f1, f2, f3, { oran = 5, q = 1.6, titre = 0 } = {}) {
    const o = ctx.createOscillator(), s = ctx.createBiquadFilter(), g = ctx.createGain(); o.setPeriodicWave(DISLI); s.type = 'bandpass'; s.Q.value = q;
    for (const [p, k] of [[o.frequency, 1], [s.frequency, oran]]) { p.setValueAtTime(f1 * k, t); p.exponentialRampToValueAtTime(f2 * k, t + sure * 0.45); p.exponentialRampToValueAtTime(f3 * k, t + sure); }
    const a = Math.min(0.05, sure * 0.25), c = Math.min(0.09, sure * 0.35); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(tepe, t + a); g.gain.setValueAtTime(tepe, t + sure - c); g.gain.linearRampToValueAtTime(0, t + sure);
    if (titre) { const l = ctx.createOscillator(), h = ctx.createGain(); l.frequency.value = titre; h.gain.value = f2 * 0.018; l.connect(h).connect(o.frequency); izle(S, l, t, t + sure + 0.02); }
    o.connect(s).connect(g).connect(S.g); izle(S, o, t, t + sure + 0.02);
  }
  // sıcak ses: tek salıngaç, FM yok (2 düğüm)
  function ses(S, t, f, sure, tepe, { f2, kay = sure * 0.5, ata = 0.02, tut = 0, det = 0, hedef = S.g, w = SICAK } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.setPeriodicWave(w); o.detune.value = det; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + kay);
    zarf(g.gain, t, ata, sure, tepe, tut); o.connect(g).connect(hedef); izle(S, o, t, t + sure + 0.02);
  }
  // testere demeti → açılan süzgeç: yükseliş ve yatak. noktalar: [[an, kesim, düzey], …]
  function demet(S, t, notalar, L, noktalar, { q = 1.6, bas = 0.5, var_ = L * 0.5, hedef = S.g } = {}) {
    const s = ctx.createBiquadFilter(), g = ctx.createGain(); s.type = 'lowpass'; s.Q.value = q; s.frequency.setValueAtTime(noktalar[0][1], t); g.gain.setValueAtTime(0.00001, t);
    for (const [a, k, d] of noktalar.slice(1)) { s.frequency.exponentialRampToValueAtTime(k, t + a); g.gain.exponentialRampToValueAtTime(Math.max(d, 0.0001), t + a); } g.gain.linearRampToValueAtTime(0, t + L + 0.02); s.connect(g).connect(hedef);
    for (const [f, d] of notalar) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.detune.value = d; o.frequency.setValueAtTime(f * bas, t); o.frequency.exponentialRampToValueAtTime(f, t + var_); o.connect(s); izle(S, o, t, t + L + 0.03); }
  }
  const basinc = (S, t, sure, tepe, f1 = 3600, f2 = 700) => hava(S, t, sure, tepe, f1, f2, { q: 0.55, ata: 0.018 }); // valf: hızlı açılır, koyulaşarak biter

  // ad: [yankı payı, çizim(S, t, guc, r, n), guc→kazanç]. r(): bu çağrıya özel tohumlu -1..1, n: kaçıncı çağrı
  const agirca = g => 0.45 + 0.55 * g;
  const EF = {
    'zirh-ucus': [0.22, (S, t, guc, r) => { const v = 1 + 0.16 * r(), L = 0.5 + 0.05 * r(); hava(S, t, L, 0.3, 260 * v, 1500 * v, { f3: 520 * v, q: 1.2, ata: L * 0.68, orta: 0.72 }); hava(S, t, L, 0.3, 170 * v, 430 * v, { f3: 240, q: 1.8, ata: L * 0.66, orta: 0.72 }); servo(S, t + 0.04, L - 0.08, 0.05, 150 * v, 235 * v, 190 * v, { oran: 4 }); }],
    'zirh-kilit': [0.2, (S, t, guc, r, n) => { const v = 1 + 0.1 * r(), a = 0.075 + 0.02 * r(), b = 0.19 + 0.05 * r();
      vur(S, t, TOK, 0.34 * (0.5 + 0.5 * guc), 1.04 + 0.1 * r()); vur(S, t, MET[n % 3], 0.3, v, 2600 + 1500 * guc + 500 * r()); vur(S, t + a, MET[(n + 1) % 3], 0.13, v * 1.32, 3400 + 600 * r());
      servo(S, t + 0.05, b, 0.055, 225 * v, 262 * v, 205 * v, { oran: 3.4 }); hava(S, t + a, 0.14, 0.07, 2600 * v, 900, { q: 0.7, ata: 0.012 }); }, agirca],
    'zirh-servo': [0.06, (S, t, guc, r) => { const v = (1 + 0.1 * r()) * (0.9 + 0.2 * guc), L = 0.17 + 0.035 * r(); servo(S, t, L, 0.075, 205 * v, (r() > 0 ? 238 : 226) * v, 196 * v, { oran: 3.2 }); hava(S, t, L, 0.05, 620 * v, 900 * v, { q: 1.5, ata: L * 0.4 }); }],
    // iki yan plaka (sol, sağ), sonra ortadan ağır kilit ve boşalan hava
    'govde-kapan': [0.3, (S, t, guc, r) => { const v = 1 + 0.04 * r(); servo(S, t, 0.36, 0.05, 120, 175 * v, 130, { oran: 4, titre: 31 }); vur(S, t, MET[1], 0.2, 0.84 * v, 2600, -0.45); vur(S, t + 0.13, MET[0], 0.22, 0.8 * v, 2600, 0.45);
      vur(S, t + 0.34, DEV, 0.3, 1.08 * v); vur(S, t + 0.34, AGIR, 0.2, v, 3600); basinc(S, t + 0.43, 0.6, 0.15, 2200, 420); }, agirca],
    // kask iner: dişli motor, başın çevresinde kapanan hava (süzgeç koyulaşır), sonda yumuşak oturma
    'kask-in': [0.25, (S, t, guc, r) => { const v = 1 + 0.03 * r(); servo(S, t, 1.16, 0.11, 118 * v, 176 * v, 138 * v, { oran: 3.4, q: 1, titre: 23 }); hava(S, t, 1.2, 0.5, 1500, 620, { f3: 210, q: 0.8, ata: 0.75, orta: 0.6 }); ses(S, t + 0.1, 104, 1.1, 0.06, { f2: D3, kay: 0.95, ata: 0.7 }); vur(S, t + 1.14, TOK, 0.2, 1.1); vur(S, t + 1.14, MET[1], 0.1, 0.9, 2000); }, agirca],
    // yüz kapanır: dev kenet, iki yan mandal, basınç eşitlenir, kapalı hacmin kısa uğultusu
    'kask-kilit': [0.34, (S, t, guc, r) => { const v = 1 + 0.03 * r(); vur(S, t, DEV, 0.33, v); vur(S, t, AGIR, 0.25, 0.94 * v, 4200); vur(S, t + 0.1, MET[0], 0.14, 1.12 * v, 3200, -0.5); vur(S, t + 0.17, MET[2], 0.14, 1.06 * v, 3200, 0.5);
      basinc(S, t + 0.2, 0.95, 0.26, 3000, 380); ses(S, t + 0.03, D3, 1.2, 0.05, { f2: 138, kay: 1, ata: 0.12 }); }, agirca],
    // tek sistem: röle + basamaklı sıcak nota; süzgeci açılarak gelir, "bip" değil
    'sistem-ac': [0.34, (S, t, guc, r, n) => { const k = Math.max(0, Math.min(1, (guc - 0.5) * 2)), f = MERDIVEN[Math.round(k * 7)], v = 1 + 0.06 * r(); vur(S, t, MET[n % 3], 0.1, 1.2 * v, 2800); vur(S, t, TOK, 0.15, 1.25 + 0.2 * k);
      demet(S, t, [[f, -5], [f * 1.5, 4]], 0.62, [[0, f * 0.9, 0], [0.11, f * 5, 0.11], [0.62, f * 1.1, 0.0002]], { q: 0.9, bas: 0.94, var_: 0.09 }); hava(S, t, 0.24, 0.045, 500 + 500 * k, 1500 + 900 * k, { q: 1, ata: 0.1 }); }, g => 0.82 + 0.18 * g],
    // hepsi açıldı: derin yükseliş → 0.62'de patlama → açık beşli akor
    'tam-guc': [0.55, (S, t) => { const P = 0.62; demet(S, t, [[D2, -6], [D2 * 2, 5], [A2, 0]], 2.3, [[0, 110, 0], [P, 2600, 0.15], [P + 0.4, 800, 0.035], [2.3, 160, 0.0002]], { q: 1.2, bas: 0.5, var_: P }); hava(S, t, P + 0.25, 0.2, 240, 2400, { f3: 700, q: 0.8, ata: P - 0.02, orta: 0.72 });
      vur(S, t + P, DEV, 0.24, 0.95); vur(S, t + P, AGIR, 0.14, 0.72, 2400); [[D3, 0.1], [A3, 0.11], [E4, 0.085], [A4, 0.055]].forEach(([f, g], i) => ses(S, t + P + i * 0.03, f, 2.1 - i * 0.1, g, { ata: 0.05, tut: 0.45, det: i * 3 - 4 })); }, agirca],
    // arayan diyafram: hızlanan küçük tırnaklar + dar hava; kilit: tırnaklar oturur, iki sıcak nota
    'hedef-ara': [0.14, (S, t, guc, r) => { const v = 1 + 0.08 * r(); [0, 0.13, 0.23, 0.31].forEach((a, i) => vur(S, t + a, MET[i % 3], 0.1 + 0.02 * i, (1.5 + 0.09 * i) * v)); hava(S, t, 0.4, 0.16, 480 * v, 1250 * v, { q: 2.4, ata: 0.26 }); servo(S, t, 0.36, 0.05, 190 * v, 260 * v, 300 * v, { oran: 4 }); }],
    'hedef-kilit': [0.24, (S, t, guc, r) => { const v = 1 + 0.03 * r(); vur(S, t, MET[2], 0.12, 1.4 * v); vur(S, t + 0.07, TOK, 0.26, 1.2 * v); vur(S, t + 0.07, MET[0], 0.2, 1.1 * v, 4200); ses(S, t + 0.075, D4, 0.42, 0.11, { ata: 0.008 }); ses(S, t + 0.085, A4, 0.36, 0.06, { ata: 0.01 }); }],
    // itki: tutuşma tokluğu, açılan kükreme, oturan uğultu · kapanış: motor iner, son mandal
    'ucus-ac': [0.34, (S, t, guc, r) => { const v = 1 + 0.04 * r(); vur(S, t + 0.05, DEV, 0.36, 0.95 * v); hava(S, t, 1.6, 0.42, 190, 1100 * v, { f3: 420, q: 0.6, ata: 0.34, orta: 0.3 }); hava(S, t, 1.5, 0.4, 150, 330, { f3: 210, q: 1.4, ata: 0.3, orta: 0.35 }); demet(S, t, [[A2, -7], [D3, 6]], 1.5, [[0, 130, 0], [0.38, 1100, 0.07], [1.5, 260, 0.0003]], { bas: 0.55, var_: 0.5 }); }, agirca],
    'ucus-kapa': [0.3, (S, t, guc, r) => { const v = 1 + 0.04 * r(); hava(S, t, 1.0, 0.4, 950 * v, 190, { q: 0.7, ata: 0.05 }); servo(S, t, 0.95, 0.085, 262 * v, 190 * v, 92, { oran: 3.2, q: 1 }); ses(S, t, D3 * 1.5, 0.95, 0.06, { f2: D2 * 1.5, kay: 0.85, ata: 0.04 }); basinc(S, t + 0.55, 0.4, 0.06, 2400, 700); vur(S, t + 0.9, TOK, 0.26, v); vur(S, t + 0.9, MET[1], 0.14, v, 2600); }, agirca],
    // doluş: harmonik yığın kapanan aralıkla yükselir, çarpıntısı hızlanır; atış: hava patlaması + kütle (ıslık yok)
    'enerji-dol': [0.25, (S, t, guc, r) => { const v = 1 + 0.02 * r(), L = 1, l = ctx.createOscillator(), h = ctx.createGain(), m = ctx.createGain(); m.gain.value = 0.8; h.gain.value = 0.2; l.frequency.setValueAtTime(6, t); l.frequency.exponentialRampToValueAtTime(34, t + L); l.connect(h).connect(m.gain); izle(S, l, t, t + L + 0.1); m.connect(S.g);
      demet(S, t, [[A3 * v, -6], [A3 * 1.5 * v, 5], [D3 * 1.5 * v, 0]], L + 0.06, [[0, 150, 0], [0.5, 800, 0.05], [L - 0.05, 3200, 0.13], [L + 0.06, 1200, 0.0004]], { q: 2, bas: 0.5, var_: L, hedef: m }); hava(S, t, L + 0.05, 0.2, 300, 2300, { q: 1.1, ata: L - 0.06 }); }, agirca],
    'enerji-at': [0.42, (S, t, guc, r) => { const v = 1 + 0.05 * r(); vur(S, t, DEV, 0.36, 1.12 * v); hava(S, t, 0.55, 0.55, 2600 * v, 260, { q: 0.55, ata: 0.006 }); hava(S, t + 0.03, 0.9, 0.34, 700, 190, { q: 0.9, ata: 0.05 }); vur(S, t, AGIR, 0.16, 1.5 * v, 3000); ses(S, t, D4, 0.5, 0.07, { f2: D3, kay: 0.3, ata: 0.006 }); }, agirca],

    // ---- giriş sesleri (eski adlar). acilis-guc YATAKTIR: 7 sn sürer, tok sesler altında kısılır, tam-guc / acilis-hazir gelince söner.
    'acilis-guc': [0.35, (S, t) => { const L = 7; vur(S, t, TOK, 0.42, 0.95); vur(S, t, MET[1], 0.18, 0.8, 1800); vur(S, t + 0.42, TOK, 0.32, 1.06); demet(S, t + 0.1, [[D2, -6], [D2, 6], [A2, 3], [D3, -2]], L, [[0, 80, 0], [1.1, 300, 0.05], [3.4, 980, 0.13], [5, 620, 0.1], [L, 170, 0.0002]], { q: 1.9, bas: 0.5, var_: 2.6 }); hava(S, t + 0.4, 5.6, 0.12, 170, 1300, { f3: 260, ata: 2.9, orta: 0.55, q: 0.7 }); ses(S, t + 2.5, A3, 3.2, 0.03, { ata: 0.9 }); ses(S, t + 2.9, E4, 2.8, 0.016, { ata: 0.9 }); }],
    // sırayla kapanan kilitler, sonuncusu ağır; kısık çağrıda (guc ≤ 0.9) iki küçük kilit
    'acilis-plaka': [0.28, (S, t, guc, r, n) => { const v = 1 + 0.05 * r(); if (guc > 0.9) { [0, 0.17, 0.31].forEach((a, i) => vur(S, t + a + 0.012 * r(), MET[(n + i) % 3], 0.2, (0.95 + 0.07 * i) * v, 3200, [-0.4, 0.4, -0.15][i])); vur(S, t, TOK, 0.2, 1.1); servo(S, t + 0.05, 0.42, 0.045, 190, 250 * v, 170, { oran: 4 }); vur(S, t + 0.52, DEV, 0.28, 1.06 * v); vur(S, t + 0.52, AGIR, 0.18, 1.05 * v, 3600); }
      else { vur(S, t, TOK, 0.24, 1.12 * v); vur(S, t, MET[n % 3], 0.24, v, 3000); vur(S, t + 0.14 + 0.02 * r(), MET[(n + 2) % 3], 0.18, 1.12 * v, 3200); servo(S, t + 0.03, 0.26, 0.05, 210 * v, 270 * v, 190, { oran: 4 }); } }],
    'acilis-tarama': [0.38, (S, t) => { hava(S, t, 1.9, 0.26, 320, 1900, { f3: 520, q: 2.6, ata: 0.8, orta: 0.6 }); ses(S, t, D3, 1.85, 0.07, { f2: A3, kay: 1.4, ata: 0.6 }); ses(S, t, D3 * 1.5, 1.85, 0.035, { f2: E4, kay: 1.4, ata: 0.7 }); for (let i = 0; i < 5; i++) vur(S, t + 0.18 + i * 0.27, MET[i % 3], 0.045 + 0.008 * i, 1.35 + 0.08 * i); }],
    'acilis-hazir': [0.55, (S, t) => { vur(S, t, TOK, 0.24, 0.95); vur(S, t, AGIR, 0.08, 1.1, 2200); hava(S, t, 1.1, 0.09, 420, 2000, { f3: 700, ata: 0.25, q: 0.8 }); [[D3, 0.1], [A3, 0.09], [D4, 0.06], [E4, 0.05], [A4, 0.032], [E5, 0.01]].forEach(([f, g], i) => ses(S, t + i * 0.06, f, 2.5 - i * 0.12, g, { ata: 0.03, det: i % 2 ? 3 : -3 })); }],
  };
  const DENGE = { 'acilis-tarama': 1.9, 'hedef-ara': 1.5, 'enerji-dol': 1.6, 'zirh-ucus': 1.25, 'sistem-ac': 1.5, 'acilis-guc': 0.62, 'tam-guc': 1.25, 'acilis-hazir': 1.15 };
  return { EF, DENGE, rastYap, YATAK: new Set(['acilis-guc']), BASTIRAN: new Set(['govde-kapan', 'kask-kilit', 'zirh-kilit', 'acilis-plaka', 'enerji-at', 'ucus-ac']), SONDUREN: new Set(['tam-guc', 'acilis-hazir']) };
}
