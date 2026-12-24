// AYÇEKEN · dünya nesneleri: ay aynası, Med Çanı, fener taşı (kontrol noktası), yazıt taşı, Kör Burun'un tuz mührü.
// Hepsi kodla üretilir; her nesne en çok 2–5 çizim çağrısı. Görünüm her zaman G.durum'dan yeniden kurulabilir ('basla').
import * as THREE from '../vendor/three/three.module.min.js';
import { mergeGeometries } from '../vendor/three/addons/utils/BufferGeometryUtils.js';
import { ODUL, CANLI, BOLGE } from './veri.js';
import { gurultu } from './zemin.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, TAU = PI * 2;
const yum = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, sinir = (a, b, x) => Math.min(b, Math.max(a, x));
const aciFark = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };

/* ---------- geometri yardımcıları ---------- */
const R1 = new THREE.Color(), R2 = new THREE.Color();
// Vertex boyası: alttan üste renk geçişi + alta bakan yüzlerde koyuluk + ufak leke
function boya(g, alt, ust = alt, o = {}) {
  if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); g.deleteAttribute('uv1'); if (!g.attributes.normal) g.computeVertexNormals();
  g.computeBoundingBox(); const p = g.attributes.position, n = g.attributes.normal, y0 = o.y0 ?? g.boundingBox.min.y, y1 = o.y1 ?? g.boundingBox.max.y, c = new Float32Array(p.count * 3), sap = o.sap ?? .16;
  for (let i = 0; i < p.count; i++) { const t = yum((p.getY(i) - y0) / (y1 - y0 || 1)); R1.setHex(alt).lerp(R2.setHex(ust), t); const k = (.8 + .2 * n.getY(i)) * (1 - sap / 2 + sap * gurultu(p.getX(i) * 5 + 31, p.getZ(i) * 5 + p.getY(i) * 4 + 57)); c[i * 3] = R1.r * k; c[i * 3 + 1] = R1.g * k; c[i * 3 + 2] = R1.b * k; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
const birlestir = l => mergeGeometries(l, false);
const tasi = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); return g.translate(x, y, z); };
// Değişken kalınlıkta boru
function boru(noktalar, kalin, seg = 16, yan = 7) {
  const e = new THREE.CatmullRomCurve3(noktalar), F = e.computeFrenetFrames(seg), p = [], n = [], ix = [], a = V(0, 0, 0);
  for (let i = 0; i <= seg; i++) { const t = i / seg, m = e.getPointAt(t), r = typeof kalin === 'function' ? kalin(t) : kalin; for (let j = 0; j <= yan; j++) { const q = j / yan * TAU; a.copy(F.normals[i]).multiplyScalar(-Math.cos(q)).addScaledVector(F.binormals[i], Math.sin(q)).normalize(); n.push(a.x, a.y, a.z); p.push(m.x + a.x * r, m.y + a.y * r, m.z + a.z * r); } }
  const w = yan + 1; for (let i = 0; i < seg; i++) for (let j = 0; j < yan; j++) { const k = i * w + j; ix.push(k, k + w, k + 1, k + w, k + w + 1, k + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix); return g;
}
// Dilimli kabuk yelpazesi / halkası (xy düzleminde, önü +z). İki yüzlü.
function yelpaze({ r0, r1, a0 = 0, a1 = TAU, dilim = 14, kabar = .09, kubbe = .1, tirtik = .09, kalin = .05, ara = 6, halka = 5 }) {
  const p = [], ix = [], M = dilim * ara, w = M + 1;
  for (const yuz of [1, -1]) { const bas = p.length / 3; for (let i = 0; i <= halka; i++) for (let j = 0; j <= M; j++) { const t = i / halka, a = a0 + (a1 - a0) * j / M, d = Math.abs(Math.sin(j / ara * PI)), R = r0 + (r1 * (1 + tirtik * (d - .5)) - r0) * t; const z = (kubbe * Math.sin(t * PI * .62) + kabar * (d - .4) * t) + (yuz < 0 ? -kalin * (1 - t * .6) : 0); p.push(Math.cos(a) * R, Math.sin(a) * R, z); }
    for (let i = 0; i < halka; i++) for (let j = 0; j < M; j++) { const k = bas + i * w + j; yuz > 0 ? ix.push(k, k + w, k + 1, k + w, k + w + 1, k + 1) : ix.push(k, k + 1, k + w, k + w, k + 1, k + w + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const torna = (nk, yan = 28) => new THREE.LatheGeometry(nk.map(([x, y]) => new THREE.Vector2(x, y)), yan);
// Yamru yumru yuvarlak taş
function kaya(r, sy, tohum, ay = 2) { const g = new THREE.IcosahedronGeometry(r, ay), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (gurultu(x * 2.1 / r + tohum, z * 2.1 / r + y * 1.7 / r + tohum) - .5) * .3; p.setXYZ(i, x * k, y * k * sy, z * k); } g.computeVertexNormals();
  // yumuşak normal: konumdan
  const n = g.attributes.normal, a = V(0, 0, 0); for (let i = 0; i < p.count; i++) { a.set(p.getX(i), p.getY(i) / (sy * sy), p.getZ(i)).normalize().lerp(R3.set(n.getX(i), n.getY(i), n.getZ(i)), .35).normalize(); n.setXYZ(i, a.x, a.y, a.z); } return g; }
const R3 = V(0, 0, 0);
const midye = (x, y, z, r, ton = 0xd8d3c4) => boya(tasi(new THREE.ConeGeometry(r, r * 1.1, 6, 1), x, y, z), 0x7c7f86, ton);
const RENK = { pirinc: 0xd9a24e, pirincK: 0x7a4c2c, bronz: 0xb47b3e, tas: 0x8a8fa8, tasK: 0x3d4562, sedef: 0xf3dfe0, sedefK: 0xc98f9c, mercan: 0xff8f82, mercanK: 0xa93f57, inci: 0xfff3e4, patina: 0x4d9a8c, ahsap: 0x8c6148, ahsapK: 0x46343a };

/* ---------- dokular ---------- */
function tuval(w, h, f, renkli = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (renkli) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function evre(x, X, Y, r, k) { // ay evresi: k 0 yeni … 1 dolun
  x.beginPath(); x.arc(X, Y, r, -PI / 2, PI / 2); x.ellipse(X, Y, r * Math.abs(1 - 2 * k), r, 0, PI / 2, -PI / 2, k < .5); x.fill(); x.beginPath(); x.arc(X, Y, r, 0, TAU); x.stroke(); }
function aynaDeseni(x, S, cizgi) { x.save(); x.translate(S / 2, S / 2); x.strokeStyle = x.fillStyle = cizgi; x.lineCap = 'round'; x.lineWidth = S * .008;
  for (const r of [.455, .33]) { x.beginPath(); x.arc(0, 0, S * r, 0, TAU); x.stroke(); }
  for (let i = 0; i < 8; i++) { x.save(); x.rotate(i / 8 * TAU); x.translate(0, -S * .393); const k = i <= 4 ? i / 4 : (8 - i) / 4; if (i > 4) x.scale(-1, 1); evre(x, 0, 0, S * .036, k); x.restore(); x.save(); x.rotate((i + .5) / 8 * TAU); x.beginPath(); x.moveTo(0, -S * .355); x.lineTo(0, -S * .43); x.stroke(); x.restore(); }
  x.lineWidth = S * .011; x.beginPath(); x.arc(0, -S * .05, S * .15, PI * .32, PI * 1.32); x.stroke(); x.beginPath(); x.arc(S * .055, -S * .085, S * .125, PI * .45, PI * 1.2); x.stroke();
  for (let k = 0; k < 3; k++) { x.beginPath(); const y = S * (.12 + k * .052), g = S * (.22 - k * .045); for (let i = 0; i <= 40; i++) { const t = i / 40 * 2 - 1; x[i ? 'lineTo' : 'moveTo'](t * g, y + Math.sin(t * PI * (3 - k * .5)) * S * .014); } x.stroke(); }
  x.restore(); }
// Çan gövdesi deseni: üstte yapraklar, ortada ay evreleri ve gelgit dalgaları, altta balık sürüsü
function canDeseni(x, W, H, c, kal = 1) { x.strokeStyle = x.fillStyle = c; x.lineCap = x.lineJoin = 'round'; const cz = (y, k) => { x.lineWidth = k * kal; x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); };
  cz(H * .13, 5); cz(H * .3, 4); cz(H * .335, 2); cz(H * .66, 2); cz(H * .7, 4); cz(H * .885, 5); cz(H * .925, 2.5); x.lineWidth = 3 * kal;
  for (let i = 0; i < 16; i++) { const X = (i + .5) * W / 16, g = W / 36; x.beginPath(); x.moveTo(X - g, H * .29); x.quadraticCurveTo(X - g, H * .19, X, H * .15); x.quadraticCurveTo(X + g, H * .19, X + g, H * .29); x.stroke(); x.beginPath(); x.moveTo(X, H * .28); x.lineTo(X, H * .2); x.stroke(); }
  for (let i = 0; i < 6; i++) { const X = (i + .5) * W / 6; x.save(); x.translate(X, H * .46); if (i > 3) x.scale(-1, 1); evre(x, 0, 0, H * .085, [.12, .3, .55, 1, .55, .3][i]); x.restore(); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; x.beginPath(); x.moveTo(X + Math.cos(a) * H * .1, H * .46 + Math.sin(a) * H * .1); x.lineTo(X + Math.cos(a) * H * .118, H * .46 + Math.sin(a) * H * .118); x.stroke(); } }
  for (let k = 0; k < 2; k++) { x.lineWidth = (4 - k * 1.5) * kal; x.beginPath(); for (let i = 0; i <= 192; i++) { const X = i / 192 * W; x[i ? 'lineTo' : 'moveTo'](X, H * (.61 + k * .025) - Math.pow(Math.abs(Math.sin(i / 192 * PI * 12)), .7) * H * .035); } x.stroke(); }
  for (let i = 0; i < 12; i++) { const X = (i + .5) * W / 12, y = H * (.785 + (i % 2 ? .025 : -.02)), s = H * .052; x.lineWidth = 2.5 * kal; x.beginPath(); x.moveTo(X - s, y); x.quadraticCurveTo(X, y - s * .95, X + s, y); x.quadraticCurveTo(X, y + s * .95, X - s, y); x.lineTo(X - s * 1.6, y - s * .5); x.lineTo(X - s * 1.6, y + s * .5); x.closePath(); x.stroke(); x.beginPath(); x.arc(X + s * .45, y - s * .1, 2.2, 0, TAU); x.fill(); } }

export function kur(G) {
  const kok = new THREE.Group(); kok.name = 'nesne'; G.sahne.add(kok);
  const aynalar = [], canlar = {}, taslar = {}, yazitlar = [];
  const taban = (ek = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .08, ...ek });
  const mTas = taban({ roughness: .85, metalness: 0 }), mPirinc = taban({ roughness: .4, metalness: .35, emissive: 0x2a1608, emissiveIntensity: .5 }), mSedef = taban({ roughness: .32, metalness: .1, emissive: 0x3a2430, emissiveIntensity: .35 });
  const ekleKok = o => { const g = G.bolgeler[o.bolge]?.grup; return g ? [g, G.bolgeler[o.bolge]] : [kok, { x: 0, z: 0 }]; };
  const yakinMi = b => { const B = G.bolgeler[b]; return !B || B.uzak === undefined || B.uzak < 75; };
  const ip = {}; const uyar = (ad, yazi, o) => { if (G.t - (ip[ad] ?? -99) < 5) return; ip[ad] = G.t; G.arayuz?.bildir?.(yazi, { sure: 3, tur: 'uyari', ...o }); };
  const mGolge = m => { m.castShadow = true; m.receiveShadow = true; return m; };

  /* ===== ışık huzmesi ===== */
  const huzmeGeo = new THREE.CylinderGeometry(1, .42, 1, 20, 1, true).translate(0, .5, 0).rotateX(PI / 2);
  const huzmeMal = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: G.uniform.t, guc: { value: 0 }, renk: { value: new THREE.Color(0xffe7b0) }, boy: { value: 10 } },
    vertexShader: 'varying float u; varying vec3 n,v; varying float a; void main(){ u=position.z; a=atan(position.y,position.x); vec4 m=modelViewMatrix*vec4(position,1.); v=normalize(-m.xyz); n=normalize(normalMatrix*vec3(position.xy,0.)); gl_Position=projectionMatrix*m; }',
    fragmentShader: 'uniform float t,guc,boy; uniform vec3 renk; varying float u,a; varying vec3 n,v; void main(){ float k=pow(abs(dot(normalize(n),normalize(v))),2.2); float ser=.75+.25*sin(a*5.+t*.7)*sin(a*3.-t*.43+u*3.); float son=smoothstep(0.,.02,u)*(1.-smoothstep(.55,1.,u)); float akis=.82+.18*sin(u*boy*1.3-t*3.); gl_FragColor=vec4(renk*k*ser*akis*son*guc,1.); }' });

  /* ===== ay aynası ===== */
  let AG = null;
  function aynaGeo() {
    if (AG) return AG; const g = [], P = RENK, pr = [], s = [];
    // taş kaide: yosunlu, dilimli
    g.push(boya(torna([[0, .5], [.34, .5], [.42, .44], [.4, .36], [.52, .3], [.66, .24], [.7, .1], [.86, .02], [.9, -.2], [.8, -.7], [0, -.7]].reverse(), 18), P.tasK, 0xa7abc0, { y0: -.3, y1: .5 }));
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .2; g.push(boya(tasi(kaya(.13, .7, i * 3.1, 1), Math.cos(a) * .72, .14, Math.sin(a) * .72), 0x51607a, i % 3 ? 0x9aa3b8 : 0x6fa37c)); }
    for (let i = 0; i < 8; i++) { const a = i * 2.4; g.push(midye(Math.cos(a) * .55, .3 + (i % 2) * .05, Math.sin(a) * .55, .05 + (i % 3) * .015)); }
    // pirinç boyunduruk: hilal gibi iki kol
    const kol = [], Y = 1.75, Rk = 1.12; for (let i = 0; i <= 10; i++) { const a = -PI - .12 + (PI + .24) * i / 10; kol.push(V(Math.cos(a) * Rk, Y + Math.sin(a) * Rk, 0)); }
    pr.push(boya(boru(kol, t => .045 + .075 * Math.sin(t * PI) ** .8, 40, 8), P.pirincK, P.pirinc, { y0: .5, y1: 1.7 }), boya(torna([[.2, .46], [.24, .52], [.12, .6], [.17, .68], [.1, .74], [0, .75]], 14), P.pirincK, P.pirinc));
    for (const s1 of [-1, 1]) { pr.push(boya(tasi(torna([[0, -.09], [.13, -.09], [.15, 0], [.1, .08], [.05, .16], [0, .17]], 12), s1 * Rk, Y, 0, 0, 0, -s1 * PI / 2), P.pirincK, P.pirinc));
      // kıvrım: dalga salyangozu
      const sp = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * PI * 2.9, r = .3 * (1 - i / 17); sp.push(V(s1 * (.36 + Math.cos(a - PI / 2) * r * -1), .82 + Math.sin(a - PI / 2) * r, .04)); } pr.push(boya(boru(sp, t => .05 * (1 - t * .55), 34, 6), P.pirincK, 0xf0c274)); }
    const govde = birlestir([...g, ...pr]);
    // sedef çerçeve
    s.push(boya(yelpaze({ r0: .66, r1: .98, dilim: 16, kabar: .085, kubbe: .12, kalin: .09, ara: 6, halka: 4 }), P.sedefK, P.sedef, { y0: -.95, y1: .8, sap: .1 }));
    s.push(boya(new THREE.TorusGeometry(.67, .05, 8, 44).translate(0, 0, .09), P.pirincK, P.pirinc)); s.push(boya(new THREE.TorusGeometry(.5, .06, 6, 30).translate(0, 0, -.12), P.pirincK, P.bronz)); s.push(boya(tasi(new THREE.SphereGeometry(.68, 24, 8, 0, TAU, 0, PI * .5).scale(1, .24, 1), 0, 0, -.02, -PI / 2), 0x5b3a2c, P.bronz));
    for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * TAU; if (i % 2) s.push(boya(new THREE.IcosahedronGeometry(.05, 1).translate(Math.cos(a) * .82, Math.sin(a) * .82, .17), 0xd9b9c4, P.inci, { sap: .02 })); }
    // tepe hilali
    const hl = []; for (let i = 0; i <= 8; i++) { const a = PI * .28 + PI * 1.44 * i / 8 + PI / 2 + PI * .0; hl.push(V(Math.cos(a + PI) * .15, 1.12 - Math.sin(a) * .15 * -1, .02)); } s.push(boya(boru(hl, t => .012 + .04 * Math.sin(t * PI), 18, 6), P.pirinc, 0xffe0a0));
    const yuz = new THREE.CircleGeometry(.66, 40); const p = yuz.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .1 + .05 * (1 - (p.getX(i) ** 2 + p.getY(i) ** 2) / .44)); yuz.computeVertexNormals();
    const renk = tuval(256, 256, (x, S) => { const d = x.createRadialGradient(S * .4, S * .35, S * .02, S / 2, S / 2, S * .55); d.addColorStop(0, '#c9dcf2'); d.addColorStop(.45, '#6f8fb8'); d.addColorStop(1, '#2c4470'); x.fillStyle = d; x.fillRect(0, 0, S, S); x.globalAlpha = .16; x.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(S * (.1 + i * .22), S); x.lineTo(S * (.45 + i * .22), 0); x.lineTo(S * (.52 + i * .24), 0); x.lineTo(S * (.17 + i * .26), S); x.fill(); } x.globalAlpha = 1; aynaDeseni(x, S, '#1c2f55'); });
    const isil = tuval(256, 256, (x, S) => { x.fillStyle = '#000'; x.fillRect(0, 0, S, S); const d = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S * .5); d.addColorStop(0, '#6a6a6a'); d.addColorStop(.7, '#383838'); d.addColorStop(1, '#1c1c1c'); x.fillStyle = d; x.fillRect(0, 0, S, S); aynaDeseni(x, S, '#fff'); });
    return AG = { govde, cerceve: birlestir(s), yuz, renk, isil };
  }
  function ayna(o) {
    const g = aynaGeo(), [ust, B] = ekleKok(o), grup = new THREE.Group(); grup.position.set(o.x - B.x, o.y, o.z - B.z); grup.rotation.y = o.yon || 0; ust.add(grup);
    const govde = mGolge(new THREE.Mesh(g.govde, mPirinc)), tabak = new THREE.Group(), cer = mGolge(new THREE.Mesh(g.cerceve, mSedef)); tabak.position.y = 1.75; tabak.rotation.x = -.3;
    const mal = new THREE.MeshStandardMaterial({ map: g.renk, emissiveMap: g.isil, emissive: 0x9cc4ff, emissiveIntensity: .7, roughness: .18, metalness: .25 }), yuz = new THREE.Mesh(g.yuz, mal); tabak.add(cer, yuz);
    const huz = new THREE.Mesh(huzmeGeo, huzmeMal()); huz.visible = false; huz.renderOrder = 5; huz.frustumCulled = false; huz.position.z = .12; tabak.add(huz); grup.add(govde, tabak);
    const a = { ...o, id: `${o.bolge}-${o.no}`, yandi: false, k: 0, sars: 0, grup, tabak, mal, huz, yon0: o.yon || 0, yonH: o.yon || 0, egH: -.3 };
    G.fizik.silindir({ x: o.x, z: o.z, r: .72, y0: o.y - 1, y1: o.y + .5, kameraGecer: true, tur: 'tas' }); G.fizik.silindir({ x: o.x, z: o.z, r: .5, y0: o.y + .5, y1: o.y + 2.75, kameraGecer: true, tur: 'metal' });
    // kapalı yerdeki ayna: giris { x, z, ust (tavan), ic(x, z) → içeride mi } bölgeye göre yerel; görev işareti dışarıdayken aynayı değil kapıyı gösterir
    if (o.giris) { const q = o.giris, x = B.x + q.x, z = B.z + q.z; a.giris = { x, z, y: q.y ?? G.fizik.yukseklik(x, z), icinde: p => p.y < q.ust && q.ic(p.x - B.x, p.z - B.z) }; }
    a.isik = G.gok?.isik?.({ x: o.x, y: o.y + 1.9, z: o.z, renk: 0xa9cdff, guc: .35, menzil: 6, titre: .2 });
    a.hedef = { pos: V(o.x, o.y + 1.75, o.z), r: 1.15, h: 2, tur: 'ayna', aktif: true, kilit: true, hasarAl(m, yon, kaynak) {
      if (a.yandi) return false; a.sars = 1; if (kaynak !== 'ay' && kaynak !== 'dolunay') { uyar('ayna', 'Bu ayna yalnızca ay ışığıyla uyanır.', { alt: `Dolun'u fırlat: {at}` }); G.ses?.cal?.('isabetsiz', { pos: a.hedef.pos, guc: .4 }); return false; } yakAyna(a); return true; } };
    G.hedefler.push(a.hedef); aynalar.push(a); return a;
  }
  const _d = V(0, 0, 0);
  // Yanan ayna çanın üstündeki göğe döner; üç huzme orada buluşur
  function aynaHedefi(a) { const c = canlar[a.bolge]; if (!c) { a.yonH = a.yon0; a.egH = -.9; a.huz.scale.set(1.3, 1.3, 26); return; } _d.set(c.x - a.x, c.y + 11 - (a.y + 1.75), c.z - a.z); const y = Math.hypot(_d.x, _d.z), L = _d.length(); a.yonH = Math.atan2(_d.x, _d.z); a.egH = -Math.min(1.35, Math.atan2(_d.y, y)); a.huz.scale.set(1.1, 1.1, L * 1.12); a.huz.material.uniforms.boy.value = L; }
  function aynaGorunum(a) { a.isik?.sil?.(); a.isik = G.gok?.isik?.({ x: a.x, y: a.y + 1.9, z: a.z, renk: a.yandi ? 0xffe2a8 : 0xa9cdff, guc: a.yandi ? 1.5 : .35, menzil: a.yandi ? 13 : 6, titre: .15 }); a.hedef.aktif = !a.yandi; if (a.yandi) aynaHedefi(a); else { a.yonH = a.yon0; a.egH = -.3; } }
  // uzak (yalnız çevrim içi): işi bir arkadaş yaptı → { kim, uzakta: burada değilim, sessiz }
  function yakAyna(a, uzak) {
    a.yandi = true; G.durum.aynalar[a.id] = true; aynaGorunum(a); if (!uzak?.uzakta) { G.efekt?.patlat?.(a.hedef.pos, 'ay'); G.efekt?.halka?.(a.hedef.pos, 0xffe2a8, 4); } if (!uzak) G.giris?.titret?.(60, .5);
    const n = aynaSay(a.bolge); G.yay('ayna', { id: a.id, bolge: a.bolge, no: a.no, ...n, uzak }); const c = canlar[a.bolge]; if (c && n.yanan >= n.toplam && !c.acik) kafesAc(c, uzak); }
  const aynaSay = b => { let yanan = 0, toplam = 0; for (const a of aynalar) if (a.bolge === b) { toplam++; if (a.yandi) yanan++; } return { yanan, toplam }; };
  function aynaGuncelle(a, dt, t) {
    a.k += ((a.yandi ? 1 : 0) - a.k) * Math.min(1, dt * (a.yandi ? 1.3 : 6)); a.sars = Math.max(0, a.sars - dt * 1.4); const s = Math.sin(t * 26) * a.sars * a.sars * .12;
    a.grup.rotation.y += aciFark(a.grup.rotation.y, a.yonH) * Math.min(1, dt * 1.7); a.tabak.rotation.x += (a.egH - a.tabak.rotation.x) * Math.min(1, dt * 1.7); a.tabak.rotation.z = s;
    const nab = Math.sin(t * 1.7 + a.no * 2) * .5 + .5; a.mal.emissiveIntensity = .55 + nab * nab * .5 + a.k * 1.7; a.mal.emissive.setHex(0x9cc4ff).lerp(R1.setHex(0xffe6b4), a.k);
    a.huz.visible = a.k > .05; a.huz.material.uniforms.guc.value = yum(a.k * 1.6 - .4) * .5; }

  /* ===== Med Çanı ===== */
  const KAB = 12, CY = .42; let CG = null; const cam3 = [0xffffff];
  function canGeo() {
    if (CG) return CG; const P = RENK, s = [], f = [], k = [], ic = [];
    // kaide: iki kademe, kenarında kabuk kabartmaları
    s.push(boya(torna([[0, -1.8], [3.95, -1.8], [4, -.2], [3.98, .1], [3.86, .18], [3.3, .18], [3.24, .24], [3.24, .34], [3.12, CY], [2.5, CY], [2.44, CY - .03], [2.3, CY - .03], [2.24, CY], [0, CY]], 48), P.tasK, 0xb3b3c6, { y0: -.6, y1: CY }));
    for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; s.push(boya(tasi(yelpaze({ r0: .02, r1: .3, a0: .25, a1: PI - .25, dilim: 5, ara: 2, halka: 2, kubbe: .05, kabar: .03 }), Math.sin(a) * 3.97, -.2, Math.cos(a) * 3.97, -.05, a), 0x59607c, 0xd6c9ce)); }
    for (let i = 0; i < 22; i++) { const a = i * 2.399, r = 3.45 + (i % 4) * .13; s.push(midye(Math.sin(a) * r, .2, Math.cos(a) * r, .05 + (i % 3) * .02)); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; s.push(boya(tasi(new THREE.CylinderGeometry(.09, .11, .05, 8), Math.sin(a) * 2.75, CY + .015, Math.cos(a) * 2.75), P.pirincK, P.pirinc)); }
    // iki boynuz direk: yontma sürüklenme odunu, pirinç kuşaklı; tepede birbirine değen hilal
    for (const y of [-1, 1]) { const n = [V(y * 2.85, CY - .2, 0), V(y * 3.12, 1.6, 0), V(y * 2.75, 3.3, 0), V(y * 1.75, 4.55, 0), V(y * .55, 5.05, 0), V(y * -.12, 5.75, y * .12)], e = new THREE.CatmullRomCurve3(n);
      f.push(boya(boru(n, t => .34 * (1 - t) ** .8 + .035, 34, 10), P.ahsapK, 0xc79b78, { y0: 0, y1: 5 })); for (const t of [.05, .24, .47, .68, .83]) { const p = e.getPointAt(t), d = e.getTangentAt(t), h = new THREE.CylinderGeometry(1, 1, .13, 14, 1), r = .34 * (1 - t) ** .8 + .08; h.scale(r, 1, r); h.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d)); f.push(boya(h.translate(p.x, p.y, p.z), P.pirincK, P.pirinc)); }
      f.push(boya(tasi(kaya(.52, .55, y * 4 + 9), y * 2.88, CY + .1, 0), P.tasK, 0xa0a4ba));
      const m = []; for (let i = 0; i < 5; i++) { const p = e.getPointAt(.12 + i * .13); m.push(boya(tasi(kaya(.1, .8, i, 1), p.x + (i % 2 ? .2 : -.18), p.y, .2), 0x3f7f63, 0x7fc08a)); } f.push(...m); }
    f.push(boya(boru([V(-1.9, 4.42, 0), V(-.9, 4.2, 0), V(0, 4.12, 0), V(.9, 4.2, 0), V(1.9, 4.42, 0)], t => .1 + .07 * Math.sin(t * PI), 18, 9), P.ahsapK, 0xb98a68));
    for (let i = 0; i < 7; i++) f.push(boya(new THREE.TorusGeometry(.19, .035, 5, 14).rotateY(PI / 2).translate(-.27 + i * .09, 4.12, 0), 0x8d7350, 0xd9c294));
    // çanın kendisi (asılma noktası 0; ağız −2.55)
    const pr = [[1.42, -2.55], [1.4, -2.45], [1.27, -2.3], [1.14, -2.05], [1.03, -1.7], [.96, -1.3], [.9, -.95], [.78, -.68], [.52, -.5], [.2, -.44], [0, -.43]].map(a => V(a[0], a[1], 0)), eg = new THREE.CatmullRomCurve3(pr).getSpacedPoints(26).map(p => new THREE.Vector2(Math.max(0, p.x), p.y)), dis = new THREE.LatheGeometry(eg, 40);
    ic.push(boya(torna([[0, -.55], [.45, -.6], [.7, -.8], [.82, -1.1], [.9, -1.6], [1.02, -2.05], [1.2, -2.4], [1.34, -2.56], [1.43, -2.56], [1.46, -2.5], [1.42, -2.44]].reverse(), 32), 0x6b4426, 0x2c2430, { y0: -2.6, y1: -1.2 }));
    ic.push(boya(new THREE.TorusGeometry(.2, .065, 7, 16).translate(0, -.2, 0), P.pirincK, P.pirinc), boya(new THREE.TorusGeometry(.15, .05, 7, 14).rotateY(PI / 2).translate(0, -.02, 0), P.pirincK, P.pirinc)); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ic.push(boya(boru([V(Math.cos(a) * .12, -.3, Math.sin(a) * .12), V(Math.cos(a) * .36, -.3, Math.sin(a) * .36), V(Math.cos(a) * .42, -.48, Math.sin(a) * .42)], .045, 6, 5), P.pirincK, P.pirinc)); }
    ic.push(boya(new THREE.CylinderGeometry(.045, .06, 1.75, 7).translate(0, -1.5, 0), 0x5b3a2c, 0x8b6238), boya(new THREE.SphereGeometry(.2, 14, 10).scale(1, 1.25, 1).translate(0, -2.45, 0), P.pirincK, P.pirinc));
    // kafes kaburgası: mercan dalı, pirinç yaka, inci uç. Yerel −z dışarı, +z merkeze
    const km = [V(0, 0, 0), V(0, .8, -.24), V(0, 1.9, -.3), V(0, 2.9, .06), V(0, 3.45, .8), V(0, 3.62, 1.62)], ke = new THREE.CatmullRomCurve3(km);
    k.push(boya(boru(km, t => .125 * (1 - t * .55), 26, 7), P.mercanK, 0xffc0a8, { y0: 0, y1: 3.6 })); for (let i = 0; i < 9; i++) { const t = .13 + i * .092, p = ke.getPointAt(t), y = i % 2 ? 1 : -1, L = .42 * (1 - t * .5), c = [p, V(p.x + y * L * .55, p.y + L * .35, p.z - .08), V(p.x + y * L * .8, p.y + L, p.z - .02)]; k.push(boya(boru(c, q => .06 * (1 - q * .5), 6, 5), P.mercan, 0xffd9c2)); k.push(boya(new THREE.IcosahedronGeometry(.055, 1).translate(c[2].x, c[2].y, c[2].z), 0xffd9c2, 0xfff0e0)); }
    k.push(boya(torna([[.26, -.12], [.27, .04], [.2, .1], [.22, .16], [.15, .22], [0, .22]], 10), P.pirincK, P.pirinc)); k.push(boya(tasi(torna([[.11, -.12], [.13, 0], [.06, .1]], 9), 0, 3.6, 1.55, PI / 2), P.pirincK, P.pirinc)); k.push(boya(new THREE.IcosahedronGeometry(.115, 2).translate(0, 3.63, 1.75), 0xe7c4cd, P.inci, { sap: .02 }));
    const W = 512, H = 256; const renk = tuval(W, H, x => { const d = x.createLinearGradient(0, 0, 0, H); d.addColorStop(0, '#8c5a31'); d.addColorStop(.35, '#c08748'); d.addColorStop(.75, '#d39a55'); d.addColorStop(1, '#f0c37a'); x.fillStyle = d; x.fillRect(0, 0, W, H); for (let i = 0; i < 90; i++) { const X = (Math.sin(i * 91.7) * .5 + .5) * W, y = (Math.sin(i * 37.3) * .5 + .5) * H, r = 5 + (i % 7) * 4; for (const q of [0, W, -W]) { const c = x.createRadialGradient(X + q, y, 0, X + q, y, r); c.addColorStop(0, i % 3 ? 'rgba(70,150,135,.26)' : 'rgba(70,32,20,.25)'); c.addColorStop(1, 'rgba(70,150,135,0)'); x.fillStyle = c; x.fillRect(X + q - r, y - r, r * 2, r * 2.6); } } canDeseni(x, W, H, 'rgba(62,140,128,.6)', 2.1); canDeseni(x, W, H, '#5a3420', 1); });
    const kab = tuval(W, H, x => { x.fillStyle = '#777'; x.fillRect(0, 0, W, H); canDeseni(x, W, H, '#d8d8d8', 2); canDeseni(x, W, H, '#222', .9); }, false), isil = tuval(W, H, x => { x.fillStyle = '#000'; x.fillRect(0, 0, W, H); canDeseni(x, W, H, '#3a3a3a', 2.6); canDeseni(x, W, H, '#fff', .9); });
    for (const t of [renk, kab, isil]) { t.wrapS = THREE.RepeatWrapping; t.repeat.set(2, -1); t.offset.y = 1; }
    const inciler = new THREE.IcosahedronGeometry(.17, 2);
    return CG = { sabit: birlestir([...s, ...f]), dis, ic: birlestir(ic), kaburga: birlestir(k), renk, kab, isil, inciler };
  }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = V(1, 1, 1), _p = V(0, 0, 0);
  function can(o) {
    const g = canGeo(), [ust, B] = ekleKok(o), grup = new THREE.Group(); grup.position.set(o.x - B.x, o.y, o.z - B.z); grup.rotation.y = o.yon || 0; ust.add(grup);
    const mal = new THREE.MeshStandardMaterial({ map: g.renk, bumpMap: g.kab, bumpScale: 2.2, emissiveMap: g.isil, emissive: 0xffd08a, emissiveIntensity: .12, roughness: .36, metalness: .42, side: THREE.DoubleSide });
    const sal = new THREE.Group(); sal.position.y = 4.05; sal.add(mGolge(new THREE.Mesh(g.dis, mal)), new THREE.Mesh(g.ic, mPirinc)); const kaf = new THREE.InstancedMesh(g.kaburga, mSedef, KAB); kaf.castShadow = true; kaf.frustumCulled = false;
    const inc = new THREE.InstancedMesh(g.inciler, new THREE.MeshBasicMaterial(), 3); for (let i = 0; i < 3; i++) { const a = (i - 1) * .13; inc.setMatrixAt(i, _m.makeTranslation(Math.sin(a) * 3.55, .32, Math.cos(a) * 3.55)); inc.setColorAt(i, R1.setHex(0x44506e)); }
    grup.add(mGolge(new THREE.Mesh(g.sabit, mTas)), sal, kaf, inc);
    const c = { ...o, grup, sal, kaf, inc, mal, acik: false, caldi: false, k: -1, kH: 0, sw: 0, swT: 0, swY: 0, sonVur: -9, n: 0, isilti: 0 };
    const F = G.fizik; F.silindir({ x: o.x, z: o.z, r: 3.9, y0: o.y - 2, y1: o.y + .18 }); F.silindir({ x: o.x, z: o.z, r: 3.2, y0: o.y - 2, y1: o.y + CY }); F.silindir({ x: o.x, z: o.z, r: 1.15, y0: o.y + 1.5, y1: o.y + 3.6, tur: 'metal', kameraGecer: true });
    for (const y of [-1, 1]) F.silindir({ x: o.x + Math.cos(grup.rotation.y) * 2.95 * y, z: o.z - Math.sin(grup.rotation.y) * 2.95 * y, r: .42, y0: o.y, y1: o.y + 4, tur: 'ahsap', kameraGecer: true });
    c.engel = F.silindir({ x: o.x, z: o.z, r: 2.2, y0: o.y, y1: o.y + 4.3, tur: 'tas', kameraGecer: true });
    c.isik = G.gok?.isik?.({ x: o.x, y: o.y + 2.6, z: o.z, renk: 0xffc27a, guc: .3, menzil: 9, titre: .1 });
    c.hedef = { pos: V(o.x, o.y + 2.35, o.z), r: 1.6, h: 2.6, tur: 'can', aktif: true, kilit: false, hasarAl(m, yon) {
      if (G.t - c.sonVur < .45) return false; c.sonVur = G.t; if (!c.acik) { const n = aynaSay(c.bolge); c.sw = Math.max(c.sw, .035); c.swT = 0; uyar('kafes', 'Çan mercan kafesin içinde uyuyor.', { alt: `Ay aynalarını yak: ${n.yanan}/${n.toplam}` }); G.ses?.cal?.('isabetsiz', { pos: c.hedef.pos, guc: .5, perde: .7 }); return false; } calCan(c, yon); return true; } };
    G.hedefler.push(c.hedef); canlar[o.bolge] = c; kafesCiz(c, 0); return c;
  }
  function kafesCiz(c, k) { if (Math.abs(k - c.k) < .0005) return; c.k = k; for (let i = 0; i < KAB; i++) { const y = i < KAB / 2, a = (y ? 0 : PI) + (-.98 + (i % (KAB / 2)) * .392), g = yum(k * 1.5 - (i % 3) * .22), s = 1 - g * .42; _e.set(-g * 1.22, a + PI, 0, 'YXZ'); _q.setFromEuler(_e); _p.set(Math.sin(a) * (2.02 + g * .35), CY + .1 - g * .06, Math.cos(a) * (2.02 + g * .35)); c.kaf.setMatrixAt(i, _m.compose(_p, _q, _s.setScalar(s))); } _s.setScalar(1); c.kaf.instanceMatrix.needsUpdate = true; }
  function kafesDurum(c, acik) { c.acik = acik; c.kH = acik ? 1 : 0; c.hedef.kilit = acik && !c.caldi; if (acik && c.engel) { G.fizik.sil(c.engel); c.engel = null; } if (!acik && !c.engel) c.engel = G.fizik.silindir({ x: c.x, z: c.z, r: 2.2, y0: c.y, y1: c.y + 4.3, tur: 'tas', kameraGecer: true }); }
  function kafesAc(c, uzak) { kafesDurum(c, true); if (!uzak?.uzakta) setTimeout0(.9, () => { G.kamera?.odakla?.(V(c.x, c.y + 2.4, c.z), 2.6, { mesafe: 10 }); G.efekt?.patlat?.(V(c.x, c.y + 3.5, c.z), 'tuz'); G.kamera?.sarsi?.(.25, .8); }); G.yay('kafes', { bolge: c.bolge, uzak }); }
  const bek = []; const setTimeout0 = (s, f) => bek.push({ s, f }); // oyun saatiyle bekletme
  function calCan(c, yon, uzak) {
    c.swT = 0; c.sw = .34; c.swY = yon ? Math.atan2(yon.x, yon.z) - c.grup.rotation.y : 0; c.isilti = 1; dalgaBaslat(c); if (!uzak?.uzakta) { G.kamera?.sarsi?.(.35, .7); G.giris?.titret?.(240, .8); G.efekt?.patlat?.(c.hedef.pos, 'ay'); G.su?.sicrat?.(c.x + 5, c.z, 1.5); }
    if (c.caldi) { G.ses?.cal?.('can', { pos: c.hedef.pos, guc: .6 }); return; }
    c.caldi = true; c.hedef.kilit = false; const D = G.durum; D.canlar[c.bolge] = true; const y = ODUL[c.bolge]; if (y) D.yetenek[y] = true; if (G.mod !== 'olum') doldur(); canGorunum(c); G.yay('can', { bolge: c.bolge, yetenek: y, uzak }); kapiYenile(true); }
  function canGorunum(c) { c.isik?.sil?.(); c.isik = G.gok?.isik?.({ x: c.x, y: c.y + 2.6, z: c.z, renk: 0xffcf8a, guc: c.caldi ? 2 : c.acik ? .9 : .3, menzil: c.caldi ? 20 : 9, titre: .1 }); }
  function doldur() { const D = G.durum; G.oyuncu?.iyilestir?.(99); D.can = D.canMax; if (G.oyuncu) G.oyuncu.nefes = 1; G.yay('saglik', { can: D.can }); }
  function canGuncelle(c, dt, t) {
    if (c.acik && c.k < 1) { c.gec = (c.gec ?? 0) + dt; if (c.gec > .9) kafesCiz(c, Math.min(1, c.k + dt * .42)); } c.swT += dt; const A = c.sw * Math.exp(-c.swT * .42), a = Math.sin(c.swT * 2.55) * A + Math.sin(t * .6) * .008; c.sal.rotation.x = Math.cos(c.swY) * a; c.sal.rotation.z = -Math.sin(c.swY) * a;
    c.isilti = Math.max(0, c.isilti - dt * .22); c.mal.emissiveIntensity = .12 + (c.acik ? .35 + Math.sin(t * 2.2) * .18 : 0) * (c.caldi ? .6 : 1.5) + (c.caldi ? .7 : 0) + c.isilti * 1.2;
    const n = aynaSay(c.bolge); if (n.yanan !== c.n) { c.n = n.yanan; for (let i = 0; i < 3; i++) c.inc.setColorAt(i, R1.setHex(i < c.n * 3 / Math.max(1, n.toplam) ? 0xffe9b8 : 0x44506e)); c.inc.instanceColor.needsUpdate = true; } }
  // Yayılan ses halkaları (ortak havuz)
  const halkaGeo = new THREE.RingGeometry(.86, 1, 72, 1).rotateX(-PI / 2), halkalar = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(halkaGeo, new THREE.MeshBasicMaterial({ color: 0xffe0a4, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); m.visible = false; m.t = 9; kok.add(m); halkalar.push(m); }
  const sutun = new THREE.Mesh(huzmeGeo, huzmeMal()); sutun.rotation.x = -PI / 2; sutun.visible = false; sutun.frustumCulled = false; sutun.scale.set(2.4, 2.4, 60); sutun.t = 9; kok.add(sutun);
  function dalgaBaslat(c) { halkalar.forEach((m, i) => { m.position.set(c.x, c.y + 2 + i * .12, c.z); m.t = -i * .42; m.R = c.caldi ? 14 : 58; }); if (!c.caldi) { sutun.position.set(c.x, c.y + 3, c.z); sutun.t = 0; } }

  /* ===== fener taşı (kontrol) ===== */
  let TG = null; function tasGeo() {
    if (TG) return TG; const P = RENK, s = [], y = [];
    s.push(boya(tasi(kaya(.68, .5, 1.3), 0, .16, 0), P.tasK, 0x9197b0), boya(tasi(kaya(.5, .62, 5.2), .04, .62, 0), 0x4b5574, 0xa9adc2), boya(tasi(kaya(.35, .5, 8.8), -.03, 1.02, .02), 0x5c6687, 0xc3c3d2)); for (let i = 0; i < 7; i++) { const a = i * .9 + .4; s.push(boya(tasi(kaya(.13 + (i % 3) * .04, .6, i * 2.7, 1), Math.cos(a) * .72, .05, Math.sin(a) * .72), 0x4a5474, i % 2 ? 0x74a884 : 0x9aa2ba)); }
    s.push(boya(torna([[.24, 1.13], [.26, 1.19], [.17, 1.23], [.2, 1.28], [.13, 1.31], [0, 1.31]], 14), P.pirincK, P.pirinc));
    // fenerin pirinç kafesi: üç kol, tepede kabuk külah
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + PI / 2, u = r => [Math.sin(a) * r, Math.cos(a) * r]; const n = [[.12, 1.29], [.34, 1.45], [.36, 1.7], [.2, 1.95], [.05, 2.05]].map(([r, h]) => { const [x, z] = u(r); return V(x, h, z); }); s.push(boya(boru(n, .026, 12, 5), P.pirincK, P.pirinc)); }
    s.push(boya(torna([[.36, 1.9], [.33, 1.96], [.2, 2.06], [.1, 2.2], [.03, 2.34], [0, 2.35]], 18), 0xb9627a, 0xffe1d6)); s.push(boya(new THREE.TorusGeometry(.355, .028, 6, 24).rotateX(PI / 2).translate(0, 1.91, 0), P.pirincK, P.pirinc)); s.push(boya(new THREE.IcosahedronGeometry(.055, 1).translate(0, 2.38, 0), P.inci));
    // ışıyan parçalar: ay küresi + gövdedeki sarmal gravür
    y.push(new THREE.IcosahedronGeometry(.215, 3).translate(0, 1.64, 0)); const yuzey = (x, h) => .5 * Math.sqrt(Math.max(.02, 1 - (x / .56) ** 2 - ((h - .6) / .42) ** 2)) + .06; const sp = []; for (let i = 0; i <= 22; i++) { const a = i / 22 * PI * 3.6, r = .02 + .21 * i / 22, X = Math.cos(a) * r, h = .62 + Math.sin(a) * r; sp.push(V(X, h, yuzey(X, h))); } y.push(boru(sp, .016, 60, 5)); for (let i = -1; i <= 1; i++) y.push(new THREE.IcosahedronGeometry(.032, 1).translate(i * .13, .26, .6 - Math.abs(i) * .02));
    return TG = { sabit: birlestir(s), isil: birlestir(y.map(g => { if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); return g; })) };
  }
  function kontrol(o) {
    const g = tasGeo(), [ust, B] = ekleKok(o), grup = new THREE.Group(); grup.position.set(o.x - B.x, o.y, o.z - B.z); grup.rotation.y = o.yon || 0; ust.add(grup); const mal = new THREE.MeshStandardMaterial({ color: 0x33415f, emissive: 0x7fa8e0, emissiveIntensity: .25, roughness: .3 }); grup.add(mGolge(new THREE.Mesh(g.sabit, mPirinc)), new THREE.Mesh(g.isil, mal));
    const s = { ...o, grup, mal, yandi: false, k: 0, icerde: false, yeni: 0 }; G.fizik.silindir({ x: o.x, z: o.z, r: .68, y0: o.y - 1, y1: o.y + 2.2, kameraGecer: true }); taslar[o.id] = s; tasIsik(s);
    G.gorev?.etkilesimler?.push({ x: o.x, y: o.y, z: o.z, r: 2.4, yazi: 'Dinlen', tur: 'kontrol', is: () => dinlen(s) }); return s; }
  function tasIsik(s) { s.isik?.sil?.(); s.isik = G.gok?.isik?.({ x: s.x, y: s.y + 1.65, z: s.z, renk: s.yandi ? 0xffb765 : 0x86a8e6, guc: s.yandi ? 1.5 : .2, menzil: s.yandi ? 13 : 5, titre: s.yandi ? .25 : 0 }); }
  function dinlen(s, sessiz) { const D = G.durum, ilk = !(D.gorev.fener ??= {})[s.id]; D.gorev.fener[s.id] = 1; D.kontrol = s.id; if (!s.yandi) { s.yandi = true; tasIsik(s); } s.yeni = 1; doldur(); _p.set(s.x, s.y + 1.64, s.z); G.efekt?.patlat?.(_p, 'sifa'); G.efekt?.halka?.(_p, 0xffc27a, 3); G.arayuz?.bildir?.(ilk ? 'Fener taşı yandı' : 'Dinlendin', { alt: 'Canın doldu, yolculuğun kaydedildi.', sure: 2.6, tur: 'kayit' }); G.yay('kontrol', { id: s.id, ilk, sessiz }); }
  // Taşın önünde, engelsiz ve düz bir durak bul
  const bos = (x, z, y, r = .55) => { let b = true; G.fizik.yakin(x, z, r, c => { if (c.gecirgen || !G.fizik.icinde(c, x, z, r)) return; const u = G.fizik.ustY(c, x, z), a = c.tip === 'sil' ? c.y0 : c.y - c.hy; if (u > y + .5 && a < y + 1.6) b = false; }); return b; };
  function duzYer(o, uzak, bas = 0, fark = .7) { for (const r of [uzak, uzak + .8, uzak + 1.8]) for (const d of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.2, -2.2, 2.8, -2.8]) { const a = (o.yon || 0) + bas + d, x = o.x + Math.sin(a) * r, z = o.z + Math.cos(a) * r, y = G.fizik.zemin(x, z, o.y + .6).y; if (Math.abs(y - o.y) < fark && bos(x, z, y)) return { x, y, z, yon: a }; } return null; }
  function kontrolYeri(id) { const s = taslar[id]; return s ? duzYer(s, 1.7) || { x: s.x + Math.sin(s.yon || 0) * 1.6, z: s.z + Math.cos(s.yon || 0) * 1.6, y: s.y, yon: s.yon || 0 } : null; }

  /* ===== yazıt taşı ===== */
  let yz = null; function yazitKur(liste) { // [{id,x,y,z,yon}] → iki örnekli mesh
    if (!liste.length) return; const P = RENK, s = [], y = [], sl = new THREE.Shape(); sl.moveTo(-.42, -.3); sl.lineTo(-.46, .85); sl.quadraticCurveTo(-.42, 1.28, 0, 1.36); sl.quadraticCurveTo(.4, 1.3, .47, .8); sl.lineTo(.4, -.3); const lv = new THREE.ExtrudeGeometry(sl, { depth: .13, bevelEnabled: true, bevelSize: .045, bevelThickness: .045, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -.065); const eg = -.16;
    s.push(boya(lv.rotateX(eg), 0x3c4664, 0x9ba0bb), boya(tasi(yelpaze({ r0: .03, r1: .27, a0: .1, a1: PI - .1, dilim: 7, ara: 4, halka: 4, kubbe: .09, kabar: .035 }), 0, 1.12, -.07, eg), RENK.sedefK, RENK.sedef)); for (let i = 0; i < 6; i++) { const a = i * 1.1; s.push(boya(tasi(kaya(.15 + (i % 2) * .06, .6, i * 1.9 + 3, 1), Math.cos(a) * .48, .03, Math.sin(a) * .28), 0x48526f, i % 2 ? 0x86b08c : 0xa6abc0)); }
    for (let r = 0; r < 4; r++) { let X = -.29; for (let i = 0; X < .27; i++) { const w = .05 + ((i * 7 + r * 5) % 4) * .035; if (X + w > .32) break; y.push(new THREE.BoxGeometry(w, .03, .02).translate(X + w / 2, .92 - r * .16, .115)); if ((i + r) % 2) y.push(new THREE.BoxGeometry(.022, .075, .02).translate(X + w / 2, .92 - r * .16 + .03, .115)); X += w + .045; } }
    const G1 = birlestir(s), G2 = birlestir(y.map(g => { g = g.toNonIndexed(); g.deleteAttribute('uv'); return g.rotateX(eg); })), a = new THREE.InstancedMesh(G1, mTas, liste.length), b = new THREE.InstancedMesh(G2, new THREE.MeshBasicMaterial(), liste.length); a.castShadow = a.receiveShadow = true; a.frustumCulled = b.frustumCulled = false;
    liste.forEach((o, i) => { _q.setFromEuler(_e.set(0, o.yon, 0)); _m.compose(_p.set(o.x, o.y, o.z), _q, _s.setScalar(1)); a.setMatrixAt(i, _m); b.setMatrixAt(i, _m); b.setColorAt(i, R1.setHex(0x8fe6d8)); G.fizik.silindir({ x: o.x, z: o.z, r: .42, y0: o.y - .5, y1: o.y + 1.35, kameraGecer: true }); yazitlar.push(o); }); kok.add(a, b); yz = b; }
  function yazitYenile() { if (!yz) return; yazitlar.forEach((o, i) => yz.setColorAt(i, R1.setHex(G.durum.gorev.yazit?.[o.id] ? 0x4a7f86 : 0x9ff5e6))); yz.instanceColor.needsUpdate = true; }

  /* ===== Kör Burun mührü: tuz-ışık duvarı ve iki kapı ===== */
  const KB = BOLGE.burun, KR = 36; const kapi = { acik: false, e: 0, grup: new THREE.Group(), yerler: [] };
  { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: G.uniform.t, su: G.uniform.su, oyuncu: G.uniform.oyuncu, e: { value: 0 }, n: { value: 0 } },
      vertexShader: 'varying vec3 w; varying float a; varying float uz; void main(){ a=atan(position.x,position.z); vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; vec4 m=viewMatrix*q; uz=-m.z; gl_Position=projectionMatrix*m; }',
      fragmentShader: `uniform float t,su,e,n; uniform vec3 oyuncu; varying vec3 w; varying float a,uz;
      vec2 h(vec2 p){ p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))); return fract(sin(p)*43758.5453); }
      vec3 hucre(vec2 p){ vec2 i=floor(p),f=fract(p); float d1=9.,d2=9.; vec2 id=vec2(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=h(i+g); float d=dot(g+o-f,vec2(.7*(g.x+o.x-f.x),1.25*(g.y+o.y-f.y))); if(d<d1){d2=d1;d1=d;id=i+g;} else if(d<d2) d2=d; } return vec3(sqrt(d2)-sqrt(d1),h(id)); }
      void main(){ vec2 p=vec2(a*36.,w.y); vec3 c=hucre(vec2(p.x*.42,p.y*.24)), c2=hucre(p*vec2(1.1,.7)+7.);
        float boy=9.+c.y*4.+sin(a*9.)*1.3; float ust=1.-smoothstep(boy-6.,boy,w.y); float kir=1.-smoothstep(.0,.075,c.x), kir2=1.-smoothstep(0.,.06,c2.x);
        float yak=1.-smoothstep(3.,17.,distance(w,oyuncu)); float par=pow(.5+.5*sin(t*.9+c.y*6.28+c.z*9.),6.); float dal=.5+.5*sin(w.y*1.1-t*1.4+c.z*3.); float suc=1.-smoothstep(0.,.35,abs(w.y-su));
        vec3 r=mix(vec3(.55,.42,.85),vec3(1.,.78,.86),clamp((w.y+4.)/11.,0.,1.)); r+=c.y*vec3(.12,.1,.2)-.05;
        float al=.1+.12*c.z+kir*.5+kir2*.12*(yak+.3)+par*.3+dal*.05+suc*.45; al*=ust*(.62+.6*yak);
        r=r*(.7+kir*.8+par*.7+suc*.6)+n*vec3(.09,.06,.0); if(e>0.){ float q=c.y*.55+c.z*.25+clamp((w.y+6.)/22.,0.,1.)*.2; float k=e*1.15-q; if(k>.08) discard; al*=1.-smoothstep(-.02,.08,k)*.4; r+=vec3(1.4,1.,.6)*(1.-smoothstep(0.,.1,abs(k))); }
        al*=1.-smoothstep(60.,185.,uz)*.85; gl_FragColor=vec4(r,clamp(al,0.,.85));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }), d = new THREE.Mesh(new THREE.CylinderGeometry(KR, KR, 24, 96, 1, true).translate(0, 3, 0), m); d.renderOrder = 6; kapi.duvar = d; kapi.grup.position.set(KB.x, 0, KB.z); kapi.grup.add(d); kok.add(kapi.grup);
    // kapı: yolun iki yanında tuz kristali dikitler; aralarında dört küçük çan
    const P = RENK, s = [], yol = [BOLGE.gemi, BOLGE.koru]; for (const y of [-1, 1]) { const egik = (g, h, r) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > h + r) { p.setX(i, p.getX(i) - y * r * .38); p.setY(i, p.getY(i) + p.getX(i) * y * -.7); } return g; }, kr = (x, z, r, h, rx, rz, i) => { const g = egik(new THREE.CylinderGeometry(r * .3, r * .78, r * 1.3, 6, 1).translate(0, h + r * .65, 0), h, r), u = new THREE.CylinderGeometry(r * .78, r, h, 6, 1).translate(0, h / 2, 0); return [g, u].map(q => { q = q.toNonIndexed(); q.computeVertexNormals(); return boya(tasi(q, x, -5, z, rx, i, rz), 0x5a4d80, 0xffe3ea, { y0: -4, y1: 6, sap: .3 }); }); };
      s.push(...kr(y * 4.6, 0, 1.15, 9.6, 0, y * .07, .3), ...kr(y * 5.9, .7, .85, 6.4, .06, -y * .13, 1), ...kr(y * 5.5, -1, .7, 7.4, -.08, -y * .1, .7), ...kr(y * 3.7, .8, .55, 4.6, .12, y * .12, .1), ...kr(y * 6.8, -.2, .6, 4.4, 0, -y * .3, .4), ...kr(y * 3.75, -.7, .42, 6.3, -.05, y * .05, .9), ...kr(y * 5.2, 1.3, .6, 5.6, .16, -y * .04, .2), ...kr(y * 4.4, 1.15, .4, 7.2, .05, y * .02, .5)); for (const h of [3.3]) s.push(boya(new THREE.TorusGeometry(1.02 - h * .05, .1, 6, 18).rotateX(PI / 2).translate(y * (4.6 - (h + 5) * .07), h, 0), P.pirincK, P.pirinc)); }
    const yay = [V(-4.15, 4, 0), V(-2.4, 5.6, 0), V(0, 6.2, 0), V(2.4, 5.6, 0), V(4.15, 4, 0)]; s.push(boya(boru(yay, t => .16 + .06 * Math.sin(t * PI), 30, 7), P.pirincK, P.pirinc)); const ye = new THREE.CatmullRomCurve3(yay), asma = [.2, .4, .6, .8].map(t => ye.getPointAt(t)); asma.forEach(p => s.push(boya(new THREE.CylinderGeometry(.025, .025, .5, 5).translate(p.x, p.y - .35, 0), P.pirincK, P.pirinc)));
    const ks = new THREE.InstancedMesh(birlestir(s), mTas, 2), kc = new THREE.InstancedMesh(torna([[.6, -1.25], [.54, -1.12], [.43, -.8], [.37, -.4], [.23, -.1], [0, 0]], 16), new THREE.MeshStandardMaterial({ roughness: .35, metalness: .3, emissive: 0xffffff, emissiveIntensity: 1, side: THREE.DoubleSide }), 8); kc.material.onBeforeCompile = k => { k.fragmentShader = k.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vColor * smoothstep(.55,.9,vColor.r) * 1.3;'); };
    ks.castShadow = true; ks.frustumCulled = kc.frustumCulled = false; yol.forEach((B, i) => { const dx = B.x - KB.x, dz = B.z - KB.z, L = Math.hypot(dx, dz), a = Math.atan2(dx, dz), x = dx / L * KR, z = dz / L * KR; kapi.yerler.push({ x: KB.x + x, y: 0, z: KB.z + z, dx: dx / L, dz: dz / L }); _q.setFromEuler(_e.set(0, a, 0)); ks.setMatrixAt(i, _m.compose(_p.set(x, 0, z), _q, _s.setScalar(1))); asma.forEach((p, j) => { const v = V(p.x, p.y - .55, 0).applyQuaternion(_q); kc.setMatrixAt(i * 4 + j, _m.compose(_p.set(x + v.x, v.y, z + v.z), _q, _s)); kc.setColorAt(i * 4 + j, R1.setHex(0x3a4a66)); });
      for (const y of [-1, 1]) for (const [q, r] of [[4.4, 1.05], [5.8, .95]]) { const v = V(y * q, 0, 0).applyQuaternion(_q); G.fizik.silindir({ x: KB.x + x + v.x, z: KB.z + z + v.z, r, y0: -8, y1: q < 5 ? 5.4 : 2.2, tur: 'tuz' }); } });
    kapi.canlar = kc; kapi.grup.add(ks, kc); }
  const canSayisi = () => CANLI.reduce((n, b) => n + (G.durum.canlar[b] ? 1 : 0), 0);
  function kapiYenile(canli) { const n = canSayisi(); kapi.duvar.material.uniforms.n.value = n; for (let i = 0; i < 2; i++) CANLI.forEach((b, j) => kapi.canlar.setColorAt(i * 4 + j, R1.setHex(G.durum.canlar[b] ? 0xffc46a : 0x3a4a66))); kapi.canlar.instanceColor.needsUpdate = true; const a = n >= CANLI.length; if (a && !kapi.acik) { kapi.acik = true; if (canli) G.yay('kapiAcildi'); else { kapi.e = 1; } } else if (!a) { kapi.acik = false; kapi.e = 0; } kapi.duvar.material.uniforms.e.value = kapi.e; kapi.duvar.visible = kapi.e < 1; }
  function kapiGuncelle(dt) {
    const p = G.oyuncu?.pos, k = G.kam.position, uz = Math.hypot(k.x - KB.x, k.z - KB.z) - KR; kapi.grup.visible = uz < (G.grafik?.gorus || 170) + 10; if (!p) return; const dx = p.x - KB.x, dz = p.z - KB.z, d = Math.hypot(dx, dz) || 1;
    if (kapi.acik) { if (kapi.e < 1 && G.oynuyor && d < KR + 48) { if (!kapi.e) { G.ses?.cal?.('kafes', { guc: 1, perde: .6 }); G.kamera?.sarsi?.(.2, 1.5); } kapi.e = Math.min(1, kapi.e + dt / 4.5); kapi.duvar.material.uniforms.e.value = kapi.e; kapi.duvar.visible = kapi.e < 1; } return; }
    if (G.oynuyor && d < KR + .7 && d > KR - 3.5) { const q = (KR + .72) / d; p.x = KB.x + dx * q; p.z = KB.z + dz * q; const v = G.oyuncu.vel, i = v ? (v.x * dx + v.z * dz) / d : 0; if (i < 0) { v.x -= dx / d * i * 1.4; v.z -= dz / d * i * 1.4; } if (G.t - (kapi.ses ?? -9) > 1.2) { kapi.ses = G.t; G.ses?.cal?.('isabetsiz', { pos: p, guc: .5 }); G.efekt?.patlat?.(_p.set(p.x - dx / d * .6, p.y + 1, p.z - dz / d * .6), 'tuz'); } uyar('kapi', 'Tuz mührü geçit vermiyor.', { alt: `Çalan çanlar: ${canSayisi()}/4` }); } }

  /* ===== durumdan yenile + döngü ===== */
  let yerlestir = 0;
  function yenile() {
    const D = G.durum; bek.length = 0; for (const b of CANLI) if (D.canlar[b]) { D.yetenek[ODUL[b]] = true; for (const a of aynalar) if (a.bolge === b) D.aynalar[a.id] = true; }
    for (const a of aynalar) { a.yandi = !!D.aynalar[a.id]; a.k = a.yandi ? 1 : 0; aynaGorunum(a); a.grup.rotation.y = a.yonH; a.tabak.rotation.x = a.egH; }
    for (const b in canlar) { const c = canlar[b], n = aynaSay(b); c.caldi = !!D.canlar[b]; c.gec = 0; c.sw = c.isilti = 0; c.n = -1; kafesDurum(c, c.caldi || n.yanan >= n.toplam); kafesCiz(c, c.kH); canGorunum(c); }
    for (const id in taslar) { const s = taslar[id]; s.yandi = !!D.gorev.fener?.[id] || D.kontrol === id; s.k = s.yandi ? 1 : 0; s.icerde = D.kontrol === id; tasIsik(s); }
    yazitYenile(); kapiYenile(false); yerlestir = D.kontrol && !G.q.has('basla') ? 1 : 0; }
  G.on('basla', yenile);
  const api = {
    uzakAyna: yakAyna, uzakCan: (c, uzak) => calCan(c, null, uzak),              // cevrim.js: arkadaşın yaptığı
    ayna, can, kontrol, kontrolYeri, aynalar: aynaSay, duzYer, yazitKur, yazitYenile, liste: { aynalar, canlar, taslar, yazitlar }, kapi,
    yerler() { const l = []; for (const a of aynalar) l.push({ tip: 'ayna', id: a.id, no: a.no, bolge: a.bolge, x: a.x, y: a.y + 1.75, z: a.z, yandi: a.yandi }); for (const b in canlar) { const c = canlar[b]; l.push({ tip: 'can', id: b, bolge: b, x: c.x, y: c.y + 2.4, z: c.z, yandi: c.caldi, kafes: !c.acik }); } for (const id in taslar) { const s = taslar[id]; l.push({ tip: 'kontrol', id, bolge: s.bolge, x: s.x, y: s.y + 1.5, z: s.z, yandi: s.yandi, simdi: G.durum.kontrol === id }); } for (const k of kapi.yerler) l.push({ tip: 'kapi', id: 'kapi', bolge: 'burun', x: k.x, y: 1, z: k.z, yandi: kapi.acik }); return l; },
    hazir() { // bir bölge çanını kuramadıysa oyun kilitlenmesin: ortaya bir çan koy
      for (const b of CANLI) if (!canlar[b] && G.bolgeler[b]) { const B = BOLGE[b]; can({ bolge: b, x: B.x, z: B.z, y: G.fizik.zemin(B.x, B.z).y, yon: 0 }); } yenile(); },
    guncelle(dt, t) {
      if (G.oynuyor) { if (yerlestir) { yerlestir = 0; const y = kontrolYeri(G.durum.kontrol); if (y && Math.abs(G.oyuncu.pos.y - y.y) > .8) G.oyuncu.isinla?.(y.x, y.z, y.yon, y.y + .05); } for (let i = bek.length; i--;) if ((bek[i].s -= dt) <= 0) bek.splice(i, 1)[0].f(); }
      for (const a of aynalar) if (yakinMi(a.bolge)) aynaGuncelle(a, dt, t); for (const b in canlar) if (yakinMi(b)) canGuncelle(canlar[b], dt, t);
      const p = G.oyuncu?.pos; for (const id in taslar) { const s = taslar[id]; if (!yakinMi(s.bolge)) continue; s.k += ((s.yandi ? 1 : 0) - s.k) * Math.min(1, dt * 2.5); s.yeni = Math.max(0, s.yeni - dt * .8); s.mal.emissiveIntensity = .3 + s.k * (1.5 + Math.sin(t * 3.1 + s.x) * .15) + s.yeni * 2; s.mal.emissive.setHex(0x7fa8e0).lerp(R1.setHex(0xffb35e), s.k);
        if (p && G.oynuyor) { const d = Math.hypot(p.x - s.x, p.z - s.z), ic = d < 2.6 && Math.abs(p.y - s.y) < 1.6; if (ic && !s.icerde && G.durum.kontrol !== id && G.durum.can > 0) dinlen(s); s.icerde = ic || (s.icerde && d < 5); } }
      for (const m of halkalar) { if (m.t >= 2.8) continue; m.t += dt; const k = m.t / 2.8; m.visible = m.t > 0 && k < 1; if (m.visible) { m.scale.setScalar(1.2 + (m.R || 14) * (1 - (1 - k) ** 2)); m.material.opacity = (1 - k) ** 1.6 * .6; } }
      if (sutun.t < 6) { sutun.t += dt; sutun.visible = sutun.t < 6; sutun.material.uniforms.guc.value = Math.min(1, sutun.t * 2) * yum(1.4 - sutun.t / 4.5) * .55; }
      kapiGuncelle(dt); },
  };
  return api;
}
