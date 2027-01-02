// Yapay el: IWER'in Quest el iskeletinden, açı tablosundan 25 eklem kurar (el-test.mjs ve isaret-test.mjs kullanır).
import { pathToFileURL } from 'node:url'; import path from 'node:path'; import { EKLEM } from '../js/el/tani.js';
const LAB = process.env.LAB || '/home/user/lab', al = f => import(pathToFileURL(path.join(LAB, 'node_modules/iwer/lib/device/configs/hand', f)).href);
const { handPoseAngles: ACI } = await al('library.js'), { buildHandPose } = await al('builder.js'), { relaxedHandPose: R } = await al('relaxed.js'), { pinchHandPose: P } = await al('pinch.js');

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
// yuvarlak işaret: halka kapalı, öbür üçü açık (kimi dümdüz, kimi biraz gevşek)
Object.assign(POZ, { tamam: { ...ACI.ok, middle: { mcp: 8, pip: 14, dip: 8, yaw: 3 }, ring: { mcp: 4, pip: 10, dip: 6, yaw: 9 }, pinky: { mcp: 2, pip: 8, dip: 5, yaw: 14 } }, tamamGevsek: { ...ACI.ok, middle: { mcp: 22, pip: 30, dip: 15, yaw: 3 }, ring: { mcp: 15, pip: 22, dip: 12, yaw: 9 }, pinky: { mcp: 10, pip: 16, dip: 10, yaw: 14 } } });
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

export { topla, nk, birim, cap, yumusak, rasgele, ACI, POZ, karis, yerel, pozKaris, kare, el25 };
