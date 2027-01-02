// Vizör çizgileri: bir katmandaki bütün çizgiler tek birleşik şerit geometrisi + tek gölgelendirici.
// Her şerit açı uzayında kalınlıklı (derece); kenar fwidth ile yumuşar, altında ince koyu hale var.
import * as THREE from 'three';
import { UCUS, malzeme, orgu, ham } from './ortak.js';
const HALE = 0.42;
export const KANAL = { sabit: 0, ufuk: 1, saniye: 2, pil: 3, ses: 4, baglanti: 5 };

export function cizgiler(U, tema, r, tanimlar, sira = 102) {
  const yer = [], dik = [], bil = [], ren = [], idx = [], aralik = []; let n = 0;
  for (const t of tanimlar) {
    let P = t.yol.map(p => new THREE.Vector2(...p));
    if (t.yumusak) P = new THREE.SplineCurve(P).getPoints(t.yumusak);
    else if (P.length === 2) { const m = Math.max(1, Math.round(P[0].distanceTo(P[1]) / 1.5)); P = Array.from({ length: m + 1 }, (_, i) => P[0].clone().lerp(P[1], i / m)); }
    const c = ham(tema[t.renk || 'buz']), w = (t.w || 0.1) / 2, L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + P[i].distanceTo(P[i - 1]));
    const ilk = n; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, s = L[i] / L[L.length - 1];
      for (const y of [-1, 1]) { yer.push(p.x, p.y, 0); dik.push(-dy / l, dx / l, y * (w + HALE)); bil.push(w, s, t.taban ?? 0.2, t.kanal || 0); ren.push(c.r, c.g, c.b, (t.par ?? 1) * (t.uc ? Math.min(1, s / t.uc, (1 - s) / t.uc) : 1)); }
      if (i) idx.push(n - 2, n - 1, n, n - 1, n + 1, n); n += 2; });
    aralik.push([ilk, n, t.renk || 'buz']);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(yer, 3)); g.setAttribute('aDik', new THREE.Float32BufferAttribute(dik, 3));
  g.setAttribute('aBil', new THREE.Float32BufferAttribute(bil, 4)); g.setAttribute('aRenk', new THREE.Float32BufferAttribute(ren, 4)); g.setIndex(idx);
  const u = { uAc: U.uAc, uNokta: U.uNokta, uR: { value: r }, uYukari: { value: new THREE.Vector3(0, 1, 0) }, uG: { value: new Float32Array(6) }, uV: { value: new Float32Array([1, 1, 1, 0, 0, 1]) } };
  const m = orgu(g, malzeme({ uniforms: u,
    vertexShader: UCUS + `uniform float uR; uniform vec3 uYukari; uniform float uG[6]; uniform float uV[6]; attribute vec3 aDik; attribute vec4 aBil, aRenk; varying vec3 vD; varying vec4 vRenk; varying float vK, vDol;
      void main(){ int k = int(aBil.w + 0.5); vec2 a = position.xy; float gor = k == 0 ? 1.0 : uV[k];
        vec2 dik = vec2(aDik.x / cos(a.y * DER), aDik.y);
        vec3 s;
        if (k == 1) { // gerçek ufuk: dünyadaki göz hizası; az başına tam çözüm
          float az = a.x * DER, e = atan((uYukari.z * cos(az) - uYukari.x * sin(az)) / max(uYukari.y, 0.2)) / DER;
          gor *= (1.0 - smoothstep(9.0, 11.0, abs(e))) * smoothstep(0.5, 0.75, uYukari.y);
          a = vec2(a.x, e + a.y) + dik * aDik.z; vec2 q = a * DER; s = uR * vec3(sin(q.x) * cos(q.y), sin(q.y), -cos(q.x) * cos(q.y));
        } else s = kure(a + dik * aDik.z, uR);
        vK = sira(s, aBil.z + aBil.y * 0.35); vD = vec3(aDik.z, aBil.x, 0.0); vRenk = vec4(aRenk.rgb, aRenk.a * gor);
        vDol = (k >= 2 && k <= 4) ? (uG[k] - aBil.y) * 60.0 : 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(ucus(s, vK), 1.0); }`,
    fragmentShader: `varying vec3 vD; varying vec4 vRenk; varying float vK, vDol;
      float parilti(float kk){ return smoothstep(0.7, 1.0, kk) * (1.0 - smoothstep(1.0, 1.5, kk)); }
      void main(){ float d = abs(vD.x), aa = max(fwidth(vD.x), 1e-4) * 0.8, y = max(vD.y, aa * 0.75);
        float ic = (1.0 - smoothstep(y - aa * 0.5, y + aa, d)) * min(1.0, vD.y / y + 0.25);
        float dol = mix(0.3, 1.0, clamp(vDol, 0.0, 1.0)), p = parilti(vK), o = smoothstep(0.02, 0.3, vK);
        float isil = exp(-d * d * 42.0) * (0.13 + p * 0.5), golge = exp(-d * d * 30.0) * 0.34;
        float g = vRenk.a * dol;
        vec3 c = mix(vRenk.rgb, vec3(1.0), 0.15 + p * 0.5) * ic + vRenk.rgb * isil;
        gl_FragColor = vec4(c * g, clamp(ic * 0.8 * g + golge * min(1.0, g * 1.4), 0.0, 1.0)) * o; if (gl_FragColor.a < 0.003) discard; }` }), sira);
  return { mesh: m, u, boya() { const A = g.attributes.aRenk; for (const [a, b, k] of aralik) { const c = ham(tema[k]); for (let i = a; i < b; i++) A.setXYZ(i, c.r, c.g, c.b); } A.needsUpdate = true; } };
}
