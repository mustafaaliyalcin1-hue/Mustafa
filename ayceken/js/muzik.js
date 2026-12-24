// AYÇEKEN · üretken müzik. Tek ana tema ("Dolun ezgisi", 11 nota) her bölgede başka makam, çalgı ve tartımla çalınır.
// Sıralayıcı ileri zamanlıdır: planla(şimdi, ufuk) çağrıldıkça ölçü ölçü nota yazar. ses.js kullanır; OfflineAudioContext'te de çalışır.
import { CALGI } from './ses-sentez.js';
const MAKAM = { hicaz: [0, 1, 4, 5, 7, 8, 10], ussak: [0, 2, 3, 5, 7, 8, 10], dor: [0, 2, 3, 5, 7, 9, 10], mikso: [0, 2, 4, 5, 7, 9, 10], major: [0, 2, 4, 5, 7, 9, 11], nikriz: [0, 2, 3, 6, 7, 9, 10] };
// [vuruş, süre, derece] · her ölçü 3 vuruş (7/8'de vuruşlar 3+2+2 ya da 2+2+3 sekizliktir)
const A = [[[0, 1, 0], [1, 2, 4]], [[0, 1, 5], [1, .5, 4], [1.5, .5, 3], [2, 1, 4]], [[0, 2, 2], [2, 1, 3]], [[0, 1.5, 1], [1.5, .5, 2], [2, 1, 0]]];
const A2 = [A[0], A[1], A[2], [[0, 1, 1], [1, 2, 0]]];
const B = [[[0, 1, 4], [1, 2, 7]], [[0, 1, 6], [1, .5, 5], [1.5, .5, 4], [2, 1, 5]], [[0, 2, 4], [2, 1, 3]], [[0, 1, 2], [1, 1, 1], [2, 1, 0]]];
const C = [[[0, 1, 7], [1, 2, 9]], [[0, 1, 8], [1, .5, 7], [1.5, .5, 6], [2, 1, 7]], [[0, 1, 5], [1, 1, 6], [2, 1, 7]], [[0, 3, 4]]];
const AK_A = [0, 3, 0, 3], AK_A2 = [0, 3, 0, 0], AK_B = [0, 3, 6, 0], AK_C = [0, 4, 3, 4];
const ISLAK = { ut: .22, kanun: .3, cam: .5, kristal: .65, bas: .05, akordeon: .25, yay: .35, koro: .6, nefes: .55, campad: .5, boru: .45, dum: .18, tek: .25, davul: .3, tuzcu: .15, tahta: .45, zincir: .5 };
const PAN = { ut: -.22, kanun: .25, cam: .1, kristal: -.1, tek: .15, tuzcu: .4, tahta: -.4, zincir: .3, nefes: .08 };
const ATAK = { akordeon: .12, yay: .22, koro: .4, nefes: .07, campad: .7, boru: .09 }, BIRAK = { akordeon: .14, yay: .3, koro: .5, nefes: .13, campad: .9, boru: .2 };
// ruh → {vurus: sn, olcu(o, n)}  seviye: ölçülerek dengelendi. calgi: gereken örnekler
export const RUH = {
  menu: { v: 60 / 66, seviye: 2, calgi: ['cam', 'ut', 'campad', 'bas', 'kanun'], olcu(o, n) {
    const f = n % 24, b = f % 4, bol = f >> 2; o.mak = bol === 3 || bol === 4 ? 'ussak' : 'hicaz'; const ak = (bol === 2 || bol === 4 ? AK_B : bol === 3 ? AK_A2 : AK_A)[b];
    o.akor('campad', ak, 57, { g: .3, kat: 'dolgun', sure: 3 }); o.bas(ak, { g: .3, sure: 3 }); o.arpej('ut', ak, [0, .5, 1, 1.5, 2, 2.5], [0, 2, 3, 4, 3, 2], 50, bol === 0 ? .34 : .24);
    if (bol === 1) o.ezgi('cam', A, b, { ok: 12, g: .52, ek: .35 }); if (bol === 2) o.ezgi('cam', B, b, { ok: 12, g: .5, ek: .35 }); if (bol === 3) o.ezgi('kanun', A2, b, { g: .36, ek: .3 }); if (bol === 4) { o.ezgi('cam', B, b, { ok: 12, g: .46, ek: .4 }); o.ezgi('ut', B, b, { g: .26 }); } if (bol === 5) { o.ezgi('cam', A2, b, { ok: 12, g: .42, ek: .4 }); }
  } },
  hub: { v: 60 / 92, seviye: 1.55, calgi: ['akordeon', 'ut', 'kanun', 'bas', 'cam', 'tahta'], olcu(o, n) {
    const f = n % 32, b = f % 4, bol = f >> 2; o.mak = bol === 3 || bol === 6 ? 'hicaz' : 'mikso'; const ak = o.mak === 'mikso' ? (bol === 0 || bol === 5 || bol === 7 ? [0, 3, 6, 0] : [0, 3, 0, 6])[b] : AK_B[b];
    o.akor('akordeon', ak, 57, { g: .36, kat: 'dolgun', sure: 2.8 }); o.nota('bas', o.der(ak, -24), 0, 1.2, .42); if (o.r() > .3) o.nota('bas', o.der(ak + 4, -24), 2, .8, .22);
    for (const v of [1, 2]) o.ak(ak, 55).forEach((m, i) => o.nota('ut', m, v + i * .018, .6, .2 - i * .02, 'temel')); if (b === 3) o.nota('tahta', 60, 2.5, 0, .1, 'ince'); o.nota('tahta', 60, 1, 0, .08, 'ince');
    if (bol === 1 || bol === 2) o.ezgi('ut', bol === 1 ? A : A2, b, { ok: 12, g: .46, sus: 1 }); if (bol === 3) o.ezgi('kanun', B, b, { ok: 0, g: .42, sus: 1 }); if (bol === 4) o.ezgi('akordeon', A2, b, { ok: 12, g: .42 }); if (bol === 5) { o.ezgi('kanun', C, b, { ok: 0, g: .4, sus: 1 }); o.ezgi('cam', C, b, { ok: 12, g: .18 }); } if (bol === 6) o.ezgi('akordeon', B, b, { ok: 12, g: .4 });
  } },
  tuzla: { v: 60 / 60, seviye: 2.6, calgi: ['kristal', 'campad', 'bas', 'tuzcu', 'cam', 'yay'], canliAkor: 'akordeon', olcu(o, n) {
    const f = n % 24, b = f % 4, bol = f >> 2; o.mak = o.canli ? 'mikso' : 'ussak'; const ak = (bol & 1 ? [0, 5, 3, 0] : [0, 3, 5, 6])[b];
    o.akor('campad', ak, 62, { g: .34, kat: 'dolgun', sure: 3 }); o.bas(ak, { g: .26, sure: 3 }); const L = o.ak(ak, 74);
    for (let i = 0; i < 6; i++) if (o.r() < .5) o.nota('kristal', L[(o.r() * 3) | 0] + (o.r() < .3 ? 12 : 0), i * .5, 2, .12 + o.r() * .1, 'ince', { ek: .3 });
    if (bol === 1 || bol === 4) o.ezgi('kristal', A2, b, { ok: 12, g: .42, ek: .35 }); if (bol === 2 && b < 2) o.ezgi('kristal', A, 0, { ok: b ? 0 : 12, g: .34, ek: .4 }); if (bol === 5) o.ezgi('kristal', B, b, { ok: 0, g: .4, ek: .35 }); if (bol === 3) o.ezgi('yay', A2, b, { ok: 0, g: .26 });
    [0, .5, 1, 1.5, 2, 2.5].forEach(v => o.nota('tuzcu', 60, v, 0, v % 1 ? .035 : .07, 'ince'));
  } },
  carsi: { e: .2, bolum: [3, 2, 2], seviye: 1.45, calgi: ['kanun', 'dum', 'tek', 'yay', 'bas', 'nefes', 'campad'], canliAkor: 'akordeon', olcu(o, n) {
    const f = n % 40, b = f % 4, bol = f >> 2; o.mak = bol === 5 || bol === 6 ? 'ussak' : 'hicaz'; const ak = [AK_A, AK_A, AK_A2, AK_B, AK_A2, AK_A, AK_B, AK_A, AK_B, AK_A2][bol][b];
    o.akor('yay', ak, 50, { g: .2, kat: 'dolgun', sure: 3 }); o.nota('bas', o.der(ak, -24), 0, 1, .26); o.nota('bas', o.der(ak, -24), 2, .5, .15); if (b === 3) o.nota('bas', o.der(ak + 4, -24), 2.5, .4, .24);
    o.nota('dum', 60, 0, 0, .36); o.nota('tek', 60, 1, 0, .2); o.nota('dum', 60, 2, 0, .2); o.nota('tek', 60, 2.5, 0, .16); if (o.r() < .5) o.nota('tek', 63, .667, 0, .07); if (b === 3) { o.nota('tek', 62, 1.5, 0, .14); o.nota('tek', 64, 2.75, 0, .1); }
    const E = { 1: A, 2: A2, 3: B, 4: A2, 6: B, 8: B, 9: A2 }[bol]; if (E) o.ezgi('kanun', E, b, { ok: bol === 4 || bol === 9 ? 12 : 0, g: .44, carp: 1, titre: 1, ek: .3 }); if (bol === 5 || bol === 6) o.ezgi('nefes', bol === 5 ? A2 : B, b, { ok: 0, g: .3 });
    if (bol === 0 || bol === 7) for (let i = 0; i < 7; i++) if (i === 0 || o.r() < .6) o.nota('kanun', o.ak(ak, 62)[(i * 2 + b) % 3], [0, .333, .667, 1, 1.5, 2, 2.5][i], 1, .2, 'temel', { ek: .35 });
  } },
  koru: { v: 60 / 78, seviye: 2.4, calgi: ['nefes', 'koro', 'bas', 'tahta', 'ut', 'campad'], canliAkor: 'campad', olcu(o, n) {
    const f = n % 32, b = f % 4, bol = f >> 2; o.mak = 'mikso'; const ak = [[0, 6, 3, 0], [0, 3, 0, 6]][bol & 1][b]; o.bas(ak, { g: .26, sure: 3 });
    // üç bağımsız mırıltı: her ses kendi döngüsünde, akorun en yakın sesine yürür
    o.R.mir ??= [50, 57, 64]; const vur = n * 3; o.R.mir.forEach((m, i) => { const d = [3, 4, 5][i]; for (let v = 0; v < 3; v++) if ((vur + v) % d === 0) { const L = []; for (let k = -12; k <= 24; k += 12) o.ak(ak, 50).forEach(x => L.push(x + k)); const y = L.filter(x => x !== m && Math.abs(x - [50, 58, 64][i]) < 8).sort((x, z) => Math.abs(x - m) - Math.abs(z - m))[o.r() < .7 ? 0 : 1] ?? m; o.R.mir[i] = m = y; o.nota('koro', y, v, d * .92, [.34, .26, .22][i], i ? 'temel' : 'dolgun', { pan: [0, -.7, .7][i] }); } });
    if (bol === 1 || bol === 5) o.ezgi('nefes', A2, b, { ok: 12, g: .4, carp: 1 }); if (bol === 2 || bol === 6) o.ezgi('nefes', B, b, { ok: 0, g: .4, carp: 1 }); if (bol === 3) o.ezgi('ut', A2, b, { ok: 0, g: .3 }); if (bol === 6 && b) o.ezgi('koro', B, b - 1, { ok: -12, g: .22 });
    [[0, .12], [.75, .05], [1.5, .1], [2.25, .05]].forEach(([v, g]) => (o.r() < .8) && o.nota('tahta', 55 + ((n * 5 + v * 4) % 9 | 0), v, 0, g, 'ince')); if (bol % 2 === 0) o.arpej('ut', ak, [0, 1, 1.5, 2.5], [0, 2, 3, 4], 50, .16);
  } },
  gemi: { v: 60 / 56, seviye: 1.9, calgi: ['yay', 'zincir', 'davul', 'bas', 'ut', 'campad', 'boru'], canliAkor: 'akordeon', olcu(o, n) {
    const f = n % 24, b = f % 4, bol = f >> 2; o.mak = o.canli ? 'mikso' : 'ussak'; const ak = [[0, 5, 3, 0], [0, 3, 0, 6]][bol & 1][b];
    o.akor('yay', ak, 45, { g: .32, kat: 'temel', sure: 3 }); o.bas(ak, { g: .34, sure: 3 }); if (b === 0) o.nota('zincir', 60, 0, 0, .3); if (b === 2 && o.r() < .6) o.nota('zincir', 57, 1.5, 0, .14); o.nota('davul', 60, 0, 0, b % 2 ? .22 : .36); if (b === 3) { o.nota('davul', 62, 2, 0, .16); o.nota('davul', 62, 2.5, 0, .2); }
    if (bol === 1) o.ezgi('yay', A2, b, { ok: -12, g: .42 }); if (bol === 2) o.ezgi('ut', A2, b, { ok: 0, g: .4, ek: .25 }); if (bol === 3) o.ezgi('yay', B, b, { ok: -12, g: .42 }); if (bol === 4) { o.ezgi('boru', A2, b, { ok: -12, g: .26 }); o.ezgi('ut', A2, b, { ok: 12, g: .16, ek: .3 }); } if (bol === 0 || bol === 5) o.arpej('ut', ak, [.5, 1.5, 2], [2, 3, 4], 50, .2); o.akor('campad', ak, 69, { g: .12, kat: 'ince', sure: 3 });
  } },
  burun: { v: 60 / 66, seviye: 1.9, calgi: ['yay', 'davul', 'nefes', 'campad', 'zincir', 'tahta', 'bas'], olcu(o, n) {
    const f = n % 16, b = f % 4, bol = f >> 2; o.mak = 'nikriz'; o.nota('davul', 58, 0, 0, .34); o.nota('davul', 58, .38, 0, .2);
    if (b % 2 === 0) { o.nota('yay', 38, 0, 6, .4, 'temel', { a: 1.4 }); o.nota('yay', b ? 45 : 44, 0, 6, .2, 'temel', { a: 2, pan: -.4 }); o.nota('yay', bol & 1 ? 51 : 50, .5, 5.5, .2, 'dolgun', { a: 2.4, pan: .4 }); }
    [0, .5, 1, 1.5, 2, 2.5].forEach((v, i) => o.nota('tahta', 66 - (i & 1) * 3, v, 0, i % 3 ? .035 : .075, 'ince')); o.nota('bas', o.der([0, 0, 1, 0][b], -24), 0, 2, .32);
    if (bol === 1) o.ezgi('nefes', [A[0], [[0, 3, 3]], A[0], [[0, 1, 5], [1, 2, 3]]], b, { ok: 0, g: .32, ek: .3 }); if (bol === 3) o.ezgi('nefes', A, b, { ok: 0, g: .3, ek: .3 }); if (f === 7) o.nota('zincir', 53, 0, 0, .22); if (b === 1) o.nota('campad', 80 + (bol & 1), 0, 5, .09, 'temel', { a: 2.5 }); if (b === 3) for (let i = 0; i < 6; i++) o.nota('yay', 50 + (i & 1), 2 + i / 6, .16, .1 + i * .02, 'temel', { a: .02 });
  } },
  boss: { e: .134, bolum: [2, 2, 3], seviye: 1.15, hizli: 1, calgi: ['davul', 'yay', 'dum', 'tek', 'boru', 'bas', 'koro', 'kanun', 'zincir', 'tahta'], olcu(o, n) {
    const as = Math.max(1, Math.min(3, o.asama)), S = [0, .5, 1, 1.5, 2, 2.333, 2.667], f = n % 32; o.R.e = [0, .134, .126, .118][as]; o.kok = as === 3 ? 2 : 0; o.mak = 'hicaz'; const son = f % 8 === 7, bk = [0, 0, 0, 0, 5, 5, 1, 1][(f >> 1) % 8];
    S.forEach((v, i) => { const d = [0, 0, 1, 0, 0, 2, 1][i] + (bk === 5 ? 5 - 7 : bk); o.nota('yay', o.der(d, -12), v, .3, i === 0 || i === 4 ? .7 : .5, 'temel', { a: .018, b: .05, pan: i & 1 ? .35 : -.35 }); if (i === 0 || i === 2 || i === 4) o.nota('bas', o.der(bk === 5 ? -2 : bk, -24), v, .5, .26); });
    o.nota('davul', 60, 0, 0, .46); o.nota('davul', 62, 2, 0, .34); if (n % 2) o.nota('davul', 64, 1.5, 0, .3); o.nota('tek', 60, 1, 0, .26); o.nota('tek', 60, 2.667, 0, .2); if (n % 4 === 0) o.nota('zincir', 60, 0, 0, .24); if (son) S.forEach((v, i) => o.nota('davul', 64 + i, v, 0, .2 + i * .05));
    if (as > 1) { S.forEach((v, i) => o.nota('dum', 64, v, 0, i % 2 ? .12 : .22)); o.akor('koro', bk === 5 ? 5 : bk, 57, { g: .34, sure: 3 }); S.forEach((v, i) => (i !== 0) && o.nota('kanun', o.der([0, 4, 5, 4, 7, 5, 4][(i + n) % 7]), v, .4, .24, 'temel')); }
    if (as > 2) { S.forEach((v, i) => { o.nota('tahta', 62, v, 0, .14); if (i < 6) o.nota('davul', 67, v + (S[i + 1] - v) / 2, 0, .13); }); if (f % 4 === 0) o.nota('koro', o.der(8, 0), 0, 9, .16, 'temel', { a: 1.2, pan: .4 }); }
    // tema: bakır-vari, her vuruş bir ölçü (genişletilmiş)
    const T = f >= 4 && f < 16 ? A : f >= 18 && f < 30 ? B : null; if (T) { const v = f < 16 ? f - 4 : f - 18; for (const [bv, s, d] of T[v / 3 | 0]) if (Math.floor(bv) === v % 3) { o.nota('boru', o.der(d), (bv % 1) * 3, s * 2.85, .66); o.nota(as > 1 ? 'yay' : 'boru', o.der(d, as > 1 ? 12 : -12), (bv % 1) * 3, s * 2.85, .4); if (as > 2) o.nota('koro', o.der(d, 12), (bv % 1) * 3, s * 2.85, .3); } }
  } },
  final: { v: 60 / 80, seviye: 1.7, calgi: ['cam', 'ut', 'akordeon', 'yay', 'koro', 'nefes', 'boru', 'davul', 'bas', 'kanun', 'campad', 'kristal'], olcu(o, n) {
    const f = n < 28 ? n : 28 + (n - 28) % 24, b = f % 4, bol = [0, 1, 2, 3, 4, 5, 6, 1, 2, 3, 4, 7, 8][f >> 2] ?? 0; o.mak = bol === 0 ? 'hicaz' : 'major';   // hicaz başlar, aynı ezgi majöre açılır: ay doğar
    const [E, AK] = [[A, AK_A], [A2, AK_A2], [B, [0, 3, 4, 0]], [C, AK_C], [A2, [0, 3, 0, 0]], [B, [0, 3, 4, 0]], [A2, [5, 3, 4, 0]], [A2, [0, 3, 0, 0]], [A2, [5, 3, 4, 0]]][bol], ak = AK[b], tam = bol >= 3 && bol <= 6, orta = bol === 2 || bol >= 7;
    o.bas(ak, { g: tam ? .42 : .3, sure: 3 }); o.arpej('ut', ak, [0, .5, 1, 1.5, 2, 2.5], [0, 2, 3, 4, 3, 2], 50, tam ? .24 : .3); o.akor('campad', ak, 62, { g: .22, sure: 3 });
    if (bol < 2) o.ezgi('cam', E, b, { ok: 12, g: .52, ek: .35 }); if (orta) { o.akor('akordeon', ak, 57, { g: .32, sure: 2.9 }); o.ezgi('nefes', E, b, { ok: 0, g: .42 }); o.ezgi('cam', E, b, { ok: 12, g: .26, ek: .3 }); }
    if (tam) { o.akor('yay', ak, 50, { g: .3, sure: 3 }); o.akor('koro', ak, 62, { g: .3, sure: 3 }); o.ezgi('yay', E, b, { ok: 0, g: .4 }); o.ezgi('nefes', E, b, { ok: bol === 3 ? 0 : 12, g: .26 }); if (bol > 3) o.ezgi('boru', E, b, { ok: 0, g: .34 }); o.ezgi('kanun', E, b, { ok: bol === 3 ? 0 : 12, g: .22, titre: 1 }); o.nota('davul', 60, 0, 0, .44); o.nota('davul', 63, 2, 0, .2); if (b === 3) for (let i = 0; i < 4; i++) o.nota('davul', 64, 2 + i / 4, 0, .12 + i * .06); const L = o.ak(ak, 86); [0, 1, 2].forEach(v => o.nota('kristal', L[(v + b) % 3], v + .5, 2, .12)); }
  } },
};
// Dövüş katmanı (bölge müziğinin üstüne) ve çan çalındıktan sonraki "canlı" katman
function savasOlcu(o, n) { const S = 1.25 / o.ruh.seviye; [[0, .55, 0], [1.5, .3, 0], [2, .42, 0]].forEach(([v, g]) => o.nota('davul', 62, v, 0, g * S, 'ritim')); [.5, 1, 1.75, 2.5].forEach((v, i) => o.nota('tek', 60 + i, v, 0, (i === 1 ? .28 : .15) * S, 'ritim')); [0, .5, 1, 1.5, 2, 2.5].forEach((v, i) => o.nota('yay', 38 + (i === 4 && n % 2 ? 1 : 0), v, .3, (i % 2 ? .34 : .5) * S, 'ritim', { a: .02, b: .06 })); }
function canliOlcu(o, n, ak) { o.akor(o.ruh.canliAkor || 'akordeon', ak, 57, { g: .22, kat: 'canli', sure: 3 }); const L = o.ak(ak, 74); [.5, 1.5, 2.5].forEach((v, i) => o.nota('cam', L[(i + n) % 3], v, 1.5, .17, 'canli', { ek: .25 })); }

export function muzikKur({ ctx, cikis, yanki, ornek, telefon, tohum = 7 }) {
  let s = tohum; const r = () => { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x6D2B79F5 | 0; const t = Math.imul(s ^ s >>> 13, 3266489917); return ((t ^ t >>> 16) >>> 0) / 4294967296; };
  const kaz = v => { const g = ctx.createGain(); g.gain.value = v; return g; }, suz = (t, f) => { const b = ctx.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = .5; return b; };
  const giris = kaz(1), hp = suz('highpass', 28), lp = suz('lowpass', 12000), yg = kaz(1), raf = suz('highshelf', 3200); raf.gain.value = 4; giris.connect(hp); hp.connect(lp); lp.connect(raf); raf.connect(cikis); yg.connect(yanki);
  const ekG = kaz(1), ekD = ctx.createDelay(1.2), ekF = suz('lowpass', 1900), ekB = kaz(.38); ekD.delayTime.value = .45; ekG.connect(ekD); ekD.connect(ekF); ekF.connect(ekB); ekB.connect(ekD); ekF.connect(giris); ekF.connect(yg);   // yankılı tekrar
  const lfo = ctx.createOscillator(), lfoG = kaz(.0042); lfo.frequency.value = 5.1; lfo.connect(lfoG); lfo.start();   // titreme (nefes, yay)
  const M = { savas: 0, kademe: 0, asama: 1, canli: false, ad: null, simdiki: null }, eski = []; let kaynak = 0;
  const HEDEF = k => ({ temel: 1, ezgi: 1, dolgun: [.3, .8, 1.15][M.kademe + 1], ince: [1.25, .85, .5][M.kademe + 1], ritim: M.savas, canli: M.canli ? 1 : 0 })[k];
  function yeni(ad, t, giren) {
    const T = RUH[ad], R = { ad, T, n: 0, t, k: kaz(0), y: kaz(0), kat: {}, kanal: {}, e: T.e };
    for (const g of [R.k, R.y]) { g.gain.setValueAtTime(0, t - .001 > 0 ? t - .001 : 0); g.gain.linearRampToValueAtTime(T.seviye, t + giren); } R.k.connect(giris); R.y.connect(yg); R.ek = kaz(1); R.ek.connect(ekG);
    for (const k of ['temel', 'ezgi', 'dolgun', 'ince', 'ritim', 'canli']) { const v = HEDEF(k); R.kat[k] = { k: kaz(v), y: kaz(v), v }; R.kat[k].k.connect(R.k); R.kat[k].y.connect(R.y); }
    return R;
  }
  function kanal(R, c, kat, pan) { const a = c + kat + (pan ?? ''); if (R.kanal[a]) return R.kanal[a]; const g = kaz(1), y = kaz(ISLAK[c]); let u = g; if (ctx.createStereoPanner && (pan ?? PAN[c])) { u = ctx.createStereoPanner(); u.pan.value = pan ?? PAN[c]; g.connect(u); } u.connect(R.kat[kat].k); u.connect(y); y.connect(R.kat[kat].y); return R.kanal[a] = g; }
  function nota(R, c, m, t, sure, guc, kat, { a, b, pan, ek } = {}) {
    if (R.kat[kat].v < .02) return; const C = CALGI[c], q = C.m.length > 1 ? C.m.reduce((x, y) => Math.abs(y - m) < Math.abs(x - m) ? y : x) : 60, o = ornek(c, q); if (!o) return; if (telefon && kaynak > 56) return;
    const s = ctx.createBufferSource(), g = kaz(0), h = 2 ** ((m - q) / 12), P = g.gain; s.buffer = o; s.playbackRate.value = h; s.connect(g); g.connect(kanal(R, c, kat, pan)); let e = 0; if (ek && !telefon) { e = kaz(ek); g.connect(e); e.connect(R.ek); }
    if (C.surekli) { a ??= Math.min(ATAK[c], sure * .4); b ??= BIRAK[c]; s.loop = true; P.setValueAtTime(0, t); P.linearRampToValueAtTime(guc, t + a); P.setValueAtTime(guc, Math.max(t + a, t + sure - b * .3)); P.setTargetAtTime(0, Math.max(t + a, t + sure - b * .3), b / 2.5); if (c === 'nefes' || (c === 'yay' && kat === 'ezgi')) lfoG.connect(s.playbackRate); s.start(t, r() * o.duration * .9); s.stop(t + sure + b * 2.2); }
    else { P.setValueAtTime(guc, t); if (sure && !C.vurmali) P.setTargetAtTime(0, t + sure, .22); s.start(t); if (sure && !C.vurmali) s.stop(t + sure + 1.4); }
    kaynak++; s.onended = () => { kaynak--; s.disconnect(); g.disconnect(); if (e) e.disconnect(); };
  }
  function olcu(R) {
    const T = R.T, sn = T.v ? 3 * T.v : 7 * R.e, za = T.v ? v => v * T.v : v => { const [x, y, z] = T.bolum, e = R.e; return v < 1 ? v * x * e : v < 2 ? (x + (v - 1) * y) * e : (x + y + (v - 2) * z) * e; }, sr = (v, s) => T.v ? s * T.v : s * sn / 3, t0 = R.t; let ak0 = 0;
    const o = { R, ruh: T, r, mak: 'hicaz', kok: 0, canli: M.canli, asama: M.asama,
      der(d, ok = 0) { const M7 = MAKAM[o.mak], k = Math.floor(d / 7); return 62 + o.kok + ok + k * 12 + M7[d - k * 7]; },
      ak(d, taban) { return [0, 2, 4].map(i => { let m = o.der(d + i); while (m >= taban + 12) m -= 12; while (m < taban) m += 12; return m; }).sort((x, y) => x - y); },
      nota(c, m, v, s, g, kat = 'temel', ek) { nota(R, c, m, Math.max(t0 + za(v) + (v ? r() * .009 : 0), ctx.currentTime), sr(v, s), g * (.9 + r() * .2), kat, ek); },
      akor(c, d, taban, { g, kat = 'temel', sure }) { ak0 = d; o.ak(d, taban).forEach((m, i) => o.nota(c, m, 0, sure, g * .8, kat, { pan: [-.8, .1, .8][i] })); },
      bas(d, { g, sure }) { let m = o.der(d, -24); if (m > 45) m -= 12; ak0 = d; o.nota('bas', m, 0, sure, g); },
      arpej(c, d, V, I, taban, g) { const L = o.ak(d, taban), kk = [o.der(d, -12), ...L, L[0] + 12, L[1] + 12]; V.forEach((v, i) => o.nota(c, kk[I[i]], v, 1.6, g * (v ? .85 : 1), 'temel', { pan: i ? (i & 1 ? -.5 : .4) : -.1 })); },
      ezgi(c, T2, b, { ok = 0, g, ek, carp, titre, sus }) { for (const [v, s, d] of T2[b]) { const m = o.der(d, ok), t = v, N = { ek }; if (carp && s >= 1 && r() < .55) o.nota(c, o.der(d + 1, ok), Math.max(0, t - .02), .1, g * .5, 'ezgi', N); if (titre && s >= 2) { const n = 8; for (let i = 0; i < n; i++) o.nota(c, m, t + (carp ? .06 : 0) + i * s / n, .5, g * (i ? .5 + .25 * Math.sin(i / n * 3) : 1), 'ezgi', N); } else { o.nota(c, m, t + (carp && s >= 1 ? .06 : 0), s * (CALGI[c].surekli ? .97 : 1.5), g, 'ezgi', N); if (sus && s >= 1 && r() < .3) o.nota(c, o.der(d + 2, ok), t + s / 2, .4, g * .4, 'ezgi', N); } } } };
    T.olcu(o, R.n); if (R.ad !== 'boss' && R.ad !== 'final' && R.ad !== 'menu') { if (M.savas > .02) savasOlcu(o, R.n); if (M.canli && T.canliAkor) canliOlcu(o, R.n, ak0); }
    R.n++; R.t += T.v ? sn : 7 * R.e;
  }
  const yumusat = t => { const R = M.simdiki; if (R) for (const k in R.kat) { const K = R.kat[k], v = HEDEF(k); if (Math.abs(v - K.v) > .01) { const tau = k === 'ritim' ? (v > K.v ? .35 : 1.4) : 1.2; K.v = v; K.k.gain.setTargetAtTime(v, t, tau); K.y.gain.setTargetAtTime(v, t, tau); } } };
  return Object.assign(M, {
    calgilar: ad => RUH[ad]?.calgi || [],
    sec(ad) { if (ad === M.ad) return; const t = ctx.currentTime, h = RUH[ad]?.hizli || M.simdiki?.T.hizli, sol = h ? .9 : 2.6; if (M.simdiki) { const R = M.simdiki; for (const g of [R.k, R.y]) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, sol / 3.2); } R.son = t + sol; eski.push(R); } M.ad = ad; M.simdiki = null; if (RUH[ad]) { M.simdiki = yeni(ad, t + (h ? .25 : eski.length ? 1.1 : .15), h ? .3 : 2.2); ekD.delayTime.setTargetAtTime(RUH[ad].v ? RUH[ad].v * .75 : RUH[ad].e * 3, t, .1); } },
    kademeAyarla(k) { M.kademe = k; const t = ctx.currentTime; hp.frequency.setTargetAtTime([150, 28, 25][k + 1], t, 1.3); lp.frequency.setTargetAtTime([13000, 11000, 6500][k + 1], t, 1.3); },
    planla(ufuk) { const t = ctx.currentTime; yumusat(t); for (let i = eski.length; i--;) { const R = eski[i]; if (t > R.son + 6) { R.k.disconnect(); R.y.disconnect(); R.ek.disconnect(); eski.splice(i, 1); } else while (R.t < Math.min(t + ufuk, R.son)) olcu(R); }
      const R = M.simdiki; if (!R) return; if (R.n === 0 && !R.T.calgi.every(c => ornek(c, CALGI[c].m[0]))) { if (R.t < t + .1) { R.t = t + .15; for (const g of [R.k, R.y]) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(R.T.seviye, t + 2); } } return; } if (R.t < t - .3) R.t = t + .05; let n = 0; while (R.t < t + ufuk && n++ < 400) olcu(R); },
    sesSayisi: () => kaynak,
  });
}
