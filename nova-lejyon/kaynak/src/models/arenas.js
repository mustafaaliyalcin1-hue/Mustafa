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
  return { hemi, key, rim };
}

// Ground disc with a canvas texture that maps 1:1 to world XZ (canvas x→world x, canvas y→world z).
function makeGround(k, cfg) {
  const GR = cfg.GR;
  const S = k.q(512, 1024, 1024);
  let map = null, emi = null;
  if (cfg.base) map = k.tex(canvasTex(S, S, (g) => cfg.base(drawCtx(g, S, GR, k))));
  if (cfg.glow) emi = k.tex(canvasTex(S, S, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, S, S); cfg.glow(drawCtx(g, S, GR, k)); }));
  const mat = std(map ? '#ffffff' : cfg.color, {
    rough: cfg.rough ?? 0.85, metal: cfg.metal ?? 0.05, map, emissiveMap: emi,
    emissive: emi ? '#ffffff' : (cfg.emissive ?? '#000000'), ei: cfg.ei ?? 1,
  });
  const g = new THREE.CircleGeometry(GR, k.q(48, 72, 96));
  g.rotateX(-Math.PI / 2);
  const m = k.mesh(g, mat, { receive: true });
  m.name = 'ground';
  return m;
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
  build(k) {
    const R = k.R, GR = R + 5;
    makeSky(k, { top: '#02040d', horizon: '#241a48', bottom: '#120a1e', exp: 0.45, stars: 0.05, neb: 0.15, nebA: '#2a0f4a', nebB: '#0f2a5a',
      sunDir: [0.45, 0.42, -0.8], sunColor: '#dfe6ff', sunSize: 0.0016, sunGlow: 0.2 });
    k.scene.fog = new THREE.FogExp2('#120e2a', 0.0065);
    makeLights(k, { hemi: ['#5a6aa8', '#1a1020', 0.7], key: ['#a8bcff', 1.5, [0.45, 1, -0.6]], rim: ['#ff4fd8', 0.9, [-0.6, 0.5, 0.7]] });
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
      },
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
    k.mesh(new THREE.CylinderGeometry(GR, GR, 6, 64, 1, true), concrete, { pos: [0, -3, 0] });
    const segN = k.q(36, 52, 72), pr = GR - 0.35;
    k.inst(new THREE.BoxGeometry(1, 1, 1), concrete, segN, (i, d) => {
      const a = (i / segN) * TAU, [x, z] = ringXZ(pr, a);
      d.position.set(x, 0.55, z); d.rotation.y = a; d.scale.set((TAU * pr) / segN + 0.06, 1.1, 0.55);
    }, { cast: true, receive: true });
    k.mesh(new THREE.TorusGeometry(pr, 0.05, 4, 96), basic('#ff3fb4'), { rot: [Math.PI / 2, 0, 0], pos: [0, 1.12, 0] });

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

    // skyline: three height classes so the window texture repeats sensibly
    const winMap = k.tex(canvasTex(128, 256, (g, w, h) => {
      g.fillStyle = '#10131c'; g.fillRect(0, 0, w, h);
      for (let y = 6; y < h - 4; y += 8) for (let x = 6; x < w - 4; x += 14) { g.fillStyle = k.rnd() < 0.5 ? '#1a2030' : '#232a3c'; g.fillRect(x, y, 9, 5); }
    }));
    const winEmi = k.tex(canvasTex(128, 256, (g, w, h) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      const pal = ['#ffd38a', '#ffe9b8', '#9fd8ff', '#ff9fd8', '#c8b0ff'];
      for (let y = 6; y < h - 4; y += 8) for (let x = 6; x < w - 4; x += 14) if (k.rnd() < 0.42) { g.fillStyle = k.pick(pal); g.globalAlpha = 0.5 + 0.5 * k.rnd(); g.fillRect(x, y, 9, 5); }
      g.globalAlpha = 1;
    }));
    const boxGeo = new THREE.BoxGeometry(1, 1, 1); boxGeo.translate(0, 0.5, 0);
    { // top/bottom faces sample the dark margin so roofs have no windows
      const uv = boxGeo.attributes.uv;
      for (let i = 8; i < 16; i++) uv.setXY(i, 0.01, 0.005);
    }
    const classes = [[22, 55, 1], [55, 100, 2], [100, 165, 3.4]];
    const total = k.q(60, 120, 200), baseY = -120;
    classes.forEach(([h0, h1, rep], ci) => {
      let mat;
      if (winMap) {
        const m1 = winMap.clone(), e1 = winEmi.clone(); m1.repeat.set(1, rep); e1.repeat.set(1, rep); k.tex(m1); k.tex(e1);
        mat = std('#ffffff', { rough: 0.7, metal: 0.35, map: m1, emissiveMap: e1, emissive: '#ffffff', ei: 1.3 });
      } else mat = std('#1a2030', { rough: 0.7, metal: 0.35, emissive: '#0d1430', ei: 1 });
      const n = Math.round(total * [0.45, 0.35, 0.2][ci]);
      k.inst(boxGeo, mat, n, (i, d) => {
        const a = k.rnd() * TAU, r = k.r(46, 210), hh = k.r(h0, h1);
        const [x, z] = ringXZ(r, a);
        d.position.set(x, baseY, z); d.rotation.y = k.r(0, Math.PI);
        d.scale.set(k.r(9, 22), hh + 80 + (r > 120 ? 30 : 0), k.r(9, 22)); // base at -120 → tops from -18 m to +75 m
        return _c.setHSL(0.62 + k.r(-0.05, 0.08), 0.15, k.r(0.5, 1));
      });
    });
    // red aviation lights on tall towers + city glow plane far below
    const towerTops = k.q(10, 18, 26);
    const avMat = basic('#ff3030');
    k.inst(new THREE.SphereGeometry(0.6, 6, 4), avMat, towerTops, (i, d) => {
      const a = k.rnd() * TAU, [x, z] = ringXZ(k.r(60, 190), a); d.position.set(x, k.r(10, 55), z);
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
  },
};

// ── Lejyon Üssü: high-tech base ──
BUILDERS.ussu = {
  R: 26, seed: 202,
  build(k) {
    const R = k.R, GR = R + 9;
    makeSky(k, { top: '#030914', horizon: '#123a52', bottom: '#061018', exp: 0.5, stars: 0.035, neb: 0.2, nebA: '#0b3050', nebB: '#103a2a',
      sunDir: [-0.5, 0.08, -0.85], sunColor: '#46e0ff', sunSize: 0.0, sunGlow: 0.5 });
    k.scene.fog = new THREE.FogExp2('#0a1c28', 0.009);
    makeLights(k, { hemi: ['#8fd8ff', '#14202a', 0.75], key: ['#e8f6ff', 1.6, [0.5, 1, 0.35]], rim: ['#30e0ff', 1.0, [-0.4, 0.4, -0.8]] });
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
      },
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
  },
};

// ── Donmuş Sınır: glacier with aurora ──
BUILDERS.buzul = {
  R: 26, seed: 303,
  build(k) {
    const R = k.R, GR = R + 12;
    makeSky(k, { top: '#040c22', horizon: '#3a6390', bottom: '#cfe4f5', exp: 0.55, stars: 0.07, neb: 0.12, nebA: '#0c3a4a', nebB: '#241050',
      sunDir: [-0.35, 0.5, -0.8], sunColor: '#e8f4ff', sunSize: 0.0018, sunGlow: 0.25 });
    k.scene.fog = new THREE.FogExp2('#5f86ad', 0.0075);
    makeLights(k, { hemi: ['#cfe6ff', '#2c3a58', 0.95], key: ['#e8f3ff', 1.6, [-0.35, 1, -0.6]], rim: ['#6fffcf', 0.7, [0.6, 0.4, 0.7]] });
    makeGround(k, {
      GR, color: '#d4e6f2', rough: 0.55, metal: 0.05,
      base: (D) => {
        fillBase(D, '#d9e9f4');
        blotches(D, 60, ['#ffffff', '#b8d4ea', '#9cc4e4'], 1.5, 7, 0.45);
        speckle(D, D.S * 10, ['#ffffff', '#c6dcee', '#aac8e2'], 1, 3, 0.05, 0.3);
        blotches(D, 14, ['#7fb3df'], 3, 8, 0.35); // clear ice patches
        cracks(D, 26, 'rgba(90,140,190,0.55)', 0.05, 6, 2);
        circleLine(D, R * 0.5, 0.06, 'rgba(120,170,215,0.5)');
      },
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
    const spikeN = k.q(40, 80, 130);
    k.inst(new THREE.ConeGeometry(1, 1, 5, 1).translate(0, 0.5, 0), iceMat, spikeN, (i, d) => {
      const cl = i % 14, a = (cl / 14) * TAU + k.r(-0.16, 0.16), r = R + k.r(1.5, 9) + (i % 3) * 1.5;
      const [x, z] = ringXZ(r, a), h = k.r(2, 9) * (1 + (r - R) * 0.06);
      d.position.set(x, -0.3, z);
      d.rotation.set(k.r(-0.35, 0.35), k.rnd() * TAU, k.r(-0.35, 0.35));
      d.scale.set(k.r(0.5, 1.4), h, k.r(0.5, 1.4));
      return _c.setHSL(0.55 + k.r(-0.02, 0.04), 0.6, k.r(0.75, 0.95));
    }, { cast: true });
    // ice boulders & snow drifts
    k.inst(new THREE.IcosahedronGeometry(1, 0), std('#e6f2fb', { rough: 0.6, flat: true }), k.q(10, 20, 30), (i, d) => {
      const a = k.rnd() * TAU, [x, z] = ringXZ(R + k.r(2, 14), a), s = k.r(0.8, 2.6);
      d.position.set(x, s * 0.3, z); d.rotation.set(k.rnd(), k.rnd(), k.rnd()); d.scale.set(s * 1.4, s * 0.7, s);
    }, { cast: true });
    // distant mountains
    k.inst(new THREE.ConeGeometry(1, 1, 7, 1).translate(0, 0.5, 0), std('#e8f2fb', { rough: 0.8, flat: true }), k.q(10, 18, 26), (i, d) => {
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
    // falling snow
    particles(k, { count: k.q(250, 600, 1000), half: [R + 6, 10, R + 6], vel: [0.4, -1.3, 0.2], sway: 0.8, size: 0.06, color: '#ffffff', opacity: 0.85, additive: false });
    particles(k, { count: k.q(30, 60, 100), half: [R, 4, R], vel: [0, 0.15, 0], sway: 0.6, size: 0.08, color: '#7fffe0', color2: '#a0b0ff', opacity: 0.6 });
    k.on((dt, t) => { iceMat.emissiveIntensity = 0.4 + 0.12 * Math.sin(t * 0.7); });
  },
};

// ── Kızıl Kaldera: volcano island ──
BUILDERS.volkan = {
  R: 25, seed: 404,
  build(k) {
    const R = k.R, GR = R + 2;
    makeSky(k, { top: '#120303', horizon: '#9a2a08', bottom: '#2a0602', exp: 0.7, neb: 0.55, nebA: '#3a0f05', nebB: '#6a2a0a',
      sunDir: [0.2, 0.15, -1], sunColor: '#ff6a20', sunSize: 0.0, sunGlow: 0.6 });
    k.scene.fog = new THREE.FogExp2('#3a1206', 0.0115);
    const L = makeLights(k, { hemi: ['#ff9a60', '#2a0805', 0.65], key: ['#ffb890', 1.35, [0.3, 1, -0.5]], rim: ['#ff3a00', 1.1, [-0.5, 0.25, 0.8]] });
    const ground = makeGround(k, {
      GR, color: '#2a2220', rough: 0.95, emissive: '#3a0a00',
      base: (D) => {
        fillBase(D, '#2b2422');
        speckle(D, D.S * 12, ['#1a1513', '#3c3330', '#463a35'], 1, 4, 0.08, 0.35);
        blotches(D, 30, ['#141010', '#4a3a32'], 1, 5, 0.4);
        cracks(D, 24, '#120c0a', 0.25, 7, 2);
        circleLine(D, R + 0.8, 1.2, '#1a1412');
      },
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
          float ang = atan(vW.y, vW.x); float rad = length(vW);
          vec3 p = vec3(vW * 0.12, uTime * 0.04);
          float n = fbm3(p + vec3(uTime * 0.05, -uTime * 0.03, 0.0));
          float n2 = fbm3(vec3(vW * 0.5, uTime * 0.25));
          float crust = smoothstep(0.48, 0.66, n);
          vec3 hot = mix(vec3(1.0, 0.28, 0.02), vec3(1.0, 0.8, 0.3), n2);
          vec3 c = mix(hot * 1.8, vec3(0.09, 0.03, 0.02), crust);
          c += vec3(1.0, 0.4, 0.05) * pow(1.0 - crust, 6.0) * 0.6 * (0.6 + 0.4 * sin(uTime * 2.0 + rad));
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
    // lava light + embers + ash
    const lavaLight = new THREE.PointLight('#ff5a10', 40, 45, 1.6);
    lavaLight.position.set(0, 2.5, 0);
    k.scene.add(lavaLight);
    particles(k, { count: k.q(120, 260, 450), half: [R + 8, 9, R + 8], vel: [0.2, 1.4, 0.1], sway: 0.9, size: 0.07, color: '#ffb040', color2: '#ff3a00', opacity: 1 });
    particles(k, { count: k.q(40, 80, 140), half: [R + 15, 12, R + 15], vel: [0.5, 0.35, 0.2], sway: 1.2, size: 0.5, color: '#1a0d0a', opacity: 0.35, additive: false, y0: 2 });
    const gm = ground.material;
    k.on((dt, t) => {
      const f = 0.85 + 0.15 * Math.sin(t * 2.3) + 0.08 * Math.sin(t * 7.1);
      gm.emissiveIntensity = f;
      calderaMat.color.setRGB(1.2 * f, 0.42 * f, 0.06);
      lavaLight.intensity = 34 * f;
      L.rim.intensity = 1.0 * f;
    });
  },
};

// ── Yörünge İstasyonu: open space station deck ──
BUILDERS.uzay = {
  R: 24, seed: 505,
  build(k) {
    const R = k.R, GR = R + 3;
    const sun = [0.7, 0.35, 0.5];
    makeSky(k, { top: '#010108', horizon: '#080a1e', bottom: '#010106', exp: 0.5, stars: 0.14, starScale: 220, neb: 0.6, nebA: '#2a0f5a', nebB: '#0f4a7a',
      sunDir: sun, sunColor: '#fff6e0', sunSize: 0.0025, sunGlow: 0.5 });
    k.scene.fog = new THREE.FogExp2('#05060f', 0.0022);
    makeLights(k, { hemi: ['#8a9aff', '#101020', 0.5], key: ['#ffffff', 2.1, sun], rim: ['#4fc3ff', 1.1, [-0.6, 0.3, -0.7]] });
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
      },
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
  },
};

// ── Kristal Orman: glowing crystal forest ──
BUILDERS.orman = {
  R: 26, seed: 606,
  build(k) {
    const R = k.R, GR = R + 14;
    makeSky(k, { top: '#030714', horizon: '#103848', bottom: '#06141a', exp: 0.5, stars: 0.05, neb: 0.4, nebA: '#0c4a4a', nebB: '#3a0f5a',
      sunDir: [0.3, 0.5, -0.8], sunColor: '#b0e0ff', sunSize: 0.0012, sunGlow: 0.2 });
    k.scene.fog = new THREE.FogExp2('#0c2832', 0.018);
    makeLights(k, { hemi: ['#6fffe0', '#1a0830', 0.75], key: ['#a8d0ff', 1.1, [0.3, 1, -0.5]], rim: ['#d070ff', 1.1, [-0.6, 0.35, 0.7]] });
    makeGround(k, {
      GR, color: '#16302c', rough: 0.95,
      base: (D) => {
        fillBase(D, '#1a302c');
        blotches(D, 80, ['#0f201e', '#22423a', '#2a3a22', '#1d2a38'], 1.2, 6, 0.55);
        speckle(D, D.S * 12, ['#0c1816', '#2c4a40', '#3a5a3a'], 1, 3, 0.08, 0.3);
        blotches(D, 20, ['#3a2a10'], 2, 5, 0.25); // dirt
        circleLine(D, R * 0.35, 0.8, 'rgba(10,18,16,0.5)');
      },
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
  build(k) {
    const R = k.R, GR = R + 6;
    const sun = [-0.5, 0.12, -0.85];
    makeSky(k, { top: '#160d33', horizon: '#ff9a4a', bottom: '#5a2a20', exp: 0.42, stars: 0.03, neb: 0.18, nebA: '#4a1a60', nebB: '#a04a2a',
      sunDir: sun, sunColor: '#ffd08a', sunSize: 0.004, sunGlow: 0.65 });
    k.scene.fog = new THREE.Fog('#b8705a', 45, 270);
    makeLights(k, { hemi: ['#ffd9a8', '#4a2a40', 0.75], key: ['#ffc478', 1.9, [-0.5, 0.55, -0.7]], rim: ['#8a6aff', 0.8, [0.6, 0.4, 0.6]] });
    makeGround(k, {
      GR, color: '#a78a62', rough: 0.8,
      base: (D) => {
        fillBase(D, '#ad9068');
        speckle(D, D.S * 10, ['#8a6e4c', '#c4a77c', '#9a7e58'], 1, 4, 0.06, 0.3);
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
  build(k) {
    const R = k.R, GR = R + 2.2;
    const bhDir = new THREE.Vector3(0.35, 0.32, -1).normalize();
    makeSky(k, { top: '#05010d', horizon: '#1c0634', bottom: '#000000', exp: 0.5, stars: 0.11, starScale: 200, neb: 0.95, nebA: '#6a12a0', nebB: '#1030a0',
      sunDir: bhDir.toArray(), sunColor: '#c080ff', sunSize: 0.0, sunGlow: 0.35 });
    k.scene.fog = new THREE.FogExp2('#0a0318', 0.008);
    makeLights(k, { hemi: ['#a070ff', '#05020a', 0.65], key: ['#d6b8ff', 1.3, [0.3, 1, -0.4]], rim: ['#ff40c0', 1.1, [-0.5, 0.2, 0.8]] });
    makeGround(k, {
      GR, color: '#1a1424', rough: 0.35, metal: 0.4,
      base: (D) => {
        fillBase(D, '#1c1626');
        blotches(D, 50, ['#0e0a14', '#2a2238', '#201a36'], 1, 6, 0.55);
        speckle(D, D.S * 10, ['#100c18', '#30283e', '#3a2a50'], 1, 3, 0.08, 0.3);
        cracks(D, 22, 'rgba(8,4,12,0.8)', 0.12, 6, 2);
      },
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
  build(k) {
    const R = k.R, GR = R + 2.2;
    const sun = [0.6, 0.25, -0.75];
    makeSky(k, { top: '#173a86', horizon: '#ffd8a8', bottom: '#e6ecf6', exp: 0.4, stars: 0.0, neb: 0.0,
      sunDir: sun, sunColor: '#fff2d0', sunSize: 0.003, sunGlow: 0.55 });
    k.scene.fog = new THREE.Fog('#d6deeb', 70, 340);
    makeLights(k, { hemi: ['#d4e6ff', '#8a7a6a', 0.95], key: ['#fff0d6', 2.0, [0.6, 0.9, -0.5]], rim: ['#80b0ff', 0.7, [-0.6, 0.3, 0.7]] });
    makeGround(k, {
      GR, color: '#8c8a90', rough: 0.85,
      base: (D) => {
        fillBase(D, '#8e8c92');
        const { g, S, rnd } = D;
        // irregular flagstones
        const st = D.m(1.8);
        for (let y = 0; y < S; y += st) for (let x = -st * (y / st % 2) * 0.5; x < S; x += st) {
          const l = 48 + rnd() * 28; g.fillStyle = `hsl(250,6%,${l}%)`;
          g.fillRect(x + 2, y + 2, st * (0.9 + rnd() * 0.15) - 3, st - 3);
        }
        speckle(D, S * 8, ['#6a686e', '#a8a6ac'], 1, 3, 0.06, 0.25);
        blotches(D, 24, ['#5a6a50', '#706a60'], 1, 3, 0.3); // moss/weathering
        circleLine(D, R + 1, 1.0, '#6a686e');
      },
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
    const stone = std('#7c7a82', { rough: 0.85 });
    const darkStone = std('#5a5862', { rough: 0.9 });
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
    k.on((dt, t) => {
      ringG.rotation.y += dt * 0.08;
      runeGlow.color.setRGB(0.42 + 0.2 * Math.sin(t * 2), 0.85, 1);
      for (const b of banners) { b.children[0].rotation.y = 0.25 * Math.sin(t * 1.8 + b.userData.ph); b.children[0].rotation.x = 0.05 * Math.sin(t * 2.6 + b.userData.ph); }
      for (const g of isl) g.position.y = g.userData.y + Math.sin(t * 0.4 + g.userData.ph) * 1.2;
      clouds.rotation.y += dt * 0.004;
    });
  },
};

// ── Yıldız Kolezyumu: gladiator colosseum ──
BUILDERS.arena = {
  R: 28, seed: 1010,
  build(k) {
    const R = k.R, GR = R + 1.2;
    const sun = [-0.55, 0.22, 0.8];
    makeSky(k, { top: '#0d1a44', horizon: '#ff8045', bottom: '#3a2030', exp: 0.45, stars: 0.035, neb: 0.1, nebA: '#3a1a60', nebB: '#602a40',
      sunDir: sun, sunColor: '#ffd090', sunSize: 0.0035, sunGlow: 0.55 });
    k.scene.fog = new THREE.Fog('#5a3a4a', 70, 280);
    makeLights(k, { hemi: ['#ffe4c4', '#3a2a20', 0.85], key: ['#ffd2a0', 1.9, [-0.5, 0.85, 0.45]], rim: ['#6a8cff', 0.75, [0.6, 0.4, -0.6]] });
    makeGround(k, {
      GR, color: '#c2a070', rough: 0.95,
      base: (D) => {
        fillBase(D, '#c4a172');
        speckle(D, D.S * 14, ['#a8875a', '#d8b888', '#b89466', '#8a6c48'], 1, 3, 0.06, 0.35);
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
      for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < w; x += 64) { g.fillStyle = `hsl(28,${18 + k.rnd() * 10}%,${46 + k.rnd() * 14}%)`; g.fillRect(x + 2, y + 2, 60, 28); }
    }, { repeat: [40, 1.5] }));
    // arena wall (inner face)
    const wallH = 4.5;
    k.mesh(new THREE.CylinderGeometry(GR + 0.3, GR + 0.3, wallH, 96, 1, true), std(blockTex ? '#ffffff' : '#a88a6e', { rough: 0.9, map: blockTex, side: THREE.BackSide }), { pos: [0, wallH / 2, 0], receive: true });
    k.mesh(new THREE.TorusGeometry(GR + 0.5, 0.35, 4, 96), darkStone, { pos: [0, wallH, 0], rot: [Math.PI / 2, 0, 0] });
    // stepped stands
    const steps = 10, depth = 1.7, rise = 1.15, pts = [];
    let rr = GR + 0.6, hh = wallH;
    pts.push(new THREE.Vector2(rr, hh));
    for (let i = 0; i < steps; i++) { hh += rise; pts.push(new THREE.Vector2(rr, hh)); rr += depth; pts.push(new THREE.Vector2(rr, hh)); }
    pts.push(new THREE.Vector2(rr, hh + 3));
    const stands = new THREE.LatheGeometry(pts, k.q(48, 72, 96));
    k.mesh(stands, std('#a08468', { rough: 0.9, side: THREE.DoubleSide }), { receive: true });
    const outerR = rr;
    k.mesh(new THREE.CylinderGeometry(outerR, outerR + 2, hh + 3 + 4, 48, 1, true), stone, { pos: [0, (hh + 3 - 4) / 2, 0] });
    // crowd (bobbing)
    const crowdN = k.q(160, 400, 800);
    const crowd = [];
    const crowdPal = ['#c83a30', '#3a5ac8', '#e0c040', '#2a9a5a', '#e8e0d0', '#7a3ac0', '#e07a30', '#303038'];
    for (let i = 0; i < crowdN; i++) {
      const row = Math.floor(k.rnd() * steps), a = k.rnd() * TAU;
      // leave the two gate sectors empty
      if (Math.abs(Math.cos(a)) < 0.08 && row < 4) { i--; continue; }
      const r = GR + 0.6 + depth * (row + 0.5), y = wallH + rise * (row + 1);
      crowd.push({ a, r, y, ph: k.rnd() * 6, sp: k.r(4, 9), c: k.pick(crowdPal) });
    }
    const crowdMesh = k.inst(new THREE.BoxGeometry(0.5, 0.95, 0.4).translate(0, 0.48, 0), std('#ffffff', { rough: 0.9 }), crowdN, (i, d) => {
      const C = crowd[i], [x, z] = ringXZ(C.r, C.a); d.position.set(x, C.y, z); d.rotation.y = C.a + Math.PI; return C.c;
    }, { dynamic: true });
    const heads = k.inst(new THREE.SphereGeometry(0.17, 6, 4), std('#ffffff', { rough: 0.8 }), crowdN, (i, d) => {
      const C = crowd[i], [x, z] = ringXZ(C.r, C.a); d.position.set(x, C.y + 1.1, z); return k.pick(['#e8c0a0', '#c08a60', '#8a5a3a', '#f0d0b8']);
    }, { dynamic: true });
    // colonnade on top
    const colN = k.q(24, 36, 48);
    k.inst(new THREE.CylinderGeometry(0.5, 0.6, 6, 10).translate(0, 3, 0), stone, colN, (i, d) => {
      const a = (i / colN) * TAU, [x, z] = ringXZ(outerR - 0.8, a); d.position.set(x, hh, z);
    });
    k.inst(new THREE.BoxGeometry(1, 1, 1.4), stone, colN, (i, d) => {
      const a = ((i + 0.5) / colN) * TAU, [x, z] = ringXZ(outerR - 0.8, a); d.position.set(x, hh + 6.5, z); d.rotation.y = a + Math.PI / 2; d.scale.set((TAU * (outerR - 0.8)) / colN + 0.8, 1, 1);
    });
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
      // crowd: update half per frame to keep the CPU cost low on phones
      const half = frame & 1, n = crowd.length;
      for (let i = half; i < n; i += 2) {
        const C = crowd[i], j = Math.max(0, Math.sin(t * C.sp + C.ph)) * 0.18, [x, z] = ringXZ(C.r, C.a);
        _d.position.set(x, C.y + j, z); _d.rotation.set(0, C.a + Math.PI, 0); _d.scale.set(1, 1, 1); _d.updateMatrix();
        crowdMesh.setMatrixAt(i, _d.matrix);
        _d.position.y += 1.1; _d.updateMatrix(); heads.setMatrixAt(i, _d.matrix);
      }
      crowdMesh.instanceMatrix.needsUpdate = true; heads.instanceMatrix.needsUpdate = true;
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
