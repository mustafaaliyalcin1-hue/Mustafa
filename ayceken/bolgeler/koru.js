// AYÇEKEN · Yosun Korusu: deniz dibinden göğe uzanan dev yosun ormanı. Yerleşim, çarpışmalar, yüzen/yaylanan yapraklar, uyanış.
// Biçimler koru-bicim.js'te, zemin koru.zemin.js'te. Buradaki koordinatlar bölgeye göre YEREL.
import * as THREE from '../vendor/three/three.module.min.js';
import { Yigin, TAU, renk, kar, carp, yum, rast, yaprakTabla, serit, agac, damarlar, damar, kese, fener, mantar, govdeR } from './koru-bicim.js';

const kut = (x, z, a, r) => [x + Math.cos(a) * r, z + Math.sin(a) * r];
// ---- ana noktalar ----
const C = { x: 4, z: 0, ust: 4.8, r: 8.6, ic: 4.8, dis: 6 };                                            // en yaşlı ağaç; kovuk batıya açık
const T2 = { x: 16, z: -27, r: 2, y0: -3.6, boy: 19.5 };                              // yaprak merdivenli ağaç
const A2 = 128 * Math.PI / 180, ADIM2 = 48.8 * Math.PI / 180;
const MERDIVEN = Array.from({ length: 5 }, (_, i) => { const [x, z] = kut(T2.x, T2.z, A2 + i * ADIM2, 3.6); return { x, z, y: 5.4 + i * 1.1, r: 1.5 }; });
const DALA = 12.5 * Math.PI / 180, [dalX, dalZ] = kut(T2.x, T2.z, DALA, 5.2), DAL = { x: dalX, z: dalZ, y: 10.9, r: 2.5 };
const MAG = { x: -14, z: 28, r: 6.3, kapi: Math.atan2(-12, -10), ust: .8, tavan: -.2 }; // kök mağarası
const KUTUK = { x: 22, z: 28, r: 4.4, ust: 6.6, dip: 5.5, ic: 3.4 };                    // devrilmiş ağacın kütüğü (3. ayna)
const T5 = { x: 0, z: -34, r: 1.6, y0: -3.6, boy: 17 }, T6 = { x: 41, z: -20, r: 1.8, y0: -3.6, boy: 18 };
const GIZLI = [0, 1].map(i => { const [x, z] = kut(T5.x, T5.z, -Math.PI / 2 + i * .95, 3.15); return { x, z, y: 5.4 + i * 1.1, r: 1.45 }; });
const SUZUL = { x: 37.7, z: -21, y: 6, r: 1.6 };                                      // süzülerek varılan yaprak
const KABUK = { x: 36, z: 21 };
// yaylanan yapraklar: yaşlı ağacın terasından kütüğe. kay: yana gidip gelme (m)
const YAY = [{ x: 10.7, z: 10.1, y: 5.2, r: 1.55 }, { x: 12, z: 15.3, y: 5.6, r: 1.55, kay: 1.1 }, { x: 16.1, z: 18.4, y: 6, r: 1.55 }, { x: 18, z: 23.1, y: 6.4, r: 1.5 }];
// su yüzünde yüzen yapraklar (gelgitle yükselir; çekikte dibe oturur)
const YUZEN = [[-20.5, -3, 1.9], [-16, 9, 2.1], [-7, -13, 1.8], [2.5, -17.5, 1.9], [7.4, -20.6, 1.8], [11.4, -21.2, 2], [-5.2, -38.6, 1.8], [24, -14, 2], [24, 9, 1.9], [-3, 22, 2.2], [31, 29.5, 1.7]];

export const yerlesim = {
  aynalar: [
    { x: MAG.x - Math.cos(MAG.kapi) * 3.6, z: MAG.z - Math.sin(MAG.kapi) * 3.6, yon: Math.atan2(Math.cos(MAG.kapi), Math.sin(MAG.kapi)),
      giris: { x: MAG.x + Math.cos(MAG.kapi) * 7.3, z: MAG.z + Math.sin(MAG.kapi) * 7.3, ust: MAG.tavan, ic: (x, z) => Math.hypot(x - MAG.x, z - MAG.z) < 6.75 } },
    { x: DAL.x + Math.cos(DALA) * .8, z: DAL.z + Math.sin(DALA) * .8, y: DAL.y, yon: Math.atan2(-Math.cos(DALA), -Math.sin(DALA)) },
    { x: KUTUK.x + .9, z: KUTUK.z + 1.4, y: KUTUK.dip, yon: -2.57 }],
  can: { x: C.x + .3, z: 0, y: C.ust, yon: -Math.PI / 2 },
  kontroller: [{ id: 'koru', x: -33, z: 5.5, yon: Math.PI / 2 }, { id: 'koru-ust', x: -.6, z: -5.9, y: 4.8, yon: Math.PI / 2 }],
  dusmanlar: [
    { tur: 'murek', x: -9, z: 15, devriye: 5 }, { tur: 'murek', x: 26, z: 14, devriye: 5 }, { tur: 'murek', x: 6, z: -21, devriye: 5 }, { tur: 'murek', x: -20, z: 17, devriye: 4 },
    { tur: 'cirpi', x: 17, z: 13, y: 10, devriye: 6 }, { tur: 'cirpi', x: 25, z: -19, y: 12, devriye: 6 }, { tur: 'cirpi', x: -20, z: -24, y: 6.5, devriye: 6 },
    { tur: 'tuzcuk', x: -13, z: -17, devriye: 2 }, { tur: 'tuzcuk', x: 15, z: 17, devriye: 2 }, { tur: 'tuzcuk', x: 29, z: -1, devriye: 3 },
    { tur: 'pasli', x: 34, z: -5, devriye: 3 }],
  inciler: [
    { x: -28, z: 1 }, { x: -24, z: .4 }, { x: -12.2, z: 0, y: .4 }, { x: -8.5, z: 0, y: 2.75 }, { x: 11.5, z: -1, y: 5.5 }, { x: 5, z: -7.4, y: 5.5 },
    { x: -20.5, z: 20.5 }, { x: -17.6, z: 24 }, { x: -16.5, z: 31 }, { x: -11, z: 25 }, { x: -14 + 3.4, z: 28 - 3.4, y: 1.5 },
    ...MERDIVEN.filter((_, i) => i % 2 === 0).map(m => ({ x: m.x, z: m.z, y: m.y + .65 })), { x: DAL.x - .6, z: DAL.z - 1.4, y: DAL.y + .65 },
    { x: YAY[0].x, z: YAY[0].z, y: 6 }, { x: YAY[2].x, z: YAY[2].z, y: 6.8 }, { x: KUTUK.x - 1.9, z: KUTUK.z + 1.6, y: 6.15 },
    { x: 33, z: 18 }, { x: 39, z: 19.5 }, { x: 33.5, z: -8 }, { x: 35.5, z: -1 }, { x: -12, z: -19 }, { x: -27, z: -29 }, { x: 2, z: 39 }, { x: 3.4, z: 37.6 }, { x: GIZLI[0].x, z: GIZLI[0].z, y: 6.05 }, { x: -15, z: -40 }],
  kiriklar: [{ id: 'koru-1', x: KABUK.x, z: KABUK.z + .3, y: -3 }, { id: 'koru-2', x: GIZLI[1].x, z: GIZLI[1].z, y: GIZLI[1].y + .9 }, { id: 'koru-3', x: SUZUL.x, z: SUZUL.z, y: SUZUL.y + .9 }],
  kaplar: [{ x: -35.5, z: .5 }, { x: -35, z: -.8 }, { x: -29, z: 6.5 }, { x: 28.5, z: -7 }, { x: 36.5, z: -7.5 }, { x: 9.9, z: -4.9, y: 4.8 }, { x: KUTUK.x + 2.6, z: KUTUK.z - .7, y: KUTUK.dip }, { x: -28.3, z: -28.2 }],
};

// ---- malzeme: köşe rengi + ışıyan damar + sallanma + uyanış dalgası (tek program, iki yüz ayarı) ----
const U = { uDalga: { value: 0 }, uMerkez: { value: new THREE.Vector2() } };
function malzemeKur(G, cift, egil) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: cift ? .62 : .86, metalness: 0, side: cift ? THREE.DoubleSide : THREE.FrontSide });
  m.customProgramCacheKey = () => 'koru' + (egil ? 'e' : '') + (cift ? 'c' : '');
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uZ: G.uniform.t, uOyuncu: G.uniform.oyuncu });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 ek; uniform float uZ; uniform vec3 uOyuncu; varying vec3 vKW; varying vec2 vKI; varying float vKN;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      { float ev = ek.y, z0 = uZ;
        #ifdef USE_INSTANCING
          vec3 kok = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz; ev += kok.x * .7 + kok.z * .43;
        #endif
        transformed.x += (sin(z0 * .8 + ev) + .4 * sin(z0 * 1.9 + ev * 1.7)) * ek.x; transformed.z += cos(z0 * .67 + ev * 1.2) * ek.x; transformed.y += sin(z0 * 1.1 + ev) * ek.x * .25;
        ${egil ? 'vec2 uz = kok.xz - uOyuncu.xz; float yk = 1. - smoothstep(.3, 1.7, length(uz)); transformed.xz += normalize(uz + 1e-3) * yk * ek.x * 2.2; transformed.y *= 1. - yk * .3;' : ''}
        vec4 kw = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          kw = instanceMatrix * kw;
        #endif
        vKW = (modelMatrix * kw).xyz; vKI = ek.zw; vKN = objectNormal.y; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uZ, uDalga; uniform vec2 uMerkez; varying vec3 vKW; varying vec2 vKI; varying float vKN; float kUy;\nfloat kH(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float kG(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(kH(i), kH(i + vec2(1., 0.)), f.x), mix(kH(i + vec2(0., 1.)), kH(i + 1.), f.x), f.y); }')
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float m = distance(vKW.xz, uMerkez); kUy = smoothstep(0., 12., uDalga - m); vec3 ham = vColor.rgb;
        diffuseColor.rgb *= mix(vec3(.66, .8, .94), vec3(1.2, 1.12, .92), kUy) * (.72 + .28 * smoothstep(-4., 3., vKW.y));
        ${cift ? 'diffuseColor.rgb *= .86 + .28 * kG(vKW.xz * 3.1 + vKW.y);' : `float ya = vKW.x * 1.1 - vKW.z * .9, k1 = kG(vec2(ya * 4.5, vKW.y * .8 + ya)), k2 = kG(vec2(ya * 1.3 + 7., vKW.y * .45)), k3 = kG(vec2(ya * 14., vKW.y * 3.)); diffuseColor.rgb *= .62 + .5 * k1 + .3 * k3;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.75, 1.35, .8) + vec3(.01, .035, .012), smoothstep(.45, .8, k2) * .8); diffuseColor.rgb += vec3(.05, .09, .03) * smoothstep(.35, .95, vKN) * (.5 + k1);`} }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float nab = .55 + .45 * sin(vKI.y - uZ * (1.1 + kUy)); float on = exp(-pow((uDalga - distance(vKW.xz, uMerkez) - 4.) / 3.5, 2.));
        totalEmissiveRadiance += vColor.rgb * mix(vec3(.7, .95, 1.15), vec3(1.3, 1.15, .7), kUy) * vKI.x * (mix(.55, 1.7, kUy) * nab + on * 2.5) + vColor.rgb * on * .35; ${cift ? 'totalEmissiveRadiance += diffuseColor.rgb * mix(.10, .2, kUy);' : 'totalEmissiveRadiance += diffuseColor.rgb * .07;'} float kr = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 3.); totalEmissiveRadiance += mix(vec3(.05, .16, .17), vec3(.22, .19, .07), kUy) * kr * ${cift ? '.35' : '.8'}; }`);
  };
  return m;
}

// Döner profil yüzeyi. prof: [[r,y],...] (sıra dıştan görünüşe göre aşağıdan yukarı → ters:true). bos(y): açık bırakılan yarım açı, yon çevresinde
function torna(Y, x, z, prof, nu, boya, { mod = () => 1, ters = true, bos, yon = 0, ek } = {}) {
  const P = v => { const f = v * (prof.length - 1), i = Math.min(prof.length - 2, f | 0), t = f - i; return [prof[i][0] + (prof[i + 1][0] - prof[i][0]) * t, prof[i][1] + (prof[i + 1][1] - prof[i][1]) * t]; };
  const ac = (u, y) => { const b = bos ? bos(y) : 0; return yon - (b + u * (TAU - 2 * b)); };
  Y.yuzey(nu, prof.length - 1, (u, v) => { const [r, y] = P(v), a = ac(u, y), R = r * mod(a, y, r); return [x + Math.cos(a) * R, y, z + Math.sin(a) * R]; }, (u, v, p) => boya(ac(u, P(v)[1]), p[1], P(v)[0]), { sar: !bos, ters, ek: ek && ((u, v, p) => ek(ac(u, P(v)[1]), p[1], P(v)[0])) });
}

export function kur(G, B) {
  const F = G.fizik, g = B.grup, rnd = rast(4711), YG = new Yigin(), YY = new Yigin(), W = (x, z) => [B.dx(x), B.dz(z)];
  U.uMerkez.value.set(B.dx(C.x), B.dz(C.z)); U.uDalga.value = 0;
  const govde = malzemeKur(G, false), yaprak = malzemeKur(G, true), sil = (x, z, r, y0, y1, o) => { const [X, Z] = W(x, z); return F.silindir({ x: X, z: Z, r, y0, y1, tur: 'ahsap', ...o }); }, kutu = (x, y, z, hx, hy, hz, ry = 0, o) => { const [X, Z] = W(x, z); return F.kutu({ x: X, y, z: Z, hx, hy, hz, ry, tur: 'ahsap', ...o }); };
  const KK = renk(0x24423f), KA = renk(0x84805a), KS = renk(0xb08a5e), KM = renk(0x142832), KOT = renk(0x5f8f45), ISI = renk(0x62ffc4), LIM = renk(0xc8ff6a);
  const kokBoya = (a, y, ev = 0) => { const k = .5 + .5 * Math.sin(a * 9 + y * .5 + ev); return carp(kar(KK, KA, k * .6), .55 + .45 * k); };
  const yaprakKat = (m, evre, o, kg = true) => { yaprakTabla(YY, m.x, m.y, m.z, m.r, { evre, yon: evre * 2, ...o }); sil(m.x, m.z, m.r * .97, m.y - .3, m.y, { tur: 'ot', kameraGecer: kg }); };

  // ---- en yaşlı ağaç ve çan kovuğu ----
  const BATI = Math.PI, kapiC = y => y > 10.2 ? 0 : .88 * Math.sqrt(Math.max(0, 1 - Math.pow((y - 4.8) / 5.4, 2)));
  const CR = (a, y) => { const v = (y - 4.8) / 21; return (6 - 4.1 * Math.pow(Math.max(0, v), .8)) * (1 + .07 * Math.sin(a * 11 + y * .22) + .025 * Math.sin(a * 23 - y)) + Math.exp(-(y - 4.8) / .9) * .4; };
  const TC = { x: C.x, z: C.z, r: 5.8, y0: 4.8, boy: 21, kab: 11, ev: 1.3, eg: .001, R: CR };
  { const kb = (a, y) => { const k = .5 + .5 * Math.sin(a * 11 + y * .22), v = (y - 4.8) / 21; return carp(kar(kar(KK, KA, k * .7), KS, Math.pow(k, 5) * .5), (.45 + .55 * k) * (.7 + .5 * v)); };
    YG.yuzey(55, 9, (u, v) => { const y = 4.7 + 5.5 * v, b = kapiC(y), a = BATI - (b + u * (TAU - 2 * b)), R = CR(a, y); return [C.x + Math.cos(a) * R, y, C.z + Math.sin(a) * R]; }, (u, v, p) => kb(BATI - (kapiC(p[1]) + u * (TAU - 2 * kapiC(p[1]))), p[1]), { ters: true });
    YG.yuzey(55, 9, (u, v) => { const y = 10.2 + 15.6 * v, a = BATI - u * TAU, R = CR(a, y); return [C.x + Math.cos(a) * R, y, C.z + Math.sin(a) * R]; }, (u, v, p) => kb(BATI - u * TAU, p[1]), { ters: true, sar: true });
    // iç duvar ve kubbe: koyu, ışıyan petekli
    const ic = y => C.ic * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, y - 7.4) / 3.4, 2))), pet = (a, y) => Math.pow(Math.max(0, Math.sin(a * 8 + Math.sin(y * 1.7) * .8) * Math.sin(y * 2.6 + Math.cos(a * 4))), 5);
    YG.yuzey(44, 12, (u, v) => { const y = 4.7 + 6.09 * v, b = kapiC(y), a = BATI - (b + u * (TAU - 2 * b)), R = ic(y); return [C.x + Math.cos(a) * R, y, C.z + Math.sin(a) * R]; }, (u, v, p) => { const a = Math.atan2(p[2] - C.z, p[0] - C.x), d = pet(a, p[1]); return kar(kar(KM, renk(0x5a4a5e), .35 + .3 * Math.sin(a * 9)), renk(0xffc870), d); }, { ek: (u, v, p) => [0, 0, 1.1 * pet(Math.atan2(p[2] - C.z, p[0] - C.x), p[1]), p[1] * 1.4] });
    // kovuk ağzı: kalın dudak ve ışıklı kenar
    const dud = []; for (let i = 0; i <= 20; i++) { const s = i / 20 * 2 - 1, y = 4.6 + 5.6 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(s), 2.2))), a = BATI - Math.sign(s) * kapiC(Math.max(4.8, y)), R = 5.5; dud.push([C.x + Math.cos(a) * R, y, C.z + Math.sin(a) * R]); }
    YG.boru(dud, (v, a) => .62 + .12 * Math.sin(v * 40) + .08 * Math.cos(a * 3), (u, v) => kar(KA, KS, .5 + .5 * Math.sin(v * 40)), { nu: 7, nv: 28 });
    YG.boru(dud.map(p => [C.x + (p[0] - C.x) * 1.15, p[1] - .2, p[2] * 1.05]), .07, () => LIM, { nu: 4, nv: 28, ek: (u, v) => [0, 0, 1.5, v * 14] });
    // teras (kök yastığı) ve etek kökleri
    torna(YG, C.x, C.z, [[12.6, -1.5], [11, .6], [9.8, 2.2], [9.2, 3.6], [8.9, 4.4], [8.5, 4.79], [6.4, 4.82], [4, 4.8], [0, 4.8]], 72, (a, y, r) => y > 4.7 ? kar(kar(KOT, renk(0x9aa85a), .5 + .5 * Math.sin(a * 12 + r * 2)), KS, r < 4.6 ? .7 : .12 + .2 * Math.sin(r * 6)) : kokBoya(a, y), { mod: (a, y) => y > 4.5 ? 1 : 1 + .11 * (4.5 - y) / 6 * Math.sin(a * 13) + .05 * Math.sin(a * 29) * (4.5 - y) / 5, ek: (a, y, r) => [0, 0, y > 4.7 && Math.abs(r - 8.3) < .3 ? .3 : 0, a * 6] });
    sil(C.x, C.z, C.r, -6, C.ust);
    for (let i = 0; i < 12; i++) { const y0 = .88 + .12, a = BATI + y0 + (i + .5) * (TAU - 2 * y0) / 12, [x, z] = kut(C.x, C.z, a, 5.45); kutu(x, 7.7, z, 1.2, 2.95, .6, Math.PI / 2 - a); }
    sil(C.x, C.z, 5.6, 10.7, 25);
    damarlar(YG, TC, 11, 5.1, 25, rnd, (a, y) => y < 10.9 && Math.abs(((a - BATI + Math.PI * 5) % TAU) - Math.PI) < kapiC(y) + .16);
    for (let i = 0; i < 24; i++) { const kat = i % 3, yon = i * 2.399, l = (12 + rnd() * 4) * [1, .85, .6][kat]; serit(YY, C.x + Math.sin(yon) * 1.4, 25.4 - (2 - kat) * 2 - rnd(), C.z + Math.cos(yon) * 1.4, yon, l, 3.2 + rnd() * 1.2, { kalk: [2, 3, 6][kat], dus: [13, 8.5, 4][kat] + rnd() * 3, evre: rnd() * 6, sal: .9, nv: 12, sicak: rnd(), ton: i % 5 === 3 ? 1 : 0 }); }
    for (let i = 0; i < 9; i++) { const y = 12 + i * 1.35, a = i * 2.4 + .6, r = CR(a, y), [x, z] = kut(C.x, C.z, a, r); kese(YG, x, y, z, .4 + rnd() * .3, rnd() * 6); serit(YY, x, y, z, Math.PI / 2 - a, 4 + rnd() * 2.5, 1.5, { kalk: .8, dus: 3.5 + rnd() * 2, evre: rnd() * 6, sal: .45, nv: 9, sicak: rnd() * .6 }); }
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + .5, [x, z] = kut(C.x, C.z, a, 3.9 - (i % 2) * .5); fener(YG, x, 8.7 - (i % 3) * .4, z, 1.6, .22, i); }
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + .28; if (Math.abs(((a - BATI + 5 * Math.PI) % TAU) - Math.PI) < .3) continue; const P = [[8.6, 4.1], [10, 3.1], [11.6, 1.5], [13.8, -.6], [16.2, -3.4]].map(([r, y], j) => { const [x, z] = kut(C.x, C.z, a + Math.sin(j * 1.3 + i) * .07, r); return [x, y, z]; }); if (P.every(p => Math.hypot(p[0] + 13, p[2]) > 3)) YG.boru(P, v => .85 * (1 - v * .6), (u, v) => carp(kar(KA, KK, v), .6 + .4 * Math.sin(u * 6) ** 2), { nu: 8, nv: 10 }); } }
  // kök rampa: batıdan terasa
  { const x0 = -16.6, y0 = -3.2, x1 = -4.3, y1 = 4.8, L = x1 - x0, m = (y1 - y0) / L, yy = v => y0 + (y1 - y0) * v, sup = (k, q) => Math.sign(k) * Math.pow(Math.abs(k), q);
    YG.yuzey(14, 26, (u, v) => { const a = u * Math.PI * 1.1 - .16, w = 1.5 + .35 * (1 - v) + .08 * Math.sin(v * 31); return [x0 + L * v - .1, yy(v) + .02 - 1.5 + 1.5 * sup(Math.sin(a), .22) + (Math.sin(a) > .8 ? .035 * Math.sin(v * 82) : 0), -sup(Math.cos(a), .6) * w + Math.sin(v * 5) * .12]; }, (u, v) => { const t = Math.sin(u * Math.PI); return kar(carp(KK, .7), kar(KS, KOT, .5 + .5 * Math.sin(v * 82)), Math.pow(t, 1.2) * .85); }, { ters: true });
    for (const s of [-1, 1]) YG.boru([0, .25, .5, .75, 1].map(v => [x0 + L * v, yy(v) + .1, s * (1.42 + .3 * (1 - v)) + Math.sin(v * 5) * .12]), .07, () => ISI, { nu: 5, nv: 20, ek: (u, v) => [0, 0, 1.2, v * 12] });
    kutu((x0 + x1) / 2, (y0 + y1) / 2 - 1.5, 0, 1.45, 1.5, L / 2, Math.PI / 2, { egim: m }); }

  // ---- kök mağarası (1. ayna) ----
  { const M = MAG, ya = .56, ka = y => y > -1.35 ? 0 : ya * Math.pow(1 - Math.pow(Math.max(0, (y + 4.2) / 2.86), 4), .5), kb = (a, y) => carp(kokBoya(a, y, 2), y < -2.5 ? .8 : 1);
    torna(YG, M.x, M.z, [[7, -.2], [7.15, .1], [6.9, .55], [6.3, .8], [4, .84], [0, .8]], 60, (a, y, r) => y > .7 ? kar(kar(KOT, KA, .4 + .4 * Math.sin(a * 7 + r * 3)), renk(0x2d6b58), .35 + .3 * Math.sin(r * 5)) : kb(a, y), { mod: (a, y) => y > .7 ? 1 : 1 + .035 * Math.sin(a * 17) });
    torna(YG, M.x, M.z, [[7.7, -4.4], [7.2, -3.4], [7, -2.6], [6.9, -2], [6.86, -1.6], [6.85, -1.36], [7, -.2]], 60, kb, { bos: y => ka(y), yon: M.kapi, mod: a => 1 + .06 * Math.sin(a * 17) });
    torna(YG, M.x, M.z, [[5.6, -4.2], [5.7, -3], [5.75, -2.3], [5.7, -1.7], [5.65, -1.37], [5.5, -.8], [4.6, -.24], [0, -.2]], 48, (a, y, r) => { const d = Math.pow(Math.max(0, Math.sin(a * 6 + y * 1.8) * Math.sin(r * 2.3 + a * 3)), 6); return kar(kar(KM, renk(0x4d5a4a), .5 + .5 * Math.sin(a * 17)), ISI, d); }, { ters: false, bos: y => ka(y) * .97, yon: M.kapi, ek: (a, y, r) => [0, 0, 1.1 * Math.pow(Math.max(0, Math.sin(a * 6 + y * 1.8) * Math.sin(r * 2.3 + a * 3)), 6), r + a * 3] });
    for (const s of [-1, 1]) { const a = M.kapi + s * (ya + .02), Q = [[7.6, -4.2], [7, -2.6], [6.6, -1.3], [6.4, .1]].map(([r, y]) => { const [x, z] = kut(M.x, M.z, a, r); return [x, y, z]; }); YG.boru(Q, v => .62 - v * .15, (u, v) => kar(KA, KS, .5 + .5 * Math.sin(u * TAU * 3)), { nu: 9, nv: 8 }); damar(YG, Q.map(p => [M.x + (p[0] - M.x) * 1.09, p[1], M.z + (p[2] - M.z) * 1.09]), .075, 1.6); }
    { const Q = [-1, -.5, 0, .5, 1].map(s => { const [x, z] = kut(M.x, M.z, M.kapi + s * ya * 1.12, 7.12); return [x, -1.28 + .12 * (1 - s * s), z]; }); YG.boru(Q, .5, (u, v) => kar(KA, KS, .5 + .5 * Math.sin(v * 30)), { nu: 8, nv: 14 }); }
    for (let i = 0; i < 13; i++) { const a = M.kapi + ya + .3 + i * (TAU - 2 * ya - .6) / 12, Q = [[5.2, .75], [6.9, .35], [7.4, -1.4], [8.3, -3.4]].map(([r, y], j) => { const [x, z] = kut(M.x, M.z, a + Math.sin(i * 2 + j) * .07, r); return [x, y, z]; }); YG.boru(Q, v => .42 - v * .12, (u, v) => carp(kar(KA, KK, v * .8), .65 + .35 * Math.cos(u * TAU)), { nu: 7, nv: 9 }); }
    for (let i = 0; i < 9; i++) { const [x, z] = kut(M.x, M.z, i * 2.4, 1.2 + (i * .47) % 3.4), l = .3 + (i % 3) * .15; YG.boru([[x, -.2, z], [x + .06, -.2 - l * .6, z], [x, -.25 - l, z]], v => .09 * (1 - v * .8), (u, v) => kar(KK, ISI, v * v), { nu: 5, nv: 4, ek: (u, v) => [0, 0, v * v * 1.6, i] }); }
    sil(M.x, M.z, 6.7, M.tavan, M.ust); { const [x, z] = kut(M.x, M.z, M.kapi, 6.25); kutu(x, -.25, z, 3.9, 1.05, .55, Math.PI / 2 - M.kapi); } const bs = 12, top = TAU - 2 * (ya + .06); for (let i = 0; i < bs; i++) { const a = M.kapi + ya + .06 + (i + .5) * top / bs, [x, z] = kut(M.x, M.z, a, 6.25); kutu(x, -2.25, z, 6.8 * Math.tan(top / bs / 2) + .12, 2.75, .55, Math.PI / 2 - a); }
    agac(YG, YY, { x: M.x, z: M.z, r: 1.35, y0: .5, boy: 15, damar: 5, ara: 6, tacBoy: 7 }, rnd); sil(M.x, M.z, 1.5, .5, 15); }

  // ---- merdivenli ağaç (2. ayna) ----
  const yakin = (L, d) => (x, y, z) => L.some(m => Math.hypot(x - m.x, z - m.z) < m.r + d && Math.abs(y - m.y) < 2.6);
  agac(YG, YY, { ...T2, damar: 7, ara: 9, tacBoy: 8.5, yasak: yakin([...MERDIVEN, DAL], 1.2) }, rnd); sil(T2.x, T2.z, 2.05, -6, 15.5);
  const sap = (T, m, kal = .16) => { const a = Math.atan2(m.z - T.z, m.x - T.x), [x0, z0] = kut(T.x, T.z, a, T.r * .7); YG.boru([[x0, m.y - 1.1, z0], [(x0 + m.x) / 2, m.y - .75, (z0 + m.z) / 2], [m.x, m.y - .22, m.z]], v => kal * (1.5 - v), (u, v) => kar(KA, KOT, v), { nu: 6, nv: 6, ek: (u, v) => [0, 0, u < .2 ? .5 : 0, v * 4] }); };
  MERDIVEN.forEach((m, i) => { yaprakKat(m, i * 1.3); sap(T2, m); }); yaprakKat(DAL, 4, { nu: 50 }, false); sap(T2, DAL, .34);
  { const [x, z] = kut(DAL.x, DAL.z, -1, 2.2); fener(YG, x + .6, DAL.y + 2.2, z - .4, 1.6, .4, 1); YG.boru([[T2.x + .8, 14, T2.z], [x - 1, DAL.y + 4.4, z - .3], [x + .6, DAL.y + 3.7, z - .4]], v => .2 * (1 - v * .7), (u, v) => kar(KA, KOT, v), { nu: 6, nv: 10 }); }
  // aynanın arkasını saran kıvrık yaprak siper (aşağıdan atış yapılamasın, sahne gibi dursun)
  for (let i = 0; i < 7; i++) { const a = DALA + (i - 3) * .52, [x, z] = kut(DAL.x, DAL.z, a, 2.38); kutu(x, DAL.y + .62, z, .68, .62, .12, Math.PI / 2 - a);
    YY.yuzey(4, 7, (u, v) => { const w = u * 2 - 1, g = .82 * Math.sin(Math.PI * Math.pow(Math.min(1, v * .9 + .08), .7)), q = Math.sin(v * 2.2) * .22 + v * v * .12, R = 2.38 + q - w * w * .12, b = a + w * g / 2.4; return [DAL.x + Math.cos(b) * R, DAL.y - .05 + v * (1.45 + (i % 2) * .25), DAL.z + Math.sin(b) * R]; }, (u, v) => { const w = Math.abs(u * 2 - 1); return kar(kar(renk(0x1f6a4a), renk(0xa6cf5a), v), renk(0xf08a86), yum(.7, 1, v) * .8 + (w < .1 ? .1 : 0)); }, { ek: (u, v) => [.06 * v * v, i, .1 + (Math.abs(u - .5) < .1 ? .7 : 0) + .4 * v * v, v * 5] }); }
  // gizli dal (koru-2) ve süzülme yaprağı (koru-3)
  agac(YG, YY, { ...T5, ton: 1, damar: 5, yasak: yakin(GIZLI, 1.2) }, rnd); sil(T5.x, T5.z, 1.65, -6, 13); GIZLI.forEach((m, i) => { yaprakKat(m, i + 2); sap(T5, m); });
  agac(YG, YY, { ...T6, ton: 2, damar: 6, yasak: yakin([SUZUL], 1.4) }, rnd); sil(T6.x, T6.z, 1.85, -6, 14); yaprakKat(SUZUL, 5); sap(T6, SUZUL);
  // öteki ağaçlar
  const TS = [1, 0, 2, 1, 2, 0, 0, 1, 2]; for (const [k, [x, z, r, boy]] of [[-33, -21, 1.7, 17], [6, 43, 1.5, 15.5], [45, 7, 1.7, 18.5], [29.5, 37, 1.5, 16], [-36, 26, 1.6, 16.5], [-27, 38, 1.3, 14], [27, -39, 1.4, 15], [44, 33, 1.3, 14.5], [-3, -47, 1.3, 13.5]].entries()) { const y0 = Math.min(-3.4, B.y(x, z) - .6); agac(YG, YY, { x, z, r, y0, boy: boy + -3.4 - y0, damar: 4, nu: 15, nv: 9, ara: 4, tac: 12, tacBoy: 6.6, ton: TS[k] }, rnd); sil(x, z, r * 1.03, -8, boy - 6); }

  // ---- kütük (3. ayna) ----
  { const K = KUTUK, hal = (r, a) => .5 + .5 * Math.sin(r * 11 + Math.sin(a * 3) * .7);
    torna(YG, K.x, K.z, [[6.6, -4.2], [5.2, -2.4], [4.4, -.4], [4.25, 2.5], [4.35, 5.4], [4.45, 6.3], [4.3, 6.6], [3.7, 6.62], [3.42, 6.45], [3.35, 5.5], [2.4, 5.53], [0, 5.5]], 64, (a, y, r) => r < 4.35 && y > 5.45 && (y > 6.4 || r < 3.4) ? kar(kar(renk(0x7b6a45), renk(0xc9ab6c), hal(r, a)), KOT, y > 6 ? .65 : yum(2.4, 3.4, r) * .6) : kokBoya(a, y, 1), { mod: (a, y, r) => r < 4.32 && y > 5.4 ? 1 : 1 + .05 * Math.sin(a * 9 + y * .3) + .03 * Math.sin(a * 21), ek: (a, y, r) => [0, 0, r < 3.4 && y > 5.45 ? .3 * Math.pow(hal(r, a), 8) : 0, r * 3] });
    for (let i = 0; i < 9; i++) { const a = -.05 + i * .235, [x, z] = kut(K.x, K.z, a, 3.9), h = 2 + rnd() * 1.6; YG.yuzey(6, 4, (u, v) => { const b = -u * TAU, r = .56 * (1 - v * .9); return [x + Math.cos(b) * r + v * .2 * Math.cos(a), 6.5 + v * h, z + Math.sin(b) * r + v * .2 * Math.sin(a)]; }, (u, v) => kar(KK, KS, v), { sar: true, ters: true }); }
    sil(K.x, K.z, K.ic + .1, -6, K.dip); for (let i = 0; i < 16; i++) { const a = (i + .5) * TAU / 16, [x, z] = kut(K.x, K.z, a, 3.9), yk = a < 1.95 ? K.ust + 1.7 : K.ust; kutu(x, yk / 2 - 3, z, .86, yk / 2 + 3, .5, Math.PI / 2 - a); } const T = { x: K.x, z: K.z, r: 3.9, y0: -3.5, boy: 30, kab: 9, ev: 0, eg: 0, R: (a, y) => (y > 2.5 ? 4.25 + (y - 2.5) * .04 : y > -.4 ? 4.4 - (y + .4) * .052 : 4.4 - (y + .4) * .42) * (1 + .05 * Math.sin(a * 9 + y * .3) + .03 * Math.sin(a * 21)) + .05 }; damarlar(YG, T, 7, -3, 6.4, rnd);
    fener(YG, K.x + 3.6, K.ust + 2.6, K.z + 2.6, 1.1, .38, 2); YG.boru([[K.x + 3.3, 6, K.z + 3.2], [K.x + 4.4, 8.6, K.z + 3.6], [K.x + 3.6, K.ust + 3.5, K.z + 2.6]], v => .2 * (1 - v * .7), (u, v) => kar(KA, KOT, v), { nu: 6, nv: 10 }); }

  // ---- kök kemerleri (giriş, terasa yol, Kör Burun setine çıkış) ----
  const kemer = (x, z, yon, ac, h, r) => { const s = Math.sin(yon + Math.PI / 2), k = Math.cos(yon + Math.PI / 2), f = [-1, 1].map(q => [x + s * ac * q, z + k * ac * q]), yb = f.map(([a, b]) => B.y(a, b) - 1), P = [[f[0][0], yb[0], f[0][1]], [x - s * ac * .98, h * .45, z - k * ac * .98], [x - s * ac * .55, h * .92, z - k * ac * .55], [x + s * ac * .1, h, z + k * ac * .1], [x + s * ac * .7, h * .84, z + k * ac * .7], [x + s * ac * 1.02, h * .35, z + k * ac * 1.02], [f[1][0], yb[1], f[1][1]]];
    for (let j = 0; j < 3; j++) YG.boru(P.map((p, i) => { const a = i * 1.5 + j * TAU / 3; return [p[0] + k * Math.cos(a) * r * .55, p[1] + (i % 6 ? Math.sin(a) * r * .5 : 0), p[2] - s * Math.cos(a) * r * .55]; }), v => r * (.62 + .5 * Math.pow(Math.abs(v * 2 - 1), 3)), (u, v) => carp(kar(j ? KK : KA, KS, .35 + .35 * Math.sin(u * TAU * 2 + v * 20)), .7 + .3 * Math.cos(u * TAU)), { nu: 6, nv: 18 });
    damar(YG, P.map((p, i) => [p[0], p[1] - (i % 6 ? r * .98 : 0), p[2]]), .07, 1.5); f.forEach(([a, b], i) => sil(a, b, r * 1.05, -8, h * .45));
    for (let i = 0; i < 3; i++) { const q = (i - 1) * .5; fener(YG, x + s * ac * q, h * .9 - r - 1.1 - (i % 2) * .5, z + k * ac * q, .9 + (i % 2) * .5, .32, i * 2 + x); }
    for (let i = 0; i < 5; i++) { const q = -.75 + i * .37; serit(YY, x + s * ac * q, h * (1 - .22 * q * q), z + k * ac * q, yon + (i % 2 ? Math.PI : 0), .9, .7, { kalk: .1, dus: 1.8 + rnd() * 1.6, evre: rnd() * 6, sal: .3, nv: 7, sicak: rnd() }); } };
  kemer(-45.5, .5, Math.PI / 2, 6, 8.6, .75); kemer(-19, 0, Math.PI / 2, 6.3, 7.4, .7); kemer(-14.6, -40.5, Math.atan2(-.36, -.93), 6.4, 7.8, .75);

  // ---- dev kabuk kalıntıları ----
  const KB1 = renk(0xf3dcc8), KB2 = renk(0xd98a86), KB3 = renk(0x6d5f86);
  { // çift çenetli kabuk (koru-1 altında)
    const { x, z } = KABUK, cenet = (eg, yy, ters) => YG.yuzey(36, 9, (u, v) => { const a = (u - .5) * 2.7, nrv = Math.sin(u * TAU * 9), r = 4.7 * v * (1 - .12 * Math.pow(Math.abs(u - .5) * 2, 3)), d = r * Math.cos(a), e = r * Math.sin(a), h = Math.sin(v * Math.PI * .5) * 1.3 * (1 - v * .35) + nrv * .11 * v; return [x + e, yy + d * Math.sin(eg) + h * Math.cos(eg) * (ters ? -1 : 1), z + 2.7 - d * Math.cos(eg)]; }, (u, v) => { const k = .5 + .5 * Math.sin(u * TAU * 9); return carp(kar(kar(KB1, KB2, .5 + .5 * Math.sin(v * 26)), KB3, (1 - k) * .55), ters ? .75 : 1); }, { ek: (u, v) => [0, 0, .05, v * 5] });
    cenet(.42, -2.35, false); cenet(-.02, -3.55, true);
    kutu(x, -.75, z + 1.2, 2.6, .75, 1.7, 0, { tur: 'tas' }); for (const s of [-1, 1]) kutu(x + s * 3.2, -2.2, z + 1.4, .35, 2, 1.5, 0, { tur: 'tas' }); kutu(x, -2.2, z + 3, 3, 2, .4, 0, { tur: 'tas' });
    for (const s of [-1, 0, 1]) YG.top(x + s * 1.5, -3.55, z + 1.7, .22, [.9, .85, .8], { ek: () => [0, s, .5, s * 2] }); }
  { // yan yatmış sarmal kabuk
    const x = -24, z = -13.5, S = (t, a) => { const R = 3.7 * Math.exp(-t * .235), r = R * .62, X = Math.cos(t) * (R + Math.cos(a) * r), Y0 = Math.sin(t) * (R + Math.cos(a) * r); return [X, Y0, Math.sin(a) * r * 1.02]; }, eg = .35;
    YG.yuzey(14, 60, (u, v) => { const [X, Y0, Z] = S(v * 17 - .4, u * TAU), y = Y0 * Math.cos(eg) - Z * Math.sin(eg), q = Y0 * Math.sin(eg) + Z * Math.cos(eg); return [x + X * .9 + q * .43, -.6 + y, z - X * .43 + q * .9]; }, (u, v) => carp(kar(kar(KB1, KB2, yum(.2, .9, Math.sin(v * 210) * .5 + .5) * (.4 + .6 * Math.pow(Math.sin(u * Math.PI), 2))), KB3, v * .5), .72 + .28 * Math.cos(u * TAU)), { sar: true, ek: (u, v) => [0, 0, .04, v * 9] });
    sil(x, z, 2.9, -6, 1.6, { tur: 'tas' }); }

  // ---- mantar-mercan kümeleri, fenerler ----
  const TON = [0xff7f79, 0xffb35c, 0xc06bd0, 0x58d8c0, 0xf5e08a], mk = new Yigin(); mantar(mk, 0, 0, 0, 1, 0xffffff, 0, .4); mantar(mk, .42, 0, .22, .55, 0xffffff, 1, -.6, 8); mantar(mk, -.25, 0, .4, .38, 0xffffff, 2, .3, 7);
  const YOL = [[-46, 0, -34, 3], [-34, 3, -14, 0], [-14, 0, -4, 0], [-34, 3, -24, 16], [-24, 16, -14, 28], [-20, -3, -13, -17], [-13, -17, -18, -48], [-14, 0, 11, -21], [4, 12, 36, 18], [22, -8, 14, -18]];
  const yolUz = (x, z) => Math.min(...YOL.map(([a, b, c, d]) => { const X = c - a, Z = d - b, t = Math.min(1, Math.max(0, ((x - a) * X + (z - b) * Z) / (X * X + Z * Z))); return Math.hypot(x - a - X * t, z - b - Z * t); }));
  const ENGEL = [[C.x, C.z, 9.5], [T2.x, T2.z, 3.4], [MAG.x, MAG.z, 9], [KUTUK.x, KUTUK.z, 6], [KABUK.x, KABUK.z, 5.4], [-24, -13.5, 4.2], [T5.x, T5.z, 3], [T6.x, T6.z, 3]], bosMu = (x, z, p = 0) => ENGEL.every(([a, b, r]) => Math.hypot(x - a, z - b) > r + p);
  const Mx = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), Y1 = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const ornek = (geo, mat, n, f, golge) => { const im = new THREE.InstancedMesh(geo, mat, n); let k = 0; for (let d = 0; d < n * 30 && k < n; d++) { const o = f(k, d); if (!o) continue; im.setMatrixAt(k, Mx.compose(P.set(o.x, o.y, o.z), Q.setFromAxisAngle(Y1, rnd() * TAU), S.set(o.s, o.h ?? o.s, o.s))); im.setColorAt(k, o.c); k++; } im.count = k; im.computeBoundingSphere(); im.receiveShadow = true; g.add(im); return im; };
  const elle = [[-8.8, 5.6], [-8.8, -5.2], [-39.5, 6.5], [-29.5, -1.5], [-22.5, 24.5], [-20.5, 26.8], [-16.8, 19.9], [26.8, -8.2], [38, -3.2], [30, 1.6], [-14.8, -15], [-10.6, -18.5], [13, 19], [17.4, 15.4], [-26, -30.6], [.4, 40.5], [32.6, 24.5], [40, 22.4]];
  ornek(mk.geo(), govde, G.telefon ? 45 : 66, k => { let x, z; if (k < elle.length) [x, z] = elle[k]; else { const a = rnd() * TAU, r = 6 + Math.sqrt(rnd()) * 41; x = Math.cos(a) * r; z = Math.sin(a) * r; if (yolUz(x, z) < 1.6 || !bosMu(x, z, -.4)) return; } return { x, z, y: B.y(x, z) - .05, s: (k < elle.length ? .9 : .5) + rnd() * .9, c: col.setHex(TON[rnd() * 5 | 0]) }; });
  // salınan deniz yosunları
  const yk = new Yigin(); for (let i = 0; i < 4; i++) { const yon = i * 1.7, s = Math.sin(yon), k = Math.cos(yon), h = .72 + (i % 3) * .14; yk.yuzey(2, 5, (u, v) => { const w = (u - .5) * .5 * Math.sin(Math.PI * Math.min(1, v * .86 + .12)), ac = .12 + v * v * .3, kv = Math.sin(v * 14 + i) * .05; return [s * ac + k * w + kv * k, v * h, k * ac - s * w - kv * s]; }, (u, v) => kar(renk(0x16463f), kar(renk(0x4f9a44), renk(0xc2c860), v * v), v), { ek: (u, v) => [.16 * v * v, v * 2.4 + i, .12 * v + (u === .5 ? .1 * v : 0), v * 5 + i] }); }
  const egilen = malzemeKur(G, true, true); ornek(yk.geo(), egilen, G.telefon ? 130 : 210, () => { const a = rnd() * TAU, r = 5 + Math.sqrt(rnd()) * 45, x = Math.cos(a) * r, z = Math.sin(a) * r, kum = Math.sin(x * .23 + 1) + Math.cos(z * .27) + Math.sin((x + z) * .13); if (kum < -.1 || yolUz(x, z) < 2 || !bosMu(x, z)) return; const y = B.y(x, z); if (y > 1) return; const s = 1 + rnd() * .9; return { x, z, y: y - .1, s, h: y < -2 ? 1.6 + rnd() * 3.2 : .8 + rnd() * .9, c: col.setRGB(.8 + rnd() * .4, .85 + rnd() * .3, .7 + rnd() * .5) }; });

  // ---- yüzen ve yaylanan yapraklar ----
  const parca = (kurucu, mat = yaprak) => { const y = new Yigin(); kurucu(y); const m = new THREE.Mesh(y.geo(), mat); m.receiveShadow = true; g.add(m); return m; };
  const CICEK = renk(0xffb0c0), yuzGeo = [0, 1].map(j => { const y = new Yigin(); yaprakTabla(y, 0, 0, 0, 1, { evre: j * 2, kalin: .12, yarik: .32, nu: 30, isi: .9 });
    for (let i = 0; i < 5; i++) { const a = i * 1.26 + j, [x, z] = kut(0, 0, a, .45); serit(y, x, -.08, z, a, .3, .16, { kalk: 0, dus: 1 + (i % 3) * .3, evre: i, sal: .08, nv: 5 }); }
    if (j) for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + k * .5, s = Math.sin(a), c = Math.cos(a), l = .26 - k * .07; y.yuzey(2, 4, (u, v) => { const w = (u - .5) * .16 * Math.sin(Math.PI * Math.min(1, v * .8 + .15)); return [.62 + s * l * v * (1 - k * .4) + c * w, .02 + (.1 + k * .16) * Math.sin(v * 1.6), .2 + c * l * v * (1 - k * .4) - s * w]; }, (u, v) => kar(renk(0xfff0c8), CICEK, v), { ek: (u, v) => [0, 0, .5 * (1 - v) + .2, v * 3] }); }
    return y.geo(); });
  const yuzler = YUZEN.map(([x, z, r], i) => { const m = new THREE.Mesh(yuzGeo[i % 2], yaprak), [X, Z] = W(x, z), hy = .14; m.scale.set(r, 1.35, r); m.rotation.y = i * 1.9; m.receiveShadow = true; g.add(m); let dip = -99; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) dip = Math.max(dip, B.y(x + a * r * .7, z + b * r * .7));
    F.yuzen({ x: X, y: 0, z: Z, hx: r * .82, hy, hz: r * .82, ry: m.rotation.y, bord: .35, altMin: dip + .02, tur: 'ot', kameraGecer: true, nesne: { position: { set: (a, y) => m.position.set(x, y + hy, z) } } }); m.position.set(x, .35, z); return { m, i }; });
  const yaylar = YAY.map((o, i) => { const kok = B.y(o.x, o.z) - o.y - .8, m = parca(y => { yaprakTabla(y, 0, 0, 0, o.r * 1.05, { evre: i * 1.7, isi: 1.5, kalin: .34 });
      if (!o.kay) { y.boru([[0, -.3, 0], [.5, kok * .3, .3], [-.35, kok * .65, -.3], [0, kok, 0]], v => .15 + v * .16, (u, v) => carp(kar(KOT, KK, v), .7 + .3 * Math.cos(u * TAU)), { nu: 7, nv: 16, ek: (u, v) => [0, 0, u < .16 ? .8 : 0, v * 16] }); for (let k = 0; k < 3; k++) serit(y, 0, kok * (.25 + k * .2), 0, k * 2.2 + i, 1.7, .7, { kalk: .4, dus: 1.4, evre: k + i, sal: .2, nv: 6 }); }
      else for (let k = 0; k < 5; k++) { const [a, b] = kut(0, 0, k * 1.26, .62), h = -.75 - (k % 2) * .35; kese(y, a, h, b, .4, k, 1.3); y.boru([[a, h - .3, b], [a + .1, h - 1.2, b], [a, h - 2.1, b]], v => .05 * (1 - v * .8), (u, v) => kar(KOT, ISI, v), { nu: 4, nv: 5, ek: (u, v) => [v * .15, k, v, k] }); } });
    const [X, Z] = W(o.x, o.z), hy = .16, yan = Math.atan2(.54, -.84), q = { s: 0, v: 0, m, o }; m.position.set(o.x, o.y, o.z);
    q.c = F.hareketli({ x: X, y: o.y - hy, z: Z, hx: o.r * .86, hy, hz: o.r * .86, ry: i * .4, pay: 2, tur: 'ot', kameraGecer: true }, (dt, t, c) => { const p = G.oyuncu?.pos, bas = p && Math.abs(p.y - c.y - hy) < .4 && F.icinde(c, p.x, p.z, .3); if (bas && !q.bas) { q.v -= 1.6; G.ses?.cal?.('yaprak', { pos: p, guc: .5 }); } q.bas = bas; dt = Math.min(dt, .033); q.v += ((bas ? -.42 : 0) - q.s) * 38 * dt - q.v * 4.2 * dt; q.s = Math.max(-.7, Math.min(.35, q.s + q.v * dt)); const k = o.kay ? Math.sin(t * .75) * o.kay : 0; F.tasi(c, X + Math.sin(yan) * k, o.y - hy + q.s, Z + Math.cos(yan) * k); m.position.set(c.x - B.x, c.y + hy, c.z - B.z); });
    return q; });

  const Gm = new THREE.Mesh(YG.geo(), govde), Ym = new THREE.Mesh(YY.geo(), yaprak); Gm.castShadow = Gm.receiveShadow = true; Ym.castShadow = true; Ym.receiveShadow = true; g.add(Gm, Ym);

  // ---- ışık huzmeleri ve sporlar ----
  const hz = { t: G.uniform.t, uDalga: U.uDalga, uMerkez: U.uMerkez }, hp = [], hu = [], hi = [];
  for (const [x, z, w, e] of [[-26, 6, 3, 0], [-12, -6, 3.4, 1], [-7, 8, 2.6, 2], [12, 13, 3, 3], [20, -14, 3.6, 4], [27, 2, 3, 5], [-19, 21, 3, 6], [-14, -30, 3.2, 7], [30, 20, 3, 8], [7, -30, 2.6, 9]]) for (let k = 0; k < 2; k++) { const a = k * 1.5 + e, s = Math.sin(a) * w * .5, c = Math.cos(a) * w * .5, b = hp.length / 3; hp.push(x - s * .5 - 5, 24, z - c * .5 + 4, x + s * .5 - 5, 24, z + c * .5 + 4, x - s * 1.5 + 2, -3, z - c * 1.5 - 1.6, x + s * 1.5 + 2, -3, z + c * 1.5 - 1.6); hu.push(0, 0, e, 1, 0, e, 0, 1, e, 1, 1, e); hi.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hg.setAttribute('k', new THREE.Float32BufferAttribute(hu, 3)); hg.setIndex(hi);
  const huzme = new THREE.Mesh(hg, new THREE.ShaderMaterial({ uniforms: hz, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec3 k; varying vec3 vK; varying float vD; varying vec2 vW; void main(){ vK=k; vec4 w=modelMatrix*vec4(position,1.); vW=w.xz; vec4 e=viewMatrix*w; vD=-e.z; gl_Position=projectionMatrix*e; }', fragmentShader: 'uniform float t,uDalga; uniform vec2 uMerkez; varying vec3 vK; varying float vD; varying vec2 vW; void main(){ float y=smoothstep(0.,1.,uDalga/70.); float en=pow(sin(vK.x*3.14159),2.); float a=en*smoothstep(0.,.25,vK.y)*(1.-smoothstep(.55,1.,vK.y)); a*=.65+.35*sin(t*.35+vK.z*2.+vK.x*4.); a*=smoothstep(3.,12.,vD)*(1.-smoothstep(60.,120.,vD)); gl_FragColor=vec4(mix(vec3(.35,.8,.75),vec3(1.,.85,.45),y)*a*mix(.075,.15,y),1.); }' })); huzme.renderOrder = 4; g.add(huzme);
  const n = G.telefon ? 150 : 280, sp = new Float32Array(n * 3), se = new Float32Array(n); for (let i = 0; i < n; i++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * 44; sp[i * 3] = Math.cos(a) * r; sp[i * 3 + 1] = rnd() * 17 - 2; sp[i * 3 + 2] = Math.sin(a) * r; se[i] = rnd() * 40; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('e', new THREE.BufferAttribute(se, 1));
  const spor = new THREE.Points(sg, new THREE.ShaderMaterial({ uniforms: hz, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float e; uniform float t,uDalga; varying float vA; varying float vU; void main(){ vec3 p=position; vU=smoothstep(0.,20.,uDalga-length(p.xz)); p.y=mod(p.y+2.+t*(.18+.35*vU)+e,18.)-2.; p.x+=sin(t*.3+e)*1.2; p.z+=cos(t*.23+e*1.7)*1.2; vec4 m=modelViewMatrix*vec4(p,1.); vA=(.35+.65*pow(.5+.5*sin(t*1.3+e*3.),2.))*smoothstep(1.5,4.,-m.z)*(1.-smoothstep(45.,80.,-m.z)); gl_PointSize=min(26.,(90.+110.*vU)/-m.z); gl_Position=projectionMatrix*m; }', fragmentShader: 'varying float vA; varying float vU; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=pow(max(0.,1.-d),2.2)*vA; gl_FragColor=vec4(mix(vec3(.4,.95,.75),vec3(1.,.82,.4),vU)*a*mix(.6,1.3,vU),1.); }' })); spor.renderOrder = 5; g.add(spor);

  // ---- gerçek ışık havuzuna bildirilen kaynaklar ----
  const isik = [[C.x - .8, 8.3, 0, 0xffc46a, 1.3, 13], [-19, 4.8, 0, 0xffb861, .9, 11], [-45.5, 6, .5, 0xffb861, .9, 12], [-14.6, 5, -40.5, 0xffb861, .9, 12], [MAG.x, -1.4, MAG.z, 0x62ffc4, 1.1, 10], [DAL.x + 1, DAL.y + 2.2, DAL.z - 2, 0xffc46a, 1, 11], [KUTUK.x + 3, KUTUK.ust + 2.3, KUTUK.z + 2.2, 0xffc46a, 1, 11], [KABUK.x, -2.2, KABUK.z, 0xffa8a0, .6, 7], [33, 7.5, -4, 0x9dffb0, .8, 12], [T5.x, 7.5, T5.z - 3, 0x9dffb0, .7, 8], [SUZUL.x, 8, SUZUL.z, 0x9dffb0, .7, 8], [-8, 3.2, 6, 0x62ffc4, .6, 9]]
    .map(([x, y, z, r, guc, menzil]) => ({ h: G.gok.isik?.({ x: B.dx(x), y, z: B.dz(z), renk: r, guc: guc * .6, menzil, titre: .15 }), guc, d: Math.hypot(x - C.x, z) })), isikYaz = () => { for (const o of isik) if (o.h) o.h.guc = o.guc * (.6 + .7 * Math.min(1, Math.max(0, (U.uDalga.value - o.d) / 10))); };

  let uyan = false; const SON = 130;
  G.on('can', e => { if (e?.bolge === B.id) uyan = true; });
  G.on('basla', () => { uyan = !!G.durum.canlar?.[B.id]; U.uDalga.value = uyan ? SON : 0; isikYaz(); });
  return {
    guncelle(dt, t) {
      if (uyan && U.uDalga.value < SON) { U.uDalga.value = Math.min(SON, U.uDalga.value + dt * (6 + U.uDalga.value * .35)); isikYaz(); }
      for (const { m, i } of yuzler) { m.rotation.x = Math.sin(t * .9 + i) * .022; m.rotation.z = Math.cos(t * .75 + i * 1.7) * .022; }
      for (const q of yaylar) { m0(q, G.oyuncu?.pos, dt); }
    },
    olcu: { C, MERDIVEN, DAL, MAG, KUTUK, YAY, YUZEN, GIZLI, SUZUL, T2 },
  };
  // yaprak, üstündeki ağırlığın olduğu yana yatar
  function m0(q, p, dt) { const k = Math.min(1, dt * 6), ex = q.bas && p ? (p.x - q.c.x) * .1 : 0, ez = q.bas && p ? (p.z - q.c.z) * .1 : 0; q.m.rotation.z += (-ex - q.m.rotation.z) * k; q.m.rotation.x += (ez - q.m.rotation.x) * k; }
}
