// AYÇEKEN · grafik: çizim zinciri (sahne → ışıma → tek son geçiş), kalite kademeleri ve kare süresine göre kendini ayarlama.
// Kalite 2/1: EffectComposer (HalfFloat). Kalite 0: doğrudan ekrana çizim + tek yarı saydam örtü (vinyet, parlama, hasar).
// API: ciz(dt), kalite 0|1|2, oran (piksel oranı), gorus (m), flas(renk,guc,sure), vinyet(guc), olcum() → {ms,kalite,oran,kademe}. Sorgu: ?kalite=0|1|2 sabitler.
import * as THREE from '../vendor/three/three.module.min.js';
import { EffectComposer } from '../vendor/three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../vendor/three/addons/postprocessing/UnrealBloomPass.js';
import { Pass, FullScreenQuad } from '../vendor/three/addons/postprocessing/Pass.js';

// Işıma: UnrealBloom'un aynısı, ama eşik yumuşak ve sonuç sahneye geri yazılmaz (MSAA hedefi ikinci kez çözülmez); son geçiş dokuyu kendi okur.
class Isima extends UnrealBloomPass {
  constructor(olcek) { super(new THREE.Vector2(256, 256), 1, .55, 1); this.olcek = olcek;
    this.materialHighPassFilter.fragmentShader = `uniform sampler2D tDiffuse; uniform float luminosityThreshold; varying vec2 vUv;
void main() { vec3 c = min(max(texture2D(tDiffuse, vUv).rgb, 0.), vec3(10.)); float l = max(c.r, max(c.g, c.b)), k = clamp((l - luminosityThreshold + .3) / .6, 0., 1.); gl_FragColor = vec4(c * k * k * max(l - luminosityThreshold * .6, 0.) / max(l, .001), 1.); }`; }
  get doku() { return this.renderTargetsHorizontal[0].texture; }
  setSize(w, h) { super.setSize(Math.max(64, w * this.olcek), Math.max(64, h * this.olcek)); }
  render(r, yaz, oku) { const q = this.fsQuad, ac = r.autoClear; r.autoClear = false;
    const gec = (m, hedef) => { q.material = m; r.setRenderTarget(hedef); q.render(r); };
    this.highPassUniforms.tDiffuse.value = oku.texture; this.highPassUniforms.luminosityThreshold.value = this.threshold; gec(this.materialHighPassFilter, this.renderTargetBright);
    let g = this.renderTargetBright; for (let i = 0; i < this.nMips; i++) { const m = this.separableBlurMaterials[i], u = m.uniforms; u.colorTexture.value = g.texture; u.direction.value = UnrealBloomPass.BlurDirectionX; gec(m, this.renderTargetsHorizontal[i]); u.colorTexture.value = this.renderTargetsHorizontal[i].texture; u.direction.value = UnrealBloomPass.BlurDirectionY; gec(m, this.renderTargetsVertical[i]); g = this.renderTargetsVertical[i]; }
    const u = this.compositeMaterial.uniforms; u.bloomStrength.value = this.strength; u.bloomRadius.value = this.radius; gec(this.compositeMaterial, this.renderTargetsHorizontal[0]); r.autoClear = ac; }
}
const ORTAK = `uniform float t, vin, hasar, sualti; uniform vec4 flas; uniform vec2 boy; varying vec2 vUv;
float kose(vec2 u) { vec2 d = (u - .5) * vec2(mix(1., boy.x / boy.y, .35), 1.); return smoothstep(.32, .92, length(d) * 1.25); }`;
const TEPE = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const SON = `${ORTAK}
uniform sampler2D tS, tI; uniform float isima, aa, doy, kont, gren, poz; uniform vec3 golge, isik;
vec3 aces(vec3 c) { const mat3 a = mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777), b = mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); c = a * (c * poz / .6); c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .4329510) + .238081); return clamp(b * c, 0., 1.); }
float lm(vec3 c) { c = max(c, 0.); return dot(c / (1. + c), vec3(.3, .59, .11)); }
void main() { vec2 u = vUv, p = 1. / boy;
  if (sualti > .001) u += sualti * vec2(sin(u.y * 17. + t * 1.7) + .5 * sin(u.y * 41. - t * 2.3), cos(u.x * 15. + t * 1.4)) * .0024 * smoothstep(0., .06, min(min(u.x, 1. - u.x), min(u.y, 1. - u.y)));
  vec3 c = texture2D(tS, u).rgb;
  if (aa > .5) { // örneklemesiz kademede kenar yumuşatma
    vec3 n = texture2D(tS, u + vec2(.5, -1.) * p).rgb, s = texture2D(tS, u - vec2(.5, -1.) * p).rgb, d = texture2D(tS, u + vec2(1., .5) * p).rgb, b = texture2D(tS, u - vec2(1., .5) * p).rgb; float ln = lm(n), ls = lm(s), ld = lm(d), lb = lm(b), l = lm(c), e = max(max(ln, ls), max(max(ld, lb), l)) - min(min(ln, ls), min(min(ld, lb), l));
    vec2 y = vec2(ln - ls + (ld - lb) * -.5, ld - lb + (ln - ls) * .5); y = normalize(vec2(y.x, y.y) + 1e-5) * p * .6; if (e > .035) c = mix(c, (texture2D(tS, u + y).rgb + texture2D(tS, u - y).rgb) * .5, smoothstep(.035, .1, e) * .85); }
  c = max(c, 0.) + texture2D(tI, u).rgb * isima;
  if (sualti > .001) c *= mix(vec3(1.), vec3(.74, 1.04, 1.08), sualti);
  c = aces(c); c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(.41666)) - .055, step(.0031308, c));
  float l = dot(c, vec3(.299, .587, .114)); c = mix(vec3(l), c, doy); c += golge * (1. - l) * (1. - l) * .09; c *= mix(vec3(1.), isik, l * l); c = mix(c, c * c * (3. - 2. * c), kont);
  float k = kose(vUv); c *= 1. - k * vin * vec3(1., .94, .8);
  c = mix(c, vec3(.62, .05, .1) * (.35 + l), hasar * (k * k * .85 + .06)); c = mix(c, flas.rgb, clamp(flas.a, 0., 1.) * (1. - .25 * k));
  float g = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233)) + fract(t * 7.31) * 43.) * 43758.5453) - .5; c += g * gren * (1.2 - l);
  gl_FragColor = vec4(c, 1.); }`;
const ORTU = `${ORTAK} void main() { float k = kose(vUv), a = k * vin * .9, h = hasar * (k * k * .75 + .05), f = clamp(flas.a, 0., 1.), s = sualti * .16; vec4 c = vec4(vec3(.02, .03, .08) * a, a); c = vec4(vec3(.04, .42, .5) * s, s) + c * (1. - s); c = vec4(vec3(.55, .05, .1) * h, h) + c * (1. - h); gl_FragColor = vec4(flas.rgb * f, f) + c * (1. - f); }`;
// Bölge tonları: gölgeye katılan renk, ışığı boyayan renk, doygunluk, kontrast
const TON = { hub: [[.0, .15, .55], [1.05, 1., .93], 1.1, .22], tuzla: [[.3, .08, .5], [1.05, .98, .99], 1.06, .16], carsi: [[-.1, .35, .45], [.99, 1.03, .98], 1.12, .22], koru: [[-.1, .35, .25], [1.03, 1.04, .92], 1.12, .22], gemi: [[.35, .05, .4], [1.08, .98, .92], 1.05, .28], burun: [[.3, -.05, .45], [1.07, .95, .95], 1.02, .32], deniz: [[0, .22, .5], [1.02, 1.01, .98], 1.08, .2] };

export function kur(G) {
  const R = G.render, telefon = G.telefon, sabit = G.q.has('kalite') ? Math.max(0, Math.min(2, +G.q.get('kalite') || 0)) : null, olculmez = G.q.has('dur') && !G.q.has('olc');
  R.info.autoReset = false;                                                        // çizim sayısı karedeki tüm geçişleri kapsar
  const U = { tS: { value: null }, tI: { value: null }, t: G.uniform.t, boy: { value: new THREE.Vector2(1, 1) }, isima: { value: .5 }, aa: { value: 0 }, poz: { value: 1 }, doy: { value: 1.08 }, kont: { value: .2 }, gren: { value: .022 }, golge: { value: new THREE.Vector3(0, .2, .5) }, isik: { value: new THREE.Vector3(1, 1, 1) }, vin: { value: .36 }, hasar: { value: 0 }, sualti: { value: 0 }, flas: { value: new THREE.Vector4(1, 1, 1, 0) } };
  const son = new THREE.ShaderMaterial({ uniforms: U, vertexShader: TEPE, fragmentShader: SON, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
  const ortu = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: U, vertexShader: TEPE, fragmentShader: ORTU, depthTest: false, depthWrite: false, toneMapped: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true }));
  let C = null, isima = null, cKalite = -1, kare = 0, kayip = false, isimaEk = 0;
  class Son extends Pass { constructor() { super(); this.q = new FullScreenQuad(son); this.needsSwap = false; } render(r, y, oku) { U.tS.value = oku.texture; U.tI.value = isima.doku; r.setRenderTarget(null); this.q.render(r); } dispose() { this.q.dispose(); } }
  function zincir(k) { C?.dispose(); C?.passes.forEach(p => p.dispose?.()); C = null; cKalite = k; if (!k) return;
    const s = telefon ? (k === 2 ? 2 : 0) : k === 2 ? 4 : 2; U.aa.value = s ? 0 : 1;
    C = new EffectComposer(R, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: s })); C.addPass(new RenderPass(G.sahne, G.kam)); C.addPass(isima = new Isima(k === 2 ? 1 : .5)); C.addPass(new Son()); }
  // --- kademeler: önce piksel oranı, sonra ışıma/gölge, en son doğrudan çizim ---
  const dpr = () => window.devicePixelRatio || 1, MERDIVEN = telefon ? [[2, 1.5], [1, 1.5], [1, 1.25], [1, 1], [0, 1], [0, .8], [0, .66]] : [[2, 1.75], [2, 1.35], [2, 1], [1, 1], [1, .82], [0, .82], [0, .66]];
  let kademe = 0, gecis = false, vrde = false;
  const secili = () => sabit ?? { dusuk: 0, orta: 1, yuksek: 2 }[G.ayarlar?.deger?.kalite];
  function oranHesap(o) { const enCok = telefon ? 1.5e6 : 3.8e6, w = innerWidth, h = innerHeight; return Math.max(.5, Math.min(o, Math.max(1, dpr()) * Math.min(1, o), telefon ? 1.5 : 2, Math.sqrt(enCok / (w * h)))); }
  function boyutla() { if (vrde) return; const o = oranHesap(MERDIVEN[kademe][1]), w = innerWidth, h = innerHeight; api.oran = o; if (Math.abs(R.getPixelRatio() - o) > .001) R.setPixelRatio(o); if (C) { C._pixelRatio = o; C.setSize(w, h); } U.boy.value.set(Math.round(w * o), Math.round(h * o)); }
  function uygula(n, hemen) { if (vrde) return; n = Math.max(0, Math.min(MERDIVEN.length - 1, n)); const yon = n < kademe ? -1 : 1; while (!hemen && MERDIVEN[n + yon] && MERDIVEN[n][0] === api.kalite && Math.abs(oranHesap(MERDIVEN[n][1]) - api.oran) < .01) n += yon;   // bu ekranda aynı çıkan basamaklar atlanır
    const k = MERDIVEN[n][0];
    if (k !== api.kalite && !hemen && R.compileAsync && !gecis) { gecis = true; const v = () => { gecis = false; uygula(n, true); }, eski = R.getRenderTarget(); if (k && !C) zincir(k); R.setRenderTarget(k ? C.readBuffer : null); let s; try { s = R.compileAsync(G.sahne, G.kam); } catch { } R.setRenderTarget(eski); Promise.race([s, new Promise(r => setTimeout(r, 1500))]).then(v, v); return; }  // yeni kademenin programları önceden derlenir, oyun takılmaz
    kademe = n; api.kademe = n; if (k !== cKalite) zincir(k); boyutla(); if (k !== api.kalite) { api.kalite = k; api.gorus = [70, 110, 170][k]; R.shadowMap.autoUpdate = k === 2; R.shadowMap.needsUpdate = true; G.yay('kalite', k); } }
  function secimUygula() { if (vrde) return; const s = secili(), k = s ?? (telefon ? 1 : 2); sifirla(); tavan = 0; uygula(MERDIVEN.findIndex(m => m[0] === k), true); }
  // --- kare süresi ölçümü ---
  let onceki = 0, top = 0, say = 0, kotu = 0, iyi = 0, bekle = 90, tavan = 0, cikis = 0, ort = 16.7;
  const sifirla = () => { top = say = kotu = iyi = 0; bekle = 60; };
  function olc() { const s = performance.now(), d = s - onceki; onceki = s; if (olculmez || secili() !== undefined || gecis || d > 250 || d <= 0 || G.mod === 'yukleniyor') return; if (bekle > 0) { bekle--; return; }
    top += Math.min(d, 90); if (++say < 45) return; ort = top / say; top = say = 0;
    if (ort > 21.8) { iyi = 0; if (++kotu >= (ort > 34 ? 1 : 2)) { if (cikis && s - cikis < 20000) tavan = Math.max(tavan, kademe + 1); cikis = 0; const n = kademe + (ort > 45 ? 2 : 1); sifirla(); if (kademe < MERDIVEN.length - 1) uygula(n); } }
    else { kotu = 0; if (ort < 17.6 && kademe > Math.max(tavan, telefon ? 1 : 0)) { if (++iyi >= 14) { sifirla(); cikis = s; uygula(kademe - 1); } } else iyi = 0; } }   // çıkış denemesi tutmazsa o kademe tavan olur: gidip gelmez
  // --- anlık etkiler ---
  const f = { a: 0, sure: .3, t: 9 }, renk = new THREE.Color(), hedefG = new THREE.Vector3(), hedefI = new THREE.Vector3(); let hasar = 0, suIc = false;
  const api = {
    kalite: -1, oran: 1, kademe: 0, gorus: 170, uniform: U,
    flas(r = 0xffffff, guc = .5, sure = .35) { renk.set(r); const l = renk.clone().convertLinearToSRGB(); U.flas.value.set(l.r, l.g, l.b, 0); f.a = Math.min(.9, guc); f.sure = Math.max(.05, sure); f.t = 0; },
    vinyet(guc = 1) { hasar = Math.max(hasar, Math.min(1.2, guc)); },
    olcum: () => ({ ms: +ort.toFixed(1), kalite: api.kalite, oran: api.oran, kademe }),
    // VR: ışıma zinciri kapanır, sahne doğrudan iki göze çizilir; çözünürlüğü ve görüşü vr.js ayarlar. k: ayrıntı kademesi, null = ekrana dönüş
    vr(k) { if (k === null) { vrde = false; api.kalite = -1; secimUygula(); return; } vrde = true; gecis = false; zincir(0); R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true; if (api.kalite !== k) { api.kalite = k; G.yay('kalite', k); } },
    guncelle(dt) {
      G.malzeme.tik?.(dt); f.t += dt; U.flas.value.w = f.a * Math.max(0, 1 - f.t / f.sure) ** 1.6; hasar = Math.max(0, hasar - dt * 1.7);
      const az = G.oynuyor && G.durum.can <= 1 ? .3 + .1 * Math.sin(G.t * 4.2) : 0; U.hasar.value = Math.max(hasar, az); U.sualti.value += ((suIc ? 1 : 0) - U.sualti.value) * Math.min(1, dt * 7); isimaEk = Math.max(0, isimaEk - dt * .5);
      const T = TON[G.bolgeBul(G.kam.position.x, G.kam.position.z)] || TON.deniz, k = Math.min(1, dt * .9); U.golge.value.lerp(hedefG.fromArray(T[0]), k); U.isik.value.lerp(hedefI.fromArray(T[1]), k); U.doy.value += (T[2] - U.doy.value) * k; U.kont.value += (T[3] - U.kont.value) * k;
    },
    ciz(dt) {
      if (kayip || R.getContext().isContextLost()) return; if (vrde) return G.vr.ciz(dt); olc(); kare++; R.info.reset(); if (!R.shadowMap.autoUpdate && kare % (api.kalite ? 2 : 4) === 0) R.shadowMap.needsUpdate = true; U.poz.value = R.toneMappingExposure;
      if (C) { isima.strength = 1; U.isima.value = .42 + isimaEk * .5; C.render(0); }
      else { R.setRenderTarget(null); R.render(G.sahne, G.kam); const a = R.autoClear; R.autoClear = false; ortu.render(R); R.autoClear = a; }
    },
    hazir() { secimUygula(); },
  };
  secimUygula();
  G.on('boyut', boyutla); G.on('ayar', e => e.ad === 'kalite' && secimUygula()); G.on('sualti', v => { suIc = !!(v?.icinde ?? v); }); G.on('hasar', () => api.vinyet(.9)); G.on('can', () => { isimaEk = 1; }); G.on('basla', sifirla);
  // Sekme gizlenince duraklat; bağlam kaybolunca bekle, dönünce zinciri yeniden kur
  const durakla = () => { if (G.mod === 'oyun' && !G.vr?.oturum) G.modAyarla('duraklat'); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) durakla(); else { onceki = performance.now(); sifirla(); } }); addEventListener('pagehide', durakla);
  R.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); kayip = true; durakla(); });
  R.domElement.addEventListener('webglcontextrestored', () => setTimeout(() => { kayip = false; zincir(vrde ? 0 : MERDIVEN[kademe][0]); boyutla(); R.shadowMap.needsUpdate = true; sifirla(); G.yay('baglamDondu'); }, 0));
  return api;
}
