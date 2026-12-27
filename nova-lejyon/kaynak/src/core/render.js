// Single shared WebGL renderer + optional bloom composer. One canvas behind the DOM UI.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export const R = { renderer: null, scene: null, camera: null, composer: null, bloom: null, quality: 'high', frameFns: new Set(), paused: false, dpr: 1 };
export function initRender(canvas) {
  if (typeof location !== 'undefined' && /[?&]nogl/.test(location.search)) return initNoGL();
  const isMobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  const r = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, powerPreference: 'high-performance' });
  R.dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
  r.setPixelRatio(R.dpr);
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  r.shadowMap.enabled = !isMobile; r.shadowMap.type = THREE.PCFSoftShadowMap;
  R.renderer = r; R.quality = isMobile ? 'medium' : 'high';
  window.addEventListener('resize', resize); resize();
  let last = performance.now();
  const loop = (now) => {
    requestAnimationFrame(loop);
    let dt = Math.min(0.05, (now - last) / 1000); last = now;
    for (const fn of R.frameFns) { try { fn(dt, now / 1000); } catch (e) { console.error('[frame]', e); } }
    if (R.scene && R.camera) { if (R.composer && R.quality !== 'low') R.composer.render(dt); else r.render(R.scene, R.camera); }
  };
  requestAnimationFrame(loop);
  return r;
}
// Test mode without WebGL: game logic + DOM UI run, nothing is drawn.
function initNoGL() {
  R.nogl = true; R.quality = 'low';
  let last = performance.now();
  const loop = (now) => { requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000); last = now; for (const fn of R.frameFns) { try { fn(dt, now / 1000); } catch (e) { console.error('[frame]', e); } } };
  requestAnimationFrame(loop); return null;
}
export function resize() {
  if (!R.renderer) { if (R.camera) { R.camera.aspect = window.innerWidth / window.innerHeight; R.camera.updateProjectionMatrix(); } return; } const w = window.innerWidth, h = window.innerHeight;
  R.renderer.setSize(w, h, false); R.renderer.domElement.style.width = w + 'px'; R.renderer.domElement.style.height = h + 'px';
  if (R.camera) { R.camera.aspect = w / h; R.camera.updateProjectionMatrix(); }
  if (R.composer) R.composer.setSize(w, h);
}
/** Show a scene. opts.bloom: {strength, radius, threshold} or false */
export function show(scene, camera, opts = {}) {
  R.scene = scene; R.camera = camera; resize();
  R.composer = null;
  if (R.renderer && opts.bloom !== false && R.quality !== 'low') {
    const b = opts.bloom || {};
    const c = new EffectComposer(R.renderer);
    c.addPass(new RenderPass(scene, camera));
    R.bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), b.strength ?? 0.7, b.radius ?? 0.5, b.threshold ?? 0.82);
    c.addPass(R.bloom); c.addPass(new OutputPass());
    c.setSize(window.innerWidth, window.innerHeight); R.composer = c;
  }
}
export function onFrame(fn) { R.frameFns.add(fn); return () => R.frameFns.delete(fn); }
export function setQuality(q) { R.quality = q; if (R.renderer) { R.renderer.setPixelRatio(q === 'low' ? 1 : R.dpr); R.renderer.shadowMap.enabled = q === 'high'; resize(); } }
