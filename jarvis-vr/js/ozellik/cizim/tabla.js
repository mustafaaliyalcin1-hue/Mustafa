// Parmakla basılan düğme levhası (çizim paleti, piyano sehpası). Tek geometri, tek doku, tek çizim çağrısı.
// Elde: işaret ucu düğmeyi önden iter; düğme parmakla birlikte iner, dibe değince basılır, kalkmadan yeniden basılmaz.
// Farede ve kumandada: J.etkilesim ışınıyla basılır (görünmeyen bir düzlem, çizim çağrısı yok).
import * as THREE from 'three';
const IKI = ['sol', 'sag'], DERIN = 0.006, UC = 0.006, ENCOK = 16;
const ONCARP = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
export { ONCARP };
export const ham = h => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace);

// dugmeler: [{ad, x, y, g, h, ciz(x2d, g, y, d)}] merkeze göre metre; ciz pikselle, sol üstü 0,0 olan alana çizer. durum(ad) → {secili, kapali}
export function tablaKur(J, O, { gen, yuk, dugmeler, bas, durum = () => null, zemin, ppm = 2800, sira = 56 }) {
  const grup = new THREE.Group(), W = Math.round(gen * ppm), H = Math.round(yuk * ppm), c = document.createElement('canvas'); c.width = W; c.height = H * 2; const x2 = c.getContext('2d');
  const P = [], U = [], A = [], I = []; const levha = (x, y, g, h, i, yari) => { const n = P.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = x + a * g / 2, Y = y + b * h / 2; P.push(X, Y, 0); U.push(X / gen + 0.5, (Y / yuk + 0.5) * 0.5 + yari); A.push(i); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  levha(0, 0, gen, yuk, 0, 0.5); dugmeler.forEach((b, i) => levha(b.x, b.y, b.g + 0.002, b.h + 0.002, i + 1, 0));
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setAttribute('aI', new THREE.Float32BufferAttribute(A, 1)); geo.setIndex(I);
  const doku = new THREE.CanvasTexture(c); doku.premultiplyAlpha = true; doku.generateMipmaps = true; doku.minFilter = THREE.LinearMipmapLinearFilter; doku.anisotropy = 4;
  const u = { uD: { value: doku }, uB: { value: new Float32Array(ENCOK + 1) }, uP: { value: new Float32Array(ENCOK + 1) }, uA: { value: 0 }, uBuz: { value: ham(J.tema.buz) } };
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...ONCARP, uniforms: u,
    vertexShader: `uniform float uB[${ENCOK + 1}], uP[${ENCOK + 1}]; attribute float aI; varying vec2 vUv; varying float vP; void main(){ int i = int(aI + .5); vUv = uv; vP = uP[i]; vec3 p = position; p.z += step(.5, aI) * (${DERIN.toFixed(4)} - uB[i]); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: 'uniform sampler2D uD; uniform float uA; uniform vec3 uBuz; varying vec2 vUv; varying float vP; void main(){ vec4 d = texture2D(uD, vUv); d.rgb += uBuz * vP * d.a * .38; d *= uA; if (d.a < .004) discard; gl_FragColor = d; }' }));
  mesh.frustumCulled = false; mesh.renderOrder = sira; mesh.userData.isinYok = true; grup.add(mesh); grup.visible = false;

  // ---- çizim: yalnız bir şey değişince
  const kut = (x, X, Y, g, h, r) => { x.beginPath(); x.roundRect(X, Y, g, h, r); };
  function yenile() {
    const x = x2; x.clearRect(0, 0, W, H * 2); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.save(); if (zemin) zemin(x, W, H, ppm); else { kut(x, 2, 2, W - 4, H - 4, 0.012 * ppm); x.fillStyle = 'rgba(4,14,22,.60)'; x.fill(); x.lineWidth = 2; x.strokeStyle = 'rgba(143,233,255,.34)'; x.stroke(); } x.restore();
    for (const b of dugmeler) { const g = b.g * ppm, h = b.h * ppm, X = (b.x / gen + 0.5) * W - g / 2, Y = H + (0.5 - b.y / yuk) * H - h / 2, d = durum(b.ad) || {};
      x.save(); x.translate(X, Y); x.globalAlpha = d.kapali ? 0.4 : 1; if (!b.ciplak) { kut(x, 2, 2, g - 4, h - 4, 0.007 * ppm); x.fillStyle = d.secili ? 'rgba(74,48,14,.92)' : 'rgba(12,38,54,.90)'; x.fill(); x.lineWidth = d.secili ? 5 : 2.5; x.strokeStyle = d.secili ? J.tema.amber : 'rgba(143,233,255,.55)'; x.stroke(); }
      b.ciz(x, g, h, d); x.restore(); }
    doku.needsUpdate = true;
  }

  // ---- dokunma
  const ters = new THREE.Matrix4(), v = new THREE.Vector3(), el = { sol: { b: -1, onde: false, basili: false, ic: false }, sag: { b: -1, onde: false, basili: false, ic: false } }, hedefB = new Float32Array(ENCOK + 1), parla = new Float32Array(ENCOK + 1); let sonBas = -9, zaman = 0, ustunde = -1;
  const bul = (x, y, pay) => { for (let i = 0; i < dugmeler.length; i++) { const b = dugmeler[i]; if (Math.abs(x - b.x) < b.g / 2 + pay && Math.abs(y - b.y) < b.h / 2 + pay) return i; } return -1; };
  function yap(i, e) { if (zaman - sonBas < 0.18 || durum(dugmeler[i].ad)?.kapali) return; sonBas = zaman; parla[i + 1] = 1; v.set(dugmeler[i].x, dugmeler[i].y, 0).applyMatrix4(mesh.matrixWorld); O.efekt('sec', v); bas(dugmeler[i].ad, e); }
  const vurus = new THREE.Mesh(new THREE.PlaneGeometry(gen, yuk), new THREE.MeshBasicMaterial()); vurus.layers.set(31); vurus.position.z = DERIN; grup.add(vurus); // yalnız ışın için; hiçbir kamera 31. katmanı çizmez
  const yerden = w => bul((w.uv.x - 0.5) * gen, (w.uv.y - 0.5) * yuk, 0.002);
  const sil = J.etkilesim.kaydet(vurus, { dokunulabilir: false, get etkin() { return u.uA.value > 0.5 && J.el?.kaynak?.('sag') !== 'el' && J.el?.kaynak?.('sol') !== 'el'; }, ustunde(w) { ustunde = yerden(w); }, ayrildi() { ustunde = -1; }, bas(w) { const i = yerden(w); if (i >= 0) { hedefB[i + 1] = DERIN; yap(i, w.el); } } });

  const api = { grup, mesh, yenile, hedef: 0, dugmeler,
    // el levhanın üstünde mi (orada çizim/çimdik başlamasın)
    mesgul: e => el[e].ic, isinda: e => J.el?.isin?.(e)?.nesne === vurus,
    tick(dt, t) {
      zaman = t; const a = u.uA.value += (api.hedef - u.uA.value) * (1 - Math.pow(0.5, dt / 0.06)); if (api.hedef === 0 && a < 0.01) { u.uA.value = 0; grup.visible = false; el.sol.ic = el.sag.ic = false; return; } grup.visible = true;
      for (let i = 1; i <= dugmeler.length; i++) { hedefB[i] = 0; parla[i] *= Math.pow(0.02, dt); u.uP.value[i] = parla[i] + (ustunde === i - 1 ? 0.3 : 0); }
      if (ustunde >= 0 && J.el?.mesgul?.('sag')) hedefB[ustunde + 1] = DERIN;
      if (api.hedef > 0.5) { ters.copy(mesh.matrixWorld).invert(); for (const e of IKI) dokun(e); }
      for (let i = 1; i <= dugmeler.length; i++) { const k = u.uB.value[i], h = hedefB[i]; u.uB.value[i] = h > k ? h : k + (h - k) * (1 - Math.pow(0.5, dt / 0.03)); }
    },
    birak() { sil(); grup.removeFromParent(); geo.dispose(); mesh.material.dispose(); doku.dispose(); vurus.geometry.dispose(); vurus.material.dispose(); } };
  function dokun(e) {
    const s = el[e], E = J.el, p = E?.kaynak?.(e) === 'el' ? E.eklem(e, 'index-finger-tip') : null; if (!p) { s.ic = s.onde = s.basili = false; s.b = -1; return; }
    v.copy(p).applyMatrix4(ters); const z = v.z - UC, ic = Math.abs(v.x) < gen / 2 + 0.01 && Math.abs(v.y) < yuk / 2 + 0.01; s.ic = Math.abs(v.x) < gen / 2 && Math.abs(v.y) < yuk / 2 && z < 0.035 && z > -0.02;
    if (!ic || z > 0.06 || z < -0.045) { s.onde = ic && z > 0.06; s.basili = false; s.b = -1; return; }
    if (E.cimdik(e) > 0.8 || (E.avuc(e)?.kivrim[1] ?? 0) > 0.62) { s.onde = false; return; } // çimdikleyen ya da yumruk el basmaz
    if (z > DERIN + 0.002) { s.onde = true; s.basili = false; } const i = bul(v.x, v.y, s.b >= 0 ? 0.003 : 0.001); if (!s.basili) s.b = i; if (s.b < 0) return;
    const k = s.b + 1; u.uP.value[k] = Math.max(u.uP.value[k], 0.32 * (1 - Math.min(1, Math.max(0, z) / 0.05))); if (!s.onde) return; // arkadan ya da yandan giren parmak saymaz
    hedefB[k] = Math.max(hedefB[k], Math.min(DERIN, Math.max(0, DERIN - z))); if (!s.basili && z <= 0.0012 && i === s.b) { s.basili = true; yap(s.b, e); }
  }
  u.uA.value = 0; yenile(); return api;
}

// Küçük simgeler: 2B tuvale çizgiyle. (x, ad, merkez x, merkez y, boy, renk)
export function simge(x, ad, cx, cy, b, renk) {
  x.save(); x.translate(cx, cy); x.scale(b / 24, b / 24); x.lineWidth = 2.1; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = renk; x.beginPath();
  if (ad === 'geri') { x.moveTo(-8, -3); x.lineTo(3, -3); x.arc(3, 2, 5, -Math.PI / 2, Math.PI / 2); x.lineTo(-4, 7); x.moveTo(-4, -8); x.lineTo(-9, -3); x.lineTo(-4, 2); }
  else if (ad === 'sil') { x.moveTo(-8, -6); x.lineTo(8, -6); x.moveTo(-3, -6); x.lineTo(-3, -9); x.lineTo(3, -9); x.lineTo(3, -6); x.moveTo(-6, -6); x.lineTo(-5, 9); x.lineTo(5, 9); x.lineTo(6, -6); x.moveTo(-1.8, -1.5); x.lineTo(-1.5, 5); x.moveTo(1.8, -1.5); x.lineTo(1.5, 5); }
  else if (ad === 'silgi') { x.moveTo(-9, 3); x.lineTo(1, -8); x.lineTo(8, -2); x.lineTo(-1, 8); x.lineTo(-5, 8); x.closePath(); x.moveTo(-4, -2.6); x.lineTo(3.4, 3.6); x.moveTo(3, 8); x.lineTo(9, 8); }
  else if (ad === 'tamam') { x.moveTo(-8, 0); x.lineTo(-2.5, 6); x.lineTo(8, -6); }
  else if (ad === 'kayit') { x.arc(0, 0, 6.5, 0, 7); x.fill(); } else if (ad === 'dur') { x.rect(-6, -6, 12, 12); x.fill(); } else if (ad === 'cal') { x.moveTo(-5, -7.5); x.lineTo(8, 0); x.lineTo(-5, 7.5); x.closePath(); x.fill(); }
  x.stroke(); x.restore();
}
