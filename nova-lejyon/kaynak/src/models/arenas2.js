// src/models/arenas2.js — v2 battle arenas for NOVA LEJYON (agent: arenas-2)
// Five procedural arenas, same return shape as v1 buildArena (src/models/arenas.js):
//   gemi    — Dev uzay gemisi güvertesi (turrets, escort fighters, shield dome, engine exhaust)
//   lab     — Gizli laboratuvar (specimen tubes, robot arms, holo consoles, warning beacons)
//   harabe  — Yıkılmış şehir (rain, lightning, fires, smoke columns, wrecked cars)
//   gezegen — Yabancı gezegen (two moons, swaying alien plants, geysers, floating rocks, colored fog)
//   tapinak — Antik tapınak (invented-god statues, torches, glowing runes, waterfall)
//
// export const ARENAS2 = { [id]: { id, name, desc } }
// export function buildArena2(id, quality='high') → { id, name, scene, bounds:{radius}, spawnPoints, heroSpawn, update(dt,t), dispose() }
//
// Notes for other modules:
//  - Play area is a disc centred at the origin, ground at y=0, radius 24-27 m. No prop stands inside bounds.radius
//    (overhead props are ≥ 12 m high). 10 spawnPoints (enemies mostly at +Z), heroSpawn at -Z.
//  - scene.userData.grade = { exposure, contrast, saturation, tint:'#hex', vignette, bloom:{strength,radius,threshold} }
//    (hint for render-v2 colour grading; safe to ignore). scene.userData.weather = 'rain'|'spores'|'embers'|'dust'|null.
//  - Celestial bodies use a compressed far-depth trick; distant props reach ~240 m: camera.far ≥ 400 recommended.
//  - No DOM access at import. Canvas textures are only made in the browser (Node gets plain colours).
import * as THREE from 'three';
import { getGroundMaps } from './textures.js';

const TAU = Math.PI * 2;

export const ARENAS2 = {
  gemi:    { id: 'gemi',    name: 'Amiral Gemisi Güvertesi', desc: 'Yıldızlar arasında süzülen dev bir savaş gemisinin açık güvertesi. Taretler döner, refakat avcıları kalkanın ötesinde vızıldar.' },
  lab:     { id: 'lab',     name: 'Gizli Laboratuvar',       desc: 'Yerin metrelerce altında, yasak deneylerin yapıldığı mühürlü bir tesis. Tüplerdeki örnekler hâlâ kıpırdıyor.' },
  harabe:  { id: 'harabe',  name: 'Yıkık Şehir',             desc: 'Savaşın yerle bir ettiği bir metropolün kavşağı. Yağmur dinmiyor, yangınlar sönmüyor, gök durmadan gürlüyor.' },
  gezegen: { id: 'gezegen', name: 'Yabancı Gezegen',         desc: 'İki ayın aydınlattığı renkli sisli bir dünya. Işıldayan bitkiler nefes alır gibi salınıyor, gayzerler fışkırıyor.' },
  tapinak: { id: 'tapinak', name: 'Kadim Tapınak',           desc: 'Unutulmuş tanrıların dev heykelleriyle çevrili tapınak avlusu. Rünler parlıyor, şelalenin uğultusu meşalelere karışıyor.' },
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
const ringXZ = (r, a) => [Math.sin(a) * r, Math.cos(a) * r];
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// cheap deterministic 2D value-ish noise for terrain vertices (JS side)
const jsNoise = (x, z) => Math.sin(x * 0.11 + Math.sin(z * 0.07) * 2.1) * Math.cos(z * 0.093 + Math.sin(x * 0.05) * 1.7) * 0.6
  + Math.sin(x * 0.31 + z * 0.27) * 0.25 + Math.sin(x * 0.71 - z * 0.63) * 0.15;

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
    console.warn('[arenas2] canvas texture failed', e);
    return null;
  }
}

function std(color, o = {}) {
  return new THREE.MeshStandardMaterial({
    color, roughness: o.rough ?? 0.8, metalness: o.metal ?? 0.1,
    emissive: o.emissive ?? '#000000', emissiveIntensity: o.ei ?? 1,
    flatShading: !!o.flat, transparent: !!o.transparent, opacity: o.opacity ?? 1,
    side: o.side ?? THREE.FrontSide, map: o.map ?? null, emissiveMap: o.emissiveMap ?? null,
    vertexColors: !!o.vc, depthWrite: o.depthWrite ?? true,
  });
}

function basic(color, o = {}) {
  return new THREE.MeshBasicMaterial({
    color, transparent: !!o.transparent || o.opacity != null || !!o.additive, opacity: o.opacity ?? 1,
    blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: o.depthWrite ?? !o.additive,
    side: o.side ?? THREE.FrontSide, toneMapped: false, fog: o.fog ?? true, map: o.map ?? null,
  });
}

const GLSL_NOISE = /* glsl */`
float h31(vec3 p){ p = fract(p*0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vnoise(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h31(i), h31(i+vec3(1.,0.,0.)), f.x), mix(h31(i+vec3(0.,1.,0.)), h31(i+vec3(1.,1.,0.)), f.x), f.y),
             mix(mix(h31(i+vec3(0.,0.,1.)), h31(i+vec3(1.,0.,1.)), f.x), mix(h31(i+vec3(0.,1.,1.)), h31(i+vec3(1.,1.,1.)), f.x), f.y), f.z); }
float fbm3(vec3 p){ float v = 0.0; float a = 0.5; for(int i=0;i<4;i++){ v += a*vnoise(p); p = p*2.03 + 1.7; a *= 0.5; } return v; }
`;

// Pushes a vertex just in front of the sky dome (keeps relative depth) so celestial props never far-clip.
const GLSL_SKYDEPTH = /* glsl */`
  float nzc = clamp(gl_Position.z / gl_Position.w, -1.0, 1.0);
  gl_Position.z = (0.9997 + nzc * 0.0001) * gl_Position.w;
`;

// per-instance pseudo-random seed (from the instance's world position) — shared by several instanced shaders
const GLSL_INST_SEED = /* glsl */`
  #ifdef USE_INSTANCING
    vSeed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233)) + instanceMatrix[3].y * 3.7) * 43758.5453);
  #else
    vSeed = 0.37;
  #endif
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
    shadows: quality === 'high', hi: quality === 'high', d: mulberry(seed ^ 0x5bd1e995),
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
  // InstancedMesh: fill(i, dummy) sets the dummy transform and may return a colour.
  k.inst = (geo, mat, n, fill, o = {}) => {
    n = Math.max(1, n | 0);
    const im = new THREE.InstancedMesh(geo, mat, n);
    for (let i = 0; i < n; i++) {
      _d.position.set(0, 0, 0); _d.rotation.set(0, 0, 0, 'XYZ'); _d.scale.set(1, 1, 1);
      const c = fill(i, _d);
      _d.updateMatrix();
      im.setMatrixAt(i, _d.matrix);
      if (typeof c === 'string' || typeof c === 'number' || (c && c.isColor)) im.setColorAt(i, _c.set(c));
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = !!o.cast && k.shadows;
    im.receiveShadow = !!o.receive && k.shadows;
    if (o.order != null) im.renderOrder = o.order;
    if (o.dynamic) { im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }
    else im.computeBoundingSphere();
    (o.parent || scene).add(im);
    return im;
  };
  k.on = (fn) => k.updaters.push(fn);
  return k;
}

// Hierarchical "rig" whose parts are drawn as instanced meshes (one draw call per part type).
// Nodes live in a detached Object3D tree; build() bakes matrices, sync() re-bakes after animating nodes.
function makeRig(k) {
  const root = new THREE.Object3D();
  const groups = new Map();
  const node = (parent, o = {}) => {
    const n = new THREE.Object3D();
    if (o.pos) n.position.set(o.pos[0], o.pos[1], o.pos[2]);
    if (o.rot) n.rotation.set(o.rot[0], o.rot[1], o.rot[2]);
    if (o.scale != null) typeof o.scale === 'number' ? n.scale.setScalar(o.scale) : n.scale.set(o.scale[0], o.scale[1], o.scale[2]);
    (parent || root).add(n);
    return n;
  };
  return {
    root, node,
    part(key, parent, o = {}) {
      const n = node(parent, o);
      if (!groups.has(key)) groups.set(key, { nodes: [], colors: [], im: null });
      const g = groups.get(key); g.nodes.push(n); g.colors.push(o.color ?? null);
      return n;
    },
    build(specs, { dynamic = false } = {}) {
      root.updateMatrixWorld(true);
      for (const [key, g] of groups) {
        const s = specs[key];
        if (!s || !g.nodes.length) continue;
        const im = new THREE.InstancedMesh(s.geo, s.mat, g.nodes.length);
        g.nodes.forEach((n, i) => { im.setMatrixAt(i, n.matrixWorld); if (g.colors[i] != null) im.setColorAt(i, _c.set(g.colors[i])); });
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
        im.castShadow = !!s.cast && k.shadows; im.receiveShadow = !!s.receive && k.shadows;
        if (dynamic) { im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); } else im.computeBoundingSphere();
        k.scene.add(im); g.im = im;
      }
      return this;
    },
    sync() {
      root.updateMatrixWorld(true);
      for (const g of groups.values()) {
        if (!g.im) continue;
        const ns = g.nodes;
        for (let i = 0; i < ns.length; i++) g.im.setMatrixAt(i, ns[i].matrixWorld);
        g.im.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

// ───────────────────────────────────────────── shared pieces ─────────────────────────────────────────────

// Gradient sky dome: stars, nebula, sun disc + glow, optional fbm clouds and lightning flash.
function makeSky(k, s) {
  const u = {
    uTop: { value: col(s.top) }, uHor: { value: col(s.horizon) }, uBot: { value: col(s.bottom ?? s.horizon) },
    uExp: { value: s.exp ?? 0.6 }, uStars: { value: s.stars ?? 0 }, uStarScale: { value: s.starScale ?? 170 },
    uNebA: { value: col(s.nebA ?? '#000000') }, uNebB: { value: col(s.nebB ?? '#000000') }, uNeb: { value: s.neb ?? 0 },
    uSunDir: { value: new THREE.Vector3(...(s.sunDir ?? [0, 1, 0])).normalize() }, uSunCol: { value: col(s.sunColor ?? '#000000') },
    uSunSize: { value: s.sunSize ?? 0.002 }, uGlow: { value: s.sunGlow ?? 0.3 },
    uCloud: { value: s.cloud ?? 0 }, uCloudCol: { value: col(s.cloudColor ?? '#808080') }, uCloudLit: { value: col(s.cloudLit ?? s.cloudColor ?? '#a0a0a0') },
    uFlash: { value: 0 }, uFlashCol: { value: col(s.flashColor ?? '#c8d8ff') },
  };
  const mat = shaderMat(k, {
    uniforms: u, depthWrite: false, side: THREE.BackSide,
    vertex: /* glsl */`varying vec3 vDir;
      void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p; gl_Position.z = p.w * 0.99999; }`,
    fragment: /* glsl */`
      uniform vec3 uTop, uHor, uBot, uNebA, uNebB, uSunCol, uSunDir, uCloudCol, uCloudLit, uFlashCol;
      uniform float uExp, uStars, uStarScale, uNeb, uSunSize, uGlow, uTime, uCloud, uFlash;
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
        float sd = dot(d, normalize(uSunDir));
        float cloudMask = 0.0;
        if (uCloud > 0.0) {
          vec2 cp = d.xz / (max(h, 0.0) + 0.18);
          float n = fbm3(vec3(cp * 0.9 + vec2(uTime * 0.012, uTime * 0.005), uTime * 0.01));
          float n2 = fbm3(vec3(cp * 2.3 - vec2(uTime * 0.02, 0.0), 4.0));
          cloudMask = smoothstep(0.35, 0.75, n * 0.75 + n2 * 0.35) * uCloud * smoothstep(-0.05, 0.12, h);
          vec3 cc = mix(uCloudCol, uCloudLit, clamp(pow(max(sd, 0.0), 6.0) + n2 * 0.4, 0.0, 1.0));
          cc += uFlashCol * uFlash * (0.4 + 0.8 * n2);
          c = mix(c, cc, cloudMask);
        }
        if (uStars > 0.0) {
          vec3 sp = d * uStarScale;
          vec3 cell = floor(sp);
          float r = h31(cell);
          vec3 off = vec3(h31(cell + 11.1), h31(cell + 23.7), h31(cell + 37.3)) - 0.5;
          float dist = length(fract(sp) - 0.5 - off * 0.6);
          float star = smoothstep(0.13, 0.0, dist) * step(1.0 - uStars, r);
          float tw = 0.55 + 0.45 * sin(uTime * (1.0 + r * 3.0) + r * 60.0);
          c += vec3(0.9, 0.95, 1.0) * star * tw * (0.45 + r) * up * (1.0 - cloudMask);
        }
        c += uSunCol * (smoothstep(1.0 - uSunSize, 1.0 - uSunSize * 0.5, sd) * (1.0 - cloudMask * 0.85) + pow(max(sd, 0.0), 24.0) * uGlow);
        c += uFlashCol * uFlash * 0.25 * up;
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
    const sc = key.shadow.camera, e = R + 8;
    sc.left = -e; sc.right = e; sc.top = e; sc.bottom = -e; sc.near = 1; sc.far = 150;
    sc.updateProjectionMatrix();
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.03;
  }
  const rim = new THREE.DirectionalLight(L.rim[0], L.rim[1]);
  rim.position.set(...L.rim[2]).normalize().multiplyScalar(50);
  scene.add(rim);
  // high: a soft, shadowless fill opposite the key so shadowed sides keep colour and form instead of going flat
  let fill = null;
  if (k.hi && L.fill) {
    fill = new THREE.DirectionalLight(L.fill[0], L.fill[1]);
    fill.position.set(...L.fill[2]).normalize().multiplyScalar(40);
    scene.add(fill);
  }
  return { hemi, key, rim, fill };
}

function drawCtx(g, S, GR, k) {
  const sc = S / (2 * GR);
  return { g, S, GR, R: k.R, rnd: k.rnd, k: sc, c: S / 2, X: (x) => S / 2 + x * sc, m: (v) => v * sc };
}

// Ground disc: large-scale painted layout (map + emissive map, 1:1 to world XZ) + a fine tiled detail bump map.
function makeGround(k, cfg) {
  const GR = cfg.GR;
  const S = k.q(512, 1024, 1024);
  let map = null, emi = null, bump = null, rough = null;
  // medium/high: tiled ground material from textures.js (normal + detail albedo + roughness multiplier) replaces the bump.
  // cfg.tile = { kind, m (metres per repeat), align (true: a tile border passes through the centre, matching the painted
  // grid), ns (normalScale), amt (detail-albedo/roughness strength), polar:{ course, slab } (high only: radial courses) }
  const T = cfg.tile && k.quality !== 'low' && (!cfg.tile.polar || k.hi) ? cfg.tile : null;
  let tileMaps = null;
  if (T) {
    const rep = (2 * GR) / T.m;
    tileMaps = getGroundMaps(T.kind, { quality: k.hi ? 'high' : 'medium', repeat: T.polar ? 1 : rep });
    if (tileMaps) {
      const off = T.align && !T.polar ? Math.ceil(0.5 * rep) - 0.5 * rep : 0;
      for (const t of [tileMaps.map, tileMaps.normalMap, tileMaps.roughnessMap]) { t.offset.set(off, off); if (T.polar) t.channel = 1; k.tex(t); }
    }
  }
  const polar = T && tileMaps && T.polar ? T.polar : null;
  if (cfg.base) map = k.tex(canvasTex(S, S, (g) => cfg.base({ ...drawCtx(g, S, GR, k), polar })));
  if (cfg.glow) emi = k.tex(canvasTex(S, S, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, S, S); cfg.glow(drawCtx(g, S, GR, k)); }));
  if (k.hi && cfg.roughness) rough = k.tex(canvasTex(S / 2, S / 2, (g) => { g.fillStyle = '#d0d0d0'; g.fillRect(0, 0, S / 2, S / 2); cfg.roughness({ ...drawCtx(g, S / 2, GR, k), rnd: k.d }); }, { srgb: false }));
  if (tileMaps && !k.hi && hasDOM()) {
    // medium used to paint the bump with the layout RNG: replay that painter on a no-op context so k.rnd advances exactly as
    // before and the medium prop layout stays identical
    const bs = 256, noop = () => {}, grad = { addColorStop: noop };
    const g = new Proxy({}, { get: (t, p) => (p in t ? t[p] : (p === 'createLinearGradient' || p === 'createRadialGradient') ? () => grad : noop), set: (t, p, v) => { t[p] = v; return true; } });
    (cfg.detail || defaultDetail)({ g, S: bs, rnd: k.rnd, m: (v) => v * bs / (cfg.detailM ?? 3), c: bs / 2 });
  }
  if (k.quality !== 'low' && !tileMaps) {
    const bs = k.hi ? 512 : 256, rep = Math.max(4, Math.round(GR / (cfg.detailM ?? 3)));
    bump = k.tex(canvasTex(bs, bs, (g) => {
      g.fillStyle = '#808080'; g.fillRect(0, 0, bs, bs);
      const D = { g, S: bs, rnd: k.hi ? k.d : k.rnd, m: (v) => v * bs / (cfg.detailM ?? 3), c: bs / 2 };
      (cfg.detail || defaultDetail)(D);
    }, { repeat: [rep, rep], srgb: false }));
  }
  const mat = std(map ? '#ffffff' : cfg.color, {
    rough: cfg.rough ?? 0.85, metal: cfg.metal ?? 0.05, map, emissiveMap: emi,
    emissive: emi ? '#ffffff' : (cfg.emissive ?? '#000000'), ei: cfg.ei ?? 1,
  });
  if (bump) { mat.bumpMap = bump; mat.bumpScale = (cfg.bumpScale ?? 0.6) * (k.hi ? 1.25 : 1); }
  if (rough) { mat.roughnessMap = rough; mat.roughness = 1; }
  if (tileMaps) groundDetailMat(mat, tileMaps, T.ns ?? tileMaps.normalScale, T.amt ?? 1);
  const g = polar ? courseGeometry(GR, polar.course, polar.slab) : new THREE.CircleGeometry(GR, k.q(48, 72, 96));
  if (!polar) g.rotateX(-Math.PI / 2);
  const m = k.mesh(g, mat, { receive: true });
  m.name = 'ground';
  return m;
}
// Ground material detail: the tiled normal map goes in the normalMap slot; the tile's grey albedo multiplier and its
// roughness are sampled with the normal map's UV transform and multiplied in (so the 1:1 painted layout map and the high
// preset's painted roughness keep their slots). One shared program for every arena (customProgramCacheKey).
function groundDetailMat(mat, maps, ns, amt) {
  mat.normalMap = maps.normalMap;
  mat.normalScale.set(ns, ns);
  mat.bumpMap = null;
  const uA = { value: maps.map }, uR = { value: maps.roughnessMap }, uAmt = { value: amt };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uDetA = uA; sh.uniforms.uDetR = uR; sh.uniforms.uDetAmt = uAmt;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uDetA;\nuniform sampler2D uDetR;\nuniform float uDetAmt;')
      .replace('#include <map_fragment>', '#include <map_fragment>\n#ifdef USE_NORMALMAP\n  diffuseColor.rgb *= mix(vec3(1.0), texture2D(uDetA, vNormalMapUv).rgb, uDetAmt);\n#endif')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n#ifdef USE_NORMALMAP\n  roughnessFactor *= mix(1.0, texture2D(uDetR, vNormalMapUv).g, uDetAmt);\n#endif');
  };
  mat.customProgramCacheKey = () => 'nlA2GroundDetail';
  mat.userData.detailMaps = maps;
  mat.needsUpdate = true;
  return mat;
}

// Radial stone courses (high only): one ring strip per course so a polar uv1 can wrap seamlessly — every course holds a whole
// number of tiles (4 slabs each, as textures.js 'stone' lays them out) and the tile rows land exactly on the course joints.
// uv (channel 0) stays planar 1:1 like CircleGeometry so the painted layout map lines up unchanged.
function courseGeometry(GR, course, slab) {
  const pos = [], nor = [], uv = [], uv1 = [], idx = [];
  const nC = Math.ceil(GR / course);
  for (let c = 0; c < nC; c++) {
    const r0 = c * course, r1 = Math.min(GR, (c + 1) * course), rm = (r0 + r1) / 2;
    const tiles = Math.max(1, Math.round((TAU * Math.max(rm, course * 0.5)) / (slab * 4))), M = Math.max(16, tiles * 8);
    const base = pos.length / 3;
    for (let j = 0; j <= M; j++) {
      const a = (j / M) * TAU, ca = Math.cos(a), sa = Math.sin(a);
      for (const r of [r0, r1]) {
        const x = ca * r, z = sa * r;              // angle measured like the canvas painter: atan2(z, x)
        pos.push(x, 0, z); nor.push(0, 1, 0);
        uv.push(x / (2 * GR) + 0.5, -z / (2 * GR) + 0.5);
        uv1.push((j / M) * tiles, r / (course * 4));
      }
    }
    for (let j = 0; j < M; j++) { const a = base + j * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('uv1', new THREE.Float32BufferAttribute(uv1, 2));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}
// tiles per course of courseGeometry (so the painted layout can place its blocks on the same joints)
const courseTiles = (r0, r1, course, slab) => Math.max(1, Math.round((TAU * Math.max((r0 + r1) / 2, course * 0.5)) / (slab * 4)));

function defaultDetail(D) {
  const { g, S, rnd } = D;
  for (let i = 0; i < S * 6; i++) { const v = 90 + rnd() * 80; g.fillStyle = `rgb(${v},${v},${v})`; g.globalAlpha = 0.35; g.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 2, 1 + rnd() * 2); }
  g.globalAlpha = 1;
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
function hazardRing(D, rM, wM, n, c1, c2) {
  const { g } = D;
  g.lineWidth = D.m(wM);
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * TAU; g.strokeStyle = i % 2 ? c1 : c2;
    g.beginPath(); g.arc(D.c, D.c, D.m(rM), a0, a0 + TAU / n); g.stroke();
  }
}

// Visual boundary: glowing torus at R + chevron markers + soft additive fence fading upwards.
function makeEdge(k, color, { wall = true, height = 2.2, y = 0.03, markers = true, op = 0.45 } = {}) {
  const R = k.R;
  const ring = k.mesh(new THREE.TorusGeometry(R, 0.06, 6, k.q(64, 96, 128)), basic(color), { rot: [Math.PI / 2, 0, 0], pos: [0, y + 0.02, 0] });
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
      uniforms: { uColor: { value: col(color) }, uOp: { value: op } }, additive: true, side: THREE.DoubleSide,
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

// GPU-animated particles in a wrapping box (no per-frame CPU work). streak>0 → vertical rain streaks.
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
      uColor2: { value: col(o.color2 ?? o.color ?? '#ffffff') }, uOp: { value: o.opacity ?? 1 }, uStreak: { value: o.streak ?? 0 },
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
    fragment: /* glsl */`uniform vec3 uColor; uniform vec3 uColor2; uniform float uOp; uniform float uStreak; varying float vA; varying float vS;
      void main(){
        vec2 q = gl_PointCoord - 0.5;
        q.x *= 1.0 + uStreak * 9.0;
        float d = length(q);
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

// Rising plumes (smoke, steam, mist, geysers) from fixed source points — one draw call for all sources.
// burst>0: each source erupts with that period (s) instead of streaming continuously.
function plumes(k, o) {
  const src = o.sources;
  if (!src || !src.length) return null;
  const per = Math.max(1, o.perSource | 0), n = src.length * per;
  const pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const s = src[i % src.length];
    pos[i * 3] = s[0]; pos[i * 3 + 1] = s[1]; pos[i * 3 + 2] = s[2];
    seed[i] = k.rnd();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const m = shaderMat(k, {
    uniforms: {
      uHeight: { value: o.height ?? 8 }, uSpread: { value: o.spread ?? 1.5 }, uRate: { value: o.rate ?? 0.15 }, uSize: { value: o.size ?? 0.6 },
      uBurst: { value: o.burst ?? 0 }, uWind: { value: new THREE.Vector2(...(o.wind ?? [0.2, 0.1])) },
      uColor: { value: col(o.color ?? '#808080') }, uColor2: { value: col(o.color2 ?? o.color ?? '#808080') }, uOp: { value: o.opacity ?? 0.5 },
    },
    additive: !!o.additive, transparent: true, depthWrite: false,
    vertex: /* glsl */`attribute float aSeed; uniform float uTime; uniform float uHeight; uniform float uSpread; uniform float uRate; uniform float uSize;
      uniform float uBurst; uniform vec2 uWind;
      varying float vA; varying float vL;
      void main(){
        float life = fract(uTime * uRate * (0.8 + 0.4 * fract(aSeed * 9.1)) + aSeed * 7.13);
        float env = 1.0;
        if (uBurst > 0.0) {
          float ph = fract(uTime / uBurst + fract(position.x * 0.131 + position.z * 0.071));
          env = smoothstep(0.0, 0.06, ph) * smoothstep(0.55, 0.3, ph);
        }
        float ang = aSeed * 61.0 + life * 2.5;
        vec3 p = position;
        float sp = uSpread * (0.2 + life) * fract(aSeed * 3.7 + 0.31);
        p.x += cos(ang) * sp + uWind.x * life * life * uHeight;
        p.z += sin(ang) * sp + uWind.y * life * life * uHeight;
        p.y += life * uHeight * mix(0.2, 1.0, env);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = uSize * (0.4 + life * 1.8) * 600.0 / max(-mv.z, 0.5);
        gl_Position = projectionMatrix * mv;
        vA = smoothstep(0.0, 0.08, life) * (1.0 - life) * mix(0.05, 1.0, env);
        vL = life;
      }`,
    fragment: /* glsl */`uniform vec3 uColor; uniform vec3 uColor2; uniform float uOp; varying float vA; varying float vL;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.05, d);
        gl_FragColor = vec4(mix(uColor, uColor2, vL), a * vA * uOp);
        #include <colorspace_fragment>
      }`,
  });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  p.renderOrder = 11;
  k.scene.add(p);
  return p;
}

// Camera-facing flame billboards (instanced). Place each instance at the flame base, scale = flame size.
function flameMat(k, core = '#ffe9a0', outer = '#ff5a10', op = 1) {
  return shaderMat(k, {
    uniforms: { uCore: { value: col(core) }, uOuter: { value: col(outer) }, uOp: { value: op } }, additive: true, side: THREE.DoubleSide,
    vertex: /* glsl */`varying vec2 vUv; varying float vSeed;
      void main(){
        vUv = uv;
        ${GLSL_INST_SEED}
        #ifdef USE_INSTANCING
          vec4 wc = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          float sx = length(instanceMatrix[0].xyz); float sy = length(instanceMatrix[1].xyz);
        #else
          vec4 wc = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          float sx = 1.0; float sy = 1.0;
        #endif
        vec4 mv = viewMatrix * wc;
        mv.xy += vec2(position.x * sx, position.y * sy);
        gl_Position = projectionMatrix * mv;
      }`,
    fragment: /* glsl */`uniform float uTime; uniform vec3 uCore; uniform vec3 uOuter; uniform float uOp; varying vec2 vUv; varying float vSeed;
      ${GLSL_NOISE}
      void main(){
        vec2 p = vUv;
        float t = uTime * (1.5 + vSeed);
        float n = fbm3(vec3(p.x * 3.0, p.y * 2.6 - t * 1.9, vSeed * 10.0));
        float w = (1.0 - p.y) * 0.4 + 0.05;
        float dx = abs(p.x - 0.5 + (n - 0.5) * 0.3 * p.y);
        float body = smoothstep(w, w * 0.3, dx) * smoothstep(1.0, 0.2, p.y + (n - 0.5) * 0.4) * smoothstep(0.0, 0.07, p.y);
        float core = smoothstep(w * 0.55, 0.0, dx) * smoothstep(0.65, 0.05, p.y);
        vec3 c = mix(uOuter, uCore, core) * (1.0 + core * 0.8);
        float a = clamp(body * (0.55 + 0.7 * n), 0.0, 1.0) * uOp;
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`,
  });
}
const flameGeo = () => new THREE.PlaneGeometry(1, 1.6).translate(0, 0.8, 0);

// Holographic screen shader (instanced planes).
function holoMat(k, color) {
  return shaderMat(k, {
    uniforms: { uColor: { value: col(color) } }, additive: true, side: THREE.DoubleSide,
    vertex: /* glsl */`varying vec2 vUv; varying float vSeed;
      void main(){ vUv = uv; vec4 lp = vec4(position, 1.0);
        ${GLSL_INST_SEED}
        #ifdef USE_INSTANCING
          lp = instanceMatrix * lp;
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
}

// Chasing indicator lights: instanced small boxes; brightness travels along the ring / line by instance position.
function chaseMat(k, color, { speed = 1.2, count = 8, axis = 'ring' } = {}) {
  return shaderMat(k, {
    uniforms: { uColor: { value: col(color) }, uSpeed: { value: speed }, uCount: { value: count }, uLine: { value: axis === 'ring' ? 0 : 1 } },
    vertex: /* glsl */`uniform float uLine; varying float vPh;
      void main(){
        vec4 lp = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          vec3 ip = instanceMatrix[3].xyz;
          lp = instanceMatrix * lp;
        #else
          vec3 ip = vec3(0.0);
        #endif
        vPh = mix(atan(ip.x, ip.z) / 6.2831853, ip.z * 0.02, uLine);
        gl_Position = projectionMatrix * modelViewMatrix * lp;
      }`,
    fragment: /* glsl */`uniform float uTime; uniform vec3 uColor; uniform float uSpeed; uniform float uCount; varying float vPh;
      void main(){
        float f = fract(vPh * uCount - uTime * uSpeed);
        float b = 0.12 + pow(f, 6.0) * 2.2;
        gl_FragColor = vec4(uColor * b, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

// Lit + fogged instanced vegetation that sways with world height; tips glow (uv.y near 1).
function swayMat(k, o) {
  return shaderMat(k, {
    fog: true,
    uniforms: {
      uBase: { value: col(o.base ?? '#ffffff') }, uGlow: { value: col(o.glow ?? '#000000') }, uGlowH: { value: o.glowH ?? 0.8 },
      uSun: { value: new THREE.Vector3(...(o.sun ?? [0, 1, 0])).normalize() }, uSunCol: { value: col(o.sunCol ?? '#ffffff') },
      uAmb: { value: col(o.amb ?? '#404040') }, uSway: { value: o.sway ?? 1 }, uHang: { value: o.hang ? 1 : 0 },
    },
    vertex: /* glsl */`#include <fog_pars_vertex>
      uniform float uTime; uniform float uSway; uniform float uHang;
      varying vec3 vN; varying float vH; varying vec3 vCol; varying vec3 vW;
      void main(){
        vH = uv.y;
        #ifdef USE_INSTANCING
          vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vec3 n = mat3(modelMatrix) * mat3(instanceMatrix) * normal;
          float ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.23;
        #else
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vec3 n = mat3(modelMatrix) * normal;
          float ph = 0.0;
        #endif
        #ifdef USE_INSTANCING_COLOR
          vCol = instanceColor;
        #else
          vCol = vec3(1.0);
        #endif
        float h = max(wp.y, 0.0);
        float w = uSway * mix(h * h * 0.035, (1.0 - uv.y) * 1.5, uHang);
        wp.x += sin(uTime * 1.25 + ph) * w + sin(uTime * 3.1 + ph * 2.0) * w * 0.15;
        wp.z += cos(uTime * 1.05 + ph * 1.3) * w * 0.8;
        vN = normalize(n); vW = wp.xyz;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragment: /* glsl */`uniform vec3 uBase; uniform vec3 uGlow; uniform vec3 uSun; uniform vec3 uSunCol; uniform vec3 uAmb; uniform float uTime; uniform float uGlowH;
      varying vec3 vN; varying float vH; varying vec3 vCol; varying vec3 vW;
      #include <fog_pars_fragment>
      void main(){
        vec3 n = normalize(vN);
        vec3 v = normalize(cameraPosition - vW);
        if (dot(n, v) < 0.0) n = -n;
        float l = max(dot(n, uSun) * 0.75 + 0.25, 0.0) * 0.8 + 0.2 * max(n.y, 0.0);
        float trans = pow(max(dot(-v, uSun), 0.0), 3.0) * 0.55 * (0.4 + 0.6 * vH);
        float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
        vec3 c = uBase * vCol * (uAmb * (0.75 + 0.25 * vH) + uSunCol * (l * 0.85 + trans)) + uSunCol * uBase * rim * 0.3;
        float g = smoothstep(uGlowH, 1.0, vH);
        c += uGlow * mix(vec3(1.0), vCol, 0.5) * g * (0.75 + 0.35 * sin(uTime * 2.0 + vH * 6.0 + vCol.r * 9.0));
        gl_FragColor = vec4(c, 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// Moon / planet body with craters or bands (sky-depth trick).
function moonMat(k, o) {
  return shaderMat(k, {
    uniforms: { uA: { value: col(o.a) }, uB: { value: col(o.b) }, uAtm: { value: col(o.atm) }, uBands: { value: o.bands ?? 0 },
      uLight: { value: new THREE.Vector3(...o.light).normalize() }, uCr: { value: o.craters ?? 1 } },
    vertex: /* glsl */`varying vec3 vN; varying vec3 vP; varying vec3 vV;
      void main(){ vN = normalize(mat3(modelMatrix) * normal); vP = normalize(position); vec4 wp = modelMatrix * vec4(position, 1.0); vV = cameraPosition - wp.xyz;
        vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition; ${GLSL_SKYDEPTH} }`,
    fragment: /* glsl */`uniform vec3 uA; uniform vec3 uB; uniform vec3 uAtm; uniform vec3 uLight; uniform float uBands; uniform float uCr; uniform float uTime;
      varying vec3 vN; varying vec3 vP; varying vec3 vV;
      ${GLSL_NOISE}
      void main(){
        vec3 n = normalize(vN);
        float m = fbm3(vP * 3.5 + vec3(0.0, uTime * 0.002, 0.0));
        vec3 c = mix(uA, uB, m);
        if (uBands > 0.0) c = mix(c, uB * 1.2, (sin(vP.y * uBands + m * 6.0) * 0.5 + 0.5) * 0.5);
        vec3 cp = vP * 7.0; vec3 ci = floor(cp); vec3 cf = fract(cp) - 0.5;
        float hh = h31(ci);
        vec3 off = vec3(h31(ci + 3.1), h31(ci + 7.7), h31(ci + 1.3)) - 0.5;
        float d = length(cf - off * 0.45);
        float rad = 0.1 + 0.22 * hh;
        float pit = smoothstep(rad, rad * 0.6, d) * step(0.45, hh);
        float rim = (smoothstep(rad * 1.25, rad, d) - smoothstep(rad, rad * 0.8, d)) * step(0.45, hh);
        c *= 1.0 - pit * 0.35 * uCr;
        c += vec3(0.1) * rim * uCr;
        float lit = clamp(dot(n, uLight) * 1.15 + 0.06, 0.0, 1.0);
        c *= 0.035 + lit;
        float fres = pow(1.0 - abs(dot(n, normalize(vV))), 3.0);
        c += uAtm * fres * (0.2 + lit);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

// Floating glyph discs (runes, holo icons). Instanced planes, additive.
function glyphMat(k, color, color2) {
  return shaderMat(k, {
    uniforms: { uColor: { value: col(color) }, uColor2: { value: col(color2 ?? color) } }, additive: true, side: THREE.DoubleSide,
    vertex: /* glsl */`varying vec2 vUv; varying float vSeed;
      void main(){ vUv = uv; vec4 lp = vec4(position, 1.0);
        ${GLSL_INST_SEED}
        #ifdef USE_INSTANCING
          lp = instanceMatrix * lp;
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * lp; }`,
    fragment: /* glsl */`uniform float uTime; uniform vec3 uColor; uniform vec3 uColor2; varying vec2 vUv; varying float vSeed;
      void main(){
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float ang = atan(p.y, p.x);
        float ring = smoothstep(0.05, 0.0, abs(r - 0.82));
        float ring2 = smoothstep(0.03, 0.0, abs(r - 0.66)) * step(0.3, vSeed);
        float seg = floor((ang / 6.2831853 + 0.5) * 9.0);
        float on = step(0.45, fract(sin(seg * 12.9 + vSeed * 77.0) * 437.5));
        float marks = on * smoothstep(0.045, 0.0, abs(r - 0.74)) * step(0.3, fract((ang / 6.2831853 + 0.5) * 9.0));
        float bar = smoothstep(0.05, 0.0, abs(p.x)) * step(r, 0.52);
        float cross = smoothstep(0.05, 0.0, abs(p.y + 0.12 - vSeed * 0.3)) * step(abs(p.x), 0.32) * step(0.5, fract(vSeed * 3.1));
        float vee = smoothstep(0.05, 0.0, abs(abs(p.x) * 1.4 - (p.y + 0.4))) * step(r, 0.5) * step(fract(vSeed * 5.3), 0.6);
        float dot0 = smoothstep(0.1, 0.0, length(p - vec2(0.0, 0.3)));
        float g = ring + ring2 + marks + bar + cross + vee + dot0;
        float pulse = 0.65 + 0.35 * sin(uTime * 2.2 + vSeed * 30.0);
        float halo = smoothstep(1.0, 0.0, r) * 0.08;
        vec3 c = mix(uColor, uColor2, vSeed);
        float a = clamp(g * pulse + halo, 0.0, 1.0) * smoothstep(1.0, 0.92, r);
        gl_FragColor = vec4(c * 1.4, a);
        #include <colorspace_fragment>
      }`,
  });
}

function spawnLayout(R) {
  const pts = [];
  for (let i = 0; i < 8; i++) {
    const a = -1.75 + (i / 7) * 3.5;
    const r = R * (i % 2 ? 0.62 : 0.78);
    pts.push(new THREE.Vector3(Math.sin(a) * r, 0, Math.cos(a) * r));
  }
  pts.push(new THREE.Vector3(R * 0.7, 0, -R * 0.15), new THREE.Vector3(-R * 0.7, 0, -R * 0.15));
  pts.push(new THREE.Vector3(R * 0.35, 0, R * 0.45), new THREE.Vector3(-R * 0.35, 0, R * 0.45));
  return { spawnPoints: pts, heroSpawn: new THREE.Vector3(0, 0, -R * 0.45) };
}

// Displaced outer terrain ring with vertex colours (rises gently away from the arena).
function terrainRing(k, { r0, r1, segs, rings, amp, rise, y0 = -0.05, c0, c1, c2, rough = 1, flat = true }) {
  const heightAt = (x, z) => { const r = Math.hypot(x, z); return r < r0 ? y0 : y0 + smooth(r0 + 2, r0 + 30, r) * (jsNoise(x, z) * amp + (r - r0) * rise); };
  const g = new THREE.RingGeometry(r0, r1, segs, rings);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, n = p.count, colors = new Float32Array(n * 3);
  const A = col(c0), B = col(c1), C = col(c2 ?? c1);
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z);
    const f = smooth(r0 + 2, r0 + 30, r);
    const nn = jsNoise(x, z);
    const y = y0 + f * (nn * amp + (r - r0) * rise);
    p.setY(i, y);
    const t = Math.min(1, Math.max(0, nn * 0.5 + 0.5));
    _c.copy(A).lerp(B, t).lerp(C, Math.min(1, f * Math.max(0, (y - y0) / (amp + 1e-3)) * 0.6));
    colors[i * 3] = _c.r; colors[i * 3 + 1] = _c.g; colors[i * 3 + 2] = _c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  const mesh = k.mesh(g, std('#ffffff', { rough, vc: true, flat }), { receive: true });
  mesh.name = 'terrain';
  mesh.userData.heightAt = heightAt;
  return { mesh, heightAt };
}

// ───────────────────────────────────────────── v3 detail helpers (high quality only) ─────────────────────────────────────────────
// All of these are used behind `k.hi` (quality 'high') so low/medium keep their v2 budgets. They draw from k.d (a separate
// RNG) so the v2 layout of every arena stays identical on every preset.

// Volumetric-looking light cones/shafts: open cones whose brightness follows N·V (bright core, soft silhouette), fade
// along their length, near the camera and with distance; drifting dust breaks them up. One draw call for all beams.
// items: [{ pos:[x,y,z] apex, dir:[x,y,z] (towards the lit end), len, r (end radius), c:'#hex' tint×intensity }]
function volBeams(k, items, o = {}) {
  if (!items.length) return null;
  const geo = new THREE.CylinderGeometry(o.rTop ?? 0.12, 1, 1, o.segs ?? 18, 1, true).translate(0, -0.5, 0);
  const mat = shaderMat(k, {
    uniforms: { uColor: { value: col(o.color ?? '#ffffff') }, uOp: { value: o.opacity ?? 0.25 }, uFall: { value: o.falloff ?? 1.4 },
      uDust: { value: o.dust ?? 0.6 }, uFade: { value: o.fade ?? 0.004 }, uInt: { value: 1 },
      // floor fade: beams dissolve towards the floor (no hard line where a cone meets the ground, and heroes standing in a
      // shaft are not washed out by the additive volume in front of them)
      uFloorY: { value: o.floorY ?? 0 }, uFloorH: { value: o.floorH ?? 4.5 } },
    additive: true, side: THREE.DoubleSide,
    vertex: /* glsl */`varying vec3 vN; varying vec3 vW; varying float vY; varying vec3 vCol;
      void main(){
        vY = uv.y;
        #ifdef USE_INSTANCING
          mat4 im = modelMatrix * instanceMatrix;
        #else
          mat4 im = modelMatrix;
        #endif
        #ifdef USE_INSTANCING_COLOR
          vCol = instanceColor;
        #else
          vCol = vec3(1.0);
        #endif
        vec4 wp = im * vec4(position, 1.0);
        vW = wp.xyz; vN = normalize(mat3(im) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragment: /* glsl */`uniform float uTime; uniform vec3 uColor; uniform float uOp; uniform float uFall; uniform float uDust; uniform float uFade; uniform float uInt;
      uniform float uFloorY; uniform float uFloorH;
      varying vec3 vN; varying vec3 vW; varying float vY; varying vec3 vCol;
      ${GLSL_NOISE}
      void main(){
        vec3 v = cameraPosition - vW; float dist = length(v); v /= max(dist, 1e-4);
        float ndv = abs(dot(normalize(vN), v));
        float core = ndv * ndv;
        float y = clamp(vY, 0.0, 1.0);
        float along = pow(y, uFall) * smoothstep(1.0, 0.93, y) * smoothstep(0.0, 0.08, y);
        float n = fbm3(vW * 0.32 + vec3(uTime * 0.05, -uTime * 0.22, uTime * 0.07));
        float dust = mix(1.0, 0.35 + 1.3 * n, uDust);
        float floorF = uFloorH > 0.0 ? smoothstep(uFloorY, uFloorY + uFloorH, vW.y) : 1.0;
        float a = core * along * dust * floorF * smoothstep(0.6, 6.0, dist) * exp(-dist * uFade) * uOp * uInt;
        gl_FragColor = vec4(uColor * vCol, clamp(a, 0.0, 1.0));
        #include <colorspace_fragment>
      }`,
  });
  const up = new THREE.Vector3(0, -1, 0), dv = new THREE.Vector3();
  const im = k.inst(geo, mat, items.length, (i, d) => {
    const B = items[i];
    d.position.set(B.pos[0], B.pos[1], B.pos[2]);
    dv.set(B.dir[0], B.dir[1], B.dir[2]).normalize();
    d.quaternion.setFromUnitVectors(up, dv);
    d.scale.set(B.r, B.len, B.r);
    return B.c ?? '#ffffff';
  }, { order: o.order ?? 14, dynamic: !!o.dynamic });
  _d.quaternion.identity();
  im.name = 'volBeams';
  return im;
}

// Soft drifting mist cards (cylindrical billboards, fogged, normal blending). items: [{ pos:[x,y,z] base, w, h }]
function mistCards(k, items, o = {}) {
  if (!items.length) return null;
  const mat = shaderMat(k, {
    fog: true, transparent: true, depthWrite: false,
    uniforms: { uColor: { value: col(o.color ?? '#a0a0a0') }, uColor2: { value: col(o.color2 ?? o.color ?? '#a0a0a0') }, uOp: { value: o.opacity ?? 0.35 }, uDrift: { value: o.drift ?? 0.04 } },
    vertex: /* glsl */`#include <fog_pars_vertex>
      varying vec2 vUv; varying float vSeed; varying float vDist;
      void main(){
        vUv = uv;
        ${GLSL_INST_SEED}
        #ifdef USE_INSTANCING
          vec4 wc = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          float sx = length(instanceMatrix[0].xyz); float sy = length(instanceMatrix[1].xyz);
        #else
          vec4 wc = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          float sx = 1.0; float sy = 1.0;
        #endif
        vec3 toC = cameraPosition - wc.xyz; toC.y = 0.0;
        vec3 f = normalize(toC + vec3(0.0001, 0.0, 0.0));
        vec3 right = vec3(f.z, 0.0, -f.x);
        vec3 wp = wc.xyz + right * position.x * sx + vec3(0.0, position.y * sy, 0.0);
        vDist = length(cameraPosition - wp);
        vec4 mvPosition = viewMatrix * vec4(wp, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragment: /* glsl */`uniform float uTime; uniform vec3 uColor; uniform vec3 uColor2; uniform float uOp; uniform float uDrift;
      varying vec2 vUv; varying float vSeed; varying float vDist;
      #include <fog_pars_fragment>
      ${GLSL_NOISE}
      void main(){
        vec2 p = vUv;
        float n = fbm3(vec3(p.x * 2.6 + uTime * uDrift + vSeed * 9.0, p.y * 1.6 - uTime * uDrift * 0.5, vSeed * 4.0 + uTime * 0.03));
        float m = smoothstep(0.0, 0.3, p.x) * smoothstep(1.0, 0.7, p.x) * smoothstep(0.0, 0.12, p.y) * pow(1.0 - p.y, 1.4);
        float a = m * smoothstep(0.28, 0.78, n) * uOp * smoothstep(1.5, 9.0, vDist);
        gl_FragColor = vec4(mix(uColor, uColor2, p.y + (n - 0.5) * 0.5), clamp(a, 0.0, 1.0));
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const geo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const im = k.inst(geo, mat, items.length, (i, d) => { const M = items[i]; d.position.set(M.pos[0], M.pos[1], M.pos[2]); d.scale.set(M.w, M.h, 1); }, { order: o.order ?? 7 });
  im.frustumCulled = false;
  im.name = 'mist';
  return im;
}
// ring of mist cards between r0 and r1 (outside the play disc)
function mistRing(k, n, r0, r1, w, h, y = 0, o = {}) {
  const items = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + k.d() * 0.4, [x, z] = ringXZ(r0 + (r1 - r0) * k.d(), a); items.push({ pos: [x, y + (o.yJit ?? 0) * k.d(), z], w: w * (0.7 + 0.6 * k.d()), h: h * (0.7 + 0.6 * k.d()) }); }
  return mistCards(k, items, o);
}

// Layered horizon silhouette: an open cylinder whose top edge is a procedural profile (mountains | city | spires),
// hazed towards its base, with a lit rim and optional lit windows. One draw call, ~2·segs triangles.
function backdrop(k, o) {
  const H = o.height ?? 40, r = o.r ?? 160;
  const kinds = { mount: 0, city: 1, spire: 2 };
  const mat = shaderMat(k, {
    side: THREE.BackSide,
    uniforms: { uCol: { value: col(o.color) }, uHaze: { value: col(o.haze) }, uLit: { value: col(o.lit ?? '#000000') }, uWin: { value: col(o.win ?? '#000000') },
      uKind: { value: kinds[o.kind] ?? 0 }, uSeed: { value: o.seed ?? 1.3 }, uH: { value: H }, uWinAmt: { value: o.winAmt ?? 0 },
      uHazeAmt: { value: o.hazeAmt ?? 0.3 }, uSun: { value: new THREE.Vector2(...(o.sun ?? [0, 1])).normalize() }, uRough: { value: o.rough ?? 1 } },
    vertex: /* glsl */`varying vec2 vUv; varying vec3 vW;
      void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragment: /* glsl */`uniform vec3 uCol; uniform vec3 uHaze; uniform vec3 uLit; uniform vec3 uWin; uniform float uKind; uniform float uSeed; uniform float uH;
      uniform float uWinAmt; uniform float uHazeAmt; uniform vec2 uSun; uniform float uTime; uniform float uRough;
      varying vec2 vUv; varying vec3 vW;
      ${GLSL_NOISE}
      float hs(float x){ return fract(sin(x * 127.1 + uSeed * 311.7) * 43758.5453); }
      void main(){
        float x = vUv.x; float u = x * 6.2831853;
        float prof; float winMask = 0.0;
        if (uKind < 0.5) {
          prof = 0.5 + 0.2 * sin(u * 3.0 + uSeed) + 0.11 * sin(u * 7.0 + uSeed * 2.1) + 0.05 * sin(u * 19.0 + uSeed * 3.7)
            + (fbm3(vec3(x * 60.0, uSeed, 0.5)) - 0.5) * 0.22 * uRough;
        } else if (uKind < 1.5) {
          float cols = 150.0; float ci = floor(x * cols); float r = hs(ci); float big = hs(floor(x * cols / 7.0) + 33.0);
          prof = 0.12 + 0.62 * r * r * (0.35 + 0.9 * big);
          float f = fract(x * cols);
          prof -= step(0.6, hs(ci + 9.0)) * step(f, 0.35 + 0.4 * hs(ci + 4.0)) * 0.07 * r; // broken tops
          prof += step(0.88, hs(ci + 2.0)) * step(abs(f - 0.5), 0.04) * 0.12;             // masts / antennae
          vec2 cell = vec2(floor(x * cols * 6.0), floor(vUv.y * uH / 2.2));
          float wr = fract(sin(dot(cell, vec2(12.9898, 78.233)) + uSeed) * 43758.5453);
          vec2 cf = vec2(fract(x * cols * 6.0), fract(vUv.y * uH / 2.2));
          winMask = step(0.9, wr) * step(0.25, cf.x) * step(cf.x, 0.75) * step(0.3, cf.y) * step(cf.y, 0.75)
            * (0.7 + 0.3 * sin(uTime * (0.5 + wr * 3.0) + wr * 40.0));
        } else {
          float cols = 46.0; float ci = floor(x * cols); float f = fract(x * cols); float r = hs(ci); float w = 0.12 + 0.3 * hs(ci + 7.0);
          prof = 0.22 + 0.08 * sin(u * 5.0 + uSeed) + (fbm3(vec3(x * 50.0, uSeed, 0.0)) - 0.5) * 0.1
            + max(0.0, 1.0 - abs(f - 0.5 + (hs(ci + 3.0) - 0.5) * 0.3) / w) * step(0.3, r) * (0.3 + 0.6 * r);
        }
        if (vUv.y > prof) discard;
        float hgt = clamp(vUv.y / max(prof, 0.01), 0.0, 1.0);
        vec3 c = mix(uHaze, uCol, smoothstep(0.0, 1.0, hgt) * 0.8 + 0.2);
        float face = dot(normalize(vW.xz), uSun) * 0.5 + 0.5;
        float edge = smoothstep(prof - 0.035, prof, vUv.y);
        c += uLit * edge * face;
        c += uWin * winMask * uWinAmt * (1.0 - hgt * 0.3);
        c = mix(c, uHaze, uHazeAmt);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const g = new THREE.CylinderGeometry(r, r, H, o.segs ?? 96, 1, true).translate(0, H / 2, 0);
  const m = k.mesh(g, mat, { pos: [0, o.y ?? -4, 0], rot: [0, o.rot ?? 0, 0], order: -800, noCull: true });
  m.name = 'backdrop';
  return m;
}

// Soft contact shadows / ambient occlusion blobs on the ground. items: [{ x, z, rx, rz, a (rotation), s (strength), y }]
function contactAO(k, items, o = {}) {
  if (!items.length) return null;
  const mat = shaderMat(k, {
    transparent: true, depthWrite: false, additive: !!o.additive, uniforms: { uOp: { value: o.opacity ?? 0.6 }, uColor: { value: col(o.color ?? '#000000') } },
    vertex: /* glsl */`varying vec2 vUv; varying float vS;
      void main(){ vUv = uv; vec4 lp = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          lp = instanceMatrix * lp;
        #endif
        #ifdef USE_INSTANCING_COLOR
          vS = instanceColor.r;
        #else
          vS = 1.0;
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * lp; }`,
    fragment: /* glsl */`uniform float uOp; uniform vec3 uColor; varying vec2 vUv; varying float vS;
      void main(){
        float d = length(vUv * 2.0 - 1.0);
        float a = pow(clamp(1.0 - d, 0.0, 1.0), 1.6) * uOp * vS;
        gl_FragColor = vec4(uColor, a);
        #include <colorspace_fragment>
      }`,
  });
  mat.polygonOffset = true; mat.polygonOffsetFactor = -2; mat.polygonOffsetUnits = -2;
  const geo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const im = k.inst(geo, mat, items.length, (i, d) => {
    const A = items[i]; d.position.set(A.x, A.y ?? 0.02, A.z); d.rotation.y = A.a ?? 0; d.scale.set(A.rx, 1, A.rz ?? A.rx);
    const s = Math.min(1, A.s ?? 1); return _c.setRGB(s, s, s);
  }, { order: 2 });
  im.name = 'contactAO';
  return im;
}

// Tileable surface-detail canvas (albedo multiplier + bump) for structures. kind: 'stone' | 'metal' | 'concrete' | 'rock'.
function surfaceTex(k, kind, o = {}) {
  const S = o.size ?? 256, rnd = k.d;
  const draw = (bump) => (g) => {
    const base = bump ? 128 : 236;
    g.fillStyle = `rgb(${base},${base},${base})`; g.fillRect(0, 0, S, S);
    const dots = (n, a0, a1, s0, s1, lo, hi) => { for (let i = 0; i < n; i++) { const v = lo + rnd() * (hi - lo); g.globalAlpha = a0 + rnd() * (a1 - a0); g.fillStyle = `rgb(${v},${v},${v})`; const s = s0 + rnd() * (s1 - s0); g.fillRect(rnd() * S, rnd() * S, s, s); } g.globalAlpha = 1; };
    const blot = (n, r0, r1, v, a) => { for (let i = 0; i < n; i++) { const x = rnd() * S, y = rnd() * S, r = r0 + rnd() * (r1 - r0); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${v},${v},${v},${a})`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } };
    if (kind === 'stone') {
      const rows = o.rows ?? 4, cols = o.cols ?? 2, rh = S / rows;
      blot(26, S * 0.05, S * 0.2, bump ? 150 : 200, 0.5);
      dots(S * 10, 0.05, 0.3, 1, 3, bump ? 90 : 170, bump ? 170 : 255);
      g.strokeStyle = bump ? 'rgb(40,40,40)' : 'rgb(120,112,100)'; g.lineWidth = bump ? 3 : 2;
      for (let r = 0; r < rows; r++) {
        g.beginPath(); g.moveTo(0, r * rh); g.lineTo(S, r * rh); g.stroke();
        const off = (r % 2) * (S / cols / 2);
        for (let c = 0; c <= cols; c++) { const x = (off + c * S / cols) % S; g.beginPath(); g.moveTo(x, r * rh); g.lineTo(x, (r + 1) * rh); g.stroke(); }
      }
      g.lineWidth = 1; g.strokeStyle = bump ? 'rgb(70,70,70)' : 'rgba(90,80,70,0.6)';
      for (let i = 0; i < 7; i++) { let x = rnd() * S, y = rnd() * S; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 6; j++) { x += (rnd() - 0.5) * 22; y += rnd() * 14; g.lineTo(x, y); } g.stroke(); }
      if (!bump) { const gr = g.createLinearGradient(0, S, 0, S * 0.55); gr.addColorStop(0, 'rgba(80,110,50,0.55)'); gr.addColorStop(1, 'rgba(80,110,50,0)'); g.fillStyle = gr; g.fillRect(0, S * 0.55, S, S * 0.45); }
    } else if (kind === 'metal') {
      g.globalAlpha = 0.25; for (let y = 0; y < S; y += 2) { const v = bump ? 118 + rnd() * 20 : 220 + rnd() * 30; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, S, 1); } g.globalAlpha = 1;
      const p = o.panel ?? 64;
      g.strokeStyle = bump ? 'rgb(30,30,30)' : 'rgb(140,140,145)'; g.lineWidth = 2;
      for (let y = 0; y <= S; y += p) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke(); }
      for (let y = 0; y < S; y += p) for (let x = ((y / p) % 2) * p / 2; x <= S; x += p * 2) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + p); g.stroke(); }
      g.fillStyle = bump ? 'rgb(200,200,200)' : 'rgb(255,255,255)';
      for (let y = 0; y < S; y += p) for (let x = 0; x < S; x += p) { g.fillRect(x + 4, y + 4, 2, 2); g.fillRect(x + p - 6, y + 4, 2, 2); g.fillRect(x + 4, y + p - 6, 2, 2); g.fillRect(x + p - 6, y + p - 6, 2, 2); }
      if (!bump) { blot(14, S * 0.04, S * 0.16, 150, 0.45); for (let i = 0; i < 18; i++) { const x = rnd() * S; const gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, 'rgba(120,110,100,0.35)'); gr.addColorStop(1, 'rgba(120,110,100,0)'); g.fillStyle = gr; g.fillRect(x, rnd() * S * 0.5, 1 + rnd() * 3, S * 0.5); } }
    } else { // concrete / rock
      blot(40, S * 0.04, S * 0.22, bump ? 160 : 190, 0.55);
      blot(20, S * 0.03, S * 0.12, bump ? 90 : 160, 0.5);
      dots(S * 16, 0.05, 0.35, 1, 3, bump ? 70 : 150, bump ? 190 : 255);
      g.strokeStyle = bump ? 'rgb(50,50,50)' : 'rgba(80,76,70,0.7)'; g.lineWidth = 1.5;
      for (let i = 0; i < (kind === 'rock' ? 14 : 6); i++) { let x = rnd() * S, y = rnd() * S, an = rnd() * TAU; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 7; j++) { an += (rnd() - 0.5); x += Math.cos(an) * 14; y += Math.sin(an) * 14; g.lineTo(x, y); } g.stroke(); }
      if (kind === 'concrete' && !bump) for (let i = 0; i < 14; i++) { const x = rnd() * S; g.fillStyle = 'rgba(60,56,50,0.25)'; g.fillRect(x, 0, 2 + rnd() * 4, S * (0.3 + rnd() * 0.7)); }
    }
  };
  const rep = o.repeat ?? [1, 1];
  const map = k.tex(canvasTex(S, S, draw(false), { repeat: rep }));
  const bump = k.tex(canvasTex(S, S, draw(true), { repeat: rep, srgb: false }));
  return { map, bump };
}
// put a surfaceTex on an existing std material (keeps its colour: the map is a light multiplier)
function detailMat(m, T, bumpScale = 0.8) {
  if (!m || !T || !T.map) return m;
  if (!m.map) m.map = T.map;
  if (T.bump) { m.bumpMap = T.bump; m.bumpScale = bumpScale; }
  m.needsUpdate = true;
  return m;
}

// Practical (coloured, local) point light — high only.
function practical(k, color, intensity, dist, pos, decay = 1.8) {
  const l = new THREE.PointLight(color, intensity, dist, decay);
  l.position.set(pos[0], pos[1], pos[2]); k.scene.add(l);
  return l;
}

// ───────────────────────────────────────────── arena builders ─────────────────────────────────────────────

const BUILDERS = {};

// ── Amiral Gemisi Güvertesi: giant starship deck ──
BUILDERS.gemi = {
  R: 26, seed: 1201, weather: 'dust',
  env: 0.45,
  grade: { exposure: 1.05, contrast: 1.1, saturation: 1.06, tint: '#dfe8ff', vignette: 0.35, bloom: { strength: 0.8, radius: 0.55, threshold: 0.8 }, haze: { color: '#101a3a', density: 0.0035, start: 34 } },
  build(k) {
    const R = k.R, GR = R + 8, DECK = -0.6;
    makeSky(k, { top: '#01020a', horizon: '#0b1638', bottom: '#04060f', exp: 0.5, stars: 0.09, neb: 0.4, nebA: '#3a1070', nebB: '#0a3a6a',
      sunDir: [0.6, 0.25, -0.75], sunColor: '#fff2d8', sunSize: 0.0016, sunGlow: 0.35 });
    k.scene.fog = new THREE.FogExp2('#070c1e', 0.0042);
    makeLights(k, { hemi: ['#8aa8ff', '#1a1c28', 0.7], key: ['#fff0dc', 1.75, [0.6, 0.9, -0.7]], rim: ['#3fa8ff', 1.0, [-0.6, 0.4, 0.8]], fill: ['#7a8cff', 0.35, [-0.7, 0.35, 0.6]] });
    const ground = makeGround(k, {
      GR, color: '#3a404a', rough: 0.45, metal: 0.65, detailM: 2.5, tile: { kind: 'deck', m: 2.5, align: true, ns: 0.75, amt: 0.85 },
      roughness: (D) => { // painted deck: worn plates, rough scorch, slick hydraulic spills
        fillBase(D, '#7a7a7a'); speckle(D, D.S * 4, ['#5a5a5a', '#9a9a9a'], 1, 4, 0.1, 0.4);
        blotches(D, 26, ['#d8d8d8'], 0.8, 3.5, 0.5); blotches(D, 14, ['#262626'], 0.6, 2.2, 0.6);
        circleLine(D, R * 0.4, 0.55, '#b0b0b0');
      },
      base: (D) => {
        fillBase(D, '#3c424c');
        const { g, S, rnd } = D, st = D.m(2.5);
        for (let x = D.c % st - st; x < S; x += st) for (let y = D.c % st - st; y < S; y += st) {
          const v = 52 + rnd() * 18; g.fillStyle = `rgb(${v},${v + 4},${v + 10})`; g.fillRect(x + 1, y + 1, st - 2, st - 2);
          g.fillStyle = 'rgba(190,200,215,0.45)';
          for (const [ox, oy] of [[3, 3], [st - 5, 3], [3, st - 5], [st - 5, st - 5]]) g.fillRect(x + ox, y + oy, 2, 2);
        }
        g.strokeStyle = 'rgba(10,12,16,0.85)'; g.lineWidth = 2;
        g.beginPath(); for (let p = D.c % st; p < S; p += st) { g.moveTo(p, 0); g.lineTo(p, S); g.moveTo(0, p); g.lineTo(S, p); } g.stroke();
        speckle(D, S * 6, ['#2a2f37', '#596170'], 1, 3);
        blotches(D, 22, ['#15171c', '#23262c'], 0.8, 3.5, 0.45); // scorch
        circleLine(D, R * 0.4, 0.55, '#d8b236');
        circleLine(D, R * 0.4 - 0.9, 0.12, '#d8b236', [1.1, 0.7]);
        hazardRing(D, R + 0.7, 0.8, 110, '#1a1a1a', '#d4a72a');
        g.fillStyle = 'rgba(216,178,54,0.9)'; g.font = `bold ${Math.round(D.m(3.2))}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('G-07', D.X(0), D.X(R * 0.62));
        // chevrons pointing at the centre
        for (let i = 0; i < 4; i++) {
          const a = i * TAU / 4, [x, z] = ringXZ(R * 0.6, a + Math.PI / 4);
          g.save(); g.translate(D.X(x), D.X(z)); g.rotate(-a - Math.PI / 4);
          g.fillStyle = 'rgba(216,178,54,0.75)';
          for (let j = 0; j < 3; j++) { g.beginPath(); g.moveTo(-D.m(1.2), D.m(j * 0.9)); g.lineTo(0, D.m(j * 0.9 - 0.7)); g.lineTo(D.m(1.2), D.m(j * 0.9)); g.lineTo(D.m(1.2), D.m(j * 0.9 + 0.3)); g.lineTo(0, D.m(j * 0.9 - 0.4)); g.lineTo(-D.m(1.2), D.m(j * 0.9 + 0.3)); g.fill(); }
          g.restore();
        }
      },
      glow: (D) => {
        glowOn(D, '#3fc0ff', 14);
        circleLine(D, R * 0.4 + 0.7, 0.12, '#3fc0ff');
        radialTicks(D, 48, R * 0.4 + 1.0, R * 0.4 + 1.6, 0.14, '#3fc0ff');
        glowOn(D, '#5fe8ff', 10);
        for (let i = 0; i < 64; i++) { const a = (i / 64) * TAU, [x, z] = ringXZ(R + 2.2, a); D.g.fillStyle = '#5fe8ff'; D.g.beginPath(); D.g.arc(D.X(x), D.X(z), D.m(0.12), 0, TAU); D.g.fill(); }
        glowOff(D);
      },
      detail: (D) => {
        defaultDetail(D);
        const { g, S } = D; g.strokeStyle = 'rgb(150,150,150)'; g.lineWidth = 1; g.globalAlpha = 0.5;
        for (let i = 0; i < 40; i++) { const y = (i / 40) * S; g.beginPath(); g.moveTo(0, y); g.lineTo(S, y + 3); g.stroke(); } // brushed metal
        g.globalAlpha = 1;
      },
    });
    makeEdge(k, '#4fc8ff');

    // platform rim + main hull deck below
    const hullMat = std('#2c323c', { rough: 0.55, metal: 0.7 });
    k.mesh(new THREE.CylinderGeometry(GR, GR + 0.4, -DECK + 0.02, 72, 1, true), hullMat, { pos: [0, DECK / 2, 0], receive: true });
    const plateTex = k.tex(canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#2a3039'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 64) { const v = 36 + k.rnd() * 16; g.fillStyle = `rgb(${v},${v + 5},${v + 12})`; g.fillRect(x + ((y / 32) % 2) * 32 + 1, y + 1, 62, 30); }
      g.fillStyle = 'rgba(255,190,60,0.5)'; for (let x = 0; x < w; x += 16) g.fillRect(x, 126, 8, 4);
    }, { repeat: [4, 16] }));
    const deckMat = std(plateTex ? '#ffffff' : '#262b33', { rough: 0.6, metal: 0.6, map: plateTex });
    const deckW = GR * 2 + 26;
    k.mesh(new THREE.BoxGeometry(deckW, 4, 320), deckMat, { pos: [0, DECK - 2, 20], receive: true });
    // sloped hull sides + armour ribs
    for (const s of [-1, 1]) {
      k.mesh(new THREE.BoxGeometry(30, 3, 320), hullMat, { pos: [s * (deckW / 2 + 13), DECK - 7, 20], rot: [0, 0, s * -0.45], receive: true });
    }
    const ribN = k.q(10, 16, 24);
    k.inst(new THREE.BoxGeometry(1.2, 1.6, 6), std('#3a414c', { rough: 0.5, metal: 0.75 }), ribN * 2, (i, d) => {
      const s = i % 2 ? 1 : -1, z = -120 + (Math.floor(i / 2) / ribN) * 300;
      d.position.set(s * (deckW / 2 + 0.3), DECK + 0.4, z); d.rotation.z = s * 0.2;
    }, { cast: true });
    // runway chase lights along both deck edges
    const runN = k.q(30, 50, 70);
    k.inst(new THREE.BoxGeometry(0.5, 0.12, 0.9), chaseMat(k, '#46d0ff', { speed: 0.6, count: 1, axis: 'line' }), runN * 2, (i, d) => {
      const s = i % 2 ? 1 : -1, z = -130 + (Math.floor(i / 2) / runN) * 310;
      d.position.set(s * (deckW / 2 - 2), DECK + 0.06, z);
    });

    // railing around the raised platform
    const pr = GR - 0.5, postN = k.q(28, 44, 60);
    const railMetal = std('#8792a3', { rough: 0.35, metal: 0.85 });
    k.inst(new THREE.CylinderGeometry(0.06, 0.08, 1.15, 6).translate(0, 0.575, 0), railMetal, postN, (i, d) => {
      const a = (i / postN) * TAU, [x, z] = ringXZ(pr, a); d.position.set(x, 0, z);
    }, { cast: true });
    k.mesh(new THREE.TorusGeometry(pr, 0.06, 6, k.q(72, 96, 128)), railMetal, { rot: [Math.PI / 2, 0, 0], pos: [0, 1.15, 0] });
    k.mesh(new THREE.TorusGeometry(pr, 0.035, 4, k.q(72, 96, 128)), railMetal, { rot: [Math.PI / 2, 0, 0], pos: [0, 0.6, 0] });
    const kick = k.mesh(new THREE.TorusGeometry(pr, 0.05, 4, k.q(72, 96, 128)), basic('#2fb8ff'), { rot: [Math.PI / 2, 0, 0], pos: [0, 0.08, 0] });

    // cargo containers (corrugated) in clusters between edge and rail
    const ribTex = k.tex(canvasTex(128, 64, (g, w, h) => {
      g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 8) { g.fillStyle = '#a8a8a8'; g.fillRect(x, 0, 3, h); g.fillStyle = '#f0f0f0'; g.fillRect(x + 3, 0, 1, h); }
      g.fillStyle = '#707070'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3);
      g.fillStyle = '#ffffff'; g.font = 'bold 14px sans-serif'; g.fillText('NL-' + (100 + ((k.rnd() * 899) | 0)), 10, 24);
    }));
    const contMat = std('#ffffff', { rough: 0.6, metal: 0.4, map: ribTex });
    const clusters = [0.55, 1.35, 2.2, 3.05, 3.9, 4.75, 5.6].slice(0, k.q(4, 6, 7));
    const contN = clusters.length * 3;
    k.inst(new THREE.BoxGeometry(2.4, 2.4, 5.6), contMat, contN, (i, d) => {
      const c = clusters[Math.floor(i / 3)], j = i % 3, a = c + (j - 1) * 0.07, [x, z] = ringXZ(R + 3.4 + (j === 1 ? 0.6 : 0), a);
      d.position.set(x, j === 2 ? 3.6 : 1.2, z); d.rotation.y = a + (j === 2 ? 0.25 : 0);
      if (j === 2) { const [x2, z2] = ringXZ(R + 3.4, c - 0.035); d.position.x = x2; d.position.z = z2; }
      return k.pick(['#d0582a', '#2a7ad0', '#4aa060', '#c8c8c8', '#d0a02a']);
    }, { cast: true, receive: true });

    // deck turrets (base static, head + twin barrels animated through a rig)
    const turN = k.q(2, 4, 4), turAngles = [0.3, -0.3, Math.PI * 0.62, -Math.PI * 0.62];
    k.inst(new THREE.CylinderGeometry(1.6, 2.1, 1.4, 12).translate(0, 0.7, 0), hullMat, turN, (i, d) => {
      const [x, z] = ringXZ(R + 5.5, turAngles[i]); d.position.set(x, 0, z);
    }, { cast: true });
    const tRig = makeRig(k), turrets = [];
    for (let i = 0; i < turN; i++) {
      const [x, z] = ringXZ(R + 5.5, turAngles[i]);
      const yaw = tRig.node(null, { pos: [x, 1.4, z], rot: [0, turAngles[i], 0] });
      tRig.part('head', yaw, { pos: [0, 0.75, 0] });
      const pitch = tRig.node(yaw, { pos: [0, 0.95, 0.6] });
      for (const s of [-0.45, 0.45]) tRig.part('barrel', pitch, { pos: [s, 0, 2.0], rot: [Math.PI / 2, 0, 0] });
      tRig.part('muzzle', pitch, { pos: [0, 0, 3.9] });
      turrets.push({ yaw, pitch, base: turAngles[i], ph: i * 1.9 });
    }
    tRig.build({
      head: { geo: new THREE.BoxGeometry(2.4, 1.5, 2.6), mat: std('#4a5260', { rough: 0.4, metal: 0.8 }), cast: true },
      barrel: { geo: new THREE.CylinderGeometry(0.16, 0.22, 3.6, 10), mat: railMetal, cast: true },
      muzzle: { geo: new THREE.BoxGeometry(1.4, 0.3, 0.3), mat: basic('#ff5030') },
    }, { dynamic: true });

    // command bridge superstructure (background, +Z)
    const BZ = 92;
    const towerMat = std('#323944', { rough: 0.45, metal: 0.7 });
    const towerParts = [[0, 6, 0, 28, 12, 20], [0, 16, -2, 22, 8, 16], [0, 23, -3, 15, 6, 11], [0, 28, -3, 6, 4, 6], [-13, 4, 4, 6, 8, 10], [13, 4, 4, 6, 8, 10]];
    k.inst(new THREE.BoxGeometry(1, 1, 1), towerMat, towerParts.length, (i, d) => {
      const [x, y, z, w, h, dd] = towerParts[i]; d.position.set(x, DECK + y, BZ + z); d.scale.set(w, h, dd);
    }, { cast: true });
    const winN = k.q(14, 22, 30);
    k.inst(new THREE.BoxGeometry(1, 0.6, 0.1), basic('#9fe0ff'), winN, (i, d) => {
      const row = i % 3, colI = Math.floor(i / 3), cols = Math.ceil(winN / 3), w = [24, 18, 12][row];
      d.position.set(-w / 2 + (colI + 0.5) * (w / cols), DECK + [9.5, 17.5, 23.8][row], BZ - [10.05, 10.05, 8.55][row]);
      d.scale.set(w / cols * 0.7, 1, 1);
    });
    k.inst(new THREE.CylinderGeometry(0.1, 0.2, 1, 5).translate(0, 0.5, 0), railMetal, 3, (i, d) => {
      d.position.set(-2 + i * 2, DECK + 30, BZ - 3); d.scale.set(1, 6 + i * 3, 1);
    });
    const beaconMat = basic('#ff3030');
    k.inst(new THREE.SphereGeometry(0.35, 8, 6), beaconMat, 3, (i, d) => d.position.set(-2 + i * 2, DECK + 36.2 + i * 3, BZ - 3));
    const dishG = new THREE.Group(); dishG.position.set(8, DECK + 27, BZ - 2); k.scene.add(dishG);
    k.mesh(new THREE.SphereGeometry(3, 18, 6, 0, TAU, 0, 1.0), std('#cfd6e0', { rough: 0.35, metal: 0.6, side: THREE.DoubleSide }), { parent: dishG, rot: [-1.1, 0, 0] });

    // engine nacelles along the hull sides with animated exhaust
    const nacMat = std('#262c35', { rough: 0.4, metal: 0.8 });
    const nacX = deckW / 2 + 16;
    k.inst(new THREE.CylinderGeometry(5, 6, 70, 16, 1).rotateX(Math.PI / 2), nacMat, 2, (i, d) => d.position.set(i ? nacX : -nacX, DECK - 4, -20), { cast: true });
    k.inst(new THREE.TorusGeometry(5.6, 0.5, 6, 24), std('#5a6474', { rough: 0.3, metal: 0.9 }), 6, (i, d) => {
      d.position.set(i % 2 ? nacX : -nacX, DECK - 4, -50 + Math.floor(i / 2) * 25);
    });
    const exhaustMat = shaderMat(k, {
      uniforms: { uA: { value: col('#4ad8ff') }, uB: { value: col('#c070ff') } }, additive: true, side: THREE.DoubleSide,
      vertex: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; vec4 lp = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          lp = instanceMatrix * lp;
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * lp; }`,
      fragment: /* glsl */`uniform float uTime; uniform vec3 uA; uniform vec3 uB; varying vec2 vUv;
        ${GLSL_NOISE}
        void main(){
          float along = 1.0 - vUv.y;
          float n = fbm3(vec3(vUv.x * 8.0, along * 3.0 - uTime * 6.0, 0.0));
          float rings = 0.5 + 0.5 * sin(along * 40.0 - uTime * 30.0);
          float a = pow(along, 1.6) * (0.55 + 0.45 * n) * (0.8 + 0.2 * rings);
          vec3 c = mix(uB, uA, along) * (0.6 + along);
          gl_FragColor = vec4(c, clamp(a, 0.0, 1.0) * 0.9);
          #include <colorspace_fragment>
        }`,
    });
    k.inst(new THREE.ConeGeometry(4.6, 34, 20, 1, true).translate(0, 17, 0).rotateX(Math.PI / 2), exhaustMat, 2, (i, d) => {
      d.position.set(i ? nacX : -nacX, DECK - 4, -55); d.rotation.y = Math.PI;
    });
    const enginePlume = new THREE.PointLight('#4ad8ff', 30, 70, 1.6); enginePlume.position.set(0, 8, -70); k.scene.add(enginePlume);

    // hangar crane gantry (background, -X side)
    const gantry = std('#a88a30', { rough: 0.5, metal: 0.6 });
    const [gx, gz] = ringXZ(R + 12, -1.15);
    k.inst(new THREE.BoxGeometry(0.8, 14, 0.8).translate(0, 7, 0), gantry, 4, (i, d) => d.position.set(gx + (i & 1 ? 4 : -4), DECK, gz + (i & 2 ? 6 : -6)), { cast: true });
    k.mesh(new THREE.BoxGeometry(9, 1, 13), gantry, { pos: [gx, DECK + 14.5, gz], cast: true });
    const hook = k.mesh(new THREE.BoxGeometry(1.2, 0.8, 1.2), std('#2a2a2a', { metal: 0.7, rough: 0.4 }), { pos: [gx, DECK + 9, gz] });
    const cable = k.mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 4).translate(0, -0.5, 0), std('#202020'), { pos: [gx, DECK + 14, gz] });

    // holo status screens on the rail
    const sN = k.q(2, 3, 4);
    const screenA = (i) => Math.PI + (i - (sN - 1) / 2) * 0.55;
    k.inst(new THREE.PlaneGeometry(4.2, 2.4), holoMat(k, '#58d8ff'), sN, (i, d) => {
      const a = screenA(i), [x, z] = ringXZ(R + 2.4, a); d.position.set(x, 2.6, z); d.rotation.y = a + Math.PI;
    });
    k.inst(new THREE.BoxGeometry(0.12, 2.6, 0.12).translate(0, 1.3, 0), railMetal, sN, (i, d) => {
      const a = screenA(i), [x, z] = ringXZ(R + 2.45, a); d.position.set(x, 0, z);
    });

    // floor vents with steam
    const ventPts = [];
    for (let i = 0; i < k.q(4, 6, 8); i++) { const a = (i / k.q(4, 6, 8)) * TAU + 0.9, [x, z] = ringXZ(R + 1.6, a); ventPts.push([x, 0.05, z]); }
    k.inst(new THREE.BoxGeometry(1.4, 0.08, 1.0), std('#15181c', { rough: 0.7, metal: 0.6 }), ventPts.length, (i, d) => {
      d.position.set(ventPts[i][0], 0.02, ventPts[i][2]); d.rotation.y = Math.atan2(ventPts[i][0], ventPts[i][2]);
    });
    plumes(k, { sources: ventPts, perSource: k.q(8, 14, 22), height: 3.2, spread: 0.6, rate: 0.35, size: 0.35, color: '#c8d8e8', color2: '#6a7a8a', opacity: 0.22, wind: [0.4, 0.2] });

    // planet below + ring (sky-depth)
    const planetG = new THREE.Group(); planetG.position.set(-150, -95, 230); planetG.rotation.set(0.3, 0.2, 0.35); k.scene.add(planetG);
    k.mesh(new THREE.SphereGeometry(110, 48, 32), moonMat(k, { a: '#2a5a8a', b: '#9ac8e0', atm: '#6ab8ff', light: [0.6, 0.3, -0.75], bands: 9, craters: 0 }), { parent: planetG, noCull: true });
    const ringMat = shaderMat(k, {
      uniforms: { uA: { value: col('#d8c8a8') } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertex: /* glsl */`varying float vR; void main(){ vR = length(position.xy); vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition; ${GLSL_SKYDEPTH} }`,
      fragment: /* glsl */`uniform vec3 uA; uniform float uTime; varying float vR;
        void main(){
          float t = (vR - 140.0) / 90.0;
          float b = 0.5 + 0.5 * sin(t * 70.0) * sin(t * 23.0 + 1.3);
          float a = smoothstep(0.0, 0.06, t) * smoothstep(1.0, 0.85, t) * (0.25 + 0.6 * b) * step(abs(t - 0.62), 0.6) * (1.0 - 0.7 * step(abs(t - 0.55), 0.035));
          gl_FragColor = vec4(uA * (0.5 + b * 0.6), a * 0.75);
          #include <colorspace_fragment>
        }`,
    });
    k.mesh(new THREE.RingGeometry(140, 230, 96, 1), ringMat, { parent: planetG, rot: [Math.PI / 2 - 0.2, 0, 0], noCull: true, order: -900 });

    // energy shield dome (hexagonal, faint, ripples)
    const domeMat = shaderMat(k, {
      uniforms: { uColor: { value: col('#4ab8ff') } }, additive: true, side: THREE.BackSide,
      vertex: /* glsl */`varying vec3 vP; varying vec3 vN; varying vec3 vW;
        void main(){ vP = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp; }`,
      fragment: /* glsl */`uniform float uTime; uniform vec3 uColor; varying vec3 vP; varying vec3 vN; varying vec3 vW;
        void main(){
          vec2 uv = vec2(atan(vP.x, vP.z) * 9.0, vP.y * 16.0);
          vec2 r = vec2(1.0, 1.7320508); vec2 hr = r * 0.5;
          vec2 a = mod(uv, r) - hr; vec2 b = mod(uv - hr, r) - hr;
          vec2 gv = dot(a, a) < dot(b, b) ? a : b;
          vec2 q = abs(gv);
          float hd = max(q.x * 0.5 + q.y * 0.866, q.x);
          float edge = smoothstep(0.455, 0.5, hd);
          float h = vP.y;
          float wave = smoothstep(0.08, 0.0, abs(fract(h * 1.5 - uTime * 0.12) - 0.5) - 0.42);
          float fres = pow(1.0 - abs(dot(normalize(vN), normalize(cameraPosition - vW))), 2.0);
          float a2 = (edge * (0.018 + 0.2 * wave) + fres * 0.045) * smoothstep(0.0, 0.08, h) * (1.0 - 0.6 * smoothstep(0.3, 0.9, h));
          gl_FragColor = vec4(uColor, a2);
          #include <colorspace_fragment>
        }`,
    });
    k.mesh(new THREE.SphereGeometry(78, k.q(32, 48, 64), k.q(12, 18, 24), 0, TAU, 0, Math.PI / 2), domeMat, { pos: [0, DECK - 1, 0], order: 20, noCull: true });

    // escort fighters circling outside the shield
    const fN = k.q(3, 5, 7);
    const fighterMat = std('#c8d0dc', { rough: 0.35, metal: 0.75 });
    const bodies = k.inst(new THREE.ConeGeometry(0.7, 4.2, 6).rotateX(Math.PI / 2), fighterMat, fN, () => null, { dynamic: true });
    const wings = k.inst(new THREE.BoxGeometry(5.2, 0.12, 1.4), fighterMat, fN, () => null, { dynamic: true });
    const glowsM = k.inst(new THREE.SphereGeometry(0.45, 8, 6), basic('#5ad8ff', { additive: true, opacity: 0.9 }), fN, () => null, { dynamic: true });
    const flights = Array.from({ length: fN }, (_, i) => ({ r: k.r(95, 140), y: k.r(18, 45), sp: k.r(0.12, 0.22) * (i % 2 ? 1 : -1), a: (i / fN) * TAU, ph: k.rnd() * 6 }));

    // maintenance drones hovering over the edge
    const drN = k.q(2, 4, 6);
    const drones = k.inst(new THREE.OctahedronGeometry(0.4, 0), std('#e0e6ee', { rough: 0.3, metal: 0.8, emissive: '#ffaa30', ei: 0.4 }), drN, () => null, { dynamic: true });

    particles(k, { count: k.q(60, 120, 200), half: [R + 6, 6, R + 6], vel: [0.25, 0.08, -0.6], sway: 0.5, size: 0.05, color: '#9fdcff', opacity: 0.55 });
    particles(k, { count: k.q(50, 110, 180), half: [170, 26, 170], vel: [0, 0, -26], sway: 0, size: 0.45, color: '#e8f0ff', opacity: 0.8, y0: -70 });
    particles(k, { count: k.q(30, 60, 100), half: [170, 30, 170], vel: [0, 0, -26], sway: 0, size: 0.5, color: '#cfe0ff', opacity: 0.6, y0: 48 });

    // ── v3 high-quality detail pass ──
    if (k.hi) {
      const d = k.d;
      detailMat(hullMat, surfaceTex(k, 'metal', { panel: 64, repeat: [6, 1] }), 0.9);
      detailMat(towerMat, surfaceTex(k, 'metal', { panel: 48, repeat: [2, 2] }), 0.7);
      detailMat(nacMat, surfaceTex(k, 'metal', { panel: 32, repeat: [8, 2] }), 0.7);
      // floodlight masts on the main deck, each throwing a dusty light cone onto the platform
      const mastA = [0.95, -0.95, 2.3, -2.3], mastR = GR + 1.6, mastH = 12;
      const mastMetal = std('#59616e', { rough: 0.45, metal: 0.8 });
      k.inst(new THREE.CylinderGeometry(0.16, 0.3, mastH, 8).translate(0, mastH / 2, 0), mastMetal, mastA.length, (i, dd) => {
        const [x, z] = ringXZ(mastR, mastA[i]); dd.position.set(x, DECK, z);
      }, { cast: true });
      k.inst(new THREE.BoxGeometry(2.2, 0.9, 0.8), std('#2a2f37', { rough: 0.4, metal: 0.8 }), mastA.length * 2, (i, dd) => {
        const [x, z] = ringXZ(mastR, mastA[i >> 1]); dd.position.set(x, DECK + mastH + (i & 1 ? -1.1 : 0.2), z); dd.rotation.set(0.55, mastA[i >> 1], 0);
      }, { cast: true });
      k.inst(new THREE.PlaneGeometry(1.9, 0.6), basic('#e8f4ff'), mastA.length * 2, (i, dd) => {
        const a = mastA[i >> 1], [x, z] = ringXZ(mastR - 0.42, a); dd.position.set(x, DECK + mastH + (i & 1 ? -1.1 : 0.2) - 0.2, z); dd.rotation.set(0.55, a + Math.PI, 0, 'YXZ');
      });
      const beams = [], spots = [];
      mastA.forEach((a, i) => {
        const [x, z] = ringXZ(mastR - 0.5, a), [tx, tz] = ringXZ(R * 0.42, a + (i % 2 ? -0.25 : 0.25)), y = DECK + mastH;
        const dx = tx - x, dy = 0 - y, dz = tz - z, len = Math.hypot(dx, dy, dz);
        beams.push({ pos: [x, y, z], dir: [dx, dy, dz], len: len * 1.05, r: 4.2, c: i % 2 ? '#bcd8ff' : '#ffffff' });
        if (i < 2) {
          const s = new THREE.SpotLight(i ? '#bcd4ff' : '#f2f6ff', 70, 80, 0.36, 0.7, 1.1);
          s.position.set(x, y, z); s.target.position.set(tx, 0, tz); k.scene.add(s, s.target); spots.push(s);
        }
      });
      const vb = volBeams(k, beams, { color: '#dfeaff', opacity: 0.12, falloff: 0.9, dust: 0.7, fade: 0.002, rTop: 0.08, floorH: 5 });
      // deck conduits: a pipe bundle hugging the platform rim, with clamps
      const pipeMat = std('#6b7482', { rough: 0.35, metal: 0.85 });
      k.inst(new THREE.TorusGeometry(1, 0.22, 8, 160), pipeMat, 3, (i, dd) => {
        const rr = GR + 0.7 + i * 0.5; dd.position.set(0, DECK + 0.22 + (i === 1 ? 0.1 : 0), 0); dd.rotation.x = Math.PI / 2; dd.scale.set(rr, rr, 1 + i * 0.15);
      }, { receive: true });
      const clampN = 72;
      k.inst(new THREE.BoxGeometry(0.35, 0.55, 1.9), std('#d8b236', { rough: 0.5, metal: 0.5 }), clampN, (i, dd) => {
        const a = (i / clampN) * TAU, [x, z] = ringXZ(GR + 1.2, a); dd.position.set(x, DECK + 0.25, z); dd.rotation.y = a;
      });
      // bridge greebles: antennas, vents, side light strips
      const grN = 46;
      k.inst(new THREE.BoxGeometry(1, 1, 1), towerMat, grN, (i, dd) => {
        const side = i % 4, w = d() * 2.5 + 0.6;
        if (side < 2) dd.position.set((side ? 1 : -1) * (11 + d() * 3), DECK + 2 + d() * 14, BZ - 8 + d() * 16);
        else dd.position.set(-12 + d() * 24, DECK + 12.2 + (side - 2) * 8.1, BZ - 6 + d() * 12);
        dd.scale.set(w, 0.4 + d() * 1.6, w * (0.6 + d()));
      }, { cast: true });
      k.inst(new THREE.BoxGeometry(1, 0.18, 0.1), basic('#ffb84a'), 24, (i, dd) => {
        const row = i % 6, s = i < 12 ? -1 : 1; dd.position.set(s * 14.05, DECK + 1.5 + row * 1.6, BZ - 4 + (Math.floor(i / 6) % 2) * 6); dd.rotation.y = Math.PI / 2; dd.scale.set(4, 1, 1);
      });
      // a distant escort cruiser holding station off the port bow, running lights blinking
      const cruiser = new THREE.Group(); cruiser.position.set(-150, 22, 135); cruiser.rotation.y = 0.5; k.scene.add(cruiser);
      const cParts = [[0, 0, 0, 14, 6, 60], [0, 4, -8, 9, 4, 22], [0, 7, -10, 4, 3, 8], [0, -1, 32, 9, 4, 8], [7, 0, -6, 4, 3, 30], [-7, 0, -6, 4, 3, 30], [0, 0, -34, 10, 5, 10]];
      k.inst(new THREE.BoxGeometry(1, 1, 1), towerMat, cParts.length, (i, dd) => { const [x, y, z, w, h, l] = cParts[i]; dd.position.set(x, y, z); dd.scale.set(w, h, l); }, { parent: cruiser });
      const cWin = k.inst(new THREE.BoxGeometry(0.5, 0.3, 0.1), basic('#9fe0ff'), 40, (i, dd) => {
        const s = i % 2 ? 1 : -1; dd.position.set(s * 7.05, -0.6 + (Math.floor(i / 20)) * 1.1, -26 + (Math.floor(i / 2) % 10) * 5); dd.rotation.y = Math.PI / 2;
      }, { parent: cruiser });
      k.inst(new THREE.SphereGeometry(2.4, 12, 8), basic('#6ad8ff', { additive: true, opacity: 0.85 }), 3, (i, dd) => { dd.position.set((i - 1) * 4.5, 0, -40); dd.scale.set(1, 1, 0.5); }, { parent: cruiser });
      // slow debris belt beyond the shield
      const belt = new THREE.Group(); belt.rotation.set(0.12, 0, -0.08); k.scene.add(belt);
      k.inst(new THREE.DodecahedronGeometry(1, 0), std('#4a4c55', { rough: 0.9, flat: true }), 70, (i, dd) => {
        const a = d() * TAU, rr = 190 + d() * 70; dd.position.set(Math.sin(a) * rr, -30 + d() * 60, Math.cos(a) * rr);
        dd.rotation.set(d() * 3, d() * 3, d() * 3); const s = 0.8 + d() * d() * 7; dd.scale.set(s, s * (0.5 + d() * 0.6), s);
      }, { parent: belt });
      // contact occlusion under containers, turret bases, screen posts and gantry legs
      const ao = [];
      clusters.forEach((c) => { const [x, z] = ringXZ(R + 3.6, c); ao.push({ x, z, rx: 4.6, rz: 7.0, a: c, s: 0.9 }); });
      for (let i = 0; i < turN; i++) { const [x, z] = ringXZ(R + 5.5, turAngles[i]); ao.push({ x, z, rx: 3.4, s: 0.9 }); }
      for (let i = 0; i < sN; i++) { const a = screenA(i), [x, z] = ringXZ(R + 2.45, a); ao.push({ x, z, rx: 0.9, s: 0.7 }); }
      for (const P of ventPts) ao.push({ x: P[0], z: P[2], rx: 1.4, s: 0.5 });
      contactAO(k, ao, { opacity: 0.55 });
      k.on((dt, t) => {
        const fl = 0.92 + 0.08 * Math.sin(t * 13.0) * Math.sin(t * 3.7);
        if (vb) vb.material.uniforms.uInt.value = fl;
        for (const s of spots) s.intensity = 70 * fl;
        cWin.material.color.setScalar(Math.sin(t * 1.3) > 0.9 ? 0.35 : 1);
        belt.rotation.y = t * 0.004;
        cruiser.position.y = 22 + Math.sin(t * 0.21) * 1.5;
      });
    }
    const gm = ground.material;
    k.on((dt, t) => {
      for (const T of turrets) {
        T.yaw.rotation.y = T.base + 0.9 * Math.sin(t * 0.35 + T.ph) + 0.25 * Math.sin(t * 1.3 + T.ph * 2.0);
        T.pitch.rotation.x = -0.25 - 0.3 * (0.5 + 0.5 * Math.sin(t * 0.5 + T.ph));
      }
      tRig.sync();
      for (let i = 0; i < fN; i++) {
        const F = flights[i], a = F.a + t * F.sp, x = Math.sin(a) * F.r, z = Math.cos(a) * F.r, y = F.y + Math.sin(t * 0.6 + F.ph) * 6;
        const head = a + (F.sp > 0 ? Math.PI / 2 : -Math.PI / 2), bank = F.sp > 0 ? -0.5 : 0.5;
        _d.position.set(x, y, z); _d.rotation.set(0, head, bank); _d.scale.set(1, 1, 1); _d.updateMatrix();
        bodies.setMatrixAt(i, _d.matrix); wings.setMatrixAt(i, _d.matrix);
        _d.translateZ(-2.2); _d.updateMatrix(); glowsM.setMatrixAt(i, _d.matrix);
      }
      bodies.instanceMatrix.needsUpdate = true; wings.instanceMatrix.needsUpdate = true; glowsM.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < drN; i++) {
        const a = t * 0.2 * (i % 2 ? 1 : -1) + (i / drN) * TAU, rr = R + 3 + (i % 3) * 1.5, x = Math.sin(a) * rr, z = Math.cos(a) * rr;
        _d.position.set(x, 4.5 + Math.sin(t * 1.4 + i) * 0.8, z); _d.rotation.set(0, t * 1.5 + i, 0); _d.scale.setScalar(1); _d.updateMatrix();
        drones.setMatrixAt(i, _d.matrix);
      }
      drones.instanceMatrix.needsUpdate = true;
      const blink = Math.sin(t * 2.6) > 0.55 ? 1.6 : 0.12;
      beaconMat.color.setRGB(blink, 0.06, 0.05);
      kick.material.color.setRGB(0.18, 0.72 + 0.2 * Math.sin(t * 2), 1);
      gm.emissiveIntensity = 0.85 + 0.15 * Math.sin(t * 1.7);
      dishG.rotation.y = t * 0.5;
      const hy = 9 + 3 * Math.sin(t * 0.3);
      hook.position.y = DECK + hy; cable.scale.y = Math.max(0.1, 14 - hy);
      enginePlume.intensity = 26 + 6 * Math.sin(t * 9) + 3 * Math.sin(t * 23);
    });
  },
};

// ── Gizli Laboratuvar: secret underground lab ──
BUILDERS.lab = {
  R: 24, seed: 1302, weather: null,
  env: 0.38,
  grade: { exposure: 1.0, contrast: 1.18, saturation: 1.04, tint: '#e8fff2', vignette: 0.55, bloom: { strength: 0.65, radius: 0.55, threshold: 0.86 }, haze: { color: '#08161a', density: 0.006, start: 22 } },
  build(k) {
    const R = k.R, GR = R + 3, WR = R + 10, WH = 16;
    makeSky(k, { top: '#02060a', horizon: '#0a2a2a', bottom: '#040a0a', exp: 0.6, stars: 0.06, neb: 0.25, nebA: '#0a3a2a', nebB: '#1a1040' });
    k.scene.fog = new THREE.FogExp2('#0c1817', 0.011);
    makeLights(k, { hemi: ['#a8c8c4', '#0a1012', 0.38], key: ['#eef6ff', 1.2, [0.25, 1, 0.3]], rim: ['#40ff9a', 0.95, [-0.6, 0.35, -0.7]], fill: ['#8ac0ff', 0.26, [-0.4, 0.5, 0.8]] });
    const ground = makeGround(k, {
      GR, color: '#6a7476', rough: 0.35, metal: 0.25, detailM: 1, bumpScale: 0.35, tile: { kind: 'deck', m: 2.4, align: true, ns: 0.4, amt: 0.5 },
      roughness: (D) => { // polished tiles, rough grout + stains, glossy chemical spills
        fillBase(D, '#505050'); gridLines(D, 1.2, 0.06, '#c8c8c8');
        blotches(D, 18, ['#bcbcbc'], 0.6, 2.2, 0.5); blotches(D, 10, ['#141414'], 0.8, 2.4, 0.7);
      },
      base: (D) => {
        fillBase(D, '#4e5658');
        const { g, S, rnd } = D, st = D.m(1.2);
        for (let x = D.c % st - st; x < S; x += st) for (let y = D.c % st - st; y < S; y += st) {
          const v = 100 + rnd() * 22, stain = rnd() < 0.04;
          g.fillStyle = stain ? `rgb(${v - 40},${v - 20},${v - 50})` : `rgb(${v},${v + 4},${v + 6})`;
          g.fillRect(x + 1.5, y + 1.5, st - 3, st - 3);
        }
        blotches(D, 18, ['#556a50', '#40483a', '#6a6040'], 0.6, 2.2, 0.35); // chemical stains
        { // skylight pool in the middle, falloff into shadow near the tube ring
          const rg = g.createRadialGradient(D.c, D.c, D.m(R * 0.12), D.c, D.c, D.m(R + 2));
          rg.addColorStop(0, 'rgba(210,235,228,0.22)'); rg.addColorStop(0.45, 'rgba(0,0,0,0)'); rg.addColorStop(0.8, 'rgba(0,8,8,0.3)'); rg.addColorStop(1, 'rgba(0,6,6,0.5)');
          g.fillStyle = rg; g.fillRect(0, 0, S, S);
        }
        // drain grates
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU + 0.5, [x, z] = ringXZ(R * 0.72, a);
          g.fillStyle = '#2a2e30'; g.fillRect(D.X(x) - D.m(0.7), D.X(z) - D.m(0.7), D.m(1.4), D.m(1.4));
          g.fillStyle = '#596064'; for (let j = 0; j < 6; j++) g.fillRect(D.X(x) - D.m(0.6), D.X(z) - D.m(0.6) + j * D.m(0.23), D.m(1.2), D.m(0.08));
        }
        hazardRing(D, R * 0.22, 0.6, 40, '#1c1c1c', '#d8b020');
        hazardRing(D, R + 0.8, 0.9, 120, '#1c1c1c', '#d8b020');
        g.fillStyle = 'rgba(200,40,30,0.85)'; g.font = `bold ${Math.round(D.m(1.6))}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.3, [x, z] = ringXZ(R * 0.5, a); g.save(); g.translate(D.X(x), D.X(z)); g.rotate(-a); g.fillText('TEHLİKE', 0, 0); g.restore(); }
        cracks(D, 6, 'rgba(40,40,40,0.4)', 0.03, 3, 1);
      },
      glow: (D) => {
        const { g, rnd } = D;
        glowOn(D, '#30ffa0', 12);
        g.strokeStyle = 'rgba(48,255,160,0.75)'; g.lineWidth = Math.max(1, D.m(0.07));
        for (let i = 0; i < 26; i++) { // circuit traces running outwards
          let a = rnd() * TAU, r = R * 0.25; let [x, z] = ringXZ(r, a);
          g.beginPath(); g.moveTo(D.X(x), D.X(z));
          for (let s = 0; s < 5; s++) {
            if (s % 2) { a += (rnd() - 0.5) * 0.25; } else r += 1.5 + rnd() * 2.5;
            [x, z] = ringXZ(Math.min(r, R - 0.5), a); g.lineTo(D.X(x), D.X(z));
          }
          g.stroke(); g.beginPath(); g.arc(D.X(x), D.X(z), D.m(0.15), 0, TAU); g.fillStyle = '#30ffa0'; g.fill();
        }
        circleLine(D, R * 0.22 + 0.55, 0.1, '#30ffa0');
        glowOff(D);
      },
      detail: (D) => {
        defaultDetail(D);
        const { g, S } = D; g.strokeStyle = 'rgb(40,40,40)'; g.lineWidth = 2;
        g.strokeRect(0, 0, S, S); // tile grout at 1 m pitch
      },
    });
    makeEdge(k, '#30ffa0', { op: 0.35 });

    // room shell: floor ring, panelled walls, ceiling ring with skylight
    const outerF = new THREE.RingGeometry(GR - 0.1, WR + 0.5, 64, 1); outerF.rotateX(-Math.PI / 2);
    k.mesh(outerF, std('#3a4244', { rough: 0.55, metal: 0.4 }), { pos: [0, -0.01, 0], receive: true });
    const panelTex = k.tex(canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#4a5456'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 128) { const v = 70 + k.rnd() * 18; g.fillStyle = `rgb(${v},${v + 8},${v + 8})`; g.fillRect(x + 3, y + 3, 122, 58); }
      g.fillStyle = '#2a3032'; g.fillRect(0, 190, w, 12);
      g.fillStyle = 'rgba(48,255,160,0.5)'; g.fillRect(0, 194, w, 3);
      g.fillStyle = '#c8b030'; for (let x = 0; x < w; x += 24) { g.fillRect(x, 240, 12, 16); }
    }, { repeat: [14, 1] }));
    k.mesh(new THREE.CylinderGeometry(WR, WR, WH, 64, 1, true), std(panelTex ? '#ffffff' : '#4a5456', { rough: 0.5, metal: 0.5, map: panelTex, side: THREE.BackSide }), { pos: [0, WH / 2, 0], receive: true });
    const ribN = k.q(16, 24, 32);
    k.inst(new THREE.BoxGeometry(0.8, WH, 0.9).translate(0, WH / 2, 0), std('#2c3436', { rough: 0.4, metal: 0.7 }), ribN, (i, d) => {
      const a = (i / ribN) * TAU, [x, z] = ringXZ(WR - 0.4, a); d.position.set(x, 0, z); d.rotation.y = a;
    }, { cast: true });
    const ceil = new THREE.RingGeometry(12, WR + 0.5, 64, 1); ceil.rotateX(Math.PI / 2);
    k.mesh(ceil, std('#22282a', { rough: 0.6, metal: 0.5, side: THREE.DoubleSide }), { pos: [0, WH, 0] });
    k.mesh(new THREE.CircleGeometry(12, 48).rotateX(Math.PI / 2), std('#a8e8ff', { rough: 0.05, metal: 0.2, transparent: true, opacity: 0.12, depthWrite: false }), { pos: [0, WH + 0.3, 0] });
    k.inst(new THREE.BoxGeometry(24.5, 0.3, 0.3), std('#2c3436', { metal: 0.7, rough: 0.4 }), 4, (i, d) => { d.position.set(0, WH + 0.35, 0); d.rotation.y = (i / 4) * Math.PI; });
    const lampN = k.q(12, 18, 24);
    const lampMat = basic('#d8fff0');
    k.inst(new THREE.BoxGeometry(3.2, 0.12, 0.7), lampMat, lampN, (i, d) => {
      const a = (i / lampN) * TAU, [x, z] = ringXZ(18 + (i % 2) * 6, a); d.position.set(x, WH - 0.1, z); d.rotation.y = a;
    });

    // specimen tubes: glass + glowing liquid + caps + floating silhouettes
    const tubeN = k.q(6, 8, 10), tubeA = (i) => (i / tubeN) * TAU + 0.15, tubeR = R + 3.6, tubeH = 4.4;
    const liquid = shaderMat(k, {
      uniforms: { uA: { value: col('#20ff90') }, uB: { value: col('#00a8a0') } }, transparent: true, depthWrite: false,
      vertex: /* glsl */`varying vec2 vUv; varying float vSeed; varying vec3 vN; varying vec3 vW;
        void main(){ vUv = uv; vec4 lp = vec4(position, 1.0);
          ${GLSL_INST_SEED}
          #ifdef USE_INSTANCING
            lp = instanceMatrix * lp;
          #endif
          vec4 wp = modelMatrix * lp; vW = wp.xyz; vN = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp; }`,
      fragment: /* glsl */`uniform float uTime; uniform vec3 uA; uniform vec3 uB; varying vec2 vUv; varying float vSeed; varying vec3 vN; varying vec3 vW;
        ${GLSL_NOISE}
        void main(){
          vec2 g = vec2(vUv.x * 7.0, vUv.y * 9.0 - uTime * (0.5 + vSeed * 0.4));
          vec2 cell = floor(g); vec2 f = fract(g) - 0.5;
          float rnd = fract(sin(dot(cell, vec2(12.9898, 78.233)) + vSeed * 31.0) * 43758.5453);
          float bub = step(0.62, rnd) * smoothstep(0.17, 0.08, length(f + vec2(sin(uTime * 2.0 + rnd * 9.0) * 0.12, 0.0)));
          float n = fbm3(vec3(vUv * vec2(4.0, 3.0), uTime * 0.2 + vSeed * 5.0));
          vec3 c = mix(uB, uA, vUv.y * 0.6 + n * 0.5);
          float fres = pow(1.0 - abs(dot(normalize(vN), normalize(cameraPosition - vW))), 2.0);
          c += vec3(0.7, 1.0, 0.9) * bub + uA * fres * 0.6;
          float pulse = 0.85 + 0.15 * sin(uTime * 1.7 + vSeed * 12.0);
          gl_FragColor = vec4(c * pulse, 0.62 + bub * 0.3);
          #include <colorspace_fragment>
        }`,
    });
    const tubeAt = (i, d, y) => { const a = tubeA(i), [x, z] = ringXZ(tubeR, a); d.position.set(x, y, z); return a; };
    k.inst(new THREE.CylinderGeometry(0.95, 0.95, tubeH, 20, 1, true), liquid, tubeN, (i, d) => { tubeAt(i, d, 0.9 + tubeH / 2); }, { order: 8 });
    const silh = k.inst(new THREE.CapsuleGeometry(0.32, 1.1, 4, 8), std('#0a1a14', { rough: 0.8 }), tubeN, () => null, { dynamic: true });
    k.inst(new THREE.CylinderGeometry(1.05, 1.05, tubeH, 20, 1, true), std('#bff8ff', { rough: 0.05, metal: 0.1, transparent: true, opacity: 0.18, depthWrite: false }), tubeN, (i, d) => { tubeAt(i, d, 0.9 + tubeH / 2); }, { order: 9 });
    const capMetal = std('#5c686c', { rough: 0.35, metal: 0.85 });
    k.inst(new THREE.CylinderGeometry(1.3, 1.45, 0.9, 20), capMetal, tubeN * 2, (i, d) => {
      tubeAt(i >> 1, d, i & 1 ? 0.9 + tubeH + 0.4 : 0.45);
    }, { cast: true });
    k.inst(new THREE.CylinderGeometry(0.18, 0.18, 1, 6).translate(0, 0.5, 0), capMetal, tubeN * 2, (i, d) => {
      const a = tubeAt(i >> 1, d, 0.9 + tubeH + 0.8); d.position.x += Math.cos(a) * (i & 1 ? 0.5 : -0.5); d.position.z -= Math.sin(a) * (i & 1 ? 0.5 : -0.5);
      d.scale.y = WH - (0.9 + tubeH + 0.8);
    });
    const tubeLights = [];
    for (let i = 0; i < k.q(0, 1, 2); i++) {
      const a = tubeA(Math.floor(i * tubeN / 3)), [x, z] = ringXZ(tubeR - 1.4, a);
      const l = new THREE.PointLight('#30ff98', 14, 16, 1.8); l.position.set(x, 3, z); k.scene.add(l); tubeLights.push(l);
    }

    // consoles with holo screens (between tubes)
    const conN = k.q(4, 6, 8), conA = (i) => (i / conN) * TAU + 0.15 + Math.PI / tubeN;
    k.inst(new THREE.BoxGeometry(3.2, 1.1, 1.3).translate(0, 0.55, 0), std('#384244', { rough: 0.4, metal: 0.7 }), conN, (i, d) => {
      const a = conA(i), [x, z] = ringXZ(R + 2.2, a); d.position.set(x, 0, z); d.rotation.y = a;
    }, { cast: true, receive: true });
    k.inst(new THREE.BoxGeometry(2.8, 0.05, 0.7), basic('#40ffb0'), conN, (i, d) => {
      const a = conA(i), [x, z] = ringXZ(R + 2.0, a); d.position.set(x, 1.13, z); d.rotation.set(-0.35, a, 0, 'YXZ');
    });
    k.inst(new THREE.PlaneGeometry(3.4, 1.9), holoMat(k, '#40ffb0'), conN, (i, d) => {
      const a = conA(i), [x, z] = ringXZ(R + 2.6, a); d.position.set(x, 2.5, z); d.rotation.y = a + Math.PI;
    });
    // server racks along the wall with chasing LEDs
    const rackN = k.q(10, 16, 22);
    const rackA = (i) => (i / rackN) * TAU + 0.07;
    k.inst(new THREE.BoxGeometry(1.4, 3.6, 1.0).translate(0, 1.8, 0), std('#1c2224', { rough: 0.5, metal: 0.6 }), rackN, (i, d) => {
      const a = rackA(i), [x, z] = ringXZ(WR - 1.4, a); d.position.set(x, 0, z); d.rotation.y = a;
    }, { cast: true });
    k.inst(new THREE.BoxGeometry(0.08, 0.08, 0.04), chaseMat(k, '#40ff90', { speed: 2.3, count: 31 }), rackN * 8, (i, d) => {
      const a = rackA(i >> 3) + ((i & 1) - 0.5) * 0.02, [x, z] = ringXZ(WR - 1.92, a); d.position.set(x, 0.5 + ((i >> 1) & 3) * 0.75, z); d.rotation.y = a;
    });

    // robot arms (animated rig)
    const armN = k.q(2, 3, 4), armA = (i) => (i / armN) * TAU + 0.9;
    const aRig = makeRig(k), arms = [];
    const armMetal = std('#d8a030', { rough: 0.4, metal: 0.6 }), jointM = std('#30363a', { rough: 0.35, metal: 0.85 });
    for (let i = 0; i < armN; i++) {
      const a = armA(i), [x, z] = ringXZ(R + 3.0, a);
      const base = aRig.node(null, { pos: [x, 0, z], rot: [0, a + Math.PI, 0] });
      aRig.part('base', base, { pos: [0, 0.4, 0] });
      const yaw = aRig.node(base, { pos: [0, 0.8, 0] });
      const sh = aRig.node(yaw, {});
      aRig.part('joint', sh, {});
      aRig.part('seg', sh, { pos: [0, 1.2, 0], scale: [1, 2.4, 1] });
      const el = aRig.node(sh, { pos: [0, 2.4, 0] });
      aRig.part('joint', el, { scale: 0.85 });
      aRig.part('seg', el, { pos: [0, 1.0, 0], scale: [0.8, 2.0, 0.8] });
      const wr = aRig.node(el, { pos: [0, 2.0, 0] });
      aRig.part('joint', wr, { scale: 0.6 });
      aRig.part('claw', wr, { pos: [0.18, 0.35, 0], rot: [0, 0, -0.25] });
      aRig.part('claw', wr, { pos: [-0.18, 0.35, 0], rot: [0, 0, 0.25] });
      aRig.part('tip', wr, { pos: [0, 0.5, 0] });
      arms.push({ yaw, sh, el, wr, ph: i * 2.1 });
    }
    aRig.build({
      base: { geo: new THREE.CylinderGeometry(0.7, 0.9, 0.8, 14), mat: jointM, cast: true },
      joint: { geo: new THREE.SphereGeometry(0.38, 12, 8), mat: jointM, cast: true },
      seg: { geo: new THREE.BoxGeometry(0.42, 1, 0.42), mat: armMetal, cast: true },
      claw: { geo: new THREE.BoxGeometry(0.1, 0.7, 0.22), mat: jointM, cast: true },
      tip: { geo: new THREE.SphereGeometry(0.12, 8, 6), mat: basic('#60ffc0') },
    }, { dynamic: true });

    // hanging containment core above the centre (high, never blocks play)
    const coreG = new THREE.Group(); coreG.position.set(0, 13.2, 0); k.scene.add(coreG);
    const coreMat = basic('#40ffa8');
    k.mesh(new THREE.IcosahedronGeometry(1.1, 2), coreMat, { parent: coreG });
    const cr1 = k.mesh(new THREE.TorusGeometry(2.2, 0.12, 6, 40), jointM, { parent: coreG });
    const cr2 = k.mesh(new THREE.TorusGeometry(2.7, 0.1, 6, 40), armMetal, { parent: coreG, rot: [Math.PI / 2, 0, 0] });
    k.mesh(new THREE.CylinderGeometry(0.12, 0.12, WH - 13.2, 6).translate(0, (WH - 13.2) / 2, 0), jointM, { parent: coreG });
    const coreLight = new THREE.PointLight('#40ffa8', 16, 30, 1.7); coreLight.position.set(0, 11.5, 0); k.scene.add(coreLight);

    // floor cables between props
    const cabN = k.q(8, 14, 20);
    k.inst(new THREE.TorusGeometry(1, 0.07, 5, 16, Math.PI), std('#141618', { rough: 0.7 }), cabN, (i, d) => {
      const a = k.rnd() * TAU, [x, z] = ringXZ(R + k.r(1.0, 5.5), a);
      d.position.set(x, 0.05, z); d.rotation.set(Math.PI / 2, 0, k.rnd() * TAU); d.scale.set(k.r(0.6, 1.8), k.r(0.6, 1.8), 1);
    });

    // warning beacons with sweeping light cones
    const bcN = k.q(2, 4, 4), bcA = (i) => (i / bcN) * TAU + 0.6;
    k.inst(new THREE.CylinderGeometry(0.25, 0.3, 0.4, 10), std('#300808', { emissive: '#ff2010', ei: 0.8 }), bcN, (i, d) => {
      const a = bcA(i), [x, z] = ringXZ(WR - 0.9, a); d.position.set(x, 9.5, z);
    });
    const beamGeo = new THREE.ConeGeometry(1.6, 9, 12, 1, true).translate(0, -4.5, 0).rotateZ(Math.PI / 2);
    const beams = k.inst(beamGeo, basic('#ff3020', { additive: true, opacity: 0.12, side: THREE.DoubleSide }), bcN * 2, () => null, { dynamic: true });
    const alarm = new THREE.PointLight('#ff2a10', 0, 40, 1.5); alarm.position.set(0, 9, 0); k.scene.add(alarm);

    // steam vents near the wall
    const ventPts = [];
    for (let i = 0; i < k.q(3, 5, 6); i++) { const a = (i / 6) * TAU + 0.4, [x, z] = ringXZ(R + 6.2, a); ventPts.push([x, 0.1, z]); }
    plumes(k, { sources: ventPts, perSource: k.q(10, 16, 24), height: 5, spread: 0.7, rate: 0.3, size: 0.45, color: '#c0e8dc', color2: '#5a7a70', opacity: 0.2, wind: [0.1, 0.05] });
    particles(k, { count: k.q(60, 120, 200), half: [R + 6, 6, R + 6], vel: [0.05, 0.12, 0.03], sway: 0.5, size: 0.045, color: '#80ffc8', opacity: 0.5 });

    // ── v3 high-quality detail pass ──
    if (k.hi) {
      const d = k.d;
      detailMat(capMetal, surfaceTex(k, 'metal', { panel: 128, repeat: [2, 1] }), 0.5);
      detailMat(jointM, surfaceTex(k, 'metal', { panel: 64, repeat: [1, 1] }), 0.5);
      // dusty skylight column and cold lamp cones from the ceiling
      const sky1 = volBeams(k, [{ pos: [0, WH + 0.3, 0], dir: [0, -1, 0], len: WH + 0.4, r: 11.5, c: '#d8fff4' }], { rTop: 0.96, opacity: 0.06, falloff: 0.7, dust: 0.9, fade: 0.002, segs: 40, floorY: 2.5, floorH: 6 });
      const lb = [];
      for (let i = 0; i < lampN; i += 2) { const a = (i / lampN) * TAU, [x, z] = ringXZ(18 + (i % 2) * 6, a); lb.push({ pos: [x, WH - 0.2, z], dir: [x * 0.04, -1, z * 0.04], len: WH - 0.4, r: 3.4, c: '#d8fff0' }); }
      const lampBeams = volBeams(k, lb, { rTop: 0.3, opacity: 0.07, falloff: 1.2, dust: 0.6, fade: 0.003, floorY: 1, floorH: 5 });
      // wall pipework: horizontal mains, vertical risers between the ribs, valve wheels
      const pipeM = std('#6a7478', { rough: 0.35, metal: 0.85 });
      detailMat(pipeM, surfaceTex(k, 'metal', { panel: 256, repeat: [24, 1] }), 0.3);
      k.inst(new THREE.TorusGeometry(1, 0.2, 8, 128), pipeM, 4, (i, dd) => {
        const rr = WR - 1.1 - (i === 3 ? 0.3 : 0); dd.position.set(0, [4.6, 5.15, 12.4, 13.0][i], 0); dd.rotation.x = Math.PI / 2; dd.scale.set(rr, rr, 1 + (i % 2) * 0.4);
      }, { cast: true });
      const riserN = ribN;
      k.inst(new THREE.CylinderGeometry(0.16, 0.16, WH, 8).translate(0, WH / 2, 0), pipeM, riserN, (i, dd) => {
        const a = ((i + 0.5) / riserN) * TAU, [x, z] = ringXZ(WR - 0.75, a); dd.position.set(x, 0, z);
      }, { cast: true });
      k.inst(new THREE.TorusGeometry(0.32, 0.05, 6, 16), std('#c83a2a', { rough: 0.5, metal: 0.4 }), riserN, (i, dd) => {
        const a = ((i + 0.5) / riserN) * TAU, [x, z] = ringXZ(WR - 1.02, a); dd.position.set(x, 6.4 + (i % 3) * 1.4, z); dd.rotation.y = a;
      });
      // ceiling girders + cable trays
      k.inst(new THREE.BoxGeometry(0.5, 0.9, 1), std('#2a3234', { rough: 0.5, metal: 0.7 }), 16, (i, dd) => {
        const a = (i / 16) * TAU + 0.1, rm = (12 + WR) / 2, [x, z] = ringXZ(rm, a); dd.position.set(x, WH - 0.5, z); dd.rotation.y = a; dd.scale.set(1, 1, WR - 12);
      }, { cast: true });
      // biohazard signage on the wall
      const signTex = k.tex(canvasTex(256, 128, (g, w, h) => {
        g.fillStyle = '#d8b020'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1a1a'; g.fillRect(6, 6, w - 12, h - 12);
        g.fillStyle = '#d8b020'; g.font = 'bold 26px sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
        g.fillText('BİYO-RİSK', 98, 44); g.font = 'bold 18px sans-serif'; g.fillText('SEVİYE 4', 98, 80);
        g.strokeStyle = '#d8b020'; g.lineWidth = 6; g.beginPath(); g.arc(52, 64, 30, 0, TAU); g.stroke();
        for (let j = 0; j < 3; j++) { const a = j * TAU / 3 - Math.PI / 2; g.beginPath(); g.arc(52 + Math.cos(a) * 16, 64 + Math.sin(a) * 16, 12, 0, TAU); g.stroke(); }
      }));
      const signN = 6;
      k.inst(new THREE.PlaneGeometry(4, 2), std('#ffffff', { map: signTex, emissiveMap: signTex, emissive: '#ffffff', ei: 0.25, rough: 0.6 }), signN, (i, dd) => {
        const a = (i / signN) * TAU + 0.45, [x, z] = ringXZ(WR - 0.95, a); dd.position.set(x, 8.2, z); dd.rotation.y = a + Math.PI;
      });
      // outer floor: glowing service-trench strips
      k.inst(new THREE.BoxGeometry(0.12, 0.02, 1), basic('#2aff9a'), 48, (i, dd) => {
        const a = (i / 48) * TAU, rm = (GR + WR - 2) / 2, [x, z] = ringXZ(rm, a); dd.position.set(x, 0.005, z); dd.rotation.y = a; dd.scale.set(1, 1, WR - 2 - GR);
      });
      // cold gas creeping along the floor around the tube ring
      const mist = mistRing(k, 20, R + 1, R + 8, 8, 2.2, 0, { color: '#bff8e0', color2: '#5a9a88', opacity: 0.2, drift: 0.05 });
      // contact occlusion
      const ao = [];
      for (let i = 0; i < tubeN; i++) { const [x, z] = ringXZ(tubeR, tubeA(i)); ao.push({ x, z, rx: 2.6, s: 1 }); }
      for (let i = 0; i < conN; i++) { const a = conA(i), [x, z] = ringXZ(R + 2.2, a); ao.push({ x, z, rx: 2.4, rz: 1.4, a, s: 0.8 }); }
      for (let i = 0; i < rackN; i++) { const a = rackA(i), [x, z] = ringXZ(WR - 1.4, a); ao.push({ x, z, rx: 1.3, rz: 1.0, a, s: 0.8 }); }
      for (let i = 0; i < armN; i++) { const [x, z] = ringXZ(R + 3.0, armA(i)); ao.push({ x, z, rx: 1.6, s: 0.9 }); }
      contactAO(k, ao, { opacity: 0.6 });
      k.on((dt, t) => {
        const fl = Math.sin(t * 17.0) > 0.97 ? 0.4 : 1.0;
        if (lampBeams) lampBeams.material.uniforms.uInt.value = fl;
        if (sky1) sky1.material.uniforms.uInt.value = 0.85 + 0.15 * Math.sin(t * 0.4);
      });
    }
    const gm = ground.material;
    k.on((dt, t) => {
      for (const A of arms) {
        const p = t * 0.45 + A.ph;
        A.yaw.rotation.y = 0.8 * Math.sin(p * 0.7);
        A.sh.rotation.x = -0.35 + 0.35 * Math.sin(p);
        A.el.rotation.x = 1.0 + 0.45 * Math.sin(p * 1.3 + 0.5);
        A.wr.rotation.set(0.4 * Math.sin(p * 2.1), p * 0.8, 0);
      }
      aRig.sync();
      for (let i = 0; i < tubeN; i++) {
        const a = tubeA(i), x = Math.sin(a) * tubeR, z = Math.cos(a) * tubeR;
        _d.position.set(x, 0.9 + tubeH * 0.5 + 0.18 * Math.sin(t * 0.6 + i * 1.7), z); _d.rotation.set(0.08 * Math.sin(t * 0.4 + i), t * 0.15 + i, 0.05 * Math.cos(t * 0.5 + i)); _d.scale.set(1, 1, 1); _d.updateMatrix();
        silh.setMatrixAt(i, _d.matrix);
      }
      silh.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < bcN * 2; i++) {
        const a = bcA(i >> 1), x = Math.sin(a) * (WR - 0.9), z = Math.cos(a) * (WR - 0.9);
        _d.position.set(x, 9.5, z); _d.rotation.set(0, t * 3.2 + (i & 1) * Math.PI, -0.35); _d.scale.set(1, 1, 1); _d.updateMatrix();
        beams.setMatrixAt(i, _d.matrix);
      }
      beams.instanceMatrix.needsUpdate = true;
      const al = Math.max(0, Math.sin(t * 3.2));
      alarm.intensity = 10 * al * al;
      coreG.rotation.y = t * 0.4; cr1.rotation.x = t * 0.9; cr2.rotation.y = t * 1.3;
      const cp = 0.8 + 0.25 * Math.sin(t * 2.4);
      coreMat.color.setRGB(0.25 * cp, cp * 1.2, 0.66 * cp);
      coreLight.intensity = 14 * cp;
      for (let i = 0; i < tubeLights.length; i++) tubeLights[i].intensity = 12 + 3 * Math.sin(t * 1.7 + i * 2);
      lampMat.color.setScalar(Math.sin(t * 17.0) > 0.97 ? 0.4 : 1.0);
      gm.emissiveIntensity = 0.75 + 0.25 * Math.sin(t * 1.1);
    });
  },
};

// ── Yıkık Şehir: ruined city crossroads, rain + lightning + fires ──
BUILDERS.harabe = {
  R: 26, seed: 1403, weather: 'rain',
  env: 0.42,
  grade: { exposure: 0.98, contrast: 1.2, saturation: 0.9, tint: '#e6dcd2', vignette: 0.58, bloom: { strength: 0.75, radius: 0.5, threshold: 0.8 }, haze: { color: '#3a3230', density: 0.009, start: 22 } },
  build(k) {
    const R = k.R, GR = R + 6;
    const sky = makeSky(k, { top: '#14161c', horizon: '#5a463a', bottom: '#241c18', exp: 0.55, cloud: 1, cloudColor: '#24262c', cloudLit: '#6a5040',
      sunDir: [0.3, 0.05, 1], sunColor: '#ff7a30', sunSize: 0.0, sunGlow: 0.35, flashColor: '#cfd8ff' });
    k.scene.fog = new THREE.FogExp2('#2a2524', 0.011);
    const L = makeLights(k, { hemi: ['#8a94a8', '#2a1c14', 0.44], key: ['#c4cce0', 1.15, [-0.4, 1, -0.5]], rim: ['#ff7a30', 1.05, [0.4, 0.3, 0.85]], fill: ['#7a88a8', 0.3, [0.5, 0.45, 0.6]] });
    const ground = makeGround(k, {
      GR, color: '#2e2f33', rough: 0.42, metal: 0.15, detailM: 2, tile: { kind: 'asphalt', m: 2.5, ns: 0.65, amt: 0.8 },
      roughness: (D) => { // rain-soaked asphalt: glossy puddles and wet sheen, rough gravel and lane paint
        fillBase(D, '#9a9a9a'); speckle(D, D.S * 6, ['#7a7a7a', '#c0c0c0'], 1, 3, 0.1, 0.45);
        blotches(D, 40, ['#5a5a5a'], 2, 6, 0.55); blotches(D, 34, ['#101010'], 0.8, 3.2, 0.85);
        circleLine(D, R + 1.2, 1.5, '#c8c8c8');
      },
      base: (D) => {
        fillBase(D, '#323438');
        const { g, S } = D;
        speckle(D, S * 14, ['#26272a', '#45474c', '#3a3c40', '#1e1f22'], 1, 3, 0.1, 0.4);
        // lane markings of a crossroads
        g.strokeStyle = 'rgba(220,220,210,0.7)'; g.lineWidth = D.m(0.18);
        if (g.setLineDash) g.setLineDash([D.m(3), D.m(3)]);
        g.beginPath(); g.moveTo(D.X(-GR), D.X(-3.5)); g.lineTo(D.X(GR), D.X(-3.5)); g.moveTo(D.X(-GR), D.X(3.5)); g.lineTo(D.X(GR), D.X(3.5));
        g.moveTo(D.X(-3.5), D.X(-GR)); g.lineTo(D.X(-3.5), D.X(GR)); g.moveTo(D.X(3.5), D.X(-GR)); g.lineTo(D.X(3.5), D.X(GR)); g.stroke();
        if (g.setLineDash) g.setLineDash([]);
        g.strokeStyle = 'rgba(214,170,40,0.75)'; g.lineWidth = D.m(0.15);
        g.beginPath(); for (const o of [-0.15, 0.15]) { g.moveTo(D.X(-GR), D.X(o)); g.lineTo(D.X(-9), D.X(o)); g.moveTo(D.X(9), D.X(o)); g.lineTo(D.X(GR), D.X(o)); g.moveTo(D.X(o), D.X(-GR)); g.lineTo(D.X(o), D.X(-9)); g.moveTo(D.X(o), D.X(9)); g.lineTo(D.X(o), D.X(GR)); } g.stroke();
        g.fillStyle = 'rgba(225,225,215,0.65)'; // crosswalks
        for (let i = 0; i < 8; i++) for (const [sx, sz, rot] of [[0, 1, 0], [0, -1, 0], [1, 0, 1], [-1, 0, 1]]) {
          const o = -5.6 + i * 1.6;
          if (rot) g.fillRect(D.X(sx * 10.5 - 1.4), D.X(o), D.m(2.8), D.m(0.8)); else g.fillRect(D.X(o), D.X(sz * 10.5 - 1.4), D.m(0.8), D.m(2.8));
        }
        blotches(D, 26, ['#121316', '#1a1b1e'], 0.8, 3, 0.6); // scorch & potholes
        blotches(D, 16, ['#3e4a58', '#48525e'], 1.2, 3.5, 0.45); // puddles
        cracks(D, 40, 'rgba(14,14,16,0.85)', 0.08, 6, 2);
        speckle(D, 500, ['#6a6a68', '#55524c'], 2, 6, 0.3, 0.7); // gravel bits
        circleLine(D, R + 1.2, 1.5, 'rgba(60,58,54,0.8)');
      },
      glow: (D) => {
        glowOn(D, '#ff6a20', 10);
        cracks(D, 8, 'rgba(255,110,40,0.35)', 0.05, 3, 1, 10);
        glowOff(D);
      },
      ei: 0.7,
      detail: (D) => {
        defaultDetail(D);
        const { g, S, rnd } = D;
        for (let i = 0; i < 60; i++) { const v = 60 + rnd() * 60; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.arc(rnd() * S, rnd() * S, 1 + rnd() * 3, 0, TAU); g.fill(); }
      },
    });
    makeEdge(k, '#ffb060', { op: 0.3 });

    // outer streets: rubble-strewn terrain
    const terr = terrainRing(k, { r0: GR - 0.3, r1: 220, segs: k.q(48, 72, 96), rings: k.q(8, 14, 20), amp: 0.8, rise: 0.006, c0: '#2a2826', c1: '#3c3833', c2: '#4a443c' });
    // kerbs / broken sidewalk around the plaza
    const kerbN = k.q(30, 44, 60);
    k.inst(new THREE.BoxGeometry(1, 0.3, 1.2), std('#6a6660', { rough: 0.95 }), kerbN, (i, d) => {
      const a = (i / kerbN) * TAU, [x, z] = ringXZ(GR - 0.4, a);
      d.position.set(x, 0.12 + k.r(-0.06, 0.06), z); d.rotation.set(k.r(-0.08, 0.08), a, k.r(-0.1, 0.1)); d.scale.set((TAU * (GR - 0.4)) / kerbN * k.r(0.75, 1.0), 1, 1);
    }, { cast: true, receive: true });

    // ruined buildings with window texture (some windows burning)
    const winMap = k.tex(canvasTex(128, 256, (g, w, h) => {
      g.fillStyle = '#4a4640'; g.fillRect(0, 0, w, h);
      speckle({ g, S: w, rnd: k.rnd }, 600, ['#3a3630', '#5a564e'], 1, 3);
      for (let y = 8; y < h - 6; y += 16) for (let x = 6; x < w - 6; x += 20) { g.fillStyle = k.rnd() < 0.3 ? '#08080a' : '#16171a'; g.fillRect(x, y, 12, 10); }
      g.strokeStyle = 'rgba(20,18,16,0.7)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(k.rnd() * w, 0); g.lineTo(k.rnd() * w, h); g.stroke(); }
    }));
    const winEmi = k.tex(canvasTex(128, 256, (g, w, h) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      for (let y = 8; y < h - 6; y += 16) for (let x = 6; x < w - 6; x += 20) if (k.rnd() < 0.08) { g.fillStyle = k.pick(['#ff6a20', '#ff9a40', '#ffc070']); g.globalAlpha = 0.6 + 0.4 * k.rnd(); g.fillRect(x, y, 12, 10); }
      g.globalAlpha = 1;
    }));
    const bldMat = std(winMap ? '#ffffff' : '#4a4640', { rough: 0.9, metal: 0.05, map: winMap, emissiveMap: winEmi, emissive: winEmi ? '#ffffff' : '#000000', ei: 1.2 });
    const boxGeo = new THREE.BoxGeometry(1, 1, 1); boxGeo.translate(0, 0.5, 0);
    { const uv = boxGeo.attributes.uv; for (let i = 8; i < 16; i++) uv.setXY(i, 0.02, 0.01); }
    const bN = k.q(16, 26, 36);
    const blds = [];
    for (let i = 0; i < bN; i++) {
      // keep the four street corridors open so the crossroads reads
      let a = (i / bN) * TAU + k.r(-0.05, 0.05);
      const q = ((a % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2);
      if (q < 0.18) a += 0.2; else if (q > Math.PI / 2 - 0.18) a -= 0.2;
      const r = k.r(GR + 9, GR + 28), [x, z] = ringXZ(r, a);
      blds.push({ x, z, a, w: k.r(8, 14), d: k.r(8, 13), h: k.r(10, 34), lean: k.r(-0.04, 0.04) });
    }
    const bldIM = k.inst(boxGeo, bldMat, bN, (i, d) => {
      const B = blds[i]; d.position.set(B.x, terr.heightAt(B.x, B.z) - 0.8, B.z); d.rotation.set(B.lean, B.a + k.r(-0.2, 0.2), B.lean * 0.5); d.scale.set(B.w, B.h, B.d);
    }, { cast: true, receive: true });
    // broken top slabs, tilted floors and rebar
    const concrete = std('#5a5650', { rough: 0.95, flat: true });
    k.inst(new THREE.BoxGeometry(1, 1, 1), concrete, bN * 2, (i, d) => {
      const B = blds[i >> 1], s = i & 1 ? 1 : -1;
      d.position.set(B.x + s * B.w * 0.2, B.h - 0.6 + (i & 1) * 1.2, B.z); d.rotation.set(k.r(-0.5, 0.5), B.a, k.r(-0.6, 0.6)); d.scale.set(B.w * k.r(0.35, 0.6), 0.5, B.d * k.r(0.5, 0.9));
    }, { cast: true });
    k.inst(new THREE.CylinderGeometry(0.05, 0.05, 1, 4).translate(0, 0.5, 0), std('#4a2a1a', { rough: 0.7, metal: 0.6 }), bN * 5, (i, d) => {
      const B = blds[Math.floor(i / 5)];
      d.position.set(B.x + k.r(-B.w, B.w) * 0.4, B.h - 0.5, B.z + k.r(-B.d, B.d) * 0.4); d.rotation.set(k.r(-0.4, 0.4), 0, k.r(-0.4, 0.4)); d.scale.set(1, k.r(1.5, 4), 1);
    });
    // distant silhouettes
    k.inst(boxGeo, std('#1a1918', { rough: 1 }), k.q(20, 36, 50), (i, d) => {
      const a = k.rnd() * TAU, [x, z] = ringXZ(k.r(110, 200), a); d.position.set(x, -2, z); d.rotation.y = k.rnd() * 3; d.scale.set(k.r(12, 26), k.r(20, 70), k.r(12, 26));
    });

    // wrecked cars, rubble, barriers, bent lamp posts
    const carN = k.q(5, 8, 11);
    const cars = Array.from({ length: carN }, (_, i) => {
      const a = (i / carN) * TAU + k.r(-0.15, 0.15), [x, z] = ringXZ(R + k.r(2.2, 5), a);
      return { x, z, a: a + k.r(-0.8, 0.8), roll: k.rnd() < 0.25 ? k.r(1.2, 1.7) * (k.rnd() < 0.5 ? -1 : 1) : k.r(-0.12, 0.12), c: k.pick(['#5a3a2a', '#3a3a3e', '#6a5a4a', '#2a3a4a', '#7a2a22']) };
    });
    const carMat = std('#ffffff', { rough: 0.7, metal: 0.45 });
    const carPose = (C, d, ox, oy, oz) => {
      d.position.set(C.x, 0.75, C.z); d.rotation.set(0, C.a, C.roll);
      d.translateX(ox); d.translateY(oy); d.translateZ(oz);
    };
    k.inst(new THREE.BoxGeometry(1.9, 0.75, 4.3), carMat, carN, (i, d) => { carPose(cars[i], d, 0, 0, 0); return cars[i].c; }, { cast: true, receive: true });
    k.inst(new THREE.BoxGeometry(1.7, 0.65, 2.2), carMat, carN, (i, d) => { carPose(cars[i], d, 0, 0.68, -0.2); return _c.set(cars[i].c).multiplyScalar(0.6); }, { cast: true });
    k.inst(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 10).rotateZ(Math.PI / 2), std('#141414', { rough: 0.9 }), carN * 4, (i, d) => {
      carPose(cars[i >> 2], d, (i & 1 ? 1 : -1) * 0.95, -0.4, (i & 2 ? 1 : -1) * 1.4);
    });
    const rubN = k.q(40, 80, 130);
    k.inst(new THREE.DodecahedronGeometry(1, 0), concrete, rubN, (i, d) => {
      const a = k.rnd() * TAU, near = i % 3 !== 0, r = near ? R + k.r(0.8, 5) : R + k.r(5, 18), s = near ? k.r(0.2, 0.8) : k.r(0.6, 2.2);
      const [x, z] = ringXZ(r, a); d.position.set(x, s * 0.25, z); d.rotation.set(k.rnd() * 3, k.rnd() * 3, k.rnd() * 3); d.scale.set(s, s * k.r(0.4, 0.9), s * k.r(0.7, 1.2));
      return k.pick(['#6a665e', '#5a5650', '#7a7468', '#4a4844']);
    }, { cast: true, receive: true });
    const barN = k.q(6, 10, 14);
    k.inst(new THREE.CylinderGeometry(0.25, 0.45, 0.9, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 3.6).translate(0, 0.45, 0), std('#8a8680', { rough: 0.9 }), barN, (i, d) => {
      const a = (i / barN) * TAU + 0.3, [x, z] = ringXZ(R + 1.4, a); d.position.set(x, 0, z); d.rotation.set(0, a + Math.PI / 2 + k.r(-0.4, 0.4), k.rnd() < 0.2 ? 1.3 : 0);
    }, { cast: true, receive: true });
    const lampN = k.q(4, 6, 8);
    const poleMat = std('#3a3c40', { rough: 0.5, metal: 0.7 });
    const lamps = Array.from({ length: lampN }, (_, i) => ({ a: (i / lampN) * TAU + Math.PI / lampN, bend: k.r(-0.3, 0.3) }));
    k.inst(new THREE.CylinderGeometry(0.1, 0.14, 7, 6).translate(0, 3.5, 0), poleMat, lampN, (i, d) => {
      const [x, z] = ringXZ(R + 3.4, lamps[i].a); d.position.set(x, 0, z); d.rotation.set(lamps[i].bend, lamps[i].a, 0);
    }, { cast: true });
    const lampHeads = k.inst(new THREE.BoxGeometry(0.5, 0.2, 1.2), std('#202224', { emissive: '#ffd890', ei: 0 }), lampN, (i, d) => {
      const [x, z] = ringXZ(R + 3.4, lamps[i].a); d.position.set(x, 0, z); d.rotation.set(lamps[i].bend, lamps[i].a, 0); d.translateY(7); d.translateZ(-0.5);
    });

    // fallen billboard with a flickering broken sign
    const signTex = k.tex(canvasTex(512, 128, (g, w, h) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      g.font = 'bold 64px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = '#ff4a30'; g.shadowBlur = 18; g.fillStyle = '#ff8a70'; g.fillText('ŞEHİR MERKEZİ', w / 2, h / 2);
      g.globalCompositeOperation = 'destination-out'; g.lineWidth = 10; g.beginPath(); g.moveTo(w * 0.62, 0); g.lineTo(w * 0.7, h); g.stroke(); g.globalCompositeOperation = 'source-over';
    }));
    const signMat = basic(signTex ? '#ffffff' : '#ff6a50', { map: signTex, additive: true, side: THREE.DoubleSide });
    const [bx, bz] = ringXZ(GR + 6, 0.35);
    const board = new THREE.Group(); board.position.set(bx, 0, bz); board.rotation.set(0, 0.35 + Math.PI, 0); k.scene.add(board);
    k.mesh(new THREE.BoxGeometry(12.6, 3.6, 0.3), std('#26282c', { rough: 0.8, metal: 0.5 }), { parent: board, pos: [0, 5.2, 0.2], rot: [0, 0, -0.18], cast: true });
    k.mesh(new THREE.PlaneGeometry(12, 3), signMat, { parent: board, pos: [0, 5.2, 0], rot: [0, Math.PI, -0.18] });
    k.inst(new THREE.BoxGeometry(0.3, 6, 0.3).translate(0, 3, 0), poleMat, 2, (i, d) => { d.position.set(i ? 4.5 : -4.5, 0, 0.4); d.rotation.z = i ? 0.25 : -0.05; }, { parent: board, cast: true });

    // fires (camera-facing flames), lights, smoke columns, embers
    const firePts = [];
    for (let i = 0; i < carN; i += 2) firePts.push([cars[i].x, 1.1, cars[i].z, k.r(1.1, 1.8)]);
    for (let i = 0; i < k.q(2, 4, 6); i++) { const a = k.rnd() * TAU, [x, z] = ringXZ(R + k.r(3, 8), a); firePts.push([x, 0.2, z, k.r(0.8, 1.5)]); }
    for (let i = 0; i < k.q(2, 3, 5); i++) { const B = blds[(i * 5 + 2) % bN]; firePts.push([B.x * 0.94, B.h * 0.6, B.z * 0.94, k.r(2.5, 4)]); }
    const fMat = flameMat(k, '#fff0b0', '#ff4a10');
    k.inst(flameGeo(), fMat, firePts.length * 2, (i, d) => {
      const F = firePts[i >> 1], s = F[3] * (i & 1 ? 0.6 : 1);
      d.position.set(F[0] + (i & 1 ? 0.35 : 0), F[1], F[2] + (i & 1 ? -0.2 : 0)); d.scale.set(s, s * (i & 1 ? 1.2 : 1), s);
    }, { order: 12 });
    const fireLights = [];
    for (let i = 0; i < k.q(1, 2, 3) && i < firePts.length; i++) {
      const F = firePts[i];
      const l = new THREE.PointLight('#ff7a30', 22, 22, 1.7); l.position.set(F[0], F[1] + 1.5, F[2]); k.scene.add(l); fireLights.push(l);
    }
    plumes(k, { sources: firePts.map((F) => [F[0], F[1] + F[3] * 1.2, F[2]]), perSource: k.q(10, 18, 26), height: 22, spread: 2.5, rate: 0.07, size: 1.6,
      color: '#3a3430', color2: '#16151a', opacity: 0.55, wind: [0.5, 0.25] });
    plumes(k, { sources: firePts.map((F) => [F[0], F[1] + 0.3, F[2]]), perSource: k.q(4, 8, 12), height: 7, spread: 1.2, rate: 0.4, size: 0.08,
      color: '#ffc060', color2: '#ff3a00', opacity: 1, additive: true, wind: [0.3, 0.1] });

    // rain + mist + lightning bolt
    particles(k, { count: k.q(350, 800, 1400), half: [R + 6, 9, R + 6], vel: [0.8, -16, 0.4], sway: 0.05, size: 0.18, streak: 1, color: '#b8c4d4', opacity: 0.45, additive: false });
    particles(k, { count: k.q(20, 40, 70), half: [R + 6, 2, R + 6], vel: [0.4, 0.05, 0.2], sway: 1.5, size: 1.6, color: '#6a6c70', opacity: 0.12, additive: false });
    const boltN = 22, boltPos = new Float32Array(boltN * 3);
    const boltGeo = new THREE.BufferGeometry(); boltGeo.setAttribute('position', new THREE.BufferAttribute(boltPos, 3));
    const bolt = new THREE.Line(boltGeo, new THREE.LineBasicMaterial({ color: '#dde6ff', transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
    bolt.frustumCulled = false; bolt.visible = false; k.scene.add(bolt);
    const makeBolt = () => {
      const a = k.rnd() * TAU, r = k.r(90, 160);
      let x = Math.sin(a) * r, z = Math.cos(a) * r, y = 120;
      for (let i = 0; i < boltN; i++) {
        boltPos[i * 3] = x; boltPos[i * 3 + 1] = y; boltPos[i * 3 + 2] = z;
        x += k.r(-5, 5); z += k.r(-5, 5); y -= 120 / (boltN - 1);
      }
      boltGeo.attributes.position.needsUpdate = true;
    };
    makeBolt();

    // ── v3 high-quality detail pass ──
    if (k.hi) {
      const d = k.d, tmp = new THREE.Object3D();
      detailMat(concrete, surfaceTex(k, 'concrete', { repeat: [1, 1] }), 1.2);
      detailMat(poleMat, surfaceTex(k, 'metal', { panel: 256, repeat: [1, 3] }), 0.4);
      if (bldMat.map) { const T = surfaceTex(k, 'concrete', { repeat: [2, 4] }); bldMat.bumpMap = T.bump; bldMat.bumpScale = 1.4; bldMat.needsUpdate = true; }
      // layered skyline: a nearer ruined block line and a far, hazier one, both with a few burning windows
      backdrop(k, { kind: 'city', r: 150, height: 60, y: -3, color: '#191717', haze: '#3a302a', lit: '#5a2a14', sun: [0.3, 1], win: '#ff7a30', winAmt: 1.2, hazeAmt: 0.35, seed: 2.1 });
      backdrop(k, { kind: 'city', r: 228, height: 95, y: -6, color: '#262220', haze: '#3e3430', lit: '#6a3418', sun: [0.3, 1], win: '#ff9a50', winAmt: 0.7, hazeAmt: 0.6, seed: 5.7, rot: 0.8 });
      // floor ledges on the ruins (read the real building transforms back so ledges follow their yaw/lean)
      const mB = new THREE.Matrix4(), mL = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3();
      k.inst(boxGeo, concrete, bN * 3, (i, dd) => {
        const B = blds[(i / 3) | 0], f = [0.28, 0.52, 0.76][i % 3];
        bldIM.getMatrixAt((i / 3) | 0, mB);
        mL.compose(v0.set(0, f, 0), q0.identity(), v1.set(1 + 0.9 / B.w, 0.32 / B.h, 1 + 0.9 / B.d));
        mB.multiply(mL); mB.decompose(dd.position, dd.quaternion, dd.scale);
      }, { cast: true, receive: true });
      // sagging, partly snapped power lines between the lamp posts
      const tops = lamps.map((Lp) => { const [x, z] = ringXZ(R + 3.4, Lp.a); tmp.position.set(x, 0, z); tmp.rotation.set(Lp.bend, Lp.a, 0); tmp.updateMatrix(); return new THREE.Vector3(0, 6.6, 0).applyMatrix4(tmp.matrix); });
      const seg = [];
      for (let i = 0; i < tops.length; i++) {
        const A = tops[i], B = tops[(i + 1) % tops.length], snapped = i % 3 === 2;
        for (const off of [0, 0.35]) {
          const n = 12, sag = 2.4 + off * 2;
          for (let j = 0; j < n; j++) {
            const t0 = j / n, t1 = (j + 1) / n;
            if (snapped && t0 >= 0.5) { // broken: hangs down from A
              const hx = A.x + (B.x - A.x) * 0.5, hz = A.z + (B.z - A.z) * 0.5;
              seg.push(hx, A.y - sag * 0.9 - off, hz, hx + 0.3, 0.4, hz + 0.2); break;
            }
            const p0 = [A.x + (B.x - A.x) * t0, A.y + (B.y - A.y) * t0 - sag * 4 * t0 * (1 - t0) - off, A.z + (B.z - A.z) * t0];
            const p1 = [A.x + (B.x - A.x) * t1, A.y + (B.y - A.y) * t1 - sag * 4 * t1 * (1 - t1) - off, A.z + (B.z - A.z) * t1];
            seg.push(...p0, ...p1);
          }
        }
      }
      const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
      const wires = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#0c0c0e' })); wires.frustumCulled = false; k.scene.add(wires);
      const sparkAt = tops.length > 2 ? tops[2] : tops[0];
      const sparkP = [sparkAt.x + (tops[3 % tops.length].x - sparkAt.x) * 0.5 + 0.3, 0.5, sparkAt.z + (tops[3 % tops.length].z - sparkAt.z) * 0.5 + 0.2];
      plumes(k, { sources: [sparkP, sparkP], perSource: 24, height: 1.6, spread: 1.4, rate: 1.4, size: 0.05, burst: 2.3, color: '#e8f4ff', color2: '#ffb040', opacity: 1, additive: true, wind: [0, 0] });
      const sparkL = practical(k, '#bfd8ff', 0, 10, [sparkP[0], 1.0, sparkP[2]], 2);
      // rain splashes on the plaza
      const splashMat = shaderMat(k, {
        additive: true, uniforms: { uColor: { value: col('#c8d4e4') } },
        vertex: /* glsl */`varying vec2 vUv; varying float vSeed;
          void main(){ vUv = uv; vec4 lp = vec4(position, 1.0);
            ${GLSL_INST_SEED}
            #ifdef USE_INSTANCING
              lp = instanceMatrix * lp;
            #endif
            gl_Position = projectionMatrix * modelViewMatrix * lp; }`,
        fragment: /* glsl */`uniform float uTime; uniform vec3 uColor; varying vec2 vUv; varying float vSeed;
          void main(){
            float tt = uTime * (1.6 + vSeed) + vSeed * 17.0;
            float cyc = floor(tt); float ph = fract(tt);
            vec2 c = vec2(0.5) + (vec2(fract(sin(cyc * 12.9 + vSeed * 7.0) * 437.5), fract(sin(cyc * 7.3 + vSeed * 3.0) * 917.1)) - 0.5) * 0.5;
            float dd = length(vUv - c);
            float ring = smoothstep(0.035, 0.0, abs(dd - ph * 0.32)) * (1.0 - ph) * (1.0 - ph);
            float drop = smoothstep(0.05, 0.0, dd) * smoothstep(0.25, 0.0, ph);
            gl_FragColor = vec4(uColor, clamp(ring * 0.55 + drop * 0.8, 0.0, 1.0));
            #include <colorspace_fragment>
          }`,
      });
      k.inst(new THREE.PlaneGeometry(1.4, 1.4).rotateX(-Math.PI / 2), splashMat, 140, (i, dd) => {
        const a = d() * TAU, rr = Math.sqrt(d()) * (R + 5); dd.position.set(Math.sin(a) * rr, 0.03, Math.cos(a) * rr);
      }, { order: 9 });
      // sweeping searchlights beyond the ruins
      const sl = [{ pos: [-118, 2, 150], ph: 0 }, { pos: [140, 2, 165], ph: 2.2 }, { pos: [-175, 2, -60], ph: 4.1 }];
      const sBeams = volBeams(k, sl.map((S) => ({ pos: S.pos, dir: [0, 1, 0], len: 230, r: 11, c: '#dfe8ff' })), { rTop: 0.05, opacity: 0.11, falloff: 0.55, dust: 0.35, fade: 0.0035, dynamic: true, order: 4, floorH: 6 });
      // low drifting smoke over the streets
      mistRing(k, 26, R + 2, R + 18, 12, 3.5, 0, { color: '#4a4440', color2: '#2a2624', opacity: 0.32, drift: 0.06 });
      // contact occlusion + warm fire bounce on the ground
      const ao = [];
      for (const C of cars) ao.push({ x: C.x, z: C.z, rx: 1.9, rz: 3.0, a: C.a, s: 1 });
      for (let i = 0; i < barN; i++) { const a = (i / barN) * TAU + 0.3, [x, z] = ringXZ(R + 1.4, a); ao.push({ x, z, rx: 2.2, rz: 0.9, a: a + Math.PI / 2, s: 0.7 }); }
      for (const Lp of lamps) { const [x, z] = ringXZ(R + 3.4, Lp.a); ao.push({ x, z, rx: 0.6, s: 0.8 }); }
      contactAO(k, ao, { opacity: 0.62 });
      const fireGlow = contactAO(k, firePts.filter((F) => F[1] < 1.5).flatMap((F) => [{ x: F[0], z: F[2], rx: F[3] * 3.2, s: 1, y: 0.04 }, { x: F[0] * 0.9, z: F[2] * 0.9, rx: F[3] * 6.5, s: 0.45, y: 0.035 }]), { opacity: 0.6, color: '#ff6a20', additive: true });
      const signL = practical(k, '#ff4a30', 8, 18, [bx, 5, bz], 1.6);
      // sodium pools under the flickering street lamps (additive ground decals, follow the lamp flicker)
      const lampPool = contactAO(k, tops.map((T) => ({ x: T.x, z: T.z, rx: 4.2, s: 1, y: 0.03 })), { opacity: 0.3, color: '#ffc070', additive: true });
      const bq = new THREE.Quaternion(), up = new THREE.Vector3(0, -1, 0), dv = new THREE.Vector3();
      k.on((dt, t) => {
        if (sBeams) {
          for (let i = 0; i < sl.length; i++) {
            const S = sl[i], sw = t * 0.18 + S.ph;
            dv.set(Math.sin(sw) * 0.55, 1, Math.cos(sw * 0.7) * 0.35 - 0.2).normalize();
            bq.setFromUnitVectors(up, dv);
            _d.position.set(S.pos[0], S.pos[1], S.pos[2]); _d.quaternion.copy(bq); _d.scale.set(11, 230, 11); _d.updateMatrix();
            sBeams.setMatrixAt(i, _d.matrix);
          }
          sBeams.instanceMatrix.needsUpdate = true; _d.quaternion.identity();
        }
        const sp = Math.max(0, 1 - ((t / 2.3 + 0.13) % 1) * 6);
        sparkL.intensity = sp * sp * 14 * (0.6 + 0.4 * Math.sin(t * 90));
        signL.intensity = signMat.opacity > 0.5 ? 8 : 1;
        if (lampPool) lampPool.material.uniforms.uOp.value = lampHeads.material.emissiveIntensity > 1 ? 0.3 : 0.03;
        if (fireGlow) fireGlow.material.uniforms.uOp.value = 0.5 + 0.08 * Math.sin(t * 11) + 0.05 * Math.sin(t * 27);
      });
    }
    const su = sky.material.uniforms, gm = ground.material, hemiBase = L.hemi.intensity;
    let nextFlash = 3, flash = 0, lastT = 0;
    k.on((dt, t) => {
      if (t < lastT - 1) nextFlash = t + 2; // time reset (new battle/cutscene)
      lastT = t;
      if (t >= nextFlash) { flash = 1; nextFlash = t + 4 + k.rnd() * 8; makeBolt(); }
      flash = Math.max(0, flash - dt * 2.8);
      const f = flash > 0 ? flash * (0.6 + 0.4 * Math.sin(t * 60)) : 0;
      su.uFlash.value = f;
      L.hemi.intensity = hemiBase + f * 2.2;
      bolt.visible = flash > 0.35;
      for (let i = 0; i < fireLights.length; i++) fireLights[i].intensity = 18 + 6 * Math.sin(t * 11 + i * 3) + 3 * Math.sin(t * 27 + i);
      signMat.opacity = Math.sin(t * 19) > 0.85 || Math.sin(t * 3.1) > 0.97 ? 0.15 : 0.85;
      lampHeads.material.emissiveIntensity = Math.sin(t * 7.3) * Math.sin(t * 2.1) > 0.2 ? 1.4 : 0.05;
      gm.emissiveIntensity = 0.55 + 0.25 * Math.sin(t * 1.9) + f * 0.3;
    });
  },
};

// ── Yabancı Gezegen: alien planet, two moons, swaying bioluminescent plants ──
BUILDERS.gezegen = {
  R: 27, seed: 1504, weather: 'spores',
  env: 0.32,
  grade: { exposure: 1.06, contrast: 1.12, saturation: 1.12, tint: '#ffe6f6', vignette: 0.42, bloom: { strength: 0.85, radius: 0.6, threshold: 0.78 }, haze: { color: '#5a3078', density: 0.0055, start: 30 } },
  build(k) {
    const R = k.R, GR = R + 10;
    const SUN = [-0.3, 0.35, -1];
    makeSky(k, { top: '#120a30', horizon: '#c85a96', bottom: '#3a1a46', exp: 0.6, stars: 0.05, neb: 0.35, nebA: '#6a1a7a', nebB: '#1a6a70',
      sunDir: SUN, sunColor: '#a8fff0', sunSize: 0.0022, sunGlow: 0.5 });
    k.scene.fog = new THREE.FogExp2('#4a2a62', 0.0068);
    makeLights(k, { hemi: ['#ffa8e8', '#1a3a38', 0.68], key: ['#d8fff6', 1.5, [SUN[0], 0.8, SUN[2]]], rim: ['#ff60c8', 1.0, [0.6, 0.4, 0.7]], fill: ['#60c8ff', 0.3, [0.3, 0.3, 1]] });
    const ground = makeGround(k, {
      GR, color: '#4a3048', rough: 0.95, detailM: 2, tile: { kind: 'sand', m: 7, ns: 0.2, amt: 0.4 },
      base: (D) => {
        fillBase(D, '#4a3046');
        blotches(D, 70, ['#3a2238', '#5a3a50', '#2e1e30', '#6a4048'], 1.2, 6, 0.55);
        blotches(D, 30, ['#2a5a58', '#3a6a5a', '#24484e'], 1.3, 5, 0.55); // teal moss
        speckle(D, D.S * 14, ['#2a1828', '#6a4a5a', '#8a6070', '#3a6a62'], 1, 3, 0.08, 0.35);
        cracks(D, 22, 'rgba(24,12,26,0.8)', 0.1, 6, 2);
        speckle(D, 700, ['#a88aa0', '#7a5a70', '#c0a0b8'], 2, 5, 0.3, 0.8); // pebbles
        circleLine(D, R * 0.3, 0.8, 'rgba(30,16,32,0.4)');
      },
      glow: (D) => {
        glowOn(D, '#40ffe0', 14); cracks(D, 16, 'rgba(64,255,224,0.75)', 0.07, 7, 3, 14);
        glowOn(D, '#ff50d0', 10);
        const { g, rnd, S } = D;
        for (let i = 0; i < 90; i++) { g.fillStyle = rnd() < 0.5 ? '#ff50d0' : '#ffe070'; g.globalAlpha = 0.5 + rnd() * 0.5; g.beginPath(); g.arc(rnd() * S, rnd() * S, D.m(0.06 + rnd() * 0.12), 0, TAU); g.fill(); }
        g.globalAlpha = 1; glowOff(D);
      },
    });
    makeEdge(k, '#40ffe0', { op: 0.35 });
    const terr = terrainRing(k, { r0: GR - 0.3, r1: 240, segs: k.q(56, 80, 110), rings: k.q(10, 16, 24), amp: 3.5, rise: 0.035, c0: '#3a2440', c1: '#5a3450', c2: '#7a4a5a' });

    // two moons + far mesas
    const moonA = new THREE.Mesh(new THREE.SphereGeometry(40, 40, 28), moonMat(k, { a: '#c8b8e0', b: '#8a7aa8', atm: '#d0b0ff', light: [-0.6, 0.2, -0.75], craters: 1 }));
    moonA.position.set(110, 95, 250); moonA.frustumCulled = false; k.scene.add(moonA);
    const moonB = new THREE.Mesh(new THREE.SphereGeometry(16, 28, 20), moonMat(k, { a: '#e89a50', b: '#a8502a', atm: '#ffb060', light: [0.7, 0.2, -0.7], craters: 0.6, bands: 14 }));
    moonB.position.set(-170, 130, 210); moonB.frustumCulled = false; k.scene.add(moonB);
    const mesaN = k.q(6, 10, 14);
    const mesaMat = std('#5a3048', { rough: 1, flat: true });
    k.inst(new THREE.CylinderGeometry(0.85, 1, 1, 9, 3).translate(0, 0.5, 0), mesaMat, mesaN, (i, d) => {
      const a = (i / mesaN) * TAU + k.r(-0.2, 0.2), [x, z] = ringXZ(k.r(130, 200), a); d.position.set(x, terr.heightAt(x, z) - 2, z); d.scale.set(k.r(14, 30), k.r(25, 60), k.r(14, 30));
    });

    // alien plants (sway shader)
    const sun = [SUN[0], 0.8, SUN[2]];
    const plantA = swayMat(k, { base: '#4a8a7a', glow: '#60ffe8', glowH: 0.72, sun, sunCol: '#b8ffe8', amb: '#5a3a5a', sway: 1.0 });
    const plantB = swayMat(k, { base: '#8a3a7a', glow: '#ff70e0', glowH: 0.55, sun, sunCol: '#ffd0f0', amb: '#4a2a4a', sway: 0.7 });
    const stalkN = k.q(22, 40, 64);
    const stalks = Array.from({ length: stalkN }, (_, i) => {
      const a = (i / stalkN) * TAU + k.r(-0.08, 0.08), r = R + k.r(2, 14) * (i % 4 === 0 ? 1.6 : 1), [x, z] = ringXZ(r, a);
      return { x, z, y: terr.heightAt(x, z), h: k.r(2.5, 7) * (1 + (r - R) * 0.03), rot: k.rnd() * TAU, c: k.pick(['#ffffff', '#c8e8ff', '#e8fff0', '#ffd8f8']) };
    });
    const stalkGeo = new THREE.CylinderGeometry(0.1, 0.24, 1, 6, 8).translate(0, 0.5, 0);
    { const p = stalkGeo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + y * y * 0.25); } stalkGeo.computeVertexNormals(); }
    k.inst(stalkGeo, plantA, stalkN, (i, d) => { const S = stalks[i]; d.position.set(S.x, S.y, S.z); d.rotation.y = S.rot; d.scale.set(1, S.h, 1); return S.c; }, { cast: true });
    k.inst(new THREE.SphereGeometry(0.45, 12, 8), plantA, stalkN, (i, d) => {
      const S = stalks[i]; d.position.set(S.x + Math.cos(S.rot) * 0.25, S.y + S.h + 0.15, S.z - Math.sin(S.rot) * 0.25); d.scale.set(0.8, 1.15, 0.8);
      return S.c;
    });
    // frond rosettes (curled leaves)
    const frondN = k.q(14, 26, 40), leaves = 5;
    const frondGeo = new THREE.ConeGeometry(0.35, 1, 4, 6).translate(0, 0.5, 0);
    { const p = frondGeo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, p.getZ(i) + y * y * 0.6); p.setX(i, p.getX(i) * (1 + y * 1.2)); } frondGeo.computeVertexNormals(); }
    const fronds = Array.from({ length: frondN }, () => { const a = k.rnd() * TAU, [x, z] = ringXZ(R + k.r(0.8, 9), a); return { x, z, s: k.r(0.8, 2.2), rot: k.rnd() * TAU }; });
    k.inst(frondGeo, plantB, frondN * leaves, (i, d) => {
      const F = fronds[Math.floor(i / leaves)], j = i % leaves;
      d.position.set(F.x, 0, F.z); d.rotation.set(0, F.rot + (j / leaves) * TAU, 0); d.rotateX(0.55); d.scale.set(F.s, F.s * 1.3, F.s);
      return j % 2 ? '#ffffff' : '#ffc8f0';
    });
    // lantern mushrooms
    const shN = k.q(12, 22, 34);
    const shrooms = Array.from({ length: shN }, () => { const a = k.rnd() * TAU, [x, z] = ringXZ(R + k.r(0.8, 7), a); return { x, z, s: k.r(0.4, 1.3) }; });
    k.inst(new THREE.CylinderGeometry(0.07, 0.12, 1, 6).translate(0, 0.5, 0), plantA, shN, (i, d) => { const M = shrooms[i]; d.position.set(M.x, 0, M.z); d.scale.set(M.s, M.s * 1.4, M.s); return '#e8f0ff'; });
    k.inst(new THREE.SphereGeometry(0.42, 12, 6, 0, TAU, 0, Math.PI / 2), swayMat(k, { base: '#ffd070', glow: '#ffe890', glowH: 0.0, sun, sunCol: '#fff0c0', amb: '#6a4a3a', sway: 0.4 }), shN, (i, d) => {
      const M = shrooms[i]; d.position.set(M.x, M.s * 1.35, M.z); d.scale.set(M.s, M.s * 0.6, M.s); return i % 3 ? '#ffffff' : '#ffb0e0';
    });
    // crystal clusters
    const crystalMat = std('#ffffff', { rough: 0.15, metal: 0.2, emissive: '#30d8c0', ei: 0.7, flat: true, transparent: true, opacity: 0.9 });
    k.inst(new THREE.OctahedronGeometry(1, 0), crystalMat, k.q(16, 30, 46), (i, d) => {
      const a = k.rnd() * TAU, [x, z] = ringXZ(R + k.r(1, 9), a), s = k.r(0.3, 1.1);
      d.position.set(x, s * 0.6, z); d.rotation.set(k.r(-0.5, 0.5), k.rnd() * 3, k.r(-0.5, 0.5)); d.scale.set(s * 0.45, s * 1.9, s * 0.45);
      return k.pick(['#a0fff0', '#ffa0f0', '#ffe8a0']);
    }, { cast: true });
    // rock arches
    const archN = k.q(2, 3, 4);
    k.inst(new THREE.TorusGeometry(7, 1.4, 8, 22, Math.PI), std('#6a3a5a', { rough: 1, flat: true }), archN, (i, d) => {
      const a = (i / archN) * TAU + 0.7, [x, z] = ringXZ(k.r(46, 64), a); d.position.set(x, terr.heightAt(x, z) - 0.8, z); d.rotation.y = a + Math.PI / 2 + k.r(-0.3, 0.3); d.scale.set(1, k.r(1.1, 1.6), 1);
    }, { cast: true });
    // floating rocks with glowing undersides
    const flN = k.q(6, 10, 14);
    const floaters = Array.from({ length: flN }, (_, i) => { const a = (i / flN) * TAU + k.r(-0.2, 0.2), [x, z] = ringXZ(k.r(36, 62), a); return { x, z, y: k.r(9, 22), s: k.r(1.5, 4.5), ph: k.rnd() * 6, rs: k.r(-0.2, 0.2) }; });
    const rocks = k.inst(new THREE.DodecahedronGeometry(1, 0), std('#5a3a5a', { rough: 0.95, flat: true }), flN, () => null, { dynamic: true, cast: true });
    const rockGlow = k.inst(new THREE.ConeGeometry(0.8, 1.2, 7).rotateX(Math.PI), basic('#40ffe0', { additive: true, opacity: 0.55 }), flN, () => null, { dynamic: true });
    // geysers: vent mounds + periodic eruptions
    const gPts = [];
    for (let i = 0; i < k.q(2, 3, 4); i++) { const a = (i / 4) * TAU + 0.45, [x, z] = ringXZ(R + k.r(4, 7), a); gPts.push([x, 0.6, z]); }
    k.inst(new THREE.ConeGeometry(1.6, 1.0, 10, 1, true).translate(0, 0.5, 0), std('#7a5a60', { rough: 0.9, flat: true }), gPts.length, (i, d) => d.position.set(gPts[i][0], 0, gPts[i][2]), { cast: true });
    k.inst(new THREE.CircleGeometry(0.6, 12).rotateX(-Math.PI / 2), basic('#60ffe8'), gPts.length, (i, d) => d.position.set(gPts[i][0], 0.95, gPts[i][2]));
    plumes(k, { sources: gPts, perSource: k.q(30, 50, 80), height: 11, spread: 0.8, rate: 0.6, size: 0.55, burst: 7, color: '#d8fff8', color2: '#a080c0', opacity: 0.5, wind: [0.05, 0.02] });
    // glowing pools
    const poolMat = shaderMat(k, {
      fog: true, uniforms: { uA: { value: col('#10a8a0') }, uB: { value: col('#a0fff0') } }, transparent: true, depthWrite: false,
      vertex: /* glsl */`#include <fog_pars_vertex>
        varying vec2 vL;
        void main(){ vL = position.xy; vec4 lp = vec4(position, 1.0);
          #ifdef USE_INSTANCING
            lp = instanceMatrix * lp;
          #endif
          vec4 mvPosition = modelViewMatrix * lp; gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragment: /* glsl */`uniform float uTime; uniform vec3 uA; uniform vec3 uB; varying vec2 vL;
        #include <fog_pars_fragment>
        void main(){
          float d = length(vL);
          float rip = 0.5 + 0.5 * sin(d * 9.0 - uTime * 2.5);
          float edge = smoothstep(1.0, 0.75, d);
          vec3 c = mix(uA, uB, rip * 0.5 + (1.0 - d) * 0.4);
          gl_FragColor = vec4(c, edge * 0.85);
          #include <fog_fragment>
          #include <colorspace_fragment>
        }`,
    });
    k.inst(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), poolMat, k.q(2, 4, 5), (i, d) => {
      const a = (i / 5) * TAU + 1.1, [x, z] = ringXZ(R + k.r(3, 6), a); d.position.set(x, 0.04, z); d.scale.set(k.r(1.6, 3), 1, k.r(1.4, 2.6)); d.rotation.y = k.rnd() * 3;
    }, { order: 3 });
    const glowL = new THREE.PointLight('#40ffe0', 24, 30, 1.7); k.scene.add(glowL);

    particles(k, { count: k.q(120, 260, 420), half: [R + 10, 6, R + 10], vel: [0.15, 0.25, 0.08], sway: 1.4, size: 0.07, color: '#60ffe8', color2: '#ff70e0', opacity: 0.9 });
    particles(k, { count: k.q(30, 60, 100), half: [R + 14, 8, R + 14], vel: [0.3, 0.04, 0.1], sway: 2, size: 1.2, color: '#a060a8', opacity: 0.08, additive: false });

    // ── v3 high-quality detail pass ──
    if (k.hi) {
      const d = k.d, sn = new THREE.Vector3(SUN[0], SUN[1], SUN[2]).normalize();
      detailMat(mesaMat, surfaceTex(k, 'rock', { repeat: [3, 2] }), 2.5);
      // layered horizon: alien spires in front of hazy far ridges, rims lit by the green-white sun
      backdrop(k, { kind: 'spire', r: 150, height: 70, y: -4, color: '#2a1232', haze: '#7a3074', lit: '#b8fff0', sun: [sn.x, sn.z], hazeAmt: 0.3, seed: 3.3 });
      backdrop(k, { kind: 'mount', r: 225, height: 70, y: -8, color: '#4a1e52', haze: '#b0508a', lit: '#e0a0ff', sun: [sn.x, sn.z], hazeAmt: 0.55, seed: 8.1, rot: 1.3 });
      // god rays slanting in from the low sun through the coloured haze
      const rays = [];
      for (let i = 0; i < 7; i++) {
        const side = (i - 3) * 13 + (d() - 0.5) * 6, up = (d() - 0.5) * 10;
        const px = sn.x * 140 + sn.z * side, pz = sn.z * 140 - sn.x * side;
        rays.push({ pos: [px, sn.y * 140 + 12 + up, pz], dir: [-sn.x, -sn.y * 0.9, -sn.z], len: 210, r: 7 + d() * 9, c: i % 2 ? '#a8fff0' : '#ffd0f4' });
      }
      const ray = volBeams(k, rays, { rTop: 0.55, opacity: 0.055, falloff: 0.35, dust: 0.75, fade: 0.0022, order: 6, floorY: 3, floorH: 12 });
      // giant glowing stalks between the near flora and the spires (scale cue)
      const gN = 12, giants = Array.from({ length: gN }, (_, i) => { const a = (i / gN) * TAU + d() * 0.4, [x, z] = ringXZ(R + 12 + d() * 16, a); return { x, z, y: terr.heightAt(x, z), h: 13 + d() * 12, rot: d() * TAU, c: d() < 0.5 ? '#ffffff' : '#ffd8f8' }; });
      k.inst(stalkGeo, plantA, gN, (i, dd) => { const S = giants[i]; dd.position.set(S.x, S.y, S.z); dd.rotation.y = S.rot; dd.scale.set(2.4, S.h, 2.4); return S.c; }, { cast: true });
      k.inst(new THREE.IcosahedronGeometry(1, 2), plantB, gN, (i, dd) => {
        const S = giants[i]; dd.position.set(S.x + Math.cos(S.rot) * 0.25 * S.h * 0.35, S.y + S.h + 0.6, S.z - Math.sin(S.rot) * 0.25 * S.h * 0.35); dd.scale.set(1.8, 2.4, 1.8); return S.c;
      });
      // spore mist pooling in the hollows
      mistRing(k, 24, R + 1.5, R + 16, 11, 3, -0.2, { color: '#f0a0e0', color2: '#7a3a88', opacity: 0.2, drift: 0.035 });
      // coloured practicals: lantern-mushroom glow and a teal pool glow
      const mc = shrooms.reduce((m, M) => (m.x += M.x / shN, m.z += M.z / shN, m), { x: 0, z: 0 });
      const ml = Math.hypot(mc.x, mc.z) || 1, [mx, mz] = [mc.x / ml * (R + 3), mc.z / ml * (R + 3)];
      const pinkL = practical(k, '#ffb060', 18, 22, [mx, 1.6, mz], 1.7);
      const [px2, pz2] = ringXZ(R + 4.5, (1 / 5) * TAU + 1.1);
      const tealL = practical(k, '#30ffe0', 16, 20, [px2, 1.2, pz2], 1.7);
      // contact occlusion
      const ao = [];
      for (const M of shrooms) ao.push({ x: M.x, z: M.z, rx: M.s * 0.9, s: 0.7 });
      for (const F of fronds) ao.push({ x: F.x, z: F.z, rx: F.s * 1.1, s: 0.6 });
      for (const P of gPts) ao.push({ x: P[0], z: P[2], rx: 2.6, s: 0.8 });
      for (let i = 0; i < stalkN; i += 2) { const S = stalks[i]; ao.push({ x: S.x, z: S.z, y: S.y + 0.03, rx: 0.9, s: 0.6 }); }
      contactAO(k, ao, { opacity: 0.5, color: '#120618' });
      // bioluminescent spill on the ground: teal round the geysers and fronds, warm pink under the lantern mushrooms (2 calls)
      const bioT = contactAO(k, [...gPts.map((P) => ({ x: P[0], z: P[2], rx: 4.8, s: 1, y: 0.035 })), ...fronds.filter((F, i) => i % 2 === 0).map((F) => ({ x: F.x, z: F.z, rx: F.s * 2.4, s: 0.7, y: 0.035 }))], { opacity: 0.32, color: '#30ffd0', additive: true });
      const bioP = contactAO(k, shrooms.map((M) => ({ x: M.x, z: M.z, rx: M.s * 2.6, s: 0.8, y: 0.036 })), { opacity: 0.3, color: '#ff6ac8', additive: true });
      k.on((dt, t) => {
        if (bioT) bioT.material.uniforms.uOp.value = 0.28 + 0.07 * Math.sin(t * 1.3);
        if (bioP) bioP.material.uniforms.uOp.value = 0.26 + 0.06 * Math.sin(t * 1.7 + 2);
        if (ray) ray.material.uniforms.uInt.value = 0.85 + 0.15 * Math.sin(t * 0.23);
        pinkL.intensity = 16 + 3 * Math.sin(t * 1.7);
        tealL.intensity = 14 + 4 * Math.sin(t * 2.5 + 1);
      });
    }
    const gm = ground.material;
    k.on((dt, t) => {
      for (let i = 0; i < flN; i++) {
        const F = floaters[i], y = F.y + Math.sin(t * 0.5 + F.ph) * 1.2;
        _d.position.set(F.x, y, F.z); _d.rotation.set(0.2 * Math.sin(t * 0.3 + F.ph), t * F.rs + F.ph, 0.1); _d.scale.set(F.s, F.s * 0.7, F.s); _d.updateMatrix();
        rocks.setMatrixAt(i, _d.matrix);
        _d.position.y = y - F.s * 0.8; _d.scale.set(F.s * 0.9, F.s * 0.8, F.s * 0.9); _d.updateMatrix();
        rockGlow.setMatrixAt(i, _d.matrix);
      }
      rocks.instanceMatrix.needsUpdate = true; rockGlow.instanceMatrix.needsUpdate = true;
      gm.emissiveIntensity = 0.8 + 0.3 * Math.sin(t * 0.9) + 0.1 * Math.sin(t * 2.7);
      crystalMat.emissiveIntensity = 0.6 + 0.25 * Math.sin(t * 1.3);
      glowL.position.set(Math.sin(t * 0.17) * R * 0.6, 2.5 + Math.sin(t * 0.7), Math.cos(t * 0.13) * R * 0.6);
    });
  },
};

// ── Kadim Tapınak: temple court, invented-god statues, torches, runes, waterfall ──
BUILDERS.tapinak = {
  R: 25, seed: 1605, weather: 'embers',
  env: 0.4,
  grade: { exposure: 1.0, contrast: 1.18, saturation: 1.1, tint: '#fff0dc', vignette: 0.5, bloom: { strength: 0.75, radius: 0.55, threshold: 0.82 }, haze: { color: '#7a6450', density: 0.004, start: 32 } },
  build(k) {
    const R = k.R, GR = R + 6, SUN = [0.25, 0.14, 1];
    makeSky(k, { top: '#14304e', horizon: '#e8a868', bottom: '#3a3024', exp: 0.55, cloud: 0.55, cloudColor: '#6a5a68', cloudLit: '#ffc890',
      sunDir: SUN, sunColor: '#ffd890', sunSize: 0.0032, sunGlow: 0.7 });
    k.scene.fog = new THREE.FogExp2('#5e5040', 0.0068);
    makeLights(k, { hemi: ['#ffe0b0', '#2a3020', 0.58], key: ['#ffd8a0', 1.6, [0.3, 0.6, 1]], rim: ['#60ffd0', 0.6, [-0.5, 0.4, -0.8]], fill: ['#8aaad0', 0.32, [-0.4, 0.5, -0.9]] });
    const ground = makeGround(k, {
      GR, color: '#a08c6a', rough: 0.9, detailM: 1.5, tile: { kind: 'stone', polar: { course: 1.6, slab: 1.8 }, ns: 0.85, amt: 0.85 },
      roughness: (D) => { // stone worn smooth in the middle of the court, mossy rough edges
        fillBase(D, '#e2e2e2'); const { g } = D;
        const gr = g.createRadialGradient(D.c, D.c, 0, D.c, D.c, D.m(R * 0.8)); gr.addColorStop(0, 'rgba(120,120,120,0.85)'); gr.addColorStop(1, 'rgba(120,120,120,0)');
        g.fillStyle = gr; g.fillRect(0, 0, D.S, D.S); blotches(D, 30, ['#ffffff'], 0.8, 3.5, 0.6); speckle(D, D.S * 4, ['#a0a0a0', '#f0f0f0'], 1, 3, 0.1, 0.4);
      },
      base: (D) => {
        fillBase(D, '#9c8866');
        const { g, rnd } = D;
        // radial paving: concentric courses of stone blocks
        for (let r = 1.6; r < GR; r += 1.6) {
          const n = Math.max(6, Math.round((TAU * r) / 1.8)), off = rnd() * TAU;
          if (D.polar) {
            // high: blocks sit exactly on the stone tile joints of courseGeometry (half-slab shift on even courses), so the
            // painted block tones and the normal-mapped slabs agree; k.rnd advances as before (n tones) to keep the layout
            const c = Math.round(r / 1.6) - 1, N = courseTiles(r - 1.6, r, 1.6, 1.8) * 4, sh = c % 2 === 0 ? 0.5 : 0;
            for (let i = 0; i < n; i++) rnd();
            for (let i = 0; i < N; i++) {
              const a0 = ((i + sh) / N) * TAU, a1 = a0 + TAU / N, hsh = Math.abs(Math.sin(c * 91.7 + i * 12.9898) * 43758.5453) % 1;
              const v = 132 + hsh * 34; g.fillStyle = `rgb(${v},${v * 0.88},${v * 0.66})`;
              g.beginPath(); g.arc(D.c, D.c, D.m(r - 0.03), a0 + 0.004, a1 - 0.004); g.arc(D.c, D.c, D.m(r - 1.57), a1 - 0.004, a0 + 0.004, true); g.closePath(); g.fill();
            }
            continue;
          }
          for (let i = 0; i < n; i++) {
            const a0 = off + (i / n) * TAU, a1 = a0 + TAU / n;
            const v = 130 + rnd() * 40; g.fillStyle = `rgb(${v},${v * 0.88},${v * 0.66})`;
            g.beginPath(); g.arc(D.c, D.c, D.m(r - 0.05), a0 + 0.01, a1 - 0.01); g.arc(D.c, D.c, D.m(r - 1.55), a1 - 0.01, a0 + 0.01, true); g.closePath(); g.fill();
          }
        }
        blotches(D, 50, ['#4a5a30', '#3a4a28', '#5a6a3a'], 0.8, 3.5, 0.45); // moss
        speckle(D, D.S * 10, ['#6a5a44', '#b8a688', '#7a6a50'], 1, 3, 0.08, 0.3);
        cracks(D, 30, 'rgba(50,40,28,0.75)', 0.06, 4, 2);
        circleLine(D, R * 0.32, 0.6, 'rgba(70,58,40,0.9)');
        circleLine(D, R * 0.32 - 1.2, 0.2, 'rgba(70,58,40,0.9)');
        starPoly(D, 8, R * 0.3, R * 0.17, 0.18, 'rgba(70,58,40,0.85)', Math.PI / 8);
      },
      glow: (D) => {
        glowOn(D, '#40ffc0', 12);
        glyphRing(D, R * 0.32 - 0.6, 28, 0.9, '#40ffc0', 0.1);
        glyphRing(D, R * 0.75, 36, 1.0, '#40ffc0', 0.09);
        circleLine(D, R * 0.75 + 0.8, 0.07, '#40ffc0');
        starPoly(D, 8, R * 0.3, R * 0.17, 0.05, '#7affd8', Math.PI / 8);
        glowOff(D);
      },
    });
    makeEdge(k, '#40ffc0', { op: 0.3, markers: false });

    // stepped platform edge + jungle floor
    const stone = std('#9a8664', { rough: 0.9, flat: true }), darkStone = std('#5e5240', { rough: 0.95, flat: true });
    k.mesh(new THREE.CylinderGeometry(GR, GR + 0.8, 0.6, 64, 1, true), stone, { pos: [0, -0.3, 0], receive: true });
    k.mesh(new THREE.RingGeometry(GR, GR + 2.2, 64, 1).rotateX(-Math.PI / 2), darkStone, { pos: [0, -0.6, 0], receive: true });
    k.mesh(new THREE.CylinderGeometry(GR + 2.2, GR + 3, 0.6, 64, 1, true), darkStone, { pos: [0, -0.9, 0] });
    const terr = terrainRing(k, { r0: GR + 2.8, r1: 230, segs: k.q(48, 72, 96), rings: k.q(8, 14, 20), amp: 2.2, rise: 0.02, y0: -1.2, c0: '#2a3a1e', c1: '#3a4a26', c2: '#4a5a30' });

    // fluted columns with capitals; some broken
    const colN = k.q(12, 16, 20), cr = R + 2.6;
    const colGeo = new THREE.CylinderGeometry(0.62, 0.72, 1, 20, 1);
    { const p = colGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), f = 1 + 0.06 * Math.cos(a * 10); p.setX(i, x * f); p.setZ(i, z * f); } colGeo.computeVertexNormals(); }
    colGeo.translate(0, 0.5, 0);
    const cols = Array.from({ length: colN }, (_, i) => ({ a: (i / colN) * TAU + Math.PI / colN, h: k.rnd() < 0.3 ? k.r(2, 5) : 8, tilt: k.r(-0.03, 0.03) }));
    k.inst(colGeo, stone, colN, (i, d) => { const C = cols[i], [x, z] = ringXZ(cr, C.a); d.position.set(x, 0, z); d.rotation.set(C.tilt, k.rnd() * 3, C.tilt); d.scale.set(1, C.h, 1); }, { cast: true, receive: true });
    k.inst(new THREE.BoxGeometry(1.8, 0.5, 1.8), stone, colN * 2, (i, d) => {
      const C = cols[i >> 1], [x, z] = ringXZ(cr, C.a), top = i & 1;
      if (top && C.h < 8) { d.position.set(x + k.r(-1.5, 1.5), 0.2, z + k.r(-1.5, 1.5)); d.rotation.set(k.r(-0.3, 0.3), k.rnd() * 3, 0.5); } // fallen capital
      else { d.position.set(x, top ? C.h + 0.25 : 0.25, z); d.rotation.y = C.a; }
    }, { cast: true, receive: true });
    // lintels between full-height neighbours
    const lint = [];
    for (let i = 0; i < colN; i++) { const j = (i + 1) % colN; if (cols[i].h === 8 && cols[j].h === 8) lint.push(i); }
    const span = 2 * cr * Math.sin(Math.PI / colN);
    k.inst(new THREE.BoxGeometry(1, 0.8, 1.3), stone, Math.max(1, lint.length), (i, d) => {
      if (!lint.length) { d.scale.setScalar(0.001); return; }
      const a = cols[lint[i]].a + Math.PI / colN, [x, z] = ringXZ(cr * Math.cos(Math.PI / colN), a);
      d.position.set(x, 8.9, z); d.rotation.y = a + Math.PI / 2; d.scale.set(span + 1.6, 1, 1);
    }, { cast: true });
    // hanging vines + broken column chunks
    const vineMat = swayMat(k, { base: '#3a6a2a', glow: '#000000', sun: SUN, sunCol: '#ffe0a0', amb: '#2a3a24', sway: 0.35, hang: true });
    k.inst(new THREE.CylinderGeometry(0.04, 0.06, 1, 4, 4).translate(0, -0.5, 0), vineMat, Math.max(1, lint.length * 6), (i, d) => {
      if (!lint.length) { d.scale.setScalar(0.001); return; }
      const a = cols[lint[Math.floor(i / 6)]].a + Math.PI / colN + ((i % 6) - 2.5) * 0.03, [x, z] = ringXZ(cr * Math.cos(Math.PI / colN) + k.r(-0.5, 0.5), a);
      d.position.set(x, 8.5, z); d.scale.set(1, k.r(1.5, 5.5), 1); return k.pick(['#ffffff', '#c8e0a0', '#a0c880']);
    });
    k.inst(colGeo, darkStone, k.q(4, 6, 9), (i, d) => {
      const a = k.rnd() * TAU, [x, z] = ringXZ(R + k.r(1.2, 4.5), a); d.position.set(x, 0.65, z); d.rotation.set(Math.PI / 2, a, k.r(-0.4, 0.4)); d.scale.set(0.9, k.r(1.2, 2.8), 0.9);
    }, { cast: true, receive: true });

    // statues of invented gods: "Üç Gözlü Gök Bekçisi" (four arms, staff, halo) and "Yılan Taçlı Toprak Anası" (orb, crown)
    const sRig = makeRig(k);
    const statueA = [0.62, -0.62, Math.PI - 0.75, Math.PI + 0.75];
    statueA.forEach((a, si) => {
      const [x, z] = ringXZ(R + 8.5, a), kind = si % 2;
      const root = sRig.node(null, { pos: [x, -1.2, z], rot: [0, a + Math.PI, 0], scale: 1.25 });
      sRig.part('pedestal', root, { pos: [0, 0.9, 0], scale: [3.4, 1.8, 3.4] });
      sRig.part('pedestal', root, { pos: [0, 2.0, 0], scale: [2.8, 0.4, 2.8] });
      const body = sRig.node(root, { pos: [0, 2.2, 0] });
      sRig.part('robe', body, { scale: kind ? [1.15, 1, 1.05] : [1, 1, 1] });
      const head = sRig.node(body, { pos: [0, 5.75, 0] });
      sRig.part('head', head, { scale: [0.9, 1.1, 0.95] });
      sRig.part('halo', head, { pos: [0, 0.25, -0.55], scale: kind ? 0.85 : 1.1, color: kind ? '#ffb040' : '#40ffc0' });
      const spikes = kind ? 9 : 7;
      for (let j = 0; j < spikes; j++) {
        const sa = (j / spikes) * TAU;
        sRig.part('spike', head, { pos: [Math.sin(sa) * 0.42, 0.62, Math.cos(sa) * 0.42], rot: [Math.cos(sa) * 0.45, 0, -Math.sin(sa) * 0.45], scale: kind ? [0.8, 0.7, 0.8] : [1, 1.2, 1] });
      }
      if (kind) for (const ex of [-0.2, 0.2]) sRig.part('eye', head, { pos: [ex, 0.05, 0.52], color: '#ffb040' });
      else for (const ey of [-0.02, 0.32]) for (const ex of (ey > 0.2 ? [0] : [-0.2, 0.2])) sRig.part('eye', head, { pos: [ex, ey, 0.53], color: '#40ffc0' });
      const arms = kind ? [[0.85, 4.9, 0.55, 0.9]] : [[0.85, 5.0, 2.5, 0.4], [0.8, 4.2, 0.5, 1.1]];
      for (const [sx, sy, raise, bend] of arms) for (const s of [-1, 1]) {
        const sh = sRig.node(body, { pos: [s * sx, sy, 0], rot: [kind ? -0.5 : 0, 0, s * raise] });
        sRig.part('limb', sh, { scale: [1, 1.8, 1] });
        const el = sRig.node(sh, { pos: [0, -1.8, 0], rot: [-bend, 0, 0] });
        sRig.part('limb', el, { scale: [0.85, 1.6, 0.85] });
        sRig.part('hand', el, { pos: [0, -1.7, 0] });
      }
      if (!kind) { // tall staff beside the raised right hand, crowned by a glowing gem
        sRig.part('staff', body, { pos: [2.35, 3.6, 0.5] });
        sRig.part('gem', body, { pos: [2.35, 8.35, 0.5], scale: 0.9, color: '#40ffc0' });
      }
      if (kind) sRig.part('gem', body, { pos: [0, 3.2, 1.35], scale: 1.4, color: '#ffb040' });
      else sRig.part('gem', head, { pos: [0, 2.6, 0.1], scale: 1.0, color: '#40ffc0' });
      sRig.part('moss', root, { pos: [1.2, 1.9, 1.1], scale: [0.8, 0.35, 0.7] });
      sRig.part('moss', root, { pos: [-1.3, 1.85, -0.9], scale: [0.7, 0.3, 0.9] });
    });
    const robeGeo = new THREE.LatheGeometry([[0, 0], [1.45, 0], [1.4, 0.6], [1.1, 2.2], [0.75, 3.4], [0.95, 4.4], [1.0, 5.0], [0.55, 5.4], [0.32, 5.55], [0, 5.6]].map(([x, y]) => new THREE.Vector2(x, y)), k.q(10, 14, 18));
    const statueStone = std('#b8a888', { rough: 0.8, metal: 0.05 });
    const bronze = std('#8a6a30', { rough: 0.35, metal: 0.85 });
    sRig.build({
      pedestal: { geo: new THREE.BoxGeometry(1, 1, 1), mat: darkStone, cast: true, receive: true },
      robe: { geo: robeGeo, mat: statueStone, cast: true, receive: true },
      head: { geo: new THREE.SphereGeometry(0.6, 14, 10), mat: statueStone, cast: true },
      halo: { geo: new THREE.TorusGeometry(1.25, 0.07, 6, 36), mat: basic('#ffffff') },
      spike: { geo: new THREE.ConeGeometry(0.11, 0.9, 5).translate(0, 0.45, 0), mat: bronze, cast: true },
      eye: { geo: new THREE.SphereGeometry(0.07, 8, 6), mat: basic('#ffffff') },
      limb: { geo: new THREE.CylinderGeometry(0.24, 0.18, 1, 8).translate(0, -0.5, 0), mat: statueStone, cast: true },
      hand: { geo: new THREE.DodecahedronGeometry(0.28, 0), mat: statueStone, cast: true },
      staff: { geo: new THREE.CylinderGeometry(0.07, 0.07, 9, 6), mat: bronze, cast: true },
      gem: { geo: new THREE.IcosahedronGeometry(0.42, 0), mat: basic('#ffffff') },
      moss: { geo: new THREE.SphereGeometry(1, 8, 5, 0, TAU, 0, Math.PI / 2), mat: std('#4a6a2a', { rough: 1 }) },
    });

    // braziers with torch flames (between columns)
    const brN = k.q(6, 8, 10), brA = (i) => (i / brN) * TAU;
    k.inst(new THREE.CylinderGeometry(0.3, 0.45, 1.4, 8).translate(0, 0.7, 0), darkStone, brN, (i, d) => { const [x, z] = ringXZ(R + 1.4, brA(i)); d.position.set(x, 0, z); }, { cast: true });
    k.inst(new THREE.CylinderGeometry(0.65, 0.3, 0.45, 12).translate(0, 1.6, 0), bronze, brN, (i, d) => { const [x, z] = ringXZ(R + 1.4, brA(i)); d.position.set(x, 0, z); }, { cast: true });
    const torchMat = flameMat(k, '#fff4c0', '#ff7a20');
    k.inst(flameGeo(), torchMat, brN * 2, (i, d) => {
      const [x, z] = ringXZ(R + 1.4, brA(i >> 1)), s = i & 1 ? 0.55 : 0.85; d.position.set(x + (i & 1 ? 0.12 : 0), 1.75, z); d.scale.set(s, s * 1.15, s);
    }, { order: 12 });
    const torchLights = [];
    for (let i = 0; i < k.q(1, 2, 3); i++) {
      const [x, z] = ringXZ(R + 1.2, brA(Math.floor(i * brN / 3) + 1));
      const l = new THREE.PointLight('#ff9a40', 20, 22, 1.7); l.position.set(x, 2.8, z); k.scene.add(l); torchLights.push(l);
    }
    plumes(k, { sources: Array.from({ length: brN }, (_, i) => { const [x, z] = ringXZ(R + 1.4, brA(i)); return [x, 2.6, z]; }), perSource: k.q(4, 6, 10), height: 4, spread: 0.3, rate: 0.5, size: 0.06,
      color: '#ffd080', color2: '#ff5010', opacity: 1, additive: true, wind: [0.15, 0.05] });

    // floating runes orbiting above the colonnade
    const runeN = k.q(8, 14, 20);
    const runes = k.inst(new THREE.PlaneGeometry(1.6, 1.6), glyphMat(k, '#40ffc0', '#a0fff0'), runeN, () => null, { dynamic: true, order: 13 });

    // waterfall behind the court (+Z): cliff, falling water, pool, mist
    const WZ = 66, WH = 34;
    const cliffMat = std('#5a5446', { rough: 1, flat: true });
    k.inst(new THREE.DodecahedronGeometry(1, 1), cliffMat, k.q(14, 22, 30), (i, d) => {
      const x = k.r(-60, 60), s = k.r(8, 18), side = Math.abs(x) > 10 ? 1 : 0.4;
      d.position.set(x, k.r(2, WH) * side, WZ + 6 + k.r(0, 8)); d.rotation.set(k.rnd() * 3, k.rnd() * 3, k.rnd() * 3); d.scale.set(s, s * k.r(0.8, 1.4), s * 0.6);
    }, { receive: true });
    k.mesh(new THREE.BoxGeometry(18, 4, 6), cliffMat, { pos: [0, WH + 1, WZ + 2], cast: true });
    const fallMat = shaderMat(k, {
      fog: true, uniforms: { uDeep: { value: col('#3a8aa8') }, uFoam: { value: col('#e8fbff') } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertex: /* glsl */`#include <fog_pars_vertex>
        varying vec2 vUv;
        void main(){ vUv = uv; vec3 p = position; p.z += sin(uv.y * 3.0) * 0.6 * (1.0 - uv.y);
          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragment: /* glsl */`uniform float uTime; uniform vec3 uDeep; uniform vec3 uFoam; varying vec2 vUv;
        #include <fog_pars_fragment>
        ${GLSL_NOISE}
        void main(){
          float n = fbm3(vec3(vUv.x * 14.0, vUv.y * 2.5 + uTime * 1.4, 0.0));
          float n2 = vnoise(vec3(vUv.x * 46.0, vUv.y * 7.0 + uTime * 3.2, 1.0));
          float streak = smoothstep(0.42, 0.85, n * 0.7 + n2 * 0.45);
          float foam = smoothstep(0.25, 0.0, vUv.y) + smoothstep(0.92, 1.0, vUv.y) * 0.6;
          vec3 c = mix(uDeep, uFoam, clamp(streak + foam, 0.0, 1.0));
          float a = smoothstep(0.0, 0.1, vUv.x) * smoothstep(1.0, 0.9, vUv.x) * (0.55 + 0.4 * streak + foam * 0.3);
          gl_FragColor = vec4(c, clamp(a, 0.0, 0.95));
          #include <fog_fragment>
          #include <colorspace_fragment>
        }`,
    });
    k.mesh(new THREE.PlaneGeometry(12, WH, 1, 12), fallMat, { pos: [0, WH / 2 - 0.5, WZ], rot: [0, Math.PI, 0], order: 6 });
    k.mesh(new THREE.PlaneGeometry(5, WH * 0.6, 1, 8), fallMat, { pos: [-16, WH * 0.3 - 0.5, WZ + 3], rot: [0, Math.PI + 0.3, 0], order: 6 });
    const poolMat = shaderMat(k, {
      fog: true, uniforms: { uA: { value: col('#1a5a6a') }, uB: { value: col('#9ae8f0') }, uSrc: { value: new THREE.Vector2(0, WZ) } }, transparent: true, depthWrite: false,
      vertex: /* glsl */`#include <fog_pars_vertex>
        varying vec2 vW;
        void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragment: /* glsl */`uniform float uTime; uniform vec3 uA; uniform vec3 uB; uniform vec2 uSrc; varying vec2 vW;
        #include <fog_pars_fragment>
        ${GLSL_NOISE}
        void main(){
          float d = length(vW - uSrc);
          float rip = 0.5 + 0.5 * sin(d * 2.2 - uTime * 3.0);
          float n = fbm3(vec3(vW * 0.15, uTime * 0.2));
          vec3 c = mix(uA, uB, rip * 0.25 * exp(-d * 0.06) + n * 0.35 + smoothstep(6.0, 0.0, d) * 0.5);
          gl_FragColor = vec4(c, 0.88);
          #include <fog_fragment>
          #include <colorspace_fragment>
        }`,
    });
    k.mesh(new THREE.CircleGeometry(22, 48).rotateX(-Math.PI / 2).scale(1.4, 1, 0.7), poolMat, { pos: [0, -0.35, WZ - 6], order: 4 });
    plumes(k, { sources: [[0, 0, WZ - 1], [-4, 0, WZ - 2], [4, 0, WZ - 2], [-16, 0, WZ + 1]], perSource: k.q(16, 28, 44), height: 10, spread: 4, rate: 0.12, size: 2.2,
      color: '#e8f4f8', color2: '#a8c0c8', opacity: 0.22, wind: [0.1, -0.3] });

    // jungle around: trunks + canopies + distant mountains
    const treeN = k.q(24, 45, 70);
    const trees = Array.from({ length: treeN }, () => {
      let a = k.rnd() * TAU; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.3) a += 0.6; // keep the waterfall view open
      const [x, z] = ringXZ(k.r(42, 150), a); return { x, z, y: terr.heightAt(x, z), h: k.r(10, 22), s: k.r(4, 8) };
    });
    k.inst(new THREE.CylinderGeometry(0.35, 0.7, 1, 6).translate(0, 0.5, 0), std('#3a2a1e', { rough: 1 }), treeN, (i, d) => { const T = trees[i]; d.position.set(T.x, T.y - 0.5, T.z); d.scale.set(1, T.h, 1); }, { cast: true });
    k.inst(new THREE.IcosahedronGeometry(1, 1), swayMat(k, { base: '#3a6a2a', glow: '#000000', sun: SUN, sunCol: '#ffe0a0', amb: '#24341c', sway: 0.015 }), treeN * 2, (i, d) => {
      const T = trees[i >> 1], up = i & 1; d.position.set(T.x + (up ? 0.8 : -0.6), T.y + T.h - 0.5 + (up ? 1.6 : 0), T.z); d.scale.set(T.s * (up ? 0.7 : 1), T.s * 0.6, T.s * (up ? 0.7 : 1));
      return k.pick(['#ffffff', '#c8e8a0', '#a8c880']);
    }, { cast: true });
    k.inst(new THREE.ConeGeometry(1, 1, 7).translate(0, 0.5, 0), std('#3a4a48', { rough: 1, flat: true }), k.q(5, 8, 12), (i, d) => {
      const a = (i / 12) * TAU + 0.4, [x, z] = ringXZ(k.r(170, 220), a); d.position.set(x, -4, z); d.scale.set(k.r(40, 70), k.r(50, 110), k.r(40, 70));
    });

    particles(k, { count: k.q(60, 120, 200), half: [R + 8, 4, R + 8], vel: [0.1, 0.2, 0.05], sway: 1.4, size: 0.09, color: '#ffd860', color2: '#a0ffd0', opacity: 0.95 }); // fireflies
    particles(k, { count: k.q(40, 80, 140), half: [R + 6, 5, R + 6], vel: [0.25, 0.05, 0.1], sway: 0.8, size: 0.05, color: '#f0e0c0', opacity: 0.4, additive: false });

    // ── v3 high-quality detail pass ──
    if (k.hi) {
      const d = k.d, sn = new THREE.Vector3(SUN[0], SUN[1], SUN[2]).normalize();
      detailMat(stone, surfaceTex(k, 'stone', { rows: 6, cols: 3, repeat: [2, 3] }), 1.4);
      detailMat(darkStone, surfaceTex(k, 'stone', { rows: 3, cols: 2, repeat: [2, 1] }), 1.4);
      detailMat(statueStone, surfaceTex(k, 'concrete', { repeat: [2, 2] }), 0.9);
      detailMat(cliffMat, surfaceTex(k, 'rock', { repeat: [3, 3] }), 2.0);
      // far ridge + near jungle canopy silhouettes, rims warmed by the low sun
      backdrop(k, { kind: 'mount', r: 236, height: 120, y: -10, color: '#3a4a50', haze: '#c89c6c', lit: '#ffc890', sun: [sn.x, sn.z], hazeAmt: 0.5, seed: 4.4 });
      backdrop(k, { kind: 'mount', r: 165, height: 34, y: -3, color: '#1a2a16', haze: '#5a5640', lit: '#a08a40', sun: [sn.x, sn.z], hazeAmt: 0.3, seed: 9.2, rough: 2.5, rot: 0.6 });
      // sun shafts falling through the colonnade
      const rays = [];
      for (let i = 0; i < 8; i++) {
        const side = (i - 3.5) * 7.5 + (d() - 0.5) * 3;
        rays.push({ pos: [sn.x * 110 + sn.z * side, sn.y * 110 + 14 + (d() - 0.5) * 6, sn.z * 110 - sn.x * side], dir: [-sn.x, -sn.y - 0.12, -sn.z], len: 175, r: 2.5 + d() * 4, c: i % 3 ? '#ffd890' : '#fff0c8' });
      }
      const ray = volBeams(k, rays, { rTop: 0.7, opacity: 0.07, falloff: 0.3, dust: 0.8, fade: 0.003, order: 6, floorY: 3, floorH: 12 });
      // warm ground haze and jungle mist
      mistRing(k, 26, R + 3, R + 22, 12, 3.2, -0.6, { color: '#f0d8b0', color2: '#8a7a5a', opacity: 0.2, drift: 0.03 });
      // ivy on column bases, extra vines on every standing column, fallen leaves in the court
      k.inst(new THREE.SphereGeometry(1, 10, 6, 0, TAU, 0, Math.PI / 2), std('#3e6a26', { rough: 1 }), colN, (i, dd) => {
        const C = cols[i], [x, z] = ringXZ(cr, C.a); dd.position.set(x, 0.45, z); dd.rotation.y = d() * TAU; dd.scale.set(0.95 + d() * 0.3, 0.6 + d() * 0.8, 0.95 + d() * 0.3);
      });
      const tall = cols.filter((C) => C.h === 8);
      k.inst(new THREE.CylinderGeometry(0.035, 0.05, 1, 4, 4).translate(0, -0.5, 0), vineMat, Math.max(1, tall.length * 5), (i, dd) => {
        if (!tall.length) { dd.scale.setScalar(0.001); return; }
        const C = tall[(i / 5) | 0], aa = C.a + ((i % 5) - 2) * 0.022, [x, z] = ringXZ(cr + (d() - 0.5) * 1.1, aa);
        dd.position.set(x, 8.45, z); dd.scale.set(1, 1.5 + d() * 4.5, 1); return d() < 0.5 ? '#ffffff' : '#b8d890';
      });
      const leafN = 320;
      k.inst(new THREE.PlaneGeometry(0.22, 0.14).rotateX(-Math.PI / 2), std('#ffffff', { rough: 0.9, side: THREE.DoubleSide }), leafN, (i, dd) => {
        const a = d() * TAU, rr = R * (0.45 + 0.6 * Math.sqrt(d())); dd.position.set(Math.sin(a) * rr, 0.015 + d() * 0.01, Math.cos(a) * rr);
        dd.rotation.set((d() - 0.5) * 0.3, d() * TAU, (d() - 0.5) * 0.3); dd.scale.setScalar(0.7 + d() * 0.8);
        return ['#8a6a2a', '#a8782a', '#6a5a24', '#5a7a2a', '#b88a3a'][(d() * 5) | 0];
      }, { receive: true });
      // contact occlusion
      const ao = [];
      for (const C of cols) { const [x, z] = ringXZ(cr, C.a); ao.push({ x, z, rx: 1.7, s: 0.9 }); }
      for (let i = 0; i < brN; i++) { const [x, z] = ringXZ(R + 1.4, brA(i)); ao.push({ x, z, rx: 0.9, s: 0.8 }); }
      contactAO(k, ao, { opacity: 0.55, color: '#1a1408' });
      const bounce = contactAO(k, Array.from({ length: brN }, (_, i) => { const [x, z] = ringXZ(R + 1.4, brA(i)); return { x, z, rx: 3.2, s: 1, y: 0.035 }; }), { opacity: 0.32, color: '#ff8a30', additive: true });
      k.on((dt, t) => {
        if (ray) ray.material.uniforms.uInt.value = 0.8 + 0.2 * Math.sin(t * 0.17) * Math.sin(t * 0.41 + 1);
        if (bounce) bounce.material.uniforms.uOp.value = 0.3 + 0.05 * Math.sin(t * 12) + 0.03 * Math.sin(t * 29);
      });
    }
    const gm = ground.material;
    k.on((dt, t) => {
      for (let i = 0; i < runeN; i++) {
        const a = t * 0.08 + (i / runeN) * TAU, rr = R + 1.6 + (i % 2) * 1.2, x = Math.sin(a) * rr, z = Math.cos(a) * rr;
        _d.position.set(x, 5.5 + (i % 3) * 1.4 + Math.sin(t * 0.9 + i) * 0.35, z); _d.rotation.set(0, a + Math.PI + Math.sin(t * 0.5 + i) * 0.3, 0); _d.scale.setScalar(0.8 + (i % 4) * 0.12); _d.updateMatrix();
        runes.setMatrixAt(i, _d.matrix);
      }
      runes.instanceMatrix.needsUpdate = true;
      gm.emissiveIntensity = 0.7 + 0.35 * Math.sin(t * 1.2) + 0.1 * Math.sin(t * 3.3);
      for (let i = 0; i < torchLights.length; i++) torchLights[i].intensity = 16 + 6 * Math.sin(t * 12 + i * 2.3) + 3 * Math.sin(t * 29 + i);
    });
  },
};

// ───────────────────────────────────────────── public API ─────────────────────────────────────────────

export const ARENA2_IDS = Object.keys(ARENAS2);

export function buildArena2(id, quality = 'high') {
  if (quality !== 'low' && quality !== 'medium' && quality !== 'high') quality = 'high';
  const key = BUILDERS[id] ? id : 'gemi';
  const B = BUILDERS[key];
  const scene = new THREE.Scene();
  scene.name = 'arena:' + key;
  const k = makeKit(scene, quality, B.seed, B.R);
  B.build(k);
  if (scene.fog) scene.background = scene.fog.color.clone();
  scene.userData.grade = { ...B.grade, bloom: { ...B.grade.bloom } };
  scene.userData.weather = B.weather ?? null;
  if (B.env != null) scene.userData.envIntensity = B.env; // render.js: studio IBL strength (default 0.6 flattened these arenas)
  scene.userData.arenaId = key;
  for (const fn of k.updaters) fn(0, 0);
  const { spawnPoints, heroSpawn } = spawnLayout(B.R);
  let disposed = false;
  return {
    id: key,
    name: ARENAS2[key].name,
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
