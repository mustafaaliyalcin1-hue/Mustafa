// Jarvis'in varlığı: vizörün alt kenar çizgisi ortada tellere ayrılır. Teller iki uçta çizgiye bağlıdır; sese göre açılır,
// dinlerken dalga içeri akar, konuşurken dışarı yayılır, düşünürken 3B örülür, hatada ortadan kopar.
import * as THREE from 'three';
import { UCUS, malzeme, orgu, ham, dokuYap, temizle, yaz, yumusa } from './ortak.js';
export const IMZA = { el: -20.6, gen: 13.5 };
const AD = ['bos', 'dinliyor', 'dusunuyor', 'konusuyor', 'hata'], ETIKET = ['', 'DİNLİYORUM', 'DÜŞÜNÜYORUM', '', 'SORUN VAR'];

export function imza(U, tema, r) {
  const TEL = 9, N = 76, yer = [], idx = []; let n = 0;
  for (let j = 0; j < TEL; j++) { const i = j / (TEL - 1) * 2 - 1; for (let k = 0; k <= N; k++) { for (const y of [-1, 1]) yer.push(k / N * 2 - 1, i, y); if (k) idx.push(n - 2, n - 1, n, n - 1, n + 1, n); n += 2; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(yer, 3)); g.setIndex(idx);
  const u = { uAc: U.uAc, uNokta: U.uNokta, uR: { value: r }, uZ: { value: 0 }, uSev: { value: 0 }, uS: { value: new THREE.Vector4(0, 0, 0, 0) }, uBos: { value: 1 }, uRenk: { value: ham(tema.buz) }, uVurgu: { value: ham(tema.amber) } };
  const tel = orgu(g, malzeme({ uniforms: u,
    vertexShader: UCUS + `uniform float uR, uZ, uSev, uBos; uniform vec4 uS; varying float vY, vK, vPar, vW, vI;
      // dönen: (el kayması derece, derinlik derece)
      vec2 tel(float s, float i){ float e = max(0.0, 1.0 - s * s), e2 = e * sqrt(max(e, 0.0)), m = sqrt(s * s + 0.018);
        vec2 o = uBos * vec2(e2 * i * (0.62 + 0.16 * sin(uZ * 0.9)) + e * 0.16 * sin(s * 3.0 + uZ * 0.55 + i * 1.7), e2 * i * 1.2);
        o += uS.x * vec2(e2 * ((i * 0.5 + 0.5) * (1.3 + 1.5 * uSev) - 0.25) + e * (0.10 + 0.55 * uSev) * sin(11.0 * m + uZ * 6.0 + i * 1.3), e2 * i * 2.2);
        float f = i * 3.14159 + s * 5.5 + uZ * 2.1; o += uS.y * e * vec2(sin(f) * 0.95, cos(f) * 3.0);
        o += uS.z * vec2(e2 * i * (0.5 + 0.9 * uSev) + e2 * (0.10 + 1.25 * uSev) * sin(8.5 * m - uZ * 7.5 + i * 0.9) * (1.0 - 0.35 * abs(i)), e2 * i * 2.6);
        o += uS.w * vec2(-e2 * (0.62 + 0.4 * i) * smoothstep(1.0, 0.1, m) + 0.06 * sin(uZ * 1.4 + i), 0.0);
        return o; }
      vec3 nok(float s, float i){ vec2 o = tel(s, i); o.x *= 1.45; return kure(vec2(s * ${IMZA.gen.toFixed(1)}, ${IMZA.el.toFixed(1)} + o.x), uR * (1.0 - o.y * 0.02)); }
      void main(){ float s = position.x, i = position.y; vec3 a = nok(s, i), t = normalize(nok(min(s + 0.02, 1.02), i) - nok(s - 0.02, i));
        vec3 dik = normalize(cross(t, normalize(a))); float w = 0.055 + 0.03 * (1.0 - abs(i)); vW = w; vY = position.z * (w + 0.3); vI = i;
        vec3 p = a + dik * vY * DER * uR;
        vK = sira(a, 0.5); float m = abs(s);
        float atim = exp(-pow((s - sin(uZ * 1.9 + i * 0.25) * 0.92) * 7.0, 2.0));
        vPar = uBos * (0.56 + 0.14 * sin(uZ * 0.9)) + uS.x * (0.7 + 0.5 * uSev) + uS.y * (0.34 + 1.3 * atim) + uS.z * (0.62 + 0.7 * uSev * (1.0 - m)) + uS.w * 0.75 * smoothstep(0.10, 0.2, m + 0.03 * i);
        vPar *= mix(1.0, 0.55, abs(i)); vPar *= mix(1.0, 0.45, smoothstep(0.9, 1.0, m));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(ucus(p, vK), 1.0); }`,
    fragmentShader: `uniform vec3 uRenk; varying float vY, vK, vPar, vW, vI;
      void main(){ float d = abs(vY), aa = max(fwidth(vY), 1e-4) * 0.8, y = max(vW, aa * 0.75), ic = (1.0 - smoothstep(y - aa * 0.5, y + aa, d)) * min(1.0, vW / y + 0.2);
        float p = smoothstep(0.7, 1.0, vK) * (1.0 - smoothstep(1.0, 1.5, vK)), o = smoothstep(0.02, 0.3, vK);
        vec3 c = mix(uRenk, vec3(1.0), clamp(vPar * 0.35 + p * 0.4, 0.0, 0.7)) * ic + uRenk * exp(-d * d * 60.0) * 0.16;
        gl_FragColor = vec4(c * vPar, clamp(ic * 0.75 * min(vPar, 1.0) + exp(-d * d * 45.0) * 0.2, 0.0, 1.0)) * o; if (gl_FragColor.a < 0.003) discard; }` }), 112);

  // durum sözcüğü: dört satır tek dokuda, satır uniform'la seçilir
  const c = document.createElement('canvas'), P = 36, SY = 62; c.width = 12 * P; c.height = SY * 4; const x = c.getContext('2d');
  function boya() { temizle(x, c); for (let i = 1; i < 5; i++) { if (!ETIKET[i]) continue; x.letterSpacing = '5px'; yaz(x, ETIKET[i], c.width / 2, SY * i - 17, 'dar', 46, ['', tema.buz, tema.amber, tema.yazi, tema.uyari][i], 'center'); } } boya();
  const e = { uAc: U.uAc, uNokta: U.uNokta, uR: { value: r }, uDoku: { value: dokuYap(c) }, uSatir: { value: 0 }, uOrt: { value: 0 } };
  const eg = new THREE.PlaneGeometry(12, SY / P, 10, 1); eg.translate(0, IMZA.el - 3.0, 0);
  const etiket = orgu(eg, malzeme({ uniforms: e, vertexShader: UCUS + `uniform float uR; varying vec2 vUv; varying float vK; void main(){ vUv = uv; vec3 s = kure(position.xy, uR); vK = sira(s, 0.9); gl_Position = projectionMatrix * modelViewMatrix * vec4(ucus(s, vK), 1.0); }`,
    fragmentShader: `uniform sampler2D uDoku; uniform float uSatir, uOrt; varying vec2 vUv; varying float vK; void main(){ gl_FragColor = texture2D(uDoku, vec2(vUv.x, 1.0 - (uSatir + 1.0 - vUv.y) / 4.0)) * uOrt * smoothstep(0.4, 1.0, vK); if (gl_FragColor.a < 0.003) discard; }` }), 113);

  const renkler = () => [tema.buz, tema.parlak, tema.amber, tema.buz, tema.uyari].map(ham); let RENK = renkler(); const A = [1, 0, 0, 0, 0]; let satir = 0;
  return { mesh: [tel, etiket], u, boya() { boya(); e.uDoku.value.needsUpdate = true; RENK = renkler(); }, kalite(k) { g.setDrawRange(0, k ? Infinity : idx.length / TEL * 5); },
    tick(dt, d, seviye) { const h = Math.max(0, AD.indexOf(d)); u.uZ.value += dt; u.uSev.value = yumusa(u.uSev.value, Math.min(1, seviye || 0), dt, seviye > u.uSev.value ? 0.03 : 0.12);
      for (let i = 0; i < 5; i++) A[i] = yumusa(A[i], i === h ? 1 : 0, dt, 0.13);
      u.uBos.value = A[0]; u.uS.value.set(A[1], A[2], A[3], A[4]); u.uRenk.value.lerp(RENK[h], 1 - Math.pow(0.5, dt / 0.12));
      const et = ETIKET[h] ? h : 0; if (et && satir !== et && e.uOrt.value < 0.08) { satir = et; e.uSatir.value = et - 1; }
      e.uOrt.value = yumusa(e.uOrt.value, et && satir === et ? 1 : 0, dt, 0.07); etiket.visible = e.uOrt.value > 0.01; } };
}
