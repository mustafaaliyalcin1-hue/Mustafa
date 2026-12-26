// VİZÖR · bütün sesler kodla üretilir (dosya yok).
import { kayit } from './veri.js?2';
let c = null, ana, gurultu;
export function sesAc() {
  if (c) { if (c.state !== 'running') c.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; c = new A(); ana = c.createDynamicsCompressor(); const g = c.createGain(); g.gain.value = .9; ana.connect(g).connect(c.destination);
  gurultu = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = gurultu.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
const var_ = () => c && kayit.ses && c.state === 'running';
function hisir(t, sure, guc, f1, f2, tip = 'lowpass', q = .7) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = gurultu; s.loop = true; f.type = tip; f.Q.value = q; f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(f2, t + sure); g.gain.setValueAtTime(guc, t); g.gain.exponentialRampToValueAtTime(.0008, t + sure); s.connect(f).connect(g).connect(ana); s.start(t, Math.random() * .5); s.stop(t + sure); }
function ton(t, sure, guc, a, b, tip = 'sine') { const o = c.createOscillator(), g = c.createGain(); o.type = tip; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + sure); g.gain.setValueAtTime(guc, t); g.gain.exponentialRampToValueAtTime(.0008, t + sure); o.connect(g).connect(ana); o.start(t); o.stop(t + sure); }
//            çatlak sn, güç, üst Hz, gövde Hz, gövde sn, kuyruk sn
const ATES = [[.09, .7, 6500, 170, .12, .22], [.06, .5, 7500, 210, .08, .12], [.2, 1, 4200, 95, .24, .5], [.1, .8, 5600, 135, .14, .3], [.12, .9, 5200, 120, .18, .45], [.18, 1.1, 6800, 80, .32, 1.1], [.1, .85, 4600, 110, .15, .3]];
export function ates(w, uzak = 0, sessiz = false) {
  if (!var_()) return; const [a, g, f, b, bs, k] = ATES[w] || ATES[0], t = c.currentTime, v = uzak ? Math.max(.03, .5 / (1 + uzak / 12)) : sessiz ? .22 : .8, F = uzak ? Math.max(500, f / (1 + uzak / 25)) : sessiz ? 1800 : f;
  hisir(t, a, g * v, F, F * .25); ton(t, bs, g * v * .9, b, b * .35); if (!sessiz) hisir(t + .02, k, g * v * .22, F * .35, 180);
}
export const bos = () => { if (var_()) hisir(c.currentTime, .025, .25, 3500, 2500, 'bandpass', 4); };
export const doldur = (sn) => { if (!var_()) return; const t = c.currentTime; for (const [o, f] of [[.05, 1400], [.12, 900], [sn - .22, 1100], [sn - .08, 1900]]) { hisir(t + o, .05, .4, f * 2, f, 'bandpass', 3); ton(t + o, .03, .12, f, f * .6, 'square'); } };
export const isabet = kafa => { if (!var_()) return; const t = c.currentTime; ton(t, .06, .35, kafa ? 2100 : 1250, kafa ? 1900 : 1100, 'triangle'); if (kafa) ton(t + .07, .09, .35, 2800, 2600, 'triangle'); };
export const oldurdu = () => { if (!var_()) return; const t = c.currentTime;[660, 880, 1320].forEach((f, i) => ton(t + i * .07, .14, .3, f, f, 'triangle')); };
export const yara = () => { if (!var_()) return; const t = c.currentTime; ton(t, .16, .7, 150, 60); hisir(t, .1, .35, 900, 200); };
export const olum = () => { if (!var_()) return; const t = c.currentTime; ton(t, .7, .5, 300, 60, 'sawtooth'); hisir(t, .5, .3, 700, 90); };
export const bip = (f = 880, s = .12) => { if (var_()) ton(c.currentTime, s, .3, f, f, 'triangle'); };
export const bitis = iyi => { if (!var_()) return; const t = c.currentTime; (iyi ? [523, 659, 784, 1047] : [392, 330, 262]).forEach((f, i) => ton(t + i * .13, .35, .32, f, f, 'triangle')); };
export const titre = d => { try { navigator.vibrate?.(d); } catch { /* desteklenmiyor */ } };
