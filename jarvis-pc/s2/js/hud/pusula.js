// Üst pusula şeridi: başın yönü. 0° = açılışta baktığın yön ("İLERİ"); gerçek kuzey değildir.
// 360°'lik ölçek bir kez çizilir; yön yalnız uniform kaydırır (tuval çizimi yok). Rakamlar aynı dokudan.
import * as THREE from 'three';
import { UCUS, malzeme, orgu, ham, dokuYap, temizle, yaz } from './ortak.js';
import { yaziTipi } from '../cekirdek.js';
const SIK = 2.5, GEN = 35, W = 4096, H = 160, SERIT = 92; // SIK: 1 derece görüşte kaç derece yön

export function pusula(U, tema, r) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), P = W * SIK / 360; // piksel / görüş derecesi
  const AD = { 0: 'İLERİ', 90: 'SAĞ', 180: 'ARKA', 270: 'SOL' };
  function boya() { temizle(x, c);
  for (let d = 0; d < 360; d += 5) { const px = d / 360 * W, ana = d % 30 === 0, orta = d % 15 === 0;
    for (const o of d === 0 ? [0, W] : [0]) { x.fillStyle = d === 0 ? tema.amber : ana ? tema.yazi : tema.buz; x.globalAlpha = ana ? 1 : orta ? 0.85 : 0.5;
      const w = ana ? 5 : 3.5, h = ana ? 22 : orta ? 16 : 10; x.fillRect(px + o - w / 2, 0, w, h); x.globalAlpha = 1;
      if (ana) yaz(x, AD[d] || String(d), px + o, 74, AD[d] ? 'baslik' : 'dar', AD[d] ? 46 : 42, d === 0 ? tema.amber : AD[d] ? tema.yazi : tema.soluk, 'center'); } }
  for (let i = 0; i < 10; i++) yaz(x, String(i), 30 + i * 60, H - 12, 'baslik', 52, tema.yazi, 'center');
  yaz(x, '°', 30 + 10 * 60, H - 12, 'baslik', 52, tema.yazi, 'center'); }
  boya(); const doku = dokuYap(c); doku.wrapS = THREE.RepeatWrapping;
  // parça 0: şerit, 1: gösterge çentiği, 2..5: rakam kutuları
  const yer = [], bil = [], uv = [], idx = []; let n = 0;
  const kutu = (x0, x1, y0, y1, tur, nx = 1) => { for (let i = 0; i <= nx; i++) for (const j of [0, 1]) { const k = i / nx; yer.push(x0 + (x1 - x0) * k, j ? y1 : y0, 0); uv.push(k, j); bil.push(tur); if (i && j) idx.push(n - 3, n - 1, n - 2, n - 2, n - 1, n); n++; } };
  const ust = 21.8, alt = ust - SERIT / P; kutu(-GEN / 2, GEN / 2, alt, ust, 0, 28); kutu(-0.55, 0.55, ust + 0.05, ust + 0.85, 1);
  const rg = 60 / P, ry = (H - SERIT) / P, rb = alt - 0.15; for (let i = 0; i < 4; i++) { const m = (i - 1) * rg * 0.5 + (i === 3 ? -0.1 : 0); kutu(m - rg / 2, m + rg / 2, rb - ry, rb, 2 + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(yer, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aTur', new THREE.Float32BufferAttribute(bil, 1)); g.setIndex(idx);
  const u = { uAc: U.uAc, uNokta: U.uNokta, uR: { value: r }, uDoku: { value: doku }, uYon: { value: 0 }, uSayi: { value: 1 }, uRakam: { value: new THREE.Vector4(0, 0, 0, 10) }, uAmber: { value: ham(tema.amber) } };
  const m = orgu(g, malzeme({ uniforms: u,
    vertexShader: UCUS + `uniform float uR, uYon; uniform vec4 uRakam; attribute float aTur; varying vec2 vUv, vY; varying float vK, vT;
      void main(){ vT = aTur; vY = uv; vec3 s = kure(position.xy, uR); vK = sira(s, 0.3);
        if (aTur < 0.5) vUv = vec2(uYon / 360.0 + (uv.x - 0.5) * ${(GEN * SIK / 360).toFixed(5)}, mix(${(1 - SERIT / H).toFixed(4)}, 1.0, uv.y));
        else { float h = aTur < 2.5 ? uRakam.x : aTur < 3.5 ? uRakam.y : aTur < 4.5 ? uRakam.z : uRakam.w; vUv = vec2((h * 60.0 + uv.x * 60.0) / ${W}.0, uv.y * ${(1 - SERIT / H).toFixed(4)}); }
        gl_Position = projectionMatrix * modelViewMatrix * vec4(ucus(s, vK), 1.0); }`,
    fragmentShader: `uniform sampler2D uDoku; uniform vec3 uAmber; uniform float uSayi; varying vec2 vUv, vY; varying float vK, vT;
      void main(){ float o = smoothstep(0.3, 0.95, vK), p = smoothstep(0.7, 1.0, vK) * (1.0 - smoothstep(1.0, 1.5, vK)); vec4 c;
        if (vT > 0.5 && vT < 1.5) { vec2 q = vec2(abs(vY.x - 0.5) * 1.1, vY.y * 0.8); float d = q.x - q.y * 0.55, aa = fwidth(d); c = vec4(uAmber, 1.0) * (1.0 - smoothstep(-aa, aa * 0.5, d)); }
        else { c = texture2D(uDoku, vUv); if (vT < 0.5) { float e = abs(vY.x - 0.5) * 2.0, f = 1.0 - smoothstep(0.55, 1.0, e); float z = 0.42 * (1.0 - smoothstep(0.35, 1.0, e)) * smoothstep(0.0, 0.35, vY.y) * smoothstep(0.0, 0.2, 1.0 - vY.y); c *= f; c.rgb += vec3(0.012, 0.047, 0.075) * z * (1.0 - c.a); c.a += z * (1.0 - c.a); } }
        c.rgb += c.rgb * p * 0.9; gl_FragColor = c * o * (vT > 1.5 ? uSayi : 1.0); if (gl_FragColor.a < 0.003) discard; }` }), 110);
  let son = -1;
  return { mesh: m, u, boya() { boya(); doku.needsUpdate = true; }, yon(d) { d = ((d % 360) + 360) % 360; u.uYon.value = d; const t = Math.round(d) % 360; if (t !== son) { son = t; u.uRakam.value.set(Math.floor(t / 100), Math.floor(t / 10) % 10, t % 10, 10); } } };
}
