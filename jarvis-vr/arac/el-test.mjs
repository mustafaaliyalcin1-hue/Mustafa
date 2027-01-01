// El hareketi tanıma ölçümü: node arac/el-test.mjs [tekrar=40] [--ayrinti] [--hz 72] [--gurultu 2 (mm)] [--tohum 0]
// 72 Hz, eklem başına ±2 mm gürültü, kayıp kareler, farklı el boyu, iki el. Parmak iskeleti IWER'in Quest el pozlarından kurulur (LAB klasörü).
import { pathToFileURL } from 'node:url'; import path from 'node:path';
import { El, Tanici, Cimdik, Suzgec, EKLEM } from '../js/el/tani.js'; import { ESIK } from '../js/el/esik.js';
const LAB = process.env.LAB || '/home/user/lab', al = f => import(pathToFileURL(path.join(LAB, 'node_modules/iwer/lib/device/configs/hand', f)).href);
const { handPoseAngles: ACI } = await al('library.js'), { buildHandPose } = await al('builder.js'), { relaxedHandPose: R } = await al('relaxed.js'), { pinchHandPose: P } = await al('pinch.js');
const N = +(process.argv[2] || 40), AYR = process.argv.includes('--ayrinti'), sec = (ad, v) => { const i = process.argv.indexOf('--' + ad); return i > 0 ? +process.argv[i + 1] : v; }, HZ = sec('hz', 72), GUR = sec('gurultu', 2) / 1000, TOHUM = sec('tohum', 0) * 1000003;

// ---- küçük vektör işleri
const topla = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], nk = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const birim = a => { const u = Math.hypot(...a) || 1; return [a[0] / u, a[1] / u, a[2] / u]; }, cap = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const yumusak = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * k * (10 + k * (6 * k - 15)); // insan uzanmasına benzer (en az sarsıntı)
function rasgele(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---- pozlar: bilek çerçevesinde 25 nokta (sol el; sağ için x aynalanır)
const RAHAT = { thumb: { cmc: [-40, -15, -75], mcp: 15, ip: 15 }, index: { mcp: 20, pip: 30, dip: 15, yaw: -5 }, middle: { mcp: 25, pip: 35, dip: 18, yaw: 2 }, ring: { mcp: 30, pip: 38, dip: 20, yaw: 8 }, pinky: { mcp: 34, pip: 38, dip: 20, yaw: 10 } };
const GEVSEK_YUMRUK = { thumb: { cmc: [-28, -40, -100], shift: .7, mcp: 40, ip: 45 }, ...Object.fromEntries(['index', 'middle', 'ring', 'pinky'].map((f, i) => [f, { mcp: 55 + 4 * i, pip: 80 + 2 * i, dip: 40, yaw: -3 + 6 * i }])) };
const DOGAL_ACIK = { thumb: { cmc: [-60, -3, -58], mcp: 10, ip: 8 }, index: { mcp: 4, pip: 10, dip: 6, yaw: -10 }, middle: { mcp: 4, pip: 10, dip: 6, yaw: 2 }, ring: { mcp: 6, pip: 12, dip: 8, yaw: 13 }, pinky: { mcp: 10, pip: 14, dip: 8, yaw: 16 } };
const TELEFON = { thumb: { cmc: [-45, -35, -80], mcp: 15, ip: 15 }, index: { mcp: 35, pip: 40, dip: 25, yaw: -4 }, middle: { mcp: 48, pip: 48, dip: 30, yaw: 2 }, ring: { mcp: 52, pip: 52, dip: 32, yaw: 8 }, pinky: { mcp: 55, pip: 58, dip: 35, yaw: 10 } };
const TELEFON_ISARET = { ...TELEFON, index: { mcp: 15, pip: 20, dip: 12, yaw: -4 } };
const KLAVYE = { thumb: { cmc: [-45, -30, -80], mcp: 15, ip: 15 }, ...Object.fromEntries(['index', 'middle', 'ring', 'pinky'].map((f, i) => [f, { mcp: 25, pip: 50 - 3 * i, dip: 25, yaw: -6 + 6 * i }])) };
const KLAVYE2 = { ...KLAVYE, index: { mcp: 42, pip: 40, dip: 20, yaw: -6 }, ring: { mcp: 40, pip: 38, dip: 20, yaw: 6 } };
const DOGAL_CIMDIK = { ...ACI.ok, middle: { mcp: 35, pip: 40, dip: 20, yaw: 3 }, ring: { mcp: 42, pip: 44, dip: 22, yaw: 9 }, pinky: { mcp: 45, pip: 45, dip: 22, yaw: 9 } };
// herkes yumruğunu sonuna dek sıkmaz, elini dümdüz açmaz
const POZ_T = karisGec => ({ gevsekSik: karisGec(DOGAL_ACIK, ACI.fist, .9), yariAcik: karisGec(DOGAL_ACIK, RAHAT, .45) });
const POZ = { ...ACI, rahat: RAHAT, gevsekYumruk: GEVSEK_YUMRUK, dogalAcik: DOGAL_ACIK, telefon: TELEFON, telefonIsaret: TELEFON_ISARET, klavye: KLAVYE, klavye2: KLAVYE2, cimdik: ACI.ok, cimdik2: DOGAL_CIMDIK, isaret: { ...ACI['finger-gun'], thumb: ACI.peace.thumb } };
const karis = (a, b, k) => { const o = {}; for (const f of ['thumb', 'index', 'middle', 'ring', 'pinky']) { const A = a[f], B = b[f], q = o[f] = {}; for (const x of new Set([...Object.keys(A), ...Object.keys(B)])) q[x] = x === 'cmc' ? A.cmc.map((v, i) => v + (B.cmc[i] - v) * k) : (A[x] || 0) + ((B[x] || 0) - (A[x] || 0)) * k; } return o; };
Object.assign(POZ, POZ_T(karis));
function yerel(aci) { const p = buildHandPose(aci, R, P).jointTransforms, w = p.wrist.offsetMatrix; return EKLEM.map(e => { const m = p[e].offsetMatrix, d = [m[12] - w[12], m[13] - w[13], m[14] - w[14]]; return [nk(d, [w[0], w[1], w[2]]), nk(d, [w[4], w[5], w[6]]), nk(d, [w[8], w[9], w[10]])]; }); }
const onb = new Map(), ADIM = 20;
function pozKaris(a, b, k) { const ad = a + '>' + b; let d = onb.get(ad); if (!d) onb.set(ad, d = []); const x = k * ADIM, i = Math.min(ADIM - 1, Math.floor(x)), f = x - i; const g = j => d[j] ||= yerel(karis(POZ[a], POZ[b], j / ADIM)); const A = g(i), B = g(i + 1); return A.map((v, n) => topla(v, topla(B[n], v, -1), f)); }

// ---- anahtar kareler: {t, k:[x,y,z] avuç ortası (başa göre; x sağ, z geri), p: parmak yönü, a: avuç yönü, poz, uc: k işaret ucudur, kayip:true}
function kare(kf, t) { let i = 0; while (i < kf.length - 2 && t >= kf[i + 1].t) i++; const A = kf[i], B = kf[i + 1] || A, k = yumusak((t - A.t) / Math.max(1e-6, B.t - A.t)); const l = (a, b) => a.map((v, j) => v + (b[j] - v) * k); return { k: l(A.k, B.k), p: l(A.p, B.p), a: l(A.a, B.a), A: A.poz, B: B.poz, q: k, uc: A.uc || B.uc ? (A.uc ? 1 : 0) + ((B.uc ? 1 : 0) - (A.uc ? 1 : 0)) * k : 0, kayip: A.kayip }; }
function el25(s, yan, boy, rnd, gur) { // yan: sağ +1
  const ayna = v => [v[0] * yan, v[1], v[2]], p = birim(ayna(s.p)); let a = ayna(s.a); a = birim(topla(a, p, -nk(a, p)));
  const y = a.map(v => -v), z = p.map(v => -v), x = cap(y, z), L = pozKaris(s.A, s.B, s.q).map(v => [v[0] * (yan > 0 ? -1 : 1) * boy, v[1] * boy, v[2] * boy]);
  const d = v => [x[0] * v[0] + y[0] * v[1] + z[0] * v[2], x[1] * v[0] + y[1] * v[1] + z[1] * v[2], x[2] * v[0] + y[2] * v[1] + z[2] * v[2]];
  const j = L.map(d), c = [0, 6, 11, 16, 21].reduce((o, i) => topla(o, j[i], .2), [0, 0, 0]), dayanak = topla(c, topla(j[9], c, -1), s.uc), yer = ayna(s.k);
  return j.map(v => topla(topla(v, dayanak, -1), yer).map(q => q + (rnd() * 2 - 1) * gur));
}

// ---- bir senaryoyu oynat
function oyna(sn, tohum, { hud, kayipli = true }) {
  const r = rasgele(tohum + TOHUM), v = (a, b) => a + (b - a) * r(), S = sn(v, r), sure = Math.max(...[S.sag, S.sol].filter(Boolean).map(k => k.at(-1).t)), boy = v(.8, 1.18), yaw = v(-3, 3), egim = v(-.15, .1), gur = GUR;
  const sol = new El('sol'), sag = new El('sag'), cm = { sol: new Cimdik(), sag: new Cimdik() }, cikan = [], haz = []; let cim = 0, t = 0, acik = hud, mesgul = { sol: false, sag: false };
  const tan = new Tanici({ yay: (ad, el, n, y, g, ek) => { cikan.push({ ad, el, t, g, ek }); if (ad === 'ac') { acik = true; tan.hudDegisti(true, t); } if (ad === 'kapa') { acik = false; tan.hudDegisti(false, t); } }, hazir: (ad, el, k) => haz.push({ ad, el, k, t }) });
  const kafa = [v(-1, 1), v(1.1, 1.75), v(-1, 1)], cs = Math.cos(yaw), sn_ = Math.sin(yaw), cev = p => [p[0] * cs + p[2] * sn_, p[1], -p[0] * sn_ + p[2] * cs];
  const bas = { k: kafa, ileri: null, sag: null, yukari: null }, kay = { sol: 0, sag: 0 }, tampon = new Float32Array(75), son = {};
  for (let i = 0; i < sure * HZ; i++) {
    const dt = 1 / HZ; t = 10 + i / HZ; const ts = i / HZ, sal = Math.sin(ts * 2.1 + tohum) * .004;
    bas.k = [kafa[0] + sal, kafa[1] + sal * .5 + (S.yuru ? Math.sin(ts * 12) * .015 : 0), kafa[2] + (S.yuru ? -ts * 1.1 : 0)];
    const ce = Math.cos(egim), se = Math.sin(egim); bas.ileri = cev([0, se, -ce]); bas.yukari = cev([0, ce, se]); bas.sag = cev([1, 0, 0]);
    for (const [ad, E_, yan] of [['sol', sol, -1], ['sag', sag, 1]]) {
      let ham = null; if (S[ad]) {
        const k = kare(S[ad], ts); if (kay[ad] > 0) kay[ad]--; else if (kayipli) { const q = r(); if (q < .012) kay[ad] = 1; else if (q < .0145) kay[ad] = 3 + Math.floor(r() * 4); }
        if (!k.kayip && !kay[ad]) { const j = el25(k, yan, boy, r, gur); for (let n = 0; n < 25; n++) { const w = topla(cev(j[n]), bas.k); tampon[n * 3] = w[0]; tampon[n * 3 + 1] = w[1]; tampon[n * 3 + 2] = w[2]; } ham = tampon; }
      }
      E_.tutarken = false; E_.guncelle(ham, t, dt, bas); if (cm[ad].adim(E_, t, tan.cimdikBekle(E_)) === 1) cim++; mesgul[ad] = cm[ad].acik; son[ad] = E_;
    }
    tan.adim(t, dt, bas, sol, sag, { hud: acik, mesgul });
  }
  return { cikan, cim, haz, S };
}

// ---- parçalar. Yönler SAĞ el içindir; sol elde x aynalanır.
const ILERI = { p: [0, 1, -.15], a: [0, -.05, -1] }, YUKARI = { p: [-.15, .05, -1], a: [0, 1, .05] }, ASAGI = { p: [-.1, 0, -1], a: [0, -1, 0] }, ICERI = { p: [0, .2, -1], a: [-1, 0, 0] }, KUCAK = { k: [.16, -.62, -.18], p: [0, -.4, -1], a: [-.5, -.9, 0], poz: 'rahat' };
const on = v => [v(.05, .25), v(-.22, .02), v(-.48, -.34)], salla = (v, y, m = .25) => ({ p: topla(y.p, [v(-m, m), v(-m, m), v(-m, m)]), a: topla(y.a, [v(-m, m), v(-m, m), v(-m, m)]) });
const tek = (r, kf, d = .3) => r() < d ? { sol: kf } : { sag: kf }; // %30 sol el
const kaydir = (k, x, y, z) => topla(k, [x, y, z]);

const HAREKET = {
  'ac (avuç ileri)': { bekle: ['ac'], hud: false, f: (v, r) => acS(v, r, ILERI) },
  'ac (avuç yukarı)': { bekle: ['ac'], hud: false, f: (v, r) => acS(v, r, YUKARI) },
  'kapa (avuç ileri)': { bekle: ['kapa'], hud: true, f: (v, r) => kapaS(v, r, ILERI) },
  'kapa (avuç yukarı)': { bekle: ['kapa'], hud: true, f: (v, r) => kapaS(v, r, YUKARI) },
  'savur içe (açık el)': { bekle: ['savur'], hud: true, f: (v, r) => savurS(v, r, -1, 'flat', ICERI) },
  'savur dışa (elin tersi)': { bekle: ['savur'], hud: true, f: (v, r) => savurS(v, r, 1, 'dogalAcik', ICERI) },
  'savur (işaret parmağı)': { bekle: ['savur'], hud: true, f: (v, r) => savurS(v, r, r() < .5 ? -1 : 1, 'isaret', { p: [0, .35, -1], a: [-.4, -.9, 0] }) },
  'savur (avuç ileri, geniş)': { bekle: ['savur'], hud: true, f: (v, r) => savurS(v, r, r() < .5 ? -1 : 1, 'dogalAcik', ILERI, .2) },
  'dinle (parmak görünüyor)': { bekle: ['dinle'], f: (v, r) => dinleS(v, r, false) },
  'dinle (kulakta takip kayboluyor)': { bekle: ['dinle'], f: (v, r) => dinleS(v, r, true) },
  'imha (iki avuç)': { bekle: ['imha'], hud: true, f: imhaS },
};
function acS(v, r, Y) { const k = on(v), y = salla(v, Y), t1 = v(.45, .8), t2 = t1 + v(.25, .6), t3 = t2 + v(.1, .28), t4 = t3 + v(.4, 1.2), f = ['fist', 'gevsekYumruk', 'gevsekSik'][Math.floor(r() * 3)], ac = ['open', 'dogalAcik', 'yariAcik'][Math.floor(r() * 3)]; return { ...tek(r, [{ t: 0, ...KUCAK }, { t: .2, ...KUCAK }, { t: .2 + t1, k, ...y, poz: f }, { t: .2 + t2, k, ...y, poz: f }, { t: .2 + t3, k: kaydir(k, 0, v(0, .03), -v(0, .07)), ...y, poz: ac }, { t: .2 + t4, k, ...y, poz: 'dogalAcik' }, { t: .9 + t4, ...KUCAK }, { t: 1.2 + t4, ...KUCAK }]), an: .2 + t3 }; }
function kapaS(v, r, Y) { const k = on(v), y = salla(v, Y), t1 = v(.45, .8), t2 = t1 + v(.4, .9), t3 = t2 + v(.25, .9), t4 = t3 + v(.25, .5), a = ['open', 'dogalAcik', 'yariAcik'][Math.floor(r() * 3)], f = r() < .6 ? 'fist' : 'gevsekSik'; return { ...tek(r, [{ t: 0, ...KUCAK }, { t: t1, k, ...y, poz: a }, { t: t2, k, ...y, poz: a }, { t: t3, k: kaydir(k, 0, 0, v(0, .05)), ...y, poz: f }, { t: t4, k, ...y, poz: f }, { t: t4 + v(.3, .8), ...(r() < .5 ? { k, ...y, poz: 'rahat' } : KUCAK) }, { t: t4 + 1.6, ...KUCAK }]), an: t3 }; }
function savurS(v, r, yon, poz, Y, ek = 0) { const y = salla(v, Y, .2), d = v(.28, .48) + ek * .8, k = [yon < 0 ? v(.2, .32) : v(-.12, .05), v(-.25, .05), v(-.5, -.35)], t1 = v(.5, .8), t2 = t1 + v(.12, .5), t3 = t2 + v(.2, .32) + ek * .2, s = kaydir(k, yon * d, v(-.05, .05), v(-.03, .08)); return { ...tek(r, [{ t: 0, ...KUCAK }, { t: t1, k, ...y, poz }, { t: t2, k, ...y, poz }, { t: t3, k: s, ...y, poz }, { t: t3 + .25, k: kaydir(s, -yon * v(0, .03), -.03, .02), ...y, poz }, { t: t3 + .95, ...KUCAK }]), an: t3 }; }
function dinleS(v, r, kay) { const u = [v(.085, .13), v(-.05, .03), v(-.02, .07)], Y = { p: [-.55, .75, .35], a: [-.5, -.45, .6] }, t1 = v(.5, .9), t2 = t1 + v(.5, 1.1), yol = [v(.17, .22), -.13, -.16]; const kf = [{ t: 0, ...KUCAK }, { t: t1 - .15, k: yol, ...Y, poz: 'isaret', uc: true }, ...(kay ? [{ t: t1 - v(.02, .09), k: u.map((x, i) => x * .6 + yol[i] * .4), ...Y, poz: 'isaret', uc: true, kayip: true }] : []), { t: t1, k: u, ...Y, poz: 'isaret', uc: true, kayip: kay }, { t: t2, k: u, ...Y, poz: 'isaret', uc: true }, { t: t2 + .7, ...KUCAK }, { t: t2 + 1, ...KUCAK }]; return { ...tek(r, kf), an: t1 + .35 }; }
function imhaS(v) { const a = v(.15, .25), y = v(-.3, -.08), z = v(-.45, -.34), t1 = v(.5, .8), t2 = t1 + v(.25, .5), t3 = t2 + v(.35, .7), t4 = t3 + v(.1, .25), e = v(.055, .068); const kf = (o) => [{ t: 0, ...KUCAK }, { t: t1, k: [a, y, z], ...ICERI, poz: 'dogalAcik' }, { t: t2, k: [a, y, z], ...ICERI, poz: 'dogalAcik' }, { t: t3, k: [e, y + o, z], ...ICERI, poz: 'grip' }, { t: t4, k: [e, y + o, z], ...ICERI, poz: 'fist' }, { t: t4 + .25, k: [e, y, z], ...ICERI, poz: 'fist' }, { t: t4 + .95, ...KUCAK }]; return { sag: kf(.01), sol: kf(-.01), an: t4 }; }

// ---- günlük hareketler: hiçbiri tetiklememeli
const masa = v => [v(-.05, .25), v(-.5, -.38), v(-.5, -.38)];
const dongu = (kf0, n, f) => { const o = [...kf0]; for (let i = 0; i < n; i++) o.push(...f(i, o.at(-1).t)); return o; };
const GUNLUK = {
  'bardak tutup içmek': (v, r) => { const m = masa(v), y = salla(v, ICERI, .15), t = v(.6, .9); return tek(r, [{ t: 0, ...KUCAK }, { t, k: kaydir(m, .06, 0, .02), ...y, poz: 'claw' }, { t: t + .35, k: m, ...y, poz: 'grip' }, { t: t + 1.2, k: [.05, -.08, -.16], p: [-.9, .2, -.4], a: [-.3, 0, 1], poz: 'grip' }, { t: t + 2.2, k: [.05, -.07, -.15], p: [-.9, .3, -.3], a: [-.3, 0, 1], poz: 'grip' }, { t: t + 3, k: m, ...y, poz: 'grip' }, { t: t + 3.3, k: m, ...y, poz: 'claw' }, { t: t + 3.9, ...KUCAK }]); },
  'el sallamak': (v, r) => { const k = [v(.12, .3), v(-.12, .08), v(-.45, -.32)], g = v(.06, .14), T = v(.16, .26), y = salla(v, ILERI, .15); return tek(r, [...dongu([{ t: 0, ...KUCAK }, { t: .6, k, ...y, poz: 'dogalAcik' }], 8, (i, t) => [{ t: t + T, k: kaydir(k, i % 2 ? -g : g, 0, 0), p: [i % 2 ? -.3 : .3, 1, -.15], a: y.a, poz: 'dogalAcik' }]), { t: .6 + 8 * T + .7, ...KUCAK }]); },
  'saç düzeltmek': (v, r) => { const y = { p: [-.5, .8, .3], a: [-.6, -.3, .7] }, k = [.1, .07, -.02]; return tek(r, [{ t: 0, ...KUCAK }, { t: .7, k, ...y, poz: 'claw' }, ...[0, 1, 2].flatMap(i => [{ t: 1 + i * .5, k: kaydir(k, 0, .05, .08), ...y, poz: 'rahat' }, { t: 1.25 + i * .5, k, ...y, poz: 'claw' }]), { t: 3.2, ...KUCAK }]); },
  'klavyede yazı yazmak': v => { const kf = x => dongu([{ t: 0, k: [x, -.42, -.42], ...ASAGI, poz: 'klavye' }], 22, (i, t) => [{ t: t + v(.07, .2), k: [x + v(-.04, .04), -.42 + v(-.01, .01), -.42 + v(-.02, .02)], ...ASAGI, poz: i % 2 ? 'klavye' : 'klavye2' }]); return { sag: kf(.1), sol: kf(.1) }; },
  'telefona bakmak ve kaydırmak': (v, r) => tek(r, dongu([{ t: 0, ...KUCAK }, { t: .8, k: [.05, -.25, -.3], p: [-.2, .8, -.5], a: [0, .5, .85], poz: 'telefon' }], 10, (i, t) => [{ t: t + .25, k: [.05 + v(-.01, .01), -.25 + v(-.01, .01), -.3], p: [-.2, .8, -.5], a: [0, .5, .85], poz: i % 3 ? 'telefon' : 'grip' }])),
  'telefonu kulağa tutmak': (v, r) => { const y = { p: [-.1, .9, .3], a: [-1, .1, .1] }, k = [.12, v(-.07, -.03), v(-.02, .05)], poz = r() < .5 ? 'telefon' : 'telefonIsaret'; return tek(r, [{ t: 0, ...KUCAK, poz }, { t: .9, k, ...y, poz }, { t: 3.5, k: kaydir(k, 0, .01, 0), ...y, poz }, { t: 4.3, ...KUCAK, poz }]); },
  'kollarını kavuşturmak': v => { const t = v(.7, 1); return { sag: [{ t: 0, ...KUCAK }, { t, k: [-.14, -.36, -.22], p: [-1, .1, 0], a: [0, -.3, 1], poz: 'rahat' }, { t: t + 2, k: [-.14, -.36, -.22], p: [-1, .1, 0], a: [0, -.3, 1], poz: 'rahat' }, { t: t + 2.8, ...KUCAK }], sol: [{ t: 0, ...KUCAK }, { t, k: [-.12, -.4, -.26], p: [-1, .1, 0], a: [0, -.5, 1], poz: 'grip' }, { t: t + 2, k: [-.12, -.4, -.26], p: [-1, .1, 0], a: [0, -.5, 1], poz: 'grip' }, { t: t + 2.8, ...KUCAK }] }; },
  'alkış': v => { const T = v(.13, .22), y = v(-.3, -.12), a = v(.1, .18), kf = (e, poz) => [...dongu([{ t: 0, ...KUCAK }, { t: .7, k: [a, y, -.36], ...ICERI, poz }], 10, (i, t) => [{ t: t + T, k: [i % 2 ? a : .02, y + e, -.36], ...ICERI, poz }]), { t: .7 + 10 * T + .8, ...KUCAK }]; return { sag: kf(.01, 'flat'), sol: kf(-.01, 'dogalAcik') }; },
  'yavaş alkış / el ovuşturmak': v => { const kf = (s, poz) => [...dongu([{ t: 0, ...KUCAK }, { t: .9, k: [.16, -.25, -.36], ...ICERI, poz }, { t: 1.4, k: [.02, -.25, -.36], ...ICERI, poz }], 8, (i, t) => [{ t: t + .2, k: [.02, -.25 + (i % 2 ? s : -s) * .03, -.36], ...ICERI, poz }]), { t: 3.9, ...KUCAK }]; return { sag: kf(1, 'cup'), sol: kf(-1, 'rahat') }; },
  'gözlüğü düzeltmek (iki el)': v => { const y = { p: [-.35, .8, -.1], a: [-.9, 0, .3] }, k = [.1, 0, v(-.1, -.06)], kf = [{ t: 0, ...KUCAK }, { t: .8, k, ...y, poz: 'claw' }, { t: 1.1, k: kaydir(k, -.01, 0, 0), ...y, poz: 'grip' }, { t: 1.8, k: kaydir(k, -.01, .02, .01), ...y, poz: 'grip' }, { t: 2.1, k, ...y, poz: 'claw' }, { t: 2.9, ...KUCAK }]; return { sag: kf, sol: kf }; },
  'parmakla bir yeri göstermek': (v, r) => { const y = { p: [0, .15, -1], a: [-.3, -1, 0] }, k = [.15, -.12, -.5]; return tek(r, [{ t: 0, ...KUCAK }, { t: .6, k, ...y, poz: 'isaret' }, { t: 1.4, k, ...y, poz: 'isaret' }, { t: 2, k: kaydir(k, v(-.2, .2), .05, 0), ...y, poz: 'isaret' }, { t: 2.8, k, ...y, poz: 'isaret' }, { t: 3.5, ...KUCAK }]); },
  'konuşurken el hareketi': v => { const kf = x => dongu([{ t: 0, ...KUCAK }], 9, (i, t) => [{ t: t + v(.28, .6), k: [x + v(-.1, .1), v(-.4, -.22), v(-.42, -.28)], p: [v(-.5, .1), v(-.1, .6), -1], a: [-.6, v(-.5, .9), v(-.2, .3)], poz: ['rahat', 'dogalAcik', 'cup', 'claw', 'microgesture'][Math.floor(v(0, 5))] }]); return { sag: kf(.17), sol: kf(.17) }; },
  'kapı kolu açmak': (v, r) => { const k = [.18, v(-.45, -.35), -.5]; return tek(r, [{ t: 0, ...KUCAK }, { t: .6, k: kaydir(k, 0, .03, .1), p: [-.3, .1, -1], a: [0, -.8, -.5], poz: 'claw' }, { t: .9, k, p: [-.3, .1, -1], a: [0, -.8, -.5], poz: 'grip' }, { t: 1.3, k: kaydir(k, 0, -.05, 0), p: [-.3, -.4, -1], a: [0, -.8, -.5], poz: 'grip' }, { t: 2.1, k: kaydir(k, .1, 0, .25), p: [-.3, .1, -1], a: [0, -.8, -.5], poz: 'grip' }, { t: 2.4, k: kaydir(k, .1, 0, .25), ...ASAGI, poz: 'rahat' }, { t: 3, ...KUCAK }]); },
  'yürürken kol sallamak': v => { const T = v(.45, .6), kf = f => dongu([{ t: 0, k: [.22, -.68, -.05], p: [0, -1, -.1], a: [-1, 0, 0], poz: 'rahat' }], 8, (i, t) => [{ t: t + T, k: [.2, -.62, (i + f) % 2 ? -.3 : .12], p: [0, -1, (i + f) % 2 ? -.6 : .2], a: [-1, 0, 0], poz: 'rahat' }]); return { sag: kf(0), sol: kf(1), yuru: true }; },
  'yüz/burun kaşımak': (v, r) => { const k = [.03, -.06, -.07], y = { p: [-.5, .7, .4], a: [-.2, -.2, 1] }; return tek(r, dongu([{ t: 0, ...KUCAK }, { t: .7, k, ...y, poz: 'microgesture' }], 7, (i, t) => [{ t: t + .15, k: kaydir(k, 0, i % 2 ? .015 : 0, 0), ...y, poz: i % 2 ? 'microgesture' : 'rahat' }])); },
  'kulak/şakak kaşımak': (v, r) => { const k = [.1, -.03, .02], y = { p: [-.5, .8, .3], a: [-.7, -.2, .5] }; return tek(r, dongu([{ t: 0, ...KUCAK }, { t: .7, k, ...y, poz: 'claw', uc: true }], 10, (i, t) => [{ t: t + .12, k: kaydir(k, 0, i % 2 ? .02 : 0, 0), ...y, poz: i % 2 ? 'claw' : 'rahat', uc: true }])); },
  'başparmak yukarı': (v, r) => { const k = on(v), y = { p: [-.6, 0, -.8], a: [-.8, 0, .6] }; return tek(r, [{ t: 0, ...KUCAK }, { t: .6, k, ...y, poz: 'thumbs-up' }, { t: 1.6, k, ...y, poz: 'thumbs-up' }, { t: 2.3, ...KUCAK }]); },
  'kalemle yazmak': (v, r) => tek(r, dongu([{ t: 0, ...KUCAK }, { t: .7, k: [.1, -.45, -.35], p: [-.5, -.3, -1], a: [-.7, -.7, 0], poz: 'tripod' }], 20, (i, t) => [{ t: t + .12, k: [.05 + i * .006 + v(-.006, .006), -.45, -.35 + v(-.008, .008)], p: [-.5, -.3, -1], a: [-.7, -.7, 0], poz: 'tripod' }])),
  'raftan bir şey almak': (v, r) => { const k = [v(0, .25), v(-.05, .2), -.58]; return tek(r, [{ t: 0, ...KUCAK }, { t: .8, k: kaydir(k, 0, 0, .05), p: [0, .5, -1], a: [-.3, -.4, -.8], poz: 'claw' }, { t: 1.15, k, p: [0, .5, -1], a: [-.3, -.4, -.8], poz: 'grip' }, { t: 1.9, k: [.1, -.3, -.3], ...ICERI, poz: 'grip' }, { t: 2.8, ...KUCAK, poz: 'grip' }]); },
  'masada yana uzanmak': (v, r) => { const y = salla(v, ICERI, .2); return tek(r, [{ t: 0, k: [.2, -.42, -.35], ...y, poz: 'rahat' }, { t: .5, k: [.2, -.42, -.35], ...y, poz: 'rahat' }, { t: .5 + v(.3, .5), k: [v(-.2, -.1), -.44, -.45], ...y, poz: 'claw' }, { t: 1.4, k: [-.15, -.44, -.45], ...y, poz: 'grip' }, { t: 2.1, k: [.15, -.4, -.35], ...y, poz: 'grip' }, { t: 2.6, k: [.15, -.4, -.35], ...y, poz: 'rahat' }]); },
  'şişe kapağı açmak (iki el)': v => { const s = dongu([{ t: 0, ...KUCAK }, { t: .7, k: [.05, -.28, -.35], p: [-.9, .2, -.4], a: [0, -1, 0], poz: 'claw' }], 8, (i, t) => [{ t: t + .25, k: [.03, -.28, -.35], p: [i % 2 ? -.9 : -.3, .2, -.6], a: [0, -1, 0], poz: i % 2 ? 'claw' : 'grip' }]); return { sag: s, sol: [{ t: 0, ...KUCAK }, { t: .7, k: [.0, -.38, -.35], p: [-.3, .1, -1], a: [-1, 0, 0], poz: 'grip' }, { t: 3, k: [.0, -.38, -.35], p: [-.3, .1, -1], a: [-1, 0, 0], poz: 'grip' }] }; },
  'kutuyu iki elle kaldırmak': v => { const a = v(.13, .2), kf = [{ t: 0, ...KUCAK }, { t: .8, k: [a + .08, -.45, -.45], ...ICERI, poz: 'rahat' }, { t: 1.1, k: [a, -.45, -.45], ...ICERI, poz: 'rahat' }, { t: 2, k: [a, -.25, -.38], ...ICERI, poz: 'rahat' }, { t: 3, k: [a, -.25, -.38], ...ICERI, poz: 'rahat' }, { t: 3.6, ...KUCAK }]; return { sag: kf, sol: kf }; },
  'kumanda/fare tutmak': (v, r) => tek(r, dongu([{ t: 0, k: [.2, -.45, -.4], ...ASAGI, poz: 'cup' }], 12, (i, t) => [{ t: t + v(.15, .4), k: [.2 + v(-.06, .06), -.45, -.4 + v(-.04, .04)], ...ASAGI, poz: i % 3 ? 'cup' : 'claw' }])),
  'saate bakmak': v => ({ sol: [{ t: 0, ...KUCAK }, { t: .6, k: [-.05, -.25, -.28], p: [-.95, .1, -.2], a: [0, -.6, .7], poz: 'rahat' }, { t: 1.8, k: [-.05, -.25, -.28], p: [-.95, .1, -.2], a: [0, -.6, .7], poz: 'gevsekYumruk' }, { t: 2.5, ...KUCAK }] }),
};

// ---- ölç ve bas
const yuz = (a, b) => (100 * a / b).toFixed(1).padStart(5) + '%', orta = a => a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1] : NaN; let kotu = 0;
console.log(`\nHAREKETLER (${N} tekrar; ${HZ} Hz, ±${GUR * 1000} mm gürültü; rastgele el boyu ×0.80–1.18, başın yönü, hız, sağ/sol)`); console.log('hareket'.padEnd(36), 'tanındı', ' fazladan', ' gecikme(ort/en çok ms)');
let tT = 0, tN = 0;
for (const [ad, h] of Object.entries(HAREKET)) { let ok = 0, faz = 0, cm = 0; const gec = [], kacan = []; for (let i = 0; i < N; i++) { const o = oyna(h.f, 1000 + i * 7919, { hud: h.hud ?? i % 2 === 0 }), e = o.cikan.filter(c => c.ad === h.bekle[0]); if (e.length) { ok++; gec.push((e[0].t - 10 - o.S.an) * 1000); } else kacan.push(i); faz += o.cikan.length - (e.length ? 1 : 0); cm += o.cim; if (AYR && (o.cikan.length !== 1)) console.log('   ', i, o.cikan.map(c => c.ad + '@' + (c.t - 10 - o.S.an).toFixed(2)).join(' ') || 'yok', 'hazırlık en çok', Math.max(0, ...o.haz.filter(x => x.ad === h.bekle[0]).map(x => x.k)).toFixed(2)); } tT += ok; tN += N; if (ok / N < .95 || faz) kotu++; console.log(ad.padEnd(36), yuz(ok, N), String(faz).padStart(6), '   ', Math.round(orta(gec)) + ' / ' + Math.round(Math.max(...gec)), cm ? '  istemsiz çimdik ' + cm : ''); }
console.log('TOPLAM'.padEnd(36), yuz(tT, tN));
console.log(`\nGÜNLÜK HAREKETLER (her biri HUD açık ve kapalı ${N}'er tekrar; beklenen 0 tetikleme)`); console.log('hareket'.padEnd(36), 'yanlış tetikleme', ' çimdik sayısı'); let yT = 0, sn = 0;
for (const [ad, f] of Object.entries(GUNLUK)) { const s = {}; let c = 0; for (let i = 0; i < N; i++) for (const hud of [true, false]) { const o = oyna(f, 5000 + i * 104729 + (hud ? 1 : 0), { hud }); sn += Math.max(...[o.S.sag, o.S.sol].filter(Boolean).map(k => k.at(-1).t)); c += o.cim; for (const x of o.cikan) { s[x.ad] = (s[x.ad] || 0) + 1; yT++; if (AYR) console.log('   ', i, hud ? 'açık' : 'kapalı', x.ad, (x.t - 10).toFixed(2)); } } const t = Object.values(s).reduce((a, b) => a + b, 0); if (t) kotu++; console.log(ad.padEnd(36), String(t).padStart(6), (Object.entries(s).map(x => x.join(':')).join(' ')).padEnd(12), String(c).padStart(6)); }
console.log(`TOPLAM ${yT} yanlış tetikleme / ${Object.keys(GUNLUK).length} hareket, ${(sn / 60).toFixed(0)} dakikalık el verisi`);

// ---- çimdik: yavaş/hızlı kapanma, gürültüde titreme, sayı tutarlılığı
{ let bas1 = 0, bit = 0, yuzde = 0, y2 = 0; for (let i = 0; i < N; i++) { const n = 4, f = Y => (v, r) => { const k = on(v), y = salla(v, Y || { p: [-.2, 1, .1], a: birim(k.map(x => -x)) }, .15), T = v(.08, .25), cimdik = r() < .5 ? 'cimdik' : 'cimdik2'; return tek(r, [...dongu([{ t: 0, k, ...y, poz: 'dogalAcik' }, { t: .4, k, ...y, poz: 'dogalAcik' }], n, (j, t) => [{ t: t + T, k, ...y, poz: cimdik }, { t: t + T + .3, k, ...y, poz: cimdik }, { t: t + 2 * T + .3, k, ...y, poz: 'dogalAcik' }, { t: t + 2 * T + .5, k, ...y, poz: 'dogalAcik' }])]); }; bas1 += oyna(f({ p: [-.1, .3, -1], a: [-.5, -.8, -.2] }), 77 + i * 31, { hud: true }).cim; bit += n; y2 += oyna(f(null), 99 + i * 37, { hud: true }).cim; yuzde += n; }
  console.log(`\nÇİMDİK: ${bit} gerçek çimdikte ${bas1} algılandı (çift sayma/kaçırma yok: ${bas1 === bit ? 'evet' : 'HAYIR'}); avuç yüze dönükken ${yuzde} çimdikte ${y2} algılandı (0 olmalı)`); if (Math.abs(bas1 - bit) > bit * .02 || y2) kotu++; }

// ---- süzgeç: durağan titreme ve 1 m/sn harekette gecikme
{ const r = rasgele(5), s = new Suzgec(1, ESIK.suzgec), h = new Float32Array(3); let hg = 0, sg = 0, n = 0; for (let i = 0; i < 2000; i++) { h[0] = (r() * 2 - 1) * .002; h[1] = h[2] = 0; s.adim(h, 1 / HZ); if (i > 100) { hg += h[0] ** 2; sg += s.x[0] ** 2; n++; } } const L = []; for (const hiz of [.2, 1, 2]) { const q = new Suzgec(1, ESIK.suzgec); let g = 0; for (let i = 0; i < 100; i++) { h[0] = i / HZ * hiz; q.adim(h, 1 / HZ); g = h[0] - q.x[0]; } L.push(`${hiz} m/sn: ${(g / hiz * 1000).toFixed(0)} ms`); } console.log(`\nSÜZGEÇ: titreme ${(Math.sqrt(hg / n) * 1000).toFixed(2)} → ${(Math.sqrt(sg / n) * 1000).toFixed(2)} mm (RMS); gecikme ${L.join(', ')}`); }
console.log(kotu ? `\nSONUÇ: ${kotu} satır hedefin dışında` : '\nSONUÇ: hepsi hedefte'); process.exitCode = kotu ? 1 : 0;
