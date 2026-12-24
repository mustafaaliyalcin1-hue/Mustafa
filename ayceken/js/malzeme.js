// AYÇEKEN · ortak malzeme kiti. SÖZLEŞME: M.al(ad, {renk,...}) önbellekten MeshStandardMaterial döndürür (geometriyi aynı malzemede birleştir!).
// Adlar: tas, koyutas, ahsap, eskiahsap, tuz, yosun, metal, pas, kumas, altin, cam, mercan, kum, yaprak, boya. M.parlak(renk,guc) ışıyan malzeme. Hepsi vertexColors destekler ({vc:true}).
// Ek seçenekler: leke:0..1 (yosun/tuz lekesi ve ıslaklık; HAREKETLİ varlıklarda 0 ver), olcek (doku sıklığı çarpanı).
// Bütün malzemeler tek gölgelendirici yamasını paylaşır (program sayısı az kalır): doku nesnenin kendi uzayında üç eksenden giydirilir (hareket edince kaymaz),
// gelgit bandı, yosun, kostik ve yere değen koyuluk dünya koordinatından gelir. M.uygula(mat,ad,o) dışarıda yaratılmış MeshStandardMaterial'e aynı yamayı takar.
import * as THREE from '../vendor/three/three.module.min.js';
import * as ZEMIN from './zemin.js';
import { DUNYA } from './veri.js';
//        renk, pürüz, metal, [doku sıklığı 1/m, ton gücü, kabartma]
const T = {
  tas: [0x8b90a3, .92, 0, [.42, .55, .75]], koyutas: [0x4a5068, .9, 0, [.36, .65, .8]], ahsap: [0x9a6a45, .8, 0, [.42, .6, .42]], eskiahsap: [0x5f4b45, .92, 0, [.4, .8, .65]],
  tuz: [0xf3e6ee, .5, 0, [.6, .3, .7]], yosun: [0x4f8f5a, .95, 0, [.8, .8, .9]], metal: [0x7d8aa0, .45, .75, [.7, .35, .3]], pas: [0x9c5236, .85, .3, [.55, .8, .7]],
  kumas: [0xb5475b, .95, 0, [1.1, .4, .3]], altin: [0xe9b659, .36, .85, [.8, .25, .16]], cam: [0x9fe6ef, .14, .05, [.5, .12, .12]], mercan: [0xff7f79, .7, 0, [.7, .5, .55]],
  kum: [0xd8c3a0, 1, 0, [.4, .3, .55]], yaprak: [0x6fbf6b, .7, 0, [.6, .5, .3]], boya: [0xffffff, .7, 0, [.5, .28, .28]],
};
// --- döşenebilir gürültüler (p: periyot) ---
const h2 = (x, y, s) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 982451653) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967295; };
const md = (a, p) => ((a % p) + p) % p, ys = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
function gn(u, v, px, py, s) { const x = u * px, y = v * py, i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const i0 = md(i, px), i1 = md(i + 1, px), j0 = md(j, py), j1 = md(j + 1, py);
  return (h2(i0, j0, s) * (1 - a) + h2(i1, j0, s) * a) * (1 - b) + (h2(i0, j1, s) * (1 - a) + h2(i1, j1, s) * a) * b; }
function fb(u, v, px, py, s, n = 4) { let a = .5, t = 0, w = 0; for (let k = 0; k < n; k++) { t += a * gn(u, v, px << k, py << k, s + k); w += a; a *= .5; } return t / w; }
function hucre(u, v, p, s) { const x = u * p, y = v * p, i = Math.floor(x), j = Math.floor(y); let f1 = 9, f2 = 9, id = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const ii = md(i + a, p), jj = md(j + b, p), d = Math.hypot(i + a + h2(ii, jj, s) - x, j + b + h2(ii, jj, s + 9) - y); if (d < f1) { f2 = f1; f1 = d; id = h2(ii, jj, s + 17); } else if (d < f2) f2 = d; } return [f1, f2, id]; }
// her doku: (u,v) → [yükseklik, ton, pürüz]
const D = {
  tas(u, v) { const o = (fb(u, v, 5, 5, 3, 3) - .5) * .12, c = hucre(u + o, v + o, 4, 5), y = ys(.02, .13, c[1] - c[0]), g = fb(u, v, 6, 6, 1, 4); return [y * .6 + g * .55 + c[2] * .25, .22 + y * .2 + g * .4 + c[2] * .2, .4 + g * .3]; },
  koyutas(u, v) { const e = fb(u, v, 3, 3, 4, 3), k = v * 6 + e * 2.2, f = k - Math.floor(k), g = fb(u, v, 8, 8, 6, 3), y = ys(0, .16, f) * ys(1, .8, f); return [y * .5 + g * .6, .2 + y * .25 + g * .5, .35 + g * .4]; },
  ahsap(u, v) { const e = fb(u, v, 2, 5, 2, 3), k = Math.sin((v * 9 + e * 2.4) * 6.283) * .5 + .5, l = gn(u, v, 6, 64, 8), t = hucre(u, v, 3, 12), b = ys(.16, .06, t[0]) * ys(.5, .6, t[2]); return [k * .3 + l * .5 - b * .5, .3 + k * .22 + l * .32 - b * .3, .5 + l * .3 - k * .15]; },
  eskiahsap(u, v) { const e = fb(u, v, 2, 6, 21, 3), l = fb(u, v, 4, 48, 28, 2), c = ys(.68, .78, gn(u, v + e * .06, 4, 26, 25)), y = fb(u, v, 5, 5, 31, 3); return [l * .7 - c * .8 + e * .2, .22 + l * .4 + y * .28 - c * .35, .5 + y * .3]; },
  tuz(u, v) { const a = hucre(u, v, 5, 41), b = hucre(u, v, 13, 47); return [a[2] * .5 + a[0] * .5 + b[0] * .22, .35 + a[2] * .25 + b[2] * .18 + ys(.1, 0, a[1] - a[0]) * .25, a[2] * .55 + b[2] * .3]; },
  yosun(u, v) { const a = hucre(u, v, 9, 51), b = hucre(u, v, 21, 55), g = fb(u, v, 4, 4, 57, 3); return [(1 - a[0]) * .7 + (1 - b[0]) * .35 + g * .3, .1 + (1 - a[0]) * .35 + (1 - b[0]) * .15 + g * .35, .6 + g * .3]; },
  metal(u, v) { const a = hucre(u, v, 7, 61), l = gn(u, v, 3, 60, 63), g = fb(u, v, 4, 4, 65, 4); return [ys(0, .7, a[0]) * .4 + g * .3 + l * .06, .2 + g * .5 + l * .12, .15 + g * .6 + l * .15]; },
  pas(u, v) { const g = fb(u, v, 4, 4, 71, 5), k = ys(.47, .53, g), p = hucre(u, v, 18, 75), n = gn(u, v, 40, 40, 78); return [k * .5 + (1 - p[0]) * .2 * k + n * .15, .28 + k * .32 + n * .14 + p[2] * .12, .35 + k * .4]; },
  kumas(u, v) { const x = u * 24, y = v * 24, c = (Math.floor(x) + Math.floor(y)) & 1, a = Math.sin((x % 1) * 3.1416), b = Math.sin((y % 1) * 3.1416), g = fb(u, v, 4, 4, 81, 3); return [(c ? a : b) * .4 + g * .4, .25 + (c ? a : b) * .18 + g * .4, .6]; },
  altin(u, v) { const a = hucre(u, v, 8, 91), g = fb(u, v, 5, 5, 93, 3); return [ys(0, .8, a[0]) * .5 + g * .15, .3 + g * .45, .2 + g * .5]; },
  cam(u, v) { const g = fb(u, v, 3, 3, 101, 2); return [g, .3 + g * .4, .4 + g * .2]; },
  mercan(u, v) { const a = hucre(u, v, 10, 111), g = fb(u, v, 5, 5, 113, 3), d = ys(.32, .12, a[0]); return [g * .4 - d * .6 + ys(.5, .3, a[0]) * .3, .4 + g * .3 - d * .35, .5]; },
  kum(u, v) { const e = fb(u, v, 3, 3, 121, 3), k = Math.sin((v * 8 + e * 2) * 6.283) * .5 + .5, n = gn(u, v, 60, 60, 125); return [k * .35 + n * .2 + e * .2, .28 + k * .12 + n * .16 + e * .25, .6]; },
  yaprak(u, v) { const k = Math.abs(((u * 6 + Math.abs(((v * 3) % 1) - .5) * 2) % 1) - .5) * 2, g = fb(u, v, 5, 5, 131, 3); return [ys(0, .3, k) * .4 + g * .3, .2 + ys(0, .25, k) * .2 + g * .45, .35 + g * .3]; },
  boya(u, v) { const f = fb(u, v, 3, 14, 141, 4), g = fb(u, v, 4, 4, 145, 4), s = ys(.7, .74, g); return [f * .5 + g * .2 - s * .35, .25 + f * .3 + g * .22 - s * .15, .4 + f * .25]; },
};
const B = 128;
function dokuYap(ad) { const f = D[ad], h = new Float32Array(B * B), v = new Uint8Array(B * B * 4); let ort = 0; for (let j = 0, i = 0; j < B; j++) for (let k = 0; k < B; k++, i++) { const r = f((k + .5) / B, (j + .5) / B); h[i] = r[0]; ort += r[1]; v[i * 4] = Math.max(0, Math.min(255, r[1] * 255)); v[i * 4 + 3] = Math.max(0, Math.min(255, r[2] * 255)); }
  ort = 127.5 - ort / (B * B) * 255; const g = B * .035; for (let j = 0, i = 0; j < B; j++) for (let k = 0; k < B; k++, i++) { const dx = (h[j * B + (k + B - 1) % B] - h[j * B + (k + 1) % B]) * g, dy = (h[((j + B - 1) % B) * B + k] - h[((j + 1) % B) * B + k]) * g; v[i * 4] = Math.max(0, Math.min(255, v[i * 4] + ort)); v[i * 4 + 1] = 127.5 + 127 * Math.max(-1, Math.min(1, dx)); v[i * 4 + 2] = 127.5 + 127 * Math.max(-1, Math.min(1, dy)); }
  return hazirla(new THREE.DataTexture(v, B, B, THREE.RGBAFormat)); }
function kostikYap() { const v = new Uint8Array(B * B); for (let j = 0, i = 0; j < B; j++) for (let k = 0; k < B; k++, i++) { const u = k / B, w = j / B, o = (gn(u, w, 5, 5, 201) - .5) * .13, p = (gn(u, w, 5, 5, 205) - .5) * .13, c = hucre(u + o, w + p, 5, 207); v[i] = 255 * Math.pow(1 - Math.min(1, (c[1] - c[0]) * 1.5), 3.2); } return hazirla(new THREE.DataTexture(v, B, B, THREE.RedFormat)); }
function hazirla(t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }
function araziYap() { const V = ZEMIN.V, z = ZEMIN.IZGARA, v = new Uint16Array(V * V); for (let i = 0; i < v.length; i++) v[i] = THREE.DataUtils.toHalfFloat(z ? z[i] : -50); const t = new THREE.DataTexture(v, V, V, THREE.RedFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 2; t.needsUpdate = true; return t; }

const VP = `#include <common>
varying vec3 aW, aP, aN; flat varying mat3 aM;`;
const VG = `#include <fog_vertex>
{ vec4 w = vec4(transformed, 1.); vec3 o = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz)), k = vec3(0.); mat3 m = normalMatrix;
#ifdef USE_INSTANCING
w = instanceMatrix * w; mat3 im = mat3(instanceMatrix); o *= vec3(length(im[0]), length(im[1]), length(im[2])); float g = float(gl_InstanceID); k = fract(vec3(g*.137, g*.311, g*.523)) * 7.; m = m * mat3(normalize(im[0]), normalize(im[1]), normalize(im[2]));
#endif
aW = (modelMatrix * w).xyz; aP = position * o + k; aN = normal; aM = mat3(normalize(m[0]), normalize(m[1]), normalize(m[2])); }`;
const FP = `#include <common>
varying vec3 aW, aP, aN; flat varying mat3 aM;
uniform sampler2D aDoku, aArazi, aKos; uniform vec4 aDet; uniform float aT, aSu, aIslak; uniform vec3 aRim, aGokA, aGokU;`;
// renk aşaması: doku, aşınma, yere değen koyuluk, leke, ıslaklık, su altı
const FR = `#include <color_fragment>
vec3 aAg = pow(abs(normalize(aN)) + 1e-3, vec3(4.)); aAg /= aAg.x + aAg.y + aAg.z; vec3 aQ = aP * aDet.x;
vec4 aX = texture2D(aDoku, aQ.zy), aY = texture2D(aDoku, aQ.xz), aZ = texture2D(aDoku, aQ.xy), aD = aX*aAg.x + aY*aAg.y + aZ*aAg.z;
float aIri = texture2D(aDoku, aQ.xz*.17 + aQ.yx*vec2(.13, .07)).r, aTon = (aD.r - .5) * aDet.y * 1.5 + (aIri - .5) * aDet.y * .8, aUz = length(vViewPosition);
diffuseColor.rgb *= max(1. + aTon, .2) * mix(vec3(.9,.95,1.1), vec3(1.08,1.01,.92), clamp(.5 + aTon, 0., 1.));
float aEg = length(fwidth(aN)) / (length(fwidth(aP)) + 1e-4); diffuseColor.rgb *= 1. + .3 * smoothstep(1.5, 14., aEg) * (1. - smoothstep(10., 30., aUz)) * (.4 + aD.r) * step(.01, aDet.y);
float aYer = aW.y - texture2D(aArazi, (aW.xz + ${(DUNYA.yari + DUNYA.hucre / 2).toFixed(4)}) / ${(ZEMIN.V * DUNYA.hucre).toFixed(4)}).r;
vec3 aWn = inverseTransformDirection(normalize(aM * aN) * (gl_FrontFacing ? 1. : -1.), viewMatrix);
float aAo = mix(mix(1., .52, aDet.w*.6+.4), 1., smoothstep(-.15, 1.5, aYer)) * mix(.62, 1., smoothstep(-1., .25, aWn.y));
diffuseColor.rgb *= mix(vec3(.2,.26,.46), vec3(1.), aAo);
float aGr = aIri * .7 + aD.r * .3 - .5, aH = aW.y - aSu, aYos = aDet.w * (1. - smoothstep(-1., .9, aW.y - aGr * 5.)) , aKir = aDet.w * (1. - smoothstep(3., 4.5, aW.y - aGr * 3.));
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.66,.78,.62) + vec3(.004,.012,.006), aKir * .55);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.06,.16,.07) * (.5 + aD.r * 1.3), aYos * (.42 + .3 * max(aWn.y, 0.)));
float aCz = aDet.w * (exp(-pow((aW.y - 4.25 - aGr * 2.) * 6., 2.)) * .5 + exp(-pow((aW.y - .75 - aGr * 3.) * 5., 2.)) * .3) * smoothstep(.4, .62, aD.r + aGr);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78,.74,.76), aCz);
float aIs = (1.-smoothstep(.08,.75 + aGr, aW.y - max(aSu, aIslak))) * mix(.35, 1., aDet.w), aDer = max(-aH, 0.), aAlt = (1. - smoothstep(-.12, .04, aH));
diffuseColor.rgb *= mix(1., .58, aIs) * mix(vec3(1.), mix(vec3(.62,1.02,1.), vec3(.2,.62,.7), 1. - exp(-aDer * .35)), aAlt);`;
const FN = `#include <normal_fragment_maps>
vec3 aDz = normal; { vec2 a = aX.gb*2.-1., b = aY.gb*2.-1., c = aZ.gb*2.-1.; vec3 d = vec3(0., a.y, a.x)*aAg.x + vec3(b.x, 0., b.y)*aAg.y + vec3(c.x, c.y, 0.)*aAg.z;
normal = normalize(normal + aM * d * aDet.z * (gl_FrontFacing ? 1. : -1.) * (1. - aIs * .35) * (1. - smoothstep(20., 60., aUz))); }
roughnessFactor = clamp(mix(roughnessFactor * (.72 + aD.a * .56), .24, aIs * .75 * (1. - aAlt)), .06, 1.);
float aNv = clamp(dot(normalize(mix(aDz, normal, .25)), normalize(vViewPosition)), 0., 1.), aFr = pow(1. - aNv, 3.);
totalEmissiveRadiance *= mix(.62, 1.12, aNv);
if (opacity < .99) diffuseColor.a = mix(diffuseColor.a, 1., aFr * .7);
if (aH < 2.4) { vec2 q = aW.xz * .15 + aW.y * vec2(.05, .07); float l = log2(max(aUz * .12, 1.)), k = min(textureLod(aKos, q + aT * vec2(.021, .013), l).r, textureLod(aKos, q * 1.27 - aT * vec2(.017, .023), l).r);
  totalEmissiveRadiance += diffuseColor.rgb * k * vec3(1.2, 2.5, 2.1) * (aAlt * exp(-aDer * .22) * (.35 + .65 * max(aWn.y, 0.)) + (1. - aAlt) * .3 * (1. - smoothstep(0., 2.4, aH)) * (1. - max(aWn.y, 0.))); }
totalEmissiveRadiance += aRim * aFr * (diffuseColor.rgb + .05) * (.35 + .65 * smoothstep(-.6, .6, aWn.y)) * (1. - .92 * smoothstep(.7, .97, aWn.y)) * (1. - .6 * aAlt);`;
// ortam yansıması: ayrı ortam dokusu yokken metal/cam/ıslak yüzey gökyüzünü iki renkle yansıtır
const FE = `#include <lights_fragment_end>
#ifndef USE_ENVMAP
{ vec3 r = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix); float p = material.roughness; vec3 g = mix(aGokA, aGokU, smoothstep(-.35 - p*.4, .55 + p*.4, r.y)) + vec3(1.,.62,.32) * .5 * exp(-pow(r.y * 4. - .4, 2.)) * (1. - p);
reflectedLight.indirectSpecular += g * (material.specularColor + (1. - material.specularColor) * aFr * .5 * (1. - p)) * (1. - p * .45) * (.4 + .6 * aAo); }
#endif`;

export function kur(G) {
  const c = new Map(), doku = {}, ortak = { aArazi: { value: araziYap() }, aKos: { value: kostikYap() }, aT: G.uniform.t, aSu: G.uniform.su, aIslak: { value: -50 }, aRim: { value: new THREE.Color(.75, .95, 1.5) }, aGokA: { value: new THREE.Color(.1, .13, .24) }, aGokU: { value: new THREE.Color(.42, .52, .85) } };
  const dokuAl = ad => doku[ad] ||= dokuYap(D[ad] ? ad : 'boya');
  function uygula(x, ad = 'boya', o = {}) {
    const d = (T[ad] || T.boya)[3], det = new THREE.Vector4(d[0] * (o.olcek ?? 1), o.duzdoku ? 0 : d[1], o.duzdoku ? 0 : d[2], o.leke ?? 1);
    x.onBeforeCompile = s => { Object.assign(s.uniforms, ortak, { aDoku: { value: dokuAl(ad) }, aDet: { value: det } });
      s.vertexShader = s.vertexShader.replace('#include <common>', VP).replace('#include <fog_vertex>', VG);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', FP).replace('#include <color_fragment>', FR).replace('#include <normal_fragment_maps>', FN).replace('#include <lights_fragment_end>', FE); };
    x.customProgramCacheKey = () => 'ayceken'; x.userData.ayc = 1;
    x.clone = () => uygula(new THREE.MeshStandardMaterial().copy(x), ad, o); return x;
  }
  const M = {
    al(ad, o = {}) { const k = ad + JSON.stringify(o); if (c.has(k)) return c.get(k); const [renk, r, m] = T[ad] || T.boya;
      const x = new THREE.MeshStandardMaterial({ color: o.renk ?? renk, roughness: o.puruz ?? r, metalness: o.metal ?? m, vertexColors: !!o.vc, side: o.cift ? THREE.DoubleSide : THREE.FrontSide, flatShading: !!o.duz }); x.name = ad;
      if (ad === 'cam') { x.transparent = true; x.opacity = .5; x.depthWrite = false; } c.set(k, uygula(x, ad, o)); return x; },
    parlak(renk, guc = 2, o = {}) { const k = 'p' + new THREE.Color(renk).getHex() + '_' + guc + JSON.stringify(o); if (c.has(k)) return c.get(k); const x = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: renk, emissiveIntensity: guc, roughness: .5, vertexColors: !!o.vc, side: o.cift ? THREE.DoubleSide : THREE.FrontSide }); x.name = 'parlak'; c.set(k, uygula(x, 'boya', { duzdoku: 1, leke: 0 })); return x; },
    uygula, ortak,
    // grafik.js her karede çağırır: deniz çekilince yüzeyler bir süre ıslak kalır; yansıma ve kenar ışığı sis rengini izler
    tik(dt) { const su = G.uniform.su.value, i = ortak.aIslak; i.value = Math.max(su, i.value - dt * .22); if (i.value - su > 5) i.value = su; const f = G.sahne.fog?.color; if (f) { const k = Math.min(1, dt * 2), e = Math.max(f.r, f.g, f.b, .02); ortak.aGokA.value.lerp(R.copy(f).multiplyScalar(.12 / e), k); ortak.aGokU.value.lerp(R.set(.5, .58, .82).lerp(R2.copy(f).multiplyScalar(.7 / e), .45), k); ortak.aRim.value.lerp(R.set(.75, .95, 1.5).lerp(R2.copy(f).multiplyScalar(1.4 / e), .4), k); } },
  };
  const R = new THREE.Color(), R2 = new THREE.Color();
  G.on('basla', () => { ortak.aIslak.value = -50; });
  return M;
}
