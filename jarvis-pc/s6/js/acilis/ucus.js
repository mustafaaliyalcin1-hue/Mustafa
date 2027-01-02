// Uçan zırh plakaları: gövde ve kask aynı yörüngeyi kullanır. Hesap tepe gölgelendiricisindedir; her plaka kendi başlangıcını, kavisini, dönüşünü ve zamanını köşelerinde taşır.
// Yol: halkada büyüyerek belirir → kavisle gelir → yerinin 4 cm dışında bir an durur → tok diye oturur, pahı kısa süre ışır.
import * as THREE from 'three';
import { plakaMalzeme } from '../zirh/plaka.js';

const BAS = `attribute vec3 aMer, aBas, aOrt, aDis; attribute vec4 aDon; attribute vec3 aAn; uniform float uT, uParla; uniform mat3 uKok; varying float vPar, vUcus;
vec3 cevir(vec3 v, vec3 e, float a){ float c = cos(a), s = sin(a); return v * c + cross(e, v) * s + e * dot(e, v) * (1.0 - c); }
`;
// aBas/aOrt: kök çerçevesinde (gövde yönü ya da baş) son yere göre kayma; aAn: [başlangıç, süre, duruş payı]
const UCAN = `float u = clamp((uT - aAn.x) / aAn.y, 0.0, 1.0); vPar = 0.0; vUcus = 1.0 - smoothstep(0.7, 1.0, u);
if (u < 1.0) { float k = min(u / 0.8, 1.0), q = 1.0 - k; q = q * q * (1.0 + 0.9 * k); float ot = max(0.0, (u - 0.8) / 0.2); ot = ot * ot * ot; float boy = smoothstep(0.0, 0.16, u);
  float d = aDon.w * q; yer = cevir((yer - aMer) * boy, aDon.xyz, d) + aMer; dik = cevir(dik, aDon.xyz, d);
  vec3 kay = aBas * q * q + aOrt * 2.0 * q * (1.0 - q); mat3 B = mat3(uKemik[int(aKemik + 0.5)]); yer += (uKok * kay) * B; yer += aDis * aAn.z * (1.0 - ot) * smoothstep(0.3, 0.8, u);
  vPar = (1.0 - smoothstep(0.05, 0.4, u)) * 0.9 * uParla; }
else { float s = uT - aAn.x - aAn.y; vPar = smoothstep(0.0, 0.07, s) * exp(-max(0.0, s - 0.07) * 3.2) * uParla; }
`;
export function ucanMalzeme(J, kemik, o = {}) {
  const m = plakaMalzeme(J, { kemik, ekTepe: UCAN, ekUniform: { uT: { value: 0 }, uParla: { value: 1 }, uKok: { value: new THREE.Matrix3() } }, ...o });
  m.vertexShader = m.vertexShader.replace('void main', BAS + 'void main');
  m.fragmentShader = m.fragmentShader.replace('varying float vTon;', 'varying float vTon, vPar, vUcus;').replace(/\}\s*$/, ` if (vTon > 1.5 && vTon < 2.1) { float s = vY.y * 46.0, w = fwidth(s); gl_FragColor.rgb *= mix(1.0 - 0.45 * smoothstep(0.72, 0.72 + w + 0.06, abs(fract(s) - 0.5) * 2.0), 0.9, smoothstep(0.3, 0.8, w)); } // koyu yüzlerde ince yivler
    gl_FragColor.rgb = gl_FragColor.rgb * (1.0 + (vTon > 0.5 && vTon < 1.5 ? 0.1 : 0.8) * vUcus) + (vTon < 2.5 ? vec3(0.022, 0.034, 0.042) * vUcus : vec3(0.0)); gl_FragColor.rgb += uBuz * vPar * (vTon > 0.5 && vTon < 1.5 ? 0.42 : 0.12); }`);
  return m;
}
// Geometriye uçuşunu yazar. son: plakanın kök çerçevesindeki son yeri, bas/orta: aynı çerçevede başlangıç ve kavis noktası, dis: kemik çerçevesinde dışa bakan yön.
const _e = new THREE.Vector3();
export function ucusYaz(g, { merkez, son, bas, orta, dis, don = [0, 1, 0, 1], an, sure = 1.2, pay = 0.04 }) {
  const n = g.attributes.position.count; _e.set(don[0], don[1], don[2]).normalize();
  const koy = (ad, v) => { const d = new Float32Array(n * v.length); for (let i = 0; i < n; i++) d.set(v, i * v.length); g.setAttribute(ad, new THREE.BufferAttribute(d, v.length)); };
  koy('aMer', merkez); koy('aBas', [bas[0] - son[0], bas[1] - son[1], bas[2] - son[2]]); koy('aOrt', [orta[0] - son[0], orta[1] - son[1], orta[2] - son[2]]); koy('aDis', dis); koy('aDon', [_e.x, _e.y, _e.z, don[3]]); koy('aAn', [an, sure, pay]);
  return g;
}
