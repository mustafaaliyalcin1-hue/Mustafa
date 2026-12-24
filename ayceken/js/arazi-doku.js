// AYÇEKEN · arazi: kodla üretilen döşenebilir dokular ve kıyı/su altı GLSL parçaları (arazi.js ve arazi-doga.js kullanır).
import * as THREE from '../vendor/three/three.module.min.js';
const h2 = (x, y, s) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const mod = (a, b) => (a % b + b) % b;
function deger(u, v, P, s) { u *= P; v *= P; const i = Math.floor(u), j = Math.floor(v); let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const i0 = mod(i, P), i1 = mod(i + 1, P), j0 = mod(j, P), j1 = mod(j + 1, P);
  return (h2(i0, j0, s) * (1 - a) + h2(i1, j0, s) * a) * (1 - b) + (h2(i0, j1, s) * (1 - a) + h2(i1, j1, s) * a) * b; }
const fbm = (u, v, P, s, n) => { let a = .5, t = 0, r = 0; for (let k = 0; k < n; k++) { r += a * deger(u, v, P, s + k); t += a; a *= .52; P *= 2; } return r / t; };
const wo = [0, 0, 0];                                       // F1, F2, hücre rastgelesi
function hucre(u, v, P, s) { u *= P; v *= P; const i = Math.floor(u), j = Math.floor(v); let f1 = 9, f2 = 9, id = 0;
  for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const a = mod(i + x, P), b = mod(j + y, P), dx = i + x + .1 + .8 * h2(a, b, s) - u, dy = j + y + .1 + .8 * h2(a, b, s + 1) - v, d = Math.sqrt(dx * dx + dy * dy); if (d < f1) { f2 = f1; f1 = d; id = h2(a, b, s + 2); } else if (d < f2) f2 = d; } wo[0] = f1; wo[1] = f2; wo[2] = id; return wo; }
const sik = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function dokular(G) {
  const S = 256, n = S * S, yap = () => new Uint8Array(n * 4), D = yap(), A = yap(), C = yap(), kum = new Float32Array(n), kaya = new Float32Array(n), cakil = new Float32Array(n), catlak = new Float32Array(n);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const k = j * S + i, u = i / S, v = j / S, f = fbm(u, v, 5, 1, 5), ince = deger(u, v, 96, 40);
    let w = hucre(u + (f - .5) * .03, v + (f - .5) * .03, 6, 11); const cat = sik(.015, .13, w[1] - w[0]); catlak[k] = cat * .75 + f * .35;
    w = hucre(u, v, 15, 23); const buyuk = w[2] > .3 ? 1 : .35; cakil[k] = sik(.52, .05, w[0]) * buyuk;
    const wx = u + (deger(u, v, 6, 31) - .5) * .09, wy = v + (deger(u, v, 6, 37) - .5) * .09; w = hucre(wx, wy, 7, 51); const kos = Math.pow(1 - sik(0, .34, w[1] - w[0]), 2.2);
    kum[k] = f * .55 + ince * .16 + fbm(u, v, 24, 61, 2) * .3; const r = 1 - Math.abs(fbm(u, v, 4, 71, 4) * 2 - 1); w = hucre(u + r * .04, v * 1 + f * .05, 5, 81); kaya[k] = r * .62 + fbm(u, v, 7, 91, 4) * .55 + w[2] * sik(0, .22, w[1] - w[0]) * .16 + ince * .06;
    D[k * 4] = f * 255; D[k * 4 + 1] = cat * 255; D[k * 4 + 2] = cakil[k] * 255; D[k * 4 + 3] = kos * 255; }
  const nor = (h, o, kn, guc) => { for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const a = h[j * S + mod(i - 1, S)] - h[j * S + (i + 1) % S], b = h[mod(j - 1, S) * S + i] - h[(j + 1) % S * S + i], k = (j * S + i) * 4 + kn; o[k] = Math.max(0, Math.min(255, 127.5 + a * guc * 127)); o[k + 1] = Math.max(0, Math.min(255, 127.5 + b * guc * 127)); } };
  nor(kum, A, 0, 4.5); nor(kaya, A, 2, 5); nor(cakil, C, 0, 2.6); nor(catlak, C, 2, 3.4);
  const t = d => { const x = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.magFilter = THREE.LinearFilter; x.minFilter = THREE.LinearMipmapLinearFilter; x.generateMipmaps = true; x.anisotropy = Math.min(G.telefon ? 2 : 6, G.render.capabilities.getMaxAnisotropy()); x.needsUpdate = true; return x; };
  return { tVeri: { value: t(D) }, tNorA: { value: t(A) }, tNorB: { value: t(C) } };
}
// Gelgit izi + ıslaklık + kostik. kaya: 0 kum .. 1 taş. isima: eklenecek ışıma (kostik)
export const KIYI = /* glsl */`
uniform float uSu, uIslak, uT; uniform sampler2D tVeri, tNorA, tNorB;
vec3 kiyi(vec3 c, vec3 p, vec3 n, inout float puruz, float kaya, float yosunlu, out vec3 isima){
  vec2 q = p.xz + p.y * vec2(.37, .61); float a = texture2D(tVeri, q * .083).r - .5, b = texture2D(tVeri, q * .39 + .3).r - .5, y = p.y + a * 1.1 + b * .5;
  // orta su çizgisinin altı: yosun kuşağı; üstünde midye/kireç benekleri
  float kus = (1. - smoothstep(-.35, .35, y)) * smoothstep(-6.5, -1.4, y), leke = smoothstep(-.08, .12, a + b * .7);
  c = mix(c, mix(vec3(.030, .085, .050), vec3(.075, .135, .045), b + .5) * (1. + b), kus * mix(leke * .5, .80, kaya) * yosunlu);
  c = mix(c, vec3(.036, .060, .048), (1.-smoothstep(.05,.55, abs(y - .45))) * .55 * mix(leke, 1., kaya) * yosunlu);
  float ben = smoothstep(.55, .8, texture2D(tVeri, q * .62).b) * smoothstep(-1., .1, y) * (1.-smoothstep(.7,1.7, y)) * kaya * step(-.05, a); c = mix(c, vec3(.36, .35, .33), ben * .5);
  // kabarık su çizgisi: sürüklenmiş kuru yosun şeridi ve tuz izi
  float ust = (1.-smoothstep(.06,.34, abs(y - 3.75))) * smoothstep(-.12, .16, b + a * .5); c = mix(c, vec3(.045, .042, .026), ust * .72 * yosunlu);
  c = mix(c, c * 1.25 + .05, (1.-smoothstep(.02,.16, abs(y - 4.15))) * .45 * yosunlu);
  // ıslaklık (deniz çekilince yavaş kurur)
  float isl = (1. - smoothstep(uIslak - .02, uIslak + .42, p.y + a * .5 + b * .2)), su = smoothstep(-.05, .25, uSu - p.y);
  c *= mix(1., .60, isl); c = mix(c, c * c * 1.2 + c * .35, isl * .5);
  float duz = smoothstep(.75, .98, n.y); puruz = mix(puruz, mix(.42, .20, duz * smoothstep(.0, .22, .12 - b)), isl * (1. - su));
  float der = max(uSu - p.y, 0.); c *= mix(vec3(1.), vec3(.50, .80, .86), clamp(der * .12, 0., 1.));
  isima = vec3(0.);
  if (der > .02) { vec2 r = p.xz + p.y * .4; float k1 = texture2D(tVeri, r * .105 + vec2(uT * .017, uT * .011)).a, k2 = texture2D(tVeri, r.yx * .137 + vec2(-uT * .013, uT * .019)).a;
    float k = min(k1, k2) * 1.9 + k1 * k2 * 1.3; isima = (c * .9 + .012) * vec3(.62, 1., .92) * k * smoothstep(0., .5, der) * exp(-der * .15) * (.25 + .75 * max(n.y, 0.)) * 1.5; }
  return c; }
`;
