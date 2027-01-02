// Kask HUD ortakları: vizör yüzeyi (açı → küre), açılma uçuşu, renk ve yazı yaması.
// Her şey AÇI ile (derece) yerleştirilir: az sağ +, el yukarı +. Bütün katmanlar aynı vizör bükümünden geçer.
import * as THREE from 'three';
import { yaziTipi } from '../cekirdek.js';

// Ham sRGB renk (gölgelendiriciler çıktıyı dönüştürmeden yazar).
export const ham = h => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace);
export const SON = 1.25; // açılma ilerlemesinin üst sınırı (1.0 sonrası "kilitlenme" parıltısı söner)

export const UCUS = /* glsl */`
uniform float uAc; uniform vec3 uNokta;
const float DER = 0.01745329252;
vec3 kure(vec2 a, float r){ a.y *= 1.0 - 0.0002 * a.x * a.x; a *= DER; float c = cos(a.y); return r * vec3(sin(a.x) * c, sin(a.y), -cos(a.x) * c); }
// ışık elin yönünden dışarı yayılır: ele açıca yakın olan önce kilitlenir
float sira(vec3 son, float taban){ float d = acos(clamp(dot(normalize(son), normalize(uNokta)), -1.0, 1.0)); return (uAc - taban * 0.22 - min(d, 1.4) * 0.2714) / 0.42; }
vec3 ucus(vec3 son, float kk){ float k = clamp(kk, 0.0, 1.0), q = k - 1.0, e = 1.0 + 1.9 * q * q * q + 0.9 * q * q;
  vec3 yol = son - uNokta; vec3 yan = cross(yol, vec3(0.0, 0.0, 1.0)); yan /= max(length(yan), 1e-4);
  return uNokta + yol * e + yan * sin(3.14159 * k) * 0.05; }
float parilti(float kk){ return smoothstep(0.7, 1.0, kk) * (1.0 - smoothstep(1.0, 1.5, kk)); }
`;

// Önceden çarpılmış karışım: renk ışık gibi binsin, alfa ise yalnız çizginin/yazının altını hafif koyultsun.
export function malzeme(ek) {
  return new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, ...ek });
}
export function orgu(geo, mal, sira) { const m = new THREE.Mesh(geo, mal); m.frustumCulled = false; m.renderOrder = sira; return m; }

// Merkezi (0,0), ölçüsü derece olan ızgara.
export function izgara(gen, yuk, nx = 20, ny = 3) { const g = new THREE.PlaneGeometry(gen, yuk, nx, ny); return g; }

// Tuvalin tamamını tek clearRect ile silmek Chromium'da bazen eski yazıyı bırakıyor; iki parçada sil.
export function temizle(x, c) { x.setTransform(1, 0, 0, 1, 0, 0); const o = c.width >> 1; x.clearRect(0, 0, o, c.height); x.clearRect(o, 0, c.width - o, c.height); }
export function dokuYap(c) {
  const t = new THREE.CanvasTexture(c); t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}

// Kavisli yazı yaması. u: uYer (derece), uOrt (opaklık), uCan (canlılık).
export function yama(U, { az, el, gen, yuk, ppd = 36, r, taban = 0.6, sira = 120 }) {
  const c = document.createElement('canvas'); c.width = Math.round(gen * ppd); c.height = Math.round(yuk * ppd);
  const x = c.getContext('2d'), doku = dokuYap(c);
  const u = { uAc: U.uAc, uNokta: U.uNokta, uDoku: { value: doku }, uYer: { value: new THREE.Vector2(az, el) }, uOrt: { value: 1 }, uR: { value: r }, uTaban: { value: taban } };
  const mesh = orgu(izgara(gen, yuk, Math.max(6, Math.round(gen)), 4), malzeme({ uniforms: u,
    vertexShader: UCUS + `uniform vec2 uYer; uniform float uR, uTaban; varying vec2 vUv; varying float vK;
      void main(){ vUv = uv; vec3 s = kure(uYer + position.xy, uR); vK = sira(s, uTaban); gl_Position = projectionMatrix * modelViewMatrix * vec4(ucus(s, vK), 1.0); }`,
    fragmentShader: `uniform sampler2D uDoku; uniform float uOrt; varying vec2 vUv; varying float vK;
      float parilti(float kk){ return smoothstep(0.7, 1.0, kk) * (1.0 - smoothstep(1.0, 1.5, kk)); }
      void main(){ vec4 c = texture2D(uDoku, vUv); float p = parilti(vK); float o = uOrt * smoothstep(0.3, 0.95, vK);
        c.rgb += c.rgb * p * vec3(0.5, 0.9, 1.1); gl_FragColor = c * o; if (gl_FragColor.a < 0.003) discard; }` }), sira);
  return { mesh, u, x, P: ppd, g: c.width, y: c.height,
    ciz(fn) { temizle(x, c); x.save(); fn(x, c.width, c.height, ppd); x.restore(); doku.needsUpdate = true; } };
}

// Kenarı yumuşak ince koyu cam (kutu değil): yalnız gölgesi çizilen dikdörtgen.
export function cam(x, sx, sy, g, y, yumusak, koyu = 0.55) {
  x.save(); x.shadowColor = `rgba(3,12,19,${koyu})`; x.shadowBlur = yumusak; x.shadowOffsetX = 8000; x.fillStyle = '#000';
  x.beginPath(); x.roundRect(sx - 8000, sy, g, y, Math.min(g, y) / 2); x.fill(); x.restore();
}
// Koyu hale + yazı: aydınlık odada da okunur.
export function yaz(x, metin, sx, sy, tip, px, renk, hizala = 'left', hale = 0.9) {
  x.font = yaziTipi(tip, px); x.textAlign = hizala; x.textBaseline = 'alphabetic';
  x.shadowColor = `rgba(2,9,15,${hale})`; x.shadowBlur = px * 0.28; x.fillStyle = renk; x.fillText(metin, sx, sy); x.shadowBlur = 0;
}
export function kisalt(x, metin, enCok) {
  if (x.measureText(metin).width <= enCok) return metin;
  let a = 0, b = metin.length; while (a < b) { const o = (a + b + 1) >> 1; if (x.measureText(metin.slice(0, o).trimEnd() + '…').width <= enCok) a = o; else b = o - 1; }
  return metin.slice(0, a).trimEnd() + '…';
}
export function sar(x, metin, enCok) { // kelime kaydırma; sığmayan tek kelimeyi böler
  const sat = []; let s = '';
  for (let k of metin.split(/\s+/)) { if (!k) continue;
    while (x.measureText(k).width > enCok) { let n = k.length - 1; while (n > 1 && x.measureText(k.slice(0, n)).width > enCok) n--; if (s) { sat.push(s); s = ''; } sat.push(k.slice(0, n)); k = k.slice(n); }
    const d = s ? s + ' ' + k : k; if (x.measureText(d).width > enCok) { sat.push(s); s = k; } else s = d; }
  if (s) sat.push(s); return sat;
}
export const yumusa = (a, b, dt, yari) => a + (b - a) * (1 - Math.pow(0.5, dt / yari));
