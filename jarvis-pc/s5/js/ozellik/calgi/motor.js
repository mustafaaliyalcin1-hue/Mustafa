// Çalgı sesi: önceden üretilmiş tamponlar, J.ses'in AudioContext'i. Vuruş anında hemen başlar (bekletme yok).
// Yol: ses → süzgeç → kazanç → yön → ortak yol (+ küçük oda) → sınırlayıcı → J.ses çıkışı
const SR = 32000, ENCOK = 24, ARA = 3;
export function motorKur(J) {
  const ses = J.ses, c = ses?.baglam?.() || (motorKur.yedek ||= new AudioContext({ latencyHint: 'interactive' })), cikis = ses?.cikis || c.destination, temiz = [];
  const ana = c.createGain(), titre = c.createGain(), yon = c.createStereoPanner(), sinir = c.createDynamicsCompressor(), oda = c.createConvolver(), odaG = c.createGain(), kisik = c.createGain(); Object.assign(sinir, {}); sinir.threshold.value = -9; sinir.ratio.value = 16; sinir.knee.value = 6; sinir.attack.value = 0.002; sinir.release.value = 0.12;
  const ir = c.createBuffer(2, Math.round(c.sampleRate * 1.1), c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < d.length; i++) { const t = i / d.length; y += (Math.random() * 2 - 1 - y) * (0.55 - 0.42 * t); d[i] = y * Math.pow(1 - t, 3.4) * Math.min(1, i / (c.sampleRate * 0.006)); } } oda.buffer = ir; odaG.gain.value = 0.16;
  // sıkıştırıcı ilk milisaniyeleri kaçırır; en sonda yumuşak tavan: 0,55'e kadar doğrusal, hiçbir koşulda 0,85'i aşmaz
  const tavan = c.createWaveShaper(), eg = new Float32Array(4097), ic = c.createGain(); for (let i = 0; i < 4097; i++) { const x = (i / 4096 * 2 - 1) * 4, m = Math.abs(x); eg[i] = Math.sign(x) * (m < 0.55 ? m : 0.55 + 0.30 * Math.tanh((m - 0.55) / 0.30)); } tavan.curve = eg; ic.gain.value = 0.25; sinir.connect(ic).connect(tavan).connect(kisik); // giriş ±4'e kadar taşınır
  ana.connect(titre).connect(yon).connect(sinir); ana.connect(oda).connect(odaG).connect(sinir); kisik.connect(cikis); let duzey = 0.62; ana.gain.value = duzey;
  // org ve elektro piyanonun hafif titremesi
  const lfo = c.createOscillator(), lG = c.createGain(), lP = c.createGain(); lG.gain.value = lP.gain.value = 0; lfo.frequency.value = 5; lfo.connect(lG).connect(titre.gain); lfo.connect(lP).connect(yon.pan); lfo.start();
  temiz.push(J.bus.on('medya:kis', () => kisik.gain.setTargetAtTime(0.3, c.currentTime, 0.05)), J.bus.on('medya:ac', () => kisik.gain.setTargetAtTime(1, c.currentTime, 0.15))); // Jarvis konuşur ya da dinlerken

  const T = new Map(), istendi = new Set(), bekleyen = []; let isci = null, iscisiz = false, kapali = false;
  function koy({ t, n, L, R, dongu }) { if (kapali) return; const b = c.createBuffer(2, L.length, SR); b.copyToChannel(L, 0); b.copyToChannel(R, 1); T.set(t + ':' + n, { b, dongu, n }); for (let i = bekleyen.length - 1; i >= 0; i--) if (bekleyen[i].f()) bekleyen.splice(i, 1)[0].coz(true); }
  async function kendin(t, L) { const { uret } = await import('./tini.js'); for (const n of L) { if (kapali) return; koy({ t, n, ...uret(t, n, SR) }); await new Promise(r => setTimeout(r, 12)); } } // iş parçacığı açılmazsa
  function iste(t, L) { const Y = L.filter(n => !istendi.has(t + ':' + n)); if (!Y.length) return; Y.forEach(n => istendi.add(t + ':' + n)); if (iscisiz) return void kendin(t, Y);
    if (!isci) { try { isci = new Worker(new URL('./isci.js', import.meta.url), { type: 'module' }); isci.onmessage = e => koy(e.data); isci.onerror = () => { iscisiz = true; isci?.terminate(); isci = null; const D = [...istendi].filter(k => !T.has(k)); const G = {}; for (const k of D) { const [tt, n] = k.split(':'); (G[tt] ||= []).push(tt === 'davul' ? n : +n); } for (const tt in G) kendin(tt, G[tt]); }; } catch { iscisiz = true; return void kendin(t, Y); } }
    isci.postMessage({ t, L: Y, sr: SR }); }
  const kokler = taban => { const L = []; for (let n = taban + 1; n < taban + 25; n += ARA) L.push(n); return L.sort((a, b) => Math.abs(a - taban - 12) - Math.abs(b - taban - 12)); };
  function enYakin(t, n) { let e = null, u = 99; for (const [k, v] of T) if (k.startsWith(t + ':')) { const d = Math.abs(v.n - n); if (d < u) { u = d; e = v; } } return e; }

  const S = []; // çalan sesler, eskiden yeniye
  function sus(v, tau, t0 = c.currentTime) { if (v.bitti) return; v.bitti = true; try { const g = v.g.gain; g.cancelScheduledValues(t0); g.setTargetAtTime(0, t0, tau); v.k.stop(t0 + tau * 7 + 0.01); } catch {} }
  function cal(t, n, guc, { pan = 0, zaman = 0 } = {}) { // → ses ya da null
    const d = t === 'davul' ? T.get('davul:' + n) : enYakin(t, n); if (!d) return null; if (c.state !== 'running') ses?.uyandir?.();
    while (S.length >= ENCOK) { const e = S.find(x => x.bitti) || S[0]; S.splice(S.indexOf(e), 1); e.bitti = false; sus(e, 0.006); }
    const k = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(), b = Math.max(0, zaman), vur = t === 'davul'; k.buffer = d.b; k.loop = d.dongu; k.playbackRate.value = vur ? 0.985 + Math.random() * 0.03 : Math.pow(2, (n - d.n) / 12);
    f.type = 'lowpass'; f.Q.value = 0.3; f.frequency.value = t === 'org' ? 9000 : vur ? 2500 + 13000 * guc : Math.min(15000, 700 + 8800 * guc * guc + 440 * Math.pow(2, (n - 69) / 12) * 1.6); p.pan.value = pan; const s = t === 'org' ? 0.34 : vur ? 0.16 + 0.84 * guc : 0.13 + 0.75 * Math.pow(guc, 1.35);
    if (t === 'org') { g.gain.setValueAtTime(0, b || c.currentTime); g.gain.linearRampToValueAtTime(s, (b || c.currentTime) + 0.012); } else g.gain.value = s;
    k.connect(f).connect(g).connect(p).connect(ana); const v = { k, g, t, n, bitti: false }; k.onended = () => { k.disconnect(); f.disconnect(); g.disconnect(); p.disconnect(); const i = S.indexOf(v); if (i >= 0) S.splice(i, 1); }; if (b) k.start(b); else k.start(); S.push(v); return v;
  }
  return { c, cal, birak: (v, zaman) => v && sus(v, v.t === 'org' ? 0.035 : v.t === 'davul' ? 0.02 : 0.11, zaman || undefined), calan: () => S.length, ENCOK,
    hazirla(t, taban) { iste(t, t === 'davul' ? ['trampet', 'bas', 'hihat', 'tom1', 'tom2', 'zil'] : kokler(taban)); const say = () => { let n = 0; for (const k of T.keys()) if (k.startsWith(t + ':')) n++; return n; }, f = t === 'davul' ? () => say() >= 6 : () => !!enYakin(t, taban + 12) && Math.abs(enYakin(t, taban + 12).n - taban - 12) < 4; if (f()) return Promise.resolve(true); return new Promise(coz => { bekleyen.push({ f, coz }); setTimeout(() => coz(false), 6000); }); },
    buda(t, taban) { if (T.size <= 30) return; for (const [k, v] of T) if (k !== 'davul' && (!k.startsWith(t + ':') || Math.abs(v.n - taban - 12) > 27)) { T.delete(k); istendi.delete(k); } },
    titresim(t) { const z = c.currentTime; lG.gain.setTargetAtTime(t === 'org' ? 0.07 : 0, z, 0.1); lP.gain.setTargetAtTime(t === 'elektro' ? 0.34 : t === 'org' ? 0.10 : 0, z, 0.1); lfo.frequency.setTargetAtTime(t === 'org' ? 5.9 : 4.3, z, 0.1); },
    duzey(k) { duzey = Math.min(1.1, Math.max(0.12, duzey * k)); ana.gain.setTargetAtTime(duzey, c.currentTime, 0.04); return duzey; }, sayi: () => T.size,
    kapat() { kapali = true; for (const v of [...S]) sus(v, 0.05); isci?.terminate(); isci = null; temiz.forEach(f => f()); setTimeout(() => { try { lfo.stop(); } catch {} for (const n of [ana, titre, yon, sinir, ic, tavan, oda, odaG, kisik, lfo, lG, lP]) n.disconnect(); T.clear(); }, 500); } };
}
