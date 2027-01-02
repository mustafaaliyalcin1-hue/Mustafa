// Efekt sesleri: hepsi WebAudio ile kodda üretilir, dosya yok. Tek aile: re–la–mi beşlileri, yumuşak FM cam tınısı + süzülmüş hava.
// efektKur(ctx, cikis) → { cal(ad, {guc:0..1, pan:-1..1}), sus(), adlar }. OfflineAudioContext ile de çalışır (ölçüm için).
import { zirhEfekt } from './ses/efekt-zirh.js'; // zırh, giriş, itki, enerji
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

  const calan = [], HAVUZ = 12;
  function ses(t, pan, guc, yanki) { // bir efektin kendi kanalı
    const g = ctx.createGain(), p = ctx.createStereoPanner(), y = ctx.createGain(); g.gain.value = guc; p.pan.value = Math.max(-0.8, Math.min(0.8, pan)); y.gain.value = yanki; g.connect(p); p.connect(giris); p.connect(y); y.connect(oda);
    return { g, p, y, t, guc, n: 0, k: [], bitir() { const i = calan.indexOf(this); if (i >= 0) calan.splice(i, 1); g.disconnect(); p.disconnect(); y.disconnect(); } };
  }
  const izle = (S, kaynak, bas, son) => { S.n++; S.k.push(kaynak); kaynak.onended = () => { kaynak.disconnect(); if (--S.n === 0) S.bitir(); }; kaynak.start(bas); kaynak.stop(son); };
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
    uyandi: [0.4, (S, t) => { ton(S, t, D5, 0.22, 0.1, { k: 0.7 }); ton(S, t + 0.075, A5, 0.42, 0.1, { k: 0.6 }); ton(S, t + 0.08, E6, 0.3, 0.02, { k: 0.2 }); }],
  };

  // ölçülmüş denge: en gür 50 ms'leri birbirine yaklaştırır (ustunde bilerek çok kısık)
  const DENGE = { ac: 1.9, kapa: 1.65, savur: 2.5, sec: 2, ustunde: 1.5, onay: 1.9, ret: 1.8, bildirim: 2.1, hata: 1.5, dinle: 2.1, 'dinle-bitti': 2, tut: 1.7, birak: 1.8, uyandi: 2 };
  const Z = zirhEfekt({ ctx, gt, izle, zarf, hava }); Object.assign(EF, Z.EF); Object.assign(DENGE, Z.DENGE);
  // en sık tekrar (sn) ve havuz dolunca ilk gidecekler
  const ARA = { ustunde: 0.07, 'zirh-servo': 0.08, 'zirh-ucus': 0.04, 'zirh-kilit': 0.03, 'hedef-ara': 0.1 }, son = {}, kacinci = {}, KUCUK = new Set(['ustunde', 'zirh-servo', 'zirh-ucus', 'hedef-ara']);

  const kes = (s, t, tau) => { const i = calan.indexOf(s); if (i >= 0) calan.splice(i, 1); s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(0, t, tau); for (const k of s.k) try { k.stop(t + tau * 8); } catch { } }; // yumuşakça çekilir, kaynakları da durur (işlemci boşalır)
  function cal(ad, { guc = 1, pan = 0, an } = {}) {
    const E = EF[ad]; if (!E) return false; const t = an ?? ctx.currentTime + 0.005; guc = Math.max(0, Math.min(1, guc));
    if (ARA[ad]) { if (t - (son[ad] ?? -9) < ARA[ad]) return false; son[ad] = t; }
    if (calan.length >= HAVUZ) kes(calan.find(s => KUCUK.has(s.ad)) || calan.find(s => !Z.YATAK.has(s.ad)) || calan[0], t, 0.012); // önce küçükler, en son yatak
    // yatak: bitiş sesiyle söner, tok sesin altında kısılıp geri gelir (ikisi de açık duyulur)
    for (const s of [...calan]) if (Z.YATAK.has(s.ad)) { if (Z.SONDUREN.has(ad) || Z.YATAK.has(ad)) kes(s, t, 0.3); else if (Z.BASTIRAN.has(ad)) { s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(s.guc * 0.4, t, 0.012); s.g.gain.setTargetAtTime(s.guc, t + 0.16, 0.22); } }
    const n = kacinci[ad] = (kacinci[ad] || 0) + 1, r = Z.rastYap(ad.length * 7919 + ad.charCodeAt(0) * 131 + n * 104729); r(); r(); // aynı ad her çağrıda hafif farklı
    const S = ses(t, pan, (E[2] ? E[2](guc) : guc) * (DENGE[ad] || 1), E[0]); S.ad = ad; calan.push(S); E[1](S, t, guc, r, n - 1); return true;
  }
  return { cal, adlar: Object.keys(EF), sus() { const t = ctx.currentTime; for (const s of [...calan]) kes(s, t, 0.02); }, get sayi() { return calan.length; } };
}
