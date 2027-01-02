// Bütün çizgiler TEK tampon geometride: [sol canlı][sağ canlı][biten çizgiler]. Boş canlı yer dejenere üçgendir.
// Çizim çağrısı: gövde 1 + yalnız çizerken ışık kılıfı 1. Gövde gerçek bir tüp: iki gözde de doğru derinlik verir.
import * as THREE from 'three';
import { sadelestir } from './egri.js';
import { ham } from './tabla.js';
export const KENAR = [5, 6, 8], CANLI = 200, UCGEN = 56000; // kalınlığa göre tüp kenarı; canlı çizgide en çok halka; biten çizgilerin üçgen sınırı
const CAN_K = CANLI * 8, CAN_I = CANLI * 8 * 6, KOSE = UCGEN / 2 + 64, TOPK = CAN_K * 2 + KOSE, TOPI = CAN_I * 2 + UCGEN * 3;
export const SINIR = { kose: TOPK, ucgen: UCGEN };
const COS = KENAR.map(k => Array.from({ length: k }, (_, i) => Math.cos(i / k * 2 * Math.PI))), SIN = KENAR.map(k => Array.from({ length: k }, (_, i) => Math.sin(i / k * 2 * Math.PI)));
const YARI = 0.016; // normal.w = yarıçap/YARI

export const BOYA = { buz: '#63dcff', amber: '#ffae3d', kirmizi: '#ff4a4f', yesil: '#45e88a', mor: '#b184ff', beyaz: '#f4fbff' };

export function seritKur(J) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(TOPK * 3), nor = new Int8Array(TOPK * 4), renk = new Uint8Array(TOPK * 4), dog = new Float32Array(TOPK).fill(-99), ind = new Uint16Array(TOPI);
  const aP = new THREE.BufferAttribute(pos, 3), aN = new THREE.BufferAttribute(nor, 4, true), aR = new THREE.BufferAttribute(renk, 4, true), aD = new THREE.BufferAttribute(dog, 1), aI = new THREE.BufferAttribute(ind, 1), HEPSI = [aP, aN, aR, aD]; for (const a of [...HEPSI, aI]) a.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', aP); geo.setAttribute('aN', aN); geo.setAttribute('aR', aR); geo.setAttribute('aD', aD); geo.setIndex(aI); geo.setDrawRange(0, 0);
  const geoK = new THREE.BufferGeometry(); geoK.setAttribute('position', aP); geoK.setAttribute('aN', aN); geoK.setAttribute('aR', aR); geoK.setAttribute('aD', aD); geoK.setIndex(aI); geoK.setDrawRange(0, 0);
  const u = { uT: { value: 0 }, uInce: { value: 0 }, uAmber: { value: ham('#fff0cf') } };
  const govde = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, toneMapped: false, transparent: false,
    vertexShader: `uniform float uT, uInce; attribute vec4 aN, aR; attribute float aD; varying vec3 vN, vP, vR; varying float vS;
      void main(){ vec3 p = position - aN.xyz * aN.w * ${YARI.toFixed(4)} * uInce; vN = aN.xyz; vP = p; vR = aR.rgb; vS = exp(-max(0., uT - aD) * 3.2); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `uniform vec3 uAmber; varying vec3 vN, vP, vR; varying float vS;
      void main(){ vec3 n = normalize(vN), v = normalize(cameraPosition - vP); float q = abs(dot(n, v)), is = .5 + .5 * n.y;
        vec3 c = vR * (.50 + .34 * is) * mix(.42, 1., smoothstep(.05, .55, q)); // kenarda koyu, doygun: aydınlık odada da seçilir
        c += vR * .18; float cek = smoothstep(.62, .98, q); c = mix(c, mix(vR, vec3(1.), .58), cek * .62); // ortada parlak ışık damarı
        c = mix(c, uAmber, vS * (.30 + .55 * cek)); gl_FragColor = vec4(c, 1.); }` }));
  const kilif = new THREE.Mesh(geoK, J.mat.isikShader({ uniforms: u, side: THREE.BackSide, vertexShader: `uniform float uT; attribute vec4 aN, aR; attribute float aD; varying vec3 vN, vP, vR; varying float vS; void main(){ float s = exp(-max(0., uT - aD) * 2.4); vec3 p = position + aN.xyz * (.0035 + aN.w * ${YARI.toFixed(4)} * .9) * step(.001, aN.w); vN = aN.xyz; vP = p; vR = aR.rgb; vS = s; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: 'varying vec3 vN, vP, vR; varying float vS; void main(){ float q = abs(dot(normalize(vN), normalize(cameraPosition - vP))); gl_FragColor = vec4(vR, q * q * .55 * vS + q * q * .10); }' }));
  for (const m of [govde, kilif]) { m.frustumCulled = false; m.userData.isinYok = true; m.visible = false; } govde.renderOrder = 20; kilif.renderOrder = 21;

  const kirlet = (a, bas, say) => { a.addUpdateRange(bas * a.itemSize, say * a.itemSize); a.needsUpdate = true; };
  // tüp yaz: P'nin n noktası, kenar sayısı k; çerçeve noktadan noktaya en az dönerek taşınır
  function boru(P, n, kal, renkAd, vO, D) {
    const k = KENAR[kal], C = COS[kal], S = SIN[kal], R = rgb[renkAd] || rgb.buz; let nx = 0, ny = 0, nz = 0, v = vO;
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1) * 4, b = Math.min(n - 1, i + 1) * 4, j = i * 4; let tx = P[b] - P[a], ty = P[b + 1] - P[a + 1], tz = P[b + 2] - P[a + 2], l = Math.hypot(tx, ty, tz); if (l < 1e-7) { tx = 0; ty = 1; tz = 0; } else { tx /= l; ty /= l; tz /= l; }
      if (!i) { if (Math.abs(ty) < 0.9) { nx = tz; ny = 0; nz = -tx; } else { nx = 0; ny = -tz; nz = ty; } } let d = nx * tx + ny * ty + nz * tz; nx -= tx * d; ny -= ty * d; nz -= tz * d; l = Math.hypot(nx, ny, nz); if (l < 1e-5) { nx = ty; ny = -tx; nz = 0; l = Math.hypot(nx, ny) || 1; if (l < 1e-5) { nx = 1; l = 1; } } nx /= l; ny /= l; nz /= l;
      const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx, r = P[j + 3], w = Math.min(127, Math.round(r / YARI * 127));
      for (let q = 0; q < k; q++, v++) { const X = nx * C[q] + bx * S[q], Y = ny * C[q] + by * S[q], Z = nz * C[q] + bz * S[q], p = v * 3, o = v * 4; pos[p] = P[j] + X * r; pos[p + 1] = P[j + 1] + Y * r; pos[p + 2] = P[j + 2] + Z * r; nor[o] = X * 127; nor[o + 1] = Y * 127; nor[o + 2] = Z * 127; nor[o + 3] = w; renk[o] = R[0]; renk[o + 1] = R[1]; renk[o + 2] = R[2]; dog[v] = D ? D[i] : -99; }
    } return n * k;
  }
  function dizin(n, k, vO, iO) { let i = iO; for (let s = 0; s < n - 1; s++) for (let q = 0; q < k; q++) { const a = vO + s * k + q, b = vO + s * k + (q + 1) % k; ind[i++] = a; ind[i++] = b; ind[i++] = a + k; ind[i++] = b; ind[i++] = b + k; ind[i++] = a + k; } return i - iO; }
  const rgb = Object.fromEntries(Object.entries(BOYA).map(([a, h]) => { const c = ham(h); return [a, [c.r * 255, c.g * 255, c.b * 255].map(Math.round)]; }));

  // ---- canlı çizgi
  const can = { sol: 0, sag: 0 };
  function canli(el, P, n, kal, renkAd, D) {
    const e = el === 'sol' ? 0 : 1, vO = e * CAN_K, iO = e * CAN_I, k = KENAR[kal], esk = can[el], yeni = n > 1 ? (n - 1) * k * 6 : 0;
    if (n > 1) { const nv = boru(P, n, kal, renkAd, vO, D); for (const a of HEPSI) kirlet(a, vO, nv); if (yeni !== esk) dizin(n, k, vO, iO); }
    if (yeni < esk) ind.fill(0, iO + yeni, iO + esk); if (yeni !== esk) kirlet(aI, iO, Math.max(yeni, esk)); can[el] = yeni; aralik();
  }
  // ---- biten çizgiler
  let vS = CAN_K * 2, iS = CAN_I * 2, gorunenSon = iS; // gorunenSon: geri alırken çizgi ucundan geriye sarılır
  const sigar = (n, kal) => (iS - CAN_I * 2) / 3 + (n - 1) * KENAR[kal] * 2 <= UCGEN && vS + n * KENAR[kal] <= TOPK;
  function ekle(s) { const n = s.P.length / 4; if (n < 2 || !sigar(n, s.kalin)) return false; s.vO = vS; s.iO = iS; const nv = boru(s.P, n, s.kalin, s.renk, vS, null), ni = dizin(n, KENAR[s.kalin], vS, iS); for (const a of HEPSI) kirlet(a, vS, nv); kirlet(aI, iS, ni); vS += nv; iS += ni; s.iS = iS; gorunenSon = iS; aralik(); return true; }
  function kur(L) { vS = CAN_K * 2; iS = gorunenSon = CAN_I * 2; for (const s of L) ekle(s); aralik(); }
  function kopar(s, halka) { const k = KENAR[s.kalin], n = s.P.length / 4, a = Math.max(0, halka - 1), b = Math.min(n - 1, halka + 1); if (b <= a) return; const i = s.iO + a * k * 6, m = (b - a) * k * 6; ind.fill(0, i, i + m); kirlet(aI, i, m); } // silgi: o halkaya değen dilimler görünmez olur
  function aralik() {
    const bas = can.sol ? 0 : can.sag ? CAN_I : CAN_I * 2, son = gorunenSon > CAN_I * 2 ? gorunenSon : can.sag ? CAN_I + can.sag : can.sol; geo.setDrawRange(bas, Math.max(0, son - bas)); govde.visible = son > bas && u.uInce.value < 0.999;
    const ks = can.sag ? CAN_I + can.sag : can.sol; geoK.setDrawRange(can.sol ? 0 : CAN_I, Math.max(0, ks - (can.sol ? 0 : CAN_I))); kilif.visible = (can.sol > 0 || can.sag > 0) && !!J.durum.kalite;
  }
  return { govde, kilif, u, canli, ekle, kur, sigar, kopar, sadelestir, geriSar(s, k) { gorunenSon = Math.round((s.iO + (s.iS - s.iO) * k) / 6) * 6; aralik(); }, aralik, kirp(s) { vS = s.vO; iS = gorunenSon = s.iO; aralik(); },
    doluluk: () => (iS - CAN_I * 2) / 3 / UCGEN, olcu: () => ({ kose: vS - CAN_K * 2, ucgen: (iS - CAN_I * 2) / 3 }), bosluk: () => UCGEN - (iS - CAN_I * 2) / 3,
    birak() { govde.removeFromParent(); kilif.removeFromParent(); geo.dispose(); geoK.dispose(); govde.material.dispose(); kilif.material.dispose(); } };
}

// Parmak ucundaki ışık: hangi renk ve kalınlıkla çizileceğini gösterir; silgide silme alanının halkası. Tek çağrı, iki el.
export function uclarKur(J) {
  const geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array([0, 1]), 1)); geo.instanceCount = 2;
  const u = { uK: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uR: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uS: { value: 0 } };
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'uniform vec4 uK[2], uR[2]; uniform float uS; attribute float aI; varying vec2 vU; varying vec4 vR; varying float vO; void main(){ int i = int(aI + .5); vec4 k = uK[i]; float y = k.w * mix(3.2, 1.12, uS); vU = position.xy * mix(3.2, 1.12, uS); vR = uR[i]; vO = k.w; vec4 p = viewMatrix * vec4(k.xyz, 1.); p.xy += position.xy * y * step(.001, vR.a); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform float uS; varying vec2 vU; varying vec4 vR; varying float vO; void main(){ float r = length(vU), aa = fwidth(r); float d = 1. - smoothstep(1. - aa, 1. + aa, r), g = exp(-max(0., r - 1.) * 1.7) * .34 * (1. - smoothstep(2.4, 3.2, r)); vec3 c = vR.rgb * (d + g) + vec3(.55) * d * (1. - smoothstep(0., .8, r)); float a = d * .95 + g * .25; float h = 1. - smoothstep(aa * .8, aa * 2.2, abs(r - .96)), ic = (1. - smoothstep(.9, .96, r)) * .10; vec4 s = vec4(vec3(.92, .98, 1.) * (h + ic), h * .9 + ic); gl_FragColor = mix(vec4(c, a), s, uS) * vR.a; if (gl_FragColor.a + gl_FragColor.r < .004) discard; }' }));
  m.frustumCulled = false; m.renderOrder = 205; m.userData.isinYok = true; m.visible = false; return { mesh: m, u, birak() { m.removeFromParent(); geo.dispose(); m.material.dispose(); } };
}
