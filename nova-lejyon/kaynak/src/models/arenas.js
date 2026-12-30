// src/models/arenas.js — procedural battle arenas for NOVA LEJYON (agent: arenas)
// Everything is generated from three.js primitives, small GLSL shaders and (in the browser) canvas textures.
// No document access at import time: canvas textures are created lazily and skipped in Node.
//
// export const ARENAS = { [id]: { id, name, desc } }
// export function buildArena(id, quality='high') → { scene, bounds:{radius}, spawnPoints, heroSpawn, update(dt,t), dispose() }
//
// Notes for other modules:
//  - Play area is a disc centred at the origin, ground at y=0. Props never stand inside `bounds.radius`.
//  - Sky/celestial objects use a compressed far-depth trick so they never get far-plane clipped,
//    but regular distant props (skylines, mountains) sit up to ~230 m away: camera.far ≥ 400 recommended.
import * as THREE from 'three';

const TAU = Math.PI * 2;

export const ARENAS = {
  sehir:  { id: 'sehir',  name: 'Neon Çatı',           desc: 'Gece yarısı metropolün en yüksek çatısı. Aşağıda milyonlarca ışık yanıp sönerken rüzgâr hiç dinmez.' },
  ussu:   { id: 'ussu',   name: 'Lejyon Üssü',         desc: 'Yüksek teknoloji komuta üssü. Holografik ekranlar ve enerji sütunları savaşın her anını kaydeder.' },
  buzul:  { id: 'buzul',  name: 'Donmuş Sınır',        desc: 'Kutup ışıklarının altında buz dikenleriyle çevrili sessiz bir düzlük. Nefesin bile donar.' },
  volkan: { id: 'volkan', name: 'Kızıl Kaldera',       desc: 'Lav nehirleriyle çevrili bazalt bir ada. Zemindeki çatlaklardan kor ve kıvılcım yükselir.' },
  uzay:   { id: 'uzay',   name: 'Yörünge İstasyonu',   desc: 'Halkalı bir gezegenin yörüngesindeki açık güverte. Yıldızlar korkuluğun hemen ötesinde.' },
  orman:  { id: 'orman',  name: 'Kristal Orman',       desc: 'Işıldayan kristal ağaçların ve uçuşan sporların arasında kadim bir açıklık.' },
  zaman:  { id: 'zaman',  name: 'Zaman Tapınağı',      desc: 'Havada süzülen dişliler ve yıkık sütunlar. Zemindeki kadran, akan zamanın kalbidir.' },
  hiclik: { id: 'hiclik', name: 'Hiçlik Kıyısı',       desc: 'Evrenin kenarında süzülen bir kaya parçası. Ötesinde yalnızca bulutsu ve karanlık var.' },
  kule:   { id: 'kule',   name: 'Sonsuz Kule Zirvesi', desc: 'Bulutların çok üstünde, sonsuza uzanan kulenin rün halkalı tepe platformu.' },
  arena:  { id: 'arena',  name: 'Yıldız Kolezyumu',    desc: 'Binlerce seyircinin tezahüratıyla sarsılan kadim gladyatör arenası.' },
};

// ───────────────────────────────────────────── helpers ─────────────────────────────────────────────

const hasDOM = () => typeof document !== 'undefined' && typeof document.createElement === 'function';

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const col = (c) => new THREE.Color(c);
const _d = new THREE.Object3D();
const _c = new THREE.Color();

function canvasTex(w, h, draw, { repeat = null, srgb = true } = {}) {
  if (!hasDOM()) return null;
  try {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const g = cv.getContext && cv.getContext('2d');
    if (!g) return null;
    draw(g, w, h);
    const t = new THREE.CanvasTexture(cv);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (repeat) t.repeat.set(repeat[0], repeat[1]);
    t.anisotropy = 4;
    return t;
  } catch (e) {
    console.warn('[arenas] canvas texture failed', e);
    return null;
  }
}

function std(color, o = {}) {
  return new THREE.MeshStandardMaterial({
    color, roughness: o.rough ?? 0.8, metalness: o.metal ?? 0.1,
    emissive: o.emissive ?? '#000000', emissiveIntensity: o.ei ?? 1,
    flatShading: !!o.flat, transparent: !!o.transparent, opacity: o.opacity ?? 1,
    side: o.side ?? THREE.FrontSide, map: o.map ?? null, emissiveMap: o.emissiveMap ?? null,
  });
}

function basic(color, o = {}) {
  return new THREE.MeshBasicMaterial({
    color, transparent: !!o.transparent || o.opacity != null || !!o.additive, opacity: o.opacity ?? 1,
    blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: o.depthWrite ?? !o.additive,
    side: o.side ?? THREE.FrontSide, toneMapped: false, fog: o.fog ?? true, map: o.map ?? null,
  });
}

// MeshStandardMaterial whose emissive is multiplied by the per-instance colour (glowing instanced props).
function glowInstMat(o = {}) {
  const m = std('#ffffff', { rough: o.rough ?? 0.25, metal: o.metal ?? 0.1, emissive: '#ffffff', ei: o.ei ?? 0.9, flat: o.flat ?? true, transparent: o.transparent, opacity: o.opacity });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n#ifdef USE_COLOR\n totalEmissiveRadiance *= vColor.rgb;\n#endif');
  };
  m.customProgramCacheKey = () => 'arenaInstGlow';
  return m;
}

const GLSL_NOISE = /* glsl */`
float h31(vec3 p){ p = fract(p*0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vnoise(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h31(i), h31(i+vec3(1.,0.,0.)), f.x), mix(h31(i+vec3(0.,1.,0.)), h31(i+vec3(1.,1.,0.)), f.x), f.y),
             mix(mix(h31(i+vec3(0.,0.,1.)), h31(i+vec3(1.,0.,1.)), f.x), mix(h31(i+vec3(0.,1.,1.)), h31(i+vec3(1.,1.,1.)), f.x), f.y), f.z); }
float fbm3(vec3 p){ float v = 0.0; float a = 0.5; for(int i=0;i<4;i++){ v += a*vnoise(p); p = p*2.03 + 1.7; a *= 0.5; } return v; }
`;

// Pushes a vertex to just in front of the sky dome (keeps relative depth) so celestial props never far-clip.
const GLSL_SKYDEPTH = /* glsl */`
  float nzc = clamp(gl_Position.z / gl_Position.w, -1.0, 1.0);
  gl_Position.z = (0.9997 + nzc * 0.0001) * gl_Position.w;
`;

function shaderMat(k, { uniforms = {}, vertex, fragment, fog = false, transparent = false, additive = false, side = THREE.FrontSide, depthWrite = true }) {
  const u = fog ? { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...uniforms } : uniforms;
  u.uTime = k.T;
  return new THREE.ShaderMaterial({
    uniforms: u, vertexShader: vertex, fragmentShader: fragment, fog,
    transparent: transparent || additive, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    depthWrite: additive ? false : depthWrite, side, toneMapped: false,
  });
}

// ───────────────────────────────────────────── kit ─────────────────────────────────────────────

function makeKit(scene, quality, seed, R) {
  const k = {
    scene, quality, R, T: { value: 0 }, rnd: mulberry(seed), updaters: [], textures: [],
    shadows: quality === 'high',
  };
  k.q = (l, m, h) => (quality === 'low' ? l : quality === 'medium' ? m : h);
  k.r = (a, b) => a + (b - a) * k.rnd();
  k.ri = (a, b) => Math.floor(k.r(a, b + 1));
  k.pick = (arr) => arr[Math.floor(k.rnd() * arr.length) % arr.length];
  k.tex = (t) => { if (t) k.textures.push(t); return t; };
  k.mesh = (geo, mat, o = {}) => {
    const m = new THREE.Mesh(geo, mat);
    if (o.pos) m.position.set(o.pos[0], o.pos[1], o.pos[2]);
    if (o.rot) m.rotation.set(o.rot[0], o.rot[1], o.rot[2]);
    if (o.scale != null) typeof o.scale === 'number' ? m.scale.setScalar(o.scale) : m.scale.set(o.scale[0], o.scale[1], o.scale[2]);
    m.castShadow = !!o.cast && k.shadows;
    m.receiveShadow = !!o.receive && k.shadows;
    if (o.order != null) m.renderOrder = o.order;
    if (o.noCull) m.frustumCulled = false;
    (o.parent || scene).add(m);
    return m;
  };
  // InstancedMesh: fill(i, dummy) sets dummy transform and may return a colour.
  k.inst = (geo, mat, n, fill, o = {}) => {
    n = Math.max(1, n | 0);
    const im = new THREE.InstancedMesh(geo, mat, n);
    for (let i = 0; i < n; i++) {
      _d.position.set(0, 0, 0); _d.rotation.set(0, 0, 0); _d.scale.set(1, 1, 1);
      const c = fill(i, _d);
      _d.updateMatrix();
      im.setMatrixAt(i, _d.matrix);
      if (typeof c === 'string' || typeof c === 'number' || (c && c.isColor)) im.setColorAt(i, _c.set(c));
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = !!o.cast && k.shadows;
    im.receiveShadow = !!o.receive && k.shadows;
    if (o.dynamic) { im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }
    else im.computeBoundingSphere();
    (o.parent || scene).add(im);
    return im;
  };
  k.on = (fn) => k.updaters.push(fn);
  return k;
}

const ringXZ = (r, a) => [Math.sin(a) * r, Math.cos(a) * r];

// ───────────────────────────────────────────── shared pieces ─────────────────────────────────────────────

function makeSky(k, s) {
  const u = {
    uTop: { value: col(s.top) }, uHor: { value: col(s.horizon) }, uBot: { value: col(s.bottom ?? s.horizon) },
    uExp: { value: s.exp ?? 0.6 }, uStars: { value: s.stars ?? 0 }, uStarScale: { value: s.starScale ?? 170 },
    uNebA: { value: col(s.nebA ?? '#000000') }, uNebB: { value: col(s.nebB ?? '#000000') }, uNeb: { value: s.neb ?? 0 },
    uSunDir: { value: new THREE.Vector3(...(s.sunDir ?? [0, 1, 0])).normalize() }, uSunCol: { value: col(s.sunColor ?? '#000000') },
    uSunSize: { value: s.sunSize ?? 0.002 }, uGlow: { value: s.sunGlow ?? 0.3 },
  };
  const mat = shaderMat(k, {
    uniforms: u, depthWrite: false, side: THREE.BackSide,
    vertex: /* glsl */`varying vec3 vDir;
      void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p; gl_Position.z = p.w * 0.99999; }`,
    fragment: /* glsl */`
      uniform vec3 uTop, uHor, uBot, uNebA, uNebB, uSunCol, uSunDir;
      uniform float uExp, uStars, uStarScale, uNeb, uSunSize, uGlow, uTime;
      varying vec3 vDir;
      ${GLSL_NOISE}
      void main(){
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 c = h > 0.0 ? mix(uHor, uTop, pow(clamp(h, 0.0, 1.0), uExp)) : mix(uHor, uBot, pow(clamp(-h * 3.0, 0.0, 1.0), 0.6));
        float up = smoothstep(-0.12, 0.25, h);
        if (uNeb > 0.0) {
          float n = fbm3(d * 2.6 + vec3(uTime * 0.004, 0.0, 0.0));
          float n2 = fbm3(d * 5.0 + 3.1);
          float m = smoothstep(0.42, 0.86, n) * uNeb;
          c += mix(uNebA, uNebB, clamp(n2 * 1.5 - 0.25, 0.0, 1.0)) * m * (0.35 + 0.65 * up);
        }
        if (uStars > 0.0) {
          vec3 sp = d * uStarScale;
          vec3 cell = floor(sp);
          float r = h31(cell);
          vec3 off = vec3(h31(cell + 11.1), h31(cell + 23.7), h31(cell + 37.3)) - 0.5;
          float dist = length(fract(sp) - 0.5 - off * 0.6);
          float star = smoothstep(0.13, 0.0, dist) * step(1.0 - uStars, r);
          float tw = 0.55 + 0.45 * sin(uTime * (1.0 + r * 3.0) + r * 60.0);
          c += vec3(0.9, 0.95, 1.0) * star * tw * (0.45 + r) * up;
        }
        float sd = dot(d, normalize(uSunDir));
        c += uSunCol * (smoothstep(1.0 - uSunSize, 1.0 - uSunSize * 0.5, sd) + pow(max(sd, 0.0), 24.0) * uGlow);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const sky = k.mesh(new THREE.SphereGeometry(500, 32, 20), mat, { order: -1000, noCull: true });
  sky.name = 'sky';
  return sky;
}

function makeLights(k, L) {
  const { scene, R } = k;
  const hemi = new THREE.HemisphereLight(L.hemi[0], L.hemi[1], L.hemi[2]);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(L.key[0], L.key[1]);
  key.position.set(...L.key[2]).normalize().multiplyScalar(60);
  key.target.position.set(0, 0, 0);
  scene.add(key, key.target);
  if (k.shadows) {
    key.castShadow = true;
    const sc = key.shadow.camera, e = R + 6;
    sc.left = -e; sc.right = e; sc.top = e; sc.bottom = -e; sc.near = 1; sc.far = 140;
    sc.updateProjectionMatrix();
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.03;
  }
  const rim = new THREE.DirectionalLight(L.rim[0], L.rim[1]);
  rim.position.set(...L.rim[2]).normalize().multiplyScalar(50);
  scene.add(rim);
  // colored fill from the side opposite the key (high only: one more light in every lit shader)
  let fill = null;
  if (L.fill && k.quality === 'high') {
    fill = new THREE.DirectionalLight(L.fill[0], L.fill[1]);
    fill.position.set(...L.fill[2]).normalize().multiplyScalar(50);
    scene.add(fill);
  }
  if (k.shadows) { key.shadow.radius = 3; key.shadow.blurSamples = 12; }
  if (L.env != null) scene.userData.envIntensity = L.env;
  return { hemi, key, rim, fill };
}

// Ground disc with a canvas texture that maps 1:1 to world XZ (canvas x→world x, canvas y→world z).
// medium/high also derive a tangent-space normal map and a relative roughness map from the same canvas
// (luminance → height; cfg.height(D) may paint an explicit height field, cfg.wet(D) paints glossy patches in black).
function makeGround(k, cfg) {
  const GR = cfg.GR;
  const S = k.q(512, 1024, 1024);
  let map = null, emi = null, nrm = null, rgh = null;
  if (cfg.base) {
    map = k.tex(canvasTex(S, S, (g) => {
      const D = drawCtx(g, S, GR, k);
      cfg.base(D);
      if (cfg.edgeAO !== false) edgeAO(D, k.R, GR, cfg.edgeAO ?? 0.4);
      if (k.quality !== 'low') {
        const maps = deriveMaps(k, g, S, cfg);
        if (maps) { nrm = maps.normal; rgh = maps.rough; }
      }
    }));
  }
  if (cfg.glow) emi = k.tex(canvasTex(S, S, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, S, S); cfg.glow(drawCtx(g, S, GR, k)); }));
  const mat = std(map ? '#ffffff' : cfg.color, {
    rough: cfg.rough ?? 0.85, metal: cfg.metal ?? 0.05, map, emissiveMap: emi,
    emissive: emi ? '#ffffff' : (cfg.emissive ?? '#000000'), ei: cfg.ei ?? 1,
  });
  if (nrm) { mat.normalMap = k.tex(nrm); mat.normalScale.set(cfg.bump ?? 0.9, -(cfg.bump ?? 0.9)); }
  if (rgh) mat.roughnessMap = k.tex(rgh);
  if (cfg.pulse && emi && k.quality !== 'low') pulseEmissive(k, mat, cfg.pulse);
  if (cfg.sparkle && k.quality === 'high') sparkleMat(k, mat, cfg.sparkle);
  const g = new THREE.CircleGeometry(GR, k.q(48, 72, 96));
  g.rotateX(-Math.PI / 2);
  // tangent attribute is not needed: three derives the TBN from screen-space derivatives when it is missing
  const m = k.mesh(g, mat, { receive: true });
  m.name = 'ground';
  return m;
}

// Darkens the ground where it meets the edge architecture (cheap baked contact occlusion).
function edgeAO(D, R, GR, amt) {
  const { g } = D;
  if (!g.createRadialGradient) return;
  const gr = g.createRadialGradient(D.c, D.c, D.m(Math.max(0, GR - 3.2)), D.c, D.c, D.m(GR));
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${amt})`);
  g.fillStyle = gr; g.fillRect(0, 0, D.S, D.S);
}

// Builds normal + roughness canvases from the base canvas (luminance = height). Returns null when pixels are unavailable.
function deriveMaps(k, g, S, cfg) {
  try {
    const src = g.getImageData && g.getImageData(0, 0, S, S);
    if (!src || !src.data || src.data.length < S * S * 4) return null;
    const d = src.data, N = S * S;
    const h = new Float32Array(N);
    let avg = 0;
    for (let i = 0; i < N; i++) { const j = i * 4; const L = (d[j] * 0.3 + d[j + 1] * 0.55 + d[j + 2] * 0.15) / 255; h[i] = L; avg += L; }
    avg /= N;
    let hx = null;
    if (cfg.height) { // explicit height painting (white = high) blended over luminance
      const hc = document.createElement('canvas'); hc.width = hc.height = S;
      const hg = hc.getContext('2d'); hg.fillStyle = '#808080'; hg.fillRect(0, 0, S, S);
      cfg.height(drawCtx(hg, S, cfg.GR, k));
      const hd = hg.getImageData(0, 0, S, S).data;
      if (hd && hd.length >= N * 4) { hx = hd; for (let i = 0; i < N; i++) h[i] = h[i] * 0.45 + (hd[i * 4] / 255) * 0.9; }
    }
    let wet = null;
    if (cfg.wet) {
      const wc = document.createElement('canvas'); wc.width = wc.height = S;
      const wg = wc.getContext('2d'); wg.fillStyle = '#ffffff'; wg.fillRect(0, 0, S, S);
      cfg.wet(drawCtx(wg, S, cfg.GR, k));
      const wd = wg.getImageData(0, 0, S, S).data;
      if (wd && wd.length >= N * 4) wet = wd;
    }
    const mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
    const nc = mk(), rc = mk();
    const ng = nc.getContext('2d'), rg = rc.getContext('2d');
    const nI = ng.createImageData(S, S), rI = rg.createImageData(S, S);
    if (!nI || !rI || !nI.data) return null;
    const nd = nI.data, rd = rI.data, str = (cfg.bumpStrength ?? 3.0) * (S / 512);
    const rv = cfg.roughVar ?? 0.45;
    for (let y = 0; y < S; y++) {
      const y0 = ((y - 1 + S) % S) * S, y1 = y * S, y2 = ((y + 1) % S) * S;
      for (let x = 0; x < S; x++) {
        const x0 = (x - 1 + S) % S, x2 = (x + 1) % S;
        const dx = (h[y0 + x2] + 2 * h[y1 + x2] + h[y2 + x2]) - (h[y0 + x0] + 2 * h[y1 + x0] + h[y2 + x0]);
        const dy = (h[y2 + x0] + 2 * h[y2 + x] + h[y2 + x2]) - (h[y0 + x0] + 2 * h[y0 + x] + h[y0 + x2]);
        let nx = -dx * str, ny = -dy * str, nz = 1; const il = 1 / Math.sqrt(nx * nx + ny * ny + 1);
        nx *= il; ny *= il; nz *= il;
        const i = y1 + x, j = i * 4;
        nd[j] = (nx * 0.5 + 0.5) * 255; nd[j + 1] = (ny * 0.5 + 0.5) * 255; nd[j + 2] = (nz * 0.5 + 0.5) * 255; nd[j + 3] = 255;
        // low spots (joints, cracks) rougher; bright worn spots smoother; wet mask (black) glossy
        let r = 1 - (h[i] - avg) * rv;
        if (wet) r *= 0.18 + 0.82 * (wet[j] / 255);
        r = Math.max(0.05, Math.min(1, r)) * 255;
        rd[j] = r; rd[j + 1] = r; rd[j + 2] = r; rd[j + 3] = 255;
      }
    }
    ng.putImageData(nI, 0, 0); rg.putImageData(rI, 0, 0);
    const wrap = (c) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
    return { normal: wrap(nc), rough: wrap(rc) };
  } catch (e) { return null; }
}

// Emissive map pulses with a travelling noise wave (lava cracks, glowing veins): GPU only.
function pulseEmissive(k, mat, o) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.uniforms.uTime = k.T;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vWPos;\n' + GLSL_NOISE)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float pn = vnoise(vec3(vWPos.xz * ${(o.scale ?? 0.25).toFixed(3)}, uTime * ${(o.speed ?? 0.4).toFixed(3)}));
          totalEmissiveRadiance *= ${(o.min ?? 0.55).toFixed(3)} + ${(o.amp ?? 0.9).toFixed(3)} * pn * pn; }`);
  };
  mat.customProgramCacheKey = () => 'arenaPulse' + (o.scale ?? 0.25) + (o.speed ?? 0.4);
}

// View-dependent glitter (snow / frost / sand): tiny hashed sparkles that twinkle as the camera moves. high only.
function sparkleMat(k, mat, o) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.uniforms.uTime = k.T;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpW;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvSpW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vSpW;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec2 sc = floor(vSpW.xz * ${(o.density ?? 9).toFixed(2)});
          float rr = fract(sin(dot(sc, vec2(12.9898, 78.233))) * 43758.5453);
          vec3 vd = normalize(cameraPosition - vSpW);
          float tw = fract(rr * 91.7 + dot(vd, vec3(3.1, 1.7, 2.3)) * 1.5);
          float sp = step(${(1 - (o.amount ?? 0.03)).toFixed(3)}, rr) * smoothstep(0.85, 1.0, tw);
          float fade = smoothstep(${(o.far ?? 40).toFixed(1)}, 4.0, length(cameraPosition - vSpW));
          totalEmissiveRadiance += vec3(${o.color ?? '1.0, 1.0, 1.0'}) * sp * fade * ${(o.power ?? 2.2).toFixed(2)}; }`);
  };
  mat.customProgramCacheKey = () => 'arenaSparkle' + (o.density ?? 9);
}

// Skyscraper facade: procedural lit windows per instance (box geometry with y in 0..1). Instance colour tints the facade.
// Windows are sized in metres from the instance scale, anti-aliased with fwidth, and a few toggle on/off over time.
function towerMat(k, o = {}) {
  const m = std('#ffffff', { rough: o.rough ?? 0.55, metal: o.metal ?? 0.45 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = k.T;
    sh.uniforms.uWinI = { value: o.winI ?? 1.6 };
    sh.uniforms.uLit = { value: o.lit ?? 0.42 };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc; varying vec3 vScl; varying vec3 vObjN; varying float vSeed;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vLoc = position; vObjN = normal; vScl = vec3(1.0); vSeed = 0.5;
        #ifdef USE_INSTANCING
          vScl = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
          vSeed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
        #endif`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform float uTime, uWinI, uLit; varying vec3 vLoc; varying vec3 vScl; varying vec3 vObjN; varying float vSeed;
        float th1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {
          vec3 an = abs(vObjN);
          float roof = step(0.5, an.y);
          vec2 f = an.x > 0.5 ? vec2(vLoc.z * vScl.z + vObjN.x * 7.0, vLoc.y * vScl.y) : vec2(vLoc.x * vScl.x + vObjN.z * 13.0, vLoc.y * vScl.y);
          float cw = 2.2 + floor(vSeed * 3.0) * 0.6, ch = 3.3 + fract(vSeed * 7.0) * 0.6;
          vec2 gq = f / vec2(cw, ch);
          vec2 w = fwidth(gq);
          vec2 fr = fract(gq);
          float mx = smoothstep(0.16 - w.x, 0.16 + w.x, fr.x) * (1.0 - smoothstep(0.84 - w.x, 0.84 + w.x, fr.x));
          float my = smoothstep(0.24 - w.y, 0.24 + w.y, fr.y) * (1.0 - smoothstep(0.80 - w.y, 0.80 + w.y, fr.y));
          float win = mx * my;
          win = mix(win, 0.42, clamp(max(w.x, w.y) * 1.6 - 0.4, 0.0, 1.0));
          vec2 cell = floor(gq) + vec2(vSeed * 173.0, vObjN.x * 31.0 + vObjN.z * 57.0);
          float h = th1(cell);
          float rowOn = step(0.18, th1(vec2(cell.y, vSeed * 91.0)));
          float lit = step(1.0 - (uLit * (0.55 + vSeed)), h) * rowOn;
          lit *= step(0.03, fract(h * 53.0 + floor(uTime * 0.15 + h * 10.0) * 0.37));
          vec3 wc = h < 0.55 ? vec3(1.0, 0.74, 0.42) : (h < 0.8 ? vec3(1.0, 0.9, 0.72) : (h < 0.93 ? vec3(0.55, 0.78, 1.0) : vec3(1.0, 0.45, 0.85)));
          float top = vScl.y - f.y;
          float crown = step(0.62, vSeed) * smoothstep(1.4, 1.0, top) * smoothstep(0.2, 0.5, top) * (1.0 - roof);
          vec3 crownC = vSeed > 0.81 ? vec3(1.0, 0.25, 0.75) : vec3(0.25, 0.85, 1.0);
          float glass = win * (1.0 - roof);
          diffuseColor.rgb *= mix(vec3(0.22), vec3(0.06, 0.08, 0.12), glass);
          diffuseColor.rgb *= 1.0 - roof * 0.6;
          totalEmissiveRadiance += wc * lit * glass * uWinI * (0.55 + 0.45 * h) + crownC * crown * 2.2;
        }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.12, step(0.5, 1.0 - abs(vObjN.y)) * 0.6);');
  };
  m.customProgramCacheKey = () => 'arenaTower';
  return m;
}

// Normal map from any canvas (luminance = height). Returns a linear CanvasTexture sharing the source repeat, or null.
function normalFromCanvas(srcTex, str = 2.5) {
  try {
    const cv = srcTex && srcTex.image; if (!cv || !cv.getContext) return null;
    const W = cv.width, H = cv.height, g = cv.getContext('2d');
    const src = g.getImageData && g.getImageData(0, 0, W, H);
    if (!src || !src.data || src.data.length < W * H * 4) return null;
    const d = src.data, h = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) h[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.55 + d[i * 4 + 2] * 0.15) / 255;
    const nc = document.createElement('canvas'); nc.width = W; nc.height = H;
    const ng = nc.getContext('2d'), I = ng.createImageData(W, H); if (!I || !I.data) return null;
    const o = I.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const xl = (x - 1 + W) % W, xr = (x + 1) % W, yu = ((y - 1 + H) % H) * W, yd = ((y + 1) % H) * W;
      const dx = h[y * W + xr] - h[y * W + xl], dy = h[yd + x] - h[yu + x];
      let nx = -dx * str, ny = dy * str; const il = 1 / Math.sqrt(nx * nx + ny * ny + 1);
      const j = (y * W + x) * 4; o[j] = (nx * il * 0.5 + 0.5) * 255; o[j + 1] = (ny * il * 0.5 + 0.5) * 255; o[j + 2] = (il * 0.5 + 0.5) * 255; o[j + 3] = 255;
    }
    ng.putImageData(I, 0, 0);
    const t = new THREE.CanvasTexture(nc); t.wrapS = srcTex.wrapS; t.wrapT = srcTex.wrapT; t.repeat.copy(srcTex.repeat); t.anisotropy = 4;
    return t;
  } catch (e) { return null; }
}

// Seated low-poly spectator (merged, ~48 tris; high adds legs + hair cap). Origin at the seat; faces +Z.
// aPart: 0 body, 1 head/hair, 3 left arm, 4 right arm.  aCol: 0 shirt (instance colour), 1 skin, 2 hair, 3 trousers.
function spectatorGeometry(hi) {
  const parts = [];
  const add = (geo, part, colFn) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const n = g.attributes.position.count, P = new Float32Array(n), C = new Float32Array(n), pos = g.attributes.position;
    for (let i = 0; i < n; i++) { P[i] = part; C[i] = colFn(pos.getX(i), pos.getY(i), pos.getZ(i)); }
    g.setAttribute('aPart', new THREE.BufferAttribute(P, 1)); g.setAttribute('aCol', new THREE.BufferAttribute(C, 1));
    if (g.attributes.uv) g.deleteAttribute('uv');
    parts.push(g);
  };
  if (hi) {
    add(new THREE.BoxGeometry(0.44, 0.24, 0.52).translate(0, 0.12, 0.12), 0, () => 3);       // thighs on the seat
    add(new THREE.BoxGeometry(0.46, 0.6, 0.28).translate(0, 0.52, -0.02), 0, (x, y) => (y < 0.3 ? 3 : 0)); // torso
  } else {
    add(new THREE.BoxGeometry(0.46, 0.8, 0.34).translate(0, 0.4, 0), 0, (x, y) => (y < 0.22 ? 3 : 0));
  }
  add(new THREE.IcosahedronGeometry(0.15, 0).translate(0, 0.97, 0), 1, (x, y, z) => (y > 1.0 && z < 0.06 ? 2 : 1));
  if (hi) add(new THREE.IcosahedronGeometry(0.16, 0).scale(1, 0.62, 1.04).translate(0, 1.04, -0.025), 1, () => 2);
  const arm = (sx) => (hi ? new THREE.BoxGeometry(0.11, 0.5, 0.12) : new THREE.CylinderGeometry(0.065, 0.065, 0.5, 3, 1, true)).translate(sx * 0.29, 0.56, 0);
  add(arm(-1), 3, (x, y) => (y < 0.38 ? 1 : 0));
  add(arm(1), 4, (x, y) => (y < 0.38 ? 1 : 0));
  if (hi) {
    // flag-waver kit held in the right hand (part 5): pole (aCol 4) + team-coloured cloth front/back (aCol 0).
    // Rest pose points down from the hand; the shader raises it overhead and collapses it for non-flag fans.
    add(new THREE.BoxGeometry(0.035, 1.15, 0.035).translate(0.29, -0.2, 0.02), 5, () => 4);
    const cloth = new THREE.PlaneGeometry(0.62, 0.38, 3, 1).translate(0.29 + 0.31, -0.58, 0.02);
    add(cloth, 5, () => 0);
    add(cloth.clone().rotateY(Math.PI).translate(0.29 * 2 + 0.62, 0, 0.04), 5, () => 0);
    cloth.dispose();
  }
  // merge
  let total = 0; for (const g of parts) total += g.attributes.position.count;
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'aPart', 'aCol']) {
    const sz = parts[0].attributes[name].itemSize, arr = new Float32Array(total * sz); let o = 0;
    for (const g of parts) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(arr, sz));
  }
  for (const g of parts) g.dispose();
  out.computeBoundingSphere();
  return out;
}

// Crowd material: GPU bounce + raised-arm cheers + a travelling stadium wave; per-instance skin/hair/trouser variation.
function crowdMat(k, o = {}) {
  const m = std('#ffffff', { rough: 0.85, metal: 0.0 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = k.T;
    sh.uniforms.uWave = { value: o.wave ?? 1 };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
        attribute float aPart; attribute float aCol; attribute float aSeed; uniform float uTime; uniform float uWave;
        float ch1(float x){ return fract(sin(x * 91.345) * 47453.5453); }`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        float crA = 0.0, crBob = 0.0, crSide = 0.0, crFlag = 0.0;
        {
          float ang = 0.0;
          #ifdef USE_INSTANCING
            ang = atan(instanceMatrix[3].x, instanceMatrix[3].z);
          #endif
          float sp = 3.5 + ch1(aSeed) * 5.0, ph = aSeed * 40.0;
          float excite = 0.55 + 0.45 * sin(uTime * 0.37 + ang * 2.0 + aSeed * 3.0);
          float e = max(0.0, sin(uTime * sp + ph)) * step(0.25, ch1(aSeed + 3.1)) * excite;
          float wp = mod(uTime * 0.55, 6.2831853) - 3.14159265;
          float dw = mod(ang - wp + 3.14159265, 6.2831853) - 3.14159265;
          float wave = exp(-dw * dw * 22.0) * uWave;
          float armsUp = step(0.55, ch1(aSeed + 7.7));
          crFlag = step(0.88, ch1(aSeed + 2.2));
          crBob = e * 0.11 + wave * 0.32;
          float raise = clamp(wave * 1.3 + armsUp * e * 1.6, 0.0, 1.0);
          float side = aPart > 3.5 ? 1.0 : -1.0;
          crA = (aPart > 2.5) ? -raise * 2.7 - sin(uTime * sp * 0.5 + ph) * 0.12 * raise : 0.0;
          // flag fans keep the right arm up and sweep the flag side to side
          if (aPart > 3.5 && crFlag > 0.5) crA = -2.55 - 0.35 * sin(uTime * 2.1 + ph);
          crSide = side;
        }
        float crC = cos(crA), crS = sin(crA);
        if (aPart > 2.5) objectNormal = vec3(objectNormal.x, crC * objectNormal.y - crS * objectNormal.z, crS * objectNormal.y + crC * objectNormal.z);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        if (aPart > 4.5 && aCol < 0.5) { // cloth flutter (rest pose: free edge is +x away from the pole)
          float fx = max(transformed.x - 0.29, 0.0);
          transformed.z += sin(uTime * 7.0 + fx * 9.0 + aSeed * 30.0) * 0.08 * fx;
        }
        if (aPart > 2.5) {
          vec3 pv = vec3(0.0, 0.8, 0.0);
          vec3 q = transformed - pv;
          q = vec3(q.x - crSide * 0.08 * sin(crA * 0.5), crC * q.y - crS * q.z, crS * q.y + crC * q.z);
          transformed = q + pv;
        }
        transformed.y += crBob;
        if (aPart > 4.5 && crFlag < 0.5) transformed = vec3(0.0, 0.5, 0.0);`)
      .replace('#include <color_vertex>', `#include <color_vertex>
        #ifdef USE_INSTANCING_COLOR
        {
          float r1 = ch1(aSeed + 1.3), r2 = ch1(aSeed + 5.9), r3 = ch1(aSeed + 9.1);
          vec3 skin = mix(vec3(0.98, 0.78, 0.64), vec3(0.42, 0.26, 0.17), r1 * r1);
          vec3 hair = r2 < 0.45 ? vec3(0.07, 0.05, 0.04) : (r2 < 0.7 ? vec3(0.32, 0.18, 0.08) : (r2 < 0.85 ? vec3(0.75, 0.6, 0.35) : (r2 < 0.93 ? vec3(0.55, 0.55, 0.58) : vColor.rgb * 0.8)));
          vec3 pants = r3 < 0.5 ? vec3(0.12, 0.14, 0.22) : (r3 < 0.8 ? vec3(0.22, 0.2, 0.18) : vec3(0.4, 0.36, 0.3));
          vColor.rgb = aCol < 0.5 ? vColor.rgb : (aCol < 1.5 ? skin : (aCol < 2.5 ? hair : (aCol < 3.5 ? pants : vec3(0.3, 0.22, 0.14))));
        }
        #endif`);
  };
  m.customProgramCacheKey = () => 'arenaCrowd';
  return m;
}

// Wind sway for instanced foliage: displaces vertices by local height (y ≥ 0), phase from the instance position.
// Optional fresnel rim glow (o.rim = 'r, g, b') makes leaves/crystals read against dark fog.
function addSway(k, mat, o = {}) {
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.uniforms.uTime = k.T;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        {
          vec2 ip = vec2(0.0);
          #ifdef USE_INSTANCING
            ip = instanceMatrix[3].xz;
          #endif
          float hgt = max(position.y + ${(o.yOff ?? 0).toFixed(2)}, 0.0);
          float ph = uTime * ${(o.freq ?? 1.2).toFixed(2)} + ip.x * 0.31 + ip.y * 0.23;
          transformed.x += (sin(ph) + 0.35 * sin(ph * 2.7)) * ${(o.amp ?? 0.08).toFixed(3)} * hgt;
          transformed.z += cos(ph * 0.8) * ${(o.amp ?? 0.08).toFixed(3)} * 0.6 * hgt;
        }`);
    if (o.rim) {
      sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float fr = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 2.5);
          totalEmissiveRadiance += vec3(${o.rim}) * fr * ${(o.rimI ?? 0.8).toFixed(2)}; }`);
    }
  };
  mat.customProgramCacheKey = () => prevKey + 'arenaSway' + (o.amp ?? 0.08) + (o.rim || '');
  return mat;
}

// Emissive glow that rises from below (rocks near lava, ice near glowing cracks): world-height gradient.
function heatGlow(k, mat, o) {
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.uniforms.uTime = k.T;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHgW;')
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        { vec4 hp = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            hp = instanceMatrix * hp;
          #endif
          vHgW = (modelMatrix * hp).xyz; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vHgW;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float hg = smoothstep(${o.y1.toFixed(2)}, ${o.y0.toFixed(2)}, vHgW.y) * (0.8 + 0.2 * sin(uTime * 2.3 + vHgW.x * 0.4 + vHgW.z * 0.3));
          totalEmissiveRadiance += vec3(${o.color}) * hg * ${(o.i ?? 1).toFixed(2)}; }`);
  };
  mat.customProgramCacheKey = () => prevKey + 'arenaHeat' + o.y0 + o.y1 + o.color;
  return mat;
}

// Fresnel rim + "inner glow" for crystalline materials (ice, gems). Works with flat shading.
function rimGlow(k, mat, o) {
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float nv = clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0);
        float fr = pow(1.0 - nv, ${(o.pow ?? 3).toFixed(1)});
        totalEmissiveRadiance += vec3(${o.color}) * fr * ${(o.i ?? 1).toFixed(2)};
        diffuseColor.rgb *= mix(${(o.core ?? 0.6).toFixed(2)}, 1.0, fr); }`);
  };
  mat.customProgramCacheKey = () => prevKey + 'arenaRim' + o.color + (o.i ?? 1);
  return mat;
}

// Snow line for mountains / cliffs: rock on steep faces and low slopes, snow on top and on flat ledges.
function snowLine(k, mat, o) {
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSnW; varying vec3 vSnN;')
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        { vec4 hp = vec4(transformed, 1.0); vec3 nn = objectNormal;
          #ifdef USE_INSTANCING
            hp = instanceMatrix * hp; nn = mat3(instanceMatrix) * nn;
          #endif
          vSnW = (modelMatrix * hp).xyz; vSnN = normalize(mat3(modelMatrix) * nn); }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSnW; varying vec3 vSnN;\n' + GLSL_NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float nz = vnoise(vSnW * ${(o.ns ?? 0.08).toFixed(3)}) * 0.6 + vnoise(vSnW * ${((o.ns ?? 0.08) * 4).toFixed(3)}) * 0.4;
          float hgt = smoothstep(${o.y0.toFixed(1)}, ${o.y1.toFixed(1)}, vSnW.y + (nz - 0.5) * ${(o.jit ?? 20).toFixed(1)});
          float flat_ = smoothstep(0.35, 0.75, normalize(vSnN).y);
          float snow = clamp(max(hgt, flat_ * 0.85) * (0.7 + 0.5 * nz), 0.0, 1.0);
          diffuseColor.rgb = mix(vec3(${o.rock}) * (0.7 + 0.5 * nz), diffuseColor.rgb, snow); }`);
  };
  mat.customProgramCacheKey = () => prevKey + 'arenaSnow' + o.y0 + o.y1 + o.rock;
  return mat;
}

// Soft drifting mist/cloud ring just above a surface (one draw call, high/medium only by caller).
function mistLayer(k, o) {
  const g = new THREE.RingGeometry(o.inner, o.outer, o.seg ?? k.q(24, 24, 64), 1); g.rotateX(-Math.PI / 2);
  const m = shaderMat(k, {
    uniforms: { uColor: { value: col(o.color) }, uOp: { value: o.opacity ?? 0.5 }, uIn: { value: o.inner }, uOut: { value: o.outer }, uScale: { value: o.scale ?? 0.03 } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, additive: !!o.additive,
    vertex: /* glsl */`varying vec3 vW; void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragment: /* glsl */`uniform vec3 uColor; uniform float uOp, uIn, uOut, uScale, uTime; varying vec3 vW;
      ${GLSL_NOISE}
      void main(){
        float r = length(vW.xz);
        float n = fbm3(vec3(vW.xz * uScale + vec2(uTime * 0.02, uTime * 0.013), uTime * 0.03));
        float a = smoothstep(uIn, uIn + (uOut - uIn) * 0.12, r) * smoothstep(uOut, uOut - (uOut - uIn) * 0.35, r);
        a *= smoothstep(0.32, 0.78, n);
        gl_FragColor = vec4(uColor, a * uOp);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = k.mesh(g, m, { pos: [0, o.y ?? 0.2, 0], order: o.order ?? 4 });
  mesh.name = 'mist';
  return mesh;
}

function drawCtx(g, S, GR, k) {
  const sc = S / (2 * GR);
  return { g, S, GR, R: k.R, rnd: k.rnd, k: sc, c: S / 2, X: (x) => S / 2 + x * sc, m: (v) => v * sc };
}

// canvas drawing utilities ---------------------------------------------------------------
function fillBase(D, color) { D.g.fillStyle = color; D.g.fillRect(0, 0, D.S, D.S); }
function speckle(D, n, colors, sMin, sMax, aMin = 0.04, aMax = 0.22) {
  const { g, S, rnd } = D;
  for (let i = 0; i < n; i++) {
    g.globalAlpha = aMin + (aMax - aMin) * rnd();
    g.fillStyle = colors[(rnd() * colors.length) | 0];
    const s = sMin + (sMax - sMin) * rnd();
    g.fillRect(rnd() * S, rnd() * S, s, s);
  }
  g.globalAlpha = 1;
}
function blotches(D, n, colors, rMinM, rMaxM, alpha) {
  const { g, S, rnd } = D;
  for (let i = 0; i < n; i++) {
    const x = rnd() * S, y = rnd() * S, r = D.m(rMinM + (rMaxM - rMinM) * rnd());
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    const c = colors[(rnd() * colors.length) | 0];
    gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = alpha * (0.5 + 0.5 * rnd());
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  g.globalAlpha = 1;
}
function circleLine(D, rM, wM, color, dash = null) {
  const { g } = D;
  g.strokeStyle = color; g.lineWidth = Math.max(1, D.m(wM));
  if (g.setLineDash) g.setLineDash(dash ? dash.map((v) => D.m(v)) : []);
  g.beginPath(); g.arc(D.c, D.c, D.m(rM), 0, TAU); g.stroke();
  if (g.setLineDash) g.setLineDash([]);
}
function radialTicks(D, n, r0, r1, wM, color, off = 0) {
  const { g } = D;
  g.strokeStyle = color; g.lineWidth = Math.max(1, D.m(wM));
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const a = off + (i / n) * TAU, s = Math.sin(a), c = Math.cos(a);
    g.moveTo(D.X(s * r0), D.X(c * r0)); g.lineTo(D.X(s * r1), D.X(c * r1));
  }
  g.stroke();
}
function gridLines(D, stepM, wM, color) {
  const { g, S } = D, st = D.m(stepM);
  g.strokeStyle = color; g.lineWidth = Math.max(1, D.m(wM));
  g.beginPath();
  for (let p = D.c % st; p < S; p += st) { g.moveTo(p, 0); g.lineTo(p, S); g.moveTo(0, p); g.lineTo(S, p); }
  g.stroke();
}
function hexGrid(D, sizeM, wM, color, keep = null) {
  const { g, S } = D, s = D.m(sizeM), h = s * Math.sqrt(3);
  g.strokeStyle = color; g.lineWidth = Math.max(1, D.m(wM));
  g.beginPath();
  for (let row = -1; row * h * 0.5 < S + h; row++) {
    for (let colI = -1; colI * s * 3 < S + s * 3; colI++) {
      const cx = colI * s * 3 + (row & 1 ? s * 1.5 : 0), cy = row * h * 0.5;
      if (keep && !keep(cx, cy)) continue;
      for (let i = 0; i <= 6; i++) {
        const a = (i / 6) * TAU, x = cx + Math.cos(a) * s, y = cy + Math.sin(a) * s;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
    }
  }
  g.stroke();
}
function crack(D, x, y, ang, len, w, depth) {
  const { g, rnd } = D;
  let px = x, py = y;
  const steps = 6 + ((rnd() * 6) | 0), seg = len / steps;
  g.lineWidth = w; g.beginPath(); g.moveTo(px, py);
  for (let i = 0; i < steps; i++) {
    ang += (rnd() - 0.5) * 0.9;
    px += Math.cos(ang) * seg; py += Math.sin(ang) * seg;
    g.lineTo(px, py);
    if (depth > 0 && rnd() < 0.22) {
      g.stroke();
      crack(D, px, py, ang + (rnd() < 0.5 ? -1 : 1) * (0.6 + rnd() * 0.6), len * 0.5, w * 0.6, depth - 1);
      g.lineWidth = w; g.beginPath(); g.moveTo(px, py);
    }
  }
  g.stroke();
}
function cracks(D, n, color, wM, lenM, depth = 2, glow = 0) {
  const { g, S, rnd } = D;
  g.strokeStyle = color; g.lineCap = 'round'; g.lineJoin = 'round';
  if (glow) { g.shadowColor = color; g.shadowBlur = glow; }
  for (let i = 0; i < n; i++) crack(D, rnd() * S, rnd() * S, rnd() * TAU, D.m(lenM * (0.5 + rnd())), Math.max(1, D.m(wM)), depth);
  g.shadowBlur = 0;
}
function glowOn(D, color, blur) { D.g.shadowColor = color; D.g.shadowBlur = blur; }
function glowOff(D) { D.g.shadowBlur = 0; }
function starPoly(D, n, rOut, rIn, wM, color, rot = 0) {
  const { g } = D;
  g.strokeStyle = color; g.lineWidth = Math.max(1, D.m(wM));
  g.beginPath();
  for (let i = 0; i <= n * 2; i++) {
    const a = rot + (i / (n * 2)) * TAU, r = i % 2 ? rIn : rOut;
    const x = D.X(Math.sin(a) * r), y = D.X(Math.cos(a) * r);
    i ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.stroke();
}
function glyphRing(D, r, n, sizeM, color, wM) {
  const { g, rnd } = D;
  g.strokeStyle = color; g.lineWidth = Math.max(1, D.m(wM));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, cx = D.X(Math.sin(a) * r), cy = D.X(Math.cos(a) * r), s = D.m(sizeM);
    g.save(); g.translate(cx, cy); g.rotate(-a);
    g.beginPath();
    const strokes = 2 + ((rnd() * 3) | 0);
    for (let j = 0; j < strokes; j++) {
      const x0 = (rnd() - 0.5) * s, y0 = (rnd() - 0.5) * s, x1 = (rnd() - 0.5) * s, y1 = (rnd() - 0.5) * s;
      g.moveTo(x0, y0); g.lineTo(x1, y1);
    }
    if (rnd() < 0.5) { g.moveTo(s * 0.3, 0); g.arc(0, 0, s * 0.3, 0, TAU); }
    g.stroke(); g.restore();
  }
}

// Visual boundary: glowing torus at R + chevron markers + soft additive fence fading upwards.
function makeEdge(k, color, { wall = true, height = 2.2, y = 0.03, markers = true } = {}) {
  const R = k.R;
  const ringMat = basic(color);
  const ring = k.mesh(new THREE.TorusGeometry(R, 0.06, 6, k.q(64, 96, 128)), ringMat, { rot: [Math.PI / 2, 0, 0], pos: [0, y + 0.02, 0] });
  ring.name = 'edgeRing';
  if (markers) {
    const n = k.q(24, 40, 56);
    k.inst(new THREE.BoxGeometry(0.5, 0.04, 0.16), basic(color, { opacity: 0.8 }), n, (i, d) => {
      const a = (i / n) * TAU, [x, z] = ringXZ(R - 0.45, a);
      d.position.set(x, y + 0.01, z); d.rotation.y = a + Math.PI / 2;
    });
  }
  let wallMesh = null;
  if (wall) {
    const g = new THREE.CylinderGeometry(R, R, height, k.q(48, 72, 96), 1, true);
    g.translate(0, height / 2, 0);
    const m = shaderMat(k, {
      uniforms: { uColor: { value: col(color) }, uOp: { value: 0.45 } }, additive: true, side: THREE.DoubleSide,
      vertex: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragment: /* glsl */`uniform vec3 uColor; uniform float uTime; uniform float uOp; varying vec2 vUv;
        void main(){
          float f = pow(1.0 - vUv.y, 3.0);
          float s = 0.55 + 0.45 * step(0.5, fract(vUv.x * 140.0 + uTime * 0.25));
          float pulse = 0.7 + 0.3 * sin(uTime * 2.0 + vUv.x * 6.2831 * 3.0);
          gl_FragColor = vec4(uColor, f * s * pulse * uOp);
          #include <colorspace_fragment>
        }`,
    });
    wallMesh = k.mesh(g, m, { order: 5 });
  }
  return { ring, wallMesh };
}

// GPU-animated particles in a wrapping box (no per-frame CPU work).
function particles(k, o) {
  const n = Math.max(1, o.count | 0);
  const [hx, hy, hz] = o.half;
  const pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = k.r(-hx, hx); pos[i * 3 + 1] = k.r(0, hy * 2); pos[i * 3 + 2] = k.r(-hz, hz);
    seed[i] = k.rnd();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const m = shaderMat(k, {
    uniforms: {
      uHalf: { value: new THREE.Vector3(hx, hy, hz) }, uVel: { value: new THREE.Vector3(...(o.vel ?? [0, 0.5, 0])) },
      uSway: { value: o.sway ?? 0.3 }, uSize: { value: o.size ?? 0.15 }, uColor: { value: col(o.color ?? '#ffffff') },
      uColor2: { value: col(o.color2 ?? o.color ?? '#ffffff') }, uOp: { value: o.opacity ?? 1 },
    },
    additive: o.additive !== false, transparent: true, depthWrite: false,
    vertex: /* glsl */`attribute float aSeed; uniform vec3 uHalf; uniform vec3 uVel; uniform float uSway; uniform float uSize; uniform float uTime;
      varying float vA; varying float vS;
      void main(){
        float tt = uTime + aSeed * 37.0;
        vec3 p = position + uVel * tt;
        p.x = mod(p.x + uHalf.x, 2.0 * uHalf.x) - uHalf.x;
        p.y = mod(p.y, 2.0 * uHalf.y);
        p.z = mod(p.z + uHalf.z, 2.0 * uHalf.z) - uHalf.z;
        float fy = p.y / (2.0 * uHalf.y);
        p.x += sin(tt * 0.7 + aSeed * 6.28) * uSway;
        p.z += cos(tt * 0.6 + aSeed * 4.0) * uSway;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = uSize * (0.6 + 0.8 * fract(aSeed * 13.7)) * 600.0 / max(-mv.z, 0.5);
        gl_Position = projectionMatrix * mv;
        vA = smoothstep(0.0, 0.12, fy) * smoothstep(1.0, 0.82, fy) * (0.65 + 0.35 * sin(uTime * 3.0 + aSeed * 20.0));
        vS = aSeed;
      }`,
    fragment: /* glsl */`uniform vec3 uColor; uniform vec3 uColor2; uniform float uOp; varying float vA; varying float vS;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(mix(uColor, uColor2, vS), a * a * vA * uOp);
        #include <colorspace_fragment>
      }`,
  });
  const p = new THREE.Points(g, m);
  p.position.set(o.center?.[0] ?? 0, o.y0 ?? 0, o.center?.[2] ?? 0);
  p.frustumCulled = false;
  p.renderOrder = 10;
  k.scene.add(p);
  return p;
}

function gearGeometry(teeth, rOut, rIn, depth, holeR, windows = 5) {
  const s = new THREE.Shape(), span = TAU / teeth;
  for (let j = 0; j < teeth; j++) {
    const b = j * span;
    const pts = [[rIn, b], [rOut, b + 0.18 * span], [rOut, b + 0.45 * span], [rIn, b + 0.63 * span]];
    pts.forEach(([r, a], i) => (j === 0 && i === 0 ? s.moveTo(Math.cos(a) * r, Math.sin(a) * r) : s.lineTo(Math.cos(a) * r, Math.sin(a) * r)));
  }
  s.closePath();
  const hole = new THREE.Path(); hole.absarc(0, 0, holeR, 0, TAU, true); s.holes.push(hole);
  const wr = (rIn * 0.72 - holeR) * 0.42, wc = (rIn * 0.72 + holeR) * 0.5;
  if (windows > 0 && wr > 0.05) {
    for (let i = 0; i < windows; i++) {
      const a = (i / windows) * TAU, p = new THREE.Path();
      p.absarc(Math.cos(a) * wc, Math.sin(a) * wc, wr, 0, TAU, true);
      s.holes.push(p);
    }
  }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 6 });
  g.translate(0, 0, -depth / 2);
  return g;
}

function spawnLayout(R) {
  const pts = [];
  // enemies mostly in front of the hero (+Z), a few on the flanks
  for (let i = 0; i < 8; i++) {
    const a = -1.75 + (i / 7) * 3.5;
    const r = R * (i % 2 ? 0.62 : 0.78);
    pts.push(new THREE.Vector3(Math.sin(a) * r, 0, Math.cos(a) * r));
  }
  pts.push(new THREE.Vector3(R * 0.7, 0, -R * 0.15), new THREE.Vector3(-R * 0.7, 0, -R * 0.15));
  return { spawnPoints: pts, heroSpawn: new THREE.Vector3(0, 0, -R * 0.45) };
}

// Planet / far-away body shader (uses the sky-depth trick).
function planetMat(k, o) {
  return shaderMat(k, {
    uniforms: { uA: { value: col(o.a) }, uB: { value: col(o.b) }, uC: { value: col(o.c) }, uAtm: { value: col(o.atm) },
      uLight: { value: new THREE.Vector3(...o.light).normalize() }, uBand: { value: o.band ?? 0.09 } },
    vertex: /* glsl */`varying vec3 vN; varying vec3 vP; varying vec3 vV;
      void main(){ vN = normalize(mat3(modelMatrix) * normal); vP = position; vec4 wp = modelMatrix * vec4(position, 1.0); vV = cameraPosition - wp.xyz;
        vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition; ${GLSL_SKYDEPTH} }`,
    fragment: /* glsl */`uniform vec3 uA, uB, uC, uAtm, uLight; uniform float uBand; uniform float uTime; varying vec3 vN; varying vec3 vP; varying vec3 vV;
      ${GLSL_NOISE}
      void main(){
        vec3 n = normalize(vN);
        float w = fbm3(vP * 0.025 + vec3(0.0, 0.0, uTime * 0.003));
        float band = sin(vP.y * uBand + w * 5.0);
        vec3 c = mix(uA, uB, band * 0.5 + 0.5);
        c = mix(c, uC, smoothstep(0.55, 0.8, fbm3(vP * 0.06 + 4.0)));
        float lit = clamp(dot(n, uLight) * 1.1 + 0.05, 0.0, 1.0);
        c *= 0.05 + lit;
        float fres = pow(1.0 - abs(dot(n, normalize(vV))), 3.0);
        c += uAtm * fres * (0.25 + lit);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

// ───────────────────────────────────────────── arena builders ─────────────────────────────────────────────

const BUILDERS = {};

// ── Neon Çatı: night metropolis rooftop ──
BUILDERS.sehir = {
  R: 24, seed: 101,
  // colour grade read by core/render.js every frame (haze only where the AO pass runs: high/ultra)
  grade: { exposure: 1.0, contrast: 1.14, saturation: 1.15, vignette: 0.36, haze: { color: '#2a1e4a', density: 0.006, start: 30 } },
  build(k) {
    const R = k.R, GR = R + 5;
    makeSky(k, { top: '#02040d', horizon: '#241a48', bottom: '#120a1e', exp: 0.45, stars: 0.05, neb: 0.15, nebA: '#2a0f4a', nebB: '#0f2a5a',
      sunDir: [0.45, 0.42, -0.8], sunColor: '#dfe6ff', sunSize: 0.0016, sunGlow: 0.2 });
    k.scene.fog = new THREE.FogExp2('#120e2a', 0.0065);
    makeLights(k, { hemi: ['#5a6aa8', '#1a1020', 0.7], key: ['#a8bcff', 1.5, [0.45, 1, -0.6]], rim: ['#ff4fd8', 0.9, [-0.6, 0.5, 0.7]],
      fill: ['#2fd8ff', 0.55, [0.8, 0.25, 0.6]], env: 0.35 });
    makeGround(k, {
      GR, color: '#33363f', rough: 0.9,
      base: (D) => {
        fillBase(D, '#3a3d46');
        speckle(D, D.S * 12, ['#2a2c33', '#4a4d57', '#303238'], 1, 4);
        gridLines(D, 2, 0.04, 'rgba(15,15,20,0.55)');
        blotches(D, 30, ['#1f2026', '#505461'], 1, 4, 0.35);
        circleLine(D, R * 0.42, 0.5, '#d6b23a');
        circleLine(D, R * 0.42 - 0.8, 0.12, '#d6b23a', [1.2, 0.8]);
        // stencilled pad cross (generic landing pad)
        const { g } = D; g.fillStyle = 'rgba(214,178,58,0.85)';
        g.fillRect(D.X(-3.2), D.X(-0.5), D.m(6.4), D.m(1)); g.fillRect(D.X(-0.5), D.X(-3.2), D.m(1), D.m(6.4));
        // hazard ring near parapet
        for (let i = 0; i < 90; i++) {
          const a0 = (i / 90) * TAU; g.strokeStyle = i % 2 ? '#1b1b1b' : '#c9a231'; g.lineWidth = D.m(0.7);
          g.beginPath(); g.arc(D.c, D.c, D.m(R + 0.6), a0, a0 + TAU / 90); g.stroke();
        }
        cracks(D, 14, 'rgba(20,20,24,0.6)', 0.05, 4, 1);
        // tar-sealed expansion joints + oil stains
        D.g.strokeStyle = 'rgba(12,12,16,0.7)'; D.g.lineWidth = D.m(0.08);
        for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + 0.3; D.g.beginPath(); D.g.moveTo(D.X(Math.sin(a) * R * 0.45), D.X(Math.cos(a) * R * 0.45)); D.g.lineTo(D.X(Math.sin(a) * (R + 4)), D.X(Math.cos(a) * (R + 4))); D.g.stroke(); }
        blotches(D, 14, ['#121318'], 0.4, 1.6, 0.5);
      },
      wet: (D) => blotches(D, 26, ['#000000'], 0.8, 3.2, 0.95),
      bump: 0.8,
      glow: (D) => {
        glowOn(D, '#33e0ff', 12);
        circleLine(D, R * 0.42 + 0.6, 0.12, '#33e0ff');
        radialTicks(D, 36, R * 0.42 + 0.9, R * 0.42 + 1.5, 0.15, '#33e0ff');
        glowOn(D, '#ff3fb4', 10);
        for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU, [x, z] = ringXZ(R + 1.6, a); D.g.fillStyle = '#ff3fb4'; D.g.beginPath(); D.g.arc(D.X(x), D.X(z), D.m(0.12), 0, TAU); D.g.fill(); }
        glowOff(D);
      },
    });
    makeEdge(k, '#3fe8ff');

    // roof slab sides and parapet
    const concrete = std('#2b2f39', { rough: 0.9, metal: 0.15 });
    k.mesh(new THREE.CylinderGeometry(GR, GR, 6, k.q(40, 40, 64), 1, true), concrete, { pos: [0, -3, 0] });
    const segN = k.q(36, 52, 72), pr = GR - 0.35;
    k.inst(new THREE.BoxGeometry(1, 1, 1), concrete, segN, (i, d) => {
      const a = (i / segN) * TAU, [x, z] = ringXZ(pr, a);
      d.position.set(x, 0.55, z); d.rotation.y = a; d.scale.set((TAU * pr) / segN + 0.06, 1.1, 0.55);
    }, { cast: true, receive: true });
    k.mesh(new THREE.TorusGeometry(pr, 0.05, 4, 96), basic('#ff3fb4'), { rot: [Math.PI / 2, 0, 0], pos: [0, 1.12, 0] });
    if (k.quality === 'high') {
      // coping stones, steel railing posts and a top rail give the parapet a readable silhouette
      k.inst(new THREE.BoxGeometry(1, 0.14, 0.8), std('#4a4f5c', { rough: 0.7, metal: 0.2 }), segN, (i, d) => {
        const a = (i / segN) * TAU, [x, z] = ringXZ(pr, a);
        d.position.set(x, 1.17, z); d.rotation.y = a; d.scale.set((TAU * pr) / segN + 0.08, 1, 1);
      }, { cast: true, receive: true });
      const railM = std('#8a92a4', { rough: 0.3, metal: 0.9 });
      const postN = 96;
      k.inst(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 5).translate(0, 0.45, 0), railM, postN, (i, d) => {
        const [x, z] = ringXZ(pr - 0.12, (i / postN) * TAU); d.position.set(x, 1.24, z);
      });
      k.mesh(new THREE.TorusGeometry(pr - 0.12, 0.04, 5, 128), railM, { rot: [Math.PI / 2, 0, 0], pos: [0, 2.14, 0] });
      // drain grates + puddle-side cable trays along the parapet foot
      k.inst(new THREE.BoxGeometry(0.4, 0.25, 1), std('#2a2d35', { rough: 0.6, metal: 0.6 }), segN, (i, d) => {
        const a = (i / segN) * TAU, [x, z] = ringXZ(pr - 0.5, a); d.position.set(x, 0.12, z); d.rotation.y = a + Math.PI / 2; d.scale.set(1, 1, (TAU * pr) / segN);
      }, { receive: true });
    }

    // rooftop clutter: AC units, vents, pipes (between R+0.8 and parapet)
    const acN = k.q(8, 14, 20);
    k.inst(new THREE.BoxGeometry(1, 1, 1), std('#5b6170', { rough: 0.6, metal: 0.5 }), acN, (i, d) => {
      const a = (i / acN) * TAU + k.r(-0.08, 0.08), [x, z] = ringXZ(R + k.r(1.4, 2.8), a);
      d.position.set(x, 0.5, z); d.rotation.y = a + k.r(-0.3, 0.3); d.scale.set(k.r(1.2, 2.2), k.r(0.8, 1.3), k.r(1, 1.6));
    }, { cast: true });
    k.inst(new THREE.CylinderGeometry(0.35, 0.35, 0.5, 12), std('#7a8090', { rough: 0.5, metal: 0.6 }), acN, (i, d) => {
      const a = (i / acN) * TAU + 0.2, [x, z] = ringXZ(R + 2.2, a);
      d.position.set(x, 0.25, z);
    });
    // antenna mast with blinking light + water tank
    const metal = std('#6b7180', { rough: 0.45, metal: 0.7 });
    const [mx, mz] = ringXZ(R + 2.6, 2.3);
    k.mesh(new THREE.CylinderGeometry(0.08, 0.18, 16, 6), metal, { pos: [mx, 8, mz], cast: true });
    k.mesh(new THREE.CylinderGeometry(0.03, 0.03, 4, 4), metal, { pos: [mx, 14, mz], rot: [0, 0, Math.PI / 2] });
    const blinkMat = basic('#ff2020');
    k.mesh(new THREE.SphereGeometry(0.22, 8, 6), blinkMat, { pos: [mx, 16.2, mz] });
    const [tx, tz] = ringXZ(R + 2.4, -2.2);
    k.mesh(new THREE.CylinderGeometry(1.6, 1.6, 3, 16), std('#5a4636', { rough: 0.9 }), { pos: [tx, 4.5, tz], cast: true });
    k.mesh(new THREE.ConeGeometry(1.75, 1.2, 16), std('#3a2c22', { rough: 0.9 }), { pos: [tx, 6.6, tz], cast: true });
    k.inst(new THREE.BoxGeometry(0.15, 3, 0.15), metal, 4, (i, d) => { const a = (i / 4) * TAU + 0.78; d.position.set(tx + Math.sin(a) * 1.2, 1.5, tz + Math.cos(a) * 1.2); }, { cast: true });

    // neon sign facing the arena
    const signTex = k.tex(canvasTex(512, 128, (g, w, h) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      g.font = 'bold 84px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = '#ff3fb4'; g.shadowBlur = 24; g.fillStyle = '#ff7fd0'; g.fillText('NOVA', w * 0.32, h * 0.52);
      g.shadowColor = '#33e0ff'; g.fillStyle = '#9ff4ff'; g.fillText('LEJYON', w * 0.72, h * 0.52);
      g.strokeStyle = '#33e0ff'; g.lineWidth = 4; g.strokeRect(8, 8, w - 16, h - 16);
    }));
    const signMat = basic(signTex ? '#ffffff' : '#ff4fd8', { map: signTex, additive: true, side: THREE.DoubleSide });
    const [sx, sz] = ringXZ(GR - 1.0, Math.PI);
    const sign = k.mesh(new THREE.PlaneGeometry(14, 3.5), signMat, { pos: [sx, 6.5, sz] });
    sign.lookAt(0, 6.5, 0);
    k.inst(new THREE.BoxGeometry(0.2, 6, 0.2), metal, 2, (i, d) => d.position.set(sx + (i ? 5 : -5), 3, sz - 0.3));
    const signLight = new THREE.PointLight('#ff4fd8', 18, 30, 2);
    signLight.position.set(sx * 0.9, 5, sz * 0.9);
    k.scene.add(signLight);

    // skyline: one instanced mesh, procedural window shader (lit offices, dark floors, neon crowns). high adds a far ring.
    const boxGeo = new THREE.BoxGeometry(1, 1, 1); boxGeo.translate(0, 0.5, 0);
    const tower = towerMat(k, { winI: 1.7, lit: 0.4 });
    const total = k.q(60, 120, 200), farN = k.q(0, 0, 90), baseY = -120;
    const towers = [];
    k.inst(boxGeo, tower, total + farN, (i, d) => {
      const far = i >= total;
      const a = k.rnd() * TAU, r = far ? k.r(215, 300) : k.r(46, 210);
      const cls = far ? 2 : (k.rnd() < 0.45 ? 0 : k.rnd() < 0.64 ? 1 : 2);
      const hh = [k.r(22, 55), k.r(55, 100), k.r(100, 165)][cls] + (far ? 40 : 0);
      const [x, z] = ringXZ(r, a);
      const sx = k.r(9, 22), sz = k.r(9, 22), sy = hh + 80 + (r > 120 ? 30 : 0);
      d.position.set(x, baseY, z); d.rotation.y = k.r(0, Math.PI);
      d.scale.set(sx, sy, sz); // base at -120 → tops from -18 m to +75 m (far ring higher)
      towers.push({ x, z, top: baseY + sy, s: Math.min(sx, sz), rot: d.rotation.y });
      return _c.setHSL(0.62 + k.r(-0.05, 0.08), 0.18, k.r(0.45, 1));
    });
    if (k.quality === 'high') {
      // setback tiers + spires on the taller near towers give the skyline real silhouettes
      const tall = towers.filter((T, i) => i < total && T.top > 20);
      k.inst(boxGeo, tower, tall.length, (i, d) => {
        const T = tall[i]; d.position.set(T.x, T.top, T.z); d.rotation.y = T.rot + 0.785 * (i % 2);
        d.scale.set(T.s * 0.62, 6 + (i % 5) * 3, T.s * 0.62);
      });
      k.inst(new THREE.CylinderGeometry(0.15, 0.6, 1, 6).translate(0, 0.5, 0), std('#3a4050', { rough: 0.4, metal: 0.8 }), tall.length, (i, d) => {
        const T = tall[i]; d.position.set(T.x, T.top + 6 + (i % 5) * 3, T.z); d.scale.set(1, 6 + (i % 4) * 5, 1);
      });
    }
    // red aviation lights on tall towers + city glow plane far below
    const towerTops = k.q(10, 18, 26);
    const avMat = basic('#ff3030');
    const tops = towers.filter((T) => T.top > 8).sort((A, B) => B.top - A.top);
    k.inst(new THREE.SphereGeometry(0.6, 6, 4), avMat, towerTops, (i, d) => {
      const T = tops[i % Math.max(1, tops.length)];
      if (T) d.position.set(T.x, T.top + (k.quality === 'high' ? 0.6 : 0.6), T.z);
      else { const a = k.rnd() * TAU, [x, z] = ringXZ(k.r(60, 190), a); d.position.set(x, k.r(10, 55), z); }
    });
    const cityGlow = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#05060c'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#ffb860'; g.globalAlpha = 0.5; g.lineWidth = 1.2;
      for (let i = 0; i < 18; i++) { g.beginPath(); g.moveTo(0, i * 14 + 4); g.lineTo(w, i * 14 + 4); g.moveTo(i * 14 + 4, 0); g.lineTo(i * 14 + 4, h); g.stroke(); }
      g.globalAlpha = 1;
    }, { repeat: [10, 10] });
    k.tex(cityGlow);
    const floor = new THREE.PlaneGeometry(520, 520); floor.rotateX(-Math.PI / 2);
    k.mesh(floor, basic(cityGlow ? '#ffffff' : '#140c10', { map: cityGlow }), { pos: [0, baseY, 0] });

    // sweeping searchlights
    const beamGeo = new THREE.ConeGeometry(6, 140, 16, 1, true); beamGeo.translate(0, -70, 0); beamGeo.rotateX(Math.PI);
    const beamMat = basic('#bfe0ff', { additive: true, opacity: 0.07, side: THREE.DoubleSide });
    const beams = [];
    for (let i = 0; i < k.q(1, 2, 3); i++) {
      const [x, z] = ringXZ(95 + i * 25, 0.9 + i * 2.1);
      const b = k.mesh(beamGeo, beamMat, { pos: [x, -40, z] });
      b.userData.ph = i * 1.7;
      beams.push(b);
    }
    // flying traffic lanes
    const carN = k.q(8, 16, 28);
    const cars = k.inst(new THREE.BoxGeometry(0.9, 0.4, 2.2), basic('#ffffff'), carN, (i, d) => (i % 2 ? '#ff5a7a' : '#fff1c8'), { dynamic: true });
    const lanes = Array.from({ length: carN }, (_, i) => ({ r: k.r(48, 110), y: k.r(-8, 22), sp: k.r(0.05, 0.12) * (i % 2 ? 1 : -1), a: k.rnd() * TAU }));
    k.on((dt, t) => {
      blinkMat.color.setRGB(Math.sin(t * 3) > 0.6 ? 1.6 : 0.15, 0.05, 0.05);
      avMat.color.setRGB(0.4 + 0.8 * (Math.sin(t * 2.1) > 0 ? 1 : 0), 0.05, 0.05);
      signMat.opacity = 0.85 + (Math.sin(t * 23) > 0.92 ? -0.5 : 0.15 * Math.sin(t * 3));
      signLight.intensity = 14 + 6 * Math.sin(t * 3);
      for (const b of beams) { b.rotation.z = 0.35 * Math.sin(t * 0.3 + b.userData.ph); b.rotation.x = 0.3 * Math.cos(t * 0.23 + b.userData.ph); }
      for (let i = 0; i < carN; i++) {
        const L = lanes[i]; L.a += L.sp * dt;
        const [x, z] = ringXZ(L.r, L.a);
        _d.position.set(x, L.y, z); _d.rotation.set(0, L.a + (L.sp > 0 ? Math.PI / 2 : -Math.PI / 2), 0); _d.scale.set(1, 1, 1); _d.updateMatrix();
        cars.setMatrixAt(i, _d.matrix);
      }
      cars.instanceMatrix.needsUpdate = true;
    });
    particles(k, { count: k.q(60, 120, 200), half: [R + 4, 6, R + 4], vel: [0.6, 0.05, 0.2], sway: 0.6, size: 0.05, color: '#9fdcff', color2: '#ff9fe0', opacity: 0.55 });
    if (k.quality !== 'low') { // warm city haze between the towers, far below the roof
      mistLayer(k, { inner: 40, outer: 300, y: -55, color: '#ff9a6a', opacity: 0.22, scale: 0.012, additive: true });
    }
  },
};

// ── Lejyon Üssü: high-tech base ──
BUILDERS.ussu = {
  R: 26, seed: 202,
  // colour grade read by core/render.js every frame (haze only where the AO pass runs: high/ultra)
  grade: { exposure: 0.98, contrast: 1.13, saturation: 1.08, vignette: 0.3 },
  build(k) {
    const R = k.R, GR = R + 9;
    makeSky(k, { top: '#030914', horizon: '#123a52', bottom: '#061018', exp: 0.5, stars: 0.035, neb: 0.2, nebA: '#0b3050', nebB: '#103a2a',
      sunDir: [-0.5, 0.08, -0.85], sunColor: '#46e0ff', sunSize: 0.0, sunGlow: 0.5 });
    k.scene.fog = new THREE.FogExp2('#0a1c28', 0.009);
    makeLights(k, { hemi: ['#8fd8ff', '#14202a', 0.75], key: ['#e8f6ff', 1.6, [0.5, 1, 0.35]], rim: ['#30e0ff', 1.0, [-0.4, 0.4, -0.8]],
      fill: ['#ffb040', 0.35, [-0.7, 0.3, 0.5]], env: 0.5 });
    makeGround(k, {
      GR, color: '#2a3340', rough: 0.45, metal: 0.6,
      base: (D) => {
        fillBase(D, '#2c3542');
        speckle(D, D.S * 8, ['#222a35', '#3a4553', '#283240'], 1, 3);
        gridLines(D, 3, 0.06, 'rgba(10,14,20,0.8)');
        gridLines(D, 1.5, 0.015, 'rgba(70,85,100,0.35)');
        const { g } = D; g.fillStyle = 'rgba(15,20,28,0.65)';
        for (let i = 0; i < 40; i++) g.fillRect(D.rnd() * D.S, D.rnd() * D.S, D.m(3), D.m(3));
        g.fillStyle = 'rgba(160,175,190,0.5)';
        for (let x = D.c % D.m(3); x < D.S; x += D.m(3)) for (let y = D.c % D.m(3); y < D.S; y += D.m(3)) { g.fillRect(x - 2, y - 2, 4, 4); }
        circleLine(D, R * 0.3, 0.3, '#1a2028');
        circleLine(D, R + 1.2, 1.4, '#20262f');
        // worn walkway paths + tyre/boot scuffs
        blotches(D, 30, ['#3e4858', '#1e242c'], 1, 3, 0.35);
      },
      wet: (D) => blotches(D, 22, ['#000000'], 2, 6, 0.55),
      bump: 1.0, roughVar: 0.7,
      glow: (D) => {
        glowOn(D, '#22d8ff', 14);
        hexGrid(D, 2.2, 0.05, 'rgba(34,216,255,0.45)', (x, y) => { const dx = x - D.c, dy = y - D.c, d = Math.hypot(dx, dy) / D.k; return d < R * 0.32 || (d > R * 0.62 && d < R * 0.75); });
        circleLine(D, R * 0.32, 0.12, '#22d8ff');
        circleLine(D, R * 0.75, 0.1, '#22d8ff');
        radialTicks(D, 8, R * 0.33, R * 0.6, 0.12, '#22d8ff', Math.PI / 8);
        glowOn(D, '#ffb020', 10);
        radialTicks(D, 64, R + 0.6, R + 1.6, 0.18, 'rgba(255,176,32,0.8)');
        glowOff(D);
      },
    });
    makeEdge(k, '#22e0ff');
    // outer floor
    const outer = new THREE.RingGeometry(GR - 0.1, 160, 64, 1); outer.rotateX(-Math.PI / 2);
    k.mesh(outer, std('#1a2029', { rough: 0.6, metal: 0.5 }), { pos: [0, -0.02, 0], receive: true });

    // tech pillars with glowing strips
    const pN = k.q(10, 14, 18), pr = R + 4.5;
    const pillarMat = std('#3a4452', { rough: 0.35, metal: 0.8 });
    k.inst(new THREE.BoxGeometry(1.5, 11, 1.5).translate(0, 5.5, 0), pillarMat, pN, (i, d) => {
      const a = (i / pN) * TAU, [x, z] = ringXZ(pr, a); d.position.set(x, 0, z); d.rotation.y = a;
    }, { cast: true, receive: true });
    k.inst(new THREE.BoxGeometry(2.0, 0.6, 2.0), std('#2a313c', { rough: 0.4, metal: 0.8 }), pN * 2, (i, d) => {
      const a = (Math.floor(i / 2) / pN) * TAU, [x, z] = ringXZ(pr, a); d.position.set(x, i % 2 ? 11 : 0.3, z); d.rotation.y = a;
    }, { cast: true });
    const stripMat = basic('#40f0ff');
    k.inst(new THREE.BoxGeometry(0.12, 9, 0.12).translate(0, 5.5, 0), stripMat, pN * 2, (i, d) => {
      const a = (Math.floor(i / 2) / pN) * TAU, side = i % 2 ? 0.55 : -0.55;
      const [x, z] = ringXZ(pr - 0.78, a);
      d.position.set(x + Math.cos(a) * side, 0, z - Math.sin(a) * side); d.rotation.y = a;
    });
    // holo screens between pillars
    const sN = k.q(4, 6, 8);
    const holo = shaderMat(k, {
      uniforms: { uColor: { value: col('#3ff0ff') } }, additive: true, side: THREE.DoubleSide,
      vertex: /* glsl */`varying vec2 vUv; varying float vSeed;
        void main(){ vUv = uv; vec4 lp = vec4(position, 1.0);
          #ifdef USE_INSTANCING
            lp = instanceMatrix * lp; vSeed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
          #else
            vSeed = 0.3;
          #endif
          gl_Position = projectionMatrix * modelViewMatrix * lp; }`,
      fragment: /* glsl */`uniform float uTime; uniform vec3 uColor; varying vec2 vUv; varying float vSeed;
        void main(){
          vec2 uv = vUv;
          float border = step(uv.x, 0.015) + step(0.985, uv.x) + step(uv.y, 0.025) + step(0.975, uv.y);
          float scan = 0.65 + 0.35 * sin(uv.y * 220.0 - uTime * 6.0);
          float grid = step(0.965, fract(uv.x * 12.0)) + step(0.95, fract(uv.y * 7.0));
          float bi = floor(uv.x * 10.0);
          float bh = 0.12 + 0.65 * fract(sin(bi * 12.7 + vSeed * 91.0 + floor(uTime * 1.5 + vSeed * 5.0)) * 4375.5);
          float bars = step(uv.x * 10.0 - bi, 0.7) * step(uv.y, bh) * step(uv.x, 0.48) * step(0.08, uv.y);
          float wy = 0.55 + 0.22 * sin(uv.x * 25.0 + uTime * 3.0 + vSeed * 10.0) * sin(uv.x * 7.0 - uTime);
          float wave = step(0.52, uv.x) * smoothstep(0.025, 0.0, abs(uv.y - wy));
          float ring = smoothstep(0.02, 0.0, abs(length((uv - vec2(0.78, 0.22)) * vec2(1.6, 1.0)) - 0.12)) * step(0.52, uv.x);
          float flick = 0.85 + 0.15 * sin(uTime * 40.0 + vSeed * 100.0);
          float a = (0.08 + border * 0.8 + grid * 0.1 + bars * 0.45 + wave * 0.9 + ring * 0.7) * scan * flick;
          gl_FragColor = vec4(uColor, clamp(a, 0.0, 1.0) * 0.8);
          #include <colorspace_fragment>
        }`,
    });
    const screenAt = (i) => (i / sN) * TAU + Math.PI / pN;
    k.inst(new THREE.PlaneGeometry(5.5, 3.2), holo, sN, (i, d) => {
      const a = screenAt(i), [x, z] = ringXZ(R + 3.2, a);
      d.position.set(x, 3.8, z); d.rotation.y = a + Math.PI; d.rotation.x = 0;
    });
    k.inst(new THREE.BoxGeometry(5.9, 0.12, 0.3), std('#20262e', { metal: 0.8, rough: 0.4 }), sN * 2, (i, d) => {
      const a = screenAt(Math.floor(i / 2)), [x, z] = ringXZ(R + 3.3, a);
      d.position.set(x, i % 2 ? 5.45 : 2.15, z); d.rotation.y = a;
    });
    // crates & consoles
    const cN = k.q(6, 12, 18);
    k.inst(new THREE.BoxGeometry(1, 1, 1), std('#4a5260', { rough: 0.5, metal: 0.6 }), cN, (i, d) => {
      const a = k.rnd() * TAU, [x, z] = ringXZ(R + k.r(1.2, 3), a), s = k.r(0.9, 1.6);
      d.position.set(x, s / 2, z); d.rotation.y = k.rnd() * TAU; d.scale.setScalar(s);
      return k.pick(['#ffffff', '#c8d4e0', '#ffcf7a']);
    }, { cast: true });
    // radar dish
    const [rx, rz] = ringXZ(R + 10, 0.4);
    k.mesh(new THREE.CylinderGeometry(0.8, 1.4, 6, 10), pillarMat, { pos: [rx, 3, rz], cast: true });
    const dish = new THREE.Group(); dish.position.set(rx, 6.5, rz); k.scene.add(dish);
    k.mesh(new THREE.SphereGeometry(4, 20, 8, 0, TAU, 0, 1.0), std('#cfd8e2', { rough: 0.3, metal: 0.7, side: THREE.DoubleSide }), { parent: dish, rot: [-1.0, 0, 0], cast: true });
    k.mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.5, 4), pillarMat, { parent: dish, rot: [-1.0 + Math.PI / 2, 0, 0], pos: [0, 0.6, 1.2] });
    // hangar wall ring
    const wN = k.q(14, 22, 30);
    k.inst(new THREE.BoxGeometry(1, 1, 1), std('#28303a', { rough: 0.5, metal: 0.7 }), wN, (i, d) => {
      const a = (i / wN) * TAU, r = 70, [x, z] = ringXZ(r, a), h = k.r(18, 34);
      d.position.set(x, h / 2, z); d.rotation.y = a; d.scale.set((TAU * r) / wN * 0.96, h, 4);
    });
    k.inst(new THREE.BoxGeometry(1, 0.35, 0.2), basic('#2ad8ff'), wN * 2, (i, d) => {
      const a = (Math.floor(i / 2) / wN) * TAU, r = 67.9, [x, z] = ringXZ(r, a);
      d.position.set(x, i % 2 ? 6 : 12, z); d.rotation.y = a; d.scale.set((TAU * r) / wN * 0.8, 1, 1);
    });
    // overhead hologram (high above, never blocks play)
    const holoG = new THREE.Group(); holoG.position.set(0, 13, 0); k.scene.add(holoG);
    const hm = basic('#40e8ff', { additive: true, opacity: 0.45 });
    const r1 = k.mesh(new THREE.TorusGeometry(5, 0.05, 4, 64), hm, { parent: holoG, rot: [Math.PI / 2, 0, 0] });
    const r2 = k.mesh(new THREE.TorusGeometry(4.2, 0.04, 4, 64), hm, { parent: holoG, rot: [Math.PI / 2.4, 0.3, 0] });
    const globe = k.mesh(new THREE.IcosahedronGeometry(2.4, 1), new THREE.MeshBasicMaterial({ color: '#40e8ff', wireframe: true, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), { parent: holoG });
    // patrol drones
    const drN = k.q(3, 5, 8);
    const drones = k.inst(new THREE.OctahedronGeometry(0.35, 0), basic('#ffb030'), drN, () => null, { dynamic: true });
    k.on((dt, t) => {
      holoG.rotation.y += dt * 0.3; r2.rotation.z += dt * 0.8; globe.rotation.y -= dt * 0.6; r1.scale.setScalar(1 + 0.03 * Math.sin(t * 2));
      dish.rotation.y = t * 0.4;
      stripMat.color.setScalar(0.75 + 0.35 * Math.sin(t * 2.5));
      for (let i = 0; i < drN; i++) {
        const a = t * 0.25 + (i / drN) * TAU, [x, z] = ringXZ(R + 6 + (i % 3) * 3, a);
        _d.position.set(x, 8 + Math.sin(t * 1.3 + i) * 1.5, z); _d.rotation.set(0, t * 2, 0); _d.scale.setScalar(1); _d.updateMatrix();
        drones.setMatrixAt(i, _d.matrix);
      }
      drones.instanceMatrix.needsUpdate = true;
    });
    particles(k, { count: k.q(60, 120, 180), half: [R, 5, R], vel: [0, 0.25, 0], sway: 0.4, size: 0.05, color: '#5ff0ff', opacity: 0.6 });
    if (k.quality === 'high') {
      const steel = std('#2c343f', { rough: 0.4, metal: 0.85 });
      // overhead truss ring linking the pillar tops + radial roof beams (reads as a hangar ceiling frame)
      const trN = pN * 3;
      k.inst(new THREE.BoxGeometry(1, 0.45, 0.45), steel, trN, (i, d) => {
        const a = ((i + 0.5) / trN) * TAU, [x, z] = ringXZ(pr, a); d.position.set(x, 11.6, z); d.rotation.y = a + Math.PI / 2; d.scale.set((TAU * pr) / trN + 0.1, 1, 1);
      }, { cast: true });
      k.inst(new THREE.BoxGeometry(0.35, 0.6, 1), steel, pN, (i, d) => {
        const a = (i / pN) * TAU, [x, z] = ringXZ(pr + 18, a); d.position.set(x, 15, z); d.rotation.set(0, a, 0); d.rotateX(-0.18); d.scale.set(1, 1, 36);
      });
      // wall ribs + amber warning beacons on the hangar wall
      k.inst(new THREE.BoxGeometry(1.2, 34, 1.6).translate(0, 17, 0), steel, wN, (i, d) => {
        const a = (i / wN) * TAU, [x, z] = ringXZ(67.5, a); d.position.set(x, 0, z); d.rotation.y = a;
      });
      const beaconMat = basic('#ffa020');
      k.inst(new THREE.SphereGeometry(0.35, 8, 6), beaconMat, wN, (i, d) => {
        const a = (i / wN) * TAU, [x, z] = ringXZ(66.4, a); d.position.set(x, 9, z);
      });
      // docked transport craft beyond the pillars: hull, wings, cockpit glow, engine glow
      const ship = new THREE.Group(); { const [x, z] = ringXZ(48, Math.PI * 0.82); ship.position.set(x, 2.5, z); ship.rotation.y = Math.PI * 0.82 + Math.PI / 2; } k.scene.add(ship);
      const hullM = std('#5a6474', { rough: 0.35, metal: 0.8 });
      k.mesh(new THREE.CylinderGeometry(2.2, 3.2, 18, 8).rotateZ(Math.PI / 2), hullM, { parent: ship, cast: true });
      k.mesh(new THREE.ConeGeometry(2.2, 5, 8).rotateZ(-Math.PI / 2), hullM, { parent: ship, pos: [11.5, 0, 0], cast: true });
      k.mesh(new THREE.BoxGeometry(8, 0.4, 16), steel, { parent: ship, pos: [-2, -0.6, 0], cast: true });
      k.mesh(new THREE.BoxGeometry(2.5, 0.8, 1.4), basic('#40e8ff'), { parent: ship, pos: [10.5, 1.1, 0] });
      k.mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.3, 12).rotateZ(Math.PI / 2), basic('#ffb050'), { parent: ship, pos: [-9.2, 0, 0] });
      k.inst(new THREE.CylinderGeometry(0.25, 0.35, 2.4, 6).translate(0, -1.2, 0), steel, 4, (i, d) => d.position.set(i < 2 ? 5 : -5, -1.4, i % 2 ? 3 : -3), { parent: ship });
      // low floor haze
      mistLayer(k, { inner: R - 8, outer: 75, y: 0.2, color: '#5ad8ff', opacity: 0.14, scale: 0.05, additive: true });
      k.on((dt, t) => { beaconMat.color.setRGB(Math.sin(t * 4) > 0 ? 1.6 : 0.25, Math.sin(t * 4) > 0 ? 0.7 : 0.1, 0.05); });
    }
  },
};

// ── Donmuş Sınır: glacier with aurora ──
BUILDERS.buzul = {
  R: 26, seed: 303,
  // colour grade read by core/render.js every frame (haze only where the AO pass runs: high/ultra)
  grade: { exposure: 0.9, contrast: 1.2, saturation: 1.12, tint: '#f0f5ff', vignette: 0.3, haze: { color: '#6a90b8', density: 0.006, start: 30 } },
  build(k) {
    const R = k.R, GR = R + 12;
    makeSky(k, { top: '#040c22', horizon: '#3a6390', bottom: '#cfe4f5', exp: 0.55, stars: 0.07, neb: 0.12, nebA: '#0c3a4a', nebB: '#241050',
      sunDir: [-0.35, 0.5, -0.8], sunColor: '#e8f4ff', sunSize: 0.0018, sunGlow: 0.25 });
    k.scene.fog = new THREE.FogExp2('#4f77a3', 0.0075);
    // low pale-gold key vs deep blue sky fill: snow reads by its shading instead of washing out to white
    makeLights(k, { hemi: ['#9ab8e6', '#16203a', 0.42], key: ['#ffeed6', 1.55, [-0.35, 0.85, -0.6]], rim: ['#6fffcf', 0.9, [0.6, 0.4, 0.7]],
      fill: ['#5a7cff', 0.55, [0.7, 0.3, 0.4]], env: 0.3 });
    makeGround(k, {
      GR, color: '#bcd2e6', rough: 0.55, metal: 0.05,
      base: (D) => {
        fillBase(D, '#afc6de');
        blotches(D, 60, ['#e2eef8', '#98b8da', '#7ea6d0'], 1.5, 7, 0.45);
        speckle(D, D.S * 10, ['#ffffff', '#b6cee6', '#98b8da'], 1, 3, 0.05, 0.3);
        blotches(D, 18, ['#4f86bf', '#3a6ea8'], 3, 8, 0.4); // clear blue ice patches (deep)
        blotches(D, 12, ['#9ec8ea'], 1, 3, 0.5); // frozen-over melt pools
        cracks(D, 26, 'rgba(90,140,190,0.55)', 0.05, 6, 2);
        circleLine(D, R * 0.5, 0.06, 'rgba(120,170,215,0.5)');
        // wind-carved snow ripples
        D.g.strokeStyle = 'rgba(255,255,255,0.35)'; D.g.lineWidth = D.m(0.05);
        for (let i = 0; i < 120; i++) { const x = D.rnd() * D.S, y = D.rnd() * D.S, l = D.m(1 + D.rnd() * 3); D.g.beginPath(); D.g.moveTo(x, y); D.g.quadraticCurveTo(x + l * 0.5, y - D.m(0.3), x + l, y + D.m(0.1)); D.g.stroke(); }
      },
      wet: (D) => blotches(D, 14, ['#000000'], 3, 8, 0.8),
      bump: 0.6,
      sparkle: { density: 11, amount: 0.035, power: 2.6, far: 32, color: '0.85, 0.95, 1.0' },
      glow: (D) => {
        glowOn(D, '#58d0ff', 8);
        cracks(D, 12, 'rgba(70,190,255,0.55)', 0.04, 5, 2);
        glowOff(D);
      },
      ei: 0.6,
    });
    makeEdge(k, '#8fe8ff');
    const outer = new THREE.RingGeometry(GR - 0.1, 300, 64, 1); outer.rotateX(-Math.PI / 2);
    k.mesh(outer, std('#cfe1ef', { rough: 0.7 }), { pos: [0, -0.03, 0] });

    // ice spike clusters
    const iceMat = std('#bfe8ff', { rough: 0.12, metal: 0.1, emissive: '#1f6fa8', ei: 0.45, flat: true, transparent: true, opacity: 0.9 });
    if (k.quality !== 'low') rimGlow(k, iceMat, { color: '0.45, 0.9, 1.0', i: 1.1, pow: 2.5, core: 0.55 });
    const spikeN = k.q(40, 80, 130);
    k.inst(new THREE.ConeGeometry(1, 1, 5, 1).translate(0, 0.5, 0), iceMat, spikeN, (i, d) => {
      const cl = i % 14, a = (cl / 14) * TAU + k.r(-0.16, 0.16), r = R + k.r(1.5, 9) + (i % 3) * 1.5;
      const [x, z] = ringXZ(r, a), h = k.r(2, 9) * (1 + (r - R) * 0.06);
      d.position.set(x, -0.3, z);
      d.rotation.set(k.r(-0.35, 0.35), k.rnd() * TAU, k.r(-0.35, 0.35));
      d.scale.set(k.r(0.5, 1.4), h, k.r(0.5, 1.4));
      return _c.setHSL(0.56 + k.r(-0.02, 0.04), 0.65, k.r(0.58, 0.86));
    }, { cast: true });
    // ice boulders & snow drifts
    k.inst(new THREE.IcosahedronGeometry(1, 0), std('#e6f2fb', { rough: 0.6, flat: true }), k.q(10, 20, 30), (i, d) => {
      const a = k.rnd() * TAU, [x, z] = ringXZ(R + k.r(2, 14), a), s = k.r(0.8, 2.6);
      d.position.set(x, s * 0.3, z); d.rotation.set(k.rnd(), k.rnd(), k.rnd()); d.scale.set(s * 1.4, s * 0.7, s);
    }, { cast: true });
    // distant mountains
    const mtnMat = std('#e8f2fb', { rough: 0.8, flat: true });
    if (k.quality !== 'low') snowLine(k, mtnMat, { y0: 5, y1: 40, rock: '0.22, 0.27, 0.36', ns: 0.05, jit: 26 });
    k.inst(new THREE.ConeGeometry(1, 1, k.q(7, 7, 11), 1).translate(0, 0.5, 0), mtnMat, k.q(10, 18, 26), (i, d) => {
      const a = (i / 18) * TAU * 1.03 + k.r(-0.1, 0.1), [x, z] = ringXZ(k.r(120, 220), a);
      d.position.set(x, -2, z); d.rotation.y = k.rnd() * TAU; d.scale.set(k.r(35, 70), k.r(40, 95), k.r(35, 70));
      return _c.setHSL(0.58, 0.3, k.r(0.7, 0.95));
    });
    // aurora curtains (sky-depth, additive)
    const auroraMat = shaderMat(k, {
      uniforms: { uC1: { value: col('#3dffb0') }, uC2: { value: col('#8a4dff') } }, additive: true, side: THREE.DoubleSide,
      vertex: /* glsl */`uniform float uTime; varying vec2 vUv;
        void main(){ vUv = uv; vec3 p = position; float w = sin(uv.x * 9.0 + uTime * 0.35) * 7.0 + sin(uv.x * 23.0 - uTime * 0.6) * 2.5;
          p.xz += normalize(p.xz) * w * (0.4 + uv.y);
          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition; ${GLSL_SKYDEPTH} }`,
      fragment: /* glsl */`uniform float uTime; uniform vec3 uC1; uniform vec3 uC2; varying vec2 vUv;
        ${GLSL_NOISE}
        void main(){
          float n = fbm3(vec3(vUv.x * 9.0, uTime * 0.12, 1.0));
          float rays = 0.55 + 0.45 * sin(vUv.x * 160.0 + n * 14.0 + uTime * 0.5);
          float curtain = smoothstep(0.35, 0.75, n);
          float v = vUv.y;
          float a = curtain * rays * smoothstep(0.0, 0.18, v) * smoothstep(1.0, 0.3, v) * smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
          gl_FragColor = vec4(mix(uC1, uC2, smoothstep(0.25, 0.9, v)), a * 0.75);
          #include <colorspace_fragment>
        }`,
    });
    const aur = k.q(1, 2, 3);
    for (let i = 0; i < aur; i++) {
      const g = new THREE.PlaneGeometry(1, 1, 64, 1), p = g.attributes.position, uv = g.attributes.uv;
      const a0 = -1.6 + i * 0.9, span = 2.2, dist = 170 + i * 15, y0 = 38 + i * 10, hgt = 55;
      for (let j = 0; j < p.count; j++) {
        const u = uv.getX(j), v = uv.getY(j), a = a0 + u * span;
        p.setXYZ(j, Math.sin(a) * dist, y0 + v * hgt, -Math.cos(a) * dist);
      }
      g.computeBoundingSphere();
      k.mesh(g, auroraMat, { noCull: true, order: -900 });
    }
    if (k.quality === 'high') {
      // great hexagonal ice crystals: tall prisms with pointed caps, clustered between the spikes
      const xMat = rimGlow(k, std('#cfefff', { rough: 0.08, metal: 0.15, emissive: '#2a80c0', ei: 0.5, flat: true, transparent: true, opacity: 0.88 }), { color: '0.55, 0.95, 1.0', i: 1.4, pow: 2.2, core: 0.45 });
      const xtal = [];
      for (let c = 0; c < 9; c++) {
        const a = (c / 9) * TAU + 0.2 + k.r(-0.1, 0.1), r = R + k.r(3, 8);
        for (let j = 0; j < 5; j++) { const [x, z] = ringXZ(r + k.r(-1.2, 1.2), a + k.r(-0.06, 0.06)); xtal.push({ x, z, h: k.r(3, 9) * (j ? 0.7 : 1.3), w: k.r(0.5, 1.1), rx: k.r(-0.4, 0.4), rz: k.r(-0.4, 0.4), ry: k.rnd() * 3 }); }
      }
      k.inst(new THREE.CylinderGeometry(1, 1, 1, 6).translate(0, 0.5, 0), xMat, xtal.length, (i, d) => {
        const X = xtal[i]; d.position.set(X.x, -0.2, X.z); d.rotation.set(X.rx, X.ry, X.rz); d.scale.set(X.w, X.h, X.w);
      }, { cast: true });
      k.inst(new THREE.ConeGeometry(1, 1, 6).translate(0, 0.5, 0), xMat, xtal.length, (i, d) => {
        const X = xtal[i]; d.rotation.set(X.rx, X.ry, X.rz); d.position.set(0, X.h, 0).applyEuler(d.rotation); d.position.x += X.x; d.position.y += -0.2; d.position.z += X.z;
        d.scale.set(X.w, X.w * 1.6, X.w);
      }, { cast: true });
      // glacier cliffs: layered blue-white walls on the horizon
      const cliffMat = snowLine(k, std('#eef6ff', { rough: 0.7, flat: true }), { y0: 8, y1: 22, rock: '0.35, 0.55, 0.75', ns: 0.08, jit: 10 });
      // jagged tapered ice massif instead of a box: perturbed 7-sided frustum with a tilted, broken top
      const cliffG = new THREE.CylinderGeometry(0.62, 1, 1, 7, 3).translate(0, 0.5, 0);
      { const p = cliffG.attributes.position, rr = mulberry(77);
        const key = (x, y, z) => `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`, off = new Map();
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i), kk = key(x, y, z);
          if (!off.has(kk)) off.set(kk, [(rr() - 0.5) * 0.22, (rr() - 0.5) * 0.12 + (y > 0.99 ? (x * 0.35 + rr() * 0.25) : 0), (rr() - 0.5) * 0.22]);
          const o = off.get(kk); p.setXYZ(i, x * (1 + o[0]), y + o[1], z * (1 + o[2]));
        }
        cliffG.computeVertexNormals(); }
      k.inst(cliffG, cliffMat, 40, (i, d) => {
        const a = (i / 40) * TAU + k.r(-0.05, 0.05), [x, z] = ringXZ(k.r(70, 95), a);
        d.position.set(x, -1, z); d.rotation.set(k.r(-0.08, 0.08), a + k.r(-0.3, 0.3), k.r(-0.08, 0.08)); d.scale.set(k.r(12, 24), k.r(8, 26), k.r(6, 12));
      });
      // snow drifts piled against the edge
      k.inst(new THREE.SphereGeometry(1, 10, 5, 0, TAU, 0, Math.PI / 2), std('#f2f8ff', { rough: 0.75 }), 30, (i, d) => {
        const a = (i / 30) * TAU + k.r(-0.1, 0.1), [x, z] = ringXZ(R + k.r(1, 3), a);
        d.position.set(x, -0.05, z); d.rotation.y = a; d.scale.set(k.r(2, 4), k.r(0.4, 0.9), k.r(1, 1.8));
      }, { receive: true });
      // blowing ground snow
      mistLayer(k, { inner: R - 4, outer: 150, y: 0.25, color: '#eaf4ff', opacity: 0.4, scale: 0.07 });
    }
    // falling snow
    particles(k, { count: k.q(250, 600, 1000), half: [R + 6, 10, R + 6], vel: [0.4, -1.3, 0.2], sway: 0.8, size: 0.06, color: '#ffffff', opacity: 0.85, additive: false });
    particles(k, { count: k.q(30, 60, 100), half: [R, 4, R], vel: [0, 0.15, 0], sway: 0.6, size: 0.08, color: '#7fffe0', color2: '#a0b0ff', opacity: 0.6 });
    k.on((dt, t) => { iceMat.emissiveIntensity = 0.4 + 0.12 * Math.sin(t * 0.7); });
  },
};

// ── Kızıl Kaldera: volcano island ──
BUILDERS.volkan = {
  R: 25, seed: 404,
  // colour grade read by core/render.js every frame (haze only where the AO pass runs: high/ultra)
  grade: { exposure: 0.95, contrast: 1.15, saturation: 1.08, vignette: 0.38, haze: { color: '#5a2010', density: 0.006, start: 28 } },
  build(k) {
    const R = k.R, GR = R + 2;
    makeSky(k, { top: '#120303', horizon: '#9a2a08', bottom: '#2a0602', exp: 0.7, neb: 0.55, nebA: '#3a0f05', nebB: '#6a2a0a',
      sunDir: [0.2, 0.15, -1], sunColor: '#ff6a20', sunSize: 0.0, sunGlow: 0.6 });
    k.scene.fog = new THREE.FogExp2('#3a1206', 0.0115);
    // heroes keep their own colours here: softer orange hemi/fill, a less tinted key (white suits used to read hot salmon)
    const L = makeLights(k, { hemi: ['#c88a70', '#2a0805', 0.36], key: ['#ffe4d2', 1.25, [0.3, 1, -0.5]], rim: ['#ff3a00', 1.0, [-0.5, 0.25, 0.8]],
      fill: ['#c8603a', 0.4, [-0.3, -0.25, -0.6]], env: 0.3 });
    const ground = makeGround(k, {
      GR, color: '#2a2220', rough: 0.95, emissive: '#3a0a00',
      base: (D) => {
        fillBase(D, '#2b2422');
        speckle(D, D.S * 12, ['#1a1513', '#3c3330', '#463a35'], 1, 4, 0.08, 0.35);
        blotches(D, 30, ['#141010', '#4a3a32'], 1, 5, 0.4);
        cracks(D, 24, '#120c0a', 0.25, 7, 2);
        circleLine(D, R + 0.8, 1.2, '#1a1412');
        // cooled basalt plates: polygonal joints
        D.g.strokeStyle = 'rgba(10,6,5,0.55)'; D.g.lineWidth = D.m(0.06);
        for (let i = 0; i < 260; i++) { const x = D.rnd() * D.S, y = D.rnd() * D.S, r = D.m(D.rnd() * 1.6 + 0.8); D.g.beginPath(); for (let j = 0; j <= 6; j++) { const a = j / 6 * TAU + i; D.g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } D.g.stroke(); }
      },
      bump: 1.2, bumpStrength: 4,
      pulse: { scale: 0.18, speed: 0.6, min: 0.35, amp: 1.4 },
      glow: (D) => {
        glowOn(D, '#ff5a10', 18);
        cracks(D, 22, '#ff6a18', 0.12, 7, 2, 18);
        glowOn(D, '#ffa040', 8);
        cracks(D, 10, '#ffb048', 0.05, 5, 1, 8);
        glowOff(D);
      },
    });
    makeEdge(k, '#ff7a20');
    // platform side & lava moat
    const rock = std('#241c1a', { rough: 0.95, flat: true });
    if (k.quality !== 'low') heatGlow(k, rock, { y0: -0.4, y1: 1.4, color: '1.0, 0.32, 0.05', i: 0.9 });
    k.mesh(new THREE.CylinderGeometry(GR, GR + 1.2, 2.2, 48, 1, true), rock, { pos: [0, -1.1, 0] });
    const lavaMat = shaderMat(k, {
      fog: true, uniforms: {},
      vertex: /* glsl */`#include <fog_pars_vertex>
        varying vec2 vW; void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
        }`,
      fragment: /* glsl */`uniform float uTime; varying vec2 vW;
        #include <fog_pars_fragment>
        ${GLSL_NOISE}
        void main(){
          float rad = length(vW);
          // flow: domain-warped noise drifting around the ring, crust plates break apart along bright seams
          vec2 dir = vec2(-vW.y, vW.x) / max(rad, 1.0);
          vec2 q = vW * 0.12 + dir * uTime * 0.35 * 0.12;
          float w = fbm3(vec3(q * 1.7, uTime * 0.05));
          float n = fbm3(vec3(q + w * 0.8, uTime * 0.04));
          float n2 = fbm3(vec3(vW * 0.5 + w, uTime * 0.25));
          float crust = smoothstep(0.46, 0.62, n);
          float seam = 1.0 - smoothstep(0.0, 0.07, abs(n - 0.5));
          vec3 hot = mix(vec3(1.0, 0.24, 0.02), vec3(1.0, 0.78, 0.28), n2);
          vec3 rockc = mix(vec3(0.07, 0.025, 0.018), vec3(0.16, 0.06, 0.03), fbm3(vec3(vW * 1.3, 2.0)));
          vec3 c = mix(hot * 2.0, rockc, crust);
          c += vec3(1.0, 0.45, 0.08) * seam * crust * 0.9;
          c += vec3(1.0, 0.4, 0.05) * pow(1.0 - crust, 5.0) * 0.6 * (0.6 + 0.4 * sin(uTime * 2.0 + rad));
          gl_FragColor = vec4(c, 1.0);
          #include <fog_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const moat = new THREE.RingGeometry(GR - 0.5, R + 12, k.q(48, 64, 96), 4); moat.rotateX(-Math.PI / 2);
    k.mesh(moat, lavaMat, { pos: [0, -0.45, 0] });
    // outer rock field with lava channels
    const outerG = new THREE.RingGeometry(R + 11.5, 260, 64, 1); outerG.rotateX(-Math.PI / 2);
    k.mesh(outerG, std('#1c1513', { rough: 1 }), { pos: [0, -0.2, 0] });
    for (let i = 0; i < k.q(3, 5, 7); i++) {
      const a = (i / 7) * TAU + 0.3, len = k.r(40, 110), [x, z] = ringXZ(R + 12 + len / 2, a);
      const g = new THREE.PlaneGeometry(k.r(2, 4.5), len, 1, 8); g.rotateX(-Math.PI / 2);
      const m = k.mesh(g, lavaMat, { pos: [x, -0.15, z] }); m.rotation.y = a;
    }
    // rocks around edge and outer bank
    k.inst(new THREE.DodecahedronGeometry(1, 0), rock, k.q(24, 45, 70), (i, d) => {
      const a = k.rnd() * TAU, near = i % 3 === 0, r = near ? GR + k.r(-0.3, 0.6) : R + 12 + k.r(0, 22), s = near ? k.r(0.5, 1.4) : k.r(1, 4.5);
      const [x, z] = ringXZ(r, a);
      d.position.set(x, near ? 0 : s * 0.3, z); d.rotation.set(k.rnd() * 3, k.rnd() * 3, k.rnd() * 3); d.scale.set(s, s * k.r(0.6, 1.3), s);
    }, { cast: true });
    // obsidian spires
    k.inst(new THREE.ConeGeometry(1, 1, 5).translate(0, 0.5, 0), std('#140e10', { rough: 0.25, metal: 0.4, flat: true }), k.q(8, 14, 22), (i, d) => {
      const a = k.rnd() * TAU, [x, z] = ringXZ(R + k.r(13, 28), a);
      d.position.set(x, 0, z); d.rotation.set(k.r(-0.2, 0.2), k.rnd() * 3, k.r(-0.2, 0.2)); d.scale.set(k.r(1, 2.5), k.r(5, 16), k.r(1, 2.5));
    }, { cast: true });
    // distant volcanoes with glowing calderas
    const vN = k.q(3, 5, 7);
    const volcs = Array.from({ length: vN }, (_, i) => {
      const a = (i / vN) * TAU + 0.5, [x, z] = ringXZ(k.r(120, 200), a);
      return { x, z, s: k.r(45, 70), h: k.r(45, 80) };
    });
    k.inst(new THREE.CylinderGeometry(0.18, 1, 1, 9, 1).translate(0, 0.5, 0), std('#1e1412', { rough: 1, flat: true }), vN, (i, d) => {
      const V = volcs[i]; d.position.set(V.x, -5, V.z); d.scale.set(V.s, V.h, V.s);
    });
    const calderaMat = basic('#ff6a10');
    k.inst(new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2), calderaMat, vN, (i, d) => {
      const V = volcs[i]; d.position.set(V.x, -5 + V.h + 0.3, V.z); d.scale.setScalar(V.s * 0.17);
    });
    if (k.quality === 'high') {
      // basalt column cliffs on the far bank: hexagonal prisms in stepped clusters (strong silhouettes against the glow)
      const colMat = heatGlow(k, std('#1d1614', { rough: 0.85, metal: 0.1, flat: true }), { y0: -0.2, y1: 2.5, color: '1.0, 0.3, 0.05', i: 0.7 });
      k.inst(new THREE.CylinderGeometry(1, 1, 1, 6).translate(0, 0.5, 0), colMat, 220, (i, d) => {
        const cl = i % 11, a = (cl / 11) * TAU + 0.25 + k.r(-0.12, 0.12), r = R + 13 + k.r(0, 7) + (i % 3) * 1.6;
        const [x, z] = ringXZ(r, a), hgt = k.r(2, 11) * (1 + (r - R - 13) * 0.08);
        d.position.set(x, -0.5, z); d.rotation.y = k.rnd(); d.scale.set(k.r(0.7, 1.2), hgt, k.r(0.7, 1.2));
      }, { cast: true, receive: true });
      // lava falls pouring down the nearest volcano flanks
      const fallMat = shaderMat(k, {
        uniforms: {}, side: THREE.DoubleSide, fog: true,
        vertex: /* glsl */`#include <fog_pars_vertex>
          varying vec2 vUv; void main(){ vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
          }`,
        fragment: /* glsl */`uniform float uTime; varying vec2 vUv;
          #include <fog_pars_fragment>
          ${GLSL_NOISE}
          void main(){
            float n = fbm3(vec3(vUv.x * 6.0, vUv.y * 3.0 + uTime * 0.6, 1.0));
            float edge = smoothstep(0.0, 0.3, vUv.x) * smoothstep(1.0, 0.7, vUv.x);
            float crust = smoothstep(0.55, 0.75, n);
            vec3 c = mix(vec3(1.0, 0.45, 0.06) * 2.2, vec3(0.12, 0.04, 0.02), crust) * edge + vec3(0.05, 0.02, 0.01) * (1.0 - edge);
            gl_FragColor = vec4(c, 1.0);
            #include <fog_fragment>
            #include <colorspace_fragment>
          }`,
      });
      for (let i = 0; i < Math.min(3, volcs.length); i++) {
        const V = volcs[i], g = new THREE.PlaneGeometry(V.s * 0.08, V.h * 1.05, 1, 6), p = g.attributes.position;
        // bend the strip so it hugs the cone flank from caldera to base
        for (let j = 0; j < p.count; j++) { const v = (p.getY(j) / (V.h * 1.05)) + 0.5; p.setZ(j, (1 - 0.82 * v) * V.s * 1.03); p.setY(j, -5 + v * V.h); p.setX(j, p.getX(j) * (0.6 + (1 - v) * 1.6)); }
        g.computeVertexNormals();
        const m = k.mesh(g, fallMat, { pos: [V.x, 0, V.z] }); m.lookAt(0, 0, 0);
      }
      // smoke plumes rising from the calderas (dark, non-additive)
      for (let i = 0; i < Math.min(3, volcs.length); i++) {
        const V = volcs[i];
        particles(k, { count: 40, half: [V.s * 0.12, 30, V.s * 0.12], center: [V.x, 0, V.z], y0: -5 + V.h, vel: [1.5, 3.2, 0.6], sway: 4, size: 9, color: '#24140e', color2: '#4a2416', opacity: 0.55, additive: false });
      }
      mistLayer(k, { inner: GR + 2, outer: 160, y: 0.4, color: '#ff4a10', opacity: 0.22, scale: 0.05, additive: true });
    }
    // lava light + embers + ash
    const lavaLight = new THREE.PointLight('#ff5a10', 12, 45, 1.6);
    lavaLight.position.set(0, 4.2, 0); // high and weaker: a broad warm wash, no longer floods heroes standing under it
    k.scene.add(lavaLight);
    particles(k, { count: k.q(120, 260, 450), half: [R + 8, 9, R + 8], vel: [0.2, 1.4, 0.1], sway: 0.9, size: 0.07, color: '#ffb040', color2: '#ff3a00', opacity: 1 });
    particles(k, { count: k.q(40, 80, 140), half: [R + 15, 12, R + 15], vel: [0.5, 0.35, 0.2], sway: 1.2, size: 0.5, color: '#1a0d0a', opacity: 0.35, additive: false, y0: 2 });
    const gm = ground.material;
    k.on((dt, t) => {
      const f = 0.85 + 0.15 * Math.sin(t * 2.3) + 0.08 * Math.sin(t * 7.1);
      gm.emissiveIntensity = f;
      calderaMat.color.setRGB(1.2 * f, 0.42 * f, 0.06);
      lavaLight.intensity = 10 * f;
      L.rim.intensity = 1.0 * f;
    });
  },
};

// ── Yörünge İstasyonu: open space station deck ──
BUILDERS.uzay = {
  R: 24, seed: 505,
  // colour grade read by core/render.js every frame (haze only where the AO pass runs: high/ultra)
  grade: { exposure: 1.0, contrast: 1.14, saturation: 1.1, vignette: 0.35 },
  build(k) {
    const R = k.R, GR = R + 3;
    const sun = [0.7, 0.35, 0.5];
    makeSky(k, { top: '#010108', horizon: '#080a1e', bottom: '#010106', exp: 0.5, stars: 0.14, starScale: 220, neb: 0.6, nebA: '#2a0f5a', nebB: '#0f4a7a',
      sunDir: sun, sunColor: '#fff6e0', sunSize: 0.0025, sunGlow: 0.5 });
    k.scene.fog = new THREE.FogExp2('#05060f', 0.0022);
    makeLights(k, { hemi: ['#8a9aff', '#101020', 0.5], key: ['#ffffff', 2.1, sun], rim: ['#4fc3ff', 1.1, [-0.6, 0.3, -0.7]],
      fill: ['#ff9a50', 0.35, [-0.5, -0.2, -0.4]], env: 0.45 });
    makeGround(k, {
      GR, color: '#4a5260', rough: 0.4, metal: 0.75,
      base: (D) => {
        fillBase(D, '#4d5562');
        speckle(D, D.S * 6, ['#3e4552', '#5c6573'], 1, 3);
        const { g } = D;
        gridLines(D, 2.5, 0.05, 'rgba(25,28,35,0.9)');
        for (let i = 0; i < 70; i++) { g.fillStyle = D.rnd() < 0.5 ? 'rgba(60,66,78,0.8)' : 'rgba(92,100,114,0.8)'; const s = D.m(2.5); g.fillRect(Math.floor(D.rnd() * D.S / s) * s + D.c % s, Math.floor(D.rnd() * D.S / s) * s + D.c % s, s, s); }
        gridLines(D, 2.5, 0.05, 'rgba(25,28,35,0.9)');
        for (let i = 0; i < 120; i++) { const a0 = (i / 120) * TAU; g.strokeStyle = i % 2 ? '#222' : '#d8a428'; g.lineWidth = D.m(0.9); g.beginPath(); g.arc(D.c, D.c, D.m(R + 1.3), a0, a0 + TAU / 120); g.stroke(); }
        circleLine(D, 3.5, 0.3, '#2a2e36');
        // rivet rows along the plate seams + scorch marks from thrusters
        { const { g } = D, st = D.m(2.5); g.fillStyle = 'rgba(150,160,175,0.6)';
          for (let x = D.c % st; x < D.S; x += st) for (let y = D.c % st; y < D.S; y += st / 5) { g.fillRect(x - D.m(0.12) - 1, y, 2, 2); g.fillRect(y, x - D.m(0.12) - 1, 2, 2); } }
        blotches(D, 10, ['#16181c'], 1, 3, 0.45);
      },
      wet: (D) => blotches(D, 16, ['#000000'], 1.5, 4, 0.5),
      bump: 1.0, roughVar: 0.6,
      glow: (D) => {
        glowOn(D, '#3fa8ff', 12);
        radialTicks(D, 12, 4, R - 1.5, 0.1, 'rgba(63,168,255,0.8)');
        circleLine(D, 3.6, 0.1, '#3fa8ff');
        circleLine(D, R * 0.6, 0.06, 'rgba(63,168,255,0.6)', [1, 1.5]);
        glowOff(D);
      },
    });
    makeEdge(k, '#4fd0ff', { wall: true, height: 1.6 });
    const hull = std('#3a404c', { rough: 0.45, metal: 0.8 });
    k.mesh(new THREE.CylinderGeometry(GR, GR - 4, 5, 48, 1, true), hull, { pos: [0, -2.5, 0] });
    k.mesh(new THREE.CircleGeometry(GR - 4, 32).rotateX(Math.PI / 2), hull, { pos: [0, -5, 0] });
    // railing
    const postN = k.q(24, 36, 48), rr = R + 2.3, railMat = std('#aab4c2', { rough: 0.3, metal: 0.9 });
    k.inst(new THREE.CylinderGeometry(0.06, 0.08, 1.2, 6).translate(0, 0.6, 0), railMat, postN, (i, d) => { const a = (i / postN) * TAU, [x, z] = ringXZ(rr, a); d.position.set(x, 0, z); }, { cast: true });
    k.mesh(new THREE.TorusGeometry(rr, 0.06, 6, 96), railMat, { rot: [Math.PI / 2, 0, 0], pos: [0, 1.2, 0] });
    k.mesh(new THREE.TorusGeometry(rr, 0.04, 6, 96), railMat, { rot: [Math.PI / 2, 0, 0], pos: [0, 0.65, 0] });
    const stripMat = basic('#4fd0ff');
    k.mesh(new THREE.TorusGeometry(rr, 0.035, 4, 96), stripMat, { rot: [Math.PI / 2, 0, 0], pos: [0, 0.05, 0] });
    // trusses + modules beneath and around
    const tN = k.q(30, 60, 90);
    k.inst(new THREE.BoxGeometry(1, 1, 1), hull, tN, (i, d) => {
      const a = (i / tN) * TAU * 3, r = k.r(GR + 4, 70), [x, z] = ringXZ(r, a);
      d.position.set(x, k.r(-30, -4), z); d.rotation.set(k.rnd(), a, k.rnd());
      d.scale.set(0.35, 0.35, k.r(8, 24));
    });
    const modN = k.q(4, 7, 10);
    k.inst(new THREE.CylinderGeometry(1, 1, 1, 16).rotateZ(Math.PI / 2), std('#c8ced8', { rough: 0.35, metal: 0.6 }), modN, (i, d) => {
      const a = (i / modN) * TAU + 0.4, [x, z] = ringXZ(k.r(40, 75), a);
      d.position.set(x, k.r(-25, 10), z); d.rotation.y = a + Math.PI / 2; d.scale.set(k.r(10, 22), k.r(3, 5), k.r(3, 5));
    });
    // solar wings
    const solarTex = k.tex(canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#0a1a3a'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#6a8ab8'; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16, h); g.moveTo(0, i * 16); g.lineTo(w, i * 16); g.stroke(); }
    }, { repeat: [4, 1] }));
    const solarN = k.q(4, 8, 12);
    k.inst(new THREE.BoxGeometry(1, 0.1, 1), std(solarTex ? '#ffffff' : '#163060', { rough: 0.25, metal: 0.8, map: solarTex, emissive: '#0a2050', ei: 0.6 }), solarN, (i, d) => {
      const a = (i / solarN) * TAU + 0.15, [x, z] = ringXZ(k.r(55, 85), a);
      d.position.set(x, k.r(-8, 18), z); d.rotation.set(k.r(-0.3, 0.3), a, k.r(-0.4, 0.4)); d.scale.set(26, 1, 8);
    });
    // rotating habitat ring
    const hab = new THREE.Group(); hab.position.set(-60, 30, -120); hab.rotation.set(0.5, 0.3, 0.2); k.scene.add(hab);
    k.mesh(new THREE.TorusGeometry(45, 3.2, 10, k.q(48, 64, 96)), std('#bfc6d2', { rough: 0.4, metal: 0.7 }), { parent: hab });
    k.inst(new THREE.BoxGeometry(0.8, 0.8, 1), basic('#ffe0a0'), k.q(24, 40, 64), (i, d) => {
      const n = k.q(24, 40, 64), a = (i / n) * TAU; d.position.set(Math.cos(a) * 45, Math.sin(a) * 45, 3.2); d.rotation.z = a;
    }, { parent: hab });
    k.inst(new THREE.CylinderGeometry(0.6, 0.6, 90, 6), std('#9aa2b0', { metal: 0.8, rough: 0.4 }), 2, (i, d) => { d.rotation.z = i ? Math.PI / 2 : 0; }, { parent: hab });
    k.mesh(new THREE.SphereGeometry(6, 16, 12), std('#c8ced8', { metal: 0.7, rough: 0.3 }), { parent: hab });
    // planet with rings (far layer)
    const planet = new THREE.Group(); planet.position.set(170, 60, -300); k.scene.add(planet);
    const pm = planetMat(k, { a: '#c2734a', b: '#e9c58e', c: '#7a3c2a', atm: '#ffb070', light: sun, band: 0.11 });
    k.mesh(new THREE.SphereGeometry(95, 48, 32), pm, { parent: planet, noCull: true, order: -800 });
    const ringMat = shaderMat(k, {
      uniforms: { uIn: { value: 125 }, uOut: { value: 205 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertex: /* glsl */`varying float vR; void main(){ vR = length(position.xy); vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition; ${GLSL_SKYDEPTH} }`,
      fragment: /* glsl */`uniform float uIn; uniform float uOut; varying float vR;
        ${GLSL_NOISE}
        void main(){ float t = (vR - uIn) / (uOut - uIn); float b = vnoise(vec3(t * 40.0, 0.0, 0.0)) * 0.7 + vnoise(vec3(t * 120.0, 3.0, 0.0)) * 0.3;
          float a = smoothstep(0.0, 0.05, t) * smoothstep(1.0, 0.85, t) * (0.25 + 0.75 * b) * (1.0 - 0.7 * step(0.62, t) * step(t, 0.66));
          vec3 c = mix(vec3(0.85, 0.7, 0.55), vec3(0.6, 0.5, 0.45), b);
          gl_FragColor = vec4(c, a * 0.8);
          #include <colorspace_fragment>
        }`,
    });
    k.mesh(new THREE.RingGeometry(125, 205, 96, 1), ringMat, { parent: planet, rot: [-1.25, 0.25, 0], noCull: true, order: -790 });
    const moon = k.mesh(new THREE.SphereGeometry(14, 24, 16), planetMat(k, { a: '#8a8f99', b: '#b4b8c0', c: '#5a5e66', atm: '#9ab0ff', light: sun, band: 0.4 }), { pos: [-150, 90, -260], noCull: true, order: -800 });
    // drifting asteroids
    const ast = new THREE.Group(); k.scene.add(ast);
    k.inst(new THREE.IcosahedronGeometry(1, 0), std('#6a625c', { rough: 0.95, flat: true }), k.q(15, 30, 50), (i, d) => {
      const a = k.rnd() * TAU, [x, z] = ringXZ(k.r(60, 140), a), s = k.r(0.6, 5);
      d.position.set(x, k.r(-30, 40), z); d.rotation.set(k.rnd() * 3, k.rnd() * 3, k.rnd() * 3); d.scale.set(s, s * k.r(0.6, 1), s * k.r(0.7, 1.2));
    }, { parent: ast });
    k.on((dt, t) => {
      hab.rotation.z += dt * 0.05; ast.rotation.y += dt * 0.01; planet.rotation.y += dt * 0.002; moon.rotation.y += dt * 0.01;
      stripMat.color.setScalar(0.7 + 0.3 * Math.sin(t * 1.7));
    });
    particles(k, { count: k.q(40, 80, 140), half: [R + 5, 6, R + 5], vel: [0.3, 0.1, -0.2], sway: 0.3, size: 0.04, color: '#cfe6ff', opacity: 0.5 });
    if (k.quality === 'high') {
      const steel = std('#5a6270', { rough: 0.35, metal: 0.85 });
      // communication masts with dish heads on the deck rim
      const mastN = 6;
      k.inst(new THREE.CylinderGeometry(0.12, 0.2, 9, 6).translate(0, 4.5, 0), steel, mastN, (i, d) => { const [x, z] = ringXZ(R + 3.6, (i / mastN) * TAU + 0.5); d.position.set(x, 0, z); }, { cast: true });
      k.inst(new THREE.SphereGeometry(1.1, 12, 6, 0, TAU, 0, 1.1), std('#d8dee8', { rough: 0.3, metal: 0.6, side: THREE.DoubleSide }), mastN, (i, d) => {
        const a = (i / mastN) * TAU + 0.5, [x, z] = ringXZ(R + 3.6, a); d.position.set(x, 9, z); d.rotation.set(-0.9, a + Math.PI, 0);
      }, { cast: true });
      const beacon = basic('#ff3040');
      k.inst(new THREE.SphereGeometry(0.14, 6, 4), beacon, mastN, (i, d) => { const [x, z] = ringXZ(R + 3.6, (i / mastN) * TAU + 0.5); d.position.set(x, 9.6, z); });
      // lit window strips along the modules and the habitat ring (station feels inhabited)
      const winM = basic('#ffe6b0');
      k.inst(new THREE.BoxGeometry(1, 0.35, 0.35), winM, 120, (i, d) => {
        const yy = -1.0 - (i % 3) * 1.3, a = (i / 120) * TAU * 2 + k.r(-0.02, 0.02), [x, z] = ringXZ(GR + 0.8 * yy + 0.12, a);
        d.position.set(x, yy, z); d.rotation.set(0, a + Math.PI / 2, 0); d.rotateX(0.67); d.scale.set(k.r(0.6, 1.6), 1, 0.3);
      });
      // docking arm reaching out into space with a spinning light ring at its tip
      const arm = new THREE.Group(); { const [x, z] = ringXZ(GR, -0.9); arm.position.set(x, -1.5, z); arm.rotation.y = -0.9; } k.scene.add(arm);
      k.mesh(new THREE.BoxGeometry(1.4, 1.4, 40).translate(0, 0, 20), steel, { parent: arm, cast: true });
      k.inst(new THREE.BoxGeometry(2.2, 2.2, 0.5), std('#3a404c', { rough: 0.45, metal: 0.8 }), 8, (i, d) => d.position.set(0, 0, 4 + i * 4.8), { parent: arm });
      const tip = new THREE.Group(); tip.position.set(0, 0, 41); arm.add(tip);
      k.mesh(new THREE.TorusGeometry(3.2, 0.5, 8, 32), steel, { parent: tip });
      k.inst(new THREE.BoxGeometry(0.4, 0.4, 0.4), basic('#40d0ff'), 12, (i, d) => { const a = (i / 12) * TAU; d.position.set(Math.cos(a) * 3.2, Math.sin(a) * 3.2, 0.55); }, { parent: tip });
      k.on((dt, t) => { tip.rotation.z += dt * 0.4; beacon.color.setRGB(Math.sin(t * 2.5) > 0.3 ? 1.8 : 0.2, 0.1, 0.12); });
    }
  },
};

// ── Kristal Orman: glowing crystal forest ──
BUILDERS.orman = {
  R: 26, seed: 606,
  // colour grade read by core/render.js every frame (haze only where the AO pass runs: high/ultra)
  grade: { exposure: 1.05, contrast: 1.12, saturation: 1.15, vignette: 0.38, haze: { color: '#1e4a48', density: 0.007, start: 26 } },
  build(k) {
    const R = k.R, GR = R + 14;
    makeSky(k, { top: '#030714', horizon: '#103848', bottom: '#06141a', exp: 0.5, stars: 0.05, neb: 0.4, nebA: '#0c4a4a', nebB: '#3a0f5a',
      sunDir: [0.3, 0.5, -0.8], sunColor: '#b0e0ff', sunSize: 0.0012, sunGlow: 0.2 });
    k.scene.fog = new THREE.FogExp2('#0c2832', 0.018);
    makeLights(k, { hemi: ['#6fffe0', '#1a0830', 0.75], key: ['#a8d0ff', 1.2, [0.3, 1, -0.5]], rim: ['#d070ff', 1.1, [-0.6, 0.35, 0.7]],
      fill: ['#30ffc0', 0.4, [0.7, 0.2, 0.6]], env: 0.4 });
    makeGround(k, {
      GR, color: '#16302c', rough: 0.95,
      base: (D) => {
        fillBase(D, '#1a302c');
        blotches(D, 80, ['#0f201e', '#22423a', '#2a3a22', '#1d2a38'], 1.2, 6, 0.55);
        speckle(D, D.S * 12, ['#0c1816', '#2c4a40', '#3a5a3a'], 1, 3, 0.08, 0.3);
        blotches(D, 20, ['#3a2a10'], 2, 5, 0.25); // dirt
        circleLine(D, R * 0.35, 0.8, 'rgba(10,18,16,0.5)');
        // fallen leaves / crystal grit
        speckle(D, 1600, ['#3a6a50', '#2a4a5a', '#4a3a6a', '#0a1412'], 2, 6, 0.15, 0.4);
      },
      wet: (D) => blotches(D, 18, ['#000000'], 1, 4, 0.6),
      bump: 1.1, bumpStrength: 3.5,
      pulse: { scale: 0.15, speed: 0.35, min: 0.45, amp: 1.2 },
      glow: (D) => {
        glowOn(D, '#2affd0', 14);
        cracks(D, 14, 'rgba(42,255,208,0.7)', 0.07, 8, 3, 14);
        glowOn(D, '#c060ff', 12);
        cracks(D, 9, 'rgba(192,96,255,0.7)', 0.06, 7, 3, 12);
        glowOff(D);
        glowOn(D, '#2affd0', 10); circleLine(D, R * 0.18, 0.08, 'rgba(42,255,208,0.5)'); glowOff(D);
      },
    });
    makeEdge(k, '#40ffd8');
    const outer = new THREE.RingGeometry(GR - 0.1, 220, 64, 1); outer.rotateX(-Math.PI / 2);
    k.mesh(outer, std('#0f1e1c', { rough: 1 }), { pos: [0, -0.02, 0] });
    // crystal trees
    const treeN = k.q(14, 24, 36);
    const trees = Array.from({ length: treeN }, (_, i) => {
      const a = (i / treeN) * TAU + k.r(-0.12, 0.12), r = R + 3 + (i % 3) * 5 + k.r(0, 4);
      const [x, z] = ringXZ(r, a);
      return { x, z, h: k.r(6, 12) * (1 + (r - R) * 0.03), lean: k.r(-0.12, 0.12), rot: k.rnd() * TAU };
    });
    const bark = std('#2a2238', { rough: 0.8, flat: true });
    k.inst(new THREE.CylinderGeometry(0.22, 0.6, 1, 6).translate(0, 0.5, 0), bark, treeN, (i, d) => {
      const T = trees[i]; d.position.set(T.x, 0, T.z); d.rotation.set(T.lean, T.rot, 0); d.scale.set(1, T.h, 1);
    }, { cast: true });
    k.inst(new THREE.CylinderGeometry(0.08, 0.2, 1, 5).translate(0, 0.5, 0), bark, treeN * 2, (i, d) => {
      const T = trees[i >> 1], s = i & 1 ? 1 : -1;
      d.position.set(T.x, T.h * (0.5 + 0.15 * (i & 1)), T.z); d.rotation.set(0, T.rot + s * 1.2, s * 0.9); d.scale.set(1, T.h * 0.4, 1);
    }, { cast: true });
    const crystalMat = glowInstMat({ ei: 1.0, transparent: true, opacity: 0.92 });
    const pal = ['#40ffd8', '#7a6aff', '#ff6ad8', '#6ad0ff'];
    const perTree = k.q(4, 6, 8);
    k.inst(new THREE.OctahedronGeometry(1, 0), crystalMat, treeN * perTree, (i, d) => {
      const T = trees[Math.floor(i / perTree)], j = i % perTree;
      const top = j < perTree / 2, a = T.rot + j * 2.4, rr = top ? k.r(0.2, 1.2) : k.r(1.2, 2.4);
      d.position.set(T.x + Math.cos(a) * rr, T.h * (top ? k.r(0.9, 1.05) : k.r(0.65, 0.85)), T.z + Math.sin(a) * rr);
      d.rotation.set(k.r(-0.6, 0.6), k.rnd() * 3, k.r(-0.6, 0.6));
      const s = k.r(0.35, 0.9) * (top ? 1.3 : 1);
      d.scale.set(s * 0.55, s * k.r(1.4, 2.4), s * 0.55);
      return pal[Math.floor(i / perTree) % pal.length];
    });
    // ground crystal clusters at the edge
    k.inst(new THREE.OctahedronGeometry(1, 0), crystalMat, k.q(24, 45, 70), (i, d) => {
      const a = k.rnd() * TAU, [x, z] = ringXZ(R + k.r(0.8, 6), a), s = k.r(0.25, 0.9);
      d.position.set(x, s * 0.6, z); d.rotation.set(k.r(-0.5, 0.5), k.rnd() * 3, k.r(-0.5, 0.5)); d.scale.set(s * 0.5, s * 1.8, s * 0.5);
      return k.pick(pal);
    }, { cast: true });
    // glowing mushrooms
    const mN = k.q(16, 32, 50);
    const shrooms = Array.from({ length: mN }, () => { const a = k.rnd() * TAU, [x, z] = ringXZ(R + k.r(0.6, 10), a); return { x, z, s: k.r(0.3, 1.0) }; });
    k.inst(new THREE.CylinderGeometry(0.08, 0.12, 1, 6).translate(0, 0.5, 0), std('#cfd8e0', { rough: 0.7 }), mN, (i, d) => { const M = shrooms[i]; d.position.set(M.x, 0, M.z); d.scale.set(M.s, M.s * 0.9, M.s); });
    k.inst(new THREE.SphereGeometry(0.4, 10, 6, 0, TAU, 0, Math.PI / 2), glowInstMat({ ei: 1.2, flat: false }), mN, (i, d) => {
      const M = shrooms[i]; d.position.set(M.x, M.s * 0.88, M.z); d.scale.set(M.s, M.s * 0.7, M.s); return i % 2 ? '#ff7ae0' : '#4affd0';
    });
    // light shafts
    const shaftMat = basic('#9affea', { additive: true, opacity: 0.05, side: THREE.DoubleSide });
    const shaftGeo = new THREE.CylinderGeometry(1.6, 3.5, 40, 12, 1, true).translate(0, 20, 0);
    for (let i = 0; i < k.q(0, 3, 5); i++) {
      const a = (i / 5) * TAU + 0.7, [x, z] = ringXZ(R + 4, a);
      k.mesh(shaftGeo, shaftMat, { pos: [x, 0, z], rot: [0.15, 0, -0.12] });
    }
    if (k.quality === 'high') {
      // canopy: drooping crystal-leaf clusters on every tree, swaying in the wind, with a teal/violet rim glow
      const leafMat = addSway(k, std('#ffffff', { rough: 0.55, metal: 0.05, flat: true, emissive: '#0a3a34', ei: 0.6 }), { amp: 0.05, freq: 0.9, yOff: 1.0, rim: '0.25, 1.0, 0.85', rimI: 0.7 });
      const leafPal = ['#1c5a52', '#2a3a6a', '#3a2a5a', '#1a4a5a'];
      const perC = 4;
      k.inst(new THREE.IcosahedronGeometry(1, 1), leafMat, treeN * perC, (i, d) => {
        const T = trees[Math.floor(i / perC)], j = i % perC, a = T.rot + j * 1.7 + 0.4, rr = j === 0 ? 0.2 : k.r(1.0, 2.0);
        d.position.set(T.x + Math.cos(a) * rr, T.h * (j === 0 ? 1.02 : k.r(0.72, 0.92)), T.z + Math.sin(a) * rr);
        const s = (j === 0 ? 2.2 : k.r(1.3, 1.9)) * (T.h / 9);
        d.scale.set(s, s * k.r(0.45, 0.65), s); d.rotation.set(k.r(-0.3, 0.3), k.rnd() * 3, k.r(-0.3, 0.3));
        return k.pick(leafPal);
      }, { cast: true });
      // hanging glow vines under the canopy
      const vineMat = addSway(k, glowInstMat({ ei: 1.3, flat: false }), { amp: 0.12, freq: 1.4, yOff: 0.0 });
      const vineN = treeN * 3;
      k.inst(new THREE.CylinderGeometry(0.025, 0.05, 1, 4, 1, true).translate(0, -0.5, 0).scale(1, 1, 1), vineMat, vineN, (i, d) => {
        const T = trees[Math.floor(i / 3)], a = T.rot + i * 2.1, rr = k.r(0.8, 2.2);
        d.position.set(T.x + Math.cos(a) * rr, T.h * k.r(0.7, 0.85), T.z + Math.sin(a) * rr); d.scale.set(1, k.r(1.5, 4), 1);
        return i % 2 ? '#3affd0' : '#c070ff';
      });
      // gnarled roots around each trunk
      k.inst(new THREE.CylinderGeometry(0.06, 0.22, 1, 5).translate(0, 0.5, 0), bark, treeN * 4, (i, d) => {
        const T = trees[i >> 2], a = T.rot + (i & 3) * 1.57 + 0.3;
        d.position.set(T.x, 0.08, T.z); d.rotation.set(0, a, 1.25); d.scale.set(1, k.r(1.2, 2.2), 1);
      }, { cast: true, receive: true });
      // ground cover: glowing-tipped grass/fern tufts outside the play area, swaying
      const tuftMat = addSway(k, std('#ffffff', { rough: 0.8, flat: true, emissive: '#06201c', ei: 1 }), { amp: 0.18, freq: 1.8, rim: '0.2, 0.9, 0.7', rimI: 0.5 });
      const tuftN = 360;
      k.inst(new THREE.ConeGeometry(0.06, 1, 3, 1).translate(0, 0.5, 0), tuftMat, tuftN, (i, d) => {
        const a = k.rnd() * TAU, [x, z] = ringXZ(R + 0.4 + Math.pow(k.rnd(), 1.6) * (GR - R + 6), a);
        d.position.set(x, 0, z); d.rotation.set(k.r(-0.4, 0.4), k.rnd() * 3, k.r(-0.4, 0.4)); d.scale.set(1, k.r(0.3, 0.9), 1);
        return _c.setHSL(0.45 + k.r(-0.05, 0.08), 0.5, k.r(0.18, 0.35));
      });
      // far tree line: dark crystal-spruce silhouettes fading into the fog (depth layers)
      k.inst(new THREE.ConeGeometry(1, 1, 6, 1).translate(0, 0.5, 0), std('#0c1a20', { rough: 0.9, flat: true, emissive: '#06221e', ei: 0.4 }), 140, (i, d) => {
        const a = k.rnd() * TAU, r = k.r(GR + 4, 95), [x, z] = ringXZ(r, a), h = k.r(14, 30) * (0.8 + r / 120);
        d.position.set(x, -0.5, z); d.rotation.y = k.rnd() * 3; d.scale.set(h * k.r(0.18, 0.28), h, h * k.r(0.18, 0.28));
      });
      mistLayer(k, { inner: R - 6, outer: GR + 40, y: 0.35, color: '#3a8a80', opacity: 0.32, scale: 0.06 });
    }
    const wisp = new THREE.PointLight('#3affd0', 25, 30, 1.8); k.scene.add(wisp);
    particles(k, { count: k.q(120, 260, 450), half: [R + 10, 5, R + 10], vel: [0.1, 0.35, 0.05], sway: 1.2, size: 0.07, color: '#4affd0', color2: '#d080ff', opacity: 0.9 });
    k.on((dt, t) => {
      crystalMat.emissiveIntensity = 0.85 + 0.25 * Math.sin(t * 1.3);
      shaftMat.opacity = 0.04 + 0.02 * Math.sin(t * 0.5);
      wisp.position.set(Math.sin(t * 0.21) * R * 0.6, 3 + Math.sin(t * 0.9), Math.cos(t * 0.17) * R * 0.6);
    });
  },
};

// ── Zaman Tapınağı: time temple with floating gears ──
BUILDERS.zaman = {
  R: 25, seed: 707,
  // colour grade read by core/render.js every frame (haze only where the AO pass runs: high/ultra)
  grade: { exposure: 0.92, contrast: 1.17, saturation: 1.1, vignette: 0.35, haze: { color: '#b0604a', density: 0.005, start: 32 } },
  build(k) {
    const R = k.R, GR = R + 6;
    const sun = [-0.5, 0.12, -0.85];
    makeSky(k, { top: '#160d33', horizon: '#ff9a4a', bottom: '#5a2a20', exp: 0.42, stars: 0.03, neb: 0.18, nebA: '#4a1a60', nebB: '#a04a2a',
      sunDir: sun, sunColor: '#ffd08a', sunSize: 0.004, sunGlow: 0.65 });
    k.scene.fog = new THREE.Fog('#a8604e', 50, 270);
    makeLights(k, { hemi: ['#ffcf98', '#3a2034', 0.5], key: ['#ffbe6e', 2.2, [-0.5, 0.5, -0.7]], rim: ['#8a6aff', 1.0, [0.6, 0.4, 0.6]],
      fill: ['#ff6a9a', 0.45, [0.6, 0.2, -0.3]], env: 0.4 });
    makeGround(k, {
      GR, color: '#8a7050', rough: 0.8,
      base: (D) => {
        fillBase(D, '#8e7352');
        speckle(D, D.S * 10, ['#6a5236', '#b0936a', '#7e6444'], 1, 4, 0.06, 0.3);
        blotches(D, 26, ['#5a4228', '#a8885e', '#6e5a48'], 2, 6, 0.28); // sun-bleached / soot tone variation
        const { g } = D;
        // concentric flagstone rings with radial joints
        g.strokeStyle = 'rgba(60,44,28,0.75)';
        for (let r = 2.5, ring = 0; r < GR; r += 2.6, ring++) {
          circleLine(D, r, 0.08, 'rgba(60,44,28,0.75)');
          const n = Math.max(6, Math.round((TAU * r) / 2.6)), off = ring * 0.37;
          radialTicks(D, n, r, Math.min(r + 2.6, GR), 0.07, 'rgba(60,44,28,0.75)', off);
        }
        blotches(D, 30, ['#6a5034', '#d0b488'], 1, 4, 0.3);
        // clock dial: big numeral-ticks and inlay ring
        circleLine(D, R * 0.86, 0.6, '#3a2a1a');
        radialTicks(D, 12, R * 0.74, R * 0.84, 0.5, '#4a3622');
        radialTicks(D, 60, R * 0.8, R * 0.84, 0.12, '#4a3622');
        circleLine(D, R * 0.35, 0.35, '#3a2a1a');
        cracks(D, 16, 'rgba(50,36,22,0.6)', 0.05, 5, 2);
      },
      bump: 1.1, bumpStrength: 3.5,
      pulse: { scale: 0.08, speed: 0.5, min: 0.6, amp: 0.8 },
      glow: (D) => {
        glowOn(D, '#ffc040', 14);
        circleLine(D, R * 0.88, 0.1, '#ffc040');
        circleLine(D, R * 0.72, 0.06, 'rgba(255,192,64,0.7)');
        radialTicks(D, 12, R * 0.75, R * 0.83, 0.16, '#ffd070');
        circleLine(D, R * 0.35, 0.08, '#ffc040');
        starPoly(D, 12, R * 0.33, R * 0.2, 0.06, 'rgba(255,192,64,0.6)');
        glyphRing(D, R * 0.55, 24, 0.9, 'rgba(255,200,90,0.55)', 0.06);
        glowOff(D);
      },
      ei: 0.9,
    });
    makeEdge(k, '#ffc850');
    const stone = std('#b39670', { rough: 0.85, flat: false });
    const darkStone = std('#7a6248', { rough: 0.9 });
    k.mesh(new THREE.CylinderGeometry(GR, GR + 0.8, 1, 64, 1, true), darkStone, { pos: [0, -0.5, 0] });
    k.mesh(new THREE.CylinderGeometry(GR + 0.8, GR + 3, 1.5, 64, 1, true), darkStone, { pos: [0, -1.75, 0] });
    const outer = new THREE.RingGeometry(GR + 2.9, 280, 64, 1); outer.rotateX(-Math.PI / 2);
    k.mesh(outer, std('#7a5a3c', { rough: 1 }), { pos: [0, -2.5, 0] });
    // columns
    const cN = k.q(10, 14, 18), cr = R + 3.2;
    const cols = Array.from({ length: cN }, (_, i) => ({ a: (i / cN) * TAU, h: k.rnd() < 0.3 ? k.r(3, 6) : 10, tilt: k.rnd() < 0.2 ? k.r(-0.12, 0.12) : 0 }));
    k.inst(new THREE.CylinderGeometry(0.75, 0.85, 1, k.q(10, 14, 16)).translate(0, 0.5, 0), stone, cN, (i, d) => {
      const C = cols[i], [x, z] = ringXZ(cr, C.a); d.position.set(x, 0.6, z); d.rotation.set(C.tilt, 0, C.tilt * 0.5); d.scale.set(1, C.h, 1);
    }, { cast: true, receive: true });
    k.inst(new THREE.BoxGeometry(2.1, 0.6, 2.1), stone, cN * 2, (i, d) => {
      const C = cols[i >> 1], [x, z] = ringXZ(cr, C.a), top = i & 1;
      if (top && C.h < 10) { d.position.set(x + 1.6, 0.3, z + 0.8); d.rotation.set(0.3, C.a, 0.4); d.scale.setScalar(0.8); return; } // fallen capital
      d.position.set(x, top ? 0.6 + C.h + 0.3 : 0.3, z); d.rotation.y = C.a;
    }, { cast: true });
    // lintels between intact neighbours
    k.inst(new THREE.BoxGeometry(1, 0.7, 1.4), stone, cN, (i, d) => {
      const A = cols[i], B = cols[(i + 1) % cN];
      if (A.h < 10 || B.h < 10 || A.tilt || B.tilt) { d.scale.setScalar(0.0001); return; }
      const am = (A.a + (i + 1 === cN ? B.a + TAU : B.a)) / 2, [x, z] = ringXZ(cr, am);
      d.position.set(x, 11.6, z); d.rotation.y = am + Math.PI / 2; d.scale.set((TAU * cr) / cN + 0.8, 1, 1);
    }, { cast: true });
    // floating gears
    const gold = std('#d8a840', { rough: 0.3, metal: 0.95, emissive: '#3a2000', ei: 0.6 });
    const bronze = std('#9a6a3a', { rough: 0.4, metal: 0.9 });
    const gA = gearGeometry(14, 3.2, 2.7, 0.5, 0.6, 5), gB = gearGeometry(22, 5.5, 4.9, 0.6, 1.0, 6), gC = gearGeometry(9, 1.8, 1.45, 0.35, 0.35, 0);
    const gears = [];
    const gN = k.q(5, 8, 12);
    for (let i = 0; i < gN; i++) {
      const geo = [gA, gB, gC][i % 3], a = (i / gN) * TAU + 0.2, [x, z] = ringXZ(R + k.r(5, 15), a);
      const m = k.mesh(geo, i % 2 ? gold : bronze, { pos: [x, k.r(5, 16), z] });
      m.rotation.set(k.r(-0.5, 0.5), a + k.r(-0.6, 0.6), 0);
      m.userData = { sp: (i % 2 ? 1 : -1) * k.r(0.15, 0.5) * (i % 3 === 1 ? 0.5 : 1), y: m.position.y, ph: k.rnd() * 6 };
      gears.push(m);
    }
    // giant sky clock (beyond the columns)
    const clock = new THREE.Group(); clock.position.set(0, 52, -120); k.scene.add(clock);
    const clockGlow = basic('#ffc850');
    k.mesh(new THREE.TorusGeometry(28, 0.9, 8, 96), gold, { parent: clock });
    k.mesh(new THREE.TorusGeometry(24.5, 0.25, 4, 96), clockGlow, { parent: clock });
    k.mesh(new THREE.CircleGeometry(24.4, 64), basic('#2a1838', { opacity: 0.35, side: THREE.DoubleSide }), { parent: clock, pos: [0, 0, -0.3] });
    k.inst(new THREE.BoxGeometry(1, 3.6, 0.4), clockGlow, 12, (i, d) => { const a = (i / 12) * TAU; d.position.set(Math.sin(a) * 21.5, Math.cos(a) * 21.5, 0); d.rotation.z = -a; d.scale.x = i % 3 ? 0.6 : 1.4; }, { parent: clock });
    const handH = new THREE.Group(), handM = new THREE.Group(); clock.add(handH, handM);
    k.mesh(new THREE.BoxGeometry(1.4, 13, 0.4).translate(0, 6, 0), gold, { parent: handH, pos: [0, 0, 0.4] });
    k.mesh(new THREE.BoxGeometry(0.8, 19, 0.4).translate(0, 9, 0), gold, { parent: handM, pos: [0, 0, 0.7] });
    const g2 = k.mesh(gB, bronze, { parent: clock, pos: [-30, -20, -2], scale: 2.2 });
    // floating stone fragments (bobbing)
    const fN = k.q(8, 16, 24);
    const frags = Array.from({ length: fN }, () => { const a = k.rnd() * TAU, [x, z] = ringXZ(R + k.r(4, 22), a); return { x, z, y: k.r(2, 14), s: k.r(0.4, 1.6), ph: k.rnd() * 6, rx: k.rnd(), ry: k.rnd() }; });
    const fragMesh = k.inst(new THREE.DodecahedronGeometry(1, 0), stone, fN, () => null, { dynamic: true });
    particles(k, { count: k.q(100, 220, 380), half: [R + 6, 7, R + 6], vel: [0.05, 0.3, 0.05], sway: 1.0, size: 0.06, color: '#ffd070', color2: '#fff0c0', opacity: 0.85 });
    if (k.quality === 'high') {
      // ruined arches on the outer terrace: extruded round arches, some broken, silhouetted against the sunset
      const sh = new THREE.Shape(); sh.moveTo(-3, 0); sh.lineTo(-3, 6); sh.absarc(0, 6, 3, Math.PI, 0, true); sh.lineTo(3, 0); sh.lineTo(2, 0); sh.lineTo(2, 6); sh.absarc(0, 6, 2, 0, Math.PI, false); sh.lineTo(-2, 0); sh.closePath();
      const archG = new THREE.ExtrudeGeometry(sh, { depth: 1.2, bevelEnabled: false, curveSegments: 8 }); archG.translate(0, 0, -0.6);
      const archN = 9;
      k.inst(archG, stone, archN, (i, d) => {
        const a = (i / archN) * TAU + 0.35, [x, z] = ringXZ(k.r(44, 58), a);
        d.position.set(x, -2.5, z); d.rotation.set(0, a + Math.PI / 2, i % 3 === 0 ? k.r(-0.25, 0.25) : 0); d.scale.setScalar(k.r(1.3, 2.1));
      }, { cast: true });
      // obelisk with golden time-rings rotating around it
      const ob = new THREE.Group(); { const [x, z] = ringXZ(R + 12, Math.PI * 0.15); ob.position.set(x, -2.5, z); } k.scene.add(ob);
      k.mesh(new THREE.CylinderGeometry(0.9, 1.6, 22, 4).translate(0, 11, 0), darkStone, { parent: ob, cast: true });
      k.mesh(new THREE.ConeGeometry(0.95, 2.4, 4).translate(0, 23.2, 0), gold, { parent: ob, cast: true });
      const obRings = [];
      for (let i = 0; i < 3; i++) { const r = k.mesh(new THREE.TorusGeometry(2.6 + i * 0.9, 0.12, 6, 48), i === 1 ? gold : bronze, { parent: ob, pos: [0, 12 + i * 3.5, 0], rot: [Math.PI / 2 + 0.3 * (i - 1), 0, 0] }); obRings.push(r); }
      // god rays from the low sun through the dust
      const rayMat = basic('#ffcf8a', { additive: true, opacity: 0.06, side: THREE.DoubleSide });
      const rayG = new THREE.CylinderGeometry(2.5, 6, 70, 12, 1, true).translate(0, -35, 0);
      const rays = [];
      for (let i = 0; i < 4; i++) {
        const [x, z] = ringXZ(R + 6 + i * 5, Math.PI + (i - 1.5) * 0.45);
        const m = k.mesh(rayG, rayMat, { pos: [x, 48, z] }); m.lookAt(x + sun[0] * 50, 48 + sun[1] * 50, z + sun[2] * 50); m.rotateX(Math.PI / 2); rays.push(m);
      }
      // drifting sand haze on the lower terrace
      mistLayer(k, { inner: GR + 2, outer: 200, y: -2.2, color: '#ffb070', opacity: 0.28, scale: 0.03 });
      k.on((dt, t) => { obRings.forEach((r, i) => { r.rotation.z += dt * (0.3 + i * 0.15) * (i % 2 ? -1 : 1); }); rayMat.opacity = 0.05 + 0.02 * Math.sin(t * 0.4); });
    }
    k.on((dt, t) => {
      for (const g of gears) { g.rotation.z += g.userData.sp * dt; g.position.y = g.userData.y + Math.sin(t * 0.6 + g.userData.ph) * 0.6; }
      handM.rotation.z = -t * 0.35; handH.rotation.z = -t * 0.03; g2.rotation.z = t * 0.1;
      clockGlow.color.setRGB(1.0 + 0.25 * Math.sin(t * 1.5), 0.78, 0.31);
      for (let i = 0; i < fN; i++) {
        const F = frags[i];
        _d.position.set(F.x, F.y + Math.sin(t * 0.8 + F.ph) * 0.5, F.z); _d.rotation.set(F.rx + t * 0.1, F.ry + t * 0.15, 0); _d.scale.setScalar(F.s); _d.updateMatrix();
        fragMesh.setMatrixAt(i, _d.matrix);
      }
      fragMesh.instanceMatrix.needsUpdate = true;
    });
  },
};

// ── Hiçlik Kıyısı: floating rock in the cosmic void ──
BUILDERS.hiclik = {
  R: 24, seed: 808,
  // colour grade read by core/render.js every frame (haze only where the AO pass runs: high/ultra)
  grade: { exposure: 1.0, contrast: 1.14, saturation: 1.12, vignette: 0.4 },
  build(k) {
    const R = k.R, GR = R + 2.2;
    const bhDir = new THREE.Vector3(0.35, 0.32, -1).normalize();
    makeSky(k, { top: '#05010d', horizon: '#1c0634', bottom: '#000000', exp: 0.5, stars: 0.11, starScale: 200, neb: 0.95, nebA: '#6a12a0', nebB: '#1030a0',
      sunDir: bhDir.toArray(), sunColor: '#c080ff', sunSize: 0.0, sunGlow: 0.35 });
    k.scene.fog = new THREE.FogExp2('#0a0318', 0.008);
    makeLights(k, { hemi: ['#a070ff', '#05020a', 0.65], key: ['#d6b8ff', 1.3, [0.3, 1, -0.4]], rim: ['#ff40c0', 1.1, [-0.5, 0.2, 0.8]],
      fill: ['#4080ff', 0.5, [0.6, 0.1, 0.6]], env: 0.35 });
    makeGround(k, {
      GR, color: '#1a1424', rough: 0.35, metal: 0.4,
      base: (D) => {
        fillBase(D, '#1c1626');
        blotches(D, 50, ['#0e0a14', '#2a2238', '#201a36'], 1, 6, 0.55);
        speckle(D, D.S * 10, ['#100c18', '#30283e', '#3a2a50'], 1, 3, 0.08, 0.3);
        cracks(D, 22, 'rgba(8,4,12,0.8)', 0.12, 6, 2);
      },
      wet: (D) => blotches(D, 30, ['#000000'], 1, 5, 0.7),
      bump: 1.2, bumpStrength: 4,
      pulse: { scale: 0.12, speed: 0.3, min: 0.5, amp: 1.1 },
      glow: (D) => {
        glowOn(D, '#b040ff', 16);
        circleLine(D, R * 0.9, 0.1, '#b040ff');
        circleLine(D, R * 0.82, 0.05, 'rgba(176,64,255,0.7)');
        glyphRing(D, R * 0.86, 36, 1.0, 'rgba(210,140,255,0.85)', 0.07);
        starPoly(D, 7, R * 0.5, R * 0.22, 0.08, 'rgba(176,64,255,0.75)', 0.2);
        circleLine(D, R * 0.5, 0.08, '#b040ff');
        glowOn(D, '#40a0ff', 12);
        circleLine(D, R * 0.2, 0.12, '#40a0ff');
        cracks(D, 8, 'rgba(120,80,255,0.6)', 0.05, 5, 2);
        glowOff(D);
      },
    });
    makeEdge(k, '#c060ff', { height: 3 });
    // underside rock cone + jagged rim
    const rock = std('#2a2232', { rough: 0.9, flat: true });
    const under = new THREE.ConeGeometry(GR, 34, k.q(10, 14, 18), 3, true); under.rotateX(Math.PI); under.translate(0, -17, 0);
    { const p = under.attributes.position; const rr = mulberry(9); for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < -1) { p.setX(i, p.getX(i) * (0.8 + rr() * 0.4)); p.setZ(i, p.getZ(i) * (0.8 + rr() * 0.4)); } } under.computeVertexNormals(); }
    k.mesh(under, rock, { pos: [0, -0.05, 0] });
    k.inst(new THREE.DodecahedronGeometry(1, 0), rock, k.q(18, 30, 44), (i, d) => {
      const n = k.q(18, 30, 44), a = (i / n) * TAU, [x, z] = ringXZ(GR - 0.3, a), s = k.r(0.6, 1.6);
      d.position.set(x, -s * 0.4, z); d.rotation.set(k.rnd() * 3, k.rnd() * 3, k.rnd() * 3); d.scale.set(s, s * 1.2, s);
    }, { cast: true });
    // floating rocks (bobbing, dynamic)
    const fN = k.q(20, 40, 64);
    const rocks = Array.from({ length: fN }, (_, i) => {
      const a = k.rnd() * TAU, r = R + k.r(6, 70), [x, z] = ringXZ(r, a);
      return { x, z, y: k.r(-25, 22), s: k.r(0.5, 2.5) * (1 + (r - R) / 30), ph: k.rnd() * 6, sp: k.r(0.05, 0.25), rx: k.rnd() * 3, ry: k.rnd() * 3 };
    });
    const rockMesh = k.inst(new THREE.DodecahedronGeometry(1, 0), rock, fN, () => null, { dynamic: true });
    const crystalMat = glowInstMat({ ei: 1.1 });
    const shardN = k.q(10, 20, 32);
    const shards = k.inst(new THREE.OctahedronGeometry(1, 0), crystalMat, shardN, (i) => (i % 2 ? '#c060ff' : '#40a0ff'), { dynamic: true });
    // rune rings standing around the platform (outside the play area)
    const runeMat = basic('#c070ff', { additive: true, opacity: 0.6 });
    const runes = [];
    for (let i = 0; i < k.q(2, 3, 3); i++) {
      const m = k.mesh(new THREE.TorusGeometry(R + 4 + i * 2.5, 0.08 + i * 0.03, 4, 128), runeMat, { pos: [0, 1 + i * 1.5, 0], rot: [Math.PI / 2 + 0.12 * (i - 1), 0, 0.1 * i] });
      m.userData.sp = (i % 2 ? -1 : 1) * (0.1 + i * 0.05);
      runes.push(m);
    }
    // black hole (sky layer)
    const bhMat = shaderMat(k, {
      transparent: true, depthWrite: false, uniforms: {},
      vertex: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition; ${GLSL_SKYDEPTH} }`,
      fragment: /* glsl */`uniform float uTime; varying vec2 vUv;
        ${GLSL_NOISE}
        void main(){
          vec2 p = (vUv - 0.5) * 2.0; p.y *= 2.2; float r = length(p);
          float a = atan(p.y, p.x) + uTime * 0.12 + 1.2 / max(r, 0.05);
          float n = fbm3(vec3(cos(a) * 2.0, sin(a) * 2.0, r * 6.0 - uTime * 0.1));
          float disk = smoothstep(0.18, 0.3, r) * smoothstep(1.0, 0.35, r) * (0.35 + 0.9 * n);
          vec3 c = mix(vec3(1.0, 0.75, 0.45), vec3(0.6, 0.15, 0.9), smoothstep(0.25, 0.8, r)) * disk * 1.6;
          float photon = smoothstep(0.03, 0.0, abs(r - 0.2)) * 1.8;
          c += vec3(1.0, 0.9, 0.8) * photon;
          float hole = 1.0 - smoothstep(0.17, 0.19, r);
          float alpha = clamp(max(hole, disk + photon), 0.0, 1.0);
          gl_FragColor = vec4(c * (1.0 - hole), alpha);
          #include <colorspace_fragment>
        }`,
    });
    const bh = k.mesh(new THREE.PlaneGeometry(150, 150), bhMat, { noCull: true, order: -850 });
    bh.position.copy(bhDir).multiplyScalar(320);
    bh.lookAt(0, 0, 0);
    bh.rotateZ(0.35);
    // light pillars from the abyss
    const pilMat = basic('#8040ff', { additive: true, opacity: 0.12, side: THREE.DoubleSide });
    const pilGeo = new THREE.CylinderGeometry(0.8, 1.6, 120, 10, 1, true);
    for (let i = 0; i < k.q(2, 4, 6); i++) { const a = (i / 6) * TAU + 0.4, [x, z] = ringXZ(k.r(45, 90), a); k.mesh(pilGeo, pilMat, { pos: [x, -30, z] }); }
    particles(k, { count: k.q(120, 260, 420), half: [R + 12, 10, R + 12], vel: [0.15, 0.4, -0.1], sway: 1.5, size: 0.07, color: '#c080ff', color2: '#60b0ff', opacity: 0.85, y0: -6 });
    if (k.quality === 'high') {
      // obsidian crystal spires growing from the rim (rim-lit), each with a glowing core
      const spMat = rimGlow(k, std('#1a1028', { rough: 0.15, metal: 0.5, flat: true, emissive: '#2a0a50', ei: 0.6 }), { color: '0.75, 0.35, 1.0', i: 1.3, pow: 2.2, core: 0.7 });
      const spN = 26;
      k.inst(new THREE.ConeGeometry(1, 1, 5).translate(0, 0.5, 0), spMat, spN, (i, d) => {
        const a = (i / spN) * TAU + k.r(-0.08, 0.08), [x, z] = ringXZ(GR + k.r(-0.4, 1.2), a);
        d.position.set(x, -0.6, z); d.rotation.set(k.r(-0.4, 0.4), k.rnd() * 3, k.r(-0.4, 0.4)); d.scale.set(k.r(0.4, 0.9), k.r(2.5, 7), k.r(0.4, 0.9));
      }, { cast: true });
      // void tendrils hanging from the underside, swaying
      const tenMat = addSway(k, std('#100818', { rough: 0.6, emissive: '#3a0a6a', ei: 0.5 }), { amp: 0.05, freq: 0.6, yOff: 34, rim: '0.6, 0.2, 1.0', rimI: 0.9 });
      k.inst(new THREE.ConeGeometry(0.6, 1, 6, 4).rotateX(Math.PI).translate(0, -0.5, 0), tenMat, 18, (i, d) => {
        const a = (i / 18) * TAU, [x, z] = ringXZ(GR * k.r(0.3, 0.85), a); d.position.set(x, -k.r(6, 16), z); d.scale.set(k.r(0.8, 1.8), k.r(14, 30), k.r(0.8, 1.8));
      });
      // layered nebula veils (one merged mesh in the sky layer)
      const veils = []; const nv = 6;
      for (let i = 0; i < nv; i++) {
        const g = new THREE.PlaneGeometry(260, 140); const a = (i / nv) * TAU + 0.3, [x, z] = ringXZ(330, a);
        const o = new THREE.Object3D(); o.position.set(x, k.r(-40, 80), z); o.lookAt(0, 0, 0); o.rotateZ(k.r(-0.6, 0.6)); o.updateMatrix();
        g.applyMatrix4(o.matrix); const sd = new Float32Array(g.attributes.position.count).fill(i * 1.37); g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1)); veils.push(g);
      }
      const vg = new THREE.BufferGeometry();
      { let tot = 0; veils.forEach((g) => (tot += g.attributes.position.count));
        for (const [nm, sz] of [['position', 3], ['uv', 2], ['aSeed', 1]]) { const arr = new Float32Array(tot * sz); let o = 0; veils.forEach((g) => { arr.set(g.attributes[nm].array, o); o += g.attributes[nm].array.length; }); vg.setAttribute(nm, new THREE.BufferAttribute(arr, sz)); }
        const idx = []; let base = 0; veils.forEach((g) => { for (const v of g.index.array) idx.push(v + base); base += g.attributes.position.count; }); vg.setIndex(idx); veils.forEach((g) => g.dispose()); }
      const veilMat = shaderMat(k, {
        uniforms: { uA: { value: col('#a030ff') }, uB: { value: col('#2050ff') } }, additive: true, side: THREE.DoubleSide,
        vertex: /* glsl */`attribute float aSeed; varying vec2 vUv; varying float vS; void main(){ vUv = uv; vS = aSeed; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition; ${GLSL_SKYDEPTH} }`,
        fragment: /* glsl */`uniform vec3 uA, uB; uniform float uTime; varying vec2 vUv; varying float vS;
          ${GLSL_NOISE}
          void main(){
            vec2 p = vUv - 0.5; float fall = smoothstep(0.5, 0.15, length(p * vec2(1.0, 1.6)));
            float n = fbm3(vec3(vUv * vec2(4.0, 2.4) + vS, uTime * 0.01 + vS));
            float m = smoothstep(0.4, 0.85, n) * fall;
            gl_FragColor = vec4(mix(uA, uB, fbm3(vec3(vUv * 3.0, vS + 5.0))) * m * 0.5, 1.0);
            #include <colorspace_fragment>
          }`,
      });
      k.mesh(vg, veilMat, { noCull: true, order: -880 });
      mistLayer(k, { inner: GR - 1, outer: 90, y: -1.5, color: '#9040ff', opacity: 0.3, scale: 0.04, additive: true });
    }
    k.on((dt, t) => {
      for (let i = 0; i < fN; i++) {
        const F = rocks[i];
        _d.position.set(F.x, F.y + Math.sin(t * F.sp * 4 + F.ph) * 1.2, F.z); _d.rotation.set(F.rx + t * F.sp, F.ry + t * F.sp * 0.7, 0); _d.scale.setScalar(F.s); _d.updateMatrix();
        rockMesh.setMatrixAt(i, _d.matrix);
        if (i < shardN) {
          _d.position.y += F.s * 1.3; _d.scale.set(F.s * 0.25, F.s * 0.7, F.s * 0.25); _d.rotation.set(0, t * 0.8 + i, 0); _d.updateMatrix();
          shards.setMatrixAt(i, _d.matrix);
        }
      }
      rockMesh.instanceMatrix.needsUpdate = true; shards.instanceMatrix.needsUpdate = true;
      for (const r of runes) r.rotation.z += r.userData.sp * dt;
      runeMat.opacity = 0.45 + 0.2 * Math.sin(t * 1.4);
      pilMat.opacity = 0.1 + 0.05 * Math.sin(t * 0.8);
    });
  },
};

// ── Sonsuz Kule Zirvesi: tower-top platform above the clouds ──
BUILDERS.kule = {
  R: 22, seed: 909,
  // colour grade read by core/render.js every frame (haze only where the AO pass runs: high/ultra)
  grade: { exposure: 0.9, contrast: 1.18, saturation: 1.1, vignette: 0.32, haze: { color: '#c8d2e6', density: 0.004, start: 40 } },
  build(k) {
    const R = k.R, GR = R + 2.2;
    const sun = [0.6, 0.25, -0.75];
    makeSky(k, { top: '#123276', horizon: '#f2b67e', bottom: '#8e9cb8', exp: 0.45, stars: 0.0, neb: 0.0,
      sunDir: sun, sunColor: '#fff0c8', sunSize: 0.003, sunGlow: 0.5 });
    k.scene.fog = new THREE.Fog('#c4cde0', 60, 320);
    // golden-hour key low in the sky (long shadows, warm/cool contrast) instead of a flat noon wash
    makeLights(k, { hemi: ['#b8cff5', '#5a4838', 0.55], key: ['#ffd8a0', 2.4, [0.6, 0.55, -0.55]], rim: ['#7aa8ff', 0.95, [-0.6, 0.35, 0.7]],
      fill: ['#ff9a70', 0.45, [-0.6, 0.2, -0.4]], env: 0.45 });
    makeGround(k, {
      GR, color: '#6e6a6c', rough: 0.85,
      base: (D) => {
        fillBase(D, '#3c3836'); // dark mortar
        const { g, S, rnd } = D;
        // irregular weathered flagstones: warm sandstone / cool slate mix, bevel light + shade per stone
        // ashlar courses: random course heights, random stone lengths, slight per-stone tilt of the joints
        for (let y = 0; y < S;) {
          const ch = D.m(1.1 + rnd() * 1.1);
          for (let x = -rnd() * D.m(2); x < S;) {
            const w = D.m(1.0 + rnd() * 1.8), warm = rnd() < 0.82, l = (warm ? 34 : 30) + rnd() * 14;
            g.fillStyle = warm ? `hsl(${26 + rnd() * 14},${12 + rnd() * 10}%,${l}%)` : `hsl(${220 + rnd() * 20},${3 + rnd() * 4}%,${l}%)`;
            const j = D.m(0.07);
            g.beginPath(); g.moveTo(x + j + rnd() * j, y + j); g.lineTo(x + w - j - rnd() * j, y + j + rnd() * j);
            g.lineTo(x + w - j, y + ch - j); g.lineTo(x + j, y + ch - j - rnd() * j); g.closePath(); g.fill();
            g.fillStyle = 'rgba(255,245,225,0.09)'; g.fillRect(x + j, y + j, w - 2 * j, D.m(0.1));
            g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(x + j, y + ch - j - D.m(0.12), w - 2 * j, D.m(0.12));
            if (rnd() < 0.2) { g.fillStyle = 'rgba(20,16,12,0.2)'; g.beginPath(); g.arc(x + rnd() * w, y + rnd() * ch, D.m(0.15 + rnd() * 0.35), 0, TAU); g.fill(); } // chips
            x += w;
          }
          y += ch;
        }
        speckle(D, S * 8, ['#2e2b2a', '#8a8580', '#5a5654'], 1, 3, 0.05, 0.22);
        blotches(D, 30, ['#3e4a30', '#4a5236', '#5a4a3a'], 1, 3.5, 0.32); // moss/weathering
        blotches(D, 10, ['#1a1816'], 0.6, 2, 0.25); // rain stains
        cracks(D, 18, 'rgba(18,14,12,0.65)', 0.05, 4, 2);
        // worn duel path: lighter polished ring where fighters circle
        circleLine(D, R * 0.62, 3.2, 'rgba(255,236,205,0.07)');
        circleLine(D, R + 1, 1.0, '#2a2826');
      },
      wet: (D) => { circleLine(D, R * 0.62, 2.4, 'rgba(0,0,0,0.55)'); blotches(D, 16, ['#000000'], 0.6, 2, 0.6); },
      bump: 1.2, bumpStrength: 4,
      pulse: { scale: 0.1, speed: 0.4, min: 0.6, amp: 0.8 },
      glow: (D) => {
        glowOn(D, '#6ad8ff', 14);
        circleLine(D, R * 0.95, 0.1, '#6ad8ff');
        glyphRing(D, R * 0.9, 30, 0.8, 'rgba(106,216,255,0.8)', 0.06);
        glowOn(D, '#ffd070', 12);
        starPoly(D, 8, R * 0.28, R * 0.14, 0.08, 'rgba(255,208,112,0.8)', Math.PI / 8);
        circleLine(D, R * 0.28, 0.08, '#ffd070');
        circleLine(D, R * 0.6, 0.05, 'rgba(255,208,112,0.5)', [0.8, 0.8]);
        glowOff(D);
      },
      ei: 0.9,
    });
    makeEdge(k, '#6ad8ff');
    const stone = std('#6e6670', { rough: 0.85 });
    const darkStone = std('#45404a', { rough: 0.9 });
    k.mesh(new THREE.CylinderGeometry(GR, GR - 0.6, 2.5, 64, 1, true), stone, { pos: [0, -1.25, 0], receive: true });
    // crenellations
    const crN = k.q(20, 28, 36);
    k.inst(new THREE.BoxGeometry(1.2, 1.1, 0.7).translate(0, 0.55, 0), stone, crN, (i, d) => {
      const a = (i / crN) * TAU, [x, z] = ringXZ(GR - 0.4, a); d.position.set(x, 0, z); d.rotation.y = a;
    }, { cast: true, receive: true });
    // tower body below (tapering stack) with lit windows
    const tiers = k.q(4, 6, 8);
    let y = -2.5, r = GR - 0.6;
    for (let i = 0; i < tiers; i++) {
      const h = 18 + i * 4, r2 = Math.max(9, r * 0.9);
      k.mesh(new THREE.CylinderGeometry(r, r2, h, 32, 1, true), i % 2 ? stone : darkStone, { pos: [0, y - h / 2, 0] });
      k.mesh(new THREE.TorusGeometry(r + 0.2, 0.5, 6, 48), darkStone, { pos: [0, y - 0.3, 0], rot: [Math.PI / 2, 0, 0] });
      y -= h; r = r2;
    }
    const winN = k.q(24, 48, 80);
    k.inst(new THREE.BoxGeometry(0.7, 1.6, 0.2), basic('#ffd890'), winN, (i, d) => {
      const yy = -5 - k.rnd() * (-y - 10), rad = (GR - 0.6) * Math.max(0.45, 1 - (-yy) / 260) - 0.05, a = k.rnd() * TAU, [x, z] = ringXZ(rad + 0.5, a);
      d.position.set(x, yy, z); d.rotation.y = a;
    });
    // buttresses
    k.inst(new THREE.BoxGeometry(1.2, 14, 3).translate(0, -7, 0), darkStone, k.q(6, 8, 12), (i, d) => {
      const n = k.q(6, 8, 12), a = (i / n) * TAU + 0.2, [x, z] = ringXZ(GR - 0.2, a); d.position.set(x, -2.5, z); d.rotation.set(0, a, 0);
    });
    // floating rune ring edge
    const ringG = new THREE.Group(); ringG.position.y = -0.8; k.scene.add(ringG);
    const runeGlow = basic('#6ad8ff');
    k.mesh(new THREE.TorusGeometry(GR + 3.2, 0.35, 8, 128), std('#c8b070', { rough: 0.3, metal: 0.9 }), { parent: ringG, rot: [Math.PI / 2, 0, 0], cast: true });
    k.mesh(new THREE.TorusGeometry(GR + 3.2, 0.42, 4, 128), basic('#6ad8ff', { additive: true, opacity: 0.25 }), { parent: ringG, rot: [Math.PI / 2, 0, 0] });
    const runeN = k.q(12, 18, 24);
    k.inst(new THREE.OctahedronGeometry(0.5, 0), runeGlow, runeN, (i, d) => {
      const a = (i / runeN) * TAU, [x, z] = ringXZ(GR + 3.2, a); d.position.set(x, 0.7, z); d.scale.set(0.6, 1.4, 0.6);
    }, { parent: ringG });
    // banners on poles
    const banN = k.q(4, 6, 8);
    const poleMat = std('#4a3a2a', { rough: 0.7 });
    const banners = [];
    for (let i = 0; i < banN; i++) {
      const a = (i / banN) * TAU + Math.PI / banN, [x, z] = ringXZ(GR + 0.6, a);
      k.mesh(new THREE.CylinderGeometry(0.08, 0.1, 9, 6), poleMat, { pos: [x, 3.5, z], cast: true });
      const piv = new THREE.Group(); piv.position.set(x, 7.6, z); piv.rotation.y = a; k.scene.add(piv);
      const bg = new THREE.PlaneGeometry(1.6, 3.6, 1, 6); bg.translate(0.85, -1.8, 0);
      k.mesh(bg, std(i % 2 ? '#2a4aa8' : '#c8a040', { rough: 0.8, side: THREE.DoubleSide }), { parent: piv, cast: true });
      piv.userData.ph = i * 1.3;
      banners.push(piv);
    }
    // side islands
    const isl = [];
    for (let i = 0; i < k.q(3, 5, 7); i++) {
      const a = (i / 7) * TAU + 0.6, [x, z] = ringXZ(k.r(45, 85), a), g = new THREE.Group();
      g.position.set(x, k.r(-18, 10), z); k.scene.add(g);
      const s = k.r(3, 7);
      k.mesh(new THREE.CylinderGeometry(s, s * 0.9, 1.2, 12), stone, { parent: g });
      k.mesh(new THREE.ConeGeometry(s * 0.9, s * 2.2, 8).rotateX(Math.PI), darkStone, { parent: g, pos: [0, -1.7 - s * 1.1 + 1.2, 0] });
      k.mesh(new THREE.CylinderGeometry(0.4, 0.5, s * 1.4, 8), stone, { parent: g, pos: [s * 0.4, s * 0.7 + 0.6, 0] });
      k.mesh(new THREE.OctahedronGeometry(0.6, 0), runeGlow, { parent: g, pos: [s * 0.4, s * 1.4 + 1.4, 0] });
      g.userData = { y: g.position.y, ph: k.rnd() * 6 };
      isl.push(g);
    }
    // cloud sea
    const clouds = new THREE.Group(); k.scene.add(clouds);
    k.inst(new THREE.IcosahedronGeometry(1, 1), std('#ffffff', { rough: 1, emissive: '#5a6a80', ei: 0.35 }), k.q(30, 60, 100), (i, d) => {
      const a = k.rnd() * TAU, [x, z] = ringXZ(k.r(30, 230), a), s = k.r(10, 30);
      d.position.set(x, k.r(-55, -25), z); d.scale.set(s * k.r(1.2, 2.2), s * k.r(0.35, 0.6), s * k.r(1, 1.8));
      return _c.setHSL(0.6, 0.2, k.r(0.88, 1));
    }, { parent: clouds });
    particles(k, { count: k.q(40, 90, 150), half: [R + 6, 6, R + 6], vel: [1.2, 0.1, 0.4], sway: 0.5, size: 0.05, color: '#ffffff', color2: '#9fe0ff', opacity: 0.6 });
    let birds = null; const birdData = [];
    if (k.quality === 'high') {
      // distant spires piercing the cloud sea (depth layers on the horizon)
      const spN = 14, spires = [];
      for (let i = 0; i < spN; i++) { const a = (i / spN) * TAU + k.r(-0.15, 0.15), [x, z] = ringXZ(k.r(110, 240), a); spires.push({ x, z, h: k.r(40, 110), r: k.r(3, 7) }); }
      k.inst(new THREE.CylinderGeometry(0.7, 1, 1, 10).translate(0, 0.5, 0), stone, spN, (i, d) => { const S = spires[i]; d.position.set(S.x, -50, S.z); d.scale.set(S.r, S.h, S.r); });
      k.inst(new THREE.ConeGeometry(1, 1, 10).translate(0, 0.5, 0), std('#3a4a7a', { rough: 0.5, metal: 0.4 }), spN, (i, d) => { const S = spires[i]; d.position.set(S.x, -50 + S.h, S.z); d.scale.set(S.r * 0.9, S.r * 3, S.r * 0.9); });
      k.inst(new THREE.OctahedronGeometry(1, 0), runeGlow, spN, (i, d) => { const S = spires[i]; d.position.set(S.x, -50 + S.h + S.r * 3.4, S.z); d.scale.set(0.8, 1.6, 0.8); });
      // guardian obelisks on the battlements with glowing rune caps
      const obN = 8;
      k.inst(new THREE.CylinderGeometry(0.35, 0.6, 4.5, 4).translate(0, 2.25, 0), darkStone, obN, (i, d) => { const a = (i / obN) * TAU, [x, z] = ringXZ(GR + 0.2, a); d.position.set(x, 1.1, z); d.rotation.y = a + Math.PI / 4; }, { cast: true });
      k.inst(new THREE.OctahedronGeometry(0.45, 0), runeGlow, obN, (i, d) => { const a = (i / obN) * TAU, [x, z] = ringXZ(GR + 0.2, a); d.position.set(x, 6.2, z); d.scale.set(1, 1.6, 1); });
      // birds circling the tower (tiny V shapes, CPU path, 24 matrices)
      const bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.3, -0.9, 0.25, -0.2, 0, 0, -0.2, 0, 0, 0.3, 0, 0, -0.2, 0.9, 0.25, -0.2], 3));
      bg.computeVertexNormals();
      birds = k.inst(bg, std('#2a2a34', { rough: 0.9, side: THREE.DoubleSide }), 24, () => null, { dynamic: true });
      for (let i = 0; i < 24; i++) birdData.push({ r: k.r(35, 70), y: k.r(6, 26), sp: k.r(0.12, 0.25) * (i % 4 ? 1 : -1), a: k.rnd() * TAU, ph: k.rnd() * 6 });
      mistLayer(k, { inner: GR + 1, outer: 260, y: -24, color: '#ffffff', opacity: 0.55, scale: 0.02 });
    }
    k.on((dt, t) => {
      ringG.rotation.y += dt * 0.08;
      runeGlow.color.setRGB(0.42 + 0.2 * Math.sin(t * 2), 0.85, 1);
      for (const b of banners) { b.children[0].rotation.y = 0.25 * Math.sin(t * 1.8 + b.userData.ph); b.children[0].rotation.x = 0.05 * Math.sin(t * 2.6 + b.userData.ph); }
      for (const g of isl) g.position.y = g.userData.y + Math.sin(t * 0.4 + g.userData.ph) * 1.2;
      clouds.rotation.y += dt * 0.004;
      if (birds) {
        for (let i = 0; i < birdData.length; i++) {
          const B = birdData[i]; B.a += B.sp * dt; const [x, z] = ringXZ(B.r, B.a), fl = Math.sin(t * 9 + B.ph);
          _d.position.set(x, B.y + Math.sin(t * 0.5 + B.ph) * 2, z); _d.rotation.set(0, B.a + (B.sp > 0 ? Math.PI / 2 : -Math.PI / 2), 0); _d.scale.set(1.4, 1 + fl * 0.8, 1.4); _d.updateMatrix();
          birds.setMatrixAt(i, _d.matrix);
        }
        birds.instanceMatrix.needsUpdate = true;
      }
    });
  },
};

// ── Yıldız Kolezyumu: gladiator colosseum ──
BUILDERS.arena = {
  R: 28, seed: 1010,
  // colour grade read by core/render.js every frame (haze only where the AO pass runs: high/ultra)
  grade: { exposure: 0.95, contrast: 1.16, saturation: 1.12, vignette: 0.35, haze: { color: '#7a4a48', density: 0.004, start: 36 } },
  build(k) {
    const R = k.R, GR = R + 1.2;
    const sun = [-0.55, 0.22, 0.8];
    makeSky(k, { top: '#0d1a44', horizon: '#ff8045', bottom: '#3a2030', exp: 0.45, stars: 0.035, neb: 0.1, nebA: '#3a1a60', nebB: '#602a40',
      sunDir: sun, sunColor: '#ffd090', sunSize: 0.0035, sunGlow: 0.55 });
    k.scene.fog = new THREE.Fog('#5a3a4a', 70, 280);
    makeLights(k, { hemi: ['#ffdcb4', '#2e2018', 0.55], key: ['#ffcf98', 2.2, [-0.5, 0.7, 0.45]], rim: ['#6a8cff', 1.0, [0.6, 0.4, -0.6]],
      fill: ['#ff7a4a', 0.5, [0.7, 0.3, 0.5]], env: 0.35 });
    makeGround(k, {
      GR, color: '#c2a070', rough: 0.95,
      base: (D) => {
        fillBase(D, '#b08c5e');
        speckle(D, D.S * 14, ['#94744a', '#cca878', '#a68254', '#78593a'], 1, 3, 0.06, 0.35);
        const { g } = D;
        // raked ripples
        g.strokeStyle = 'rgba(140,108,70,0.25)'; g.lineWidth = D.m(0.08);
        for (let r = 1.5; r < GR; r += 0.9) { g.beginPath(); for (let i = 0; i <= 90; i++) { const a = (i / 90) * TAU, rr = r + Math.sin(a * 7 + r) * 0.15; const x = D.X(Math.sin(a) * rr), y = D.X(Math.cos(a) * rr); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
        blotches(D, 40, ['#8a6a48', '#e0c49a', '#6a4a34'], 0.8, 4, 0.3);
        // painted emblem
        circleLine(D, R * 0.32, 0.5, 'rgba(120,40,30,0.55)');
        starPoly(D, 8, R * 0.3, R * 0.13, 0.35, 'rgba(120,40,30,0.5)');
        circleLine(D, R * 0.12, 0.3, 'rgba(120,40,30,0.55)');
        circleLine(D, R - 0.6, 0.25, 'rgba(90,60,40,0.6)');
      },
      glow: (D) => {
        glowOn(D, '#ffb040', 10);
        circleLine(D, R * 0.33, 0.05, 'rgba(255,176,64,0.35)');
        glowOff(D);
      },
      ei: 0.6,
    });
    makeEdge(k, '#ffb848', { height: 1.6 });
    const stone = std('#b59a7c', { rough: 0.85 });
    const darkStone = std('#7a6450', { rough: 0.9 });
    const blockTex = k.tex(canvasTex(256, 128, (g, w, h) => {
      g.fillStyle = '#b09276'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#5a4634'; g.fillRect(0, 0, w, h); // mortar
      for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < w; x += 64) {
        g.fillStyle = `hsl(28,${18 + k.rnd() * 10}%,${46 + k.rnd() * 14}%)`; g.fillRect(x + 2, y + 2, 60, 28);
        g.fillStyle = 'rgba(255,240,220,0.12)'; g.fillRect(x + 2, y + 2, 60, 3);
        g.fillStyle = 'rgba(40,25,15,0.18)'; g.fillRect(x + 2, y + 27, 60, 3);
        for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(${k.rnd() < 0.5 ? '60,40,25' : '235,215,190'},${0.08 + k.rnd() * 0.12})`; g.fillRect(x + 3 + k.rnd() * 56, y + 3 + k.rnd() * 24, 2 + k.rnd() * 5, 1 + k.rnd() * 3); }
      }
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(30,18,10,0.35)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }, { repeat: [40, 1.5] }));
    const blockN = k.quality !== 'low' && blockTex ? k.tex(normalFromCanvas(blockTex, 3)) : null;
    // arena wall (inner face)
    const wallH = 4.5;
    const wallM = std(blockTex ? '#ffffff' : '#a88a6e', { rough: 0.9, map: blockTex, side: THREE.BackSide });
    if (blockN) { wallM.normalMap = blockN; wallM.normalScale.set(1, 1); }
    k.mesh(new THREE.CylinderGeometry(GR + 0.3, GR + 0.3, wallH, 96, 1, true), wallM, { pos: [0, wallH / 2, 0], receive: true });
    k.mesh(new THREE.TorusGeometry(GR + 0.5, 0.35, 4, 96), darkStone, { pos: [0, wallH, 0], rot: [Math.PI / 2, 0, 0] });
    // stepped stands
    const steps = 10, depth = 1.7, rise = 1.15, pts = [];
    let rr = GR + 0.6, hh = wallH;
    pts.push(new THREE.Vector2(rr, hh));
    for (let i = 0; i < steps; i++) { hh += rise; pts.push(new THREE.Vector2(rr, hh)); rr += depth; pts.push(new THREE.Vector2(rr, hh)); }
    pts.push(new THREE.Vector2(rr, hh + 3));
    const stands = new THREE.LatheGeometry(pts, k.q(48, 72, 96));
    // stands texture follows the lathe profile: v bands alternate riser / tread (21 segments), u repeats around the bowl
    const segV = pts.length - 1;
    const standTex = k.tex(canvasTex(512, segV * 16, (g, w, h) => {
      const bh = h / segV;
      for (let j = 0; j < segV; j++) {
        const y0 = h - (j + 1) * bh, riser = j % 2 === 0;
        g.fillStyle = riser ? '#7e6650' : '#b49a7c'; g.fillRect(0, y0, w, bh);
        if (riser) { g.fillStyle = '#5a4634'; for (let x = (j % 4) * 8; x < w; x += 32) g.fillRect(x, y0, 2, bh); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, y0, w, 3); }
        else { g.fillStyle = 'rgba(255,240,220,0.25)'; g.fillRect(0, y0 + bh - 3, w, 3); g.fillStyle = 'rgba(60,40,25,0.35)'; for (let x = 0; x < w; x += 16) g.fillRect(x, y0 + 2, 1, bh - 4); }
        for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${k.rnd() < 0.5 ? '50,35,22' : '230,210,185'},${0.06 + k.rnd() * 0.1})`; g.fillRect(k.rnd() * w, y0 + k.rnd() * bh, 2 + k.rnd() * 8, 1 + k.rnd() * 2); }
      }
    }, { repeat: [k.q(24, 36, 48), 1] }));
    const standM = std(standTex ? '#ffffff' : '#a08468', { rough: 0.9, side: THREE.DoubleSide, map: standTex });
    if (standTex && k.quality !== 'low') { const n = k.tex(normalFromCanvas(standTex, 2.5)); if (n) standM.normalMap = n; }
    k.mesh(stands, standM, { receive: true });
    const outerR = rr;
    k.mesh(new THREE.CylinderGeometry(outerR, outerR + 2, hh + 3 + 4, 48, 1, true), stone, { pos: [0, (hh + 3 - 4) / 2, 0] });
    // crowd: instanced low-poly spectators, animated entirely on the GPU (bounce, cheering arms, stadium wave)
    const hiCrowd = k.quality === 'high';
    const crowdN = k.q(160, 400, 1400);
    const crowdPal = ['#c83a30', '#3a5ac8', '#e0c040', '#2a9a5a', '#e8e0d0', '#7a3ac0', '#e07a30', '#303038', '#b02a4a', '#2a7ab0', '#f0f0f0', '#a8a030'];
    const crowd = [];
    for (let i = 0; i < crowdN; i++) {
      const row = Math.floor(k.rnd() * steps), a = k.rnd() * TAU;
      if (Math.abs(Math.cos(a)) < 0.08 && row < 4) { i--; continue; } // leave the two gate sectors empty
      // home/away colour blocks: each sector leans towards one team colour
      const sector = Math.floor(((a + TAU) % TAU) / (TAU / 8));
      const c = k.rnd() < 0.45 ? (sector % 2 ? '#c83a30' : '#3a5ac8') : k.pick(crowdPal);
      crowd.push({ a, r: GR + 0.6 + depth * (row + 0.5) + k.r(-0.12, 0.12), y: wallH + rise * (row + 1), c, s: k.r(0.9, 1.12) });
    }
    const crowdGeo = spectatorGeometry(hiCrowd);
    const seeds = new Float32Array(crowdN); for (let i = 0; i < crowdN; i++) seeds[i] = k.rnd();
    crowdGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
    const crowdMesh = k.inst(crowdGeo, crowdMat(k), crowdN, (i, d) => {
      const C = crowd[i], [x, z] = ringXZ(C.r, C.a);
      d.position.set(x, C.y, z); d.rotation.y = C.a + Math.PI + k.r(-0.25, 0.25); d.scale.set(C.s, C.s * k.r(0.94, 1.08), C.s);
      return C.c;
    }, { receive: true });
    crowdMesh.name = 'crowd';
    // colonnade on top
    const colN = k.q(24, 36, 48);
    k.inst(new THREE.CylinderGeometry(0.5, 0.6, 6, 10).translate(0, 3, 0), stone, colN, (i, d) => {
      const a = (i / colN) * TAU, [x, z] = ringXZ(outerR - 0.8, a); d.position.set(x, hh, z);
    });
    k.inst(new THREE.BoxGeometry(1, 1, 1.4), stone, colN, (i, d) => {
      const a = ((i + 0.5) / colN) * TAU, [x, z] = ringXZ(outerR - 0.8, a); d.position.set(x, hh + 6.5, z); d.rotation.y = a + Math.PI / 2; d.scale.set((TAU * (outerR - 0.8)) / colN + 0.8, 1, 1);
    });
    let flagMesh = null, flagN = 0; const flagData = [];
    if (k.quality === 'high') {
      // velarium: sagging cloth awnings stretched from the colonnade towards the bowl (silhouette against the sky)
      const awN = 20, awR0 = outerR - 0.8, awR1 = outerR - 10;
      const awG = new THREE.PlaneGeometry(1, 1, 4, 6); awG.rotateX(-Math.PI / 2);
      { const p = awG.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, v = p.getZ(i) + 0.5; p.setY(i, -Math.sin(u * Math.PI) * 0.35 - Math.sin(v * Math.PI) * 0.25); } awG.computeVertexNormals(); }
      k.inst(awG, std('#ffffff', { rough: 0.85, side: THREE.DoubleSide }), awN, (i, d) => {
        const a = ((i + 0.5) / awN) * TAU, rm = (awR0 + awR1) / 2, [x, z] = ringXZ(rm, a);
        d.position.set(x, hh + 6.2, z); d.rotation.set(0, a, 0); d.rotateX(-0.2);
        d.scale.set((TAU * rm) / awN * 0.92, 1, awR0 - awR1);
        return i % 2 ? '#e8dcc4' : '#a83228';
      }, { cast: true });
      // ropes / masts holding the awnings
      k.inst(new THREE.CylinderGeometry(0.07, 0.1, 5, 5).translate(0, 2.5, 0), std('#5a4030', { rough: 0.8 }), awN, (i, d) => {
        const a = (i / awN) * TAU, [x, z] = ringXZ(outerR - 0.8, a); d.position.set(x, hh + 6.9, z);
      }, { cast: true });
      // pennants on the masts (CPU sway, 20 matrices)
      flagN = awN;
      const fg = new THREE.PlaneGeometry(1.4, 0.7, 4, 1); fg.translate(0.7, 0, 0);
      flagMesh = k.inst(fg, std('#ffffff', { rough: 0.8, side: THREE.DoubleSide }), flagN, (i) => (i % 3 === 0 ? '#e0c040' : i % 3 === 1 ? '#3a5ac8' : '#c83a30'), { dynamic: true });
      for (let i = 0; i < flagN; i++) { const a = (i / flagN) * TAU, [x, z] = ringXZ(outerR - 0.8, a); flagData.push({ x, z, y: hh + 11.4, ph: i * 0.7 }); }
      // dark arch openings in the outer colonnade wall give the top tier depth
      k.inst(new THREE.PlaneGeometry(1.2, 4.2), basic('#1a1008'), colN, (i, d) => {
        const a = ((i + 0.5) / colN) * TAU, [x, z] = ringXZ(outerR + 0.02, a); d.position.set(x, hh + 2.6, z); d.rotation.y = a + Math.PI;
      });
    }
    // banners hanging from the wall
    const banN = k.q(8, 12, 16);
    const banMat = std('#ffffff', { rough: 0.8, side: THREE.DoubleSide });
    const banGeo = new THREE.PlaneGeometry(1.5, 3.4); banGeo.translate(0, -1.7, 0);
    const banners = k.inst(banGeo, banMat, banN, (i) => (i % 2 ? '#a82a2a' : '#2a4aa8'), { dynamic: true });
    const banData = Array.from({ length: banN }, (_, i) => ({ a: ((i + 0.5) / banN) * TAU, ph: i * 0.9 }));
    // gates
    const gateMat = std('#1a1410', { rough: 1 });
    const barMat = basic('#ffb040');
    for (const s of [1, -1]) {
      k.mesh(new THREE.BoxGeometry(6, 4, 1.2), gateMat, { pos: [s * (GR + 0.6), 2, 0], rot: [0, Math.PI / 2, 0] });
      k.inst(new THREE.BoxGeometry(0.12, 3.8, 0.12), barMat, 7, (i, d) => d.position.set(s * (GR + 0.05), 1.9, -2.4 + i * 0.8));
      k.mesh(new THREE.BoxGeometry(7, 1, 1.6), stone, { pos: [s * (GR + 0.6), 4.3, 0], rot: [0, Math.PI / 2, 0] });
    }
    // braziers
    const brN = k.q(4, 6, 8);
    const flameMat = basic('#ff9a30', { additive: true, opacity: 0.9 });
    k.inst(new THREE.CylinderGeometry(0.7, 0.35, 0.6, 10), darkStone, brN, (i, d) => {
      const a = ((i + 0.25) / brN) * TAU, [x, z] = ringXZ(GR + 0.5, a); d.position.set(x, wallH + 0.3, z);
    });
    const flames = k.inst(new THREE.ConeGeometry(0.5, 1.6, 8).translate(0, 0.8, 0), flameMat, brN * 2, () => null, { dynamic: true });
    const lights = [];
    for (let i = 0; i < 2; i++) {
      const a = ((i * (brN / 2) + 0.25) / brN) * TAU, [x, z] = ringXZ(GR - 1, a);
      const pl = new THREE.PointLight('#ff9a40', 30, 30, 1.8); pl.position.set(x, wallH + 1.5, z); k.scene.add(pl); lights.push(pl);
    }
    particles(k, { count: k.q(40, 90, 150), half: [R, 3, R], vel: [0.5, 0.15, 0.2], sway: 0.8, size: 0.06, color: '#e8c890', opacity: 0.5, additive: false });
    let frame = 0;
    k.on((dt, t) => {
      frame++;
      for (let i = 0; i < flagN; i++) {
        const F = flagData[i], w = Math.sin(t * 2.4 + F.ph);
        _d.position.set(F.x, F.y, F.z); _d.rotation.set(0.15 * w, 2.4 + 0.35 * Math.sin(t * 0.7 + F.ph * 0.3), 0.1 * Math.sin(t * 3.1 + F.ph)); _d.scale.set(1, 1, 1); _d.updateMatrix();
        flagMesh.setMatrixAt(i, _d.matrix);
      }
      if (flagMesh) flagMesh.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < banN; i++) {
        const B = banData[i], [x, z] = ringXZ(GR + 0.1, B.a);
        _d.position.set(x, wallH - 0.1, z); _d.rotation.set(0.06 * Math.sin(t * 1.6 + B.ph), B.a + Math.PI, 0.03 * Math.sin(t * 2.2 + B.ph)); _d.scale.set(1, 1, 1); _d.updateMatrix();
        banners.setMatrixAt(i, _d.matrix);
      }
      banners.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < brN * 2; i++) {
        const b = i >> 1, a = ((b + 0.25) / brN) * TAU, [x, z] = ringXZ(GR + 0.5, a), f = 0.8 + 0.25 * Math.sin(t * 13 + i * 2.1) + 0.1 * Math.sin(t * 29 + i);
        _d.position.set(x, wallH + 0.55, z); _d.rotation.set(0, t * 2 + i, 0);
        _d.scale.set(i & 1 ? 0.55 : 1, (i & 1 ? 1.3 : 1) * f, i & 1 ? 0.55 : 1); _d.updateMatrix();
        flames.setMatrixAt(i, _d.matrix);
      }
      flames.instanceMatrix.needsUpdate = true;
      lights.forEach((l, i) => { l.intensity = 26 + 8 * Math.sin(t * 11 + i * 3) + 4 * Math.sin(t * 23 + i); });
    });
  },
};

// ───────────────────────────────────────────── public API ─────────────────────────────────────────────

export function buildArena(id, quality = 'high') {
  if (quality !== 'low' && quality !== 'medium' && quality !== 'high') quality = 'high';
  const key = BUILDERS[id] ? id : 'arena';
  const B = BUILDERS[key];
  const scene = new THREE.Scene();
  scene.name = 'arena:' + key;
  const k = makeKit(scene, quality, B.seed, B.R);
  B.build(k);
  if (scene.fog) scene.background = scene.fog.color.clone();
  if (B.grade && !scene.userData.grade) scene.userData.grade = { ...B.grade, ...(B.grade.haze ? { haze: { ...B.grade.haze } } : {}) };
  // prime animated instances (dynamic meshes are filled by their updaters; crowd updates in halves → run twice)
  for (const fn of k.updaters) { fn(0, 0); fn(0, 0); }
  const { spawnPoints, heroSpawn } = spawnLayout(B.R);
  let disposed = false;
  return {
    id: key,
    name: ARENAS[key].name,
    scene,
    bounds: { radius: B.R },
    spawnPoints,
    heroSpawn,
    update(dt = 0, t) {
      if (disposed) return;
      if (!(dt >= 0) || dt > 1) dt = Math.min(Math.max(dt || 0, 0), 0.1);
      const time = t != null && isFinite(t) ? t : k.T.value + dt;
      k.T.value = time;
      for (const fn of k.updaters) fn(dt, time);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      const mats = new Set(), geos = new Set(), texs = new Set(k.textures);
      scene.traverse((o) => {
        if (o.geometry) geos.add(o.geometry);
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => mats.add(m));
        if (o.isInstancedMesh && o.dispose) o.dispose();
        if (o.isLight && o.shadow && o.shadow.map) o.shadow.map.dispose();
      });
      for (const m of mats) {
        for (const v of Object.values(m)) if (v && v.isTexture) texs.add(v);
        if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u && u.value && u.value.isTexture) texs.add(u.value);
        m.dispose();
      }
      for (const g of geos) g.dispose();
      for (const t of texs) t.dispose();
      scene.clear();
      k.updaters.length = 0;
    },
  };
}
