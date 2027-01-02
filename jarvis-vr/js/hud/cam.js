// Vizör camı: göz çevresini saran ince cam kenarı ve açılıp kapanırken camdan geçen ışık dalgası.
import * as THREE from 'three';
import { UCUS, malzeme, orgu, ham, izgara } from './ortak.js';

// Vizör açıklığı (derece): yatık yumuşak dikdörtgen, altta burun payı.
export function aciklik(t) {
  const c = Math.cos(t), s = Math.sin(t), us = 2 / 2.9, x = Math.sign(c) * Math.pow(Math.abs(c), us) * 44.5, ust = s > 0;
  let y = Math.sign(s) * Math.pow(Math.abs(s), us) * (ust ? 27.5 : 32); if (!ust) y += 4.6 * Math.exp(-(x / 10) * (x / 10));
  return [x, y];
}
export function camKenari(U, tema, r) {
  // eşit aralıklı örnekle (köşe ve burun payı pürüzsüz olsun)
  const HAM = Array.from({ length: 2401 }, (_, i) => aciklik(i / 2400 * Math.PI * 2)), UZ = [0]; for (let i = 1; i <= 2400; i++) UZ.push(UZ[i - 1] + Math.hypot(HAM[i][0] - HAM[i - 1][0], HAM[i][1] - HAM[i - 1][1]));
  const al = k => { k = (k % 1 + 1) % 1 * UZ[2400]; let a = 0, b = 2400; while (b - a > 1) { const o = (a + b) >> 1; UZ[o] > k ? b = o : a = o; } const f = (k - UZ[a]) / (UZ[b] - UZ[a] || 1); return [HAM[a][0] + (HAM[b][0] - HAM[a][0]) * f, HAM[a][1] + (HAM[b][1] - HAM[a][1]) * f]; };
  const N = 168, S = [-3.5, -1, -0.3, 0.3, 1.0, 1.9, 5, 14, 34], yer = [], bil = [], idx = [];
  for (let i = 0; i <= N; i++) { const [x, y] = al(i / N), [x1, y1] = al((i + 1) / N), [x0, y0] = al((i - 1) / N), t = i / N * Math.PI * 2; let nx = y1 - y0, ny = -(x1 - x0); const l = Math.hypot(nx, ny); nx /= l; ny /= l;
    const ul = Math.hypot(x, y); for (const s of S) { const f = Math.min(1, Math.max(0, (s - 1) / 4)), ox = nx + (x / ul - nx) * f, oy = ny + (y / ul - ny) * f; yer.push(x + ox * s, y + oy * s, 0); bil.push(s, t); } }
  const M = S.length; for (let i = 0; i < N; i++) for (let j = 0; j < M - 1; j++) { const a = i * M + j, b = a + M; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(yer, 3)); g.setAttribute('aBil', new THREE.Float32BufferAttribute(bil, 2)); g.setIndex(idx);
  const u = { uAc: U.uAc, uR: { value: r }, uBas: { value: new THREE.Vector2() }, uBuz: { value: ham(tema.buz) }, uNokta: U.uNokta, uCan: { value: 0 }, uRenk: { value: ham(tema.buz) } }; // uCan: Jarvis'in canlılığı + gerçek ses düzeyi
  const m = orgu(g, malzeme({ uniforms: u,
    vertexShader: UCUS + `uniform float uR; attribute vec2 aBil; varying vec2 vB; varying float vK;
      void main(){ vB = aBil; vec2 q = clamp(position.xy, vec2(-75.0, -58.0), vec2(75.0, 58.0)) * DER; vec3 s = uR * vec3(sin(q.x) * cos(q.y), sin(q.y), -cos(q.x) * cos(q.y)); vK = sira(s, 0.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(s, 1.0); }`,
    fragmentShader: `uniform vec2 uBas; uniform vec3 uBuz, uRenk; uniform float uCan; varying vec2 vB; varying float vK;
      float serit(float d, float w){ float aa = max(fwidth(d), 1e-4); return 1.0 - smoothstep(w - aa * 0.5, w + aa, abs(d)); }
      void main(){ float s = vB.x, t = vB.y, k = smoothstep(0.1, 1.0, vK), p = smoothstep(0.5, 1.0, vK) * (1.0 - smoothstep(1.0, 1.5, vK));
        // baş döndükçe cam kenarında kayan yansımalar
        float a = pow(0.5 + 0.5 * cos(t - 1.05 - uBas.x * 1.3 + uBas.y * 0.8), 14.0), b = pow(0.5 + 0.5 * cos(t - 3.75 + uBas.x * 0.9 + uBas.y), 22.0);
        float yan = 0.16 + 0.75 * a + 0.5 * b + p * 0.8;
        float kenar = serit(s, 0.085) * yan + serit(s - 1.35, 0.05) * yan * 0.45;
        float pah = smoothstep(0.0, 0.25, s) * (1.0 - smoothstep(0.7, 1.35, s)) * (0.05 + 0.16 * a + 0.1 * b);
        float ic = smoothstep(-3.5, 0.0, s) * step(s, 0.0) * (0.015 + 0.05 * a);
        float nef = uCan * (serit(s, 0.13) * 0.55 + exp(-max(0.0, -s) * 1.3) * smoothstep(-3.5, -1.5, s) * step(s, 0.0) * 0.20); // kenar ışığı sesle nefes alır
        float koyu = smoothstep(0.0, 1.35, s) * 0.08 + smoothstep(1.2, 14.0, s) * 0.2;
        gl_FragColor = vec4(mix(uBuz, vec3(1.0), 0.35) * (kenar + pah + ic) + uRenk * nef, clamp(koyu + kenar * 0.5 + nef * 0.4, 0.0, 1.0)) * k; if (gl_FragColor.a + gl_FragColor.r < 0.003) discard; }` }), 100);
  return { mesh: m, u };
}
// Açılırken elden yayılan dalga cephesi: cam kaplaması yalnız ışık geçerken görünür.
export function dalga(U, tema, r) {
  const u = { uAc: U.uAc, uNokta: U.uNokta, uR: { value: r }, uBuz: { value: ham(tema.buz) } };
  const m = orgu(izgara(92, 66, 30, 22), malzeme({ uniforms: u,
    vertexShader: UCUS + `uniform float uR; varying vec2 vA; varying float vD; void main(){ vA = position.xy; vec3 s = kure(vA, uR); vD = acos(clamp(dot(normalize(s), normalize(uNokta)), -1.0, 1.0)); gl_Position = projectionMatrix * modelViewMatrix * vec4(s, 1.0); }`,
    fragmentShader: `uniform float uAc; uniform vec3 uBuz; varying vec2 vA; varying float vD;
      void main(){ float on = uAc * 1.75 - 0.12, d = vD - on;
        float cephe = exp(-d * d * 1500.0), iz = d < 0.0 ? exp(d * 6.5) : 0.0;
        // vizör bükümünü izleyen ince enlem çizgileri
        float q = abs(fract(vA.y / 1.5) - 0.5) * 1.5, aa = fwidth(vA.y); float tel = 1.0 - smoothstep(0.03, 0.03 + aa * 1.2, 0.75 - q);
        float son = 1.0 - smoothstep(0.75, 1.1, uAc), bas = smoothstep(0.0, 0.1, uAc);
        float kn = 1.0 - smoothstep(0.8, 1.0, max(abs(vA.x) / 46.0, abs(vA.y) / 33.0));
        float g = (cephe * 0.34 + iz * (0.06 + tel * 0.28)) * son * bas * kn;
        gl_FragColor = vec4(mix(uBuz, vec3(1.0), cephe * 0.5) * g, g * 0.35); if (g < 0.004) discard; }` }), 101);
  return { mesh: m, u };
}
